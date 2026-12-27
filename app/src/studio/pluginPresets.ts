/**
 * Versioned Device-Level & Rack-Level Preset Store (Wave 03).
 *
 * - Persists user-named device presets and full rack chain presets in localStorage
 *   under `ss-plugin-presets-v1` (with injectable Storage for deterministic tests).
 * - Ships factory presets for Warm Overdrive, Studio Delay, Utility Gain, and
 *   noncommuting starter chains (Drive -> Delay vs Delay -> Drive).
 * - Validates JSON import strictly and returns structured, user-friendly errors
 *   without mutating existing presets.
 */

import {
  DELAY_DEVICE_TYPE_ID,
  DRIVE_DEVICE_TYPE_ID,
  GAIN_DEVICE_TYPE_ID,
  defaultPluginRegistry,
  DEVICE_TYPE_ID_RE,
  MAX_PLUGINS_PER_TRACK,
  validateParamsAgainstDefinition,
  type PluginInstance,
  type PluginParamValue,
} from "../audio/plugin/index.ts";

export const PLUGIN_PRESETS_STORAGE_KEY = "ss-plugin-presets-v1";
export const MAX_PRESET_NAME_LENGTH = 64;
export const MAX_PRESETS = 100;

export interface DevicePreset {
  readonly id: string;
  readonly name: string;
  readonly typeId: string;
  readonly stateVersion: number;
  readonly params: Record<string, PluginParamValue>;
  readonly factory?: boolean;
}

export interface RackPresetSlot {
  readonly typeId: string;
  readonly stateVersion: number;
  readonly bypass: boolean;
  readonly params: Record<string, PluginParamValue>;
  readonly label?: string;
}

export interface RackPreset {
  readonly id: string;
  readonly name: string;
  readonly slots: readonly RackPresetSlot[];
  readonly factory?: boolean;
}

export interface PluginPresetStoreData {
  version: 1;
  devicePresets: DevicePreset[];
  rackPresets: RackPreset[];
}

export interface PresetImportResult {
  readonly ok: boolean;
  readonly kind?: "device" | "rack";
  readonly preset?: DevicePreset | RackPreset;
  readonly error?: string;
}

export const FACTORY_DEVICE_PRESETS: readonly DevicePreset[] = [
  {
    id: "factory:gain:unity",
    name: "Unity (0 dB)",
    typeId: GAIN_DEVICE_TYPE_ID,
    stateVersion: 1,
    params: { gainDb: 0 },
    factory: true,
  },
  {
    id: "factory:gain:cut-6",
    name: "Headroom Cut (-6 dB)",
    typeId: GAIN_DEVICE_TYPE_ID,
    stateVersion: 1,
    params: { gainDb: -6 },
    factory: true,
  },
  {
    id: "factory:gain:boost-3",
    name: "Solo Boost (+3 dB)",
    typeId: GAIN_DEVICE_TYPE_ID,
    stateVersion: 1,
    params: { gainDb: 3 },
    factory: true,
  },
  {
    id: "factory:drive:edge",
    name: "Edge of Breakup",
    typeId: DRIVE_DEVICE_TYPE_ID,
    stateVersion: 1,
    params: { inputDb: 2, drive: 38, toneHz: 5200, mix: 100, outputDb: -1 },
    factory: true,
  },
  {
    id: "factory:drive:lead-crunch",
    name: "Lead Crunch",
    typeId: DRIVE_DEVICE_TYPE_ID,
    stateVersion: 1,
    params: { inputDb: 4, drive: 78, toneHz: 3900, mix: 100, outputDb: -2 },
    factory: true,
  },
  {
    id: "factory:drive:parallel-warmth",
    name: "Parallel Warmth",
    typeId: DRIVE_DEVICE_TYPE_ID,
    stateVersion: 1,
    params: { inputDb: 3, drive: 62, toneHz: 3400, mix: 45, outputDb: 0 },
    factory: true,
  },
  {
    id: "factory:delay:slapback",
    name: "Slapback (115 ms)",
    typeId: DELAY_DEVICE_TYPE_ID,
    stateVersion: 1,
    params: { inputDb: 0, timeMs: 115, feedback: 18, toneHz: 4200, mix: 35, outputDb: 0 },
    factory: true,
  },
  {
    id: "factory:delay:dotted-echo",
    name: "Ambient Echo (320 ms)",
    typeId: DELAY_DEVICE_TYPE_ID,
    stateVersion: 1,
    params: { inputDb: 0, timeMs: 320, feedback: 48, toneHz: 3100, mix: 45, outputDb: 0 },
    factory: true,
  },
];

export const FACTORY_RACK_PRESETS: readonly RackPreset[] = [
  {
    id: "factory:rack:fingerstyle-warm",
    name: "Fingerstyle Warm Board",
    factory: true,
    slots: [
      { stateVersion: 1, typeId: "pocket.dynamics.comp", bypass: false, params: { sustain: 38, attackMs: 14, releaseMs: 140, mix: 80, outputDb: 0 } },
      { stateVersion: 1, typeId: "pocket.mod.chorus", bypass: false, params: { rateHz: 0.55, depth: 32, mix: 35, outputDb: 0 } },
      { stateVersion: 1, typeId: "pocket.space.reverb", bypass: false, params: { decaySec: 1.9, preDelayMs: 22, dampingHz: 4200, mix: 26, outputDb: 0 } },
    ],
  },
  {
    id: "factory:rack:ambient-swell",
    name: "Ambient Swell Board",
    factory: true,
    slots: [
      { stateVersion: 1, typeId: "pocket.dynamics.comp", bypass: false, params: { sustain: 55, attackMs: 18, releaseMs: 180, mix: 100, outputDb: 0 } },
      { stateVersion: 1, typeId: "pocket.mod.tremolo", bypass: false, params: { rateHz: 2.2, depth: 40, shape: "sine", outputDb: 0 } },
      { stateVersion: 1, typeId: "pocket.delay.echo", bypass: false, params: { inputDb: 0, sync: true, division: "1/8d", timeMs: 360, feedback: 48, toneHz: 3200, mix: 38, outputDb: 0 } },
      { stateVersion: 1, typeId: "pocket.space.reverb", bypass: false, params: { decaySec: 3.6, preDelayMs: 35, dampingHz: 3400, mix: 45, outputDb: 0 } },
    ],
  },
  {
    id: "factory:rack:drive-into-delay",
    name: "Drive → Delay (Clean Repeats)",
    factory: true,
    slots: [
      {
        typeId: DRIVE_DEVICE_TYPE_ID,
        stateVersion: 1,
        bypass: false,
        params: { inputDb: 3, drive: 72, toneHz: 4200, mix: 100, outputDb: -1.5 },
      },
      {
        typeId: DELAY_DEVICE_TYPE_ID,
        stateVersion: 1,
        bypass: false,
        params: { inputDb: 0, timeMs: 240, feedback: 44, toneHz: 3600, mix: 45, outputDb: 0 },
      },
    ],
  },
  {
    id: "factory:rack:delay-into-drive",
    name: "Delay → Drive (Lo-Fi Wash)",
    factory: true,
    slots: [
      {
        typeId: DELAY_DEVICE_TYPE_ID,
        stateVersion: 1,
        bypass: false,
        params: { inputDb: 0, timeMs: 240, feedback: 44, toneHz: 3600, mix: 45, outputDb: 0 },
      },
      {
        typeId: DRIVE_DEVICE_TYPE_ID,
        stateVersion: 1,
        bypass: false,
        params: { inputDb: 3, drive: 72, toneHz: 4200, mix: 100, outputDb: -1.5 },
      },
    ],
  },
];

function defaultStorage(): Storage | null {
  try {
    return typeof localStorage !== "undefined" ? localStorage : null;
  } catch {
    return null;
  }
}

// Keep the same serialized bounds as the project reader, including unknown devices.
function readPresetState(obj: Record<string, unknown>): Pick<DevicePreset, "typeId" | "stateVersion" | "params"> | null {
  const { typeId, stateVersion = 1, params: raw } = obj;
  if (typeof typeId !== "string" || typeId.length > 128 || !DEVICE_TYPE_ID_RE.test(typeId)) return null;
  if (typeof stateVersion !== "number" || !Number.isInteger(stateVersion) || stateVersion < 1 || stateVersion > 1000) return null;
  if (!raw || typeof raw !== "object" || Array.isArray(raw) || Object.keys(raw).length > 128) return null;
  if (obj.assets !== undefined) return null;
  for (const [key, value] of Object.entries(raw)) {
    if (key.length > 64) return null;
    if (typeof value === "string" ? value.length > 4096 : typeof value !== "boolean" && !Number.isFinite(value)) return null;
  }
  if (new TextEncoder().encode(JSON.stringify(raw)).byteLength > 32 * 1024) return null;
  const params = { ...raw } as Record<string, PluginParamValue>;
  const def = defaultPluginRegistry.getForState(typeId, stateVersion);
  if (!def) return { typeId, stateVersion, params };
  if (def.metadataOnly || def.kind === "instrument") return null;
  try {
    const checked = validateParamsAgainstDefinition(def, params, stateVersion);
    return checked.issues.length ? null : { typeId, stateVersion: def.version, params: checked.params };
  } catch {
    return null;
  }
}

function sanitizeName(name: unknown): string {
  const s = typeof name === "string" ? name.trim().slice(0, MAX_PRESET_NAME_LENGTH) : "";
  return s;
}

function makePresetId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}:${Date.now().toString(36)}-${rand}`;
}

export function loadUserPresets(storage: Storage | null = defaultStorage()): PluginPresetStoreData {
  const empty: PluginPresetStoreData = { version: 1, devicePresets: [], rackPresets: [] };
  if (!storage) return empty;
  try {
    const raw = storage.getItem(PLUGIN_PRESETS_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return empty;
    const obj = parsed as Record<string, unknown>;
    const devicePresets: DevicePreset[] = [];
    if (Array.isArray(obj.devicePresets)) {
      for (const item of obj.devicePresets) {
        const res = validateDevicePresetObject(item);
        if (res.ok && res.preset) devicePresets.push(res.preset as DevicePreset);
      }
    }
    const rackPresets: RackPreset[] = [];
    if (Array.isArray(obj.rackPresets)) {
      for (const item of obj.rackPresets) {
        const res = validateRackPresetObject(item);
        if (res.ok && res.preset) rackPresets.push(res.preset as RackPreset);
      }
    }
    return {
      version: 1,
      devicePresets: devicePresets.slice(0, MAX_PRESETS),
      rackPresets: rackPresets.slice(0, MAX_PRESETS),
    };
  } catch {
    return empty;
  }
}

export function saveUserPresets(
  data: PluginPresetStoreData,
  storage: Storage | null = defaultStorage(),
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(PLUGIN_PRESETS_STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function listDevicePresets(
  typeId: string,
  storage: Storage | null = defaultStorage(),
): DevicePreset[] {
  const user = loadUserPresets(storage).devicePresets.filter(
    (p) => p.typeId === typeId && defaultPluginRegistry.getForState(p.typeId, p.stateVersion),
  );
  const factory = FACTORY_DEVICE_PRESETS.filter((p) => p.typeId === typeId);
  return [...factory, ...user];
}

export function listRackPresets(storage: Storage | null = defaultStorage()): RackPreset[] {
  const user = loadUserPresets(storage).rackPresets;
  return [...FACTORY_RACK_PRESETS, ...user];
}

export function saveDevicePreset(
  name: string,
  instance: PluginInstance,
  storage: Storage | null = defaultStorage(),
): DevicePreset {
  if (instance.assets?.length) throw new Error("Presets cannot include linked assets.");
  const cleanName = sanitizeName(name) || "Untitled Device Preset";
  const store = loadUserPresets(storage);
  const preset: DevicePreset = {
    id: makePresetId("dev"),
    name: cleanName,
    typeId: instance.typeId,
    stateVersion: instance.stateVersion,
    params: { ...instance.params },
  };
  const filtered = store.devicePresets.filter(
    (p) => !(p.typeId === preset.typeId && p.name.toLowerCase() === cleanName.toLowerCase()),
  );
  store.devicePresets = [preset, ...filtered].slice(0, MAX_PRESETS);
  if (!saveUserPresets(store, storage)) throw new Error("Could not save preset to local storage.");
  return preset;
}

export function saveRackPreset(
  name: string,
  instances: readonly PluginInstance[],
  storage: Storage | null = defaultStorage(),
): RackPreset {
  if (instances.some((inst) => inst.assets?.length)) throw new Error("Presets cannot include linked assets.");
  if (!instances.length || instances.length > MAX_PLUGINS_PER_TRACK) throw new Error("Invalid rack size.");
  const cleanName = sanitizeName(name) || "Untitled Rack Chain";
  const store = loadUserPresets(storage);
  const preset: RackPreset = {
    id: makePresetId("rack"),
    name: cleanName,
    slots: instances.map((inst) => ({
      typeId: inst.typeId,
      stateVersion: inst.stateVersion,
      bypass: Boolean(inst.bypass),
      params: { ...inst.params },
      ...(inst.label ? { label: inst.label } : {}),
    })),
  };
  const filtered = store.rackPresets.filter(
    (p) => p.name.toLowerCase() !== cleanName.toLowerCase(),
  );
  store.rackPresets = [preset, ...filtered].slice(0, MAX_PRESETS);
  if (!saveUserPresets(store, storage)) throw new Error("Could not save preset to local storage.");
  return preset;
}

function validateDevicePresetObject(raw: unknown): PresetImportResult {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: "Preset must be a JSON object." };
  }
  const obj = raw as Record<string, unknown>;
  const name = sanitizeName(obj.name);
  if (!name) return { ok: false, error: "Device preset is missing a valid name." };
  const state = readPresetState(obj);
  if (!state) return { ok: false, error: "Device preset has an invalid type, version or parameters." };
  const id = typeof obj.id === "string" && obj.id.trim() ? obj.id.trim() : makePresetId("dev");
  return {
    ok: true,
    kind: "device",
    preset: { id, name, ...state },
  };
}

function validateRackPresetObject(raw: unknown): PresetImportResult {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: "Rack preset must be a JSON object." };
  }
  const obj = raw as Record<string, unknown>;
  const name = sanitizeName(obj.name);
  if (!name) return { ok: false, error: "Rack preset is missing a valid name." };
  if (!Array.isArray(obj.slots) || obj.slots.length === 0) {
    return { ok: false, error: "Rack preset must include at least one device slot." };
  }
  if (obj.slots.length > MAX_PLUGINS_PER_TRACK) {
    return { ok: false, error: `Rack preset exceeds the maximum supported chain size (${MAX_PLUGINS_PER_TRACK}).` };
  }
  const slots: RackPresetSlot[] = [];
  for (let i = 0; i < obj.slots.length; i++) {
    const s = obj.slots[i];
    if (!s || typeof s !== "object" || Array.isArray(s)) {
      return { ok: false, error: `Rack preset slot #${i + 1} is malformed.` };
    }
    const so = s as Record<string, unknown>;
    const state = readPresetState(so);
    if (!state || (so.bypass !== undefined && typeof so.bypass !== "boolean") ||
        (so.label !== undefined && (typeof so.label !== "string" || so.label.length > 80))) {
      return { ok: false, error: `Rack preset slot #${i + 1} has invalid device settings.` };
    }
    slots.push({
      ...state,
      bypass: so.bypass === true,
      ...(typeof so.label === "string" && so.label ? { label: so.label } : {}),
    });
  }
  const id = typeof obj.id === "string" && obj.id.trim() ? obj.id.trim() : makePresetId("rack");
  return {
    ok: true,
    kind: "rack",
    preset: { id, name, slots },
  };
}

/**
 * Parses and validates a JSON preset payload (either a DevicePreset or RackPreset)
 * and persists it into the user preset store on success.
 */
export function importPresetJson(
  jsonText: string,
  storage: Storage | null = defaultStorage(),
): PresetImportResult {
  if (typeof jsonText !== "string" || !jsonText.trim()) {
    return { ok: false, error: "Preset JSON is empty." };
  }
  if (jsonText.length > 512 * 1024) return { ok: false, error: "Preset exceeds the import size limit." };
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: "Invalid JSON syntax. Check brackets and quotes and try again." };
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { ok: false, error: "Preset payload must be a JSON object." };
  }
  const obj = parsed as Record<string, unknown>;
  const isRack = Object.hasOwn(obj, "slots");
  obj.id = makePresetId(isRack ? "rack" : "dev");
  const res = isRack ? validateRackPresetObject(obj) : validateDevicePresetObject(obj);
  if (!res.ok || !res.preset) return res;

  const store = loadUserPresets(storage);
  if (res.kind === "rack") {
    const rp = res.preset as RackPreset;
    store.rackPresets = [rp, ...store.rackPresets.filter((p) => p.id !== rp.id)].slice(0, MAX_PRESETS);
  } else {
    const dp = res.preset as DevicePreset;
    store.devicePresets = [dp, ...store.devicePresets.filter((p) => p.id !== dp.id)].slice(0, MAX_PRESETS);
  }
  if (!saveUserPresets(store, storage)) return { ok: false, error: "Could not save preset to local storage." };
  return res;
}

export function instantiateRackPreset(preset: RackPreset): PluginInstance[] {
  const result = validateRackPresetObject(preset);
  if (!result.ok || !result.preset) throw new Error(result.error ?? "Invalid rack preset.");
  return (result.preset as RackPreset).slots.map((slot) => ({
    ...slot,
    instanceId: crypto.randomUUID(),
  }));
}
