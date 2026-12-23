/**
 * Wave 06 Mixing EQ Devices:
 * - `pocket.mix.eq8`: 8-Band Parametric EQ (enabled, type, freq, gain, Q per band + outputGainDb + analyzerMode)
 * - `pocket.mix.geq`: 10-Band ISO Octave Graphic EQ (31, 63, 125, 250, 500, 1k, 2k, 4k, 8k, 16k Hz, Q = sqrt(2))
 * Plus exact combined log-axis response math evaluated at the real sample rate `fs`.
 */
import type {
  DeviceCapabilities,
  DeviceDefinition,
  DeviceProcessor,
  ParameterDescriptor,
  DeviceAutomationKeyframe,
  DeviceHostContext,
  PluginInstance,
  PluginParamValue,
} from "./types.ts";


import { scheduleDeviceParam as scheduleFrames } from "./paramSchedule.ts";

function scheduleDeviceParam(
  param: AudioParam,
  frames: readonly DeviceAutomationKeyframe[],
  opts: { decibels: boolean; mapValue: (v: number) => number },
  start?: number,
): void {
  if (frames.length) scheduleFrames(param, frames, start ?? frames[0].time, opts.mapValue, opts.decibels);
}

// Web Audio interprets resonance in dB only for low/high pass filters.
// The UI, saved parameters and response model always use a linear Q.
function audioQ(type: BiquadFilterType, q: number): number {
  const linear = clamp(q, EQ8_MIN_Q, EQ8_MAX_Q);
  return type === "lowpass" || type === "highpass" ? 20 * Math.log10(linear) : linear;
}

export const EQ8_DEVICE_TYPE_ID = "pocket.mix.eq8" as const;
export const GEQ_DEVICE_TYPE_ID = "pocket.mix.geq" as const;

export const EQ8_BAND_COUNT = 8;
export const EQ8_SMOOTHING_SECONDS = 0.015;
export const EQ8_MIN_FREQ = 20;
export const EQ8_MAX_FREQ = 20000;
export const EQ8_MIN_GAIN_DB = -18;
export const EQ8_MAX_GAIN_DB = 18;
export const EQ8_MIN_Q = 0.1;
export const EQ8_MAX_Q = 18;

export const GEQ_BAND_FREQS = [31, 63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000] as const;
export const GEQ_MIN_GAIN_DB = -12;
export const GEQ_MAX_GAIN_DB = 12;
export const GEQ_OCTAVE_Q = Math.SQRT2;

export type Eq8BandType = "highpass" | "lowshelf" | "peaking" | "highshelf" | "lowpass";

export interface Eq8BandConfig {
  readonly enabled: boolean;
  readonly type: Eq8BandType;
  readonly freq: number;
  readonly gain: number;
  readonly q: number;
}

const EQ_CAPS: DeviceCapabilities = {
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

function setAudioParam(param: AudioParam, value: number, atTime: number, isOffline: boolean): void {
  if (!Number.isFinite(value)) return;
  if (isOffline) {
    param.setValueAtTime(value, atTime);
    return;
  }
  const ap = param as AudioParam & { cancelAndHoldAtTime?: (t: number) => void };
  if (typeof ap.cancelAndHoldAtTime === "function") ap.cancelAndHoldAtTime(atTime);
  else param.cancelScheduledValues(atTime);
  param.setTargetAtTime(value, atTime, EQ8_SMOOTHING_SECONDS);
}

/**
 * Exact RBJ biquad magnitude response (dB) matching Web Audio BiquadFilterNode at sample rate `sampleRate`.
 */
export function biquadMagDb(
  type: Eq8BandType,
  f0: number,
  q: number,
  gainDb: number,
  freq: number,
  sampleRate: number,
): number {
  const fs = Math.max(8000, sampleRate);
  const f0Eff = clamp(f0, 10, fs * 0.45);
  const w0 = (2 * Math.PI * f0Eff) / fs;
  const cosW0 = Math.cos(w0);
  const sinW0 = Math.sin(w0);
  const A = Math.pow(10, gainDb / 40);
  const alpha = sinW0 / (2 * Math.max(0.05, q));

  let b0 = 1, b1 = 0, b2 = 0, a0 = 1, a1 = 0, a2 = 0;

  if (type === "highpass") {
    b0 = (1 + cosW0) / 2;
    b1 = -(1 + cosW0);
    b2 = (1 + cosW0) / 2;
    a0 = 1 + alpha;
    a1 = -2 * cosW0;
    a2 = 1 - alpha;
  } else if (type === "lowpass") {
    b0 = (1 - cosW0) / 2;
    b1 = 1 - cosW0;
    b2 = (1 - cosW0) / 2;
    a0 = 1 + alpha;
    a1 = -2 * cosW0;
    a2 = 1 - alpha;
  } else if (type === "peaking") {
    if (Math.abs(gainDb) < 1e-6) return 0;
    b0 = 1 + alpha * A;
    b1 = -2 * cosW0;
    b2 = 1 - alpha * A;
    a0 = 1 + alpha / A;
    a1 = -2 * cosW0;
    a2 = 1 - alpha / A;
  } else if (type === "lowshelf") {
    if (Math.abs(gainDb) < 1e-6) return 0;
    const alphaShelf = sinW0 / Math.SQRT2;
    const sq = 2 * Math.sqrt(A) * alphaShelf;
    b0 = A * ((A + 1) - (A - 1) * cosW0 + sq);
    b1 = 2 * A * ((A - 1) - (A + 1) * cosW0);
    b2 = A * ((A + 1) - (A - 1) * cosW0 - sq);
    a0 = (A + 1) + (A - 1) * cosW0 + sq;
    a1 = -2 * ((A - 1) + (A + 1) * cosW0);
    a2 = (A + 1) + (A - 1) * cosW0 - sq;
  } else if (type === "highshelf") {
    if (Math.abs(gainDb) < 1e-6) return 0;
    const alphaShelf = sinW0 / Math.SQRT2;
    const sq = 2 * Math.sqrt(A) * alphaShelf;
    b0 = A * ((A + 1) + (A - 1) * cosW0 + sq);
    b1 = -2 * A * ((A - 1) + (A + 1) * cosW0);
    b2 = A * ((A + 1) + (A - 1) * cosW0 - sq);
    a0 = (A + 1) - (A - 1) * cosW0 + sq;
    a1 = 2 * ((A - 1) - (A + 1) * cosW0);
    a2 = (A + 1) - (A - 1) * cosW0 - sq;
  }

  const w = (2 * Math.PI * clamp(freq, 1, fs * 0.499)) / fs;
  const cosW = Math.cos(w);
  const sinW = Math.sin(w);
  const cos2W = Math.cos(2 * w);
  const sin2W = Math.sin(2 * w);

  const numRe = (b0 + b1 * cosW + b2 * cos2W) / a0;
  const numIm = (-b1 * sinW - b2 * sin2W) / a0;
  const denRe = 1 + (a1 / a0) * cosW + (a2 / a0) * cos2W;
  const denIm = -(a1 / a0) * sinW - (a2 / a0) * sin2W;
  const magSq = (numRe * numRe + numIm * numIm) / Math.max(1e-18, denRe * denRe + denIm * denIm);
  return 10 * Math.log10(Math.max(1e-12, magSq));
}

export function computeBandsResponseCurve(
  bands: readonly Eq8BandConfig[],
  frequencies: readonly number[],
  sampleRate: number,
  outputGainDb = 0,
): { totalDb: number[]; perBandDb: number[][] } {
  const perBandDb = bands.map((band) => {
    if (!band.enabled) return frequencies.map(() => 0);
    return frequencies.map((f) => biquadMagDb(band.type, band.freq, band.q, band.gain, f, sampleRate));
  });
  const totalDb = frequencies.map((_, k) => {
    let sum = outputGainDb;
    for (let b = 0; b < perBandDb.length; b++) sum += perBandDb[b][k];
    return sum;
  });
  return { totalDb, perBandDb };
}

export function logSpacedFrequencies(count = 160, fMin = 20, fMax = 20000): number[] {
  const logMin = Math.log10(fMin);
  const logMax = Math.log10(fMax);
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    const t = count <= 1 ? 0 : i / (count - 1);
    out.push(Math.pow(10, logMin + t * (logMax - logMin)));
  }
  return out;
}

const LOG_MIN = Math.log10(EQ8_MIN_FREQ);
const LOG_MAX = Math.log10(EQ8_MAX_FREQ);

export function freqToX(hz: number, plotW: number, padX = 0): number {
  const f = clamp(hz, EQ8_MIN_FREQ, EQ8_MAX_FREQ);
  return padX + ((Math.log10(f) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * plotW;
}

export function xToFreq(x: number, plotW: number, padX = 0): number {
  const norm = clamp((x - padX) / Math.max(1, plotW), 0, 1);
  return Math.pow(10, LOG_MIN + norm * (LOG_MAX - LOG_MIN));
}

export function dbToY(db: number, plotH: number, padY = 0, maxDb = 18): number {
  const clamped = clamp(db, -maxDb, maxDb);
  return padY + ((maxDb - clamped) / (2 * maxDb)) * plotH;
}

export function yToDb(y: number, plotH: number, padY = 0, maxDb = 18): number {
  const norm = clamp((y - padY) / Math.max(1, plotH), 0, 1);
  return maxDb - norm * 2 * maxDb;
}

const DEFAULT_EQ8_BANDS: readonly Eq8BandConfig[] = [
  { enabled: false, type: "highpass", freq: 30, gain: 0, q: Math.SQRT1_2 },
  { enabled: true, type: "lowshelf", freq: 100, gain: 0, q: Math.SQRT1_2 },
  { enabled: true, type: "peaking", freq: 250, gain: 0, q: 1.0 },
  { enabled: true, type: "peaking", freq: 630, gain: 0, q: 1.0 },
  { enabled: true, type: "peaking", freq: 1600, gain: 0, q: 1.0 },
  { enabled: true, type: "peaking", freq: 4000, gain: 0, q: 1.0 },
  { enabled: true, type: "highshelf", freq: 10000, gain: 0, q: Math.SQRT1_2 },
  { enabled: false, type: "lowpass", freq: 18000, gain: 0, q: Math.SQRT1_2 },
];

export function extractEq8Bands(params: Readonly<Record<string, PluginParamValue>>): Eq8BandConfig[] {
  const bands: Eq8BandConfig[] = [];
  for (let i = 1; i <= EQ8_BAND_COUNT; i++) {
    const def = DEFAULT_EQ8_BANDS[i - 1];
    const enabled = typeof params[`b${i}Enabled`] === "boolean" ? (params[`b${i}Enabled`] as boolean) : def.enabled;
    const rawType = params[`b${i}Type`];
    const type: Eq8BandType =
      rawType === "highpass" || rawType === "lowshelf" || rawType === "peaking" || rawType === "highshelf" || rawType === "lowpass"
        ? rawType
        : def.type;
    const freq = typeof params[`b${i}Freq`] === "number" ? clamp(params[`b${i}Freq`] as number, EQ8_MIN_FREQ, EQ8_MAX_FREQ) : def.freq;
    const gain = typeof params[`b${i}Gain`] === "number" ? clamp(params[`b${i}Gain`] as number, EQ8_MIN_GAIN_DB, EQ8_MAX_GAIN_DB) : def.gain;
    const q = typeof params[`b${i}Q`] === "number" ? clamp(params[`b${i}Q`] as number, EQ8_MIN_Q, EQ8_MAX_Q) : def.q;
    bands.push({ enabled, type, freq, gain, q });
  }
  return bands;
}

const BAND_TYPE_OPTIONS = [
  { value: "highpass", label: "High-Pass" },
  { value: "lowshelf", label: "Low Shelf" },
  { value: "peaking", label: "Bell" },
  { value: "highshelf", label: "High Shelf" },
  { value: "lowpass", label: "Low-Pass" },
] as const;

const EQ8_PARAMETERS: ParameterDescriptor[] = (() => {
  const list: ParameterDescriptor[] = [];
  for (let i = 1; i <= EQ8_BAND_COUNT; i++) {
    const d = DEFAULT_EQ8_BANDS[i - 1];
    list.push(
      { id: `b${i}Enabled`, label: `B${i} On`, type: "boolean", unit: "bool", valueDomain: "physical", defaultValue: d.enabled, scaling: "stepped", automatable: false },
      { id: `b${i}Type`, label: `B${i} Type`, type: "enum", unit: "enum", valueDomain: "physical", defaultValue: d.type, enumValues: BAND_TYPE_OPTIONS, scaling: "stepped", automatable: false },
      { id: `b${i}Freq`, label: `B${i} Freq`, type: "number", unit: "Hz", valueDomain: "physical", min: EQ8_MIN_FREQ, max: EQ8_MAX_FREQ, step: 1, defaultValue: d.freq, scaling: "log", automatable: true, smoothingSeconds: EQ8_SMOOTHING_SECONDS },
      { id: `b${i}Gain`, label: `B${i} Gain`, type: "number", unit: "dB", valueDomain: "physical", min: EQ8_MIN_GAIN_DB, max: EQ8_MAX_GAIN_DB, step: 0.1, defaultValue: d.gain, scaling: "db", automatable: true, smoothingSeconds: EQ8_SMOOTHING_SECONDS },
      { id: `b${i}Q`, label: `B${i} Q`, type: "number", unit: "Q", valueDomain: "physical", min: EQ8_MIN_Q, max: EQ8_MAX_Q, step: 0.05, defaultValue: d.q, scaling: "log", automatable: true, smoothingSeconds: EQ8_SMOOTHING_SECONDS },
    );
  }
  list.push(
    { id: "outputGainDb", label: "Output", type: "number", unit: "dB", valueDomain: "physical", min: -18, max: 18, step: 0.1, defaultValue: 0, scaling: "db", automatable: true, smoothingSeconds: EQ8_SMOOTHING_SECONDS },
    {
      id: "analyzerMode",
      label: "Analyzer",
      type: "enum",
      unit: "enum",
      valueDomain: "physical",
      defaultValue: "post",
      enumValues: [
        { value: "off", label: "Off" },
        { value: "pre", label: "Pre" },
        { value: "post", label: "Post" },
        { value: "both", label: "Pre + Post" },
      ],
      scaling: "stepped",
      automatable: false,
    },
  );
  return list;
})();

export const EQ8_DEVICE_DEFINITION: DeviceDefinition = {
  typeId: EQ8_DEVICE_TYPE_ID,
  name: "8-Band Parametric EQ",
  shortName: "EQ-8",
  vendor: "Pocket Rehearsal",
  category: "eq",
  kind: "effect",
  version: 1,
  channelLayouts: ["mono", "stereo"],
  capabilities: EQ_CAPS,
  parameters: EQ8_PARAMETERS,
  createProcessor(host: DeviceHostContext, initialState: PluginInstance): DeviceProcessor {
    const ctx = host.context;
    const input = ctx.createGain();
    const output = ctx.createGain();
    const outputGain = ctx.createGain();
    const filters: BiquadFilterNode[] = [];
    for (let i = 0; i < EQ8_BAND_COUNT; i++) {
      filters.push(ctx.createBiquadFilter());
    }
    input.connect(filters[0]);
    for (let i = 0; i < EQ8_BAND_COUNT - 1; i++) filters[i].connect(filters[i + 1]);
    filters[EQ8_BAND_COUNT - 1].connect(outputGain);
    outputGain.connect(output);

    const params: Record<string, PluginParamValue> = {};
    for (const p of EQ8_PARAMETERS) {
      params[p.id] = initialState.params[p.id] ?? p.defaultValue;
    }
    let bypassed = Boolean(initialState.bypass);
    const maxFreq = Math.min(EQ8_MAX_FREQ, ctx.sampleRate * 0.45);

    const applyAll = (atTime = ctx.currentTime, id?: string) => {
      const bands = extractEq8Bands(params);
      for (let i = 0; i < EQ8_BAND_COUNT; i++) {
        const b = bands[i];
        const prefix = `b${i + 1}`;
        if (id && !id.startsWith(prefix)) continue;
        const node = filters[i];
        if (bypassed || !b.enabled) {
          node.type = "peaking";
          if (!id || id === prefix + "Freq" || id === prefix + "Enabled") setAudioParam(node.frequency, clamp(b.freq, EQ8_MIN_FREQ, maxFreq), atTime, host.isOffline);
          if (!id || id === prefix + "Q" || id === prefix + "Type" || id === prefix + "Enabled") setAudioParam(node.Q, Math.SQRT1_2, atTime, host.isOffline);
          if (!id || id === prefix + "Gain" || id === prefix + "Enabled") setAudioParam(node.gain, 0, atTime, host.isOffline);
        } else {
          node.type = b.type;
          if (!id || id === prefix + "Freq" || id === prefix + "Enabled") setAudioParam(node.frequency, clamp(b.freq, EQ8_MIN_FREQ, maxFreq), atTime, host.isOffline);
          if (!id || id === prefix + "Q" || id === prefix + "Type" || id === prefix + "Enabled") setAudioParam(node.Q, audioQ(b.type, b.q), atTime, host.isOffline);
          if (!id || id === prefix + "Gain" || id === prefix + "Enabled") setAudioParam(node.gain, clamp(b.gain, EQ8_MIN_GAIN_DB, EQ8_MAX_GAIN_DB), atTime, host.isOffline);
        }
      }
      const outDb = bypassed ? 0 : clamp(Number(params.outputGainDb ?? 0), -18, 18);
      if (!id || id === "outputGainDb") setAudioParam(outputGain.gain, dbToGain(outDb), atTime, host.isOffline);
    };

    applyAll(ctx.currentTime);

    return {
      instanceId: initialState.instanceId,
      typeId: EQ8_DEVICE_TYPE_ID,
      input,
      output,
      updateParam(paramId, value, atTime) {
        params[paramId] = value;
        applyAll(atTime, paramId);
      },
      setBypass(nextBypass, atTime) {
        bypassed = nextBypass;
        applyAll(atTime);
      },
      getState() {
        return {
          instanceId: initialState.instanceId,
          typeId: EQ8_DEVICE_TYPE_ID,
          stateVersion: 1,
          bypass: bypassed,
          params: { ...params },
        };
      },
      getLatencySamples: () => 0,
      getTailSeconds: () => 0,
      scheduleAutomation(paramId, keyframes, windowStartSeconds) {
        if (bypassed) return;
        if (paramId === "outputGainDb") {
          scheduleDeviceParam(
            outputGain.gain,
            keyframes,
            {
              decibels: true,
              mapValue: (v) => dbToGain(clamp(v, -18, 18)),
            },
            windowStartSeconds,
          );
          return;
        }
        const m = /^b([1-8])(Freq|Gain|Q)$/.exec(paramId);
        if (!m) return;
        const idx = Number(m[1]) - 1;
        if (!params[`b${idx + 1}Enabled`]) return;
        const field = m[2];
        const node = filters[idx];
        if (field === "Freq") {
          scheduleDeviceParam(
            node.frequency,
            keyframes,
            { decibels: false, mapValue: (v) => clamp(v, EQ8_MIN_FREQ, maxFreq) },
            windowStartSeconds,
          );
        } else if (field === "Gain") {
          scheduleDeviceParam(
            node.gain,
            keyframes,
            { decibels: false, mapValue: (v) => clamp(v, EQ8_MIN_GAIN_DB, EQ8_MAX_GAIN_DB) },
            windowStartSeconds,
          );
        } else if (field === "Q") {
          scheduleDeviceParam(
            node.Q,
            keyframes,
            { decibels: false, mapValue: (v) => audioQ(node.type, v) },
            windowStartSeconds,
          );
        }
      },
      cancelScheduled(atTime = ctx.currentTime) {
        for (const f of filters) {
          for (const a of [f.frequency, f.Q, f.gain]) a.cancelScheduledValues(atTime);
        }
        outputGain.gain.cancelScheduledValues(atTime);
        applyAll(atTime);
      },
      dispose() {
        try {
          input.disconnect();
          for (const f of filters) f.disconnect();
          outputGain.disconnect();
          output.disconnect();
        } catch {
          // ignore
        }
      },
    };
  },
};

const GEQ_PARAMETERS: ParameterDescriptor[] = [
  ...GEQ_BAND_FREQS.map((freq): ParameterDescriptor => ({
    id: `g${freq}`,
    label: freq >= 1000 ? `${freq / 1000} kHz` : `${freq} Hz`,
    type: "number",
    unit: "dB",
    valueDomain: "physical",
    min: GEQ_MIN_GAIN_DB,
    max: GEQ_MAX_GAIN_DB,
    step: 0.5,
    defaultValue: 0,
    scaling: "db",
    automatable: true,
    smoothingSeconds: EQ8_SMOOTHING_SECONDS,
  })),
  {
    id: "outputGainDb",
    label: "Output",
    type: "number",
    unit: "dB",
    valueDomain: "physical",
    min: -12,
    max: 12,
    step: 0.1,
    defaultValue: 0,
    scaling: "db",
    automatable: true,
    smoothingSeconds: EQ8_SMOOTHING_SECONDS,
  },
];

export const GEQ_DEVICE_DEFINITION: DeviceDefinition = {
  typeId: GEQ_DEVICE_TYPE_ID,
  name: "10-Band Graphic EQ",
  shortName: "Graphic EQ",
  vendor: "Pocket Rehearsal",
  category: "eq",
  kind: "effect",
  version: 1,
  channelLayouts: ["mono", "stereo"],
  capabilities: EQ_CAPS,
  parameters: GEQ_PARAMETERS,
  createProcessor(host: DeviceHostContext, initialState: PluginInstance): DeviceProcessor {
    const ctx = host.context;
    const input = ctx.createGain();
    const output = ctx.createGain();
    const outputGain = ctx.createGain();
    const maxFreq = ctx.sampleRate * 0.45;
    const filters: BiquadFilterNode[] = GEQ_BAND_FREQS.map((freq) => {
      const f = ctx.createBiquadFilter();
      f.type = "peaking";
      f.frequency.value = Math.min(freq, maxFreq);
      f.Q.value = GEQ_OCTAVE_Q;
      f.gain.value = 0;
      return f;
    });

    input.connect(filters[0]);
    for (let i = 0; i < filters.length - 1; i++) filters[i].connect(filters[i + 1]);
    filters[filters.length - 1].connect(outputGain);
    outputGain.connect(output);

    const params: Record<string, PluginParamValue> = {};
    for (const p of GEQ_PARAMETERS) {
      params[p.id] = initialState.params[p.id] ?? p.defaultValue;
    }
    let bypassed = Boolean(initialState.bypass);

    const applyAll = (atTime = ctx.currentTime, id?: string) => {
      for (let i = 0; i < GEQ_BAND_FREQS.length; i++) {
        const key = `g${GEQ_BAND_FREQS[i]}`;
        if (id && id !== key) continue;
        const db = bypassed ? 0 : clamp(Number(params[key] ?? 0), GEQ_MIN_GAIN_DB, GEQ_MAX_GAIN_DB);
        setAudioParam(filters[i].gain, db, atTime, host.isOffline);
      }
      const outDb = bypassed ? 0 : clamp(Number(params.outputGainDb ?? 0), -12, 12);
      if (!id || id === "outputGainDb") setAudioParam(outputGain.gain, dbToGain(outDb), atTime, host.isOffline);
    };

    applyAll(ctx.currentTime);

    return {
      instanceId: initialState.instanceId,
      typeId: GEQ_DEVICE_TYPE_ID,
      input,
      output,
      updateParam(paramId, value, atTime) {
        params[paramId] = value;
        applyAll(atTime, paramId);
      },
      setBypass(nextBypass, atTime) {
        bypassed = nextBypass;
        applyAll(atTime);
      },
      getState() {
        return {
          instanceId: initialState.instanceId,
          typeId: GEQ_DEVICE_TYPE_ID,
          stateVersion: 1,
          bypass: bypassed,
          params: { ...params },
        };
      },
      getLatencySamples: () => 0,
      getTailSeconds: () => 0,
      scheduleAutomation(paramId, keyframes, windowStartSeconds) {
        if (bypassed) return;
        if (paramId === "outputGainDb") {
          scheduleDeviceParam(
            outputGain.gain,
            keyframes,
            {
              decibels: true,
              mapValue: (v) => dbToGain(clamp(v, -12, 12)),
            },
            windowStartSeconds,
          );
          return;
        }
        const idx = GEQ_BAND_FREQS.findIndex((f) => `g${f}` === paramId);
        if (idx >= 0) {
          scheduleDeviceParam(
            filters[idx].gain,
            keyframes,
            {
              decibels: false,
              mapValue: (v) => clamp(v, GEQ_MIN_GAIN_DB, GEQ_MAX_GAIN_DB),
            },
            windowStartSeconds,
          );
        }
      },
      cancelScheduled(atTime = ctx.currentTime) {
        for (const f of filters) {
          for (const a of [f.frequency, f.Q, f.gain]) a.cancelScheduledValues(atTime);
        }
        outputGain.gain.cancelScheduledValues(atTime);
        applyAll(atTime);
      },
      dispose() {
        try {
          input.disconnect();
          for (const f of filters) f.disconnect();
          outputGain.disconnect();
          output.disconnect();
        } catch {
          // ignore
        }
      },
    };
  },
};

export const WAVE06_EQ_DEFINITIONS: readonly DeviceDefinition[] = [
  EQ8_DEVICE_DEFINITION,
  GEQ_DEVICE_DEFINITION,
];
