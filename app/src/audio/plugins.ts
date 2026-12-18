import { inputPedals, drivePedals } from "./pedals.ts";
import { applyExtendedStudioChain, hasExtendedCompressor, type ExtendedStudioFx } from "./ampRack.ts";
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
  disconnect(): void;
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
 *   input -> [HPF] -> [Gate/Wah] -> [EQ] -> [Boost/Fuzz] -> [Drive + Cab] ->
 *   [Compressor] -> [Chorus] -> [Extended rack] (+ parallel Delay & Reverb sends)
 *   -> [Limiter] -> output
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
): PluginChainHandle {
  const nodes: AudioNode[] = [];
  const oscillators: OscillatorNode[] = [];
  const inputTargets: AudioNode[] = [];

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

  // 1. High-Pass Filter (Low Cut) — removes mud/rumble before EQ, drive, and dynamics
  const hpf = readParam(fx, "hpf");
  if (hpf > 0) {
    const filter = track(ctx.createBiquadFilter());
    filter.type = "highpass";
    filter.frequency.value = clamp(hpf, 20, 400);
    filter.Q.value = Math.SQRT1_2;
    last = connect(last, filter);
  }

  const graph = {ctx, track, connect, oscillators};
  last = inputPedals(graph, last, fx as ExtendedStudioFx);

  // 2. 3-Band EQ (Low Shelf 200 Hz, Mid Bell 1200 Hz, High Shelf 4000 Hz)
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
    filter.type = "peaking";
    filter.frequency.value = 1200;
    filter.Q.value = 1.0;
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

  // A sweepable bell, bypassed by default for existing projects.
  if (typeof fx.presence === "number" && Number.isFinite(fx.presence) && fx.presence !== 0) {
    const presence = track(ctx.createBiquadFilter());
    const hz = typeof fx.presenceHz === "number" && Number.isFinite(fx.presenceHz) ? fx.presenceHz : 3600;
    presence.type = "peaking";
    presence.frequency.value = clamp(hz, 1000, Math.min(8000, ctx.sampleRate * 0.45));
    presence.gain.value = clamp(fx.presence, -12, 12);
    presence.Q.value = 1.2;
    last = connect(last, presence);
  }

  last = drivePedals(graph, last, fx as ExtendedStudioFx);

  // 3. Stompbox Overdrive / Distortion (voiced by optional driveModel: tube-od / klon-clean / rat-hard / metal-high)
  const drive = readParam(fx, "drive");
  if (drive > 0) {
    const driveMode = typeof fx.driveModel === "string" ? fx.driveModel : undefined;
    if (driveMode === "klon-clean") {
      // Transparent clean-blend overdrive with 1 kHz upper-mid push
      const sum = track(ctx.createGain());
      const cleanBlend = track(ctx.createGain());
      cleanBlend.gain.value = 0.42;
      connect(last, cleanBlend);
      cleanBlend.connect(sum);

      const midPush = track(ctx.createBiquadFilter());
      midPush.type = "peaking";
      midPush.frequency.value = 1000;
      midPush.Q.value = 1.0;
      midPush.gain.value = 2.5;
      connect(last, midPush);

      const shaper = track(ctx.createWaveShaper());
      shaper.curve = makeDriveCurve(Math.round(drive * 0.85));
      shaper.oversample = "2x";
      midPush.connect(shaper);

      const cab = track(ctx.createBiquadFilter());
      cab.type = "lowpass";
      cab.frequency.value = 5400;
      cab.Q.value = Math.SQRT1_2;
      shaper.connect(cab);

      const wetTrim = track(ctx.createGain());
      wetTrim.gain.value = 0.65 / (1 + (drive / 100) * 1.15);
      cab.connect(wetTrim);
      wetTrim.connect(sum);
      last = sum;
    } else if (driveMode === "rat-hard") {
      // Hard-clipping diode distortion with classic 3.8 kHz filter rolloff
      const preCut = track(ctx.createBiquadFilter());
      preCut.type = "highpass";
      preCut.frequency.value = 110;
      last = connect(last, preCut);

      const shaper = track(ctx.createWaveShaper());
      const k = 1 + (drive / 100) * 26;
      const curve = new Float32Array(new ArrayBuffer(DRIVE_CURVE_SAMPLES * 4));
      for (let i = 0; i < DRIVE_CURVE_SAMPLES; i++) {
        const x = (i * 2) / (DRIVE_CURVE_SAMPLES - 1) - 1;
        curve[i] = clamp(Math.tanh(k * x * 1.15), -0.68, 0.68) / 0.68;
      }
      shaper.curve = curve;
      shaper.oversample = "2x";

      const cab = track(ctx.createBiquadFilter());
      cab.type = "lowpass";
      cab.frequency.value = 3900;
      cab.Q.value = 0.9;

      const makeup = track(ctx.createGain());
      makeup.gain.value = 1 / (1 + (drive / 100) * 1.55);

      last = connect(last, shaper);
      last = connect(last, cab);
      last = connect(last, makeup);
    } else if (driveMode === "metal-high") {
      // Tight high-gain distortion with pre-cut, mid scoop, and 3.2 kHz bite
      const preCut = track(ctx.createBiquadFilter());
      preCut.type = "highpass";
      preCut.frequency.value = 155;
      last = connect(last, preCut);

      const shaper = track(ctx.createWaveShaper());
      shaper.curve = makeDriveCurve(Math.min(100, Math.round(drive * 1.15)));
      shaper.oversample = "2x";

      const scoop = track(ctx.createBiquadFilter());
      scoop.type = "peaking";
      scoop.frequency.value = 750;
      scoop.Q.value = 1.1;
      scoop.gain.value = -3.2;

      const bite = track(ctx.createBiquadFilter());
      bite.type = "peaking";
      bite.frequency.value = 3200;
      bite.Q.value = 1.2;
      bite.gain.value = 2.4;

      const cab = track(ctx.createBiquadFilter());
      cab.type = "lowpass";
      cab.frequency.value = 4300;
      cab.Q.value = 1.0;

      const makeup = track(ctx.createGain());
      makeup.gain.value = 1 / (1 + (drive / 100) * 1.65);

      last = connect(last, shaper);
      last = connect(last, scoop);
      last = connect(last, bite);
      last = connect(last, cab);
      last = connect(last, makeup);
    } else {
      if (driveMode === "tube-od") {
        // Classic Tube Screamer 140 Hz pre-cut + 720 Hz vocal mid-hump
        const preCut = track(ctx.createBiquadFilter());
        preCut.type = "highpass";
        preCut.frequency.value = 140;
        last = connect(last, preCut);

        const midHump = track(ctx.createBiquadFilter());
        midHump.type = "peaking";
        midHump.frequency.value = 720;
        midHump.Q.value = 1.1;
        midHump.gain.value = 3.2;
        last = connect(last, midHump);
      }

      const shaper = track(ctx.createWaveShaper());
      shaper.curve = makeDriveCurve(drive);
      shaper.oversample = "2x";

      const cab = track(ctx.createBiquadFilter());
      cab.type = "lowpass";
      cab.frequency.value = 4500;
      cab.Q.value = Math.SQRT1_2;

      const makeup = track(ctx.createGain());
      // Compensate for RMS gain rise from soft-clipping so headroom stays controlled
      makeup.gain.value = 1 / (1 + (drive / 100) * 1.4);

      last = connect(last, shaper);
      last = connect(last, cab);
      last = connect(last, makeup);
    }
  }

  // 4. Studio Compressor
  const compression = readParam(fx, "compression");
  const proComp = hasExtendedCompressor(fx as ExtendedStudioFx);
  if (compression > 0 && !proComp) {
    const comp = track(ctx.createDynamicsCompressor());
    comp.threshold.value = -8 - 0.3 * compression;
    comp.ratio.value = 1 + compression / 12;
    comp.attack.value = 0.01;
    comp.release.value = 0.18;
    last = connect(last, comp);
  }

  // 5. Modulated Chorus (~15 ms ± 4 ms at 0.8 Hz, blended dry/wet inline before sends)
  const chorus = readParam(fx, "chorus");
  if (chorus > 0) {
    const wet = chorus / 100;
    const sum = track(ctx.createGain());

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
    dryGain.connect(sum);

    connect(last, chorusDelay);
    chorusDelay.connect(wetGain);
    wetGain.connect(sum);

    last = sum;
  }

  // Route all sends through the same final limiter as the dry channel.
  const sum = fx.limiter === true ? track(ctx.createGain()) : output;

  // 6. Parallel Delay Send
  const delayAmt = readParam(fx, "delay");
  if (delayAmt > 0) {
    const delayNode = track(ctx.createDelay());
    delayNode.delayTime.value = 0.32;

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

  // 7. Parallel Reverb Send (voiced by optional reverbModel: room / spring / plate / hall / shimmer)
  const reverbAmt = readParam(fx, "reverb");
  if (reverbAmt > 0) {
    const room = track(ctx.createConvolver());
    room.buffer = makeImpulse(ctx);

    const send = track(ctx.createGain());
    send.gain.value = reverbAmt / 100;

    connect(last, send);
    send.connect(room);

    const revMode = typeof fx.reverbModel === "string" ? fx.reverbModel : "room";
    let revOut: AudioNode = room;
    if (revMode === "spring") {
      const hp = track(ctx.createBiquadFilter());
      hp.type = "highpass";
      hp.frequency.value = 260;
      const drip = track(ctx.createBiquadFilter());
      drip.type = "peaking";
      drip.frequency.value = 1650;
      drip.Q.value = 1.6;
      drip.gain.value = 3.2;
      const lp = track(ctx.createBiquadFilter());
      lp.type = "lowpass";
      lp.frequency.value = 3800;
      revOut.connect(hp);
      hp.connect(drip);
      drip.connect(lp);
      revOut = lp;
    } else if (revMode === "plate") {
      const hp = track(ctx.createBiquadFilter());
      hp.type = "highpass";
      hp.frequency.value = 180;
      const sheen = track(ctx.createBiquadFilter());
      sheen.type = "highshelf";
      sheen.frequency.value = 4200;
      sheen.gain.value = 2.8;
      revOut.connect(hp);
      hp.connect(sheen);
      revOut = sheen;
    } else if (revMode === "hall") {
      const hp = track(ctx.createBiquadFilter());
      hp.type = "highpass";
      hp.frequency.value = 110;
      const warm = track(ctx.createBiquadFilter());
      warm.type = "lowpass";
      warm.frequency.value = 3400;
      revOut.connect(hp);
      hp.connect(warm);
      revOut = warm;
    } else if (revMode === "shimmer") {
      const hp = track(ctx.createBiquadFilter());
      hp.type = "highpass";
      hp.frequency.value = 220;
      const air = track(ctx.createBiquadFilter());
      air.type = "highshelf";
      air.frequency.value = 5000;
      air.gain.value = 4.5;
      revOut.connect(hp);
      hp.connect(air);
      revOut = air;
    }
    revOut.connect(sum);
  }

  // Optional Wave 7 extended studio chain (amp sims, VCA/Opto/FET comp, LPF, tape, phaser, delay, limiter)
  const hasExtended = Boolean(
    (typeof fx.amp === "string" && fx.amp !== "off") ||
    (proComp && fx.compression !== 0) ||
    (typeof fx.tape === "number" && fx.tape > 0) ||
    (typeof fx.flanger === "number" && fx.flanger > 0) ||
    (typeof fx.tremolo === "number" && fx.tremolo > 0) ||
    (typeof fx.phaser === "number" && fx.phaser > 0) ||
    (typeof fx.delayMix === "number" && fx.delayMix > 0) ||
    (typeof fx.lpf === "number" && fx.lpf < 20000),
  );
  let extChain: { disconnect: () => void } | undefined;
  if (hasExtended) {
    extChain = applyExtendedStudioChain(ctx, last, sum, { ...fx, limiter: false } as ExtendedStudioFx);
  } else {
    // Main dry/processed channel path to output
    connect(last, sum);
  }
  const ceiling = sum === output ? undefined : applyExtendedStudioChain(ctx, sum, output, { limiter: true });

  let disconnected = false;
  return {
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
