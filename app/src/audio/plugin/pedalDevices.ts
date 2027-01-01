/**
 * Wave 05 Playable Guitar Pedalboard DSP Devices.
 * All processors are zero-latency (getLatencySamples() === 0), live-input safe,
 * offline-render capable, click-free on bypass, and clean on disposal.
 */
import { createDcBlocker } from "../dcBlocker.ts";
import { dynamicsGraph } from "./mixDevices.ts";
import type {
  DeviceDefinition,
  DeviceHostContext,
  DeviceProcessor,
  PluginInstance,
  PluginParamValue,
} from "./types.ts";
import { dbToLinearGain, formatGainDb, parseTrimDb } from "./gainDevice.ts";
import { scheduleDeviceParam } from "./paramSchedule.ts";

const BYPASS_TC = 0.012;
const PARAM_TC = 0.015;

function clamp(v: number, lo: number, hi: number): number {
  return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo;
}

function setSmooth(param: AudioParam, value: number, now: number, isOffline: boolean, tc = PARAM_TC): void {
  if (!Number.isFinite(value)) return;
  if (isOffline || typeof param.setTargetAtTime !== "function") {
    param.setValueAtTime(value, Math.max(0, now));
  } else {
    try {
      param.cancelScheduledValues(now);
      param.setTargetAtTime(value, now, tc);
    } catch {
      param.value = value;
    }
  }
}

const BASE_CAPS = {
  syncFastPath: true,
  asyncPrepare: false,
  offlineCapable: true,
  liveInputSafe: true,
  automatable: true,
  reportsLatency: true,
  reportsTail: true,
  supportsMidi: false,
} as const;

const OUTPUT_DB_PARAM = {
  id: "outputDb",
  label: "Output",
  type: "number" as const,
  unit: "dB" as const,
  valueDomain: "physical" as const,
  min: -18,
  max: 18,
  step: 0.5,
  defaultValue: 0,
  scaling: "db" as const,
  automatable: true,
  formatDisplay: formatGainDb,
  parseDisplay: parseTrimDb,
};

const MIX_PARAM = (def = 100) => ({
  id: "mix",
  label: "Mix",
  type: "number" as const,
  unit: "%" as const,
  valueDomain: "percent" as const,
  min: 0,
  max: 100,
  step: 1,
  defaultValue: def,
  scaling: "linear" as const,
  automatable: true,
});

// Cached WaveShaper curves
const curveCache = new Map<string, Float32Array<ArrayBuffer>>();

function makeSoftGateCurve(thresholdDb: number): Float32Array<ArrayBuffer> {
  const key = `gate:${Math.round(thresholdDb)}`;
  const hit = curveCache.get(key);
  if (hit) return hit;
  const n = 4097;
  const curve = new Float32Array(new ArrayBuffer(n * 4));
  const thresh = Math.pow(10, clamp(thresholdDb, -80, 0) / 20);
  const knee = thresh * 1.8;
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / (n - 1) - 1;
    const ax = Math.abs(x);
    if (ax <= thresh * 0.5) {
      curve[i] = x * 0.02; // -34 dB floor attenuation
    } else if (ax < knee) {
      const t = (ax - thresh * 0.5) / Math.max(1e-6, knee - thresh * 0.5);
      const gain = 0.02 + 0.98 * t * t;
      curve[i] = x * gain;
    } else {
      curve[i] = x;
    }
  }
  curveCache.set(key, curve);
  return curve;
}

const GATE_FLOOR_GAIN = 0.001; // -60 dB floor attenuation
const GATE_ATTACK_SEC = 0.004;
const GATE_RELEASE_SEC = 0.05;
const GATE_CRITICALLY_DAMPED_Q = 20 * Math.log10(0.5);
const GATE_PRE_SCALE = 0.5; // +6 dB detector headroom, preserving resolution at -80 dB.
const GATE_RECT_PEAK_CAL = (1 / GATE_PRE_SCALE) * (Math.PI / 2); // exact sine-peak calibration

const GATE_ABS_CURVE = new Float32Array([1, 0, 1]);
const GATE_POS_CURVE = new Float32Array([0, 0, 1]);

function makeGateGainCurve(floorLinear = GATE_FLOOR_GAIN): Float32Array<ArrayBuffer> {
  const key = `gate-gain:${floorLinear}`;
  const hit = curveCache.get(key);
  if (hit) return hit;
  const n = 4097;
  const curve = new Float32Array(new ArrayBuffer(n * 4));
  for (let i = 0; i < n; i++) {
    const u = (i * 2) / (n - 1) - 1;
    if (u <= 0.5) {
      curve[i] = floorLinear;
    } else if (u < 1.0) {
      const t = (u - 0.5) / 0.5;
      const smooth = t * t * (3 - 2 * t);
      curve[i] = floorLinear + (1 - floorLinear) * smooth;
    } else {
      curve[i] = 1;
    }
  }
  curveCache.set(key, curve);
  return curve;
}

function makeDistortionCurve(gainPct: number): Float32Array<ArrayBuffer> {
  const k = Math.round(clamp(gainPct, 0, 100));
  const key = `dist:${k}`;
  const hit = curveCache.get(key);
  if (hit) return hit;
  const n = 4097;
  const curve = new Float32Array(new ArrayBuffer(n * 4));
  const drive = 1 + (k / 100) * 28;
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / (n - 1) - 1;
    // Hard diode-style clipping blended with atan knee
    const hard = Math.max(-0.82, Math.min(0.82, x * drive));
    curve[i] = (2 / Math.PI) * Math.atan(hard * 2.4);
  }
  curveCache.set(key, curve);
  return curve;
}

function makeFuzzCurve(fuzzPct: number, gateBiasPct: number): Float32Array<ArrayBuffer> {
  const k = Math.round(clamp(fuzzPct, 0, 100));
  const b = Math.round(clamp(gateBiasPct, 0, 100) / 5) * 5;
  const key = `fuzz:${k}:${b}`;
  const hit = curveCache.get(key);
  if (hit) return hit;
  const n = 4097;
  const curve = new Float32Array(new ArrayBuffer(n * 4));
  const drive = 3 + (k / 100) * 45;
  const dead = (b / 100) * 0.06;
  const mid = Math.floor(n / 2);
  let dc = 0;
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / (n - 1) - 1;
    if (Math.abs(x) < dead) {
      curve[i] = 0;
    } else {
      const asym = x >= 0 ? Math.tanh(x * drive) : Math.tanh(x * drive * 0.72) * 0.92;
      curve[i] = asym;
    }
    if (i === mid) dc = curve[i];
  }
  // Remove center DC offset
  for (let i = 0; i < n; i++) curve[i] -= dc;
  curveCache.set(key, curve);
  return curve;
}

function makeRectifierCurve(): Float32Array<ArrayBuffer> {
  const key = "rectifier";
  const hit = curveCache.get(key);
  if (hit) return hit;
  const n = 2049;
  const curve = new Float32Array(new ArrayBuffer(n * 4));
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / (n - 1) - 1;
    curve[i] = Math.abs(x) * 1.4;
  }
  curveCache.set(key, curve);
  return curve;
}

function makeSubDividerCurve(): Float32Array<ArrayBuffer> {
  const key = "sub-divider";
  const hit = curveCache.get(key);
  if (hit) return hit;
  const n = 2049;
  const curve = new Float32Array(new ArrayBuffer(n * 4));
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / (n - 1) - 1;
    // Asymmetric half-wave + quadratic sub-harmonic enhancer
    curve[i] = x > 0 ? Math.tanh(x * 3.5) * 0.85 : -0.25 * x * x;
  }
  curveCache.set(key, curve);
  return curve;
}

const reverbIrCache = new Map<string, AudioBuffer>();
function makeStereoReverbIr(ctx: BaseAudioContext, decaySec: number): AudioBuffer {
  const qDecay = Math.round(clamp(decaySec, 0.2, 6.0) * 10);
  const key = `${ctx.sampleRate}:${qDecay}`;
  const hit = reverbIrCache.get(key);
  if (hit && hit.sampleRate === ctx.sampleRate) return hit;
  const dur = qDecay / 10;
  const length = Math.max(256, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(2, length, ctx.sampleRate);
  let seed = 0x51a7c3d1 ^ (qDecay * 7919);
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed / 0xffffffff) * 2 - 1;
  };
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const env = Math.pow(1 - t, 2.6) * Math.exp(-t * 3.2);
      data[i] = rand() * env * 0.38;
    }
  }
  if (reverbIrCache.size > 24) reverbIrCache.clear();
  reverbIrCache.set(key, buf);
  return buf;
}

// ---------------------------------------------------------------------------
// 1. Noise Gate (pocket.dynamics.gate)
// ---------------------------------------------------------------------------
function connectGateDetector(ctx: BaseAudioContext, inputNode: GainNode, outGain: GainNode, nodes: AudioNode[]) {
  const vcaGain = ctx.createGain();
  vcaGain.gain.value = 0;
  inputNode.connect(vcaGain);
  vcaGain.connect(outGain);
  // Stereo-linked feedforward detector: max(|L|, |R|) avoids phase cancellation
  // and keeps mono / hard-panned stereo at identical threshold sensitivity.
  const preScale = ctx.createGain();
  preScale.gain.value = GATE_PRE_SCALE;
  const splitter = ctx.createChannelSplitter(2);
  const absL = ctx.createWaveShaper();
  absL.oversample = "none";
  absL.curve = GATE_ABS_CURVE;
  const absR = ctx.createWaveShaper();
  absR.oversample = "none";
  absR.curve = GATE_ABS_CURVE;
  const negL = ctx.createGain();
  negL.gain.value = -1;
  const diffPos = ctx.createWaveShaper();
  diffPos.oversample = "none";
  diffPos.curve = GATE_POS_CURVE;
  const maxEnvIn = ctx.createGain();

  // Parallel critically-damped attack/release envelope followers: max(fast, slow)
  const lowpass = (hz: number) => {
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.value = GATE_CRITICALLY_DAMPED_Q;
    filter.frequency.value = Math.min(hz, ctx.sampleRate * 0.45);
    return filter;
  };
  const fast = lowpass(1 / (Math.PI * GATE_ATTACK_SEC));
  // Four poles suppress low-note ripple. Split the release time between stages.
  const slow = lowpass(2 / (Math.PI * GATE_RELEASE_SEC));
  const sustain = lowpass(2 / (Math.PI * GATE_RELEASE_SEC));
  // A rectified bass note still ripples through the fast filter. Keep this
  // branch below the settled envelope so it opens transients without
  // repeatedly changing the gain on sustained notes around the threshold.
  const transient = ctx.createGain();
  transient.gain.value = 0.7;
  const negFast = ctx.createGain();
  negFast.gain.value = -1;
  const holdPos = ctx.createWaveShaper();
  holdPos.oversample = "none";
  holdPos.curve = GATE_POS_CURVE;
  const envSum = ctx.createGain();

  // Threshold-normalized gain mapping (1.0 = exactly at thresholdDb across -80..-6 dB)
  const threshScale = ctx.createGain();
  const gateShaper = ctx.createWaveShaper();
  gateShaper.oversample = "none";
  gateShaper.curve = makeGateGainCurve();

  inputNode.connect(preScale);
  preScale.connect(splitter);
  splitter.connect(absL, 0);
  splitter.connect(absR, 1);
  absL.connect(negL);
  absR.connect(diffPos);
  negL.connect(diffPos);
  absL.connect(maxEnvIn);
  diffPos.connect(maxEnvIn);
  maxEnvIn.connect(fast);
  maxEnvIn.connect(slow);
  fast.connect(transient);
  transient.connect(negFast);
  slow.connect(sustain);
  sustain.connect(holdPos);
  negFast.connect(holdPos);
  transient.connect(envSum);
  holdPos.connect(envSum);
  envSum.connect(threshScale);
  threshScale.connect(gateShaper);
  // Round abrupt control changes, especially on loud initial transients.
  const smooth = lowpass(200);
  gateShaper.connect(smooth);
  smooth.connect(vcaGain.gain);

  nodes.push(vcaGain, preScale, splitter, absL, absR, negL, diffPos, maxEnvIn,
    fast, slow, sustain, transient, negFast, holdPos, envSum, threshScale, gateShaper, smooth);
  return threshScale.gain;
}

export const GATE_DEVICE_DEFINITION: DeviceDefinition = {
  typeId: "pocket.dynamics.gate",
  name: "Noise Gate",
  shortName: "Gate",
  version: 1,
  vendor: "Pocket Rehearsal",
  category: "dynamics",
  kind: "effect",
  channelLayouts: ["mono", "stereo"],
  capabilities: BASE_CAPS,
  parameters: [
    {
      id: "thresholdDb",
      label: "Threshold",
      type: "number",
      unit: "dB",
      valueDomain: "physical",
      min: -80,
      max: -6,
      step: 1,
      defaultValue: -45,
      scaling: "linear",
      automatable: false, // Preserve the existing gate automation contract.
    },
    OUTPUT_DB_PARAM,
  ],
  createProcessor(host: DeviceHostContext, initial: PluginInstance): DeviceProcessor {
    const ctx = host.context;
    const inputNode = ctx.createGain();
    const outputNode = ctx.createGain();
    const bypassDry = ctx.createGain();
    const activeWet = ctx.createGain();
    const outGain = ctx.createGain();
    inputNode.connect(bypassDry);
    bypassDry.connect(outputNode);
    outGain.connect(activeWet);
    activeWet.connect(outputNode);
    const allNodes: AudioNode[] = [inputNode, outputNode, bypassDry, activeWet, outGain];
    const detector = host.calibratedDSP ? connectGateDetector(ctx, inputNode, outGain, allNodes) : null;
    const legacy = detector ? null : ctx.createWaveShaper();
    if (legacy) {
      inputNode.connect(legacy);
      legacy.connect(outGain);
      allNodes.push(legacy);
    }

    let thresholdDb = -45;
    let outputDb = 0;
    let bypassed = false;
    let disposed = false;

    const setInitialOrSmooth = (param: AudioParam, value: number, t: number, immediate: boolean, tc = PARAM_TC) => {
      if (immediate) {
        param.value = value;
        param.setValueAtTime(value, Math.max(0, t));
      } else {
        setSmooth(param, value, t, host.isOffline, tc);
      }
    };

    const apply = (atTime?: number, changed?: string, immediate = false) => {
      const t = atTime ?? ctx.currentTime;
      if (!changed || changed === "thresholdDb") {
        const threshLin = Math.pow(10, clamp(thresholdDb, -80, -6) / 20);
        if (legacy) legacy.curve = makeSoftGateCurve(thresholdDb);
        if (detector) setInitialOrSmooth(detector, GATE_RECT_PEAK_CAL / threshLin, t, immediate);
      }
      if (!changed || changed === "outputDb") {
        setInitialOrSmooth(outGain.gain, dbToLinearGain(outputDb), t, immediate);
      }
      if (!changed || changed === "bypass") {
        setInitialOrSmooth(bypassDry.gain, bypassed ? 1 : 0, t, immediate, BYPASS_TC);
        setInitialOrSmooth(activeWet.gain, bypassed ? 0 : 1, t, immediate, BYPASS_TC);
      }
    };

    const applyInitial = (state: PluginInstance) => {
      if (typeof state.params.thresholdDb === "number") thresholdDb = clamp(state.params.thresholdDb, -80, -6);
      if (typeof state.params.outputDb === "number") outputDb = clamp(state.params.outputDb, -18, 18);
      bypassed = Boolean(state.bypass);
      apply(ctx.currentTime, undefined, true);
    };
    applyInitial(initial);
    const proc: DeviceProcessor = {
      instanceId: initial.instanceId,
      typeId: GATE_DEVICE_DEFINITION.typeId,
      input: inputNode,
      output: outputNode,
      updateParam(paramId, value, atTime) {
        if (disposed || typeof value !== "number") return;
        if (paramId === "thresholdDb") thresholdDb = clamp(value, -80, -6);
        else if (paramId === "outputDb") outputDb = clamp(value, -18, 18);
        else return;
        apply(atTime, paramId);
      },
      setBypass(b, atTime) {
        if (disposed) return;
        bypassed = Boolean(b);
        apply(atTime, "bypass");
      },
      getState: () => ({ instanceId: initial.instanceId, typeId: initial.typeId, stateVersion: initial.stateVersion, bypass: bypassed, params: { thresholdDb, outputDb } }),
      scheduleAutomation(paramId, keyframes, t0 = ctx.currentTime) {
        if (disposed) return;
        if (paramId === "outputDb") scheduleDeviceParam(outGain.gain, keyframes, t0, v => dbToLinearGain(v), true);
      },
      getLatencySamples: () => 0,
      getTailSeconds: () => 0,
      dispose() {
        if (disposed) return;
        disposed = true;
        for (const n of allNodes) {
          try { n?.disconnect(); } catch {}
        }
      },
    };
    return proc;
  },
};

// ---------------------------------------------------------------------------
// 2. Pedal Compressor (pocket.dynamics.comp)
// ---------------------------------------------------------------------------
export const COMP_PEDAL_DEFINITION: DeviceDefinition = {
  typeId: "pocket.dynamics.comp",
  name: "Pedal Compressor",
  shortName: "Comp",
  version: 1,
  vendor: "Pocket Rehearsal",
  category: "dynamics",
  kind: "effect",
  channelLayouts: ["mono", "stereo"],
  capabilities: BASE_CAPS,
  parameters: [
    {
      id: "sustain",
      label: "Sustain",
      type: "number",
      unit: "%",
      valueDomain: "percent",
      min: 0,
      max: 100,
      step: 1,
      defaultValue: 45,
      scaling: "linear",
      automatable: true,
    },
    {
      id: "attackMs",
      label: "Attack",
      type: "number",
      unit: "ms",
      valueDomain: "physical",
      min: 1,
      max: 100,
      step: 1,
      defaultValue: 10,
      scaling: "linear",
      automatable: false,
    },
    {
      id: "releaseMs",
      label: "Release",
      type: "number",
      unit: "ms",
      valueDomain: "physical",
      min: 20,
      max: 500,
      step: 5,
      defaultValue: 120,
      scaling: "linear",
      automatable: false,
    },
    MIX_PARAM(100),
    OUTPUT_DB_PARAM,
  ],
  createProcessor(host: DeviceHostContext, initial: PluginInstance): DeviceProcessor {
    const g = dynamicsGraph(host, initial, COMP_PEDAL_DEFINITION);
    const dryBlend = g.gain(), wetBlend = g.gain(), makeup = g.gain(), output = g.gain();
    g.bind("mix", dryBlend.gain, v => 1 - v / 100);
    g.bind("mix", wetBlend.gain, v => v / 100);
    g.bind("sustain", makeup.gain, v => 1 + v * 0.0045);
    g.bind("outputDb", output.gain, dbToLinearGain, true);

    // Keep the original control law and preserve time alignment at every mix.
    const compressed = g.compressor(g.input, "sustain", "sustain", "attackMs", "releaseMs", 12, {
      threshold: sustain => -6 - sustain * 0.34,
      ratio: sustain => 1.5 + sustain * 0.065,
      time: ms => ms / 1000,
      meter: () => wetBlend.gain.value > 0,
    });
    g.input.connect(dryBlend).connect(makeup);
    compressed.connect(wetBlend).connect(makeup);
    makeup.connect(output).connect(g.wet);
    return g.finish(0);
  },
};

// ---------------------------------------------------------------------------
const REDUCE_ALIASING = {
  id: "reduceAliasing", label: "Reduce aliasing", type: "boolean", unit: "bool",
  valueDomain: "physical", defaultValue: false, scaling: "stepped", automatable: false,
} as const;

// Approximate the average across a sample using two quarter-step estimates
// x[n] ± (x[n] - x[n-1]) / 4. Both paths use the current sample. Their linear
// terms sum to x[n], so no compensating delay is needed on the dry path.
// This softens fast clipped transitions. It cannot remove every folded harmonic.
function pedalShaper(host: DeviceHostContext, input: AudioNode, output: AudioNode) {
  const ctx = host.context;
  const classic = ctx.createWaveShaper();
  classic.oversample = "none";
  const direct = ctx.createGain();
  input.connect(classic);
  classic.connect(direct);
  direct.connect(output);
  let smooth: GainNode | undefined;
  const branches: WaveShaperNode[] = [];
  const nodes: AudioNode[] = [classic, direct];
  let curve: Float32Array<ArrayBuffer>;
  return {
    set curve(value: Float32Array<ArrayBuffer>) {
      if (curve === value) return;
      curve = value;
      classic.curve = value;
      for (const branch of branches) branch.curve = value;
    },
    select(enabled: boolean, at?: number, initial = false) {
      if (!enabled && !smooth) return;
      if (!smooth) {
        smooth = ctx.createGain();
        smooth.gain.value = 0;
        nodes.push(smooth);
        for (const offset of [-0.25, 0.25]) {
          const tap = ctx.createIIRFilter([1 + offset, -offset], [1]);
          const branch = ctx.createWaveShaper();
          branch.oversample = "none";
          branch.curve = curve;
          input.connect(tap);
          tap.connect(branch);
          branch.connect(smooth);
          branches.push(branch);
          nodes.push(tap, branch);
        }
        smooth.connect(output);
      }
      const t = at ?? ctx.currentTime;
      setSmooth(direct.gain, enabled ? 0 : 1, t, initial || host.isOffline);
      setSmooth(smooth.gain, enabled ? 0.5 : 0, t, initial || host.isOffline);
    },
    dispose() {
      for (const node of nodes) node.disconnect();
    },
  };
}

// ---------------------------------------------------------------------------
// 3. Distortion (pocket.drive.distortion)
// ---------------------------------------------------------------------------
export const DISTORTION_PEDAL_DEFINITION: DeviceDefinition = {
  typeId: "pocket.drive.distortion",
  name: "Distortion",
  shortName: "Dist",
  version: 1,
  vendor: "Pocket Rehearsal",
  category: "amp",
  kind: "effect",
  channelLayouts: ["mono", "stereo"],
  capabilities: BASE_CAPS,
  parameters: [
    { id: "gain", label: "Gain", type: "number", unit: "%", valueDomain: "percent", min: 0, max: 100, step: 1, defaultValue: 60, scaling: "linear", automatable: false },
    { id: "toneHz", label: "Tone", type: "number", unit: "Hz", valueDomain: "physical", min: 900, max: 8000, step: 50, defaultValue: 3400, scaling: "log", automatable: true },
    MIX_PARAM(100),
    REDUCE_ALIASING,
    OUTPUT_DB_PARAM,
  ],
  createProcessor(host: DeviceHostContext, initial: PluginInstance): DeviceProcessor {
    const ctx = host.context;
    const inputNode = ctx.createGain();
    const outputNode = ctx.createGain();
    const bypassDry = ctx.createGain();
    const activeWet = ctx.createGain();
    let reduceAliasing = initial.params.reduceAliasing === true;
    const tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.Q.value = host.calibratedDSP ? 20 * Math.log10(Math.SQRT1_2) : Math.SQRT1_2;
    const dryBlend = ctx.createGain();
    const wetBlend = ctx.createGain();
    const outGain = ctx.createGain();

    inputNode.connect(bypassDry);
    bypassDry.connect(outputNode);
    inputNode.connect(dryBlend);
    dryBlend.connect(outGain);
    const shaper = pedalShaper(host, inputNode, tone);
    tone.connect(wetBlend);
    wetBlend.connect(outGain);
    outGain.connect(activeWet);
    activeWet.connect(outputNode);

    let gain = 60;
    let toneHz = 3400;
    let mix = 100;
    let outputDb = 0;
    let bypassed = false;
    let disposed = false;

    const apply = (atTime?: number, changed?: string) => {
      const t = atTime ?? ctx.currentTime;
      shaper.curve = makeDistortionCurve(gain);
      if (!changed || changed === "toneHz") setSmooth(tone.frequency, clamp(toneHz, 900, Math.min(8000, ctx.sampleRate * 0.45)), t, host.isOffline);
      const w = mix / 100;
      if (!changed || changed === "mix") setSmooth(wetBlend.gain, w * 0.62, t, host.isOffline);
      if (!changed || changed === "mix") setSmooth(dryBlend.gain, 1 - w, t, host.isOffline);
      if (!changed || changed === "outputDb") setSmooth(outGain.gain, dbToLinearGain(outputDb), t, host.isOffline);
      setSmooth(bypassDry.gain, bypassed ? 1 : 0, t, host.isOffline, BYPASS_TC);
      setSmooth(activeWet.gain, bypassed ? 0 : 1, t, host.isOffline, BYPASS_TC);
    };

    const applyInitial = (state: PluginInstance) => {
        if (typeof state.params.gain === "number") gain = clamp(state.params.gain, 0, 100);
        if (typeof state.params.toneHz === "number") toneHz = clamp(state.params.toneHz, 900, 8000);
        if (typeof state.params.mix === "number") mix = clamp(state.params.mix, 0, 100);
        if (typeof state.params.outputDb === "number") outputDb = clamp(state.params.outputDb, -18, 18);
        bypassed = Boolean(state.bypass);
        apply();
    };
    applyInitial(initial);
    shaper.select(reduceAliasing, undefined, true);
    const proc: DeviceProcessor = {
      instanceId: initial.instanceId,
      typeId: DISTORTION_PEDAL_DEFINITION.typeId,
      input: inputNode,
      output: outputNode,
      updateParam(paramId, value, atTime) {
        if (disposed) return;
        if (paramId === "reduceAliasing" && typeof value === "boolean") {
          shaper.select(value, atTime);
          reduceAliasing = value;
          return;
        }
        if (typeof value !== "number") return;
        if (paramId === "gain") gain = clamp(value, 0, 100);
        else if (paramId === "toneHz") toneHz = clamp(value, 900, 8000);
        else if (paramId === "mix") mix = clamp(value, 0, 100);
        else if (paramId === "outputDb") outputDb = clamp(value, -18, 18);
        else return;
        apply(atTime, paramId);
      },
      setBypass(b, atTime) { if (!disposed) { bypassed = Boolean(b); apply(atTime); } },
      getState: () => ({ instanceId: initial.instanceId, typeId: initial.typeId, stateVersion: initial.stateVersion, bypass: bypassed, params: { reduceAliasing, gain, toneHz, mix, outputDb } }),
      scheduleAutomation(paramId, keyframes, t0 = ctx.currentTime) {
        if (disposed) return;
        if (paramId === "toneHz") scheduleDeviceParam(tone.frequency, keyframes, t0, v => v);
        if (paramId === "mix") scheduleDeviceParam(wetBlend.gain, keyframes, t0, v => v / 100 * 0.62);
        if (paramId === "mix") scheduleDeviceParam(dryBlend.gain, keyframes, t0, v => 1 - v / 100 * 1);
        if (paramId === "outputDb") scheduleDeviceParam(outGain.gain, keyframes, t0, v => dbToLinearGain(v), true);
      },
      getLatencySamples: () => 0,
      getTailSeconds: () => 0,
      dispose() {
        if (disposed) return;
        disposed = true;
        shaper.dispose();
        for (const n of [inputNode, outputNode, bypassDry, activeWet, tone, dryBlend, wetBlend, outGain]) {
          try { n?.disconnect(); } catch {}
        }
      },
    };
    return proc;
  },
};

// ---------------------------------------------------------------------------
// 4. Fuzz (pocket.drive.fuzz)
// ---------------------------------------------------------------------------
export const FUZZ_PEDAL_DEFINITION: DeviceDefinition = {
  typeId: "pocket.drive.fuzz",
  name: "Fuzz",
  shortName: "Fuzz",
  version: 1,
  vendor: "Pocket Rehearsal",
  category: "amp",
  kind: "effect",
  channelLayouts: ["mono", "stereo"],
  capabilities: BASE_CAPS,
  parameters: [
    { id: "fuzz", label: "Fuzz", type: "number", unit: "%", valueDomain: "percent", min: 0, max: 100, step: 1, defaultValue: 70, scaling: "linear", automatable: false },
    { id: "toneHz", label: "Tone", type: "number", unit: "Hz", valueDomain: "physical", min: 600, max: 6500, step: 50, defaultValue: 2600, scaling: "log", automatable: true },
    { id: "gateBias", label: "Bias", type: "number", unit: "%", valueDomain: "percent", min: 0, max: 100, step: 1, defaultValue: 15, scaling: "linear", automatable: false },
    REDUCE_ALIASING,
    OUTPUT_DB_PARAM,
  ],
  createProcessor(host: DeviceHostContext, initial: PluginInstance): DeviceProcessor {
    const ctx = host.context;
    const inputNode = ctx.createGain();
    const outputNode = ctx.createGain();
    const bypassDry = ctx.createGain();
    const activeWet = ctx.createGain();
    let reduceAliasing = initial.params.reduceAliasing === true;
    const dcBlock = host.calibratedDSP ? createDcBlocker(ctx) : undefined;
    const tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.Q.value = host.calibratedDSP ? 20 * Math.log10(Math.SQRT1_2) : Math.SQRT1_2;
    const outGain = ctx.createGain();

    inputNode.connect(bypassDry);
    bypassDry.connect(outputNode);
    const shaper = pedalShaper(host, inputNode, dcBlock ?? tone);
    dcBlock?.connect(tone);
    tone.connect(outGain);
    outGain.connect(activeWet);
    activeWet.connect(outputNode);

    let fuzz = 70;
    let toneHz = 2600;
    let gateBias = 15;
    let outputDb = 0;
    let bypassed = false;
    let disposed = false;

    const apply = (atTime?: number, changed?: string) => {
      const t = atTime ?? ctx.currentTime;
      shaper.curve = makeFuzzCurve(fuzz, gateBias);
      if (!changed || changed === "toneHz") setSmooth(tone.frequency, clamp(toneHz, 600, Math.min(6500, ctx.sampleRate * 0.45)), t, host.isOffline);
      if (!changed || changed === "outputDb") setSmooth(outGain.gain, 0.52 * dbToLinearGain(outputDb), t, host.isOffline);
      setSmooth(bypassDry.gain, bypassed ? 1 : 0, t, host.isOffline, BYPASS_TC);
      setSmooth(activeWet.gain, bypassed ? 0 : 1, t, host.isOffline, BYPASS_TC);
    };

    const applyInitial = (state: PluginInstance) => {
        if (typeof state.params.fuzz === "number") fuzz = clamp(state.params.fuzz, 0, 100);
        if (typeof state.params.toneHz === "number") toneHz = clamp(state.params.toneHz, 600, 6500);
        if (typeof state.params.gateBias === "number") gateBias = clamp(state.params.gateBias, 0, 100);
        if (typeof state.params.outputDb === "number") outputDb = clamp(state.params.outputDb, -18, 18);
        bypassed = Boolean(state.bypass);
        apply();
    };
    applyInitial(initial);
    shaper.select(reduceAliasing, undefined, true);
    const proc: DeviceProcessor = {
      instanceId: initial.instanceId,
      typeId: FUZZ_PEDAL_DEFINITION.typeId,
      input: inputNode,
      output: outputNode,
      updateParam(paramId, value, atTime) {
        if (disposed) return;
        if (paramId === "reduceAliasing" && typeof value === "boolean") {
          shaper.select(value, atTime);
          reduceAliasing = value;
          return;
        }
        if (typeof value !== "number") return;
        if (paramId === "fuzz") fuzz = clamp(value, 0, 100);
        else if (paramId === "toneHz") toneHz = clamp(value, 600, 6500);
        else if (paramId === "gateBias") gateBias = clamp(value, 0, 100);
        else if (paramId === "outputDb") outputDb = clamp(value, -18, 18);
        else return;
        apply(atTime, paramId);
      },
      setBypass(b, atTime) { if (!disposed) { bypassed = Boolean(b); apply(atTime); } },
      getState: () => ({ instanceId: initial.instanceId, typeId: initial.typeId, stateVersion: initial.stateVersion, bypass: bypassed, params: { reduceAliasing, fuzz, toneHz, gateBias, outputDb } }),
      scheduleAutomation(paramId, keyframes, t0 = ctx.currentTime) {
        if (disposed) return;
        if (paramId === "toneHz") scheduleDeviceParam(tone.frequency, keyframes, t0, v => v);
        if (paramId === "outputDb") scheduleDeviceParam(outGain.gain, keyframes, t0, v => 0.52 * dbToLinearGain(v), true);
      },
      getLatencySamples: () => 0,
      getTailSeconds: () => 0,
      dispose() {
        if (disposed) return;
        disposed = true;
        shaper.dispose();
        for (const n of [inputNode, outputNode, bypassDry, activeWet, dcBlock, tone, outGain]) {
          try { n?.disconnect(); } catch {}
        }
      },
    };
    return proc;
  },
};

// ---------------------------------------------------------------------------
// 5. Wah (pocket.filter.wah)
// ---------------------------------------------------------------------------
export const WAH_PEDAL_DEFINITION: DeviceDefinition = {
  typeId: "pocket.filter.wah",
  name: "Wah",
  shortName: "Wah",
  version: 1,
  vendor: "Pocket Rehearsal",
  category: "eq",
  kind: "effect",
  channelLayouts: ["mono", "stereo"],
  capabilities: BASE_CAPS,
  parameters: [
    { id: "freqHz", label: "Pedal Sweep", type: "number", unit: "Hz", valueDomain: "physical", min: 300, max: 2600, step: 10, defaultValue: 900, scaling: "log", automatable: true },
    { id: "resonance", label: "Resonance", type: "number", unit: "Q", valueDomain: "physical", min: 1, max: 12, step: 0.1, defaultValue: 5.5, scaling: "linear", automatable: true },
    MIX_PARAM(100),
    OUTPUT_DB_PARAM,
  ],
  createProcessor(host: DeviceHostContext, initial: PluginInstance): DeviceProcessor {
    const ctx = host.context;
    const inputNode = ctx.createGain();
    const outputNode = ctx.createGain();
    const bypassDry = ctx.createGain();
    const activeWet = ctx.createGain();
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    const dryBlend = ctx.createGain();
    const wetBlend = ctx.createGain();
    const outGain = ctx.createGain();

    inputNode.connect(bypassDry);
    bypassDry.connect(outputNode);
    inputNode.connect(dryBlend);
    dryBlend.connect(outGain);
    inputNode.connect(bp);
    bp.connect(wetBlend);
    wetBlend.connect(outGain);
    outGain.connect(activeWet);
    activeWet.connect(outputNode);

    let freqHz = 900;
    let resonance = 5.5;
    let mix = 100;
    let outputDb = 0;
    let bypassed = false;
    let disposed = false;

    const apply = (atTime?: number, changed?: string) => {
      const t = atTime ?? ctx.currentTime;
      if (!changed || changed === "freqHz") setSmooth(bp.frequency, clamp(freqHz, 300, 2600), t, host.isOffline);
      if (!changed || changed === "resonance") setSmooth(bp.Q, clamp(resonance, 1, 12), t, host.isOffline);
      const w = mix / 100;
      if (!changed || changed === "mix") setSmooth(wetBlend.gain, w * 1.6, t, host.isOffline);
      if (!changed || changed === "mix") setSmooth(dryBlend.gain, 1 - w, t, host.isOffline);
      if (!changed || changed === "outputDb") setSmooth(outGain.gain, dbToLinearGain(outputDb), t, host.isOffline);
      setSmooth(bypassDry.gain, bypassed ? 1 : 0, t, host.isOffline, BYPASS_TC);
      setSmooth(activeWet.gain, bypassed ? 0 : 1, t, host.isOffline, BYPASS_TC);
    };

    const applyInitial = (state: PluginInstance) => {
        if (typeof state.params.freqHz === "number") freqHz = clamp(state.params.freqHz, 300, 2600);
        if (typeof state.params.resonance === "number") resonance = clamp(state.params.resonance, 1, 12);
        if (typeof state.params.mix === "number") mix = clamp(state.params.mix, 0, 100);
        if (typeof state.params.outputDb === "number") outputDb = clamp(state.params.outputDb, -18, 18);
        bypassed = Boolean(state.bypass);
        apply();
    };
    applyInitial(initial);
    const proc: DeviceProcessor = {
      instanceId: initial.instanceId,
      typeId: WAH_PEDAL_DEFINITION.typeId,
      input: inputNode,
      output: outputNode,
      updateParam(paramId, value, atTime) {
        if (disposed || typeof value !== "number") return;
        if (paramId === "freqHz") freqHz = clamp(value, 300, 2600);
        else if (paramId === "resonance") resonance = clamp(value, 1, 12);
        else if (paramId === "mix") mix = clamp(value, 0, 100);
        else if (paramId === "outputDb") outputDb = clamp(value, -18, 18);
        else return;
        apply(atTime, paramId);
      },
      setBypass(b, atTime) { if (!disposed) { bypassed = Boolean(b); apply(atTime); } },
      getState: () => ({ instanceId: initial.instanceId, typeId: initial.typeId, stateVersion: initial.stateVersion, bypass: bypassed, params: { freqHz, resonance, mix, outputDb } }),
      scheduleAutomation(paramId, keyframes, t0 = ctx.currentTime) {
        if (disposed) return;
        if (paramId === "freqHz") scheduleDeviceParam(bp.frequency, keyframes, t0, v => v);
        if (paramId === "resonance") scheduleDeviceParam(bp.Q, keyframes, t0, v => v);
        if (paramId === "mix") scheduleDeviceParam(wetBlend.gain, keyframes, t0, v => v / 100 * 1.6);
        if (paramId === "mix") scheduleDeviceParam(dryBlend.gain, keyframes, t0, v => 1 - v / 100 * 1);
        if (paramId === "outputDb") scheduleDeviceParam(outGain.gain, keyframes, t0, v => dbToLinearGain(v), true);
      },
      getLatencySamples: () => 0,
      getTailSeconds: () => 0,
      dispose() {
        if (disposed) return;
        disposed = true;
        for (const n of [inputNode, outputNode, bypassDry, activeWet, bp, dryBlend, wetBlend, outGain]) {
          try { n?.disconnect(); } catch {}
        }
      },
    };
    return proc;
  },
};

// ---------------------------------------------------------------------------
// 6. Chorus (pocket.mod.chorus)
// ---------------------------------------------------------------------------
export const CHORUS_PEDAL_DEFINITION: DeviceDefinition = {
  typeId: "pocket.mod.chorus",
  name: "Chorus",
  shortName: "Chorus",
  version: 1,
  vendor: "Pocket Rehearsal",
  category: "modulation",
  kind: "effect",
  channelLayouts: ["mono", "stereo"],
  capabilities: BASE_CAPS,
  parameters: [
    { id: "rateHz", label: "Rate", type: "number", unit: "Hz", valueDomain: "physical", min: 0.1, max: 5, step: 0.05, defaultValue: 0.8, scaling: "log", automatable: true },
    { id: "depth", label: "Depth", type: "number", unit: "%", valueDomain: "percent", min: 0, max: 100, step: 1, defaultValue: 45, scaling: "linear", automatable: true },
    MIX_PARAM(50),
    OUTPUT_DB_PARAM,
  ],
  createProcessor(host: DeviceHostContext, initial: PluginInstance): DeviceProcessor {
    const ctx = host.context;
    const inputNode = ctx.createGain();
    const outputNode = ctx.createGain();
    const bypassDry = ctx.createGain();
    const activeWet = ctx.createGain();
    const delay = ctx.createDelay(0.1);
    delay.delayTime.value = 0.015;
    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    const lfoDepth = ctx.createGain();
    const dryBlend = ctx.createGain();
    const wetBlend = ctx.createGain();
    const outGain = ctx.createGain();

    lfo.connect(lfoDepth);
    lfoDepth.connect(delay.delayTime);
    lfo.start(0);

    inputNode.connect(bypassDry);
    bypassDry.connect(outputNode);
    inputNode.connect(dryBlend);
    dryBlend.connect(outGain);
    inputNode.connect(delay);
    delay.connect(wetBlend);
    wetBlend.connect(outGain);
    outGain.connect(activeWet);
    activeWet.connect(outputNode);

    let rateHz = 0.8;
    let depth = 45;
    let mix = 50;
    let outputDb = 0;
    let bypassed = false;
    let disposed = false;

    const apply = (atTime?: number, changed?: string) => {
      const t = atTime ?? ctx.currentTime;
      if (!changed || changed === "rateHz") setSmooth(lfo.frequency, clamp(rateHz, 0.1, 5), t, host.isOffline);
      if (!changed || changed === "depth") setSmooth(lfoDepth.gain, (depth / 100) * 0.005, t, host.isOffline);
      const w = mix / 100;
      if (!changed || changed === "mix") setSmooth(wetBlend.gain, w * 0.75, t, host.isOffline);
      if (!changed || changed === "mix") setSmooth(dryBlend.gain, 1 - w * 0.35, t, host.isOffline);
      if (!changed || changed === "outputDb") setSmooth(outGain.gain, dbToLinearGain(outputDb), t, host.isOffline);
      setSmooth(bypassDry.gain, bypassed ? 1 : 0, t, host.isOffline, BYPASS_TC);
      setSmooth(activeWet.gain, bypassed ? 0 : 1, t, host.isOffline, BYPASS_TC);
    };

    const applyInitial = (state: PluginInstance) => {
        if (typeof state.params.rateHz === "number") rateHz = clamp(state.params.rateHz, 0.1, 5);
        if (typeof state.params.depth === "number") depth = clamp(state.params.depth, 0, 100);
        if (typeof state.params.mix === "number") mix = clamp(state.params.mix, 0, 100);
        if (typeof state.params.outputDb === "number") outputDb = clamp(state.params.outputDb, -18, 18);
        bypassed = Boolean(state.bypass);
        apply();
    };
    applyInitial(initial);
    const proc: DeviceProcessor = {
      instanceId: initial.instanceId,
      typeId: CHORUS_PEDAL_DEFINITION.typeId,
      input: inputNode,
      output: outputNode,
      updateParam(paramId, value, atTime) {
        if (disposed || typeof value !== "number") return;
        if (paramId === "rateHz") rateHz = clamp(value, 0.1, 5);
        else if (paramId === "depth") depth = clamp(value, 0, 100);
        else if (paramId === "mix") mix = clamp(value, 0, 100);
        else if (paramId === "outputDb") outputDb = clamp(value, -18, 18);
        else return;
        apply(atTime, paramId);
      },
      setBypass(b, atTime) { if (!disposed) { bypassed = Boolean(b); apply(atTime); } },
      getState: () => ({ instanceId: initial.instanceId, typeId: initial.typeId, stateVersion: initial.stateVersion, bypass: bypassed, params: { rateHz, depth, mix, outputDb } }),
      scheduleAutomation(paramId, keyframes, t0 = ctx.currentTime) {
        if (disposed) return;
        if (paramId === "depth") scheduleDeviceParam(lfoDepth.gain, keyframes, t0, v => v * 0.00005);
        if (paramId === "mix") scheduleDeviceParam(wetBlend.gain, keyframes, t0, v => v / 100 * 0.75);
        if (paramId === "mix") scheduleDeviceParam(dryBlend.gain, keyframes, t0, v => 1 - v / 100 * 0.35);
        if (paramId === "rateHz") scheduleDeviceParam(lfo.frequency, keyframes, t0, v => v);
        if (paramId === "outputDb") scheduleDeviceParam(outGain.gain, keyframes, t0, v => dbToLinearGain(v), true);
      },
      getLatencySamples: () => 0,
      getTailSeconds: () => (bypassed ? 0 : 0.03),
      dispose() {
        if (disposed) return;
        disposed = true;
        try { lfo.stop(); } catch {}
        for (const n of [inputNode, outputNode, bypassDry, activeWet, delay, lfo, lfoDepth, dryBlend, wetBlend, outGain]) {
          try { n?.disconnect(); } catch {}
        }
      },
    };
    return proc;
  },
};

// ---------------------------------------------------------------------------
// 7. Flanger (pocket.mod.flanger)
// ---------------------------------------------------------------------------
export const FLANGER_PEDAL_DEFINITION: DeviceDefinition = {
  typeId: "pocket.mod.flanger",
  name: "Flanger",
  shortName: "Flange",
  version: 1,
  vendor: "Pocket Rehearsal",
  category: "modulation",
  kind: "effect",
  channelLayouts: ["mono", "stereo"],
  capabilities: BASE_CAPS,
  parameters: [
    { id: "rateHz", label: "Rate", type: "number", unit: "Hz", valueDomain: "physical", min: 0.05, max: 3, step: 0.05, defaultValue: 0.35, scaling: "log", automatable: true },
    { id: "depth", label: "Depth", type: "number", unit: "%", valueDomain: "percent", min: 0, max: 100, step: 1, defaultValue: 60, scaling: "linear", automatable: true },
    { id: "feedback", label: "Feedback", type: "number", unit: "%", valueDomain: "percent", min: 0, max: 75, step: 1, defaultValue: 45, scaling: "linear", automatable: true },
    MIX_PARAM(50),
    OUTPUT_DB_PARAM,
  ],
  createProcessor(host: DeviceHostContext, initial: PluginInstance): DeviceProcessor {
    const ctx = host.context;
    const inputNode = ctx.createGain();
    const outputNode = ctx.createGain();
    const bypassDry = ctx.createGain();
    const activeWet = ctx.createGain();
    const feedGate = ctx.createGain();
    const delay = ctx.createDelay(0.05);
    delay.delayTime.value = 0.004;
    const fb = ctx.createGain();
    const lfo = ctx.createOscillator();
    lfo.type = "triangle";
    const lfoDepth = ctx.createGain();
    const dryBlend = ctx.createGain();
    const wetBlend = ctx.createGain();
    const outGain = ctx.createGain();

    lfo.connect(lfoDepth);
    lfoDepth.connect(delay.delayTime);
    lfo.start(0);

    inputNode.connect(bypassDry);
    bypassDry.connect(outputNode);
    inputNode.connect(dryBlend);
    dryBlend.connect(outGain);
    inputNode.connect(feedGate);
    feedGate.connect(delay);
    delay.connect(fb);
    fb.connect(delay);
    delay.connect(wetBlend);
    wetBlend.connect(outGain);
    outGain.connect(activeWet);
    activeWet.connect(outputNode);

    let rateHz = 0.35;
    let depth = 60;
    let feedback = 45;
    let mix = 50;
    let outputDb = 0;
    let bypassed = false;
    let disposed = false;

    const apply = (atTime?: number, changed?: string) => {
      const t = atTime ?? ctx.currentTime;
      if (!changed || changed === "rateHz") setSmooth(lfo.frequency, clamp(rateHz, 0.05, 3), t, host.isOffline);
      if (!changed || changed === "depth") setSmooth(lfoDepth.gain, (depth / 100) * 0.0032, t, host.isOffline);
      if (!changed || changed === "feedback" || changed === "bypass") setSmooth(fb.gain, bypassed ? 0 : (clamp(feedback, 0, 75) / 100), t, host.isOffline);
      setSmooth(feedGate.gain, bypassed ? 0 : 1, t, host.isOffline, BYPASS_TC);
      const w = mix / 100;
      if (!changed || changed === "mix") setSmooth(wetBlend.gain, w * 0.72, t, host.isOffline);
      if (!changed || changed === "mix") setSmooth(dryBlend.gain, 1 - w * 0.35, t, host.isOffline);
      if (!changed || changed === "outputDb") setSmooth(outGain.gain, dbToLinearGain(outputDb), t, host.isOffline);
      setSmooth(bypassDry.gain, bypassed ? 1 : 0, t, host.isOffline, BYPASS_TC);
      setSmooth(activeWet.gain, bypassed ? 0 : 1, t, host.isOffline, BYPASS_TC);
    };

    const applyInitial = (state: PluginInstance) => {
        if (typeof state.params.rateHz === "number") rateHz = clamp(state.params.rateHz, 0.05, 3);
        if (typeof state.params.depth === "number") depth = clamp(state.params.depth, 0, 100);
        if (typeof state.params.feedback === "number") feedback = clamp(state.params.feedback, 0, 75);
        if (typeof state.params.mix === "number") mix = clamp(state.params.mix, 0, 100);
        if (typeof state.params.outputDb === "number") outputDb = clamp(state.params.outputDb, -18, 18);
        bypassed = Boolean(state.bypass);
        apply();
    };
    applyInitial(initial);
    const proc: DeviceProcessor = {
      instanceId: initial.instanceId,
      typeId: FLANGER_PEDAL_DEFINITION.typeId,
      input: inputNode,
      output: outputNode,
      updateParam(paramId, value, atTime) {
        if (disposed || typeof value !== "number") return;
        if (paramId === "rateHz") rateHz = clamp(value, 0.05, 3);
        else if (paramId === "depth") depth = clamp(value, 0, 100);
        else if (paramId === "feedback") feedback = clamp(value, 0, 75);
        else if (paramId === "mix") mix = clamp(value, 0, 100);
        else if (paramId === "outputDb") outputDb = clamp(value, -18, 18);
        else return;
        apply(atTime, paramId);
      },
      setBypass(b, atTime) { if (!disposed) { bypassed = Boolean(b); apply(atTime); } },
      getState: () => ({ instanceId: initial.instanceId, typeId: initial.typeId, stateVersion: initial.stateVersion, bypass: bypassed, params: { rateHz, depth, feedback, mix, outputDb } }),
      scheduleAutomation(paramId, keyframes, t0 = ctx.currentTime) {
        if (disposed) return;
        if (paramId === "depth") scheduleDeviceParam(lfoDepth.gain, keyframes, t0, v => v * 0.000032);
        if (paramId === "feedback") scheduleDeviceParam(fb.gain, keyframes, t0, v => v / 100);
        if (paramId === "mix") scheduleDeviceParam(wetBlend.gain, keyframes, t0, v => v / 100 * 0.72);
        if (paramId === "mix") scheduleDeviceParam(dryBlend.gain, keyframes, t0, v => 1 - v / 100 * 0.35);
        if (paramId === "rateHz") scheduleDeviceParam(lfo.frequency, keyframes, t0, v => v);
        if (paramId === "outputDb") scheduleDeviceParam(outGain.gain, keyframes, t0, v => dbToLinearGain(v), true);
      },
      getLatencySamples: () => 0,
      getTailSeconds: () => (bypassed ? 0 : 0.08 + (feedback / 100) * 0.25),
      dispose() {
        if (disposed) return;
        disposed = true;
        try { lfo.stop(); } catch {}
        for (const n of [inputNode, outputNode, bypassDry, activeWet, feedGate, delay, fb, lfo, lfoDepth, dryBlend, wetBlend, outGain]) {
          try { n?.disconnect(); } catch {}
        }
      },
    };
    return proc;
  },
};

// ---------------------------------------------------------------------------
// 8. Phaser (pocket.mod.phaser)
// ---------------------------------------------------------------------------
export const PHASER_PEDAL_DEFINITION: DeviceDefinition = {
  typeId: "pocket.mod.phaser",
  name: "Phaser",
  shortName: "Phaser",
  version: 1,
  vendor: "Pocket Rehearsal",
  category: "modulation",
  kind: "effect",
  channelLayouts: ["mono", "stereo"],
  capabilities: BASE_CAPS,
  parameters: [
    { id: "rateHz", label: "Rate", type: "number", unit: "Hz", valueDomain: "physical", min: 0.05, max: 6, step: 0.05, defaultValue: 0.5, scaling: "log", automatable: true },
    { id: "depth", label: "Depth", type: "number", unit: "%", valueDomain: "percent", min: 0, max: 100, step: 1, defaultValue: 65, scaling: "linear", automatable: true },
    { id: "feedback", label: "Feedback", type: "number", unit: "%", valueDomain: "percent", min: 0, max: 70, step: 1, defaultValue: 30, scaling: "linear", automatable: true },
    MIX_PARAM(50),
    OUTPUT_DB_PARAM,
  ],
  createProcessor(host: DeviceHostContext, initial: PluginInstance): DeviceProcessor {
    const ctx = host.context;
    const inputNode = ctx.createGain();
    const outputNode = ctx.createGain();
    const bypassDry = ctx.createGain();
    const activeWet = ctx.createGain();
    const feedGate = ctx.createGain();
    const stages: BiquadFilterNode[] = Array.from({ length: 4 }, () => {
      const f = ctx.createBiquadFilter();
      f.type = "allpass";
      f.frequency.value = 700;
      f.Q.value = 0.9;
      return f;
    });
    const fb = ctx.createGain();
    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    const lfoDepth = ctx.createGain();
    const dryBlend = ctx.createGain();
    const wetBlend = ctx.createGain();
    const outGain = ctx.createGain();

    lfo.connect(lfoDepth);
    for (const st of stages) lfoDepth.connect(st.frequency);
    lfo.start(0);

    inputNode.connect(bypassDry);
    bypassDry.connect(outputNode);
    inputNode.connect(dryBlend);
    dryBlend.connect(outGain);
    inputNode.connect(feedGate);
    feedGate.connect(stages[0]);
    for (let i = 0; i < stages.length - 1; i++) stages[i].connect(stages[i + 1]);
    stages[stages.length - 1].connect(fb);
    fb.connect(stages[0]);
    stages[stages.length - 1].connect(wetBlend);
    wetBlend.connect(outGain);
    outGain.connect(activeWet);
    activeWet.connect(outputNode);

    let rateHz = 0.5;
    let depth = 65;
    let feedback = 30;
    let mix = 50;
    let outputDb = 0;
    let bypassed = false;
    let disposed = false;

    const apply = (atTime?: number, changed?: string) => {
      const t = atTime ?? ctx.currentTime;
      if (!changed || changed === "rateHz") setSmooth(lfo.frequency, clamp(rateHz, 0.05, 6), t, host.isOffline);
      if (!changed || changed === "depth") setSmooth(lfoDepth.gain, (depth / 100) * 520, t, host.isOffline);
      if (!changed || changed === "feedback" || changed === "bypass") setSmooth(fb.gain, bypassed ? 0 : (clamp(feedback, 0, 70) / 100), t, host.isOffline);
      setSmooth(feedGate.gain, bypassed ? 0 : 1, t, host.isOffline, BYPASS_TC);
      const w = mix / 100;
      if (!changed || changed === "mix") setSmooth(wetBlend.gain, w * 0.78, t, host.isOffline);
      if (!changed || changed === "mix") setSmooth(dryBlend.gain, 1 - w * 0.35, t, host.isOffline);
      if (!changed || changed === "outputDb") setSmooth(outGain.gain, dbToLinearGain(outputDb), t, host.isOffline);
      setSmooth(bypassDry.gain, bypassed ? 1 : 0, t, host.isOffline, BYPASS_TC);
      setSmooth(activeWet.gain, bypassed ? 0 : 1, t, host.isOffline, BYPASS_TC);
    };

    const applyInitial = (state: PluginInstance) => {
        if (typeof state.params.rateHz === "number") rateHz = clamp(state.params.rateHz, 0.05, 6);
        if (typeof state.params.depth === "number") depth = clamp(state.params.depth, 0, 100);
        if (typeof state.params.feedback === "number") feedback = clamp(state.params.feedback, 0, 70);
        if (typeof state.params.mix === "number") mix = clamp(state.params.mix, 0, 100);
        if (typeof state.params.outputDb === "number") outputDb = clamp(state.params.outputDb, -18, 18);
        bypassed = Boolean(state.bypass);
        apply();
    };
    applyInitial(initial);
    const proc: DeviceProcessor = {
      instanceId: initial.instanceId,
      typeId: PHASER_PEDAL_DEFINITION.typeId,
      input: inputNode,
      output: outputNode,
      updateParam(paramId, value, atTime) {
        if (disposed || typeof value !== "number") return;
        if (paramId === "rateHz") rateHz = clamp(value, 0.05, 6);
        else if (paramId === "depth") depth = clamp(value, 0, 100);
        else if (paramId === "feedback") feedback = clamp(value, 0, 70);
        else if (paramId === "mix") mix = clamp(value, 0, 100);
        else if (paramId === "outputDb") outputDb = clamp(value, -18, 18);
        else return;
        apply(atTime, paramId);
      },
      setBypass(b, atTime) { if (!disposed) { bypassed = Boolean(b); apply(atTime); } },
      getState: () => ({ instanceId: initial.instanceId, typeId: initial.typeId, stateVersion: initial.stateVersion, bypass: bypassed, params: { rateHz, depth, feedback, mix, outputDb } }),
      scheduleAutomation(paramId, keyframes, t0 = ctx.currentTime) {
        if (disposed) return;
        if (paramId === "depth") scheduleDeviceParam(lfoDepth.gain, keyframes, t0, v => v * 5.2);
        if (paramId === "feedback") scheduleDeviceParam(fb.gain, keyframes, t0, v => v / 100);
        if (paramId === "mix") scheduleDeviceParam(wetBlend.gain, keyframes, t0, v => v / 100 * 0.78);
        if (paramId === "mix") scheduleDeviceParam(dryBlend.gain, keyframes, t0, v => 1 - v / 100 * 0.35);
        if (paramId === "rateHz") scheduleDeviceParam(lfo.frequency, keyframes, t0, v => v);
        if (paramId === "outputDb") scheduleDeviceParam(outGain.gain, keyframes, t0, v => dbToLinearGain(v), true);
      },
      getLatencySamples: () => 0,
      getTailSeconds: () => (bypassed ? 0 : 0.05),
      dispose() {
        if (disposed) return;
        disposed = true;
        try { lfo.stop(); } catch {}
        for (const n of [inputNode, outputNode, bypassDry, activeWet, feedGate, ...stages, fb, lfo, lfoDepth, dryBlend, wetBlend, outGain]) {
          try { n?.disconnect(); } catch {}
        }
      },
    };
    return proc;
  },
};

// ---------------------------------------------------------------------------
// 9. Tremolo (pocket.mod.tremolo)
// ---------------------------------------------------------------------------
export const TREMOLO_PEDAL_DEFINITION: DeviceDefinition = {
  typeId: "pocket.mod.tremolo",
  name: "Tremolo",
  shortName: "Trem",
  version: 1,
  vendor: "Pocket Rehearsal",
  category: "modulation",
  kind: "effect",
  channelLayouts: ["mono", "stereo"],
  capabilities: BASE_CAPS,
  parameters: [
    { id: "rateHz", label: "Rate", type: "number", unit: "Hz", valueDomain: "physical", min: 0.5, max: 12, step: 0.1, defaultValue: 4.0, scaling: "log", automatable: true },
    { id: "depth", label: "Depth", type: "number", unit: "%", valueDomain: "percent", min: 0, max: 100, step: 1, defaultValue: 65, scaling: "linear", automatable: true },
    { id: "shape", label: "Wave", type: "enum", unit: "enum", valueDomain: "physical", enumValues: [{ value: "sine", label: "Sine" }, { value: "triangle", label: "Triangle" }, { value: "square", label: "Square" }], defaultValue: "sine", automatable: false },
    OUTPUT_DB_PARAM,
  ],
  createProcessor(host: DeviceHostContext, initial: PluginInstance): DeviceProcessor {
    const ctx = host.context;
    const inputNode = ctx.createGain();
    const outputNode = ctx.createGain();
    const bypassDry = ctx.createGain();
    const activeWet = ctx.createGain();
    const tremGain = ctx.createGain();
    const lfo = ctx.createOscillator();
    const lfoDepth = ctx.createGain();
    const outGain = ctx.createGain();

    lfo.connect(lfoDepth);
    lfoDepth.connect(tremGain.gain);
    lfo.start(0);

    inputNode.connect(bypassDry);
    bypassDry.connect(outputNode);
    inputNode.connect(tremGain);
    tremGain.connect(outGain);
    outGain.connect(activeWet);
    activeWet.connect(outputNode);

    let rateHz = 4.0;
    let depth = 65;
    let shape: "sine" | "triangle" | "square" = "sine";
    let outputDb = 0;
    let bypassed = false;
    let disposed = false;

    const apply = (atTime?: number, changed?: string) => {
      const t = atTime ?? ctx.currentTime;
      const d = (depth / 100) * 0.5;
      lfo.type = shape;
      if (!changed || changed === "rateHz") setSmooth(lfo.frequency, clamp(rateHz, 0.5, 12), t, host.isOffline);
      if (!changed || changed === "depth") setSmooth(tremGain.gain, 1 - d, t, host.isOffline);
      if (!changed || changed === "depth") setSmooth(lfoDepth.gain, d, t, host.isOffline);
      if (!changed || changed === "outputDb") setSmooth(outGain.gain, dbToLinearGain(outputDb), t, host.isOffline);
      setSmooth(bypassDry.gain, bypassed ? 1 : 0, t, host.isOffline, BYPASS_TC);
      setSmooth(activeWet.gain, bypassed ? 0 : 1, t, host.isOffline, BYPASS_TC);
    };

    const applyInitial = (state: PluginInstance) => {
        if (typeof state.params.rateHz === "number") rateHz = clamp(state.params.rateHz, 0.5, 12);
        if (typeof state.params.depth === "number") depth = clamp(state.params.depth, 0, 100);
        if (state.params.shape === "sine" || state.params.shape === "triangle" || state.params.shape === "square") shape = state.params.shape;
        if (typeof state.params.outputDb === "number") outputDb = clamp(state.params.outputDb, -18, 18);
        bypassed = Boolean(state.bypass);
        apply();
    };
    applyInitial(initial);
    const proc: DeviceProcessor = {
      instanceId: initial.instanceId,
      typeId: TREMOLO_PEDAL_DEFINITION.typeId,
      input: inputNode,
      output: outputNode,
      updateParam(paramId, value, atTime) {
        if (disposed) return;
        if (paramId === "rateHz" && typeof value === "number") rateHz = clamp(value, 0.5, 12);
        else if (paramId === "depth" && typeof value === "number") depth = clamp(value, 0, 100);
        else if (paramId === "shape" && (value === "sine" || value === "triangle" || value === "square")) shape = value;
        else if (paramId === "outputDb" && typeof value === "number") outputDb = clamp(value, -18, 18);
        else return;
        apply(atTime, paramId);
      },
      setBypass(b, atTime) { if (!disposed) { bypassed = Boolean(b); apply(atTime); } },
      getState: () => ({ instanceId: initial.instanceId, typeId: initial.typeId, stateVersion: initial.stateVersion, bypass: bypassed, params: { rateHz, depth, shape, outputDb } }),
      scheduleAutomation(paramId, keyframes, t0 = ctx.currentTime) {
        if (disposed) return;
        if (paramId === "depth") scheduleDeviceParam(tremGain.gain, keyframes, t0, v => 1 - v / 200);
        if (paramId === "depth") scheduleDeviceParam(lfoDepth.gain, keyframes, t0, v => v / 200);
        if (paramId === "rateHz") scheduleDeviceParam(lfo.frequency, keyframes, t0, v => v);
        if (paramId === "outputDb") scheduleDeviceParam(outGain.gain, keyframes, t0, v => dbToLinearGain(v), true);
      },
      getLatencySamples: () => 0,
      getTailSeconds: () => 0,
      dispose() {
        if (disposed) return;
        disposed = true;
        try { lfo.stop(); } catch {}
        for (const n of [inputNode, outputNode, bypassDry, activeWet, tremGain, lfo, lfoDepth, outGain]) {
          try { n?.disconnect(); } catch {}
        }
      },
    };
    return proc;
  },
};

// ---------------------------------------------------------------------------
// 10. Vibrato (pocket.mod.vibrato) — 100% wet pitch modulation
// ---------------------------------------------------------------------------
export const VIBRATO_PEDAL_DEFINITION: DeviceDefinition = {
  typeId: "pocket.mod.vibrato",
  name: "Vibrato",
  shortName: "Vib",
  version: 1,
  vendor: "Pocket Rehearsal",
  category: "modulation",
  kind: "effect",
  channelLayouts: ["mono", "stereo"],
  capabilities: BASE_CAPS,
  parameters: [
    { id: "rateHz", label: "Rate", type: "number", unit: "Hz", valueDomain: "physical", min: 0.5, max: 10, step: 0.1, defaultValue: 4.5, scaling: "log", automatable: true },
    { id: "depth", label: "Depth", type: "number", unit: "%", valueDomain: "percent", min: 0, max: 100, step: 1, defaultValue: 50, scaling: "linear", automatable: true },
    OUTPUT_DB_PARAM,
  ],
  createProcessor(host: DeviceHostContext, initial: PluginInstance): DeviceProcessor {
    const ctx = host.context;
    const inputNode = ctx.createGain();
    const outputNode = ctx.createGain();
    const bypassDry = ctx.createGain();
    const activeWet = ctx.createGain();
    const delay = ctx.createDelay(0.05);
    delay.delayTime.value = 0.008;
    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    const lfoDepth = ctx.createGain();
    const outGain = ctx.createGain();

    lfo.connect(lfoDepth);
    lfoDepth.connect(delay.delayTime);
    lfo.start(0);

    inputNode.connect(bypassDry);
    bypassDry.connect(outputNode);
    inputNode.connect(delay);
    delay.connect(outGain);
    outGain.connect(activeWet);
    activeWet.connect(outputNode);

    let rateHz = 4.5;
    let depth = 50;
    let outputDb = 0;
    let bypassed = false;
    let disposed = false;

    const apply = (atTime?: number, changed?: string) => {
      const t = atTime ?? ctx.currentTime;
      if (!changed || changed === "rateHz") setSmooth(lfo.frequency, clamp(rateHz, 0.5, 10), t, host.isOffline);
      if (!changed || changed === "depth") setSmooth(lfoDepth.gain, (depth / 100) * 0.003, t, host.isOffline);
      if (!changed || changed === "outputDb") setSmooth(outGain.gain, dbToLinearGain(outputDb), t, host.isOffline);
      setSmooth(bypassDry.gain, bypassed ? 1 : 0, t, host.isOffline, BYPASS_TC);
      setSmooth(activeWet.gain, bypassed ? 0 : 1, t, host.isOffline, BYPASS_TC);
    };

    const applyInitial = (state: PluginInstance) => {
        if (typeof state.params.rateHz === "number") rateHz = clamp(state.params.rateHz, 0.5, 10);
        if (typeof state.params.depth === "number") depth = clamp(state.params.depth, 0, 100);
        if (typeof state.params.outputDb === "number") outputDb = clamp(state.params.outputDb, -18, 18);
        bypassed = Boolean(state.bypass);
        apply();
    };
    applyInitial(initial);
    const proc: DeviceProcessor = {
      instanceId: initial.instanceId,
      typeId: VIBRATO_PEDAL_DEFINITION.typeId,
      input: inputNode,
      output: outputNode,
      updateParam(paramId, value, atTime) {
        if (disposed || typeof value !== "number") return;
        if (paramId === "rateHz") rateHz = clamp(value, 0.5, 10);
        else if (paramId === "depth") depth = clamp(value, 0, 100);
        else if (paramId === "outputDb") outputDb = clamp(value, -18, 18);
        else return;
        apply(atTime, paramId);
      },
      setBypass(b, atTime) { if (!disposed) { bypassed = Boolean(b); apply(atTime); } },
      getState: () => ({ instanceId: initial.instanceId, typeId: initial.typeId, stateVersion: initial.stateVersion, bypass: bypassed, params: { rateHz, depth, outputDb } }),
      scheduleAutomation(paramId, keyframes, t0 = ctx.currentTime) {
        if (disposed) return;
        if (paramId === "depth") scheduleDeviceParam(lfoDepth.gain, keyframes, t0, v => v * 0.00003);
        if (paramId === "rateHz") scheduleDeviceParam(lfo.frequency, keyframes, t0, v => v);
        if (paramId === "outputDb") scheduleDeviceParam(outGain.gain, keyframes, t0, v => dbToLinearGain(v), true);
      },
      getLatencySamples: () => 0,
      getTailSeconds: () => (bypassed ? 0 : 0.02),
      dispose() {
        if (disposed) return;
        disposed = true;
        try { lfo.stop(); } catch {}
        for (const n of [inputNode, outputNode, bypassDry, activeWet, delay, lfo, lfoDepth, outGain]) {
          try { n?.disconnect(); } catch {}
        }
      },
    };
    return proc;
  },
};

// ---------------------------------------------------------------------------
// 11. Monophonic Octave (pocket.pitch.octave)
// Explicitly documented monophonic rectifier (+1 oct) + low-end sub-harmonic shaper (-1 oct).
// ---------------------------------------------------------------------------
export const OCTAVE_PEDAL_DEFINITION: DeviceDefinition = {
  typeId: "pocket.pitch.octave",
  name: "Octave (Mono)",
  shortName: "Octave",
  version: 1,
  vendor: "Pocket Rehearsal",
  category: "modulation",
  kind: "effect",
  channelLayouts: ["mono"],
  capabilities: BASE_CAPS,
  parameters: [
    { id: "dryLevel", label: "Dry", type: "number", unit: "%", valueDomain: "percent", min: 0, max: 100, step: 1, defaultValue: 80, scaling: "linear", automatable: true },
    { id: "subOctave", label: "Sub Body", type: "number", unit: "%", valueDomain: "percent", min: 0, max: 100, step: 1, defaultValue: 50, scaling: "linear", automatable: true },
    { id: "octUp", label: "Octave Up", type: "number", unit: "%", valueDomain: "percent", min: 0, max: 100, step: 1, defaultValue: 35, scaling: "linear", automatable: true },
    { id: "toneHz", label: "Tone", type: "number", unit: "Hz", valueDomain: "physical", min: 400, max: 6000, step: 50, defaultValue: 2200, scaling: "log", automatable: true },
    OUTPUT_DB_PARAM,
  ],
  createProcessor(host: DeviceHostContext, initial: PluginInstance): DeviceProcessor {
    const ctx = host.context;
    const inputNode = ctx.createGain();
    const outputNode = ctx.createGain();
    const bypassDry = ctx.createGain();
    const activeWet = ctx.createGain();
    const dryGain = ctx.createGain();
    // Octave-up full-wave rectifier (doubles fundamental frequency on mono notes)
    const upShaper = ctx.createWaveShaper();
    upShaper.oversample = "none";
    upShaper.curve = makeRectifierCurve();
    const upDcBlock = ctx.createBiquadFilter();
    upDcBlock.type = "highpass";
    upDcBlock.frequency.value = 140;
    const upGain = ctx.createGain();
    // Sub-harmonic low-end enhancer
    const subShaper = ctx.createWaveShaper();
    subShaper.oversample = "none";
    subShaper.curve = makeSubDividerCurve();
    const subDcBlock = host.calibratedDSP ? createDcBlocker(ctx) : undefined;
    const subLpf = ctx.createBiquadFilter();
    subLpf.type = "lowpass";
    subLpf.frequency.value = 260;
    subLpf.Q.value = 1.4;
    const subGain = ctx.createGain();
    const tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.Q.value = host.calibratedDSP ? 20 * Math.log10(Math.SQRT1_2) : Math.SQRT1_2;
    const outGain = ctx.createGain();

    inputNode.connect(bypassDry);
    bypassDry.connect(outputNode);
    inputNode.connect(dryGain);
    dryGain.connect(outGain);
    inputNode.connect(upShaper);
    upShaper.connect(upDcBlock);
    upDcBlock.connect(tone);
    tone.connect(upGain);
    upGain.connect(outGain);
    inputNode.connect(subShaper);
    subShaper.connect(subDcBlock ?? subLpf);
    subDcBlock?.connect(subLpf);
    subLpf.connect(subGain);
    subGain.connect(outGain);
    outGain.connect(activeWet);
    activeWet.connect(outputNode);

    let dryLevel = 80;
    let subOctave = 50;
    let octUp = 35;
    let toneHz = 2200;
    let outputDb = 0;
    let bypassed = false;
    let disposed = false;

    const apply = (atTime?: number, changed?: string) => {
      const t = atTime ?? ctx.currentTime;
      if (!changed || changed === "dryLevel") setSmooth(dryGain.gain, dryLevel / 100, t, host.isOffline);
      if (!changed || changed === "subOctave") setSmooth(subGain.gain, (subOctave / 100) * 0.9, t, host.isOffline);
      if (!changed || changed === "octUp") setSmooth(upGain.gain, (octUp / 100) * 0.65, t, host.isOffline);
      if (!changed || changed === "toneHz") setSmooth(tone.frequency, clamp(toneHz, 400, 6000), t, host.isOffline);
      if (!changed || changed === "outputDb") setSmooth(outGain.gain, dbToLinearGain(outputDb), t, host.isOffline);
      setSmooth(bypassDry.gain, bypassed ? 1 : 0, t, host.isOffline, BYPASS_TC);
      setSmooth(activeWet.gain, bypassed ? 0 : 1, t, host.isOffline, BYPASS_TC);
    };

    const applyInitial = (state: PluginInstance) => {
        if (typeof state.params.dryLevel === "number") dryLevel = clamp(state.params.dryLevel, 0, 100);
        if (typeof state.params.subOctave === "number") subOctave = clamp(state.params.subOctave, 0, 100);
        if (typeof state.params.octUp === "number") octUp = clamp(state.params.octUp, 0, 100);
        if (typeof state.params.toneHz === "number") toneHz = clamp(state.params.toneHz, 400, 6000);
        if (typeof state.params.outputDb === "number") outputDb = clamp(state.params.outputDb, -18, 18);
        bypassed = Boolean(state.bypass);
        apply();
    };
    applyInitial(initial);
    const proc: DeviceProcessor = {
      instanceId: initial.instanceId,
      typeId: OCTAVE_PEDAL_DEFINITION.typeId,
      input: inputNode,
      output: outputNode,
      updateParam(paramId, value, atTime) {
        if (disposed || typeof value !== "number") return;
        if (paramId === "dryLevel") dryLevel = clamp(value, 0, 100);
        else if (paramId === "subOctave") subOctave = clamp(value, 0, 100);
        else if (paramId === "octUp") octUp = clamp(value, 0, 100);
        else if (paramId === "toneHz") toneHz = clamp(value, 400, 6000);
        else if (paramId === "outputDb") outputDb = clamp(value, -18, 18);
        else return;
        apply(atTime, paramId);
      },
      setBypass(b, atTime) { if (!disposed) { bypassed = Boolean(b); apply(atTime); } },
      getState: () => ({ instanceId: initial.instanceId, typeId: initial.typeId, stateVersion: initial.stateVersion, bypass: bypassed, params: { dryLevel, subOctave, octUp, toneHz, outputDb } }),
      scheduleAutomation(paramId, keyframes, t0 = ctx.currentTime) {
        if (disposed) return;
        if (paramId === "dryLevel") scheduleDeviceParam(dryGain.gain, keyframes, t0, v => v / 100);
        if (paramId === "subOctave") scheduleDeviceParam(subGain.gain, keyframes, t0, v => v * 0.009);
        if (paramId === "octUp") scheduleDeviceParam(upGain.gain, keyframes, t0, v => v * 0.0065);
        if (paramId === "toneHz") scheduleDeviceParam(tone.frequency, keyframes, t0, v => v);
        if (paramId === "outputDb") scheduleDeviceParam(outGain.gain, keyframes, t0, v => dbToLinearGain(v), true);
      },
      getLatencySamples: () => 0,
      getTailSeconds: () => 0,
      dispose() {
        if (disposed) return;
        disposed = true;
        for (const n of [inputNode, outputNode, bypassDry, activeWet, dryGain, upShaper, upDcBlock, upGain, subShaper, subDcBlock, subLpf, subGain, tone, outGain]) {
          try { n?.disconnect(); } catch {}
        }
      },
    };
    return proc;
  },
};

// ---------------------------------------------------------------------------
// 12. Reverb (pocket.space.reverb) — Zero-latency stereo convolution reverb
// ---------------------------------------------------------------------------
export const REVERB_PEDAL_DEFINITION: DeviceDefinition = {
  typeId: "pocket.space.reverb",
  name: "Reverb",
  shortName: "Reverb",
  version: 1,
  vendor: "Pocket Rehearsal",
  category: "space",
  kind: "effect",
  channelLayouts: ["mono-to-stereo", "stereo"],
  capabilities: BASE_CAPS,
  parameters: [
    { id: "decaySec", label: "Decay", type: "number", unit: "s", valueDomain: "physical", min: 0.2, max: 6.0, step: 0.1, defaultValue: 1.8, scaling: "log", automatable: false },
    { id: "preDelayMs", label: "Pre-Delay", type: "number", unit: "ms", valueDomain: "physical", min: 0, max: 120, step: 1, defaultValue: 18, scaling: "linear", automatable: false },
    { id: "dampingHz", label: "Damping", type: "number", unit: "Hz", valueDomain: "physical", min: 1000, max: 12000, step: 100, defaultValue: 4800, scaling: "log", automatable: true },
    MIX_PARAM(28),
    OUTPUT_DB_PARAM,
  ],
  createProcessor(host: DeviceHostContext, initial: PluginInstance): DeviceProcessor {
    const ctx = host.context;
    const inputNode = ctx.createGain();
    const outputNode = ctx.createGain();
    const bypassDry = ctx.createGain();
    const activeWet = ctx.createGain();
    const feedGate = ctx.createGain();
    const preDelay = ctx.createDelay(0.25);
    const conv = ctx.createConvolver();
    conv.normalize = false;
    const damp = ctx.createBiquadFilter();
    damp.type = "lowpass";
    damp.Q.value = host.calibratedDSP ? 20 * Math.log10(Math.SQRT1_2) : Math.SQRT1_2;
    const dryBlend = ctx.createGain();
    const wetBlend = ctx.createGain();
    const outGain = ctx.createGain();

    inputNode.connect(bypassDry);
    bypassDry.connect(outputNode);
    inputNode.connect(dryBlend);
    dryBlend.connect(outGain);
    inputNode.connect(feedGate);
    feedGate.connect(preDelay);
    preDelay.connect(conv);
    conv.connect(damp);
    damp.connect(wetBlend);
    wetBlend.connect(outGain);
    outGain.connect(activeWet);
    activeWet.connect(outputNode);

    let decaySec = 1.8;
    let lastIrKey = -1;
    let preDelayMs = 18;
    let dampingHz = 4800;
    let mix = 28;
    let outputDb = 0;
    let bypassed = false;
    let disposed = false;

    const apply = (atTime?: number, changed?: string) => {
      const t = atTime ?? ctx.currentTime;
      const qDecay = Math.round(clamp(decaySec, 0.2, 6.0) * 10);
      if (qDecay !== lastIrKey) {
        lastIrKey = qDecay;
        conv.buffer = makeStereoReverbIr(ctx, decaySec);
      }
      setSmooth(preDelay.delayTime, clamp(preDelayMs, 0, 120) / 1000, t, host.isOffline);
      if (!changed || changed === "dampingHz") setSmooth(damp.frequency, clamp(dampingHz, 1000, Math.min(12000, ctx.sampleRate * 0.45)), t, host.isOffline);
      setSmooth(feedGate.gain, bypassed ? 0 : 1, t, host.isOffline, BYPASS_TC);
      const w = mix / 100;
      if (!changed || changed === "mix") setSmooth(wetBlend.gain, w, t, host.isOffline);
      if (!changed || changed === "mix") setSmooth(dryBlend.gain, 1 - w * 0.5, t, host.isOffline);
      if (!changed || changed === "outputDb") setSmooth(outGain.gain, dbToLinearGain(outputDb), t, host.isOffline);
      setSmooth(bypassDry.gain, bypassed ? 1 : 0, t, host.isOffline, BYPASS_TC);
      setSmooth(activeWet.gain, bypassed ? 0 : 1, t, host.isOffline, BYPASS_TC);
    };

    const applyInitial = (state: PluginInstance) => {
        if (typeof state.params.decaySec === "number") decaySec = clamp(state.params.decaySec, 0.2, 6.0);
        if (typeof state.params.preDelayMs === "number") preDelayMs = clamp(state.params.preDelayMs, 0, 120);
        if (typeof state.params.dampingHz === "number") dampingHz = clamp(state.params.dampingHz, 1000, 12000);
        if (typeof state.params.mix === "number") mix = clamp(state.params.mix, 0, 100);
        if (typeof state.params.outputDb === "number") outputDb = clamp(state.params.outputDb, -18, 18);
        bypassed = Boolean(state.bypass);
        apply();
    };
    applyInitial(initial);
    const proc: DeviceProcessor = {
      instanceId: initial.instanceId,
      typeId: REVERB_PEDAL_DEFINITION.typeId,
      input: inputNode,
      output: outputNode,
      updateParam(paramId, value, atTime) {
        if (disposed || typeof value !== "number") return;
        if (paramId === "decaySec") decaySec = clamp(value, 0.2, 6.0);
        else if (paramId === "preDelayMs") preDelayMs = clamp(value, 0, 120);
        else if (paramId === "dampingHz") dampingHz = clamp(value, 1000, 12000);
        else if (paramId === "mix") mix = clamp(value, 0, 100);
        else if (paramId === "outputDb") outputDb = clamp(value, -18, 18);
        else return;
        apply(atTime, paramId);
      },
      setBypass(b, atTime) { if (!disposed) { bypassed = Boolean(b); apply(atTime); } },
      getState: () => ({ instanceId: initial.instanceId, typeId: initial.typeId, stateVersion: initial.stateVersion, bypass: bypassed, params: { decaySec, preDelayMs, dampingHz, mix, outputDb } }),
      scheduleAutomation(paramId, keyframes, t0 = ctx.currentTime) {
        if (disposed) return;
        if (paramId === "dampingHz") scheduleDeviceParam(damp.frequency, keyframes, t0, v => v);
        if (paramId === "mix") scheduleDeviceParam(wetBlend.gain, keyframes, t0, v => v / 100 * 1);
        if (paramId === "mix") scheduleDeviceParam(dryBlend.gain, keyframes, t0, v => 1 - v / 100 * 0.5);
        if (paramId === "outputDb") scheduleDeviceParam(outGain.gain, keyframes, t0, v => dbToLinearGain(v), true);
      },
      getLatencySamples: () => 0,
      getTailSeconds: () => (bypassed || mix <= 0 ? 0 : clamp(preDelayMs / 1000 + decaySec, 0, 6.2)),
      dispose() {
        if (disposed) return;
        disposed = true;
        for (const n of [inputNode, outputNode, bypassDry, activeWet, feedGate, preDelay, conv, damp, dryBlend, wetBlend, outGain]) {
          try { n?.disconnect(); } catch {}
        }
      },
    };
    return proc;
  },
};

export const WAVE05_PEDAL_DEFINITIONS: readonly DeviceDefinition[] = [
  GATE_DEVICE_DEFINITION,
  COMP_PEDAL_DEFINITION,
  DISTORTION_PEDAL_DEFINITION,
  FUZZ_PEDAL_DEFINITION,
  WAH_PEDAL_DEFINITION,
  CHORUS_PEDAL_DEFINITION,
  FLANGER_PEDAL_DEFINITION,
  PHASER_PEDAL_DEFINITION,
  TREMOLO_PEDAL_DEFINITION,
  VIBRATO_PEDAL_DEFINITION,
  OCTAVE_PEDAL_DEFINITION,
  REVERB_PEDAL_DEFINITION,
];
