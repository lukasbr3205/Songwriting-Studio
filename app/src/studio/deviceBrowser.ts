// Unified, registry-backed Device Browser catalog, filter engine, compatibility rules,
// and versioned local persistence for Pocket Rehearsal (Plugin Wave 02).

import { INSTRUMENT_CATALOG, type InstrumentMeta } from "../audio/instrumentBank.ts";
import { defaultPluginRegistry, LEGACY_CHANNEL_STRIP_TYPE_ID } from "../audio/plugin/index.ts";
import type { DeviceDefinition, PluginRegistry } from "../audio/plugin/index.ts";
import type { Effects } from "../storage/project.ts";
import { FX_PRESET_OPTIONS, FX_PRESET_VALUES, type FxPresetKey } from "./pluginRack.ts";
import { TONE_RECIPES, type ToneRecipe } from "./smartSearch/toneRecipes.ts";
import { SOUND_STYLE_FILTERS, type AuditionPhrase, type SoundBrowserAbState, type SoundTargetTrackKind } from "./soundBrowser.ts";

export type DeviceEntryKind = "instrument" | "effect" | "preset";
export type DevicePresetKind = "tone-recipe" | "fx-preset";
export type DeviceSource = "built-in" | "plugin" | "preset";
export type DeviceAvailability = "installed" | "unavailable";
export type DeviceEffectPreviewMode = "dry-wet" | "wet" | "dry";

export interface DeviceBrowserEntry {
  readonly id: string;
  readonly kind: DeviceEntryKind;
  readonly presetKind?: DevicePresetKind;
  readonly label: string;
  readonly family: string;
  readonly manufacturer: string;
  readonly source: DeviceSource;
  readonly availability: DeviceAvailability;
  readonly unavailableReason?: string;
  readonly description: string;
  readonly tags: readonly string[];
  readonly aliases: readonly string[];
  readonly compatibleTrackKinds: readonly SoundTargetTrackKind[];
  readonly isDrum?: boolean;
  readonly gmProgram?: number;
  readonly pluginTypeId?: string;
  readonly recipeId?: string;
  readonly fxPresetKey?: FxPresetKey;
  readonly targetInstrumentId?: string;
  readonly fx?: Effects;
  readonly searchHaystack: string;
  readonly normalizedLabel: string;
}

export interface DeviceCatalogStats {
  /** Base installed devices only (instruments + real audio effects). Never inflated by aliases or presets. */
  readonly totalDevices: number;
  readonly instrumentCount: number;
  readonly effectCount: number;
  readonly presetCount: number;
  readonly families: readonly string[];
  readonly manufacturers: readonly string[];
}

export interface DeviceBrowserState {
  kind: "all" | DeviceEntryKind;
  category: string;
  query: string;
  styleTag: string;
  manufacturer: string;
  source: "all" | DeviceSource;
  availability: "all" | "installed" | "compatible";
  favoritesOnly: boolean;
  recentsOnly: boolean;
  favorites: readonly string[];
  recentIds: readonly string[];
  auditionPhrase: AuditionPhrase;
  effectPreviewMode: DeviceEffectPreviewMode;
  selectedId: string | null;
  playingId: string | null;
  playingPhase: "idle" | "playing" | "dry" | "wet";
  targetTrackId: string | null;
  abCompare: SoundBrowserAbState | null;
}

export interface DeviceCompatibilityResult {
  readonly compatible: boolean;
  readonly primaryAction: "replace" | "add-effect" | "apply-preset" | "unavailable";
  readonly primaryLabel: string;
  readonly canAddNewTrack: boolean;
  readonly newTrackLabel: string;
  readonly reason: string | null;
  readonly compatibleInputsLabel: string;
}

export interface DeviceBrowserPrefs {
  readonly version: 2;
  readonly favorites: readonly string[];
  readonly recentIds: readonly string[];
}

export const DEVICE_BROWSER_PREFS_KEY = "ss-device-browser-prefs-v2";
export const LEGACY_SOUND_PREFS_KEY = "ss-sound-prefs-v1";
export const MAX_RECENT_DEVICES = 16;

const TRACK_KIND_DISPLAY: Record<SoundTargetTrackKind, string> = {
  midi: "MIDI",
  chord: "Chords",
  drum: "Drums",
  audio: "Audio",
};

const ALL_TRACK_KINDS: readonly SoundTargetTrackKind[] = ["midi", "chord", "drum", "audio"];
const MELODIC_TRACK_KINDS: readonly SoundTargetTrackKind[] = ["midi", "chord"];
const DRUM_TRACK_KINDS: readonly SoundTargetTrackKind[] = ["drum"];
const AUDIO_TRACK_KINDS: readonly SoundTargetTrackKind[] = ["audio"];

const INSTRUMENT_ALIASES: Readonly<Record<string, readonly string[]>> = {
  guitar: ["guitar-steel", "acoustic guitar", "clean fingerstyle", "folk fingerstyle", "steel string"],
  "guitar-nylon": ["clean fingerstyle", "classical guitar", "warm fingerstyle", "spanish guitar"],
  "guitar-parlor": ["clean fingerstyle", "intimate acoustic", "singer songwriter"],
  "guitar-clean": ["clean electric", "clean fingerstyle", "sparkle clean"],
  "guitar-strat-neck": ["clean electric", "blues neck pickup", "glassy clean"],
  "piano-felt": ["soft piano", "felt piano", "intimate piano", "quiet piano"],
  epiano: ["soft electric piano", "rhodes", "warm electric piano", "tine piano"],
  "epiano-suitcase": ["soft electric piano", "warm rhodes", "soul electric piano", "mellow keys"],
  wurlitzer: ["soft electric piano", "wurli", "reed electric piano", "warm keys"],
  bass: ["warm bass", "finger bass", "round bass", "electric bass"],
  "bass-pbass": ["warm bass", "vintage p-bass", "motown bass", "precision bass"],
  "bass-upright": ["warm bass", "acoustic upright", "jazz upright bass", "woody bass"],
  "bass-acoustic": ["warm bass", "acoustic bass", "unplugged bass"],
  drums: ["drum kit", "acoustic drums", "kit", "percussion"],
};

const PLUGIN_ALIASES: Readonly<Record<string, readonly string[]>> = {
  "pocket.utility.gain": [
    "utility gain",
    "gain",
    "trim",
    "level",
    "volume",
    "attenuator",
    "boost",
    "clean gain",
    "db trim",
  ],
  "pocket.mix.eq8": ["parametric eq", "8 band eq", "equalizer", "eq8", "analyzer", "spectrum", "filter", "notch", "shelf"],
  "pocket.mix.geq": ["graphic eq", "10 band eq", "octave eq", "geq", "equalizer", "tone shaping"],
  "pocket.mix.comp": ["compressor", "vca", "opto", "fet", "dynamics", "glue", "sidechain", "parallel compression"],
  "pocket.mix.multiband": ["multiband compressor", "3 band", "crossover", "dynamics", "bass control", "de-mud"],
  "pocket.mix.deesser": ["de-esser", "deesser", "sibilance", "vocal", "harshness", "ess", "audition"],
  "pocket.mix.transient": ["transient shaper", "attack", "sustain", "punch", "drums", "snap"],
  "pocket.mix.limiter": ["limiter", "brickwall", "ceiling", "mastering", "loudness", "sample peak"],
  "pocket.mix.saturator": ["saturator", "tape", "tube", "console", "warmth", "harmonics", "auto gain"],
  "pocket.mix.stereo": ["stereo utility", "width", "mid side", "mono check", "phase", "balance"],
};

const FX_PRESET_DESCRIPTIONS: Readonly<Record<FxPresetKey, { desc: string; aliases: readonly string[]; tags: readonly string[] }>> = {
  flat: {
    desc: "Neutral channel strip with all EQ, compression, and space controls reset to zero.",
    aliases: ["reset fx", "dry channel", "bypass strip", "neutral"],
    tags: ["neutral", "clean", "reset"],
  },
  "clean-guitar": {
    desc: "Light low-cut, gentle compression, subtle chorus and short room reverb for crisp guitar parts.",
    aliases: ["room reverb", "clean fingerstyle", "clean guitar fx", "studio room"],
    tags: ["clean", "guitar", "room", "reverb"],
  },
  "warm-tube": {
    desc: "Warm tube saturation with rounded low-mid body and a compact room ambience.",
    aliases: ["warm tube", "overdrive", "room reverb", "analog warmth"],
    tags: ["warm", "tube", "drive", "room"],
  },
  "indie-chorus": {
    desc: "Lush stereo chorus, gentle delay and bright room reverb for jangly indie chords.",
    aliases: ["indie chorus", "room reverb", "shimmer chorus", "dreamy guitar"],
    tags: ["chorus", "indie", "delay", "reverb"],
  },
  "ambient-wash": {
    desc: "Spacious room reverb and tempo delay wash for atmospheric chords, pads and swells.",
    aliases: ["room reverb", "hall reverb", "ambient reverb", "space wash", "reverb"],
    tags: ["reverb", "room", "ambient", "delay"],
  },
  "vocal-strip": {
    desc: "High-pass cleanup, presence lift, smooth vocal compression and subtle room reverb.",
    aliases: ["vocal strip", "room reverb", "singer chain", "voice channel"],
    tags: ["vocal", "compression", "room", "reverb"],
  },
  "punchy-kit": {
    desc: "Tight drum bus punch with controlled low-end, snap, and compact room reverb.",
    aliases: ["punchy drums", "drum bus", "room reverb", "kit punch"],
    tags: ["drums", "punchy", "compression", "room"],
  },
  "lofi-tape": {
    desc: "Rolled-off highs, warm tape saturation and cozy room reverb for lo-fi sketches.",
    aliases: ["lofi tape", "warm tape", "vintage lofi", "room reverb"],
    tags: ["lofi", "warm", "tape", "reverb"],
  },
};

/** Common musician search phrase expansions mapped to extra matching terms. */
const MUSICIAN_PHRASE_EXPANSIONS: readonly { phrase: string; tokens: readonly string[] }[] = [
  { phrase: "clean fingerstyle", tokens: ["clean", "fingerstyle", "acoustic", "nylon", "parlor"] },
  { phrase: "soft electric piano", tokens: ["epiano", "suitcase", "wurlitzer", "electric", "piano", "warm"] },
  { phrase: "room reverb", tokens: ["room", "reverb", "ambient", "space", "clean-guitar", "vocal-strip"] },
  { phrase: "warm bass", tokens: ["bass", "warm", "pbass", "upright", "acoustic", "finger"] },
];

function buildHaystack(parts: readonly (string | undefined)[]): string {
  return parts
    .filter((p): p is string => Boolean(p && p.trim().length > 0))
    .join(" ")
    .toLowerCase();
}

function instrumentToEntry(meta: InstrumentMeta): DeviceBrowserEntry {
  const aliases = INSTRUMENT_ALIASES[meta.id] ?? [];
  const tags = meta.tags ?? [];
  const compatibleTrackKinds = meta.isDrum ? DRUM_TRACK_KINDS : MELODIC_TRACK_KINDS;
  return {
    id: meta.id,
    kind: "instrument",
    label: meta.label,
    family: meta.category,
    manufacturer: "Pocket Rehearsal",
    source: "built-in",
    availability: "installed",
    description: meta.description,
    tags,
    aliases,
    compatibleTrackKinds,
    isDrum: Boolean(meta.isDrum),
    gmProgram: meta.gmProgram,
    targetInstrumentId: meta.id,
    normalizedLabel: meta.label.toLowerCase(),
    searchHaystack: buildHaystack([
      meta.id,
      meta.label,
      meta.category,
      "instrument",
      "pocket rehearsal",
      "built-in",
      meta.description,
      `gm ${meta.gmProgram}`,
      ...tags,
      ...aliases,
    ]),
  };
}

const PLUGIN_DESCRIPTIONS: Readonly<Record<string, string>> = {
  "pocket.utility.gain": "Clean linear gain trim (-36 to +12 dB) with smooth real-time control, unity bypass, and zero latency.",
};

function pluginToEntry(def: DeviceDefinition): DeviceBrowserEntry {
  const aliases = PLUGIN_ALIASES[def.typeId] ?? [];
  const family = def.category === "utility"
    ? "Utility"
    : def.category.charAt(0).toUpperCase() + def.category.slice(1);
  const paramSummary = def.parameters.map((p) => `${p.label} ${p.unit}`).join(" ");
  const description = PLUGIN_DESCRIPTIONS[def.typeId]
    ?? `${def.vendor} ${family.toLowerCase()} ${def.kind} (${def.channelLayouts.join("/")}) with ${def.parameters.length} parameter${def.parameters.length === 1 ? "" : "s"}.`;
  return {
    id: def.typeId,
    kind: "effect",
    label: def.name,
    family,
    manufacturer: def.vendor,
    source: "built-in",
    availability: "installed",
    description,
    tags: [def.kind, def.category, ...def.channelLayouts],
    aliases,
    compatibleTrackKinds: ALL_TRACK_KINDS,
    pluginTypeId: def.typeId,
    normalizedLabel: def.name.toLowerCase(),
    searchHaystack: buildHaystack([
      def.typeId,
      def.name,
      family,
      def.kind,
      def.category,
      "audio effect",
      "effect",
      "plugin",
      "insert",
      def.vendor,
      "built-in",
      description,
      paramSummary,
      ...aliases,
    ]),
  };
}

function fxPresetToEntry(key: FxPresetKey, label: string): DeviceBrowserEntry {
  const info = FX_PRESET_DESCRIPTIONS[key];
  const vals = FX_PRESET_VALUES[key];
  const fx: Effects = {
    hpf: vals.hpf,
    low: vals.low,
    mid: vals.mid,
    high: vals.high,
    drive: vals.drive,
    compression: vals.compression,
    chorus: vals.chorus,
    delay: vals.delay,
    reverb: vals.reverb,
  };
  return {
    id: `fx-preset:${key}`,
    kind: "preset",
    presetKind: "fx-preset",
    label,
    family: "Channel FX",
    manufacturer: "Pocket Rehearsal",
    source: "preset",
    availability: "installed",
    description: info.desc,
    tags: info.tags,
    aliases: info.aliases,
    compatibleTrackKinds: ALL_TRACK_KINDS,
    fxPresetKey: key,
    fx,
    normalizedLabel: label.toLowerCase(),
    searchHaystack: buildHaystack([
      `fx-preset:${key}`,
      key,
      label,
      "channel fx",
      "fx preset",
      "preset",
      "audio effect",
      "pocket rehearsal",
      info.desc,
      ...info.tags,
      ...info.aliases,
    ]),
  };
}

function toneRecipeToEntry(recipe: ToneRecipe): DeviceBrowserEntry {
  const isAudio = recipe.instrument === "audio";
  const isDrum = recipe.instrument === "drums";
  const compatibleTrackKinds = isAudio
    ? AUDIO_TRACK_KINDS
    : isDrum
      ? DRUM_TRACK_KINDS
      : MELODIC_TRACK_KINDS;
  const aliases: string[] = [recipe.artist, recipe.songOrStyle];
  if (recipe.fx.reverb && recipe.fx.reverb >= 25) aliases.push("room reverb", "reverb");
  if (recipe.domain === "Bass") aliases.push("warm bass");
  if (recipe.domain === "Keys & Piano" && recipe.instrument.includes("epiano")) {
    aliases.push("soft electric piano");
  }
  if (recipe.domain === "Guitar" && (recipe.tags.includes("fingerstyle") || recipe.tags.includes("clean"))) {
    aliases.push("clean fingerstyle");
  }
  return {
    id: `recipe:${recipe.id}`,
    kind: "preset",
    presetKind: "tone-recipe",
    label: recipe.title,
    family: "Tone Recipes",
    manufacturer: "Pocket Rehearsal",
    source: "preset",
    availability: "installed",
    description: `${recipe.artist} (${recipe.songOrStyle}) — ${recipe.whyItSoundsLikeIt}`,
    tags: recipe.tags.slice(0, 5),
    aliases,
    compatibleTrackKinds,
    isDrum,
    recipeId: recipe.id,
    targetInstrumentId: recipe.instrument,
    fx: recipe.fx,
    normalizedLabel: recipe.title.toLowerCase(),
    searchHaystack: buildHaystack([
      `recipe:${recipe.id}`,
      recipe.id,
      recipe.title,
      recipe.artist,
      recipe.songOrStyle,
      recipe.domain,
      recipe.whyItSoundsLikeIt,
      recipe.playingTip,
      recipe.instrument,
      "tone recipe",
      "preset",
      "rig",
      "pocket rehearsal",
      ...recipe.tags,
      ...aliases,
    ]),
  };
}

/**
 * Build the unified, registry-backed device collection from real installed instruments,
 * real registered audio effect processors (excluding metadata-only legacy bridges),
 * and compatible channel FX & tone recipe presets.
 */
export function buildDeviceCatalog(registry: PluginRegistry = defaultPluginRegistry): {
  readonly entries: readonly DeviceBrowserEntry[];
  readonly stats: DeviceCatalogStats;
} {
  const instruments = INSTRUMENT_CATALOG.map(instrumentToEntry);
  const effects = registry
    .list()
    .filter((def) => !def.metadataOnly && def.kind !== "instrument" && def.typeId !== LEGACY_CHANNEL_STRIP_TYPE_ID)
    .map(pluginToEntry);
  const fxPresets = FX_PRESET_OPTIONS.map((opt) => fxPresetToEntry(opt.key, opt.label));
  const tonePresets = TONE_RECIPES.map(toneRecipeToEntry);

  const entries: DeviceBrowserEntry[] = [
    ...instruments,
    ...effects,
    ...fxPresets,
    ...tonePresets,
  ];

  const familySet = new Set<string>();
  const mfgSet = new Set<string>();
  for (const e of entries) {
    familySet.add(e.family);
    mfgSet.add(e.manufacturer);
  }

  return {
    entries,
    stats: {
      totalDevices: instruments.length + effects.length,
      instrumentCount: instruments.length,
      effectCount: effects.length,
      presetCount: fxPresets.length + tonePresets.length,
      families: ["All", ...familySet],
      manufacturers: ["all", ...mfgSet],
    },
  };
}

export function createInitialDeviceBrowserState(prefs?: Partial<DeviceBrowserPrefs>): DeviceBrowserState {
  return {
    kind: "all",
    category: "All",
    query: "",
    styleTag: "all",
    manufacturer: "all",
    source: "all",
    availability: "all",
    favoritesOnly: false,
    recentsOnly: false,
    favorites: prefs?.favorites ?? [],
    recentIds: prefs?.recentIds ?? [],
    auditionPhrase: "arpeggio",
    effectPreviewMode: "dry-wet",
    selectedId: null,
    playingId: null,
    playingPhase: "idle",
    targetTrackId: null,
    abCompare: null,
  };
}

export function resetDeviceBrowserFilters(state: DeviceBrowserState): DeviceBrowserState {
  return {
    ...state,
    kind: "all",
    category: "All",
    query: "",
    styleTag: "all",
    manufacturer: "all",
    source: "all",
    availability: "all",
    favoritesOnly: false,
    recentsOnly: false,
  };
}

export function hasActiveDeviceFilters(state: Pick<
  DeviceBrowserState,
  "kind" | "category" | "query" | "styleTag" | "manufacturer" | "source" | "availability" | "favoritesOnly" | "recentsOnly"
>): boolean {
  return (
    state.kind !== "all" ||
    state.category.trim().toLowerCase() !== "all" ||
    state.query.trim().length > 0 ||
    (state.styleTag && state.styleTag !== "all") ||
    (state.manufacturer && state.manufacturer !== "all") ||
    state.source !== "all" ||
    state.availability !== "all" ||
    state.favoritesOnly ||
    state.recentsOnly
  );
}

export function evaluateDeviceCompatibility(
  entry: Pick<DeviceBrowserEntry, "kind" | "presetKind" | "availability" | "unavailableReason" | "compatibleTrackKinds" | "isDrum">,
  trackKind?: SoundTargetTrackKind | null,
  trackName?: string,
): DeviceCompatibilityResult {
  const compatibleInputsLabel = entry.compatibleTrackKinds
    .map((k) => TRACK_KIND_DISPLAY[k])
    .join(" · ");

  if (entry.availability !== "installed") {
    return {
      compatible: false,
      primaryAction: "unavailable",
      primaryLabel: "Unavailable",
      canAddNewTrack: false,
      newTrackLabel: "Unavailable",
      reason: entry.unavailableReason ?? "This device is not installed in the browser host yet.",
      compatibleInputsLabel,
    };
  }

  const trimmedTrack = trackName?.trim() || "";
  const shortTrack = trimmedTrack.length > 18 ? `${trimmedTrack.slice(0, 17)}…` : trimmedTrack;
  const targetLabel = shortTrack || "track";

  if (entry.kind === "effect") {
    if (!trackKind) {
      return {
        compatible: false,
        primaryAction: "add-effect",
        primaryLabel: "Add FX",
        canAddNewTrack: false,
        newTrackLabel: "Track required",
        reason: "Select a track first to insert this audio effect into its FX chain.",
        compatibleInputsLabel,
      };
    }
    return {
      compatible: true,
      primaryAction: "add-effect",
      primaryLabel: `Add FX to ${targetLabel}`,
      canAddNewTrack: false,
      newTrackLabel: "Inserts on track",
      reason: null,
      compatibleInputsLabel,
    };
  }

  if (entry.kind === "preset" && entry.presetKind === "fx-preset") {
    if (!trackKind) {
      return {
        compatible: false,
        primaryAction: "apply-preset",
        primaryLabel: "Apply FX Preset",
        canAddNewTrack: false,
        newTrackLabel: "Track required",
        reason: "Select a track first to apply this channel FX preset.",
        compatibleInputsLabel,
      };
    }
    return {
      compatible: true,
      primaryAction: "apply-preset",
      primaryLabel: `Apply Preset to ${targetLabel}`,
      canAddNewTrack: false,
      newTrackLabel: "Applies to track",
      reason: null,
      compatibleInputsLabel,
    };
  }

  // Instrument or Tone Recipe preset
  const isCompatible = Boolean(trackKind && entry.compatibleTrackKinds.includes(trackKind));
  const actionVerb = entry.kind === "preset" ? "Apply Rig" : "Replace";
  const newTrackLabel = entry.isDrum
    ? "+ New Drum track"
    : entry.compatibleTrackKinds.includes("audio")
      ? "+ New Audio track"
      : "+ New track";

  if (!trackKind) {
    return {
      compatible: false,
      primaryAction: entry.kind === "preset" ? "apply-preset" : "replace",
      primaryLabel: `${actionVerb} (no track)`,
      canAddNewTrack: true,
      newTrackLabel,
      reason: "No track selected — create a new track or pick a destination track.",
      compatibleInputsLabel,
    };
  }

  if (!isCompatible) {
    let reason: string;
    if (trackKind === "audio") {
      reason = `${trimmedTrack || "This track"} is an Audio track (recorded clips) and cannot be replaced by an instrument — use ${newTrackLabel}.`;
    } else if (trackKind === "drum") {
      reason = `${trimmedTrack || "This track"} is a Drum track and only accepts drum kits — use ${newTrackLabel}.`;
    } else if (entry.isDrum) {
      reason = `Drum kits require a Drum track (${trimmedTrack || "selected track"} is ${TRACK_KIND_DISPLAY[trackKind]}) — use ${newTrackLabel}.`;
    } else {
      reason = `Incompatible with ${TRACK_KIND_DISPLAY[trackKind]} track — compatible with ${compatibleInputsLabel}.`;
    }
    return {
      compatible: false,
      primaryAction: entry.kind === "preset" ? "apply-preset" : "replace",
      primaryLabel: `${actionVerb} (incompatible)`,
      canAddNewTrack: true,
      newTrackLabel,
      reason,
      compatibleInputsLabel,
    };
  }

  return {
    compatible: true,
    primaryAction: entry.kind === "preset" ? "apply-preset" : "replace",
    primaryLabel: `${actionVerb} on ${targetLabel}`,
    canAddNewTrack: true,
    newTrackLabel,
    reason: null,
    compatibleInputsLabel,
  };
}

function scoreEntryForQuery(
  entry: DeviceBrowserEntry,
  normalizedQuery: string,
  tokens: readonly string[],
): number {
  let score = 0;
  if (entry.normalizedLabel === normalizedQuery) score += 120;
  else if (entry.normalizedLabel.startsWith(normalizedQuery)) score += 80;
  else if (entry.normalizedLabel.includes(normalizedQuery)) score += 50;

  if (entry.id.toLowerCase() === normalizedQuery) score += 100;

  for (const tok of tokens) {
    if (entry.normalizedLabel.includes(tok)) score += 18;
    else if (entry.aliases.some((a) => a.toLowerCase().includes(tok))) score += 12;
  }

  // Prefer base devices (instruments & real effects) over presets on equal text score
  if (entry.kind === "instrument") score += 10;
  else if (entry.kind === "effect") score += 12;

  return score;
}

export function filterDeviceEntries(
  entries: readonly DeviceBrowserEntry[],
  state: Pick<
    DeviceBrowserState,
    | "kind"
    | "category"
    | "query"
    | "styleTag"
    | "manufacturer"
    | "source"
    | "availability"
    | "favoritesOnly"
    | "recentsOnly"
    | "favorites"
    | "recentIds"
  >,
  activeTrackKind?: SoundTargetTrackKind | null,
): DeviceBrowserEntry[] {
  const activeCat = state.category.trim().toLowerCase() || "all";
  const favSet = state.favoritesOnly ? new Set(state.favorites) : null;
  const recentOrder = state.recentsOnly
    ? new Map(state.recentIds.map((id, idx) => [id, idx]))
    : null;
  const filterByCategory = activeCat !== "all" && !favSet && !recentOrder;
  const styleDef = state.styleTag && state.styleTag !== "all"
    ? SOUND_STYLE_FILTERS.find((s) => s.id === state.styleTag)
    : undefined;
  const normalizedQuery = state.query.trim().toLowerCase();
  const tokens = normalizedQuery
    .split(/\s+/)
    .filter((t) => t.length > 0);

  // Check if query matches a known musician phrase expansion
  const phraseMatch = normalizedQuery.length > 0
    ? MUSICIAN_PHRASE_EXPANSIONS.find(
        (p) => normalizedQuery.includes(p.phrase) || p.phrase.includes(normalizedQuery) && tokens.length >= 2,
      )
    : undefined;

  const matched: DeviceBrowserEntry[] = [];
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    if (state.kind !== "all" && entry.kind !== state.kind) continue;
    if (favSet && !favSet.has(entry.id)) continue;
    if (recentOrder && !recentOrder.has(entry.id)) continue;
    if (filterByCategory && entry.family.toLowerCase() !== activeCat) continue;
    if (state.manufacturer !== "all" && entry.manufacturer !== state.manufacturer) continue;
    if (state.source !== "all" && entry.source !== state.source) continue;
    if (state.availability === "installed" && entry.availability !== "installed") continue;
    if (state.availability === "compatible") {
      if (entry.availability !== "installed") continue;
      if (activeTrackKind && !entry.compatibleTrackKinds.includes(activeTrackKind)) continue;
    }

    if (styleDef && styleDef.keywords.length > 0) {
      let styleOk = false;
      for (let k = 0; k < styleDef.keywords.length; k++) {
        if (entry.searchHaystack.includes(styleDef.keywords[k])) {
          styleOk = true;
          break;
        }
      }
      if (!styleOk) continue;
    }

    if (tokens.length > 0) {
      let allMatch = true;
      for (let t = 0; t < tokens.length; t++) {
        if (!entry.searchHaystack.includes(tokens[t])) {
          allMatch = false;
          break;
        }
      }
      if (!allMatch) {
        // Fallback: if the query matches a known musician phrase, accept entries matching >= 2 expansion tokens
        if (phraseMatch) {
          let hits = 0;
          for (let k = 0; k < phraseMatch.tokens.length; k++) {
            if (entry.searchHaystack.includes(phraseMatch.tokens[k])) hits++;
          }
          if (hits < 2) continue;
        } else {
          continue;
        }
      }
    }

    matched.push(entry);
  }

  if (recentOrder) {
    matched.sort((a, b) => (recentOrder.get(a.id) ?? 999) - (recentOrder.get(b.id) ?? 999));
  } else if (tokens.length > 0) {
    // Compute label and alias weights just once per hit, outside the sort loop.
    return matched
      .map(entry => ({ entry, score: scoreEntryForQuery(entry, normalizedQuery, tokens) }))
      .sort((a, b) => b.score - a.score || a.entry.label.localeCompare(b.entry.label))
      .map(hit => hit.entry);
  }

  return matched;
}

function sanitizeIdList(raw: unknown, maxLen: number): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
    if (out.length >= maxLen) break;
  }
  return out;
}

/**
 * Load versioned favorites & recents from localStorage (or a custom StorageLike),
 * migrating legacy `ss-sound-prefs-v1` automatically and tolerating corrupt JSON
 * or IDs from removed devices.
 */
export function loadDeviceBrowserPrefs(
  storage: Pick<Storage, "getItem"> | null | undefined = typeof localStorage !== "undefined" ? localStorage : null,
): DeviceBrowserPrefs {
  if (!storage) return { version: 2, favorites: [], recentIds: [] };
  try {
    const rawV2 = storage.getItem(DEVICE_BROWSER_PREFS_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as { version?: unknown; favorites?: unknown; recentIds?: unknown };
      if (parsed && typeof parsed === "object") {
        return {
          version: 2,
          favorites: sanitizeIdList(parsed.favorites, 256),
          recentIds: sanitizeIdList(parsed.recentIds, MAX_RECENT_DEVICES),
        };
      }
    }
    const rawV1 = storage.getItem(LEGACY_SOUND_PREFS_KEY);
    if (rawV1) {
      const parsed = JSON.parse(rawV1) as { favorites?: unknown; recentIds?: unknown };
      if (parsed && typeof parsed === "object") {
        return {
          version: 2,
          favorites: sanitizeIdList(parsed.favorites, 256),
          recentIds: sanitizeIdList(parsed.recentIds, MAX_RECENT_DEVICES),
        };
      }
    }
  } catch {
    // Corrupt or blocked storage never breaks the browser.
  }
  return { version: 2, favorites: [], recentIds: [] };
}

export function saveDeviceBrowserPrefs(
  prefs: Pick<DeviceBrowserPrefs, "favorites" | "recentIds">,
  storage: Pick<Storage, "setItem"> | null | undefined = typeof localStorage !== "undefined" ? localStorage : null,
): boolean {
  if (!storage) return false;
  const payload: DeviceBrowserPrefs = {
    version: 2,
    favorites: sanitizeIdList(prefs.favorites, 256),
    recentIds: sanitizeIdList(prefs.recentIds, MAX_RECENT_DEVICES),
  };
  try {
    storage.setItem(DEVICE_BROWSER_PREFS_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function recordRecentDeviceId(recentIds: readonly string[], id: string): string[] {
  const clean = id.trim();
  if (!clean) return [...recentIds];
  return [clean, ...recentIds.filter((x) => x !== clean)].slice(0, MAX_RECENT_DEVICES);
}

export function toggleFavoriteDeviceId(favorites: readonly string[], id: string): string[] {
  const clean = id.trim();
  if (!clean) return [...favorites];
  return favorites.includes(clean)
    ? favorites.filter((x) => x !== clean)
    : [...favorites, clean];
}

/** Count only IDs that currently exist in the catalog so removed devices never break counts. */
export function countInstalledIds(ids: readonly string[], entries: readonly DeviceBrowserEntry[]): number {
  const known = new Set(entries.map((e) => e.id));
  let count = 0;
  for (const id of ids) {
    if (known.has(id)) count++;
  }
  return count;
}
