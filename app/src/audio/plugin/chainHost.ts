/**
 * DeviceChainHost: mounts an ordered list of PluginInstance[] between an input
 * AudioNode and output AudioNode inside a single track channel.
 *
 * Key guarantees:
 *  - Empty chain wires input -> output directly (zero extra processing nodes).
 *  - Parameter and bypass edits update existing processors IN PLACE without
 *    rebuilding the chain or touching unrelated channels.
 *  - Structural changes (add / remove / reorder) rebuild only this track's chain.
 *  - Unknown devices mount as inert pass-through placeholders preserving state.
 *  - Enforces the Wave 01 latency guard (refusing silent mix misalignment).
 */

import {
  validateParamsAgainstDefinition,
  defaultPluginRegistry,
  type PluginRegistry,
} from "./registry.ts";
import {
  isOfflineAudioContext,
  type DeviceHostContext,
  type DeviceProcessor,
  type PluginInstance,
  type PluginParamValue,
} from "./types.ts";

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
      !def || def.metadataOnly || def.kind === "instrument" ? i.params : null];
  }));
}

export class DeviceChainHost {
  private readonly ctx: BaseAudioContext;
  private readonly input: AudioNode;
  private readonly output: AudioNode;
  private readonly registry: PluginRegistry;
  private readonly isOffline: boolean;
  private readonly liveInput: boolean;
  private bpm: number;

  private processors: DeviceProcessor[] = [];
  private byId = new Map<string, DeviceProcessor>();
  private currentStructure = "";
  private directWired = false;
  private rebuildCount = 0;
  private disposed = false;

  constructor(
    ctx: BaseAudioContext,
    input: AudioNode,
    output: AudioNode,
    options?: {
      registry?: PluginRegistry;
      liveInput?: boolean;
      bpm?: number;
      initial?: readonly PluginInstance[];
    },
  ) {
    this.ctx = ctx;
    this.input = input;
    this.output = output;
    this.registry = options?.registry ?? defaultPluginRegistry;
    this.liveInput = options?.liveInput === true;
    this.isOffline = isOfflineAudioContext(ctx);
    this.bpm = options?.bpm ?? 120;

    if (options?.initial && options.initial.length > 0) {
      this.mountChain(options.initial, structureSignature(options.initial, this.registry));
    } else {
      this.wireDirect();
    }
  }

  /** Number of times this chain had to tear down & rebuild its AudioNode wiring. */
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

  /**
   * Synchronizes the mounted chain with the saved track.plugins list.
   * When the ordered (instanceId, typeId) sequence is unchanged, updates only
   * parameters and bypass flags in place (0 node rebuilds).
   */
  syncInstances(instances: readonly PluginInstance[] | undefined, bpm?: number): void {
    if (this.disposed) return;
    if (bpm !== undefined && Number.isFinite(bpm) && bpm > 0) this.bpm = bpm;
    const list = instances ?? [];
    const nextSig = structureSignature(list, this.registry);

    if (nextSig === this.currentStructure) {
      for (const inst of list) {
        const proc = this.byId.get(inst.instanceId)!;
        const current = proc.getState();
        if (current.bypass !== inst.bypass) proc.setBypass(inst.bypass);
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

    if (list.length === 0) {
      this.teardownCurrent();
      this.wireDirect();
    } else {
      this.mountChain(list, nextSig);
    }
    this.rebuildCount += 1;
  }

  /** Live in-place parameter update for real-time slider drags (no rebuild, no undo). */
  setLiveParam(instanceId: string, paramId: string, value: PluginParamValue, atTime?: number): boolean {
    if (this.disposed) return false;
    const proc = this.byId.get(instanceId);
    if (!proc || proc.isPlaceholder || (atTime !== undefined && !Number.isFinite(atTime))) return false;
    const def = this.registry.get(proc.typeId);
    if (!def || !def.parameters.some((p) => p.id === paramId)) return false;
    if (validateParamsAgainstDefinition(def, { [paramId]: value }).issues.length) return false;
    proc.updateParam(paramId, value, atTime);
    return true;
  }

  private wireDirect(): void {
    this.input.connect(this.output);
    this.directWired = true;
    this.currentStructure = "";
  }

  private mountChain(instances: readonly PluginInstance[], signature: string): void {
    const host: DeviceHostContext = {
      context: this.ctx,
      sampleRate: this.ctx.sampleRate,
      isOffline: this.isOffline,
      liveInput: this.liveInput,
      bpm: this.bpm,
    };

    const created: DeviceProcessor[] = [];
    try {
      // Prepare the entire replacement before retiring the current working
      // chain. A failed factory, latency guard or connection cannot leave a
      // surprise dry path in parallel with a subsequent successful retry.
      for (const inst of instances) created.push(this.registry.createProcessor(host, inst));
      for (let i = 1; i < created.length; i++) {
        created[i - 1].output.connect(created[i].input);
      }
      created[created.length - 1].output.connect(this.output);
      this.input.connect(created[0].input);
    } catch (err) {
      for (const proc of created) proc.dispose();
      throw err;
    }

    this.teardownCurrent();
    this.processors = created;
    this.byId = new Map(created.map((p) => [p.instanceId, p]));
    this.directWired = false;
    this.currentStructure = signature;
  }

  private teardownCurrent(): void {
    if (this.directWired) {
      try {
        this.input.disconnect(this.output);
      } catch {
        // already disconnected
      }
      this.directWired = false;
    }
    if (this.processors.length > 0) {
      try {
        this.input.disconnect(this.processors[0]!.input);
      } catch {
        // already disconnected
      }
      for (const proc of this.processors) {
        proc.dispose();
      }
      this.processors = [];
      this.byId.clear();
    }
    this.currentStructure = "";
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.teardownCurrent();
  }
}
