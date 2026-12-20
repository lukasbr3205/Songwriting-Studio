// Wave 11 Functional Ear Trainer Engine (modeled on Alain Benbassat's Functional Ear Trainer).
// Pure-logic scale-degree recognition engine with key-establishing cadences,
// diatonic + common-first chromatic degrees, rich feel explanations, and melodic resolution playback.

import type { PlaybackEvent } from "./earTrainer.ts";
import { keyPrefersFlats, parseChord, pitchClass, transpose } from "../theory/chords.ts";
import { voiceChord } from "../theory/voicing.ts";
import { spellPitchInKey } from "./melody/scaleFeel.ts";

export type FetMode = "major" | "minor";
export type FetKeyMode = "fixed" | "random";

export type FetCadenceId =
  | "maj-I-IV-V-I"
  | "maj-I-V-I"
  | "maj-I-ii-V-I"
  | "maj-I-vi-IV-V-I"
  | "maj-I-IV-I"
  | "min-i-iv-V-i"
  | "min-i-bVI-bVII-i"
  | "min-i-V-i"
  | "min-i-iv-i"
  | "min-i-bVII-bVI-V-i";

export interface FetCadenceSpec {
  readonly id: FetCadenceId;
  readonly mode: FetMode;
  readonly label: string;
  readonly roman: string;
  readonly description: string;
  readonly chordsInC: readonly string[];
}

export interface FetDegreeSpec {
  readonly id: string;
  readonly label: string;
  readonly solfege: string;
  readonly semitones: number;
  readonly isChromatic: boolean;
  readonly chromaticRank?: number;
  readonly color: string;
  readonly feelTitle: string;
  readonly feelExplanation: string;
  readonly resolutionPath: readonly number[];
  readonly resolutionLabel: string;
  readonly listeningTip: string;
}

export type FetPresetId =
  | "1-3"
  | "1-4"
  | "1-5"
  | "4-7"
  | "1-7"
  | "common-chromatic";

export interface FetDegreePreset {
  readonly id: FetPresetId;
  readonly label: string;
  readonly description: string;
  readonly kind: "diatonic" | "chromatic-toggle";
  readonly degreesByMode: Readonly<Record<FetMode, readonly string[]>>;
}

export interface FetConfig {
  mode: FetMode;
  cadenceId: FetCadenceId;
  keyMode: FetKeyMode;
  fixedKey: string;
  activeDegrees: string[];
  includeCommonChromatics: boolean;
  activeChromatics: string[];
  sessionLength: number;
}

export interface FetQuestion {
  index: number;
  total: number;
  key: string;
  mode: FetMode;
  cadenceLabel: string;
  targetDegree: FetDegreeSpec;
  targetMidi: number;
  targetNoteName: string;
  cadenceOnlyPlayback: PlaybackEvent[];
  cadenceAndNotePlayback: PlaybackEvent[];
  noteOnlyPlayback: PlaybackEvent[];
  resolutionPlayback: PlaybackEvent[];
}

export interface FetHistoryItem {
  questionIndex: number;
  key: string;
  targetId: string;
  targetLabel: string;
  chosenId: string;
  correct: boolean;
}

export interface FetState {
  config: FetConfig;
  current: FetQuestion;
  answered: boolean;
  lastChoiceId?: string;
  lastCorrect?: boolean;
  streak: number;
  bestStreak: number;
  history: FetHistoryItem[];
  completed: boolean;
  seedCounter: number;
}

export interface FetDegreeStat {
  id: string;
  label: string;
  correct: number;
  total: number;
  accuracy: number;
}

export interface FetStats {
  answered: number;
  correct: number;
  accuracy: number;
  perDegree: FetDegreeStat[];
  missedIds: string[];
}

export const FET_SESSION_LENGTH = 15;

export const FET_KEYS = [
  "C",
  "Db",
  "D",
  "Eb",
  "E",
  "F",
  "F#",
  "G",
  "Ab",
  "A",
  "Bb",
  "B",
] as const;

export const FET_CADENCES: readonly FetCadenceSpec[] = [
  // Major cadences (all start on and resolve to tonic I)
  {
    id: "maj-I-IV-V-I",
    mode: "major",
    label: "Classic Authentic",
    roman: "I – IV – V – I",
    description:
      "The gold-standard tonal anchor: tonic rest, subdominant lift, dominant tension, and crisp home resolution.",
    chordsInC: ["C", "F", "G", "C"],
  },
  {
    id: "maj-I-V-I",
    mode: "major",
    label: "Quick Tonic Anchor",
    roman: "I – V – I",
    description:
      "Fast three-chord tonal setup that locks in the tonic and leading tone in under two seconds.",
    chordsInC: ["C", "G", "C"],
  },
  {
    id: "maj-I-ii-V-I",
    mode: "major",
    label: "Pop / Jazz Cadence",
    roman: "I – ii – V7 – I",
    description:
      "Smooth circle-of-fifths motion through minor ii and dominant V7 before settling warmly on I.",
    chordsInC: ["C", "Dm", "G7", "C"],
  },
  {
    id: "maj-I-vi-IV-V-I",
    mode: "major",
    label: "Full 50s Cadence",
    roman: "I – vi – IV – V – I",
    description:
      "Classic doo-wop arc that exposes every diatonic region of the major key before returning home.",
    chordsInC: ["C", "Am", "F", "G", "C"],
  },
  {
    id: "maj-I-IV-I",
    mode: "major",
    label: "Warm Plagal",
    roman: "I – IV – I",
    description:
      "Gentle amen cadence with a soft, grounded subdominant breath instead of sharp leading-tone pressure.",
    chordsInC: ["C", "F", "C"],
  },

  // Minor cadences (all start on and resolve to tonic i)
  {
    id: "min-i-iv-V-i",
    mode: "minor",
    label: "Classic Minor Authentic",
    roman: "i – iv – V – i",
    description:
      "Traditional minor cadence with a raised leading tone on V that locks the minor tonic sharply in place.",
    chordsInC: ["Cm", "Fm", "G", "Cm"],
  },
  {
    id: "min-i-bVI-bVII-i",
    mode: "minor",
    label: "Anthemic Minor",
    roman: "i – ♭VI – ♭VII – i",
    description:
      "Modern rock and cinematic natural-minor loop climbing boldly through ♭VI and ♭VII back to i.",
    chordsInC: ["Cm", "Ab", "Bb", "Cm"],
  },
  {
    id: "min-i-V-i",
    mode: "minor",
    label: "Quick Minor Anchor",
    roman: "i – V – i",
    description:
      "Direct minor tonic-dominant-tonic setup for rapid, focused scale-degree drills.",
    chordsInC: ["Cm", "G", "Cm"],
  },
  {
    id: "min-i-iv-i",
    mode: "minor",
    label: "Dark Plagal",
    roman: "i – iv – i",
    description:
      "Brooding, understated minor plagal cadence that keeps the ear deeply rooted in Aeolian darkness.",
    chordsInC: ["Cm", "Fm", "Cm"],
  },
  {
    id: "min-i-bVII-bVI-V-i",
    mode: "minor",
    label: "Andalusian Pull",
    roman: "i – ♭VII – ♭VI – V – i",
    description:
      "Dramatic descending bassline that outlines the full upper minor tetrachord before snapping home on V – i.",
    chordsInC: ["Cm", "Bb", "Ab", "G", "Cm"],
  },
] as const;

const MAJOR_DIATONIC_DEGREES: readonly FetDegreeSpec[] = [
  {
    id: "1",
    label: "1",
    solfege: "Do",
    semitones: 0,
    isChromatic: false,
    color: "#e05252",
    feelTitle: "Home / Rest",
    feelExplanation:
      "Scale degree 1 is complete gravitational rest—the center of the entire key. When it sounds after the cadence, you feel zero pull to move anywhere else because you are already standing on home base.",
    resolutionPath: [0],
    resolutionLabel: "1 (already home)",
    listeningTip:
      "Hum the final bass note of the cadence; if the target note locks into it with total stillness, it is 1.",
  },
  {
    id: "2",
    label: "2",
    solfege: "Re",
    semitones: 2,
    isChromatic: false,
    color: "#e89038",
    feelTitle: "Gentle Step Above Home",
    feelExplanation:
      "Scale degree 2 feels buoyant, open, and slightly unfinished—like taking one confident step off the porch. It leans naturally downward by a whole step back into 1, giving melodies warm forward motion.",
    resolutionPath: [2, 0],
    resolutionLabel: "2 → 1",
    listeningTip:
      "Sing one whole step down—if you immediately land squarely on home (1), you are hearing 2.",
  },
  {
    id: "3",
    label: "3",
    solfege: "Mi",
    semitones: 4,
    isChromatic: false,
    color: "#e5c138",
    feelTitle: "Bright Major Heart",
    feelExplanation:
      "Scale degree 3 is the sweet, sunlit core that makes a major key sound unmistakably happy and warm. It sits stably inside the tonic chord yet can walk gently down 3 → 2 → 1 to close a phrase.",
    resolutionPath: [4, 2, 0],
    resolutionLabel: "3 → 2 → 1",
    listeningTip:
      "Notice how peacefully it blends with the final I chord—warmer and sweeter than 5, and two steps above 1.",
  },
  {
    id: "4",
    label: "4",
    solfege: "Fa",
    semitones: 5,
    isChromatic: false,
    color: "#4cb963",
    feelTitle: "Urgent Pull Down to 3",
    feelExplanation:
      "Scale degree 4 carries an immediate, heavy downward gravity in a major key because it sits just a half-step above the stable 3rd. Left hanging over the tonic, it begs to sigh down into 3 and then walk home to 1.",
    resolutionPath: [5, 4, 2, 0],
    resolutionLabel: "4 → 3 → 2 → 1",
    listeningTip:
      "Listen for the tight half-step sigh downward to 3; once it drops a semitone, the tension melts immediately.",
  },
  {
    id: "5",
    label: "5",
    solfege: "Sol",
    semitones: 7,
    isChromatic: false,
    color: "#3fa7d6",
    feelTitle: "Open Heroic Anchor",
    feelExplanation:
      "Scale degree 5 is wide, ringing, and rock-solid—the strongest pillar in the key after 1. It feels poised and expansive, ready to leap straight down a fifth to 1 with total authority.",
    resolutionPath: [7, 0],
    resolutionLabel: "5 → 1",
    listeningTip:
      "It blends cleanly with the tonic chord like 3, but sounds hollower, brighter, and more open—try singing a bold drop straight to 1.",
  },
  {
    id: "6",
    label: "6",
    solfege: "La",
    semitones: 9,
    isChromatic: false,
    color: "#9b5de5",
    feelTitle: "Bittersweet Nostalgic Lift",
    feelExplanation:
      "Scale degree 6 floats above the tonic triad with a tender, nostalgic ache—it is the root of the relative minor (vi). It feels softer than 4 or 7, gently leaning back toward 5 or climbing through 7 to the upper tonic.",
    resolutionPath: [9, 11, 12],
    resolutionLabel: "6 → 7 → 1",
    listeningTip:
      "Hear its warm, slightly wistful color just a whole step above 5; if it climbs two steps up to high 1, it is 6.",
  },
  {
    id: "7",
    label: "7",
    solfege: "Ti",
    semitones: 11,
    isChromatic: false,
    color: "#e0589c",
    feelTitle: "Leading-Tone Magnet to 1",
    feelExplanation:
      "Scale degree 7 has the sharpest upward gravity in the major scale, clinging just one half-step below the tonic. It feels electric and suspended until it snaps upward into 1 for instant relief.",
    resolutionPath: [11, 12],
    resolutionLabel: "7 → 1",
    listeningTip:
      "Feel the razor-thin semitone pull upward—if nudging the pitch up one tiny step completes the phrase, it is 7.",
  },
] as const;

const MAJOR_CHROMATIC_DEGREES: readonly FetDegreeSpec[] = [
  {
    id: "b3",
    label: "♭3",
    solfege: "Me",
    semitones: 3,
    isChromatic: true,
    chromaticRank: 1,
    color: "#c9795b",
    feelTitle: "Bluesy Minor-Third Rub (♭3)",
    feelExplanation:
      "In a major key, ♭3 injects instant blues grit and soulful shadow by contradicting the bright major 3rd. It feels expressive and slightly defiant, wanting either to bend up into 3 or fall through 2 back to 1.",
    resolutionPath: [3, 2, 0],
    resolutionLabel: "♭3 → 2 → 1",
    listeningTip:
      "Listen for that unmistakable blues-bend friction—just a half-step below the sunny major 3rd.",
  },
  {
    id: "b6",
    label: "♭6",
    solfege: "Le",
    semitones: 8,
    isChromatic: true,
    chromaticRank: 2,
    color: "#7d6bb8",
    feelTitle: "Borrowed Minor Ache (♭6 → 5)",
    feelExplanation:
      "Scale degree ♭6 is the signature cinematic minor-borrow note in a major key (heard in iv and ♭VI chords). Sitting a tense half-step above 5, it pulls heavily downward into 5 with poignant, bittersweet drama.",
    resolutionPath: [8, 7, 4, 0],
    resolutionLabel: "♭6 → 5 → 3 → 1",
    listeningTip:
      "Feel the dramatic half-step collapse down onto the stable 5th—much darker and heavier than natural 6.",
  },
  {
    id: "b7",
    label: "♭7",
    solfege: "Te",
    semitones: 10,
    isChromatic: true,
    chromaticRank: 3,
    color: "#a86699",
    feelTitle: "Mixolydian Rock Swagger (♭7)",
    feelExplanation:
      "Lowered ♭7 trades the sharp classical urgency of 7 for a wide-open, rebellious rock and soul lift. Instead of clinging a half-step below 1, it sits a relaxed whole step below the octave and resolves easily through 5 to 1.",
    resolutionPath: [10, 7, 0],
    resolutionLabel: "♭7 → 5 → 1",
    listeningTip:
      "Compare its laid-back, anthemic whole-step distance from high 1 against the sharp half-step sting of natural 7.",
  },
  {
    id: "#4",
    label: "♯4/♭5",
    solfege: "Fi",
    semitones: 6,
    isChromatic: true,
    chromaticRank: 4,
    color: "#4b948e",
    feelTitle: "Lydian Spark / Tritone Edge",
    feelExplanation:
      "Sitting at the exact midpoint of the octave (a tritone from 1), ♯4/♭5 feels weightless, shimmering, or sharply unstable depending on context. Its strongest gravitational pull is a crisp half-step upward into 5.",
    resolutionPath: [6, 7, 0],
    resolutionLabel: "♯4 → 5 → 1",
    listeningTip:
      "Listen for the eerie tritone clash against 1 that snaps cleanly upward by one half-step into the open 5th.",
  },
  {
    id: "b2",
    label: "♭2",
    solfege: "Ra",
    semitones: 1,
    isChromatic: true,
    chromaticRank: 5,
    color: "#b86274",
    feelTitle: "Phrygian Bite Above Home (♭2 → 1)",
    feelExplanation:
      "Scale degree ♭2 rubs just a single half-step above the tonic, creating dark, exotic tension and intense downward gravity. It feels ominous and tightly coiled until it collapses directly down onto 1.",
    resolutionPath: [1, 0],
    resolutionLabel: "♭2 → 1",
    listeningTip:
      "Notice the fierce, close-quarters crunch right above home—dropping just one semitone lands immediately on 1.",
  },
] as const;

const MINOR_DIATONIC_DEGREES: readonly FetDegreeSpec[] = [
  {
    id: "1",
    label: "1",
    solfege: "Do",
    semitones: 0,
    isChromatic: false,
    color: "#9b5de5",
    feelTitle: "Moody Home / Rest",
    feelExplanation:
      "Scale degree 1 is the dark, grounded center of the minor key. After the cadence, it settles with complete finality and emotional weight, needing no further movement.",
    resolutionPath: [0],
    resolutionLabel: "1 (already home)",
    listeningTip:
      "Match the final tonic bass note of the cadence; if the pitch locks in with heavy, quiet stillness, it is 1.",
  },
  {
    id: "2",
    label: "2",
    solfege: "Re",
    semitones: 2,
    isChromatic: false,
    color: "#c8589c",
    feelTitle: "Restless Step in the Dark",
    feelExplanation:
      "In minor, scale degree 2 feels more poignant and pleading than in major because it sits only a half-step below ♭3. It hangs with tender suspense before stepping down a whole step to 1.",
    resolutionPath: [2, 0],
    resolutionLabel: "2 → 1",
    listeningTip:
      "Hear the tight half-step rub against ♭3 and sing one whole step downward to verify you land right on 1.",
  },
  {
    id: "b3",
    label: "♭3",
    solfege: "Me",
    semitones: 3,
    isChromatic: false,
    color: "#e05252",
    feelTitle: "Soulful Minor Heart",
    feelExplanation:
      "Scale degree ♭3 defines the entire melancholic identity of a minor key. It feels deeply expressive yet stable inside the tonic chord, walking mournfully down ♭3 → 2 → 1 to close a line.",
    resolutionPath: [3, 2, 0],
    resolutionLabel: "♭3 → 2 → 1",
    listeningTip:
      "Notice how warmly it melts into the final minor i chord—dark, lyrical, and completely at ease.",
  },
  {
    id: "4",
    label: "4",
    solfege: "Fa",
    semitones: 5,
    isChromatic: false,
    color: "#e89038",
    feelTitle: "Yearning Plaintive Pull",
    feelExplanation:
      "Unlike major's sharp half-step pull, scale degree 4 in minor sits a whole step above ♭3, giving it a softer, yearning suspension. It wants to exhale downward into ♭3 and walk home to 1.",
    resolutionPath: [5, 3, 2, 0],
    resolutionLabel: "4 → ♭3 → 2 → 1",
    listeningTip:
      "It feels open and questioning rather than harsh—sing a whole step down to catch the warm minor 3rd (♭3).",
  },
  {
    id: "5",
    label: "5",
    solfege: "Sol",
    semitones: 7,
    isChromatic: false,
    color: "#e5c138",
    feelTitle: "Dark Resonant Anchor",
    feelExplanation:
      "Scale degree 5 is the commanding upper pillar of the minor tonic triad. It sounds stark, resonant, and steady, balancing the emotional gravity of the key before dropping cleanly to 1.",
    resolutionPath: [7, 0],
    resolutionLabel: "5 → 1",
    listeningTip:
      "It blends purely with the minor tonic chord without sounding sad or tense—try leaping straight down a fifth to 1.",
  },
  {
    id: "b6",
    label: "♭6",
    solfege: "Le",
    semitones: 8,
    isChromatic: false,
    color: "#4cb963",
    feelTitle: "Tragic Half-Step Ache (♭6 → 5)",
    feelExplanation:
      "Scale degree ♭6 is the signature heartbreak tone of natural minor, pressing down on 5 from just one half-step above. It feels heavy, dramatic, and urgent until it releases downward into 5.",
    resolutionPath: [8, 7, 0],
    resolutionLabel: "♭6 → 5 → 1",
    listeningTip:
      "Listen for the unmistakable half-step sigh downward onto 5—this is the most emotionally charged diatonic note in natural minor.",
  },
  {
    id: "b7",
    label: "♭7",
    solfege: "Te",
    semitones: 10,
    isChromatic: false,
    color: "#3fa7d6",
    feelTitle: "Defiant Subtonic Lift",
    feelExplanation:
      "Natural minor's ♭7 sits a full whole step below the upper tonic, creating a modern, anthemic lift rather than classical leading-tone tension. It glides smoothly upward into 1 with understated cool.",
    resolutionPath: [10, 12],
    resolutionLabel: "♭7 → 1",
    listeningTip:
      "Hear the wide, relaxed whole step up to high 1—much warmer and less sharp than the raised leading tone ♮7.",
  },
] as const;

const MINOR_CHROMATIC_DEGREES: readonly FetDegreeSpec[] = [
  {
    id: "7",
    label: "♮7",
    solfege: "Ti",
    semitones: 11,
    isChromatic: true,
    chromaticRank: 1,
    color: "#6c6da6",
    feelTitle: "Harmonic-Minor Leading Magnet (♮7 → 1)",
    feelExplanation:
      "Borrowed from harmonic minor (and heard in major V chords), ♮7 sits just a half-step below the tonic with razor-sharp upward urgency. It electrifies the minor key and pulls irresistibly into 1.",
    resolutionPath: [11, 12],
    resolutionLabel: "♮7 → 1",
    listeningTip:
      "Feel the tight, classical half-step pull straight up into high 1—far sharper than natural minor's ♭7.",
  },
  {
    id: "3",
    label: "♮3",
    solfege: "Mi",
    semitones: 4,
    isChromatic: true,
    chromaticRank: 2,
    color: "#c96e5c",
    feelTitle: "Picardy Major Flash (♮3)",
    feelExplanation:
      "The raised major 3rd slices through minor darkness like a sudden beam of sunlight. It feels startlingly bright and luminous, wanting either to glow as a Picardy resolution or slip back down into ♭3.",
    resolutionPath: [4, 3, 2, 0],
    resolutionLabel: "♮3 → ♭3 → 2 → 1",
    listeningTip:
      "Listen for a sudden major-key brightness right in the middle of minor harmony—one half-step higher than ♭3.",
  },
  {
    id: "6",
    label: "♮6",
    solfege: "La",
    semitones: 9,
    isChromatic: true,
    chromaticRank: 3,
    color: "#4c917d",
    feelTitle: "Dorian Silver Lining (♮6)",
    feelExplanation:
      "Borrowed from Dorian and melodic minor, ♮6 lifts the upper half of the minor scale out of pure gloom. It sounds cool, bittersweet, and hopeful, sitting a whole step above 5 instead of collapsing onto it like ♭6.",
    resolutionPath: [9, 10, 12],
    resolutionLabel: "♮6 → ♭7 → 1",
    listeningTip:
      "Notice the smooth, jazzy lift a whole step above 5—it lacks the tragic downward gravity of ♭6.",
  },
  {
    id: "#4",
    label: "♯4/♭5",
    solfege: "Fi",
    semitones: 6,
    isChromatic: true,
    chromaticRank: 4,
    color: "#bf934e",
    feelTitle: "Minor Blues Edge (♯4/♭5)",
    feelExplanation:
      "The classic blues tritone sitting dead-center between 4 and 5 adds raw vocal grit and brooding tension. It refuses to rest, begging to slide up a half-step into 5 or slip back into 4.",
    resolutionPath: [6, 7, 0],
    resolutionLabel: "♯4 → 5 → 1",
    listeningTip:
      "Listen for the gritty blues-scale crunch that resolves upward by a single half-step onto the steady 5th.",
  },
  {
    id: "b2",
    label: "♭2",
    solfege: "Ra",
    semitones: 1,
    isChromatic: true,
    chromaticRank: 5,
    color: "#8c5b94",
    feelTitle: "Phrygian Shadow Crunch (♭2 → 1)",
    feelExplanation:
      "Scale degree ♭2 presses down from just one half-step above the minor tonic, creating unmistakable flamenco and thriller-score suspense. Its downward gravity into 1 is immediate and fierce.",
    resolutionPath: [1, 0],
    resolutionLabel: "♭2 → 1",
    listeningTip:
      "Hear the dark, menacing half-step rub right above home—one tiny step down snaps straight onto 1.",
  },
] as const;

const COMMON_CHROMATICS_BY_MODE: Readonly<Record<FetMode, readonly string[]>> = {
  major: ["b3", "b6", "b7"],
  minor: ["7", "3", "6"],
};

export const FET_DEGREE_PRESETS: readonly FetDegreePreset[] = [
  {
    id: "1-3",
    label: "1 – 3 (Beginner)",
    description: "Start with the first three scale degrees to lock in tonic home and the 3rd.",
    kind: "diatonic",
    degreesByMode: {
      major: ["1", "2", "3"],
      minor: ["1", "2", "b3"],
    },
  },
  {
    id: "1-4",
    label: "1 – 4",
    description: "Add the active downward pull of scale degree 4.",
    kind: "diatonic",
    degreesByMode: {
      major: ["1", "2", "3", "4"],
      minor: ["1", "2", "b3", "4"],
    },
  },
  {
    id: "1-5",
    label: "1 – 5 (Pentachord)",
    description: "Master the complete lower five-note foundation of the key.",
    kind: "diatonic",
    degreesByMode: {
      major: ["1", "2", "3", "4", "5"],
      minor: ["1", "2", "b3", "4", "5"],
    },
  },
  {
    id: "4-7",
    label: "4 – 7 (Upper Tension)",
    description: "Focus on the expressive upper half of the scale where gravity intensifies.",
    kind: "diatonic",
    degreesByMode: {
      major: ["4", "5", "6", "7"],
      minor: ["4", "5", "b6", "b7"],
    },
  },
  {
    id: "1-7",
    label: "1 – 7 (Full Diatonic)",
    description: "Train all seven diatonic degrees across the full octave.",
    kind: "diatonic",
    degreesByMode: {
      major: ["1", "2", "3", "4", "5", "6", "7"],
      minor: ["1", "2", "b3", "4", "5", "b6", "b7"],
    },
  },
  {
    id: "common-chromatic",
    label: "+ Common Chromatics",
    description: "Toggle the three most common borrowed chromatic tones (♭3, ♭6, ♭7 in Major; ♮7, ♮3, ♮6 in Minor).",
    kind: "chromatic-toggle",
    degreesByMode: COMMON_CHROMATICS_BY_MODE,
  },
] as const;

const DEFAULT_CADENCE_BY_MODE: Readonly<Record<FetMode, FetCadenceId>> = {
  major: "maj-I-IV-V-I",
  minor: "min-i-iv-V-i",
};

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

function uniquePreservingOrder(items: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    if (!seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

function getAllDegreesForMode(mode: FetMode): readonly FetDegreeSpec[] {
  return mode === "major"
    ? [...MAJOR_DIATONIC_DEGREES, ...MAJOR_CHROMATIC_DEGREES]
    : [...MINOR_DIATONIC_DEGREES, ...MINOR_CHROMATIC_DEGREES];
}

function mapDiatonicDegreeAcrossModes(id: string, toMode: FetMode): string {
  if (toMode === "minor") {
    if (id === "3") return "b3";
    if (id === "6") return "b6";
    if (id === "7") return "b7";
    return id;
  }
  if (id === "b3") return "3";
  if (id === "b6") return "6";
  if (id === "b7") return "7";
  return id;
}

function hasAllCommonChromatics(mode: FetMode, activeChromatics: readonly string[]): boolean {
  const set = new Set(activeChromatics);
  return COMMON_CHROMATICS_BY_MODE[mode].every((id) => set.has(id));
}

function normalizeConfig(raw: FetConfig): FetConfig {
  const mode: FetMode = raw.mode === "minor" ? "minor" : "major";
  const { diatonic, chromatic } = getFetDegreesForMode(mode);
  const validDiatonic = new Set(diatonic.map((d) => d.id));
  const validChromatic = new Set(chromatic.map((d) => d.id));

  let activeDegrees = uniquePreservingOrder(
    raw.activeDegrees.filter((id) => validDiatonic.has(id)),
  );
  let activeChromatics = uniquePreservingOrder(
    raw.activeChromatics.filter((id) => validChromatic.has(id)),
  );

  // Enforce at least 2 active degrees total.
  if (activeDegrees.length + activeChromatics.length < 2) {
    activeDegrees = diatonic.map((d) => d.id);
  }

  const validCadence = FET_CADENCES.find(
    (c) => c.id === raw.cadenceId && c.mode === mode,
  );
  const cadenceId: FetCadenceId = validCadence
    ? validCadence.id
    : DEFAULT_CADENCE_BY_MODE[mode];

  let fixedKey = raw.fixedKey?.trim() || "C";
  try {
    pitchClass(fixedKey);
  } catch {
    fixedKey = "C";
  }

  const sessionLength =
    Number.isFinite(raw.sessionLength) && raw.sessionLength >= 1
      ? Math.trunc(raw.sessionLength)
      : FET_SESSION_LENGTH;

  return {
    mode,
    cadenceId,
    keyMode: raw.keyMode === "fixed" ? "fixed" : "random",
    fixedKey,
    activeDegrees,
    includeCommonChromatics: hasAllCommonChromatics(mode, activeChromatics),
    activeChromatics,
    sessionLength,
  };
}

/** Transpose a chord symbol written in C major/minor to the target key using single-accidental spellings. */
function transposeCadenceChordFromC(
  symbolInC: string,
  targetKey: string,
  mode: FetMode,
): string {
  const parsed = parseChord(symbolInC);
  const shift = pitchClass(targetKey);
  const useFlats = keyPrefersFlats(targetKey, mode);
  const newRoot = transpose(parsed.root, shift, useFlats);
  const suffix = symbolInC.slice(parsed.root.length);
  return `${newRoot}${suffix}`;
}

/** Build smooth piano/pad PlaybackEvents for a transposed cadence. */
function buildCadencePlayback(
  chords: readonly string[],
  stepSec = 0.62,
  durationSec = 0.56,
  finalDurationSec = 0.78,
): { events: PlaybackEvent[]; endSec: number } {
  let previousBass: number | undefined;
  const events: PlaybackEvent[] = chords.map((symbol, idx) => {
    const voiced = voiceChord(symbol);
    let bass = voiced.bass;
    if (previousBass !== undefined) {
      const nearby = bass + 12 * Math.round((previousBass - bass) / 12);
      if (nearby >= 36 && nearby <= 52) {
        bass = nearby;
      }
    }
    previousBass = bass;
    const pitches = Array.from(new Set([bass, ...voiced.pad])).sort((a, b) => a - b);
    const isLast = idx === chords.length - 1;
    return {
      pitches,
      offsetSec: Number((idx * stepSec).toFixed(3)),
      durationSec: isLast ? finalDurationSec : durationSec,
    };
  });

  const last = events[events.length - 1];
  const endSec = last ? Number((last.offsetSec + last.durationSec).toFixed(3)) : 0;
  return { events, endSec };
}

/** Pick a comfortable vocal/melodic tonic MIDI pitch (Ab3..G4 -> 56..67) so target + octave stay within Ab3..G5. */
function tonicMidiForKey(key: string): number {
  const pc = pitchClass(key);
  return pc <= 7 ? 60 + pc : 48 + pc;
}

function buildResolutionPlayback(
  tonicMidi: number,
  resolutionPath: readonly number[],
): PlaybackEvent[] {
  if (resolutionPath.length <= 1) {
    const offset = resolutionPath[0] ?? 0;
    return [{ pitches: [tonicMidi + offset], offsetSec: 0, durationSec: 0.9 }];
  }
  const stepSec = 0.42;
  return resolutionPath.map((semi, idx) => {
    const isLast = idx === resolutionPath.length - 1;
    return {
      pitches: [tonicMidi + semi],
      offsetSec: Number((idx * stepSec).toFixed(3)),
      durationSec: isLast ? 0.95 : 0.36,
    };
  });
}

function getActiveDegreeSpecs(config: FetConfig): FetDegreeSpec[] {
  const { diatonic, chromatic } = getFetDegreesForMode(config.mode);
  const activeDiatonicSet = new Set(config.activeDegrees);
  const activeChromaticSet = new Set(config.activeChromatics);
  const pool = [
    ...diatonic.filter((d) => activeDiatonicSet.has(d.id)),
    ...chromatic.filter((d) => activeChromaticSet.has(d.id)),
  ];
  return pool.length > 0 ? pool : [...diatonic];
}

function resolveQuestionSeed(seed?: number, seedCounter = 0): number | undefined {
  if (seed !== undefined && Number.isFinite(seed)) {
    return Math.trunc(seed);
  }
  return undefined;
}

function generateQuestionInternal(
  config: FetConfig,
  index: number,
  seed?: number,
  history: readonly FetHistoryItem[] = [],
): FetQuestion {
  const normalized = normalizeConfig(config);
  const rng = createRng(seed);
  const cadence =
    FET_CADENCES.find((c) => c.id === normalized.cadenceId && c.mode === normalized.mode) ??
    FET_CADENCES.find((c) => c.mode === normalized.mode)!;

  const key =
    normalized.keyMode === "fixed"
      ? normalized.fixedKey
      : FET_KEYS[randomInt(rng, 0, FET_KEYS.length - 1)];

  const pool = getActiveDegreeSpecs(normalized);
  // Give less-practised pitches more weight. Excluding the previous pitch
  // would let learners solve every two-note drill by alternating buttons.
  const counts = new Map<string, number>();
  for (const { targetId } of history) counts.set(targetId, (counts.get(targetId) ?? 0) + 1);
  const unseen = pool.filter((d) => !counts.has(d.id));
  const remaining = normalized.sessionLength - index;
  const candidates = unseen.length >= remaining && unseen.length ? unseen : pool;
  const weights = candidates.map((d) => 1 / (1 + (counts.get(d.id) ?? 0)) ** 2);
  let draw = rng() * weights.reduce((sum, weight) => sum + weight, 0);
  const targetDegree = candidates.find((_, i) => (draw -= weights[i]) < 0) ?? candidates[0];

  const tonicMidi = tonicMidiForKey(key);
  const targetMidi = tonicMidi + targetDegree.semitones;
  const targetNoteName = spellPitchInKey(targetMidi, key, normalized.mode).full;

  const transposedChords = cadence.chordsInC.map((sym) =>
    transposeCadenceChordFromC(sym, key, normalized.mode),
  );
  const { events: cadenceEvents, endSec } = buildCadencePlayback(transposedChords);
  const pauseSec = 0.35;
  const noteOffsetSec = Number((endSec + pauseSec).toFixed(3));
  const noteDurationSec = 1.1;

  const cadenceAndNotePlayback: PlaybackEvent[] = [
    ...cadenceEvents,
    {
      pitches: [targetMidi],
      offsetSec: noteOffsetSec,
      durationSec: noteDurationSec,
    },
  ];
  const noteOnlyPlayback: PlaybackEvent[] = [
    {
      pitches: [targetMidi],
      offsetSec: 0,
      durationSec: noteDurationSec,
    },
  ];
  const resolutionPlayback = buildResolutionPlayback(
    tonicMidi,
    targetDegree.resolutionPath,
  );

  return {
    index: Math.max(0, Math.trunc(index)),
    total: normalized.sessionLength,
    key,
    mode: normalized.mode,
    cadenceLabel: `${cadence.roman} (${cadence.label})`,
    targetDegree,
    targetMidi,
    targetNoteName,
    cadenceOnlyPlayback: cadenceEvents,
    cadenceAndNotePlayback,
    noteOnlyPlayback,
    resolutionPlayback,
  };
}

/** Creates the default Functional Ear Trainer configuration for major or minor mode. */
export function createDefaultFetConfig(mode: FetMode = "major"): FetConfig {
  const safeMode: FetMode = mode === "minor" ? "minor" : "major";
  const { diatonic } = getFetDegreesForMode(safeMode);
  return {
    mode: safeMode,
    cadenceId: DEFAULT_CADENCE_BY_MODE[safeMode],
    keyMode: "random",
    fixedKey: "C",
    activeDegrees: diatonic.map((d) => d.id),
    includeCommonChromatics: false,
    activeChromatics: [],
    sessionLength: FET_SESSION_LENGTH,
  };
}

/** Returns the 7 diatonic and 5 chromatic scale degree specs (ordered common-first) for the mode. */
export function getFetDegreesForMode(mode: FetMode): {
  diatonic: FetDegreeSpec[];
  chromatic: FetDegreeSpec[];
} {
  if (mode === "minor") {
    return {
      diatonic: [...MINOR_DIATONIC_DEGREES],
      chromatic: [...MINOR_CHROMATIC_DEGREES],
    };
  }
  return {
    diatonic: [...MAJOR_DIATONIC_DEGREES],
    chromatic: [...MAJOR_CHROMATIC_DEGREES],
  };
}

/** Returns all cadences available for the specified mode. */
export function getFetCadencesForMode(mode: FetMode): FetCadenceSpec[] {
  return FET_CADENCES.filter((c) => c.mode === mode);
}

/** Generates a single Functional Ear Trainer question with cadence, target note, and resolution playback. */
export function generateFetQuestion(
  config: FetConfig,
  index: number,
  seed?: number,
): FetQuestion {
  return generateQuestionInternal(config, index, resolveQuestionSeed(seed));
}

/** Creates a fresh Functional Ear Trainer session state. */
export function createFetSession(
  config?: Partial<FetConfig>,
  seed?: number,
): FetState {
  const mode: FetMode = config?.mode === "minor" ? "minor" : "major";
  const base = createDefaultFetConfig(mode);

  const includeCommon =
    config?.includeCommonChromatics ?? base.includeCommonChromatics;
  const activeChromatics =
    config?.activeChromatics !== undefined
      ? [...config.activeChromatics]
      : includeCommon
        ? [...COMMON_CHROMATICS_BY_MODE[mode]]
        : [];

  const merged = normalizeConfig({
    ...base,
    ...config,
    mode,
    activeDegrees: config?.activeDegrees ? [...config.activeDegrees] : base.activeDegrees,
    activeChromatics,
    includeCommonChromatics: includeCommon,
  });

  const current = generateFetQuestion(merged, 0, seed);
  return {
    config: merged,
    current,
    answered: false,
    streak: 0,
    bestStreak: 0,
    history: [],
    completed: false,
    seedCounter: 1,
  };
}

/** Updates configuration (handling mode switches and minimum-2-degree guard) and resets the session cleanly. */
export function updateFetConfig(
  state: FetState,
  patch: Partial<FetConfig>,
  seed?: number,
): FetState {
  const prev = state.config;
  const nextMode: FetMode = patch.mode ?? prev.mode;
  const modeChanged = nextMode !== prev.mode;

  // Resolve cadenceId cleanly when toggling major <-> minor.
  let nextCadenceId = patch.cadenceId ?? prev.cadenceId;
  if (modeChanged) {
    const requestedMatchesNewMode =
      patch.cadenceId !== undefined &&
      FET_CADENCES.some((c) => c.id === patch.cadenceId && c.mode === nextMode);
    nextCadenceId = requestedMatchesNewMode
      ? patch.cadenceId!
      : DEFAULT_CADENCE_BY_MODE[nextMode];
  }

  // Resolve diatonic degrees cleanly across mode switches.
  let nextActiveDegrees: string[];
  if (patch.activeDegrees !== undefined) {
    nextActiveDegrees = [...patch.activeDegrees];
  } else if (modeChanged) {
    nextActiveDegrees = prev.activeDegrees.map((id) =>
      mapDiatonicDegreeAcrossModes(id, nextMode),
    );
  } else {
    nextActiveDegrees = [...prev.activeDegrees];
  }

  // Preserve custom chromatic picks across mode changes. A borrowed
  // third in major becomes a natural third in minor, while #4 stays #4.
  const common = COMMON_CHROMATICS_BY_MODE[nextMode];
  let nextActiveChromatics = patch.activeChromatics ?? prev.activeChromatics;
  if (patch.activeChromatics === undefined) {
    if (modeChanged) {
      nextActiveChromatics = prev.activeChromatics.map(id =>
        mapDiatonicDegreeAcrossModes(id, prev.mode),
      );
    }
    if (patch.includeCommonChromatics !== undefined) {
      nextActiveChromatics = patch.includeCommonChromatics
        ? [...nextActiveChromatics, ...common]
        : nextActiveChromatics.filter(id => !common.includes(id));
    }
  }

  // Guard: keep at least 2 active degrees total; if caller dropped below 2, preserve previous valid sets.
  const { diatonic, chromatic } = getFetDegreesForMode(nextMode);
  const validDiatonic = new Set(diatonic.map((d) => d.id));
  const validChromatic = new Set(chromatic.map((d) => d.id));
  const filteredDiatonic = uniquePreservingOrder(
    nextActiveDegrees.filter((id) => validDiatonic.has(id)),
  );
  const filteredChromatic = uniquePreservingOrder(
    nextActiveChromatics.filter((id) => validChromatic.has(id)),
  );

  let finalDiatonic = filteredDiatonic;
  let finalChromatic = filteredChromatic;
  if (finalDiatonic.length + finalChromatic.length < 2) {
    if (!modeChanged) {
      finalDiatonic = [...prev.activeDegrees];
      finalChromatic = [...prev.activeChromatics];
    } else {
      finalDiatonic = diatonic.map((d) => d.id);
      finalChromatic = [];
    }
  }

  const nextConfig = normalizeConfig({
    mode: nextMode,
    cadenceId: nextCadenceId,
    keyMode: patch.keyMode ?? prev.keyMode,
    fixedKey: patch.fixedKey ?? prev.fixedKey,
    activeDegrees: finalDiatonic,
    includeCommonChromatics: hasAllCommonChromatics(nextMode, finalChromatic),
    activeChromatics: finalChromatic,
    sessionLength: patch.sessionLength ?? prev.sessionLength,
  });

  // Clicking the current preset must not erase a round in progress.
  // An empty patch is the explicit restart path.
  if (!state.completed && Object.keys(patch).length &&
      nextConfig.mode === prev.mode && nextConfig.keyMode === prev.keyMode &&
      nextConfig.cadenceId === prev.cadenceId && nextConfig.fixedKey === prev.fixedKey &&
      nextConfig.sessionLength === prev.sessionLength &&
      nextConfig.activeDegrees.join() === prev.activeDegrees.join() &&
      nextConfig.activeChromatics.join() === prev.activeChromatics.join()) {
    return state;
  }

  const nextSeedCounter = state.seedCounter + 1;
  const effectiveSeed =
    seed !== undefined && Number.isFinite(seed) ? Math.trunc(seed) : undefined;
  const current = generateFetQuestion(nextConfig, 0, effectiveSeed);

  return {
    config: nextConfig,
    current,
    answered: false,
    lastChoiceId: undefined,
    lastCorrect: undefined,
    streak: 0,
    bestStreak: 0,
    history: [],
    completed: false,
    seedCounter: nextSeedCounter,
  };
}

/** Applies a degree range preset ("1-3", "1-4", "1-5", "4-7", "1-7") or toggles "common-chromatic". */
export function applyFetPreset(
  state: FetState,
  presetId: string,
  seed?: number,
): FetState {
  const preset = FET_DEGREE_PRESETS.find((p) => p.id === presetId);
  if (!preset) return state;

  const mode = state.config.mode;
  if (preset.kind === "chromatic-toggle") {
    return updateFetConfig(state, {
      includeCommonChromatics: !state.config.includeCommonChromatics,
    }, seed);
  }

  return updateFetConfig(
    state,
    {
      activeDegrees: [...preset.degreesByMode[mode]],
    },
    seed,
  );
}

/** Toggles a single diatonic or chromatic degree on or off, keeping at least 2 active degrees. */
export function toggleFetDegree(
  state: FetState,
  degreeId: string,
  isChromatic: boolean,
  seed?: number,
): FetState {
  const { diatonic, chromatic } = getFetDegreesForMode(state.config.mode);
  const validList = isChromatic ? chromatic : diatonic;
  if (!validList.some((d) => d.id === degreeId)) {
    return state;
  }

  const nextDiatonic = [...state.config.activeDegrees];
  const nextChromatic = [...state.config.activeChromatics];
  const targetList = isChromatic ? nextChromatic : nextDiatonic;
  const existingIdx = targetList.indexOf(degreeId);

  if (existingIdx >= 0) {
    // Keep at least 2 active degrees total.
    if (nextDiatonic.length + nextChromatic.length <= 2) {
      return state;
    }
    targetList.splice(existingIdx, 1);
  } else {
    targetList.push(degreeId);
    // Keep degrees ordered canonically for clean UI display.
    const order = new Map(validList.map((d, i) => [d.id, i]));
    targetList.sort((a, b) => (order.get(a) ?? 99) - (order.get(b) ?? 99));
  }

  return updateFetConfig(
    state,
    {
      activeDegrees: nextDiatonic,
      activeChromatics: nextChromatic,
      includeCommonChromatics: hasAllCommonChromatics(
        state.config.mode,
        nextChromatic,
      ),
    },
    seed,
  );
}

/** Submits the user's chosen scale degree for the current question. */
export function answerFetQuestion(
  state: FetState,
  chosenDegreeId: string,
): FetState {
  if (state.answered || state.completed) {
    return state;
  }

  if (!getActiveDegreeSpecs(state.config).some((d) => d.id === chosenDegreeId)) return state;
  const target = state.current.targetDegree;
  const correct = chosenDegreeId === target.id;
  const streak = correct ? state.streak + 1 : 0;
  const bestStreak = Math.max(state.bestStreak, streak);

  const item: FetHistoryItem = {
    questionIndex: state.current.index,
    key: state.current.key,
    targetId: target.id,
    targetLabel: target.label,
    chosenId: chosenDegreeId,
    correct,
  };

  return {
    ...state,
    answered: true,
    lastChoiceId: chosenDegreeId,
    lastCorrect: correct,
    streak,
    bestStreak,
    history: [...state.history, item],
  };
}

/** Advances to the next question in the session, or marks completed after the final question. */
export function nextFetQuestion(state: FetState, seed?: number): FetState {
  if (state.completed || !state.answered) {
    return state;
  }

  const nextIndex = state.current.index + 1;
  if (nextIndex >= state.config.sessionLength) {
    return {
      ...state,
      answered: true,
      completed: true,
    };
  }

  const nextSeedCounter = state.seedCounter + 1;
  const effectiveSeed =
    seed !== undefined && Number.isFinite(seed)
      ? Math.trunc(seed)
      : undefined;

  const nextQuestion = generateQuestionInternal(
    state.config,
    nextIndex,
    effectiveSeed,
    state.history,
  );

  return {
    ...state,
    current: nextQuestion,
    answered: false,
    lastChoiceId: undefined,
    lastCorrect: undefined,
    seedCounter: nextSeedCounter,
  };
}

/** Restarts a fresh 15-question session focused on the scale degrees the user missed. */
export function restartFetWithMissed(
  state: FetState,
  seed?: number,
): FetState {
  const stats = computeFetStats(state);
  if (stats.missedIds.length === 0) {
    return updateFetConfig(state, {}, seed);
  }

  const { diatonic, chromatic } = getFetDegreesForMode(state.config.mode);
  const diatonicIds = new Set(diatonic.map((d) => d.id));
  const chromaticIds = new Set(chromatic.map((d) => d.id));

  const missedDiatonic = stats.missedIds.filter((id) => diatonicIds.has(id));
  const missedChromatic = stats.missedIds.filter((id) => chromaticIds.has(id));

  // If the user only missed 1 degree, pair it with tonic "1" (or "5" if "1" was missed) so at least 2 degrees are active.
  if (missedDiatonic.length + missedChromatic.length === 1) {
    const anchor = missedDiatonic.includes("1") ? "5" : "1";
    if (!missedDiatonic.includes(anchor)) {
      missedDiatonic.unshift(anchor);
    }
  }

  return updateFetConfig(
    state,
    {
      activeDegrees: missedDiatonic,
      activeChromatics: missedChromatic,
      includeCommonChromatics: hasAllCommonChromatics(
        state.config.mode,
        missedChromatic,
      ),
      sessionLength: FET_SESSION_LENGTH,
    },
    seed,
  );
}

/** Computes overall accuracy, per-degree breakdown, and missed degree IDs from session history. */
export function computeFetStats(state: FetState): FetStats {
  const answered = state.history.length;
  let correct = 0;
  const counts = new Map<
    string,
    { id: string; label: string; correct: number; total: number }
  >();

  for (const item of state.history) {
    if (item.correct) correct += 1;
    const entry = counts.get(item.targetId) ?? {
      id: item.targetId,
      label: item.targetLabel,
      correct: 0,
      total: 0,
    };
    entry.total += 1;
    if (item.correct) entry.correct += 1;
    counts.set(item.targetId, entry);
  }

  const canonicalOrder = new Map(
    getAllDegreesForMode(state.config.mode).map((d, idx) => [d.id, idx]),
  );

  const perDegree: FetDegreeStat[] = Array.from(counts.values())
    .sort(
      (a, b) =>
        (canonicalOrder.get(a.id) ?? 99) - (canonicalOrder.get(b.id) ?? 99),
    )
    .map((entry) => ({
      id: entry.id,
      label: entry.label,
      correct: entry.correct,
      total: entry.total,
      accuracy: entry.total > 0 ? Math.round((entry.correct / entry.total) * 100) : 0,
    }));

  const missedIds = perDegree
    .filter((entry) => entry.correct < entry.total)
    .map((entry) => entry.id);

  return {
    answered,
    correct,
    accuracy: answered > 0 ? Math.round((correct / answered) * 100) : 0,
    perDegree,
    missedIds,
  };
}


// ============================================================================
// STEP 09: CONTEXTUAL COACHING, A/B REPLAY, SING-BACK & LOCAL PRACTICE HISTORY
// ============================================================================

export interface FetWrongAnswerCoaching {
  chosenFeel: string;
  actualTendency: string;
  chordContext: string;
  singablePath: string;
  showDegree4Compare: boolean;
}

export function buildWrongAnswerCoaching(
  question: FetQuestion,
  chosenDegreeId: string,
): FetWrongAnswerCoaching {
  const { diatonic, chromatic } = getFetDegreesForMode(question.mode);
  const all = [...diatonic, ...chromatic];
  const picked = all.find((d) => d.id === chosenDegreeId);
  const target = question.targetDegree;
  const tonicChord = question.mode === "minor" ? "i (minor tonic)" : "I (major tonic)";
  const showDegree4Compare = target.id === "4" || chosenDegreeId === "4";

  const chosenFeel = picked
    ? `${picked.label} (${picked.solfege}) — ${picked.feelTitle}: ${picked.feelExplanation}`
    : `Your choice (${chosenDegreeId}) carries a different gravitational pull from ${target.label}.`;

  const actualTendency = `${target.label} (${target.solfege}) — ${target.feelTitle}: ${target.feelExplanation}`;

  const chordContext = showDegree4Compare
    ? degree4Context(question.mode)
    : `Because ${question.cadenceLabel} just settled onto ${tonicChord}, every pitch is measured against that resting chord. Changing the supporting chord shifts which notes feel stable versus active.`;

  const singablePath = `Sing ${target.resolutionLabel}. ${target.listeningTip}`;

  return {
    chosenFeel,
    actualTendency,
    chordContext,
    singablePath,
    showDegree4Compare,
  };
}

export function buildMistakenComparisonPlayback(
  question: FetQuestion,
  chosenDegreeId: string,
): { mistakenPlayback: PlaybackEvent[]; correctPlayback: PlaybackEvent[] } {
  const { diatonic, chromatic } = getFetDegreesForMode(question.mode);
  const picked = [...diatonic, ...chromatic].find((d) => d.id === chosenDegreeId);
  const tonicMidi = tonicMidiForKey(question.key);
  const lastCadenceEnd = question.cadenceOnlyPlayback.reduce(
    (max, ev) => Math.max(max, ev.offsetSec + ev.durationSec),
    0,
  );
  const noteOffset = Number((lastCadenceEnd + 0.35).toFixed(3));
  const pickedMidi = picked ? tonicMidi + picked.semitones : question.targetMidi;

  return {
    mistakenPlayback: [
      ...question.cadenceOnlyPlayback,
      { pitches: [pickedMidi], offsetSec: noteOffset, durationSec: 1.1 },
    ],
    correctPlayback: question.cadenceAndNotePlayback,
  };
}

export function degree4Context(mode: FetMode): string {
  return mode === "minor"
    ? "Over i, scale degree 4 sits a whole step above ♭3. Sing down to ♭3, then hear how 4 becomes the stable root when the chord changes to iv."
    : "Over I, scale degree 4 sits a half-step above 3. Sing down to 3, then hear how 4 becomes the stable root when the chord changes to IV.";
}

export function buildDegree4ComparisonPlayback(
  key: string,
  mode: FetMode = "major",
): { overI: PlaybackEvent[]; overIV: PlaybackEvent[] } {
  const tonic = tonicMidiForKey(key);
  const deg4 = tonic + 5;
  const deg3 = tonic + (mode === "minor" ? 3 : 4);
  const deg6 = tonic + (mode === "minor" ? 8 : 9);
  return {
    overI: [
      { pitches: [tonic - 12, tonic, deg3, tonic + 7], offsetSec: 0, durationSec: 1.5 },
      { pitches: [deg4], offsetSec: 0.25, durationSec: 0.9 },
      { pitches: [deg3], offsetSec: 1.2, durationSec: 0.7 },
    ],
    overIV: [
      { pitches: [tonic - 7, deg4, deg6, tonic + 12], offsetSec: 0, durationSec: 1.6 },
      { pitches: [deg4], offsetSec: 0.25, durationSec: 1.2 },
    ],
  };
}

export interface FetSingBackHold {
  start: number;
  last: number;
}

export interface FetSingBackResult {
  status: "silence" | "noisy" | "low" | "high" | "holding" | "matched";
  cents: number | null;
  hold?: FetSingBackHold;
  progress: number;
  message: string;
}

export function evaluateSingBackReading(
  targetMidi: number,
  reading: { midi: number; cents: number; clarity: number } | null,
  now: number,
  previous?: FetSingBackHold,
): FetSingBackResult {
  if (!reading || !Number.isFinite(reading.clarity) || !Number.isFinite(reading.midi) ||
      !Number.isFinite(reading.cents) || reading.clarity < 0.55) {
    return {
      status: "silence",
      cents: null,
      hold: undefined,
      progress: 0,
      message: "Listening… hum or sing a steady pitch in any comfortable octave.",
    };
  }
  if (reading.clarity < 0.82) {
    return {
      status: "noisy",
      cents: null,
      hold: undefined,
      progress: 0,
      message: "Room noise or unsteady signal detected — retry without penalty.",
    };
  }

  const rawCents = (reading.midi - targetMidi) * 100 + reading.cents;
  let modCents = ((rawCents % 1200) + 1200) % 1200;
  if (modCents > 600) modCents -= 1200;

  const tolerance = 35;
  const holdTargetSec = 0.65;
  const continued = previous && now >= previous.last && now - previous.last <= 0.22;

  if (Math.abs(modCents) <= tolerance) {
    const hold: FetSingBackHold = {
      start: continued ? previous.start : now,
      last: now,
    };
    const progress = Math.min(1, (now - hold.start) / holdTargetSec);
    if (progress >= 1) {
      return {
        status: "matched",
        cents: Math.round(modCents),
        hold,
        progress: 1,
        message: "Locked onto the target scale degree (octave-tolerant match).",
      };
    }
    return {
      status: "holding",
      cents: Math.round(modCents),
      hold,
      progress,
      message: "Right pitch class — hold steady for a moment…",
    };
  }

  return {
    status: modCents < 0 ? "low" : "high",
    cents: Math.round(modCents),
    hold: undefined,
    progress: 0,
    message:
      modCents < 0
        ? "Slightly flat — slide up gently (any octave works)."
        : "Slightly sharp — relax down gently (any octave works).",
  };
}

export interface FetLocalHistory {
  version: 1;
  attempts: number;
  firstTryTotal: number;
  firstTryCorrect: number;
  repetitions: number;
  perDegree: Record<string, { attempts: number; correct: number }>;
  confusions: Record<string, Record<string, number>>;
}

const FET_HISTORY_KEY = "pr-fet-history-v1";
let memoryFetHistory: FetLocalHistory | null = null;

export function createEmptyFetLocalHistory(): FetLocalHistory {
  return {
    version: 1,
    attempts: 0,
    firstTryTotal: 0,
    firstTryCorrect: 0,
    repetitions: 0,
    perDegree: {},
    confusions: {},
  };
}

export function loadFetLocalHistory(): FetLocalHistory {
  try {
    if (typeof localStorage === "undefined") {
      return memoryFetHistory ? structuredClone(memoryFetHistory) : createEmptyFetLocalHistory();
    }
    const raw = localStorage.getItem(FET_HISTORY_KEY);
    if (!raw) return memoryFetHistory ? structuredClone(memoryFetHistory) : createEmptyFetLocalHistory();
    const parsed = JSON.parse(raw) as Partial<FetLocalHistory>;
    return {
      version: 1,
      attempts: Number(parsed.attempts) || 0,
      firstTryTotal: Number(parsed.firstTryTotal) || 0,
      firstTryCorrect: Number(parsed.firstTryCorrect) || 0,
      repetitions: Number(parsed.repetitions) || 0,
      perDegree: parsed.perDegree && typeof parsed.perDegree === "object" ? parsed.perDegree : {},
      confusions: parsed.confusions && typeof parsed.confusions === "object" ? parsed.confusions : {},
    };
  } catch {
    return memoryFetHistory ? structuredClone(memoryFetHistory) : createEmptyFetLocalHistory();
  }
}

export function saveFetLocalHistory(history: FetLocalHistory): boolean {
  memoryFetHistory = structuredClone(history);
  try {
    if (typeof localStorage === "undefined") return false;
    localStorage.setItem(FET_HISTORY_KEY, JSON.stringify(history));
    return true;
  } catch {
    return false;
  }
}

export function recordFetLocalAttempt(
  history: FetLocalHistory,
  item: FetHistoryItem,
  isRepetition = false,
): FetLocalHistory {
  const next = structuredClone(history);
  next.attempts += 1;
  if (isRepetition) {
    next.repetitions += 1;
  } else {
    next.firstTryTotal += 1;
    if (item.correct) next.firstTryCorrect += 1;
  }
  const deg = next.perDegree[item.targetId] ?? { attempts: 0, correct: 0 };
  deg.attempts += 1;
  if (item.correct) deg.correct += 1;
  next.perDegree[item.targetId] = deg;

  if (!item.correct) {
    const row = next.confusions[item.targetId] ?? {};
    row[item.chosenId] = (row[item.chosenId] ?? 0) + 1;
    next.confusions[item.targetId] = row;
  }
  saveFetLocalHistory(next);
  return next;
}

export function resetFetLocalHistory(): FetLocalHistory {
  const empty = createEmptyFetLocalHistory();
  memoryFetHistory = empty;
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.removeItem(FET_HISTORY_KEY);
    }
  } catch {
    // ignore storage errors
  }
  return empty;
}

export interface FetTargetedReviewPlan {
  degreeIds: string[];
  reason: string;
}

export function buildTargetedReviewPlan(
  history: FetLocalHistory,
  mode: FetMode,
): FetTargetedReviewPlan {
  const { diatonic, chromatic } = getFetDegreesForMode(mode);
  const validIds = new Set([...diatonic, ...chromatic].map((d) => d.id));
  const scored = Object.entries(history.perDegree)
    .filter(([id, stat]) => validIds.has(id) && stat.attempts > 0)
    .map(([id, stat]) => ({
      id,
      attempts: stat.attempts,
      accuracy: stat.correct / stat.attempts,
    }))
    .sort((a, b) => a.accuracy - b.accuracy || b.attempts - a.attempts);

  const weak = scored.filter((s) => s.accuracy < 0.85).slice(0, 4).map((s) => s.id);
  if (weak.length === 0) {
    return {
      degreeIds: mode === "minor" ? ["1", "b3", "4", "b6"] : ["1", "3", "4", "7"],
      reason: "No weak degrees recorded yet — starting a short 6-question check on core active degrees.",
    };
  }
  if (weak.length === 1) {
    const anchor = weak[0] === "1" ? "5" : "1";
    weak.unshift(anchor);
  }
  const topConfusions: string[] = [];
  for (const id of weak) {
    const row = history.confusions[id];
    if (row) {
      const top = Object.entries(row).sort((a, b) => b[1] - a[1])[0];
      if (top) topConfusions.push(`${id} ↔ ${top[0]}`);
    }
  }
  const confText = topConfusions.length > 0 ? ` (most frequent confusions: ${topConfusions.slice(0, 2).join(", ")})` : "";
  return {
    degreeIds: weak,
    reason: `Focused 6-question review on your lowest-accuracy degrees: ${weak.join(", ")}${confText}.`,
  };
}

export function startTargetedReviewSession(
  state: FetState,
  history: FetLocalHistory,
  seed?: number,
): { state: FetState; plan: FetTargetedReviewPlan } {
  const plan = buildTargetedReviewPlan(history, state.config.mode);
  const { diatonic, chromatic } = getFetDegreesForMode(state.config.mode);
  const diaSet = new Set(diatonic.map((d) => d.id));
  const chrSet = new Set(chromatic.map((d) => d.id));
  const activeDegrees = plan.degreeIds.filter((id) => diaSet.has(id));
  const activeChromatics = plan.degreeIds.filter((id) => chrSet.has(id));
  const nextState = updateFetConfig(
    state,
    {
      activeDegrees,
      activeChromatics,
      includeCommonChromatics: hasAllCommonChromatics(state.config.mode, activeChromatics),
      sessionLength: 6,
    },
    seed,
  );
  // A review request explicitly starts over, even when the selected degrees
  // still match the previous review and updateFetConfig preserved its state.
  return { state: nextState === state ? createFetSession(nextState.config, seed) : nextState, plan };
}
