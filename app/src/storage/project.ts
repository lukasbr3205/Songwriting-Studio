import { validateVocalSuiteSettings, type VocalSuiteSettings } from "../audio/vocalEffectsEngine.ts";
import { isWamTypeId, validateWamSavedParams, WAM_TYPE_ID_PATTERN, type WamParamPrimitive } from "../audio/wam/wamAllowlist.ts";
import { validateSamplerPatch, type SamplerPatch } from "../audio/samplerEngine.ts";
import { validateSynthPatch, type SynthPatch } from "../audio/synthEngine.ts";
// Project model (schema v2) with validation and migration.
// Positions/durations are integer ticks (PPQ per quarter note). Tempo and meter live in maps
// so playback, rendering and MIDI export all read the same source of truth.
import { parseChord, pitchClass } from "../theory/chords.ts";
import { isValidPattern } from "../theory/pattern.ts";
import { MAX_PLUGINS_PER_TRACK } from "../audio/plugin/budget.ts";
import {
  DEVICE_TYPE_ID_RE,
  defaultPluginRegistry,
  validateParamsAgainstDefinition,
  type PluginAssetRef,
  type PluginInstance,
  type PluginParamValue,
} from "../audio/plugin/index.ts";
export type { PluginAssetRef, PluginInstance, PluginParamValue };

export const PPQ = 480;
export const PROJECT_VERSION = 2;
// Read old sessions up to their original ceiling. The tighter authoring
// limits in audio/plugin/budget.ts only apply to new insertions.
export const MAX_TRACK_PLUGINS = 32;

export interface Note { tick: number; durationTicks: number; pitch: number; velocity: number }
interface ClipBase { id: string; startTick: number; lengthTicks: number; name?: string }
export interface MidiClip extends ClipBase { kind: "midi"; notes: Note[] }
export type FadeCurve = "equal-power" | "linear";
export type LatencySource = "measured" | "reported" | "estimated" | "manual";
export interface AudioClip extends ClipBase {
  kind: "audio";
  audioId: string;
  offsetSeconds: number;
  /** Tempo (BPM) when this audio take was recorded/anchored (informational; audio is never implicitly stretched). */
  recordedBpm?: number;
  /** Decoded source audio length in seconds, when known. */
  sourceDurationSeconds?: number;
  /** Stable identifier for a recorded take (independent of track name). */
  takeId?: string;
  /** Track ID that originated this take (ownership by ID, not name). */
  parentTrackId?: string;
  /** Comp lane group ID linking takes and their composite lane. */
  compGroupId?: string;
  /** 1-based loop/recording pass number. */
  passNumber?: number;
  /** Epoch ms timestamp when the take was recorded. */
  recordedAt?: number;
  /** Hidden from active take-lane view (still preserved in project). */
  hidden?: boolean;
  /** Soft-discarded take (silent in playback, recoverable until purged). */
  discarded?: boolean;
  /** Non-destructive fade-in duration in milliseconds (0..500). */
  fadeInMs?: number;
  /** Non-destructive fade-out duration in milliseconds (0..500). */
  fadeOutMs?: number;
  /** Crossfade curve ("equal-power" for uncorrelated takes, "linear" for correlated same-source splits). */
  fadeCurve?: FadeCurve;
  /** Applied input offset compensation in ms (+ms = input arrived late, advances offsetSeconds). */
  offsetCompensationMs?: number;
  /** How latency compensation was obtained ("measured" | "reported" | "estimated" | "manual"). */
  latencySource?: LatencySource;
  /** Intentional pitch frame offsets are scoped to this crop of this take. */
  vocalOverrides?: { offset: number; frames: number[] };
}
export interface PickingStepSpec {
  /** String tokens ("1".."6", "B", "A"). Empty array = explicit rest. */
  tokens: string[];
  /** Optional explicit MIDI velocity override (1..127). */
  velocity?: number;
  /** Optional accent flag (+12 when true, 0 when false, auto downbeat when undefined). */
  accent?: boolean;
  /** Optional sustain length multiplier in steps (1..16). */
  sustainSteps?: number;
}

export interface SavedPickingPattern {
  id: string;
  name: string;
  pattern: string;
  stepTicks: number;
  steps?: PickingStepSpec[];
  meterHint?: "4/4" | "6/8" | "3/4";
}

/** A chord event; `tick` is relative to the clip start, `symbol` is e.g. "Cmaj7" or "F/A". */
export interface ChordEvent {
  tick: number;
  durationTicks: number;
  symbol: string;
  /** Six guitar frets (low E to high e), -1 = mute, 0 = open, 1..24 relative to capo. */
  frets?: number[];
  /** Capo fret 0..12. */
  capo?: number;
  /** "strum" or a valid fingerstyle picking pattern. */
  pattern?: string;
  /** Picking subdivision in integer project ticks. */
  stepTicks?: number;
  /** Written chord shape name when using a capo (e.g. "C" for capo 2 sounding "D"). */
  writtenSymbol?: string;
  /** User-selected root override for ambiguous voicings (e.g. "A" on C6/Am7). */
  rootOverride?: string;
  /** Optional structured per-step velocity/accent/sustain specs aligned 1:1 with pattern. */
  pickingSteps?: PickingStepSpec[];
  /** Optional reference to a named saved variation in Project.pickingPatterns. */
  patternId?: string;
}
export interface ChordClip extends ClipBase { kind: "chord"; section?: string; vocalKey?: { root: string; mode: Mode }; chords: ChordEvent[] }
export type Clip = MidiClip | AudioClip | ChordClip;

export type TrackKind = "midi" | "drum" | "audio" | "chord";
export const effectRanges = {
  hpf: [0, 400], low: [-12, 12], mid: [-12, 12], midFreq: [200, 6000], midQ: [0.3, 8], high: [-12, 12],
  drive: [0, 100], compression: [0, 100], chorus: [0, 100], delay: [0, 100], reverb: [0, 100],
  presence: [-12, 12], presenceHz: [1000, 8000],
  ampGain: [0, 100], ampInputTrimDb: [-18, 18], ampBass: [-12, 12], ampMid: [-12, 12],
  ampTreble: [-12, 12], ampMaster: [0, 100], ampOutputDb: [-18, 18], cabMicPos: [0, 100],
  compThreshold: [-48, 0], compRatio: [1, 20],
  compAttack: [0.001, 0.1], compRelease: [0.05, 0.8], compMakeup: [0, 12],
  lpf: [1200, 20000], tape: [0, 100], delayTime: [0.05, 0.8], delayFeedback: [0, 0.75],
  delayMix: [0, 100], phaser: [0, 100],
} as const;
export const AMP_MODEL_IDS = [
  "off", "clean-twin", "tweed-crunch", "blues-breakup", "brit-stack", "modern-high-gain", "acoustic-preamp", "bass-svt",
] as const;
export const CAB_MODEL_IDS = [
  "auto", "off", "1x12-open", "2x12-open", "4x12-closed", "8x10-bass", "acoustic-di", "custom-ir",
] as const;
export type CabModelId = (typeof CAB_MODEL_IDS)[number];
export const COMP_MODEL_IDS = ["vca", "opto", "fet"] as const;
export const DELAY_DIVISIONS = ["1/4", "1/8", "1/8d", "1/16", "1/4t"] as const;
export type DelayDivision = (typeof DELAY_DIVISIONS)[number];
export type Effects = Partial<Record<keyof typeof effectRanges, number>> & {
  amp?: (typeof AMP_MODEL_IDS)[number];
  compModel?: (typeof COMP_MODEL_IDS)[number];
  limiter?: boolean;
  delaySync?: boolean;
  delayDivision?: DelayDivision;
  /** Explicit opt-in for calibrated strip and insert processing on this channel. */
  calibratedDSP?: boolean;
  tapeAutoGain?: boolean;
  bypassEq?: boolean;
  bypassComp?: boolean;
  bypassAmp?: boolean;
  bypassSpace?: boolean;
  bypassMod?: boolean;
  cabModel?: CabModelId;
  cabBypass?: boolean;
  cabIrAssetId?: string;
  cabIrName?: string;
  cabIrNormalize?: boolean;
};

export const AUTOMATION_PARAMS = ["gainDb", "pan", "sendRoom", "sendDelay"] as const;
// An EQ8 exposes 25 targets (frequency, gain and Q per band, plus output).
export const MAX_AUTOMATION_LANES = AUTOMATION_PARAMS.length + MAX_PLUGINS_PER_TRACK * 25;
export const MAX_POINTS_PER_LANE = 2_000;
// Keep the former 36-lane worst case while allowing points across more targets.
export const MAX_AUTOMATION_POINTS_PER_TRACK = 72_000;
export type BuiltinAutomationParam = (typeof AUTOMATION_PARAMS)[number];
export type PluginAutomationParam = `plugin:${string}:${string}`;
export type AutomationParam = BuiltinAutomationParam | PluginAutomationParam;
export const AUTOMATION_PARAM_RANGES: Record<BuiltinAutomationParam, readonly [number, number]> = {
  gainDb: [-60, 12],
  pan: [-1, 1],
  sendRoom: [0, 100],
  sendDelay: [0, 100],
};

export function isBuiltinAutomationParam(param: string): param is BuiltinAutomationParam {
  return (AUTOMATION_PARAMS as readonly string[]).includes(param);
}

export function makePluginAutomationParam(instanceId: string, paramId: string): PluginAutomationParam {
  return `plugin:${instanceId}:${paramId}`;
}

export function parsePluginAutomationParam(
  param: string,
): { instanceId: string; paramId: string } | null {
  if (!param.startsWith("plugin:")) return null;
  const rest = param.slice("plugin:".length);
  // Older projects permit colons in instance IDs. Parameter IDs are the last segment.
  const sep = rest.lastIndexOf(":");
  if (sep <= 0 || sep >= rest.length - 1) return null;
  const instanceId = rest.slice(0, sep);
  const paramId = rest.slice(sep + 1);
  if (!instanceId.trim() || instanceId.length > 128 || !paramId.trim() || paramId.length > 64) return null;
  return { instanceId, paramId };
}
export type AutomationCurve = "linear" | "hold";
export interface AutomationPoint {
  tick: number;
  value: number;
  curve?: AutomationCurve;
}
export interface AutomationLane {
  param: AutomationParam;
  enabled?: boolean;
  points: AutomationPoint[];
}

/** Count before validating individual points so oversized imports fail early. */
export function countAutomationPoints(lanes: readonly unknown[]): number {
  let total = 0;
  for (const lane of lanes) {
    if (isObj(lane) && Array.isArray(lane.points)) total += lane.points.length;
  }
  return total;
}

export const RETURN_BUS_IDS = ["room", "delay"] as const;
export type ReturnBusId = (typeof RETURN_BUS_IDS)[number];
export interface TrackSend {
  target: ReturnBusId;
  level: number;
  preFader?: boolean;
}
export interface BusConfig {
  id: "group" | "room" | "delay";
  name: string;
  gainDb: number;
  pan: number;
  mute: boolean;
  solo: boolean;
  output?: string;
  fx?: Effects;
}
export interface MasterBusConfig {
  gainDb: number;
  limiter?: boolean;
  fx?: Effects;
}
export interface ProjectMixer {
  group?: BusConfig;
  room?: BusConfig;
  delay?: BusConfig;
  master?: MasterBusConfig;
}
export interface WamInstrumentSlot {
  instanceId: string;
  typeId: string;
  stateVersion: number;
  enabled: boolean;
  params: Record<string, WamParamPrimitive>;
  label?: string;
}

export interface Track {
  fx?: Effects;
  id: string;
  name: string;
  kind: TrackKind;
  instrument: string;
  color?: string;
  gainDb: number;
  pan: number;
  mute: boolean;
  solo: boolean;
  clips: Clip[];
  /** Comp lane group ID when this track is a take or composite lane. */
  compGroupId?: string;
  /** True when this track is a non-destructive composite lane. */
  isComp?: boolean;
  /** Active take ID associated with this track. */
  activeTakeId?: string;
  /** Armed for recording. */
  armed?: boolean;
  /** Pre-insert input trim in dB (-24..+24). */
  inputTrimDb?: number;
  /** Output destination bus ID ("master" or "group"). Defaults to "master". */
  outputBus?: string;
  /** Solo isolate: stays audible when other tracks are soloed. */
  soloIsolate?: boolean;
  /** Aux sends to shared Room and Delay returns. */
  sends?: TrackSend[];
  /** Tick-based automation lanes (volume, pan, sends). */
  automation?: AutomationLane[];
  /** Global click-free bypass for this track's insert chain. */
  fxBypass?: boolean;
  /** Ordered extensible insert device instances (Wave 01+ plugin architecture). */
  plugins?: PluginInstance[];
  /** Wave 07 per-track expressive synthesizer patch (optional, v2 backward-compatible). */
  synthPatch?: SynthPatch;
  /** Wave 08 per-track local multisample patch (optional, v2 backward-compatible). */
  samplerPatch?: SamplerPatch;
  /** Wave 09 per-track singer-first vocal production settings (optional, v2 backward-compatible). */
  vocalSuite?: VocalSuiteSettings;
  wamInstrument?: WamInstrumentSlot;
}
export interface TempoChange { tick: number; bpm: number }
export interface TimeSignature { tick: number; numerator: number; denominator: number }
export interface SectionMarker { id: string; name: string; startTick: number; color?: string }
export type Mode = "major" | "minor";

export interface Project {
  version: 2;
  id: string;
  name: string;
  key: string;
  mode: Mode;
  ppq: typeof PPQ;
  tempoMap: TempoChange[];
  timeSignatures: TimeSignature[];
  tracks: Track[];
  /** Named arrangement section markers (e.g. Verse, Chorus, Bridge) ordered by startTick. */
  sections?: SectionMarker[];
  /** Uncommitted Melody Builder notes, relative to the selected section. Never played by the arrangement. */
  melodyDraft?: {
    instrument: string;
    mode: string;
    key?: string;
    trackId?: string;
    clipId?: string;
    compareClipId?: string;
    activeHarmonySlot?: "A" | "B";
    locked?: boolean;
    stepTicks?: number;
    notes: Note[];
  };
  /** Saved named fingerstyle pattern variations carried with the project. */
  pickingPatterns?: SavedPickingPattern[];
  /** Shared group bus, room/delay returns, and master bus configuration. */
  mixer?: ProjectMixer;
}

export const LIMITS = {
  bpm: [20, 400], gainDb: [-60, 12], pan: [-1, 1], numerator: [1, 32],
  denominators: [1, 2, 4, 8, 16, 32], maxTick: PPQ * 4 * 9999,
  tracks: 128, clipsPerTrack: 5000, notesPerClip: 50000, chordsPerClip: 2000, tempoChanges: 1000,
  sections: 200,
  maxCapo: 12, maxFret: 24, maxPatternLength: 200, minStepTicks: 30,
} as const;

export function newProject(id: string, name = "Untitled"): Project {
  if (!id.trim()) throw new Error("Project id required");
  return {
    version: 2, id, name, key: "D", mode: "major", ppq: PPQ,
    tempoMap: [{ tick: 0, bpm: 80 }],
    timeSignatures: [{ tick: 0, numerator: 4, denominator: 4 }],
    tracks: [],
  };
}

export const beatTicks = (ts: TimeSignature) => (PPQ * 4) / ts.denominator;
export const barTicks = (ts: TimeSignature) => ts.numerator * beatTicks(ts);

export class ProjectValidationError extends Error {
  readonly issues: string[];
  constructor(issues: string[]) {
    const shown = issues.slice(0, 20).map((i) => "  - " + i).join("\n");
    const more = issues.length > 20 ? `\n  …and ${issues.length - 20} more` : "";
    super(`Invalid project (${issues.length} problem${issues.length === 1 ? "" : "s"}):\n${shown}${more}`);
    this.name = "ProjectValidationError";
    this.issues = issues;
  }
}

type Raw = Record<string, unknown>;
const isObj = (v: unknown): v is Raw => typeof v === "object" && v !== null && !Array.isArray(v);

const DEFAULT_INSTRUMENT: Record<string, string> = { midi: "piano", drum: "drums", audio: "audio", chord: "pad" };

/** Upgrade older project JSON to the current shape (no validation; parseProject validates afterwards). */
export function migrateProject(input: unknown): unknown {
  if (!isObj(input)) return input;
  let p: Raw = { ...input };
  if (p.version === 1) {
    const { bpm, ...rest } = p;
    p = {
      ...rest, version: 2, mode: rest.mode ?? "major",
      tempoMap: [{ tick: 0, bpm }],
      timeSignatures: [{ tick: 0, numerator: 4, denominator: 4 }],
      tracks: Array.isArray(p.tracks)
        ? p.tracks.map((t) => (isObj(t) ? { instrument: (Object.hasOwn(DEFAULT_INSTRUMENT, String(t.kind)) ? DEFAULT_INSTRUMENT[String(t.kind)] : "piano"), ...t } : t))
        : p.tracks,
    };
  }
  return p;
}

class Issues {
  list: string[] = [];
  add(path: string, msg: string) { this.list.push(`${path}: ${msg}`); }
  int(path: string, v: unknown, min: number, max: number): v is number {
    if (typeof v !== "number" || !Number.isInteger(v) || v < min || v > max) {
      this.add(path, `expected integer ${min}–${max}, got ${show(v)}`); return false;
    }
    return true;
  }
  num(path: string, v: unknown, min: number, max: number): v is number {
    if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max) {
      this.add(path, `expected number ${min}–${max}, got ${show(v)}`); return false;
    }
    return true;
  }
  str(path: string, v: unknown, max = 200): v is string {
    if (typeof v !== "string" || !v.trim() || v.length > max) {
      this.add(path, `expected non-empty text up to ${max} characters, got ${show(v)}`); return false;
    }
    return true;
  }
  bool(path: string, v: unknown): v is boolean {
    if (typeof v !== "boolean") { this.add(path, `expected true or false, got ${show(v)}`); return false; }
    return true;
  }
}
const show = (v: unknown) => { const s = JSON.stringify(v); return s === undefined ? String(v) : s.length > 40 ? s.slice(0, 37) + "…" : s; };

export type ValidationResult = { ok: true; project: Project } | { ok: false; issues: string[] };

const pluginStateEncoder = new TextEncoder();

// Validate before migrations and before copying opaque device state. Count the
// actual serialized UTF-8 bytes, including property names and JSON escapes.
function readPluginParams(value: unknown, path: string, e: Issues): Record<string, PluginParamValue> | undefined {
  if (!isObj(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) {
    e.add(path, "expected a plain object");
    return;
  }
  const keys = Object.keys(value);
  if (keys.length > 128) {
    e.add(path, "too many parameters (max 128)");
    return;
  }
  for (const key of keys) {
    if (key.length > 64) {
      e.add(path, "parameter key exceeds 64 characters");
      return;
    }
    const v = value[key];
    if (typeof v === "string") {
      if (v.length <= 4096) continue;
      e.add(path + "." + key, "string value exceeds 4096 characters");
      return;
    }
    if (typeof v !== "boolean" && !Number.isFinite(v)) {
      e.add(path + "." + key, "must be a finite number, boolean, or string");
      return;
    }
  }
  // Object spread preserves own keys such as "__proto__" as plain data.
  const params = { ...value } as Record<string, PluginParamValue>;
  if (pluginStateEncoder.encode(JSON.stringify(params)).byteLength > 32 * 1024) {
    e.add(path, "device parameters exceed 32 KiB");
    return;
  }
  return params;
}

function validateNotes(input: unknown, cp: string, len: number, e: Issues): Note[] {
  if (!Array.isArray(input)) { e.add(`${cp}.notes`, "expected an array"); return []; }
  if (input.length > LIMITS.notesPerClip) { e.add(`${cp}.notes`, `too many notes (max ${LIMITS.notesPerClip})`); return []; }
  const notes: Note[] = [];
  input.forEach((n, k) => {
    const np = `${cp}.notes[${k}]`;
    if (!isObj(n)) return e.add(np, "expected an object");
    const a = e.int(`${np}.tick`, n.tick, 0, LIMITS.maxTick);
    const b = e.int(`${np}.durationTicks`, n.durationTicks, 1, LIMITS.maxTick);
    const pOk = e.int(`${np}.pitch`, n.pitch, 0, 127);
    const vOk = e.int(`${np}.velocity`, n.velocity, 1, 127);
    if (a && b && (n.tick as number) + (n.durationTicks as number) > len) e.add(np, `ends at tick ${(n.tick as number) + (n.durationTicks as number)}, past the clip length of ${len} (note ticks are relative to the clip start)`);
    if (a && b && pOk && vOk) notes.push({ tick: n.tick as number, durationTicks: n.durationTicks as number, pitch: n.pitch as number, velocity: n.velocity as number });
  });
  return notes;
}

export function validateProject(input: unknown): ValidationResult {
  const e = new Issues();
  const raw = migrateProject(input);
  if (!isObj(raw)) return { ok: false, issues: ["project: expected a JSON object"] };

  const v = raw.version;
  if (typeof v !== "number" || !Number.isInteger(v) || v < 1) e.add("version", `missing or invalid (got ${show(v)})`);
  else if (v > PROJECT_VERSION) e.add("version", `${v} is newer than this app supports (${PROJECT_VERSION}); update the app before opening this project`);

  e.str("id", raw.id, 128);
  e.str("name", raw.name);
  if (e.str("key", raw.key, 3)) { try { pitchClass(raw.key); } catch { e.add("key", `not a note name: ${show(raw.key)}`); } }
  if (raw.mode !== "major" && raw.mode !== "minor") e.add("mode", `expected "major" or "minor", got ${show(raw.mode)}`);
  if (raw.ppq !== PPQ) e.add("ppq", `expected ${PPQ}, got ${show(raw.ppq)}`);

  // tempo map
  const tempoMap: TempoChange[] = [];
  if (!Array.isArray(raw.tempoMap) || raw.tempoMap.length === 0) e.add("tempoMap", "expected at least one entry, e.g. [{ tick: 0, bpm: 90 }]");
  else if (raw.tempoMap.length > LIMITS.tempoChanges) e.add("tempoMap", `too many entries (max ${LIMITS.tempoChanges})`);
  else for (let i = 0; i < raw.tempoMap.length; i++) {
    const t = raw.tempoMap[i];
    const p = `tempoMap[${i}]`;
    if (!isObj(t)) { e.add(p, "expected an object"); continue; }
    const okT = e.int(`${p}.tick`, t.tick, 0, LIMITS.maxTick);
    const okB = e.num(`${p}.bpm`, t.bpm, LIMITS.bpm[0], LIMITS.bpm[1]);
    if (okT && okB) {
      if (i === 0 && t.tick !== 0) e.add(`${p}.tick`, "first tempo entry must start at tick 0");
      if (tempoMap.length && (t.tick as number) <= tempoMap[tempoMap.length - 1].tick) e.add(`${p}.tick`, "tempo changes must be in strictly increasing tick order");
      tempoMap.push({ tick: t.tick as number, bpm: t.bpm as number });
    }
  }

  // time signatures
  const timeSignatures: TimeSignature[] = [];
  if (!Array.isArray(raw.timeSignatures) || raw.timeSignatures.length === 0) e.add("timeSignatures", "expected at least one entry, e.g. [{ tick: 0, numerator: 4, denominator: 4 }]");
  else if (raw.timeSignatures.length > LIMITS.tempoChanges) e.add("timeSignatures", `too many entries (max ${LIMITS.tempoChanges})`);
  else for (let i = 0; i < raw.timeSignatures.length; i++) {
    const t = raw.timeSignatures[i];
    const p = `timeSignatures[${i}]`;
    if (!isObj(t)) { e.add(p, "expected an object"); continue; }
    const okT = e.int(`${p}.tick`, t.tick, 0, LIMITS.maxTick);
    const okN = e.int(`${p}.numerator`, t.numerator, LIMITS.numerator[0], LIMITS.numerator[1]);
    const okD = (LIMITS.denominators as readonly number[]).includes(t.denominator as number);
    if (!okD) e.add(`${p}.denominator`, `expected one of ${LIMITS.denominators.join(", ")}, got ${show(t.denominator)}`);
    if (okT && okN && okD) {
      const ts = { tick: t.tick as number, numerator: t.numerator as number, denominator: t.denominator as number };
      if (i === 0 && ts.tick !== 0) e.add(`${p}.tick`, "first time signature must start at tick 0");
      if (timeSignatures.length) {
        const prev = timeSignatures[timeSignatures.length - 1];
        if (ts.tick <= prev.tick) e.add(`${p}.tick`, "time signature changes must be in strictly increasing tick order");
        else if ((ts.tick - prev.tick) % barTicks(prev) !== 0) e.add(`${p}.tick`, `must fall on a bar line of the previous ${prev.numerator}/${prev.denominator} section (a multiple of ${barTicks(prev)} ticks after tick ${prev.tick})`);
      }
      timeSignatures.push(ts);
    }
  }

  // tracks
  const tracks: Track[] = [];
  const trackIds = new Map<string, number>();
  const clipIds = new Map<string, string>();
  if (!Array.isArray(raw.tracks)) e.add("tracks", "expected an array");
  else if (raw.tracks.length > LIMITS.tracks) e.add("tracks", `too many tracks (max ${LIMITS.tracks})`);
  else raw.tracks.forEach((t, i) => {
    const p = `tracks[${i}]`;
    if (!isObj(t)) return e.add(p, "expected an object");
    const okId = e.str(`${p}.id`, t.id, 128);
    if (okId) {
      if (trackIds.has(t.id as string)) e.add(`${p}.id`, `duplicate track id ${show(t.id)} (also used by tracks[${trackIds.get(t.id as string)}])`);
      else trackIds.set(t.id as string, i);
    }
    e.str(`${p}.name`, t.name);
    const kindOk = t.kind === "midi" || t.kind === "drum" || t.kind === "audio" || t.kind === "chord";
    if (!kindOk) e.add(`${p}.kind`, `expected "midi", "drum", "audio" or "chord", got ${show(t.kind)}`);
    e.str(`${p}.instrument`, t.instrument, 64);
    if (t.color !== undefined && (typeof t.color !== "string" || !/^#[0-9a-fA-F]{6}$/.test(t.color))) e.add(`${p}.color`, `expected a hex colour like "#4f8cff", got ${show(t.color)}`);
    e.num(`${p}.gainDb`, t.gainDb, LIMITS.gainDb[0], LIMITS.gainDb[1]);
    e.num(`${p}.pan`, t.pan, LIMITS.pan[0], LIMITS.pan[1]);
    e.bool(`${p}.mute`, t.mute);
    e.bool(`${p}.solo`, t.solo);

    const fx: Effects = {};
    if (t.fx !== undefined) {
      if (!isObj(t.fx)) e.add(p + ".fx", "expected an object");
      else {
        for (const key of Object.keys(effectRanges) as (keyof typeof effectRanges)[]) {
          const value = Object.hasOwn(t.fx, key) ? t.fx[key] : undefined;
          const [min, max] = effectRanges[key];
          if (value !== undefined && e.num(p + ".fx." + key, value, min, max)) fx[key] = value;
        }
        if (Object.hasOwn(t.fx, "amp") && t.fx.amp !== undefined) {
          if (typeof t.fx.amp === "string" && (AMP_MODEL_IDS as readonly string[]).includes(t.fx.amp)) {
            fx.amp = t.fx.amp as Effects["amp"];
          } else e.add(p + ".fx.amp", `invalid amp model ${show(t.fx.amp)}`);
        }
        if (Object.hasOwn(t.fx, "compModel") && t.fx.compModel !== undefined) {
          if (typeof t.fx.compModel === "string" && (COMP_MODEL_IDS as readonly string[]).includes(t.fx.compModel)) {
            fx.compModel = t.fx.compModel as Effects["compModel"];
          } else e.add(p + ".fx.compModel", `invalid compressor model ${show(t.fx.compModel)}`);
        }
        if (Object.hasOwn(t.fx, "limiter") && t.fx.limiter !== undefined) {
          if (typeof t.fx.limiter === "boolean") fx.limiter = t.fx.limiter;
          else e.add(p + ".fx.limiter", `expected a boolean, got ${show(t.fx.limiter)}`);
        }
        if (Object.hasOwn(t.fx, "delaySync") && t.fx.delaySync !== undefined) {
          if (typeof t.fx.delaySync === "boolean") fx.delaySync = t.fx.delaySync;
          else e.add(p + ".fx.delaySync", `expected a boolean, got ${show(t.fx.delaySync)}`);
        }
        if (Object.hasOwn(t.fx, "delayDivision") && t.fx.delayDivision !== undefined) {
          if (typeof t.fx.delayDivision === "string" && (DELAY_DIVISIONS as readonly string[]).includes(t.fx.delayDivision)) {
            fx.delayDivision = t.fx.delayDivision as DelayDivision;
          } else e.add(p + ".fx.delayDivision", `invalid delay division ${show(t.fx.delayDivision)}`);
        }
        for (const bKey of ["calibratedDSP", "tapeAutoGain", "bypassEq", "bypassComp", "bypassAmp", "bypassSpace", "bypassMod", "cabBypass", "cabIrNormalize"] as const) {
          if (Object.hasOwn(t.fx, bKey) && t.fx[bKey] !== undefined) {
            if (typeof t.fx[bKey] === "boolean") fx[bKey] = t.fx[bKey] as boolean;
            else e.add(`${p}.fx.${bKey}`, `expected a boolean, got ${show(t.fx[bKey])}`);
          }
        }
        if (Object.hasOwn(t.fx, "cabModel") && t.fx.cabModel !== undefined) {
          if (typeof t.fx.cabModel === "string" && (CAB_MODEL_IDS as readonly string[]).includes(t.fx.cabModel)) {
            fx.cabModel = t.fx.cabModel as CabModelId;
          } else e.add(p + ".fx.cabModel", `invalid cabinet model ${show(t.fx.cabModel)}`);
        }
        if (Object.hasOwn(t.fx, "cabIrAssetId") && t.fx.cabIrAssetId !== undefined) {
          if (e.str(p + ".fx.cabIrAssetId", t.fx.cabIrAssetId, 128)) fx.cabIrAssetId = t.fx.cabIrAssetId;
        }
        if (Object.hasOwn(t.fx, "cabIrName") && t.fx.cabIrName !== undefined) {
          if (e.str(p + ".fx.cabIrName", t.fx.cabIrName, 120)) fx.cabIrName = t.fx.cabIrName;
        }
      }
    }

    const clips: Clip[] = [];
    if (!Array.isArray(t.clips)) e.add(`${p}.clips`, "expected an array");
    else if (t.clips.length > LIMITS.clipsPerTrack) e.add(`${p}.clips`, `too many clips (max ${LIMITS.clipsPerTrack})`);
    else t.clips.forEach((c, j) => {
      const cp = `${p}.clips[${j}]`;
      if (!isObj(c)) return e.add(cp, "expected an object");
      if (e.str(`${cp}.id`, c.id, 128)) {
        const prev = clipIds.get(c.id as string);
        if (prev) e.add(`${cp}.id`, `duplicate clip id ${show(c.id)} (also used at ${prev}); clip ids must be unique across the whole project`);
        else clipIds.set(c.id as string, cp);
      }
      const okS = e.int(`${cp}.startTick`, c.startTick, 0, LIMITS.maxTick);
      const okL = e.int(`${cp}.lengthTicks`, c.lengthTicks, 1, LIMITS.maxTick);
      const expected = { midi: "midi", drum: "midi", audio: "audio", chord: "chord" }[t.kind as string];
      if (kindOk && c.kind !== expected) { e.add(`${cp}.kind`, `a "${t.kind}" track can only hold "${expected}" clips, got ${show(c.kind)}`); return; }
      if (!okS || !okL) return;
      const len = c.lengthTicks as number;
      let clipName: string | undefined;
      if (c.name !== undefined && e.str(`${cp}.name`, c.name, 80)) clipName = c.name as string;
      if (c.kind === "midi") {
        const notes = validateNotes(c.notes, cp, len, e);
        clips.push({ kind: "midi", id: c.id as string, startTick: c.startTick as number, lengthTicks: len, ...(clipName ? { name: clipName } : {}), notes });
      } else if (c.kind === "audio") {
        e.str(`${cp}.audioId`, c.audioId, 128);
        e.num(`${cp}.offsetSeconds`, c.offsetSeconds, 0, 86400);
        let recordedBpm: number | undefined;
        if (c.recordedBpm !== undefined && e.num(`${cp}.recordedBpm`, c.recordedBpm, LIMITS.bpm[0], LIMITS.bpm[1])) recordedBpm = c.recordedBpm as number;
        let sourceDurationSeconds: number | undefined;
        if (c.sourceDurationSeconds !== undefined && e.num(`${cp}.sourceDurationSeconds`, c.sourceDurationSeconds, 0, 86400)) sourceDurationSeconds = c.sourceDurationSeconds as number;
        let takeId: string | undefined;
        if (c.takeId !== undefined && e.str(`${cp}.takeId`, c.takeId, 128)) takeId = c.takeId as string;
        let parentTrackId: string | undefined;
        if (c.parentTrackId !== undefined && e.str(`${cp}.parentTrackId`, c.parentTrackId, 128)) parentTrackId = c.parentTrackId as string;
        let compGroupId: string | undefined;
        if (c.compGroupId !== undefined && e.str(`${cp}.compGroupId`, c.compGroupId, 128)) compGroupId = c.compGroupId as string;
        let passNumber: number | undefined;
        if (c.passNumber !== undefined && e.int(`${cp}.passNumber`, c.passNumber, 1, 9999)) passNumber = c.passNumber as number;
        let recordedAt: number | undefined;
        if (c.recordedAt !== undefined && e.num(`${cp}.recordedAt`, c.recordedAt, 0, 9e15)) recordedAt = c.recordedAt as number;
        let hidden: boolean | undefined;
        if (c.hidden !== undefined && e.bool(`${cp}.hidden`, c.hidden)) hidden = c.hidden as boolean;
        let discarded: boolean | undefined;
        if (c.discarded !== undefined && e.bool(`${cp}.discarded`, c.discarded)) discarded = c.discarded as boolean;
        let fadeInMs: number | undefined;
        if (c.fadeInMs !== undefined && e.num(`${cp}.fadeInMs`, c.fadeInMs, 0, 500)) fadeInMs = c.fadeInMs as number;
        let fadeOutMs: number | undefined;
        if (c.fadeOutMs !== undefined && e.num(`${cp}.fadeOutMs`, c.fadeOutMs, 0, 500)) fadeOutMs = c.fadeOutMs as number;
        let fadeCurve: FadeCurve | undefined;
        if (c.fadeCurve !== undefined) {
          if (c.fadeCurve === "equal-power" || c.fadeCurve === "linear") fadeCurve = c.fadeCurve;
          else e.add(`${cp}.fadeCurve`, `expected "equal-power" or "linear", got ${show(c.fadeCurve)}`);
        }
        let offsetCompensationMs: number | undefined;
        if (c.offsetCompensationMs !== undefined && e.num(`${cp}.offsetCompensationMs`, c.offsetCompensationMs, -500, 500)) offsetCompensationMs = c.offsetCompensationMs as number;
        let latencySource: LatencySource | undefined;
        if (c.latencySource !== undefined) {
          if (c.latencySource === "measured" || c.latencySource === "reported" || c.latencySource === "estimated" || c.latencySource === "manual") latencySource = c.latencySource;
          else e.add(`${cp}.latencySource`, `invalid latencySource ${show(c.latencySource)}`);
        }
        let vocalOverrides: AudioClip["vocalOverrides"];
        if (c.vocalOverrides !== undefined) {
          const v = c.vocalOverrides as Partial<NonNullable<AudioClip["vocalOverrides"]>> | null;
          if (!v || !Array.isArray(v.frames) || v.frames.length > 24000 ||
              !v.frames.every(n => Number.isSafeInteger(n) && n >= 0 && n < 1000000)) {
            e.add(`${cp}.vocalOverrides`, "invalid pitch overrides");
          } else if (typeof v.offset === "number" && v.offset === c.offsetSeconds) {
            vocalOverrides = { offset: v.offset, frames: [...new Set(v.frames)] };
          }
        }
        clips.push({
          kind: "audio", id: c.id as string, startTick: c.startTick as number, lengthTicks: len,
          ...(clipName ? { name: clipName } : {}),
          audioId: c.audioId as string, offsetSeconds: c.offsetSeconds as number,
          ...(recordedBpm !== undefined ? { recordedBpm } : {}),
          ...(sourceDurationSeconds !== undefined ? { sourceDurationSeconds } : {}),
          ...(takeId !== undefined ? { takeId } : {}),
          ...(parentTrackId !== undefined ? { parentTrackId } : {}),
          ...(compGroupId !== undefined ? { compGroupId } : {}),
          ...(passNumber !== undefined ? { passNumber } : {}),
          ...(recordedAt !== undefined ? { recordedAt } : {}),
          ...(hidden !== undefined ? { hidden } : {}),
          ...(discarded !== undefined ? { discarded } : {}),
          ...(fadeInMs !== undefined ? { fadeInMs } : {}),
          ...(fadeOutMs !== undefined ? { fadeOutMs } : {}),
          ...(fadeCurve !== undefined ? { fadeCurve } : {}),
          ...(offsetCompensationMs !== undefined ? { offsetCompensationMs } : {}),
          ...(vocalOverrides ? { vocalOverrides } : {}),
          ...(latencySource !== undefined ? { latencySource } : {}),
        });
      } else if (c.kind === "chord") {
        if(c.section!==undefined)e.str(`${cp}.section`,c.section,80);
        if (!Array.isArray(c.chords)) return e.add(`${cp}.chords`, "expected an array");
        if (c.chords.length > LIMITS.chordsPerClip) return e.add(`${cp}.chords`, `too many chords (max ${LIMITS.chordsPerClip})`);
        const chords: ChordEvent[] = [];
        c.chords.forEach((n, k) => {
          const np = `${cp}.chords[${k}]`;
          if (!isObj(n)) return e.add(np, "expected an object");
          const a = e.int(`${np}.tick`, n.tick, 0, LIMITS.maxTick);
          const b = e.int(`${np}.durationTicks`, n.durationTicks, 1, LIMITS.maxTick);
          let symOk = false;
          if (e.str(`${np}.symbol`, n.symbol, 24)) {
            try { parseChord(n.symbol); symOk = true; }
            catch { e.add(`${np}.symbol`, `unsupported chord symbol ${show(n.symbol)}`); }
          }
          if (a && b && (n.tick as number) + (n.durationTicks as number) > len) e.add(np, `ends at tick ${(n.tick as number) + (n.durationTicks as number)}, past the clip length of ${len}`);
          let frets: number[] | undefined;
          if (n.frets !== undefined) {
            if (!Array.isArray(n.frets) || n.frets.length !== 6) {
              e.add(`${np}.frets`, `expected an array of 6 integers (-1–${LIMITS.maxFret}), got ${show(n.frets)}`);
            } else {
              let fretsOk = true;
              for (let s = 0; s < 6; s++) {
                if (!e.int(`${np}.frets[${s}]`, n.frets[s], -1, LIMITS.maxFret)) fretsOk = false;
              }
              if (fretsOk) frets = [...(n.frets as number[])];
            }
          }
          let capo: number | undefined;
          if (n.capo !== undefined && e.int(`${np}.capo`, n.capo, 0, LIMITS.maxCapo)) capo = n.capo;
          if (frets !== undefined) {
            const effectiveCapo = capo ?? 0;
            for (let s = 0; s < 6; s++) {
              if (frets[s] >= 0 && frets[s] + effectiveCapo > LIMITS.maxFret) {
                e.add(`${np}.frets[${s}]`, `fret ${frets[s]} + capo ${effectiveCapo} exceeds max fret ${LIMITS.maxFret}`);
              }
            }
          }
          let pattern: string | undefined;
          if (n.pattern !== undefined) {
            if (e.str(`${np}.pattern`, n.pattern, LIMITS.maxPatternLength)) {
              if (isValidPattern(n.pattern)) pattern = n.pattern;
              else e.add(`${np}.pattern`, `invalid picking pattern ${show(n.pattern)}`);
            }
          }
          let stepTicks: number | undefined;
          if (n.stepTicks !== undefined && e.int(`${np}.stepTicks`, n.stepTicks, LIMITS.minStepTicks, LIMITS.maxTick)) stepTicks = n.stepTicks;
          let writtenSymbol: string | undefined;
          if (n.writtenSymbol !== undefined && e.str(`${np}.writtenSymbol`, n.writtenSymbol, 32)) writtenSymbol = n.writtenSymbol as string;
          let rootOverride: string | undefined;
          if (n.rootOverride !== undefined) {
            if (typeof n.rootOverride === "string" && /^[A-G][#b]?$/.test(n.rootOverride)) rootOverride = n.rootOverride;
            else e.add(`${np}.rootOverride`, `invalid root override ${show(n.rootOverride)}`);
          }
          let patternId: string | undefined;
          if (n.patternId !== undefined && e.str(`${np}.patternId`, n.patternId, 128)) patternId = n.patternId as string;
          let pickingSteps: PickingStepSpec[] | undefined;
          if (n.pickingSteps !== undefined) {
            if (!Array.isArray(n.pickingSteps) || n.pickingSteps.length > 64) {
              e.add(`${np}.pickingSteps`, "expected array of 0..64 picking step specs");
            } else {
              const specs: PickingStepSpec[] = [];
              n.pickingSteps.forEach((st, si) => {
                const sp = `${np}.pickingSteps[${si}]`;
                if (!isObj(st) || !Array.isArray(st.tokens)) return e.add(sp, "expected step object with tokens array");
                const toks = st.tokens.filter((tk): tk is string => typeof tk === "string" && /^[1-6BA]$/.test(tk.toUpperCase())).map((tk) => tk.toUpperCase());
                const spec: PickingStepSpec = { tokens: toks.slice(0, 6) };
                if (st.velocity !== undefined && e.int(`${sp}.velocity`, st.velocity, 1, 127)) spec.velocity = st.velocity;
                if (st.accent !== undefined && e.bool(`${sp}.accent`, st.accent)) spec.accent = st.accent;
                if (st.sustainSteps !== undefined && e.int(`${sp}.sustainSteps`, st.sustainSteps, 1, 16)) spec.sustainSteps = st.sustainSteps;
                specs.push(spec);
              });
              pickingSteps = specs;
            }
          }
          if (a && b && symOk) {
            const clean: ChordEvent = { tick: n.tick as number, durationTicks: n.durationTicks as number, symbol: n.symbol as string };
            if (frets !== undefined) clean.frets = frets;
            if (capo !== undefined) clean.capo = capo;
            if (pattern !== undefined) clean.pattern = pattern;
            if (stepTicks !== undefined) clean.stepTicks = stepTicks;
            if (writtenSymbol !== undefined) clean.writtenSymbol = writtenSymbol;
            if (rootOverride !== undefined) clean.rootOverride = rootOverride;
            if (pickingSteps !== undefined) clean.pickingSteps = pickingSteps;
            if (patternId !== undefined) clean.patternId = patternId;
            chords.push(clean);
          }
        });
        let vocalKey: ChordClip["vocalKey"];
        if (c.vocalKey !== undefined) {
          const key = c.vocalKey as Partial<NonNullable<ChordClip["vocalKey"]>> | null;
          if (key && typeof key.root === "string" && key.root.length <= 3 && (key.mode === "major" || key.mode === "minor")) {
            try {
              pitchClass(key.root);
              vocalKey = { root: key.root, mode: key.mode };
            } catch { e.add(`${cp}.vocalKey`, "invalid root"); }
          } else e.add(`${cp}.vocalKey`, "invalid key change");
        }
        clips.push({ kind: "chord", ...(vocalKey ? { vocalKey } : {}), ...(c.section?{section:c.section as string}:{}), ...(clipName ? { name: clipName } : {}), id: c.id as string, startTick: c.startTick as number, lengthTicks: len, chords });
      } else e.add(`${cp}.kind`, `expected "midi", "audio" or "chord", got ${show(c.kind)}`);
    });
    let trackCompGroupId: string | undefined;
    if (t.compGroupId !== undefined && e.str(`${p}.compGroupId`, t.compGroupId, 128)) trackCompGroupId = t.compGroupId as string;
    let isComp: boolean | undefined;
    if (t.isComp !== undefined && e.bool(`${p}.isComp`, t.isComp)) isComp = t.isComp as boolean;
    let activeTakeId: string | undefined;
    if (t.activeTakeId !== undefined && e.str(`${p}.activeTakeId`, t.activeTakeId, 128)) activeTakeId = t.activeTakeId as string;
    let armed: boolean | undefined;
    if (t.armed !== undefined && e.bool(`${p}.armed`, t.armed)) armed = t.armed as boolean;
    let inputTrimDb: number | undefined;
    if (t.inputTrimDb !== undefined && e.num(`${p}.inputTrimDb`, t.inputTrimDb, -24, 24)) inputTrimDb = t.inputTrimDb as number;
    let outputBus: string | undefined;
    if (t.outputBus !== undefined && e.str(`${p}.outputBus`, t.outputBus, 64)) outputBus = t.outputBus as string;
    let soloIsolate: boolean | undefined;
    if (t.soloIsolate !== undefined && e.bool(`${p}.soloIsolate`, t.soloIsolate)) soloIsolate = t.soloIsolate as boolean;
    let fxBypass: boolean | undefined;
    if (t.fxBypass !== undefined && e.bool(`${p}.fxBypass`, t.fxBypass)) fxBypass = t.fxBypass as boolean;
    let sends: TrackSend[] | undefined;
    if (t.sends !== undefined) {
      if (!Array.isArray(t.sends)) e.add(`${p}.sends`, "expected an array");
      else if (t.sends.length > 8) e.add(`${p}.sends`, "too many sends (max 8)");
      else {
        const list: TrackSend[] = [];
        const seenTargets = new Set<string>();
        t.sends.forEach((s, si) => {
          const sp = `${p}.sends[${si}]`;
          if (!isObj(s)) return e.add(sp, "expected an object");
          const okT = typeof s.target === "string" && (RETURN_BUS_IDS as readonly string[]).includes(s.target);
          if (!okT) e.add(`${sp}.target`, `expected "room" or "delay", got ${show(s.target)}`);
          else if (seenTargets.has(s.target as string)) e.add(`${sp}.target`, `duplicate send target ${show(s.target)}`);
          else seenTargets.add(s.target as string);
          const okL = e.num(`${sp}.level`, s.level, 0, 100);
          let preFader: boolean | undefined;
          if (s.preFader !== undefined && e.bool(`${sp}.preFader`, s.preFader)) preFader = s.preFader as boolean;
          if (okT && okL) list.push({ target: s.target as ReturnBusId, level: s.level as number, ...(preFader !== undefined ? { preFader } : {}) });
        });
        sends = list;
      }
    }
    let plugins: PluginInstance[] | undefined;
    if (t.plugins !== undefined) {
      if (!Array.isArray(t.plugins)) e.add(`${p}.plugins`, "expected an array");
      else if (t.plugins.length > MAX_TRACK_PLUGINS) e.add(`${p}.plugins`, `too many insert devices (max ${MAX_TRACK_PLUGINS})`);
      else {
        const seenInstIds = new Set<string>();
        const validatedPlugins: PluginInstance[] = [];
        Array.from(t.plugins).forEach((rawInst, pi) => {
          const pp = `${p}.plugins[${pi}]`;
          if (!isObj(rawInst)) return e.add(pp, "expected an object");
          const okId = e.str(`${pp}.instanceId`, rawInst.instanceId, 128);
          if (okId) {
            const iid = rawInst.instanceId as string;
            if (seenInstIds.has(iid)) e.add(`${pp}.instanceId`, `duplicate plugin instanceId "${iid}"`);
            seenInstIds.add(iid);
          }
          const okType = e.str(`${pp}.typeId`, rawInst.typeId, 128);
          if (okType && !DEVICE_TYPE_ID_RE.test(rawInst.typeId as string)) {
            e.add(`${pp}.typeId`, `invalid namespaced typeId "${rawInst.typeId}"`);
          }
          const okVer = e.int(`${pp}.stateVersion`, rawInst.stateVersion, 1, 1000);
          const okBypass = e.bool(`${pp}.bypass`, rawInst.bypass);
          let label: string | undefined;
          if (rawInst.label !== undefined) {
            if (e.str(`${pp}.label`, rawInst.label, 80)) label = rawInst.label as string;
          }
          let assets: PluginAssetRef[] | undefined;
          if (rawInst.assets !== undefined) {
            if (!Array.isArray(rawInst.assets)) e.add(`${pp}.assets`, "expected an array");
            else if (rawInst.assets.length > 32) e.add(`${pp}.assets`, "too many linked assets (max 32)");
            else {
              const list: PluginAssetRef[] = [];
              Array.from(rawInst.assets).forEach((a, ai) => {
                const ap = `${pp}.assets[${ai}]`;
                if (!isObj(a)) return e.add(ap, "expected an object");
                const okAid = e.str(`${ap}.id`, a.id, 128);
                const okRole = e.str(`${ap}.role`, a.role, 32);
                if (okAid && okRole) list.push({ id: a.id as string, role: a.role as string });
              });
              assets = list;
            }
          }
          const savedParams = readPluginParams(rawInst.params, `${pp}.params`, e);
          if (!savedParams) return;
          if (okType && isWamTypeId(rawInst.typeId as string)) {
            const { issues } = validateWamSavedParams(savedParams);
            for (const issue of issues) e.add(`${pp}.params`, issue);
            if (issues.length) return;
          }
          // A known type with a newer or unmigratable state is just as opaque
          // as a missing device. Never downgrade it or apply today's defaults.
          const def = okType && okVer
            ? defaultPluginRegistry.getForState(rawInst.typeId as string, rawInst.stateVersion as number)
            : undefined;
          let validatedParams = savedParams;
          if (def) {
            try {
              const res = validateParamsAgainstDefinition(def, savedParams, rawInst.stateVersion as number);
              for (const msg of res.issues) e.add(pp, msg);
              // Defaults and migrated values must pass the same limits on the next load.
              if (res.issues.length || !readPluginParams(res.params, `${pp}.params`, e)) return;
              validatedParams = res.params;
            } catch {
              e.add(pp, "device state cannot be migrated");
              return;
            }
          }
          if (okId && okType && okVer && okBypass) {
            validatedPlugins.push({
              instanceId: rawInst.instanceId as string,
              typeId: rawInst.typeId as string,
              stateVersion: def ? def.version : (rawInst.stateVersion as number),
              bypass: rawInst.bypass as boolean,
              params: validatedParams,
              ...(label !== undefined ? { label } : {}),
              ...(assets !== undefined ? { assets } : {}),
            });
          }
        });
        plugins = validatedPlugins;
      }
    }
    let automation: AutomationLane[] | undefined;
    if (t.automation !== undefined) {
      if (!Array.isArray(t.automation)) e.add(`${p}.automation`, "expected an array");
      else if (t.automation.length > MAX_AUTOMATION_LANES) e.add(`${p}.automation`, `too many automation lanes (max ${MAX_AUTOMATION_LANES})`);
      else if (countAutomationPoints(t.automation) > MAX_AUTOMATION_POINTS_PER_TRACK) {
        e.add(`${p}.automation`, `too many automation points on track (max ${MAX_AUTOMATION_POINTS_PER_TRACK})`);
      } else {
        // Resolve against this track's validated, migrated device state.
        const inserts = new Map(plugins?.map(device => [device.instanceId, device]));
        const lanes: AutomationLane[] = [];
        const seenParams = new Set<string>();
        Array.from(t.automation).forEach((lane, li) => {
          const lp = `${p}.automation[${li}]`;
          if (!isObj(lane)) return e.add(lp, "expected an object");
          const paramStr = typeof lane.param === "string" ? lane.param : "";
          const isBuiltin = isBuiltinAutomationParam(paramStr);
          const parsedPlugin = !isBuiltin ? parsePluginAutomationParam(paramStr) : null;
          if (!isBuiltin && !parsedPlugin) {
            return e.add(`${lp}.param`, `invalid automation parameter ${show(lane.param)}`);
          }
          if (seenParams.has(paramStr)) e.add(`${lp}.param`, `duplicate automation lane ${show(lane.param)}`);
          else seenParams.add(paramStr);
          let enabled: boolean | undefined;
          if (lane.enabled !== undefined && e.bool(`${lp}.enabled`, lane.enabled)) enabled = lane.enabled as boolean;
          let pMin = -1e6;
          let pMax = 1e6;
          if (isBuiltin) {
            [pMin, pMax] = AUTOMATION_PARAM_RANGES[paramStr];
          } else if (parsedPlugin) {
            const device = inserts.get(parsedPlugin.instanceId);
            if (!device) return e.add(`${lp}.param`, "automation target is missing from this track");
            const def = defaultPluginRegistry.getForState(device.typeId, device.stateVersion);
            // Opaque devices retain bounded curves for later recovery. Never
            // run them through a descriptor for a different device version.
            if (def) {
              const desc = def.parameters.find((pr) => pr.id === parsedPlugin.paramId);
              if (def.metadataOnly || def.kind === "instrument" || !def.capabilities.automatable ||
                  !desc?.automatable || desc.type !== "number") {
                return e.add(`${lp}.param`, "insert parameter is not automatable");
              }
              pMin = desc.min ?? pMin;
              pMax = desc.max ?? pMax;
            }
          }
          const points: AutomationPoint[] = [];
          if (!Array.isArray(lane.points)) e.add(`${lp}.points`, "expected an array");
          else if (lane.points.length > MAX_POINTS_PER_LANE) e.add(`${lp}.points`, `too many automation points (max ${MAX_POINTS_PER_LANE})`);
          else {
            Array.from(lane.points).forEach((pt, pi) => {
              const pp = `${lp}.points[${pi}]`;
              if (!isObj(pt)) return e.add(pp, "expected an object");
              const okTk = e.int(`${pp}.tick`, pt.tick, 0, LIMITS.maxTick);
              const okVal = e.num(`${pp}.value`, pt.value, pMin, pMax);
              let curve: AutomationCurve | undefined;
              if (pt.curve !== undefined) {
                if (pt.curve === "linear" || pt.curve === "hold") curve = pt.curve;
                else e.add(`${pp}.curve`, `expected "linear" or "hold", got ${show(pt.curve)}`);
              }
              if (okTk && okVal) points.push({ tick: pt.tick as number, value: pt.value as number, ...(curve !== undefined ? { curve } : {}) });
            });
            // Stable sort by tick (preserves order of identical-tick points for step jumps)
            points.sort((a, b) => a.tick - b.tick);
          }
          lanes.push({ param: paramStr as AutomationParam, ...(enabled !== undefined ? { enabled } : {}), points });
        });
        automation = lanes;
      }
    }
    let synthPatch: SynthPatch | undefined;
    if (t.synthPatch !== undefined) {
      const spRes = validateSynthPatch(t.synthPatch, `${p}.synthPatch`);
      if (spRes.ok && spRes.value) synthPatch = spRes.value;
      else for (const errMsg of spRes.errors) e.add(`${p}.synthPatch`, errMsg);
    }
    let samplerPatch: SamplerPatch | undefined;
    if (t.samplerPatch !== undefined) {
      const smRes = validateSamplerPatch(t.samplerPatch, `${p}.samplerPatch`);
      if (smRes.ok && smRes.value) samplerPatch = smRes.value;
      else for (const errMsg of smRes.errors) e.add(`${p}.samplerPatch`, errMsg);
    }
    let wamInstrument: WamInstrumentSlot | undefined;
    if (t.wamInstrument !== undefined) {
      if (typeof t.wamInstrument === "object" && t.wamInstrument !== null && !Array.isArray(t.wamInstrument)) {
        const wi = t.wamInstrument as Record<string, unknown>;
        const { instanceId, typeId, stateVersion, enabled, label } = wi;
        const slotPath = `${p}.wamInstrument`;
        const okId = e.str(`${slotPath}.instanceId`, instanceId, 128);
        if (plugins?.some((device) => device.instanceId === instanceId)) {
          e.add(`${slotPath}.instanceId`, "duplicates an insert on this track");
        }
        const okType = e.str(`${slotPath}.typeId`, typeId, 128);
        if (okType && (!WAM_TYPE_ID_PATTERN.test(typeId) || !isWamTypeId(typeId))) {
          e.add(`${slotPath}.typeId`, "must be a valid wam.* namespaced typeId");
        }
        const okVersion = e.int(`${slotPath}.stateVersion`, stateVersion, 1, 1000);
        const okEnabled = e.bool(`${slotPath}.enabled`, enabled);
        if (label !== undefined) e.str(`${slotPath}.label`, label, 128);
        const paramRes = validateWamSavedParams(wi.params);
        for (const issue of paramRes.issues) e.add(`${slotPath}.params`, issue);
        if (okId && okType && okVersion && okEnabled && !paramRes.issues.length) {
          wamInstrument = {
            instanceId, typeId, stateVersion, enabled, params: paramRes.params,
            ...(typeof label === "string" ? { label } : {}),
          };
        }
      } else {
        e.add(`${p}.wamInstrument`, "wamInstrument must be an object");
      }
    }
    let vocalSuite: VocalSuiteSettings | undefined;
    if (t.vocalSuite !== undefined) {
      if (typeof t.vocalSuite === "object" && t.vocalSuite !== null && !Array.isArray(t.vocalSuite)) {
        vocalSuite = validateVocalSuiteSettings(t.vocalSuite);
        vocalSuite.micConsentGranted = false;
      } else {
        e.add(`${p}.vocalSuite`, "vocalSuite must be an object");
      }
    }
    if (kindOk) tracks.push({
      id: t.id as string, name: t.name as string, kind: t.kind as TrackKind, instrument: t.instrument as string,
      ...(t.fx !== undefined ? { fx } : {}),
      ...(t.color ? { color: t.color as string } : {}),
      ...(trackCompGroupId !== undefined ? { compGroupId: trackCompGroupId } : {}),
      ...(isComp !== undefined ? { isComp } : {}),
      ...(activeTakeId !== undefined ? { activeTakeId } : {}),
      ...(armed !== undefined ? { armed } : {}),
      ...(inputTrimDb !== undefined ? { inputTrimDb } : {}),
      ...(outputBus !== undefined ? { outputBus } : {}),
      ...(soloIsolate !== undefined ? { soloIsolate } : {}),
      ...(sends !== undefined ? { sends } : {}),
      ...(automation !== undefined ? { automation } : {}),
      ...(fxBypass !== undefined ? { fxBypass } : {}),
      ...(plugins !== undefined ? { plugins } : {}),
      ...(synthPatch !== undefined ? { synthPatch } : {}),
      ...(samplerPatch !== undefined ? { samplerPatch } : {}),
      ...(vocalSuite !== undefined ? { vocalSuite } : {}),
      ...(wamInstrument !== undefined ? { wamInstrument } : {}),
      gainDb: t.gainDb as number, pan: t.pan as number, mute: t.mute as boolean, solo: t.solo as boolean, clips,
    });
  });

  let sections: SectionMarker[] | undefined;
  if (raw.sections !== undefined) {
    if (!Array.isArray(raw.sections)) e.add("sections", "expected an array");
    else if (raw.sections.length > LIMITS.sections) e.add("sections", `too many section markers (max ${LIMITS.sections})`);
    else {
      const seenSecIds = new Set<string>();
      const list: SectionMarker[] = [];
      raw.sections.forEach((s, idx) => {
        const sp = `sections[${idx}]`;
        if (!isObj(s)) return e.add(sp, "expected an object");
        const okId = e.str(`${sp}.id`, s.id, 128);
        if (okId) {
          if (seenSecIds.has(s.id as string)) e.add(`${sp}.id`, `duplicate section id ${show(s.id)}`);
          else seenSecIds.add(s.id as string);
        }
        const okName = e.str(`${sp}.name`, s.name, 80);
        const okTick = e.int(`${sp}.startTick`, s.startTick, 0, LIMITS.maxTick);
        let color: string | undefined;
        if (s.color !== undefined) {
          if (typeof s.color === "string" && /^#[0-9a-fA-F]{6}$/.test(s.color)) color = s.color;
          else e.add(`${sp}.color`, `expected a #RRGGBB hex color, got ${show(s.color)}`);
        }
        if (okId && okName && okTick) {
          list.push({ id: s.id as string, name: s.name as string, startTick: s.startTick as number, ...(color ? { color } : {}) });
        }
      });
      list.sort((a, b) => a.startTick - b.startTick || a.id.localeCompare(b.id));
      sections = list;
    }
  }

  let melodyDraft: Project["melodyDraft"];
  if (raw.melodyDraft !== undefined) {
    const d = raw.melodyDraft;
    if (!isObj(d)) e.add("melodyDraft", "expected an object");
    else if (e.str("melodyDraft.instrument", d.instrument, 128) &&
      e.str("melodyDraft.mode", d.mode, 32)) {
      if (!["major","minor","harmonic-minor","dorian","phrygian","mixolydian","lydian"].includes(d.mode))
        e.add("melodyDraft.mode", "unknown mode");
      melodyDraft = { instrument: d.instrument, mode: d.mode,
        notes: validateNotes(d.notes, "melodyDraft", LIMITS.maxTick, e) };
      if (d.key !== undefined && e.str("melodyDraft.key", d.key, 12)) melodyDraft.key = d.key;
      if (d.trackId !== undefined && e.str("melodyDraft.trackId", d.trackId, 128)) melodyDraft.trackId = d.trackId;
      if (d.clipId !== undefined && e.str("melodyDraft.clipId", d.clipId, 128)) melodyDraft.clipId = d.clipId;
      if (d.compareClipId !== undefined && e.str("melodyDraft.compareClipId", d.compareClipId, 128)) melodyDraft.compareClipId = d.compareClipId;
      if (d.activeHarmonySlot !== undefined) {
        if (d.activeHarmonySlot === "A" || d.activeHarmonySlot === "B") melodyDraft.activeHarmonySlot = d.activeHarmonySlot;
        else e.add("melodyDraft.activeHarmonySlot", 'expected "A" or "B"');
      }
      if (d.locked !== undefined && e.bool("melodyDraft.locked", d.locked)) melodyDraft.locked = d.locked;
      if (d.stepTicks !== undefined && e.int("melodyDraft.stepTicks", d.stepTicks, LIMITS.minStepTicks, LIMITS.maxTick)) melodyDraft.stepTicks = d.stepTicks;
    }
  }
  let pickingPatterns: SavedPickingPattern[] | undefined;
  if (raw.pickingPatterns !== undefined) {
    if (!Array.isArray(raw.pickingPatterns)) e.add("pickingPatterns", "expected an array");
    else if (raw.pickingPatterns.length > 100) e.add("pickingPatterns", "too many saved picking patterns (max 100)");
    else {
      const seenPatIds = new Set<string>();
      const pats: SavedPickingPattern[] = [];
      raw.pickingPatterns.forEach((pp, idx) => {
        const path = `pickingPatterns[${idx}]`;
        if (!isObj(pp)) return e.add(path, "expected an object");
        const okId = e.str(`${path}.id`, pp.id, 128);
        if (okId) {
          if (seenPatIds.has(pp.id as string)) e.add(`${path}.id`, `duplicate picking pattern id ${show(pp.id)}`);
          else seenPatIds.add(pp.id as string);
        }
        const okName = e.str(`${path}.name`, pp.name, 80);
        const okPat = e.str(`${path}.pattern`, pp.pattern, LIMITS.maxPatternLength) && isValidPattern(pp.pattern as string);
        if (typeof pp.pattern === "string" && !isValidPattern(pp.pattern)) e.add(`${path}.pattern`, `invalid picking pattern ${show(pp.pattern)}`);
        const okStep = e.int(`${path}.stepTicks`, pp.stepTicks, LIMITS.minStepTicks, LIMITS.maxTick);
        let meterHint: "4/4" | "6/8" | "3/4" | undefined;
        if (pp.meterHint !== undefined) {
          if (pp.meterHint === "4/4" || pp.meterHint === "6/8" || pp.meterHint === "3/4") meterHint = pp.meterHint;
          else e.add(`${path}.meterHint`, 'expected "4/4", "6/8" or "3/4"');
        }
        let steps: PickingStepSpec[] | undefined;
        if (pp.steps !== undefined && Array.isArray(pp.steps) && pp.steps.length <= 64) {
          steps = [];
          pp.steps.forEach((st) => {
            if (!isObj(st) || !Array.isArray(st.tokens)) return;
            const toks = st.tokens.filter((tk): tk is string => typeof tk === "string" && /^[1-6BA]$/.test(tk.toUpperCase())).map((tk) => tk.toUpperCase());
            const spec: PickingStepSpec = { tokens: toks.slice(0, 6) };
            if (typeof st.velocity === "number" && Number.isInteger(st.velocity) && st.velocity >= 1 && st.velocity <= 127) spec.velocity = st.velocity;
            if (typeof st.accent === "boolean") spec.accent = st.accent;
            if (typeof st.sustainSteps === "number" && Number.isInteger(st.sustainSteps) && st.sustainSteps >= 1 && st.sustainSteps <= 16) spec.sustainSteps = st.sustainSteps;
            steps!.push(spec);
          });
        }
        if (okId && okName && okPat && okStep) {
          pats.push({
            id: pp.id as string,
            name: pp.name as string,
            pattern: pp.pattern as string,
            stepTicks: pp.stepTicks as number,
            ...(steps ? { steps } : {}),
            ...(meterHint ? { meterHint } : {}),
          });
        }
      });
      pickingPatterns = pats;
    }
  }
  let mixer: ProjectMixer | undefined;
  if (raw.mixer !== undefined) {
    if (!isObj(raw.mixer)) e.add("mixer", "expected an object");
    else {
      const m: ProjectMixer = {};
      const parseBusFx = (rawFx: unknown, path: string): Effects | undefined => {
        if (rawFx === undefined) return undefined;
        if (!isObj(rawFx)) { e.add(path, "expected an object"); return undefined; }
        const out: Effects = {};
        for (const key of Object.keys(effectRanges) as (keyof typeof effectRanges)[]) {
          const val = Object.hasOwn(rawFx, key) ? rawFx[key] : undefined;
          const [min, max] = effectRanges[key];
          if (val !== undefined && e.num(`${path}.${key}`, val, min, max)) out[key] = val;
        }
        if (Object.hasOwn(rawFx, "amp") && rawFx.amp !== undefined) {
          if (typeof rawFx.amp === "string" && (AMP_MODEL_IDS as readonly string[]).includes(rawFx.amp)) out.amp = rawFx.amp as Effects["amp"];
          else e.add(`${path}.amp`, `invalid amp model ${show(rawFx.amp)}`);
        }
        if (Object.hasOwn(rawFx, "compModel") && rawFx.compModel !== undefined) {
          if (typeof rawFx.compModel === "string" && (COMP_MODEL_IDS as readonly string[]).includes(rawFx.compModel)) out.compModel = rawFx.compModel as Effects["compModel"];
          else e.add(`${path}.compModel`, `invalid compressor model ${show(rawFx.compModel)}`);
        }
        if (Object.hasOwn(rawFx, "limiter") && rawFx.limiter !== undefined) {
          if (typeof rawFx.limiter === "boolean") out.limiter = rawFx.limiter;
          else e.add(`${path}.limiter`, `expected a boolean, got ${show(rawFx.limiter)}`);
        }
        if (Object.hasOwn(rawFx, "delaySync") && rawFx.delaySync !== undefined) {
          if (typeof rawFx.delaySync === "boolean") out.delaySync = rawFx.delaySync;
          else e.add(`${path}.delaySync`, `expected a boolean, got ${show(rawFx.delaySync)}`);
        }
        if (Object.hasOwn(rawFx, "delayDivision") && rawFx.delayDivision !== undefined) {
          if (typeof rawFx.delayDivision === "string" && (DELAY_DIVISIONS as readonly string[]).includes(rawFx.delayDivision)) out.delayDivision = rawFx.delayDivision as DelayDivision;
          else e.add(`${path}.delayDivision`, `invalid delay division ${show(rawFx.delayDivision)}`);
        }
        for (const bKey of ["calibratedDSP", "tapeAutoGain", "bypassEq", "bypassComp", "bypassAmp", "bypassSpace", "bypassMod", "cabBypass", "cabIrNormalize"] as const) {
          if (Object.hasOwn(rawFx, bKey) && rawFx[bKey] !== undefined) {
            if (typeof rawFx[bKey] === "boolean") out[bKey] = rawFx[bKey] as boolean;
            else e.add(`${path}.${bKey}`, `expected a boolean, got ${show(rawFx[bKey])}`);
          }
        }
        if (Object.hasOwn(rawFx, "cabModel") && rawFx.cabModel !== undefined) {
          if (typeof rawFx.cabModel === "string" && (CAB_MODEL_IDS as readonly string[]).includes(rawFx.cabModel)) out.cabModel = rawFx.cabModel as CabModelId;
          else e.add(`${path}.cabModel`, `invalid cabinet model ${show(rawFx.cabModel)}`);
        }
        if (Object.hasOwn(rawFx, "cabIrAssetId") && rawFx.cabIrAssetId !== undefined) {
          if (e.str(`${path}.cabIrAssetId`, rawFx.cabIrAssetId, 128)) out.cabIrAssetId = rawFx.cabIrAssetId;
        }
        if (Object.hasOwn(rawFx, "cabIrName") && rawFx.cabIrName !== undefined) {
          if (e.str(`${path}.cabIrName`, rawFx.cabIrName, 120)) out.cabIrName = rawFx.cabIrName;
        }
        return out;
      };
      for (const busKey of ["group", "room", "delay"] as const) {
        const rb = raw.mixer[busKey];
        if (rb === undefined) continue;
        const bp = `mixer.${busKey}`;
        if (!isObj(rb)) { e.add(bp, "expected an object"); continue; }
        const okName = e.str(`${bp}.name`, rb.name, 80);
        const okGain = e.num(`${bp}.gainDb`, rb.gainDb, LIMITS.gainDb[0], LIMITS.gainDb[1]);
        const okPan = e.num(`${bp}.pan`, rb.pan, LIMITS.pan[0], LIMITS.pan[1]);
        const okMute = e.bool(`${bp}.mute`, rb.mute);
        const okSolo = e.bool(`${bp}.solo`, rb.solo);
        let output: string | undefined;
        if (rb.output !== undefined && e.str(`${bp}.output`, rb.output, 64)) output = rb.output as string;
        const bfx = parseBusFx(rb.fx, `${bp}.fx`);
        if (okName && okGain && okPan && okMute && okSolo) {
          m[busKey] = {
            id: busKey, name: rb.name as string, gainDb: rb.gainDb as number, pan: rb.pan as number,
            mute: rb.mute as boolean, solo: rb.solo as boolean,
            ...(output !== undefined ? { output } : {}),
            ...(bfx !== undefined ? { fx: bfx } : {}),
          };
        }
      }
      if (raw.mixer.master !== undefined) {
        const rm = raw.mixer.master;
        if (!isObj(rm)) e.add("mixer.master", "expected an object");
        else {
          const okGain = e.num("mixer.master.gainDb", rm.gainDb, -24, 12);
          let limiter: boolean | undefined;
          if (rm.limiter !== undefined && e.bool("mixer.master.limiter", rm.limiter)) limiter = rm.limiter as boolean;
          const mfx = parseBusFx(rm.fx, "mixer.master.fx");
          if (okGain) m.master = { gainDb: rm.gainDb as number, ...(limiter !== undefined ? { limiter } : {}), ...(mfx !== undefined ? { fx: mfx } : {}) };
        }
      }
      mixer = m;
    }
  }

  // Routing graph validation: reject dangling bus references and feedback cycles
  const validTrackOutputs = new Set<string>(["master", "group"]);
  tracks.forEach((tr, ti) => {
    if (tr.outputBus !== undefined && !validTrackOutputs.has(tr.outputBus)) {
      e.add(`tracks[${ti}].outputBus`, `dangling bus reference ${show(tr.outputBus)}; expected "master" or "group"`);
    }
  });
  if (mixer) {
    const busEdges = new Map<string, string>();
    for (const bk of ["group", "room", "delay"] as const) {
      const b = mixer[bk];
      if (!b) continue;
      const target = b.output ?? "master";
      if (target !== "master" && target !== "group" && target !== "room" && target !== "delay") {
        e.add(`mixer.${bk}.output`, `dangling bus reference ${show(target)}`);
      } else {
        busEdges.set(bk, target);
      }
    }
    for (const start of busEdges.keys()) {
      const visited = new Set<string>([start]);
      let cur = busEdges.get(start);
      while (cur && cur !== "master") {
        if (visited.has(cur)) {
          e.add(`mixer.${start}.output`, `routing feedback cycle detected involving "${cur}"`);
          break;
        }
        visited.add(cur);
        cur = busEdges.get(cur);
      }
    }
  }

  if (e.list.length) return { ok: false, issues: e.list };
  return {
    ok: true,
    project: {
      version: 2, id: raw.id as string, name: raw.name as string, key: raw.key as string, mode: raw.mode as Mode,
      ppq: PPQ, tempoMap, timeSignatures, tracks,
      ...(sections && sections.length ? { sections } : {}),
      ...(melodyDraft ? { melodyDraft } : {}),
      ...(pickingPatterns && pickingPatterns.length ? { pickingPatterns } : {}),
      ...(mixer ? { mixer } : {}),
    },
  };
}

/** Parse and validate project JSON (string or already-parsed value). Throws ProjectValidationError. */
export function parseProject(input: string | unknown): Project {
  let value: unknown = input;
  if (typeof input === "string") {
    try { value = JSON.parse(input); }
    catch (err) { throw new ProjectValidationError([`not valid JSON (${(err as Error).message})`]); }
  }
  const r = validateProject(value);
  if (!r.ok) throw new ProjectValidationError(r.issues);
  return r.project;
}

export function bpmAt(project: Pick<Project, "tempoMap">, tick: number): number {
  let bpm = project.tempoMap[0].bpm;
  for (const t of project.tempoMap) { if (t.tick <= tick) bpm = t.bpm; else break; }
  return bpm;
}

export function defaultProjectMixer(): Required<Pick<ProjectMixer, "group" | "room" | "delay" | "master">> {
  return {
    group: { id: "group", name: "Group Bus", gainDb: 0, pan: 0, mute: false, solo: false, output: "master" },
    room: { id: "room", name: "Room Return", gainDb: -6, pan: 0, mute: false, solo: false, output: "master", fx: { reverb: 100, hpf: 120, lpf: 9500 } },
    delay: { id: "delay", name: "Delay Return", gainDb: -8, pan: 0, mute: false, solo: false, output: "master", fx: { delaySync: true, delayDivision: "1/8", delayFeedback: 0.35, delayMix: 100, hpf: 180, lpf: 5500 } },
    master: { gainDb: 0, limiter: true },
  };
}

/** Deletion fallback: reassign any track routed to a deleted bus back to "master". */
export function fallbackBusOnDelete(project: Project, deletedBusId: string): Project {
  const tracks = project.tracks.map((t) => (t.outputBus === deletedBusId ? { ...t, outputBus: "master" } : t));
  const mixer = project.mixer ? { ...project.mixer } : undefined;
  if (mixer && (deletedBusId === "group" || deletedBusId === "room" || deletedBusId === "delay")) {
    delete mixer[deletedBusId];
  }
  return { ...project, tracks, ...(mixer ? { mixer } : {}) };
}
