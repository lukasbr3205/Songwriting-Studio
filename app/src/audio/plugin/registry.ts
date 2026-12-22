/**
 * Plugin registry, bounded parameter validation, and inert placeholder processor
 * for unknown/unavailable devices.
 */

import {
  DEVICE_TYPE_ID_RE,
  DuplicatePluginError,
  MAX_UNCOMPENSATED_LATENCY_SAMPLES,
  UnsupportedLatencyError,
  clonePluginInstance,
  type DeviceCategory,
  type DeviceDefinition,
  type DeviceHostContext,
  type DeviceKind,
  type DeviceProcessor,
  type ParameterDescriptor,
  type PluginInstance,
  type PluginParamValue,
} from "./types.ts";

export interface ParamValidationResult {
  readonly params: Record<string, PluginParamValue>;
  readonly issues: string[];
}

function makeInstanceId(typeId: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `dev_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
  }
  const slug = typeId.replace(/[^a-z0-9]/gi, "").slice(-8) || "dev";
  return `dev_${slug}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Validates and normalizes parameter values against a DeviceDefinition's ParameterDescriptors.
 * Strictly rejects non-finite numbers, wrong types, and out-of-range values with clear issues.
 */
export function validateParamsAgainstDefinition(
  def: DeviceDefinition,
  rawParams: Record<string, unknown>,
  fromVersion?: number,
): ParamValidationResult {
  const issues: string[] = [];
  const source: Record<string, unknown> =
    fromVersion !== undefined && fromVersion < def.version && def.migrateState
      ? def.migrateState({ ...rawParams }, fromVersion)
      : rawParams;

  const byId = new Map<string, ParameterDescriptor>();
  for (const desc of def.parameters) byId.set(desc.id, desc);

  const normalized: Record<string, PluginParamValue> = {};
  for (const desc of def.parameters) {
    const raw = source[desc.id];
    if (raw === undefined) {
      normalized[desc.id] = desc.defaultValue;
      continue;
    }
    if (desc.type === "number") {
      if (typeof raw !== "number" || !Number.isFinite(raw)) {
        issues.push(`params.${desc.id}: must be a finite number`);
        normalized[desc.id] = desc.defaultValue;
        continue;
      }
      if (desc.min !== undefined && raw < desc.min) {
        issues.push(`params.${desc.id}: ${raw} is below minimum ${desc.min}`);
        normalized[desc.id] = desc.min;
        continue;
      }
      if (desc.max !== undefined && raw > desc.max) {
        issues.push(`params.${desc.id}: ${raw} exceeds maximum ${desc.max}`);
        normalized[desc.id] = desc.max;
        continue;
      }
      normalized[desc.id] = raw;
    } else if (desc.type === "boolean") {
      if (typeof raw !== "boolean") {
        issues.push(`params.${desc.id}: must be a boolean`);
        normalized[desc.id] = desc.defaultValue;
        continue;
      }
      normalized[desc.id] = raw;
    } else if (desc.type === "enum") {
      const allowed = desc.enumValues?.map((o) => o.value) ?? [];
      if (typeof raw !== "string" || !allowed.includes(raw)) {
        issues.push(`params.${desc.id}: "${String(raw)}" is not a valid option`);
        normalized[desc.id] = desc.defaultValue;
        continue;
      }
      normalized[desc.id] = raw;
    }
  }

  for (const key of Object.keys(source)) {
    if (!byId.has(key)) {
      issues.push(`params.${key}: unknown parameter for "${def.typeId}"`);
    }
  }

  return { params: normalized, issues };
}

/**
 * Inert pass-through processor used whenever a saved project references a device typeId
 * that is unavailable in this build. Audio passes through unchanged at unity gain while
 * all saved metadata, params, and asset references remain intact for round-trip recovery.
 */
export function createPlaceholderProcessor(
  host: DeviceHostContext,
  initial: PluginInstance,
  reason?: string,
): DeviceProcessor {
  const pass = host.context.createGain();
  pass.gain.value = 1;
  let state = clonePluginInstance(initial);
  let disposed = false;
  const unavailableReason =
    reason ?? `Device "${initial.typeId}" is unavailable in this build. Audio passes through unchanged.`;

  return {
    instanceId: state.instanceId,
    typeId: state.typeId,
    input: pass,
    output: pass,
    isPlaceholder: true,
    unavailableReason,
    updateParam(_paramId: string, _value: PluginParamValue): void {
      // Inert placeholder: preserve saved state untouched while unavailable.
    },
    setBypass(bypass: boolean): void {
      state = { ...state, bypass: Boolean(bypass) };
    },
    getState(): PluginInstance {
      return clonePluginInstance(state);
    },
    getLatencySamples(): number {
      return 0;
    },
    getTailSeconds(): number {
      return 0;
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      try {
        pass.disconnect();
      } catch {
        // already disconnected
      }
    },
  };
}

export function assertSupportedLatency(processor: DeviceProcessor): void {
  const latency = processor.getLatencySamples();
  if (!Number.isFinite(latency) || latency < 0 || latency > MAX_UNCOMPENSATED_LATENCY_SAMPLES) {
    throw new UnsupportedLatencyError(processor.typeId, latency);
  }
}

export class PluginRegistry {
  private readonly defs = new Map<string, DeviceDefinition>();

  register(def: DeviceDefinition): void {
    if (!DEVICE_TYPE_ID_RE.test(def.typeId)) {
      throw new Error(
        `Invalid plugin typeId "${def.typeId}": must be at least 3 dot-separated lowercase segments (e.g. "pocket.utility.gain")`,
      );
    }
    if (this.defs.has(def.typeId)) {
      throw new DuplicatePluginError(def.typeId);
    }
    if (!Number.isInteger(def.version) || def.version < 1) {
      throw new Error(`Invalid version ${def.version} for plugin "${def.typeId}"`);
    }
    const seenParams = new Set<string>();
    for (const p of def.parameters) {
      if (seenParams.has(p.id)) {
        throw new Error(`Duplicate parameter id "${p.id}" in plugin "${def.typeId}"`);
      }
      seenParams.add(p.id);
      if (p.type === "number" && p.min !== undefined && p.max !== undefined && p.min > p.max) {
        throw new Error(`Invalid parameter range [${p.min}, ${p.max}] for "${def.typeId}.${p.id}"`);
      }
    }
    this.defs.set(def.typeId, def);
  }

  has(typeId: string): boolean {
    return this.defs.has(typeId);
  }

  get(typeId: string): DeviceDefinition | undefined {
    return this.defs.get(typeId);
  }

  /** Never interpret future or unmigratable state using the current parameter schema. */
  getForState(typeId: string, stateVersion: number): DeviceDefinition | undefined {
    const def = this.defs.get(typeId);
    if (!def || !Number.isInteger(stateVersion) || stateVersion < 1) return undefined;
    if (def.version === stateVersion || (stateVersion < def.version && def.migrateState)) return def;
    return undefined;
  }

  list(): readonly DeviceDefinition[] {
    return [...this.defs.values()];
  }

  listByKind(kind: DeviceKind): readonly DeviceDefinition[] {
    return [...this.defs.values()].filter((d) => d.kind === kind);
  }

  listByCategory(category: DeviceCategory): readonly DeviceDefinition[] {
    return [...this.defs.values()].filter((d) => d.category === category);
  }

  createInstance(
    typeId: string,
    overrides?: {
      instanceId?: string;
      params?: Record<string, PluginParamValue>;
      bypass?: boolean;
      label?: string;
    },
  ): PluginInstance {
    const def = this.defs.get(typeId);
    if (!def) {
      throw new Error(`Cannot create instance of unregistered plugin "${typeId}"`);
    }
    if (def.metadataOnly) throw new Error(`"${typeId}" is metadata only and cannot be inserted`);
    const baseParams: Record<string, PluginParamValue> = def.defaultState
      ? { ...def.defaultState() }
      : Object.fromEntries(def.parameters.map((p) => [p.id, p.defaultValue]));
    const merged = overrides?.params ? { ...baseParams, ...overrides.params } : baseParams;
    const { params, issues } = validateParamsAgainstDefinition(def, merged, def.version);
    if (issues.length > 0) {
      throw new Error(`Invalid parameters for "${typeId}": ${issues.join("; ")}`);
    }
    const inst: PluginInstance = {
      instanceId: overrides?.instanceId ?? makeInstanceId(typeId),
      typeId: def.typeId,
      stateVersion: def.version,
      bypass: Boolean(overrides?.bypass ?? false),
      params,
    };
    if (overrides?.label !== undefined) inst.label = overrides.label;
    return inst;
  }

  createProcessor(host: DeviceHostContext, instance: PluginInstance): DeviceProcessor {
    const def = this.getForState(instance.typeId, instance.stateVersion);
    if (!def) {
      return createPlaceholderProcessor(host, instance, this.has(instance.typeId)
        ? `Unsupported state version ${instance.stateVersion} for "${instance.typeId}".`
        : undefined);
    }
    if (def.metadataOnly || def.kind === "instrument") {
      return createPlaceholderProcessor(host, instance, `"${def.name}" is not an insert effect.`);
    }
    if (host.liveInput && !def.capabilities.liveInputSafe) {
      return createPlaceholderProcessor(host, instance, `"${def.name}" does not support live monitoring.`);
    }
    if (!def.capabilities.syncFastPath || (host.isOffline && !def.capabilities.offlineCapable)) {
      throw new Error(`"${def.name}" cannot run in this audio context.`);
    }
    const { params, issues } = validateParamsAgainstDefinition(def, instance.params, instance.stateVersion);
    if (issues.length) throw new Error(`Invalid parameters for "${def.typeId}": ${issues.join("; ")}`);
    const normalized: PluginInstance = {
      ...clonePluginInstance(instance),
      stateVersion: def.version,
      params,
    };
    const proc = def.createProcessor(host, normalized);
    try {
      assertSupportedLatency(proc);
    } catch (err) {
      proc.dispose();
      throw err;
    }
    return proc;
  }
}

export const defaultPluginRegistry = new PluginRegistry();
