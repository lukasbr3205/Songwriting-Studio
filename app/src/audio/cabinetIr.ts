/**
 * Bounded, deterministic local WAV Impulse Response (IR) decoder, resampler,
 * start-aligner, and normalizer for the Wave 04 Guitar Cabinet Studio.
 *
 * Pure TypeScript / Web Audio (zero DOM dependencies) — works identically in
 * live AudioContext, OfflineAudioContext (WAV/stem export), and Node unit tests.
 */

export const MAX_IR_BYTES = 2 * 1024 * 1024; // 2 MB ceiling
export const MAX_IR_SECONDS = 1.0; // Guitar cabinet IRs are typically 20-500 ms
export const MIN_IR_SAMPLE_RATE = 8000;
export const MAX_IR_SAMPLE_RATE = 192000;
export const IR_ONSET_THRESHOLD = 0.001; // -60 dBFS leading-silence trim threshold

export interface DecodedIrData {
  readonly sampleRate: number;
  readonly channels: readonly Float32Array[];
  readonly bitDepth: number;
  readonly format: "pcm16" | "pcm24" | "float32";
  readonly originalFrames: number;
  readonly trimmedLeadingFrames: number;
  readonly durationSec: number;
}

export type IrParseResult =
  | { readonly ok: true; readonly data: DecodedIrData }
  | { readonly ok: false; readonly error: string };

export interface IrPrepareOptions {
  /** Target sample rate (defaults to decoded sampleRate). */
  targetSampleRate?: number;
  /** Collapse stereo IR to mono sum when true (default: preserve 1 or 2 ch). */
  forceMono?: boolean;
  /** Trim leading silence below IR_ONSET_THRESHOLD (default: true). */
  alignStart?: boolean;
  /** Energy-normalize IR for consistent cabinet level matching (default: true). */
  normalize?: boolean;
}

export interface PreparedIrData {
  readonly sampleRate: number;
  readonly channels: readonly Float32Array[];
  readonly frameCount: number;
  readonly trimmedLeadingFrames: number;
  readonly normalizationGain: number;
  readonly peak: number;
  readonly rms: number;
}

function readAscii(view: DataView, offset: number, len: number): string {
  let out = "";
  for (let i = 0; i < len; i++) {
    out += String.fromCharCode(view.getUint8(offset + i));
  }
  return out;
}

/**
 * Validate and decode a bounded WAV Impulse Response buffer.
 * Supports PCM 16-bit, PCM 24-bit, and IEEE Float 32-bit, mono or stereo.
 */
export function parseWavIr(buffer: ArrayBuffer | Uint8Array): IrParseResult {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  if (bytes.byteLength < 44) {
    return { ok: false, error: "IR file is too small to be a valid WAV file." };
  }
  if (bytes.byteLength > MAX_IR_BYTES) {
    return {
      ok: false,
      error: `IR file exceeds the ${Math.round(MAX_IR_BYTES / (1024 * 1024))} MB limit.`,
    };
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (readAscii(view, 0, 4) !== "RIFF" || readAscii(view, 8, 4) !== "WAVE") {
    return { ok: false, error: "IR file is not a valid RIFF/WAVE audio file." };
  }

  let audioFormat = 0;
  let numChannels = 0;
  let sampleRate = 0;
  let alignment = 0;
  let bitsPerSample = 0;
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
      if (chunkSize < 16) {
        return { ok: false, error: "Invalid WAV fmt chunk." };
      }
      audioFormat = view.getUint16(bodyStart, true);
      numChannels = view.getUint16(bodyStart + 2, true);
      sampleRate = view.getUint32(bodyStart + 4, true);
      alignment = view.getUint16(bodyStart + 12, true);
      bitsPerSample = view.getUint16(bodyStart + 14, true);
      // Handle WAVE_FORMAT_EXTENSIBLE (0xFFFE) subformat code if present
      if (audioFormat === 0xfffe && chunkSize >= 40) {
        audioFormat = view.getUint16(bodyStart + 24, true);
      }
    } else if (chunkId === "data") {
      dataOffset = bodyStart;
      dataSize = chunkSize;
    }

    // Chunks are padded to even byte boundaries in RIFF
    offset = bodyEnd + (chunkSize & 1);
  }

  if (numChannels < 1 || numChannels > 2) {
    return { ok: false, error: `IR must be mono or stereo (found ${numChannels} channels).` };
  }
  if (sampleRate < MIN_IR_SAMPLE_RATE || sampleRate > MAX_IR_SAMPLE_RATE) {
    return { ok: false, error: `Unsupported IR sample rate (${sampleRate} Hz).` };
  }
  if (dataOffset < 0 || dataSize <= 0) {
    return { ok: false, error: "WAV file contains no audio data chunk." };
  }

  let format: "pcm16" | "pcm24" | "float32";
  if (audioFormat === 1 && bitsPerSample === 16) {
    format = "pcm16";
  } else if (audioFormat === 1 && bitsPerSample === 24) {
    format = "pcm24";
  } else if (audioFormat === 3 && bitsPerSample === 32) {
    format = "float32";
  } else {
    return {
      ok: false,
      error: `Unsupported WAV format (code ${audioFormat}, ${bitsPerSample}-bit). Use 16/24-bit PCM or 32-bit float WAV.`,
    };
  }

  const bytesPerSample = bitsPerSample / 8;
  const blockAlign = numChannels * bytesPerSample;
  if (blockAlign !== alignment || dataSize % blockAlign !== 0) {
    return { ok: false, error: "Invalid WAV frame alignment." };
  }
  const frameCount = Math.floor(dataSize / blockAlign);
  if (frameCount <= 0) {
    return { ok: false, error: "WAV IR contains zero audio frames." };
  }

  const durationSec = frameCount / sampleRate;
  if (durationSec > MAX_IR_SECONDS + 0.001) {
    return {
      ok: false,
      error: `IR duration (${durationSec.toFixed(2)}s) exceeds the ${MAX_IR_SECONDS.toFixed(1)}s cabinet IR limit.`,
    };
  }

  const channels: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) {
    channels.push(new Float32Array(frameCount));
  }

  let pos = dataOffset;
  let hasEnergy = false;
  for (let i = 0; i < frameCount; i++) {
    for (let c = 0; c < numChannels; c++) {
      let s = 0;
      if (format === "pcm16") {
        s = view.getInt16(pos, true) / 32768;
      } else if (format === "pcm24") {
        const b0 = bytes[pos];
        const b1 = bytes[pos + 1];
        const b2 = bytes[pos + 2];
        let v = b0 | (b1 << 8) | (b2 << 16);
        if (v & 0x800000) v |= ~0xffffff;
        s = v / 8388608;
      } else {
        s = view.getFloat32(pos, true);
      }
      if (!Number.isFinite(s)) s = 0;
      s = Math.max(-1, Math.min(1, s));
      if (Math.abs(s) > 1e-7) hasEnergy = true;
      channels[c][i] = s;
      pos += bytesPerSample;
    }
  }

  if (!hasEnergy) {
    return { ok: false, error: "WAV IR is completely silent." };
  }

  return {
    ok: true,
    data: {
      sampleRate,
      channels,
      bitDepth: bitsPerSample,
      format,
      originalFrames: frameCount,
      trimmedLeadingFrames: 0,
      durationSec,
    },
  };
}

const DOWNSAMPLE_CUTOFF_SCALE = 0.45; // 21.6 kHz @ 48 kHz, 19.845 kHz @ 44.1 kHz
const DOWNSAMPLE_TAPS_PER_RATIO = 16; // Half-width = 16 * ratio (e.g. 32 @ 2x)
const DOWNSAMPLE_MIN_HALF_WIDTH = 16;
const MAX_DOWNSAMPLE_HALF_WIDTH = 256;
const MAX_PHASE_CACHE = 256;
const MAX_PHASE_TABLE_FLOATS = 32768;

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

function blackmanSincWeight(d: number, twoFc: number, halfWidth: number): number {
  if (Math.abs(d) >= halfWidth) return 0;
  const x = Math.PI * twoFc * d;
  const sinc = Math.abs(x) < 1e-9 ? 1 : Math.sin(x) / x;
  const c = Math.cos((Math.PI * d) / halfWidth);
  const window = 0.42 + 0.5 * c + 0.08 * (2 * c * c - 1);
  return sinc * window;
}

function downsampleWindowedSinc(
  src: Float32Array,
  fromRate: number,
  toRate: number,
  outLen: number,
): Float32Array {
  const ratio = fromRate / toRate;
  const halfWidth = Math.min(
    MAX_DOWNSAMPLE_HALF_WIDTH,
    Math.max(DOWNSAMPLE_MIN_HALF_WIDTH, Math.ceil(DOWNSAMPLE_TAPS_PER_RATIO * ratio)),
  );
  const tapCount = halfWidth * 2 + 1;
  const twoFc = (2 * DOWNSAMPLE_CUTOFF_SCALE) / ratio;
  const out = new Float32Array(outLen);
  const srcLen = src.length;

  const canCache = Number.isInteger(fromRate) && Number.isInteger(toRate);
  const g = canCache ? gcd(fromRate, toRate) : 0;
  const stepNum = canCache ? fromRate / g : 0;
  const stepDen = canCache ? toRate / g : 0;
  const useCache = canCache && stepDen <= MAX_PHASE_CACHE && stepDen * tapCount <= MAX_PHASE_TABLE_FLOATS;
  const phases: (Float64Array | undefined)[] | null = useCache ? new Array(stepDen) : null;

  // Normalize the full filter, even at frame zero. Cabinet IRs have silence
  // outside their bounds. Renormalizing a partial kernel boosts the earlier
  // channel of a stereo pair when its onset coincides with the trim point.
  const scratch = new Float64Array(tapCount);
  for (let i = 0; i < outLen; i++) {
    const index = phases ? Math.floor(i * stepNum / stepDen) : Math.floor(i * ratio);
    const phase = phases ? (i * stepNum) % stepDen : 0;
    let kernel = phases?.[phase];
    if (!kernel) {
      const frac = phases ? phase / stepDen : i * ratio - index;
      kernel = phases ? new Float64Array(tapCount) : scratch;
      let sum = 0;
      for (let m = 0; m < tapCount; m++) {
        kernel[m] = blackmanSincWeight(m - halfWidth - frac, twoFc, halfWidth);
        sum += kernel[m];
      }
      for (let m = 0; m < tapCount; m++) kernel[m] /= sum;
      if (phases) phases[phase] = kernel;
    }
    const base = index - halfWidth;
    const end = Math.min(tapCount, srcLen - base);
    let acc = 0;
    for (let m = Math.max(0, -base); m < end; m++) acc += src[base + m] * kernel[m];
    out[i] = acc;
  }
  return out;
}

/**
 * Bounded resampler for IR buffers.
 * Uses zero-phase Blackman-windowed sinc when downsampling and linear interpolation when upsampling.
 */
export function resampleChannel(src: Float32Array, fromRate: number, toRate: number): Float32Array {
  if (fromRate === toRate || src.length <= 1) return src.slice();
  if (!(fromRate > 0 && toRate > 0 && Number.isFinite(fromRate) && Number.isFinite(toRate))) {
    return src.slice();
  }
  const ratio = fromRate / toRate;
  const outLen = Math.max(1, Math.min(Math.round(src.length / ratio), Math.floor(MAX_IR_SECONDS * toRate)));
  if (toRate < fromRate) {
    return downsampleWindowedSinc(src, fromRate, toRate, outLen);
  }
  const out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const idx = i * ratio;
    const lo = Math.floor(idx);
    const hi = Math.min(src.length - 1, lo + 1);
    const frac = idx - lo;
    out[i] = src[lo] * (1 - frac) + src[hi] * frac;
  }
  return out;
}

/**
 * Align start (trim leading silence), resample to targetSampleRate, apply mono/stereo
 * channel policy, and optionally energy-normalize the IR so cabinet swaps stay level-matched.
 */
export function prepareIrData(decoded: DecodedIrData, options: IrPrepareOptions = {}): PreparedIrData {
  const targetRate = options.targetSampleRate ?? decoded.sampleRate;
  const alignStart = options.alignStart ?? true;
  const normalize = options.normalize ?? true;
  const forceMono = options.forceMono ?? false;

  // 1. Optional mono collapse
  let working: Float32Array[];
  if (forceMono && decoded.channels.length === 2) {
    const len = decoded.channels[0].length;
    const mono = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      mono[i] = 0.5 * (decoded.channels[0][i] + decoded.channels[1][i]);
    }
    working = [mono];
  } else {
    working = decoded.channels.map((ch) => ch.slice());
  }

  // 2. Leading-silence alignment
  let trimmedLeadingFrames = 0;
  if (alignStart && working[0].length > 1) {
    const len = working[0].length;
    let onset = 0;
    for (let i = 0; i < len; i++) {
      let amp = 0;
      for (let c = 0; c < working.length; c++) {
        const a = Math.abs(working[c][i]);
        if (a > amp) amp = a;
      }
      if (amp >= IR_ONSET_THRESHOLD) {
        onset = i;
        break;
      }
    }
    if (onset > 0) {
      trimmedLeadingFrames = onset;
      working = working.map((ch) => ch.subarray(onset).slice());
    }
  }

  // 3. Resample to target rate
  if (decoded.sampleRate !== targetRate) {
    working = working.map((ch) => resampleChannel(ch, decoded.sampleRate, targetRate));
  }

  // 4. Measure energy & optional energy normalization (target unit convolution energy ~0.45)
  let sumSq = 0;
  let peak = 0;
  const frameCount = working[0].length;
  for (let c = 0; c < working.length; c++) {
    const ch = working[c];
    for (let i = 0; i < frameCount; i++) {
      const v = ch[i];
      sumSq += v * v;
      const a = Math.abs(v);
      if (a > peak) peak = a;
    }
  }
  const avgEnergy = Math.sqrt(sumSq / Math.max(1, working.length));
  let normalizationGain = 1;
  if (normalize && avgEnergy > 1e-6) {
    // Target ~0.42 RMS energy (calibrated to match built-in biquad cab loudness)
    normalizationGain = Math.min(8, Math.max(0.05, 0.42 / avgEnergy));
    // Prevent individual IR tap from exceeding ±1.0
    if (peak * normalizationGain > 0.98) {
      normalizationGain = 0.98 / Math.max(1e-6, peak);
    }
    for (let c = 0; c < working.length; c++) {
      const ch = working[c];
      for (let i = 0; i < frameCount; i++) {
        ch[i] *= normalizationGain;
      }
    }
  }

  let finalPeak = 0;
  let finalSumSq = 0;
  for (let c = 0; c < working.length; c++) {
    const ch = working[c];
    for (let i = 0; i < frameCount; i++) {
      const v = ch[i];
      finalSumSq += v * v;
      const a = Math.abs(v);
      if (a > finalPeak) finalPeak = a;
    }
  }

  return {
    sampleRate: targetRate,
    channels: working,
    frameCount,
    trimmedLeadingFrames,
    normalizationGain,
    peak: finalPeak,
    rms: Math.sqrt(finalSumSq / Math.max(1, frameCount * working.length)),
  };
}

/** Convert raw WAV IR bytes directly into a Web Audio AudioBuffer for a target context. */
export function decodeIrToAudioBuffer(
  ctx: BaseAudioContext,
  wavBytes: ArrayBuffer | Uint8Array,
  options: Omit<IrPrepareOptions, "targetSampleRate"> = {},
): { ok: true; buffer: AudioBuffer; meta: PreparedIrData } | { ok: false; error: string } {
  const parsed = parseWavIr(wavBytes);
  if (!parsed.ok) return parsed;
  const prepared = prepareIrData(parsed.data, {
    ...options,
    targetSampleRate: ctx.sampleRate,
  });
  const buf = ctx.createBuffer(prepared.channels.length, prepared.frameCount, ctx.sampleRate);
  for (let c = 0; c < prepared.channels.length; c++) {
    buf.getChannelData(c).set(prepared.channels[c]);
  }
  return { ok: true, buffer: buf, meta: prepared };
}

/**
 * Generate a deterministic synthetic cabinet-style WAV IR (PCM16) for tests & fixtures.
 * Decaying resonant woody speaker impulse with optional leading silence.
 */
export function generateSyntheticCabinetWav(options: {
  sampleRate?: number;
  durationSec?: number;
  channels?: 1 | 2;
  leadingSilenceFrames?: number;
  bright?: boolean;
} = {}): Uint8Array {
  const sr = options.sampleRate ?? 44100;
  const dur = options.durationSec ?? 0.08;
  const chCount = options.channels ?? 1;
  const lead = options.leadingSilenceFrames ?? 0;
  const bright = options.bright ?? false;
  const frames = Math.max(64, Math.floor(sr * dur));
  const dataBytes = frames * chCount * 2;
  const totalBytes = 44 + dataBytes;
  const buf = new ArrayBuffer(totalBytes);
  const view = new DataView(buf);

  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, totalBytes - 8, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, chCount, true);
  view.setUint32(24, sr, true);
  view.setUint32(28, sr * chCount * 2, true);
  view.setUint16(32, chCount * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataBytes, true);

  let pos = 44;
  for (let i = 0; i < frames; i++) {
    const t = Math.max(0, (i - lead) / sr);
    let sL = 0;
    let sR = 0;
    if (i >= lead) {
      const env = Math.exp(-t * 95);
      const body = Math.sin(2 * Math.PI * 135 * t) * 0.45;
      const mid = Math.sin(2 * Math.PI * (bright ? 1900 : 880) * t) * (bright ? 0.42 : 0.32);
      const air = Math.sin(2 * Math.PI * (bright ? 4100 : 2400) * t) * (bright ? 0.25 : 0.12);
      const click = i === lead ? 0.65 : 0;
      sL = Math.max(-0.95, Math.min(0.95, (click + body + mid + air) * env));
      sR = chCount === 2
        ? Math.max(-0.95, Math.min(0.95, (click * 0.92 + body + Math.sin(2 * Math.PI * (bright ? 2050 : 940) * t) * 0.34 + air) * env))
        : sL;
    }
    view.setInt16(pos, Math.round(sL * 32767), true);
    pos += 2;
    if (chCount === 2) {
      view.setInt16(pos, Math.round(sR * 32767), true);
      pos += 2;
    }
  }
  return new Uint8Array(buf);
}

/** Shared decoded custom cabinet IR cache (keyed by asset ID) for live playback, preview & monitoring. */
export const cabinetIrBuffers = new Map<string, AudioBuffer>();
/** Raw WAV bytes for loaded custom IRs so OfflineAudioContext exports at 44.1 or 48 kHz can resample accurately. */
export const cabinetIrRawBytes = new Map<string, ArrayBuffer>();

let irCacheVersion = 0;
export function getCabinetIrCacheVersion(): number {
  return irCacheVersion;
}
export function bumpCabinetIrCacheVersion(): void {
  irCacheVersion += 1;
}

/**
 * Resolves a custom cabinet IR AudioBuffer matching `ctx.sampleRate`.
 * Prefers an explicit map if provided, then falls back to `cabinetIrBuffers` / `cabinetIrRawBytes`.
 */
export function resolveCabinetIrBuffer(
  ctx: BaseAudioContext,
  assetId: string,
  normalize = true,
  explicitMap?: ReadonlyMap<string, AudioBuffer>,
): AudioBuffer | undefined {
  const fromExplicit = explicitMap?.get(assetId);
  // ConvolverNode rejects mismatched sample rates. Resample supplied buffers
  // as well as stored WAV bytes when rendering a different rate.
  function matchRate(buffer: AudioBuffer): AudioBuffer | undefined {
    if ((buffer.numberOfChannels !== 1 && buffer.numberOfChannels !== 2) ||
        !(buffer.sampleRate >= MIN_IR_SAMPLE_RATE && buffer.sampleRate <= MAX_IR_SAMPLE_RATE) ||
        !(ctx.sampleRate >= MIN_IR_SAMPLE_RATE && ctx.sampleRate <= MAX_IR_SAMPLE_RATE) ||
        !(buffer.length > 0 && buffer.length / buffer.sampleRate <= MAX_IR_SECONDS + 0.001)) return undefined;
    const sameRate = buffer.sampleRate === ctx.sampleRate;
    let hasEnergy = false;
    const data: Float32Array[] = [];
    for (let i = 0; i < buffer.numberOfChannels; i++) {
      const channel = buffer.getChannelData(i);
      for (let j = 0; j < channel.length; j++) {
        if (!Number.isFinite(channel[j])) return undefined;
        if (sameRate && Math.abs(channel[j]) > 1e-7) hasEnergy = true;
      }
      if (sameRate) continue;
      const samples = resampleChannel(channel, buffer.sampleRate, ctx.sampleRate);
      for (let j = 0; j < samples.length; j++) {
        if (!Number.isFinite(samples[j])) return undefined;
        if (Math.abs(samples[j]) > 1e-7) hasEnergy = true;
      }
      data.push(samples);
    }
    if (!hasEnergy) return undefined;
    if (sameRate) return buffer;
    const output = ctx.createBuffer(data.length, data[0].length, ctx.sampleRate);
    data.forEach((samples, i) => output.getChannelData(i).set(samples));
    return output;
  }
  if (fromExplicit) return matchRate(fromExplicit);
  const raw = cabinetIrRawBytes.get(assetId);
  if (raw) {
    const res = decodeIrToAudioBuffer(ctx, raw, { normalize });
    if (res.ok && res.meta.peak > 0) return res.buffer;
  }
  const cached = cabinetIrBuffers.get(assetId);
  return cached && matchRate(cached);
}
