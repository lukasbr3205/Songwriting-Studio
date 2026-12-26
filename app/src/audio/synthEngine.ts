import { createCancelFn } from "./voiceLifecycle.ts";

export type SynthEngineMode = "subtractive" | "wavetable" | "fm" | "additive";
export type SubOscWave = "sawtooth" | "square" | "triangle" | "sine" | "pwm";
export type WavetableBankId = "basic-shapes" | "vocal-formant" | "glass-harmonic" | "warm-analog";
export type FmAlgorithm = "series" | "parallel";
export type SynthFilterType = "lowpass" | "bandpass" | "highpass" | "notch";
export type LfoWaveform = "sine" | "triangle" | "sawtooth" | "square" | "sample-hold";
export type LfoSyncDivision = "1/1" | "1/2" | "1/4" | "1/8" | "1/8d" | "1/16";
export type SynthVoiceMode = "poly" | "mono" | "legato";

export type ModSource =
  | "none"
  | "lfo1"
  | "lfo2"
  | "filterEnv"
  | "ampEnv"
  | "velocity"
  | "keyTrack"
  | "modWheel"
  | "aftertouch";

export type ModDestination =
  | "none"
  | "osc1Pitch"
  | "osc2Pitch"
  | "oscMix"
  | "wtPos"
  | "fmIndex"
  | "filterCutoff"
  | "filterQ"
  | "ampGain"
  | "pan"
  | "lfo1Rate"
  | "lfo2Rate"
  | "unisonDetune";

export type SynthMacroId = "brightness" | "warmth" | "motion" | "attack" | "space" | "grit";

export interface SynthAdsr {
  attack: number;
  decay: number;
  sustain: number;
  release: number;
}

export interface SynthLfo {
  waveform: LfoWaveform;
  sync: boolean;
  rateHz: number;
  syncDiv: LfoSyncDivision;
  delaySec: number;
  retrigger: boolean;
}

export interface SynthModRoute {
  id: string;
  source: ModSource;
  dest: ModDestination;
  depth: number; // -1..+1
  bypass?: boolean;
}

export interface SynthMacros {
  brightness: number; // 0..100, center 50
  warmth: number;
  motion: number;
  attack: number;
  space: number;
  grit: number;
}

export interface SynthPatch {
  schemaVersion: 1;
  id: string;
  name: string;
  presetId?: string;
  dirty?: boolean;
  mode: SynthEngineMode;
  // Subtractive
  osc1Wave: SubOscWave;
  osc1Semi: number; // -24..24
  osc1Cents: number; // -100..100
  osc1Level: number; // 0..1
  osc1Pw: number; // 0.08..0.92
  osc2Wave: SubOscWave;
  osc2Semi: number; // -24..24
  osc2Cents: number; // -100..100
  osc2Level: number; // 0..1
  subOctave: -1 | -2;
  subLevel: number; // 0..1
  noiseLevel: number; // 0..1
  analogDrift: number; // 0..1
  // Wavetable
  wtBank: WavetableBankId;
  wtPos: number; // 0..1
  wtWarp: number; // 0..1
  // FM
  fmAlgorithm: FmAlgorithm;
  fmRatio1: number; // 0.25..12
  fmIndex1: number; // 0..12
  fmRatio2: number; // 0.25..12
  fmIndex2: number; // 0..12
  fmFeedback: number; // 0..0.85
  fmModDecay: number; // 0.02..4.0
  // Additive (16 harmonic partials)
  additivePartials: number[]; // length 16, each 0..1
  additiveTilt: number; // -1..+1
  additiveEvenOdd: number; // -1 (odd) .. +1 (even)
  // Filter
  filterType: SynthFilterType;
  filterCutoff: number; // 20..20000 Hz
  filterQ: number; // 0.3..18
  filterKeyTrack: number; // 0..1
  filterDrive: number; // 0..1
  filterEnvAmount: number; // -1..+1
  // Envelopes
  ampEnv: SynthAdsr;
  filterEnv: SynthAdsr;
  // LFOs & Mod Matrix
  lfo1: SynthLfo;
  lfo2: SynthLfo;
  modMatrix: SynthModRoute[];
  // Playability
  voiceMode: SynthVoiceMode;
  maxPolyphony: number; // 1..16
  unisonVoices: number; // 1..4
  unisonDetune: number; // 0..50 cents
  unisonSpread: number; // 0..1
  glideMs: number; // 0..500
  velToAmp: number; // 0..1
  velToFilter: number; // 0..1
  masterGain: number; // 0.05..1.2
  // Macros
  macros: SynthMacros;
}

export interface SynthMacroTargetDelta {
  param: string;
  label: string;
  unit: string;
  base: number;
  effective: number;
  delta: number;
  formattedDelta: string;
  formattedEffective: string;
}

export interface SynthMacroExplanation {
  id: SynthMacroId;
  label: string;
  value: number;
  norm: number;
  targets: SynthMacroTargetDelta[];
}

export interface SynthVoiceRenderOptions {
  pitch: number;
  when: number;
  durationSec: number;
  velocity: number; // 0..1
  bpm?: number;
  phaseTick?: number;
  prevPitch?: number | null;
  legatoOverlap?: boolean;
  modWheel?: number; // 0..1
  aftertouch?: number; // 0..1
  onEnded?: () => void;
}

export interface SynthVoiceHandle {
  end: number;
  release: (at: number) => number;
  stop: (at: number) => void;
}

export const SYNTH_MODES: readonly SynthEngineMode[] = ["subtractive", "wavetable", "fm", "additive"];
export const SUB_OSC_WAVES: readonly SubOscWave[] = ["sawtooth", "square", "triangle", "sine", "pwm"];
export const WAVETABLE_BANKS: readonly WavetableBankId[] = [
  "basic-shapes",
  "vocal-formant",
  "glass-harmonic",
  "warm-analog",
];
export const FM_ALGORITHMS: readonly FmAlgorithm[] = ["series", "parallel"];
export const SYNTH_FILTER_TYPES: readonly SynthFilterType[] = ["lowpass", "bandpass", "highpass", "notch"];
export const LFO_WAVEFORMS: readonly LfoWaveform[] = ["sine", "triangle", "sawtooth", "square", "sample-hold"];
export const LFO_SYNC_DIVS: readonly LfoSyncDivision[] = ["1/1", "1/2", "1/4", "1/8", "1/8d", "1/16"];
export const SYNTH_VOICE_MODES: readonly SynthVoiceMode[] = ["poly", "mono", "legato"];
export const MOD_SOURCES: readonly ModSource[] = [
  "none",
  "lfo1",
  "lfo2",
  "filterEnv",
  "ampEnv",
  "velocity",
  "keyTrack",
  "modWheel",
  "aftertouch",
];
export const MOD_DESTINATIONS: readonly ModDestination[] = [
  "none",
  "osc1Pitch",
  "osc2Pitch",
  "oscMix",
  "wtPos",
  "fmIndex",
  "filterCutoff",
  "filterQ",
  "ampGain",
  "pan",
  "lfo1Rate",
  "lfo2Rate",
  "unisonDetune",
];
export const SYNTH_MACRO_IDS: readonly SynthMacroId[] = [
  "brightness",
  "warmth",
  "motion",
  "attack",
  "space",
  "grit",
];
export const MAX_MOD_ROUTES = 12;
export const MAX_SYNTH_PATCH_BYTES = 32 * 1024;

export function clampNum(v: number, lo: number, hi: number): number {
  if (!Number.isFinite(v)) return lo;
  return Math.max(lo, Math.min(hi, v));
}

export function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function createDefaultMacros(): SynthMacros {
  return { brightness: 50, warmth: 50, motion: 50, attack: 50, space: 50, grit: 50 };
}

export function cloneSynthPatch(patch: SynthPatch): SynthPatch {
  return {
    ...patch,
    additivePartials: [...patch.additivePartials],
    ampEnv: { ...patch.ampEnv },
    filterEnv: { ...patch.filterEnv },
    lfo1: { ...patch.lfo1 },
    lfo2: { ...patch.lfo2 },
    modMatrix: patch.modMatrix.map((r) => ({ ...r })),
    macros: { ...patch.macros },
  };
}

export function createBaseSynthPatch(overrides: Partial<SynthPatch> = {}): SynthPatch {
  const base: SynthPatch = {
    schemaVersion: 1,
    id: "factory:init",
    name: "Init Synth",
    presetId: "factory:init",
    dirty: false,
    mode: "subtractive",
    osc1Wave: "sawtooth",
    osc1Semi: 0,
    osc1Cents: 0,
    osc1Level: 0.78,
    osc1Pw: 0.5,
    osc2Wave: "triangle",
    osc2Semi: 0,
    osc2Cents: 5,
    osc2Level: 0.3,
    subOctave: -1,
    subLevel: 0.12,
    noiseLevel: 0,
    analogDrift: 0.15,
    wtBank: "basic-shapes",
    wtPos: 0.35,
    wtWarp: 0.15,
    fmAlgorithm: "series",
    fmRatio1: 2.0,
    fmIndex1: 2.2,
    fmRatio2: 4.0,
    fmIndex2: 0.8,
    fmFeedback: 0.1,
    fmModDecay: 0.45,
    additivePartials: [1, 0.5, 0.33, 0.25, 0.2, 0.16, 0.14, 0.12, 0.1, 0.08, 0.06, 0.05, 0.04, 0.03, 0.02, 0.01],
    additiveTilt: 0,
    additiveEvenOdd: 0,
    filterType: "lowpass",
    filterCutoff: 2800,
    filterQ: 1.2,
    filterKeyTrack: 0.5,
    filterDrive: 0.12,
    filterEnvAmount: 0.4,
    ampEnv: { attack: 0.008, decay: 0.38, sustain: 0.55, release: 0.26 },
    filterEnv: { attack: 0.012, decay: 0.34, sustain: 0.25, release: 0.24 },
    lfo1: { waveform: "sine", sync: false, rateHz: 1.2, syncDiv: "1/4", delaySec: 0, retrigger: false },
    lfo2: { waveform: "triangle", sync: true, rateHz: 0.5, syncDiv: "1/2", delaySec: 0, retrigger: false },
    modMatrix: [],
    voiceMode: "poly",
    maxPolyphony: 8,
    unisonVoices: 1,
    unisonDetune: 10,
    unisonSpread: 0.5,
    glideMs: 0,
    velToAmp: 0.8,
    velToFilter: 0.55,
    masterGain: 0.72,
    macros: createDefaultMacros(),
  };
  const merged = {
    ...base,
    ...overrides,
    additivePartials: overrides.additivePartials ? [...overrides.additivePartials] : [...base.additivePartials],
    ampEnv: overrides.ampEnv ? { ...base.ampEnv, ...overrides.ampEnv } : { ...base.ampEnv },
    filterEnv: overrides.filterEnv ? { ...base.filterEnv, ...overrides.filterEnv } : { ...base.filterEnv },
    lfo1: overrides.lfo1 ? { ...base.lfo1, ...overrides.lfo1 } : { ...base.lfo1 },
    lfo2: overrides.lfo2 ? { ...base.lfo2, ...overrides.lfo2 } : { ...base.lfo2 },
    modMatrix: overrides.modMatrix ? overrides.modMatrix.map((r) => ({ ...r })) : [],
    macros: overrides.macros ? { ...base.macros, ...overrides.macros } : createDefaultMacros(),
  };
  return merged;
}

export interface SynthPatchValidationResult {
  ok: boolean;
  value?: SynthPatch;
  errors: string[];
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  if (!v || typeof v !== "object" || Array.isArray(v)) return false;
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
}

export function validateSynthPatch(raw: unknown, prefix = "synthPatch"): SynthPatchValidationResult {
  const errors: string[] = [];
  if (!isPlainObject(raw)) {
    return { ok: false, errors: [`${prefix}: expected plain object`] };
  }

  const checkNum = (key: string, val: unknown, lo: number, hi: number, fallback: number): number => {
    if (typeof val !== "number" || !Number.isFinite(val) || val < lo || val > hi) {
      errors.push(`${prefix}.${key}: expected finite number in [${lo}, ${hi}]`);
      return fallback;
    }
    return val;
  };
  const checkEnum = <T extends string>(key: string, val: unknown, list: readonly T[], fallback: T): T => {
    if (typeof val !== "string" || !(list as readonly string[]).includes(val)) {
      errors.push(`${prefix}.${key}: expected one of ${list.join("|")}`);
      return fallback;
    }
    return val as T;
  };
  const checkStr = (key: string, val: unknown, maxLen: number, fallback: string, optional = false): string => {
    if (val === undefined && optional) return fallback;
    if (typeof val !== "string" || val.length > maxLen) {
      errors.push(`${prefix}.${key}: expected string <= ${maxLen} chars`);
      return fallback;
    }
    return val;
  };
  const checkBool = (key: string, val: unknown, fallback: boolean, optional = false): boolean => {
    if (val === undefined && optional) return fallback;
    if (typeof val !== "boolean") {
      errors.push(`${prefix}.${key}: expected boolean`);
      return fallback;
    }
    return val;
  };

  if (raw.schemaVersion !== 1) {
    errors.push(`${prefix}.schemaVersion: expected 1`);
  }

  const id = checkStr("id", raw.id, 120, "custom:patch");
  const name = checkStr("name", raw.name, 120, "Untitled Patch");
  const presetId = raw.presetId !== undefined ? checkStr("presetId", raw.presetId, 120, "", true) : undefined;
  const dirty = raw.dirty !== undefined ? checkBool("dirty", raw.dirty, false, true) : undefined;
  const mode = checkEnum("mode", raw.mode, SYNTH_MODES, "subtractive");

  const osc1Wave = checkEnum("osc1Wave", raw.osc1Wave, SUB_OSC_WAVES, "sawtooth");
  const osc1Semi = checkNum("osc1Semi", raw.osc1Semi, -24, 24, 0);
  const osc1Cents = checkNum("osc1Cents", raw.osc1Cents, -100, 100, 0);
  const osc1Level = checkNum("osc1Level", raw.osc1Level, 0, 1, 0.78);
  const osc1Pw = checkNum("osc1Pw", raw.osc1Pw, 0.08, 0.92, 0.5);
  const osc2Wave = checkEnum("osc2Wave", raw.osc2Wave, SUB_OSC_WAVES, "triangle");
  const osc2Semi = checkNum("osc2Semi", raw.osc2Semi, -24, 24, 0);
  const osc2Cents = checkNum("osc2Cents", raw.osc2Cents, -100, 100, 5);
  const osc2Level = checkNum("osc2Level", raw.osc2Level, 0, 1, 0.3);
  const subOctave: -1 | -2 = raw.subOctave === -1 || raw.subOctave === -2 ? raw.subOctave : (() => {
    errors.push(`${prefix}.subOctave: expected -1 or -2`);
    return -1 as const;
  })();
  const subLevel = checkNum("subLevel", raw.subLevel, 0, 1, 0.12);
  const noiseLevel = checkNum("noiseLevel", raw.noiseLevel, 0, 1, 0);
  const analogDrift = checkNum("analogDrift", raw.analogDrift, 0, 1, 0.15);

  const wtBank = checkEnum("wtBank", raw.wtBank, WAVETABLE_BANKS, "basic-shapes");
  const wtPos = checkNum("wtPos", raw.wtPos, 0, 1, 0.35);
  const wtWarp = checkNum("wtWarp", raw.wtWarp, 0, 1, 0.15);

  const fmAlgorithm = checkEnum("fmAlgorithm", raw.fmAlgorithm, FM_ALGORITHMS, "series");
  const fmRatio1 = checkNum("fmRatio1", raw.fmRatio1, 0.25, 12, 2);
  const fmIndex1 = checkNum("fmIndex1", raw.fmIndex1, 0, 12, 2);
  const fmRatio2 = checkNum("fmRatio2", raw.fmRatio2, 0.25, 12, 4);
  const fmIndex2 = checkNum("fmIndex2", raw.fmIndex2, 0, 12, 0.5);
  const fmFeedback = checkNum("fmFeedback", raw.fmFeedback, 0, 0.85, 0.1);
  const fmModDecay = checkNum("fmModDecay", raw.fmModDecay, 0.02, 4, 0.45);

  const additivePartials: number[] = [];
  if (!Array.isArray(raw.additivePartials) || raw.additivePartials.length !== 16) {
    errors.push(`${prefix}.additivePartials: expected array of 16 numbers`);
  } else {
    for (let i = 0; i < 16; i++) {
      additivePartials.push(checkNum(`additivePartials[${i}]`, raw.additivePartials[i], 0, 1, i === 0 ? 1 : 0));
    }
  }
  const additiveTilt = checkNum("additiveTilt", raw.additiveTilt, -1, 1, 0);
  const additiveEvenOdd = checkNum("additiveEvenOdd", raw.additiveEvenOdd, -1, 1, 0);

  const filterType = checkEnum("filterType", raw.filterType, SYNTH_FILTER_TYPES, "lowpass");
  const filterCutoff = checkNum("filterCutoff", raw.filterCutoff, 20, 20000, 2800);
  const filterQ = checkNum("filterQ", raw.filterQ, 0.3, 18, 1.2);
  const filterKeyTrack = checkNum("filterKeyTrack", raw.filterKeyTrack, 0, 1, 0.5);
  const filterDrive = checkNum("filterDrive", raw.filterDrive, 0, 1, 0.12);
  const filterEnvAmount = checkNum("filterEnvAmount", raw.filterEnvAmount, -1, 1, 0.4);

  const readAdsr = (field: string, obj: unknown): SynthAdsr => {
    if (!isPlainObject(obj)) {
      errors.push(`${prefix}.${field}: expected plain object`);
      return { attack: 0.01, decay: 0.3, sustain: 0.5, release: 0.2 };
    }
    return {
      attack: checkNum(`${field}.attack`, obj.attack, 0.001, 5, 0.01),
      decay: checkNum(`${field}.decay`, obj.decay, 0.005, 8, 0.3),
      sustain: checkNum(`${field}.sustain`, obj.sustain, 0, 1, 0.5),
      release: checkNum(`${field}.release`, obj.release, 0.005, 8, 0.2),
    };
  };
  const ampEnv = readAdsr("ampEnv", raw.ampEnv);
  const filterEnv = readAdsr("filterEnv", raw.filterEnv);

  const readLfo = (field: string, obj: unknown): SynthLfo => {
    if (!isPlainObject(obj)) {
      errors.push(`${prefix}.${field}: expected plain object`);
      return { waveform: "sine", sync: false, rateHz: 1, syncDiv: "1/4", delaySec: 0, retrigger: false };
    }
    return {
      waveform: checkEnum(`${field}.waveform`, obj.waveform, LFO_WAVEFORMS, "sine"),
      sync: checkBool(`${field}.sync`, obj.sync, false),
      rateHz: checkNum(`${field}.rateHz`, obj.rateHz, 0.05, 25, 1),
      syncDiv: checkEnum(`${field}.syncDiv`, obj.syncDiv, LFO_SYNC_DIVS, "1/4"),
      delaySec: checkNum(`${field}.delaySec`, obj.delaySec, 0, 3, 0),
      retrigger: checkBool(`${field}.retrigger`, obj.retrigger, false),
    };
  };
  const lfo1 = readLfo("lfo1", raw.lfo1);
  const lfo2 = readLfo("lfo2", raw.lfo2);

  const modMatrix: SynthModRoute[] = [];
  if (!Array.isArray(raw.modMatrix) || raw.modMatrix.length > MAX_MOD_ROUTES) {
    errors.push(`${prefix}.modMatrix: expected array with <= ${MAX_MOD_ROUTES} routes`);
  } else {
    raw.modMatrix.forEach((item, idx) => {
      if (!isPlainObject(item)) {
        errors.push(`${prefix}.modMatrix[${idx}]: expected plain object`);
        return;
      }
      const route: SynthModRoute = {
        id: checkStr(`modMatrix[${idx}].id`, item.id, 64, `mod-${idx}`),
        source: checkEnum(`modMatrix[${idx}].source`, item.source, MOD_SOURCES, "none"),
        dest: checkEnum(`modMatrix[${idx}].dest`, item.dest, MOD_DESTINATIONS, "none"),
        depth: checkNum(`modMatrix[${idx}].depth`, item.depth, -1, 1, 0),
      };
      if (item.bypass !== undefined) {
        route.bypass = checkBool(`modMatrix[${idx}].bypass`, item.bypass, false, true);
      }
      modMatrix.push(route);
    });
  }

  const voiceMode = checkEnum("voiceMode", raw.voiceMode, SYNTH_VOICE_MODES, "poly");
  const maxPolyphony = Math.round(checkNum("maxPolyphony", raw.maxPolyphony, 1, 16, 8));
  const unisonVoices = Math.round(checkNum("unisonVoices", raw.unisonVoices, 1, 4, 1));
  const unisonDetune = checkNum("unisonDetune", raw.unisonDetune, 0, 50, 10);
  const unisonSpread = checkNum("unisonSpread", raw.unisonSpread, 0, 1, 0.5);
  const glideMs = checkNum("glideMs", raw.glideMs, 0, 500, 0);
  const velToAmp = checkNum("velToAmp", raw.velToAmp, 0, 1, 0.8);
  const velToFilter = checkNum("velToFilter", raw.velToFilter, 0, 1, 0.55);
  const masterGain = checkNum("masterGain", raw.masterGain, 0.05, 1.2, 0.72);

  let macros = createDefaultMacros();
  if (!isPlainObject(raw.macros)) {
    errors.push(`${prefix}.macros: expected plain object`);
  } else {
    macros = {
      brightness: checkNum("macros.brightness", raw.macros.brightness, 0, 100, 50),
      warmth: checkNum("macros.warmth", raw.macros.warmth, 0, 100, 50),
      motion: checkNum("macros.motion", raw.macros.motion, 0, 100, 50),
      attack: checkNum("macros.attack", raw.macros.attack, 0, 100, 50),
      space: checkNum("macros.space", raw.macros.space, 0, 100, 50),
      grit: checkNum("macros.grit", raw.macros.grit, 0, 100, 50),
    };
  }

  const clean: SynthPatch = {
    schemaVersion: 1,
    id,
    name,
    ...(presetId !== undefined ? { presetId } : {}),
    ...(dirty !== undefined ? { dirty } : {}),
    mode,
    osc1Wave,
    osc1Semi,
    osc1Cents,
    osc1Level,
    osc1Pw,
    osc2Wave,
    osc2Semi,
    osc2Cents,
    osc2Level,
    subOctave,
    subLevel,
    noiseLevel,
    analogDrift,
    wtBank,
    wtPos,
    wtWarp,
    fmAlgorithm,
    fmRatio1,
    fmIndex1,
    fmRatio2,
    fmIndex2,
    fmFeedback,
    fmModDecay,
    additivePartials: additivePartials.length === 16 ? additivePartials : createBaseSynthPatch().additivePartials,
    additiveTilt,
    additiveEvenOdd,
    filterType,
    filterCutoff,
    filterQ,
    filterKeyTrack,
    filterDrive,
    filterEnvAmount,
    ampEnv,
    filterEnv,
    lfo1,
    lfo2,
    modMatrix,
    voiceMode,
    maxPolyphony,
    unisonVoices,
    unisonDetune,
    unisonSpread,
    glideMs,
    velToAmp,
    velToFilter,
    masterGain,
    macros,
  };

  const byteLen = new TextEncoder().encode(JSON.stringify(clean)).byteLength;
  if (byteLen > MAX_SYNTH_PATCH_BYTES) {
    errors.push(`${prefix}: serialized payload exceeds ${MAX_SYNTH_PATCH_BYTES} bytes`);
  }

  return errors.length === 0 ? { ok: true, value: clean, errors: [] } : { ok: false, errors };
}

export interface EffectiveSynthParams {
  filterCutoff: number;
  filterQ: number;
  filterDrive: number;
  osc2Level: number;
  osc2Cents: number;
  subLevel: number;
  noiseLevel: number;
  wtPos: number;
  fmIndex1: number;
  unisonDetune: number;
  lfo1RateHz: number;
  ampAttack: number;
  ampDecay: number;
  ampRelease: number;
  filterAttack: number;
  filterDecay: number;
  filterRelease: number;
}

function formatSigned(delta: number, unit: string, decimals = 2): string {
  const sign = delta > 0 ? "+" : delta < 0 ? "-" : "±";
  const abs = Math.abs(delta);
  if (unit === "Hz" && abs >= 1000) {
    return `${sign}${(abs / 1000).toFixed(2)} kHz`;
  }
  const num = decimals === 0 ? Math.round(abs).toString() : abs.toFixed(decimals);
  return `${sign}${num}${unit ? ` ${unit}` : ""}`;
}

function formatVal(val: number, unit: string, decimals = 2): string {
  if (unit === "Hz" && val >= 1000) {
    return `${(val / 1000).toFixed(2)} kHz`;
  }
  const num = decimals === 0 ? Math.round(val).toString() : val.toFixed(decimals);
  return `${num}${unit ? ` ${unit}` : ""}`;
}

export function resolveEffectiveSynthParams(patch: SynthPatch): EffectiveSynthParams {
  const m = patch.macros;
  const bNorm = (clampNum(m.brightness, 0, 100) - 50) / 50;
  const wNorm = (clampNum(m.warmth, 0, 100) - 50) / 50;
  const moNorm = (clampNum(m.motion, 0, 100) - 50) / 50;
  const aNorm = (clampNum(m.attack, 0, 100) - 50) / 50;
  const sNorm = (clampNum(m.space, 0, 100) - 50) / 50;
  const gNorm = (clampNum(m.grit, 0, 100) - 50) / 50;

  // Exponential cutoff scaling for brightness macro (+/- 2.2 octaves)
  const filterCutoff = clampNum(patch.filterCutoff * Math.pow(2, bNorm * 2.2), 20, 20000);
  const osc2Level = clampNum(patch.osc2Level + bNorm * 0.25, 0, 1);
  const fmIndex1 = clampNum(patch.fmIndex1 + bNorm * 2.4, 0, 12);

  const filterDrive = clampNum(patch.filterDrive + wNorm * 0.35 + gNorm * 0.45, 0, 1);
  const subLevel = clampNum(patch.subLevel + wNorm * 0.3, 0, 1);
  const filterQ = clampNum(patch.filterQ + wNorm * 1.8, 0.3, 18);

  const unisonDetune = clampNum(patch.unisonDetune + moNorm * 18, 0, 50);
  const wtPos = clampNum(patch.wtPos + moNorm * 0.35, 0, 1);
  const lfo1RateHz = clampNum(patch.lfo1.rateHz * Math.pow(2, moNorm * 1.5), 0.05, 25);

  const ampAttack = clampNum(patch.ampEnv.attack + aNorm * 0.25, 0.001, 5);
  const filterAttack = clampNum(patch.filterEnv.attack + aNorm * 0.2, 0.001, 5);
  const filterDecay = clampNum(patch.filterEnv.decay + aNorm * 0.35, 0.005, 8);

  const ampRelease = clampNum(patch.ampEnv.release + sNorm * 0.65, 0.005, 8);
  const ampDecay = clampNum(patch.ampEnv.decay + sNorm * 0.45, 0.005, 8);
  const filterRelease = clampNum(patch.filterEnv.release + sNorm * 0.55, 0.005, 8);

  const noiseLevel = clampNum(patch.noiseLevel + gNorm * 0.2, 0, 1);
  const osc2Cents = clampNum(patch.osc2Cents + gNorm * 14, -100, 100);

  return {
    filterCutoff,
    filterQ,
    filterDrive,
    osc2Level,
    osc2Cents,
    subLevel,
    noiseLevel,
    wtPos,
    fmIndex1,
    unisonDetune,
    lfo1RateHz,
    ampAttack,
    ampDecay,
    ampRelease,
    filterAttack,
    filterDecay,
    filterRelease,
  };
}

export function explainSynthMacros(patch: SynthPatch): SynthMacroExplanation[] {
  const eff = resolveEffectiveSynthParams(patch);
  const m = patch.macros;
  const mk = (
    param: string,
    label: string,
    unit: string,
    base: number,
    effective: number,
    decimals = 2,
  ): SynthMacroTargetDelta => ({
    param,
    label,
    unit,
    base,
    effective,
    delta: effective - base,
    formattedDelta: formatSigned(effective - base, unit, decimals),
    formattedEffective: formatVal(effective, unit, decimals),
  });

  const all: SynthMacroExplanation[] = [
    {
      id: "brightness",
      label: "Brightness",
      value: Math.round(m.brightness),
      norm: (m.brightness - 50) / 50,
      targets: [
        mk("filterCutoff", "Filter Cutoff", "Hz", patch.filterCutoff, eff.filterCutoff, 0),
        patch.mode === "fm"
          ? mk("fmIndex1", "FM Index", "", patch.fmIndex1, eff.fmIndex1, 2)
          : mk("osc2Level", "Osc 2 Mix", "%", patch.osc2Level * 100, eff.osc2Level * 100, 0),
      ],
    },
    {
      id: "warmth",
      label: "Warmth",
      value: Math.round(m.warmth),
      norm: (m.warmth - 50) / 50,
      targets: [
        mk("subLevel", "Sub Level", "%", patch.subLevel * 100, eff.subLevel * 100, 0),
        mk("filterQ", "Resonance Q", "", patch.filterQ, eff.filterQ, 1),
        mk("filterDrive", "Drive", "%", patch.filterDrive * 100, eff.filterDrive * 100, 0),
      ],
    },
    {
      id: "motion",
      label: "Motion",
      value: Math.round(m.motion),
      norm: (m.motion - 50) / 50,
      targets: [
        patch.mode === "wavetable"
          ? mk("wtPos", "WT Morph", "%", patch.wtPos * 100, eff.wtPos * 100, 0)
          : mk("lfo1RateHz", "LFO 1 Rate", "Hz", patch.lfo1.rateHz, eff.lfo1RateHz, 2),
        mk("unisonDetune", "Unison Detune", "ct", patch.unisonDetune, eff.unisonDetune, 1),
      ],
    },
    {
      id: "attack",
      label: "Shape / Snap",
      value: Math.round(m.attack),
      norm: (m.attack - 50) / 50,
      targets: [
        mk("ampAttack", "Amp Attack", "s", patch.ampEnv.attack, eff.ampAttack, 3),
        mk("filterDecay", "Filter Decay", "s", patch.filterEnv.decay, eff.filterDecay, 2),
      ],
    },
    {
      id: "space",
      label: "Body / Tail",
      value: Math.round(m.space),
      norm: (m.space - 50) / 50,
      targets: [
        mk("ampRelease", "Amp Release", "s", patch.ampEnv.release, eff.ampRelease, 2),
        mk("ampDecay", "Amp Decay", "s", patch.ampEnv.decay, eff.ampDecay, 2),
      ],
    },
    {
      id: "grit",
      label: "Grit / Edge",
      value: Math.round(m.grit),
      norm: (m.grit - 50) / 50,
      targets: [
        mk("filterDrive", "Filter Drive", "%", patch.filterDrive * 100, eff.filterDrive * 100, 0),
        mk("noiseLevel", "Noise Floor", "%", patch.noiseLevel * 100, eff.noiseLevel * 100, 0),
        mk("osc2Cents", "Osc 2 Detune", "ct", patch.osc2Cents, eff.osc2Cents, 1),
      ],
    },
  ];
  for (const macro of all) {
    macro.targets = macro.targets.filter(({param}) => {
      if (param === "osc2Level" || param === "osc2Cents") return patch.mode === "subtractive" || patch.mode === "wavetable";
      if (param === "subLevel") return patch.mode === "subtractive";
      if (param === "unisonDetune") return patch.unisonVoices > 1;
      if (param === "lfo1RateHz") return !patch.lfo1.sync && patch.modMatrix.some(r => r.source === "lfo1" && !r.bypass && r.depth && r.dest !== "none");
      return true;
    });
  }
  return all;
}

export function computeAdditiveSpectrum(
  partials: readonly number[],
  tilt: number,
  evenOdd: number,
  fundamentalHz = 261.63,
  sampleRate = 48000,
): number[] {
  const out: number[] = [];
  const nyquistCap = 0.45 * sampleRate;
  for (let i = 0; i < 16; i++) {
    const k = i + 1;
    if (k * fundamentalHz >= nyquistCap) {
      out.push(0);
      continue;
    }
    const base = clampNum(partials[i] ?? 0, 0, 1);
    const tiltFactor = Math.pow(k, tilt * 0.85);
    const isEven = k % 2 === 0;
    const eoFactor = isEven
      ? clampNum(1 + evenOdd * 0.9, 0.05, 1.9)
      : clampNum(1 - evenOdd * 0.9, 0.05, 1.9);
    out.push(clampNum(base * tiltFactor * eoFactor, 0, 1.5));
  }
  const peak = Math.max(0.001, ...out);
  return out.map((v) => v / Math.max(1, peak));
}

export function computePreviewSpectrum(patch: SynthPatch): number[] {
  const eff = resolveEffectiveSynthParams(patch);
  if (patch.mode === "additive") {
    return computeAdditiveSpectrum(patch.additivePartials, patch.additiveTilt, patch.additiveEvenOdd);
  }
  const bars: number[] = [];
  for (let i = 0; i < 16; i++) {
    const k = i + 1;
    let amp = 0;
    if (patch.mode === "subtractive") {
      const w = patch.osc1Wave;
      if (w === "sine") amp = k === 1 ? 1 : 0.02;
      else if (w === "triangle") amp = k % 2 === 1 ? 1 / (k * k) : 0.02;
      else if (w === "square") amp = k % 2 === 1 ? 1 / k : 0.03;
      else if (w === "pwm") amp = Math.abs(Math.sin(Math.PI * k * patch.osc1Pw)) / k;
      else amp = 1 / k;
      amp = amp * patch.osc1Level + (1 / (k * 1.4)) * eff.osc2Level * 0.6;
    } else if (patch.mode === "wavetable") {
      const pos = eff.wtPos;
      if (patch.wtBank === "vocal-formant") {
        const f1 = 2 + pos * 3;
        const f2 = 6 + pos * 5;
        amp = Math.exp(-Math.pow(k - f1, 2) / 3.2) + 0.7 * Math.exp(-Math.pow(k - f2, 2) / 4.5);
      } else if (patch.wtBank === "glass-harmonic") {
        amp = (k === 1 ? 1 : 0.18 + 0.6 * Math.abs(Math.sin(k * (1.2 + pos * 2.1)))) / Math.pow(k, 0.55);
      } else if (patch.wtBank === "warm-analog") {
        amp = (1 / Math.pow(k, 0.8 + (1 - pos) * 0.9)) * (k % 2 === 1 ? 1 : 0.4 + 0.6 * pos);
      } else {
        amp = (1 - pos) * (k === 1 ? 1 : 0.05) + pos * (1 / k);
      }
    } else {
      // FM approximate Bessel-like sideband spread
      const idx = eff.fmIndex1;
      const spread = Math.max(0.8, idx * 1.2 + 0.5);
      amp = Math.exp(-Math.pow((k - 1) / spread, 1.5)) * (0.45 + 0.55 * Math.abs(Math.cos(k * patch.fmRatio1)));
    }
    bars.push(clampNum(amp, 0, 1));
  }
  const max = Math.max(0.001, ...bars);
  return bars.map((b) => clampNum(b / max, 0, 1));
}

export function lfoSyncToHz(div: LfoSyncDivision, bpm = 120): number {
  const safeBpm = clampNum(bpm, 30, 300);
  const beatsPerSec = safeBpm / 60;
  switch (div) {
    case "1/1": return beatsPerSec / 4;
    case "1/2": return beatsPerSec / 2;
    case "1/4": return beatsPerSec;
    case "1/8": return beatsPerSec * 2;
    case "1/8d": return (beatsPerSec * 4) / 3;
    case "1/16": return beatsPerSec * 4;
  }
}

// Per-context caches for deterministic noise, soft-clipper, and band-limited PeriodicWaves
const noiseCache = new WeakMap<BaseAudioContext, AudioBuffer>();
const shNoiseCache = new WeakMap<BaseAudioContext, AudioBuffer>();
const wtWaveCache = new WeakMap<BaseAudioContext, Map<string, PeriodicWave>>();

function getSeededNoiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  const cached = noiseCache.get(ctx);
  if (cached) return cached;
  const len = Math.max(4096, Math.floor(ctx.sampleRate * 1.5));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let state = 0x51a7c3d9;
  for (let i = 0; i < len; i++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    data[i] = (state / 0xffffffff) * 2 - 1;
  }
  noiseCache.set(ctx, buf);
  return buf;
}

function getSampleHoldBuffer(ctx: BaseAudioContext): AudioBuffer {
  const cached = shNoiseCache.get(ctx);
  if (cached) return cached;
  const steps = 64;
  const samplesPerStep = Math.max(64, Math.floor(ctx.sampleRate / 16));
  const buf = ctx.createBuffer(1, steps * samplesPerStep, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let state = 0x2f6e2b1;
  for (let s = 0; s < steps; s++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const val = (state / 0xffffffff) * 2 - 1;
    const offset = s * samplesPerStep;
    for (let j = 0; j < samplesPerStep; j++) {
      data[offset + j] = val;
    }
  }
  shNoiseCache.set(ctx, buf);
  return buf;
}

function makeDriveCurve(amount: number): Float32Array<ArrayBuffer> {
  const n = 256;
  const curve = new Float32Array(new ArrayBuffer(n * 4));
  const k = 1 + clampNum(amount, 0, 1) * 14;
  const norm = Math.tanh(k);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / (n - 1) - 1;
    curve[i] = Math.tanh(k * x) / norm;
  }
  return curve;
}

function buildWavetablePeriodicWave(
  ctx: BaseAudioContext,
  bank: WavetableBankId,
  frameIndex: number,
  octaveBand: number,
  warp: number,
): PeriodicWave {
  let map = wtWaveCache.get(ctx);
  if (!map) {
    map = new Map();
    wtWaveCache.set(ctx, map);
  }
  const warpBucket = clampNum(warp, 0, 1);
  const key = `${bank}:${frameIndex}:${octaveBand}:${warpBucket}`;
  const existing = map.get(key);
  if (existing) return existing;

  const bandBaseHz = 55 * Math.pow(2, octaveBand);
  const maxK = Math.max(2, Math.min(64, Math.floor((0.45 * ctx.sampleRate) / bandBaseHz)));
  const real = new Float32Array(maxK + 1);
  const imag = new Float32Array(maxK + 1);
  const pos = frameIndex / 7; // 0..1 across 8 frames
  const rollStart = Math.max(2, Math.floor(maxK * 0.8));

  for (let k = 1; k <= maxK; k++) {
    let amp = 0;
    if (bank === "basic-shapes") {
      // Morph sine -> triangle -> saw -> pulse
      const sine = k === 1 ? 1 : 0;
      const tri = k % 2 === 1 ? (1 / (k * k)) * (k % 4 === 1 ? 1 : -1) : 0;
      const saw = 1 / k;
      const sq = k % 2 === 1 ? 1 / k : 0;
      if (pos < 0.33) {
        const t = pos / 0.33;
        amp = sine * (1 - t) + tri * t;
      } else if (pos < 0.66) {
        const t = (pos - 0.33) / 0.33;
        amp = tri * (1 - t) + saw * t;
      } else {
        const t = (pos - 0.66) / 0.34;
        amp = saw * (1 - t) + sq * t;
      }
    } else if (bank === "vocal-formant") {
      const f1 = 2 + pos * 3.5;
      const f2 = 5.5 + pos * 6.5;
      amp =
        (Math.exp(-Math.pow(k - f1, 2) / 3.0) + 0.75 * Math.exp(-Math.pow(k - f2, 2) / 4.2)) /
        Math.pow(k, 0.25);
    } else if (bank === "glass-harmonic") {
      const bell = Math.abs(Math.sin(k * (1.15 + pos * 2.25)));
      amp = (k === 1 ? 1 : 0.72 * bell) / Math.pow(k, 0.55);
    } else {
      // warm-analog
      const slope = 0.85 + (1 - pos) * 1.1;
      const evenScale = 0.25 + 0.75 * pos;
      amp = (1 / Math.pow(k, slope)) * (k % 2 === 0 ? evenScale : 1);
    }

    if (warp > 0.01) {
      amp *= 1 + warp * 0.45 * Math.sin(k * (1 + warp * 3));
    }

    // Raised-cosine Nyquist roll-off above 0.8 * maxK
    if (k > rollStart && maxK > rollStart) {
      const r = (k - rollStart) / (maxK - rollStart);
      amp *= 0.5 * (1 + Math.cos(Math.PI * r));
    }
    imag[k] = amp;
  }

  const wave = ctx.createPeriodicWave(real, imag, { disableNormalization: false });
  if (map.size >= 128) map.delete(map.keys().next().value!);
  map.set(key, wave);
  return wave;
}

function buildAdditivePeriodicWave(
  ctx: BaseAudioContext,
  partials: readonly number[],
  tilt: number,
  evenOdd: number,
  fundamentalHz: number,
): PeriodicWave {
  const spec = computeAdditiveSpectrum(partials, tilt, evenOdd, fundamentalHz, ctx.sampleRate);
  const real = new Float32Array(17);
  const imag = new Float32Array(17);
  for (let i = 0; i < 16; i++) {
    imag[i + 1] = spec[i] ?? 0;
  }

  return ctx.createPeriodicWave(real, imag, { disableNormalization: false });
}

function deterministicDriftCents(pitch: number, when: number, amount: number): number {
  if (amount <= 0.001) return 0;
  const seed = Math.sin(pitch * 12.9898 + Math.round(when * 100) * 78.233) * 43758.5453;
  const frac = seed - Math.floor(seed);
  return (frac * 2 - 1) * amount * 7.5;
}

// One cycle of each free-running LFO. Buffer offsets select the phase at
// note-on without starting an oscillator at time zero for every future note.
const lfoCache = new WeakMap<BaseAudioContext, Map<LfoWaveform, AudioBuffer>>();
function lfoBuffer(ctx: BaseAudioContext, shape: LfoWaveform): AudioBuffer {
  if (shape === "sample-hold") return getSampleHoldBuffer(ctx);
  let map = lfoCache.get(ctx);
  if (!map) lfoCache.set(ctx, map = new Map());
  const existing = map.get(shape);
  if (existing) return existing;
  const buf = ctx.createBuffer(1, 8192, 8192);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    const phase = i / data.length;
    data[i] = shape === "sine" ? Math.sin(phase * 2 * Math.PI)
      : shape === "triangle" ? 1 - 4 * Math.abs(phase - .5)
      : shape === "square" ? (phase < .5 ? 1 : -1) : 2 * phase - 1;
  }
  map.set(shape, buf);
  return buf;
}

export function supportsModRoute(patch: SynthPatch, source: ModSource, dest: ModDestination): boolean {
  if (dest === "lfo1Rate" || dest === "lfo2Rate") {
    // Disallow recursive rate modulation and preserve clock divisions.
    return !patch[dest === "lfo1Rate" ? "lfo1" : "lfo2"].sync && source !== "lfo1" && source !== "lfo2";
  }
  if (dest === "osc2Pitch" || dest === "oscMix") return patch.mode === "subtractive" || patch.mode === "wavetable";
  if (dest === "wtPos") return patch.mode === "wavetable";
  if (dest === "fmIndex") return patch.mode === "fm";
  if (dest === "unisonDetune") return patch.unisonVoices > 1;
  return true;
}

export function renderSynthVoice(
  ctx: BaseAudioContext,
  dest: AudioNode,
  patch: SynthPatch,
  opts: SynthVoiceRenderOptions,
): SynthVoiceHandle {
  const eff = resolveEffectiveSynthParams(patch);
  const at = Math.max(ctx.currentTime, opts.when);
  const noteOff = at + Math.max(0.001, opts.durationSec);
  const end = noteOff + eff.ampRelease + 0.01;
  const vel = clampNum(opts.velocity, 0, 1);
  const baseHz = midiToHz(opts.pitch);
  const bpm = opts.bpm ?? 120;
  const timeline = opts.phaseTick === undefined ? at : opts.phaseTick / 480 * 60 / bpm;
  const drift = deterministicDriftCents(opts.pitch, timeline, patch.analogDrift);
  const legato = opts.legatoOverlap && patch.voiceMode === "legato";
  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [];
  const add = <T extends AudioNode>(node: T): T => { nodes.push(node); return node; };
  const gain = (value: number) => {
    const node = add(ctx.createGain());
    node.gain.value = value;
    return node;
  };
  function start(src: AudioScheduledSourceNode, offset = 0) {
    if ("buffer" in src) (src as AudioBufferSourceNode).start(at, offset);
    else src.start(at);
    src.stop(end);
    sources.push(src);
  }

  // Truncate each ramp at gate-off. An early release must never schedule a
  // second attack or jump to sustain. Ordinary MIDI key-up uses the same ADSR.
  const releases: ((time: number) => void)[] = [];
  function envelope(param: AudioParam, attack: number, decay: number, sustain: number, release: number, peak: number) {
    const a = legato ? 0.006 : attack;
    const top = legato ? sustain : 1;
    const level = (t: number) => t < a ? peak * top * t / a
      : peak * (top + (sustain - top) * Math.min(1, (t - a) / decay));
    const gate = noteOff - at;
    param.setValueAtTime(0, at);
    if (gate > a) param.linearRampToValueAtTime(peak * top, at + a);
    if (gate > a + decay) param.linearRampToValueAtTime(peak * sustain, at + a + decay);
    param.linearRampToValueAtTime(level(gate), noteOff);
    param.linearRampToValueAtTime(0, noteOff + release);
    releases.push(time => {
      if (typeof param.cancelAndHoldAtTime === "function") param.cancelAndHoldAtTime(time);
      else {
        param.cancelScheduledValues(time);
        param.linearRampToValueAtTime(level(time - at), time);
      }
      param.linearRampToValueAtTime(0, time + release);
    });
  }

  const routes = patch.modMatrix.filter(r => !r.bypass && r.depth !== 0 && r.source !== "none"
    && r.dest !== "none" && supportsModRoute(patch, r.source, r.dest));
  const controls = new Map<ModSource, AudioNode>();
  function control(source: ModSource): AudioNode {
    const existing = controls.get(source);
    if (existing) return existing;
    let node: AudioNode;
    if (source === "lfo1" || source === "lfo2") {
      const cfg = patch[source];
      const rate = cfg.sync ? lfoSyncToHz(cfg.syncDiv, bpm) : source === "lfo1" ? eff.lfo1RateHz : cfg.rateHz;
      const src = add(ctx.createBufferSource());
      src.buffer = lfoBuffer(ctx, cfg.waveform);
      src.loop = true;
      const speed = cfg.waveform === "sample-hold" ? rate * src.buffer.duration / 64 : rate;
      src.playbackRate.value = speed;
      modulate(source === "lfo1" ? "lfo1Rate" : "lfo2Rate", src.playbackRate, speed * .8);
      start(src, cfg.retrigger ? 0 : (timeline * speed) % src.buffer.duration);
      node = src;
      if (cfg.delaySec > 0) {
        const fade = gain(0);
        fade.gain.setValueAtTime(0, at);
        fade.gain.linearRampToValueAtTime(1, at + cfg.delaySec);
        src.connect(fade);
        node = fade;
      }
    } else {
      const src = add(ctx.createConstantSource());
      if (source === "filterEnv") {
        envelope(src.offset, eff.filterAttack, eff.filterDecay, patch.filterEnv.sustain, eff.filterRelease, 1);
      } else if (source === "ampEnv") {
        envelope(src.offset, eff.ampAttack, eff.ampDecay, patch.ampEnv.sustain, eff.ampRelease, 1);
      } else {
        src.offset.value = source === "velocity" ? vel : source === "keyTrack" ? clampNum((opts.pitch - 60) / 36, -1, 1)
          : clampNum((source === "modWheel" ? opts.modWheel : opts.aftertouch) ?? 0, 0, 1);
      }
      start(src);
      node = src;
    }
    controls.set(source, node);
    return node;
  }

  // Normalize summed absolute depths, so stacking twelve identical routes
  // cannot defeat the destination's range or open the amp after key-up.
  const buses = new Map<ModDestination, AudioNode>();
  function modulate(key: ModDestination, param: AudioParam, range: number) {
    if (!range) return;
    let bus = buses.get(key);
    if (!bus) {
      const rows = routes.filter(r => r.dest === key);
      if (!rows.length) return;
      const total = Math.max(1, rows.reduce((n, r) => n + Math.abs(r.depth), 0));
      bus = gain(1);
      buses.set(key, bus);
      for (const row of rows) control(row.source).connect(gain(row.depth / total)).connect(bus);
    }
    bus.connect(gain(range)).connect(param);
  }

  const mix = gain(1);
  const filter = add(ctx.createBiquadFilter());
  if (eff.filterDrive > 0) {
    const shaper = add(ctx.createWaveShaper());
    shaper.curve = makeDriveCurve(eff.filterDrive);
    shaper.oversample = "2x";
    mix.connect(shaper).connect(filter);
  } else mix.connect(filter);

  filter.type = patch.filterType;
  const cut = eff.filterCutoff * 2 ** (((opts.pitch - 60) / 12) * patch.filterKeyTrack + (vel - .5) * 2.2 * patch.velToFilter);
  filter.frequency.value = clampNum(cut, 20, ctx.sampleRate * .45);
  filter.Q.value = eff.filterQ;
  modulate("filterCutoff", filter.detune, 3000);
  modulate("filterQ", filter.Q, Math.min(6, eff.filterQ - .1, 19 - eff.filterQ));
  if (patch.filterEnvAmount) control("filterEnv").connect(gain(4200 * patch.filterEnvAmount)).connect(filter.detune);
  const tremolo = gain(1);
  modulate("ampGain", tremolo.gain, .65);
  const amp = gain(0);
  const peak = patch.masterGain * (1 - patch.velToAmp + patch.velToAmp * vel) * .28;
  envelope(amp.gain, eff.ampAttack, eff.ampDecay, patch.ampEnv.sustain, eff.ampRelease, peak);
  const pan = add(ctx.createStereoPanner());
  modulate("pan", pan.pan, 1);
  filter.connect(tremolo).connect(amp).connect(pan).connect(dest);

  const glide = opts.prevPitch != null && (patch.voiceMode === "mono" || legato) ? patch.glideMs / 1000 : 0;
  const startHz = glide && opts.prevPitch != null ? midiToHz(opts.prevPitch) : baseHz;
  const limit = ctx.sampleRate * .45;
  const count = Math.max(1, Math.min(4, Math.round(patch.unisonVoices)));

  // A shared position signal scans all eight frames with triangular weights.
  // For an unmoving table only the two adjacent oscillators are needed.
  const scan = patch.mode === "wavetable" && routes.some(r => r.dest === "wtPos");
  const weights: { index: number; value: number; signal?: AudioNode }[] = [];
  if (patch.mode === "wavetable") {
    const position = scan ? add(ctx.createConstantSource()) : undefined;
    if (position) {
      position.offset.value = 2 * eff.wtPos - 1;
      modulate("wtPos", position.offset, 2);
      start(position);
    }
    for (let index = 0; index < 8; index++) {
      const weight = (pos: number) => Math.max(0, 1 - Math.abs(pos * 7 - index)) * patch.osc1Level;
      if (position) {
        const shape = add(ctx.createWaveShaper());
        shape.curve = Float32Array.from({length: 225}, (_, j) => weight(j / 224));
        position.connect(shape);
        weights.push({index, value: 0, signal: shape});
      } else if (weight(eff.wtPos)) weights.push({index, value: weight(eff.wtPos)});
    }
  }

  for (let u = 0; u < count; u++) {
    const pos = count === 1 ? 0 : 2 * u / (count - 1) - 1;
    const layer = gain(1 / count);
    const stereo = add(ctx.createStereoPanner());
    stereo.pan.value = pos * patch.unisonSpread;
    layer.connect(stereo).connect(mix);
    const tune = (semi: number, cents: number) => 2 ** ((100 * semi + cents + drift + pos * eff.unisonDetune) / 1200);
    const ratio1 = tune(patch.osc1Semi, patch.osc1Cents);
    const ratio2 = tune(patch.osc2Semi, eff.osc2Cents);
    const makeOsc = (ratio: number, wave: SubOscWave | PeriodicWave, target: "osc1Pitch" | "osc2Pitch", spread = true) => {
      const osc = add(ctx.createOscillator());
      if (typeof wave !== "string") osc.setPeriodicWave(wave);
      else if (wave === "pwm") {
        // DC-free Fourier pulse. Both oscillators share the pulse width.
        const real = new Float32Array(65), imag = new Float32Array(65);
        for (let k = 1; k <= 64; k++) real[k] = Math.sin(Math.PI * patch.osc1Pw * k) / k;
        osc.setPeriodicWave(ctx.createPeriodicWave(real, imag));
      } else osc.type = wave as OscillatorType;
      osc.frequency.setValueAtTime(clampNum(startHz * ratio, 1, limit), at);
      if (glide) osc.frequency.exponentialRampToValueAtTime(clampNum(baseHz * ratio, 1, limit), at + glide);
      modulate(target, osc.detune, 120);
      if (spread) modulate("unisonDetune", osc.detune, pos * 25);
      start(osc);
      return osc;
    };
    const primary = gain(1);
    primary.connect(layer);
    if (patch.mode === "subtractive" || patch.mode === "wavetable") {
      modulate("oscMix", primary.gain, -.8);
      if (eff.osc2Level > 0) {
        const secondary = gain(eff.osc2Level);
        modulate("oscMix", secondary.gain, eff.osc2Level * .8);
        makeOsc(ratio2, patch.osc2Wave, "osc2Pitch").connect(secondary).connect(layer);
      }
    }
    if (patch.mode === "subtractive") {
      makeOsc(ratio1, patch.osc1Wave, "osc1Pitch").connect(gain(patch.osc1Level)).connect(primary);
      if (!u && eff.subLevel) {
        makeOsc(2 ** patch.subOctave, "sine", "osc1Pitch", false).connect(gain(eff.subLevel * .85)).connect(mix);
      }
    } else if (patch.mode === "wavetable") {
      const band = clampNum(Math.ceil(Math.log2(Math.max(55, baseHz * ratio1) / 55)), 0, 9);
      for (const frame of weights) {
        const wave = buildWavetablePeriodicWave(ctx, patch.wtBank, frame.index, band, patch.wtWarp);
        const level = gain(frame.value);
        frame.signal?.connect(level.gain);
        makeOsc(ratio1, wave, "osc1Pitch").connect(level).connect(primary);
      }
    } else if (patch.mode === "additive") {
      const wave = buildAdditivePeriodicWave(ctx, patch.additivePartials, patch.additiveTilt, patch.additiveEvenOdd, baseHz * ratio1);
      makeOsc(ratio1, wave, "osc1Pitch").connect(gain(patch.osc1Level)).connect(primary);
    } else {
      const carrier = makeOsc(ratio1, "sine", "osc1Pitch");
      carrier.connect(gain(patch.osc1Level)).connect(primary);
      const mod1 = makeOsc(ratio1 * patch.fmRatio1, "sine", "osc1Pitch");
      // Reserve Nyquist headroom for sidebands and feedback. This reduces
      // aliasing on high notes without claiming perfectly band-limited FM.
      const cHz = Math.max(startHz, baseHz) * ratio1;
      const headroom = Math.max(0, limit - cHz);
      function depth(ratio: number, index: number, first: boolean) {
        const hz = cHz * ratio;
        const budget = Math.min(headroom, Math.max(0, limit - hz)) * .4;
        const peak = Math.min(budget, hz * index);
        const amount = gain(peak);
        if (first) modulate("fmIndex", amount.gain, Math.min(budget * .5, hz * 4));
        const decay = gain(1);
        decay.gain.setValueAtTime(1, at);
        decay.gain.exponentialRampToValueAtTime(.12, at + patch.fmModDecay);
        amount.connect(decay);
        return {amount, decay};
      }
      const a = depth(patch.fmRatio1, eff.fmIndex1, true);
      mod1.connect(a.amount);
      a.decay.connect(carrier.frequency);
      if (patch.fmFeedback > 0) {
        const delay = add(ctx.createDelay(.05));
        delay.delayTime.value = Math.max(128 / ctx.sampleRate, .003);
        const fb = gain(Math.min(headroom * .15, patch.fmFeedback * cHz * .65));
        mod1.connect(delay).connect(fb).connect(mod1.frequency);
      }
      if (patch.fmIndex2 > 0) {
        const b = depth(patch.fmRatio2, patch.fmIndex2, false);
        makeOsc(ratio1 * patch.fmRatio2, "sine", "osc1Pitch").connect(b.amount);
        b.decay.connect(patch.fmAlgorithm === "series" ? mod1.frequency : carrier.frequency);
      }
    }
  }
  if (eff.noiseLevel) {
    const noise = add(ctx.createBufferSource());
    noise.buffer = getSeededNoiseBuffer(ctx);
    noise.loop = true;
    noise.connect(gain(eff.noiseLevel * .25)).connect(mix);
    start(noise);
  }

  const cancel = createCancelFn(ctx, sources, nodes, amp, at, opts.onEnded);
  let off = noteOff;
  let stopped = false;
  return {
    end,
    release(when) {
      const t = Math.max(ctx.currentTime, when, at);
      if (!stopped && t < off) {
        off = t;
        for (const release of releases) release(t);
        this.end = t + eff.ampRelease + .01;
        for (const src of sources) src.stop(this.end);
      }
      return this.end;
    },
    stop(when) {
      stopped = true;
      cancel(when);
    },
  };
}
