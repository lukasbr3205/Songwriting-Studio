// Interactive Ear Training & Songwriting Exercise Lab.
// Pure-logic quiz & songwriting spark engine plus XSS-safe HTML panel renderer.
import { parseChord, pitchClass, spellInterval, transpose } from "../theory/chords.ts";

export type EarMode = "functional" | "intervals" | "chords" | "progressions" | "sparks";
export type IntervalDirection = "ascending" | "descending" | "harmonic";
export type SparkCategory =
  | "Harmonic Twist"
  | "Rhythmic Constraint"
  | "Lyric Lens Shift"
  | "Melody Contour Challenge";

export interface PlaybackEvent {
  pitches: number[];
  offsetSec: number;
  durationSec: number;
}

export interface EarQuestion {
  id: string;
  mode: EarMode;
  prompt: string;
  hint: string;
  answer: string;
  choices: string[];
  playback: PlaybackEvent[];
  progression?: string;
}

export interface EarLabState {
  mode: EarMode;
  streak: number;
  bestStreak: number;
  correct: number;
  total: number;
  current: EarQuestion;
  lastChoice?: string;
  lastCorrect?: boolean;
  sparkIndex: number;
  intervalDirection?: IntervalDirection;
}

export interface IntervalSpec {
  id: string;
  name: string;
  shortName: string;
  semitones: number;
  hint: string;
}

export interface ChordQualitySpec {
  id: string;
  name: string;
  intervals: readonly number[];
  hint: string;
}

export interface ProgressionSpec {
  id: string;
  label: string;
  roman: string;
  baseKey: string;
  chordsInBaseKey: readonly string[];
  hint: string;
}

export interface SongwritingSpark {
  id: string;
  category: SparkCategory;
  title: string;
  prompt: string;
  tip: string;
  progression: string;
  key: string;
  tempoBpm: number;
}

export interface GenerateQuestionOptions {
  direction?: IntervalDirection;
  sparkIndex?: number;
}

export const INTERVAL_CATALOG: readonly IntervalSpec[] = [
  {
    id: "m2",
    name: "Minor 2nd",
    shortName: "m2",
    semitones: 1,
    hint: "1 semitone · On one guitar string, move one fret. Sing the upper pitch back down to the lower one.",
  },
  {
    id: "M2",
    name: "Major 2nd",
    shortName: "M2",
    semitones: 2,
    hint: "2 semitones · Play two frets apart on one string. Hear the first step of a major scale.",
  },
  {
    id: "m3",
    name: "Minor 3rd",
    shortName: "m3",
    semitones: 3,
    hint: "3 semitones · Sing the bottom two notes of a minor triad, then add the fifth.",
  },
  {
    id: "M3",
    name: "Major 3rd",
    shortName: "M3",
    semitones: 4,
    hint: "4 semitones · Sing the bottom two notes of a major triad. Lower the top note one fret to compare with minor.",
  },
  {
    id: "P4",
    name: "Perfect 4th",
    shortName: "P4",
    semitones: 5,
    hint: "5 semitones · Play open low E and open A. Trade places between your voice and the guitar.",
  },
  {
    id: "TT",
    name: "Tritone",
    shortName: "TT",
    semitones: 6,
    hint: "6 semitones · Split an octave in half. From the lower note go up six frets, then six more.",
  },
  {
    id: "P5",
    name: "Perfect 5th",
    shortName: "P5",
    semitones: 7,
    hint: "7 semitones · Sing the outer notes of a major or minor triad. The fifth stays the same in both.",
  },
  {
    id: "m6",
    name: "Minor 6th",
    shortName: "m6",
    semitones: 8,
    hint: "8 semitones · Find a fifth on one string, then stretch the top pitch up one fret.",
  },
  {
    id: "M6",
    name: "Major 6th",
    shortName: "M6",
    semitones: 9,
    hint: "9 semitones · Play open low E and fret 9 on the same string. Sing down three frets from the octave to find that upper note.",
  },
  {
    id: "m7",
    name: "Minor 7th",
    shortName: "m7",
    semitones: 10,
    hint: "10 semitones · Hear a whole step between the upper pitch and the next octave above the lower pitch.",
  },
  {
    id: "M7",
    name: "Major 7th",
    shortName: "M7",
    semitones: 11,
    hint: "11 semitones · Slide the top pitch up one fret and listen for the octave.",
  },
  {
    id: "P8",
    name: "Octave",
    shortName: "P8",
    semitones: 12,
    hint: "12 semitones · Compare an open string with fret 12. Hum along in either register.",
  },
] as const;

export const CHORD_QUALITY_CATALOG: readonly ChordQualitySpec[] = [
  {
    id: "major",
    name: "Major",
    intervals: [0, 4, 7],
    hint: "Root, major 3rd, perfect 5th · bright, grounded, and resolved.",
  },
  {
    id: "minor",
    name: "Minor",
    intervals: [0, 3, 7],
    hint: "Root, minor 3rd, perfect 5th · warm, introspective, or melancholic.",
  },
  {
    id: "diminished",
    name: "Diminished",
    intervals: [0, 3, 6],
    hint: "Stacked minor 3rds with a tritone · tight, urgent, pulling to resolve.",
  },
  {
    id: "augmented",
    name: "Augmented",
    intervals: [0, 4, 8],
    hint: "Stacked major 3rds with a raised 5th · floating, dreamlike, unsettled.",
  },
  {
    id: "maj7",
    name: "Maj7",
    intervals: [0, 4, 7, 11],
    hint: "Major triad + major 7th · lush, nostalgic, velvet jazz-pop color.",
  },
  {
    id: "min7",
    name: "Min7",
    intervals: [0, 3, 7, 10],
    hint: "Minor triad + minor 7th · smooth, mellow, neo-soul and indie staple.",
  },
  {
    id: "dom7",
    name: "Dom7",
    intervals: [0, 4, 7, 10],
    hint: "Major triad + minor 7th · bluesy tritone drive between 3rd and b7.",
  },
  {
    id: "sus2",
    name: "Sus2",
    intervals: [0, 2, 7],
    hint: "Major 2nd replaces the 3rd · open, shimmering, neither major nor minor.",
  },
  {
    id: "sus4",
    name: "Sus4",
    intervals: [0, 5, 7],
    hint: "Perfect 4th replaces the 3rd · expectant suspension eager to step down.",
  },
] as const;

export const PROGRESSION_CATALOG: readonly ProgressionSpec[] = [
  {
    id: "pop-axis",
    label: "I–V–vi–IV",
    roman: "I–V–vi–IV",
    baseKey: "C",
    chordsInBaseKey: ["C", "G", "Am", "F"],
    hint: "Anthemic four-chord pop axis · triumphant lift, poignant drop to vi, warm IV turnaround.",
  },
  {
    id: "jazz-turnaround",
    label: "ii–V–I",
    roman: "ii–V–I",
    baseKey: "C",
    chordsInBaseKey: ["Dm7", "G7", "Cmaj7"],
    hint: "Classic circle-of-fifths cadence · smooth voice leading from minor 7th through dominant 7th home.",
  },
  {
    id: "fifties-doo-wop",
    label: "I–vi–IV–V",
    roman: "I–vi–IV–V",
    baseKey: "C",
    chordsInBaseKey: ["C", "Am", "F", "G"],
    hint: "Timeless 50s doo-wop loop · drop a third to the relative minor before climbing IV–V.",
  },
  {
    id: "andalusian",
    label: "i–bVII–bVI–V",
    roman: "i–bVII–bVI–V",
    baseKey: "Am",
    chordsInBaseKey: ["Am", "G", "F", "E"],
    hint: "Andalusian descending bassline · dramatic stepwise fall landing on a major V turnaround.",
  },
  {
    id: "classic-cadence",
    label: "I–IV–V–I",
    roman: "I–IV–V–I",
    baseKey: "C",
    chordsInBaseKey: ["C", "F", "G", "C"],
    hint: "Foundational three-chord arc · home, departure to subdominant, dominant push, full resolution.",
  },
  {
    id: "sensitive-axis",
    label: "vi–IV–I–V",
    roman: "vi–IV–I–V",
    baseKey: "C",
    chordsInBaseKey: ["Am", "F", "C", "G"],
    hint: "Minor-start pop loop · opens reflective on vi before brightening through IV and I.",
  },
  {
    id: "mixolydian-anthem",
    label: "I–bVII–IV–I",
    roman: "I–bVII–IV–I",
    baseKey: "C",
    chordsInBaseKey: ["C", "Bb", "F", "C"],
    hint: "Mixolydian rock groove · borrowed bVII gives a swaggering, wide-open classic-rock cadence.",
  },
  {
    id: "minor-plagal",
    label: "I–iii–IV–iv",
    roman: "I–iii–IV–iv",
    baseKey: "C",
    chordsInBaseKey: ["C", "Em", "F", "Fm"],
    hint: "Bittersweet chromatic line · major IV melts into borrowed minor iv for instant cinema nostalgia.",
  },
  {
    id: "natural-minor-cycle",
    label: "i–iv–v–i",
    roman: "i–iv–v–i",
    baseKey: "Am",
    chordsInBaseKey: ["Am", "Dm", "Em", "Am"],
    hint: "Pure Aeolian minor cycle · moody, understated resolution without a raised leading tone.",
  },
  {
    id: "secondary-dominant-vi",
    label: "I–V/vi–vi–IV",
    roman: "I–V/vi–vi–IV",
    baseKey: "C",
    chordsInBaseKey: ["C", "E7", "Am", "F"],
    hint: "Secondary dominant surprise · listen for the raised fifth degree moving up a semitone into vi.",
  },
] as const;

export const SONGWRITING_SPARKS: readonly SongwritingSpark[] = [
  // --- Harmonic Twist (6) ---
  {
    id: "spark-minor-plagal-ache",
    category: "Harmonic Twist",
    title: "The Minor Plagal Heartbreak",
    prompt:
      "Write an 8-bar chorus where the brightest lyric lands on the major IV, then immediately undercut it with the borrowed minor iv on the final two beats.",
    tip: "Sing the descending half-step (A → Ab → G in C major) right in your lead melody so the listener feels the emotional turn.",
    progression: "C Em F Fm",
    key: "C",
    tempoBpm: 88,
  },
  {
    id: "spark-secondary-dom-detour",
    category: "Harmonic Twist",
    title: "Chromatic Doorway to vi",
    prompt:
      "Build a verse that feels settled on I, then spring a V/vi secondary dominant right before the hook title to tilt the room into shadow.",
    tip: "Sing G# over E7. It is the third of E7 and the raised fifth degree in C major. Resolve it up a semitone to A over Am.",
    progression: "C E7 Am F",
    key: "C",
    tempoBpm: 94,
  },
  {
    id: "spark-deceptive-lift",
    category: "Harmonic Twist",
    title: "Deceptive Cadence Cliffhanger",
    prompt:
      "Set up a strong V chord at the end of a pre-chorus, but refuse to land on I—drop onto bVI instead to make the chorus feel twice as wide.",
    tip: "Borrowing bVI (Bb in D major) gives an instant cinematic swell; return through bVII (C) to launch back home.",
    progression: "D A Bb C",
    key: "D",
    tempoBpm: 102,
  },
  {
    id: "spark-pedal-point-tension",
    category: "Harmonic Twist",
    title: "Pedal-Point Drone Verse",
    prompt:
      "Keep the bass locked on a single tonic pedal across all four chords so the upper harmony shifts colors while the floor stays immovable.",
    tip: "A tonic pedal builds hypnotic momentum; release the bass only when the chorus arrives for maximum impact.",
    progression: "G C/G D/G G",
    key: "G",
    tempoBpm: 96,
  },
  {
    id: "spark-dorian-sunlight",
    category: "Harmonic Twist",
    title: "Dorian Silver Lining",
    prompt:
      "Anchor a moody minor groove on i, then brighten every second bar with a major IV chord to balance grit with quiet optimism.",
    tip: "Sing F# over D major, then try F over D minor. Compare A Dorian with A natural minor.",
    progression: "Am D Am D",
    key: "A Dorian",
    tempoBpm: 108,
  },
  {
    id: "spark-chromatic-mediant",
    category: "Harmonic Twist",
    title: "Chromatic Mediant Portal",
    prompt:
      "Jump straight from a major tonic to a major chord a major third away (I → bVI or I → III) to teleport the bridge into a different emotional world.",
    tip: "Latch onto the single common tone shared between the two chords so the melody glides across the harmonic leap.",
    progression: "E C G B7",
    key: "E",
    tempoBpm: 90,
  },

  // --- Rhythmic Constraint (6) ---
  {
    id: "spark-anticipation-hook",
    category: "Rhythmic Constraint",
    title: "Eighth-Note Anticipation",
    prompt:
      "Push every vocal phrase so the title word lands an eighth-note BEFORE beat 1, letting the downbeat ring empty underneath.",
    tip: "Anticipating the downbeat creates instant forward pull—great for pop and indie choruses that refuse to drag.",
    progression: "G D Em C",
    key: "G",
    tempoBpm: 116,
  },
  {
    id: "spark-three-over-four",
    category: "Rhythmic Constraint",
    title: "3-Beat Lyric Loop in 4/4",
    prompt:
      "Repeat a 3-beat melodic motif against a steady 4/4 chord progression so the accent shifts to a fresh beat each measure.",
    tip: "After three bars, break the pattern with a long held note on beat 1 to snap the groove back into focus.",
    progression: "Fmaj7 Em7 Dm7 Cmaj7",
    key: "C",
    tempoBpm: 100,
  },
  {
    id: "spark-silence-as-hook",
    category: "Rhythmic Constraint",
    title: "Two Beats of Dead Air",
    prompt:
      "Leave beats 3 and 4 of every second bar completely silent in the vocal—let the chords and drums answer your line.",
    tip: "Space makes lyrics feel deliberate and conversational; resist the urge to fill every bar with words.",
    progression: "Dm7 G7 Cmaj7 Am7",
    key: "C",
    tempoBpm: 92,
  },
  {
    id: "spark-staccato-verse-legato-chorus",
    category: "Rhythmic Constraint",
    title: "Short Verse, Long Chorus",
    prompt:
      "Write a verse using only clipped, rapid 1–2 syllable words, then flip to long, sustained vowels (2+ beats each) on the chorus.",
    tip: "Rhythmic contrast between sections often lifts a chorus more effectively than adding louder instruments.",
    progression: "Em C G D",
    key: "G",
    tempoBpm: 112,
  },
  {
    id: "spark-odd-phrase-length",
    category: "Rhythmic Constraint",
    title: "Five-Bar Tension Loop",
    prompt:
      "Extend a familiar four-chord progression by repeating the final turnaround chord for a fifth bar before cycling back to bar 1.",
    tip: "That extra bar of suspension makes the return to the tonic feel earned and breaks predictable radio symmetry.",
    progression: "A E F#m D D",
    key: "A",
    tempoBpm: 98,
  },
  {
    id: "spark-backbeat-entry",
    category: "Rhythmic Constraint",
    title: "Enter on Beat 2",
    prompt:
      "Forbid yourself from starting any verse line on beat 1—begin every phrase on beat 2 or the 'and' of 2.",
    tip: "Starting after the kick drum gives your vocal an effortless, conversational pocket that locks with the snare.",
    progression: "Cmaj7 Am7 Fmaj7 G6",
    key: "C",
    tempoBpm: 104,
  },

  // --- Lyric Lens Shift (6) ---
  {
    id: "spark-object-biography",
    category: "Lyric Lens Shift",
    title: "Tell It Through One Object",
    prompt:
      "Describe a turning point in a relationship without naming any emotion—only describe a single physical object left on a kitchen table.",
    tip: "Specific sensory detail (temperature, wear, lighting) lets listeners project their own feelings onto the scene.",
    progression: "Dmaj7 Gadd9 Bm7 A",
    key: "D",
    tempoBpm: 84,
  },
  {
    id: "spark-second-person-reversal",
    category: "Lyric Lens Shift",
    title: "The Pronoun Flip",
    prompt:
      "Write Verse 1 in second person ('you'), Verse 2 in first person ('I'), and unite them in the chorus with a single shared 'we' image.",
    tip: "Shifting pronouns subtly shifts camera distance—moving from accusation to confession to shared reckoning.",
    progression: "Am F C G",
    key: "C",
    tempoBpm: 96,
  },
  {
    id: "spark-refrain-reframe",
    category: "Lyric Lens Shift",
    title: "Same Hook, New Meaning",
    prompt:
      "Write one 5-word title line and make its meaning flip from literal in Verse 1 to ironic or tender in Verse 2 without changing a word.",
    tip: "Re-contextualizing a refrain is one of the strongest craft moves in narrative songwriting.",
    progression: "G Bm C D",
    key: "G",
    tempoBpm: 90,
  },
  {
    id: "spark-time-lapse-three-verses",
    category: "Lyric Lens Shift",
    title: "Three Clocks",
    prompt:
      "Anchor three short sections at 7:00 AM, 3:00 PM, and 1:00 AM the next morning, using weather or light to track the inner shift.",
    tip: "Time stamps create instant narrative propulsion without needing exposition.",
    progression: "F C Dm Bb",
    key: "F",
    tempoBpm: 86,
  },
  {
    id: "spark-overheard-dialogue",
    category: "Lyric Lens Shift",
    title: "Start Mid-Sentence",
    prompt:
      "Open line 1 with a verbatim line of spoken dialogue—no setup, no backstory—and spend the rest of the verse revealing why it mattered.",
    tip: "Drop listeners into the middle of the movie; ordinary speech rhythms often produce the most memorable hooks.",
    progression: "Bb F Gm Eb",
    key: "Bb",
    tempoBpm: 100,
  },
  {
    id: "spark-unreliable-narrator",
    category: "Lyric Lens Shift",
    title: "The Smallest Lie",
    prompt:
      "Write a chorus where the narrator insists they are completely fine, while every concrete detail in the verses quietly proves the opposite.",
    tip: "Pair a bright major-key progression with the subtext to sharpen the dramatic irony.",
    progression: "A Dmaj7 Bm7 E7",
    key: "A",
    tempoBpm: 106,
  },

  // --- Melody Contour Challenge (6) ---
  {
    id: "spark-one-note-verse",
    category: "Melody Contour Challenge",
    title: "Single-Pitch Verse, Leaping Chorus",
    prompt:
      "Sing the verse on a single pitch, varying the rhythm. Open the chorus with an upward sixth or octave leap.",
    tip: "When the chords move underneath a stationary vocal note, every chord change re-colors that pitch.",
    progression: "C G/B Am F",
    key: "C",
    tempoBpm: 98,
  },
  {
    id: "spark-arch-contour",
    category: "Melody Contour Challenge",
    title: "The High-Point Arch",
    prompt:
      "Shape your 4-bar chorus like a clean mountain arch: climb stepwise for 2 bars, hit the single highest note on the key word in bar 3, and glide down in bar 4.",
    tip: "Reserve your highest pitch for one peak moment per chorus so it carries real emotional weight.",
    progression: "Eb Bb Cm Ab",
    key: "Eb",
    tempoBpm: 92,
  },
  {
    id: "spark-guide-tone-staircase",
    category: "Melody Contour Challenge",
    title: "Follow the 3rds and 7ths",
    prompt:
      "Build a melody that lands specifically on the 3rd or 7th of each chord on beat 1 instead of defaulting to the chord root.",
    tip: "Chord 3rds and 7ths are the 'guide tones' that give melodies instant sophistication and harmonic magnetism.",
    progression: "Dm7 G7 Cmaj7 A7",
    key: "C",
    tempoBpm: 94,
  },
  {
    id: "spark-descending-sigh",
    category: "Melody Contour Challenge",
    title: "Descending Sigh Motif",
    prompt:
      "Start every phrase high on a chord extension (9th or 6th) and cascade downward by step, ending each line lower than where it began.",
    tip: "Falling contours feel intimate and confessional—contrast with a rising pre-chorus to keep energy balanced.",
    progression: "Am7 G6 Fmaj7 E7",
    key: "Am",
    tempoBpm: 82,
  },
  {
    id: "spark-pentatonic-plus-one",
    category: "Melody Contour Challenge",
    title: "Pentatonic + One Color Note",
    prompt:
      "Write a catchy major-pentatonic hook, then introduce the 4th or major 7th scale degree exactly once as the emotional climax.",
    tip: "Pentatonic restraint makes that single non-pentatonic note gleam like a spotlight.",
    progression: "G Cadd9 Em7 Dsus4",
    key: "G",
    tempoBpm: 110,
  },
  {
    id: "spark-question-answer-register",
    category: "Melody Contour Challenge",
    title: "High Question, Low Answer",
    prompt:
      "Pair a two-bar phrase ending upward on scale degree 2 or 5 (unresolved) with a two-bar answer dropping into your chest register on 1.",
    tip: "Call-and-response phrasing gives even a solo vocal line the feel of a conversation.",
    progression: "E B C#m A",
    key: "E",
    tempoBpm: 102,
  },
] as const;

const TRANSPOSITION_OFFSETS = [0, 2, 4, 5, 7, 9, 10] as const;
const INTERVAL_DIRECTIONS: readonly IntervalDirection[] = [
  "ascending",
  "descending",
  "harmonic",
];

const HTML_ESCAPE_MAP: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (ch) => HTML_ESCAPE_MAP[ch] ?? ch,
  );
}

/** Deterministic Mulberry32 PRNG when seed is provided. */
function createRng(seed?: number): () => number {
  let state =
    seed !== undefined && Number.isFinite(seed)
      ? Math.trunc(seed) >>> 0
      : ((Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0);
  if (state === 0) state = 0x6d2b79f5;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomInt(rng: () => number, min: number, maxInclusive: number): number {
  return min + Math.floor(rng() * (maxInclusive - min + 1));
}

function pickUniqueChoices(
  correct: string,
  pool: readonly string[],
  count: number,
  rng: () => number,
): string[] {
  const distractors = pool.filter((item) => item !== correct);
  // Fisher-Yates shuffle on copy
  for (let i = distractors.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = distractors[i];
    distractors[i] = distractors[j];
    distractors[j] = tmp;
  }
  const choices = [correct, ...distractors.slice(0, Math.max(0, count - 1))];
  for (let i = choices.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = choices[i];
    choices[i] = choices[j];
    choices[j] = tmp;
  }
  return choices;
}

function midiNoteName(midi: number): string {
  const names = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
  const pc = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  return `${names[pc]}${octave}`;
}

/** Voice a chord symbol cleanly into MIDI pitches suitable for Web Audio playback. */
function voiceChordSymbolToMidi(symbol: string): number[] {
  const parsed = parseChord(symbol);
  const bassPc = pitchClass(parsed.bass);
  const bassMidi = 41 + ((bassPc + 7) % 12); // F2..E3

  const upper: number[] = [];
  let floor = 60; // C4
  for (const note of parsed.notes) {
    const pc = pitchClass(note);
    let pitch = 60 + pc;
    while (pitch < floor) pitch += 12;
    while (pitch > 76) pitch -= 12;
    upper.push(pitch);
    floor = Math.max(floor, pitch - 2);
  }
  const unique = Array.from(new Set([bassMidi, ...upper])).sort((a, b) => a - b);
  return unique;
}

/** Build sequential MIDI playback events from a space-separated chord progression. */
function buildProgressionPlayback(
  progression: string,
  stepSec = 1.15,
  durationSec = 1.05,
): PlaybackEvent[] {
  const tokens = progression
    .trim()
    .split(/[\s,;|]+/)
    .filter(Boolean);
  let previousBass: number | undefined;
  return tokens.map((token, idx) => {
    const pitches = voiceChordSymbolToMidi(token);
    // Keep stepwise descents audible across an octave boundary and slash pedals fixed.
    if (previousBass !== undefined) {
      const nearby = pitches[0] + 12 * Math.round((previousBass - pitches[0]) / 12);
      if (nearby >= 36 && nearby < 60) pitches[0] = nearby;
    }
    previousBass = pitches[0];
    return {
      pitches,
      offsetSec: idx * stepSec,
      durationSec,
    };
  });
}

function generateIntervalQuestion(
  rng: () => number,
  direction?: IntervalDirection,
): EarQuestion {
  const resolvedDirection: IntervalDirection =
    direction ?? INTERVAL_DIRECTIONS[randomInt(rng, 0, INTERVAL_DIRECTIONS.length - 1)];
  const spec = INTERVAL_CATALOG[randomInt(rng, 0, INTERVAL_CATALOG.length - 1)];
  const rootMidi = randomInt(rng, 55, 67); // G3..G4 so +12 stays within G4..G5
  const upperMidi = rootMidi + spec.semitones;

  let playback: PlaybackEvent[];
  let directionLabel: string;
  if (resolvedDirection === "ascending") {
    directionLabel = "ascending";
    playback = [
      { pitches: [rootMidi], offsetSec: 0, durationSec: 0.65 },
      { pitches: [upperMidi], offsetSec: 0.72, durationSec: 0.9 },
    ];
  } else if (resolvedDirection === "descending") {
    directionLabel = "descending";
    playback = [
      { pitches: [upperMidi], offsetSec: 0, durationSec: 0.65 },
      { pitches: [rootMidi], offsetSec: 0.72, durationSec: 0.9 },
    ];
  } else {
    directionLabel = "harmonic";
    playback = [{ pitches: [rootMidi, upperMidi], offsetSec: 0, durationSec: 1.4 }];
  }

  const choices = pickUniqueChoices(
    spec.name,
    INTERVAL_CATALOG.map((item) => item.name),
    4,
    rng,
  );

  return {
    id: `int-${spec.id}-${resolvedDirection}-${rootMidi}`,
    mode: "intervals",
    prompt: `Listen to this ${directionLabel} interval starting from ${midiNoteName(
      resolvedDirection === "descending" ? upperMidi : rootMidi,
    )}. Which interval do you hear?`,
    hint: spec.hint,
    answer: spec.name,
    choices,
    playback,
  };
}

function generateChordQuestion(rng: () => number): EarQuestion {
  const spec = CHORD_QUALITY_CATALOG[randomInt(rng, 0, CHORD_QUALITY_CATALOG.length - 1)];
  const rootMidi = randomInt(rng, 53, 65); // F3..F4
  const pitches = spec.intervals.map((semi) => rootMidi + semi);
  const choices = pickUniqueChoices(
    spec.name,
    CHORD_QUALITY_CATALOG.map((item) => item.name),
    4,
    rng,
  );

  return {
    id: `chd-${spec.id}-${rootMidi}`,
    mode: "chords",
    prompt: `Listen to this chord built on ${midiNoteName(rootMidi)}. What chord quality is it?`,
    hint: spec.hint,
    answer: spec.name,
    choices,
    playback: [{ pitches, offsetSec: 0, durationSec: 1.5 }],
  };
}

function generateProgressionQuestion(rng: () => number): EarQuestion {
  const spec = PROGRESSION_CATALOG[randomInt(rng, 0, PROGRESSION_CATALOG.length - 1)];
  const shift = TRANSPOSITION_OFFSETS[randomInt(rng, 0, TRANSPOSITION_OFFSETS.length - 1)];
  const useFlats = shift === 5 || shift === 10;
  const minor = spec.baseKey.endsWith("m");
  const source = spec.baseKey.replace(/m$/, "");
  const tonic = transpose(source, shift, useFlats);
  const letters = "CDEFGAB";
  const transposedChords = spec.chordsInBaseKey.map((sym) => {
    const { root } = parseChord(sym);
    const steps = (letters.indexOf(root[0]) - letters.indexOf(source[0]) + 7) % 7;
    const distance = (pitchClass(root) - pitchClass(source) + 12) % 12;
    return spellInterval(tonic, steps, distance) + sym.slice(root.length);
  });
  const progression = transposedChords.join(" ");
  const playback = buildProgressionPlayback(progression, 1.1, 1.0);
  const choices = pickUniqueChoices(
    spec.label,
    PROGRESSION_CATALOG.map((item) => item.label),
    4,
    rng,
  );

  return {
    id: `prg-${spec.id}-t${shift}`,
    mode: "progressions",
    prompt: `Listen in ${tonic} ${minor ? "minor" : "major"}. Which Roman numeral pattern matches these ${transposedChords.length} chords?`,
    hint: `${spec.hint} (${progression})`,
    answer: spec.label,
    choices,
    playback,
    progression,
  };
}

function generateSparkQuestion(rng: () => number, explicitIndex?: number): EarQuestion {
  const count = SONGWRITING_SPARKS.length;
  const idx =
    explicitIndex !== undefined && Number.isFinite(explicitIndex)
      ? ((Math.trunc(explicitIndex) % count) + count) % count
      : randomInt(rng, 0, count - 1);
  const spark = SONGWRITING_SPARKS[idx];
  // Each chord occupies one four-beat bar, matching Send to Studio.
  const bar = 240 / spark.tempoBpm;
  const playback = buildProgressionPlayback(spark.progression, bar, bar * 0.94);

  return {
    id: spark.id,
    mode: "sparks",
    prompt: spark.prompt,
    hint: `${spark.category} · ${spark.tip}`,
    answer: spark.title,
    choices: [],
    playback,
    progression: spark.progression,
  };
}

export function generateEarQuestion(
  mode: EarMode,
  seed?: number,
  options?: GenerateQuestionOptions,
): EarQuestion {
  const rng = createRng(seed);
  switch (mode) {
    case "functional":
      return {
        id: "fet-host",
        mode: "functional",
        prompt: "Listen to the tonic progression, then identify the scale degree.",
        hint: "Use the Functional Ear Trainer controls below.",
        answer: "1",
        choices: ["1"],
        playback: [],
      };
    case "intervals":
      return generateIntervalQuestion(rng, options?.direction);
    case "chords":
      return generateChordQuestion(rng);
    case "progressions":
      return generateProgressionQuestion(rng);
    case "sparks":
      return generateSparkQuestion(rng, options?.sparkIndex);
  }
}

export function createInitialEarLabState(seed?: number): EarLabState {
  const initialDirection: IntervalDirection = "ascending";
  const current = generateEarQuestion("intervals", seed, {
    direction: initialDirection,
  });
  return {
    mode: "intervals",
    streak: 0,
    bestStreak: 0,
    correct: 0,
    total: 0,
    current,
    sparkIndex: 0,
    intervalDirection: initialDirection,
  };
}

export function submitEarAnswer(state: EarLabState, choice: string): EarLabState {
  if (state.mode === "sparks") {
    return { ...state };
  }
  if (state.lastChoice !== undefined || !state.current.choices.includes(choice)) {
    return state;
  }
  const isCorrect = choice === state.current.answer;
  const streak = isCorrect ? state.streak + 1 : 0;
  const bestStreak = Math.max(state.bestStreak, streak);
  return {
    ...state,
    streak,
    bestStreak,
    correct: state.correct + (isCorrect ? 1 : 0),
    total: state.total + 1,
    lastChoice: choice,
    lastCorrect: isCorrect,
  };
}

export function switchEarMode(
  state: EarLabState,
  mode: EarMode,
  seed?: number,
): EarLabState {
  const direction = state.intervalDirection ?? "ascending";
  const current = generateEarQuestion(mode, seed, {
    direction,
    sparkIndex: mode === "sparks" ? state.sparkIndex : undefined,
  });
  return {
    ...state,
    mode,
    current,
    lastChoice: undefined,
    lastCorrect: undefined,
  };
}

export function setIntervalDirection(
  state: EarLabState,
  direction: IntervalDirection,
  seed?: number,
): EarLabState {
  const current =
    state.mode === "intervals"
      ? generateEarQuestion("intervals", seed, { direction })
      : state.current;
  return {
    ...state,
    intervalDirection: direction,
    current,
    lastChoice: state.mode === "intervals" ? undefined : state.lastChoice,
    lastCorrect: state.mode === "intervals" ? undefined : state.lastCorrect,
  };
}

export function nextEarQuestion(state: EarLabState, seed?: number): EarLabState {
  const nextSparkIndex =
    state.mode === "sparks"
      ? (state.sparkIndex + 1) % SONGWRITING_SPARKS.length
      : state.sparkIndex;
  const current = generateEarQuestion(state.mode, seed, {
    direction: state.intervalDirection ?? "ascending",
    sparkIndex: state.mode === "sparks" ? nextSparkIndex : undefined,
  });
  return {
    ...state,
    sparkIndex: nextSparkIndex,
    current,
    lastChoice: undefined,
    lastCorrect: undefined,
  };
}

const MODE_TABS: readonly { id: EarMode; label: string; subtitle: string }[] = [
  { id: "functional", label: "Functional Ear", subtitle: "15-Q scale degrees" },
  { id: "intervals", label: "Intervals", subtitle: "12 intervals" },
  { id: "chords", label: "Chords", subtitle: "9 qualities" },
  { id: "progressions", label: "Progressions", subtitle: "10 classics" },
  { id: "sparks", label: "Spark Lab", subtitle: `${SONGWRITING_SPARKS.length} prompts` },
];

const DIRECTION_OPTIONS: readonly { id: IntervalDirection; label: string }[] = [
  { id: "ascending", label: "Ascending" },
  { id: "descending", label: "Descending" },
  { id: "harmonic", label: "Harmonic" },
];

function sparkCategorySlug(category: SparkCategory): string {
  switch (category) {
    case "Harmonic Twist":
      return "harmonic";
    case "Rhythmic Constraint":
      return "rhythmic";
    case "Lyric Lens Shift":
      return "lyric";
    case "Melody Contour Challenge":
      return "melody";
  }
}

function renderProgressionPills(progression: string): string {
  const tokens = progression
    .trim()
    .split(/[\s,;|]+/)
    .filter(Boolean);
  return (
    `<div class="ear-progression-pills" aria-label="Chord progression">` +
    tokens
      .map(
        (chord) =>
          `<span class="ear-chord-pill">${escapeHtml(chord)}</span>`,
      )
      .join("") +
    `</div>`
  );
}

function renderSparkCard(state: EarLabState): string {
  const spark =
    SONGWRITING_SPARKS.find((s) => s.id === state.current.id) ??
    SONGWRITING_SPARKS[
      ((state.sparkIndex % SONGWRITING_SPARKS.length) + SONGWRITING_SPARKS.length) %
        SONGWRITING_SPARKS.length
    ];
  const displayIndex =
    SONGWRITING_SPARKS.findIndex((s) => s.id === spark.id) + 1;
  const catSlug = sparkCategorySlug(spark.category);
  const progression = state.current.progression ?? spark.progression;

  return (
    `<article class="ear-spark-card is-${escapeHtml(catSlug)}" aria-label="Songwriting spark">` +
    `<div class="ear-spark-card__meta">` +
    `<span class="ear-spark-badge is-${escapeHtml(catSlug)}">${escapeHtml(spark.category)}</span>` +
    `<span class="ear-spark-counter">Spark ${displayIndex} / ${SONGWRITING_SPARKS.length} · Key of ${escapeHtml(spark.key)} · ${spark.tempoBpm} BPM</span>` +
    `</div>` +
    `<h3 class="ear-spark-card__title">${escapeHtml(state.current.answer || spark.title)}</h3>` +
    `<p class="ear-spark-card__prompt">${escapeHtml(state.current.prompt)}</p>` +
    `<div class="ear-spark-card__tip">` +
    `<span class="ear-spark-card__tip-label">Craft Note</span>` +
    `<p>${escapeHtml(spark.tip)}</p>` +
    `</div>` +
    `<div class="ear-spark-card__progression">` +
    `<span class="ear-spark-card__prog-label">Starter Progression</span>` +
    renderProgressionPills(progression) +
    `</div>` +
    `<div class="ear-actions">` +
    `<button type="button" class="ear-btn ear-btn--play" data-act="ear-play">▶ Audition Chords</button>` +
    `<button type="button" class="ear-btn ear-btn--studio" data-act="ear-send-progression" data-progression="${escapeHtml(progression)}">Send to Studio →</button>` +
    `<button type="button" class="ear-btn ear-btn--next" data-act="ear-next">Next Spark ↻</button>` +
    `</div>` +
    `</article>`
  );
}

function renderQuizCard(state: EarLabState): string {
  const answered = state.lastChoice !== undefined;
  const direction = state.intervalDirection ?? "ascending";
  const directionBar =
    state.mode === "intervals"
      ? `<div class="ear-direction-bar" role="group" aria-label="Interval direction">` +
        `<span class="ear-direction-label">Direction</span>` +
        `<div class="ear-direction-pills">` +
        DIRECTION_OPTIONS.map(
          (opt) =>
            `<button type="button" class="ear-pill-btn${
              direction === opt.id ? " is-active" : ""
            }" data-act="ear-direction" data-direction="${escapeHtml(
              opt.id,
            )}" aria-pressed="${direction === opt.id ? "true" : "false"}">${escapeHtml(
              opt.label,
            )}</button>`,
        ).join("") +
        `</div>` +
        `</div>`
      : "";

  const choicesHtml =
    `<div class="ear-choices" role="group" aria-label="Answer choices">` +
    state.current.choices
      .map((choice) => {
        const classes = ["ear-choice"];
        if (answered) {
          if (choice === state.current.answer) classes.push("is-correct");
          else if (choice === state.lastChoice) classes.push("is-wrong");
          else classes.push("is-dim");
        }
        return (
          `<button type="button" class="${classes.join(" ")}" ` +
          `data-act="ear-answer" data-choice="${escapeHtml(choice)}"` +
          `${answered ? " disabled" : ""}>` +
          `<span class="ear-choice__label">${escapeHtml(choice)}</span>` +
          `</button>`
        );
      })
      .join("") +
    `</div>`;

  const feedbackHtml = answered
    ? `<div class="ear-feedback ${
        state.lastCorrect ? "is-correct" : "is-wrong"
      }" role="status" aria-live="polite">` +
      `<div class="ear-feedback__head">` +
      `<strong>${
        state.lastCorrect
          ? "Spot on!"
          : `Not quite — that was ${escapeHtml(state.current.answer)}.`
      }</strong>` +
      `</div>` +
      `<p class="ear-feedback__hint">${escapeHtml(state.current.hint)}</p>` +
      (state.current.progression
        ? `<div class="ear-feedback__progression">` +
          renderProgressionPills(state.current.progression) +
          `<button type="button" class="ear-btn ear-btn--studio" data-act="ear-send-progression" data-progression="${escapeHtml(
            state.current.progression,
          )}">Send to Studio →</button>` +
          `</div>`
        : "") +
      `</div>`
    : `<p class="ear-listen-tip">Press <strong>Play Audio</strong> as many times as you need, then pick your answer.</p>`;

  const earPhaseClass = !answered
    ? "is-awaiting"
    : state.lastCorrect
      ? "is-correct"
      : "is-wrong";
  const earPhaseLabel = !answered
    ? "Awaiting response"
    : state.lastCorrect
      ? "✓ Correct"
      : "✕ Review answer";

  return (
    `<div class="ear-quiz-card">` +
    directionBar +
    `<div class="ear-prompt-row">` +
    `<p class="ear-prompt">${escapeHtml(state.current.prompt)}</p>` +
    `<span class="fet-phase-pill ${earPhaseClass}">${earPhaseLabel}</span>` +
    `</div>` +
    `<div class="ear-audio-bar">` +
    `<button type="button" class="ear-btn ear-btn--play" data-act="ear-play">▶ Play Audio</button>` +
    `<button type="button" class="ear-btn ear-btn--next" data-act="ear-next">${
      answered ? "Next Question →" : "Skip / New Question ↻"
    }</button>` +
    `</div>` +
    choicesHtml +
    feedbackHtml +
    `</div>`
  );
}

export function renderEarLabPanel(state: EarLabState, functionalPanelHtml?: string): string {
  const accuracy =
    state.total > 0 ? Math.round((state.correct / state.total) * 100) : 0;

  const tabsHtml =
    `<div class="ear-mode-tabs" role="group" aria-label="Ear trainer modes">` +
    MODE_TABS.map((tab) => {
      const active = state.mode === tab.id;
      return (
        `<button type="button" class="ear-mode-tab${
          active ? " is-active" : ""
        }" data-act="ear-mode" data-mode="${escapeHtml(
          tab.id,
        )}" aria-pressed="${active ? "true" : "false"}">` +
        `<span class="ear-mode-tab__label">${escapeHtml(tab.label)}</span>` +
        `<span class="ear-mode-tab__sub">${escapeHtml(tab.subtitle)}</span>` +
        `</button>`
      );
    }).join("") +
    `</div>`;

  const statsHtml =
    `<div class="ear-stats" aria-label="Ear training stats">` +
    `<div class="ear-stat${state.streak >= 3 ? " is-hot" : ""}">` +
    `<span class="ear-stat__label">Streak</span>` +
    `<strong class="ear-stat__value">${state.streak}</strong>` +
    `</div>` +
    `<div class="ear-stat">` +
    `<span class="ear-stat__label">Best</span>` +
    `<strong class="ear-stat__value">${state.bestStreak}</strong>` +
    `</div>` +
    `<div class="ear-stat">` +
    `<span class="ear-stat__label">Accuracy</span>` +
    `<strong class="ear-stat__value">${state.correct}/${state.total}${
      state.total > 0 ? ` (${accuracy}%)` : ""
    }</strong>` +
    `</div>` +
    `</div>`;

  const bodyHtml =
    state.mode === "functional"
      ? (functionalPanelHtml ?? "")
      : state.mode === "sparks"
        ? renderSparkCard(state)
        : renderQuizCard(state);

  return (
    `<section class="panel ear-lab" data-ear-mode="${escapeHtml(state.mode)}" aria-label="Interactive Ear Training and Songwriting Lab">` +
    `<header class="ear-lab__header">` +
    `<div class="ear-lab__title-group">` +
    `<span class="ear-lab__kicker">Interactive Lab</span>` +
    `<h2 class="ear-lab__title">Ear Trainer &amp; Songwriting Sparks</h2>` +
    `</div>` +
    statsHtml +
    `</header>` +
    tabsHtml +
    `<div class="ear-lab__body">${bodyHtml}</div>` +
    `</section>`
  );
}
