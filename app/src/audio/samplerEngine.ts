import { createCancelFn } from "./voiceLifecycle.ts";
import { clampNum, midiToHz } from "./synthEngine.ts";

export const MAX_SAMPLER_PATCH_BYTES = 64 * 1024;
export const MAX_SAMPLER_ZONES = 128;
export const MAX_SAMPLER_POLYPHONY = 24;
export const MAX_LOOP_CROSSFADE_MS = 250;
export const MAX_SAMPLER_PCM_BYTES = 96 * 1024 * 1024;
export const MAX_SAMPLE_BYTES = 16 * 1024 * 1024;
export const MAX_SAMPLE_SECONDS = 30.0;
export const MIN_SAMPLE_RATE = 8000;
export const MAX_SAMPLE_RATE = 192000;
export const CLIP_THRESHOLD = 0.9999;

export const DEMO_ASSET_PREFIX = "demo-felt-keys:";

export type SamplerFilterType = "lowpass" | "highpass" | "bandpass" | "notch";
export type SamplerTriggerMode = "note" | "one-shot";
export type SamplerRrResetMode = "on-transport-start";
export type SampleWavFormat = "pcm16" | "pcm24" | "float32";

export interface SamplerAdsr {
  attack: number;
  decay: number;
  sustain: number;
  release: number;
}

export interface SamplerFilter {
  enabled: boolean;
  type: SamplerFilterType;
  cutoffHz: number;
  q: number;
  keyTrack: number;
  velAmount: number;
}

export interface SamplerZone {
  id: string;
  name?: string;
  assetId: string;
  enabled: boolean;
  lowKey: number;
  highKey: number;
  rootKey: number;
  velMin: number;
  velMax: number;
  rrGroup: number;
  startFrac: number;
  endFrac: number;
  loopEnabled: boolean;
  loopStartFrac: number;
  loopEndFrac: number;
  loopCrossfadeMs: number;
  triggerMode: SamplerTriggerMode;
  reverse: boolean;
  tuneCents: number;
  gainDb: number;
  pan: number;
  chokeGroup: number;
  sha256?: string;
  clipped?: boolean;
  ampEnv?: SamplerAdsr;
  filter?: SamplerFilter;
}

export interface SamplerPatch {
  schemaVersion: 1;
  id: string;
  name: string;
  presetId?: string;
  dirty?: boolean;
  ampEnv: SamplerAdsr;
  filter: SamplerFilter;
  gainDb: number;
  velToAmp: number;
  keyTrackPitch: boolean;
  maxPolyphony: number;
  rrResetMode: SamplerRrResetMode;
  deterministicRr: boolean;
  velocityFade?: number;
  zones: SamplerZone[];
}

export interface DecodedSamplerWav {
  readonly sampleRate: number;
  readonly channels: readonly Float32Array[];
  readonly channelCount: 1 | 2;
  readonly bitDepth: 16 | 24 | 32;
  readonly format: SampleWavFormat;
  readonly frameCount: number;
  readonly durationSec: number;
  readonly peak: number;
  readonly peakDb: number;
  readonly rmsDb: number;
  readonly clippedSamples: number;
  readonly sha256?: string;
  readonly warnings: readonly string[];
}

export type SampleWavParseResult =
  | { readonly ok: true; readonly value: DecodedSamplerWav }
  | { readonly ok: false; readonly error: string };

export interface MissingSampleAsset {
  readonly trackId: string;
  readonly trackName: string;
  readonly zoneId: string;
  readonly assetId: string;
  readonly expectedName?: string;
  readonly expectedSha256?: string;
  readonly reason: "not-found" | "decode-failed";
}

export interface SamplerVoiceHandle {
  end: number;
  stop: (at?: number) => void;
  release: (at?: number) => void;
  readonly zoneId?: string;
  readonly chokeGroup?: number;
}

export interface SamplerVoiceRenderOptions {
  pitch: number;
  when: number;
  durationSec: number;
  velocity: number; // 0..1
  rrCounter?: Map<string, number>;
  rrPoolPrefix?: string;
  rrIndexOverride?: number;
  selectedZone?: SamplerZone;
  chokeRegistry?: Map<number, SamplerVoiceHandle[]>;
  onEnded?: () => void;
}

const FILTER_TYPES: readonly SamplerFilterType[] = ["lowpass", "highpass", "bandpass", "notch"];
const TRIGGER_MODES: readonly SamplerTriggerMode[] = ["note", "one-shot"];

const FORBIDDEN_BINARY_KEYS = new Set(["data", "buffer", "pcm", "wav", "base64", "samples", "audioData", "blob"]);

function isPlainObject(v: unknown): v is Record<string, unknown> {
  if (!v || typeof v !== "object" || Array.isArray(v)) return false;
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
}

export function isValidLocalAssetId(id: unknown): id is string {
  if (typeof id !== "string" || id.length === 0 || id.length > 128) return false;
  const lower = id.toLowerCase().trim();
  if (
    lower.startsWith("data:") ||
    lower.startsWith("blob:") ||
    lower.startsWith("http://") ||
    lower.startsWith("https://") ||
    lower.startsWith("file://") ||
    lower.includes(";base64,") ||
    id.includes("..") ||
    id.includes("/") ||
    id.includes("\\") ||
    /\s/.test(id)
  ) {
    return false;
  }
  return /^[a-zA-Z0-9._:-]{1,128}$/.test(id);
}

export function isDemoSampleAssetId(assetId: string): boolean {
  return /^demo-felt-keys:r(48|60|72):v[12]:rr[12]$/.test(assetId);
}

export function cloneSamplerPatch(patch: SamplerPatch): SamplerPatch {
  return {
    ...patch,
    ampEnv: { ...patch.ampEnv },
    filter: { ...patch.filter },
    zones: patch.zones.map((z) => ({
      ...z,
      ...(z.ampEnv ? { ampEnv: { ...z.ampEnv } } : {}),
      ...(z.filter ? { filter: { ...z.filter } } : {}),
    })),
  };
}

export function createEmptySamplerPatch(name = "Local Sampler"): SamplerPatch {
  return {
    schemaVersion: 1,
    id: "sampler:init",
    name,
    presetId: "sampler:init",
    dirty: false,
    ampEnv: { attack: 0.004, decay: 0.4, sustain: 0.85, release: 0.25 },
    filter: { enabled: false, type: "lowpass", cutoffHz: 14000, q: 0.8, keyTrack: 0.2, velAmount: 0.25 },
    gainDb: 0,
    velToAmp: 0.75,
    keyTrackPitch: true,
    maxPolyphony: 16,
    rrResetMode: "on-transport-start",
    deterministicRr: true,
    zones: [],
  };
}

export function createDemoMultisamplePatch(): SamplerPatch {
  const roots = [
    { root: 48, low: 36, high: 53, label: "C3" },
    { root: 60, low: 54, high: 65, label: "C4" },
    { root: 72, low: 66, high: 84, label: "C5" },
  ] as const;
  const velLayers = [
    { idx: 1, min: 1, max: 79, label: "Soft" },
    { idx: 2, min: 80, max: 127, label: "Hard" },
  ] as const;
  const zones: SamplerZone[] = [];
  for (const r of roots) {
    for (const v of velLayers) {
      for (const rr of [1, 2] as const) {
        const assetId = `${DEMO_ASSET_PREFIX}r${r.root}:v${v.idx}:rr${rr}`;
        zones.push({
          id: `z-${r.label.toLowerCase()}-v${v.idx}-rr${rr}`,
          name: `Felt ${r.label} ${v.label} RR${rr}`,
          assetId,
          enabled: true,
          lowKey: r.low,
          highKey: r.high,
          rootKey: r.root,
          velMin: v.min,
          velMax: v.max,
          rrGroup: rr,
          startFrac: 0,
          endFrac: 1,
          loopEnabled: true,
          loopStartFrac: 0.35,
          loopEndFrac: 0.78,
          loopCrossfadeMs: 25,
          triggerMode: "note",
          reverse: false,
          tuneCents: 0,
          gainDb: 0,
          pan: 0,
          chokeGroup: 0,
        });
      }
    }
  }
  return {
    schemaVersion: 1,
    id: "demo-felt-keys",
    name: "Studio Felt Keys (Demo)",
    presetId: "demo-felt-keys",
    dirty: false,
    ampEnv: { attack: 0.004, decay: 0.65, sustain: 0.72, release: 0.32 },
    filter: { enabled: true, type: "lowpass", cutoffHz: 9500, q: 0.8, keyTrack: 0.3, velAmount: 0.45 },
    gainDb: -2,
    velToAmp: 0.78,
    keyTrackPitch: true,
    maxPolyphony: 16,
    rrResetMode: "on-transport-start",
    deterministicRr: true,
    zones,
  };
}

export interface SamplerPatchValidationResult {
  ok: boolean;
  value?: SamplerPatch;
  errors: string[];
}

export function validateSamplerPatch(raw: unknown, prefix = "samplerPatch"): SamplerPatchValidationResult {
  const errors: string[] = [];
  if (!isPlainObject(raw)) {
    return { ok: false, errors: [`${prefix}: expected plain object`] };
  }
  for (const k of Object.keys(raw)) {
    if (FORBIDDEN_BINARY_KEYS.has(k)) {
      errors.push(`${prefix}.${k}: binary/base64 payloads are forbidden in project JSON`);
    }
  }
  const checkNum = (key: string, val: unknown, lo: number, hi: number, fallback: number): number => {
    if (typeof val !== "number" || !Number.isFinite(val) || val < lo || val > hi) {
      errors.push(`${prefix}.${key}: expected finite number in [${lo}, ${hi}]`);
      return fallback;
    }
    return val;
  };
  const checkInt = (key: string, val: unknown, lo: number, hi: number, fallback: number): number => {
    if (typeof val !== "number" || !Number.isInteger(val) || val < lo || val > hi) {
      errors.push(`${prefix}.${key}: expected integer in [${lo}, ${hi}]`);
      return fallback;
    }
    return val;
  };
  const checkStr = (key: string, val: unknown, maxLen: number, fallback: string, optional = false): string => {
    if (val === undefined && optional) return fallback;
    if (typeof val !== "string" || val.length > maxLen || (!optional && !val.trim())) {
      errors.push(`${prefix}.${key}: expected string <= ${maxLen} chars`);
      return fallback;
    }
    if (/^\s*data:/i.test(val) || /;\s*base64\s*,/i.test(val)) {
      errors.push(`${prefix}.${key}: base64/data-URI payloads are forbidden`);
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

  if (raw.schemaVersion !== 1) errors.push(`${prefix}.schemaVersion: expected 1`);
  const id = checkStr("id", raw.id, 120, "sampler:init");
  const name = checkStr("name", raw.name, 120, "Local Sampler");
  const presetId = raw.presetId !== undefined ? checkStr("presetId", raw.presetId, 120, "", true) : undefined;
  const dirty = raw.dirty !== undefined ? checkBool("dirty", raw.dirty, false, true) : undefined;

  const readAdsr = (field: string, obj: unknown): SamplerAdsr => {
    if (!isPlainObject(obj)) {
      errors.push(`${prefix}.${field}: expected plain object`);
      return { attack: 0.004, decay: 0.4, sustain: 0.8, release: 0.25 };
    }
    return {
      attack: checkNum(`${field}.attack`, obj.attack, 0.001, 5, 0.004),
      decay: checkNum(`${field}.decay`, obj.decay, 0.005, 10, 0.4),
      sustain: checkNum(`${field}.sustain`, obj.sustain, 0, 1, 0.8),
      release: checkNum(`${field}.release`, obj.release, 0.005, 10, 0.25),
    };
  };
  const readFilter = (field: string, obj: unknown): SamplerFilter => {
    if (!isPlainObject(obj)) {
      errors.push(`${prefix}.${field}: expected plain object`);
      return { enabled: false, type: "lowpass", cutoffHz: 14000, q: 0.8, keyTrack: 0.2, velAmount: 0.25 };
    }
    const type = typeof obj.type === "string" && (FILTER_TYPES as readonly string[]).includes(obj.type)
      ? (obj.type as SamplerFilterType)
      : (() => { errors.push(`${prefix}.${field}.type: invalid filter type`); return "lowpass" as const; })();
    return {
      enabled: checkBool(`${field}.enabled`, obj.enabled, false),
      type,
      cutoffHz: checkNum(`${field}.cutoffHz`, obj.cutoffHz, 20, 20000, 14000),
      q: checkNum(`${field}.q`, obj.q, 0.3, 18, 0.8),
      keyTrack: checkNum(`${field}.keyTrack`, obj.keyTrack, 0, 1, 0.2),
      velAmount: checkNum(`${field}.velAmount`, obj.velAmount, -1, 1, 0.25),
    };
  };

  const ampEnv = readAdsr("ampEnv", raw.ampEnv);
  const filter = readFilter("filter", raw.filter);
  const gainDb = checkNum("gainDb", raw.gainDb, -24, 12, 0);
  const velToAmp = checkNum("velToAmp", raw.velToAmp, 0, 1, 0.75);
  const keyTrackPitch = checkBool("keyTrackPitch", raw.keyTrackPitch, true);
  const maxPolyphony = checkInt("maxPolyphony", raw.maxPolyphony, 1, MAX_SAMPLER_POLYPHONY, 16);
  if (raw.rrResetMode !== "on-transport-start") errors.push(`${prefix}.rrResetMode: only reset on transport start is supported`);
  const rrResetMode = "on-transport-start";
  const deterministicRr = checkBool("deterministicRr", raw.deterministicRr, true);

  const zones: SamplerZone[] = [];
  if (!Array.isArray(raw.zones) || raw.zones.length > MAX_SAMPLER_ZONES) {
    errors.push(`${prefix}.zones: expected array with <= ${MAX_SAMPLER_ZONES} zones`);
  } else {
    const seenIds = new Set<string>();
    raw.zones.forEach((zRaw, idx) => {
      const zp = `zones[${idx}]`;
      if (!isPlainObject(zRaw)) {
        errors.push(`${prefix}.${zp}: expected plain object`);
        return;
      }
      for (const k of Object.keys(zRaw)) {
        if (FORBIDDEN_BINARY_KEYS.has(k)) {
          errors.push(`${prefix}.${zp}.${k}: binary/base64 payloads are forbidden`);
        }
      }
      const zid = checkStr(`${zp}.id`, zRaw.id, 128, `z-${idx}`);
      if (seenIds.has(zid)) errors.push(`${prefix}.${zp}.id: duplicate zone id "${zid}"`);
      seenIds.add(zid);

      const assetId = typeof zRaw.assetId === "string" ? zRaw.assetId : "";
      if (!isValidLocalAssetId(assetId) || (assetId.startsWith(DEMO_ASSET_PREFIX) && !isDemoSampleAssetId(assetId))) {
        errors.push(`${prefix}.${zp}.assetId: invalid local asset reference (must be safe ID, never base64/URI)`);
      }
      const zName = zRaw.name !== undefined ? checkStr(`${zp}.name`, zRaw.name, 120, "", true) : undefined;
      const enabled = checkBool(`${zp}.enabled`, zRaw.enabled, true);
      const lowKey = checkInt(`${zp}.lowKey`, zRaw.lowKey, 0, 127, 0);
      const highKey = checkInt(`${zp}.highKey`, zRaw.highKey, 0, 127, 127);
      const rootKey = checkInt(`${zp}.rootKey`, zRaw.rootKey, 0, 127, 60);
      if (lowKey > highKey) errors.push(`${prefix}.${zp}: lowKey (${lowKey}) > highKey (${highKey})`);

      const velMin = checkInt(`${zp}.velMin`, zRaw.velMin, 1, 127, 1);
      const velMax = checkInt(`${zp}.velMax`, zRaw.velMax, 1, 127, 127);
      if (velMin > velMax) errors.push(`${prefix}.${zp}: velMin (${velMin}) > velMax (${velMax})`);

      const rrGroup = checkInt(`${zp}.rrGroup`, zRaw.rrGroup, 0, 16, 0);
      const startFrac = checkNum(`${zp}.startFrac`, zRaw.startFrac, 0, 0.999, 0);
      const endFrac = checkNum(`${zp}.endFrac`, zRaw.endFrac, 0.001, 1, 1);
      if (startFrac >= endFrac) errors.push(`${prefix}.${zp}: startFrac must be < endFrac`);

      const loopEnabled = checkBool(`${zp}.loopEnabled`, zRaw.loopEnabled, false);
      const loopStartFrac = checkNum(`${zp}.loopStartFrac`, zRaw.loopStartFrac, 0, 0.999, 0.25);
      const loopEndFrac = checkNum(`${zp}.loopEndFrac`, zRaw.loopEndFrac, 0.001, 1, 0.85);
      if (loopEnabled && !(startFrac <= loopStartFrac && loopStartFrac < loopEndFrac && loopEndFrac <= endFrac)) {
        errors.push(`${prefix}.${zp}: loop bounds must satisfy startFrac <= loopStartFrac < loopEndFrac <= endFrac`);
      }
      const loopCrossfadeMs = checkNum(`${zp}.loopCrossfadeMs`, zRaw.loopCrossfadeMs, 0, MAX_LOOP_CROSSFADE_MS, 20);
      const triggerMode = typeof zRaw.triggerMode === "string" && (TRIGGER_MODES as readonly string[]).includes(zRaw.triggerMode)
        ? (zRaw.triggerMode as SamplerTriggerMode)
        : (() => { errors.push(`${prefix}.${zp}.triggerMode: invalid triggerMode`); return "note" as const; })();
      const reverse = checkBool(`${zp}.reverse`, zRaw.reverse, false);
      const tuneCents = checkNum(`${zp}.tuneCents`, zRaw.tuneCents, -2400, 2400, 0);
      const zGainDb = checkNum(`${zp}.gainDb`, zRaw.gainDb, -48, 12, 0);
      const pan = checkNum(`${zp}.pan`, zRaw.pan, -1, 1, 0);
      const chokeGroup = checkInt(`${zp}.chokeGroup`, zRaw.chokeGroup, 0, 16, 0);
      const sha256 = zRaw.sha256 !== undefined ? checkStr(`${zp}.sha256`, zRaw.sha256, 64, "", true) : undefined;
      if (sha256 !== undefined && !/^[a-f0-9]{64}$/.test(sha256)) errors.push(`${prefix}.${zp}.sha256: invalid digest`);
      const clipped = zRaw.clipped !== undefined ? checkBool(`${zp}.clipped`, zRaw.clipped, false, true) : undefined;

      zones.push({
        id: zid,
        ...(zName !== undefined ? { name: zName } : {}),
        assetId,
        enabled,
        lowKey,
        highKey,
        rootKey,
        velMin,
        velMax,
        rrGroup,
        startFrac,
        endFrac,
        loopEnabled,
        loopStartFrac,
        loopEndFrac,
        loopCrossfadeMs,
        triggerMode,
        reverse,
        tuneCents,
        gainDb: zGainDb,
        pan,
        chokeGroup,
        ...(sha256 !== undefined ? { sha256 } : {}),
        ...(clipped !== undefined ? { clipped } : {}),
        ...(zRaw.ampEnv !== undefined ? { ampEnv: readAdsr(`${zp}.ampEnv`, zRaw.ampEnv) } : {}),
        ...(zRaw.filter !== undefined ? { filter: readFilter(`${zp}.filter`, zRaw.filter) } : {}),
      });
    });
  }

  const clean: SamplerPatch = {
    schemaVersion: 1,
    id,
    name,
    ...(presetId !== undefined ? { presetId } : {}),
    ...(dirty !== undefined ? { dirty } : {}),
    ampEnv,
    filter,
    gainDb,
    velToAmp,
    keyTrackPitch,
    maxPolyphony,
    rrResetMode,
    deterministicRr,
    ...(raw.velocityFade !== undefined ? { velocityFade: checkInt("velocityFade", raw.velocityFade, 0, 32, 0) } : {}),
    zones,
  };

  const bytes = new TextEncoder().encode(JSON.stringify(clean)).byteLength;
  if (bytes > MAX_SAMPLER_PATCH_BYTES) {
    errors.push(`${prefix}: serialized JSON exceeds ${MAX_SAMPLER_PATCH_BYTES} bytes`);
  }
  return errors.length === 0 ? { ok: true, value: clean, errors: [] } : { ok: false, errors };
}

// ─── Bounded Local WAV Validator & Decoder ──────────────────────────────────
function readAscii(view: DataView, offset: number, len: number): string {
  let out = "";
  for (let i = 0; i < len; i++) out += String.fromCharCode(view.getUint8(offset + i));
  return out;
}

export function parseSampleWav(input: ArrayBuffer | Uint8Array): SampleWavParseResult {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  if (bytes.byteLength < 44) {
    return { ok: false, error: "Sample file is too small to be a valid WAV file." };
  }
  if (bytes.byteLength > MAX_SAMPLE_BYTES) {
    return { ok: false, error: "Sample file exceeds the 16 MB limit." };
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (readAscii(view, 0, 4) !== "RIFF" || readAscii(view, 8, 4) !== "WAVE") {
    return { ok: false, error: "Sample file is not a valid RIFF/WAVE audio file." };
  }

  if (view.getUint32(4, true) + 8 !== bytes.length) return { ok: false, error: "Invalid RIFF length." };
  let audioFormat = 0;
  let byteRate = 0;
  let numChannels = 0;
  let sampleRate = 0;
  let blockAlign = 0;
  let bitsPerSample = 0;
  let fmtFound = false;
  let dataOffset = -1;
  let dataSize = 0;

  let offset = 12;
  while (offset + 8 <= bytes.byteLength) {
    const chunkId = readAscii(view, offset, 4);
    const chunkSize = view.getUint32(offset + 4, true);
    const bodyStart = offset + 8;
    const bodyEnd = bodyStart + chunkSize;
    if (bodyEnd > bytes.byteLength) {
      return { ok: false, error: `Truncated WAV chunk "${chunkId}".` };
    }
    if (chunkId === "fmt ") {
      if (fmtFound || chunkSize < 16) return { ok: false, error: "Invalid or truncated WAV fmt chunk." };
      audioFormat = view.getUint16(bodyStart, true);
      numChannels = view.getUint16(bodyStart + 2, true);
      sampleRate = view.getUint32(bodyStart + 4, true);
      byteRate = view.getUint32(bodyStart + 8, true);
      blockAlign = view.getUint16(bodyStart + 12, true);
      bitsPerSample = view.getUint16(bodyStart + 14, true);
      if (audioFormat === 0xfffe && chunkSize >= 40) {
        const guidTail = [0, 0, 0, 0, 16, 0, 128, 0, 0, 170, 0, 56, 155, 113];
        if (view.getUint16(bodyStart + 16, true) < 22 ||
            guidTail.some((b, i) => b !== bytes[bodyStart + 26 + i])) {
          return { ok: false, error: "Invalid extensible WAV format." };
        }
        audioFormat = view.getUint16(bodyStart + 24, true);
      }
      fmtFound = true;
    } else if (chunkId === "data") {
      if (dataOffset >= 0) return { ok: false, error: "Multiple WAV data chunks are unsupported." };
      dataOffset = bodyStart;
      dataSize = chunkSize;
    }
    offset = bodyEnd + (chunkSize & 1);
  }

  if (offset < bytes.length) return { ok: false, error: "Truncated WAV chunk header." };
  if (!fmtFound) return { ok: false, error: "WAV file is missing a fmt chunk." };
  if (dataOffset < 0 || dataSize <= 0) return { ok: false, error: "WAV file contains no audio data chunk." };
  if (numChannels < 1 || numChannels > 2) {
    return { ok: false, error: `Sample must be mono or stereo (found ${numChannels} channels).` };
  }
  if (sampleRate < MIN_SAMPLE_RATE || sampleRate > MAX_SAMPLE_RATE) {
    return { ok: false, error: `Unsupported sample rate (${sampleRate} Hz). Supported range: 8000–192000 Hz.` };
  }

  let format: SampleWavFormat;
  if (audioFormat === 1 && bitsPerSample === 16) format = "pcm16";
  else if (audioFormat === 1 && bitsPerSample === 24) format = "pcm24";
  else if (audioFormat === 3 && bitsPerSample === 32) format = "float32";
  else {
    return {
      ok: false,
      error: `Unsupported WAV format (code ${audioFormat}, ${bitsPerSample}-bit). Use 16/24-bit PCM or 32-bit float WAV.`,
    };
  }

  const bytesPerSample = bitsPerSample / 8;
  const expectedBlockAlign = numChannels * bytesPerSample;
  if (byteRate !== sampleRate * expectedBlockAlign || blockAlign !== expectedBlockAlign || dataSize % expectedBlockAlign !== 0) {
    return { ok: false, error: "Invalid WAV frame alignment." };
  }

  const frameCount = dataSize / expectedBlockAlign;
  if (frameCount <= 0) return { ok: false, error: "WAV file contains zero audio frames." };
  const durationSec = frameCount / sampleRate;
  if (durationSec > MAX_SAMPLE_SECONDS) {
    return { ok: false, error: `Sample duration (${durationSec.toFixed(2)}s) exceeds the ${MAX_SAMPLE_SECONDS}s limit.` };
  }

  const channels: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) channels.push(new Float32Array(frameCount));

  let peak = 0;
  let sumSq = 0;
  let clippedSamples = 0;
  let pos = dataOffset;

  for (let i = 0; i < frameCount; i++) {
    for (let c = 0; c < numChannels; c++) {
      let sample = 0;
      if (format === "pcm16") {
        sample = view.getInt16(pos, true) / 32768;
      } else if (format === "pcm24") {
        let v = bytes[pos] | (bytes[pos + 1] << 8) | (bytes[pos + 2] << 16);
        if (v & 0x800000) v |= ~0xffffff;
        sample = v / 8388608;
      } else {
        const f = view.getFloat32(pos, true);
        if (!Number.isFinite(f) || Math.abs(f) > 16) return { ok: false, error: "Invalid or unsafe floating-point amplitude." };
        sample = f;
      }
      pos += bytesPerSample;
      const abs = Math.abs(sample);
      if (abs >= CLIP_THRESHOLD) clippedSamples++;
      if (abs > peak) peak = abs;
      sumSq += sample * sample;
      channels[c][i] = sample; // Preserve original amplitudes without silent normalization
    }
  }

  if (peak <= 1e-7) {
    return { ok: false, error: "WAV sample is completely silent." };
  }
  const rms = Math.sqrt(sumSq / (frameCount * numChannels));
  const peakDb = 20 * Math.log10(Math.max(1e-7, peak));
  const rmsDb = 20 * Math.log10(Math.max(1e-7, rms));
  const warnings: string[] = [];
  if (clippedSamples > 0) {
    warnings.push(
      `Source contains ${clippedSamples} clipped sample(s) (peak ${peakDb.toFixed(2)} dBFS). Original levels are preserved; consider lowering zone gain.`,
    );
  }

  return {
    ok: true,
    value: {
      sampleRate,
      channels,
      channelCount: numChannels as 1 | 2,
      bitDepth: bitsPerSample as 16 | 24 | 32,
      format,
      frameCount,
      durationSec,
      peak,
      peakDb,
      rmsDb,
      clippedSamples,
      warnings,
    },
  };
}

export async function computeSha256Hex(bytes: Uint8Array): Promise<string> {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", copy.buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function decodeAndValidateSampleWav(
  input: ArrayBuffer | Uint8Array,
  signal?: AbortSignal,
): Promise<SampleWavParseResult> {
  if (signal?.aborted) return { ok: false, error: "Sample import aborted." };
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  const parsed = parseSampleWav(bytes);
  if (!parsed.ok) return parsed;
  if (signal?.aborted) return { ok: false, error: "Sample import aborted." };
  const sha256 = await computeSha256Hex(bytes);
  if (signal?.aborted) return { ok: false, error: "Sample import aborted." };
  return { ok: true, value: { ...parsed.value, sha256 } };
}

export function encodeMonoPcm16Wav(samples: Float32Array, sampleRate = 44100): Uint8Array {
  const dataBytes = samples.length * 2;
  const buf = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buf);
  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataBytes, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataBytes, true);
  for (let i = 0; i < samples.length; i++) {
    const s = clampNum(samples[i], -1, 1);
    view.setInt16(44 + i * 2, s < 0 ? Math.round(s * 32768) : Math.round(s * 32767), true);
  }
  return new Uint8Array(buf);
}

// ─── Deterministic Demo Multisample Bank Synthesizer ────────────────────────
function fnv1a(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function synthesizeDemoSamplePcm(assetId: string, sampleRate = 44100): Float32Array {
  const m = /^demo-felt-keys:r(\d+):v([12]):rr([12])$/.exec(assetId);
  const rootMidi = m ? Number(m[1]) : 60;
  const velLayer = m ? Number(m[2]) : 1;
  const rrAlt = m ? Number(m[3]) : 1;

  const durationSec = 1.6;
  const len = Math.floor(sampleRate * durationSec);
  const out = new Float32Array(len);
  const rand = mulberry32(fnv1a(assetId));
  const f0 = midiToHz(rootMidi) * Math.pow(2, ((rrAlt === 2 ? 1.8 : -1.2) + (rand() - 0.5) * 0.6) / 1200);
  const B = 0.00018;
  const numHarmonics = velLayer === 2 ? 8 : 5;
  const slope = velLayer === 2 ? 1.15 : 1.55;
  const hammerGain = velLayer === 2 ? 0.14 : 0.055;
  const phases: number[] = [];
  for (let k = 1; k <= numHarmonics; k++) phases.push(rand() * Math.PI * 2);

  const attackSamples = Math.max(1, Math.floor(0.003 * sampleRate));
  const fadeOutSamples = Math.max(1, Math.floor(0.04 * sampleRate));
  const hammerSamples = Math.floor(0.014 * sampleRate);

  let peak = 0;
  for (let i = 0; i < len; i++) {
    const t = i / sampleRate;
    let sum = 0;
    for (let k = 1; k <= numHarmonics; k++) {
      const fk = k * f0 * Math.sqrt(1 + B * k * k);
      if (fk >= 0.45 * sampleRate) break;
      const amp = Math.pow(k, -slope);
      const decay = Math.exp(-t * (velLayer === 2 ? 1.5 + 1.3 * k : 1.2 + 1.05 * k));
      sum += amp * decay * Math.sin(2 * Math.PI * fk * t + phases[k - 1]);
    }
    if (i < hammerSamples) {
      const noise = (rand() * 2 - 1) * Math.exp(-t / 0.0035) * hammerGain;
      sum += noise;
    }
    let env = 1;
    if (i < attackSamples) env = 0.5 * (1 - Math.cos((Math.PI * i) / attackSamples));
    if (i >= len - fadeOutSamples) env *= (len - 1 - i) / fadeOutSamples;
    const val = sum * env;
    out[i] = val;
    if (Math.abs(val) > peak) peak = Math.abs(val);
  }
  const targetPeak = velLayer === 2 ? 0.78 : 0.56;
  const scale = peak > 0 ? targetPeak / peak : 1;
  for (let i = 0; i < len; i++) out[i] *= scale;
  return out;
}

const demoBufferCache = new WeakMap<BaseAudioContext, Map<string, AudioBuffer>>();

export function getOrCreateDemoAudioBuffer(ctx: BaseAudioContext, assetId: string): AudioBuffer | null {
  if (!isDemoSampleAssetId(assetId)) return null;
  let map = demoBufferCache.get(ctx);
  if (!map) {
    map = new Map();
    demoBufferCache.set(ctx, map);
  }
  const existing = map.get(assetId);
  if (existing) return existing;
  const pcm = synthesizeDemoSamplePcm(assetId, ctx.sampleRate);
  const buf = ctx.createBuffer(1, pcm.length, ctx.sampleRate);
  buf.getChannelData(0).set(pcm);
  map.set(assetId, buf);
  return buf;
}

export function computeWaveformPeaks(samples: Float32Array, bins = 96): number[] {
  const n = Math.max(8, Math.min(4096, Math.round(bins)));
  const out: number[] = [];
  if (samples.length === 0) return new Array(n).fill(0);
  const step = samples.length / n;
  for (let i = 0; i < n; i++) {
    const s0 = Math.floor(i * step);
    const s1 = Math.max(s0 + 1, Math.min(samples.length, Math.floor((i + 1) * step)));
    let max = 0;
    for (let j = s0; j < s1; j++) {
      const a = Math.abs(samples[j]);
      if (a > max) max = a;
    }
    out.push(Number(clampNum(max, 0, 1).toFixed(4)));
  }
  return out;
}

// ─── Zone Selection & Deterministic Round-Robin ─────────────────────────────
export function selectSamplerZone(
  patch: SamplerPatch,
  pitch: number,
  velocityMidi: number,
  rrCounter?: Map<string, number>,
  poolPrefix = "default",
  rrIndexOverride?: number,
): SamplerZone | null {
  const vel = Math.max(1, Math.min(127, Math.round(velocityMidi)));
  const eligible = patch.zones.filter(
    (z) => z.enabled && z.lowKey <= pitch && pitch <= z.highKey && z.velMin <= vel && vel <= z.velMax,
  );
  if (eligible.length === 0) return null;

  eligible.sort((a, b) => {
    const keySpanDiff = (a.highKey - a.lowKey) - (b.highKey - b.lowKey);
    if (keySpanDiff !== 0) return keySpanDiff;
    const velSpanDiff = (a.velMax - a.velMin) - (b.velMax - b.velMin);
    if (velSpanDiff !== 0) return velSpanDiff;
    const rootDiff = Math.abs(a.rootKey - pitch) - Math.abs(b.rootKey - pitch);
    if (rootDiff !== 0) return rootDiff;
    if (a.rrGroup !== b.rrGroup) return a.rrGroup - b.rrGroup;
    return (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  });

  const best = eligible[0];
  if (best.rrGroup === 0) return best;
  const pool = eligible
    .filter(
      (z) =>
        z.rrGroup > 0 && z.rootKey === best.rootKey &&
        z.lowKey === best.lowKey &&
        z.highKey === best.highKey &&
        z.velMin === best.velMin &&
        z.velMax === best.velMax,
    )
    .sort((a, b) => (a.rrGroup !== b.rrGroup ? a.rrGroup - b.rrGroup : (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)));

  if (pool.length === 1) return pool[0];
  if (rrIndexOverride !== undefined) {
    return pool[((rrIndexOverride % pool.length) + pool.length) % pool.length];
  }
  if (!patch.deterministicRr) return pool[Math.floor(Math.random() * pool.length)];
  if (!rrCounter) return pool[0];
  const poolKey = `${poolPrefix}:${patch.id}:${best.rootKey}:${best.lowKey}-${best.highKey}:${best.velMin}-${best.velMax}`;
  const idx = rrCounter.get(poolKey) ?? 0;
  rrCounter.set(poolKey, (idx + 1) % pool.length);
  return pool[idx % pool.length];
}

// ─── Prepared Buffer Helper (Trim, Reverse, Equal-Power Loop Crossfade) ────
// One edited variant per source. No copy for ordinary untrimmed playback.
const prepared = new WeakMap<AudioBuffer, {
  key: string; buffer: AudioBuffer; loopStartSec: number; loopEndSec: number;
}>();

function prepareZoneBuffer(
  ctx: BaseAudioContext,
  source: AudioBuffer,
  zone: SamplerZone,
): { buffer: AudioBuffer; loopStartSec: number; loopEndSec: number } {
  const sr = source.sampleRate;
  const N = source.length;
  const startFrame = Math.max(0, Math.min(N - 1, Math.floor(zone.startFrac * N)));
  const endFrame = Math.max(startFrame + 1, Math.min(N, Math.ceil(zone.endFrac * N)));
  const L = endFrame - startFrame;
  const chCount = source.numberOfChannels;

  const key = [startFrame, endFrame, zone.reverse, zone.loopEnabled, zone.loopStartFrac,
    zone.loopEndFrac, zone.loopCrossfadeMs, zone.triggerMode].join(":");
  const cached = prepared.get(source);
  if (cached?.key === key) return cached;
  let ls = Math.max(0, Math.min(L - 2, Math.floor((zone.loopStartFrac - zone.startFrac) * N)));
  let le = Math.max(ls + 1, Math.min(L, Math.ceil((zone.loopEndFrac - zone.startFrac) * N)));
  if (zone.reverse) {
    const revLs = L - le;
    const revLe = L - ls;
    ls = Math.max(0, Math.min(L - 2, revLs));
    le = Math.max(ls + 1, Math.min(L, revLe));
  }

  const xfadeFrames = zone.loopEnabled && zone.triggerMode === "note"
    ? Math.min(Math.floor((zone.loopCrossfadeMs / 1000) * sr), Math.floor((le - ls) / 2))
    : 0;

  if (!zone.reverse && !xfadeFrames && L === N) {
    return { buffer: source, loopStartSec: ls / sr, loopEndSec: le / sr };
  }
  // When there is no pre-roll, consume the first part of the loop in the
  // crossfade and resume there. Otherwise retain the full loop duration.
  const skip = Math.max(0, xfadeFrames - ls);
  const out = ctx.createBuffer(chCount, L, sr);
  for (let c = 0; c < chCount; c++) {
    const src = source.getChannelData(c);
    const dst = out.getChannelData(c);
    if (zone.reverse) {
      for (let i = 0; i < L; i++) dst[i] = src[endFrame - 1 - i];
    } else {
      dst.set(src.subarray(startFrame, endFrame));
    }
    if (xfadeFrames > 0) {
      for (let n = 0; n < xfadeFrames; n++) {
        const theta = (Math.PI * 0.5 * n) / xfadeFrames;
        const wIn = Math.sin(theta);
        const wOut = Math.cos(theta);
        const tailIdx = le - xfadeFrames + n;
        const leadIdx = ls + skip - xfadeFrames + n;
        dst[tailIdx] = wOut * dst[tailIdx] + wIn * dst[leadIdx];
      }
    }
  }
  const result = { key, buffer: out, loopStartSec: (ls + skip) / sr, loopEndSec: le / sr };
  prepared.set(source, result);
  return result;
}

function chokeGroupVoices(
  registry: Map<number, SamplerVoiceHandle[]> | undefined,
  group: number,
  at: number,
): void {
  if (group <= 0 || !registry) return;
  const active = registry.get(group);
  if (!active) return;
  for (const h of [...active]) {
    if (h.end > at) {
      try { h.stop(at); } catch { /* ignore */ }
    }
  }
}

function unregisterChokeVoice(
  registry: Map<number, SamplerVoiceHandle[]> | undefined,
  group: number,
  handle: SamplerVoiceHandle,
): void {
  if (group <= 0 || !registry) return;
  const list = registry.get(group);
  if (!list) return;
  const next = list.filter((h) => h !== handle);
  if (next.length > 0) registry.set(group, next);
  else registry.delete(group);
}

export function renderSamplerVoice(
  ctx: BaseAudioContext,
  dest: AudioNode,
  patch: SamplerPatch,
  buffers: ReadonlyMap<string, AudioBuffer>,
  opts: SamplerVoiceRenderOptions,
): SamplerVoiceHandle {
  const startAt = Math.max(ctx.currentTime, opts.when);
  const vel01 = clampNum(opts.velocity, 0.008, 1);
  const velMidi = Math.max(1, Math.min(127, Math.round(vel01 * 127)));
  const zone = opts.selectedZone ?? selectSamplerZone(
    patch,
    opts.pitch,
    velMidi,
    opts.rrCounter,
    opts.rrPoolPrefix ?? "default",
    opts.rrIndexOverride,
  );
  if (!zone) return { end: startAt, release() {}, stop() {} };

  const rawBuf = buffers.get(zone.assetId) ?? getOrCreateDemoAudioBuffer(ctx, zone.assetId);
  if (!rawBuf) {
    // Missing local sample: skip non-fatally so other zones/tracks continue playing
    return { end: startAt, release() {}, stop() {}, zoneId: zone.id, chokeGroup: zone.chokeGroup };
  }

  // Crossfade adjacent velocity layers with matching key spans. The primary
  // and secondary layer share a single voice slot and a single end callback.
  const width = patch.velocityFade ?? 0;
  if (width > 0) {
    const down = velMidi - zone.velMin < zone.velMax - velMidi;
    const distance = down ? velMidi - zone.velMin : zone.velMax - velMidi;
    const other = distance < width && patch.zones.find(z => z.enabled && z.rootKey === zone.rootKey &&
      z.lowKey === zone.lowKey && z.highKey === zone.highKey && z.rrGroup === zone.rrGroup &&
      (down ? z.velMax === zone.velMin - 1 : z.velMin === zone.velMax + 1));
    if (other && (buffers.has(other.assetId) || isDemoSampleAssetId(other.assetId))) {
      const registry = opts.chokeRegistry;
      // Only a shared group needs joint ownership. Different groups keep
      // their normal independent retrigger and cleanup paths.
      const shared = registry && zone.chokeGroup > 0 && other.chokeGroup === zone.chokeGroup;
      if (shared) chokeGroupVoices(registry, zone.chokeGroup, startAt);
      let remaining = 2;
      const onEnded = () => {
        if (--remaining !== 0) return;
        if (shared) unregisterChokeVoice(registry, zone.chokeGroup, handle);
        opts.onEnded?.();
      };
      const weight = 0.5 * (1 - (distance + 0.5) / width);
      const layer = (selectedZone: SamplerZone, gain: number) => renderSamplerVoice(ctx, dest,
        { ...patch, velocityFade: 0, gainDb: patch.gainDb + 20 * Math.log10(gain) }, buffers,
        { ...opts, selectedZone, chokeRegistry: shared ? undefined : registry, onEnded });
      const first = layer(zone, 1 - weight);
      const second = layer(other, weight);
      const handle: SamplerVoiceHandle = {
        zoneId: zone.id, chokeGroup: zone.chokeGroup, end: Math.max(first.end, second.end),
        release(at) { first.release(at); second.release(at); },
        stop(at) { first.stop(at); second.stop(at); },
      };
      if (shared) registry.set(zone.chokeGroup, [handle]);
      return handle;
    }
  }

  // Choke any active voices in the same choke group
  chokeGroupVoices(opts.chokeRegistry, zone.chokeGroup, startAt);

  const { buffer, loopStartSec, loopEndSec } = prepareZoneBuffer(ctx, rawBuf, zone);
  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const semitones = (patch.keyTrackPitch ? opts.pitch - zone.rootKey : 0) + zone.tuneCents / 100;
  const playbackRate = clampNum(Math.pow(2, semitones / 12), 0.0625, 16);
  src.playbackRate.setValueAtTime(playbackRate, startAt);

  if (zone.triggerMode === "note" && zone.loopEnabled && loopEndSec > loopStartSec) {
    src.loop = true;
    src.loopStart = loopStartSec;
    src.loopEnd = loopEndSec;
  }

  const nodes: AudioNode[] = [src];
  let chain: AudioNode = src;

  const filter = zone.filter ?? patch.filter;
  if (filter.enabled) {
    const bq = ctx.createBiquadFilter();
    bq.type = filter.type;
    const keyMul = Math.pow(2, ((opts.pitch - 60) / 12) * filter.keyTrack);
    const velMul = Math.pow(2, filter.velAmount * (vel01 - 0.5));
    const cut = clampNum(filter.cutoffHz * keyMul * velMul, 20, Math.min(20000, ctx.sampleRate * 0.45));
    bq.frequency.setValueAtTime(cut, startAt);
    const q = clampNum(filter.q, 0.3, 18);
    bq.Q.setValueAtTime(filter.type === "lowpass" || filter.type === "highpass" ? 20 * Math.log10(q) : q, startAt);
    chain.connect(bq);
    chain = bq;
    nodes.push(bq);
  }

  const env = zone.ampEnv ?? patch.ampEnv;
  const a = clampNum(env.attack, 0.001, 5);
  const d = clampNum(env.decay, 0.005, 10);
  const s = clampNum(env.sustain, 0, 1);
  const r = clampNum(env.release, 0.005, 10);

  const velGain = 1 - patch.velToAmp * (1 - Math.pow(vel01, 1.5));
  const peakGain = clampNum(
    velGain * Math.pow(10, (zone.gainDb + patch.gainDb) / 20),
    0.0001,
    2.0,
  );

  const envGain = ctx.createGain();
  const gain = envGain.gain;
  gain.setValueAtTime(0, startAt);
  gain.linearRampToValueAtTime(peakGain, startAt + a);
  gain.linearRampToValueAtTime(peakGain * s, startAt + a + d);
  chain.connect(envGain);
  chain = envGain;
  nodes.push(envGain);

  const panner = ctx.createStereoPanner();
  panner.pan.setValueAtTime(clampNum(zone.pan, -1, 1), startAt);
  chain.connect(panner);
  panner.connect(dest);
  nodes.push(panner);

  const oneShot = zone.triggerMode === "one-shot";
  const length = buffer.duration / playbackRate;
  const naturalEnd = src.loop ? Infinity : startAt + Math.min(30, length);
  const gateEnd = oneShot ? Infinity : startAt + Math.max(0.001, opts.durationSec);
  const fadeAt = naturalEnd - Math.min(0.005, length / 2);
  let releaseAt = Infinity;
  let finished = false;

  function fade(when: number) {
    const t = Math.max(startAt, ctx.currentTime, when);
    if (finished || t >= releaseAt) return;
    releaseAt = t;
    // Preserve the envelope's actual value on short notes, including an
    // interrupted attack. No jump to the sustain level on note-off.
    const elapsed = t - startAt;
    const level = elapsed < a ? elapsed / a : 1 - (1 - s) * Math.min(1, (elapsed - a) / d);
    gain.cancelScheduledValues(t);
    gain.linearRampToValueAtTime(peakGain * level, t);
    const end = Math.min(naturalEnd, t + r);
    gain.linearRampToValueAtTime(0, end);
    src.stop(end);
  }
  src.start(startAt);
  fade(Math.min(gateEnd, fadeAt));
  const cancel = createCancelFn(ctx, [src], nodes, envGain, startAt, () => {
    finished = true;
    unregisterChokeVoice(opts.chokeRegistry, zone.chokeGroup, handle);
    opts.onEnded?.();
  });
  const handle: SamplerVoiceHandle = {
    end: Math.min(naturalEnd, releaseAt + r),
    release(at = ctx.currentTime) { if (!oneShot) fade(at); },
    stop(at = ctx.currentTime) { finished = true; cancel(at); },
    zoneId: zone.id,
    chokeGroup: zone.chokeGroup,
  };

  if (zone.chokeGroup > 0 && opts.chokeRegistry) {
    opts.chokeRegistry.set(zone.chokeGroup, [handle]);
  }
  return handle;
}
