/**
 * WAM 2.x host lifecycle manager for Pocket Rehearsal (Wave 10).
 *
 * Manages:
 * - Runtime feature detection (`AudioWorklet.addModule`).
 * - Per-`BaseAudioContext` host group initialization (deduplicated via WeakMap).
 * - Strict allowlist enforcement prior to any dynamic module import.
 * - Cancellation-safe instance creation (`AbortSignal` checks before & after
 *   async creation with immediate cleanup on mid-load abort).
 * - Idempotent instance teardown (`clearEvents`, `disconnect`, `destroy`).
 */

import {
  WAM_SDK_INFO,
  resolveAllowlistedWam,
  resolveRelativeWamUrl,
  type WamAllowlistEntry,
} from "./wamAllowlist.ts";

export type WamRuntimeStatus = "idle" | "loading" | "ready" | "unavailable" | "failed";

export interface WamHostGroup {
  readonly hostGroupId: string;
  readonly hostGroupKey: string;
}

export interface WamRuntimeSupportResult {
  readonly supported: boolean;
  readonly reason?: string;
}

export interface WamParameterInfoLike {
  readonly id?: string;
  readonly label?: string;
  readonly type?: string;
  readonly defaultValue?: number;
  readonly minValue?: number;
  readonly maxValue?: number;
  readonly discreteStep?: number;
  readonly exponent?: number;
  readonly units?: string;
  readonly choices?: readonly string[];
}

export interface WamParameterDataLike {
  readonly id: string;
  readonly value: number;
  readonly normalized?: boolean;
}

export type WamScheduledEventLike =
  | {
      readonly type: "wam-midi";
      readonly time: number;
      readonly data: { readonly bytes: [number, number, number] };
    }
  | {
      readonly type: "wam-automation";
      readonly time: number;
      readonly data: { readonly id: string; readonly value: number; readonly normalized: boolean };
    };

export interface WamNodeLike {
  readonly module?: unknown;
  readonly instanceId?: string;
  connect(destinationNode: unknown, output?: number, input?: number): unknown;
  disconnect(destinationNode?: unknown, output?: number, input?: number): void;
  clearEvents?(): Promise<void> | void;
  destroy?(): void;
  scheduleEvents?(...events: WamScheduledEventLike[]): void;
  getCompensationDelay?(): Promise<number> | number;
  getParameterInfo?(...parameterIdQuery: string[]): Promise<Record<string, WamParameterInfoLike>>;
  getParameterValues?(
    normalized?: boolean,
    ...parameterIdQuery: string[]
  ): Promise<Record<string, WamParameterDataLike>>;
  setParameterValues?(
    parameterValues: Record<string, WamParameterDataLike>,
  ): Promise<void> | void;
  getState?(): Promise<unknown>;
  setState?(state: unknown): Promise<void>;
}

export interface WamModuleInstance {
  readonly audioNode: WamNodeLike;
  readonly instanceId?: string;
  readonly groupId?: string;
  readonly moduleId?: string;
  readonly isWebAudioModule?: boolean;
  readonly descriptor?: Record<string, unknown>;
  createGui?(): Promise<Element | null> | Element | null;
  destroyGui?(gui: Element): void;
  getState?(): Promise<unknown> | unknown;
  setState?(state: unknown): Promise<void> | void;
}

export interface WamModuleConstructor {
  readonly isWebAudioModule?: boolean;
  createInstance(
    groupId: string | number,
    audioContext: BaseAudioContext,
    initialState?: unknown,
  ): Promise<WamModuleInstance> | WamModuleInstance;
}

export interface WamInstanceHandle {
  readonly entry: WamAllowlistEntry;
  readonly module: WamModuleInstance;
  readonly audioNode: WamNodeLike;
  readonly hostGroupId: string;
}

export interface WamCreateInstanceOptions {
  readonly signal?: AbortSignal;
  readonly baseUrl?: string;
}

export type WamModuleLoader = (url: string) => Promise<unknown>;

export interface WamHostManagerOptions {
  readonly moduleLoader?: WamModuleLoader;
  readonly baseUrl?: string;
}

export class WamSecurityError extends Error {
  readonly code = "WAM_SECURITY_ERROR";

  constructor(message: string) {
    super(message);
    this.name = "WamSecurityError";
  }
}

function createAbortError(signal: AbortSignal): Error {
  const reason = signal.reason;
  if (reason instanceof Error) {
    return reason;
  }
  const message =
    typeof reason === "string" && reason.length > 0
      ? reason
      : "WAM instance creation was aborted.";
  const error = new Error(message);
  error.name = "AbortError";
  return error;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function extractInitializeWamHost(
  mod: unknown,
): (audioContext: BaseAudioContext) => Promise<unknown> | unknown {
  if (!isRecord(mod) || typeof mod["initializeWamHost"] !== "function") {
    throw new Error("WAM SDK module does not export initializeWamHost().");
  }
  if (mod.apiVersion !== WAM_SDK_INFO.apiVersion) {
    throw new Error("WAM SDK API version does not match the pinned release.");
  }
  return mod["initializeWamHost"] as (
    audioContext: BaseAudioContext,
  ) => Promise<unknown> | unknown;
}

function normalizeHostGroup(raw: unknown): WamHostGroup {
  if (Array.isArray(raw) && typeof raw[0] === "string" && typeof raw[1] === "string") {
    return { hostGroupId: raw[0], hostGroupKey: raw[1] };
  }
  if (
    isRecord(raw) &&
    typeof raw["hostGroupId"] === "string" &&
    typeof raw["hostGroupKey"] === "string"
  ) {
    return { hostGroupId: raw["hostGroupId"], hostGroupKey: raw["hostGroupKey"] };
  }
  throw new Error("initializeWamHost() returned an unexpected host group shape.");
}

function extractWamModuleConstructor(mod: unknown, typeId: string): WamModuleConstructor {
  const candidate = isRecord(mod) && "default" in mod ? mod["default"] : mod;
  if (
    (typeof candidate !== "function" && !isRecord(candidate)) ||
    typeof (candidate as Record<string, unknown>)["createInstance"] !== "function"
  ) {
    throw new Error(`Allowlisted WAM module "${typeId}" does not expose createInstance().`);
  }
  return candidate as unknown as WamModuleConstructor;
}

function defaultDynamicModuleLoader(url: string): Promise<unknown> {
  return import(url);
}

/**
 * Checks whether the provided `BaseAudioContext` supports AudioWorklet modules
 * required by WAM 2.x.
 */
export function isWamRuntimeSupported(
  ctx: BaseAudioContext | null | undefined,
): WamRuntimeSupportResult {
  if (!ctx || typeof ctx !== "object") {
    return { supported: false, reason: "AudioContext is not available." };
  }
  if (typeof AbortSignal.any !== "function" || typeof AbortSignal.prototype.throwIfAborted !== "function") {
    return { supported: false, reason: "This browser lacks cancellation support required for WAM loading." };
  }
  if (ctx.state === "closed") return { supported: false, reason: "AudioContext is closed." };
  if (typeof window !== "undefined" && typeof AudioWorkletNode !== "function") {
    return { supported: false, reason: "AudioWorkletNode is not supported in this browser." };
  }
  const worklet = (ctx as { audioWorklet?: { addModule?: unknown } }).audioWorklet;
  if (!worklet || typeof worklet !== "object") {
    return { supported: false, reason: "AudioWorklet is not supported in this browser or context." };
  }
  if (typeof worklet.addModule !== "function") {
    return { supported: false, reason: "AudioWorklet.addModule is not available." };
  }
  return { supported: true };
}

export class WamHostManager {
  private readonly hostGroups = new WeakMap<BaseAudioContext, Promise<WamHostGroup>>();
  private readonly moduleCache = new Map<string, Promise<WamModuleConstructor>>();
  private readonly destroyedNodes = new WeakSet<object>();
  private readonly moduleLoader: WamModuleLoader;
  private readonly defaultBaseUrl: string | undefined;
  private status: WamRuntimeStatus = "idle";
  private lastError: string | null = null;

  constructor(options?: WamHostManagerOptions) {
    this.moduleLoader = options?.moduleLoader ?? defaultDynamicModuleLoader;
    this.defaultBaseUrl = options?.baseUrl;
  }

  getStatus(): WamRuntimeStatus {
    return this.status;
  }

  getLastError(): string | null {
    return this.lastError;
  }

  /**
   * Initializes (or returns the in-flight/cached) WAM host group for a given
   * `BaseAudioContext`. Concurrent calls for the same context share one promise.
   */
  getHostGroup(ctx: BaseAudioContext, baseUrl?: string): Promise<WamHostGroup> {
    const existing = this.hostGroups.get(ctx);
    if (existing) {
      return existing;
    }

    const sdkUrl = resolveRelativeWamUrl(
      WAM_SDK_INFO.sdkRelativePath,
      baseUrl ?? this.defaultBaseUrl,
    );

    const initPromise = (async (): Promise<WamHostGroup> => {
      const sdkModule = await this.moduleLoader(sdkUrl);
      const initializeWamHost = extractInitializeWamHost(sdkModule);
      const rawGroup = await initializeWamHost(ctx);
      return normalizeHostGroup(rawGroup);
    })().catch((error: unknown) => {
      this.hostGroups.delete(ctx);
      throw error;
    });

    this.hostGroups.set(ctx, initPromise);
    return initPromise;
  }

  /**
   * Loads an allowlisted WAM module constructor by `typeId`.
   * Throws `WamSecurityError` immediately (with zero fetch/import) if `typeId`
   * is not pinned in `WAM_ALLOWLIST`.
   */
  async loadAllowlistedModule(
    typeId: string,
    baseUrl?: string,
  ): Promise<{ entry: WamAllowlistEntry; ModuleClass: WamModuleConstructor }> {
    const entry = resolveAllowlistedWam(typeId);
    if (!entry) {
      throw new WamSecurityError(`Blocked non-allowlisted WAM module typeId: "${typeId}".`);
    }

    const moduleUrl = resolveRelativeWamUrl(
      entry.entryRelativePath,
      baseUrl ?? this.defaultBaseUrl,
    );

    let loadPromise = this.moduleCache.get(moduleUrl);
    if (!loadPromise) {
      loadPromise = this.moduleLoader(moduleUrl)
        .then((mod) => extractWamModuleConstructor(mod, entry.typeId))
        .catch((error: unknown) => {
          this.moduleCache.delete(moduleUrl);
          throw error;
        });
      this.moduleCache.set(moduleUrl, loadPromise);
    }

    const ModuleClass = await loadPromise;
    return { entry, ModuleClass };
  }

  /**
   * Instantiates an allowlisted WAM 2.x module on `ctx`.
   * If `options.signal` aborts before or during async instantiation, any newly
   * created audio node is immediately cleaned up before rejecting.
   */
  async createWamInstance(
    ctx: BaseAudioContext | null | undefined,
    typeId: string,
    initialState?: unknown,
    options?: WamCreateInstanceOptions,
  ): Promise<WamInstanceHandle> {
    const entry = resolveAllowlistedWam(typeId);
    if (!entry) {
      throw new WamSecurityError(`Blocked non-allowlisted WAM module typeId: "${typeId}".`);
    }

    const support = isWamRuntimeSupported(ctx);
    if (!support.supported || !ctx) {
      this.status = "unavailable";
      this.lastError = support.reason ?? "WAM runtime unavailable.";
      throw new Error(this.lastError);
    }

    const signal = options?.signal;
    if (signal?.aborted) {
      throw createAbortError(signal);
    }

    const baseUrl = options?.baseUrl ?? this.defaultBaseUrl;
    this.status = "loading";
    this.lastError = null;

    try {
      const [hostGroup, { ModuleClass }] = await Promise.all([
        this.getHostGroup(ctx, baseUrl),
        this.loadAllowlistedModule(entry.typeId, baseUrl),
      ]);

      if (signal?.aborted) {
        throw createAbortError(signal);
      }

      const instance = await ModuleClass.createInstance(hostGroup.hostGroupId, ctx, initialState);
      if (!instance || !isRecord(instance) || !isRecord(instance.audioNode)) {
        throw new Error(`WAM module "${entry.typeId}" returned an invalid instance without audioNode.`);
      }

      const handle: WamInstanceHandle = {
        entry,
        module: instance,
        audioNode: instance.audioNode,
        hostGroupId: hostGroup.hostGroupId,
      };

      try {
        if (signal?.aborted) throw createAbortError(signal);
        const { descriptor } = instance;
        if (descriptor?.identifier !== entry.wamIdentifier || descriptor.version !== entry.version ||
            descriptor.apiVersion !== entry.apiVersion) {
          throw new Error(`WAM descriptor or version mismatch for "${entry.name}".`);
        }
        const { audioNode } = handle;
        if (typeof audioNode.connect !== "function" || typeof audioNode.disconnect !== "function" ||
            typeof audioNode.destroy !== "function" || typeof audioNode.getParameterInfo !== "function" ||
            typeof audioNode.getParameterValues !== "function" || typeof audioNode.setParameterValues !== "function" ||
            typeof audioNode.scheduleEvents !== "function" || typeof audioNode.clearEvents !== "function") {
          throw new Error(`"${entry.name}" is missing required WAM audio, parameter or scheduling methods.`);
        }
      } catch (error) {
        this.destroyWamInstance(handle);
        throw error;
      }

      this.status = "ready";
      return handle;
    } catch (error: unknown) {
      if (signal?.aborted) {
        this.status = "idle";
      } else {
        this.status = "failed";
        this.lastError = error instanceof Error ? error.message : String(error);
      }
      throw error;
    }
  }

  /**
   * Idempotently clears scheduled WAM events, disconnects the audio node, and
   * calls `destroy()` if present. Safe to call multiple times on the same handle.
   */
  destroyWamInstance(handle: WamInstanceHandle | null | undefined): void {
    const node = handle?.audioNode;
    if (!node || typeof node !== "object") {
      return;
    }
    if (this.destroyedNodes.has(node)) {
      return;
    }
    this.destroyedNodes.add(node);

    try {
      void Promise.resolve(node.clearEvents?.()).catch(() => {});
    } catch {
      // Ignore cleanup errors from third-party worklet teardown hooks.
    }

    try {
      node.disconnect();
    } catch {
      // Ignore disconnect errors if node was never connected or already detached.
    }

    try {
      node.destroy?.();
    } catch {
      // Ignore destroy errors during teardown.
    }
  }
}

export const defaultWamHostManager = new WamHostManager();
