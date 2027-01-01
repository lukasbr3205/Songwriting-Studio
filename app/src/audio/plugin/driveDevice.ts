/**
 * Noncommuting insert effect #1 (Wave 03): Warm Overdrive ("pocket.drive.overdrive").
 *
 * Reuses Pocket Rehearsal's asymmetric tanh WaveShaper curve (`makeDriveCurve` from
 * `../plugins.ts`) with:
 *  - Input gain (-18..+18 dB), Drive amount (0..100%), Tone LPF (1200..9000 Hz),
 *    Wet/Dry Mix (0..100%), Output trim (-18..+18 dB)
 *  - Click-free smoothed bypass crossfade (dryBypass vs wetReturn, never duplicating dry)
 *  - `oversample = "none"` so internal dry and wet paths are 0-sample aligned
 *    with zero comb-filtering and honest 0-sample latency reporting
 *  - TempoMap-aligned parameter automation for `inputDb`, `outputDb`, `mix`, and `toneHz`
 */

import { scheduleDeviceParam } from "./paramSchedule.ts";
import { wireDriveOutput } from "../dcBlocker.ts";
import { makeDriveCurve } from "../plugins.ts";
import { dbToLinearGain, formatGainDb, parseTrimDb } from "./gainDevice.ts";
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

export const DRIVE_DEVICE_TYPE_ID = "pocket.drive.overdrive" as const;
const SMOOTH = 0.012;

function clamp(v: number, lo: number, hi: number, fallback: number): number {
  if (!Number.isFinite(v)) return fallback;
  return Math.max(lo, Math.min(hi, v));
}

function formatPct(value: PluginParamValue): string {
  const n = typeof value === "number" && Number.isFinite(value) ? value : 0;
  return `${Math.round(n)}%`;
}

function formatHz(value: PluginParamValue): string {
  const n = typeof value === "number" && Number.isFinite(value) ? value : 4500;
  return n >= 1000 ? `${(n / 1000).toFixed(2)} kHz` : `${Math.round(n)} Hz`;
}

export const DRIVE_DEVICE_PARAMETERS: readonly ParameterDescriptor[] = [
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
    id: "drive",
    label: "Drive",
    shortLabel: "Drive",
    type: "number",
    unit: "%",
    valueDomain: "percent",
    min: 0,
    max: 100,
    step: 1,
    defaultValue: 55,
    scaling: "linear",
    automatable: false,
    smoothingSeconds: SMOOTH,
    formatDisplay: formatPct,
  },
  {
    id: "toneHz",
    label: "Tone",
    shortLabel: "Tone",
    type: "number",
    unit: "Hz",
    valueDomain: "physical",
    min: 1200,
    max: 9000,
    step: 50,
    defaultValue: 4500,
    scaling: "log",
    automatable: true,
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
    defaultValue: 100,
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

export function createDriveProcessor(
  host: DeviceHostContext,
  initial: PluginInstance,
): DeviceProcessor {
  const ctx = host.context;
  const inputNode = ctx.createGain();
  const outputNode = ctx.createGain();
  const bypassDryGain = ctx.createGain();
  const activeWetBus = ctx.createGain();

  const inputDriveGain = ctx.createGain();
  const dryBlendGain = ctx.createGain();
  const wetBlendGain = ctx.createGain();
  const shaper = ctx.createWaveShaper();
  const toneFilter = ctx.createBiquadFilter();
  const makeupGain = ctx.createGain();
  const outputTrimGain = ctx.createGain();

  shaper.oversample = "none";
  toneFilter.type = "lowpass";
  toneFilter.Q.value = 20 * Math.log10(Math.SQRT1_2); // Web Audio lowpass Q is in dB.

  // Routing:
  //   inputNode -> bypassDryGain -> outputNode
  //   inputNode -> inputDriveGain -> { dryBlendGain, shaper -> [dcBlock] -> toneFilter -> makeupGain -> wetBlendGain } -> outputTrimGain -> activeWetBus -> outputNode
  inputNode.connect(bypassDryGain);
  bypassDryGain.connect(outputNode);

  inputNode.connect(inputDriveGain);
  inputDriveGain.connect(dryBlendGain);
  dryBlendGain.connect(outputTrimGain);

  inputDriveGain.connect(shaper);
  const driveOutput = wireDriveOutput(ctx, shaper, toneFilter);
  toneFilter.connect(makeupGain);
  makeupGain.connect(wetBlendGain);
  wetBlendGain.connect(outputTrimGain);

  outputTrimGain.connect(activeWetBus);
  activeWetBus.connect(outputNode);

  let inputDb = clamp(Number(initial.params.inputDb ?? 0), -18, 18, 0);
  let drive = clamp(Number(initial.params.drive ?? 55), 0, 100, 55);
  let toneHz = clamp(Number(initial.params.toneHz ?? 4500), 1200, 9000, 4500);
  let mix = clamp(Number(initial.params.mix ?? 100), 0, 100, 100);
  let outputDb = clamp(Number(initial.params.outputDb ?? 0), -18, 18, 0);
  let bypass = Boolean(initial.bypass);
  let disposed = false;

  const baseState = clonePluginInstance(initial);


  // Initial exact values
  const tInit = Math.max(0, ctx.currentTime);
  shaper.curve = makeDriveCurve(drive) as Float32Array<ArrayBuffer>;
  driveOutput.setActive(host.calibratedDSP === true && Math.round(drive) > 0);
  inputDriveGain.gain.setValueAtTime(dbToLinearGain(inputDb), tInit);
  toneFilter.frequency.setValueAtTime(Math.min(toneHz, ctx.sampleRate * 0.45), tInit);
  makeupGain.gain.setValueAtTime(1 / (1 + (drive / 100) * 1.15), tInit);
  dryBlendGain.gain.setValueAtTime(1 - mix / 100, tInit);
  wetBlendGain.gain.setValueAtTime(mix / 100, tInit);
  outputTrimGain.gain.setValueAtTime(dbToLinearGain(outputDb), tInit);
  bypassDryGain.gain.setValueAtTime(bypass ? 1 : 0, tInit);
  activeWetBus.gain.setValueAtTime(bypass ? 0 : 1, tInit);

  const nodes: AudioNode[] = [
    inputNode,
    outputNode,
    bypassDryGain,
    activeWetBus,
    inputDriveGain,
    dryBlendGain,
    wetBlendGain,
    shaper,
    toneFilter,
    makeupGain,
    outputTrimGain,
  ];

  return {
    instanceId: baseState.instanceId,
    typeId: DRIVE_DEVICE_TYPE_ID,
    input: inputNode,
    output: outputNode,
    updateParam(paramId: string, value: PluginParamValue, atTime?: number): void {
      if (disposed || typeof value !== "number" || !Number.isFinite(value)) return;
      // Touch only this control. Other parameters may have scheduled automation.
      const set = (param: AudioParam, v: number) => smoothSet(param, ctx, host.isOffline, v, atTime);
      if (paramId === "inputDb") {
        inputDb = clamp(value, -18, 18, inputDb);
        set(inputDriveGain.gain, dbToLinearGain(inputDb));
      } else if (paramId === "outputDb") {
        outputDb = clamp(value, -18, 18, outputDb);
        set(outputTrimGain.gain, dbToLinearGain(outputDb));
      } else if (paramId === "mix") {
        mix = clamp(value, 0, 100, mix);
        set(wetBlendGain.gain, mix / 100);
        set(dryBlendGain.gain, 1 - mix / 100);
      } else if (paramId === "toneHz") {
        toneHz = clamp(value, 1200, 9000, toneHz);
        set(toneFilter.frequency, Math.min(toneHz, ctx.sampleRate * 0.45));
      } else if (paramId === "drive") {
        drive = clamp(value, 0, 100, drive);
        shaper.curve = makeDriveCurve(drive);
        driveOutput.setActive(host.calibratedDSP === true && Math.round(drive) > 0);
        set(makeupGain.gain, 1 / (1 + (drive / 100) * 1.15));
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
        scheduleScalar(inputDriveGain.gain, (v) => dbToLinearGain(clamp(v, -18, 18, 0)));
      } else if (paramId === "outputDb") {
        scheduleScalar(outputTrimGain.gain, (v) => dbToLinearGain(clamp(v, -18, 18, 0)));
      } else if (paramId === "toneHz") {
        scheduleScalar(toneFilter.frequency, (v) =>
          Math.min(clamp(v, 1200, 9000, 4500), ctx.sampleRate * 0.45),
        );
      } else if (paramId === "mix") {
        scheduleScalar(wetBlendGain.gain, (v) => clamp(v, 0, 100, 100) / 100);
        scheduleScalar(dryBlendGain.gain, (v) => 1 - clamp(v, 0, 100, 100) / 100);
      }
    },
    setBypass(nextBypass: boolean, atTime?: number): void {
      if (disposed) return;
      bypass = Boolean(nextBypass);
      const t = Math.max(0, atTime ?? ctx.currentTime);
      smoothSet(bypassDryGain.gain, ctx, host.isOffline, bypass ? 1 : 0, t);
      smoothSet(activeWetBus.gain, ctx, host.isOffline, bypass ? 0 : 1, t);
    },
    getState(): PluginInstance {
      return {
        ...clonePluginInstance(baseState),
        bypass,
        params: { inputDb, drive, toneHz, mix, outputDb },
      };
    },
    getLatencySamples(): number {
      return 0;
    },
    getTailSeconds(): number {
      return 0;
    },
    cancelScheduled(atTime?: number): void {
      if (disposed) return;
      const t = Math.max(0, atTime ?? ctx.currentTime);
      inputDriveGain.gain.cancelScheduledValues?.(t);
      outputTrimGain.gain.cancelScheduledValues?.(t);
      toneFilter.frequency.cancelScheduledValues?.(t);
      wetBlendGain.gain.cancelScheduledValues?.(t);
      dryBlendGain.gain.cancelScheduledValues?.(t);
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      driveOutput.disconnect();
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

export const DRIVE_DEVICE_DEFINITION: DeviceDefinition = {
  typeId: DRIVE_DEVICE_TYPE_ID,
  name: "Warm Overdrive",
  shortName: "Drive",
  version: 1,
  kind: "effect",
  category: "amp",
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
  parameters: DRIVE_DEVICE_PARAMETERS,
  defaultState: () => ({
    inputDb: 0,
    drive: 55,
    toneHz: 4500,
    mix: 100,
    outputDb: 0,
  }),
  createProcessor: createDriveProcessor,
};
