/**
 * Noncommuting insert effect #2 (Wave 03): Studio Delay ("pocket.delay.echo").
 *
 * Reuses Pocket Rehearsal's damped feedback delay topology (matching ampRack.ts):
 *  - Input gain (-18..+18 dB), Time (40..1200 ms), Feedback (0..75%, strictly bounded
 *    below unity to prevent runaway oscillation), Tone damping LPF (800..10000 Hz),
 *    Wet/Dry Mix (0..100%), Output trim (-18..+18 dB)
 *  - Click-free smoothed bypass crossfade (mutes delay feed and wet return cleanly)
 *  - Honest 0-sample processing latency and computed echo tail duration
 *  - TempoMap-aligned parameter automation for `mix`, `feedback`, `inputDb`, `outputDb`
 */

import { scheduleDeviceParam } from "./paramSchedule.ts";
import { dbToLinearGain, formatGainDb, parseTrimDb } from "./gainDevice.ts";
import { syncedDelaySeconds } from "../automation.ts";
import {
  clonePluginInstance,
  type DeviceAutomationKeyframe,
  type DeviceDefinition,
  type DeviceHostContext,
  type DeviceProcessor,
  type ParameterDescriptor,
  type PluginInstance,
  type PluginParamValue,
} from "./types.ts";

export const DELAY_DEVICE_TYPE_ID = "pocket.delay.echo" as const;
const SMOOTH = 0.012;
const MAX_FEEDBACK_PCT = 75;

function clamp(v: number, lo: number, hi: number, fallback: number): number {
  if (!Number.isFinite(v)) return fallback;
  return Math.max(lo, Math.min(hi, v));
}

function formatPct(value: PluginParamValue): string {
  const n = typeof value === "number" && Number.isFinite(value) ? value : 0;
  return `${Math.round(n)}%`;
}

function formatMs(value: PluginParamValue): string {
  const n = typeof value === "number" && Number.isFinite(value) ? value : 280;
  return `${Math.round(n)} ms`;
}

function formatHz(value: PluginParamValue): string {
  const n = typeof value === "number" && Number.isFinite(value) ? value : 3800;
  return n >= 1000 ? `${(n / 1000).toFixed(2)} kHz` : `${Math.round(n)} Hz`;
}

export const DELAY_DEVICE_PARAMETERS: readonly ParameterDescriptor[] = [
  {
    id: "inputDb",
    label: "Input",
    shortLabel: "In",
    type: "number",
    unit: "dB",
    valueDomain: "physical",
    min: -18,
    max: 18,
    step: 0.5,
    defaultValue: 0,
    scaling: "db",
    automatable: true,
    smoothingSeconds: SMOOTH,
    formatDisplay: formatGainDb,
    parseDisplay: parseTrimDb,
  },
  {
    id: "sync",
    label: "Tempo Sync",
    type: "boolean",
    unit: "bool",
    valueDomain: "physical",
    defaultValue: false,
    automatable: false,
  },
  {
    id: "division",
    label: "Division",
    type: "enum",
    unit: "enum",
    valueDomain: "physical",
    enumValues: [
      { value: "1/4", label: "1/4" },
      { value: "1/8", label: "1/8" },
      { value: "1/8d", label: "1/8 dotted" },
      { value: "1/16", label: "1/16" },
      { value: "1/4t", label: "1/4 triplet" },
    ],
    defaultValue: "1/8",
    automatable: false,
  },
  {
    id: "timeMs",
    label: "Delay Time",
    shortLabel: "Time",
    type: "number",
    unit: "ms",
    valueDomain: "physical",
    min: 40,
    max: 1200,
    step: 5,
    defaultValue: 240,
    scaling: "linear",
    automatable: false,
    smoothingSeconds: SMOOTH,
    formatDisplay: formatMs,
  },
  {
    id: "feedback",
    label: "Feedback",
    shortLabel: "Fdbk",
    type: "number",
    unit: "%",
    valueDomain: "percent",
    min: 0,
    max: MAX_FEEDBACK_PCT,
    step: 1,
    defaultValue: 42,
    scaling: "linear",
    automatable: true,
    smoothingSeconds: SMOOTH,
    formatDisplay: formatPct,
  },
  {
    id: "toneHz",
    label: "Echo Tone",
    shortLabel: "Tone",
    type: "number",
    unit: "Hz",
    valueDomain: "physical",
    min: 800,
    max: 10000,
    step: 50,
    defaultValue: 3800,
    scaling: "log",
    automatable: false,
    smoothingSeconds: SMOOTH,
    formatDisplay: formatHz,
  },
  {
    id: "mix",
    label: "Wet / Dry",
    shortLabel: "Mix",
    type: "number",
    unit: "%",
    valueDomain: "percent",
    min: 0,
    max: 100,
    step: 1,
    defaultValue: 45,
    scaling: "linear",
    automatable: true,
    smoothingSeconds: SMOOTH,
    formatDisplay: formatPct,
  },
  {
    id: "outputDb",
    label: "Output",
    shortLabel: "Out",
    type: "number",
    unit: "dB",
    valueDomain: "physical",
    min: -18,
    max: 18,
    step: 0.5,
    defaultValue: 0,
    scaling: "db",
    automatable: true,
    smoothingSeconds: SMOOTH,
    formatDisplay: formatGainDb,
    parseDisplay: parseTrimDb,
  },
];

function smoothSet(
  param: AudioParam,
  ctx: BaseAudioContext,
  isOffline: boolean,
  value: number,
  atTime?: number,
): void {
  const t = Math.max(0, atTime ?? ctx.currentTime);
  if (isOffline) {
    param.setValueAtTime(value, t);
    return;
  }
  const holdFn = (param as AudioParam & { cancelAndHoldAtTime?: (t: number) => AudioParam })
    .cancelAndHoldAtTime;
  if (typeof holdFn === "function") {
    try {
      holdFn.call(param, t);
    } catch {
      param.cancelScheduledValues?.(t);
    }
  } else {
    param.cancelScheduledValues?.(t);
  }
  if (typeof param.setTargetAtTime === "function") {
    param.setTargetAtTime(value, t, SMOOTH);
  } else {
    param.setValueAtTime(value, t);
  }
}

export function createDelayProcessor(
  host: DeviceHostContext,
  initial: PluginInstance,
): DeviceProcessor {
  const ctx = host.context;
  const inputNode = ctx.createGain();
  const outputNode = ctx.createGain();
  const bypassDryGain = ctx.createGain();
  const activeWetBus = ctx.createGain();

  const inputStageGain = ctx.createGain();
  const dryBlendGain = ctx.createGain();
  const wetBlendGain = ctx.createGain();
  const delayFeed = ctx.createGain();
  const delayNode = ctx.createDelay(2.0);
  const dampFilter = ctx.createBiquadFilter();
  const feedbackGain = ctx.createGain();
  const outputTrimGain = ctx.createGain();

  dampFilter.type = "lowpass";
  dampFilter.Q.value = 20 * Math.log10(Math.SQRT1_2); // Web Audio lowpass Q is in dB.

  // Routing:
  //   inputNode -> bypassDryGain -> outputNode
  //   inputNode -> inputStageGain -> dryBlendGain -> outputTrimGain -> activeWetBus -> outputNode
  //   inputNode -> inputStageGain -> delayFeed -> delayNode -> dampFilter -> wetBlendGain -> outputTrimGain
  //                                        ^---- feedbackGain <----/
  inputNode.connect(bypassDryGain);
  bypassDryGain.connect(outputNode);

  inputNode.connect(inputStageGain);
  inputStageGain.connect(dryBlendGain);
  dryBlendGain.connect(outputTrimGain);

  inputStageGain.connect(delayFeed);
  delayFeed.connect(delayNode);
  delayNode.connect(dampFilter);
  dampFilter.connect(feedbackGain);
  feedbackGain.connect(delayNode);
  dampFilter.connect(wetBlendGain);
  wetBlendGain.connect(outputTrimGain);

  outputTrimGain.connect(activeWetBus);
  activeWetBus.connect(outputNode);

  let inputDb = clamp(Number(initial.params.inputDb ?? 0), -18, 18, 0);
  let sync = Boolean(initial.params.sync ?? false);
  let division: "1/4" | "1/8" | "1/8d" | "1/16" | "1/4t" =
    initial.params.division === "1/4" || initial.params.division === "1/8" || initial.params.division === "1/8d" || initial.params.division === "1/16" || initial.params.division === "1/4t"
      ? initial.params.division
      : "1/8";
  let timeMs = clamp(Number(initial.params.timeMs ?? 240), 40, 1200, 240);
  let bpm = host.bpm || 120;
  const effectiveDelaySec = () => (sync ? syncedDelaySeconds(bpm, division) : timeMs / 1000);
  let feedback = clamp(Number(initial.params.feedback ?? 42), 0, MAX_FEEDBACK_PCT, 42);
  let toneHz = clamp(Number(initial.params.toneHz ?? 3800), 800, 10000, 3800);
  let mix = clamp(Number(initial.params.mix ?? 45), 0, 100, 45);
  let outputDb = clamp(Number(initial.params.outputDb ?? 0), -18, 18, 0);
  let bypass = Boolean(initial.bypass);
  let disposed = false;

  const baseState = clonePluginInstance(initial);


  const tInit = Math.max(0, ctx.currentTime);
  const initWet = mix / 100;
  inputStageGain.gain.setValueAtTime(dbToLinearGain(inputDb), tInit);
  delayFeed.gain.setValueAtTime(bypass ? 0 : 1, tInit);
  delayNode.delayTime.setValueAtTime(effectiveDelaySec(), tInit);
  feedbackGain.gain.setValueAtTime(feedback / 100, tInit);
  dampFilter.frequency.setValueAtTime(Math.min(toneHz, ctx.sampleRate * 0.45), tInit);
  dryBlendGain.gain.setValueAtTime(1 - initWet, tInit);
  wetBlendGain.gain.setValueAtTime(initWet, tInit);
  outputTrimGain.gain.setValueAtTime(dbToLinearGain(outputDb), tInit);
  bypassDryGain.gain.setValueAtTime(bypass ? 1 : 0, tInit);
  activeWetBus.gain.setValueAtTime(bypass ? 0 : 1, tInit);

  const nodes: AudioNode[] = [
    inputNode,
    outputNode,
    bypassDryGain,
    activeWetBus,
    inputStageGain,
    dryBlendGain,
    wetBlendGain,
    delayFeed,
    delayNode,
    dampFilter,
    feedbackGain,
    outputTrimGain,
  ];

  return {
    instanceId: baseState.instanceId,
    typeId: DELAY_DEVICE_TYPE_ID,
    input: inputNode,
    output: outputNode,
    get syncedDelay() { return sync && !disposed ? { param: delayNode.delayTime, division } : undefined; },
    setTempo(nextBpm) {
      if (disposed || nextBpm === bpm || !Number.isFinite(nextBpm) || nextBpm <= 0) return;
      bpm = nextBpm;
      if (sync) smoothSet(delayNode.delayTime, ctx, host.isOffline, effectiveDelaySec());
    },
    updateParam(paramId: string, value: PluginParamValue, atTime?: number): void {
      if (disposed) return;
      if (paramId === "sync" && typeof value === "boolean") {
        sync = value;
        smoothSet(delayNode.delayTime, ctx, host.isOffline, effectiveDelaySec(), atTime);
        return;
      }
      if (paramId === "division" && (value === "1/4" || value === "1/8" || value === "1/8d" || value === "1/16" || value === "1/4t")) {
        division = value;
        if (sync) smoothSet(delayNode.delayTime, ctx, host.isOffline, effectiveDelaySec(), atTime);
        return;
      }
      if (typeof value !== "number" || !Number.isFinite(value)) return;
      // Touch only this control. Other parameters may have scheduled automation.
      const set = (param: AudioParam, v: number) => smoothSet(param, ctx, host.isOffline, v, atTime);
      if (paramId === "inputDb") {
        inputDb = clamp(value, -18, 18, inputDb);
        set(inputStageGain.gain, dbToLinearGain(inputDb));
      } else if (paramId === "outputDb") {
        outputDb = clamp(value, -18, 18, outputDb);
        set(outputTrimGain.gain, dbToLinearGain(outputDb));
      } else if (paramId === "mix") {
        mix = clamp(value, 0, 100, mix);
        set(wetBlendGain.gain, mix / 100);
        set(dryBlendGain.gain, 1 - mix / 100);
      } else if (paramId === "toneHz") {
        toneHz = clamp(value, 800, 10000, toneHz);
        set(dampFilter.frequency, Math.min(toneHz, ctx.sampleRate * 0.45));
      } else if (paramId === "timeMs") {
        timeMs = clamp(value, 40, 1200, timeMs);
        if (!sync) set(delayNode.delayTime, timeMs / 1000);
      } else if (paramId === "feedback") {
        feedback = clamp(value, 0, MAX_FEEDBACK_PCT, feedback);
        set(feedbackGain.gain, feedback / 100);
      }
    },
    scheduleAutomation(
      paramId: string,
      keyframes: readonly DeviceAutomationKeyframe[],
      windowStartSeconds?: number,
    ): void {
      if (disposed || keyframes.length === 0) return;
      const t0 = Math.max(0, windowStartSeconds ?? keyframes[0]!.time);
      const scheduleScalar = (param: AudioParam, map: (v: number) => number) =>
        scheduleDeviceParam(param, keyframes, t0, map, paramId === "inputDb" || paramId === "outputDb");
      if (paramId === "inputDb") {
        scheduleScalar(inputStageGain.gain, (v) => dbToLinearGain(clamp(v, -18, 18, 0)));
      } else if (paramId === "outputDb") {
        scheduleScalar(outputTrimGain.gain, (v) => dbToLinearGain(clamp(v, -18, 18, 0)));
      } else if (paramId === "feedback") {
        scheduleScalar(feedbackGain.gain, (v) => clamp(v, 0, MAX_FEEDBACK_PCT, 42) / 100);
      } else if (paramId === "mix") {
        scheduleScalar(wetBlendGain.gain, (v) => clamp(v, 0, 100, 45) / 100);
        scheduleScalar(dryBlendGain.gain, (v) => 1 - (clamp(v, 0, 100, 45) / 100));
      }
    },
    setBypass(nextBypass: boolean, atTime?: number): void {
      if (disposed) return;
      bypass = Boolean(nextBypass);
      const t = Math.max(0, atTime ?? ctx.currentTime);
      smoothSet(bypassDryGain.gain, ctx, host.isOffline, bypass ? 1 : 0, t);
      smoothSet(delayFeed.gain, ctx, host.isOffline, bypass ? 0 : 1, t);
      smoothSet(activeWetBus.gain, ctx, host.isOffline, bypass ? 0 : 1, t);
    },
    getState(): PluginInstance {
      return {
        ...clonePluginInstance(baseState),
        bypass,
        params: { inputDb, sync, division, timeMs, feedback, toneHz, mix, outputDb },
      };
    },
    getLatencySamples(): number {
      return 0;
    },
    getTailSeconds(): number {
      if (bypass || mix <= 0) return 0;
      const fb = Math.max(0.05, Math.min(0.75, feedback / 100));
      // -48 dB decay estimate: repeats = log(0.004) / log(fb)
      const repeats = Math.min(12, Math.max(1, Math.log(0.004) / Math.log(fb)));
      return Math.min(6.0, Math.max(0.2, effectiveDelaySec() * repeats));
    },
    cancelScheduled(atTime?: number): void {
      if (disposed) return;
      const t = Math.max(0, atTime ?? ctx.currentTime);
      if (sync) delayNode.delayTime.cancelScheduledValues?.(t);
      inputStageGain.gain.cancelScheduledValues?.(t);
      outputTrimGain.gain.cancelScheduledValues?.(t);
      feedbackGain.gain.cancelScheduledValues?.(t);
      wetBlendGain.gain.cancelScheduledValues?.(t);
      dryBlendGain.gain.cancelScheduledValues?.(t);
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      for (const n of nodes) {
        try {
          n.disconnect();
        } catch {
          // already disconnected
        }
      }
    },
  };
}

export const DELAY_DEVICE_DEFINITION: DeviceDefinition = {
  typeId: DELAY_DEVICE_TYPE_ID,
  name: "Studio Delay",
  shortName: "Delay",
  version: 1,
  kind: "effect",
  category: "space",
  vendor: "Pocket Rehearsal",
  channelLayouts: ["mono", "stereo"],
  capabilities: {
    syncFastPath: true,
    asyncPrepare: false,
    offlineCapable: true,
    liveInputSafe: true,
    automatable: true,
    reportsLatency: true,
    reportsTail: true,
    supportsMidi: false,
  },
  parameters: DELAY_DEVICE_PARAMETERS,
  defaultState: () => ({
    inputDb: 0,
    sync: false,
    division: "1/8",
    timeMs: 240,
    feedback: 42,
    toneHz: 3800,
    mix: 45,
    outputDb: 0,
  }),
  createProcessor: createDelayProcessor,
};
