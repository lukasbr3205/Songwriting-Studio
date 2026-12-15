// Letter-aware music theory core. Framework-independent, no dependencies.
// Notes are spelled correctly (Eb, not D#) by tracking letter names, not just pitch classes.

const LETTERS = ["C", "D", "E", "F", "G", "A", "B"] as const;
const NATURAL: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const SHARP_NAMES = ["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"] as const;
const FLAT_NAMES = ["C","Db","D","Eb","E","F","Gb","G","Ab","A","Bb","B"] as const;

// [letterOffset, semitones] per chord tone, relative to the root.
const FORMULAS = {
  maj: [[0,0],[2,4],[4,7]],
  min: [[0,0],[2,3],[4,7]],
  dim: [[0,0],[2,3],[4,6]],
  aug: [[0,0],[2,4],[4,8]],
  "6": [[0,0],[2,4],[4,7],[5,9]],
  m6: [[0,0],[2,3],[4,7],[5,9]],
  "7": [[0,0],[2,4],[4,7],[6,10]],
  maj7: [[0,0],[2,4],[4,7],[6,11]],
  min7: [[0,0],[2,3],[4,7],[6,10]],
  m7b5: [[0,0],[2,3],[4,6],[6,10]],
  dim7: [[0,0],[2,3],[4,6],[6,9]],
  sus2: [[0,0],[1,2],[4,7]],
  sus4: [[0,0],[3,5],[4,7]],
  add9: [[0,0],[2,4],[4,7],[1,14]],
  "9": [[0,0],[2,4],[4,7],[6,10],[1,14]],
  maj9: [[0,0],[2,4],[4,7],[6,11],[1,14]],
  min9: [[0,0],[2,3],[4,7],[6,10],[1,14]],
} as const satisfies Record<string, readonly (readonly [number, number])[]>;
export type Quality = keyof typeof FORMULAS;

const ALIASES: Record<string, Quality> = {
  "": "maj", M: "maj", maj: "maj", m: "min", min: "min", dim: "dim", aug: "aug",
  "6": "6", m6: "m6", "7": "7", M7: "maj7", maj7: "maj7", m7: "min7", min7: "min7",
  m7b5: "m7b5", dim7: "dim7", sus2: "sus2", sus4: "sus4", sus: "sus4", add9: "add9",
  "9": "9", maj9: "maj9", M9: "maj9", m9: "min9", min9: "min9",
};

const mod = (n: number) => ((n % 12) + 12) % 12;
const normalize = (s: string) => s.trim().replaceAll("♯", "#").replaceAll("♭", "b");

export function pitchClass(note: string): number {
  const m = /^([A-G])(#{0,2}|b{0,2})$/.exec(normalize(note));
  if (!m) throw new Error("Invalid note: " + note);
  const acc = m[2].startsWith("#") ? m[2].length : -m[2].length;
  return mod(NATURAL[m[1]] + acc);
}

/** Does this key conventionally use flats? (F, Bb, Eb, Ab, Db, Gb major; D, G, C, F, Bb, Eb minor.) */
export function keyPrefersFlats(key: string, mode: "major" | "minor" = "major"): boolean {
  const k = normalize(key);
  const flatMajor = ["F","Bb","Eb","Ab","Db","Gb","Cb"];
  const flatMinor = ["D","G","C","F","Bb","Eb","Ab"];
  return (mode === "major" ? flatMajor : flatMinor).includes(k);
}

/** Spell the note that is `letterOffset` letters above `root` and `semitones` above it. */
export function spellInterval(root: string, letterOffset: number, semitones: number): string {
  const r = normalize(root);
  const m = /^([A-G])/.exec(r);
  if (!m) throw new Error("Invalid note: " + root);
  const letter = LETTERS[(LETTERS.indexOf(m[1] as typeof LETTERS[number]) + letterOffset) % 7];
  let diff = mod(pitchClass(r) + semitones - NATURAL[letter]);
  if (diff > 6) diff -= 12;
  if (diff < -2 || diff > 2) throw new Error(`Cannot spell ${root} + ${semitones}`);
  return letter + (diff > 0 ? "#".repeat(diff) : "b".repeat(-diff));
}

/** Transpose by semitones. Flat/sharp style follows `flats`, else the input's own accidental. */
export function transpose(note: string, semitones: number, flats?: boolean): string {
  if (!Number.isInteger(semitones)) throw new Error("Expected integer semitones");
  const useFlats = flats ?? normalize(note).includes("b");
  return (useFlats ? FLAT_NAMES : SHARP_NAMES)[mod(pitchClass(note) + semitones)];
}

export function chordNotes(root: string, quality: Quality): string[] {
  if (!Object.hasOwn(FORMULAS, quality)) throw new Error("Invalid chord quality");
  return FORMULAS[quality].map(([letters, semis]) => spellInterval(root, letters, semis));
}

const CHORD_RE = /^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/;

export function parseChord(input: string) {
  const m = CHORD_RE.exec(normalize(input));
  if (!m || !Object.hasOwn(ALIASES, m[2])) throw new Error("Unsupported chord: " + input);
  const quality = ALIASES[m[2]];
  return { root: m[1], quality, bass: m[3] ?? m[1], notes: chordNotes(m[1], quality) };
}

/** Transpose a chord symbol, keeping its suffix: transposeChord("Bb7/D", 2) === "C7/E". */
export function transposeChord(symbol: string, semitones: number, flats?: boolean): string {
  const m = CHORD_RE.exec(normalize(symbol));
  if (!m || !Object.hasOwn(ALIASES, m[2])) throw new Error("Unsupported chord: " + symbol);
  const f = flats ?? (m[1].includes("b") || Boolean(m[3]?.includes("b")));
  return transpose(m[1], semitones, f) + m[2] + (m[3] ? "/" + transpose(m[3], semitones, f) : "");
}

const MODES = {
  major: { steps: [0,2,4,5,7,9,11], triads: ["maj","min","min","maj","maj","min","dim"], sevenths: ["maj7","min7","min7","maj7","7","min7","m7b5"] },
  minor: { steps: [0,2,3,5,7,8,10], triads: ["min","dim","maj","min","min","maj","maj"], sevenths: ["min7","m7b5","maj7","min7","min7","maj7","7"] },
} as const satisfies Record<string, { steps: readonly number[]; triads: readonly Quality[]; sevenths: readonly Quality[] }>;

export interface ProgressionOptions { mode?: "major" | "minor"; sevenths?: boolean }

/** Diatonic progression from scale degrees (1–7), spelled correctly for the key. */
export function progressionInKey(key: string, degrees: number[], opts: ProgressionOptions = {}) {
  const { mode = "major", sevenths = false } = opts;
  pitchClass(key);
  const set = MODES[mode];
  return degrees.map((d) => {
    if (!Number.isInteger(d) || d < 1 || d > 7) throw new Error("Degree must be 1–7");
    const root = spellInterval(key, d - 1, set.steps[d - 1]);
    const quality: Quality = (sevenths ? set.sevenths : set.triads)[d - 1];
    return { root, quality, notes: chordNotes(root, quality) };
  });
}
