/**
 * Wave 09: Zero-dependency offline vocal pitch analysis & opt-in monophonic pitch correction DSP.
 *
 * Frame classification: silence | unvoiced | voiced | vibrato | slide.
 * Correction: period-aligned Hann-windowed overlap-add (resampling) on voiced frames only.
 * Formant preservation & live correction are not part of this offline processor
 * and are explicitly labeled in the render result (`formantPreserved: false`, `mode: "offline-render-to-new-take"`).
 */

import { detectPitch } from "./tuner.ts";
import { parseChord, pitchClass } from "../theory/chords.ts";
import type { TempoMap } from "./tempo.ts";
import type { ChordClip } from "../storage/project.ts";

export type VocalPitchTargetMode =
  | "song-key"
  | "manual-scale"
  | "current-chord"
  | "chromatic";

export type VocalFrameState =
  | "voiced"
  | "vibrato"
  | "slide"
  | "unvoiced"
  | "silence";

export interface VocalPitchFrame {
  index: number;
  startSample: number;
  endSample: number;
  timeSeconds: number;
  state: VocalFrameState;
  rms: number;
  rmsDb: number;
  zcr: number;
  confidence: number;
  frequencyHz: number | null;
  midi: number | null;
  nearestMidi: number | null;
  targetMidi: number | null;
  targetNote: string | null;
  centsError: number | null;
  targetSource: VocalPitchTargetMode;
  chordSymbol: string | null;
  nonChordOverride: boolean;
  phraseId: number;
  vibratoRateHz: number | null;
  vibratoDepthCents: number | null;
  slideRateCentsPerSec: number | null;
}

export interface VocalPitchTrace {
  version: 1;
  sampleRate: number;
  sampleCount: number;
  startOffsetSeconds: number;
  frameSize: number;
  hopSize: number;
  targetMode: VocalPitchTargetMode;
  keyRoot: string;
  keyMode: "major" | "minor";
  scalePitchClasses: number[];
  aborted: boolean;
  frames: VocalPitchFrame[];
}

export interface PitchCorrectionParams {
  enabled: boolean;
  /** Correction strength 0..100 (%). */
  amount: number;
  /** Smoothing time constant 5..250 (ms). */
  timeResponseMs: number;
  /** Deadband around target 0..50 (cents). */
  toleranceCents: number;
  /** Maximum shift magnitude 0.5..4 (semitones). */
  maxShiftSemitones: number;
  /** When true, returns a bit-exact copy of the input buffer. */
  bypass: boolean;
  /** Per-frame opt-out map: frameIndex -> true leaves the frame untouched. */
  overrides: Record<number, boolean>;
  /** When true, preserves detected vibrato/slide expression while correcting baseline pitch. */
  preserveExpression?: boolean;
}

export interface AnalyzeVocalPitchOptions {
  frameSize?: number;
  hopSize?: number;
  minHz?: number;
  maxHz?: number;
  silenceRms?: number;
  minConfidence?: number;
  maxVoicedZcr?: number;
  yinThreshold?: number;
  targetMode?: VocalPitchTargetMode;
  keyRoot?: string;
  keyMode?: "major" | "minor";
  /** Explicit pitch classes (0..11) when targetMode === "manual-scale". */
  scalePitchClasses?: readonly number[];
  /** Optional chord clips for targetMode === "current-chord". */
  chordClips?: readonly ChordClip[];
  /** Optional tempo map for mapping frame timestamps to project ticks. */
  tempoMap?: TempoMap;
  /** Timeline start offset of `samples[0]` in seconds (default 0). */
  startOffsetSeconds?: number;
  /** Per-frame intentional non-chord overrides (keeps chromatic target). */
  nonChordOverrides?: Readonly<Record<number, boolean>>;
  /** Cooperative cancellation token. */
  signal?: { aborted: boolean };
}

export interface VocalPitchCorrectionResult {
  samples: Float32Array;
  formantPreserved: false;
  mode: "offline-render-to-new-take";
  measuredBeforeMeanAbsCents: number;
  measuredAfterMeanAbsCents: number;
  unvoicedFramesUntouched: number;
  correctedFrames: number;
}

const NOTE_NAMES = [
  "C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B",
] as const;

const MAJOR_INTERVALS = [0, 2, 4, 5, 7, 9, 11] as const;
const MINOR_INTERVALS = [0, 2, 3, 5, 7, 8, 10] as const;

const DEFAULTS = {
  frameSize: 2048,
  hopSize: 512,
  minHz: 75,
  maxHz: 1100,
  silenceRms: 0.012,
  minConfidence: 0.68,
  maxVoicedZcr: 0.38,
  yinThreshold: 0.16,
  keyRoot: "C",
  keyMode: "major" as const,
} as const;

const VIBRATO_MIN_HZ = 4.5;
const VIBRATO_MAX_HZ = 8.0;
const VIBRATO_MIN_DEPTH_CENTS = 15;
const VIBRATO_MIN_AUTOCORR = 0.45;
const SLIDE_MIN_TOTAL_CENTS = 35;
const MAX_STEP_CENTS_PER_HOP = 65;

const mod12 = (n: number): number => ((n % 12) + 12) % 12;
const clamp = (v: number, lo: number, hi: number): number =>
  Math.max(lo, Math.min(hi, v));
const hzToMidi = (hz: number): number => 69 + 12 * Math.log2(hz / 440);
export const vocalMidiToNoteName = (midi: number): string => {
  const r = Math.round(midi);
  return `${NOTE_NAMES[mod12(r)]}${Math.floor(r / 12) - 1}`;
};

export function isPitchedFrameState(state: VocalFrameState): boolean {
  return state === "voiced" || state === "vibrato" || state === "slide";
}

function computeRmsAndZcr(
  samples: Float32Array,
  start: number,
  end: number,
): { rms: number; rmsDb: number; zcr: number } {
  const len = end - start;
  if (len <= 0) return { rms: 0, rmsDb: -120, zcr: 0 };
  let sum = 0;
  for (let i = start; i < end; i++) sum += samples[i];
  const mean = sum / len;
  let energy = 0;
  let crossings = 0;
  let prev = samples[start] - mean;
  for (let i = start; i < end; i++) {
    const v = samples[i] - mean;
    energy += v * v;
    if (i > start && ((prev >= 0 && v < 0) || (prev < 0 && v >= 0))) {
      crossings++;
    }
    prev = v;
  }
  const rms = Math.sqrt(energy / len);
  const rmsDb = rms > 1e-6 ? 20 * Math.log10(rms) : -120;
  return {
    rms,
    rmsDb,
    zcr: len > 1 ? crossings / (len - 1) : 0,
  };
}

function buildScalePitchClasses(
  keyRoot: string,
  keyMode: "major" | "minor",
  manual?: readonly number[],
): number[] {
  if (manual && manual.length > 0) {
    const uniq = new Set<number>();
    for (const pc of manual) {
      if (Number.isFinite(pc)) uniq.add(mod12(Math.round(pc)));
    }
    return [...uniq].sort((a, b) => a - b);
  }
  let rootPc = 0;
  try {
    rootPc = pitchClass(keyRoot);
  } catch {
    rootPc = 0;
  }
  const intervals = keyMode === "major" ? MAJOR_INTERVALS : MINOR_INTERVALS;
  return intervals.map((step) => mod12(rootPc + step)).sort((a, b) => a - b);
}

function nearestMidiInPitchClasses(
  exactMidi: number,
  pitchClasses: readonly number[],
): number {
  if (pitchClasses.length === 0) return Math.round(exactMidi);
  const baseOct = Math.floor(exactMidi / 12);
  let best = Math.round(exactMidi);
  let bestDist = Infinity;
  for (let oct = baseOct - 1; oct <= baseOct + 1; oct++) {
    for (const pc of pitchClasses) {
      const candidate = oct * 12 + pc;
      const dist = Math.abs(candidate - exactMidi);
      if (dist < bestDist) {
        bestDist = dist;
        best = candidate;
      }
    }
  }
  return best;
}

function findChordAtTime(
  timeSeconds: number,
  chordClips: readonly ChordClip[],
  tempoMap: TempoMap,
): { symbol: string; pitchClasses: number[] } | null {
  if (timeSeconds < 0) return null;
  const tick = tempoMap.secondsToTick(timeSeconds);
  for (const clip of chordClips) {
    const clipEnd = clip.startTick + clip.lengthTicks;
    if (tick < clip.startTick || tick >= clipEnd) continue;
    const relTick = tick - clip.startTick;
    for (const ev of clip.chords) {
      if (relTick >= ev.tick && relTick < ev.tick + ev.durationTicks) {
        try {
          const parsed = parseChord(ev.symbol);
          const pcs = [...new Set([...parsed.notes, parsed.bass].map((n) => pitchClass(n)))];
          if (pcs.length > 0) return { symbol: ev.symbol, pitchClasses: pcs };
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

function classifySlides(
  frames: VocalPitchFrame[],
  hopSeconds: number,
): void {
  const minRun = Math.max(4, Math.round(0.05 / hopSeconds));
  let i = 0;
  while (i < frames.length) {
    if (frames[i].state !== "voiced" || frames[i].midi === null) {
      i++;
      continue;
    }
    let j = i;
    while (j < frames.length && frames[j].state === "voiced" && frames[j].midi !== null) {
      j++;
    }
    let s = i;
    while (s + minRun - 1 < j) {
      const firstDelta = ((frames[s + 1].midi as number) - (frames[s].midi as number)) * 100;
      // Skip steady frames and step changes. Scanning a sustained note from
      // every frame would otherwise make classification quadratic.
      if (Math.abs(firstDelta) < 1 || Math.abs(firstDelta) > 65) { s++; continue; }
      const sign = firstDelta >= 0 ? 1 : -1;
      let e = s + 1;
      while (e + 1 < j) {
        const d = ((frames[e + 1].midi as number) - (frames[e].midi as number)) * 100;
        if (d * sign > 0.3 && d * sign <= 65) e++;
        else break;
      }
      const span = e - s + 1;
      const totalCents = ((frames[e].midi as number) - (frames[s].midi as number)) * 100;
      if (span >= minRun && Math.abs(totalCents) > SLIDE_MIN_TOTAL_CENTS) {
        const rate = totalCents / Math.max(hopSeconds, (e - s) * hopSeconds);
        for (let k = s; k <= e; k++) {
          frames[k].state = "slide";
          frames[k].slideRateCentsPerSec = rate;
        }
        s = e + 1;
      } else {
        s++;
      }
    }
    i = j;
  }
}

function classifyVibrato(
  frames: VocalPitchFrame[],
  hopSeconds: number,
): void {
  const frameRate = 1 / hopSeconds;
  const winFrames = Math.max(16, Math.round(0.55 * frameRate));
  const minLag = Math.max(2, Math.floor(frameRate / VIBRATO_MAX_HZ));
  const maxLag = Math.ceil(frameRate / VIBRATO_MIN_HZ);
  if (maxLag >= winFrames - 2) return;

  const vibratoFlags = new Uint8Array(frames.length);
  const rates = new Float32Array(frames.length);
  const depths = new Float32Array(frames.length);
  const bestCorrs = new Float32Array(frames.length);
  bestCorrs.fill(-1);
  const step = Math.max(1, Math.floor(winFrames / 4));
  const corrs = new Float64Array(maxLag - minLag + 1);

  let runStart = 0;
  while (runStart < frames.length) {
    if (frames[runStart].state !== "voiced" || frames[runStart].midi === null) {
      runStart++;
      continue;
    }
    let runEnd = runStart + 1;
    while (
      runEnd < frames.length &&
      frames[runEnd].state === "voiced" &&
      frames[runEnd].midi !== null &&
      Math.abs(((frames[runEnd].midi as number) - (frames[runEnd - 1].midi as number)) * 100) <= MAX_STEP_CENTS_PER_HOP
    ) {
      runEnd++;
    }

    if (runEnd - runStart >= winFrames) {
      const lastStart = runEnd - winFrames;
      const starts: number[] = [];
      for (let s = runStart; s < lastStart; s += step) starts.push(s);
      starts.push(lastStart);

      for (const start of starts) {
        const meanX = (winFrames - 1) / 2;
        let meanY = 0;
        for (let k = 0; k < winFrames; k++) meanY += (frames[start + k].midi as number) * 100;
        meanY /= winFrames;

        let num = 0;
        let den = 0;
        for (let k = 0; k < winFrames; k++) {
          const dx = k - meanX;
          num += dx * ((frames[start + k].midi as number) * 100 - meanY);
          den += dx * dx;
        }
        const slope = den > 0 ? num / den : 0;
        const detrended = new Float64Array(winFrames);
        let minVal = Infinity;
        let maxVal = -Infinity;
        let energy = 0;
        for (let k = 0; k < winFrames; k++) {
          const y = (frames[start + k].midi as number) * 100 - (meanY + slope * (k - meanX));
          detrended[k] = y;
          if (y < minVal) minVal = y;
          if (y > maxVal) maxVal = y;
          energy += y * y;
        }
        const depthCents = (maxVal - minVal) / 2;
        if (depthCents <= VIBRATO_MIN_DEPTH_CENTS || energy <= 1e-6) continue;

        let bestLag = -1;
        let bestCorr = -1;
        for (let lag = minLag; lag <= maxLag; lag++) {
          let ac = 0;
          let e0 = 0;
          let e1 = 0;
          for (let k = 0; k + lag < winFrames; k++) {
            const a = detrended[k];
            const b = detrended[k + lag];
            ac += a * b;
            e0 += a * a;
            e1 += b * b;
          }
          const norm = Math.sqrt(e0 * e1);
          const corr = norm > 0 ? ac / norm : 0;
          corrs[lag - minLag] = corr;
          if (corr > bestCorr) {
            bestCorr = corr;
            bestLag = lag;
          }
        }
        if (bestLag > 0 && bestCorr >= VIBRATO_MIN_AUTOCORR) {
          let refinedLag = bestLag;
          if (bestLag > minLag && bestLag < maxLag) {
            const prevCorr = corrs[bestLag - 1 - minLag];
            const nextCorr = corrs[bestLag + 1 - minLag];
            const curv = prevCorr - 2 * bestCorr + nextCorr;
            if (curv < -1e-9) {
              refinedLag = bestLag + clamp((0.5 * (prevCorr - nextCorr)) / curv, -0.5, 0.5);
            }
          }
          const rateHz = clamp(frameRate / refinedLag, VIBRATO_MIN_HZ, VIBRATO_MAX_HZ);
          for (let k = start; k < start + winFrames; k++) {
            vibratoFlags[k] = 1;
            if (bestCorr >= bestCorrs[k]) {
              bestCorrs[k] = bestCorr;
              rates[k] = rateHz;
              depths[k] = depthCents;
            }
          }
        }
      }
    }
    runStart = runEnd;
  }

  for (let i = 0; i < frames.length; i++) {
    if (vibratoFlags[i] && frames[i].state === "voiced") {
      frames[i].state = "vibrato";
      frames[i].vibratoRateHz = rates[i];
      frames[i].vibratoDepthCents = depths[i];
    }
  }
}

export function analyzeVocalPitchTrace(
  samples: Float32Array,
  sampleRate: number,
  opts: AnalyzeVocalPitchOptions = {},
): VocalPitchTrace {
  const frameSize = Math.max(256, Math.round(opts.frameSize ?? DEFAULTS.frameSize));
  const hopSize = Math.max(64, Math.min(frameSize, Math.round(opts.hopSize ?? DEFAULTS.hopSize)));
  const minHz = opts.minHz ?? DEFAULTS.minHz;
  const maxHz = opts.maxHz ?? DEFAULTS.maxHz;
  const silenceRms = opts.silenceRms ?? DEFAULTS.silenceRms;
  const minConfidence = opts.minConfidence ?? DEFAULTS.minConfidence;
  const maxVoicedZcr = opts.maxVoicedZcr ?? DEFAULTS.maxVoicedZcr;
  const yinThreshold = opts.yinThreshold ?? DEFAULTS.yinThreshold;
  const targetMode: VocalPitchTargetMode = opts.targetMode ?? "song-key";
  const keyRoot = opts.keyRoot ?? DEFAULTS.keyRoot;
  const keyMode = opts.keyMode ?? DEFAULTS.keyMode;
  const startOffsetSeconds = opts.startOffsetSeconds ?? 0;

  const scalePitchClasses = buildScalePitchClasses(
    keyRoot,
    keyMode,
    targetMode === "manual-scale" ? opts.scalePitchClasses : undefined,
  );

  // Follow clip-local changes in the same project time domain as the harmony planner.
  const keyRegions = (opts.chordClips ?? []).flatMap(c => c.vocalKey && opts.tempoMap ? [{
    start: opts.tempoMap.tickToSeconds(c.startTick),
    end: opts.tempoMap.tickToSeconds(c.startTick + c.lengthTicks),
    pitches: buildScalePitchClasses(c.vocalKey.root, c.vocalKey.mode),
  }] : []);
  const frames: VocalPitchFrame[] = [];
  let aborted = false;
  let phraseId = 0;
  let silentGapFrames = 0;
  let inPhrase = false;

  if (samples.length > 0 && Number.isFinite(sampleRate) && sampleRate > 0) {
    const gapThresholdFrames = Math.max(3, Math.round((0.12 * sampleRate) / hopSize));
    let index = 0;
    for (let start = 0; start < samples.length; start += hopSize) {
      if (opts.signal?.aborted) {
        aborted = true;
        break;
      }
      const end = Math.min(samples.length, start + frameSize);
      const timeSeconds = start / sampleRate;
      // Detection needs several cycles. Gate on this hop alone to avoid
      // counting future voiced audio as part of a breath or silence.
      const { rms, rmsDb, zcr } = computeRmsAndZcr(samples, start, Math.min(start + hopSize, end));

      let state: VocalFrameState = "silence";
      let confidence = 0;
      let frequencyHz: number | null = null;
      let midi: number | null = null;
      let nearestMidi: number | null = null;
      let targetMidi: number | null = null;
      let targetNote: string | null = null;
      let centsError: number | null = null;
      let chordSymbol: string | null = null;
      const nonChordOverride = Boolean(opts.nonChordOverrides?.[index]);

      if (rms >= silenceRms) {
        const frameBuf = samples.subarray(start, end);
        const reading =
          frameBuf.length >= Math.min(frameSize, 512)
            ? detectPitch(frameBuf, sampleRate, {
                minHz,
                maxHz,
                threshold: yinThreshold,
                minRms: silenceRms * 0.5,
              })
            : null;

        if (!reading || reading.clarity < minConfidence || zcr > maxVoicedZcr) {
          state = "unvoiced";
          confidence = reading ? reading.clarity : 0;
        } else {
          state = "voiced";
          confidence = reading.clarity;
          frequencyHz = reading.frequency;
          midi = hzToMidi(reading.frequency);
          nearestMidi = Math.round(midi);

          const absoluteSec = startOffsetSeconds + timeSeconds;
          const localScale = targetMode === "manual-scale" ? scalePitchClasses :
            keyRegions.find(r => r.start <= absoluteSec && absoluteSec < r.end)?.pitches ?? scalePitchClasses;
          if (nonChordOverride || targetMode === "chromatic") {
            targetMidi = nearestMidi;
          } else if (
            targetMode === "current-chord" &&
            opts.chordClips &&
            opts.tempoMap
          ) {
            const chord = findChordAtTime(
              startOffsetSeconds + timeSeconds,
              opts.chordClips,
              opts.tempoMap,
            );
            if (chord) {
              chordSymbol = chord.symbol;
              targetMidi = nearestMidiInPitchClasses(midi, chord.pitchClasses);
            } else {
              targetMidi = nearestMidiInPitchClasses(midi, localScale);
            }
          } else {
            targetMidi = nearestMidiInPitchClasses(midi, localScale);
          }

          targetNote = vocalMidiToNoteName(targetMidi);
          centsError = (midi - targetMidi) * 100;
        }
      }

      if (state === "silence") {
        silentGapFrames++;
        if (inPhrase && silentGapFrames >= gapThresholdFrames) {
          inPhrase = false;
        }
      } else {
        if (!inPhrase) {
          phraseId++;
          inPhrase = true;
        }
        silentGapFrames = 0;
      }

      frames.push({
        index,
        startSample: start,
        endSample: end,
        timeSeconds,
        state,
        rms,
        rmsDb,
        zcr,
        confidence,
        frequencyHz,
        midi,
        nearestMidi,
        targetMidi,
        targetNote,
        centsError,
        targetSource: targetMode,
        chordSymbol,
        nonChordOverride,
        phraseId: inPhrase ? phraseId : 0,
        vibratoRateHz: null,
        vibratoDepthCents: null,
        slideRateCentsPerSec: null,
      });

      index++;
      if (end === samples.length && start + hopSize >= samples.length) break;
    }
  }

  if (!aborted && frames.length > 0 && Number.isFinite(sampleRate) && sampleRate > 0) {
    const hopSeconds = hopSize / sampleRate;
    classifyVibrato(frames, hopSeconds);
    classifySlides(frames, hopSeconds);
  }

  return {
    version: 1,
    sampleRate,
    sampleCount: samples.length,
    startOffsetSeconds,
    frameSize,
    hopSize,
    targetMode,
    keyRoot,
    keyMode,
    scalePitchClasses,
    aborted,
    frames,
  };
}

function sampleLinear(buf: Float32Array, pos: number): number {
  if (pos <= 0) return buf[0];
  const max = buf.length - 1;
  if (pos >= max) return buf[max];
  const i0 = Math.floor(pos);
  const frac = pos - i0;
  return buf[i0] + (buf[i0 + 1] - buf[i0]) * frac;
}

/**
 * Two complementary Hann windows crossfade read heads one detected period
 * apart. Advancing both from a shared phase avoids restarting each grain at
 * a fixed hop, which otherwise quantizes sustained harmonies to the hop rate.
 * A null ratio protects the entire unvoiced/overridden hop. Crossfades stay
 * inside voiced runs, with no forward shift of consonants into silent gaps.
 */
export function shiftVocalPeriods(
  samples: Float32Array,
  trace: VocalPitchTrace,
  ratioForFrame: (frame: VocalPitchFrame) => number | null,
  fill: "dry" | "silent",
): Float32Array {
  const out = fill === "dry" ? samples.slice() : new Float32Array(samples.length);
  const ratios = trace.frames.map(f => f.frequencyHz && isPitchedFrameState(f.state) ? ratioForFrame(f) : null);
  const fade = Math.min(trace.hopSize, Math.ceil(trace.sampleRate * 0.004));
  let phase = 0;
  for (const f of trace.frames) {
    const ratio = ratios[f.index];
    if (!ratio || !f.frequencyHz) { phase = 0; continue; }
    const period = trace.sampleRate / f.frequencyHz;
    const step = (ratio - 1) / period;
    const first = !ratios[f.index - 1];
    const last = !ratios[f.index + 1];
    const end = Math.min(samples.length, f.startSample + trace.hopSize);
    for (let i = f.startSample; i < end; i++) {
      const a = i + phase * period;
      const b = a - period;
      const w = a >= samples.length - 1 ? 0 : b < 0 ? 1 : 0.5 + 0.5 * Math.cos(phase * Math.PI);
      const wet = sampleLinear(samples, a) * w + sampleLinear(samples, b) * (1 - w);
      const blend = Math.min(1, first ? (i - f.startSample) / fade : 1, last ? (end - i - 1) / fade : 1);
      out[i] += blend * (wet - out[i]);
      phase += step;
      phase -= Math.floor(phase);
    }
  }
  return out;
}

function measureMeanAbsCents(
  samples: Float32Array,
  sampleRate: number,
  trace: VocalPitchTrace,
  overrides: Readonly<Record<number, boolean>>,
  useTrace = false,
): number {
  let sum = 0;
  let count = 0;
  // Use the same bounded sample of analysis windows before and after.
  const stride = Math.max(1, Math.ceil(trace.frames.length / 256));
  for (let i = 0; i < trace.frames.length; i += stride) {
    const frame = trace.frames[i];
    if (!isPitchedFrameState(frame.state) || frame.targetMidi === null || frame.nonChordOverride || overrides[frame.index]) {
      continue;
    }
    if (useTrace && frame.centsError !== null) {
      sum += Math.abs(frame.centsError);
      count++;
      continue;
    }
    const seg = samples.subarray(frame.startSample, frame.endSample);
    const reading = detectPitch(seg, sampleRate, {
      minHz: DEFAULTS.minHz,
      maxHz: DEFAULTS.maxHz,
      threshold: 0.2,
      minRms: DEFAULTS.silenceRms * 0.5,
    });
    if (!reading) continue;
    const err = Math.abs((hzToMidi(reading.frequency) - frame.targetMidi) * 100);
    sum += err;
    count++;
  }
  return count > 0 ? sum / count : 0;
}

function estimateLinearSlope(arr: Float64Array, start: number, end: number): number {
  const n = end - start;
  if (n < 2) return 0;
  const meanX = (n - 1) / 2;
  let meanY = 0;
  for (let i = 0; i < n; i++) meanY += arr[start + i];
  meanY /= n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    const dx = i - meanX;
    num += dx * (arr[start + i] - meanY);
    den += dx * dx;
  }
  return den > 0 ? num / den : 0;
}

function computeVibratoBaselineErrors(
  trace: VocalPitchTrace,
): { centsError: Float64Array; hasBaseline: Uint8Array } {
  const frames = trace.frames;
  const centsError = new Float64Array(frames.length);
  const hasBaseline = new Uint8Array(frames.length);
  const hopSeconds = trace.hopSize / Math.max(1, trace.sampleRate);
  const frameRate = 1 / Math.max(1e-6, hopSeconds);

  let s0 = 0;
  while (s0 < frames.length) {
    if (frames[s0].state !== "vibrato" || frames[s0].midi === null) {
      s0++;
      continue;
    }
    let s1 = s0 + 1;
    while (
      s1 < frames.length &&
      frames[s1].state === "vibrato" &&
      frames[s1].midi !== null &&
      frames[s1].chordSymbol === frames[s0].chordSymbol &&
      Math.abs(((frames[s1].midi as number) - (frames[s1 - 1].midi as number)) * 100) <= MAX_STEP_CENTS_PER_HOP
    ) {
      s1++;
    }

    const len = s1 - s0;
    const midis = new Float64Array(len);
    const rateValues: number[] = [];
    const candidateTargets = new Set<number>();
    for (let i = 0; i < len; i++) {
      const f = frames[s0 + i];
      midis[i] = f.midi as number;
      if (f.vibratoRateHz !== null && Number.isFinite(f.vibratoRateHz)) {
        rateValues.push(f.vibratoRateHz);
      }
      if (f.targetMidi !== null && !f.nonChordOverride) {
        candidateTargets.add(f.targetMidi);
      }
    }

    let rateHz = 5.5;
    if (rateValues.length > 0) {
      rateValues.sort((a, b) => a - b);
      const mid = rateValues.length >> 1;
      rateHz = rateValues.length % 2 === 1
        ? rateValues[mid]
        : (rateValues[mid - 1] + rateValues[mid]) / 2;
    }
    rateHz = clamp(rateHz, VIBRATO_MIN_HZ, VIBRATO_MAX_HZ);
    const periodFrames = frameRate / rateHz;
    const baseline = new Float64Array(len);

    // A symmetric Hann window spanning two vibrato periods has a zero at the
    // fundamental vibrato rate and preserves linear pitch drift with zero lag.
    const hannRadius = Math.floor(periodFrames);
    if (len >= 2 * hannRadius + 1 && periodFrames > 1) {
      const minC = hannRadius;
      const maxC = len - 1 - hannRadius;
      for (let c = minC; c <= maxC; c++) {
        let wSum = 0;
        let ySum = 0;
        for (let d = -hannRadius; d <= hannRadius; d++) {
          const w = Math.abs(d) < periodFrames ? 0.5 * (1 + Math.cos((Math.PI * d) / periodFrames)) : 0;
          wSum += w;
          ySum += w * midis[c + d];
        }
        baseline[c] = wSum > 0 ? ySum / wSum : midis[c];
      }
      const slopeSpan = Math.min(maxC - minC + 1, Math.max(2, Math.round(2 * periodFrames)));
      const leftSlope = maxC > minC ? estimateLinearSlope(baseline, minC, minC + slopeSpan) : 0;
      const rightSlope = maxC > minC ? estimateLinearSlope(baseline, maxC - slopeSpan + 1, maxC + 1) : 0;
      for (let c = 0; c < minC; c++) baseline[c] = baseline[minC] + leftSlope * (c - minC);
      for (let c = maxC + 1; c < len; c++) baseline[c] = baseline[maxC] + rightSlope * (c - maxC);
    } else if (len >= Math.ceil(periodFrames) && periodFrames > 1) {
      const h = Math.max(0, Math.floor((periodFrames - 1) / 2));
      const edgeW = Math.max(0, (periodFrames - (2 * h + 1)) / 2);
      const pad = edgeW > 0 ? h + 1 : h;
      const minC = pad;
      const maxC = len - 1 - pad;
      if (minC <= maxC) {
        for (let c = minC; c <= maxC; c++) {
          let sum = 0;
          let wSum = 0;
          for (let d = -h; d <= h; d++) {
            sum += midis[c + d];
            wSum += 1;
          }
          if (edgeW > 0) {
            sum += edgeW * (midis[c - h - 1] + midis[c + h + 1]);
            wSum += 2 * edgeW;
          }
          baseline[c] = sum / wSum;
        }
        for (let c = 0; c < minC; c++) baseline[c] = baseline[minC];
        for (let c = maxC + 1; c < len; c++) baseline[c] = baseline[maxC];
      } else {
        let sum = 0;
        for (let i = 0; i < len; i++) sum += midis[i];
        baseline.fill(sum / len);
      }
    } else {
      let sum = 0;
      for (let i = 0; i < len; i++) sum += midis[i];
      baseline.fill(sum / len);
    }

    const targets = [...candidateTargets];
    for (let i = 0; i < len; i++) {
      const f = frames[s0 + i];
      if (f.targetMidi === null) continue;
      let targetMidi = f.targetMidi;
      if (targets.length > 0) {
        let bestTarget = targets[0];
        let bestDist = Math.abs(baseline[i] - bestTarget);
        for (let t = 1; t < targets.length; t++) {
          const dist = Math.abs(baseline[i] - targets[t]);
          if (dist < bestDist) {
            bestDist = dist;
            bestTarget = targets[t];
          }
        }
        targetMidi = bestTarget;
      }
      centsError[s0 + i] = (baseline[i] - targetMidi) * 100;
      hasBaseline[s0 + i] = 1;
    }

    s0 = s1;
  }

  return { centsError, hasBaseline };
}

export function correctVocalPitchOffline(
  samples: Float32Array,
  sampleRate: number,
  trace: VocalPitchTrace,
  params: PitchCorrectionParams,
): VocalPitchCorrectionResult {
  const unvoicedFramesUntouched = trace.frames.reduce(
    (acc, f) => acc + (f.state === "unvoiced" || f.state === "silence" ? 1 : 0),
    0,
  );
  const beforeMean = measureMeanAbsCents(samples, sampleRate, trace, params.overrides, true);

  if (trace.aborted || params.bypass || !params.enabled || samples.length === 0 || trace.frames.length === 0) {
    return {
      samples: samples.slice(),
      formantPreserved: false,
      mode: "offline-render-to-new-take",
      measuredBeforeMeanAbsCents: beforeMean,
      measuredAfterMeanAbsCents: beforeMean,
      unvoicedFramesUntouched,
      correctedFrames: 0,
    };
  }

  const amount = clamp(params.amount, 0, 100) / 100;
  const timeResponseMs = clamp(params.timeResponseMs, 5, 250);
  const toleranceCents = clamp(params.toleranceCents, 0, 50);
  const maxShift = clamp(params.maxShiftSemitones, 0.5, 4);
  const preserveExpression = Boolean(params.preserveExpression);
  const vibratoBaselines = preserveExpression ? computeVibratoBaselineErrors(trace) : null;

  const hopMs = (trace.hopSize / sampleRate) * 1000;
  const emaAlpha = 1 - Math.exp(-hopMs / timeResponseMs);
  let smoothedShiftSemitones = 0;
  let correctedFrames = 0;
  const result = shiftVocalPeriods(samples, trace, (frame) => {
    if (frame.index && !isPitchedFrameState(trace.frames[frame.index - 1].state)) {
      smoothedShiftSemitones = 0;
    }
    const overridden = Boolean(params.overrides[frame.index]) || frame.nonChordOverride;
    const eligible =
      isPitchedFrameState(frame.state) &&
      !overridden &&
      frame.centsError !== null &&
      frame.frequencyHz !== null &&
      frame.targetMidi !== null;

    if (eligible && preserveExpression && frame.state === "slide") {
      if (Math.abs(smoothedShiftSemitones) <= 1e-4) return null;
      correctedFrames++;
      return 2 ** (smoothedShiftSemitones / 12);
    }

    const effectiveCentsError =
      vibratoBaselines && frame.state === "vibrato" && vibratoBaselines.hasBaseline[frame.index]
        ? vibratoBaselines.centsError[frame.index]
        : frame.centsError;

    let targetShift = 0;
    if (eligible && effectiveCentsError !== null && Math.abs(effectiveCentsError) > toleranceCents) {
      targetShift = clamp(
        -(effectiveCentsError / 100) * amount,
        -maxShift,
        maxShift,
      );
    }

    if (eligible) {
      smoothedShiftSemitones =
        smoothedShiftSemitones + emaAlpha * (targetShift - smoothedShiftSemitones);
    } else {
      smoothedShiftSemitones = 0;
    }
    if (!eligible || Math.abs(smoothedShiftSemitones) <= 1e-4) return null;
    correctedFrames++;
    return 2 ** (smoothedShiftSemitones / 12);
  }, "dry");

  const afterMean = measureMeanAbsCents(result, sampleRate, trace, params.overrides);

  return {
    samples: result,
    formantPreserved: false,
    mode: "offline-render-to-new-take",
    measuredBeforeMeanAbsCents: beforeMean,
    measuredAfterMeanAbsCents: afterMean,
    unvoicedFramesUntouched,
    correctedFrames,
  };
}
