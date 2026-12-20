// Chord-Context Stability & Tension Analyzer for the Hooktheory-Style Melody Builder.
// Self-contained songwriting analysis comparing in-key melodic gravity vs. live chord context.

import { spellPitchInKey } from "./scaleFeel.ts";
import { chordNotes, parseChord, pitchClass, type Quality } from "../../theory/chords.ts";

export type ChordStabilityLevel =
  | "stable"
  | "borrowed-stable"
  | "color"
  | "tension"
  | "avoid";

export interface MotionContext {
  readonly prevPitch?: number;
  readonly nextPitch?: number;
  readonly isStrongBeat?: boolean;
  readonly durationSteps?: number;
}

export interface ResolutionTarget {
  readonly midi: number;
  readonly noteName: string;
  readonly role: string;
  readonly direction: "up" | "down";
  readonly semitones: number;
}

export interface ChordNoteAnalysis {
  readonly chordSymbol: string | null;
  readonly chordToneRole: string;
  readonly stability: ChordStabilityLevel;
  readonly stabilityLabel: string;
  readonly badgeColor: string;
  readonly overChordTension: number; // 0..100
  readonly explanation: string;
  readonly resolutionHint: string;
  readonly isChordTone: boolean;
  readonly stabilizedByChord: boolean;
  readonly resolutions?: readonly ResolutionTarget[];
  readonly motionTag?: string;
}

export type ChordFunction =
  | "tonic"
  | "subdominant"
  | "predominant"
  | "dominant"
  | "mediant"
  | "borrowed"
  | "secondary-dominant";

export interface RomanNumeralInfo {
  readonly roman: string;
  readonly degreeIndex: number; // 0..6
  readonly color: string;
  readonly isBorrowed: boolean;
  readonly chordFunction: ChordFunction;
  readonly chordFunctionLabel: string;
}

const BADGE_COLORS: Record<ChordStabilityLevel, string> = {
  stable: "#22c55e",
  "borrowed-stable": "#a855f7",
  color: "#38bdf8",
  tension: "#f59e0b",
  avoid: "#ef4444",
};

// Hooktheory rainbow palette by scale degree (0..6).
// Minor mode shifts by +5 mod 7 to align with its relative major (i=purple, v=gold, VI=green, VII=blue).
const MAJOR_CHORD_COLORS = [
  "#c84239", // 1 (I)   - crimson red
  "#d97724", // 2 (ii)  - warm orange
  "#c9a227", // 3 (iii) - golden yellow
  "#4ca13d", // 4 (IV)  - lush green
  "#2f82a8", // 5 (V)   - ocean blue
  "#7c42b8", // 6 (vi)  - royal purple
  "#a63a8c", // 7 (vii) - magenta
] as const;

const MINOR_CHORD_COLORS = [
  "#7c42b8", // 1 (i)   - royal purple
  "#a63a8c", // 2 (ii°) - magenta
  "#c84239", // 3 (III) - crimson red
  "#d97724", // 4 (iv)  - warm orange
  "#9e8f35", // 5 (v)   - olive gold
  "#4ca13d", // 6 (VI)  - lush green
  "#2f82a8", // 7 (VII) - ocean blue
] as const;

const SHARP_NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"] as const;
const FLAT_NOTES = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"] as const;

const FLAT_MAJOR_KEYS = new Set(["F", "Bb", "Eb", "Ab", "Db", "Gb", "Cb"]);
const FLAT_MINOR_KEYS = new Set(["D", "G", "C", "F", "Bb", "Eb", "Ab"]);

interface ModeSpec {
  readonly label: string;
  readonly isMinorFamily: boolean;
  readonly steps: readonly [number, number, number, number, number, number, number];
  readonly diatonicQualities: readonly ("maj" | "min" | "dim")[];
  readonly unstableDegrees: ReadonlySet<number>; // intervals from key root that have strong melodic pull
  readonly degreeLabels: readonly string[]; // 12 chromatic labels relative to key root
}

const MODE_SPECS: Record<string, ModeSpec> = {
  major: {
    label: "Major",
    isMinorFamily: false,
    steps: [0, 2, 4, 5, 7, 9, 11],
    diatonicQualities: ["maj", "min", "min", "maj", "maj", "min", "dim"],
    unstableDegrees: new Set([5, 11]), // 4 -> 3, 7 -> 1
    degreeLabels: ["1", "♭2", "2", "♭3", "3", "4", "♯4", "5", "♭6", "6", "♭7", "7"],
  },
  minor: {
    label: "Minor",
    isMinorFamily: true,
    steps: [0, 2, 3, 5, 7, 8, 10],
    diatonicQualities: ["min", "dim", "maj", "min", "min", "maj", "maj"],
    unstableDegrees: new Set([2, 5, 8]), // 2 -> 1/♭3, 4 -> ♭3, ♭6 -> 5
    degreeLabels: ["1", "♭2", "2", "♭3", "♮3", "4", "♯4", "5", "♭6", "♮6", "♭7", "♮7"],
  },
  dorian: {
    label: "Dorian",
    isMinorFamily: true,
    steps: [0, 2, 3, 5, 7, 9, 10],
    diatonicQualities: ["min", "min", "maj", "maj", "min", "dim", "maj"],
    unstableDegrees: new Set([2, 5, 9]),
    degreeLabels: ["1", "♭2", "2", "♭3", "♮3", "4", "♯4", "5", "♭6", "6", "♭7", "♮7"],
  },
  phrygian: {
    label: "Phrygian",
    isMinorFamily: true,
    steps: [0, 1, 3, 5, 7, 8, 10],
    diatonicQualities: ["min", "maj", "maj", "min", "dim", "maj", "min"],
    unstableDegrees: new Set([1, 5, 8]),
    degreeLabels: ["1", "♭2", "♮2", "♭3", "♮3", "4", "♯4", "5", "♭6", "♮6", "♭7", "♮7"],
  },
  lydian: {
    label: "Lydian",
    isMinorFamily: false,
    steps: [0, 2, 4, 6, 7, 9, 11],
    diatonicQualities: ["maj", "maj", "min", "dim", "maj", "min", "min"],
    unstableDegrees: new Set([6, 11]),
    degreeLabels: ["1", "♭2", "2", "♭3", "3", "♮4", "♯4", "5", "♭6", "6", "♭7", "7"],
  },
  mixolydian: {
    label: "Mixolydian",
    isMinorFamily: false,
    steps: [0, 2, 4, 5, 7, 9, 10],
    diatonicQualities: ["maj", "min", "dim", "maj", "min", "min", "maj"],
    unstableDegrees: new Set([5, 10]),
    degreeLabels: ["1", "♭2", "2", "♭3", "3", "4", "♯4", "5", "♭6", "6", "♭7", "♮7"],
  },
  locrian: {
    label: "Locrian",
    isMinorFamily: true,
    steps: [0, 1, 3, 5, 6, 8, 10],
    diatonicQualities: ["dim", "maj", "min", "min", "maj", "maj", "min"],
    unstableDegrees: new Set([1, 5, 6, 8]),
    degreeLabels: ["1", "♭2", "♮2", "♭3", "♮3", "4", "♭5", "♮5", "♭6", "♮6", "♭7", "♮7"],
  },
  "harmonic minor": {
    label: "Harmonic Minor",
    isMinorFamily: true,
    steps: [0, 2, 3, 5, 7, 8, 11],
    diatonicQualities: ["min", "dim", "maj", "min", "maj", "maj", "dim"],
    unstableDegrees: new Set([2, 5, 8, 11]),
    degreeLabels: ["1", "♭2", "2", "♭3", "♮3", "4", "♯4", "5", "♭6", "♮6", "♭7", "♮7"],
  },
  "melodic minor": {
    label: "Melodic Minor",
    isMinorFamily: true,
    steps: [0, 2, 3, 5, 7, 9, 11],
    diatonicQualities: ["min", "min", "maj", "maj", "maj", "dim", "dim"],
    unstableDegrees: new Set([2, 5, 11]),
    degreeLabels: ["1", "♭2", "2", "♭3", "♮3", "4", "♯4", "5", "♭6", "♮6", "♭7", "♮7"],
  },
};

function mod12(n: number): number {
  return ((n % 12) + 12) % 12;
}

function normalizeAccidental(s: string): string {
  return s.trim().replaceAll("♯", "#").replaceAll("♭", "b");
}

function getModeSpec(mode: string): ModeSpec {
  const m = mode.trim().toLowerCase().replace(/[_-]+/g, " ");
  if (m === "ionian" || m === "maj") return MODE_SPECS.major;
  if (m === "aeolian" || m === "min" || m === "natural minor") return MODE_SPECS.minor;
  return MODE_SPECS[m] ?? MODE_SPECS.major;
}

function safeKeyPitchClass(key: string): { pc: number; normalizedKey: string } {
  const cleaned = normalizeAccidental(key);
  const match = /^([A-Ga-g])(#{1,2}|b{0,2})/.exec(cleaned);
  if (!match) return { pc: 0, normalizedKey: "C" };
  const root = match[1].toUpperCase() + match[2];
  try {
    return { pc: pitchClass(root), normalizedKey: root };
  } catch {
    return { pc: 0, normalizedKey: "C" };
  }
}

function prefersFlats(key: string, modeSpec: ModeSpec, chordRoot?: string): boolean {
  if (chordRoot?.includes("b")) return true;
  if (chordRoot?.includes("#")) return false;
  return modeSpec.isMinorFamily ? FLAT_MINOR_KEYS.has(key) : FLAT_MAJOR_KEYS.has(key);
}

function pcToNoteName(pc: number, useFlats: boolean): string {
  return (useFlats ? FLAT_NOTES : SHARP_NOTES)[mod12(pc)];
}

interface ParsedChordInfo {
  readonly symbol: string;
  readonly root: string;
  readonly rootPc: number;
  readonly bass: string;
  readonly bassPc: number;
  readonly quality: Quality | "5" | "mMaj7" | "7sus4" | "m11" | "11" | "13" | "m13" | "maj13" | "madd9" | "7alt";
  readonly intervals: readonly number[]; // unique intervals from chordRootPc (0..11)
  readonly chordTonePcs: ReadonlySet<number>; // pitch classes including slash bass
  readonly isPowerChord: boolean;
  readonly hasMajor3rd: boolean;
  readonly hasMinor3rd: boolean;
  readonly hasPerfect5th: boolean;
  readonly hasDim5th: boolean;
  readonly hasAug5th: boolean;
  readonly hasFlat7th: boolean;
  readonly hasMaj7th: boolean;
  readonly isDominant: boolean;
  readonly isMinorTriad: boolean;
  readonly isDiminished: boolean;
  readonly isAugmented: boolean;
  readonly isSus2: boolean;
  readonly isSus4: boolean;
}

const FALLBACK_SUFFIX_INTERVALS: Record<
  string,
  { quality: ParsedChordInfo["quality"]; intervals: readonly number[] }
> = {
  "5": { quality: "5", intervals: [0, 7] },
  "(no3)": { quality: "5", intervals: [0, 7] },
  no3: { quality: "5", intervals: [0, 7] },
  "°": { quality: "dim", intervals: [0, 3, 6] },
  o: { quality: "dim", intervals: [0, 3, 6] },
  "°7": { quality: "dim7", intervals: [0, 3, 6, 9] },
  o7: { quality: "dim7", intervals: [0, 3, 6, 9] },
  "ø": { quality: "m7b5", intervals: [0, 3, 6, 10] },
  "ø7": { quality: "m7b5", intervals: [0, 3, 6, 10] },
  min7b5: { quality: "m7b5", intervals: [0, 3, 6, 10] },
  "+": { quality: "aug", intervals: [0, 4, 8] },
  "+7": { quality: "7alt", intervals: [0, 4, 8, 10] },
  "7#5": { quality: "7alt", intervals: [0, 4, 8, 10] },
  "7b5": { quality: "7alt", intervals: [0, 4, 6, 10] },
  "7b9": { quality: "7alt", intervals: [0, 4, 7, 10, 1] },
  "7#9": { quality: "7alt", intervals: [0, 4, 7, 10, 3] },
  "7#11": { quality: "7alt", intervals: [0, 4, 7, 10, 6] },
  "7b13": { quality: "7alt", intervals: [0, 4, 7, 10, 8] },
  "7alt": { quality: "7alt", intervals: [0, 4, 10] },
  "-": { quality: "min", intervals: [0, 3, 7] },
  "-7": { quality: "min7", intervals: [0, 3, 7, 10] },
  "-9": { quality: "min9", intervals: [0, 3, 7, 10, 2] },
  "△": { quality: "maj7", intervals: [0, 4, 7, 11] },
  "△7": { quality: "maj7", intervals: [0, 4, 7, 11] },
  "Δ": { quality: "maj7", intervals: [0, 4, 7, 11] },
  "Δ7": { quality: "maj7", intervals: [0, 4, 7, 11] },
  madd9: { quality: "madd9", intervals: [0, 3, 7, 2] },
  minadd9: { quality: "madd9", intervals: [0, 3, 7, 2] },
  add2: { quality: "add9", intervals: [0, 4, 7, 2] },
  madd2: { quality: "madd9", intervals: [0, 3, 7, 2] },
  mMaj7: { quality: "mMaj7", intervals: [0, 3, 7, 11] },
  mmaj7: { quality: "mMaj7", intervals: [0, 3, 7, 11] },
  "m(maj7)": { quality: "mMaj7", intervals: [0, 3, 7, 11] },
  minmaj7: { quality: "mMaj7", intervals: [0, 3, 7, 11] },
  "7sus4": { quality: "7sus4", intervals: [0, 5, 7, 10] },
  "7sus": { quality: "7sus4", intervals: [0, 5, 7, 10] },
  "9sus4": { quality: "7sus4", intervals: [0, 5, 7, 10, 2] },
  "11": { quality: "11", intervals: [0, 4, 7, 10, 2, 5] },
  m11: { quality: "m11", intervals: [0, 3, 7, 10, 2, 5] },
  min11: { quality: "m11", intervals: [0, 3, 7, 10, 2, 5] },
  "13": { quality: "13", intervals: [0, 4, 7, 10, 2, 9] },
  m13: { quality: "m13", intervals: [0, 3, 7, 10, 2, 9] },
  min13: { quality: "m13", intervals: [0, 3, 7, 10, 2, 9] },
  maj13: { quality: "maj13", intervals: [0, 4, 7, 11, 2, 9] },
  "6/9": { quality: "6", intervals: [0, 4, 7, 9, 2] },
  "m6/9": { quality: "m6", intervals: [0, 3, 7, 9, 2] },
};

function buildParsedChordInfo(
  symbol: string,
  root: string,
  bass: string,
  quality: ParsedChordInfo["quality"],
  intervals: readonly number[],
): ParsedChordInfo {
  const rootPc = pitchClass(root);
  const bassPc = pitchClass(bass);
  const uniqueIntervals = [...new Set(intervals.map(mod12))];
  const chordTonePcs = new Set<number>(uniqueIntervals.map((iv) => mod12(rootPc + iv)));
  chordTonePcs.add(bassPc);

  const hasMajor3rd = uniqueIntervals.includes(4);
  const hasMinor3rd = uniqueIntervals.includes(3);
  const hasPerfect5th = uniqueIntervals.includes(7);
  const hasDim5th = uniqueIntervals.includes(6) && !hasPerfect5th;
  const hasAug5th = uniqueIntervals.includes(8) && !hasPerfect5th;
  const hasFlat7th = uniqueIntervals.includes(10);
  const hasMaj7th = uniqueIntervals.includes(11);

  return {
    symbol,
    root,
    rootPc,
    bass,
    bassPc,
    quality,
    intervals: uniqueIntervals,
    chordTonePcs,
    isPowerChord: quality === "5",
    hasMajor3rd,
    hasMinor3rd,
    hasPerfect5th,
    hasDim5th,
    hasAug5th,
    hasFlat7th,
    hasMaj7th,
    isDominant: hasMajor3rd && hasFlat7th,
    isMinorTriad: hasMinor3rd && !hasDim5th,
    isDiminished: hasMinor3rd && hasDim5th,
    isAugmented: hasMajor3rd && hasAug5th,
    isSus2: quality === "sus2",
    isSus4: quality === "sus4" || quality === "7sus4",
  };
}

function safeParseChord(chordSymbol: string | null): ParsedChordInfo | null {
  if (!chordSymbol) return null;
  const trimmed = normalizeAccidental(chordSymbol);
  if (!trimmed || /^n\.?c\.?$/i.test(trimmed)) return null;

  // Capitalize root and optional slash bass so lowercase symbols like "c#m/G#" or "gm" parse cleanly.
  const rawMatch = /^([A-Ga-g])([#b]?)([^/]*?)(?:\/([A-Ga-g])([#b]?))?$/.exec(trimmed);
  if (!rawMatch) return null;

  const root = rawMatch[1].toUpperCase() + rawMatch[2];
  const suffix = rawMatch[3].trim();
  const bass = rawMatch[4] ? rawMatch[4].toUpperCase() + (rawMatch[5] ?? "") : root;
  const canonical = root + suffix + (rawMatch[4] ? `/${bass}` : "");

  // 1. Primary path: parse using theory/chords.ts
  try {
    const parsed = parseChord(canonical);
    const spelled = chordNotes(parsed.root, parsed.quality);
    const rootPc = pitchClass(parsed.root);
    const intervals = spelled.map((note) => mod12(pitchClass(note) - rootPc));
    return buildParsedChordInfo(chordSymbol.trim(), parsed.root, parsed.bass, parsed.quality, intervals);
  } catch {
    // 2. Fallback path for power chords (F#5), jazz/pop extensions (madd9, 7sus4, m11, °, +), etc.
    const fallback = FALLBACK_SUFFIX_INTERVALS[suffix];
    if (fallback) {
      return buildParsedChordInfo(chordSymbol.trim(), root, bass, fallback.quality, fallback.intervals);
    }

    // 3. Heuristic fallback for uncommon alterations so we never crash on valid root symbols.
    const isMin = /^(m(?!aj)|min|-)/i.test(suffix);
    const isDim = /^(dim|°|o)/i.test(suffix);
    const isAug = /^(aug|\+)/i.test(suffix);
    const isSus4 = /sus4|sus(?!2)/i.test(suffix);
    const isSus2 = /sus2/i.test(suffix);
    const isPower = /5$|no3/i.test(suffix) && !isDim && !isMin;

    const intervals: number[] = [0];
    if (isPower) {
      intervals.push(7);
      return buildParsedChordInfo(chordSymbol.trim(), root, bass, "5", intervals);
    }
    if (isSus4) intervals.push(5, 7);
    else if (isSus2) intervals.push(2, 7);
    else if (isDim) intervals.push(3, 6);
    else if (isAug) intervals.push(4, 8);
    else if (isMin) intervals.push(3, 7);
    else intervals.push(4, 7);

    if (/maj7|M7|Δ7|△7/.test(suffix)) intervals.push(11);
    else if (/7|9|11|13/.test(suffix) && !/add9|add11|add2|add4/.test(suffix)) {
      intervals.push(isDim ? 9 : 10);
    }
    if (/9/.test(suffix)) intervals.push(2);
    if (/6/.test(suffix) && !/b6/.test(suffix)) intervals.push(9);

    const inferredQuality: ParsedChordInfo["quality"] = isDim
      ? "dim"
      : isAug
        ? "aug"
        : isSus4
          ? "sus4"
          : isSus2
            ? "sus2"
            : isMin
              ? "min"
              : "maj";
    return buildParsedChordInfo(chordSymbol.trim(), root, bass, inferredQuality, intervals);
  }
}

function describeChordToneRole(
  interval: number,
  chord: ParsedChordInfo,
  isBorrowedTone: boolean,
  isSlashBassOnly: boolean,
): string {
  if (isSlashBassOnly) return isBorrowedTone ? "Borrowed Slash Bass" : "Slash Bass Tone";
  const prefix = isBorrowedTone ? "Borrowed " : "";
  switch (interval) {
    case 0:
      return `${prefix}Chord Root (1)`;
    case 3:
      return `${prefix}Chord 3rd`;
    case 4:
      return `${prefix}Chord 3rd`;
    case 6:
      return `${prefix}Chord Diminished 5th`;
    case 7:
      return `${prefix}Chord 5th`;
    case 8:
      return `${prefix}Chord Augmented 5th`;
    case 9:
      return chord.isDiminished ? `${prefix}Chord Dim 7th` : `${prefix}Chord 6th`;
    case 10:
      return `${prefix}Chord ♭7th`;
    case 11:
      return `${prefix}Chord Major 7th`;
    case 2:
      return chord.isSus2 ? `${prefix}Chord Sus2` : `${prefix}Chord 9th`;
    case 5:
      return chord.isSus4 ? `${prefix}Chord Sus4` : `${prefix}Chord 11th`;
    default:
      return `${prefix}Chord Tone`;
  }
}

function shortIntervalRole(interval: number, chord: ParsedChordInfo): string {
  switch (interval) {
    case 0:
      return "Root";
    case 3:
    case 4:
      return "3rd";
    case 6:
      return "♭5th";
    case 7:
      return "5th";
    case 8:
      return "♯5th";
    case 9:
      return chord.isDiminished ? "dim 7th" : "6th";
    case 10:
      return "♭7th";
    case 11:
      return "Maj7th";
    case 2:
      return chord.isSus2 ? "sus2" : "9th";
    case 5:
      return chord.isSus4 ? "sus4" : "11th";
    default:
      return "chord tone";
  }
}

function nearestChordToneResolution(
  notePc: number,
  chord: ParsedChordInfo,
  useFlats: boolean,
): string {
  let downDist = 12;
  let downTargetPc = chord.rootPc;
  let upDist = 12;
  let upTargetPc = chord.rootPc;

  for (const targetPc of chord.chordTonePcs) {
    const down = mod12(notePc - targetPc);
    if (down > 0 && down < downDist) {
      downDist = down;
      downTargetPc = targetPc;
    }
    const up = mod12(targetPc - notePc);
    if (up > 0 && up < upDist) {
      upDist = up;
      upTargetPc = targetPc;
    }
  }

  const downName = pcToNoteName(downTargetPc, useFlats);
  const upName = pcToNoteName(upTargetPc, useFlats);
  const downRole = shortIntervalRole(mod12(downTargetPc - chord.rootPc), chord);
  const upRole = shortIntervalRole(mod12(upTargetPc - chord.rootPc), chord);

  const stepWord = (d: number) => (d === 1 ? "a half-step" : d === 2 ? "a whole step" : `${d} semitones`);

  if (downDist < upDist) {
    return `Pulls down ${stepWord(downDist)} to ${downName} (${downRole} of ${chord.symbol}).`;
  }
  if (upDist < downDist) {
    return `Pulls up ${stepWord(upDist)} to ${upName} (${upRole} of ${chord.symbol}).`;
  }
  return `Step down ${stepWord(downDist)} to ${downName} (${downRole}) or up ${stepWord(upDist)} to ${upName} (${upRole} of ${chord.symbol}).`;
}

function inKeyTendencyHint(
  intervalFromKey: number,
  keyPc: number,
  modeSpec: ModeSpec,
  useFlats: boolean,
): string {
  if (!modeSpec.isMinorFamily) {
    if (intervalFromKey === 5) return `normally pulls down to 3 (${pcToNoteName(keyPc + 4, useFlats)})`;
    if (intervalFromKey === 11) return `normally pulls up to 1 (${pcToNoteName(keyPc, useFlats)})`;
  } else {
    if (intervalFromKey === 8) return `normally pulls down to 5 (${pcToNoteName(keyPc + 7, useFlats)})`;
    if (intervalFromKey === 5) return `normally pulls down to ♭3 (${pcToNoteName(keyPc + 3, useFlats)})`;
    if (intervalFromKey === 2) return `normally leans toward 1 (${pcToNoteName(keyPc, useFlats)})`;
  }
  return "normally feels active and restless";
}

function analyzeWithoutChord(
  notePc: number,
  keyPc: number,
  keyDisplay: string,
  noteName: string,
  modeSpec: ModeSpec,
  useFlats: boolean,
): ChordNoteAnalysis {
  const intervalFromKey = mod12(notePc - keyPc);
  const degreeLabel = modeSpec.degreeLabels[intervalFromKey];
  const isDiatonic = modeSpec.steps.includes(intervalFromKey);
  const isUnstable = !isDiatonic || modeSpec.unstableDegrees.has(intervalFromKey);
  const keyThird = modeSpec.steps[2];
  const keyFifth = modeSpec.steps[4];

  if (intervalFromKey === 0) {
    return {
      chordSymbol: null,
      chordToneRole: "Key Tonic (1)",
      stability: "stable",
      stabilityLabel: "Tonic Home",
      badgeColor: BADGE_COLORS.stable,
      overChordTension: 6,
      explanation: `${noteName} is the tonic (1) of ${keyDisplay} — total home-base resolution even without a chord underneath.`,
      resolutionHint: "Complete tonal rest — hold or end phrases here freely.",
      isChordTone: false,
      stabilizedByChord: false,
    };
  }

  if (intervalFromKey === keyThird || intervalFromKey === keyFifth) {
    const role = intervalFromKey === keyFifth ? "Key 5th (5)" : `Key 3rd (${degreeLabel})`;
    return {
      chordSymbol: null,
      chordToneRole: role,
      stability: "stable",
      stabilityLabel: "Stable in Key",
      badgeColor: BADGE_COLORS.stable,
      overChordTension: 16,
      explanation: `${noteName} (${degreeLabel}) is a pillar of the ${keyDisplay} tonic triad — naturally grounded on its own.`,
      resolutionHint: "Stable melodic anchor in the key; add a chord underneath to shape its color.",
      isChordTone: false,
      stabilizedByChord: false,
    };
  }

  if (!isDiatonic) {
    const nearestDown = pcToNoteName(notePc - 1, useFlats);
    const nearestUp = pcToNoteName(notePc + 1, useFlats);
    return {
      chordSymbol: null,
      chordToneRole: "Chromatic Passing",
      stability: "tension",
      stabilityLabel: "Chromatic in Key",
      badgeColor: BADGE_COLORS.tension,
      overChordTension: 72,
      explanation: `${noteName} (${degreeLabel}) sits outside ${keyDisplay} with no borrowed chord to anchor it — strong chromatic tension.`,
      resolutionHint: `Resolve by half-step to ${nearestDown} or ${nearestUp}, or place a borrowed chord underneath to stabilize it.`,
      isChordTone: false,
      stabilizedByChord: false,
    };
  }

  if (isUnstable) {
    return {
      chordSymbol: null,
      chordToneRole: `Active Scale Degree (${degreeLabel})`,
      stability: "tension",
      stabilityLabel: "Tender Tension",
      badgeColor: BADGE_COLORS.tension,
      overChordTension: 56,
      explanation: `Degree ${degreeLabel} (${noteName}) ${inKeyTendencyHint(intervalFromKey, keyPc, modeSpec, useFlats)} in ${keyDisplay}.`,
      resolutionHint: "Follow its natural scale pull, or harmonize it as a chord tone to anchor it.",
      isChordTone: false,
      stabilizedByChord: false,
    };
  }

  return {
    chordSymbol: null,
    chordToneRole: `Scale Color (${degreeLabel})`,
    stability: "color",
    stabilityLabel: "Melodic Color",
    badgeColor: BADGE_COLORS.color,
    overChordTension: 34,
    explanation: `Degree ${degreeLabel} (${noteName}) adds expressive diatonic motion in ${keyDisplay} without clashing.`,
    resolutionHint: "Flows naturally into neighboring tonic tones or anchors smoothly over matching chords.",
    isChordTone: false,
    stabilizedByChord: false,
  };
}

/**
 * Analyze how a melody note feels in the context of the active chord vs. its default in-key gravity.
 */
function nearestResolutionTargets(
  midi: number,
  chord: ParsedChordInfo,
  useFlats: boolean,
): ResolutionTarget[] {
  const notePc = mod12(midi);
  const out: ResolutionTarget[] = [];
  const seen = new Set<number>();
  for (const delta of [-1, 1, -2, 2]) {
    const targetMidi = midi + delta;
    if (targetMidi < 24 || targetMidi > 108) continue;
    const targetPc = mod12(notePc + delta);
    if (!chord.chordTonePcs.has(targetPc) || seen.has(targetMidi)) continue;
    seen.add(targetMidi);
    const iv = mod12(targetPc - chord.rootPc);
    const role = chord.intervals.includes(iv) ? shortIntervalRole(iv, chord) : "bass";
    out.push({
      midi: targetMidi,
      noteName: pcToNoteName(targetPc, useFlats),
      role,
      direction: delta > 0 ? "up" : "down",
      semitones: Math.abs(delta),
    });
    if (out.length >= 2) break;
  }
  return out;
}

function detectMotionTag(
  midi: number,
  isChordTone: boolean,
  ctx?: MotionContext,
): string | undefined {
  if (!ctx) return undefined;
  const { prevPitch, nextPitch } = ctx;
  if (!isChordTone && prevPitch !== undefined && nextPitch !== undefined) {
    if (prevPitch === midi && (nextPitch === midi - 1 || nextPitch === midi - 2)) {
      return "Suspension";
    }
    const dPrev = midi - prevPitch;
    const dNext = nextPitch - midi;
    if (Math.abs(dPrev) >= 1 && Math.abs(dPrev) <= 2 && Math.abs(dNext) >= 1 && Math.abs(dNext) <= 2) {
      if (Math.sign(dPrev) === Math.sign(dNext)) return "Passing tone";
      if (prevPitch === nextPitch) return "Neighbor tone";
    }
  }
  return undefined;
}

export function analyzeNoteOverChord(
  midiPitch: number,
  chordSymbol: string | null,
  key: string,
  mode: string = "major",
  motionContext?: MotionContext,
): ChordNoteAnalysis {
  const base = analyzeNoteOverChordCore(midiPitch, chordSymbol, key, mode);
  const parsed = safeParseChord(chordSymbol);
  if (!parsed) return base;
  const modeSpec = getModeSpec(mode);
  const { normalizedKey } = safeKeyPitchClass(key);
  const useFlats = prefersFlats(normalizedKey, modeSpec, parsed.root);
  const resolutions = base.isChordTone ? [] : nearestResolutionTargets(Math.round(midiPitch), parsed, useFlats);
  const motionTag = detectMotionTag(Math.round(midiPitch), base.isChordTone, motionContext);
  if (!motionTag) {
    return { ...base, resolutions };
  }
  const extra =
    motionTag === "Suspension"
      ? " Works as a classic prepared suspension resolving down by step."
      : motionTag === "Passing tone"
        ? " Connects smoothly as a stepwise passing tone."
        : " Acts as an expressive neighbor-tone ornament.";
  return {
    ...base,
    resolutions,
    motionTag,
    stabilityLabel: motionTag === "Suspension" ? "Suspension (Resolves)" : `${motionTag} · ${base.stabilityLabel}`,
    explanation: base.explanation + extra,
  };
}

function analyzeNoteOverChordCore(
  midiPitch: number,
  chordSymbol: string | null,
  key: string,
  mode: string = "major",
): ChordNoteAnalysis {
  const modeSpec = getModeSpec(mode);
  const { pc: keyPc, normalizedKey } = safeKeyPitchClass(key);
  const keyDisplay = `${normalizedKey} ${modeSpec.label}`;
  const notePc = mod12(Math.round(midiPitch));
  const parsed = safeParseChord(chordSymbol);
  const useFlats = prefersFlats(normalizedKey, modeSpec, parsed?.root);

  const { noteName } = spellPitchInKey(notePc, normalizedKey, modeSpec.isMinorFamily ? "minor" : "major");

  if (!parsed) {
    return analyzeWithoutChord(notePc, keyPc, keyDisplay, noteName, modeSpec, useFlats);
  }

  const intervalFromChordRoot = mod12(notePc - parsed.rootPc);
  const intervalFromKey = mod12(notePc - keyPc);
  const degreeLabel = modeSpec.degreeLabels[intervalFromKey];
  const isDiatonicInKey = modeSpec.steps.includes(intervalFromKey);
  const isUnstableInKey = !isDiatonicInKey || modeSpec.unstableDegrees.has(intervalFromKey);
  const isChordTone = parsed.chordTonePcs.has(notePc);
  const isSlashBassOnly =
    isChordTone && notePc === parsed.bassPc && !parsed.intervals.includes(intervalFromChordRoot);
  const romanInfo = chordToRomanNumeral(parsed.symbol, normalizedKey, mode);
  const chordLabel = `${parsed.symbol} (${romanInfo.roman})`;

  // ── CASE 1: NOTE IS A CHORD TONE ──────────────────────────────────────────
  if (isChordTone) {
    const isSeventhTone = intervalFromChordRoot === 10 || intervalFromChordRoot === 11;
    const isAlteredFifth =
      (intervalFromChordRoot === 6 && parsed.hasDim5th) ||
      (intervalFromChordRoot === 8 && parsed.hasAug5th);
    const isSusTone =
      (intervalFromChordRoot === 2 && parsed.isSus2) ||
      (intervalFromChordRoot === 5 && parsed.isSus4);

    // 1a. Normally CHROMATIC in the key, now anchored as a chord tone -> Borrowed-Stable!
    if (!isDiatonicInKey) {
      const role = describeChordToneRole(intervalFromChordRoot, parsed, true, isSlashBassOnly);
      const baseTension =
        intervalFromChordRoot === 0
          ? 16
          : intervalFromChordRoot === 7
            ? 20
            : isSeventhTone || isAlteredFifth
              ? 30
              : 24;
      const roleClean = role.replace(/^Borrowed /, "");
      return {
        chordSymbol: parsed.symbol,
        chordToneRole: role,
        stability: "borrowed-stable",
        stabilityLabel: "Borrowed · Stable on Chord",
        badgeColor: BADGE_COLORS["borrowed-stable"],
        overChordTension: baseTension,
        explanation: `Normally chromatic (${degreeLabel}) in ${keyDisplay}, but over ${chordLabel} it's the ${roleClean} — grounded, bittersweet stability!`,
        resolutionHint: `Anchored solidly on ${romanInfo.roman} — linger on this borrowed color, or resolve gently by half-step when the chord changes.`,
        isChordTone: true,
        stabilizedByChord: true,
      };
    }

    // 1b. Normally UNSTABLE diatonic degree in the key (e.g. 4 over IV/ii, 7 over V/iii, b6 over VI/iv) -> Stabilized!
    if (isUnstableInKey) {
      const role = describeChordToneRole(intervalFromChordRoot, parsed, false, isSlashBassOnly);
      const baseTension =
        intervalFromChordRoot === 0
          ? 10
          : intervalFromChordRoot === 7
            ? 14
            : isSeventhTone
              ? 32
              : isAlteredFifth
                ? 34
                : isSusTone
                  ? 28
                  : 18;
      return {
        chordSymbol: parsed.symbol,
        chordToneRole: role,
        stability: "stable",
        stabilityLabel: "Stable on Chord",
        badgeColor: BADGE_COLORS.stable,
        overChordTension: baseTension,
        explanation: `Degree ${degreeLabel} ${inKeyTendencyHint(intervalFromKey, keyPc, modeSpec, useFlats)} in ${keyDisplay}, but over ${chordLabel} it's the ${role} — rock-solid stability here!`,
        resolutionHint: `Anchored solidly on ${romanInfo.roman} — hold freely!`,
        isChordTone: true,
        stabilizedByChord: true,
      };
    }

    // 1c. Already stable/neutral in key AND a chord tone -> Stable Chord Tone (or Smooth 7th).
    const role = describeChordToneRole(intervalFromChordRoot, parsed, false, isSlashBassOnly);
    const overChordTension =
      intervalFromChordRoot === 0
        ? 8
        : intervalFromChordRoot === 7
          ? 12
          : isSeventhTone
            ? 32
            : isAlteredFifth
              ? 34
              : isSusTone
                ? 28
                : intervalFromChordRoot === 2 || intervalFromChordRoot === 9
                  ? 22
                  : 16;
    const stabilityLabel = isSeventhTone ? "Smooth 7th" : "Stable Chord Tone";
    const flavor = isSeventhTone
      ? `gives ${chordLabel} a warm, velvety 7th sheen without clashing.`
      : `locks cleanly into ${chordLabel} as the ${role}.`;

    return {
      chordSymbol: parsed.symbol,
      chordToneRole: role,
      stability: "stable",
      stabilityLabel,
      badgeColor: BADGE_COLORS.stable,
      overChordTension,
      explanation: `${noteName} (degree ${degreeLabel}) ${flavor}`,
      resolutionHint: `Anchored solidly on ${romanInfo.roman} — hold freely or leap from here cleanly.`,
      isChordTone: true,
      stabilizedByChord: false,
    };
  }

  // ── CASE 2: NON-CHORD TONE ANALYSIS ───────────────────────────────────────
  const rootName = pcToNoteName(parsed.rootPc, useFlats);
  const thirdPc = parsed.hasMajor3rd
    ? mod12(parsed.rootPc + 4)
    : parsed.hasMinor3rd
      ? mod12(parsed.rootPc + 3)
      : null;
  const thirdName = thirdPc !== null ? pcToNoteName(thirdPc, useFlats) : null;
  const fifthName = pcToNoteName(parsed.rootPc + 7, useFlats);
  const resolutionHint = nearestChordToneResolution(notePc, parsed, useFlats);

  // 2a. 9th Extension (2 semitones above chord root)
  if (intervalFromChordRoot === 2) {
    return {
      chordSymbol: parsed.symbol,
      chordToneRole: "9th Extension",
      stability: "color",
      stabilityLabel: "Warm 9th Color",
      badgeColor: BADGE_COLORS.color,
      overChordTension: isDiatonicInKey ? 38 : 48,
      explanation: `${noteName} adds lush, open 9th color over ${chordLabel} — expressive and modern without clashing against the chord tones.`,
      resolutionHint: `Hold for dreamy 9th color, or ${resolutionHint.charAt(0).toLowerCase()}${resolutionHint.slice(1)}`,
      isChordTone: false,
      stabilizedByChord: false,
    };
  }

  // 2b. 4th / 11th above chord root (5 semitones)
  if (intervalFromChordRoot === 5) {
    if (parsed.hasMajor3rd && thirdName) {
      return {
        chordSymbol: parsed.symbol,
        chordToneRole: "Sus4 / Active 4th",
        stability: "avoid",
        stabilityLabel: "Sus4 / Active Rub",
        badgeColor: BADGE_COLORS.avoid,
        overChordTension: 82,
        explanation: `${noteName} clashes a half-step above the major 3rd (${thirdName}) of ${chordLabel} — use as a passing tone or resolve down to the 3rd.`,
        resolutionHint: `Pulls down a half-step to ${thirdName} (3rd of ${parsed.symbol}).`,
        isChordTone: false,
        stabilizedByChord: false,
      };
    }
    if (parsed.hasMinor3rd && thirdName) {
      return {
        chordSymbol: parsed.symbol,
        chordToneRole: "11th Extension",
        stability: "color",
        stabilityLabel: "Lush 11th Color",
        badgeColor: BADGE_COLORS.color,
        overChordTension: 36,
        explanation: `${noteName} sits a whole step above the minor 3rd (${thirdName}) of ${chordLabel} — sounds smooth and spacious over a minor chord!`,
        resolutionHint: `Hold freely as an 11th color, or step down a whole step to ${thirdName} (3rd of ${parsed.symbol}).`,
        isChordTone: false,
        stabilizedByChord: false,
      };
    }
    return {
      chordSymbol: parsed.symbol,
      chordToneRole: "Suspended 4th",
      stability: "color",
      stabilityLabel: "Open 4th Color",
      badgeColor: BADGE_COLORS.color,
      overChordTension: 44,
      explanation: `${noteName} creates a bright suspended 4th color over ${chordLabel} with no major 3rd to clash against.`,
      resolutionHint,
      isChordTone: false,
      stabilizedByChord: false,
    };
  }

  // 2c. 6th / 13th above chord root (9 semitones)
  if (intervalFromChordRoot === 9) {
    if (parsed.hasMajor3rd || parsed.isPowerChord || parsed.isSus2 || parsed.isSus4) {
      return {
        chordSymbol: parsed.symbol,
        chordToneRole: "6th / 13th Extension",
        stability: "color",
        stabilityLabel: "Open 6th/13th Color",
        badgeColor: BADGE_COLORS.color,
        overChordTension: isDiatonicInKey ? 42 : 52,
        explanation: `${noteName} adds warm 6th/13th lift over ${chordLabel} — classic pop and soul upper-structure color.`,
        resolutionHint: `Sing freely as a 6th/13th color, or step down a whole step to ${fifthName} (5th of ${parsed.symbol}).`,
        isChordTone: false,
        stabilizedByChord: false,
      };
    }
    return {
      chordSymbol: parsed.symbol,
      chordToneRole: isDiatonicInKey ? "Dorian 6th Color" : "6th Extension",
      stability: isDiatonicInKey ? "color" : "tension",
      stabilityLabel: isDiatonicInKey ? "Dorian 6th Color" : "Tender Tension",
      badgeColor: isDiatonicInKey ? BADGE_COLORS.color : BADGE_COLORS.tension,
      overChordTension: isDiatonicInKey ? 46 : 62,
      explanation: isDiatonicInKey
        ? `${noteName} brings bittersweet Dorian 6th color over minor chord ${chordLabel}.`
        : `${noteName} sits outside ${keyDisplay} as a raised 6th over ${chordLabel} — tense, yearning color.`,
      resolutionHint,
      isChordTone: false,
      stabilizedByChord: false,
    };
  }

  // 2d. ♭9 clash (1 semitone above chord root)
  if (intervalFromChordRoot === 1) {
    const isDomB9 = parsed.isDominant;
    return {
      chordSymbol: parsed.symbol,
      chordToneRole: isDomB9 ? "Altered ♭9 Tension" : "♭9 Active Rub",
      stability: isDomB9 ? "tension" : "avoid",
      stabilityLabel: isDomB9 ? "Dramatic ♭9 Tension" : "Active ♭9 Rub",
      badgeColor: isDomB9 ? BADGE_COLORS.tension : BADGE_COLORS.avoid,
      overChordTension: isDomB9 ? 74 : 88,
      explanation: isDomB9
        ? `${noteName} creates dramatic dominant ♭9 tension over ${chordLabel} — leans hard into the next chord's resolution.`
        : `${noteName} grinds a half-step above the chord root (${rootName}) of ${chordLabel} — harsh rub unless used as a quick chromatic approach.`,
      resolutionHint: `Pulls strongly down a half-step to ${rootName} (Root of ${parsed.symbol}).`,
      isChordTone: false,
      stabilizedByChord: false,
    };
  }

  // 2e. ♭13 / ♭6 (8 semitones above chord root — half-step rub above 5th)
  if (intervalFromChordRoot === 8) {
    if (parsed.isDominant) {
      return {
        chordSymbol: parsed.symbol,
        chordToneRole: "Altered ♭13 Tension",
        stability: "tension",
        stabilityLabel: "Altered ♭13 Tension",
        badgeColor: BADGE_COLORS.tension,
        overChordTension: 68,
        explanation: `${noteName} adds expressive dominant ♭13 pull over ${chordLabel}, intensifying the turnaround.`,
        resolutionHint: `Pulls down a half-step to ${fifthName} (5th of ${parsed.symbol}) or resolves cleanly into the next chord.`,
        isChordTone: false,
        stabilizedByChord: false,
      };
    }
    if (parsed.hasPerfect5th) {
      return {
        chordSymbol: parsed.symbol,
        chordToneRole: "♭13 / Active ♭6 Rub",
        stability: "avoid",
        stabilityLabel: "Active Rub / Passing",
        badgeColor: BADGE_COLORS.avoid,
        overChordTension: 84,
        explanation: `${noteName} rubs a half-step above the 5th (${fifthName}) of ${chordLabel} — high tension that wants immediate downward release.`,
        resolutionHint: `Pulls down a half-step to ${fifthName} (5th of ${parsed.symbol}).`,
        isChordTone: false,
        stabilizedByChord: false,
      };
    }
  }

  // 2f. ♯11 / Tritone (6 semitones above chord root)
  if (intervalFromChordRoot === 6) {
    if (parsed.hasMajor3rd && isDiatonicInKey) {
      return {
        chordSymbol: parsed.symbol,
        chordToneRole: "♯11 Lydian Color",
        stability: "color",
        stabilityLabel: "Lydian ♯11 Color",
        badgeColor: BADGE_COLORS.color,
        overChordTension: 48,
        explanation: `${noteName} (degree ${degreeLabel}) floats as a dreamy Lydian ♯11 over ${chordLabel} — luminous, cinematic tension.`,
        resolutionHint: `Let it shimmer as a ♯11 color, or resolve up a half-step to ${fifthName} (5th of ${parsed.symbol}).`,
        isChordTone: false,
        stabilizedByChord: false,
      };
    }
    return {
      chordSymbol: parsed.symbol,
      chordToneRole: "Tritone / ♯11 Tension",
      stability: "tension",
      stabilityLabel: "Tritone Tension",
      badgeColor: BADGE_COLORS.tension,
      overChordTension: 68,
      explanation: `${noteName} forms a sharp tritone against the root (${rootName}) of ${chordLabel} — edgy blues or cinematic pull.`,
      resolutionHint,
      isChordTone: false,
      stabilizedByChord: false,
    };
  }

  // 2g. Major 7th above root (11 semitones) when not already in chord
  if (intervalFromChordRoot === 11) {
    if (parsed.hasFlat7th) {
      const b7Name = pcToNoteName(parsed.rootPc + 10, useFlats);
      return {
        chordSymbol: parsed.symbol,
        chordToneRole: "Maj7 / ♭7 Clash",
        stability: "avoid",
        stabilityLabel: "Active Rub / Passing",
        badgeColor: BADGE_COLORS.avoid,
        overChordTension: 86,
        explanation: `${noteName} clashes a half-step against the ♭7 (${b7Name}) of ${chordLabel}.`,
        resolutionHint: `Pulls up a half-step to ${rootName} (Root) or down a half-step to ${b7Name} (♭7th of ${parsed.symbol}).`,
        isChordTone: false,
        stabilizedByChord: false,
      };
    }
    if (parsed.hasMajor3rd && isDiatonicInKey) {
      return {
        chordSymbol: parsed.symbol,
        chordToneRole: "Major 7th Color",
        stability: "color",
        stabilityLabel: "Dreamy Maj7 Color",
        badgeColor: BADGE_COLORS.color,
        overChordTension: 44,
        explanation: `${noteName} turns ${chordLabel} into an implied Major 7th — nostalgic, airy color.`,
        resolutionHint: `Hold for dreamy Maj7 color, or lift a half-step to ${rootName} (Root of ${parsed.symbol}).`,
        isChordTone: false,
        stabilizedByChord: false,
      };
    }
    return {
      chordSymbol: parsed.symbol,
      chordToneRole: "Leading-Tone Tension",
      stability: "tension",
      stabilityLabel: "Tender Tension",
      badgeColor: BADGE_COLORS.tension,
      overChordTension: 64,
      explanation: `${noteName} sits a half-step below the root (${rootName}) of ${chordLabel}, creating an eager upward pull.`,
      resolutionHint: `Pulls up a half-step to ${rootName} (Root of ${parsed.symbol}).`,
      isChordTone: false,
      stabilizedByChord: false,
    };
  }

  // 2h. Minor 7th above root (10 semitones) when not already in chord
  if (intervalFromChordRoot === 10) {
    if (parsed.hasMaj7th) {
      const maj7Name = pcToNoteName(parsed.rootPc + 11, useFlats);
      return {
        chordSymbol: parsed.symbol,
        chordToneRole: "♭7 / Maj7 Clash",
        stability: "avoid",
        stabilityLabel: "Active Rub / Passing",
        badgeColor: BADGE_COLORS.avoid,
        overChordTension: 85,
        explanation: `${noteName} rubs a half-step below the Major 7th (${maj7Name}) of ${chordLabel}.`,
        resolutionHint: `Resolve up a half-step to ${maj7Name} (Maj7th of ${parsed.symbol}).`,
        isChordTone: false,
        stabilizedByChord: false,
      };
    }
    if (parsed.hasMinor3rd || isDiatonicInKey) {
      return {
        chordSymbol: parsed.symbol,
        chordToneRole: "♭7 Extension",
        stability: "color",
        stabilityLabel: "Smooth ♭7 Color",
        badgeColor: BADGE_COLORS.color,
        overChordTension: 40,
        explanation: `${noteName} smoothly implies a soulful 7th over ${chordLabel} — relaxed, melodic warmth.`,
        resolutionHint: `Hold comfortably as an implied 7th, or ${resolutionHint.charAt(0).toLowerCase()}${resolutionHint.slice(1)}`,
        isChordTone: false,
        stabilizedByChord: false,
      };
    }
    return {
      chordSymbol: parsed.symbol,
      chordToneRole: "Bluesy ♭7 Pull",
      stability: "tension",
      stabilityLabel: "Bluesy ♭7 Tension",
      badgeColor: BADGE_COLORS.tension,
      overChordTension: 56,
      explanation: `${noteName} adds gritty blues-dominant tension over ${chordLabel}, leaning toward the IV chord.`,
      resolutionHint,
      isChordTone: false,
      stabilizedByChord: false,
    };
  }

  // 2i. Minor 3rd / ♯9 over major chord (3 semitones) or Major 3rd over minor chord (4 semitones)
  if (intervalFromChordRoot === 3 && parsed.hasMajor3rd && thirdName) {
    if (parsed.isDominant) {
      return {
        chordSymbol: parsed.symbol,
        chordToneRole: "♯9 Blues Tension",
        stability: "tension",
        stabilityLabel: "Blues ♯9 Tension",
        badgeColor: BADGE_COLORS.tension,
        overChordTension: 64,
        explanation: `${noteName} gives classic gritty blues ♯9 bite over dominant ${chordLabel}.`,
        resolutionHint: `Slide up a half-step to ${thirdName} (3rd of ${parsed.symbol}) or drop to ${rootName}.`,
        isChordTone: false,
        stabilizedByChord: false,
      };
    }
    return {
      chordSymbol: parsed.symbol,
      chordToneRole: "Cross-Relation Clash",
      stability: "avoid",
      stabilityLabel: "Active Rub / Passing",
      badgeColor: BADGE_COLORS.avoid,
      overChordTension: 80,
      explanation: `${noteName} clashes a half-step below the major 3rd (${thirdName}) of ${chordLabel} — best as a quick blues grace note sliding up.`,
      resolutionHint: `Pulls up a half-step to ${thirdName} (3rd of ${parsed.symbol}).`,
      isChordTone: false,
      stabilizedByChord: false,
    };
  }

  if (intervalFromChordRoot === 4 && parsed.hasMinor3rd && thirdName) {
    return {
      chordSymbol: parsed.symbol,
      chordToneRole: "Cross-Relation Clash",
      stability: "avoid",
      stabilityLabel: "Active Rub / Passing",
      badgeColor: BADGE_COLORS.avoid,
      overChordTension: 84,
      explanation: `${noteName} clashes a half-step above the minor 3rd (${thirdName}) of ${chordLabel}.`,
      resolutionHint: `Pulls down a half-step to ${thirdName} (3rd of ${parsed.symbol}).`,
      isChordTone: false,
      stabilizedByChord: false,
    };
  }

  // 2j. Default passing / chromatic tension
  return {
    chordSymbol: parsed.symbol,
    chordToneRole: isDiatonicInKey ? "Diatonic Passing Tone" : "Chromatic Passing",
    stability: "tension",
    stabilityLabel: isDiatonicInKey ? "Tender Tension" : "Chromatic Tension",
    badgeColor: BADGE_COLORS.tension,
    overChordTension: isDiatonicInKey ? 58 : 74,
    explanation: isDiatonicInKey
      ? `${noteName} (degree ${degreeLabel}) is in ${keyDisplay} but outside ${chordLabel} — creates forward melodic motion.`
      : `${noteName} (${degreeLabel}) is chromatic to both ${keyDisplay} and ${chordLabel} — vivid passing tension.`,
    resolutionHint,
    isChordTone: false,
    stabilizedByChord: false,
  };
}

// ── ROMAN NUMERAL & HOOKTHEORY CHORD COLOR MAPPER ───────────────────────────

const UPPER_ROMANS = ["I", "II", "III", "IV", "V", "VI", "VII"] as const;
const LOWER_ROMANS = ["i", "ii", "iii", "iv", "v", "vi", "vii"] as const;

function resolveDegreeAndAccidental(
  rootInterval: number,
  chordRootName: string,
  modeSpec: ModeSpec,
): { degreeIndex: number; accidental: string; rootIsDiatonic: boolean } {
  const diatonicIdx = modeSpec.steps.indexOf(rootInterval);
  if (diatonicIdx !== -1) {
    return { degreeIndex: diatonicIdx, accidental: "", rootIsDiatonic: true };
  }

  // Chromatic root relative to the active mode.
  if (!modeSpec.isMinorFamily) {
    // Major-family chromatic degrees
    switch (rootInterval) {
      case 1:
        return { degreeIndex: 1, accidental: "♭", rootIsDiatonic: false };
      case 3:
        return { degreeIndex: 2, accidental: "♭", rootIsDiatonic: false };
      case 6:
        return chordRootName.includes("b")
          ? { degreeIndex: 4, accidental: "♭", rootIsDiatonic: false }
          : { degreeIndex: 3, accidental: "♯", rootIsDiatonic: false };
      case 8:
        return { degreeIndex: 5, accidental: "♭", rootIsDiatonic: false };
      case 10:
        return { degreeIndex: 6, accidental: "♭", rootIsDiatonic: false };
      default:
        return { degreeIndex: 0, accidental: "", rootIsDiatonic: false };
    }
  }

  // Minor-family chromatic degrees
  switch (rootInterval) {
    case 1:
      return { degreeIndex: 1, accidental: "♭", rootIsDiatonic: false };
    case 4:
      return { degreeIndex: 2, accidental: "♮", rootIsDiatonic: false };
    case 6:
      return chordRootName.includes("b")
        ? { degreeIndex: 4, accidental: "♭", rootIsDiatonic: false }
        : { degreeIndex: 3, accidental: "♯", rootIsDiatonic: false };
    case 9:
      return { degreeIndex: 5, accidental: "♮", rootIsDiatonic: false };
    case 11:
      return { degreeIndex: 6, accidental: "", rootIsDiatonic: false }; // harmonic minor leading tone (vii°)
    default:
      return { degreeIndex: 0, accidental: "", rootIsDiatonic: false };
  }
}

function formatFiguredBassAndQuality(chord: ParsedChordInfo): string {
  const bassInterval = mod12(chord.bassPc - chord.rootPc);
  const isSeventh =
    chord.quality === "7" ||
    chord.quality === "maj7" ||
    chord.quality === "min7" ||
    chord.quality === "m7b5" ||
    chord.quality === "dim7" ||
    chord.quality === "mMaj7" ||
    chord.quality === "7sus4" ||
    chord.quality === "7alt";

  const qualityPrefix =
    chord.quality === "dim"
      ? "°"
      : chord.quality === "dim7"
        ? "°"
        : chord.quality === "m7b5"
          ? "ø"
          : chord.quality === "aug"
            ? "+"
            : chord.quality === "maj7" || chord.quality === "maj9" || chord.quality === "maj13"
              ? "maj"
              : chord.quality === "mMaj7"
                ? "(maj7)"
                : "";

  // Power chord (no 3rd), matching Hooktheory's vi(no3)
  if (chord.isPowerChord) {
    return bassInterval === 7 ? "(no3)⁶₄" : "(no3)";
  }

  // Root position
  if (bassInterval === 0) {
    if (chord.quality === "dim") return "°";
    if (chord.quality === "aug") return "+";
    if (chord.quality === "dim7") return "°⁷";
    if (chord.quality === "m7b5") return "ø⁷";
    if (chord.quality === "maj7") return "maj⁷";
    if (chord.quality === "7" || chord.quality === "min7") return "⁷";
    if (chord.quality === "9" || chord.quality === "min9") return "⁹";
    if (chord.quality === "maj9") return "maj⁹";
    if (chord.quality === "11" || chord.quality === "m11") return "¹¹";
    if (chord.quality === "13" || chord.quality === "m13") return "¹³";
    if (chord.quality === "maj13") return "maj¹³";
    if (chord.quality === "6" || chord.quality === "m6") return "⁶";
    if (chord.quality === "sus2") return "sus2";
    if (chord.quality === "sus4") return "sus4";
    if (chord.quality === "7sus4") return "⁷sus4";
    if (chord.quality === "add9" || chord.quality === "madd9") return "add9";
    if (chord.quality === "mMaj7") return "(maj7)";
    if (chord.quality === "7alt") return "⁷alt";
    return "";
  }

  // Inversions (figured bass)
  if (isSeventh) {
    if (bassInterval === 3 || bassInterval === 4) return `${qualityPrefix}⁶₅`;
    if (bassInterval === 6 || bassInterval === 7 || bassInterval === 8) return `${qualityPrefix}⁴₃`;
    if (bassInterval === 9 || bassInterval === 10 || bassInterval === 11) return `${qualityPrefix}⁴₂`;
  } else {
    if (bassInterval === 3 || bassInterval === 4) return `${qualityPrefix}⁶`;
    if (bassInterval === 6 || bassInterval === 7 || bassInterval === 8) return `${qualityPrefix}⁶₄`;
  }

  // Non-chord-tone pedal slash bass (e.g. F/G -> IV/G)
  return `${qualityPrefix}/${chord.bass}`;
}

/**
 * Convert a chord symbol into its Roman numeral, 0-based scale degree index,
 * Hooktheory chord block color, and borrowed-chord flag for the active key & mode.
 */
export function chordToRomanNumeral(
  chordSymbol: string,
  key: string,
  mode: string = "major",
): RomanNumeralInfo {
  const modeSpec = getModeSpec(mode);
  const { pc: keyPc } = safeKeyPitchClass(key);
  const parsed = safeParseChord(chordSymbol);
  const palette = modeSpec.isMinorFamily ? MINOR_CHORD_COLORS : MAJOR_CHORD_COLORS;

  if (!parsed) {
    return {
      roman: chordSymbol.trim() || "—",
      degreeIndex: 0,
      color: "#64748b",
      isBorrowed: false,
      chordFunction: "tonic",
      chordFunctionLabel: "Neutral",
    };
  }

  const rootInterval = mod12(parsed.rootPc - keyPc);
  const { degreeIndex, accidental, rootIsDiatonic } = resolveDegreeAndAccidental(
    rootInterval,
    parsed.root,
    modeSpec,
  );

  const expectedDiatonicQuality = modeSpec.diatonicQualities[degreeIndex];

  // Power chords inherit the diatonic case of their scale degree (e.g. F#5 in A major -> vi(no3))
  const useLowercase = parsed.isPowerChord
    ? expectedDiatonicQuality !== "maj"
    : parsed.isMinorTriad || parsed.isDiminished;

  const baseRoman = useLowercase ? LOWER_ROMANS[degreeIndex] : UPPER_ROMANS[degreeIndex];
  const suffix = formatFiguredBassAndQuality(parsed);
  const roman = `${accidental}${baseRoman}${suffix}`;

  // Determine whether the chord is borrowed / chromatic relative to the key.
  let isBorrowed = !rootIsDiatonic;
  if (!isBorrowed && !parsed.isPowerChord && !parsed.isSus2 && !parsed.isSus4) {
    if (expectedDiatonicQuality === "maj" && (parsed.isMinorTriad || parsed.isDiminished)) {
      isBorrowed = true;
    } else if (expectedDiatonicQuality === "min" && (parsed.hasMajor3rd || parsed.isDiminished)) {
      isBorrowed = true;
    } else if (expectedDiatonicQuality === "dim" && !parsed.isDiminished) {
      isBorrowed = true;
    }
    // Check if any core chord tone falls outside the mode's diatonic pitch classes (e.g. I7 in major)
    if (!isBorrowed) {
      const diatonicPcs = new Set(modeSpec.steps.map((s) => mod12(keyPc + s)));
      for (const iv of parsed.intervals) {
        if (!diatonicPcs.has(mod12(parsed.rootPc + iv))) {
          isBorrowed = true;
          break;
        }
      }
    }
  }

  let chordFunction: ChordFunction;
  let chordFunctionLabel: string;
  if (isBorrowed && parsed.isDominant && degreeIndex !== 4) {
    chordFunction = "secondary-dominant";
    chordFunctionLabel = "Secondary dominant";
  } else if (isBorrowed) {
    chordFunction = "borrowed";
    chordFunctionLabel = "Borrowed color";
  } else if (degreeIndex === 0) {
    chordFunction = "tonic";
    chordFunctionLabel = "Tonic (Home)";
  } else if (degreeIndex === 4 || degreeIndex === 6) {
    chordFunction = "dominant";
    chordFunctionLabel = degreeIndex === 4 ? "Dominant (Pull)" : "Leading / Subtonic";
  } else if (degreeIndex === 3) {
    chordFunction = "subdominant";
    chordFunctionLabel = "Subdominant (Lift)";
  } else if (degreeIndex === 1) {
    chordFunction = "predominant";
    chordFunctionLabel = "Predominant";
  } else {
    chordFunction = "mediant";
    chordFunctionLabel = degreeIndex === 5 ? "Tonic relative" : "Mediant";
  }

  return {
    roman,
    degreeIndex,
    color: palette[degreeIndex],
    isBorrowed,
    chordFunction,
    chordFunctionLabel,
  };
}
