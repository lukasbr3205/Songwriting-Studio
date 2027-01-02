/**
 * Wave 06 Professional Mixing Suite Devices:
 * 1. `pocket.mix.comp`      — Musical Compressor (VCA / Opto / FET models preserved)
 * 2. `pocket.mix.multiband` — 3-Band Multiband Compressor (LR4 + AP2 phase-matched neutral crossovers + soloBand)
 * 3. `pocket.mix.deesser`   — Split-Band De-Esser with Detector Audition
 * 4. `pocket.mix.transient` — Dual-Envelope Transient Shaper (Attack & Sustain)
 * 5. `pocket.mix.limiter`   — Final Limiter (Honest Zero-Latency Sample-Peak Brickwall)
 * 6. `pocket.mix.saturator` — Harmonic Saturator with Automatic RMS Output Compensation
 * 7. `pocket.mix.stereo`    — Stereo Width M/S Matrix (0–200%, Mono Check, Zero Fake Gain Boost)
 */
import { makeTubeCurve } from "../ampRack.ts";
import { wireDriveOutput } from "../dcBlocker.ts";
import { scheduleDeviceParam } from "./paramSchedule.ts";
import type {
  DeviceCapabilities,
  DeviceDefinition,
  DeviceProcessor,
  ParameterDescriptor,
  DeviceHostContext,
  PluginInstance,
  PluginParamValue,
} from "./types.ts";

export const MIX_COMP_TYPE_ID = "pocket.mix.comp" as const;
export const MIX_MULTIBAND_TYPE_ID = "pocket.mix.multiband" as const;
export const MIX_DEESSER_TYPE_ID = "pocket.mix.deesser" as const;
export const MIX_TRANSIENT_TYPE_ID = "pocket.mix.transient" as const;
export const MIX_LIMITER_TYPE_ID = "pocket.mix.limiter" as const;
export const MIX_SATURATOR_TYPE_ID = "pocket.mix.saturator" as const;
export const MIX_STEREO_TYPE_ID = "pocket.mix.stereo" as const;

const PARAM_TC = 0.015;
const BYPASS_TC = 0.012;

const MIX_CAPS: DeviceCapabilities = {
  syncFastPath: true,
  asyncPrepare: false,
  offlineCapable: true,
  liveInputSafe: true,
  automatable: true,
  reportsLatency: true,
  reportsTail: true,
  supportsMidi: false,
};

function clamp(v: number, lo: number, hi: number): number {
  if (!Number.isFinite(v)) return lo;
  return Math.max(lo, Math.min(hi, v));
}

function dbToGain(db: number): number {
  return Math.pow(10, db / 20);
}

function safeFreq(ctx: BaseAudioContext, hz: number): number {
  return clamp(hz, 20, Math.min(20000, ctx.sampleRate * 0.45));
}

function setSmooth(param: AudioParam, value: number, atTime: number, isOffline: boolean, tc = PARAM_TC): void {
  if (!Number.isFinite(value)) return;
  if (isOffline) {
    param.setValueAtTime(value, atTime);
    return;
  }
  const ap = param as AudioParam & { cancelAndHoldAtTime?: (t: number) => void };
  if (typeof ap.cancelAndHoldAtTime === "function") ap.cancelAndHoldAtTime(atTime);
  else param.cancelScheduledValues(atTime);
  param.setTargetAtTime(value, atTime, tc);
}

type MapValue = (v: number) => number;
type Binding = { control: AudioParam; map: MapValue; exponential: boolean };

// The native compressor has lookahead. Keep all audio on the direct path and
// apply a stereo-linked gain computed by an undelayed, audio-rate sidechain.
// The fast detector catches onsets. The slow one holds gain reduction on tails.
export function dynamicsGraph(host: DeviceHostContext, initial: PluginInstance, def: DeviceDefinition) {
  const ctx = host.context;
  const nodes: AudioNode[] = [];
  const sources: ConstantSourceNode[] = [];
  const own = <T extends AudioNode>(n: T): T => { nodes.push(n); return n; };
  const gain = (value = 1) => {
    const n = own(ctx.createGain());
    n.gain.value = value;
    return n;
  };
  const shape = (fn: MapValue, size = 3) => {
    const n = own(ctx.createWaveShaper());
    n.curve = Float32Array.from({ length: size }, (_, i) => fn(2 * i / (size - 1) - 1));
    n.oversample = "none";
    return n;
  };
  const input = gain(), output = gain();
  const dry = gain(initial.bypass ? 1 : 0), wet = gain(initial.bypass ? 0 : 1);
  input.connect(dry).connect(output);
  wet.connect(output);
  let bypass = initial.bypass;
  const values: Record<string, PluginParamValue> = {};
  for (const p of def.parameters) values[p.id] = initial.params[p.id] ?? p.defaultValue;
  const bindings = new Map<string, Binding[]>();
  const grReaders: (() => number)[] = [];
  function bind(key: string | number, control: AudioParam, map: MapValue = v => v, exponential = false) {
    if (typeof key === "number") { control.value = map(key); return; }
    control.value = map(Number(values[key]));
    const group = bindings.get(key) ?? [];
    group.push({ control, map, exponential });
    bindings.set(key, group);
  }
  function compressor(src: AudioNode, threshold: number | string, ratio: number | string,
    attack: number | string, release: number | string, knee: number | string,
    maps: { ratio?: MapValue; threshold?: MapValue; time?: MapValue; meter?: boolean | (() => boolean) } = {}) {
    const detector = (time: number | string) => {
      const f = own(ctx.createBiquadFilter());
      f.type = "lowpass";
      f.Q.value = 20 * Math.log10(0.5);
      bind(time, f.frequency, seconds => 1 / (Math.PI * Math.max(0.001, maps.time?.(seconds) ?? seconds)));
      return f;
    };
    const fast = detector(attack), slow = detector(release);
    fast.channelCount = 1;
    fast.channelCountMode = "explicit";
    if (host.calibratedDSP) {
      // Rectify each channel, then link at max(|L|, |R|) = |L| + max(0, |R| - |L|).
      // A mono input has a silent second splitter output. Only the detector is split.
      const channels = own(ctx.createChannelSplitter(2));
      src.connect(gain(1 / 8)).connect(shape(Math.abs)).connect(channels);
      const difference = shape(v => Math.max(0, v));
      channels.connect(difference, 1);
      channels.connect(gain(-1), 0).connect(difference);
      channels.connect(fast, 0);
      difference.connect(fast);
    } else {
      src.connect(gain(1 / 8)).connect(shape(Math.abs)).connect(fast);
    }
    fast.connect(slow);
    // max(fast, slow) = fast + max(0, slow - fast)
    const hold = shape(v => Math.max(0, v));
    fast.connect(gain(-1)).connect(hold);
    slow.connect(hold);
    // Scale rectified mean to sinusoidal peak and convert to dB.
    const level = shape(v => 20 * Math.log10(Math.max(1e-5, v * 4 * Math.PI)), 32769);
    fast.connect(level);
    hold.connect(level);
    const above = gain();
    level.connect(above);
    const ref = own(ctx.createConstantSource());
    sources.push(ref);
    bind(threshold, ref.offset, v => -(maps.threshold?.(v) ?? v));
    ref.connect(above);
    ref.start();
    const reduction = gain();
    // Hard knee reduction, plus a quadratic correction inside the knee width.
    above.connect(gain(1 / 128)).connect(shape(v => Math.max(0, v) * 128)).connect(reduction);
    if (knee !== 0) {
      const normalize = gain(), restore = gain();
      const width = (v: number) => clamp(v + (values.model === "opto" ? 6 : values.model === "fet" ? -4 : 0), 0, 40);
      bind(knee, normalize.gain, v => 2 / Math.max(0.01, width(v)));
      bind(knee, restore.gain, width);
      above.connect(normalize).connect(shape(v => (1 - Math.abs(v)) ** 2 / 8, 257)).connect(restore).connect(reduction);
    }
    bind(ratio, reduction.gain, v => (1 / clamp(maps.ratio?.(v) ?? v, 1, 20) - 1) / 128);
    // Observe the actual attenuation control immediately before its dB-to-gain
    // conversion. No analyser or meter buffer is needed for offline rendering.
    const meter = maps.meter;
    if (meter && !host.isOffline && typeof ctx.createAnalyser === "function") {
      const tap = own(ctx.createAnalyser());
      tap.fftSize = 2048;
      const samples = new Float32Array(tap.fftSize);
      reduction.connect(tap);
      grReaders.push(() => {
        if (meter !== true && !meter()) return 0;
        tap.getFloatTimeDomainData(samples);
        let min = 0;
        for (const v of samples) if (v < min && Number.isFinite(v)) min = v;
        return min * 128;
      });
    }
    const attenuator = gain(1);
    reduction.connect(shape(v => dbToGain(Math.min(0, v * 128)) - 1, 4097)).connect(attenuator.gain);
    src.connect(attenuator);
    return attenuator;
  }
  function finish(tail: number, switchMode?: (at: number, immediate: boolean) => void): DeviceProcessor {
    let disposed = false;
    switchMode?.(ctx.currentTime, true);
    const apply = (id: string, at: number) => {
      for (const b of bindings.get(id) ?? []) setSmooth(b.control, b.map(Number(values[id])), at, host.isOffline);
    };
    return {
      instanceId: initial.instanceId, typeId: def.typeId, input, output,
      updateParam(id, value, at = ctx.currentTime) {
        if (disposed) return;
        values[id] = value;
        apply(id, at);
        if (id === "model") apply("knee", at);
        if (id === "audition" || id === "soloBand") switchMode?.(at, host.isOffline);
      },
      scheduleAutomation(id, frames, start) {
        if (disposed || !frames.length) return;
        for (const b of bindings.get(id) ?? []) {
          scheduleDeviceParam(b.control, frames, start ?? frames[0].time, b.map, b.exponential);
        }
      },
      cancelScheduled(at = ctx.currentTime) {
        if (disposed) return;
        for (const [key, group] of bindings) {
          for (const b of group) b.control.cancelScheduledValues(at);
          apply(key, at);
        }
      },
      setBypass(next, at = ctx.currentTime) {
        if (disposed) return;
        bypass = next;
        setSmooth(dry.gain, next ? 1 : 0, at, host.isOffline, BYPASS_TC);
        setSmooth(wet.gain, next ? 0 : 1, at, host.isOffline, BYPASS_TC);
      },
      getState: () => ({ ...initial, bypass, params: { ...values } }),
      getLatencySamples: () => 0,
      getTailSeconds: () => tail,
      getGainReductionDb() {
        if (disposed || bypass || ctx.state !== "running") return 0;
        let minGr = 0;
        for (const read of grReaders) {
          const gr = read();
          if (gr < minGr) minGr = gr;
        }
        return minGr;
      },
      dispose() {
        if (disposed) return;
        disposed = true;
        for (const n of sources) n.stop();
        for (const n of nodes) n.disconnect();
      },
    };
  }
  // Derive both reciprocal gains from a single control in dB. Smoothing
  // opposite linear gains independently boosts even signals far below threshold.
  function ceilingGains(normalize: GainNode, restore: GainNode) {
    const control = own(ctx.createConstantSource());
    sources.push(control);
    bind("ceiling", control.offset, db => -db / 12);
    control.connect(shape(v => dbToGain(12 * v), 2049)).connect(normalize.gain);
    control.connect(shape(v => dbToGain(-12 * v), 2049)).connect(restore.gain);
    control.start();
  }
  return { input, wet, compressor, bind, gain, own, shape, values, finish, ceilingGains };
}

const satCompCache = new Map<number, number>();
export function computeSaturatorAutoGain(drivePct: number): number {
  const key = Math.round(clamp(drivePct, 0, 100));
  const hit = satCompCache.get(key);
  if (hit !== undefined) return hit;
  if (key === 0) {
    satCompCache.set(0, 1);
    return 1;
  }
  const curve = makeTubeCurve(key / 100, true);
  const n = 1024;
  const refAmp = dbToGain(-12);
  let refSq = 0;
  let wetSq = 0;
  for (let i = 0; i < n; i++) {
    const x = refAmp * Math.sin((2 * Math.PI * i) / n);
    const idx = Math.round(((x + 1) * 0.5) * (curve.length - 1));
    const y = curve[clamp(idx, 0, curve.length - 1)];
    refSq += x * x;
    wetSq += y * y;
  }
  const refRms = Math.sqrt(refSq / n);
  const wetRms = Math.sqrt(wetSq / n);
  const gain = wetRms > 1e-6 ? clamp(refRms / wetRms, 0.1, 1.5) : 1;
  satCompCache.set(key, gain);
  return gain;
}

// ============================================================================
// 1. Musical Compressor (pocket.mix.comp) — Preserves VCA / Opto / FET models
// ============================================================================
const MIX_COMP_PARAMS: readonly ParameterDescriptor[] = [
  {
    id: "model",
    label: "Model",
    type: "enum",
    unit: "enum",
    valueDomain: "physical",
    defaultValue: "vca",
    enumValues: [
      { value: "vca", label: "VCA Bus Glue" },
      { value: "opto", label: "Opto Smooth Leveler" },
      { value: "fet", label: "FET Fast Punch" },
    ],
    scaling: "stepped",
    automatable: false,
  },
  { id: "threshold", label: "Threshold", type: "number", unit: "dB", valueDomain: "physical", min: -48, max: 0, step: 0.5, defaultValue: -18, scaling: "db", automatable: true, smoothingSeconds: PARAM_TC },
  { id: "ratio", label: "Ratio", type: "number", unit: ":1", valueDomain: "physical", min: 1, max: 20, step: 0.1, defaultValue: 3.5, scaling: "log", automatable: true, smoothingSeconds: PARAM_TC },
  { id: "attack", label: "Attack", type: "number", unit: "s", valueDomain: "physical", min: 0.001, max: 0.1, step: 0.001, defaultValue: 0.015, scaling: "log", automatable: true, smoothingSeconds: PARAM_TC },
  { id: "release", label: "Release", type: "number", unit: "s", valueDomain: "physical", min: 0.05, max: 0.8, step: 0.005, defaultValue: 0.16, scaling: "log", automatable: true, smoothingSeconds: PARAM_TC },
  { id: "knee", label: "Knee", type: "number", unit: "dB", valueDomain: "physical", min: 0, max: 40, step: 1, defaultValue: 12, scaling: "linear", automatable: true, smoothingSeconds: PARAM_TC },
  { id: "makeup", label: "Makeup", type: "number", unit: "dB", valueDomain: "physical", min: 0, max: 12, step: 0.25, defaultValue: 1.5, scaling: "db", automatable: true, smoothingSeconds: PARAM_TC },
];

export const MIX_COMP_DEFINITION: DeviceDefinition = {
  typeId: MIX_COMP_TYPE_ID,
  name: "Musical Compressor",
  shortName: "Mix Comp",
  vendor: "Pocket Rehearsal",
  category: "dynamics",
  kind: "effect",
  version: 1,
  channelLayouts: ["mono", "stereo"],
  capabilities: MIX_CAPS,
  parameters: MIX_COMP_PARAMS,
  createProcessor(host: DeviceHostContext, initialState: PluginInstance): DeviceProcessor {
    const g = dynamicsGraph(host, initialState, MIX_COMP_DEFINITION);
    const makeup = g.gain();
    g.bind("makeup", makeup.gain, dbToGain, true);
    g.compressor(g.input, "threshold", "ratio", "attack", "release", "knee", { meter: true }).connect(makeup).connect(g.wet);
    return g.finish(0);
  },
};

// ============================================================================
// 2. 3-Band Multiband Compressor (pocket.mix.multiband) — Neutral LR4 + AP2
// ============================================================================
const MIX_MULTIBAND_PARAMS: readonly ParameterDescriptor[] = [
  { id: "lowXover", label: "Low Xover", type: "number", unit: "Hz", valueDomain: "physical", min: 60, max: 800, step: 1, defaultValue: 200, scaling: "log", automatable: true, smoothingSeconds: 0.02 },
  { id: "highXover", label: "High Xover", type: "number", unit: "Hz", valueDomain: "physical", min: 1000, max: 10000, step: 1, defaultValue: 2500, scaling: "log", automatable: true, smoothingSeconds: 0.02 },
  { id: "lowThreshold", label: "Low Thresh", type: "number", unit: "dB", valueDomain: "physical", min: -48, max: 0, step: 0.5, defaultValue: -18, scaling: "db", automatable: true, smoothingSeconds: PARAM_TC },
  { id: "lowRatio", label: "Low Ratio", type: "number", unit: ":1", valueDomain: "physical", min: 1, max: 20, step: 0.1, defaultValue: 1, scaling: "log", automatable: true, smoothingSeconds: PARAM_TC },
  { id: "lowGain", label: "Low Gain", type: "number", unit: "dB", valueDomain: "physical", min: -18, max: 18, step: 0.25, defaultValue: 0, scaling: "db", automatable: true, smoothingSeconds: PARAM_TC },
  { id: "midThreshold", label: "Mid Thresh", type: "number", unit: "dB", valueDomain: "physical", min: -48, max: 0, step: 0.5, defaultValue: -18, scaling: "db", automatable: true, smoothingSeconds: PARAM_TC },
  { id: "midRatio", label: "Mid Ratio", type: "number", unit: ":1", valueDomain: "physical", min: 1, max: 20, step: 0.1, defaultValue: 1, scaling: "log", automatable: true, smoothingSeconds: PARAM_TC },
  { id: "midGain", label: "Mid Gain", type: "number", unit: "dB", valueDomain: "physical", min: -18, max: 18, step: 0.25, defaultValue: 0, scaling: "db", automatable: true, smoothingSeconds: PARAM_TC },
  { id: "highThreshold", label: "High Thresh", type: "number", unit: "dB", valueDomain: "physical", min: -48, max: 0, step: 0.5, defaultValue: -18, scaling: "db", automatable: true, smoothingSeconds: PARAM_TC },
  { id: "highRatio", label: "High Ratio", type: "number", unit: ":1", valueDomain: "physical", min: 1, max: 20, step: 0.1, defaultValue: 1, scaling: "log", automatable: true, smoothingSeconds: PARAM_TC },
  { id: "highGain", label: "High Gain", type: "number", unit: "dB", valueDomain: "physical", min: -18, max: 18, step: 0.25, defaultValue: 0, scaling: "db", automatable: true, smoothingSeconds: PARAM_TC },
  {
    id: "soloBand",
    label: "Solo Band",
    type: "enum",
    unit: "enum",
    valueDomain: "physical",
    defaultValue: "none",
    enumValues: [
      { value: "none", label: "All Bands" },
      { value: "low", label: "Solo Low" },
      { value: "mid", label: "Solo Mid" },
      { value: "high", label: "Solo High" },
    ],
    scaling: "stepped",
    automatable: false,
  },
];

export const MIX_MULTIBAND_DEFINITION: DeviceDefinition = {
  typeId: MIX_MULTIBAND_TYPE_ID,
  name: "3-Band Multiband Compressor",
  shortName: "Multiband",
  vendor: "Pocket Rehearsal",
  category: "dynamics",
  kind: "effect",
  version: 1,
  channelLayouts: ["mono", "stereo"],
  capabilities: MIX_CAPS,
  parameters: MIX_MULTIBAND_PARAMS,
  createProcessor(host: DeviceHostContext, initialState: PluginInstance): DeviceProcessor {
    const g = dynamicsGraph(host, initialState, MIX_MULTIBAND_DEFINITION);
    const butter = (type: BiquadFilterType, xover: string) => {
      const f = g.own(host.context.createBiquadFilter());
      f.type = type;
      f.Q.value = type === "allpass" ? Math.SQRT1_2 : 20 * Math.log10(Math.SQRT1_2);
      g.bind(xover, f.frequency, hz => safeFreq(host.context, hz));
      return f;
    };
    const split = (src: AudioNode, type: "lowpass" | "highpass", xover: string) =>
      src.connect(butter(type, xover)).connect(butter(type, xover));
    // LR4 split at the actual displayed frequencies. The matching AP2 on
    // the low band keeps the second crossover phase coherent at unity.
    const low = split(g.input, "lowpass", "lowXover").connect(butter("allpass", "highXover"));
    const upper = split(g.input, "highpass", "lowXover");
    const mid = split(upper, "lowpass", "highXover");
    const high = split(upper, "highpass", "highXover");
    const band = (name: string, src: AudioNode, attack: number, release: number) => {
      const level = g.gain(), gate = g.gain();
      g.bind(name + "Gain", level.gain, dbToGain, true);
      const meter = () => g.values.soloBand === "none" || g.values.soloBand === name;
      g.compressor(src, name + "Threshold", name + "Ratio", attack, release, 12, { meter })
        .connect(level).connect(gate).connect(g.wet);
      return { meter, gate };
    };
    const bands = [band("low", low, .025, .25), band("mid", mid, .012, .15), band("high", high, .005, .09)];
    return g.finish(.25, (at, immediate) => {
      for (const { meter, gate } of bands) {
        setSmooth(gate.gain, meter() ? 1 : 0, at, immediate);
      }
    });
  },
};

// ============================================================================
// 3. Split-Band De-Esser (pocket.mix.deesser) with Detector Audition
// ============================================================================
const MIX_DEESSER_PARAMS: readonly ParameterDescriptor[] = [
  { id: "freq", label: "Frequency", type: "number", unit: "Hz", valueDomain: "physical", min: 2000, max: 12000, step: 10, defaultValue: 6500, scaling: "log", automatable: true, smoothingSeconds: 0.02 },
  { id: "threshold", label: "Threshold", type: "number", unit: "dB", valueDomain: "physical", min: -48, max: 0, step: 0.5, defaultValue: -24, scaling: "db", automatable: true, smoothingSeconds: PARAM_TC },
  { id: "amount", label: "Amount", type: "number", unit: "%", valueDomain: "percent", min: 0, max: 100, step: 1, defaultValue: 50, scaling: "linear", automatable: true, smoothingSeconds: PARAM_TC },
  { id: "audition", label: "Audition Detector", type: "boolean", unit: "bool", valueDomain: "physical", defaultValue: false, scaling: "stepped", automatable: false },
];

export const MIX_DEESSER_DEFINITION: DeviceDefinition = {
  typeId: MIX_DEESSER_TYPE_ID,
  name: "De-Esser",
  shortName: "De-Esser",
  vendor: "Pocket Rehearsal",
  category: "dynamics",
  kind: "effect",
  version: 1,
  channelLayouts: ["mono", "stereo"],
  capabilities: MIX_CAPS,
  parameters: MIX_DEESSER_PARAMS,
  createProcessor(host: DeviceHostContext, initialState: PluginInstance): DeviceProcessor {
    const g = dynamicsGraph(host, initialState, MIX_DEESSER_DEFINITION);
    const detector = g.own(host.context.createBiquadFilter());
    detector.type = "bandpass";
    detector.Q.value = 2;
    g.bind("freq", detector.frequency, hz => safeFreq(host.context, hz));
    const processed = g.gain(), listen = g.gain();
    g.input.connect(detector);
    g.input.connect(processed);
    detector.connect(g.gain(-1)).connect(processed);
    g.compressor(detector, "threshold", "amount", .002, .06, 6, { ratio: amount => 1 + amount * .11, meter: () => !g.values.audition })
      .connect(processed);
    detector.connect(listen).connect(g.wet);
    processed.connect(g.wet);
    return g.finish(.06, (at, immediate) => {
      setSmooth(processed.gain, g.values.audition ? 0 : 1, at, immediate);
      setSmooth(listen.gain, g.values.audition ? 1 : 0, at, immediate);
    });
  },
};

// ============================================================================
// 4. Transient Shaper (pocket.mix.transient)
// ============================================================================
const MIX_TRANSIENT_PARAMS: readonly ParameterDescriptor[] = [
  { id: "attack", label: "Attack", type: "number", unit: "%", valueDomain: "percent", min: -100, max: 100, step: 1, defaultValue: 0, scaling: "linear", automatable: true, smoothingSeconds: PARAM_TC },
  { id: "sustain", label: "Sustain", type: "number", unit: "%", valueDomain: "percent", min: -100, max: 100, step: 1, defaultValue: 0, scaling: "linear", automatable: true, smoothingSeconds: PARAM_TC },
];

export const MIX_TRANSIENT_DEFINITION: DeviceDefinition = {
  typeId: MIX_TRANSIENT_TYPE_ID,
  name: "Transient Shaper",
  shortName: "Transient",
  vendor: "Pocket Rehearsal",
  category: "dynamics",
  kind: "effect",
  version: 1,
  channelLayouts: ["mono", "stereo"],
  capabilities: MIX_CAPS,
  parameters: MIX_TRANSIENT_PARAMS,
  createProcessor(host: DeviceHostContext, initialState: PluginInstance): DeviceProcessor {
    const g = dynamicsGraph(host, initialState, MIX_TRANSIENT_DEFINITION);
    const fast = g.compressor(g.input, -24, 12, .001, .04, 0);
    const slow = g.compressor(g.input, -24, 12, .03, .25, 0);
    const delta = g.gain(), body = g.gain();
    g.bind("attack", delta.gain, v => v * .014);
    g.bind("sustain", body.gain, v => v * .0065);
    slow.connect(delta);
    fast.connect(g.gain(-1)).connect(delta);
    delta.connect(g.wet);
    fast.connect(body).connect(g.wet);
    g.input.connect(g.wet);
    return g.finish(0);
  },
};

// ============================================================================
// 5. Final Limiter (pocket.mix.limiter) — Honest Zero-Latency Sample-Peak
// ============================================================================
const MIX_LIMITER_PARAMS: readonly ParameterDescriptor[] = [
  { id: "ceiling", label: "Ceiling (Sample-Peak)", type: "number", unit: "dB", valueDomain: "physical", min: -12, max: 0, step: 0.1, defaultValue: -1, scaling: "db", automatable: true, smoothingSeconds: PARAM_TC },
  { id: "drive", label: "Drive", type: "number", unit: "dB", valueDomain: "physical", min: 0, max: 18, step: 0.5, defaultValue: 0, scaling: "db", automatable: true, smoothingSeconds: PARAM_TC },
  { id: "release", label: "Release", type: "number", unit: "s", valueDomain: "physical", min: 0.01, max: 0.5, step: 0.005, defaultValue: 0.08, scaling: "log", automatable: true, smoothingSeconds: PARAM_TC },
];

export const MIX_LIMITER_DEFINITION: DeviceDefinition = {
  typeId: MIX_LIMITER_TYPE_ID,
  name: "Final Limiter (Sample-Peak)",
  shortName: "Limiter",
  vendor: "Pocket Rehearsal",
  category: "dynamics",
  kind: "effect",
  version: 1,
  channelLayouts: ["mono", "stereo"],
  capabilities: MIX_CAPS,
  parameters: MIX_LIMITER_PARAMS,
  createProcessor(host: DeviceHostContext, initialState: PluginInstance): DeviceProcessor {
    const g = dynamicsGraph(host, initialState, MIX_LIMITER_DEFINITION);
    const drive = g.gain(), normalize = g.gain(0), restore = g.gain(0);
    g.bind("drive", drive.gain, dbToGain, true);
    g.ceilingGains(normalize, restore);
    // Sample-peak guard clamps the normalized transient immediately, while the
    // envelope stage handles sustained peaks. No lookahead or oversampling.
    const guard = g.shape(x => x);
    g.input.connect(drive);
    g.compressor(drive, "ceiling", 20, .006, "release", 0, { meter: true, threshold: v => v - 0.5 })
      .connect(normalize).connect(guard).connect(restore).connect(g.wet);
    return g.finish(0);
  },
};

// ============================================================================
// 6. Saturator (pocket.mix.saturator) — Automatic RMS Output Compensation
// ============================================================================
const MIX_SATURATOR_PARAMS: readonly ParameterDescriptor[] = [
  { id: "drive", label: "Drive", type: "number", unit: "%", valueDomain: "percent", min: 0, max: 100, step: 1, defaultValue: 25, scaling: "linear", automatable: false, smoothingSeconds: PARAM_TC },
  { id: "tone", label: "Tone", type: "number", unit: "dB", valueDomain: "physical", min: -6, max: 6, step: 0.25, defaultValue: 0, scaling: "linear", automatable: true, smoothingSeconds: PARAM_TC },
  { id: "mix", label: "Mix", type: "number", unit: "%", valueDomain: "percent", min: 0, max: 100, step: 1, defaultValue: 100, scaling: "linear", automatable: true, smoothingSeconds: PARAM_TC },
];

export const MIX_SATURATOR_DEFINITION: DeviceDefinition = {
  typeId: MIX_SATURATOR_TYPE_ID,
  name: "Harmonic Saturator",
  shortName: "Saturator",
  vendor: "Pocket Rehearsal",
  category: "amp",
  kind: "effect",
  version: 1,
  channelLayouts: ["mono", "stereo"],
  capabilities: MIX_CAPS,
  parameters: MIX_SATURATOR_PARAMS,
  createProcessor(host: DeviceHostContext, initialState: PluginInstance): DeviceProcessor {
    const ctx = host.context;
    const input = ctx.createGain();
    const output = ctx.createGain();
    const dryMix = ctx.createGain();
    const wetMix = ctx.createGain();
    const shaper = ctx.createWaveShaper();
    shaper.oversample = "none";
    const lowTilt = ctx.createBiquadFilter();
    lowTilt.type = "lowshelf";
    lowTilt.frequency.value = safeFreq(ctx, 250);
    const highTilt = ctx.createBiquadFilter();
    highTilt.type = "highshelf";
    highTilt.frequency.value = safeFreq(ctx, 3500);
    const autoComp = ctx.createGain();

    input.connect(dryMix); dryMix.connect(output);
    input.connect(shaper); lowTilt.connect(highTilt); highTilt.connect(autoComp); autoComp.connect(wetMix); wetMix.connect(output);

    const driveOutput = wireDriveOutput(ctx, shaper, lowTilt);

    const params: Record<string, PluginParamValue> = {};
    for (const p of MIX_SATURATOR_PARAMS) params[p.id] = initialState.params[p.id] ?? p.defaultValue;
    let bypassed = Boolean(initialState.bypass);

    // Drive replaces a curve, so only Tone and Mix expose scheduled lanes.
    const apply = (id: string, at = ctx.currentTime) => {
      if (id === "drive") {
        const drive = clamp(Number(params.drive), 0, 100);
        shaper.curve = makeTubeCurve(drive / 100, true);
        driveOutput.setActive(host.calibratedDSP === true && Math.round(drive * 2) > 0);
        setSmooth(autoComp.gain, computeSaturatorAutoGain(drive), at, host.isOffline);
      } else if (id === "tone") {
        const tone = clamp(Number(params.tone), -6, 6);
        setSmooth(lowTilt.gain, -tone, at, host.isOffline);
        setSmooth(highTilt.gain, tone, at, host.isOffline);
      } else if (id === "mix") {
        const mix = bypassed ? 0 : clamp(Number(params.mix), 0, 100) / 100;
        setSmooth(dryMix.gain, 1 - mix, at, host.isOffline, BYPASS_TC);
        setSmooth(wetMix.gain, mix, at, host.isOffline, BYPASS_TC);
      }
    };
    for (const desc of MIX_SATURATOR_PARAMS) apply(desc.id);

    return {
      instanceId: initialState.instanceId,
      typeId: MIX_SATURATOR_TYPE_ID,
      input,
      output,
      updateParam(id, val, atTime) { params[id] = val; apply(id, atTime); },
      setBypass(b, atTime) { bypassed = b; apply("mix", atTime); },
      scheduleAutomation(id, frames, at = ctx.currentTime) {
        if (bypassed || !frames.length) return;
        if (id === "tone") {
          scheduleDeviceParam(lowTilt.gain, frames, at, v => -v);
          scheduleDeviceParam(highTilt.gain, frames, at, v => v);
        } else if (id === "mix") {
          scheduleDeviceParam(wetMix.gain, frames, at, v => v / 100);
          scheduleDeviceParam(dryMix.gain, frames, at, v => 1 - v / 100);
        }
      },
      cancelScheduled(at = ctx.currentTime) {
        apply("mix", at);
        apply("tone", at);
      },
      getState: () => ({ instanceId: initialState.instanceId, typeId: MIX_SATURATOR_TYPE_ID, stateVersion: 1, bypass: bypassed, params: { ...params } }),
      getLatencySamples: () => 0,
      getTailSeconds: () => 0,
      dispose() {
        try {
          driveOutput.disconnect();
          for (const n of [input, output, dryMix, wetMix, shaper, lowTilt, highTilt, autoComp]) n.disconnect();
        } catch { /* ignore */ }
      },
    };
  },
};

// ============================================================================
// 7. Stereo Width M/S Matrix (pocket.mix.stereo) — Mono Check, No Fake Boost
// ============================================================================
const MIX_STEREO_PARAMS: readonly ParameterDescriptor[] = [
  { id: "width", label: "Width", type: "number", unit: "%", valueDomain: "percent", min: 0, max: 200, step: 1, defaultValue: 100, scaling: "linear", automatable: true, smoothingSeconds: PARAM_TC },
  { id: "monoCheck", label: "Mono Check", type: "boolean", unit: "bool", valueDomain: "physical", defaultValue: false, scaling: "stepped", automatable: false },
];

export const MIX_STEREO_DEFINITION: DeviceDefinition = {
  typeId: MIX_STEREO_TYPE_ID,
  name: "Stereo Width & Mono Check",
  shortName: "Stereo Width",
  vendor: "Pocket Rehearsal",
  category: "utility",
  kind: "effect",
  version: 1,
  channelLayouts: ["stereo"],
  capabilities: MIX_CAPS,
  parameters: MIX_STEREO_PARAMS,
  createProcessor(host: DeviceHostContext, initialState: PluginInstance): DeviceProcessor {
    const ctx = host.context;
    const input = ctx.createGain();
    input.channelCount = 2;
    input.channelCountMode = "explicit";
    const output = ctx.createGain();
    const dryGain = ctx.createGain();
    const wetGain = ctx.createGain();

    const splitter = ctx.createChannelSplitter(2);
    const merger = ctx.createChannelMerger(2);
    const mL = ctx.createGain(); mL.gain.value = 0.5;
    const mR = ctx.createGain(); mR.gain.value = 0.5;
    const sL = ctx.createGain(); sL.gain.value = 0.5;
    const sR = ctx.createGain(); sR.gain.value = -0.5;
    const midSum = ctx.createGain();
    const sideSum = ctx.createGain();
    const sideWidth = ctx.createGain();
    const sideNeg = ctx.createGain(); sideNeg.gain.value = -1;

    input.connect(dryGain); dryGain.connect(output);
    input.connect(splitter);
    splitter.connect(mL, 0); mL.connect(midSum);
    splitter.connect(mR, 1); mR.connect(midSum);
    splitter.connect(sL, 0); sL.connect(sideSum);
    splitter.connect(sR, 1); sR.connect(sideSum);

    sideSum.connect(sideWidth);
    midSum.connect(merger, 0, 0);
    midSum.connect(merger, 0, 1);
    sideWidth.connect(merger, 0, 0);
    sideWidth.connect(sideNeg);
    sideNeg.connect(merger, 0, 1);
    merger.connect(wetGain);
    wetGain.connect(output);

    const params: Record<string, PluginParamValue> = {};
    for (const p of MIX_STEREO_PARAMS) params[p.id] = initialState.params[p.id] ?? p.defaultValue;
    let bypassed = Boolean(initialState.bypass);

    const apply = (atTime = ctx.currentTime) => {
      const monoCheck = Boolean(params.monoCheck);
      const w = monoCheck ? 0 : clamp(Number(params.width ?? 100), 0, 200) / 100;
      setSmooth(sideWidth.gain, w, atTime, host.isOffline);
      setSmooth(dryGain.gain, bypassed ? 1 : 0, atTime, host.isOffline, BYPASS_TC);
      setSmooth(wetGain.gain, bypassed ? 0 : 1, atTime, host.isOffline, BYPASS_TC);
    };
    apply(ctx.currentTime);

    return {
      instanceId: initialState.instanceId,
      typeId: MIX_STEREO_TYPE_ID,
      input,
      output,
      updateParam(id, val, atTime) { params[id] = val; apply(atTime); },
      setBypass(b, atTime) { bypassed = b; apply(atTime); },
      scheduleAutomation(id, frames, at = ctx.currentTime) {
        if (id !== "width" || bypassed || params.monoCheck || !frames.length) return;
        scheduleDeviceParam(sideWidth.gain, frames, at, v => v / 100);
      },
      cancelScheduled(at = ctx.currentTime) { apply(at); },
      getState: () => ({ instanceId: initialState.instanceId, typeId: MIX_STEREO_TYPE_ID, stateVersion: 1, bypass: bypassed, params: { ...params } }),
      getLatencySamples: () => 0,
      getTailSeconds: () => 0,
      dispose() {
        try {
          for (const n of [input, output, dryGain, wetGain, splitter, merger, mL, mR, sL, sR, midSum, sideSum, sideWidth, sideNeg]) n.disconnect();
        } catch { /* ignore */ }
      },
    };
  },
};

export const WAVE06_MIX_DEFINITIONS: readonly DeviceDefinition[] = [
  MIX_COMP_DEFINITION,
  MIX_MULTIBAND_DEFINITION,
  MIX_DEESSER_DEFINITION,
  MIX_TRANSIENT_DEFINITION,
  MIX_LIMITER_DEFINITION,
  MIX_SATURATOR_DEFINITION,
  MIX_STEREO_DEFINITION,
];
