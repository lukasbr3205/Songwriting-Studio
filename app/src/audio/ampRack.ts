import { modulationPedals } from "./pedals.ts";
// Pro Amp, Compressor, EQ & Studio FX DSP Engine.
// Pure Web Audio API signal-processing chains with zero DOM dependencies.
// 100% backward-compatible extension of `Effects` from `../storage/project.ts`.

import type { Effects } from "../storage/project.ts";

export type AmpModel =
  | "off"
  | "clean-twin"
  | "tweed-crunch"
  | "brit-stack"
  | "acoustic-preamp"
  | "bass-svt"
  | "vox-chime"
  | "recto-modern"
  | "dumble-smooth"
  | "jazz-chorus";

export type CabModel =
  | "auto"
  | "1x12-open"
  | "2x12-open"
  | "4x12-closed"
  | "4x12-v30"
  | "1x15-vintage"
  | "8x10-sealed"
  | "direct-ir";

export interface CabModelSpec {
  readonly id: CabModel;
  readonly label: string;
  readonly shortLabel: string;
  readonly description: string;
  readonly cabLpfHz: number;
  readonly cabLpfQ: number;
  readonly cabMidHz: number;
  readonly cabMidQ: number;
  readonly cabMidGain: number;
  readonly cabLowHz?: number;
  readonly cabLowQ?: number;
  readonly cabLowGain?: number;
  readonly fizzNotchHz?: number;
}

export const CAB_MODELS: readonly CabModelSpec[] = [
  { id: "auto", label: "Matched Cab (Auto)", shortLabel: "Auto", description: "Uses the amp's matched speaker cabinet.", cabLpfHz: 20000, cabLpfQ: Math.SQRT1_2, cabMidHz: 1000, cabMidQ: 1, cabMidGain: 0 },
  { id: "1x12-open", label: "1x12 Open-Back Alnico", shortLabel: "1x12 Open", description: "Woody vintage 1x12 open-back combo cabinet with warm midrange focus.", cabLpfHz: 4600, cabLpfQ: 1.25, cabMidHz: 1150, cabMidQ: 1.15, cabMidGain: 2.2, cabLowHz: 145, cabLowQ: 1.1, cabLowGain: 1.0, fizzNotchHz: 5600 },
  { id: "2x12-open", label: "2x12 Open-Back Chime", shortLabel: "2x12 Open", description: "Spacious 2x12 twin/AC30 cabinet with sparkling upper-mid presence.", cabLpfHz: 5600, cabLpfQ: 1.15, cabMidHz: 2300, cabMidQ: 1.2, cabMidGain: 1.8, cabLowHz: 120, cabLowQ: 1.0, cabLowGain: 0.8, fizzNotchHz: 6500 },
  { id: "4x12-closed", label: "4x12 Closed Greenback", shortLabel: "4x12 Brit", description: "Classic British 4x12 closed-back cabinet with woody midrange punch.", cabLpfHz: 4000, cabLpfQ: 1.45, cabMidHz: 2100, cabMidQ: 1.3, cabMidGain: 2.6, cabLowHz: 135, cabLowQ: 1.3, cabLowGain: 2.0, fizzNotchHz: 4900 },
  { id: "4x12-v30", label: "4x12 Modern V30", shortLabel: "4x12 V30", description: "Tight, aggressive modern 4x12 V30 cabinet built for high-gain definition.", cabLpfHz: 4300, cabLpfQ: 1.55, cabMidHz: 2650, cabMidQ: 1.4, cabMidGain: 3.0, cabLowHz: 112, cabLowQ: 1.4, cabLowGain: 2.2, fizzNotchHz: 5200 },
  { id: "1x15-vintage", label: "1x15 Vintage Tweed", shortLabel: "1x15", description: "Deep, smooth 15-inch speaker for warm blues, jazz, and soulful chords.", cabLpfHz: 3600, cabLpfQ: 1.1, cabMidHz: 880, cabMidQ: 1.0, cabMidGain: 1.6, cabLowHz: 105, cabLowQ: 1.0, cabLowGain: 2.4, fizzNotchHz: 4400 },
  { id: "8x10-sealed", label: "8x10 Sealed Bass Cab", shortLabel: "8x10 Bass", description: "Classic sealed fridge bass cabinet with tight sub punch and rolled highs.", cabLpfHz: 3100, cabLpfQ: 1.2, cabMidHz: 220, cabMidQ: 1.0, cabMidGain: 2.2, cabLowHz: 80, cabLowQ: 1.1, cabLowGain: 2.5 },
  { id: "direct-ir", label: "Full-Range Direct / DI", shortLabel: "Direct", description: "Transparent full-range cabinet bypass for acoustic DI and studio synth lines.", cabLpfHz: 15500, cabLpfQ: Math.SQRT1_2, cabMidHz: 1000, cabMidQ: 1, cabMidGain: 0 },
] as const;

export type CompModel = "vca" | "opto" | "fet";

// Use the project units directly. Knob values are percentages; processor
// coefficients are normalized only where they are applied.
export type ExtendedStudioFx = Effects;

export interface AmpModelSpec {
  readonly id: AmpModel;
  readonly label: string;
  readonly shortLabel: string;
  readonly description: string;
  readonly defaultGain: number;
  readonly asymmetric: boolean;
  readonly driveScale: number;
  readonly baseDrive: number;
  readonly preHpfHz: number;
  readonly preEq: readonly {
    readonly type: BiquadFilterType;
    readonly frequency: number;
    readonly Q?: number;
    readonly gain: number;
  }[];
  readonly cabLpfHz: number;
  readonly cabLpfQ: number;
  readonly cabMidHz: number;
  readonly cabMidQ: number;
  readonly cabMidGain: number;
  readonly cabLowHz?: number;
  readonly cabLowQ?: number;
  readonly cabLowGain?: number;
  /** Base output trim so switching amps preserves consistent perceived loudness. */
  readonly baseTrim: number;
  /** Additional attenuation factor as ampGain increases. */
  readonly gainCompSlope: number;
}

export const AMP_MODELS: readonly AmpModelSpec[] = [
  {
    id: "off",
    label: "Bypass (Off)",
    shortLabel: "Off",
    description: "No amplifier or speaker cabinet processing.",
    defaultGain: 0,
    asymmetric: true,
    driveScale: 0,
    baseDrive: 0,
    preHpfHz: 0,
    preEq: [],
    cabLpfHz: 20000,
    cabLpfQ: Math.SQRT1_2,
    cabMidHz: 1000,
    cabMidQ: 1,
    cabMidGain: 0,
    baseTrim: 1,
    gainCompSlope: 0,
  },
  {
    id: "clean-twin",
    label: "Clean Twin 2x12",
    shortLabel: "Twin",
    description: "Glassy American 6L6 clean combo with scooped mids, bright sparkle, and open-back 2x12 chime.",
    defaultGain: 0.25,
    asymmetric: true,
    driveScale: 0.45,
    baseDrive: 0.08,
    preHpfHz: 75,
    preEq: [
      { type: "peaking", frequency: 450, Q: 0.9, gain: -3.5 },
      { type: "highshelf", frequency: 3500, gain: 2.5 },
    ],
    cabLpfHz: 5800,
    cabLpfQ: 1.1,
    cabMidHz: 2400,
    cabMidQ: 1.2,
    cabMidGain: 1.5,
    baseTrim: 0.92,
    gainCompSlope: 0.55,
  },
  {
    id: "tweed-crunch",
    label: "Tweed Crunch 1x12",
    shortLabel: "Tweed",
    description: "Warm vintage tweed combo with woody midrange push, asymmetric breakup, and resonant 1x12 cabinet.",
    defaultGain: 0.5,
    asymmetric: true,
    driveScale: 0.72,
    baseDrive: 0.18,
    preHpfHz: 90,
    preEq: [
      { type: "peaking", frequency: 650, Q: 1.0, gain: 3.5 },
      { type: "highshelf", frequency: 4200, gain: -1.0 },
    ],
    cabLpfHz: 4200,
    cabLpfQ: 1.35,
    cabMidHz: 1100,
    cabMidQ: 1.1,
    cabMidGain: 2.0,
    baseTrim: 0.82,
    gainCompSlope: 0.85,
  },
  {
    id: "brit-stack",
    label: "British Stack 4x12",
    shortLabel: "Brit",
    description: "High-gain EL34 British stack with tight low-end, aggressive upper-mid bite, and closed-back 4x12 punch.",
    defaultGain: 0.7,
    asymmetric: false,
    driveScale: 0.85,
    baseDrive: 0.25,
    preHpfHz: 110,
    preEq: [
      { type: "peaking", frequency: 1400, Q: 1.1, gain: 4.5 },
      { type: "lowshelf", frequency: 180, gain: -1.5 },
    ],
    cabLpfHz: 3800,
    cabLpfQ: 1.5,
    cabMidHz: 2200,
    cabMidQ: 1.3,
    cabMidGain: 2.5,
    cabLowHz: 160,
    cabLowQ: 1.2,
    cabLowGain: 1.5,
    baseTrim: 0.72,
    gainCompSlope: 1.15,
  },
  {
    id: "acoustic-preamp",
    label: "Acoustic Class-A Preamp",
    shortLabel: "Acoustic",
    description: "Transparent acoustic DI preamp that tames piezo quack, adds wood warmth, and lifts airy top-end.",
    defaultGain: 0.18,
    asymmetric: true,
    driveScale: 0.22,
    baseDrive: 0.04,
    preHpfHz: 70,
    preEq: [
      { type: "peaking", frequency: 850, Q: 1.8, gain: -2.5 },
      { type: "highshelf", frequency: 7500, gain: 2.5 },
    ],
    cabLpfHz: 14000,
    cabLpfQ: Math.SQRT1_2,
    cabMidHz: 220,
    cabMidQ: 1.0,
    cabMidGain: 1.5,
    baseTrim: 0.94,
    gainCompSlope: 0.25,
  },
  {
    id: "bass-svt",
    label: "Bass SVT 8x10",
    shortLabel: "SVT",
    description: "Classic all-tube bass rig with deep sub foundation, midrange growl, and sealed 8x10 cabinet roll-off.",
    defaultGain: 0.4,
    asymmetric: true,
    driveScale: 0.58,
    baseDrive: 0.14,
    preHpfHz: 38,
    preEq: [
      { type: "lowshelf", frequency: 90, gain: 3.5 },
      { type: "peaking", frequency: 750, Q: 1.1, gain: 2.5 },
    ],
    cabLpfHz: 3200,
    cabLpfQ: 1.25,
    cabMidHz: 200,
    cabMidQ: 1.0,
    cabMidGain: 2.0,
    baseTrim: 0.76,
    gainCompSlope: 0.8,
  },
  {
    id: "vox-chime",
    label: "British Chime 2x12",
    shortLabel: "Chime",
    description: "Class-A EL84 Top Boost combo with sparkling upper-mid chime, touch-sensitive breakup, and open Alnico 2x12 bloom.",
    defaultGain: 0.36,
    asymmetric: true,
    driveScale: 0.68,
    baseDrive: 0.12,
    preHpfHz: 100,
    preEq: [
      { type: "peaking", frequency: 520, Q: 1.0, gain: -2.0 },
      { type: "peaking", frequency: 2600, Q: 1.15, gain: 3.5 },
      { type: "highshelf", frequency: 4500, gain: 2.0 },
    ],
    cabLpfHz: 5100,
    cabLpfQ: 1.25,
    cabMidHz: 1950,
    cabMidQ: 1.2,
    cabMidGain: 2.2,
    baseTrim: 0.84,
    gainCompSlope: 0.78,
  },
  {
    id: "recto-modern",
    label: "Modern High-Gain 4x12",
    shortLabel: "Recto",
    description: "Cascaded 6L6 high-gain stack with tight sub-cut, aggressive modern attack, and closed-back V30 4x12 punch.",
    defaultGain: 0.78,
    asymmetric: false,
    driveScale: 0.92,
    baseDrive: 0.3,
    preHpfHz: 125,
    preEq: [
      { type: "peaking", frequency: 520, Q: 1.1, gain: -3.2 },
      { type: "peaking", frequency: 2400, Q: 1.25, gain: 4.5 },
      { type: "lowshelf", frequency: 140, gain: -2.0 },
    ],
    cabLpfHz: 4200,
    cabLpfQ: 1.55,
    cabMidHz: 2600,
    cabMidQ: 1.35,
    cabMidGain: 2.8,
    cabLowHz: 115,
    cabLowQ: 1.35,
    cabLowGain: 2.2,
    baseTrim: 0.68,
    gainCompSlope: 1.25,
  },
  {
    id: "dumble-smooth",
    label: "Boutique Overdrive 1x12",
    shortLabel: "Boutique",
    description: "Vocal, touch-sensitive boutique overdrive amp with creamy 820 Hz midrange bloom and silky sustaining breakup.",
    defaultGain: 0.42,
    asymmetric: true,
    driveScale: 0.64,
    baseDrive: 0.15,
    preHpfHz: 85,
    preEq: [
      { type: "peaking", frequency: 820, Q: 0.95, gain: 3.8 },
      { type: "highshelf", frequency: 4800, gain: -0.8 },
    ],
    cabLpfHz: 4900,
    cabLpfQ: 1.2,
    cabMidHz: 1400,
    cabMidQ: 1.1,
    cabMidGain: 2.0,
    baseTrim: 0.85,
    gainCompSlope: 0.75,
  },
  {
    id: "jazz-chorus",
    label: "Solid-State Stereo 2x12",
    shortLabel: "JC-120",
    description: "Ultra-high-headroom solid-state clean combo with crystalline clarity, studio-flat mids, and shimmering 2x12 sparkle.",
    defaultGain: 0.14,
    asymmetric: false,
    driveScale: 0.1,
    baseDrive: 0.01,
    preHpfHz: 70,
    preEq: [
      { type: "peaking", frequency: 400, Q: 1.0, gain: -1.5 },
      { type: "highshelf", frequency: 4200, gain: 2.2 },
    ],
    cabLpfHz: 6800,
    cabLpfQ: 0.9,
    cabMidHz: 2800,
    cabMidQ: 1.1,
    cabMidGain: 1.2,
    baseTrim: 0.95,
    gainCompSlope: 0.2,
  },
] as const;

export interface CompModelSpec {
  readonly id: CompModel;
  readonly label: string;
  readonly shortLabel: string;
  readonly description: string;
  readonly knee: number;
  readonly defaultThreshold: number;
  readonly defaultRatio: number;
  readonly defaultAttack: number;
  readonly defaultRelease: number;
  readonly defaultMakeup: number;
}

export const COMP_MODELS: readonly CompModelSpec[] = [
  {
    id: "vca",
    label: "VCA Bus Glue",
    shortLabel: "VCA",
    description: "Clean, cohesive console-style VCA compression ideal for mix glue, drums, and rhythm instruments.",
    knee: 12,
    defaultThreshold: -18,
    defaultRatio: 3.5,
    defaultAttack: 0.015,
    defaultRelease: 0.16,
    defaultMakeup: 1.5,
  },
  {
    id: "opto",
    label: "Opto Smooth Leveler",
    shortLabel: "Opto",
    description: "Soft-knee optical leveling with gentle attack and musical release for vocals, acoustic guitar, and keys.",
    knee: 24,
    defaultThreshold: -20,
    defaultRatio: 3.0,
    defaultAttack: 0.025,
    defaultRelease: 0.35,
    defaultMakeup: 2.0,
  },
  {
    id: "fet",
    label: "FET Fast Punch",
    shortLabel: "FET",
    description: "Ultra-fast hard-knee FET dynamics for aggressive transient control, rock vocals, bass, and snares.",
    knee: 6,
    defaultThreshold: -22,
    defaultRatio: 6.0,
    defaultAttack: 0.003,
    defaultRelease: 0.1,
    defaultMakeup: 3.0,
  },
] as const;

export type StudioFxPresetCategory =
  | "guitar"
  | "vocal"
  | "keys"
  | "bass"
  | "drums"
  | "creative"
  | "utility";

export interface StudioFxPreset {
  readonly id: string;
  readonly name: string;
  readonly category: StudioFxPresetCategory;
  readonly description: string;
  readonly fx: Readonly<ExtendedStudioFx>;
}

export const STUDIO_FX_PRESETS: readonly StudioFxPreset[] = [
  {
    id: "acoustic-singer-songwriter",
    name: "Acoustic Singer-Songwriter",
    category: "guitar",
    description: "Class-A acoustic preamp with smooth opto leveling, subtle tape sheen, and intimate room air.",
    fx: {
      hpf: 80,
      low: 1,
      mid: -1,
      high: 2,
      reverb: 24,
      amp: "acoustic-preamp",
      ampGain: 18,
      compModel: "opto",
      compThreshold: -20,
      compRatio: 2.8,
      compAttack: 0.024,
      compRelease: 0.32,
      compMakeup: 1.5,
      lpf: 16500,
      tape: 15,
      limiter: true,
    },
  },
  {
    id: "clean-twin-sparkle",
    name: "Clean Twin Sparkle",
    category: "guitar",
    description: "Chimey 2x12 clean twin tone with gentle VCA polish, subtle stereo delay, and lush spring-style ambience.",
    fx: {
      hpf: 85,
      low: 0.5,
      mid: -1.5,
      high: 2.5,
      chorus: 18,
      reverb: 28,
      amp: "clean-twin",
      ampGain: 24,
      compModel: "vca",
      compThreshold: -18,
      compRatio: 3.0,
      compAttack: 0.018,
      compRelease: 0.18,
      compMakeup: 1.5,
      delayTime: 0.34,
      delayFeedback: 0.26,
      delayMix: 18,
      limiter: true,
    },
  },
  {
    id: "indie-tweed-crunch",
    name: "Indie Tweed Crunch",
    category: "guitar",
    description: "Edge-of-breakup tweed combo with tape warmth, subtle phaser swirl, and snappy slap-length echo.",
    fx: {
      hpf: 95,
      low: 1,
      mid: 2,
      high: 1,
      reverb: 20,
      amp: "tweed-crunch",
      ampGain: 52,
      compModel: "vca",
      compThreshold: -19,
      compRatio: 3.2,
      compAttack: 0.014,
      compRelease: 0.16,
      compMakeup: 1.5,
      tape: 28,
      phaser: 18,
      delayTime: 0.26,
      delayFeedback: 0.28,
      delayMix: 20,
      limiter: true,
    },
  },
  {
    id: "british-rock-stack",
    name: "British Rock Stack",
    category: "guitar",
    description: "Saturated EL34 4x12 rock crunch with fast FET control and tight room presence.",
    fx: {
      hpf: 105,
      low: 1.5,
      mid: 2.5,
      high: 1.5,
      reverb: 14,
      amp: "brit-stack",
      ampGain: 72,
      compModel: "fet",
      compThreshold: -21,
      compRatio: 4.5,
      compAttack: 0.005,
      compRelease: 0.12,
      compMakeup: 2.0,
      lpf: 8500,
      tape: 22,
      limiter: true,
    },
  },
  {
    id: "warm-jazz-hollowbody",
    name: "Warm Jazz Hollowbody",
    category: "guitar",
    description: "Smoky archtop jazz tone rolled off at 4.8 kHz through a clean twin with silky opto compression.",
    fx: {
      hpf: 75,
      low: 2,
      mid: 1.5,
      high: -3,
      reverb: 22,
      amp: "clean-twin",
      ampGain: 15,
      compModel: "opto",
      compThreshold: -22,
      compRatio: 2.5,
      compAttack: 0.03,
      compRelease: 0.38,
      compMakeup: 1.5,
      lpf: 4800,
      tape: 25,
      limiter: true,
    },
  },
  {
    id: "radio-lead-vocal",
    name: "Radio Lead Vocal",
    category: "vocal",
    description: "Forward, broadcast-ready vocal chain with high-pass cleanup, opto leveling, tape sheen, and subtle throw delay.",
    fx: {
      hpf: 115,
      low: -2,
      mid: 2.5,
      high: 3,
      reverb: 22,
      amp: "off",
      compModel: "opto",
      compThreshold: -22,
      compRatio: 4.0,
      compAttack: 0.018,
      compRelease: 0.28,
      compMakeup: 3.0,
      lpf: 16000,
      tape: 18,
      delayTime: 0.28,
      delayFeedback: 0.22,
      delayMix: 14,
      limiter: true,
    },
  },
  {
    id: "intimate-felt-piano",
    name: "Intimate Felt Piano",
    category: "keys",
    description: "Soft, close-miked felt piano with mellow high-end roll-off, gentle tape bloom, and warm chamber decay.",
    fx: {
      hpf: 55,
      low: 1.5,
      mid: -1,
      high: -2.5,
      reverb: 34,
      amp: "off",
      compModel: "opto",
      compThreshold: -24,
      compRatio: 2.2,
      compAttack: 0.035,
      compRelease: 0.42,
      compMakeup: 1.5,
      lpf: 6200,
      tape: 30,
      limiter: true,
    },
  },
  {
    id: "warm-rhodes-chorus",
    name: "Warm Rhodes Chorus",
    category: "keys",
    description: "Classic suitcase electric piano with gentle twin bark, lush phaser/chorus movement, and stereo echo.",
    fx: {
      hpf: 65,
      low: 1.5,
      mid: 1,
      high: 1,
      chorus: 45,
      reverb: 26,
      amp: "clean-twin",
      ampGain: 22,
      compModel: "opto",
      compThreshold: -20,
      compRatio: 2.6,
      compAttack: 0.022,
      compRelease: 0.3,
      compMakeup: 1.5,
      tape: 24,
      phaser: 38,
      delayTime: 0.38,
      delayFeedback: 0.25,
      delayMix: 16,
      limiter: true,
    },
  },
  {
    id: "punchy-bass-svt",
    name: "Punchy Bass SVT",
    category: "bass",
    description: "Tight, growling SVT 8x10 bass rig locked in with fast FET compression and brickwall headroom control.",
    fx: {
      hpf: 35,
      low: 2.5,
      mid: 1.5,
      high: -1,
      amp: "bass-svt",
      ampGain: 42,
      compModel: "fet",
      compThreshold: -20,
      compRatio: 5.5,
      compAttack: 0.004,
      compRelease: 0.11,
      compMakeup: 2.5,
      lpf: 4200,
      tape: 20,
      limiter: true,
    },
  },
  {
    id: "lofi-tape-cassette",
    name: "Lo-Fi Tape Cassette",
    category: "creative",
    description: "Dusty 4-track cassette vibe with heavy tape saturation, 3.2 kHz low-pass warmth, and wobbly modulation.",
    fx: {
      hpf: 140,
      low: 2,
      mid: 1,
      high: -5,
      chorus: 32,
      reverb: 28,
      amp: "off",
      compModel: "vca",
      compThreshold: -22,
      compRatio: 4.0,
      compAttack: 0.012,
      compRelease: 0.22,
      compMakeup: 2.0,
      lpf: 3200,
      tape: 78,
      phaser: 22,
      delayTime: 0.31,
      delayFeedback: 0.34,
      delayMix: 22,
      limiter: true,
    },
  },
  {
    id: "wide-ambient-shimmer",
    name: "Wide Ambient Shimmer",
    category: "creative",
    description: "Expansive dream-pop soundscape with cascading stereo feedback delay, slow phaser drift, and deep wash.",
    fx: {
      hpf: 100,
      low: -1,
      mid: 0,
      high: 2.5,
      chorus: 42,
      reverb: 68,
      amp: "clean-twin",
      ampGain: 16,
      compModel: "opto",
      compThreshold: -22,
      compRatio: 2.5,
      compAttack: 0.025,
      compRelease: 0.4,
      compMakeup: 1.5,
      tape: 20,
      phaser: 45,
      delayTime: 0.54,
      delayFeedback: 0.56,
      delayMix: 46,
      limiter: true,
    },
  },
  {
    id: "slapback-rockabilly",
    name: "Slapback Rockabilly",
    category: "guitar",
    description: "Sun-Studio style 110 ms tape slapback delay paired with lively tweed crunch and snappy FET punch.",
    fx: {
      hpf: 90,
      low: 0,
      mid: 1.5,
      high: 2.5,
      reverb: 16,
      amp: "tweed-crunch",
      ampGain: 38,
      compModel: "fet",
      compThreshold: -19,
      compRatio: 4.0,
      compAttack: 0.005,
      compRelease: 0.1,
      compMakeup: 2.0,
      tape: 32,
      delayTime: 0.11,
      delayFeedback: 0.12,
      delayMix: 36,
      limiter: true,
    },
  },
  {
    id: "drum-bus-glue",
    name: "Drum Bus Glue",
    category: "drums",
    description: "Classic console VCA bus compression with subtle tape punch and brickwall ceiling for cohesive drums.",
    fx: {
      hpf: 30,
      low: 2,
      mid: -0.5,
      high: 1.5,
      reverb: 8,
      amp: "off",
      compModel: "vca",
      compThreshold: -16,
      compRatio: 4.0,
      compAttack: 0.012,
      compRelease: 0.12,
      compMakeup: 2.0,
      lpf: 16500,
      tape: 26,
      limiter: true,
    },
  },
  {
    id: "clean-bypass",
    name: "Clean Bypass",
    category: "utility",
    description: "All amp models, dynamics, and studio FX bypassed for pure uncolored monitoring.",
    fx: {
      amp: "off",
      limiter: false,
    },
  },
] as const;

const AMP_MODEL_MAP: ReadonlyMap<AmpModel, AmpModelSpec> = new Map(
  AMP_MODELS.map((spec) => [spec.id, spec]),
);

const CAB_MODEL_MAP: ReadonlyMap<CabModel, CabModelSpec> = new Map(
  CAB_MODELS.map((spec) => [spec.id, spec]),
);

const COMP_MODEL_MAP: ReadonlyMap<CompModel, CompModelSpec> = new Map(
  COMP_MODELS.map((spec) => [spec.id, spec]),
);

const CURVE_SAMPLES = 2049;
const tubeCurveCache = new Map<string, Float32Array<ArrayBuffer>>();

function clamp(value: number | undefined, min: number, max: number, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}

function dbToGain(db: number): number {
  if (!Number.isFinite(db)) return 1;
  return Math.pow(10, db / 20);
}

function safeFreq(ctx: BaseAudioContext, hz: number, minHz = 20): number {
  const nyquistGuard = Math.max(minHz + 10, ctx.sampleRate * 0.45);
  return clamp(hz, minHz, nyquistGuard, minHz);
}

/**
 * Generates (and caches) a tube/tape saturation waveshaper curve for `WaveShaperNode`.
 * - `drive` in `0..1` controls saturation intensity.
 * - `asymmetric = true` introduces subtle triode bias for warm even-order (2nd) harmonics
 *   with exact DC offset removal so `curve(0) === 0`.
 * - `asymmetric = false` produces symmetric push-pull odd-order (3rd/5th) saturation.
 */
export function makeTubeCurve(drive: number, asymmetric = true): Float32Array<ArrayBuffer> {
  const clamped = clamp(drive, 0, 1, 0);
  const quantized = Math.round(clamped * 200);
  const cacheKey = `${quantized}:${asymmetric ? 1 : 0}`;
  const cached = tubeCurveCache.get(cacheKey);
  if (cached) return cached;

  const curve: Float32Array<ArrayBuffer> = new Float32Array(new ArrayBuffer(CURVE_SAMPLES * 4));
  const lastIndex = CURVE_SAMPLES - 1;

  if (quantized === 0) {
    for (let i = 0; i < CURVE_SAMPLES; i++) {
      curve[i] = (i * 2) / lastIndex - 1;
    }
    tubeCurveCache.set(cacheKey, curve);
    return curve;
  }

  const normDrive = quantized / 200;
  // Smoothly ramp pre-saturation gain from gentle warmth (~2.1x) to full tube grind (~23x)
  const k = 1 + normDrive * 22;

  if (asymmetric) {
    // Positive triode bias adds warm 2nd-order harmonics; subtract DC so silence stays at 0
    const bias = (0.65 * normDrive) / k;
    const dc = Math.tanh(k * bias);
    const posPeak = Math.abs(Math.tanh(k * (1 + bias)) - dc);
    const negPeak = Math.abs(Math.tanh(k * (-1 + bias)) - dc);
    const scale = Math.max(posPeak, negPeak) || 1;

    for (let i = 0; i < CURVE_SAMPLES; i++) {
      const x = (i * 2) / lastIndex - 1;
      curve[i] = (Math.tanh(k * (x + bias)) - dc) / scale;
    }
  } else {
    const scale = Math.tanh(k) || 1;
    for (let i = 0; i < CURVE_SAMPLES; i++) {
      const x = (i * 2) / lastIndex - 1;
      curve[i] = Math.tanh(k * x) / scale;
    }
  }

  tubeCurveCache.set(cacheKey, curve);
  return curve;
}

export function hasExtendedCompressor(fx: ExtendedStudioFx): boolean {
  return (
    fx.compModel !== undefined ||
    fx.compThreshold !== undefined ||
    fx.compRatio !== undefined ||
    fx.compAttack !== undefined ||
    fx.compRelease !== undefined ||
    fx.compMakeup !== undefined
  );
}

/**
 * Connects the extended pro studio DSP chain between `input` and `output`:
 *   input
 *     -> [Amp Stack: Pre-EQ -> Tube WaveShaper -> Speaker Cab Filter -> Level Comp]
 *     -> [Low-Pass Filter (1200..20000 Hz)]
 *     -> [Tape Saturation (Pre-Emphasis -> Soft Shaper -> Head Bump -> Roll-off -> Level Comp)]
 *     -> [Pro Compressor (VCA / Opto / FET + Makeup Gain)]
 *     -> [Flanger] -> [Tremolo]
 *     -> [4-Stage Modulated All-Pass Phaser]
 *     -> [Studio Feedback Delay with Damping Filter]
 *     -> [Brickwall Limiter (-1 dB ceiling)]
 *     -> output
 *
 * All parameters are finite-clamped and all created nodes/oscillators are tracked so
 * `disconnect()` tears down every resource cleanly with zero leaks.
 */
export function applyExtendedStudioChain(
  ctx: BaseAudioContext,
  input: AudioNode,
  output: AudioNode,
  fx: ExtendedStudioFx,
): { disconnect: () => void } {
  const nodes: AudioNode[] = [];
  const oscillators: OscillatorNode[] = [];
  const inputTargets: AudioNode[] = [];

  const track = <T extends AudioNode>(node: T): T => {
    nodes.push(node);
    return node;
  };

  const connect = (from: AudioNode, to: AudioNode): AudioNode => {
    from.connect(to);
    if (from === input) inputTargets.push(to);
    return to;
  };

  let last: AudioNode = input;

  // 1. Pro Amp & Speaker Cabinet Stack
  const ampSpec = fx.amp ? AMP_MODEL_MAP.get(fx.amp) : undefined;
  if (ampSpec && ampSpec.id !== "off") {
    const ampGain = clamp(fx.ampGain, 0, 100, ampSpec.defaultGain * 100) / 100;

    // Pre-EQ high-pass to keep low end tight entering tube stages
    if (ampSpec.preHpfHz > 0) {
      const preHpf = track(ctx.createBiquadFilter());
      preHpf.type = "highpass";
      preHpf.frequency.value = safeFreq(ctx, ampSpec.preHpfHz);
      preHpf.Q.value = Math.SQRT1_2;
      last = connect(last, preHpf);
    }

    // Amp-specific pre-EQ tone shaping
    for (const band of ampSpec.preEq) {
      const filter = track(ctx.createBiquadFilter());
      filter.type = band.type;
      filter.frequency.value = safeFreq(ctx, band.frequency);
      if (band.Q !== undefined) filter.Q.value = clamp(band.Q, 0.1, 18, 1);
      filter.gain.value = clamp(band.gain, -18, 18, 0);
      last = connect(last, filter);
    }

    // Dual-stage tube preamp + inter-stage coupling + power-amp sag
    const effectiveDrive = clamp(ampSpec.baseDrive + ampGain * ampSpec.driveScale, 0, 1, 0);
    const isTubeAmp = ampSpec.id !== "jazz-chorus" && ampSpec.id !== "acoustic-preamp";
    if (effectiveDrive > 0) {
      const preamp = track(ctx.createWaveShaper());
      const stage1Drive = isTubeAmp && effectiveDrive > 0.35 ? effectiveDrive * 0.72 : effectiveDrive;
      preamp.curve = makeTubeCurve(stage1Drive, ampSpec.asymmetric);
      preamp.oversample = "2x";
      last = connect(last, preamp);

      // Inter-stage coupling HPF + push-pull power-tube stage for driven tube amps
      if (isTubeAmp && effectiveDrive > 0.35) {
        const coupling = track(ctx.createBiquadFilter());
        coupling.type = "highpass";
        coupling.frequency.value = safeFreq(ctx, ampSpec.id === "bass-svt" ? 45 : 130);
        coupling.Q.value = Math.SQRT1_2;
        last = connect(last, coupling);

        const powerTube = track(ctx.createWaveShaper());
        powerTube.curve = makeTubeCurve(clamp((effectiveDrive - 0.2) * 0.55, 0.08, 0.75, 0.2), false);
        powerTube.oversample = "2x";
        last = connect(last, powerTube);

        // Subtle power-amp rectifier sag on cranked tube amps
        if (ampGain > 0.45) {
          const sag = track(ctx.createDynamicsCompressor());
          sag.threshold.value = -16;
          sag.knee.value = 18;
          sag.ratio.value = 2.2;
          sag.attack.value = 0.018;
          sag.release.value = 0.14;
          last = connect(last, sag);
        }
      }
    }

    // Speaker cabinet & mic voicing (optional cabModel overrides matched amp cab)
    const customCab = fx.cabModel && fx.cabModel !== "auto" ? CAB_MODEL_MAP.get(fx.cabModel) : undefined;
    const cabLowHz = customCab ? customCab.cabLowHz : ampSpec.cabLowHz;
    const cabLowQ = customCab ? customCab.cabLowQ : ampSpec.cabLowQ;
    const cabLowGain = customCab ? customCab.cabLowGain : ampSpec.cabLowGain;
    const cabMidHz = customCab ? customCab.cabMidHz : ampSpec.cabMidHz;
    const cabMidQ = customCab ? customCab.cabMidQ : ampSpec.cabMidQ;
    const cabMidGain = customCab ? customCab.cabMidGain : ampSpec.cabMidGain;
    const cabLpfHz = customCab ? customCab.cabLpfHz : ampSpec.cabLpfHz;
    const cabLpfQ = customCab ? customCab.cabLpfQ : ampSpec.cabLpfQ;

    // Optional cabinet low-mid body resonance
    if (cabLowHz !== undefined && cabLowGain) {
      const cabLow = track(ctx.createBiquadFilter());
      cabLow.type = "peaking";
      cabLow.frequency.value = safeFreq(ctx, cabLowHz);
      cabLow.Q.value = clamp(cabLowQ, 0.2, 10, 1.0);
      cabLow.gain.value = clamp(cabLowGain, -12, 12, 0);
      last = connect(last, cabLow);
    }

    // Speaker cabinet mid voicing
    if (cabMidGain !== 0) {
      const cabMid = track(ctx.createBiquadFilter());
      cabMid.type = "peaking";
      cabMid.frequency.value = safeFreq(ctx, cabMidHz);
      cabMid.Q.value = clamp(cabMidQ, 0.2, 10, 1.0);
      cabMid.gain.value = clamp(cabMidGain, -12, 12, 0);
      last = connect(last, cabMid);
    }

    // Speaker cone fizz notch for driven guitar cabinets
    const fizzHz = customCab?.fizzNotchHz ?? (cabLpfHz <= 5800 && effectiveDrive > 0.3 ? cabLpfHz * 1.18 : undefined);
    if (fizzHz !== undefined) {
      const fizzNotch = track(ctx.createBiquadFilter());
      fizzNotch.type = "peaking";
      fizzNotch.frequency.value = safeFreq(ctx, fizzHz, 1200);
      fizzNotch.Q.value = 1.6;
      fizzNotch.gain.value = -3.0;
      last = connect(last, fizzNotch);
    }

    // Speaker cabinet resonant low-pass roll-off
    if (cabLpfHz < 20000) {
      const cabLpf = track(ctx.createBiquadFilter());
      cabLpf.type = "lowpass";
      cabLpf.frequency.value = safeFreq(ctx, cabLpfHz, 400);
      cabLpf.Q.value = clamp(cabLpfQ, 0.5, 4, Math.SQRT1_2);
      last = connect(last, cabLpf);
    }

    // Level compensation so switching amp models keeps perceived volume consistent
    const levelComp = track(ctx.createGain());
    levelComp.gain.value = clamp(
      ampSpec.baseTrim / (1 + ampGain * ampSpec.gainCompSlope) / Math.sqrt(1 + effectiveDrive * 22),
      0.05,
      1.5,
      1,
    );
    last = connect(last, levelComp);
  }

  // 2. Extended Low-Pass Filter (1200..20000 Hz)
  if (typeof fx.lpf === "number" && Number.isFinite(fx.lpf)) {
    const lpfHz = clamp(fx.lpf, 1200, 20000, 20000);
    if (lpfHz < 20000) {
      const lpf = track(ctx.createBiquadFilter());
      lpf.type = "lowpass";
      lpf.frequency.value = safeFreq(ctx, lpfHz, 1200);
      lpf.Q.value = Math.SQRT1_2;
      last = connect(last, lpf);
    }
  }

  // 3. Tape Saturation Warmth (0..1)
  const tape = clamp(fx.tape, 0, 100, 0) / 100;
  if (tape > 0) {
    // Gentle pre-emphasis into tape hysteresis
    const preEmph = track(ctx.createBiquadFilter());
    preEmph.type = "highshelf";
    preEmph.frequency.value = safeFreq(ctx, 3000);
    preEmph.gain.value = tape * 2.0;

    // Symmetric soft magnetic tape compression/saturation
    const tapeShaper = track(ctx.createWaveShaper());
    tapeShaper.curve = makeTubeCurve(tape * 0.45, false);
    tapeShaper.oversample = "2x";

    // Analog tape head bump around 100 Hz
    const headBump = track(ctx.createBiquadFilter());
    headBump.type = "peaking";
    headBump.frequency.value = safeFreq(ctx, 100);
    headBump.Q.value = 1.1;
    headBump.gain.value = tape * 2.2;

    // High-frequency magnetic self-erasure roll-off
    const tapeRollOff = track(ctx.createBiquadFilter());
    tapeRollOff.type = "lowpass";
    tapeRollOff.frequency.value = safeFreq(ctx, 18000 - tape * 8500, 1200);
    tapeRollOff.Q.value = Math.SQRT1_2;

    // Level compensation for tape saturation RMS lift
    const tapeTrim = track(ctx.createGain());
    tapeTrim.gain.value = 1 / (1 + tape * 0.45 * 22);

    last = connect(last, preEmph);
    last = connect(last, tapeShaper);
    last = connect(last, headBump);
    last = connect(last, tapeRollOff);
    last = connect(last, tapeTrim);
  }

  // 4. Pro Studio Compressor (VCA / Opto / FET) + Makeup Gain
  const amount = clamp(fx.compression, 0, 100, 100) / 100;
  if (amount > 0 && hasExtendedCompressor(fx)) {
    const compSpec = (fx.compModel ? COMP_MODEL_MAP.get(fx.compModel) : undefined) ?? COMP_MODELS[0];
    const threshold = clamp(fx.compThreshold, -48, 0, compSpec.defaultThreshold);
    const ratio = clamp(fx.compRatio, 1, 20, compSpec.defaultRatio);
    const attack = clamp(fx.compAttack, 0.001, 0.1, compSpec.defaultAttack);
    const release = clamp(fx.compRelease, 0.05, 0.8, compSpec.defaultRelease);
    const makeupDb = clamp(fx.compMakeup, 0, 12, compSpec.defaultMakeup);

    const comp = track(ctx.createDynamicsCompressor());
    comp.threshold.value = threshold;
    comp.knee.value = compSpec.knee;
    comp.ratio.value = 1 + amount * (ratio - 1);
    comp.attack.value = attack;
    comp.release.value = release;
    last = connect(last, comp);

    if (makeupDb > 0) {
      const makeup = track(ctx.createGain());
      makeup.gain.value = dbToGain(makeupDb * amount);
      last = connect(last, makeup);
    }
  }

  last = modulationPedals({ctx, track, connect, oscillators}, last, fx);

  // 5. 4-Stage Modulated All-Pass Phaser (0..1)
  const phaser = clamp(fx.phaser, 0, 100, 0) / 100;
  if (phaser > 0) {
    const sum = track(ctx.createGain());
    const dryGain = track(ctx.createGain());
    dryGain.gain.value = 1 - phaser * 0.3;

    const wetGain = track(ctx.createGain());
    wetGain.gain.value = phaser * 0.65;

    const lfo = track(ctx.createOscillator());
    lfo.type = "sine";
    lfo.frequency.value = 0.45;
    oscillators.push(lfo);

    const stageCenters = [420, 760, 1350, 2400];
    let wetNode: AudioNode = last;

    for (const centerHz of stageCenters) {
      const safeCenter = safeFreq(ctx, centerHz, 120);
      const stage = track(ctx.createBiquadFilter());
      stage.type = "allpass";
      stage.frequency.value = safeCenter;
      stage.Q.value = 1.2;

      const maxSweep = Math.min(safeCenter * 0.55, Math.max(0, ctx.sampleRate * 0.44 - safeCenter));
      const lfoDepth = track(ctx.createGain());
      lfoDepth.gain.value = maxSweep * (0.45 + phaser * 0.55);

      lfo.connect(lfoDepth);
      lfoDepth.connect(stage.frequency);

      wetNode = connect(wetNode, stage);
    }

    lfo.start(0);

    connect(last, dryGain);
    dryGain.connect(sum);

    wetNode.connect(wetGain);
    wetGain.connect(sum);

    last = sum;
  }

  // 6. Extended Studio Delay (delayTime 0.05..0.8s, delayFeedback 0..0.75, delayMix 0..100%)
  const delayMix = clamp(fx.delayMix, 0, 100, 0) / 100;
  if (delayMix > 0) {
    const delayTime = clamp(fx.delayTime, 0.05, 0.8, 0.32);
    const delayFeedback = clamp(fx.delayFeedback, 0, 0.75, 0.3);

    const sum = track(ctx.createGain());
    const dryGain = track(ctx.createGain());
    dryGain.gain.value = 1 - delayMix * 0.35;

    const wetGain = track(ctx.createGain());
    wetGain.gain.value = delayMix;

    const delayNode = track(ctx.createDelay(1.0));
    delayNode.delayTime.value = delayTime;

    // Voiced feedback loop damping: Analog BBD (warm), Tape Echo (flutter + warmth), Digital (crisp)
    const delayMode = fx.delayModel ?? "analog";
    const feedbackDamp = track(ctx.createBiquadFilter());
    feedbackDamp.type = "lowpass";
    const dampHz = delayMode === "digital" ? 9500 : delayMode === "tape" ? 3800 : 3400;
    feedbackDamp.frequency.value = safeFreq(ctx, dampHz, 1200);
    feedbackDamp.Q.value = Math.SQRT1_2;

    if (delayMode === "tape") {
      const flutter = track(ctx.createOscillator());
      flutter.type = "sine";
      flutter.frequency.value = 0.65;
      const flutterDepth = track(ctx.createGain());
      flutterDepth.gain.value = 0.0016;
      flutter.connect(flutterDepth);
      flutterDepth.connect(delayNode.delayTime);
      oscillators.push(flutter);
      flutter.start(0);
    }

    const feedbackGain = track(ctx.createGain());
    feedbackGain.gain.value = delayFeedback;

    connect(last, dryGain);
    dryGain.connect(sum);

    connect(last, delayNode);
    delayNode.connect(wetGain);
    wetGain.connect(sum);

    delayNode.connect(feedbackDamp);
    feedbackDamp.connect(feedbackGain);
    feedbackGain.connect(delayNode);

    last = sum;
  }

  // 7. Brickwall Output Limiter (-1 dB ceiling)
  if (fx.limiter === true) {
    const limiter = track(ctx.createDynamicsCompressor());
    limiter.threshold.value = -1;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.001;
    limiter.release.value = 0.05;
    last = connect(last, limiter);
    // Web Audio compressors have a finite attack. Bound transient overshoots
    // at the advertised channel ceiling as well.
    const guard = track(ctx.createWaveShaper());
    const limit = dbToGain(-1);
    const curve = new Float32Array(CURVE_SAMPLES);
    for (let i = 0; i < curve.length; i++)
      curve[i] = clamp(2 * i / (curve.length - 1) - 1, -limit, limit, 0);
    guard.curve = curve;
    last = connect(last, guard);
  }

  // Final connection to destination output
  connect(last, output);

  let disconnected = false;
  return {
    disconnect() {
      if (disconnected) return;
      disconnected = true;

      for (const osc of oscillators) {
        try {
          osc.stop();
        } catch {
          // Ignore if already stopped or context is closed/offline
        }
      }
      for (const target of inputTargets) {
        try {
          input.disconnect(target);
        } catch {
          // Ignore if already disconnected
        }
      }
      for (const node of nodes) {
        try {
          node.disconnect();
        } catch {
          // Ignore if already disconnected
        }
      }
    },
  };
}
