/**
 * Wave 09: Vocal Effects, Stereo Doubler, Key/Chord Harmony Generator,
 * Breath Attenuation, Matched-Level Bypass & 5 Vocal Starting Chains.
 *
 * Maps vocal starting chains exclusively onto existing Wave 06 plugin IDs
 * (`pocket.mix.eq8`, `pocket.mix.deesser`, `pocket.mix.comp`) without
 * registering new devices on `defaultPluginRegistry` (preserving 91/24/68).
 */

import { parseChord, pitchClass } from "../theory/chords.ts";
import type { PluginInstance, PluginParamValue } from "./plugin/types.ts";
import {
  isPitchedFrameState,
  shiftVocalPeriods,
  correctVocalPitchOffline,
  type VocalPitchCorrectionResult,
  vocalMidiToNoteName,
  type PitchCorrectionParams,
  type VocalPitchTargetMode,
  type VocalPitchTrace,
} from "./vocalPitchEngine.ts";

export type VocalScaleMode = "major" | "minor";
export type VocalHarmonyInterval = "3rd-above" | "3rd-below" | "5th-above" | "octave-above";
export type VocalChainPresetId = "dry" | "intimate" | "upfront" | "wide" | "ambient";
export type VocalProcessingScope = "monitor-only" | "printed-new-take";

export interface VocalDoublerConfig {
  enabled: boolean;
  delayMs: number; // 8..45
  pitchVariationCents: number; // 0..25
  stereoSpread: number; // 0..1
  mix: number; // 0..1
  bypass: boolean;
}

export interface VocalHarmonyConfig {
  enabled: boolean;
  interval: VocalHarmonyInterval;
  levelDb: number; // -24..6
  muted: boolean;
  respectSlashChords: boolean;
  respectPhraseBoundaries: boolean;
}

export interface VocalSuiteSettings {
  monitoringEnabled: boolean; // MUST default false
  micConsentGranted: boolean; // MUST default false
  targetMode: VocalPitchTargetMode;
  manualScaleRoot: string;
  manualScaleMode: VocalScaleMode;
  pitchCorrection: PitchCorrectionParams;
  doubler: VocalDoublerConfig;
  harmony: VocalHarmonyConfig;
  chainPreset: VocalChainPresetId;
  breathAttenuationDb: number; // 0..18
  delaySendDb: number; // -60..0
  reverbSendDb: number; // -60..0
  matchedLevelBypass: boolean;
  listenBackGoalCents: number; // 5..60
  processingScope: VocalProcessingScope;
}

export interface HarmonyChordSpan {
  startSec: number;
  endSec: number;
  symbol: string;
  key?: string;
  mode?: VocalScaleMode;
}

export interface VocalHarmonyNoteEvent {
  id: string;
  startSec: number;
  endSec: number;
  startSample: number;
  endSample: number;
  sourceMidi: number;
  targetMidi: number;
  targetNoteName: string;
  semitoneShift: number;
  chordSymbol: string | null;
  phraseId: number;
  muted: boolean;
}

export interface VocalHarmonyPlan {
  interval: VocalHarmonyInterval;
  key: string;
  mode: VocalScaleMode;
  events: VocalHarmonyNoteEvent[];
}

export interface VocalChainPreset {
  id: VocalChainPresetId;
  label: string;
  description: string;
  breathAttenuationDb: number;
  delaySendDb: number;
  reverbSendDb: number;
  plugins: readonly Omit<PluginInstance, "instanceId">[];
}

export const VOCAL_CHAIN_PRESET_IDS: readonly VocalChainPresetId[] = [
  "dry",
  "intimate",
  "upfront",
  "wide",
  "ambient",
] as const;

export const VOCAL_HARMONY_INTERVALS: readonly VocalHarmonyInterval[] = [
  "3rd-above",
  "3rd-below",
  "5th-above",
  "octave-above",
] as const;

export const VOCAL_TARGET_MODES: readonly VocalPitchTargetMode[] = [
  "song-key",
  "manual-scale",
  "current-chord",
  "chromatic",
] as const;

export const VOCAL_PROCESSING_SCOPES: readonly VocalProcessingScope[] = [
  "monitor-only",
  "printed-new-take",
] as const;

function clamp(v: number, lo: number, hi: number): number {
  if (!Number.isFinite(v)) return lo;
  return Math.max(lo, Math.min(hi, v));
}

function dbToGain(db: number): number {
  return Math.pow(10, db / 20);
}

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function readNum(v: unknown, fallback: number, min: number, max: number): number {
  return typeof v === "number" && Number.isFinite(v) ? clamp(v, min, max) : fallback;
}

function readBool(v: unknown, fallback: boolean): boolean {
  return typeof v === "boolean" ? v : fallback;
}

function readEnum<T extends string>(v: unknown, allowed: readonly T[], fallback: T): T {
  return typeof v === "string" && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;
}

function readScaleRoot(v: unknown, fallback: string): string {
  if (typeof v !== "string" || !v.trim()) return fallback;
  try {
    pitchClass(v);
    return v.trim();
  } catch {
    return fallback;
  }
}

export function createDefaultVocalSuiteSettings(): VocalSuiteSettings {
  return {
    monitoringEnabled: false,
    micConsentGranted: false,
    targetMode: "song-key",
    manualScaleRoot: "C",
    manualScaleMode: "major",
    pitchCorrection: {
      enabled: false,
      amount: 45,
      timeResponseMs: 45,
      toleranceCents: 12,
      maxShiftSemitones: 2,
      bypass: false,
      preserveExpression: true,
      overrides: {},
    },
    doubler: {
      enabled: false,
      delayMs: 18,
      pitchVariationCents: 7,
      stereoSpread: 0.75,
      mix: 0.28,
      bypass: false,
    },
    harmony: {
      enabled: false,
      interval: "3rd-above",
      levelDb: -6,
      muted: false,
      respectSlashChords: true,
      respectPhraseBoundaries: true,
    },
    chainPreset: "dry",
    breathAttenuationDb: 0,
    delaySendDb: -60,
    reverbSendDb: -60,
    matchedLevelBypass: true,
    listenBackGoalCents: 20,
    processingScope: "monitor-only",
  };
}

export function cloneVocalSuiteSettings(s: VocalSuiteSettings): VocalSuiteSettings {
  return {
    ...s,
    pitchCorrection: {
      ...s.pitchCorrection,
      overrides: { ...s.pitchCorrection.overrides },
    },
    doubler: { ...s.doubler },
    harmony: { ...s.harmony },
  };
}

export function validateVocalSuiteSettings(raw: unknown): VocalSuiteSettings {
  const def = createDefaultVocalSuiteSettings();
  if (!isObj(raw)) return def;

  const pc = isObj(raw.pitchCorrection) ? raw.pitchCorrection : {};
  const db = isObj(raw.doubler) ? raw.doubler : {};
  const hm = isObj(raw.harmony) ? raw.harmony : {};

  const overrides: Record<number, boolean> = {};
  if (isObj(pc.overrides)) {
    for (const [k, val] of Object.entries(pc.overrides)) {
      const idx = Number(k);
      if (Number.isInteger(idx) && idx >= 0 && idx < 500000 && val === true) {
        overrides[idx] = true;
      }
    }
  }

  return {
    // Monitoring always starts safely off on reload unless explicitly toggled in live session
    monitoringEnabled: false,
    micConsentGranted: readBool(raw.micConsentGranted, def.micConsentGranted),
    targetMode: readEnum(raw.targetMode, VOCAL_TARGET_MODES, def.targetMode),
    manualScaleRoot: readScaleRoot(raw.manualScaleRoot, def.manualScaleRoot),
    manualScaleMode: readEnum(raw.manualScaleMode, ["major", "minor"] as const, def.manualScaleMode),
    pitchCorrection: {
      enabled: readBool(pc.enabled, def.pitchCorrection.enabled),
      amount: readNum(pc.amount, def.pitchCorrection.amount, 0, 100),
      timeResponseMs: readNum(pc.timeResponseMs, def.pitchCorrection.timeResponseMs, 5, 250),
      toleranceCents: readNum(pc.toleranceCents, def.pitchCorrection.toleranceCents, 0, 50),
      maxShiftSemitones: readNum(pc.maxShiftSemitones, def.pitchCorrection.maxShiftSemitones, 0.5, 4),
      bypass: readBool(pc.bypass, def.pitchCorrection.bypass),
      // Keep unmarked settings on their original pitch curve.
      preserveExpression: readBool(pc.preserveExpression, false),
      overrides,
    },
    doubler: {
      enabled: readBool(db.enabled, def.doubler.enabled),
      delayMs: readNum(db.delayMs, def.doubler.delayMs, 8, 45),
      pitchVariationCents: readNum(db.pitchVariationCents, def.doubler.pitchVariationCents, 0, 25),
      stereoSpread: readNum(db.stereoSpread, def.doubler.stereoSpread, 0, 1),
      mix: readNum(db.mix, def.doubler.mix, 0, 1),
      bypass: readBool(db.bypass, def.doubler.bypass),
    },
    harmony: {
      enabled: readBool(hm.enabled, def.harmony.enabled),
      interval: readEnum(hm.interval, VOCAL_HARMONY_INTERVALS, def.harmony.interval),
      levelDb: readNum(hm.levelDb, def.harmony.levelDb, -24, 6),
      muted: readBool(hm.muted, def.harmony.muted),
      respectSlashChords: readBool(hm.respectSlashChords, def.harmony.respectSlashChords),
      respectPhraseBoundaries: readBool(hm.respectPhraseBoundaries, def.harmony.respectPhraseBoundaries),
    },
    chainPreset: readEnum(raw.chainPreset, VOCAL_CHAIN_PRESET_IDS, def.chainPreset),
    breathAttenuationDb: readNum(raw.breathAttenuationDb, def.breathAttenuationDb, 0, 18),
    delaySendDb: readNum(raw.delaySendDb, def.delaySendDb, -60, 0),
    reverbSendDb: readNum(raw.reverbSendDb, def.reverbSendDb, -60, 0),
    matchedLevelBypass: readBool(raw.matchedLevelBypass, def.matchedLevelBypass),
    listenBackGoalCents: readNum(raw.listenBackGoalCents, def.listenBackGoalCents, 5, 60),
    processingScope: readEnum(raw.processingScope, VOCAL_PROCESSING_SCOPES, def.processingScope),
  };
}

// ============================================================================
// Five Vocal Starting Chains (Wave 06 Plugin IDs Only)
// ============================================================================

function makeEq8Params(overrides: {
  hpfHz?: number;
  mudCutDb?: number;
  mudHz?: number;
  presenceDb?: number;
  presenceHz?: number;
  airDb?: number;
  airHz?: number;
  outputGainDb?: number;
}): Record<string, PluginParamValue> {
  return {
    b1Enabled: (overrides.hpfHz ?? 0) > 20,
    b1Type: "highpass",
    b1Freq: overrides.hpfHz ?? 80,
    b1Gain: 0,
    b1Q: Math.SQRT1_2,
    b2Enabled: false,
    b2Type: "lowshelf",
    b2Freq: 120,
    b2Gain: 0,
    b2Q: Math.SQRT1_2,
    b3Enabled: (overrides.mudCutDb ?? 0) !== 0,
    b3Type: "peaking",
    b3Freq: overrides.mudHz ?? 260,
    b3Gain: overrides.mudCutDb ?? 0,
    b3Q: 1.4,
    b4Enabled: false,
    b4Type: "peaking",
    b4Freq: 630,
    b4Gain: 0,
    b4Q: 1.0,
    b5Enabled: (overrides.presenceDb ?? 0) !== 0,
    b5Type: "peaking",
    b5Freq: overrides.presenceHz ?? 3200,
    b5Gain: overrides.presenceDb ?? 0,
    b5Q: 1.1,
    b6Enabled: false,
    b6Type: "peaking",
    b6Freq: 5500,
    b6Gain: 0,
    b6Q: 1.2,
    b7Enabled: (overrides.airDb ?? 0) !== 0,
    b7Type: "highshelf",
    b7Freq: overrides.airHz ?? 10500,
    b7Gain: overrides.airDb ?? 0,
    b7Q: Math.SQRT1_2,
    b8Enabled: false,
    b8Type: "lowpass",
    b8Freq: 18000,
    b8Gain: 0,
    b8Q: Math.SQRT1_2,
    outputGainDb: overrides.outputGainDb ?? 0,
    analyzerMode: "post",
  };
}

export const VOCAL_CHAIN_PRESETS: Readonly<Record<VocalChainPresetId, VocalChainPreset>> = {
  dry: {
    id: "dry",
    label: "Dry",
    description: "Bypassed reference chain with zero added EQ, dynamics, or sends.",
    breathAttenuationDb: 0,
    delaySendDb: -60,
    reverbSendDb: -60,
    plugins: [
      { typeId: "pocket.mix.eq8", stateVersion: 1, bypass: true, label: "Vocal EQ", params: makeEq8Params({}) },
      {
        typeId: "pocket.mix.deesser",
        stateVersion: 1,
        bypass: true,
        label: "Vocal De-Esser",
        params: { freq: 6500, threshold: -24, amount: 0, audition: false },
      },
      {
        typeId: "pocket.mix.comp",
        stateVersion: 1,
        bypass: true,
        label: "Vocal Comp",
        params: { model: "opto", threshold: -18, ratio: 2, attack: 0.02, release: 0.18, knee: 12, makeup: 0 },
      },
    ],
  },
  intimate: {
    id: "intimate",
    label: "Intimate",
    description: "Gentle HPF, soft mud trim, subtle opto leveling, light room air.",
    breathAttenuationDb: 6,
    delaySendDb: -26,
    reverbSendDb: -20,
    plugins: [
      {
        typeId: "pocket.mix.eq8",
        stateVersion: 1,
        bypass: false,
        label: "Vocal EQ",
        params: makeEq8Params({ hpfHz: 85, mudCutDb: -2.0, mudHz: 250, presenceDb: 1.5, presenceHz: 3200, airDb: 1.5 }),
      },
      {
        typeId: "pocket.mix.deesser",
        stateVersion: 1,
        bypass: false,
        label: "Vocal De-Esser",
        params: { freq: 6500, threshold: -26, amount: 35, audition: false },
      },
      {
        typeId: "pocket.mix.comp",
        stateVersion: 1,
        bypass: false,
        label: "Vocal Comp",
        params: { model: "opto", threshold: -20, ratio: 2.8, attack: 0.018, release: 0.18, knee: 14, makeup: 2.0 },
      },
    ],
  },
  upfront: {
    id: "upfront",
    label: "Upfront",
    description: "Forward presence, faster FET control, crisp sibilance taming, tight slap.",
    breathAttenuationDb: 9,
    delaySendDb: -20,
    reverbSendDb: -22,
    plugins: [
      {
        typeId: "pocket.mix.eq8",
        stateVersion: 1,
        bypass: false,
        label: "Vocal EQ",
        params: makeEq8Params({ hpfHz: 110, mudCutDb: -3.5, mudHz: 280, presenceDb: 3.0, presenceHz: 3500, airDb: 2.5 }),
      },
      {
        typeId: "pocket.mix.deesser",
        stateVersion: 1,
        bypass: false,
        label: "Vocal De-Esser",
        params: { freq: 6800, threshold: -28, amount: 55, audition: false },
      },
      {
        typeId: "pocket.mix.comp",
        stateVersion: 1,
        bypass: false,
        label: "Vocal Comp",
        params: { model: "fet", threshold: -22, ratio: 4.5, attack: 0.006, release: 0.12, knee: 8, makeup: 3.5 },
      },
    ],
  },
  wide: {
    id: "wide",
    label: "Wide",
    description: "Balanced modern lead shaped to sit cleanly alongside a stereo doubler.",
    breathAttenuationDb: 8,
    delaySendDb: -16,
    reverbSendDb: -15,
    plugins: [
      {
        typeId: "pocket.mix.eq8",
        stateVersion: 1,
        bypass: false,
        label: "Vocal EQ",
        params: makeEq8Params({ hpfHz: 100, mudCutDb: -2.5, mudHz: 270, presenceDb: 2.0, presenceHz: 3600, airDb: 3.0 }),
      },
      {
        typeId: "pocket.mix.deesser",
        stateVersion: 1,
        bypass: false,
        label: "Vocal De-Esser",
        params: { freq: 7200, threshold: -27, amount: 50, audition: false },
      },
      {
        typeId: "pocket.mix.comp",
        stateVersion: 1,
        bypass: false,
        label: "Vocal Comp",
        params: { model: "vca", threshold: -20, ratio: 3.5, attack: 0.012, release: 0.15, knee: 10, makeup: 2.5 },
      },
    ],
  },
  ambient: {
    id: "ambient",
    label: "Ambient",
    description: "Soft top end, relaxed compression, and generous delay/reverb throws.",
    breathAttenuationDb: 10,
    delaySendDb: -11,
    reverbSendDb: -9,
    plugins: [
      {
        typeId: "pocket.mix.eq8",
        stateVersion: 1,
        bypass: false,
        label: "Vocal EQ",
        params: makeEq8Params({ hpfHz: 120, mudCutDb: -3.0, mudHz: 240, presenceDb: 0.5, presenceHz: 2800, airDb: 2.0 }),
      },
      {
        typeId: "pocket.mix.deesser",
        stateVersion: 1,
        bypass: false,
        label: "Vocal De-Esser",
        params: { freq: 6200, threshold: -26, amount: 45, audition: false },
      },
      {
        typeId: "pocket.mix.comp",
        stateVersion: 1,
        bypass: false,
        label: "Vocal Comp",
        params: { model: "opto", threshold: -21, ratio: 3.0, attack: 0.025, release: 0.28, knee: 16, makeup: 2.0 },
      },
    ],
  },
};

export function instantiateVocalChainPlugins(
  presetId: VocalChainPresetId,
  idPrefix = "vocal-chain",
): PluginInstance[] {
  const preset = VOCAL_CHAIN_PRESETS[presetId];
  return preset.plugins.map((bp, i) => ({
    instanceId: `${idPrefix}-${presetId}-${i}`,
    typeId: bp.typeId,
    stateVersion: bp.stateVersion,
    bypass: bp.bypass,
    label: bp.label,
    params: { ...bp.params },
  }));
}

// ============================================================================
// Offline Breath Attenuation
// ============================================================================

function smoothRange(x: number, edge0: number, edge1: number): number {
  if (edge0 === edge1) return x >= edge1 ? 1 : 0;
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function computeRadix2MagnitudeSq(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const tr = re[i];
      re[i] = re[j];
      re[j] = tr;
      const ti = im[i];
      im[i] = im[j];
      im[j] = ti;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1;
    const angle = (-2 * Math.PI) / len;
    const wLenR = Math.cos(angle);
    const wLenI = Math.sin(angle);
    for (let i = 0; i < n; i += len) {
      let wr = 1;
      let wi = 0;
      for (let j = 0; j < half; j++) {
        const uIdx = i + j;
        const vIdx = uIdx + half;
        const ur = re[uIdx];
        const ui = im[uIdx];
        const vr = re[vIdx] * wr - im[vIdx] * wi;
        const vi = re[vIdx] * wi + im[vIdx] * wr;
        re[uIdx] = ur + vr;
        im[uIdx] = ui + vi;
        re[vIdx] = ur - vr;
        im[vIdx] = ui - vi;
        const nextWr = wr * wLenR - wi * wLenI;
        wi = wr * wLenI + wi * wLenR;
        wr = nextWr;
      }
    }
  }
  for (let i = 0; i < n; i++) {
    const m = re[i] * re[i] + im[i] * im[i];
    re[i] = Number.isFinite(m) ? m : 0;
  }
}

function bandEnergy(
  magSq: Float64Array,
  binHz: number,
  nyquistBin: number,
  loHz: number,
  hiHz: number,
): { energy: number; bwHz: number } {
  const maxHz = nyquistBin * binHz;
  const effLo = Math.max(binHz, loHz);
  const effHi = Math.min(maxHz, hiHz);
  if (effHi <= effLo) return { energy: 0, bwHz: 0 };
  const b0 = Math.max(1, Math.ceil(effLo / binHz));
  const b1 = Math.min(nyquistBin, Math.floor(effHi / binHz));
  if (b1 < b0) {
    const k = Math.max(1, Math.min(nyquistBin, Math.round(((effLo + effHi) * 0.5) / binHz)));
    return { energy: magSq[k], bwHz: binHz };
  }
  let sum = 0;
  for (let k = b0; k <= b1; k++) sum += magSq[k];
  return { energy: sum, bwHz: (b1 - b0 + 1) * binHz };
}

export function applyBreathAttenuationOffline(
  samples: Float32Array,
  sampleRate: number,
  trace: VocalPitchTrace,
  attenuationDb: number,
): Float32Array {
  const out = new Float32Array(samples);
  const attDb = clamp(attenuationDb, 0, 18);
  if (
    out.length === 0 ||
    attDb <= 0 ||
    trace.frames.length === 0 ||
    !Number.isFinite(sampleRate) ||
    sampleRate <= 0
  ) {
    return out;
  }

  const targetGain = dbToGain(-attDb);
  const hop = Math.max(1, Math.floor(trace.hopSize));
  const breathCeilingDb = -18;
  const noiseFloorDb = -62;

  let fftSize = 256;
  while (fftSize < hop && fftSize < 2048) fftSize <<= 1;
  const binHz = sampleRate / fftSize;
  const nyquistBin = fftSize >> 1;
  const re = new Float64Array(fftSize);
  const im = new Float64Array(fftSize);

  // Per-frame soft breath weight (0 = untouched, 1 = full attenuation).
  // Spectral discrimination protects sibilants (/s/, /z/), postalveolar
  // fricatives (/sh/, /zh/), and bright fricatives (/f/, /th/) while still
  // attenuating breathy low/mid-weighted and broadband unvoiced noise.
  const frameWeights = new Float32Array(trace.frames.length);
  let lastProtect = 1;

  for (let fIdx = 0; fIdx < trace.frames.length; fIdx++) {
    const frame = trace.frames[fIdx];
    if (
      frame.state !== "unvoiced" ||
      !Number.isFinite(frame.confidence) ||
      !Number.isFinite(frame.rmsDb)
    ) {
      continue;
    }

    const confWeight = 1 - smoothRange(frame.confidence, 0.35, 0.55);
    const floorWeight = smoothRange(frame.rmsDb, noiseFloorDb, noiseFloorDb + 6);
    const ceilWeight = 1 - smoothRange(frame.rmsDb, breathCeilingDb - 4, breathCeilingDb);
    const levelWeight = floorWeight * ceilWeight;
    const baseWeight = confWeight * levelWeight;
    if (baseWeight <= 0) continue;

    const rawStart = Number.isFinite(frame.startSample) ? Math.floor(frame.startSample) : fIdx * hop;
    const start = clamp(rawStart, 0, out.length);
    const end = Math.min(out.length, start + hop);
    const spanLen = end - start;

    let fricativeProtect = lastProtect;
    if (spanLen >= 64) {
      const anaLen = Math.min(spanLen, fftSize);
      const anaStart = start + ((spanLen - anaLen) >> 1);

      let mean = 0;
      for (let i = 0; i < anaLen; i++) {
        const s = out[anaStart + i];
        mean += Number.isFinite(s) ? s : 0;
      }
      mean /= anaLen;

      re.fill(0);
      im.fill(0);
      const denom = anaLen > 1 ? anaLen - 1 : 1;
      for (let i = 0; i < anaLen; i++) {
        const s = out[anaStart + i];
        const v = Number.isFinite(s) ? s - mean : 0;
        const w = anaLen > 1 ? 0.5 * (1 - Math.cos((2 * Math.PI * i) / denom)) : 1;
        re[i] = v * w;
      }

      computeRadix2MagnitudeSq(re, im);

      const ref = bandEnergy(re, binHz, nyquistBin, 150, 16000);
      if (ref.energy <= 1e-18 || ref.bwHz <= 0) {
        continue;
      }

      const low = bandEnergy(re, binHz, nyquistBin, 150, 1500);
      const mid = bandEnergy(re, binHz, nyquistBin, 1500, 3000);
      const sh = bandEnergy(re, binHz, nyquistBin, 2500, 5500);
      const sib = bandEnergy(re, binHz, nyquistBin, 4500, 10000);
      const upper = bandEnergy(re, binHz, nyquistBin, 2500, 12000);

      const dRef = ref.energy / ref.bwHz;
      const dLow = low.bwHz > 0 ? low.energy / low.bwHz : 0;
      const dMid = mid.bwHz > 0 ? mid.energy / mid.bwHz : 0;
      const dSh = sh.bwHz > 0 ? sh.energy / sh.bwHz : 0;
      const dSib = sib.bwHz > 0 ? sib.energy / sib.bwHz : 0;
      const dUpper = upper.bwHz > 0 ? upper.energy / upper.bwHz : 0;
      const dEps = dRef * 1e-12;

      let lowDeficit = 0;
      if (upper.bwHz >= 1000 && upper.energy > ref.energy * 0.08 && low.bwHz >= 500) {
        const lowToUpper = dLow / Math.max(dUpper, dEps);
        lowDeficit = 1 - smoothRange(lowToUpper, 0.30, 0.52);
      }

      let sibPeak = 0;
      if (sib.bwHz >= 1000) {
        const sibToRef = dSib / Math.max(dRef, dEps);
        const sibShare = sib.energy / ref.energy;
        const sibByRef = smoothRange(sibToRef, 1.6, 2.2);
        const sibByMid =
          mid.bwHz >= 500 && sibShare >= 0.08
            ? smoothRange(dSib / Math.max(dMid, dEps), 2.2, 3.4)
            : 0;
        // A breath and a sibilant together have energy at both ends of
        // the spectrum. Favor keeping the consonant when both are present.
        const air = bandEnergy(re, binHz, nyquistBin, 10000, 16000);
        const mixed = air.bwHz >= 2000
          ? smoothRange(low.energy / ref.energy, 0.13, 0.2)
            * smoothRange((sib.energy + air.energy) / ref.energy, 0.30, 0.42)
            * smoothRange(air.energy / air.bwHz / dRef, 0.22, 0.35)
          : 0;
        sibPeak = Math.max(sibByRef, sibByMid, mixed);
      }

      let shPeak = 0;
      if (sh.bwHz >= 1000) {
        const shToRef = dSh / Math.max(dRef, dEps);
        shPeak = smoothRange(shToRef, 1.8, 2.6);
      }

      fricativeProtect = clamp(Math.max(lowDeficit, sibPeak, shPeak), 0, 1);
      lastProtect = fricativeProtect;
    }

    frameWeights[fIdx] = clamp(baseWeight * (1 - fricativeProtect), 0, 1);
  }

  // Asymmetric dB-domain ballistics: gentle breath attack avoids ducking brief
  // consonant edges, fast active release keeps fricatives/sibilants/vowels
  // crisp, and slower silence release prevents room-tone pumping.
  const attackCoeff = 1 - Math.exp(-1 / Math.max(1, Math.round(sampleRate * 0.022)));
  const releaseActiveCoeff = 1 - Math.exp(-1 / Math.max(1, Math.round(sampleRate * 0.006)));
  const releaseSilenceCoeff = 1 - Math.exp(-1 / Math.max(1, Math.round(sampleRate * 0.045)));

  let gain = 1;
  for (let i = 0; i < out.length; i++) {
    const fIdx = Math.min(trace.frames.length - 1, Math.floor(i / hop));
    const frame = trace.frames[fIdx];
    const desired = dbToGain(-attDb * frameWeights[fIdx]);
    const coeff =
      desired < gain
        ? attackCoeff
        : frame.state === "silence" || !Number.isFinite(frame.rmsDb) || frame.rmsDb <= noiseFloorDb
          ? releaseSilenceCoeff
          : releaseActiveCoeff;
    gain += (desired - gain) * coeff;
    if (!Number.isFinite(gain)) gain = 1;
    gain = clamp(gain, targetGain, 1);
    const s = out[i];
    out[i] = Number.isFinite(s) ? s * gain : 0;
  }
  return out;
}

// ============================================================================
// Offline Stereo Vocal Doubler (Exact Bypass Parity)
// ============================================================================

function readLinear(buf: Float32Array, idx: number): number {
  if (idx <= 0) return buf.length > 0 ? buf[0] : 0;
  const max = buf.length - 1;
  if (idx >= max) return buf[max];
  const i0 = Math.floor(idx);
  const frac = idx - i0;
  return buf[i0] * (1 - frac) + buf[i0 + 1] * frac;
}

export function renderVocalDoublerOffline(
  mono: Float32Array,
  sampleRate: number,
  cfg: VocalDoublerConfig,
): { left: Float32Array; right: Float32Array } {
  const n = mono.length;
  const left = new Float32Array(n);
  const right = new Float32Array(n);

  if (!cfg.enabled || cfg.bypass || cfg.mix <= 0 || n === 0) {
    left.set(mono);
    right.set(mono);
    return { left, right };
  }

  const fs = Math.max(8000, sampleRate);
  const delayMs = clamp(cfg.delayMs, 8, 45);
  const detuneCents = clamp(cfg.pitchVariationCents, 0, 25);
  const spread = clamp(cfg.stereoSpread, 0, 1);
  const mix = clamp(cfg.mix, 0, 1);

  const baseDelayL = (delayMs * fs) / 1000;
  const baseDelayR = (delayMs * 1.17 * fs) / 1000;
  const dryGain = Math.sqrt(1 - mix);
  const wetGain = Math.sqrt(mix);

  const ratioDelta = Math.pow(2, detuneCents / 1200) - 1;
  // The peak pitch change is the derivative of the modulated delay.
  // Keep the read head causal even at the shortest delay and largest depth.
  const lfoRateL = Math.max(0.37, ratioDelta * fs / (2 * Math.PI * baseDelayL * 0.7));
  const lfoRateR = lfoRateL * 1.16;
  const depthL = ratioDelta * fs / (2 * Math.PI * lfoRateL);
  const depthR = ratioDelta * fs / (2 * Math.PI * lfoRateR);

  const panL = -spread;
  const panR = spread;
  const angleL = ((panL + 1) * Math.PI) / 4;
  const angleR = ((panR + 1) * Math.PI) / 4;
  const wlToL = Math.cos(angleL);
  const wlToR = Math.sin(angleL);
  const wrToL = Math.cos(angleR);
  const wrToR = Math.sin(angleR);

  for (let i = 0; i < n; i++) {
    const t = i / fs;
    const modL = Math.sin(2 * Math.PI * lfoRateL * t) * depthL;
    const modR = -Math.sin(2 * Math.PI * lfoRateR * t + 0.8) * depthR;

    const wetL = i - (baseDelayL + modL) >= 0 ? readLinear(mono, i - (baseDelayL + modL)) : 0;
    const wetR = i - (baseDelayR + modR) >= 0 ? readLinear(mono, i - (baseDelayR + modR)) : 0;

    const dry = mono[i] * dryGain;
    left[i] = dry + wetGain * (wetL * wlToL + wetR * wrToL);
    right[i] = dry + wetGain * (wetL * wlToR + wetR * wrToR);
  }

  return { left, right };
}

// ============================================================================
// Key/Chord-Aware Vocal Harmony Planner & Offline Renderer
// ============================================================================

const MAJOR_SCALE_OFFSETS = [0, 2, 4, 5, 7, 9, 11] as const;
const MINOR_SCALE_OFFSETS = [0, 2, 3, 5, 7, 8, 10] as const;

function buildScalePitchClasses(key: string, mode: VocalScaleMode): number[] {
  let rootPc = 0;
  try {
    rootPc = pitchClass(key);
  } catch {
    rootPc = 0;
  }
  const offsets = mode === "major" ? MAJOR_SCALE_OFFSETS : MINOR_SCALE_OFFSETS;
  return offsets.map((o) => (rootPc + o) % 12);
}

function nearestMidiForPitchClass(refMidi: number, targetPc: number, preferAbove: boolean): number {
  const base = Math.floor(refMidi / 12) * 12 + targetPc;
  const candidates = [base - 12, base, base + 12];
  let best = candidates[0];
  let bestScore = Infinity;
  for (const c of candidates) {
    const diff = c - refMidi;
    const dist = Math.abs(diff);
    const dirPenalty = preferAbove ? (diff < 0 ? 100 : 0) : (diff > 0 ? 100 : 0);
    const score = dist + dirPenalty;
    if (score < bestScore) {
      bestScore = score;
      best = c;
    }
  }
  return clamp(best, 24, 108);
}

function chordPitchClasses(symbol: string, respectSlashChords: boolean): number[] {
  const parsed = parseChord(symbol);
  const pcs = parsed.notes.map((n) => pitchClass(n));
  if (respectSlashChords && parsed.bass !== parsed.root) {
    const bassPc = pitchClass(parsed.bass);
    if (!pcs.includes(bassPc)) pcs.unshift(bassPc);
  }
  return Array.from(new Set(pcs));
}

function computeDiatonicShift(sourceMidi: number, scalePcs: number[], stepDelta: number): number {
  const pc = ((Math.round(sourceMidi) % 12) + 12) % 12;
  let nearestIdx = 0;
  let minDist = 12;
  for (let i = 0; i < scalePcs.length; i++) {
    const d = Math.min(Math.abs(scalePcs[i] - pc), 12 - Math.abs(scalePcs[i] - pc));
    if (d < minDist) {
      minDist = d;
      nearestIdx = i;
    }
  }
  const targetIdx = nearestIdx + stepDelta;
  const wrappedIdx = ((targetIdx % 7) + 7) % 7;
  const targetPc = scalePcs[wrappedIdx];
  const targetMidi = nearestMidiForPitchClass(sourceMidi, targetPc, stepDelta > 0);
  return clamp(targetMidi, 24, 108);
}

function pickHarmonyMidi(
  sourceMidi: number,
  interval: VocalHarmonyInterval,
  key: string,
  mode: VocalScaleMode,
  chord: HarmonyChordSpan | null,
  respectSlashChords: boolean,
): number {
  const rounded = Math.round(sourceMidi);
  if (interval === "octave-above") return clamp(rounded + 12, 24, 108);

  const effKey = chord?.key ?? key;
  const effMode = chord?.mode ?? mode;
  const scalePcs = buildScalePitchClasses(effKey, effMode);

  if (interval === "5th-above") {
    return computeDiatonicShift(rounded, scalePcs, 4);
  }

  const preferAbove = interval === "3rd-above";
  const diatonicTarget = computeDiatonicShift(rounded, scalePcs, preferAbove ? 2 : -2);
  if (!chord) return diatonicTarget;

  try {
    const cPcs = chordPitchClasses(chord.symbol, respectSlashChords);
    const targetPc = ((diatonicTarget % 12) + 12) % 12;
    if (cPcs.includes(targetPc)) return diatonicTarget;

    const srcPc = ((rounded % 12) + 12) % 12;
    const altPcs = cPcs.filter((p) => p !== srcPc);
    const pool = altPcs.length > 0 ? altPcs : cPcs;
    let best = diatonicTarget;
    let bestDist = Infinity;
    for (const p of pool) {
      const cand = nearestMidiForPitchClass(rounded, p, preferAbove);
      const dist = Math.abs(cand - diatonicTarget);
      if (dist < bestDist) {
        bestDist = dist;
        best = cand;
      }
    }
    return best;
  } catch {
    return diatonicTarget;
  }
}

export function generateVocalHarmonyPlan(
  trace: VocalPitchTrace,
  projectKey: string,
  projectMode: VocalScaleMode,
  chordSpans: readonly HarmonyChordSpan[],
  cfg: VocalHarmonyConfig,
): VocalHarmonyPlan {
  const events: VocalHarmonyNoteEvent[] = [];
  let cur: VocalHarmonyNoteEvent | null = null;
  let evIdx = 0;

  const findSpan = (t: number): HarmonyChordSpan | null => {
    for (const sp of chordSpans) {
      if (t >= sp.startSec && t < sp.endSec) return sp;
    }
    return null;
  };

  for (const frame of trace.frames) {
    if (!isPitchedFrameState(frame.state) || frame.midi === null) {
      if (cur && cfg.respectPhraseBoundaries) {
        events.push(cur);
        cur = null;
      }
      continue;
    }
    const srcMidi = Math.round(frame.midi);
    const chord = findSpan(trace.startOffsetSeconds + frame.timeSeconds);
    const targetMidi = pickHarmonyMidi(
      srcMidi,
      cfg.interval,
      projectKey,
      projectMode,
      chord,
      cfg.respectSlashChords,
    );
    const chordSym = chord?.symbol ?? null;
    // Frame windows overlap for detection, but each event owns just its hops.
    const frameEnd = Math.min(frame.startSample + trace.hopSize, trace.sampleCount);
    const frameEndSec = frameEnd / Math.max(1, trace.sampleRate);

    const sameSegment =
      cur !== null &&
      cur.sourceMidi === srcMidi &&
      cur.targetMidi === targetMidi &&
      cur.chordSymbol === chordSym &&
      (!cfg.respectPhraseBoundaries || cur.phraseId === frame.phraseId);

    if (sameSegment && cur) {
      cur.endSec = frameEndSec;
      cur.endSample = frameEnd;
    } else {
      if (cur) events.push(cur);
      cur = {
        id: `harm-${evIdx++}`,
        startSec: frame.timeSeconds,
        endSec: frameEndSec,
        startSample: frame.startSample,
        endSample: frameEnd,
        sourceMidi: srcMidi,
        targetMidi,
        targetNoteName: vocalMidiToNoteName(targetMidi),
        semitoneShift: targetMidi - srcMidi,
        chordSymbol: chordSym,
        phraseId: frame.phraseId,
        muted: cfg.muted,
      };
    }
  }
  if (cur) events.push(cur);

  return {
    interval: cfg.interval,
    key: projectKey,
    mode: projectMode,
    events,
  };
}

/**
 * Renders a derived harmony voice directly from the user's own dry vocal buffer
 * (never imitating another person's voice) using Hann-windowed overlap-add
 * pitch-shifting per harmony plan event. Returns exact silence when disabled or muted.
 */
export function renderVocalHarmonyOffline(
  mono: Float32Array,
  sampleRate: number,
  trace: VocalPitchTrace,
  plan: VocalHarmonyPlan,
  cfg: VocalHarmonyConfig,
): Float32Array {
  if (trace.aborted || !cfg.enabled || cfg.muted || mono.length === 0 || plan.events.length === 0) {
    return new Float32Array(mono.length);
  }
  if (trace.sampleRate !== sampleRate || trace.sampleCount !== mono.length) throw Error("Analyze the selected take again.");
  const levelGain = dbToGain(clamp(cfg.levelDb, -24, 6));
  let index = 0;
  const out = shiftVocalPeriods(mono, trace, frame => {
    while (index < plan.events.length && plan.events[index].endSample <= frame.startSample) index++;
    const ev = plan.events[index];
    if (!ev || frame.startSample < ev.startSample || ev.muted) return null;
    return 2 ** (clamp(ev.semitoneShift, -12, 12) / 12);
  }, "silent");
  for (let i = 0; i < out.length; i++) out[i] *= levelGain;
  return out;
}

/**
 * Audition and print the same non-destructive lead signal. The track's rack
 * and sends remain editable on playback. Level matching is applied separately
 * after the full rack is rendered for preview.
 */
export function renderVocalLeadOffline(
  mono: Float32Array,
  sampleRate: number,
  trace: VocalPitchTrace,
  settings: VocalSuiteSettings,
): { left: Float32Array; right: Float32Array; correction: VocalPitchCorrectionResult } {
  if (trace.aborted || trace.sampleRate !== sampleRate || trace.sampleCount !== mono.length) throw Error("Analyze the selected take again.");
  const correction = correctVocalPitchOffline(mono, sampleRate, trace, settings.pitchCorrection);
  const lead = applyBreathAttenuationOffline(correction.samples, sampleRate, trace, settings.breathAttenuationDb);
  const { left, right } = renderVocalDoublerOffline(lead, sampleRate, settings.doubler);
  let wetPeak = 0;
  for (let i = 0; i < mono.length; i++) {
    wetPeak = Math.max(wetPeak, Math.abs(left[i]), Math.abs(right[i]));
  }
  const trim = 1 / Math.max(1, wetPeak);
  if (trim < 1) {
    for (let i = 0; i < mono.length; i++) { left[i] *= trim; right[i] *= trim; }
  }
  return { left, right, correction };
}

// ============================================================================
// Matched-Level Bypass Gain Calculation
// ============================================================================

export function computeMatchedLevelBypassGain(dry: Float32Array, wet: Float32Array, right = wet): number {
  const n = Math.min(dry.length, wet.length, right.length);
  if (n === 0) return 1;
  let sumDry = 0;
  let sumWet = 0;
  for (let i = 0; i < n; i++) {
    sumDry += dry[i] * dry[i];
    sumWet += (wet[i] * wet[i] + right[i] * right[i]) * 0.5;
  }
  const rmsDry = Math.sqrt(sumDry / n);
  const rmsWet = Math.sqrt(sumWet / n);
  if (rmsDry < 1e-5 || rmsWet < 1e-5) return 1;
  return clamp(rmsWet / rmsDry, 0.25, 4.0);
}
