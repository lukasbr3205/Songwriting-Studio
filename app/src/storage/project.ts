// Project model (schema v2) with validation and migration.
// Positions/durations are integer ticks (PPQ per quarter note). Tempo and meter live in maps
// so playback, rendering and MIDI export all read the same source of truth.
import { parseChord, pitchClass } from "../theory/chords.ts";
import { isValidPattern } from "../theory/pattern.ts";

export const PPQ = 480;
export const PROJECT_VERSION = 2;

export interface Note { tick: number; durationTicks: number; pitch: number; velocity: number }
interface ClipBase { id: string; startTick: number; lengthTicks: number }
export interface MidiClip extends ClipBase { kind: "midi"; notes: Note[] }
export interface AudioClip extends ClipBase { kind: "audio"; audioId: string; offsetSeconds: number }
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
}
export interface ChordClip extends ClipBase { kind: "chord"; section?: string; chords: ChordEvent[] }
export type Clip = MidiClip | AudioClip | ChordClip;

export type TrackKind = "midi" | "drum" | "audio" | "chord";
export const effectRanges = {
  hpf: [0, 400], low: [-12, 12], mid: [-12, 12], high: [-12, 12],
  drive: [0, 100], compression: [0, 100], chorus: [0, 100], delay: [0, 100], reverb: [0, 100],
  gate: [0, 100], wah: [0, 100], boost: [0, 100], fuzz: [0, 100],
  tremolo: [0, 100], tremoloRate: [0.5, 12], flanger: [0, 100], flangerRate: [0.1, 5],
  presence: [-12, 12], presenceHz: [1000, 8000],
  ampGain: [0, 100], compThreshold: [-48, 0], compRatio: [1, 20],
  compAttack: [0.001, 0.1], compRelease: [0.05, 0.8], compMakeup: [0, 12],
  lpf: [1200, 20000], tape: [0, 100], delayTime: [0.05, 0.8], delayFeedback: [0, 0.75],
  delayMix: [0, 100], phaser: [0, 100],
} as const;
export const AMP_MODEL_IDS = [
  "off", "clean-twin", "tweed-crunch", "brit-stack", "acoustic-preamp", "bass-svt",
  "vox-chime", "recto-modern", "dumble-smooth", "jazz-chorus",
] as const;
export const CAB_MODEL_IDS = [
  "auto", "1x12-open", "2x12-open", "4x12-closed", "4x12-v30", "1x15-vintage", "8x10-sealed", "direct-ir",
] as const;
export const DRIVE_MODEL_IDS = ["tube-od", "klon-clean", "rat-hard", "metal-high"] as const;
export const FUZZ_MODEL_IDS = ["silicon", "germanium", "muff", "octave"] as const;
export const DELAY_MODEL_IDS = ["analog", "tape", "digital"] as const;
export const REVERB_MODEL_IDS = ["room", "spring", "plate", "hall", "shimmer"] as const;
export const COMP_MODEL_IDS = ["vca", "opto", "fet"] as const;
export type Effects = Partial<Record<keyof typeof effectRanges, number>> & {
  amp?: (typeof AMP_MODEL_IDS)[number];
  cabModel?: (typeof CAB_MODEL_IDS)[number];
  driveModel?: (typeof DRIVE_MODEL_IDS)[number];
  fuzzModel?: (typeof FUZZ_MODEL_IDS)[number];
  delayModel?: (typeof DELAY_MODEL_IDS)[number];
  reverbModel?: (typeof REVERB_MODEL_IDS)[number];
  compModel?: (typeof COMP_MODEL_IDS)[number];
  limiter?: boolean;
};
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
}
export interface TempoChange { tick: number; bpm: number }
export interface TimeSignature { tick: number; numerator: number; denominator: number }
export type Mode = "major" | "minor";

export interface MelodyDraft {
  instrument: string;
  mode: "major" | "minor" | "dorian" | "mixolydian" | "harmonic-minor" | "lydian" | "phrygian";
  octaveBase: number;
  showChromatic: boolean;
  notes: { pitch: number; startStep: number; durationSteps: number; velocity: number }[];
}

export interface Project {
  melodyDraft?: MelodyDraft;
  version: 2;
  id: string;
  name: string;
  key: string;
  mode: Mode;
  ppq: typeof PPQ;
  tempoMap: TempoChange[];
  timeSignatures: TimeSignature[];
  tracks: Track[];
}

export const LIMITS = {
  bpm: [20, 400], gainDb: [-60, 12], pan: [-1, 1], numerator: [1, 32],
  denominators: [1, 2, 4, 8, 16, 32], maxTick: PPQ * 4 * 9999,
  tracks: 128, clipsPerTrack: 5000, notesPerClip: 50000, chordsPerClip: 2000, tempoChanges: 1000,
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
      ...rest, version: 2, mode: "major",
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
        if (Object.hasOwn(t.fx, "cabModel") && t.fx.cabModel !== undefined) {
          if (typeof t.fx.cabModel === "string" && (CAB_MODEL_IDS as readonly string[]).includes(t.fx.cabModel)) {
            fx.cabModel = t.fx.cabModel as Effects["cabModel"];
          } else e.add(p + ".fx.cabModel", `invalid cabinet model ${show(t.fx.cabModel)}`);
        }
        if (Object.hasOwn(t.fx, "driveModel") && t.fx.driveModel !== undefined) {
          if (typeof t.fx.driveModel === "string" && (DRIVE_MODEL_IDS as readonly string[]).includes(t.fx.driveModel)) {
            fx.driveModel = t.fx.driveModel as Effects["driveModel"];
          } else e.add(p + ".fx.driveModel", `invalid drive model ${show(t.fx.driveModel)}`);
        }
        if (Object.hasOwn(t.fx, "fuzzModel") && t.fx.fuzzModel !== undefined) {
          if (typeof t.fx.fuzzModel === "string" && (FUZZ_MODEL_IDS as readonly string[]).includes(t.fx.fuzzModel)) {
            fx.fuzzModel = t.fx.fuzzModel as Effects["fuzzModel"];
          } else e.add(p + ".fx.fuzzModel", `invalid fuzz model ${show(t.fx.fuzzModel)}`);
        }
        if (Object.hasOwn(t.fx, "delayModel") && t.fx.delayModel !== undefined) {
          if (typeof t.fx.delayModel === "string" && (DELAY_MODEL_IDS as readonly string[]).includes(t.fx.delayModel)) {
            fx.delayModel = t.fx.delayModel as Effects["delayModel"];
          } else e.add(p + ".fx.delayModel", `invalid delay model ${show(t.fx.delayModel)}`);
        }
        if (Object.hasOwn(t.fx, "reverbModel") && t.fx.reverbModel !== undefined) {
          if (typeof t.fx.reverbModel === "string" && (REVERB_MODEL_IDS as readonly string[]).includes(t.fx.reverbModel)) {
            fx.reverbModel = t.fx.reverbModel as Effects["reverbModel"];
          } else e.add(p + ".fx.reverbModel", `invalid reverb model ${show(t.fx.reverbModel)}`);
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
      if (c.kind === "midi") {
        if (!Array.isArray(c.notes)) return e.add(`${cp}.notes`, "expected an array");
        if (c.notes.length > LIMITS.notesPerClip) return e.add(`${cp}.notes`, `too many notes (max ${LIMITS.notesPerClip})`);
        const notes: Note[] = [];
        c.notes.forEach((n, k) => {
          const np = `${cp}.notes[${k}]`;
          if (!isObj(n)) return e.add(np, "expected an object");
          const a = e.int(`${np}.tick`, n.tick, 0, LIMITS.maxTick);
          const b = e.int(`${np}.durationTicks`, n.durationTicks, 1, LIMITS.maxTick);
          const pOk = e.int(`${np}.pitch`, n.pitch, 0, 127);
          const vOk = e.int(`${np}.velocity`, n.velocity, 1, 127);
          if (a && b && (n.tick as number) + (n.durationTicks as number) > len) e.add(np, `ends at tick ${(n.tick as number) + (n.durationTicks as number)}, past the clip length of ${len} (note ticks are relative to the clip start)`);
          if (a && b && pOk && vOk) notes.push({ tick: n.tick as number, durationTicks: n.durationTicks as number, pitch: n.pitch as number, velocity: n.velocity as number });
        });
        clips.push({ kind: "midi", id: c.id as string, startTick: c.startTick as number, lengthTicks: len, notes });
      } else if (c.kind === "audio") {
        e.str(`${cp}.audioId`, c.audioId, 128);
        e.num(`${cp}.offsetSeconds`, c.offsetSeconds, 0, 86400);
        clips.push({ kind: "audio", id: c.id as string, startTick: c.startTick as number, lengthTicks: len, audioId: c.audioId as string, offsetSeconds: c.offsetSeconds as number });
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
          if (a && b && symOk) {
            const clean: ChordEvent = { tick: n.tick as number, durationTicks: n.durationTicks as number, symbol: n.symbol as string };
            if (frets !== undefined) clean.frets = frets;
            if (capo !== undefined) clean.capo = capo;
            if (pattern !== undefined) clean.pattern = pattern;
            if (stepTicks !== undefined) clean.stepTicks = stepTicks;
            chords.push(clean);
          }
        });
        clips.push({ kind: "chord", ...(c.section?{section:c.section as string}:{}), id: c.id as string, startTick: c.startTick as number, lengthTicks: len, chords });
      } else e.add(`${cp}.kind`, `expected "midi", "audio" or "chord", got ${show(c.kind)}`);
    });
    if (kindOk) tracks.push({
      id: t.id as string, name: t.name as string, kind: t.kind as TrackKind, instrument: t.instrument as string,
      ...(t.fx !== undefined ? { fx } : {}),
      ...(t.color ? { color: t.color as string } : {}),
      gainDb: t.gainDb as number, pan: t.pan as number, mute: t.mute as boolean, solo: t.solo as boolean, clips,
    });
  });

  let melodyDraft: MelodyDraft | undefined;
  if (raw.melodyDraft !== undefined) {
    const d = raw.melodyDraft;
    if (!isObj(d) || !Array.isArray(d.notes) || d.notes.length > LIMITS.notesPerClip) {
      e.add("melodyDraft", "invalid draft or too many notes");
    } else {
      const modes = ["major", "minor", "dorian", "mixolydian", "harmonic-minor", "lydian", "phrygian"];
      if (typeof d.mode !== "string" || !modes.includes(d.mode)) e.add("melodyDraft.mode", "unknown scale");
      e.str("melodyDraft.instrument", d.instrument, 64);
      e.int("melodyDraft.octaveBase", d.octaveBase, 2, 5);
      e.bool("melodyDraft.showChromatic", d.showChromatic);
      const notes: MelodyDraft["notes"] = [];
      for (const n of d.notes) {
        if (!isObj(n)) { e.add("melodyDraft.notes", "invalid note"); break; }
        if (e.int("melodyDraft.pitch", n.pitch, 36, 96) &&
            e.int("melodyDraft.startStep", n.startStep, 0, LIMITS.maxTick / 240 - 1) &&
            e.int("melodyDraft.durationSteps", n.durationSteps, 1, LIMITS.maxTick / 240) &&
            e.int("melodyDraft.velocity", n.velocity, 1, 127)) {
          notes.push({pitch:n.pitch, startStep:n.startStep, durationSteps:n.durationSteps, velocity:n.velocity});
        }
      }
      melodyDraft = { instrument:d.instrument as string, mode:d.mode as MelodyDraft["mode"],
        octaveBase:d.octaveBase as number, showChromatic:d.showChromatic as boolean, notes };
    }
  }
  if (e.list.length) return { ok: false, issues: e.list };
  return {
    ok: true,
    project: {
      version: 2, id: raw.id as string, name: raw.name as string, key: raw.key as string, mode: raw.mode as Mode,
      ppq: PPQ, tempoMap, timeSignatures, tracks, ...(melodyDraft ? {melodyDraft} : {}),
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
