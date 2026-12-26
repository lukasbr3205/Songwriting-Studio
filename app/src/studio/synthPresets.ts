import {
  cloneSynthPatch,
  createBaseSynthPatch,
  validateSynthPatch,
  type SynthPatch,
} from "../audio/synthEngine.ts";

export const SYNTH_USER_PATCHES_STORAGE_KEY = "ss-synth-user-patches-v1";

export interface SynthFactoryPresetMeta {
  id: string;
  name: string;
  category: "Keys" | "Bass" | "Pad" | "Lead" | "Bell" | "Organ";
  summary: string;
  patch: SynthPatch;
}

export const SYNTH_FACTORY_PRESETS: readonly SynthFactoryPresetMeta[] = [
  {
    id: "factory:warm-keys",
    name: "Warm Keys",
    category: "Keys",
    summary: "Soft triangle/saw electric keys with gentle velocity filter warmth.",
    patch: createBaseSynthPatch({
      id: "factory:warm-keys",
      presetId: "factory:warm-keys",
      name: "Warm Keys",
      mode: "subtractive",
      osc1Wave: "triangle",
      osc1Semi: 0,
      osc1Cents: 0,
      osc1Level: 0.78,
      osc2Wave: "sawtooth",
      osc2Semi: 0,
      osc2Cents: 5,
      osc2Level: 0.28,
      subOctave: -1,
      subLevel: 0.12,
      noiseLevel: 0,
      analogDrift: 0.18,
      filterType: "lowpass",
      filterCutoff: 2400,
      filterQ: 1.1,
      filterKeyTrack: 0.55,
      filterDrive: 0.12,
      filterEnvAmount: 0.45,
      ampEnv: { attack: 0.008, decay: 0.42, sustain: 0.48, release: 0.28 },
      filterEnv: { attack: 0.012, decay: 0.36, sustain: 0.25, release: 0.25 },
      lfo1: { waveform: "sine", sync: false, rateHz: 0.8, syncDiv: "1/4", delaySec: 0, retrigger: false },
      modMatrix: [
        { id: "wk-1", source: "lfo1", dest: "osc2Pitch", depth: 0.08 },
        { id: "wk-2", source: "velocity", dest: "filterCutoff", depth: 0.38 },
      ],
      voiceMode: "poly",
      maxPolyphony: 8,
      unisonVoices: 1,
      unisonDetune: 6,
      unisonSpread: 0.3,
      glideMs: 0,
      velToAmp: 0.8,
      velToFilter: 0.6,
      masterGain: 0.76,
    }),
  },
  {
    id: "factory:rounded-bass",
    name: "Rounded Bass",
    category: "Bass",
    summary: "Punchy mono sub/saw bass with legato glide and warm low-pass snap.",
    patch: createBaseSynthPatch({
      id: "factory:rounded-bass",
      presetId: "factory:rounded-bass",
      name: "Rounded Bass",
      mode: "subtractive",
      osc1Wave: "sawtooth",
      osc1Semi: -12,
      osc1Cents: 0,
      osc1Level: 0.72,
      osc2Wave: "triangle",
      osc2Semi: -12,
      osc2Cents: 3,
      osc2Level: 0.55,
      subOctave: -1,
      subLevel: 0.48,
      noiseLevel: 0.02,
      analogDrift: 0.12,
      filterType: "lowpass",
      filterCutoff: 680,
      filterQ: 2.6,
      filterKeyTrack: 0.35,
      filterDrive: 0.28,
      filterEnvAmount: 0.62,
      ampEnv: { attack: 0.004, decay: 0.24, sustain: 0.62, release: 0.11 },
      filterEnv: { attack: 0.005, decay: 0.2, sustain: 0.22, release: 0.12 },
      modMatrix: [
        { id: "rb-1", source: "velocity", dest: "filterCutoff", depth: 0.45 },
        { id: "rb-2", source: "keyTrack", dest: "filterQ", depth: -0.12 },
      ],
      voiceMode: "legato",
      maxPolyphony: 1,
      unisonVoices: 1,
      unisonDetune: 4,
      unisonSpread: 0,
      glideMs: 45,
      velToAmp: 0.7,
      velToFilter: 0.65,
      masterGain: 0.82,
    }),
  },
  {
    id: "factory:airy-vocal-pad",
    name: "Airy Vocal-Support Pad",
    category: "Pad",
    summary: "Wide vocal-formant wavetable bed with slow motion and lush tail.",
    patch: createBaseSynthPatch({
      id: "factory:airy-vocal-pad",
      presetId: "factory:airy-vocal-pad",
      name: "Airy Vocal-Support Pad",
      mode: "wavetable",
      wtBank: "vocal-formant",
      wtPos: 0.38,
      wtWarp: 0.18,
      osc1Level: 0.75,
      osc2Wave: "sine",
      osc2Semi: 12,
      osc2Cents: -4,
      osc2Level: 0.22,
      noiseLevel: 0.06,
      analogDrift: 0.2,
      filterType: "lowpass",
      filterCutoff: 1850,
      filterQ: 0.9,
      filterKeyTrack: 0.4,
      filterDrive: 0.05,
      filterEnvAmount: 0.32,
      ampEnv: { attack: 0.38, decay: 0.65, sustain: 0.82, release: 0.95 },
      filterEnv: { attack: 0.5, decay: 0.7, sustain: 0.55, release: 0.85 },
      lfo1: { waveform: "sine", sync: false, rateHz: 0.22, syncDiv: "1/1", delaySec: 0.2, retrigger: false },
      lfo2: { waveform: "triangle", sync: false, rateHz: 0.35, syncDiv: "1/2", delaySec: 0, retrigger: false },
      modMatrix: [
        { id: "avp-1", source: "lfo1", dest: "filterCutoff", depth: 0.24 },
        { id: "avp-2", source: "lfo2", dest: "pan", depth: 0.22 },
        { id: "avp-3", source: "aftertouch", dest: "filterCutoff", depth: 0.25 },
      ],
      voiceMode: "poly",
      maxPolyphony: 8,
      unisonVoices: 4,
      unisonDetune: 14,
      unisonSpread: 0.78,
      glideMs: 0,
      velToAmp: 0.55,
      velToFilter: 0.3,
      masterGain: 0.7,
    }),
  },
  {
    id: "factory:energetic-lead",
    name: "Energetic Lead",
    category: "Lead",
    summary: "Detuned saw/square unison mono lead with delayed vibrato and bite.",
    patch: createBaseSynthPatch({
      id: "factory:energetic-lead",
      presetId: "factory:energetic-lead",
      name: "Energetic Lead",
      mode: "subtractive",
      osc1Wave: "sawtooth",
      osc1Semi: 0,
      osc1Cents: -8,
      osc1Level: 0.8,
      osc2Wave: "square",
      osc2Semi: 0,
      osc2Cents: 8,
      osc2Level: 0.58,
      subOctave: -1,
      subLevel: 0.18,
      noiseLevel: 0.04,
      analogDrift: 0.14,
      filterType: "lowpass",
      filterCutoff: 4200,
      filterQ: 3.4,
      filterKeyTrack: 0.75,
      filterDrive: 0.38,
      filterEnvAmount: 0.58,
      ampEnv: { attack: 0.005, decay: 0.18, sustain: 0.76, release: 0.16 },
      filterEnv: { attack: 0.008, decay: 0.22, sustain: 0.45, release: 0.18 },
      lfo1: { waveform: "sine", sync: false, rateHz: 5.4, syncDiv: "1/8", delaySec: 0.28, retrigger: true },
      modMatrix: [
        { id: "el-1", source: "lfo1", dest: "osc1Pitch", depth: 0.1 },
        { id: "el-2", source: "lfo1", dest: "osc2Pitch", depth: 0.1 },
        { id: "el-3", source: "velocity", dest: "filterCutoff", depth: 0.4 },
      ],
      voiceMode: "legato",
      maxPolyphony: 1,
      unisonVoices: 2,
      unisonDetune: 11,
      unisonSpread: 0.35,
      glideMs: 35,
      velToAmp: 0.75,
      velToFilter: 0.55,
      masterGain: 0.74,
    }),
  },
  {
    id: "factory:percussive-bell",
    name: "Percussive Bell",
    category: "Bell",
    summary: "Crystalline 2-operator FM bell with velocity-responsive metallic shimmer.",
    patch: createBaseSynthPatch({
      id: "factory:percussive-bell",
      presetId: "factory:percussive-bell",
      name: "Percussive Bell",
      mode: "fm",
      fmAlgorithm: "parallel",
      fmRatio1: 3.5,
      fmIndex1: 4.2,
      fmRatio2: 7.0,
      fmIndex2: 1.4,
      fmFeedback: 0.12,
      fmModDecay: 0.48,
      osc1Level: 0.82,
      noiseLevel: 0.03,
      analogDrift: 0.05,
      filterType: "lowpass",
      filterCutoff: 9200,
      filterQ: 0.8,
      filterKeyTrack: 0.65,
      filterDrive: 0.04,
      filterEnvAmount: 0.35,
      ampEnv: { attack: 0.002, decay: 0.95, sustain: 0.08, release: 0.55 },
      filterEnv: { attack: 0.002, decay: 0.38, sustain: 0.2, release: 0.4 },
      modMatrix: [
        { id: "pb-1", source: "velocity", dest: "fmIndex", depth: 0.65 },
        { id: "pb-2", source: "keyTrack", dest: "filterCutoff", depth: 0.2 },
      ],
      voiceMode: "poly",
      maxPolyphony: 8,
      unisonVoices: 1,
      unisonDetune: 0,
      unisonSpread: 0.2,
      glideMs: 0,
      velToAmp: 0.9,
      velToFilter: 0.7,
      masterGain: 0.76,
    }),
  },
  {
    id: "factory:harmonic-glass-organ",
    name: "Harmonic Glass Organ",
    category: "Organ",
    summary: "16-partial additive drawbar glass organ with gentle rotary shimmer.",
    patch: createBaseSynthPatch({
      id: "factory:harmonic-glass-organ",
      presetId: "factory:harmonic-glass-organ",
      name: "Harmonic Glass Organ",
      mode: "additive",
      additivePartials: [
        1.0, 0.42, 0.68, 0.12, 0.36, 0.08, 0.24, 0.04,
        0.16, 0.02, 0.1, 0.0, 0.06, 0.0, 0.03, 0.0,
      ],
      additiveTilt: -0.05,
      additiveEvenOdd: -0.2,
      osc1Level: 0.8,
      noiseLevel: 0,
      analogDrift: 0.08,
      filterType: "lowpass",
      filterCutoff: 6500,
      filterQ: 1.0,
      filterKeyTrack: 0.5,
      filterDrive: 0.08,
      filterEnvAmount: 0.22,
      ampEnv: { attack: 0.015, decay: 0.3, sustain: 0.78, release: 0.34 },
      filterEnv: { attack: 0.02, decay: 0.4, sustain: 0.62, release: 0.3 },
      lfo1: { waveform: "sine", sync: false, rateHz: 4.2, syncDiv: "1/8", delaySec: 0, retrigger: false },
      lfo2: { waveform: "triangle", sync: false, rateHz: 0.45, syncDiv: "1/2", delaySec: 0, retrigger: false },
      modMatrix: [
        { id: "hgo-1", source: "lfo1", dest: "pan", depth: 0.18 },
        { id: "hgo-2", source: "lfo2", dest: "filterCutoff", depth: 0.12 },
        { id: "hgo-3", source: "velocity", dest: "filterCutoff", depth: 0.3 },
      ],
      voiceMode: "poly",
      maxPolyphony: 8,
      unisonVoices: 2,
      unisonDetune: 6,
      unisonSpread: 0.5,
      glideMs: 0,
      velToAmp: 0.65,
      velToFilter: 0.4,
      masterGain: 0.74,
    }),
  },
];

export function getFactorySynthPreset(id: string): SynthPatch | null {
  const hit = SYNTH_FACTORY_PRESETS.find((p) => p.id === id);
  return hit ? cloneSynthPatch(hit.patch) : null;
}

export function getDefaultSynthPatch(): SynthPatch {
  return cloneSynthPatch(SYNTH_FACTORY_PRESETS[0].patch);
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function defaultStorage(): StorageLike | null {
  try {
    if (typeof localStorage !== "undefined") return localStorage;
  } catch {
    // ignore
  }
  return null;
}

export function loadUserSynthPatches(storage: StorageLike | null = defaultStorage()): SynthPatch[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(SYNTH_USER_PATCHES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid: SynthPatch[] = [];
    for (const item of parsed) {
      const res = validateSynthPatch(item);
      if (res.ok && res.value) valid.push(res.value);
    }
    return valid;
  } catch {
    return [];
  }
}

export function saveUserSynthPatch(
  patch: SynthPatch,
  name: string,
  storage: StorageLike | null = defaultStorage(),
): SynthPatch {
  const existing = loadUserSynthPatches(storage);
  const cleanName = name.trim().slice(0, 80) || "Custom Synth Patch";
  const newId = `user:synth-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const copy = cloneSynthPatch(patch);
  copy.id = newId;
  copy.presetId = newId;
  copy.name = cleanName;
  copy.dirty = false;
  if (!storage) throw Error("Local patch storage is unavailable.");
  // Never evict a previous preset when saving a new one.
  storage.setItem(SYNTH_USER_PATCHES_STORAGE_KEY, JSON.stringify([copy, ...existing]));
  return cloneSynthPatch(copy);
}

export function deleteUserSynthPatch(
  id: string,
  storage: StorageLike | null = defaultStorage(),
): SynthPatch[] {
  const next = loadUserSynthPatches(storage).filter((p) => p.id !== id);
  if (storage) {
    try {
      storage.setItem(SYNTH_USER_PATCHES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}

export function findSynthPresetById(
  id: string,
  storage: StorageLike | null = defaultStorage(),
): SynthPatch | null {
  const factory = getFactorySynthPreset(id);
  if (factory) return factory;
  const user = loadUserSynthPatches(storage).find((p) => p.id === id);
  return user ? cloneSynthPatch(user) : null;
}

export function harmonicShapePartials(shape: "saw" | "square" | "odd" | "organ" | "bell" | "reset"): number[] {
  const out: number[] = [];
  for (let i = 0; i < 16; i++) {
    const k = i + 1;
    if (shape === "saw") out.push(Number((1 / k).toFixed(2)));
    else if (shape === "square") out.push(k % 2 === 1 ? Number((1 / k).toFixed(2)) : 0);
    else if (shape === "odd") out.push(k % 2 === 1 ? Number((1 / Math.pow(k, 0.7)).toFixed(2)) : 0);
    else if (shape === "organ") out.push([1, 0.8, 0.65, 0.5, 0.1, 0.45, 0.05, 0.35, 0, 0.2, 0, 0.15, 0, 0, 0.1, 0][i] ?? 0);
    else if (shape === "bell") out.push([1, 0.12, 0.58, 0.25, 0.08, 0.42, 0.35, 0.05, 0.28, 0.04, 0.22, 0, 0.15, 0, 0.1, 0][i] ?? 0);
    else out.push(k === 1 ? 1 : 0);
  }
  return out;
}
