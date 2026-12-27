/**
 * WAM 2.x Registry Adapter & Transport Bridge (Wave 10).
 *
 * Adapts an allowlisted Web Audio Modules 2.x plugin into Pocket Rehearsal's
 * synchronous Wave 01 `DeviceProcessor` contract with:
 *  - Dry effect pass-through while loading, failed, or bypassed
 *  - Abort- and dispose-safe async `prepare()` with `retry()` support
 *  - Time-stamped MIDI and automation events with CC123 panic on cancel
 *  - Explicit export policy enforcement (never silently omits an active WAM device)
 */

import {
  clonePluginInstance,
  MAX_UNCOMPENSATED_LATENCY_SAMPLES,
  UnsupportedLatencyError,
  type DeviceAutomationKeyframe,
  type DeviceHostContext,
  type DeviceProcessor,
  type DeviceScheduledEvent,
  type PluginInstance,
  type PluginParamValue,
} from "../plugin/types.ts";
import {
  isWamTypeId,
  resolveAllowlistedWam,
  validateWamSavedParams,
  type WamAllowlistEntry,
} from "./wamAllowlist.ts";
import {
  defaultWamHostManager,
  isWamRuntimeSupported,
  type WamHostManager,
  type WamInstanceHandle,
  type WamParameterInfoLike,
  type WamRuntimeStatus,
  type WamScheduledEventLike,
} from "./wamHost.ts";

const BYPASS_RAMP_SECONDS = 0.012;

const BLOCKED_EXPORT_ALTERNATIVES: readonly string[] = Object.freeze([
  "Bypass or remove the external module",
  "Restore the matching module and project state version",
]);

export interface WamExportPolicy {
  readonly mode: "offline-render" | "block-with-alternatives";
  readonly reason?: string;
  readonly alternatives?: readonly string[];
}

export interface WamBlockedDevice {
  readonly instanceId: string;
  readonly typeId: string;
  readonly name: string;
  readonly reason: string;
  readonly alternatives: readonly string[];
}

export interface WamExportEvaluation {
  readonly allowed: boolean;
  readonly blockedDevices: WamBlockedDevice[];
}

export interface WamParameterSummary {
  readonly id: string;
  readonly label: string;
  readonly type: "float" | "int" | "boolean" | "choice";
  readonly minValue: number;
  readonly maxValue: number;
  readonly defaultValue: number;
  readonly choices?: readonly string[];
  readonly units?: string;
  readonly value: number;
}

export interface WamProcessorStatusSnapshot {
  readonly status: WamRuntimeStatus;
  readonly error?: string;
  readonly entry: WamAllowlistEntry | null;
  readonly parameters: readonly WamParameterSummary[];
}

export interface CreateWamDeviceProcessorOptions {
  readonly instrument?: boolean;
  readonly hostManager?: WamHostManager;
  readonly baseUrl?: string;
}

/**
 * Evaluate whether a project containing WAM 2.x effects/instrument may run
 * offline export (`OfflineAudioContext.startRendering()`).
 *
 * Active (non-bypassed) WAM devices that are missing from the allowlist or
 * marked `offlineCapable === false` block export with explicit alternatives.
 * An active WAM device is NEVER silently omitted.
 */
export function evaluateWamExportPolicy(
  instances: readonly PluginInstance[],
  wamInstrument?: { typeId: string; enabled: boolean; stateVersion?: number; instanceId?: string } | null,
): WamExportEvaluation {
  const blockedDevices: WamBlockedDevice[] = [];

  for (const inst of instances) {
    if (!isWamTypeId(inst.typeId) || inst.bypass) continue;
    const entry = resolveAllowlistedWam(inst.typeId, inst.stateVersion);
    const displayName = inst.label?.trim() || entry?.name || inst.typeId;

    if (!entry) {
      blockedDevices.push({
        instanceId: inst.instanceId,
        typeId: inst.typeId,
        name: displayName,
        reason: resolveAllowlistedWam(inst.typeId)
          ? `External module "${displayName}" requires unsupported state version ${inst.stateVersion}.`
          : `External module "${displayName}" (${inst.typeId}) is unavailable.`,
        alternatives: BLOCKED_EXPORT_ALTERNATIVES,
      });
      continue;
    }

    if (entry.offlineCapable !== true) {
      blockedDevices.push({
        instanceId: inst.instanceId,
        typeId: inst.typeId,
        name: displayName,
        reason: `External module "${displayName}" does not support deterministic offline rendering.`,
        alternatives: BLOCKED_EXPORT_ALTERNATIVES,
      });
    }
  }

  if (wamInstrument && wamInstrument.enabled && isWamTypeId(wamInstrument.typeId)) {
    const entry = resolveAllowlistedWam(wamInstrument.typeId, wamInstrument.stateVersion);
    const displayName = entry?.name || wamInstrument.typeId;

    if (!entry) {
      blockedDevices.push({
        instanceId: wamInstrument.instanceId ?? "wam-instrument",
        typeId: wamInstrument.typeId,
        name: displayName,
        reason: resolveAllowlistedWam(wamInstrument.typeId)
          ? `External instrument "${displayName}" requires unsupported state version ${wamInstrument.stateVersion}.`
          : `External instrument "${displayName}" (${wamInstrument.typeId}) is unavailable.`,
        alternatives: ["Disable or remove the external instrument", "Restore the matching instrument and state version"],
      });
    } else if (entry.offlineCapable !== true) {
      blockedDevices.push({
        instanceId: wamInstrument.instanceId ?? "wam-instrument",
        typeId: wamInstrument.typeId,
        name: displayName,
        reason: `External instrument "${displayName}" does not support deterministic offline rendering.`,
        alternatives: ["Disable or remove the external instrument", "Restore the matching instrument and state version"],
      });
    }
  }

  return {
    allowed: blockedDevices.length === 0,
    blockedDevices,
  };
}

export function getWamExportPolicy(typeId: string, stateVersion?: number): WamExportPolicy {
  const entry = resolveAllowlistedWam(typeId, stateVersion);
  if (!entry) {
    return {
      mode: "block-with-alternatives",
      reason: `External module "${typeId}" is not in the verified allowlist or is unavailable.`,
      alternatives: BLOCKED_EXPORT_ALTERNATIVES,
    };
  }
  if (entry.offlineCapable !== true) {
    return {
      mode: "block-with-alternatives",
      reason: `External module "${entry.name}" does not support deterministic offline rendering.`,
      alternatives: BLOCKED_EXPORT_ALTERNATIVES,
    };
  }
  return { mode: "offline-render" };
}

function normalizeParamType(rawType: string | undefined): WamParameterSummary["type"] {
  if (rawType === "int") return "int";
  if (rawType === "boolean" || rawType === "bool") return "boolean";
  if (rawType === "choice" || rawType === "enum") return "choice";
  return "float";
}

function toNumericParamValue(value: PluginParamValue): number {
  if (typeof value === "boolean") return value ? 1 : 0;
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function clampParamValue(
  rawValue: PluginParamValue,
  info: WamParameterInfoLike | undefined,
): number {
  let num = toNumericParamValue(rawValue);
  if (!info) return num;

  const type = normalizeParamType(info.type);
  if (type === "boolean") {
    return num >= 0.5 ? 1 : 0;
  }

  const min =
    typeof info.minValue === "number" && Number.isFinite(info.minValue)
      ? info.minValue
      : -Infinity;
  const max =
    typeof info.maxValue === "number" && Number.isFinite(info.maxValue)
      ? info.maxValue
      : Infinity;
  num = Math.min(max, Math.max(min, num));

  if (type === "int" || type === "choice") {
    num = Math.round(num);
    num = Math.min(max, Math.max(min, num));
  }
  return num;
}

// SDK requests use MessagePort callbacks. A destroyed or crashed worklet may
// never reply, so also settle the host operation on abort or timeout.
async function withDeadline<T>(
  parent: AbortSignal,
  operation: (signal: AbortSignal) => Promise<T>,
): Promise<T> {
  parent.throwIfAborted();
  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(new Error("WAM audio processor timed out.")), 15_000);
  const signal = AbortSignal.any([parent, timeout.signal]);
  let onAbort: () => void;
  const cancelled = new Promise<never>((_, reject) => {
    onAbort = () => reject(signal.reason);
    signal.addEventListener("abort", onAbort, { once: true });
  });
  try {
    return await Promise.race([operation(signal), cancelled]);
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", onAbort!);
  }
}

function velocityToMidiByte(velocity: number): number {
  const scaled = velocity <= 1 ? Math.round(velocity * 127) : Math.round(velocity);
  return Math.max(1, Math.min(127, scaled));
}

function setGainTarget(
  param: AudioParam,
  target: number,
  currentTime: number,
  atTime: number | undefined,
  instant: boolean,
): void {
  const t = atTime !== undefined && Number.isFinite(atTime) ? Math.max(0, atTime) : currentTime;
  if (typeof param.cancelScheduledValues === "function") {
    param.cancelScheduledValues(t);
  }
  if (instant || typeof param.linearRampToValueAtTime !== "function") {
    if (typeof param.setValueAtTime === "function") {
      param.setValueAtTime(target, t);
    } else {
      param.value = target;
    }
    return;
  }

  const startValue = Number.isFinite(param.value) ? param.value : target;
  if (typeof param.setValueAtTime === "function") {
    param.setValueAtTime(startValue, t);
  }
  param.linearRampToValueAtTime(target, t + BYPASS_RAMP_SECONDS);
}

/**
 * Runtime `DeviceProcessor` adapter for a single Web Audio Modules 2.x instance.
 *
 * Audio graph:
 *   input -> dryGain -> output  (active while loading, failed, unavailable, or bypassed)
 *   input -> wamNode -> wetGain -> output  (active once prepared and not bypassed)
 */
export class WamDeviceProcessor implements DeviceProcessor {
  readonly instanceId: string;
  readonly typeId: string;
  readonly input: GainNode;
  readonly output: GainNode;

  private readonly host: DeviceHostContext;
  private readonly instrument: boolean;
  private readonly guis = new Set<Element>();
  private readonly touchedPitches = new Set<number>();
  private latencySamples = 0;
  private readonly hostManager: WamHostManager;
  private readonly baseUrl: string | undefined;
  private readonly dryGain: GainNode;
  private readonly wetGain: GainNode;
  private readonly entry: WamAllowlistEntry | null;
  private readonly disposeController = new AbortController();
  private readonly statusListeners = new Set<() => void>();

  private state: PluginInstance;
  private status: WamRuntimeStatus = "idle";
  private errorMessage: string | undefined;
  private handle: WamInstanceHandle | null = null;
  private parameterInfoMap = new Map<string, WamParameterInfoLike>();
  private parameterSummaries: WamParameterSummary[] = [];
  private pendingParams = new Map<string, { value: PluginParamValue; atTime?: number }>();
  private preparePromise: Promise<void> | null = null;
  private disposed = false;

  constructor(
    host: DeviceHostContext,
    initial: PluginInstance,
    options?: CreateWamDeviceProcessorOptions,
  ) {
    this.host = host;
    this.state = clonePluginInstance(initial);
    this.instanceId = this.state.instanceId;
    this.typeId = this.state.typeId;
    this.hostManager = options?.hostManager ?? defaultWamHostManager;
    this.baseUrl = options?.baseUrl;
    this.instrument = options?.instrument === true;
    this.entry = resolveAllowlistedWam(this.typeId, initial.stateVersion);

    const ctx = host.context;
    this.input = ctx.createGain();
    try {
      this.input.channelCount = 2;
      this.input.channelCountMode = "explicit";
    } catch {
      // Non-browser or fake AudioContext harness
    }
    this.output = ctx.createGain();
    this.dryGain = ctx.createGain();
    this.wetGain = ctx.createGain();

    this.dryGain.gain.value = 1;
    this.wetGain.gain.value = 0;

    this.input.connect(this.dryGain);
    this.dryGain.connect(this.output);
    this.wetGain.connect(this.output);
  }

  get isDisposed(): boolean {
    return this.disposed;
  }

  get isPlaceholder(): boolean {
    return this.entry === null || this.status === "unavailable";
  }

  get unavailableReason(): string | undefined {
    if (this.entry === null) {
      return resolveAllowlistedWam(this.typeId)
        ? `Unsupported WAM state version ${this.state.stateVersion}. Saved settings are preserved.`
        : `External module "${this.typeId}" is not in the verified allowlist.`;
    }
    if (this.status === "unavailable" || this.status === "failed") {
      return this.errorMessage;
    }
    return undefined;
  }

  getStatus(): WamProcessorStatusSnapshot {
    return {
      status: this.status,
      ...(this.errorMessage !== undefined ? { error: this.errorMessage } : {}),
      entry: this.entry,
      parameters: this.parameterSummaries.map((p) => ({ ...p })),
    };
  }

  onStatusChange(listener: () => void): () => void {
    this.statusListeners.add(listener);
    return () => {
      this.statusListeners.delete(listener);
    };
  }

  async prepare(signal?: AbortSignal): Promise<void> {
    if (this.disposed || signal?.aborted || this.status === "ready") return;
    if (this.preparePromise) return this.preparePromise;
    if (!this.entry) return this.setStatus("unavailable", this.unavailableReason);
    const support = isWamRuntimeSupported(this.host.context);
    if (!support.supported) return this.setStatus("unavailable", support.reason);
    const { issues } = validateWamSavedParams(this.state.params);
    if (issues.length) return this.setStatus("unavailable", issues[0]);

    const parent = signal
      ? AbortSignal.any([this.disposeController.signal, signal])
      : this.disposeController.signal;
    this.preparePromise = withDeadline(parent, (active) => this.initialize(active))
      .catch((error: unknown) => {
        if (this.disposed) return;
        this.teardownHandle();
        this.applyBypassGains(true, undefined);
        if (parent.aborted) this.setStatus("idle", undefined);
        else this.setStatus("failed", error instanceof Error ? error.message : String(error));
      })
      .finally(() => { this.preparePromise = null; });
    this.setStatus("loading", undefined);
    return this.preparePromise;
  }

  private async initialize(signal: AbortSignal): Promise<void> {
    const handle = await this.hostManager.createWamInstance(
      this.host.context, this.typeId, undefined, { signal, baseUrl: this.baseUrl },
    );
    if (signal.aborted) {
      this.hostManager.destroyWamInstance(handle);
      signal.throwIfAborted();
    }
    this.handle = handle;
    const node = handle.audioNode;
    const [infoMap, delay] = await Promise.all([node.getParameterInfo!(), node.getCompensationDelay?.() ?? 0]);
    signal.throwIfAborted();
    if (!Number.isFinite(delay) || delay < 0 || delay > MAX_UNCOMPENSATED_LATENCY_SAMPLES) {
      throw new UnsupportedLatencyError(this.typeId, delay);
    }
    this.latencySamples = delay;
    for (const [id, info] of Object.entries(infoMap)) {
      this.parameterInfoMap.set(id, { ...info, id });
    }
    // Only apply reviewed descriptors. Preserve all opaque keys in project
    // state, including settings supplied by a different module revision.
    const values: Record<string, { id: string; value: number; normalized: boolean }> = {};
    for (const [id, fallback] of Object.entries(handle.entry.defaultParams)) {
      const info = this.parameterInfoMap.get(id);
      if (!info) throw new Error(`WAM parameter "${id}" is unavailable.`);
      const saved = id === "bypass" && !this.instrument ? this.state.bypass : this.state.params[id] ?? fallback;
      values[id] = { id, value: clampParamValue(saved, info), normalized: false };
    }
    await node.setParameterValues!(values);
    signal.throwIfAborted();
    const current = await node.getParameterValues!(false);
    signal.throwIfAborted();
    for (const id of Object.keys(values)) {
      if (!Number.isFinite(current[id]?.value) || Math.abs(current[id].value - values[id].value) > 1e-5) {
        throw new Error(`WAM could not restore "${id}". Saved settings are preserved.`);
      }
    }
    this.input.connect(node as unknown as AudioNode);
    node.connect(this.wetGain);
    this.rebuildParameterSummaries();
    this.setStatus("ready", undefined);
    if (this.disposed) return;
    this.applyBypassGains(this.state.bypass, undefined);
    if (!this.instrument && values.bypass.value !== Number(this.state.bypass)) {
      this.syncBypassParamIfPresent(this.state.bypass, undefined);
    }
    this.replayPendingParams();
  }

  /** A reply on the same port acknowledges all earlier scheduled messages. */
  async flushEvents(signal?: AbortSignal): Promise<void> {
    // Allow same-turn MIDI queue rebuilds to post their replacement notes.
    await Promise.resolve();
    const node = this.handle?.audioNode;
    if (this.status !== "ready" || !node?.getParameterValues) throw new Error("WAM is not ready for render.");
    const parent = signal ? AbortSignal.any([this.disposeController.signal, signal]) : this.disposeController.signal;
    await withDeadline(parent, () => node.getParameterValues!(false));
    if (this.handle?.audioNode !== node) throw new Error("WAM changed during render preparation.");
  }

  async retry(signal?: AbortSignal): Promise<void> {
    if (this.disposed) return;
    if (this.preparePromise !== null) {
      await this.preparePromise;
    }
    if (this.disposed || signal?.aborted || this.status === "ready") return;
    this.teardownHandle();
    this.parameterInfoMap.clear();
    this.parameterSummaries = [];
    this.errorMessage = undefined;
    this.setStatus("idle", undefined);
    await this.prepare(signal);
  }

  async createGui(): Promise<Element | null> {
    if (this.disposed || this.status !== "ready" || !this.handle) return null;
    if (typeof this.handle.module.createGui !== "function") return null;
    const handle = this.handle;
    const el = await handle.module.createGui!();
    if (!el) return null;
    if (this.disposed || handle !== this.handle) {
      handle.module.destroyGui?.(el);
      return null;
    }
    this.guis.add(el);
    return el;
  }

  destroyGui(el: Element): void {
    if (!this.guis.delete(el)) return;
    try { this.handle?.module.destroyGui?.(el); } catch { /* still close the audio node */ }
  }

  sendNoteOn(pitch: number, velocity: number, atTime?: number): void {
    const node = this.handle?.audioNode;
    if (this.disposed || !node || typeof node.scheduleEvents !== "function") return;
    const t =
      atTime !== undefined && Number.isFinite(atTime) ? atTime : this.host.context.currentTime;
    this.touchedPitches.add(pitch & 0x7f);
    node.scheduleEvents({
      type: "wam-midi",
      time: Math.max(0, t),
      data: { bytes: [0x90, pitch & 0x7f, velocityToMidiByte(velocity)] },
    });
  }

  sendNoteOff(pitch: number, atTime?: number): void {
    const node = this.handle?.audioNode;
    if (this.disposed || !node || typeof node.scheduleEvents !== "function") return;
    const t =
      atTime !== undefined && Number.isFinite(atTime) ? atTime : this.host.context.currentTime;
    node.scheduleEvents({
      type: "wam-midi",
      time: Math.max(0, t),
      data: { bytes: [0x80, pitch & 0x7f, 0] },
    });
  }

  sendAllNotesOff(atTime?: number): void {
    const node = this.handle?.audioNode;
    if (this.disposed || !node || typeof node.scheduleEvents !== "function") return;
    const t =
      atTime !== undefined && Number.isFinite(atTime) ? atTime : this.host.context.currentTime;
    // Some processors ignore CC123. Keep the bounded pitch set until disposal
    // because a second cancellation may clear the first one's pending note-offs.
    for (const pitch of this.touchedPitches) this.sendNoteOff(pitch, t);
    node.scheduleEvents({
      type: "wam-midi",
      time: Math.max(0, t),
      data: { bytes: [0xb0, 123, 0] },
    });
  }

  scheduleEvents(events: readonly DeviceScheduledEvent[], anchorTime: number): void {
    const node = this.handle?.audioNode;
    if (this.disposed || !node || typeof node.scheduleEvents !== "function" || events.length === 0) {
      return;
    }

    const wamEvents: WamScheduledEventLike[] = [];
    for (const ev of events) {
      const time = Math.max(0, Number.isFinite(ev.timeSeconds) ? ev.timeSeconds : anchorTime);

      if (ev.kind === "note-on" && ev.pitch !== undefined) {
        this.touchedPitches.add(ev.pitch & 0x7f);
        const vel = ev.velocity ?? 0.8;
        wamEvents.push({
          type: "wam-midi",
          time,
          data: { bytes: [0x90, ev.pitch & 0x7f, velocityToMidiByte(vel)] },
        });
      } else if (ev.kind === "note-off" && ev.pitch !== undefined) {
        wamEvents.push({
          type: "wam-midi",
          time,
          data: { bytes: [0x80, ev.pitch & 0x7f, 0] },
        });
      } else if (ev.kind === "param" && ev.paramId !== undefined && ev.value !== undefined) {
        const info = this.parameterInfoMap.get(ev.paramId);
        if (!info || (ev.paramId === "bypass" && !this.instrument)) continue;
        const value = clampParamValue(ev.value, info);
        wamEvents.push({
          type: "wam-automation",
          time,
          data: { id: ev.paramId, value, normalized: false },
        });
      }
    }

    if (wamEvents.length > 0) {
      node.scheduleEvents(...wamEvents);
    }
  }

  scheduleAutomation(
    paramId: string,
    keyframes: readonly DeviceAutomationKeyframe[],
    windowStartSeconds?: number,
  ): void {
    const node = this.handle?.audioNode;
    if (
      this.disposed ||
      !node ||
      typeof node.scheduleEvents !== "function" ||
      keyframes.length === 0
    ) {
      return;
    }

    const info = this.parameterInfoMap.get(paramId);
    if (!info || (paramId === "bypass" && !this.instrument)) return;
    const floorTime =
      windowStartSeconds !== undefined && Number.isFinite(windowStartSeconds)
        ? Math.max(0, windowStartSeconds)
        : 0;

    // WAM automation is a sequence of timestamped values. Approximate linear
    // ramps at 25 ms intervals and preserve exact hold points and endpoints.
    // Cap extra points per window for very long offline renders.
    const batch: WamScheduledEventLike[] = [];
    const emit = (time: number, value: number): void => {
      batch.push({ type: "wam-automation", time, data: { id: paramId, value, normalized: false } });
      if (batch.length === 128) {
        node.scheduleEvents!(...batch);
        batch.length = 0;
      }
    };
    const span = keyframes[keyframes.length - 1].time - keyframes[0].time;
    const resolution = Math.max(0.025, span / 16_384);
    let previous: { time: number; value: number } | undefined;
    for (const kf of keyframes) {
      if (!Number.isFinite(kf.time) || !Number.isFinite(kf.value)) continue;
      const value = clampParamValue(kf.value, info);
      const time = Math.max(floorTime, kf.time);
      if (previous && kf.ramp && time > previous.time && previous.value !== value) {
        const duration = time - previous.time;
        const steps = Math.min(16_384, Math.ceil(duration / resolution));
        for (let i = 1; i < steps; ++i) {
          const fraction = i / steps;
          emit(previous.time + duration * fraction, previous.value + (value - previous.value) * fraction);
        }
      }
      emit(time, value);
      previous = { time, value };
    }
    if (batch.length) node.scheduleEvents(...batch);
  }

  updateParam(paramId: string, value: PluginParamValue, atTime?: number): void {
    if (this.disposed) return;
    const info = this.parameterInfoMap.get(paramId);
    if (!this.entry || !Object.hasOwn(this.entry.defaultParams, paramId)) return;
    if (paramId === "bypass" && !this.instrument) return;
    const numeric = clampParamValue(value, info);
    this.state.params[paramId] = typeof value === "boolean" ? value : numeric;

    if (this.status !== "ready" || !this.handle) {
      this.pendingParams.set(paramId, { value, atTime });
      this.rebuildParameterSummaries();
      return;
    }

    const node = this.handle.audioNode;
    if (atTime !== undefined && Number.isFinite(atTime) && typeof node.scheduleEvents === "function") {
      node.scheduleEvents({
        type: "wam-automation",
        time: Math.max(0, atTime),
        data: { id: paramId, value: numeric, normalized: false },
      });
    } else if (typeof node.setParameterValues === "function") {
      this.writeParameter(paramId, numeric);
    }

    this.rebuildParameterSummaries();
  }

  setBypass(bypass: boolean, atTime?: number): void {
    if (this.disposed) return;
    this.state.bypass = Boolean(bypass);
    this.rebuildParameterSummaries();
    this.applyBypassGains(this.state.bypass, atTime);
    this.syncBypassParamIfPresent(this.state.bypass, atTime);
  }

  getState(): PluginInstance {
    return clonePluginInstance(this.state);
  }

  getLatencySamples(): number {
    return this.latencySamples;
  }

  getTailSeconds(): number {
    return 0;
  }

  clearQueuedEvents(): void {
    const node = this.handle?.audioNode;
    if (this.disposed || !node) return;
    try {
      void Promise.resolve(node.clearEvents?.()).catch(() => {});
    } catch {
      // A disconnected worklet may already have closed its message port.
    }
  }

  cancelScheduled(atTime?: number): void {
    this.clearQueuedEvents();
    this.sendAllNotesOff(atTime);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.disposeController.abort(new Error("WamDeviceProcessor disposed"));
    this.teardownHandle();
    try {
      this.input.disconnect();
    } catch {
      // Ignore disconnect errors.
    }
    try {
      this.dryGain.disconnect();
    } catch {
      // Ignore disconnect errors.
    }
    try {
      this.wetGain.disconnect();
    } catch {
      // Ignore disconnect errors.
    }
    try {
      this.output.disconnect();
    } catch {
      // Ignore disconnect errors.
    }
    this.pendingParams.clear();
    this.statusListeners.clear();
  }

  private setStatus(status: WamRuntimeStatus, error: string | undefined): void {
    this.status = status;
    this.errorMessage = error;
    for (const listener of this.statusListeners) {
      try {
        listener();
      } catch {
        // Isolate subscriber failures.
      }
    }
  }

  private applyBypassGains(bypass: boolean, atTime: number | undefined): void {
    const useWet = !bypass && this.status === "ready" && this.handle !== null;
    const now = this.host.context.currentTime;
    setGainTarget(this.dryGain.gain, useWet ? 0 : 1, now, atTime, this.host.isOffline);
    setGainTarget(this.wetGain.gain, useWet ? 1 : 0, now, atTime, this.host.isOffline);
  }

  private syncBypassParamIfPresent(bypass: boolean, atTime: number | undefined): void {
    if (this.status !== "ready" || !this.handle) return;
    if (this.instrument || !this.parameterInfoMap.has("bypass")) return;
    const node = this.handle.audioNode;
    const val = bypass ? 1 : 0;
    if (atTime !== undefined && Number.isFinite(atTime) && typeof node.scheduleEvents === "function") {
      node.scheduleEvents({
        type: "wam-automation",
        time: Math.max(0, atTime),
        data: { id: "bypass", value: val, normalized: false },
      });
    } else if (typeof node.setParameterValues === "function") {
      this.writeParameter("bypass", val);
    }
  }

  private writeParameter(id: string, value: number): void {
    const handle = this.handle;
    if (!handle) return;
    const onFailure = (error: unknown): void => {
      if (this.disposed || this.handle !== handle) return;
      this.teardownHandle();
      this.applyBypassGains(true, undefined);
      this.setStatus("failed", error instanceof Error ? error.message : String(error));
    };
    try {
      const write = handle.audioNode.setParameterValues!({ [id]: { id, value, normalized: false } });
      void Promise.resolve(write).catch(onFailure);
    } catch (error) {
      onFailure(error);
    }
  }

  private replayPendingParams(): void {
    if (this.pendingParams.size === 0) return;
    const queued = Array.from(this.pendingParams.entries());
    this.pendingParams.clear();
    for (const [paramId, entry] of queued) {
      this.updateParam(paramId, entry.value, entry.atTime);
    }
  }

  private rebuildParameterSummaries(): void {
    const summaries: WamParameterSummary[] = [];
    for (const [id, info] of this.parameterInfoMap.entries()) {
      const type = normalizeParamType(info.type);
      const minValue =
        typeof info.minValue === "number" && Number.isFinite(info.minValue) ? info.minValue : 0;
      const maxValue =
        typeof info.maxValue === "number" && Number.isFinite(info.maxValue) ? info.maxValue : 1;
      const defaultValue =
        typeof info.defaultValue === "number" && Number.isFinite(info.defaultValue)
          ? info.defaultValue
          : minValue;
      const rawCurrent = id === "bypass" && !this.instrument ? this.state.bypass : this.state.params[id];
      const value =
        rawCurrent !== undefined ? clampParamValue(rawCurrent, info) : defaultValue;

      summaries.push({
        id,
        label: info.label || id,
        type,
        minValue,
        maxValue,
        defaultValue,
        ...(info.choices ? { choices: [...info.choices] } : {}),
        ...(info.units ? { units: info.units } : {}),
        value,
      });
    }
    this.parameterSummaries = summaries;
  }

  private teardownHandle(): void {
    if (!this.handle) return;
    for (const el of this.guis) this.destroyGui(el);
    this.touchedPitches.clear();
    this.parameterInfoMap.clear();
    this.parameterSummaries = [];
    this.latencySamples = 0;
    const oldHandle = this.handle;
    this.handle = null;
    try {
      this.input.disconnect(oldHandle.audioNode as unknown as AudioNode);
    } catch {
      // May not have been connected.
    }
    this.hostManager.destroyWamInstance(oldHandle);
  }
}

export function createWamDeviceProcessor(
  host: DeviceHostContext,
  initial: PluginInstance,
  options?: CreateWamDeviceProcessorOptions,
): WamDeviceProcessor {
  return new WamDeviceProcessor(host, initial, options);
}
