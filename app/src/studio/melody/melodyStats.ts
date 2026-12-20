import {
  parseChord,
  chordNotes,
  pitchClass,
  keyPrefersFlats,
  type Quality,
} from "../../theory/chords.ts";

export interface MelodyStatNote {
  readonly startStep: number;
  readonly durationSteps: number;
  readonly pitch: number;
}

export interface MelodyStatChordBlock {
  readonly symbol: string;
  readonly roman?: string;
  readonly startStep: number;
  readonly durationSteps: number;
}

export interface DegreeUsageItem {
  readonly degree: string;
  readonly semitoneOffset: number;
  readonly count: number;
  readonly percent: number;
}

export interface MelodySongStats {
  readonly keyLabel: string;
  readonly bpm: number;
  readonly meter: string;
  readonly melodyRange: string; // e.g. "C4 – A#4" or "—" if empty
  readonly rangeSemitones: number;
  readonly mood: string; // e.g. "Bright, Uplifting" | "Tense, Moody" | "Bittersweet, Warm" | "Dreamy, Open"
  readonly mostUsedChord: string;
  readonly chordComplexity: number; // 0..100
  readonly melodicComplexity: number; // 0..100
  readonly chordMelodyTension: number; // 0..100
  readonly chordProgNovelty: number; // 0..100
  readonly noteCount: number;
  readonly chromaticCount: number;
  readonly degreeBreakdown: readonly DegreeUsageItem[];
  readonly insights: readonly string[]; // 2–3 concise, actionable songwriting insights!
}

interface ModeSpec {
  readonly label: string;
  readonly baseMode: "major" | "minor";
  readonly intervals: readonly number[];
  readonly degrees: readonly string[];
}

interface ParsedChordInfo {
  readonly root: string;
  readonly rootPc: number;
  readonly quality: Quality;
  readonly bass: string;
  readonly bassPc: number;
  readonly isSlash: boolean;
  readonly tonePcs: ReadonlySet<number>;
  readonly isExtended: boolean;
  readonly rawSuffix: string;
}

const SHARP_NAMES = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
] as const;

const FLAT_NAMES = [
  "C",
  "Db",
  "D",
  "Eb",
  "E",
  "F",
  "Gb",
  "G",
  "Ab",
  "A",
  "Bb",
  "B",
] as const;

const CHROMATIC_DEGREES_SHARP = [
  "1",
  "b2",
  "2",
  "b3",
  "3",
  "4",
  "#4",
  "5",
  "b6",
  "6",
  "b7",
  "7",
] as const;

const CHROMATIC_DEGREES_FLAT = [
  "1",
  "b2",
  "2",
  "b3",
  "3",
  "4",
  "b5",
  "5",
  "b6",
  "6",
  "b7",
  "7",
] as const;

const MODE_TABLE: Record<string, ModeSpec> = {
  major: {
    label: "Major",
    baseMode: "major",
    intervals: [0, 2, 4, 5, 7, 9, 11],
    degrees: ["1", "2", "3", "4", "5", "6", "7"],
  },
  ionian: {
    label: "Major",
    baseMode: "major",
    intervals: [0, 2, 4, 5, 7, 9, 11],
    degrees: ["1", "2", "3", "4", "5", "6", "7"],
  },
  minor: {
    label: "Minor",
    baseMode: "minor",
    intervals: [0, 2, 3, 5, 7, 8, 10],
    degrees: ["1", "2", "b3", "4", "5", "b6", "b7"],
  },
  "natural minor": {
    label: "Minor",
    baseMode: "minor",
    intervals: [0, 2, 3, 5, 7, 8, 10],
    degrees: ["1", "2", "b3", "4", "5", "b6", "b7"],
  },
  aeolian: {
    label: "Minor",
    baseMode: "minor",
    intervals: [0, 2, 3, 5, 7, 8, 10],
    degrees: ["1", "2", "b3", "4", "5", "b6", "b7"],
  },
  dorian: {
    label: "Dorian",
    baseMode: "minor",
    intervals: [0, 2, 3, 5, 7, 9, 10],
    degrees: ["1", "2", "b3", "4", "5", "6", "b7"],
  },
  phrygian: {
    label: "Phrygian",
    baseMode: "minor",
    intervals: [0, 1, 3, 5, 7, 8, 10],
    degrees: ["1", "b2", "b3", "4", "5", "b6", "b7"],
  },
  lydian: {
    label: "Lydian",
    baseMode: "major",
    intervals: [0, 2, 4, 6, 7, 9, 11],
    degrees: ["1", "2", "3", "#4", "5", "6", "7"],
  },
  mixolydian: {
    label: "Mixolydian",
    baseMode: "major",
    intervals: [0, 2, 4, 5, 7, 9, 10],
    degrees: ["1", "2", "3", "4", "5", "6", "b7"],
  },
  locrian: {
    label: "Locrian",
    baseMode: "minor",
    intervals: [0, 1, 3, 5, 6, 8, 10],
    degrees: ["1", "b2", "b3", "4", "b5", "b6", "b7"],
  },
  "harmonic minor": {
    label: "Harmonic Minor",
    baseMode: "minor",
    intervals: [0, 2, 3, 5, 7, 8, 11],
    degrees: ["1", "2", "b3", "4", "5", "b6", "7"],
  },
  "melodic minor": {
    label: "Melodic Minor",
    baseMode: "minor",
    intervals: [0, 2, 3, 5, 7, 9, 11],
    degrees: ["1", "2", "b3", "4", "5", "6", "7"],
  },
};

const CLICHE_FOUR: readonly (readonly string[])[] = [
  ["I", "V", "vi", "IV"],
  ["vi", "IV", "I", "V"],
  ["I", "vi", "IV", "V"],
  ["IV", "V", "iii", "vi"],
  ["I", "IV", "V", "I"],
  ["I", "IV", "I", "V"],
  ["i", "VI", "III", "VII"],
  ["i", "bVI", "bIII", "bVII"],
  ["i", "VII", "VI", "VII"],
  ["i", "bVII", "bVI", "bVII"],
  ["i", "iv", "v", "i"],
];

const CLICHE_THREE: readonly (readonly string[])[] = [
  ["ii", "V", "I"],
  ["IV", "V", "I"],
  ["I", "IV", "V"],
  ["VI", "VII", "i"],
  ["bVI", "bVII", "i"],
  ["iv", "v", "i"],
];

const QUALITY_BASE_COMPLEXITY: Record<Quality, number> = {
  maj: 14,
  min: 16,
  dim: 42,
  aug: 46,
  sus2: 36,
  sus4: 36,
  "6": 48,
  m6: 52,
  "7": 50,
  maj7: 54,
  min7: 50,
  add9: 52,
  m7b5: 68,
  dim7: 70,
  "9": 74,
  maj9: 78,
  min9: 76,
};

function mod12(n: number): number {
  return ((n % 12) + 12) % 12;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function normalizeAccidental(s: string): string {
  return s.trim().replaceAll("♯", "#").replaceAll("♭", "b");
}

function resolveMode(mode: string): ModeSpec {
  const normalized = mode.trim().toLowerCase().replace(/[_-]+/g, " ");
  if (Object.hasOwn(MODE_TABLE, normalized)) {
    return MODE_TABLE[normalized];
  }
  if (normalized.includes("min")) {
    return MODE_TABLE.minor;
  }
  const title = normalized
    ? normalized.replace(/\b\w/g, (ch) => ch.toUpperCase())
    : "Major";
  return {
    label: title,
    baseMode: "major",
    intervals: MODE_TABLE.major.intervals,
    degrees: MODE_TABLE.major.degrees,
  };
}

function safePitchClass(note: string): number {
  try {
    return pitchClass(note);
  } catch {
    return 0;
  }
}

function spellMidiPitch(midi: number, useFlats: boolean): string {
  const pc = mod12(midi);
  const octave = Math.floor(midi / 12) - 1;
  const name = (useFlats ? FLAT_NAMES : SHARP_NAMES)[pc];
  return `${name}${octave}`;
}

function safeParseChord(symbol: string): ParsedChordInfo | null {
  const cleaned = normalizeAccidental(symbol);
  if (!cleaned || /^n\.?c\.?$/i.test(cleaned)) return null;

  try {
    const parsed = parseChord(cleaned);
    const notes = chordNotes(parsed.root, parsed.quality);
    const rootPc = pitchClass(parsed.root);
    const bassPc = pitchClass(parsed.bass);
    const tonePcs = new Set<number>(notes.map((n) => pitchClass(n)));
    tonePcs.add(bassPc);
    const rawSuffix = cleaned.slice(parsed.root.length).split("/")[0] ?? "";
    const isExtended =
      parsed.quality !== "maj" &&
      parsed.quality !== "min" &&
      parsed.quality !== "dim" &&
      parsed.quality !== "aug";
    return {
      root: parsed.root,
      rootPc,
      quality: parsed.quality,
      bass: parsed.bass,
      bassPc,
      isSlash: bassPc !== rootPc,
      tonePcs,
      isExtended,
      rawSuffix,
    };
  } catch {
    const m = /^([A-G][#b]?)(.*?)(?:\/([A-G][#b]?))?$/.exec(cleaned);
    if (!m) return null;
    const root = m[1];
    const rawSuffix = m[2] ?? "";
    const bass = m[3] ?? root;
    const lower = rawSuffix.toLowerCase();

    let quality: Quality = "maj";
    if (lower.includes("m7b5") || lower.includes("ø")) {
      quality = "m7b5";
    } else if (lower.includes("dim7") || lower.includes("o7")) {
      quality = "dim7";
    } else if (lower.includes("dim") || lower.includes("°")) {
      quality = "dim";
    } else if (lower.includes("aug") || lower.includes("+")) {
      quality = "aug";
    } else if (lower.includes("sus2")) {
      quality = "sus2";
    } else if (lower.includes("sus")) {
      quality = "sus4";
    } else if (lower.startsWith("maj9") || rawSuffix.startsWith("M9")) {
      quality = "maj9";
    } else if (lower.startsWith("maj7") || rawSuffix.startsWith("M7")) {
      quality = "maj7";
    } else if (lower.startsWith("m9") || lower.startsWith("min9")) {
      quality = "min9";
    } else if (lower.startsWith("m7") || lower.startsWith("min7")) {
      quality = "min7";
    } else if (lower.startsWith("m") && !lower.startsWith("maj")) {
      quality = "min";
    } else if (lower.includes("9")) {
      quality = "9";
    } else if (lower.includes("7")) {
      quality = "7";
    }

    const rootPc = safePitchClass(root);
    const bassPc = safePitchClass(bass);
    let tonePcs: Set<number>;
    if (rawSuffix === "5" || lower.includes("no3")) {
      tonePcs = new Set<number>([rootPc, mod12(rootPc + 7), bassPc]);
    } else {
      const notes = chordNotes(root, quality);
      tonePcs = new Set<number>(notes.map((n) => pitchClass(n)));
      tonePcs.add(bassPc);
    }

    return {
      root,
      rootPc,
      quality,
      bass,
      bassPc,
      isSlash: bassPc !== rootPc,
      tonePcs,
      isExtended: /(?:7|9|11|13|add|sus|6|alt)/.test(lower),
      rawSuffix,
    };
  }
}

function isDiatonicChord(
  parsed: ParsedChordInfo,
  scalePcSet: ReadonlySet<number>,
): boolean {
  for (const pc of parsed.tonePcs) {
    if (!scalePcSet.has(pc)) return false;
  }
  return true;
}

function normalizeRomanCore(roman: string): string {
  const cleaned = normalizeAccidental(roman)
    .replace(/\([^)]*\)/g, "")
    .replace(/\/.*$/, "")
    .replace(/(?:maj|min|sus|add|dim|aug|alt|\d|[+°ø])/gi, "")
    .trim();
  return cleaned;
}

function deriveRomanCore(
  parsed: ParsedChordInfo,
  tonicPc: number,
  modeSpec: ModeSpec,
): string {
  const offset = mod12(parsed.rootPc - tonicPc);
  const isMinorQuality =
    parsed.quality === "min" ||
    parsed.quality === "min7" ||
    parsed.quality === "min9" ||
    parsed.quality === "m6" ||
    parsed.quality === "dim" ||
    parsed.quality === "dim7" ||
    parsed.quality === "m7b5";

  const majorMap: Record<number, string> = {
    0: "I",
    1: "bII",
    2: "II",
    3: "bIII",
    4: "III",
    5: "IV",
    6: "#IV",
    7: "V",
    8: "bVI",
    9: "VI",
    10: "bVII",
    11: "VII",
  };
  const minorMap: Record<number, string> = {
    0: "I",
    1: "bII",
    2: "II",
    3: "III",
    4: "#III",
    5: "IV",
    6: "bV",
    7: "V",
    8: "VI",
    9: "#VI",
    10: "VII",
    11: "#VII",
  };
  const base = (modeSpec.baseMode === "minor" ? minorMap : majorMap)[offset] ?? "I";
  if (!isMinorQuality) return base;
  return base.replace(/[IV]+/, (num) => num.toLowerCase());
}

function findActiveChordIndex(
  startStep: number,
  chords: readonly MelodyStatChordBlock[],
): number {
  let fallbackIdx = -1;
  let fallbackStart = -Infinity;

  for (let i = 0; i < chords.length; i++) {
    const c = chords[i];
    const end = c.startStep + Math.max(0, c.durationSteps);
    if (startStep >= c.startStep && startStep < end) {
      return i;
    }
    if (c.startStep <= startStep && c.startStep >= fallbackStart) {
      fallbackStart = c.startStep;
      fallbackIdx = i;
    }
  }
  return fallbackIdx;
}

function computeChordComplexity(
  chords: readonly MelodyStatChordBlock[],
  parsedChords: readonly (ParsedChordInfo | null)[],
  scalePcSet: ReadonlySet<number>,
): { score: number; borrowedRatio: number } {
  if (chords.length === 0) return { score: 0, borrowedRatio: 0 };

  let weightedSum = 0;
  let totalDur = 0;
  let borrowedDur = 0;
  const distinctSymbols = new Set<string>();

  for (let i = 0; i < chords.length; i++) {
    const block = chords[i];
    const parsed = parsedChords[i];
    const dur = Math.max(1, block.durationSteps);
    totalDur += dur;
    distinctSymbols.add(normalizeAccidental(block.symbol));

    if (!parsed) {
      weightedSum += 20 * dur;
      continue;
    }

    let chordScore = QUALITY_BASE_COMPLEXITY[parsed.quality] ?? 20;
    if (/(?:11|13|alt|#9|b9|#11|b13)/i.test(parsed.rawSuffix)) {
      chordScore = Math.max(chordScore, 84);
    }
    if (parsed.isSlash) {
      chordScore += 14;
    }
    if (!isDiatonicChord(parsed, scalePcSet)) {
      chordScore += 20;
      borrowedDur += dur;
    }
    weightedSum += clamp(chordScore, 0, 100) * dur;
  }

  const avgChordRichness = totalDur > 0 ? weightedSum / totalDur : 0;
  // Vocabulary breadth bonus: 1 chord -> 0, 4 chords -> 12, 8+ chords -> 22
  const diversityBonus = Math.min(22, Math.max(0, distinctSymbols.size - 1) * 3.5);
  const score = Math.round(clamp(avgChordRichness + diversityBonus, 0, 100));
  return {
    score,
    borrowedRatio: totalDur > 0 ? borrowedDur / totalDur : 0,
  };
}

function computeMelodicComplexity(
  notes: readonly MelodyStatNote[],
  chromaticCount: number,
): number {
  if (notes.length === 0) return 0;
  if (notes.length === 1) return 8;

  const sorted = [...notes].sort(
    (a, b) => a.startStep - b.startStep || a.pitch - b.pitch,
  );

  const distinctPcs = new Set<number>();
  const distinctPitches = new Set<number>();
  const distinctDurations = new Set<number>();
  let offbeatCount = 0;
  let strongSyncopationCount = 0;
  let leapCount = 0;
  let wideLeapCount = 0;

  for (let i = 0; i < sorted.length; i++) {
    const n = sorted[i];
    distinctPcs.add(mod12(n.pitch));
    distinctPitches.add(n.pitch);
    distinctDurations.add(Math.round(n.durationSteps * 100) / 100);

    const stepMod = ((Math.round(n.startStep) % 4) + 4) % 4;
    if (stepMod !== 0) offbeatCount++;
    if (stepMod === 1 || stepMod === 3) strongSyncopationCount++;

    if (i > 0) {
      const interval = Math.abs(n.pitch - sorted[i - 1].pitch);
      if (interval > 4) leapCount++;
      if (interval >= 7) wideLeapCount++;
    }
  }

  const transitions = sorted.length - 1;
  // 1. Pitch variety (0..28)
  const pcVariety = Math.min(1, distinctPcs.size / 7) * 18;
  const pitchSpreadVariety = Math.min(1, distinctPitches.size / 10) * 10;
  const pitchScore = pcVariety + pitchSpreadVariety;

  // 2. Leap intervals > 4 semitones (0..26)
  const leapRatio = transitions > 0 ? leapCount / transitions : 0;
  const wideLeapRatio = transitions > 0 ? wideLeapCount / transitions : 0;
  const leapScore = Math.min(26, leapRatio * 34 + wideLeapRatio * 14);

  // 3. Chromatic notes (0..24)
  const chromaticRatio = chromaticCount / sorted.length;
  const chromaticScore = Math.min(24, chromaticRatio * 72);

  // 4. Rhythmic variety + syncopation (0..22)
  const durationScore = Math.min(11, Math.max(0, distinctDurations.size - 1) * 3.5);
  const offbeatRatio = offbeatCount / sorted.length;
  const syncopationRatio = strongSyncopationCount / sorted.length;
  const rhythmScore =
    durationScore + Math.min(11, offbeatRatio * 10 + syncopationRatio * 8);

  return Math.round(clamp(pitchScore + leapScore + chromaticScore + rhythmScore, 0, 100));
}

function computeChordMelodyTension(
  notes: readonly MelodyStatNote[],
  chords: readonly MelodyStatChordBlock[],
  parsedChords: readonly (ParsedChordInfo | null)[],
  scalePcSet: ReadonlySet<number>,
): { score: number; chordToneRatio: number; matchedNotes: number } {
  if (notes.length === 0 || chords.length === 0) {
    return { score: 0, chordToneRatio: 0, matchedNotes: 0 };
  }

  let weightedTension = 0;
  let totalWeight = 0;
  let chordToneNotes = 0;
  let matchedNotes = 0;

  for (const note of notes) {
    const idx = findActiveChordIndex(note.startStep, chords);
    if (idx < 0) continue;
    const parsed = parsedChords[idx];
    if (!parsed) continue;

    matchedNotes++;
    const weight = Math.max(1, note.durationSteps);
    totalWeight += weight;

    const notePc = mod12(note.pitch);
    const rel = mod12(notePc - parsed.rootPc);
    const inScale = scalePcSet.has(notePc);

    let noteTension: number;
    if (parsed.tonePcs.has(notePc)) {
      chordToneNotes++;
      // Root/3rd/5th are maximally settled; 6th/7th/9th chord tones have mild color tension
      if (rel === 0 || rel === 3 || rel === 4 || rel === 7) {
        noteTension = 14;
      } else {
        noteTension = 24;
      }
    } else {
      const isMajorTriadLike =
        parsed.quality === "maj" ||
        parsed.quality === "maj7" ||
        parsed.quality === "6" ||
        parsed.quality === "7" ||
        parsed.quality === "add9" ||
        parsed.quality === "9" ||
        parsed.quality === "maj9";

      const isConsonantExtension =
        inScale &&
        (rel === 2 || // 9th
          rel === 9 || // 13th
          rel === 10 || // b7
          rel === 11 || // maj7
          (rel === 5 && !isMajorTriadLike) || // 11th on minor/sus
          (rel === 6 && isMajorTriadLike)); // #11 on major

      if (isConsonantExtension) {
        noteTension = 48;
      } else if (inScale) {
        // Diatonic passing / avoid tone (e.g. natural 4th against major 3rd, or b6)
        noteTension = 78;
      } else {
        // Chromatic non-chord clash
        noteTension = 92;
      }
    }

    weightedTension += noteTension * weight;
  }

  if (totalWeight === 0 || matchedNotes === 0) {
    return { score: 0, chordToneRatio: 0, matchedNotes: 0 };
  }

  return {
    score: Math.round(clamp(weightedTension / totalWeight, 0, 100)),
    chordToneRatio: chordToneNotes / matchedNotes,
    matchedNotes,
  };
}

function matchesPattern(
  seq: readonly string[],
  pattern: readonly string[],
): boolean {
  if (seq.length < pattern.length) return false;
  // Check both linear and cyclic (looped progression) windows
  const extended = seq.length >= 3 ? [...seq, ...seq.slice(0, pattern.length - 1)] : seq;
  for (let i = 0; i <= extended.length - pattern.length; i++) {
    let ok = true;
    for (let j = 0; j < pattern.length; j++) {
      if (extended[i + j] !== pattern[j]) {
        ok = false;
        break;
      }
    }
    if (ok) return true;
  }
  return false;
}

function computeChordProgNovelty(
  chords: readonly MelodyStatChordBlock[],
  parsedChords: readonly (ParsedChordInfo | null)[],
  tonicPc: number,
  modeSpec: ModeSpec,
  borrowedRatio: number,
): number {
  if (chords.length === 0) return 0;

  // Build collapsed progression of Roman cores & root pitch classes
  const romans: string[] = [];
  const rootPcs: number[] = [];

  for (let i = 0; i < chords.length; i++) {
    const block = chords[i];
    const parsed = parsedChords[i];
    const roman = block.roman?.trim()
      ? normalizeRomanCore(block.roman)
      : parsed
        ? deriveRomanCore(parsed, tonicPc, modeSpec)
        : normalizeAccidental(block.symbol);

    const prevRoman = romans[romans.length - 1];
    if (roman && roman !== prevRoman) {
      romans.push(roman);
      rootPcs.push(parsed ? parsed.rootPc : -1);
    }
  }

  if (romans.length <= 1) return 15;

  let novelty = 48;

  // Cliché penalties
  const hitsFourCliche = CLICHE_FOUR.some((p) => matchesPattern(romans, p));
  const hitsThreeCliche = CLICHE_THREE.some((p) => matchesPattern(romans, p));
  if (hitsFourCliche) {
    novelty -= 26;
  } else if (hitsThreeCliche) {
    novelty -= 14;
  }

  // Borrowed chords & modal shifts boost novelty
  novelty += Math.min(28, borrowedRatio * 48);

  // Unusual root-motion transitions (chromatic mediants, tritone, semitone shifts)
  let unusualTransitions = 0;
  let validTransitions = 0;
  for (let i = 1; i < rootPcs.length; i++) {
    if (rootPcs[i] < 0 || rootPcs[i - 1] < 0) continue;
    validTransitions++;
    const step = mod12(rootPcs[i] - rootPcs[i - 1]);
    const dist = Math.min(step, 12 - step);
    if (dist === 1 || dist === 3 || dist === 4 || dist === 6) {
      unusualTransitions++;
    }
  }
  if (validTransitions > 0) {
    novelty += Math.min(20, (unusualTransitions / validTransitions) * 28);
  }

  // Distinct chord count & loop length bonus/penalty
  const distinctRomans = new Set(romans).size;
  if (distinctRomans <= 2) {
    novelty -= 12;
  } else if (distinctRomans >= 5) {
    novelty += Math.min(14, (distinctRomans - 4) * 5);
  }

  return Math.round(clamp(novelty, 0, 100));
}

function computeMood(params: {
  modeSpec: ModeSpec;
  bpm: number;
  chordMelodyTension: number;
  rangeSemitones: number;
  borrowedRatio: number;
  noteCount: number;
  chordCount: number;
  contourSlope: number;
}): string {
  const {
    modeSpec,
    bpm,
    chordMelodyTension,
    rangeSemitones,
    borrowedRatio,
    noteCount,
    chordCount,
    contourSlope,
  } = params;

  if (noteCount === 0 && chordCount === 0) return "Neutral, Open";

  const modeLower = modeSpec.label.toLowerCase();

  if (modeLower === "lydian") {
    return chordMelodyTension >= 60 ? "Tense, Bright" : "Dreamy, Open";
  }
  if (modeLower === "phrygian" || modeLower === "locrian") {
    return chordMelodyTension >= 55 ? "Tense, Moody" : "Dark, Brooding";
  }
  if (modeLower === "dorian") {
    return chordMelodyTension >= 60 ? "Tense, Moody" : "Bittersweet, Warm";
  }
  if (modeLower === "mixolydian") {
    if (chordMelodyTension >= 62) return "Tense, Bright";
    return bpm >= 115 ? "Driving, Bright" : "Bittersweet, Warm";
  }

  if (modeSpec.baseMode === "minor") {
    if (chordMelodyTension >= 58) return "Tense, Moody";
    if (rangeSemitones >= 11 && contourSlope >= 0) return "Dramatic, Moody";
    if (borrowedRatio >= 0.25) return "Bittersweet, Warm";
    return "Melancholic, Intimate";
  }

  // Major-family modes
  if (chordMelodyTension >= 62) return "Tense, Bright";
  if (borrowedRatio >= 0.25 || (chordMelodyTension >= 40 && contourSlope < 0)) {
    return "Bittersweet, Warm";
  }
  if (rangeSemitones >= 10 && bpm < 105) {
    return "Dreamy, Open";
  }
  return "Bright, Uplifting";
}

function buildInsights(params: {
  noteCount: number;
  chordCount: number;
  rangeSemitones: number;
  chromaticCount: number;
  chordToneRatio: number;
  matchedTensionNotes: number;
  chordMelodyTension: number;
  chordProgNovelty: number;
  borrowedRatio: number;
  degreeBreakdown: readonly DegreeUsageItem[];
}): string[] {
  const {
    noteCount,
    chordCount,
    rangeSemitones,
    chromaticCount,
    chordToneRatio,
    matchedTensionNotes,
    chordMelodyTension,
    chordProgNovelty,
    borrowedRatio,
    degreeBreakdown,
  } = params;

  const insights: string[] = [];

  // 1. Range & vocal singability
  if (noteCount === 0) {
    insights.push(
      "Add melody notes on the piano roll to measure vocal range, scale-degree balance, and contour.",
    );
  } else if (rangeSemitones <= 5) {
    insights.push(
      `Compact ${rangeSemitones}-semitone range feels conversational — add a chorus leap of a 5th or 6th for lift.`,
    );
  } else if (rangeSemitones <= 12) {
    insights.push(
      `Singable ${rangeSemitones}-semitone range fits easily in one vocal register.`,
    );
  } else {
    insights.push(
      `Wide ${rangeSemitones}-semitone span adds dramatic energy — anchor the highest peak on a strong downbeat.`,
    );
  }

  // 2. Chord-melody relationship
  if (chordCount === 0) {
    insights.push(
      "Add chord blocks underneath the melody to score chord-melody tension and harmonic novelty.",
    );
  } else if (matchedTensionNotes > 0) {
    const chordTonePct = Math.round(chordToneRatio * 100);
    if (chordTonePct >= 70) {
      insights.push(
        `Strong chord-tone anchoring (${chordTonePct}%) — try adding a passing 4→3 suspension or 9th for extra lift.`,
      );
    } else if (chordTonePct >= 45) {
      insights.push(
        `Balanced chord-tone framing (${chordTonePct}%) blends harmonic clarity with expressive non-chord color.`,
      );
    } else {
      insights.push(
        `High chord-melody tension (${chordMelodyTension}/100) drives forward pull — resolve phrase endings onto a chord root or 3rd.`,
      );
    }
  } else if (borrowedRatio > 0) {
    insights.push(
      "Borrowed harmony adds modal color — highlight the altered chord tone in the melody to sell the shift.",
    );
  }

  // 3. Chromaticism, novelty, or tonal center
  if (chromaticCount > 0) {
    insights.push(
      `Uses ${chromaticCount} chromatic color ${chromaticCount === 1 ? "tone" : "tones"} for expressive grit.`,
    );
  } else if (chordCount >= 3 && chordProgNovelty >= 65) {
    insights.push(
      `Fresh chord movement (${chordProgNovelty}/100 novelty) — keep melodic motifs repetitive so the hook stays memorable.`,
    );
  } else if (chordCount >= 3 && chordProgNovelty <= 35) {
    insights.push(
      `Familiar progression (${chordProgNovelty}/100 novelty) — try a borrowed iv or bVII chord for an unexpected turn.`,
    );
  } else if (degreeBreakdown.length > 0) {
    const top = degreeBreakdown[0];
    insights.push(
      `Centers on scale degree ${top.degree} (${top.percent}% of notes) — contrasting phrase peaks will widen the melodic arc.`,
    );
  }

  return insights.slice(0, 3);
}

export function computeMelodySongStats(input: {
  key: string;
  mode: string;
  bpm: number;
  meter?: string;
  notes: readonly MelodyStatNote[];
  chords: readonly MelodyStatChordBlock[];
}): MelodySongStats {
  const cleanKey = normalizeAccidental(input.key || "C") || "C";
  const modeSpec = resolveMode(input.mode || "major");
  const tonicPc = safePitchClass(cleanKey);
  const useFlats = keyPrefersFlats(cleanKey, modeSpec.baseMode);
  const keyLabel = `${cleanKey} ${modeSpec.label}`;
  const bpm = Number.isFinite(input.bpm) ? Math.round(input.bpm) : 120;
  const meter = input.meter?.trim() || "4/4";

  const scalePcToDegree = new Map<number, string>();
  const scalePcSet = new Set<number>();
  for (let i = 0; i < modeSpec.intervals.length; i++) {
    const offset = modeSpec.intervals[i];
    const pc = mod12(tonicPc + offset);
    scalePcSet.add(pc);
    scalePcToDegree.set(pc, modeSpec.degrees[i]);
  }

  // Melody range, chromaticism, degree breakdown, contour
  const notes = input.notes;
  const noteCount = notes.length;
  let minPitch = Infinity;
  let maxPitch = -Infinity;
  let chromaticCount = 0;
  const degreeCounts = new Map<number, { degree: string; count: number }>();

  for (const note of notes) {
    if (note.pitch < minPitch) minPitch = note.pitch;
    if (note.pitch > maxPitch) maxPitch = note.pitch;

    const notePc = mod12(note.pitch);
    const offset = mod12(notePc - tonicPc);
    const scaleDegree = scalePcToDegree.get(notePc);
    const degreeLabel =
      scaleDegree ??
      (useFlats ? CHROMATIC_DEGREES_FLAT : CHROMATIC_DEGREES_SHARP)[offset];

    if (!scaleDegree) {
      chromaticCount++;
    }

    const entry = degreeCounts.get(offset);
    if (entry) {
      entry.count++;
    } else {
      degreeCounts.set(offset, { degree: degreeLabel, count: 1 });
    }
  }

  const rangeSemitones = noteCount > 0 ? maxPitch - minPitch : 0;
  const melodyRange =
    noteCount > 0
      ? `${spellMidiPitch(minPitch, useFlats)} – ${spellMidiPitch(maxPitch, useFlats)}`
      : "—";

  const degreeBreakdown: DegreeUsageItem[] = Array.from(degreeCounts.entries())
    .map(([semitoneOffset, info]) => ({
      degree: info.degree,
      semitoneOffset,
      count: info.count,
      percent: noteCount > 0 ? Math.round((info.count / noteCount) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count || a.semitoneOffset - b.semitoneOffset);

  // Contour slope (average pitch of second half minus first half)
  let contourSlope = 0;
  if (noteCount >= 2) {
    const sorted = [...notes].sort((a, b) => a.startStep - b.startStep);
    const mid = Math.floor(sorted.length / 2);
    const firstAvg =
      sorted.slice(0, mid).reduce((acc, n) => acc + n.pitch, 0) / mid;
    const secondAvg =
      sorted.slice(mid).reduce((acc, n) => acc + n.pitch, 0) /
      (sorted.length - mid);
    contourSlope = secondAvg - firstAvg;
  }

  // Chord analysis
  const chords = input.chords;
  const parsedChords = chords.map((c) => safeParseChord(c.symbol));

  // Most used chord by total durationSteps
  let mostUsedChord = "—";
  if (chords.length > 0) {
    const durByLabel = new Map<string, number>();
    for (const c of chords) {
      const label = c.roman?.trim() || c.symbol.trim() || "—";
      const dur = Math.max(1, c.durationSteps);
      durByLabel.set(label, (durByLabel.get(label) ?? 0) + dur);
    }
    let bestDur = -1;
    for (const [label, dur] of durByLabel.entries()) {
      if (dur > bestDur) {
        bestDur = dur;
        mostUsedChord = label;
      }
    }
  }

  const { score: chordComplexity, borrowedRatio } = computeChordComplexity(
    chords,
    parsedChords,
    scalePcSet,
  );
  const melodicComplexity = computeMelodicComplexity(notes, chromaticCount);
  const {
    score: chordMelodyTension,
    chordToneRatio,
    matchedNotes: matchedTensionNotes,
  } = computeChordMelodyTension(notes, chords, parsedChords, scalePcSet);
  const chordProgNovelty = computeChordProgNovelty(
    chords,
    parsedChords,
    tonicPc,
    modeSpec,
    borrowedRatio,
  );

  const mood = computeMood({
    modeSpec,
    bpm,
    chordMelodyTension,
    rangeSemitones,
    borrowedRatio,
    noteCount,
    chordCount: chords.length,
    contourSlope,
  });

  const insights = buildInsights({
    noteCount,
    chordCount: chords.length,
    rangeSemitones,
    chromaticCount,
    chordToneRatio,
    matchedTensionNotes,
    chordMelodyTension,
    chordProgNovelty,
    borrowedRatio,
    degreeBreakdown,
  });

  return {
    keyLabel,
    bpm,
    meter,
    melodyRange,
    rangeSemitones,
    mood,
    mostUsedChord,
    chordComplexity,
    melodicComplexity,
    chordMelodyTension,
    chordProgNovelty,
    noteCount,
    chromaticCount,
    degreeBreakdown,
    insights,
  };
}
