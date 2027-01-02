import type { SyncedDelay } from "./delaySync.ts";
import { createDcBlocker } from "./dcBlocker.ts";
import { syncedDelaySeconds } from "./automation.ts";
import { applyExtendedStudioChain, BUTTERWORTH_Q_DB, hasExtendedCompressor, type ExtendedStudioFx } from "./ampRack.ts";
// Pure Web Audio API channel-strip plugins, presets, and shared DSP chain builder.
// Zero DOM dependencies — usable by both Track Channels (mix.ts) and Live Input Monitoring (liveInput.ts).

export type PluginKey =
  | "hpf"
  | "low"
  | "mid"
  | "high"
  | "drive"
  | "compression"
  | "chorus"
  | "delay"
  | "reverb";

export type PluginCategory = "eq" | "drive" | "dynamics" | "modulation" | "time";

export interface PluginDefinition {
  readonly key: PluginKey;
  readonly label: string;
  readonly shortLabel: string;
  readonly category: PluginCategory;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly defaultValue: number;
  readonly unit: "Hz" | "dB" | "%";
  readonly description: string;
}

export const PLUGIN_DEFINITIONS: readonly PluginDefinition[] = [
  {
    key: "hpf",
    label: "Low Cut (HPF)",
    shortLabel: "HPF",
    category: "eq",
    min: 0,
    max: 400,
    step: 5,
    defaultValue: 0,
    unit: "Hz",
    description: "High-pass filter (0 = off) to clean up guitar rumble and vocal mic mud.",
  },
  {
    key: "low",
    label: "Low EQ",
    shortLabel: "Low",
    category: "eq",
    min: -12,
    max: 12,
    step: 0.5,
    defaultValue: 0,
    unit: "dB",
    description: "Low-shelf equalizer at 200 Hz.",
  },
  {
    key: "mid",
    label: "Mid EQ",
    shortLabel: "Mid",
    category: "eq",
    min: -12,
    max: 12,
    step: 0.5,
    defaultValue: 0,
    unit: "dB",
    description: "Mid-band bell equalizer centered at 1200 Hz.",
  },
  {
    key: "high",
    label: "High EQ",
    shortLabel: "High",
    category: "eq",
    min: -12,
    max: 12,
    step: 0.5,
    defaultValue: 0,
    unit: "dB",
    description: "High-shelf equalizer at 4000 Hz.",
  },
  {
    key: "drive",
    label: "Amp / Tube Drive",
    shortLabel: "Drive",
    category: "drive",
    min: 0,
    max: 100,
    step: 1,
    defaultValue: 0,
    unit: "%",
    description: "Warm asymmetric soft-clipping saturation with 4.5 kHz cabinet roll-off and auto makeup gain.",
  },
  {
    key: "compression",
    label: "Compressor",
    shortLabel: "Comp",
    category: "dynamics",
    min: 0,
    max: 100,
    step: 1,
    defaultValue: 0,
    unit: "%",
    description: "Single-knob studio dynamics compressor.",
  },
  {
    key: "chorus",
    label: "Stereo Chorus",
    shortLabel: "Chorus",
    category: "modulation",
    min: 0,
    max: 100,
    step: 1,
    defaultValue: 0,
    unit: "%",
    description: "LFO-modulated short delay chorus (~15 ms ± 4 ms at 0.8 Hz).",
  },
  {
    key: "delay",
    label: "Delay",
    shortLabel: "Delay",
    category: "time",
    min: 0,
    max: 100,
    step: 1,
    defaultValue: 0,
    unit: "%",
    description: "Parallel feedback echo send (320 ms).",
  },
  {
    key: "reverb",
    label: "Reverb",
    shortLabel: "Reverb",
    category: "time",
    min: 0,
    max: 100,
    step: 1,
    defaultValue: 0,
    unit: "%",
    description: "Parallel convolution room reverb send.",
  },
] as const;

export const PLUGIN_RANGES: Record<PluginKey, readonly [number, number]> = {
  hpf: [0, 400],
  low: [-12, 12],
  mid: [-12, 12],
  high: [-12, 12],
  drive: [0, 100],
  compression: [0, 100],
  chorus: [0, 100],
  delay: [0, 100],
  reverb: [0, 100],
};

export type PluginEffects = Partial<Record<PluginKey, number>>;

export const FX_PRESETS = {
  flat: {},
  "clean-guitar": { hpf: 80, low: 1, mid: -1, high: 2, compression: 25, reverb: 22 },
  "warm-tube": { hpf: 90, low: 2, mid: 2, high: 1, drive: 42, compression: 35, reverb: 18 },
  "indie-chorus": { hpf: 85, high: 3, drive: 15, chorus: 55, delay: 28, reverb: 35 },
  "ambient-shimmer": { hpf: 100, high: 2, chorus: 40, delay: 45, reverb: 68 },
  "vocal-strip": { hpf: 110, low: -2, mid: 3, high: 3, compression: 50, delay: 12, reverb: 24 },
  "punchy-drums": { low: 3, high: 2, drive: 18, compression: 60, reverb: 10 },
  "lofi-tape": { hpf: 120, low: 2, high: -6, drive: 32, chorus: 30, reverb: 28 },
} as const satisfies Record<string, Record<string, number> & PluginEffects>;

export type FxPresetId = keyof typeof FX_PRESETS;

export const FX_PRESET_LABELS: Record<FxPresetId, string> = {
  flat: "Reset / Flat",
  "clean-guitar": "Clean Acoustic/DI",
  "warm-tube": "Warm Tube Amp",
  "indie-chorus": "Indie Chorus Guitar",
  "ambient-shimmer": "Ambient Wash",
  "vocal-strip": "Vocal Presence",
  "punchy-drums": "Punchy Kit",
  "lofi-tape": "Lo-Fi Tape",
};

export interface PluginChainHandle {
  readonly syncedDelays: readonly SyncedDelay[];
  readonly cabinetIrFallback: boolean;
  /** Returns true when the amp input stage is clipping (>= -0.5 dBFS). */
  isAmpClipping?: () => boolean;
  disconnect(): void;
  getGainReductionDb?: () => number;
  nodeCount?: number;
}

const DRIVE_CURVE_SAMPLES = 2048;
const driveCurveCache = new Map<number, Float32Array<ArrayBuffer>>();

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

function readParam(fx: Record<string, number | string | boolean | undefined>, key: PluginKey): number {
  const raw = fx[key];
  if (typeof raw !== "number" || !Number.isFinite(raw)) return 0;
  const [min, max] = PLUGIN_RANGES[key];
  return clamp(raw, min, max);
}

/**
 * Generates (and caches by integer amount 0..100) a warm asymmetric soft-clipping
 * transfer curve for WaveShaperNode. Positive half-cycles saturate slightly earlier
 * than negative half-cycles for even-order tube harmonics, with DC offset removed.
 */
export function makeDriveCurve(amount: number): Float32Array<ArrayBuffer> {
  const key = Math.round(clamp(amount, 0, 100));
  const cached = driveCurveCache.get(key);
  if (cached) return cached;

  const curve: Float32Array<ArrayBuffer> = new Float32Array(new ArrayBuffer(DRIVE_CURVE_SAMPLES * 4));
  const lastIndex = DRIVE_CURVE_SAMPLES - 1;

  if (key === 0) {
    for (let i = 0; i < DRIVE_CURVE_SAMPLES; i++) {
      curve[i] = (i * 2) / lastIndex - 1;
    }
    driveCurveCache.set(key, curve);
    return curve;
  }

  const normAmt = key / 100;
  // Smoothly ramp pre-gain from gentle warmth (1.5x) up to rich tube saturation (~19x)
  const k = 1 + normAmt * 18;
  // Slight positive bias introduces 2nd-order even harmonics; subtract dc so f(0) === 0
  const bias = 0.12 * normAmt;
  const dc = Math.tanh(k * bias);
  const posPeak = Math.abs(Math.tanh(k * (1 + bias)) - dc);
  const negPeak = Math.abs(Math.tanh(k * (-1 + bias)) - dc);
  const scale = Math.max(posPeak, negPeak) || 1;

  for (let i = 0; i < DRIVE_CURVE_SAMPLES; i++) {
    const x = (i * 2) / lastIndex - 1;
    curve[i] = (Math.tanh(k * (x + bias)) - dc) / scale;
  }

  driveCurveCache.set(key, curve);
  return curve;
}

/**
 * Builds the complete channel-strip DSP graph between `input` and `output`:
 *   input -> [HPF] -> [Low/Mid/High EQ] -> [Drive + 4.5 kHz Cab LPF + Makeup] ->
 *   [Compressor] -> [Modulated Chorus] -> output (+ parallel Delay & Reverb sends)
 *
 * Calling `disconnect()` stops all internal LFO oscillators and disconnects every
 * created node plus targeted connections from `input`, leaving zero leaked resources.
 */
export function buildPluginChain(
  ctx: BaseAudioContext,
  input: AudioNode,
  output: AudioNode,
  fx: Record<string, number | string | boolean | undefined>,
  makeImpulse: (ctx: BaseAudioContext) => AudioBuffer,
  bpm = 120,
  options?: {
    irBuffers?: ReadonlyMap<string, AudioBuffer>;
    offlineReverb?: { input: ConvolverNode; gain: number };
  },
): PluginChainHandle {
  const nodes: AudioNode[] = [];
  const oscillators: OscillatorNode[] = [];
  const inputTargets: AudioNode[] = [];
  let legacyComp: DynamicsCompressorNode | null = null;

  const track = <T extends AudioNode>(node: T): T => {
    nodes.push(node);
    return node;
  };

  const connect = (from: AudioNode, to: AudioNode): AudioNode => {
    from.connect(to);
    if (from === input) inputTargets.push(to);
    return to;
  };

  let last: AudioNode = input;
  const bypassEq = fx.bypassEq === true;
  const bypassAmp = fx.bypassAmp === true;
  const bypassComp = fx.bypassComp === true;
  const bypassMod = fx.bypassMod === true;
  const bypassSpace = fx.bypassSpace === true;

  // 1. High-Pass Filter (Low Cut) — removes mud/rumble before EQ, drive, and dynamics
  const hpf = readParam(fx, "hpf");
  if (hpf > 0 && !bypassEq) {
    const filter = track(ctx.createBiquadFilter());
    filter.type = "highpass";
    filter.frequency.value = clamp(hpf, 20, 400);
    filter.Q.value = fx.calibratedDSP === true ? BUTTERWORTH_Q_DB : Math.SQRT1_2;
    last = connect(last, filter);
  }

  // 2. Parametric EQ (Low Shelf 200 Hz, Sweepable Mid Bell, High Shelf 4000 Hz, Presence Bell)
  if (!bypassEq) {
    const low = readParam(fx, "low");
    if (low !== 0) {
      const filter = track(ctx.createBiquadFilter());
      filter.type = "lowshelf";
      filter.frequency.value = 200;
      filter.gain.value = low;
      last = connect(last, filter);
    }

    const mid = readParam(fx, "mid");
    if (mid !== 0) {
      const filter = track(ctx.createBiquadFilter());
      const midFreq = typeof fx.midFreq === "number" && Number.isFinite(fx.midFreq) ? fx.midFreq : 1200;
      const midQ = typeof fx.midQ === "number" && Number.isFinite(fx.midQ) ? fx.midQ : 1.0;
      filter.type = "peaking";
      filter.frequency.value = clamp(midFreq, 200, Math.min(6000, ctx.sampleRate * 0.45));
      filter.Q.value = clamp(midQ, 0.3, 8);
      filter.gain.value = mid;
      last = connect(last, filter);
    }

    const high = readParam(fx, "high");
    if (high !== 0) {
      const filter = track(ctx.createBiquadFilter());
      filter.type = "highshelf";
      filter.frequency.value = 4000;
      filter.gain.value = high;
      last = connect(last, filter);
    }

    if (typeof fx.presence === "number" && Number.isFinite(fx.presence) && fx.presence !== 0) {
      const presence = track(ctx.createBiquadFilter());
      const hz = typeof fx.presenceHz === "number" && Number.isFinite(fx.presenceHz) ? fx.presenceHz : 3600;
      presence.type = "peaking";
      presence.frequency.value = clamp(hz, 1000, Math.min(8000, ctx.sampleRate * 0.45));
      presence.gain.value = clamp(fx.presence, -12, 12);
      presence.Q.value = 1.2;
      last = connect(last, presence);
    }
  }

  // 3. Amp / Tube Drive (asymmetric soft-clipper + DC blocker + 4.5 kHz cabinet LPF + auto makeup attenuation)
  const drive = readParam(fx, "drive");
  if (drive > 0 && !bypassAmp) {
    const shaper = track(ctx.createWaveShaper());
    shaper.curve = makeDriveCurve(drive);
    shaper.oversample = "2x";

    const cab = track(ctx.createBiquadFilter());
    cab.type = "lowpass";
    cab.frequency.value = 4500;
    cab.Q.value = fx.calibratedDSP === true ? BUTTERWORTH_Q_DB : Math.SQRT1_2;

    const makeup = track(ctx.createGain());
    makeup.gain.value = 1 / (1 + (drive / 100) * 1.4);

    last = connect(last, shaper);
    if (fx.calibratedDSP === true && Math.round(drive) > 0) last = connect(last, track(createDcBlocker(ctx)));
    last = connect(last, cab);
    last = connect(last, makeup);
  }

  // 4. Legacy Studio Compressor (skipped when pro compressor is active or bypassed)
  const compression = readParam(fx, "compression");
  const proComp = hasExtendedCompressor(fx as ExtendedStudioFx);
  if (compression > 0 && !proComp && !bypassComp) {
    const comp = track(ctx.createDynamicsCompressor());
    comp.threshold.value = -8 - 0.3 * compression;
    comp.ratio.value = 1 + compression / 12;
    comp.attack.value = 0.01;
    comp.release.value = 0.18;
    legacyComp = comp;
    last = connect(last, comp);
  }

  // 5. Modulated Chorus (~15 ms ± 4 ms at 0.8 Hz)
  const chorus = readParam(fx, "chorus");
  if (chorus > 0 && !bypassMod) {
    const wet = chorus / 100;
    const sumNode = track(ctx.createGain());

    const dryGain = track(ctx.createGain());
    dryGain.gain.value = 1 - wet * 0.35;

    const wetGain = track(ctx.createGain());
    wetGain.gain.value = wet * 0.55;

    const chorusDelay = track(ctx.createDelay(0.05));
    chorusDelay.delayTime.value = 0.015;

    const lfo = track(ctx.createOscillator());
    lfo.type = "sine";
    lfo.frequency.value = 0.8;

    const lfoDepth = track(ctx.createGain());
    lfoDepth.gain.value = 0.004;

    lfo.connect(lfoDepth);
    lfoDepth.connect(chorusDelay.delayTime);
    oscillators.push(lfo);
    lfo.start();

    connect(last, dryGain);
    dryGain.connect(sumNode);

    connect(last, chorusDelay);
    chorusDelay.connect(wetGain);
    wetGain.connect(sumNode);

    last = sumNode;
  }

  // 6. Extended studio chain (amp sims, LPF, tape, VCA/Opto/FET comp, phaser, extended delay)
  // Placed BEFORE per-track parallel delay/reverb sends so amped & compressed tone feeds space tails.
  const hasExtended = Boolean(
    (typeof fx.amp === "string" && fx.amp !== "off" && !bypassAmp) ||
    (typeof fx.cabModel === "string" && fx.cabModel !== "auto" && fx.cabModel !== "off" && !fx.cabBypass && !bypassAmp) ||
    (proComp && fx.compression !== 0 && !bypassComp) ||
    (typeof fx.tape === "number" && fx.tape > 0 && !bypassAmp) ||
    (typeof fx.phaser === "number" && fx.phaser > 0 && !bypassMod) ||
    (typeof fx.delayMix === "number" && fx.delayMix > 0 && !bypassSpace) ||
    (typeof fx.lpf === "number" && fx.lpf < 20000 && !bypassEq),
  );
  let extChain: ReturnType<typeof applyExtendedStudioChain> | undefined;
  if (hasExtended) {
    const postExt = track(ctx.createGain());
    extChain = applyExtendedStudioChain(ctx, last, postExt, { ...fx, limiter: false } as ExtendedStudioFx, bpm, options);
    last = postExt;
  }

  // Route dry + per-track sends through the same final ceiling limiter.
  const sum = fx.limiter === true ? track(ctx.createGain()) : output;
  connect(last, sum);

  const syncedDelays = extChain?.syncedDelay ? [extChain.syncedDelay] : [];
  // 7. Parallel Delay Send (legacy slider; tempo-synced when delaySync is true)
  const delayAmt = readParam(fx, "delay");
  if (delayAmt > 0 && !bypassSpace) {
    const delayNode = track(ctx.createDelay(2.0));
    const division = (fx as ExtendedStudioFx).delayDivision ?? "1/8";
    delayNode.delayTime.value = fx.delaySync ? syncedDelaySeconds(bpm, division) : 0.32;
    if (fx.delaySync) syncedDelays.push({ param: delayNode.delayTime, division });

    const send = track(ctx.createGain());
    send.gain.value = delayAmt / 125;

    const feedback = track(ctx.createGain());
    feedback.gain.value = 0.3;

    connect(last, send);
    send.connect(delayNode);
    delayNode.connect(sum);
    delayNode.connect(feedback);
    feedback.connect(delayNode);
  }

  // 8. Parallel Reverb Send (per-track room insert when fx.reverb > 0; shares 1 impulse buffer per ctx)
  const reverbAmt = readParam(fx, "reverb");
  if (reverbAmt > 0 && !bypassSpace) {
    const send = track(ctx.createGain());
    send.gain.value = reverbAmt / 100;
    connect(last, send);
    const pool = options?.offlineReverb;
    if (pool) {
      send.gain.value *= pool.gain;
      send.connect(pool.input);
    } else {
      const room = track(ctx.createConvolver());
      room.buffer = makeImpulse(ctx);
      send.connect(room);
      room.connect(sum);
    }
  }

  const ceiling = sum === output ? undefined : applyExtendedStudioChain(ctx, sum, output, { limiter: true }, bpm);

  let disconnected = false;
  return {
    syncedDelays,
    cabinetIrFallback: extChain?.cabinetIrFallback ?? false,
    nodeCount: nodes.length + (extChain?.nodeCount ?? 0) + (ceiling?.nodeCount ?? 0),
    getGainReductionDb() {
      if (disconnected) return 0;
      const extGr = extChain?.getGainReductionDb() ?? 0;
      const legGr = legacyComp && typeof legacyComp.reduction === "number" && Number.isFinite(legacyComp.reduction)
        ? legacyComp.reduction : 0;
      return Math.min(0, extGr, legGr);
    },
    isAmpClipping() {
      if (disconnected) return false;
      return extChain?.isAmpClipping?.() ?? false;
    },
    disconnect() {
      if (disconnected) return;
      disconnected = true;
      extChain?.disconnect();
      ceiling?.disconnect();

      for (const osc of oscillators) {
        try {
          osc.stop();
        } catch {
          // Ignore if already stopped or context is closed/offline
        }
      }
      for (const target of inputTargets) {
        try {
          input.disconnect(target);
        } catch {
          // Ignore if already disconnected
        }
      }
      for (const node of nodes) {
        try {
          node.disconnect();
        } catch {
          // Ignore if already disconnected
        }
      }
    },
  };
}


/**
 * Computes the exact combined frequency response (in dB) of the active EQ stages
 * (HPF, Low Shelf 200 Hz, Mid Bell midFreq/midQ, High Shelf 4 kHz, Presence Bell, LPF)
 * using the standard RBJ Audio EQ Cookbook biquad transfer functions matching Web Audio BiquadFilterNode.
 */
function biquadMagDb(
  type: "highpass" | "lowpass" | "lowshelf" | "highshelf" | "peaking",
  f0: number,
  Q: number,
  gainDb: number,
  freq: number,
  sr: number,
): number {
  const w0 = (2 * Math.PI * Math.min(f0, sr * 0.45)) / sr;
  const cosW0 = Math.cos(w0);
  const sinW0 = Math.sin(w0);
  const A = Math.pow(10, gainDb / 40);
  const alpha = sinW0 / (2 * Math.max(0.1, Q));
  let b0 = 1, b1 = 0, b2 = 0, a0 = 1, a1 = 0, a2 = 0;

  if (type === "highpass") {
    b0 = (1 + cosW0) / 2; b1 = -(1 + cosW0); b2 = (1 + cosW0) / 2;
    a0 = 1 + alpha; a1 = -2 * cosW0; a2 = 1 - alpha;
  } else if (type === "lowpass") {
    b0 = (1 - cosW0) / 2; b1 = 1 - cosW0; b2 = (1 - cosW0) / 2;
    a0 = 1 + alpha; a1 = -2 * cosW0; a2 = 1 - alpha;
  } else if (type === "peaking") {
    b0 = 1 + alpha * A; b1 = -2 * cosW0; b2 = 1 - alpha * A;
    a0 = 1 + alpha / A; a1 = -2 * cosW0; a2 = 1 - alpha / A;
  } else if (type === "lowshelf") {
    const sq = 2 * Math.sqrt(A) * (sinW0 / Math.SQRT2);
    b0 = A * ((A + 1) - (A - 1) * cosW0 + sq);
    b1 = 2 * A * ((A - 1) - (A + 1) * cosW0);
    b2 = A * ((A + 1) - (A - 1) * cosW0 - sq);
    a0 = (A + 1) + (A - 1) * cosW0 + sq;
    a1 = -2 * ((A - 1) + (A + 1) * cosW0);
    a2 = (A + 1) + (A - 1) * cosW0 - sq;
  } else if (type === "highshelf") {
    const sq = 2 * Math.sqrt(A) * (sinW0 / Math.SQRT2);
    b0 = A * ((A + 1) + (A - 1) * cosW0 + sq);
    b1 = -2 * A * ((A - 1) + (A + 1) * cosW0);
    b2 = A * ((A + 1) + (A - 1) * cosW0 - sq);
    a0 = (A + 1) - (A - 1) * cosW0 + sq;
    a1 = 2 * ((A - 1) - (A + 1) * cosW0);
    a2 = (A + 1) - (A - 1) * cosW0 - sq;
  }

  const w = (2 * Math.PI * freq) / sr;
  const cosW = Math.cos(w), sinW = Math.sin(w);
  const cos2W = Math.cos(2 * w), sin2W = Math.sin(2 * w);
  const numRe = (b0 + b1 * cosW + b2 * cos2W) / a0;
  const numIm = (-b1 * sinW - b2 * sin2W) / a0;
  const denRe = (1 + (a1 / a0) * cosW + (a2 / a0) * cos2W);
  const denIm = (-(a1 / a0) * sinW - (a2 / a0) * sin2W);
  const magSq = (numRe * numRe + numIm * numIm) / Math.max(1e-18, denRe * denRe + denIm * denIm);
  return 10 * Math.log10(Math.max(1e-12, magSq));
}

export function computeEqResponseCurve(
  fx: Record<string, number | string | boolean | undefined>,
  frequencies: readonly number[],
  sampleRate = 48000,
): number[] {
  if (fx.bypassEq === true) return frequencies.map(() => 0);
  // Match the actual resonance on older strips, including their peak at cutoff.
  const cutQ = fx.calibratedDSP === true ? Math.SQRT1_2 : 10 ** (Math.SQRT1_2 / 20);
  const hpf = readParam(fx, "hpf");
  const low = readParam(fx, "low");
  const mid = readParam(fx, "mid");
  const midFreq = typeof fx.midFreq === "number" && Number.isFinite(fx.midFreq) ? clamp(fx.midFreq, 200, 6000) : 1200;
  const midQ = typeof fx.midQ === "number" && Number.isFinite(fx.midQ) ? clamp(fx.midQ, 0.3, 8) : 1.0;
  const high = readParam(fx, "high");
  const presence = typeof fx.presence === "number" && Number.isFinite(fx.presence) ? clamp(fx.presence, -12, 12) : 0;
  const presenceHz = typeof fx.presenceHz === "number" && Number.isFinite(fx.presenceHz) ? clamp(fx.presenceHz, 1000, 8000) : 3600;
  const lpf = typeof fx.lpf === "number" && Number.isFinite(fx.lpf) ? clamp(fx.lpf, 1200, 20000) : 20000;

  return frequencies.map((f) => {
    let db = 0;
    if (hpf > 0) db += biquadMagDb("highpass", clamp(hpf, 20, 400), cutQ, 0, f, sampleRate);
    if (low !== 0) db += biquadMagDb("lowshelf", 200, Math.SQRT1_2, low, f, sampleRate);
    if (mid !== 0) db += biquadMagDb("peaking", midFreq, midQ, mid, f, sampleRate);
    if (high !== 0) db += biquadMagDb("highshelf", 4000, Math.SQRT1_2, high, f, sampleRate);
    if (presence !== 0) db += biquadMagDb("peaking", presenceHz, 1.2, presence, f, sampleRate);
    if (lpf < 20000) db += biquadMagDb("lowpass", lpf, cutQ, 0, f, sampleRate);
    return Math.max(-36, Math.min(24, db));
  });
}
