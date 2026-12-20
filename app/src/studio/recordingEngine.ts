// Pure, deterministic recording engine helpers:
// - Punch-in/punch-out, pre-roll, count-in, post-roll, and loop-pass timing across TempoMap & MeterMap
// - Non-destructive input offset compensation (+ms = input arrived late -> advance offsetSeconds)
// - Loopback impulse latency measurement
// - Zero-drift loop pass slicing at 44.1 kHz & 48 kHz with explicit partial-pass policy
import {
  barTicks,
  beatTicks,
  LIMITS,
  type AudioClip,
  type LatencySource,
  type Project,
} from "../storage/project.ts";
import { MeterMap, TempoMap } from "../audio/tempo.ts";

export interface RecordingPlanOptions {
  project: Pick<Project, "tempoMap" | "timeSignatures" | "ppq">;
  cursorTick: number;
  preRollBars?: number;
  countInBars?: number;
  postRollBars?: number;
  punchEnabled?: boolean;
  punchInTick?: number;
  punchOutTick?: number;
  loopRecording?: boolean;
  maxPasses?: number;
}

export interface CountInClick {
  beatIndex: number;
  accent: boolean;
  offsetFromPlaybackStartSeconds: number;
}

export interface RecordingPlan {
  /** Tick where backing playback begins (cursor/punchIn minus pre-roll). */
  playbackStartTick: number;
  /** Tick where audio capture begins (punchIn if enabled, else cursorTick). */
  recordStartTick: number;
  /** Tick where audio capture ends (punchOut if enabled, else null for open-ended take). */
  recordEndTick: number | null;
  /** Tick where backing playback stops after post-roll (null if open-ended or looping). */
  playbackEndTick: number | null;
  preRollBars: number;
  preRollSeconds: number;
  countInBars: number;
  countInBeats: number;
  countInBeatSeconds: number;
  countInSeconds: number;
  countInClicks: CountInClick[];
  postRollBars: number;
  postRollSeconds: number;
  punchEnabled: boolean;
  loopRecording: boolean;
  /** Exact duration of one loop/punch pass in seconds, or null if open-ended. */
  passDurationSeconds: number | null;
  maxPasses: number;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export function computeRecordingPlan(opts: RecordingPlanOptions): RecordingPlan {
  const tempo = new TempoMap(opts.project.tempoMap);
  const meter = new MeterMap(opts.project.timeSignatures);

  const cursor = clamp(Math.round(opts.cursorTick || 0), 0, LIMITS.maxTick);
  const punchIn = opts.punchEnabled && typeof opts.punchInTick === "number" && Number.isFinite(opts.punchInTick)
    ? clamp(Math.round(opts.punchInTick), 0, LIMITS.maxTick)
    : cursor;
  const rawPunchOut = opts.punchEnabled && typeof opts.punchOutTick === "number" && Number.isFinite(opts.punchOutTick)
    ? clamp(Math.round(opts.punchOutTick), 0, LIMITS.maxTick)
    : null;
  const punchValid = Boolean(opts.punchEnabled && rawPunchOut !== null && rawPunchOut > punchIn);
  const recordStartTick = opts.punchEnabled ? punchIn : cursor;
  const recordEndTick = punchValid ? rawPunchOut : null;

  const preRollBars = clamp(Math.round(opts.preRollBars ?? 0), 0, 4);
  const sigAtRec = meter.signatureAt(recordStartTick);
  const preRollTicks = preRollBars * barTicks(sigAtRec);
  const playbackStartTick = Math.max(0, recordStartTick - preRollTicks);
  const preRollSeconds = tempo.secondsBetween(playbackStartTick, recordStartTick);

  const countInBars = clamp(Math.round(opts.countInBars ?? 0), 0, 2);
  const sigAtPlay = meter.signatureAt(playbackStartTick);
  const countInBeats = countInBars * sigAtPlay.numerator;
  const countInBeatSeconds = (beatTicks(sigAtPlay) * 60) / (tempo.bpmAt(playbackStartTick) * opts.project.ppq);
  const countInSeconds = countInBeats * countInBeatSeconds;
  const countInClicks: CountInClick[] = [];
  for (let i = 0; i < countInBeats; i++) {
    countInClicks.push({
      beatIndex: i,
      accent: i % sigAtPlay.numerator === 0,
      offsetFromPlaybackStartSeconds: -(countInBeats - i) * countInBeatSeconds,
    });
  }

  const loopRecording = Boolean(opts.loopRecording && recordEndTick !== null && recordEndTick > recordStartTick);
  const passDurationSeconds = recordEndTick !== null
    ? tempo.secondsBetween(recordStartTick, recordEndTick)
    : null;

  const postRollBars = !loopRecording && recordEndTick !== null
    ? clamp(Math.round(opts.postRollBars ?? 0), 0, 4)
    : 0;
  let playbackEndTick: number | null = null;
  let postRollSeconds = 0;
  if (!loopRecording && recordEndTick !== null) {
    const sigAtEnd = meter.signatureAt(recordEndTick);
    playbackEndTick = Math.min(LIMITS.maxTick, recordEndTick + postRollBars * barTicks(sigAtEnd));
    postRollSeconds = tempo.secondsBetween(recordEndTick, playbackEndTick);
  }

  return {
    playbackStartTick,
    recordStartTick,
    recordEndTick,
    playbackEndTick,
    preRollBars,
    preRollSeconds,
    countInBars,
    countInBeats,
    countInBeatSeconds,
    countInSeconds,
    countInClicks,
    postRollBars,
    postRollSeconds,
    punchEnabled: punchValid,
    loopRecording,
    passDurationSeconds,
    maxPasses: clamp(Math.round(opts.maxPasses ?? 16), 1, 64),
  };
}

/**
 * Exact frame boundary for loop pass `passIndex` (0-based) using cumulative rounding
 * so multi-pass loop recording never accumulates fractional-sample drift at 44.1 or 48 kHz.
 */
export function loopPassFrameRange(
  passIndex: number,
  passDurationSeconds: number,
  sampleRate: number,
): { startFrame: number; endFrame: number; lengthFrames: number } {
  const startFrame = Math.round(passIndex * passDurationSeconds * sampleRate);
  const endFrame = Math.round((passIndex + 1) * passDurationSeconds * sampleRate);
  return { startFrame, endFrame, lengthFrames: Math.max(1, endFrame - startFrame) };
}

export interface SlicedLoopPass {
  passNumber: number;
  channels: Float32Array[];
  frames: number;
  partial: boolean;
  startFrame: number;
}

/**
 * Splits a continuous multi-pass PCM capture into individual loop takes with zero cumulative
 * bar drift. Partial final passes shorter than `minPartialSeconds` (default 0.15 s) are dropped
 * to avoid accidental tiny slivers when pressing Stop right after a loop wrap.
 */
export function sliceLoopPasses(
  channels: readonly Float32Array[],
  sampleRate: number,
  passDurationSeconds: number,
  options?: { maxPasses?: number; minPartialSeconds?: number },
): SlicedLoopPass[] {
  if (!channels.length || !channels[0].length || !(passDurationSeconds > 0) || !(sampleRate > 0)) {
    return [];
  }
  const totalFrames = channels[0].length;
  const maxPasses = options?.maxPasses ?? 64;
  const minPartialFrames = Math.max(1, Math.round((options?.minPartialSeconds ?? 0.15) * sampleRate));
  const passes: SlicedLoopPass[] = [];

  for (let p = 0; p < maxPasses; p++) {
    const { startFrame, endFrame, lengthFrames } = loopPassFrameRange(p, passDurationSeconds, sampleRate);
    if (startFrame >= totalFrames) break;
    const actualEnd = Math.min(endFrame, totalFrames);
    const frames = actualEnd - startFrame;
    const partial = frames < lengthFrames;
    if (partial && frames < minPartialFrames) break;
    passes.push({
      passNumber: p + 1,
      channels: channels.map((ch) => ch.slice(startFrame, actualEnd)),
      frames,
      partial,
      startFrame,
    });
    if (actualEnd >= totalFrames) break;
  }
  return passes;
}

/**
 * Non-destructive input offset compensation.
 * Sign convention (explicit):
 *   +ms = input arrived LATE (typical round-trip latency) -> advance `offsetSeconds` into the
 *         preserved raw buffer so playback aligns earlier with the musical grid.
 *   -ms = input arrived EARLY -> clamp `offsetSeconds` at 0 and nudge `startTick` later by the
 *         equivalent tick delta computed through the project's `TempoMap`.
 * Never modifies or truncates the underlying raw WAV buffer.
 */
export function applyOffsetCompensationNonDestructive(
  clip: AudioClip,
  compensationMs: number,
  tempoMap: TempoMap,
  latencySource: LatencySource = "manual",
  baseStartTick?: number,
): AudioClip {
  const safeMs = Number.isFinite(compensationMs) ? clamp(Math.round(compensationMs * 10) / 10, -500, 500) : 0;
  const anchorTick = baseStartTick ?? clip.startTick;
  const maxOffset = clip.sourceDurationSeconds !== undefined
    ? Math.max(0, clip.sourceDurationSeconds - 0.005)
    : 86400;

  if (safeMs >= 0) {
    const offsetSeconds = Math.round(clamp(safeMs / 1000, 0, maxOffset) * 1_000_000) / 1_000_000;
    return {
      ...clip,
      startTick: anchorTick,
      offsetSeconds,
      offsetCompensationMs: safeMs,
      latencySource,
    };
  }

  // Negative compensation: input arrived early -> shift clip startTick later via TempoMap
  const earlySec = -safeMs / 1000;
  const anchorSec = tempoMap.tickToSeconds(anchorTick);
  const shiftedTick = clamp(Math.round(tempoMap.secondsToTick(anchorSec + earlySec)), 0, LIMITS.maxTick);
  return {
    ...clip,
    startTick: shiftedTick,
    offsetSeconds: 0,
    offsetCompensationMs: safeMs,
    latencySource,
  };
}

/** Resets non-destructive offset compensation back to 0 ms while preserving the raw recording. */
export function resetOffsetCompensation(clip: AudioClip, originalStartTick?: number): AudioClip {
  const next: AudioClip = {
    ...clip,
    startTick: originalStartTick ?? clip.startTick,
    offsetSeconds: 0,
  };
  delete next.offsetCompensationMs;
  delete next.latencySource;
  return next;
}

/** Generates a short deterministic loopback calibration click burst (band-limited impulse). */
export function generateLoopbackTestSignal(
  sampleRate: number,
  durationSeconds = 0.5,
  impulseAtSeconds = 0.05,
): Float32Array {
  const len = Math.max(1, Math.round(durationSeconds * sampleRate));
  const out = new Float32Array(len);
  const start = clamp(Math.round(impulseAtSeconds * sampleRate), 0, len - 1);
  // 2 ms windowed 2 kHz pulse burst (distinctive peak for cross-correlation, safe speaker level)
  const burstLen = Math.min(Math.max(16, Math.round(0.002 * sampleRate)), len - start);
  for (let i = 0; i < burstLen; i++) {
    const win = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (burstLen - 1)));
    out[start + i] = 0.65 * win * Math.sin((2 * Math.PI * 2000 * i) / sampleRate);
  }
  return out;
}

export interface LoopbackMeasurement {
  measuredMs: number | null;
  lagSamples: number;
  confidence: number;
  kind: "measured" | "unavailable";
}

/**
 * Measures round-trip loopback latency in milliseconds by normalized cross-correlation
 * between `reference` and `recorded` over lags [0, maxSearchMs].
 * Returns `kind: "unavailable"` if the recorded signal has no clear correlated pulse.
 */
export function measureLoopbackOffsetMs(
  reference: Float32Array,
  recorded: Float32Array,
  sampleRate: number,
  maxSearchMs = 250,
): LoopbackMeasurement {
  if (!reference.length || !recorded.length || !(sampleRate > 0)) {
    return { measuredMs: null, lagSamples: 0, confidence: 0, kind: "unavailable" };
  }
  let refEnergy = 0;
  for (let i = 0; i < reference.length; i++) refEnergy += reference[i] * reference[i];
  if (refEnergy < 1e-6) {
    return { measuredMs: null, lagSamples: 0, confidence: 0, kind: "unavailable" };
  }

  const maxLag = Math.min(
    Math.round((maxSearchMs / 1000) * sampleRate),
    Math.max(0, recorded.length - 1),
  );
  let bestLag = 0;
  let bestCorr = -1;

  for (let lag = 0; lag <= maxLag; lag++) {
    let dot = 0;
    let recEnergy = 0;
    const n = Math.min(reference.length, recorded.length - lag);
    for (let i = 0; i < n; i++) {
      const r = reference[i];
      const y = recorded[i + lag];
      dot += r * y;
      recEnergy += y * y;
    }
    const denom = Math.sqrt(refEnergy * recEnergy);
    const corr = denom > 1e-9 ? dot / denom : 0;
    if (corr > bestCorr) {
      bestCorr = corr;
      bestLag = lag;
    }
  }

  if (bestCorr < 0.35) {
    return { measuredMs: null, lagSamples: 0, confidence: Math.max(0, bestCorr), kind: "unavailable" };
  }
  const measuredMs = Math.round((bestLag / sampleRate) * 1000 * 10) / 10;
  return {
    measuredMs,
    lagSamples: bestLag,
    confidence: Math.round(bestCorr * 1000) / 1000,
    kind: "measured",
  };
}

/** Measures the maximum sample-to-sample step jump near a seam (for click-free crossfade verification). */
export function measureSeamDiscontinuity(
  pcm: Float32Array,
  sampleRate: number,
  seamTimeSeconds: number,
  windowMs = 6,
): { maxStep: number; peakAmplitude: number; rms: number } {
  const center = Math.round(seamTimeSeconds * sampleRate);
  const halfWin = Math.max(4, Math.round((windowMs / 1000) * sampleRate));
  const lo = Math.max(1, center - halfWin);
  const hi = Math.min(pcm.length - 1, center + halfWin);
  let maxStep = 0;
  let peak = 0;
  let sumSq = 0;
  let count = 0;
  for (let i = lo; i <= hi; i++) {
    const step = Math.abs(pcm[i] - pcm[i - 1]);
    if (step > maxStep) maxStep = step;
    const a = Math.abs(pcm[i]);
    if (a > peak) peak = a;
    sumSq += pcm[i] * pcm[i];
    count++;
  }
  return {
    maxStep,
    peakAmplitude: peak,
    rms: count > 0 ? Math.sqrt(sumSq / count) : 0,
  };
}

/** Estimates the dominant frequency in a PCM slice via zero-crossing / Goertzel check (for deterministic comp tests). */
export function goertzelMagnitude(
  pcm: Float32Array,
  sampleRate: number,
  targetHz: number,
  startSec: number,
  durationSec: number,
): number {
  const start = clamp(Math.round(startSec * sampleRate), 0, pcm.length);
  const end = clamp(Math.round((startSec + durationSec) * sampleRate), start, pcm.length);
  const n = end - start;
  if (n < 16) return 0;
  const omega = (2 * Math.PI * targetHz) / sampleRate;
  const coeff = 2 * Math.cos(omega);
  let s0 = 0;
  let s1 = 0;
  let s2 = 0;
  for (let i = start; i < end; i++) {
    s0 = pcm[i] + coeff * s1 - s2;
    s2 = s1;
    s1 = s0;
  }
  const power = s1 * s1 + s2 * s2 - coeff * s1 * s2;
  return Math.sqrt(Math.max(0, power)) / (n / 2);
}
