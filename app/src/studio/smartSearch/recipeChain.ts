import type { Effects, Track } from "../../storage/project.ts";
import type { PluginInstance, PluginParamValue } from "../../audio/plugin/types.ts";
import {
  defaultPluginRegistry, checkPluginBudget, validateParamsAgainstDefinition,
  type PluginRegistry, type DeviceDefinition,
} from "../../audio/plugin/index.ts";
import { INSTRUMENT_CATALOG } from "../../audio/instrumentBank.ts";
import { listRackPresets, saveRackPreset, MAX_PRESETS, MAX_PRESET_NAME_LENGTH, type RackPreset } from "../pluginPresets.ts";
import type { ToneRecipe } from "./toneRecipes.ts";

export type RecipeInputType = "midi" | "audio" | "drum" | "both";

export interface RecipeDeviceSpec {
  typeId: string;
  label?: string;
  params: Readonly<Record<string, PluginParamValue>>;
  bypass?: boolean;
  /** Optional verified built-in fallback if primary typeId is absent at runtime. */
  fallbackTypeId?: string;
  fallbackParams?: Readonly<Record<string, PluginParamValue>>;
  fallbackReason?: string;
}

export interface RecipeMacroTarget {
  deviceIndex?: number;
  paramId?: string;
  stripKey?: keyof Effects;
  min: number;
  max: number;
  unit: string;
}

export interface RecipeMacroDef {
  id: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  defaultValue: number;
  description: string;
  targets: readonly RecipeMacroTarget[];
}

export interface RecipeAlternative {
  label: string;
  description: string;
  instrument?: string;
  devices?: readonly RecipeDeviceSpec[];
}

export interface Wave11ChainSpec {
  inputType: RecipeInputType;
  /** Explicit attribution/disclaimer so artist-inspired chains are always labeled as interpretations. */
  interpretationLabel: string;
  devices: readonly RecipeDeviceSpec[];
  outputCompensationDb: number;
  listeningNote: string;
  alternative?: RecipeAlternative;
  macros: readonly [RecipeMacroDef, RecipeMacroDef];
}

export interface FormattedParam {
  id: string;
  label: string;
  value: PluginParamValue;
  unit: string;
}

export interface ResolvedDeviceSlot {
  requestedTypeId: string;
  resolvedTypeId: string | null;
  name: string;
  status: "available" | "substituted" | "unavailable";
  substitutionReason?: string;
  params: Record<string, PluginParamValue>;
  formattedParams: readonly FormattedParam[];
  bypass: boolean;
}

export interface ResolvedRecipeChain {
  recipeId: string;
  title: string;
  inputType: RecipeInputType;
  interpretationLabel: string;
  instrument: string;
  instrumentLabel: string;
  instrumentResolved: boolean;
  instrumentSubstitutedFrom?: string;
  fx: Effects;
  devices: readonly ResolvedDeviceSlot[];
  outputCompensationDb: number;
  listeningNote: string;
  alternative?: RecipeAlternative;
  macros: readonly [RecipeMacroDef, RecipeMacroDef];
  macroValues: readonly [number, number];
  hasSubstitutions: boolean;
  hasUnavailable: boolean;
}

export type ApplyMode = "replace" | "append";

export interface TrackApplyPlan {
  mode: ApplyMode;
  compatible: boolean;
  incompatibilityReason?: string;
  budgetOk: boolean;
  budgetReason?: string;
  instrumentChange: string | null;
  stripFxChanges: readonly string[];
  insertDelta: {
    beforeCount: number;
    afterCount: number;
    addedNames: readonly string[];
    skippedUnavailable: readonly string[];
    substitutedNames: readonly string[];
  };
  trackId?: string;
  preservedSummary: string;
  resolved: ResolvedRecipeChain;
}

function usableInsert(def: DeviceDefinition | undefined, liveInput = false): def is DeviceDefinition {
  return !!def && !def.metadataOnly && def.kind !== "instrument" &&
    def.capabilities.syncFastPath && def.capabilities.offlineCapable &&
    (!liveInput || def.capabilities.liveInputSafe);
}

// Keep the authored value at the macro's initial position, even when it is
// not halfway between the two endpoints. Never quantize sub-10 ms timings.
function macroValue(def: RecipeMacroDef, value: number, target: RecipeMacroTarget, base: PluginParamValue | undefined) {
  const nominal = typeof base === "number" ? base : (target.min + target.max) / 2;
  if (value === def.defaultValue) return nominal;
  const lower = value < def.defaultValue;
  const end = lower ? def.min : def.max;
  const fraction = (value - def.defaultValue) / (end - def.defaultValue);
  return Number((nominal + ((lower ? target.min : target.max) - nominal) * fraction).toFixed(6));
}

// An insert owns its effect. Preserve the channel settings for editing, but
// don't drive the legacy DSP a second time or leave it audible on insert bypass.
function avoidDuplicateProcessing(fx: Effects, devices: readonly ResolvedDeviceSlot[]) {
  for (const device of devices) {
    switch (device.resolvedTypeId) {
      case "pocket.dynamics.comp":
      case "pocket.mix.comp": fx.bypassComp = true; break;
      case "pocket.drive.overdrive": fx.drive = 0; break;
      case "pocket.delay.echo":
        fx.delay = 0;
        fx.delayMix = 0;
        break;
      case "pocket.mix.saturator": fx.tape = 0; break;
      case "pocket.mod.chorus": fx.chorus = 0; break;
      case "pocket.mod.phaser": fx.phaser = 0; break;
      case "pocket.space.reverb": fx.reverb = 0; break;
      case "pocket.mix.eq8": fx.bypassEq = true; break;
    }
  }
}

function clamp(v: number, lo: number, hi: number): number {
  if (!Number.isFinite(v)) return lo;
  return Math.max(lo, Math.min(hi, v));
}

function roundParam(v: number): number {
  return Math.round(v * 100) / 100;
}

/**
 * Derive a valid, unit-annotated Wave 11 chain spec for any existing ToneRecipe
 * that does not yet carry an explicit bespoke `chain` definition.
 */
export function buildDefaultChainForRecipe(recipe: ToneRecipe): Wave11ChainSpec {
  const inputType: RecipeInputType =
    recipe.instrument === "audio"
      ? "audio"
      : recipe.instrument === "drums"
        ? "drum"
        : "midi";

  const devices: RecipeDeviceSpec[] = [];
  const compPct = recipe.fx.compression ?? 25;
  if (compPct >= 15) {
    devices.push({
      typeId: "pocket.mix.comp",
      label: "Dynamics Control",
      params: {
        model: recipe.fx.compModel ?? (recipe.domain === "Vocal" ? "opto" : "vca"),
        threshold: roundParam(-12 - compPct * 0.18),
        ratio: roundParam(2.2 + compPct * 0.03),
        attack: recipe.domain === "Vocal" ? 0.015 : 0.012,
        release: 0.16,
        knee: 12,
        makeup: roundParam(Math.min(4, compPct * 0.04)),
      },
    });
  }

  const drivePct = recipe.fx.drive ?? 0;
  if (drivePct >= 15) {
    devices.push({
      typeId: "pocket.drive.overdrive",
      label: "Harmonic Drive",
      params: {
        drive: roundParam(clamp(drivePct, 10, 95)),
        toneHz: 4200,
        mix: 100,
        outputDb: roundParam(clamp(-drivePct * 0.04, -4, 0)),
      },
    });
  }

  const chorusPct = recipe.fx.chorus ?? 0;
  if (chorusPct >= 15) {
    devices.push({
      typeId: "pocket.mod.chorus",
      label: "Stereo Chorus",
      params: {
        rateHz: 0.75,
        depth: roundParam(clamp(chorusPct, 15, 85)),
        mix: roundParam(clamp(chorusPct * 0.7, 15, 65)),
        outputDb: 0,
      },
    });
  }

  const delayMixPct = recipe.fx.delayMix ?? recipe.fx.delay ?? 0;
  if (delayMixPct >= 8) {
    devices.push({
      typeId: "pocket.delay.echo",
      label: "Space Delay",
      params: {
        sync: false,
        timeMs: roundParam(clamp((recipe.fx.delayTime ?? 0.28) * 1000, 60, 900)),
        feedback: roundParam(clamp((recipe.fx.delayFeedback ?? 0.28) * 100, 10, 65)),
        toneHz: 3600,
        mix: roundParam(clamp(delayMixPct, 8, 55)),
        outputDb: 0,
      },
    });
  }

  const reverbPct = recipe.fx.reverb ?? 22;
  devices.push({
    typeId: "pocket.space.reverb",
    label: "Room & Ambience",
    params: {
      decaySec: roundParam(clamp(0.7 + (reverbPct / 100) * 3.6, 0.4, 4.5)),
      preDelayMs: 16,
      dampingHz: 5200,
      mix: roundParam(clamp(reverbPct, 8, 60)),
      outputDb: 0,
    },
  });

  const spaceIdx = devices.length - 1;
  const toneIdx = devices.length > 1 ? 0 : spaceIdx;

  return {
    inputType,
    interpretationLabel:
      recipe.artist === "Pocket Rehearsal"
        ? "Original Pocket Rehearsal recipe"
        : `Original Pocket Rehearsal interpretation inspired by ${recipe.artist}`,
    devices,
    outputCompensationDb: drivePct >= 30 ? -1.5 : 0,
    listeningNote: recipe.whyItSoundsLikeIt,
    macros: [
      {
        id: "character",
        label: "Character",
        unit: "%",
        min: 0,
        max: 100,
        defaultValue: 50,
        description: "Shapes core dynamics/color intensity across the chain.",
        targets: [
          {
            deviceIndex: toneIdx,
            paramId: devices[toneIdx]?.typeId === "pocket.mix.comp" ? "ratio" : "mix",
            min: devices[toneIdx]?.typeId === "pocket.mix.comp" ? 1.5 : 10,
            max: devices[toneIdx]?.typeId === "pocket.mix.comp" ? 6.5 : 70,
            unit: devices[toneIdx]?.typeId === "pocket.mix.comp" ? ":1" : "%",
          },
          { stripKey: "compression", min: 10, max: 65, unit: "%" },
        ],
      },
      {
        id: "space",
        label: "Space",
        unit: "%",
        min: 0,
        max: 100,
        defaultValue: Math.round(clamp(reverbPct, 10, 80)),
        description: "Adjusts ambience and tail depth without muddying the dry signal.",
        targets: [
          { deviceIndex: spaceIdx, paramId: "mix", min: 5, max: 65, unit: "%" },
          { stripKey: "reverb", min: 5, max: 65, unit: "%" },
        ],
      },
    ],
  };
}

export function getRecipeChainSpec(recipe: ToneRecipe): Wave11ChainSpec {
  return recipe.chain ?? buildDefaultChainForRecipe(recipe);
}

/**
 * Runtime capability resolution:
 * - Resolves every requested device against `registry` (never invents missing plugins).
 * - Substitutes with a verified compatible built-in equivalent only when declared and available,
 *   explicitly marking `status: "substituted"` + `substitutionReason`.
 * - Applies both editable macros cleanly and clamps all values to registered parameter bounds.
 */
export function resolveRecipeChain(
  recipe: ToneRecipe,
  opts: {
    registry?: PluginRegistry;
    availableInstruments?: ReadonlySet<string>;
    macroValues?: readonly [number, number];
    liveInput?: boolean;
  } = {},
): ResolvedRecipeChain {
  const registry = opts.registry ?? defaultPluginRegistry;
  const installed = INSTRUMENT_CATALOG.filter((instrument) => opts.availableInstruments?.has(instrument.id) ?? true);
  const spec = getRecipeChainSpec(recipe);

  const m0 = clamp(
    opts.macroValues?.[0] ?? spec.macros[0].defaultValue,
    spec.macros[0].min,
    spec.macros[0].max,
  );
  const m1 = clamp(
    opts.macroValues?.[1] ?? spec.macros[1].defaultValue,
    spec.macros[1].min,
    spec.macros[1].max,
  );
  const macroValues: readonly [number, number] = [m0, m1];

  // Only substitute verified members of the same family. For example, a
  // missing drum kit must never turn into the first available guitar.
  const requested = INSTRUMENT_CATALOG.find((i) => i.id === recipe.instrument);
  const available = installed.find((i) => i.id === recipe.instrument);
  const alternate = installed.find((i) => i.id === spec.alternative?.instrument && i.category === requested?.category);
  const instMeta = available ?? alternate ?? installed.find((i) => i.category === requested?.category);
  const resolvedInstrument = instMeta?.id ?? recipe.instrument;
  const instrumentResolved = recipe.instrument === "audio" || !!instMeta;
  const instrumentSubstitutedFrom = resolvedInstrument !== recipe.instrument ? recipe.instrument : undefined;
  const instrumentLabel = resolvedInstrument === "audio" ? "Audio / Vocal Track" : instMeta?.label ?? resolvedInstrument;

  const fx: Effects = { ...recipe.fx };
  for (const [i, macro] of spec.macros.entries()) {
    for (const target of macro.targets) {
      if (target.stripKey && macroValues[i] !== macro.defaultValue) {
        const key = target.stripKey;
        Object.assign(fx, { [key]: macroValue(macro, macroValues[i], target, recipe.fx[key]) });
      }
    }
  }

  let hasSubstitutions = Boolean(instrumentSubstitutedFrom);
  let hasUnavailable = !instrumentResolved || !spec.devices.length ||
    (spec.outputCompensationDb !== 0 && !usableInsert(registry.get("pocket.utility.gain"), opts.liveInput));

  const devices: ResolvedDeviceSlot[] = spec.devices.map((dev, idx) => {
    const primary = registry.get(dev.typeId);
    let chosenDef = usableInsert(primary, opts.liveInput) &&
      Object.keys(dev.params).every((key) => primary.parameters.some((p) => p.id === key))
      ? primary : undefined;
    let status: "available" | "substituted" | "unavailable" = "available";
    let substitutionReason: string | undefined;
    let rawParams: Record<string, PluginParamValue> = { ...dev.params };

    if (!chosenDef && dev.fallbackTypeId) {
      const fb = registry.get(dev.fallbackTypeId);
      if (usableInsert(fb, opts.liveInput) &&
          Object.keys(dev.fallbackParams ?? {}).every((key) => fb.parameters.some((p) => p.id === key))) {
        chosenDef = fb;
        status = "substituted";
        substitutionReason =
          dev.fallbackReason ??
          `${dev.typeId} is unavailable in this environment; substituted with built-in ${fb.name}.`;
        rawParams = { ...(dev.fallbackParams ?? {}) };
        hasSubstitutions = true;
      }
    }

    if (!chosenDef) {
      status = "unavailable";
      substitutionReason = `${dev.typeId} is not installed or incompatible with this track context.`;
      hasUnavailable = true;
      return {
        requestedTypeId: dev.typeId,
        resolvedTypeId: null,
        name: dev.label ?? dev.typeId,
        status,
        substitutionReason,
        params: rawParams,
        formattedParams: Object.entries(rawParams).map(([id, value]) => ({
          id,
          label: id,
          value,
          unit: "",
        })),
        bypass: Boolean(dev.bypass),
      };
    }

    for (const [i, macro] of spec.macros.entries()) {
      for (const target of macro.targets) {
        if (target.deviceIndex !== idx || !target.paramId) continue;
        const descriptor = chosenDef.parameters.find((p) => p.id === target.paramId);
        // A fallback may use a completely different control or unit.
        if (descriptor?.type !== "number" || descriptor.unit !== target.unit) continue;
        rawParams[descriptor.id] = macroValue(macro, macroValues[i], target, rawParams[descriptor.id] ?? descriptor.defaultValue);
      }
    }
    const { params: mergedParams } = validateParamsAgainstDefinition(chosenDef, rawParams);
    const formattedParams = chosenDef.parameters
      .filter((p) => Object.hasOwn(rawParams, p.id))
      .map((p) => ({
        id: p.id,
        label: p.label,
        value: mergedParams[p.id],
        unit: p.type === "number" ? p.unit : "",
      }));

    return {
      requestedTypeId: dev.typeId,
      resolvedTypeId: chosenDef.typeId,
      name: status === "substituted" ? chosenDef.name : dev.label ?? chosenDef.name,
      status,
      substitutionReason,
      params: mergedParams,
      formattedParams,
      bypass: Boolean(dev.bypass),
    };
  });

  avoidDuplicateProcessing(fx, devices);
  return {
    recipeId: recipe.id,
    title: recipe.title,
    inputType: spec.inputType,
    interpretationLabel: spec.interpretationLabel,
    instrument: resolvedInstrument,
    instrumentLabel,
    instrumentResolved,
    instrumentSubstitutedFrom,
    fx,
    devices,
    outputCompensationDb: spec.outputCompensationDb,
    listeningNote: spec.listeningNote,
    alternative: spec.alternative,
    macros: spec.macros,
    macroValues,
    hasSubstitutions,
    hasUnavailable,
  };
}

export function isTrackCompatibleWithInput(
  inputType: RecipeInputType,
  trackKind: Track["kind"] | undefined,
): { compatible: boolean; reason?: string } {
  if (!trackKind) return { compatible: false, reason: "No track selected." };
  if (inputType === "both") return { compatible: true };
  if (inputType === "audio") {
    return trackKind === "audio"
      ? { compatible: true }
      : {
          compatible: false,
          reason: `This audio/vocal chain requires an audio track (selected track is ${trackKind}). Create a new audio track instead.`,
        };
  }
  if (inputType === "drum") {
    return trackKind === "drum"
      ? { compatible: true }
      : {
          compatible: false,
          reason: `This drum chain targets a drum track (selected track is ${trackKind}). Create a new drum track instead.`,
        };
  }
  // inputType === "midi"
  if (trackKind === "midi" || trackKind === "chord") return { compatible: true };
  return {
    compatible: false,
    reason: `This instrument chain targets a MIDI or chord track (selected track is ${trackKind}). Create a new track instead.`,
  };
}

/**
 * Instantiate resolved devices as fresh PluginInstances with unique IDs.
 * Never build a partial rack, even if the registry changed after resolution.
 */
export function instantiateResolvedDevices(
  resolved: ResolvedRecipeChain,
  registry: PluginRegistry = defaultPluginRegistry,
): PluginInstance[] {
  if (resolved.hasUnavailable || !resolved.instrumentResolved) {
    throw new Error("A required instrument or insert is unavailable. Choose another recipe.");
  }
  const out = resolved.devices.map((slot) => {
    if (!slot.resolvedTypeId || slot.status === "unavailable" || !usableInsert(registry.get(slot.resolvedTypeId))) {
      throw new Error(`${slot.name} is unavailable. Choose another recipe.`);
    }
    return registry.createInstance(slot.resolvedTypeId, { params: slot.params, bypass: slot.bypass });
  });
  if (resolved.outputCompensationDb !== 0) {
    if (!usableInsert(registry.get("pocket.utility.gain"))) throw new Error("Output trim is unavailable.");
    out.push(registry.createInstance("pocket.utility.gain", {
      params: { gainDb: resolved.outputCompensationDb },
    }));
  }
  return out;
}

/**
 * Compute a deterministic, human-readable change plan before touching any track state.
 */
export function buildTrackApplyPlan(
  track: Track | undefined,
  resolved: ResolvedRecipeChain,
  mode: ApplyMode,
  opts: {
    allTracks?: readonly Track[];
    registry?: PluginRegistry;
  } = {},
): TrackApplyPlan {
  const registry = opts.registry ?? defaultPluginRegistry;
  const reason = isTrackCompatibleWithInput(resolved.inputType, track?.kind).reason;
  const availableSlots = resolved.devices.filter((d) => d.status !== "unavailable" && d.resolvedTypeId);
  const needsTrim = resolved.outputCompensationDb !== 0;
  const missing = resolved.hasUnavailable ||
    availableSlots.some((s) => !usableInsert(registry.get(s.resolvedTypeId!))) ||
    (needsTrim && !usableInsert(registry.get("pocket.utility.gain")));
  let incompatibilityReason = reason;
  if (!reason && missing) {
    incompatibilityReason = "A required instrument or device is unavailable. Choose another recipe.";
  } else if (!reason && mode === "replace" && track) {
    if (track.automation?.some((lane) => lane.param.startsWith("plugin:"))) {
      incompatibilityReason = "Replace would remove automated inserts. Append inserts or create a new track.";
    } else if (track.synthPatch || track.samplerPatch || track.wamInstrument) {
      incompatibilityReason = "Replace would remove your instrument patch. Append inserts or create a new track.";
    } else if (track.fx?.cabIrAssetId || track.plugins?.some((p) => p.assets?.length || !registry.getForState(p.typeId, p.stateVersion))) {
      incompatibilityReason = "Replace would discard a linked asset or an unavailable insert. Append inserts or create a new track.";
    }
  }
  const addedNames = availableSlots.map((s) => s.name);
  if (needsTrim) addedNames.push("Output trim");
  const beforeCount = track?.plugins?.length ?? 0;
  const afterCount = mode === "append" ? beforeCount + addedNames.length : addedNames.length;
  // Include the candidate track exactly once, even before a new track is in the project.
  const tracks = (opts.allTracks ?? []).filter((t) => t.id !== track?.id);
  if (track) tracks.push(track);
  const budget = checkPluginBudget(tracks, track?.id ?? "", afterCount - beforeCount);

  let instrumentChange: string | null = null;
  if (
    track &&
    mode === "replace" &&
    resolved.instrument !== "audio" &&
    track.kind !== "audio" &&
    track.instrument !== resolved.instrument
  ) {
    instrumentChange = `${track.instrument ?? "default"} → ${resolved.instrumentLabel}`;
  }

  const stripFxChanges: string[] = [];
  if (track && mode === "replace") {
    const prevFx = track.fx ?? {};
    const keys = Object.keys({ ...prevFx, ...resolved.fx }) as (keyof Effects)[];
    for (const k of keys) {
      const nextVal = resolved.fx[k];
      if (prevFx[k] !== nextVal) {
        stripFxChanges.push(`${k}: ${prevFx[k] ?? "off"} → ${nextVal ?? "default"}`);
      }
    }
  }

  return {
    trackId: track?.id,
    mode,
    compatible: !incompatibilityReason,
    incompatibilityReason,
    budgetOk: budget.ok,
    budgetReason: budget.ok ? undefined : budget.message,
    instrumentChange,
    stripFxChanges,
    insertDelta: {
      beforeCount,
      afterCount,
      addedNames,
      skippedUnavailable: resolved.devices
        .filter((s) => s.status === "unavailable")
        .map((s) => s.name),
      substitutedNames: resolved.devices
        .filter((s) => s.status === "substituted")
        .map((s) => `${s.requestedTypeId} → ${s.name}`),
    },
    preservedSummary:
      mode === "append"
        ? "Preserves clips, recordings, instrument, existing inserts, existing automation, and all other tracks."
        : "Preserves clips, recordings, automation, and all other tracks. One Undo restores prior tone.",
    resolved,
  };
}

/**
 * Mutates a cloned Track atomically inside `editTrack(...)`.
 * Throws if the plan is incompatible or over budget so `replace()` aborts with zero partial writes.
 */
export function applyPlanToTrack(
  track: Track,
  plan: TrackApplyPlan,
  registry: PluginRegistry = defaultPluginRegistry,
): void {
  if (!plan.compatible) {
    throw new Error(plan.incompatibilityReason ?? "Track is incompatible with this recipe.");
  }
  if (!plan.budgetOk) {
    throw new Error(plan.budgetReason ?? "Insert plugin budget exceeded.");
  }

  // Recheck the destination when the caller applies a previously shown plan.
  const current = buildTrackApplyPlan(track, plan.resolved, plan.mode, { registry });
  if (track.id !== plan.trackId || !current.compatible || !current.budgetOk ||
      current.insertDelta.beforeCount !== plan.insertDelta.beforeCount) {
    throw new Error(current.incompatibilityReason ?? current.budgetReason ?? "Track changed. Review the recipe again.");
  }
  const freshInstances = instantiateResolvedDevices(plan.resolved, registry);

  if (plan.mode === "append") {
    const existing = track.plugins ? [...track.plugins] : [];
    track.plugins = [...existing, ...freshInstances];
    return;
  }

  // Replace mode: update instrument (if non-audio track), strip FX, and insert chain.
  if (plan.resolved.instrument !== "audio" && track.kind !== "audio") {
    track.instrument = plan.resolved.instrument;
  }
  track.fx = { ...plan.resolved.fx };
  track.plugins = freshInstances;
}

/**
 * Save a resolved Smart Search chain as a user rack preset without ever overwriting
 * an existing user preset (disambiguates colliding names automatically).
 */
export function saveResolvedChainAsPreset(
  baseName: string,
  resolved: ResolvedRecipeChain,
  storage?: Storage | null,
  registry: PluginRegistry = defaultPluginRegistry,
): RackPreset {
  const cleanBase = (baseName.trim() || resolved.title.trim() || "Smart Search Chain")
    .slice(0, MAX_PRESET_NAME_LENGTH).trimEnd();
  const existing = listRackPresets(storage);
  if (existing.filter((p) => !p.factory).length >= MAX_PRESETS) {
    throw new Error("Rack preset storage is full. Remove an unused preset first.");
  }
  const existingLower = new Set(existing.map((p) => p.name.trim().toLowerCase()));

  let candidate = cleanBase;
  let suffix = 2;
  while (existingLower.has(candidate.toLowerCase())) {
    const ending = ` (${suffix++})`;
    candidate = cleanBase.slice(0, MAX_PRESET_NAME_LENGTH - ending.length).trimEnd() + ending;
  }

  const instances = instantiateResolvedDevices(resolved, registry);
  if (instances.length === 0) {
    throw new Error("No available devices in this chain to save as a preset.");
  }
  return saveRackPreset(candidate, instances, storage);
}
