/**
 * Reference internal device (Wave 01, extended Wave 03 for TempoMap automation):
 * Utility Gain ("pocket.utility.gain").
 *
 * Synchronous Web Audio fast path using a single GainNode:
 *  - gainDb range: -36 dB .. +12 dB (default 0 dB, step 0.1 dB)
 *  - Linear gain ratio: 10^(gainDb / 20) (-6 dB ≈ 0.501187)
 *  - Bypass: exact unity (1.0)
 *  - Offline: instantaneous setValueAtTime (exact amplitude verification)
 *  - Realtime: smoothed setTargetAtTime (12 ms time constant, click-free)
 */

import { scheduleDeviceParam } from "./paramSchedule.ts";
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

export const GAIN_DEVICE_TYPE_ID = "pocket.utility.gain" as const;
export const GAIN_MIN_DB = -36;
export const GAIN_MAX_DB = 12;
export const GAIN_DEFAULT_DB = 0;
export const GAIN_SMOOTHING_SECONDS = 0.012;

export function dbToLinearGain(db: number): number {
  if (!Number.isFinite(db)) return 1;
  return Math.pow(10, db / 20);
}

export function clampGainDb(db: number): number {
  if (!Number.isFinite(db)) return GAIN_DEFAULT_DB;
  return Math.max(GAIN_MIN_DB, Math.min(GAIN_MAX_DB, db));
}

export function formatGainDb(value: PluginParamValue): string {
  const n = typeof value === "number" && Number.isFinite(value) ? value : GAIN_DEFAULT_DB;
  const rounded = Math.round(n * 10) / 10;
  const sign = rounded > 0 ? "+" : "";
  return `${sign}${rounded.toFixed(1)} dB`;
}

function parseDb(text: string): number | null {
  const cleaned = text.trim().replace(/\s*db$/i, "");
  if (!cleaned) return null;
  const n = Number(cleaned);
  if (!Number.isFinite(n)) return null;
  return n;
}

export function parseGainDb(text: string): number | null {
  const n = parseDb(text);
  return n === null ? null : clampGainDb(n);
}

export function parseTrimDb(text: string): number | null {
  const n = parseDb(text);
  return n === null ? null : Math.min(18, Math.max(-18, n));
}

export const GAIN_DEVICE_PARAMETERS: readonly ParameterDescriptor[] = [
  {
    id: "gainDb",
    label: "Gain",
    shortLabel: "Gain",
    type: "number",
    unit: "dB",
    valueDomain: "physical",
    min: GAIN_MIN_DB,
    max: GAIN_MAX_DB,
    step: 0.1,
    defaultValue: GAIN_DEFAULT_DB,
    scaling: "db",
    automatable: true,
    smoothingSeconds: GAIN_SMOOTHING_SECONDS,
    formatDisplay: formatGainDb,
    parseDisplay: parseGainDb,
  },
];

function applyGainTarget(
  param: AudioParam,
  ctx: BaseAudioContext,
  isOffline: boolean,
  linearValue: number,
  atTime?: number,
): void {
  const t = Math.max(0, atTime ?? ctx.currentTime);
  if (isOffline) {
    param.setValueAtTime(linearValue, t);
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
  } else if (typeof param.cancelScheduledValues === "function") {
    param.cancelScheduledValues(t);
  }
  if (typeof param.setTargetAtTime === "function") {
    param.setTargetAtTime(linearValue, t, GAIN_SMOOTHING_SECONDS);
  } else {
    param.setValueAtTime(linearValue, t);
  }
}

export function createGainProcessor(
  host: DeviceHostContext,
  initial: PluginInstance,
): DeviceProcessor {
  const gainNode = host.context.createGain();
  let gainDb = clampGainDb(
    typeof initial.params.gainDb === "number" ? initial.params.gainDb : GAIN_DEFAULT_DB,
  );
  let bypass = Boolean(initial.bypass);
  let disposed = false;

  const baseState = clonePluginInstance(initial);
  const initialLinear = bypass ? 1 : dbToLinearGain(gainDb);
  gainNode.gain.setValueAtTime(initialLinear, Math.max(0, host.context.currentTime));

  return {
    instanceId: baseState.instanceId,
    typeId: GAIN_DEVICE_TYPE_ID,
    input: gainNode,
    output: gainNode,
    updateParam(paramId: string, value: PluginParamValue, atTime?: number): void {
      if (disposed || paramId !== "gainDb") return;
      if (typeof value !== "number" || !Number.isFinite(value)) return;
      gainDb = clampGainDb(value);
      if (!bypass) {
        applyGainTarget(gainNode.gain, host.context, host.isOffline, dbToLinearGain(gainDb), atTime);
      }
    },
    scheduleAutomation(
      paramId: string,
      keyframes: readonly DeviceAutomationKeyframe[],
      windowStartSeconds?: number,
    ): void {
      if (disposed || paramId !== "gainDb" || keyframes.length === 0) return;
      if (bypass) return;
      const t0 = Math.max(0, windowStartSeconds ?? keyframes[0]!.time);
      scheduleDeviceParam(gainNode.gain, keyframes, t0, (v) => dbToLinearGain(clampGainDb(v)), true);
    },
    setBypass(nextBypass: boolean, atTime?: number): void {
      if (disposed) return;
      bypass = Boolean(nextBypass);
      const target = bypass ? 1 : dbToLinearGain(gainDb);
      applyGainTarget(gainNode.gain, host.context, host.isOffline, target, atTime);
    },
    getState(): PluginInstance {
      return {
        ...clonePluginInstance(baseState),
        bypass,
        params: { gainDb },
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
      const t = Math.max(0, atTime ?? host.context.currentTime);
      if (typeof gainNode.gain.cancelScheduledValues === "function") {
        gainNode.gain.cancelScheduledValues(t);
      }
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      try {
        gainNode.disconnect();
      } catch {
        // already disconnected
      }
    },
  };
}

export const GAIN_DEVICE_DEFINITION: DeviceDefinition = {
  typeId: GAIN_DEVICE_TYPE_ID,
  name: "Utility Gain",
  shortName: "Gain",
  version: 1,
  kind: "utility",
  category: "utility",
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
  parameters: GAIN_DEVICE_PARAMETERS,
  defaultState: () => ({ gainDb: GAIN_DEFAULT_DB }),
  createProcessor: createGainProcessor,
};
