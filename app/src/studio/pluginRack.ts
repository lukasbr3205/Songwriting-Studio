// Standalone DAW Plugin Rack UI module for track channel FX.
// Preserves .track-meter and [data-fx]/[data-channel]/[data-unit] contracts
// so existing event delegation and metering in recording.ts continue working seamlessly.
import { countActiveProFx } from "./ampRackUi.ts";
import type { Effects, Track } from "../storage/project.ts";

export type FxKey =
  | "hpf"
  | "low"
  | "mid"
  | "high"
  | "drive"
  | "compression"
  | "chorus"
  | "delay"
  | "reverb";

export type ExtendedEffects = Partial<Record<FxKey, number>>;

export interface FxMeta {
  readonly key: FxKey;
  readonly label: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly unit: string;
  readonly defaultValue: number;
}

export const FX_META: Readonly<Record<FxKey, FxMeta>> = {
  hpf: { key: "hpf", label: "Low Cut", min: 0, max: 400, step: 1, unit: " Hz", defaultValue: 0 },
  low: { key: "low", label: "Bass", min: -12, max: 12, step: 1, unit: " dB", defaultValue: 0 },
  mid: { key: "mid", label: "Mid", min: -12, max: 12, step: 1, unit: " dB", defaultValue: 0 },
  high: { key: "high", label: "Treble", min: -12, max: 12, step: 1, unit: " dB", defaultValue: 0 },
  drive: { key: "drive", label: "Tube Drive", min: 0, max: 100, step: 1, unit: "%", defaultValue: 0 },
  compression: { key: "compression", label: "Compression", min: 0, max: 100, step: 1, unit: "%", defaultValue: 0 },
  chorus: { key: "chorus", label: "Chorus", min: 0, max: 100, step: 1, unit: "%", defaultValue: 0 },
  delay: { key: "delay", label: "Delay", min: 0, max: 100, step: 1, unit: "%", defaultValue: 0 },
  reverb: { key: "reverb", label: "Reverb", min: 0, max: 100, step: 1, unit: "%", defaultValue: 0 },
} as const;

export const FX_KEYS: readonly FxKey[] = Object.keys(FX_META) as FxKey[];

export interface PluginGroup {
  readonly id: string;
  readonly label: string;
  readonly accent: string;
  readonly keys: readonly FxKey[];
}

export const PLUGIN_GROUPS: readonly PluginGroup[] = [
  {
    id: "tone-eq",
    label: "Tone & EQ",
    accent: "#5ea1ff",
    keys: ["hpf", "low", "mid", "high"],
  },
  {
    id: "amp-dynamics",
    label: "Amp & Dynamics",
    accent: "#f59e42",
    keys: ["drive", "compression"],
  },
  {
    id: "space-mod",
    label: "Space & Mod",
    accent: "#b388ff",
    keys: ["chorus", "delay", "reverb"],
  },
] as const;

export type FxPresetKey =
  | "flat"
  | "clean-guitar"
  | "warm-tube"
  | "indie-chorus"
  | "ambient-wash"
  | "vocal-strip"
  | "punchy-kit"
  | "lofi-tape";

export interface FxPresetOption {
  readonly key: FxPresetKey;
  readonly label: string;
}

export const FX_PRESET_OPTIONS: readonly FxPresetOption[] = [
  { key: "flat", label: "Custom / Flat" },
  { key: "clean-guitar", label: "Clean Guitar" },
  { key: "warm-tube", label: "Warm Tube" },
  { key: "indie-chorus", label: "Indie Chorus" },
  { key: "ambient-wash", label: "Ambient Wash" },
  { key: "vocal-strip", label: "Vocal Strip" },
  { key: "punchy-kit", label: "Punchy Kit" },
  { key: "lofi-tape", label: "Lo-Fi Tape" },
] as const;

export const FX_PRESET_VALUES: Readonly<Record<FxPresetKey, Readonly<Record<FxKey, number>>>> = {
  flat: {
    hpf: 0,
    low: 0,
    mid: 0,
    high: 0,
    drive: 0,
    compression: 0,
    chorus: 0,
    delay: 0,
    reverb: 0,
  },
  "clean-guitar": {
    hpf: 80,
    low: -1,
    mid: 1,
    high: 2,
    drive: 0,
    compression: 25,
    chorus: 15,
    delay: 10,
    reverb: 22,
  },
  "warm-tube": {
    hpf: 70,
    low: 2,
    mid: 2,
    high: -1,
    drive: 38,
    compression: 35,
    chorus: 0,
    delay: 12,
    reverb: 18,
  },
  "indie-chorus": {
    hpf: 100,
    low: -2,
    mid: 1,
    high: 3,
    drive: 12,
    compression: 30,
    chorus: 55,
    delay: 25,
    reverb: 35,
  },
  "ambient-wash": {
    hpf: 120,
    low: -2,
    mid: 0,
    high: 2,
    drive: 8,
    compression: 20,
    chorus: 40,
    delay: 55,
    reverb: 72,
  },
  "vocal-strip": {
    hpf: 110,
    low: -2,
    mid: 2,
    high: 3,
    drive: 8,
    compression: 48,
    chorus: 0,
    delay: 14,
    reverb: 24,
  },
  "punchy-kit": {
    hpf: 40,
    low: 3,
    mid: -2,
    high: 3,
    drive: 18,
    compression: 60,
    chorus: 0,
    delay: 0,
    reverb: 12,
  },
  "lofi-tape": {
    hpf: 180,
    low: 2,
    mid: 3,
    high: -6,
    drive: 45,
    compression: 40,
    chorus: 30,
    delay: 20,
    reverb: 28,
  },
} as const;

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function readTrackFx(track: Track): ExtendedEffects {
  return (track.fx as ExtendedEffects | undefined) ?? {};
}

function getFxValue(fx: ExtendedEffects, key: FxKey): number {
  const meta = FX_META[key];
  const raw = fx[key];
  if (typeof raw !== "number" || !Number.isFinite(raw)) return meta.defaultValue;
  return clamp(raw, meta.min, meta.max);
}

/** Count how many FX parameters are currently engaged (non-default) on a track. */
export function countActivePlugins(track: Track): number {
  const fx = readTrackFx(track);
  let active = 0;
  for (const key of FX_KEYS) {
    if (getFxValue(fx, key) !== FX_META[key].defaultValue) active++;
  }
  const legacyCount = Math.max(active, countActiveProFx({...track.fx}));
  const deviceCount = (track.plugins ?? []).filter((p) => !p.bypass).length;
  return legacyCount + deviceCount;
}

/** Detect which preset matches the track's current FX values, falling back to "flat". */
export function detectPresetKey(track: Track): FxPresetKey {
  const fx = readTrackFx(track);
  for (const option of FX_PRESET_OPTIONS) {
    if (option.key === "flat") continue;
    const preset = FX_PRESET_VALUES[option.key];
    let matches = true;
    for (const key of FX_KEYS) {
      if (getFxValue(fx, key) !== preset[key]) {
        matches = false;
        break;
      }
    }
    if (matches) return option.key;
  }
  return "flat";
}

/** Apply a named FX preset (or "flat" to reset) directly onto a track's `fx` object. */
export function applyPresetToTrack(track: Track, presetKey: string): void {
  if (!Object.hasOwn(FX_PRESET_VALUES, presetKey)) return;
  const preset = FX_PRESET_VALUES[presetKey as FxPresetKey];
  const next: ExtendedEffects = {};
  for (const key of FX_KEYS) {
    const meta = FX_META[key];
    next[key] = clamp(preset[key], meta.min, meta.max);
  }
  track.fx = next as Effects;
}

/**
 * Render the track peak meter and collapsible DAW Plugin Rack UI for a single channel.
 * Preserves `.track-meter` and `data-fx` / `data-channel` / `data-unit` attributes
 * for seamless compatibility with existing event delegation and metering.
 */
export function renderPluginRack(track: Track, expandedIds: Set<string>): string {
  const id = escapeHtml(track.id);
  const name = escapeHtml(track.name);
  const fx = readTrackFx(track);
  const activeCount = countActivePlugins(track);
  const activePreset = detectPresetKey(track);
  const isOpen = expandedIds.has(track.id);

  const badgeText = activeCount > 0 ? ` · ${activeCount} active` : " · Flat";
  const presetOptions = FX_PRESET_OPTIONS.map(
    ({ key, label }) =>
      `<option value="${escapeHtml(key)}"${key === activePreset ? " selected" : ""}>${escapeHtml(label)}</option>`,
  ).join("");

  const modules = PLUGIN_GROUPS.map((group) => {
    const groupActive = group.keys.some(
      (key) => getFxValue(fx, key) !== FX_META[key].defaultValue,
    );
    const controls = group.keys
      .map((key) => {
        const meta = FX_META[key];
        const value = getFxValue(fx, key);
        const label = escapeHtml(meta.label);
        const unit = escapeHtml(meta.unit);
        const engaged = value !== meta.defaultValue ? " is-engaged" : "";
        return (
          `<label class="plugin-control${engaged}">` +
          `${label} <output>${value}${unit}</output>` +
          `<input type="range" min="${meta.min}" max="${meta.max}" step="${meta.step}" value="${value}" ` +
          `data-fx="${key}" data-channel="${id}" data-unit="${unit}" aria-label="${name} ${label}">` +
          `</label>`
        );
      })
      .join("");

    return (
      `<div class="plugin-module${groupActive ? " is-active" : ""}" data-plugin-group="${escapeHtml(group.id)}" ` +
      `style="--plugin-accent:${escapeHtml(group.accent)};border-left:3px solid ${escapeHtml(group.accent)};padding-left:8px;margin-top:8px;">` +
      `<div class="plugin-module-header" style="font-size:0.75em;font-weight:600;letter-spacing:0.04em;text-transform:uppercase;color:${escapeHtml(group.accent)};">` +
      `${escapeHtml(group.label)}` +
      `</div>` +
      controls +
      `</div>`
    );
  }).join("");

  return (
    `<meter class="track-meter" style="width:100%" data-channel="${id}" aria-label="${name} peak" high=".9" optimum=".4" value="0"></meter>` +
    `<details class="track-fx plugin-rack" data-channel="${id}"${isOpen ? " open" : ""}>` +
    `<summary class="plugin-rack-summary">` +
    `Plugins<span class="plugin-badge${activeCount > 0 ? " is-active" : ""}">${badgeText}</span>` +
    `</summary>` +
    `<div class="plugin-toolbar" style="display:flex;gap:6px;align-items:center;margin-top:6px;">` +
    `<select class="plugin-preset" data-fx-preset="${id}" aria-label="${name} FX preset" style="flex:1;min-width:0;">${presetOptions}</select>` +
    `<button type="button" class="plugin-reset" data-fx-reset="${id}" aria-label="Reset FX for ${name}" style="flex:0 0 auto;">Reset FX</button>` +
    `</div>` +
    `<div class="plugin-modules">` + modules + `</div>` +
    `</details>`
  );
}
