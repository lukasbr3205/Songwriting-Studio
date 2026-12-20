// Scale-degree & chromatic feel knowledge engine for the Hooktheory-style Melody Builder.
// Provides vivid Hooktheory-inspired scale-degree colors, subtle dark-UI lane tints,
// songwriting tension/resolution metadata across all 7 modes and all 12 chromatic offsets,
// and key-aware pitch spelling + piano-roll row generation.

import { keyPrefersFlats, pitchClass, spellInterval } from "../../theory/chords.ts";

export type MelodyMode =
  | "major"
  | "minor"
  | "dorian"
  | "mixolydian"
  | "harmonic-minor"
  | "lydian"
  | "phrygian";

export const ALL_KEYS = [
  "C",
  "C#",
  "Db",
  "D",
  "D#",
  "Eb",
  "E",
  "F",
  "F#",
  "Gb",
  "G",
  "G#",
  "Ab",
  "A",
  "A#",
  "Bb",
  "B",
] as const;

export const ALL_MODES: readonly {
  id: MelodyMode;
  label: string;
  shortLabel: string;
  intervals: readonly number[];
}[] = [
  { id: "major", label: "Major (Ionian)", shortLabel: "Maj", intervals: [0, 2, 4, 5, 7, 9, 11] },
  { id: "minor", label: "Natural Minor (Aeolian)", shortLabel: "Min", intervals: [0, 2, 3, 5, 7, 8, 10] },
  { id: "dorian", label: "Dorian", shortLabel: "Dor", intervals: [0, 2, 3, 5, 7, 9, 10] },
  { id: "mixolydian", label: "Mixolydian", shortLabel: "Mix", intervals: [0, 2, 4, 5, 7, 9, 10] },
  { id: "harmonic-minor", label: "Harmonic Minor", shortLabel: "HMin", intervals: [0, 2, 3, 5, 7, 8, 11] },
  { id: "lydian", label: "Lydian", shortLabel: "Lyd", intervals: [0, 2, 4, 6, 7, 9, 11] },
  { id: "phrygian", label: "Phrygian", shortLabel: "Phr", intervals: [0, 1, 3, 5, 7, 8, 10] },
] as const;

export interface ScaleDegreeInfo {
  readonly semitoneOffset: number; // 0..11 relative to tonic
  readonly degree: string; // e.g. "1", "♭2", "2", "♭3", "3", "4", "♯4", "5", "♭6", "6", "♭7", "7"
  readonly diatonic: boolean;
  readonly color: string; // Hooktheory-inspired vivid hex color for this degree
  readonly laneTint: string; // Subtle rgba tint for the piano-roll lane row
  readonly feelShort: string; // e.g. "Stable Home", "Active Pull", "Leading Tension"
  readonly feelDetail: string; // Rich 1-2 sentence songwriting explanation of how this note feels in the key
  readonly inKeyStability: "home" | "stable" | "color" | "unstable" | "chromatic";
  readonly inKeyTension: number; // 0..100 (0 = complete rest on 1, 95 = leading tone / b2)
  readonly resolvesTo: readonly string[]; // e.g. ["3"] for 4 in major, ["1"] for 7, ["5"] for b6
}

const SHARP_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"] as const;
const FLAT_NAMES = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"] as const;

const DEGREE_LABELS = [
  "1",
  "♭2",
  "2",
  "♭3",
  "3",
  "4",
  "♯4",
  "5",
  "♭6",
  "6",
  "♭7",
  "7",
] as const;

const MODE_INTERVAL_MAP: Readonly<Record<MelodyMode, readonly number[]>> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  "harmonic-minor": [0, 2, 3, 5, 7, 8, 11],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
};

function isMinorFamily(mode: MelodyMode): boolean {
  return mode === "minor" || mode === "dorian" || mode === "phrygian" || mode === "harmonic-minor";
}

function mod12(n: number): number {
  return ((Math.trunc(n) % 12) + 12) % 12;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

interface DegreeFeelSpec {
  readonly feelShort: string;
  readonly feelDetail: string;
  readonly inKeyStability: ScaleDegreeInfo["inKeyStability"];
  readonly inKeyTension: number;
  readonly resolvesTo: readonly string[];
}

// Hooktheory-inspired color palettes:
// Major family: 1 coral-red, 2 amber-orange, 3 golden yellow, 4 emerald, 5 sky blue, 6 purple, 7 magenta-pink.
// Minor family: 1 rich purple, 2 magenta-rose, b3 coral-red, 4 amber-orange, 5 golden yellow, b6 emerald, b7 sky blue.
function getDegreeColor(offset: number, mode: MelodyMode, diatonic: boolean): string {
  if (!isMinorFamily(mode)) {
    switch (offset) {
      case 0: return "#e05252"; // 1 - warm coral-red tonic
      case 1: return "#b86274"; // b2 - muted crimson-rose chromatic
      case 2: return "#e89038"; // 2 - amber-orange
      case 3: return "#c9795b"; // b3 - muted terracotta chromatic
      case 4: return "#e5c138"; // 3 - golden yellow
      case 5: return diatonic ? "#4cb963" : "#558f6a"; // 4 - emerald green (muted if chromatic in Lydian)
      case 6: return diatonic ? "#2ec4a6" : "#4b948e"; // #4 - vivid Lydian teal (muted chromatic in Major/Mixolydian)
      case 7: return "#3fa7d6"; // 5 - sky blue
      case 8: return "#7d6bb8"; // b6 - muted indigo-violet chromatic
      case 9: return "#9b5de5"; // 6 - rich purple
      case 10: return diatonic ? "#d966ad" : "#a86699"; // b7 - vivid orchid in Mixolydian, muted chromatic elsewhere
      case 11: return diatonic ? "#e0589c" : "#b0608a"; // 7 - magenta-pink (muted if chromatic in Mixolydian)
      default: return "#8a8f98";
    }
  }

  switch (offset) {
    case 0: return "#9b5de5"; // 1 - rich purple tonic
    case 1: return diatonic ? "#b856b8" : "#8c5b94"; // b2 - vivid Phrygian violet-magenta, muted chromatic elsewhere
    case 2: return diatonic ? "#c8589c" : "#965880"; // 2 - magenta-rose (muted if chromatic in Phrygian)
    case 3: return "#e05252"; // b3 - warm coral-red
    case 4: return "#c96e5c"; // 3 - muted coral-amber chromatic
    case 5: return "#e89038"; // 4 - amber-orange
    case 6: return "#bf934e"; // #4 - muted ochre-gold chromatic (blue note)
    case 7: return "#e5c138"; // 5 - golden yellow
    case 8: return diatonic ? "#4cb963" : "#568c67"; // b6 - emerald green (muted if chromatic in Dorian)
    case 9: return diatonic ? "#32c28e" : "#4c917d"; // 6 - vivid Dorian jade, muted chromatic elsewhere
    case 10: return diatonic ? "#3fa7d6" : "#4f84a3"; // b7 - sky blue (muted if chromatic in Harmonic Minor)
    case 11: return diatonic ? "#6d7ee6" : "#6c6da6"; // 7 - vivid Harmonic Minor periwinkle, muted chromatic elsewhere
    default: return "#8a8f98";
  }
}

const MODE_FEEL_SPECS: Readonly<Record<MelodyMode, readonly DegreeFeelSpec[]>> = {
  major: [
    {
      feelShort: "Stable Home",
      feelDetail: "Complete rest and tonic resolution. Phrases feel fully grounded and finished when they land here.",
      inKeyStability: "home",
      inKeyTension: 0,
      resolvesTo: [],
    },
    {
      feelShort: "Dark Friction",
      feelDetail: "Sharp chromatic bite with intense downward pull into 1. Adds dramatic Phrygian or Neapolitan tension, stabilizing over a borrowed ♭II or tritone-sub dominant.",
      inKeyStability: "chromatic",
      inKeyTension: 92,
      resolvesTo: ["1"],
    },
    {
      feelShort: "Gentle Motion",
      feelDetail: "Warm forward lift that keeps a melody moving without feeling harsh. Naturally wants to step down to 1 or climb up to 3.",
      inKeyStability: "color",
      inKeyTension: 40,
      resolvesTo: ["1", "3"],
    },
    {
      feelShort: "Bluesy Grit",
      feelDetail: "Soulful minor-third inflection that rubs expressively against major harmony. Loves to bend upward into 3 or fall back toward 2 and 1.",
      inKeyStability: "chromatic",
      inKeyTension: 70,
      resolvesTo: ["3", "2"],
    },
    {
      feelShort: "Bright Warmth",
      feelDetail: "Defines the major mood with sweet, open clarity. Stable and lyrical—ideal for memorable chorus hooks and warm resolutions.",
      inKeyStability: "stable",
      inKeyTension: 15,
      resolvesTo: ["1"],
    },
    {
      feelShort: "Active Pull",
      feelDetail: "Normally unstable in a major key, pulling strongly downward by half-step to 3. It stabilizes warmly whenever the harmony moves to the IV or ii chord.",
      inKeyStability: "unstable",
      inKeyTension: 75,
      resolvesTo: ["3"],
    },
    {
      feelShort: "Lydian Spark",
      feelDetail: "Dreamy, floating brightness or tense tritone edge pulling upward into 5. Stabilizes over a secondary dominant II chord or Lydian shimmer.",
      inKeyStability: "chromatic",
      inKeyTension: 85,
      resolvesTo: ["5"],
    },
    {
      feelShort: "Open Anchor",
      feelDetail: "Strong, soaring stability second only to 1. Great for holding emotional space mid-phrase before eventually returning home.",
      inKeyStability: "stable",
      inKeyTension: 10,
      resolvesTo: ["1"],
    },
    {
      feelShort: "Borrowed Ache",
      feelDetail: "Dramatic, cinematic minor-borrow color with urgent half-step pull down to 5. Stabilizes richly over a borrowed iv or ♭VI chord.",
      inKeyStability: "chromatic",
      inKeyTension: 80,
      resolvesTo: ["5"],
    },
    {
      feelShort: "Bittersweet Lift",
      feelDetail: "Warm, nostalgic emotional color that floats above the tonic triad. Leans gently downward toward 5 and shines over vi or IV chords.",
      inKeyStability: "color",
      inKeyTension: 35,
      resolvesTo: ["5"],
    },
    {
      feelShort: "Rock / Soul Lift",
      feelDetail: "Mixolydian rebellious grit that softens major's sweetness into an anthemic groove. Stabilizes naturally over a borrowed ♭VII or dominant I7 chord.",
      inKeyStability: "chromatic",
      inKeyTension: 65,
      resolvesTo: ["6", "1"],
    },
    {
      feelShort: "Leading Tension",
      feelDetail: "Sharp half-step gravity pulling irresistibly upward into 1. Creates the strongest sense of anticipation at the end of a phrase or over a V chord.",
      inKeyStability: "unstable",
      inKeyTension: 95,
      resolvesTo: ["1"],
    },
  ],

  minor: [
    {
      feelShort: "Moody Home",
      feelDetail: "Grounded, introspective tonic center of the minor key. Melodies settle here with dark finality and emotional weight.",
      inKeyStability: "home",
      inKeyTension: 0,
      resolvesTo: [],
    },
    {
      feelShort: "Phrygian Bite",
      feelDetail: "Ominous chromatic half-step above home with fierce downward pull into 1. Brings cinematic suspense or flamenco intensity over a borrowed ♭II.",
      inKeyStability: "chromatic",
      inKeyTension: 92,
      resolvesTo: ["1"],
    },
    {
      feelShort: "Restless Step",
      feelDetail: "Tender, questioning motion that leans half-step up into ♭3 or steps back down to 1. Creates haunting tension over a i chord and resolves smoothly over ii° or v.",
      inKeyStability: "color",
      inKeyTension: 52,
      resolvesTo: ["♭3", "1"],
    },
    {
      feelShort: "Minor Heart",
      feelDetail: "Defines the melancholic, soulful character of the key. Stable and deeply expressive, serving as a lyrical resting point alongside 1 and 5.",
      inKeyStability: "stable",
      inKeyTension: 15,
      resolvesTo: ["1"],
    },
    {
      feelShort: "Picardy Flash",
      feelDetail: "Unexpected major-third ray of light breaking through minor darkness. Pulls smoothly upward into 4 (especially over I7 heading to iv) or shines as a triumphant Picardy ending.",
      inKeyStability: "chromatic",
      inKeyTension: 72,
      resolvesTo: ["4", "♭3"],
    },
    {
      feelShort: "Yearning Pull",
      feelDetail: "Plaintive, open suspension that wants to fall into ♭3 or climb toward 5. Stabilizes naturally over iv or ♭VII chords.",
      inKeyStability: "color",
      inKeyTension: 48,
      resolvesTo: ["♭3", "5"],
    },
    {
      feelShort: "Blues Edge",
      feelDetail: "Gritty chromatic tritone blue note that adds raw vocal swagger between 4 and 5. Wants to slide up into 5 or slip back down to 4.",
      inKeyStability: "chromatic",
      inKeyTension: 84,
      resolvesTo: ["5", "4"],
    },
    {
      feelShort: "Dark Anchor",
      feelDetail: "Strong, resonant pillar second only to 1. Anchors dramatic vocal leaps and gives minor melodies wide, brooding stability.",
      inKeyStability: "stable",
      inKeyTension: 12,
      resolvesTo: ["1"],
    },
    {
      feelShort: "Tragic Ache",
      feelDetail: "Poignant half-step gravity pulling heavily downward into 5. Gives natural minor its signature heartbreak, stabilizing richly over ♭VI or iv.",
      inKeyStability: "unstable",
      inKeyTension: 78,
      resolvesTo: ["5"],
    },
    {
      feelShort: "Dorian Glimmer",
      feelDetail: "Cool, bittersweet raised 6th borrowed from Dorian. Lifts the mood out of pure gloom and stabilizes over a bright borrowed IV chord.",
      inKeyStability: "chromatic",
      inKeyTension: 62,
      resolvesTo: ["♭7", "5"],
    },
    {
      feelShort: "Anthemic Lift",
      feelDetail: "Warm, whole-step subtonic that feels defiant and modern rather than classical. Glides smoothly upward into 1 or settles over ♭VII and ♭III.",
      inKeyStability: "color",
      inKeyTension: 45,
      resolvesTo: ["1", "♭6"],
    },
    {
      feelShort: "Harmonic Pull",
      feelDetail: "Razor-sharp chromatic leading tone borrowed from harmonic minor. Pulls urgently by half-step into 1 and electrifies a major V or V7 turnaround.",
      inKeyStability: "chromatic",
      inKeyTension: 95,
      resolvesTo: ["1"],
    },
  ],

  dorian: [
    {
      feelShort: "Groove Home",
      feelDetail: "Cool, centered minor tonic with forward momentum. Feels grounded yet sleek, ready for rhythmic R&B, funk, or folk-rock phrasing.",
      inKeyStability: "home",
      inKeyTension: 0,
      resolvesTo: [],
    },
    {
      feelShort: "Shadow Friction",
      feelDetail: "Dark chromatic half-step crunch pulling straight down into 1. Breaks Dorian's smooth sheen with sudden Phrygian tension.",
      inKeyStability: "chromatic",
      inKeyTension: 92,
      resolvesTo: ["1"],
    },
    {
      feelShort: "Smooth Motion",
      feelDetail: "Airy, floating step that leans gently into ♭3 or back to 1. Adds jazzy sophistication over i9 or ii chords.",
      inKeyStability: "color",
      inKeyTension: 42,
      resolvesTo: ["♭3", "1"],
    },
    {
      feelShort: "Cool Minor Core",
      feelDetail: "Gives Dorian its soulful minor backbone without heavy gloom. Stable, warm, and effortless to linger on.",
      inKeyStability: "stable",
      inKeyTension: 15,
      resolvesTo: ["1"],
    },
    {
      feelShort: "Major Crossover",
      feelDetail: "Bluesy chromatic major third that flashes brightness against the minor groove. Pulls upward into 4 or snaps back to ♭3.",
      inKeyStability: "chromatic",
      inKeyTension: 72,
      resolvesTo: ["4", "♭3"],
    },
    {
      feelShort: "Suspended Lift",
      feelDetail: "Open, conversational tension that balances between ♭3 and 5. Stabilizes naturally over the signature major IV chord or ii.",
      inKeyStability: "color",
      inKeyTension: 44,
      resolvesTo: ["♭3", "5"],
    },
    {
      feelShort: "Funky Blue Note",
      feelDetail: "Expressive chromatic tritone passing tone between 4 and 5. Classic for guitar bends and vocal runs sliding into 5.",
      inKeyStability: "chromatic",
      inKeyTension: 82,
      resolvesTo: ["5", "4"],
    },
    {
      feelShort: "Steady Anchor",
      feelDetail: "Clear, resonant stability that frames the upper half of the Dorian scale. Bridges the minor bottom half with the bright raised 6th above.",
      inKeyStability: "stable",
      inKeyTension: 12,
      resolvesTo: ["1"],
    },
    {
      feelShort: "Aeolian Shadow",
      feelDetail: "Darker chromatic ♭6 borrowed from natural minor. Pulls strongly down to 5 whenever you want a sudden drop into classic melancholy.",
      inKeyStability: "chromatic",
      inKeyTension: 78,
      resolvesTo: ["5"],
    },
    {
      feelShort: "Dorian Glow",
      feelDetail: "The signature raised 6th that gives Dorian its bittersweet, hopeful magic. Shimmers over the major IV or i6 chord and leans smoothly toward ♭7 or 5.",
      inKeyStability: "color",
      inKeyTension: 55,
      resolvesTo: ["♭7", "5"],
    },
    {
      feelShort: "Soulful Drift",
      feelDetail: "Relaxed whole-step lead-in to home that keeps grooves hypnotic and unhurried. Stabilizes effortlessly over ♭VII or im7.",
      inKeyStability: "color",
      inKeyTension: 40,
      resolvesTo: ["1", "6"],
    },
    {
      feelShort: "Sharp Leading Pull",
      feelDetail: "Chromatic leading tone with urgent half-step pull up into 1. Tightens Dorian's laid-back loop into a decisive cadence over a borrowed V.",
      inKeyStability: "chromatic",
      inKeyTension: 94,
      resolvesTo: ["1"],
    },
  ],

  mixolydian: [
    {
      feelShort: "Driving Home",
      feelDetail: "Confident, sunlit tonic with an earthy rock and soul foundation. Phrases land here with bold, swaggering resolution.",
      inKeyStability: "home",
      inKeyTension: 0,
      resolvesTo: [],
    },
    {
      feelShort: "Spicy Bite",
      feelDetail: "Sharp chromatic half-step rub pulling straight down to 1. Useful for funk/fusion turnarounds or sudden dramatic tension.",
      inKeyStability: "chromatic",
      inKeyTension: 92,
      resolvesTo: ["1"],
    },
    {
      feelShort: "Forward Stride",
      feelDetail: "Bright, upbeat step that propels a melody between 1 and 3. Adds open, jangly energy over I or v chords.",
      inKeyStability: "color",
      inKeyTension: 38,
      resolvesTo: ["1", "3"],
    },
    {
      feelShort: "Blues Bend",
      feelDetail: "Classic rock and blues inflection that clashes deliciously against the major 3rd. Wants to scoop upward into 3 or drop back to 1.",
      inKeyStability: "chromatic",
      inKeyTension: 68,
      resolvesTo: ["3", "1"],
    },
    {
      feelShort: "Sunlit Warmth",
      feelDetail: "Bright major third that keeps Mixolydian celebratory and assertive. Stable and punchy—pairs with ♭7 to create the signature dominant-7th bite.",
      inKeyStability: "stable",
      inKeyTension: 16,
      resolvesTo: ["1"],
    },
    {
      feelShort: "Active Pull",
      feelDetail: "Strong downward half-step gravity into 3 over the tonic chord. Opens up into warm stability whenever the progression hits IV or ♭VII.",
      inKeyStability: "unstable",
      inKeyTension: 74,
      resolvesTo: ["3"],
    },
    {
      feelShort: "Bright Edge",
      feelDetail: "Chromatic tritone spark pulling upward into 5. Works as either a gritty blues passing tone or a fleeting Lydian lift.",
      inKeyStability: "chromatic",
      inKeyTension: 84,
      resolvesTo: ["5"],
    },
    {
      feelShort: "Open Anchor",
      feelDetail: "Wide, ringing stability that powers anthemic riffs and chorus sustain. Second only to 1 in grounded strength.",
      inKeyStability: "stable",
      inKeyTension: 10,
      resolvesTo: ["1"],
    },
    {
      feelShort: "Minor Borrow Ache",
      feelDetail: "Dark chromatic ♭6 pulling downward by half-step into 5. Injects sudden bittersweet drama over a borrowed iv chord.",
      inKeyStability: "chromatic",
      inKeyTension: 80,
      resolvesTo: ["5"],
    },
    {
      feelShort: "Warm Lift",
      feelDetail: "Heartfelt, sunlit color sitting gently above 5. Connects smoothly to ♭7 for soulful melodies and stabilizes over IV or vi.",
      inKeyStability: "color",
      inKeyTension: 34,
      resolvesTo: ["5", "♭7"],
    },
    {
      feelShort: "Anthemic Rock Grit",
      feelDetail: "The signature flat-7th that defines Mixolydian's rebellious, hypnotic vibe. Stabilizes over ♭VII, v, or a dominant I7 and leans warmly toward 1 or 6.",
      inKeyStability: "color",
      inKeyTension: 52,
      resolvesTo: ["1", "6"],
    },
    {
      feelShort: "Major Leading Pull",
      feelDetail: "Chromatic raised 7th borrowed from standard major. Pulls sharply upward by half-step into 1 when you want a bright, classical-style cadence.",
      inKeyStability: "chromatic",
      inKeyTension: 94,
      resolvesTo: ["1"],
    },
  ],

  "harmonic-minor": [
    {
      feelShort: "Dramatic Home",
      feelDetail: "Intense, magnetic minor tonic that pulls the entire scale into its orbit. Landing here releases the mode's high-stakes theatrical tension.",
      inKeyStability: "home",
      inKeyTension: 0,
      resolvesTo: [],
    },
    {
      feelShort: "Dark Tension",
      feelDetail: "Chromatic Phrygian crunch pulling sharply down into 1. Intensifies the mode's already shadowy mood over a borrowed ♭II.",
      inKeyStability: "chromatic",
      inKeyTension: 92,
      resolvesTo: ["1"],
    },
    {
      feelShort: "Tense Step",
      feelDetail: "Pleading, angular motion caught between 1 and ♭3. Stabilizes over V7(♭9) or ii° and leans tightly into ♭3 or 1.",
      inKeyStability: "color",
      inKeyTension: 56,
      resolvesTo: ["♭3", "1"],
    },
    {
      feelShort: "Velvet Minor Core",
      feelDetail: "Rich, dark minor third that anchors the key's melancholic identity. Stable and lyrical, offering calm contrast to the fierce leading tone.",
      inKeyStability: "stable",
      inKeyTension: 16,
      resolvesTo: ["1"],
    },
    {
      feelShort: "Bright Intrusion",
      feelDetail: "Chromatic major third that briefly breaks the dark veil. Pulls upward into 4 or resolves back down to ♭3.",
      inKeyStability: "chromatic",
      inKeyTension: 74,
      resolvesTo: ["4", "♭3"],
    },
    {
      feelShort: "Pleading Pull",
      feelDetail: "Expressive, yearning tone that pulls down into ♭3 or lifts toward 5. Stabilizes naturally over iv or vii°7.",
      inKeyStability: "color",
      inKeyTension: 50,
      resolvesTo: ["♭3", "5"],
    },
    {
      feelShort: "Tritone Sting",
      feelDetail: "Chromatic passing tension between 4 and 5. Adds razor-sharp neoclassical or metal urgency on the way to 5.",
      inKeyStability: "chromatic",
      inKeyTension: 86,
      resolvesTo: ["5", "4"],
    },
    {
      feelShort: "Commanding Anchor",
      feelDetail: "Powerful, resonant fifth that grounds both the tonic i and the fiery major V chord. Holds dramatic weight before resolving to 1.",
      inKeyStability: "stable",
      inKeyTension: 12,
      resolvesTo: ["1"],
    },
    {
      feelShort: "Exotic Ache",
      feelDetail: "Piercing half-step pull down to 5—and an unmistakable augmented-second leap up to 7. Defines harmonic minor's dramatic, cinematic flavor, stabilizing over ♭VI or iv.",
      inKeyStability: "unstable",
      inKeyTension: 82,
      resolvesTo: ["5", "7"],
    },
    {
      feelShort: "Melodic Smoothness",
      feelDetail: "Chromatic raised 6th borrowed from melodic minor to bridge the augmented-2nd gap smoothly on ascending lines into 7.",
      inKeyStability: "chromatic",
      inKeyTension: 64,
      resolvesTo: ["7", "5"],
    },
    {
      feelShort: "Aeolian Release",
      feelDetail: "Chromatic flat-7th borrowed from natural minor. Softens harmonic minor's sharp edge for descending pop or rock phrases.",
      inKeyStability: "chromatic",
      inKeyTension: 54,
      resolvesTo: ["♭6", "1"],
    },
    {
      feelShort: "Razor Leading Tone",
      feelDetail: "The signature raised 7th that gives harmonic minor its magnetic pull. Clings a half-step below 1 with maximum urgency, shining over V7 and vii°7.",
      inKeyStability: "unstable",
      inKeyTension: 95,
      resolvesTo: ["1"],
    },
  ],

  lydian: [
    {
      feelShort: "Radiant Home",
      feelDetail: "Luminous, expansive tonic center. Feels weightless and wide-open rather than heavy, anchoring dreamy film-score and indie melodies.",
      inKeyStability: "home",
      inKeyTension: 0,
      resolvesTo: [],
    },
    {
      feelShort: "Jarring Shadow",
      feelDetail: "Chromatic half-step darkness pulling straight down into 1. Cuts sharply through Lydian's sunlit atmosphere.",
      inKeyStability: "chromatic",
      inKeyTension: 93,
      resolvesTo: ["1"],
    },
    {
      feelShort: "Airy Glide",
      feelDetail: "Lifted, optimistic step that floats smoothly between 1 and 3. Stabilizes warmly over the signature major II chord.",
      inKeyStability: "color",
      inKeyTension: 36,
      resolvesTo: ["1", "3"],
    },
    {
      feelShort: "Bittersweet Rub",
      feelDetail: "Chromatic minor-third inflection that adds a sudden bluesy or bittersweet shadow before resolving up into 3.",
      inKeyStability: "chromatic",
      inKeyTension: 72,
      resolvesTo: ["3", "2"],
    },
    {
      feelShort: "Golden Warmth",
      feelDetail: "Pure, glowing major third that establishes Lydian's uplifting character. Stable and resonant, pairing with ♯4 for shimmering wonder.",
      inKeyStability: "stable",
      inKeyTension: 14,
      resolvesTo: ["1"],
    },
    {
      feelShort: "Grounded Major Pull",
      feelDetail: "Chromatic natural 4th borrowed from standard major. Pulls Lydian back down to earth with familiar half-step gravity into 3.",
      inKeyStability: "chromatic",
      inKeyTension: 76,
      resolvesTo: ["3"],
    },
    {
      feelShort: "Floating Wonder",
      feelDetail: "The signature raised 4th that gives Lydian its magical, weightless lift. Pulls gently upward by half-step into 5 and shimmers stably over II or Imaj7♯11.",
      inKeyStability: "color",
      inKeyTension: 62,
      resolvesTo: ["5"],
    },
    {
      feelShort: "Soaring Anchor",
      feelDetail: "Crystal-clear fifth that catches the upward gravity of ♯4. Gives melodies a triumphant, wide-screen sense of elevation.",
      inKeyStability: "stable",
      inKeyTension: 10,
      resolvesTo: ["1"],
    },
    {
      feelShort: "Cinematic Ache",
      feelDetail: "Chromatic minor-borrow ♭6 pulling downward by half-step into 5. Adds sudden nostalgic heartbreak over a borrowed iv.",
      inKeyStability: "chromatic",
      inKeyTension: 82,
      resolvesTo: ["5"],
    },
    {
      feelShort: "Dreamy Lift",
      feelDetail: "Sweet, nostalgic color sitting high above 5. Stabilizes gracefully over II, vi, or Imaj13 chords and leans gently toward 5.",
      inKeyStability: "color",
      inKeyTension: 32,
      resolvesTo: ["5"],
    },
    {
      feelShort: "Mixolydian Grit",
      feelDetail: "Chromatic flat-7th that trades Lydian's ethereal sparkle for earthy rock swagger. Pulls toward 6 or 1 over a borrowed ♭VII.",
      inKeyStability: "chromatic",
      inKeyTension: 68,
      resolvesTo: ["6", "1"],
    },
    {
      feelShort: "Shimmering Pull",
      feelDetail: "Bright half-step leading tone pulling upward into 1. Feels airy and glowing over Imaj7 or V rather than harsh.",
      inKeyStability: "unstable",
      inKeyTension: 90,
      resolvesTo: ["1"],
    },
  ],

  phrygian: [
    {
      feelShort: "Dark Home",
      feelDetail: "Brooding, hypnotic tonic that acts like a gravitational well for the entire mode. Landing here releases the fierce half-step pressure of ♭2.",
      inKeyStability: "home",
      inKeyTension: 0,
      resolvesTo: [],
    },
    {
      feelShort: "Flamenco Edge",
      feelDetail: "The signature flat-2nd that gives Phrygian its unmistakable dark, exotic gravity. Pulls relentlessly downward by half-step into 1 and stabilizes richly over the major ♭II chord.",
      inKeyStability: "unstable",
      inKeyTension: 95,
      resolvesTo: ["1"],
    },
    {
      feelShort: "Aeolian Softener",
      feelDetail: "Chromatic natural 2nd borrowed from natural minor. Briefly smooths out Phrygian's sharp edge on the way to ♭3 or 1.",
      inKeyStability: "chromatic",
      inKeyTension: 60,
      resolvesTo: ["♭3", "1"],
    },
    {
      feelShort: "Shadow Minor Core",
      feelDetail: "Deep, tense minor third that grounds the dark harmony. Stable and vocal, framing the ominous space above ♭2.",
      inKeyStability: "stable",
      inKeyTension: 18,
      resolvesTo: ["1"],
    },
    {
      feelShort: "Phrygian Dominant Fire",
      feelDetail: "Chromatic major third that transforms the sound into fiery Phrygian Dominant. Creates an electric augmented-2nd leap from ♭2 and pulls brightly into 4.",
      inKeyStability: "chromatic",
      inKeyTension: 76,
      resolvesTo: ["4", "♭2"],
    },
    {
      feelShort: "Stalking Lift",
      feelDetail: "Open, suspenseful suspension that balances between ♭3 and 5. Stabilizes naturally over iv or ♭II chords.",
      inKeyStability: "color",
      inKeyTension: 46,
      resolvesTo: ["♭3", "5"],
    },
    {
      feelShort: "Dissonant Grind",
      feelDetail: "Chromatic tritone crunch between 4 and 5. Adds heavy metal or thriller-score tension before resolving into 5 or 4.",
      inKeyStability: "chromatic",
      inKeyTension: 88,
      resolvesTo: ["5", "4"],
    },
    {
      feelShort: "Iron Anchor",
      feelDetail: "Stark, powerful fifth that anchors pedal-tone riffs and dramatic melodies. Provides solid stability opposite the unstable ♭2 and ♭6.",
      inKeyStability: "stable",
      inKeyTension: 12,
      resolvesTo: ["1"],
    },
    {
      feelShort: "Haunting Ache",
      feelDetail: "Dark half-step gravity pulling heavily downward into 5, mirroring how ♭2 pulls into 1. Stabilizes vividly over ♭VI or ♭II.",
      inKeyStability: "unstable",
      inKeyTension: 80,
      resolvesTo: ["5"],
    },
    {
      feelShort: "Dorian Flash",
      feelDetail: "Chromatic raised 6th that briefly opens a cool, bright window in Phrygian's dark atmosphere before moving to ♭7 or 5.",
      inKeyStability: "chromatic",
      inKeyTension: 66,
      resolvesTo: ["♭7", "5"],
    },
    {
      feelShort: "Brooding Drift",
      feelDetail: "Low, moody subtonic that steps upward into 1 without softening the dark mood. Stabilizes over ♭vii or ♭III.",
      inKeyStability: "color",
      inKeyTension: 48,
      resolvesTo: ["1", "♭6"],
    },
    {
      feelShort: "Sharp Leading Bite",
      feelDetail: "Chromatic leading tone pulling tightly upward by half-step into 1. Surrounds the tonic from both sides when paired with ♭2.",
      inKeyStability: "chromatic",
      inKeyTension: 94,
      resolvesTo: ["1"],
    },
  ],
};

function buildModeTable(mode: MelodyMode): readonly ScaleDegreeInfo[] {
  const diatonicSet = new Set(MODE_INTERVAL_MAP[mode]);
  const specs = MODE_FEEL_SPECS[mode];
  return specs.map((spec, offset) => {
    const diatonic = diatonicSet.has(offset);
    const color = getDegreeColor(offset, mode, diatonic);
    const tintAlpha = offset === 0 ? 0.18 : diatonic ? 0.13 : 0.055;
    return {
      semitoneOffset: offset,
      degree: DEGREE_LABELS[offset],
      diatonic,
      color,
      laneTint: hexToRgba(color, tintAlpha),
      feelShort: spec.feelShort,
      feelDetail: spec.feelDetail,
      inKeyStability: spec.inKeyStability,
      inKeyTension: spec.inKeyTension,
      resolvesTo: spec.resolvesTo,
    };
  });
}

const MODE_DEGREE_TABLES: Readonly<Record<MelodyMode, readonly ScaleDegreeInfo[]>> = {
  major: buildModeTable("major"),
  minor: buildModeTable("minor"),
  dorian: buildModeTable("dorian"),
  mixolydian: buildModeTable("mixolydian"),
  "harmonic-minor": buildModeTable("harmonic-minor"),
  lydian: buildModeTable("lydian"),
  phrygian: buildModeTable("phrygian"),
};

/** Returns the diatonic semitone intervals (0..11) for the given mode. */
export function getScaleIntervals(mode: MelodyMode): readonly number[] {
  return MODE_INTERVAL_MAP[mode];
}

/** Returns complete scale-degree color, feel, stability, and resolution info for a 0..11 offset. */
export function getDegreeInfoForOffset(semitoneOffset: number, mode: MelodyMode): ScaleDegreeInfo {
  return MODE_DEGREE_TABLES[mode][mod12(semitoneOffset)];
}

/** Spells a MIDI pitch in the given key and mode (e.g. MIDI 63 in C minor -> { noteName: "Eb", octave: 4, full: "Eb4" }). */
export function spellPitchInKey(
  midiPitch: number,
  key: string,
  mode: MelodyMode,
): { noteName: string; octave: number; full: string } {
  const midi = Math.trunc(midiPitch);
  const pc = mod12(midi);
  const offset = mod12(midi - pitchClass(key));
  // The accidental describes a scale degree, so ♭6 in C must read Ab, not G#.
  const letter = [0, 1, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6][offset];
  let noteName: string;
  try {
    noteName = spellInterval(key, letter, offset);
  } catch {
    // Very remote keys can require triple accidentals.
    const flats = keyPrefersFlats(key, isMinorFamily(mode) ? "minor" : "major");
    noteName = (flats ? FLAT_NAMES : SHARP_NAMES)[pc];
  }
  // Written octaves change at C, even for Cb or B#.
  const accidental = (noteName.length - 1) * (noteName.includes("#") ? 1 : -1);
  const octave = Math.floor((midi - accidental) / 12) - 1;
  return { noteName, octave, full: `${noteName}${octave}` };
}

/** Returns scale-degree feel info plus key-aware pitch spelling for a specific MIDI note. */
export function getDegreeInfoForPitch(
  midiPitch: number,
  key: string,
  mode: MelodyMode,
): ScaleDegreeInfo & { noteName: string; octave: number; pitchNameWithOctave: string } {
  const tonicPc = pitchClass(key);
  const offset = mod12(midiPitch - tonicPc);
  const info = getDegreeInfoForOffset(offset, mode);
  const spelled = spellPitchInKey(midiPitch, key, mode);
  return {
    ...info,
    noteName: spelled.noteName,
    octave: spelled.octave,
    pitchNameWithOctave: spelled.full,
  };
}

/**
 * Builds piano-roll pitch rows ordered HIGH to LOW between `lowMidi` and `highMidi` (inclusive).
 * When `includeChromatic` is false, only diatonic pitches for the active key & mode are returned.
 */
export function buildPitchRows(
  key: string,
  mode: MelodyMode,
  lowMidi: number,
  highMidi: number,
  includeChromatic: boolean,
): Array<ScaleDegreeInfo & { midi: number; noteName: string; octave: number; full: string }> {
  const lo = Math.trunc(Math.min(lowMidi, highMidi));
  const hi = Math.trunc(Math.max(lowMidi, highMidi));
  const tonicPc = pitchClass(key);
  const rows: Array<ScaleDegreeInfo & { midi: number; noteName: string; octave: number; full: string }> = [];

  for (let midi = hi; midi >= lo; midi--) {
    const info = getDegreeInfoForOffset(midi - tonicPc, mode);
    if (!includeChromatic && !info.diatonic) continue;
    const spelled = spellPitchInKey(midi, key, mode);
    rows.push({
      ...info,
      midi,
      noteName: spelled.noteName,
      octave: spelled.octave,
      full: spelled.full,
    });
  }

  return rows;
}
