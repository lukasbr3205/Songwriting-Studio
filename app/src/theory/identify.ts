import {
  chordNotes,
  parseChord,
  pitchClass,
  transpose,
  type Quality,
} from "./chords.ts";

// Keep chord construction and recognition on the same letter-aware formulas.
const suffix: Record<Quality, string> = {
  maj: "",
  min: "m",
  dim: "dim",
  aug: "aug",
  sus2: "sus2",
  sus4: "sus4",
  "6": "6",
  m6: "m6",
  "7": "7",
  maj7: "maj7",
  min7: "m7",
  m7b5: "m7b5",
  dim7: "dim7",
  add9: "add9",
  "9": "9",
  maj9: "maj9",
  min9: "m9",
};

const patterns = (Object.keys(suffix) as Quality[]).map((quality) => ({
  quality,
  intervals: chordNotes("C", quality).map(pitchClass),
}));

export interface IdentifyMatch {
  symbol: string;
  root: string;
  bass: string;
  quality: Quality;
  confidence: "exact" | "omitted-fifth" | "pedal";
  score: number;
  reason: string;
}

type Parsed = ReturnType<typeof parseChord>;
function hint(symbol?: string): Parsed | undefined {
  if (!symbol) return;
  try {
    return parseChord(symbol);
  } catch {
    return;
  } // A partially typed draft is not evidence of chord identity.
}

function parseRootOverride(root?: string): { pc: number; spelling: string } | undefined {
  if (!root || !root.trim()) return;
  const clean = root.trim();
  if (!/^[A-G][#b]?$/.test(clean)) return;
  try {
    return { pc: pitchClass(clean), spelling: clean };
  } catch {
    return;
  }
}

/**
 * Detailed chord identification returning ranked candidates with confidence
 * metadata ("exact", "omitted-fifth", "pedal") and optional root override.
 */
export function identifyDetailed(
  pitches: readonly number[],
  preferred?: string,
  flats?: boolean,
  rootOverride?: string,
): IdentifyMatch[] {
  const sounding = new Set<number>();
  let lowest = Infinity;
  for (const pitch of pitches) {
    if (!Number.isInteger(pitch) || pitch < 0 || pitch > 127) return [];
    lowest = Math.min(lowest, pitch);
    sounding.add(pitch % 12);
  }
  if (sounding.size < 3) return [];

  const bass = lowest % 12;
  const prior = hint(preferred);
  const forced = parseRootOverride(rootOverride);
  const preferFlats = flats ?? (forced ? forced.spelling.includes("b") : !!prior?.root.includes("b"));
  const matches: IdentifyMatch[] = [];

  for (const root of [...sounding].sort((a, b) => a - b)) {
    const isForcedRoot = !!forced && forced.pc === root;
    const sameRoot = prior && pitchClass(prior.root) === root;
    const defaultName = transpose("C", root, preferFlats);
    const preferredName = isForcedRoot ? forced.spelling : sameRoot ? prior.root : defaultName;
    for (const { quality, intervals } of patterns) {
      const tones = intervals.map((i) => (root + i) % 12);
      const missing = tones.filter((n) => !sounding.has(n));
      // Guitar voicings may omit a perfect fifth in a larger chord. Never
      // infer an absent third, seventh, altered fifth or named extension.
      if (
        missing.length &&
        !(
          missing.length === 1 &&
          tones.length >= 4 &&
          missing[0] === (root + 7) % 12
        )
      )
        continue;
      const pedal = !tones.includes(bass);
      // All extra tones must be accounted for by the single slash bass.
      if (tones.length - missing.length + Number(pedal) !== sounding.size)
        continue;

      const sameChord = sameRoot && quality === prior.quality;
      const exactHint = sameChord && pitchClass(prior.bass) === bass;
      // Combining an unexplained pedal with an omitted fifth can create
      // confusing alternatives like A6/D for a complete Dmaj7 shape.
      if (pedal && missing.length && !exactHint) continue;
      let name = preferredName;
      let spelled: string[];
      try {
        spelled = chordNotes(name, quality);
      } catch {
        // Theoretical preferred roots (e.g. Cb/Fb with dim7, B# with aug) need triple accidentals.
        name = defaultName;
        spelled = chordNotes(name, quality);
      }
      const tone = spelled.find((n) => pitchClass(n) === bass);
      // The project accepts one accidental per slash note.
      const bassName =
        exactHint && name === preferredName
          ? prior.bass
          : tone && tone.length <= 2
            ? tone
            : transpose("C", bass, preferFlats);
      const symbol =
        name + suffix[quality] + (root === bass ? "" : "/" + bassName);
      const confidence: IdentifyMatch["confidence"] = pedal
        ? "pedal"
        : missing.length
          ? "omitted-fifth"
          : "exact";
      const reason = pedal
        ? `${name}${suffix[quality]} over ${bassName} pedal bass`
        : missing.length
          ? `Shell voicing (no 5th)${root === bass ? "" : ` · ${bassName} in bass`}`
          : root === bass
            ? "Complete root-position chord"
            : `Inversion with ${bassName} as lowest sounding note`;
      const baseScore = exactHint
        ? -1
        : (pedal ? 8 : 0) +
          (missing.length ? 4 : 0) +
          (root === bass ? 0 : 2) +
          (sameChord ? 0 : 1);
      // Honor explicit user root override strongly while keeping internal ranking among qualities on that root.
      const score = isForcedRoot ? baseScore - 20 : baseScore;
      matches.push({ symbol, root: name, bass: bassName, quality, confidence, score, reason });
    }
  }
  return matches.sort((a, b) => a.score - b.score);
}

/**
 * Rank supported guitar chord names for sounding MIDI notes, including any capo.
 * Doublings do not change chord quality. A slash always describes the lowest
 * sounding note, even when strings cross in pitch. Empty results are deliberate
 * for dyads or clusters that cannot be described by the project's vocabulary.
 */
export function identify(
  pitches: readonly number[],
  preferred?: string,
  flats?: boolean,
  rootOverride?: string,
): string[] {
  return identifyDetailed(pitches, preferred, flats, rootOverride).map((m) => m.symbol);
}
