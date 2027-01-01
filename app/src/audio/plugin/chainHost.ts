/**
 * DeviceChainHost (Waves 01–03): mounts an ordered list of PluginInstance[]
 * between an input AudioNode and output AudioNode inside a single track channel.
 *
 * Key guarantees:
 *  - Empty chain wires input -> output directly (zero extra processing nodes).
 *  - Parameter and bypass edits update existing processors IN PLACE without
 *    rebuilding the chain or touching unrelated channels.
 *  - Structural changes (add / remove / reorder) build & validate the new chain
 *    BEFORE disconnecting the active chain, then perform a coordinated 15 ms
 *    crossfade on live contexts (never duplicating dry signals or leaking nodes)
 *    and an instantaneous swap on OfflineAudioContext.
 *  - Unknown devices mount as inert pass-through placeholders preserving state.
 *  - Enforces the latency alignment guard (refusing silent parallel/mix misalignment).
 *  - Exposes TempoMap-aligned parameter automation forwarding (`scheduleAutomation`).
 */

import {
  validateParamsAgainstDefinition,
  defaultPluginRegistry,
  type PluginRegistry,
} from "./registry.ts";
import { resolveAllowlistedWam } from "../wam/wamAllowlist.ts";
import { createWamDeviceProcessor, WamDeviceProcessor } from "../wam/wamAdapter.ts";
import {
  isOfflineAudioContext,
  type DeviceAutomationKeyframe,
  type DeviceHostContext,
  type DeviceProcessor,
  type PluginInstance,
  type PluginParamValue,
} from "./types.ts";

const LIVE_CROSSFADE_SECONDS = 0.015;
const LIVE_DISPOSE_DELAY_MS = 40;

// JSON tuples avoid delimiter collisions in user-provided instance IDs.
// Unknown devices have no mutable controls, so replace the placeholder when
// its opaque state changes, or when a compatible implementation arrives.
function structureSignature(instances: readonly PluginInstance[], registry: PluginRegistry): string {
  if (!instances.length) return "";
  const seen = new Set<string>();
  return JSON.stringify(instances.map((i) => {
    if (seen.has(i.instanceId)) throw new Error("Duplicate plugin instanceId: " + i.instanceId);
    seen.add(i.instanceId);
    const def = registry.getForState(i.typeId, i.stateVersion);
    return [i.instanceId, i.typeId, i.stateVersion, i.label, i.assets, def?.version,
      (!def && !resolveAllowlistedWam(i.typeId, i.stateVersion)?.supportsEffect) || def?.metadataOnly || def?.kind === "instrument" ? i.params : null];
  }));
}

interface MountedBranch {
  readonly processors: DeviceProcessor[];
  readonly branchIn: GainNode | null;
  readonly branchOut: GainNode | null;
  readonly direct: boolean;
}

export class DeviceChainHost {
  private readonly ctx: BaseAudioContext;
  private readonly input: AudioNode;
  private readonly output: AudioNode;
  private readonly registry: PluginRegistry;
  private readonly isOffline: boolean;
  private readonly liveInput: boolean;
  private bpm: number;

  private activeBranch: MountedBranch | null = null;
  private processors: DeviceProcessor[] = [];
  private byId = new Map<string, DeviceProcessor>();
  private calibratedDSP: boolean;
  private currentStructure = "";
  private rebuildCount = 0;
  private disposed = false;
  private readonly pendingDisposeTimers = new Set<ReturnType<typeof setTimeout>>();
  private readonly retiringBranches = new Set<MountedBranch>();

  constructor(
    ctx: BaseAudioContext,
    input: AudioNode,
    output: AudioNode,
    options?: {
      registry?: PluginRegistry;
      liveInput?: boolean;
      bpm?: number;
      initial?: readonly PluginInstance[];
      calibratedDSP?: boolean;
    },
  ) {
    this.ctx = ctx;
    this.input = input;
    this.output = output;
    this.registry = options?.registry ?? defaultPluginRegistry;
    this.liveInput = options?.liveInput === true;
    this.isOffline = isOfflineAudioContext(ctx);
    this.bpm = options?.bpm ?? 120;
    this.calibratedDSP = options?.calibratedDSP === true;

    if (options?.initial && options.initial.length > 0) {
      this.currentStructure = structureSignature(options.initial, this.registry);
      this.activeBranch = this.buildAndWireBranch(options.initial, 1);
      this.processors = this.activeBranch.processors;
      this.byId = new Map(this.processors.map((p) => [p.instanceId, p]));
    } else {
      this.activeBranch = this.wireDirectBranch(1);
      this.currentStructure = "";
    }
  }

  /** Number of times this chain had to swap its AudioNode wiring. */
  getRebuildCount(): number {
    return this.rebuildCount;
  }

  getProcessors(): readonly DeviceProcessor[] {
    return this.processors;
  }

  getTotalLatencySamples(): number {
    let total = 0;
    for (const p of this.processors) {
      total += p.getLatencySamples();
    }
    return total;
  }

  getMaxTailSeconds(): number {
    let maxTail = 0;
    for (const p of this.processors) {
      const t = p.getTailSeconds();
      if (t > maxTail) maxTail = t;
    }
    return maxTail;
  }

  /** Deepest reduction reported by one active stage, never a sum of insert readings. */
  getGainReductionDb(): number {
    if (this.disposed) return 0;
    let minGr = 0;
    for (const p of this.processors) {
      const r = p.getGainReductionDb?.();
      if (typeof r === "number" && Number.isFinite(r) && r < minGr) minGr = r;
    }
    return minGr;
  }

  /**
   * Synchronizes the mounted chain with the saved track.plugins list.
   * When the ordered (instanceId, typeId) sequence is unchanged, updates only
   * parameters and bypass flags in place (0 node rebuilds).
   * When structure changes, builds and validates the new chain first so a
   * failure never leaves the track silent, then crossfades safely on live audio.
   */
  syncInstances(instances: readonly PluginInstance[] | undefined, bpm?: number, calibratedDSP = this.calibratedDSP): void {
    if (this.disposed) return;
    if (bpm !== undefined && Number.isFinite(bpm) && bpm > 0) this.bpm = bpm;
    const list = instances ?? [];
    const nextSig = structureSignature(list, this.registry);

    if (nextSig === this.currentStructure && (list.length === 0 || calibratedDSP === this.calibratedDSP)) {
      this.calibratedDSP = calibratedDSP;
      for (const inst of list) {
        const proc = this.byId.get(inst.instanceId)!;
        proc.setTempo?.(this.bpm);
        const current = proc.getState();
        if (current.bypass !== inst.bypass) proc.setBypass(inst.bypass);
        if (proc instanceof WamDeviceProcessor) {
          const defaults = proc.getStatus().entry?.defaultParams;
          for (const [k, v] of Object.entries({ ...defaults, ...inst.params })) {
            if (k !== "bypass" && v !== current.params[k]) proc.updateParam(k, v);
          }
          continue;
        }
        if (proc.isPlaceholder) continue;
        const def = this.registry.getForState(inst.typeId, inst.stateVersion)!;
        const { params, issues } = validateParamsAgainstDefinition(def, inst.params, inst.stateVersion);
        if (issues.length) throw new Error(issues.join("; "));
        for (const [k, v] of Object.entries(params)) {
          if (v !== current.params[k]) proc.updateParam(k, v);
        }
      }
      return;
    }

    const oldBranch = this.activeBranch;
    const useCrossfade = !this.isOffline && oldBranch !== null && oldBranch.branchOut !== null;

    // Build and validate the new branch BEFORE retiring the old one.
    const nextBranch =
      list.length === 0
        ? this.wireDirectBranch(useCrossfade ? 0 : 1)
        : this.buildAndWireBranch(list, useCrossfade ? 0 : 1, calibratedDSP);
    this.calibratedDSP = calibratedDSP;

    this.activeBranch = nextBranch;
    this.processors = nextBranch.processors;
    this.byId = new Map(this.processors.map((p) => [p.instanceId, p]));
    this.currentStructure = nextSig;
    this.rebuildCount += 1;

    if (!oldBranch) return;

    if (useCrossfade && oldBranch.branchOut && nextBranch.branchOut) {
      const now = Math.max(0, this.ctx.currentTime);
      oldBranch.branchOut.gain.cancelScheduledValues?.(now);
      oldBranch.branchOut.gain.setValueAtTime(oldBranch.branchOut.gain.value, now);
      oldBranch.branchOut.gain.linearRampToValueAtTime(0, now + LIVE_CROSSFADE_SECONDS);

      nextBranch.branchOut.gain.cancelScheduledValues?.(now);
      nextBranch.branchOut.gain.setValueAtTime(0, now);
      nextBranch.branchOut.gain.linearRampToValueAtTime(1, now + LIVE_CROSSFADE_SECONDS);

      // A pending module has no wet signal to fade. Abort it before it
      // can finish loading and attach to a branch that has been removed.
      for (const proc of oldBranch.processors) {
        if (proc instanceof WamDeviceProcessor && proc.getStatus().status === "loading") proc.dispose();
      }
      this.retiringBranches.add(oldBranch);
      const timer = setTimeout(() => {
        this.pendingDisposeTimers.delete(timer);
        this.retiringBranches.delete(oldBranch);
        this.disposeBranch(oldBranch);
      }, LIVE_DISPOSE_DELAY_MS);
      this.pendingDisposeTimers.add(timer);
    } else {
      this.disposeBranch(oldBranch);
    }
  }

  /** Live in-place parameter update for real-time slider drags (no rebuild, no undo). */
  setLiveParam(
    instanceId: string,
    paramId: string,
    value: PluginParamValue,
    atTime?: number,
  ): boolean {
    if (this.disposed) return false;
    const proc = this.byId.get(instanceId);
    if (!proc || proc.isPlaceholder || (atTime !== undefined && !Number.isFinite(atTime))) return false;
    if (proc instanceof WamDeviceProcessor) {
      const entry = proc.getStatus().entry;
      if (!entry || paramId === "bypass" || !Object.hasOwn(entry.defaultParams, paramId)) return false;
      proc.updateParam(paramId, value, atTime);
      return true;
    }
    const def = this.registry.get(proc.typeId);
    if (!def || !def.parameters.some((p) => p.id === paramId)) return false;
    if (validateParamsAgainstDefinition(def, { [paramId]: value }).issues.length) return false;
    proc.updateParam(paramId, value, atTime);
    return true;
  }

  /** Forwards TempoMap-derived automation keyframes to a mounted processor. */
  scheduleAutomation(
    instanceId: string,
    paramId: string,
    keyframes: readonly DeviceAutomationKeyframe[],
    windowStartSeconds?: number,
  ): boolean {
    if (this.disposed) return false;
    const proc = this.byId.get(instanceId);
    if (!proc || proc.isPlaceholder) return false;
    if (proc instanceof WamDeviceProcessor) {
      const entry = proc.getStatus().entry;
      if (!entry?.supportsAutomation || paramId === "bypass" || !Object.hasOwn(entry.defaultParams, paramId)) return false;
      if (keyframes.some(kf => !Number.isFinite(kf.time) || !Number.isFinite(kf.value))) return false;
      proc.scheduleAutomation(paramId, keyframes, windowStartSeconds);
      return true;
    }
    const desc = this.registry.get(proc.typeId)?.parameters.find(p => p.id === paramId);
    if (!desc?.automatable || desc.type !== "number") return false;
    if (keyframes.some(kf => !Number.isFinite(kf.time) || !Number.isFinite(kf.value) ||
      kf.value < (desc.min ?? -Infinity) || kf.value > (desc.max ?? Infinity))) return false;
    if (typeof proc.scheduleAutomation === "function") {
      proc.scheduleAutomation(paramId, keyframes, windowStartSeconds);
      return true;
    }
    if (keyframes.length > 0) {
      for (const kf of keyframes) {
        proc.updateParam(paramId, kf.value, kf.time);
      }
      return true;
    }
    return false;
  }

  getProcessor(instanceId: string): DeviceProcessor | undefined {
    return this.byId.get(instanceId);
  }

  async prepareAsyncDevices(signal?: AbortSignal): Promise<void> {
    if (this.disposed) return;
    const tasks: Promise<void>[] = [];
    for (const proc of this.processors) {
      if (proc instanceof WamDeviceProcessor && proc.getState().bypass) continue;
      if (typeof proc.prepare === "function") {
        tasks.push(proc.prepare(signal));
      }
    }
    if (tasks.length > 0) await Promise.all(tasks);
  }

  cancelScheduled(atTime?: number): void {
    if (this.disposed) return;
    for (const proc of this.processors) {
      proc.cancelScheduled?.(atTime);
    }
  }

  private wireDirectBranch(initialGain: number): MountedBranch {
    if (this.isOffline || !this.ctx.state) {
      this.input.connect(this.output);
      return { processors: [], branchIn: null, branchOut: null, direct: true };
    }
    const branchOut = this.ctx.createGain();
    branchOut.gain.setValueAtTime(initialGain, Math.max(0, this.ctx.currentTime));
    this.input.connect(branchOut);
    branchOut.connect(this.output);
    return { processors: [], branchIn: branchOut, branchOut, direct: false };
  }

  private buildAndWireBranch(
    instances: readonly PluginInstance[],
    initialGain: number,
    calibratedDSP = this.calibratedDSP,
  ): MountedBranch {
    const host: DeviceHostContext = {
      calibratedDSP,
      context: this.ctx,
      sampleRate: this.ctx.sampleRate,
      isOffline: this.isOffline,
      liveInput: this.liveInput,
      bpm: this.bpm,
    };

    const created: DeviceProcessor[] = [];
    let branchOut: GainNode | null = null;
    try {
      // Validate latency and wire the outputs before attaching any source.
      for (const inst of instances) {
        if (resolveAllowlistedWam(inst.typeId, inst.stateVersion)?.supportsEffect && !this.liveInput) {
          const wamProc = createWamDeviceProcessor(host, inst);
          if (!this.isOffline) void wamProc.prepare();
          created.push(wamProc);
        } else {
          created.push(this.registry.createProcessor(host, inst));
        }
      }
      for (let i = 1; i < created.length; i++) {
        created[i - 1].output.connect(created[i].input);
      }
      if (!this.isOffline && this.ctx.state) {
        branchOut = this.ctx.createGain();
        branchOut.gain.setValueAtTime(initialGain, this.ctx.currentTime);
        branchOut.connect(this.output);
      }
      created[created.length - 1].output.connect(branchOut ?? this.output);
      this.input.connect(created[0].input);
      return { processors: created, branchIn: null, branchOut, direct: false };
    } catch (err) {
      branchOut?.disconnect();
      for (const proc of created) proc.dispose();
      throw err;
    }
  }

  private disposeBranch(branch: MountedBranch): void {
    if (branch.direct) {
      try {
        this.input.disconnect(this.output);
      } catch {
        // already disconnected
      }
      return;
    }
    if (branch.branchIn) {
      try {
        this.input.disconnect(branch.branchIn);
      } catch {
        // already disconnected
      }
    } else if (branch.processors.length > 0) {
      try {
        this.input.disconnect(branch.processors[0]!.input);
      } catch {
        // already disconnected
      }
    }
    for (const proc of branch.processors) {
      proc.dispose();
    }
    if (branch.branchIn && branch.branchIn !== branch.branchOut) {
      try {
        branch.branchIn.disconnect();
      } catch {
        // already disconnected
      }
    }
    if (branch.branchOut) {
      try {
        branch.branchOut.disconnect();
      } catch {
        // already disconnected
      }
    }
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    for (const timer of this.pendingDisposeTimers) {
      clearTimeout(timer);
    }
    this.pendingDisposeTimers.clear();
    for (const old of this.retiringBranches) {
      this.disposeBranch(old);
    }
    this.retiringBranches.clear();
    if (this.activeBranch) {
      this.disposeBranch(this.activeBranch);
      this.activeBranch = null;
    }
    this.processors = [];
    this.byId.clear();
    this.currentStructure = "";
  }
}
