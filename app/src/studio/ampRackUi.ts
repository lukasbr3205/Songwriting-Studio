import { cabinetIrRawBytes } from "../audio/cabinetIr.ts";
import {
  AMP_MODELS as amps,
  COMP_MODELS as compressors,
  hasExtendedCompressor,
  STUDIO_FX_PRESETS,
} from "../audio/ampRack.ts";
import { computeEqResponseCurve } from "../audio/plugins.ts";
import type { PluginInstance } from "../audio/plugin/index.ts";
import { insertDefinition, renderDeviceChainSection, type DeviceChainUiOptions } from "./deviceChainUi.ts";
import { renderPedalboardSection } from "./pedalboardUi.ts";
import { renderTrustworthyMeterStrip } from "./mixingSuiteUi.ts";
import type { DelayDivision, Effects } from "../storage/project.ts";
// Pure, XSS-safe UI renderer for the Pro Amp & Studio FX Strip.
// Zero DOM dependencies — designed to sit cleanly inside the track inspector or Mixer/FX drawer.

export type AmpModelId =
  | "off"
  | "clean-twin"
  | "blues-breakup"
  | "tweed-crunch"
  | "brit-stack"
  | "modern-high-gain"
  | "acoustic-preamp"
  | "bass-svt";

export type CabModelId =
  | "auto"
  | "off"
  | "1x12-open"
  | "2x12-open"
  | "4x12-closed"
  | "8x10-bass"
  | "acoustic-di"
  | "custom-ir";

export type CompModelId = "vca" | "opto" | "fet";

export type ProFxSliderKey =
  | "presence"
  | "presenceHz"
  | "compAttack"
  | "compRelease"
  | "compMakeup"
  | "delayFeedback"
  | "ampGain"
  | "ampInputTrimDb"
  | "ampBass"
  | "ampMid"
  | "ampTreble"
  | "ampMaster"
  | "ampOutputDb"
  | "cabMicPos"
  | "compression"
  | "compThreshold"
  | "compRatio"
  | "hpf"
  | "low"
  | "mid"
  | "midFreq"
  | "midQ"
  | "high"
  | "lpf"
  | "tape"
  | "chorus"
  | "phaser"
  | "delayMix"
  | "delayTime"
  | "reverb";

export type ProFxKey =
  | ProFxSliderKey
  | "amp"
  | "cabModel"
  | "cabBypass"
  | "cabIrNormalize"
  | "compModel"
  | "limiter"
  | "delaySync"
  | "tapeAutoGain"
  | "delayDivision"
  | "bypassEq"
  | "bypassComp"
  | "bypassAmp"
  | "bypassSpace"
  | "bypassMod";

export interface SelectOption<T extends string = string> {
  readonly value: T;
  readonly label: string;
  readonly hint?: string;
}

export interface SliderParamMeta {
  readonly key: ProFxSliderKey;
  readonly label: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly defaultValue: number;
  readonly unit: "pct" | "db" | "signed-db" | "ratio" | "hz" | "khz" | "ms" | "q";
}

export interface ProFxPreset {
  readonly id: string;
  readonly label: string;
  readonly category:
    "Guitar & Bass" | "Vocals & Keys" | "Drums & Space" | "Studio collection";
  readonly values: Readonly<Effects>;
}

export const AMP_MODELS: readonly SelectOption<AmpModelId>[] = [
  { value: "off", label: "Off", hint: "Direct / Bypass" },
  { value: "clean-twin", label: "Clean American", hint: "Glassy 2x12 headroom clean" },
  { value: "blues-breakup", label: "Blues Breakup", hint: "Touch-sensitive edge of breakup" },
  { value: "tweed-crunch", label: "Tweed Crunch", hint: "Warm vintage combo crunch" },
  { value: "brit-stack", label: "British Crunch", hint: "Mid-forward 4x12 British stack" },
  { value: "modern-high-gain", label: "Modern High-Gain", hint: "Tight dual-stage modern lead" },
  { value: "acoustic-preamp", label: "Acoustic Preamp", hint: "Airy acoustic DI & mic body" },
  { value: "bass-svt", label: "Bass Rig", hint: "Punchy tube bass head" },
] as const;

export const CAB_MODELS: readonly SelectOption<CabModelId>[] = [
  { value: "auto", label: "Matched Cab (Auto)", hint: "Default speaker for selected amp" },
  { value: "off", label: "Direct / No Cab", hint: "Bypass speaker filtering" },
  { value: "1x12-open", label: "1x12 Open Back", hint: "Focused combo midrange" },
  { value: "2x12-open", label: "2x12 Open Back", hint: "Sparkling American chime" },
  { value: "4x12-closed", label: "4x12 Closed Back", hint: "Tight rock & high-gain punch" },
  { value: "8x10-bass", label: "8x10 Bass Cab", hint: "Deep controlled low end" },
  { value: "acoustic-di", label: "Acoustic Body DI", hint: "Natural acoustic resonance" },
  { value: "custom-ir", label: "Custom WAV IR", hint: "Local impulse response file" },
] as const;

export const COMP_MODELS: readonly SelectOption<CompModelId>[] = [
  { value: "vca", label: "VCA", hint: "Tight, transparent bus glue" },
  { value: "opto", label: "Opto", hint: "Smooth, musical leveling" },
  { value: "fet", label: "FET", hint: "Fast, punchy transient grab" },
] as const;

export const DELAY_DIVISIONS: readonly SelectOption<DelayDivision>[] = [
  { value: "1/16", label: "1/16", hint: "Sixteenth note slap" },
  { value: "1/8", label: "1/8", hint: "Eighth note rhythmic" },
  { value: "1/8d", label: "1/8 dotted", hint: "Dotted eighth groove" },
  { value: "1/4t", label: "1/4 triplet", hint: "Quarter triplet bounce" },
  { value: "1/4", label: "1/4", hint: "Quarter note echo" },
] as const;

export const PRO_FX_SLIDERS: Readonly<Record<ProFxSliderKey, SliderParamMeta>> =
  {
    presence: {
      key: "presence",
      label: "Presence",
      min: -12,
      max: 12,
      step: 0.5,
      defaultValue: 0,
      unit: "signed-db",
    },
    presenceHz: {
      key: "presenceHz",
      label: "Presence frequency",
      min: 1000,
      max: 8000,
      step: 50,
      defaultValue: 3600,
      unit: "khz",
    },
    compAttack: {
      key: "compAttack",
      label: "Attack",
      min: 0.001,
      max: 0.1,
      step: 0.001,
      defaultValue: 0.015,
      unit: "ms",
    },
    compRelease: {
      key: "compRelease",
      label: "Release",
      min: 0.05,
      max: 0.8,
      step: 0.001,
      defaultValue: 0.16,
      unit: "ms",
    },
    compMakeup: {
      key: "compMakeup",
      label: "Makeup gain",
      min: 0,
      max: 12,
      step: 0.5,
      defaultValue: 1.5,
      unit: "signed-db",
    },
    delayFeedback: {
      key: "delayFeedback",
      label: "Feedback",
      min: 0,
      max: 0.75,
      step: 0.01,
      defaultValue: 0.3,
      unit: "pct",
    },
    ampGain: {
      key: "ampGain",
      label: "Preamp Gain",
      min: 0,
      max: 100,
      step: 1,
      defaultValue: 0,
      unit: "pct",
    },
    ampInputTrimDb: {
      key: "ampInputTrimDb",
      label: "Input Trim",
      min: -18,
      max: 18,
      step: 0.5,
      defaultValue: 0,
      unit: "signed-db",
    },
    ampBass: {
      key: "ampBass",
      label: "Bass",
      min: -12,
      max: 12,
      step: 0.5,
      defaultValue: 0,
      unit: "signed-db",
    },
    ampMid: {
      key: "ampMid",
      label: "Mid",
      min: -12,
      max: 12,
      step: 0.5,
      defaultValue: 0,
      unit: "signed-db",
    },
    ampTreble: {
      key: "ampTreble",
      label: "Treble",
      min: -12,
      max: 12,
      step: 0.5,
      defaultValue: 0,
      unit: "signed-db",
    },
    ampMaster: {
      key: "ampMaster",
      label: "Master",
      min: 0,
      max: 100,
      step: 1,
      defaultValue: 70,
      unit: "pct",
    },
    ampOutputDb: {
      key: "ampOutputDb",
      label: "Output",
      min: -18,
      max: 18,
      step: 0.5,
      defaultValue: 0,
      unit: "signed-db",
    },
    cabMicPos: {
      key: "cabMicPos",
      label: "Mic Position (Approx)",
      min: 0,
      max: 100,
      step: 1,
      defaultValue: 25,
      unit: "pct",
    },
    compression: {
      key: "compression",
      label: "Amount",
      min: 0,
      max: 100,
      step: 1,
      defaultValue: 0,
      unit: "pct",
    },
    compThreshold: {
      key: "compThreshold",
      label: "Threshold",
      min: -48,
      max: 0,
      step: 1,
      defaultValue: -18,
      unit: "db",
    },
    compRatio: {
      key: "compRatio",
      label: "Ratio",
      min: 1,
      max: 20,
      step: 0.1,
      defaultValue: 3.5,
      unit: "ratio",
    },
    hpf: {
      key: "hpf",
      label: "High-Pass (Low Cut)",
      min: 0,
      max: 400,
      step: 5,
      defaultValue: 0,
      unit: "hz",
    },
    low: {
      key: "low",
      label: "Low",
      min: -12,
      max: 12,
      step: 0.5,
      defaultValue: 0,
      unit: "signed-db",
    },
    mid: {
      key: "mid",
      label: "Mid Bell",
      min: -12,
      max: 12,
      step: 0.5,
      defaultValue: 0,
      unit: "signed-db",
    },
    midFreq: {
      key: "midFreq",
      label: "Mid Freq",
      min: 200,
      max: 6000,
      step: 10,
      defaultValue: 1000,
      unit: "khz",
    },
    midQ: {
      key: "midQ",
      label: "Mid Q",
      min: 0.3,
      max: 8,
      step: 0.1,
      defaultValue: 1,
      unit: "q",
    },
    high: {
      key: "high",
      label: "High",
      min: -12,
      max: 12,
      step: 0.5,
      defaultValue: 0,
      unit: "signed-db",
    },
    lpf: {
      key: "lpf",
      label: "Low-Pass (Hi Cut)",
      min: 1200,
      max: 20000,
      step: 100,
      defaultValue: 20000,
      unit: "khz",
    },
    tape: {
      key: "tape",
      label: "Tape Saturation",
      min: 0,
      max: 100,
      step: 1,
      defaultValue: 0,
      unit: "pct",
    },
    chorus: {
      key: "chorus",
      label: "Chorus",
      min: 0,
      max: 100,
      step: 1,
      defaultValue: 0,
      unit: "pct",
    },
    phaser: {
      key: "phaser",
      label: "Phaser",
      min: 0,
      max: 100,
      step: 1,
      defaultValue: 0,
      unit: "pct",
    },
    delayMix: {
      key: "delayMix",
      label: "Delay Mix",
      min: 0,
      max: 100,
      step: 1,
      defaultValue: 0,
      unit: "pct",
    },
    delayTime: {
      key: "delayTime",
      label: "Delay Time",
      min: 0.05,
      max: 0.8,
      step: 0.001,
      defaultValue: 0.32,
      unit: "ms",
    },
    reverb: {
      key: "reverb",
      label: "Reverb",
      min: 0,
      max: 100,
      step: 1,
      defaultValue: 0,
      unit: "pct",
    },
  } as const;

export const PRO_FX_PRESETS: readonly ProFxPreset[] = [
  {
    id: "warm-fingerstyle",
    label: "Warm Fingerstyle",
    category: "Guitar & Bass",
    values: {
      amp: "clean-twin",
      ampInputTrimDb: 0,
      ampGain: 18,
      ampBass: 2,
      ampMid: 1.5,
      ampTreble: -1,
      ampMaster: 68,
      ampOutputDb: 0,
      cabModel: "1x12-open",
      cabMicPos: 55,
      compression: 30,
      compModel: "opto",
      reverb: 22,
    },
  },
  {
    id: "glassy-clean",
    label: "Glassy Clean",
    category: "Guitar & Bass",
    values: {
      amp: "clean-twin",
      ampInputTrimDb: 0,
      ampGain: 22,
      ampBass: 0.5,
      ampMid: -1.5,
      ampTreble: 3,
      ampMaster: 72,
      ampOutputDb: 0,
      cabModel: "2x12-open",
      cabMicPos: 20,
      presence: 2,
      chorus: 14,
      reverb: 24,
    },
  },
  {
    id: "dynamic-blues",
    label: "Dynamic Blues",
    category: "Guitar & Bass",
    values: {
      amp: "blues-breakup",
      ampInputTrimDb: 2,
      ampGain: 48,
      ampBass: 1.5,
      ampMid: 2.5,
      ampTreble: 1,
      ampMaster: 78,
      ampOutputDb: 0,
      cabModel: "1x12-open",
      cabMicPos: 35,
      reverb: 18,
    },
  },
  {
    id: "bright-indie-rhythm",
    label: "Bright Indie Rhythm",
    category: "Guitar & Bass",
    values: {
      amp: "brit-stack",
      ampInputTrimDb: 0,
      ampGain: 40,
      ampBass: -1,
      ampMid: 2,
      ampTreble: 3.5,
      ampMaster: 70,
      ampOutputDb: 0,
      cabModel: "2x12-open",
      cabMicPos: 15,
      presence: 2.5,
      delayMix: 18,
      delaySync: true,
      delayDivision: "1/8d",
    },
  },
  {
    id: "tight-high-gain",
    label: "Tight High Gain",
    category: "Guitar & Bass",
    values: {
      amp: "modern-high-gain",
      ampInputTrimDb: 3,
      ampGain: 78,
      ampBass: 1,
      ampMid: 1.5,
      ampTreble: 2.5,
      ampMaster: 76,
      ampOutputDb: -1,
      cabModel: "4x12-closed",
      cabMicPos: 22,
      hpf: 90,
      presence: 2,
    },
  },
  {
    id: "natural-acoustic",
    label: "Natural Acoustic",
    category: "Guitar & Bass",
    values: {
      amp: "acoustic-preamp",
      ampInputTrimDb: 0,
      ampGain: 15,
      ampBass: 1,
      ampMid: -1,
      ampTreble: 2,
      ampMaster: 70,
      ampOutputDb: 0,
      cabModel: "acoustic-di",
      cabMicPos: 30,
      hpf: 75,
      compression: 28,
      compModel: "opto",
      reverb: 20,
    },
  },
  {
    id: "clean-twin-studio",
    label: "Clean Twin Studio",
    category: "Guitar & Bass",
    values: {
      amp: "clean-twin",
      ampGain: 18,
      compModel: "opto",
      compression: 25,
      compThreshold: -20,
      compRatio: 3,
      hpf: 80,
      low: 1,
      mid: -1,
      high: 2,
      lpf: 16000,
      tape: 10,
      chorus: 15,
      phaser: 0,
      delayMix: 12,
      delayTime: 0.32,
      reverb: 24,
      limiter: false,
    },
  },
  {
    id: "tweed-blues-crunch",
    label: "Tweed Blues Crunch",
    category: "Guitar & Bass",
    values: {
      amp: "tweed-crunch",
      ampGain: 48,
      compModel: "fet",
      compression: 30,
      compThreshold: -18,
      compRatio: 4,
      hpf: 90,
      low: 2,
      mid: 2.5,
      high: 0.5,
      lpf: 12000,
      tape: 22,
      chorus: 0,
      phaser: 0,
      delayMix: 16,
      delayTime: 0.28,
      reverb: 20,
      limiter: true,
    },
  },
  {
    id: "brit-rock-stack",
    label: "Brit Rock Stack",
    category: "Guitar & Bass",
    values: {
      amp: "brit-stack",
      ampGain: 72,
      compModel: "fet",
      compression: 35,
      compThreshold: -16,
      compRatio: 4,
      hpf: 100,
      low: 1.5,
      mid: 3,
      high: 1.5,
      lpf: 9500,
      tape: 18,
      chorus: 0,
      phaser: 0,
      delayMix: 14,
      delayTime: 0.36,
      reverb: 18,
      limiter: true,
    },
  },
  {
    id: "acoustic-fingerpick",
    label: "Acoustic Fingerpick",
    category: "Guitar & Bass",
    values: {
      amp: "acoustic-preamp",
      ampGain: 12,
      compModel: "opto",
      compression: 32,
      compThreshold: -22,
      compRatio: 2.5,
      hpf: 95,
      low: -1,
      mid: 0.5,
      high: 3,
      lpf: 18000,
      tape: 8,
      chorus: 10,
      phaser: 0,
      delayMix: 8,
      delayTime: 0.3,
      reverb: 28,
      limiter: false,
    },
  },
  {
    id: "punchy-bass-svt",
    label: "Punchy Bass SVT",
    category: "Guitar & Bass",
    values: {
      amp: "bass-svt",
      ampGain: 34,
      compModel: "vca",
      compression: 55,
      compThreshold: -22,
      compRatio: 5,
      hpf: 35,
      low: 3.5,
      mid: 1,
      high: -1.5,
      lpf: 6500,
      tape: 25,
      chorus: 0,
      phaser: 0,
      delayMix: 0,
      delayTime: 0.32,
      reverb: 0,
      limiter: true,
    },
  },
  {
    id: "vocal-studio-strip",
    label: "Vocal Studio Strip",
    category: "Vocals & Keys",
    values: {
      amp: "off",
      ampGain: 0,
      compModel: "opto",
      compression: 48,
      compThreshold: -24,
      compRatio: 3.5,
      hpf: 110,
      low: -2,
      mid: 2,
      high: 3,
      lpf: 18000,
      tape: 14,
      chorus: 0,
      phaser: 0,
      delayMix: 14,
      delayTime: 0.34,
      reverb: 26,
      limiter: true,
    },
  },
  {
    id: "warm-keys-phaser",
    label: "Warm Keys & Phaser",
    category: "Vocals & Keys",
    values: {
      amp: "clean-twin",
      ampGain: 22,
      compModel: "vca",
      compression: 25,
      compThreshold: -18,
      compRatio: 3,
      hpf: 60,
      low: 1.5,
      mid: 1,
      high: -1,
      lpf: 14000,
      tape: 28,
      chorus: 20,
      phaser: 42,
      delayMix: 18,
      delayTime: 0.38,
      reverb: 28,
      limiter: false,
    },
  },
  {
    id: "punchy-drum-bus",
    label: "Punchy Drum Bus",
    category: "Drums & Space",
    values: {
      amp: "off",
      ampGain: 0,
      compModel: "vca",
      compression: 60,
      compThreshold: -20,
      compRatio: 6,
      hpf: 40,
      low: 3,
      mid: -1.5,
      high: 2.5,
      lpf: 18000,
      tape: 24,
      chorus: 0,
      phaser: 0,
      delayMix: 0,
      delayTime: 0.32,
      reverb: 12,
      limiter: true,
    },
  },
  {
    id: "ambient-shimmer",
    label: "Ambient Shimmer",
    category: "Drums & Space",
    values: {
      amp: "clean-twin",
      ampGain: 10,
      compModel: "opto",
      compression: 20,
      compThreshold: -20,
      compRatio: 2.5,
      hpf: 120,
      low: -2,
      mid: 0,
      high: 2.5,
      lpf: 15000,
      tape: 15,
      chorus: 45,
      phaser: 18,
      delayMix: 48,
      delayTime: 0.46,
      reverb: 72,
      limiter: false,
    },
  },
  {
    id: "lofi-tape-cassette",
    label: "Lo-Fi Tape Cassette",
    category: "Drums & Space",
    values: {
      amp: "tweed-crunch",
      ampGain: 28,
      compModel: "opto",
      compression: 42,
      compThreshold: -22,
      compRatio: 4,
      hpf: 160,
      low: 2,
      mid: 3,
      high: -6,
      lpf: 6800,
      tape: 65,
      chorus: 32,
      phaser: 12,
      delayMix: 22,
      delayTime: 0.3,
      reverb: 30,
      limiter: true,
    },
  },
  ...STUDIO_FX_PRESETS.filter((p) => p.id !== "clean-bypass").map(
    ({ id, name, fx }) => {
      const values: Effects = { ...fx };
      if (fx.compModel) values.compression = 100;
      return {
        id: "studio-" + id,
        label: name,
        category: "Studio collection" as const,
        values,
      };
    },
  ),
] as const;

const PRESET_CATEGORIES: readonly ProFxPreset["category"][] = [
  "Guitar & Bass",
  "Vocals & Keys",
  "Drums & Space",
  "Studio collection",
] as const;

/** Escape untrusted text for safe insertion into HTML text nodes and attributes. */
export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function sanitizeDomId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "");
  return cleaned || "track";
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function readSliderValue(
  fx: Record<string, unknown>,
  key: ProFxSliderKey,
): number {
  const meta = PRO_FX_SLIDERS[key];
  const raw = fx[key];
  if (typeof raw === "number" && Number.isFinite(raw))
    return clamp(raw, meta.min, meta.max);
  const model = compressors.find((c) => c.id === readCompModel(fx))!;
  switch (key) {
    case "ampGain":
      return Math.round(
        100 * (amps.find((a) => a.id === fx.amp)?.defaultGain ?? 0),
      );
    case "compression":
      return hasExtendedCompressor(fx) ? 100 : 0;
    case "compThreshold":
      return model.defaultThreshold;
    case "compRatio":
      return model.defaultRatio;
    case "compAttack":
      return model.defaultAttack;
    case "compRelease":
      return model.defaultRelease;
    case "compMakeup":
      return model.defaultMakeup;
    default:
      return meta.defaultValue;
  }
}

function readAmpModel(fx: Record<string, unknown>): AmpModelId {
  const raw = fx.amp;
  if (typeof raw === "string") {
    const match = AMP_MODELS.find((m) => m.value === raw);
    if (match) return match.value;
  }
  return "off";
}

function readCabModel(fx: Record<string, unknown>): CabModelId {
  const raw = fx.cabModel;
  if (typeof raw === "string") {
    const match = CAB_MODELS.find((m) => m.value === raw);
    if (match) return match.value;
  }
  return "auto";
}

function readCompModel(fx: Record<string, unknown>): CompModelId {
  const raw = fx.compModel;
  if (typeof raw === "string") {
    const match = COMP_MODELS.find((m) => m.value === raw);
    if (match) return match.value;
  }
  return "vca";
}

function readLimiter(fx: Record<string, unknown>): boolean {
  const raw = fx.limiter;
  if (typeof raw === "boolean") return raw;
  if (typeof raw === "number") return raw > 0;
  if (typeof raw === "string")
    return raw === "true" || raw === "1" || raw === "on";
  return false;
}

/** Format a numeric slider value into a crisp mono readout string. */
export function formatFxReadout(key: ProFxSliderKey, value: number): string {
  const meta = PRO_FX_SLIDERS[key];
  switch (meta.unit) {
    case "pct":
      return `${Math.round(key === "delayFeedback" ? value * 100 : value)}%`;
    case "db":
      return `${Math.round(value)} dB`;
    case "signed-db": {
      const rounded = Math.round(value * 10) / 10;
      const formatted = Number.isInteger(rounded)
        ? `${rounded}`
        : rounded.toFixed(1);
      return rounded > 0 ? `+${formatted} dB` : `${formatted} dB`;
    }
    case "ratio": {
      const rounded = Math.round(value * 10) / 10;
      const formatted = Number.isInteger(rounded)
        ? `${rounded}`
        : rounded.toFixed(1);
      return `${formatted}:1`;
    }
    case "hz":
      return value <= 0 ? "Off" : `${Math.round(value)} Hz`;
    case "khz": {
      if (value >= 1000) {
        const khz = value / 1000;
        return `${Number.isInteger(khz) ? khz : khz.toFixed(1)} kHz`;
      }
      return `${Math.round(value)} Hz`;
    }
    case "ms":
      return `${Math.round(value * 1000)} ms`;
    case "q":
      return `Q ${value.toFixed(1)}`;
  }
}

/** Count how many Pro FX modules are currently engaged (non-default). */
export function countActiveProFx(fx: Record<string, unknown>): number {
  let count = 0;

  // 1. Amp & Cab
  if (readAmpModel(fx) !== "off") count++;

  // 2. Compressor
  if (readSliderValue(fx, "compression") > 0) count++;

  // 3. 4-Band EQ & Filters
  if (
    readSliderValue(fx, "hpf") > 0 ||
    readSliderValue(fx, "low") !== 0 ||
    readSliderValue(fx, "mid") !== 0 ||
    readSliderValue(fx, "presence") !== 0 ||
    readSliderValue(fx, "high") !== 0 ||
    readSliderValue(fx, "lpf") < PRO_FX_SLIDERS.lpf.defaultValue
  ) {
    count++;
  }

  // 4. Modulation, Space & Color
  if (
    readSliderValue(fx, "tape") > 0 ||
    readSliderValue(fx, "chorus") > 0 ||
    readSliderValue(fx, "phaser") > 0 ||
    readSliderValue(fx, "delayMix") > 0 ||
    readSliderValue(fx, "reverb") > 0 ||
    readLimiter(fx)
  ) {
    count++;
  }

  return count;
}

/** Detect if the current FX state matches one of the categorized presets, or "flat". */
export function detectProFxPreset(fx: Record<string, unknown>): string {
  for (const preset of PRO_FX_PRESETS) {
    let matches = !Object.keys(fx).some(
      (k) =>
        k !== "calibratedDSP" && k !== "tapeAutoGain" &&
        !Object.hasOwn(preset.values, k) &&
        fx[k] !== 0 &&
        fx[k] !== false &&
        !(k === "midFreq" && fx[k] === 1000) &&
        !(k === "midQ" && fx[k] === 1) &&
        !(k === "delayDivision" && fx[k] === "1/8"),
    );
    for (const [k, expected] of Object.entries(preset.values)) {
      const key = k as ProFxKey;
      if (key === "amp") {
        if (readAmpModel(fx) !== expected) {
          matches = false;
          break;
        }
      } else if (key === "compModel") {
        if (readCompModel(fx) !== expected) {
          matches = false;
          break;
        }
      } else if (key === "limiter") {
        if (readLimiter(fx) !== expected) {
          matches = false;
          break;
        }
      } else if (Object.hasOwn(PRO_FX_SLIDERS, key)) {
        if (readSliderValue(fx, key as ProFxSliderKey) !== expected) {
          matches = false;
          break;
        }
      }
    }
    if (matches) return preset.id;
  }
  return "flat";
}

function readBool(fx: Record<string, unknown>, key: string): boolean {
  const raw = fx[key];
  if (typeof raw === "boolean") return raw;
  if (typeof raw === "number") return raw > 0;
  if (typeof raw === "string") return raw === "true" || raw === "1" || raw === "on";
  return false;
}

function readDelayDivision(fx: Record<string, unknown>): DelayDivision {
  const raw = fx.delayDivision;
  if (typeof raw === "string") {
    const match = DELAY_DIVISIONS.find((d) => d.value === raw);
    if (match) return match.value;
  }
  return "1/8";
}

function renderBypassBtn(trackId: string, key: "bypassAmp" | "bypassComp" | "bypassEq" | "bypassSpace", label: string, bypassed: boolean): string {
  return (
    `<button type="button" class="amp-bypass-btn${bypassed ? " is-bypassed" : ""}" ` +
    `data-fx-bypass="${key}" data-track="${escapeHtml(trackId)}" aria-pressed="${bypassed ? "true" : "false"}" ` +
    `title="${bypassed ? `Enable ${escapeHtml(label)}` : `Bypass ${escapeHtml(label)}`}">${bypassed ? "Bypassed" : "On"}</button>`
  );
}

/** Render a truthful RBJ biquad EQ magnitude curve SVG (20 Hz - 20 kHz, -15 to +15 dB). */
export function renderEqResponseSvg(fx: Record<string, unknown>): string {
  const W = 280;
  const H = 82;
  const padX = 10;
  const padY = 8;
  const plotW = W - padX * 2;
  const plotH = H - padY * 2;
  const logMin = Math.log10(20);
  const logMax = Math.log10(20000);
  const freqs: number[] = [];
  for (let i = 0; i < 48; i++) {
    freqs.push(Math.pow(10, logMin + (i / 47) * (logMax - logMin)));
  }
  const mags = computeEqResponseCurve(fx as Record<string, number | string | boolean | undefined>, freqs, 44100);
  const toX = (hz: number) =>
    padX + ((Math.log10(Math.max(20, Math.min(20000, hz))) - logMin) / (logMax - logMin)) * plotW;
  const toY = (db: number) => {
    const clamped = Math.max(-15, Math.min(15, db));
    return padY + ((15 - clamped) / 30) * plotH;
  };
  const zeroY = toY(0);
  const pathD = freqs
    .map((hz, i) => `${i === 0 ? "M" : "L"}${toX(hz).toFixed(1)},${toY(mags[i]).toFixed(1)}`)
    .join(" ");
  const fillD = `${pathD} L${toX(freqs[freqs.length - 1]).toFixed(1)},${zeroY.toFixed(1)} L${toX(freqs[0]).toFixed(1)},${zeroY.toFixed(1)} Z`;
  const gridFreqs = [100, 1000, 10000];
  const gridLines = gridFreqs
    .map((hz) => {
      const x = toX(hz).toFixed(1);
      const lbl = hz >= 1000 ? `${hz / 1000}k` : `${hz}`;
      return `<line x1="${x}" y1="${padY}" x2="${x}" y2="${H - padY}" class="eq-grid-line" /><text x="${x}" y="${H - 1}" class="eq-grid-lbl">${lbl}</text>`;
    })
    .join("");
  const bypassed = readBool(fx, "bypassEq");
  return (
    `<div class="amp-eq-curve-wrap${bypassed ? " is-bypassed" : ""}" data-eq-curve>` +
    `<svg class="amp-eq-curve" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="EQ frequency response curve">` +
    gridLines +
    `<line x1="${padX}" y1="${zeroY.toFixed(1)}" x2="${W - padX}" y2="${zeroY.toFixed(1)}" class="eq-zero-line" />` +
    `<path d="${fillD}" class="eq-curve-fill" />` +
    `<path d="${pathD}" class="eq-curve-stroke" />` +
    `</svg></div>`
  );
}

function renderHelpLink(href: string, label: string): string {
  const safeHref = escapeHtml(href);
  const safeLabel = escapeHtml(label);
  return (
    `<a class="amp-help-link" href="${safeHref}" target="_blank" rel="noopener noreferrer" ` +
    `aria-label="${safeLabel}" title="${safeLabel}">?</a>`
  );
}

function renderSliderControl(
  trackId: string,
  trackName: string,
  domPrefix: string,
  fx: Record<string, unknown>,
  key: ProFxSliderKey,
): string {
  const meta = PRO_FX_SLIDERS[key];
  const value = readSliderValue(fx, key);
  const readout = formatFxReadout(key, value);
  const isEngaged =
    key === "compThreshold" || key === "compRatio" || key === "delayTime"
      ? false
      : value !== meta.defaultValue;

  const safeTrackId = escapeHtml(trackId);
  const safeTrackName = escapeHtml(trackName);
  const safeLabel = escapeHtml(meta.label);
  const safeReadout = escapeHtml(readout);
  const inputId = `${domPrefix}-${key}`;

  return (
    `<div class="amp-control${isEngaged ? " is-engaged" : ""}">` +
    `<div class="amp-control-head">` +
    `<label class="amp-control-label" for="${inputId}">${safeLabel}</label>` +
    `<output class="amp-readout" for="${inputId}" data-fx-output="${key}" data-track="${safeTrackId}">${safeReadout}</output>` +
    `</div>` +
    `<input id="${inputId}" class="amp-slider" type="range" ${key === "ampGain" && readAmpModel(fx) === "off" ? "disabled" : ""} ` +
    `min="${meta.min}" max="${meta.max}" step="${meta.step}" value="${value}" ` +
    `data-fx-key="${key}" data-track="${safeTrackId}" ` +
    `aria-label="${safeTrackName} ${safeLabel}">` +
    `</div>`
  );
}

function renderSelectControl<T extends string>(
  trackId: string,
  trackName: string,
  domPrefix: string,
  key: "amp" | "cabModel" | "compModel" | "delayDivision",
  label: string,
  currentValue: T,
  options: readonly SelectOption<T>[],
): string {
  const safeTrackId = escapeHtml(trackId);
  const safeTrackName = escapeHtml(trackName);
  const safeLabel = escapeHtml(label);
  const selectId = `${domPrefix}-${key}`;
  const currentOption =
    options.find((opt) => opt.value === currentValue) ?? options[0];
  const isEngaged = key === "amp" ? currentValue !== "off" : true;

  const optionsHtml = options
    .map((opt) => {
      const selected = opt.value === currentValue ? " selected" : "";
      const text = opt.label;
      return `<option title="${escapeHtml(opt.hint ?? opt.label)}" value="${escapeHtml(opt.value)}"${selected}>${escapeHtml(text)}</option>`;
    })
    .join("");

  return (
    `<div class="amp-control amp-control--select${isEngaged ? " is-engaged" : ""}">` +
    `<div class="amp-control-head">` +
    `<label class="amp-control-label" for="${selectId}">${safeLabel}</label>` +
    `<output class="amp-readout amp-readout--tag" for="${selectId}" data-fx-output="${key}" data-track="${safeTrackId}">${escapeHtml(currentOption.label)}</output>` +
    `</div>` +
    `<select id="${selectId}" class="amp-select" data-fx-key="${key}" data-track="${safeTrackId}" ` +
    `aria-label="${safeTrackName} ${safeLabel}">` +
    optionsHtml +
    `</select>` +
    `</div>`
  );
}

function renderToggleControl(
  trackId: string,
  trackName: string,
  domPrefix: string,
  key: "limiter" | "delaySync" | "tapeAutoGain",
  label: string,
  checked: boolean,
  describedBy?: string,
): string {
  const safeTrackId = escapeHtml(trackId);
  const safeTrackName = escapeHtml(trackName);
  const safeLabel = escapeHtml(label);
  const inputId = `${domPrefix}-${key}`;
  const statusText = checked ? "On" : "Off";
  const describedByAttr = describedBy ? ` aria-describedby="${escapeHtml(describedBy)}"` : "";

  return (
    `<div class="amp-control amp-control--toggle${checked ? " is-engaged" : ""}">` +
    `<label class="amp-toggle-label" for="${inputId}">` +
    `<input id="${inputId}" class="amp-toggle-input" type="checkbox" ` +
    `data-fx-key="${key}" data-track="${safeTrackId}" ` +
    `aria-label="${safeTrackName} ${safeLabel}"${describedByAttr}${checked ? " checked" : ""}>` +
    `<span class="amp-toggle-switch" aria-hidden="true"></span>` +
    `<span class="amp-control-label">${safeLabel}</span>` +
    `</label>` +
    `<output class="amp-readout" for="${inputId}" data-fx-output="${key}" data-track="${safeTrackId}">${statusText}</output>` +
    `</div>`
  );
}

/**
 * Render the upgraded Pro Amp & Studio FX Strip for a single track.
 * Pure, deterministic, and XSS-safe — every dynamic value is HTML-escaped.
 */
export function renderProFxRack(
  trackId: string,
  trackName: string,
  fx: Record<string, unknown>,
  canAudition = false,
  abActive = false,
  plugins?: readonly PluginInstance[],
  chainOptions?: DeviceChainUiOptions | boolean,
): string {
  const safeFx: Record<string, unknown> =
    fx && typeof fx === "object" ? fx : {};
  const safeTrackId = escapeHtml(trackId);
  const safeTrackName = escapeHtml(trackName);
  const domPrefix = `profx-${sanitizeDomId(trackId)}`;

  const stripBypassed = typeof chainOptions === "boolean" ? chainOptions : chainOptions?.stripBypassed;
  const activeModules = countActiveProFx(safeFx);
  const currentPreset = detectProFxPreset(safeFx);

  const ampModel = readAmpModel(safeFx);
  const bypassAmp = readBool(safeFx, "bypassAmp");
  const bypassComp = readBool(safeFx, "bypassComp");
  const bypassEq = readBool(safeFx, "bypassEq");
  const bypassSpace = readBool(safeFx, "bypassSpace");
  const delaySync = readBool(safeFx, "delaySync");
  const delayDivision = readDelayDivision(safeFx);
  const cabModel = readCabModel(safeFx);
  const cabBypass = readBool(safeFx, "cabBypass");
  const cabIrName = typeof safeFx.cabIrName === "string" ? safeFx.cabIrName : "";
  const cabIrAssetId = typeof safeFx.cabIrAssetId === "string" ? safeFx.cabIrAssetId : "";
  const cabIrNormalize = safeFx.cabIrNormalize !== false;
  const ampActive = (ampModel !== "off" || (cabModel !== "auto" && cabModel !== "off" && !cabBypass)) && !bypassAmp;

  const compModel = readCompModel(safeFx);
  const compAmt = readSliderValue(safeFx, "compression");
  const compActive = compAmt > 0 && !bypassComp;

  const eqActive =
    !bypassEq &&
    (readSliderValue(safeFx, "hpf") > 0 ||
      readSliderValue(safeFx, "low") !== 0 ||
      readSliderValue(safeFx, "mid") !== 0 ||
      readSliderValue(safeFx, "presence") !== 0 ||
      readSliderValue(safeFx, "high") !== 0 ||
      readSliderValue(safeFx, "lpf") < PRO_FX_SLIDERS.lpf.defaultValue);

  const limiterOn = readLimiter(safeFx);
  const tapeAutoGain = readBool(safeFx, "tapeAutoGain");
  const modSpaceActive =
    !bypassSpace &&
    (readSliderValue(safeFx, "tape") > 0 ||
      readSliderValue(safeFx, "chorus") > 0 ||
      readSliderValue(safeFx, "phaser") > 0 ||
      readSliderValue(safeFx, "delayMix") > 0 ||
      readSliderValue(safeFx, "reverb") > 0 ||
      limiterOn);

  const presetGroupsHtml = PRESET_CATEGORIES.map((category) => {
    const options = PRO_FX_PRESETS.filter((p) => p.category === category)
      .map(
        (p) =>
          `<option value="${escapeHtml(p.id)}"${p.id === currentPreset ? " selected" : ""}>${escapeHtml(p.label)}</option>`,
      )
      .join("");
    return `<optgroup label="${escapeHtml(category)}">${options}</optgroup>`;
  }).join("");

  const presetSelectId = `${domPrefix}-preset`;
  const activeCount = activeModules + (plugins?.filter(p => !p.bypass && insertDefinition(p)).length ?? 0);
  const badgeText = stripBypassed ? "Rack bypassed" :
    activeCount > 0 ? `${activeCount} active` : "Bypass / Flat";

  return (
    `<section class="pro-fx-rack" data-track="${safeTrackId}" aria-label="${safeTrackName} Pro Amp and Studio FX Strip">` +
    `<div class="fx-view-switch" role="tablist" aria-label="Signal chain view">` +
    `<button type="button" role="tab" class="fx-view-tab${(typeof chainOptions === "object" && (chainOptions?.viewMode === "pedalboard" || chainOptions?.viewMode === "synth" || chainOptions?.viewMode === "sampler" || chainOptions?.viewMode === "vocal" || chainOptions?.viewMode === "wam")) ? "" : " is-active"}" data-act="fx-view-mode" data-fx-view="rack" aria-selected="${(typeof chainOptions === "object" && (chainOptions?.viewMode === "pedalboard" || chainOptions?.viewMode === "synth" || chainOptions?.viewMode === "sampler" || chainOptions?.viewMode === "vocal" || chainOptions?.viewMode === "wam")) ? "false" : "true"}">FX Rack</button>` +
    `<button type="button" role="tab" class="fx-view-tab${(typeof chainOptions === "object" && chainOptions?.viewMode === "pedalboard") ? " is-active" : ""}" data-act="fx-view-mode" data-fx-view="pedalboard" aria-selected="${(typeof chainOptions === "object" && chainOptions?.viewMode === "pedalboard") ? "true" : "false"}">Pedalboard</button>` +
    `<button type="button" role="tab" class="fx-view-tab${(typeof chainOptions === "object" && chainOptions?.viewMode === "synth") ? " is-active" : ""}" data-act="fx-view-mode" data-fx-view="synth" aria-selected="${(typeof chainOptions === "object" && chainOptions?.viewMode === "synth") ? "true" : "false"}">Synth</button>` +
    `<button type="button" role="tab" class="fx-view-tab${(typeof chainOptions === "object" && chainOptions?.viewMode === "sampler") ? " is-active" : ""}" data-act="fx-view-mode" data-fx-view="sampler" aria-selected="${(typeof chainOptions === "object" && chainOptions?.viewMode === "sampler") ? "true" : "false"}">Sampler</button>` +
    `<button type="button" role="tab" class="fx-view-tab${(typeof chainOptions === "object" && chainOptions?.viewMode === "vocal") ? " is-active" : ""}" data-act="fx-view-mode" data-fx-view="vocal" aria-selected="${(typeof chainOptions === "object" && chainOptions?.viewMode === "vocal") ? "true" : "false"}">Vocal</button>` +
    `<button type="button" role="tab" class="fx-view-tab${(typeof chainOptions === "object" && chainOptions?.viewMode === "wam") ? " is-active" : ""}" data-act="fx-view-mode" data-fx-view="wam" aria-selected="${(typeof chainOptions === "object" && chainOptions?.viewMode === "wam") ? "true" : "false"}">WAM</button>` +
    `</div>` +
    // Header & Preset Bar
    `<header class="pro-fx-header">` +
    `<div class="pro-fx-title-row">` +
    `<span class="pro-fx-title">Pro Amp &amp; FX Strip</span>` +
    `<span class="pro-fx-track-name">${safeTrackName}</span>` +
    `<span class="pro-fx-status${!stripBypassed && activeCount > 0 ? " is-active" : ""}">${escapeHtml(badgeText)}</span>` +
    `</div>` +
    `<div class="pro-fx-preset-bar">` +
    `<label class="pro-fx-preset-label" for="${presetSelectId}">Studio Preset</label>` +
    `<select id="${presetSelectId}" class="pro-fx-preset-select" data-fx-preset-select data-track="${safeTrackId}" ` +
    `aria-label="${safeTrackName} Studio FX Preset">` +
    `<option value="custom" disabled${currentPreset === "flat" && activeModules ? " selected" : ""}>Custom</option>` +
    `<option value="flat"${!activeModules ? " selected" : ""}>Flat · Reset strip</option>` +
    presetGroupsHtml +
    `</select>` +
    `<button type="button" class="amp-ab-btn${abActive ? " is-b" : ""}" data-act="fx-ab" data-track="${safeTrackId}" aria-pressed="${abActive ? "true" : "false"}" title="Level-matched A/B compare (Processed vs Dry)">${abActive ? "A/B: Dry (B)" : "A/B: FX (A)"}</button>` +
    (canAudition
      ? '<button type="button" data-act="instrument-preview" title="Preview this sound through the current effects">Hear FX</button>'
      : "") +
    `</div>` +
    `<label class="dsp-mode"><input type="checkbox" data-fx-key="calibratedDSP" data-track="${safeTrackId}"${readBool(safeFx, "calibratedDSP") ? " checked" : ""}> Calibrated DSP <span>Updates filters, gate, distortion and stereo dynamics on this track. Levels may change.</span></label>` +
    `</header>` +
    // Rack Modules Grid
    renderTrustworthyMeterStrip({
      stripId: trackId,
      frame: (typeof chainOptions === "object" && chainOptions?.meterStrip?.frame) || {
        peakL: 0, peakR: 0, peakDbL: -120, peakDbR: -120,
        rmsL: 0, rmsR: 0, rmsDbL: -120, rmsDbR: -120,
        clippedL: false, clippedR: false, gainReductionDb: 0, correlation: 0,
      },
      clipMemory: (typeof chainOptions === "object" && chainOptions?.meterStrip?.clipMemory) || {
        clippedL: false, clippedR: false, maxPeakDbL: -120, maxPeakDbR: -120,
      },
      loudness: (typeof chainOptions === "object" && chainOptions?.meterStrip?.loudness) || null,
    }) +
    ((typeof chainOptions === "object" && chainOptions?.viewMode === "wam" && chainOptions?.wamHtml)
      ? chainOptions.wamHtml
      : (typeof chainOptions === "object" && chainOptions?.viewMode === "vocal" && chainOptions?.vocalHtml)
        ? chainOptions.vocalHtml
      : (typeof chainOptions === "object" && chainOptions?.viewMode === "sampler" && chainOptions?.samplerHtml)
        ? chainOptions.samplerHtml
        : (typeof chainOptions === "object" && chainOptions?.viewMode === "synth" && chainOptions?.synthHtml)
          ? chainOptions.synthHtml
          : (typeof chainOptions === "object" && chainOptions?.viewMode === "pedalboard")
            ? renderPedalboardSection(trackId, plugins ?? [], chainOptions)
            : renderDeviceChainSection(trackId, plugins ?? [], chainOptions)) +
    `<div class="pro-fx-grid">` +
    // 1. Amp & Cabinet Studio
    `<fieldset class="pro-fx-module pro-fx-module--amp${bypassAmp ? " is-bypassed" : ampActive ? " is-active" : " is-flat"}" data-pro-fx-section="amp">` +
    `<legend class="sr-only">Amp and Cabinet Studio</legend>` +
    `<div class="pro-fx-module-head">` +
    `<span class="pro-fx-led" aria-hidden="true"></span>` +
    `<span class="pro-fx-module-title">Amp &amp; Cab Studio</span>` +
    `<span class="amp-clip-pill" data-amp-clip-led="${safeTrackId}" title="Track input peak after trim">IN</span>` +
    `<button type="button" class="amp-reset-btn" data-amp-reset="${safeTrackId}" title="Reset amp and cabinet controls">Reset</button>` +
    renderBypassBtn(trackId, "bypassAmp", "Amp & Cab", bypassAmp) +
    renderHelpLink("./guide.html#amps", "Amp and Cabinet Studio guide") +
    `</div>` +
    `<div class="pro-fx-controls">` +
    renderSelectControl(trackId, trackName, domPrefix, "amp", "Amp Model", ampModel, AMP_MODELS) +
    `<div class="pro-fx-control-pair">` +
    renderSliderControl(trackId, trackName, domPrefix, safeFx, "ampInputTrimDb") +
    renderSliderControl(trackId, trackName, domPrefix, safeFx, "ampGain") +
    `</div>` +
    `<div class="pro-fx-control-pair amp-tone-stack">` +
    renderSliderControl(trackId, trackName, domPrefix, safeFx, "ampBass") +
    renderSliderControl(trackId, trackName, domPrefix, safeFx, "ampMid") +
    renderSliderControl(trackId, trackName, domPrefix, safeFx, "ampTreble") +
    `</div>` +
    `<div class="pro-fx-control-pair">` +
    renderSliderControl(trackId, trackName, domPrefix, safeFx, "ampMaster") +
    renderSliderControl(trackId, trackName, domPrefix, safeFx, "ampOutputDb") +
    `</div>` +
    `<div class="amp-cab-block" data-amp-cab-block>` +
    `<div class="amp-cab-head">` +
    renderSelectControl(trackId, trackName, domPrefix, "cabModel", "Cabinet", cabModel, CAB_MODELS) +
    `<label class="amp-cab-toggle"><input type="checkbox" data-fx-key="cabBypass" data-track="${safeTrackId}"${cabBypass ? " checked" : ""} /> Bypass Cab</label>` +
    `</div>` +
    renderSliderControl(trackId, trackName, domPrefix, safeFx, "cabMicPos") +
    `<div class="amp-ir-row">` +
    `<label class="amp-ir-upload-btn" title="Import a local WAV cabinet impulse response (up to 2 MB, 1.0 s)">` +
    `Import WAV IR<input type="file" accept=".wav,audio/wav,audio/x-wav" data-cab-ir-upload="${safeTrackId}" class="sr-only" />` +
    `</label>` +
    `<label class="amp-cab-toggle" title="Normalize impulse response energy to match built-in cabinets"><input type="checkbox" data-fx-key="cabIrNormalize" data-track="${safeTrackId}"${cabIrNormalize ? " checked" : ""} /> Normalize IR</label>` +
    (cabIrAssetId
      ? `<span class="amp-ir-name" data-cab-ir-name="${safeTrackId}">${escapeHtml(cabIrName || "Custom IR")}</span>` +
        `<button type="button" class="amp-reset-btn" data-cab-ir-clear="${safeTrackId}" title="Remove custom IR">Clear IR</button>`
      : `<span class="amp-ir-hint" data-cab-ir-name="${safeTrackId}">No custom IR loaded</span>`) +
    (cabModel === "custom-ir" && !cabinetIrRawBytes.has(cabIrAssetId)
      ? '<span class="amp-ir-hint" role="status">Custom IR unavailable. Import the WAV to restore it.</span>' : "") +
    `</div>` +
    `</div>` +
    `<details class="pro-fx-advanced"><summary>Signal chain &amp; amp notes</summary>` +
    `<p class="rack-tip">${escapeHtml((amps.find((a) => a.id === ampModel) ?? amps[0]).description)}</p>` +
    `<p class="rack-tip">Preamp Gain shapes saturation; Master drives power-stage warmth above 78%. Mic Position is a filter approximation (0% on-axis bright, 100% off-axis warm).</p>` +
    `<a href="./guide.html#amps" target="_blank" rel="noopener">Amp, Cabinet &amp; Feedback Guide ↗</a>` +
    `</details>` +
    `</div>` +
    `</fieldset>` +
    // 2. Studio Compressor
    `<fieldset class="pro-fx-module pro-fx-module--comp${bypassComp ? " is-bypassed" : compActive ? " is-active" : " is-flat"}" data-pro-fx-section="compressor">` +
    `<legend class="sr-only">Compressor</legend>` +
    `<div class="pro-fx-module-head">` +
    `<span class="pro-fx-led" aria-hidden="true"></span>` +
    `<span class="pro-fx-module-title">Compressor</span>` +
    renderBypassBtn(trackId, "bypassComp", "Compressor", bypassComp) +
    renderHelpLink("./guide.html#compressor", "Compressor guide") +
    `</div>` +
    `<div class="pro-fx-controls">` +
    renderSelectControl(
      trackId,
      trackName,
      domPrefix,
      "compModel",
      "Topology",
      compModel,
      COMP_MODELS,
    ) +
    `<div class="amp-gr-row" aria-label="Compressor gain reduction">` +
    `<span class="amp-gr-label">GR</span>` +
    `<div class="amp-gr-track"><div class="amp-gr-fill" data-gr-meter="${safeTrackId}" style="width:0%"></div></div>` +
    `<output class="amp-readout amp-gr-val" data-gr-readout="${safeTrackId}">0.0 dB</output>` +
    `</div>` +
    renderSliderControl(trackId, trackName, domPrefix, safeFx, "compression") +
    `<div class="pro-fx-control-pair">` +
    renderSliderControl(trackId, trackName, domPrefix, safeFx, "compThreshold") +
    renderSliderControl(trackId, trackName, domPrefix, safeFx, "compRatio") +
    `</div>` +
    `<details class="pro-fx-advanced"><summary>Attack, release &amp; makeup</summary><div class="pro-fx-control-pair">` +
    renderSliderControl(trackId, trackName, domPrefix, safeFx, "compAttack") +
    renderSliderControl(trackId, trackName, domPrefix, safeFx, "compRelease") +
    renderSliderControl(trackId, trackName, domPrefix, safeFx, "compMakeup") +
    `</div></details>` +
    `</div>` +
    `</fieldset>` +
    // 3. 4-Band EQ & Filters
    `<fieldset class="pro-fx-module pro-fx-module--eq${bypassEq ? " is-bypassed" : eqActive ? " is-active" : " is-flat"}" data-pro-fx-section="eq">` +
    `<legend class="sr-only">4-Band EQ and Filters</legend>` +
    `<div class="pro-fx-module-head">` +
    `<span class="pro-fx-led" aria-hidden="true"></span>` +
    `<span class="pro-fx-module-title">Parametric EQ &amp; Filters</span>` +
    renderBypassBtn(trackId, "bypassEq", "EQ", bypassEq) +
    renderHelpLink("./guide.html#eq", "EQ and Filters guide") +
    `</div>` +
    `<div class="pro-fx-controls">` +
    renderEqResponseSvg(safeFx) +
    `<div class="pro-fx-control-pair">` +
    renderSliderControl(trackId, trackName, domPrefix, safeFx, "hpf") +
    renderSliderControl(trackId, trackName, domPrefix, safeFx, "lpf") +
    `</div>` +
    `<div class="pro-fx-eq-bands">` +
    renderSliderControl(trackId, trackName, domPrefix, safeFx, "low") +
    renderSliderControl(trackId, trackName, domPrefix, safeFx, "mid") +
    `<details class="pro-fx-advanced"><summary>Mid frequency, Q &amp; presence</summary><div class="pro-fx-control-pair">` +
    renderSliderControl(trackId, trackName, domPrefix, safeFx, "midFreq") +
    renderSliderControl(trackId, trackName, domPrefix, safeFx, "midQ") +
    `</div>` +
    renderSliderControl(trackId, trackName, domPrefix, safeFx, "presence") +
    renderSliderControl(trackId, trackName, domPrefix, safeFx, "presenceHz") +
    `</details>` +
    renderSliderControl(trackId, trackName, domPrefix, safeFx, "high") +
    `</div>` +
    `</div>` +
    `</fieldset>` +
    // 4. Modulation, Space & Color
    `<fieldset class="pro-fx-module pro-fx-module--space${bypassSpace ? " is-bypassed" : modSpaceActive ? " is-active" : " is-flat"}" data-pro-fx-section="space">` +
    `<legend class="sr-only">Modulation, Space and Color</legend>` +
    `<div class="pro-fx-module-head">` +
    `<span class="pro-fx-led" aria-hidden="true"></span>` +
    `<span class="pro-fx-module-title">Mod, Space &amp; Color</span>` +
    renderBypassBtn(trackId, "bypassSpace", "Mod & Space", bypassSpace) +
    `<span class="pro-fx-help-group">` +
    renderHelpLink("./guide.html#saturation", "Tape saturation guide") +
    renderHelpLink("./guide.html#delay", "Delay guide") +
    renderHelpLink("./guide.html#reverb", "Reverb guide") +
    `</span>` +
    `</div>` +
    `<div class="pro-fx-controls">` +
    `<div class="pro-fx-subgroup">` +
    `<div class="pro-fx-subhead"><span>Color &amp; Mod</span></div>` +
    renderSliderControl(trackId, trackName, domPrefix, safeFx, "tape") +
    renderToggleControl(
      trackId,
      trackName,
      domPrefix,
      "tapeAutoGain",
      "Tape level match",
      tapeAutoGain,
      `${domPrefix}-tapeAutoGain-note`,
    ) +
    `<p id="${domPrefix}-tapeAutoGain-note" class="rack-tip">Calibrated at −12 dBFS. Enabling this may raise volume. Turn down your monitors first.</p>` +
    `<div class="pro-fx-control-pair">` +
    renderSliderControl(trackId, trackName, domPrefix, safeFx, "chorus") +
    renderSliderControl(trackId, trackName, domPrefix, safeFx, "phaser") +
    `</div>` +
    `</div>` +
    `<div class="pro-fx-subgroup">` +
    `<div class="pro-fx-subhead"><span>Delay &amp; Space</span></div>` +
    renderToggleControl(trackId, trackName, domPrefix, "delaySync", "Tempo-Sync Delay", delaySync) +
    `<div class="pro-fx-control-pair">` +
    renderSliderControl(trackId, trackName, domPrefix, safeFx, "delayMix") +
    (delaySync
      ? renderSelectControl(trackId, trackName, domPrefix, "delayDivision", "Sync Division", delayDivision, DELAY_DIVISIONS)
      : renderSliderControl(trackId, trackName, domPrefix, safeFx, "delayTime")) +
    `</div>` +
    renderSliderControl(
      trackId,
      trackName,
      domPrefix,
      safeFx,
      "delayFeedback",
    ) +
    renderSliderControl(trackId, trackName, domPrefix, safeFx, "reverb") +
    `</div>` +
    `<div class="pro-fx-footer">` +
    renderToggleControl(
      trackId,
      trackName,
      domPrefix,
      "limiter",
      "Output Limiter",
      limiterOn,
    ) +
    `</div>` +
    `</div>` +
    `</fieldset>` +
    `</div>` +
    `</section>`
  );
}
