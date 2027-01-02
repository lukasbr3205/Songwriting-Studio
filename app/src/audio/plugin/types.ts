import type { SyncedDelay } from "../delaySync.ts";
/**
 * Core browser plugin architecture contract (Waves 01–03).
 *
 * Strictly separates:
 *  1. DeviceDefinition  — static metadata, parameter schema, and processor factory
 *  2. PluginInstance    — pure JSON-serializable saved state (no AudioNodes, handles, or functions)
 *  3. DeviceProcessor   — running Web Audio / AudioWorklet instance with lifecycle controls
 */

export type DeviceKind = "effect" | "instrument" | "utility" | "analyzer";

export type DeviceCategory =
  | "utility"
  | "dynamics"
  | "eq"
  | "amp"
  | "modulation"
  | "space"
  | "legacy"
  | "instrument";

export type ChannelLayout = "mono" | "stereo" | "mono-to-stereo";

export type PluginParamValue = number | boolean | string;

export type ParameterType = "number" | "boolean" | "enum";

export type ParameterUnit =
  | "dB"
  | "Hz"
  | "kHz"
  | "s"
  | "ms"
  | "%"
  | "normalized"
  | ":1"
  | "Q"
  | "bool"
  | "enum"
  | "";

export type ParameterValueDomain = "percent" | "normalized" | "physical";

export type ParameterScaling = "linear" | "log" | "db" | "stepped";

export interface ParameterEnumOption {
  readonly value: string;
  readonly label: string;
}

export interface ParameterDescriptor {
  readonly id: string;
  readonly label: string;
  readonly shortLabel?: string;
  readonly type: ParameterType;
  readonly unit: ParameterUnit;
  /** Makes 0..100 ("percent") vs 0..1 ("normalized") vs physical units explicit. */
  readonly valueDomain: ParameterValueDomain;
  readonly min?: number;
  readonly max?: number;
  readonly step?: number;
  readonly defaultValue: PluginParamValue;
  readonly enumValues?: readonly ParameterEnumOption[];
  readonly scaling?: ParameterScaling;
  readonly automatable: boolean;
  readonly smoothingSeconds?: number;
  readonly formatDisplay?: (value: PluginParamValue) => string;
  readonly parseDisplay?: (text: string) => PluginParamValue | null;
}

export interface DeviceCapabilities {
  readonly syncFastPath: boolean;
  readonly asyncPrepare: boolean;
  readonly offlineCapable: boolean;
  readonly liveInputSafe: boolean;
  readonly automatable: boolean;
  readonly reportsLatency: boolean;
  readonly reportsTail: boolean;
  readonly supportsMidi: boolean;
}

export interface PluginAssetRef {
  readonly id: string;
  readonly role: string;
}

/**
 * Serializable saved plugin instance stored in Project JSON, IndexedDB, and `.pocket` backups.
 * Must NEVER hold AudioNodes, file handles, DOM elements, or functions.
 */
export interface PluginInstance {
  instanceId: string;
  typeId: string;
  stateVersion: number;
  bypass: boolean;
  params: Record<string, PluginParamValue>;
  label?: string;
  assets?: PluginAssetRef[];
}

export interface DeviceScheduledEvent {
  readonly kind: "param" | "note-on" | "note-off";
  readonly timeSeconds: number;
  readonly paramId?: string;
  readonly value?: PluginParamValue;
  readonly pitch?: number;
  readonly velocity?: number;
}

/**
 * Time-aligned automation keyframe produced from the project's TempoMap clock
 * (audio-context seconds, value in the parameter's native domain).
 */
export interface DeviceAutomationKeyframe {
  readonly time: number;
  readonly value: number;
  readonly ramp: boolean;
}

export interface DeviceHostContext {
  readonly calibratedDSP?: boolean;
  readonly context: BaseAudioContext;
  readonly sampleRate: number;
  readonly isOffline: boolean;
  readonly bpm: number;
  readonly liveInput?: boolean;
}

export interface DevicePrepareContext {
  readonly context: BaseAudioContext;
  readonly isOffline: boolean;
}

/** Running audio processor created from a DeviceDefinition + PluginInstance. */
export interface DeviceProcessor {
  readonly instanceId: string;
  readonly typeId: string;
  readonly input: AudioNode;
  readonly output: AudioNode;
  /** True when the requested typeId is unregistered and this processor is an inert pass-through. */
  readonly isPlaceholder?: boolean;
  readonly unavailableReason?: string;
  prepare?(signal?: AbortSignal): Promise<void>;
  scheduleEvents?(events: readonly DeviceScheduledEvent[], anchorTime: number): void;
  /**
   * Schedules a window of TempoMap-derived automation keyframes on an automatable parameter.
   * Implementations must honor bypass state and avoid inventing a separate clock.
   */
  scheduleAutomation?(
    paramId: string,
    keyframes: readonly DeviceAutomationKeyframe[],
    windowStartSeconds?: number,
  ): void;
  updateParam(paramId: string, value: PluginParamValue, atTime?: number): void;
  readonly syncedDelay?: SyncedDelay;
  setTempo?(bpm: number): void;
  setBypass(bypass: boolean, atTime?: number): void;
  getState(): PluginInstance;
  getLatencySamples(): number;
  getTailSeconds(): number;
  /** Optional current gain reduction in dB (<= 0) for dynamics processors. */
  getGainReductionDb?(): number;
  cancelScheduled?(atTime?: number): void;
  dispose(): void;
}

export interface DeviceDefinition {
  readonly typeId: string;
  readonly name: string;
  readonly shortName?: string;
  readonly version: number;
  readonly kind: DeviceKind;
  /** Discoverable for metadata only. The owning channel already performs this DSP. */
  readonly metadataOnly?: boolean;
  readonly category: DeviceCategory;
  readonly vendor: string;
  readonly channelLayouts: readonly ChannelLayout[];
  readonly capabilities: DeviceCapabilities;
  readonly parameters: readonly ParameterDescriptor[];
  readonly defaultState?: () => Record<string, PluginParamValue>;
  readonly migrateState?: (
    raw: Record<string, unknown>,
    fromVersion: number,
  ) => Record<string, PluginParamValue>;
  readonly prepare?: (host: DevicePrepareContext, signal?: AbortSignal) => Promise<void>;
  readonly createProcessor: (host: DeviceHostContext, initial: PluginInstance) => DeviceProcessor;
}

/**
 * Stable namespaced type ID pattern: at least 3 dot-separated lowercase segments,
 * e.g. "pocket.utility.gain" or "pocket.legacy.channel-strip".
 */
export const DEVICE_TYPE_ID_RE = /^[a-z0-9]+(?:\.[a-z0-9-]+){2,}$/;

/**
 * Latency safety ceiling: until Plugin Delay Compensation (PDC) is implemented
 * across MixGraph and offline export, non-zero latency devices are rejected rather than
 * allowed to silently misalign tracks, dry/wet parallel paths, or stems.
 */
export const MAX_UNCOMPENSATED_LATENCY_SAMPLES = 0;

export class DuplicatePluginError extends Error {
  readonly typeId: string = "";
  constructor(typeId: string) {
    super(`Plugin device type "${typeId}" is already registered`);
    this.name = "DuplicatePluginError";
    this.typeId = typeId;
  }
}

export class UnsupportedLatencyError extends Error {
  readonly typeId: string = "";
  readonly latencySamples: number = 0;
  constructor(typeId: string, latencySamples: number) {
    super(
      `Plugin "${typeId}" reports ${latencySamples} samples of latency, which exceeds the current uncompensated limit (${MAX_UNCOMPENSATED_LATENCY_SAMPLES}). Parallel dry/wet alignment or Plugin Delay Compensation is required before mounting this device.`,
    );
    this.name = "UnsupportedLatencyError";
    this.typeId = typeId;
  }
}

export function isOfflineAudioContext(ctx: BaseAudioContext): boolean {
  return typeof OfflineAudioContext !== "undefined" && ctx instanceof OfflineAudioContext;
}

export function clonePluginInstance(inst: PluginInstance): PluginInstance {
  return {
    instanceId: inst.instanceId,
    typeId: inst.typeId,
    stateVersion: inst.stateVersion,
    bypass: Boolean(inst.bypass),
    params: { ...inst.params },
    ...(inst.label !== undefined ? { label: inst.label } : {}),
    ...(inst.assets !== undefined
      ? { assets: inst.assets.map((a) => ({ id: a.id, role: a.role })) }
      : {}),
  };
}
