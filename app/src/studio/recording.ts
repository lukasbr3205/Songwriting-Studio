import {
  decodeAndValidateSampleWav, isDemoSampleAssetId, MAX_SAMPLER_PCM_BYTES, type DecodedSamplerWav,
} from "../audio/samplerEngine.ts";

import {
  barTicks,
  beatTicks,
  effectRanges,
  LIMITS,
  type Project,
  type Track,
  type AudioClip,
  type Effects,
} from "../storage/project.ts";
import { bpmAt } from "../storage/project.ts";
import type { ProjectStore } from "../storage/db.ts";
import { WebAudioSink, samples } from "../audio/webAudioSink.ts";
import { checkPluginBudget, DeviceChainHost } from "../audio/plugin/index.ts";
import { impulse } from "../audio/mix.ts";
import { TempoMap, MeterMap } from "../audio/tempo.ts";
import { Transport } from "../audio/transport.ts";
import { audibleTracks, projectEventProvider } from "../audio/events.ts";
import { mixdown, renderMixdownDetailed, encodeWav } from "../audio/wav.ts";
import {
  FX_PRESETS,
  FX_PRESET_LABELS,
  buildPluginChain,
  type FxPresetId,
} from "../audio/plugins.ts";
import {
  LiveInputSession,
  classifyInputError,
  listAudioInputsDetailed,
  type GrantedInputInfo,
  type InputMode,
  type LatencyDisclosure,
  type MonitorMode,
} from "../audio/liveInput.ts";
import { detectPitch } from "../audio/tuner.ts";
import {
  applyOffsetCompensationNonDestructive,
  computeRecordingPlan,
  generateLoopbackTestSignal,
  measureLoopbackOffsetMs,
  sliceLoopPasses,
} from "./recordingEngine.ts";
import { renderPluginRack, applyPresetToTrack } from "./pluginRack.ts";
import { PRO_FX_PRESETS } from "./ampRackUi.ts";
import { parseWavIr, cabinetIrRawBytes, bumpCabinetIrCacheVersion } from "../audio/cabinetIr.ts";

interface Host {
  project(): Project;
  db?: ProjectStore;
  tick(): number;
  click(): boolean;
  stop(): void;
  seek(tick: number): void;
  change(fn: (project: Project) => void, message: string): void;
  select(trackId: string, clipId: string): void;
  selectedTrack?: () => Track | undefined;
  render(): void;
  status(message: string, error?: boolean): void;
  sink(): WebAudioSink | undefined;
}

const element = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
const escape = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const decode = (data: ArrayBuffer) =>
  new OfflineAudioContext(2, 1, 44100).decodeAudioData(data);
const effects = Object.keys(effectRanges) as (keyof Effects)[];
const expanded = new Set<string>();
let activeAudioRecording = false;
export function isAudioRecordingActive(): boolean {
  return activeAudioRecording;
}

// Scope IDs by bank because some studio and legacy presets share a name.
const rigBanks = [
  {
    label: "Live essentials",
    presets: (Object.keys(FX_PRESETS) as FxPresetId[]).map((id) => ({
      id, label: FX_PRESET_LABELS[id], values: FX_PRESETS[id],
    })),
  },
  {
    label: "Studio FX Rack",
    presets: PRO_FX_PRESETS.map(({ id, label, values }) => ({
      id: "rack:" + id, label, values,
    })),
  },
];
export function monitorEffects(mode: MonitorMode, preset: string): Effects | undefined {
  if (mode !== "fx") return undefined;
  for (const bank of rigBanks) {
    const match = bank.presets.find((p) => p.id === preset);
    if (match) return { ...match.values };
  }
  return undefined;
}

// Dedicated headphone branch. Never place inserts between inputGain and capture.
// An overdub uses the destination strip and devices; a preset replaces that preview.
export function buildRigMonitorChain(
  ctx: BaseAudioContext,
  fx: Effects,
  target: Track | undefined,
  bpm: number,
) {
  const input = ctx.createGain();
  const output = ctx.createGain();
  const wetBus = ctx.createGain();
  let strip: ReturnType<typeof buildPluginChain> | undefined;
  let devices: DeviceChainHost | undefined;
  const dispose = () => {
    devices?.dispose();
    strip?.disconnect();
    devices = undefined;
    strip = undefined;
    input.disconnect();
    wetBus.disconnect();
    output.disconnect();
  };
  try {
    if (target?.fxBypass) {
      input.connect(output);
    } else {
      const stripFx = target ? target.fx ?? {} : fx;
      strip = buildPluginChain(ctx, input, wetBus, stripFx, impulse, bpm);
      const options = { initial: target?.plugins, bpm, liveInput: true, calibratedDSP: stripFx.calibratedDSP };
      devices = new DeviceChainHost(ctx, wetBus, output, options);
    }
    const unavailable = devices?.getProcessors().filter(p => p.unavailableReason).length ?? 0;
    return { input, output, dispose, unavailable };
  } catch (error) {
    dispose();
    throw error;
  }
}

export interface RigPrefs {
  deviceId: string;
  mode: InputMode;
  channelCount: 1 | 2;
  unprocessed: boolean;
  gainDb: number;
  monitorGainDb: number;
  monitor: MonitorMode;
  preset: string;
  preRollBars: number;
  countInBars: number;
  postRollBars: number;
  clickLevel: number;
  punchEnabled: boolean;
  punchInBar: number;
  punchOutBar: number;
  loopRecording: boolean;
  latencyMs: number;
  latencySource: "measured" | "reported" | "estimated" | "manual";
  overdub: boolean;
}

const rigPrefs: RigPrefs = {
  deviceId: "",
  mode: "instrument",
  channelCount: 1,
  unprocessed: true,
  gainDb: 0,
  monitorGainDb: 0,
  monitor: "off",
  preset: "clean-guitar",
  preRollBars: 0,
  countInBars: 1,
  postRollBars: 0,
  clickLevel: 1,
  punchEnabled: false,
  punchInBar: 1,
  punchOutBar: 3,
  loopRecording: false,
  latencyMs: 0,
  latencySource: "manual",
  overdub: false,
};

export function getRigPrefs(): Readonly<RigPrefs> {
  return rigPrefs;
}

export function updateRigPrefs(patch: Partial<RigPrefs>): void {
  Object.assign(rigPrefs, patch);
}

export function mixControls(t: Track) {
  return renderPluginRack(t, expanded);
}

const loading = new Map<string, Promise<void>>();
const sampleHashes = new WeakMap<AudioBuffer, string>();
const pendingSamples = new Map<string, Promise<AudioBuffer | undefined>>();

export function createSampleBuffer(wav: DecodedSamplerWav) {
  // decodeAudioData would resample to the active browser context. Keep the
  // source rate and let AudioBufferSourceNode transpose exactly once.
  const buffer = new AudioBuffer({ numberOfChannels: wav.channelCount, length: wav.frameCount, sampleRate: wav.sampleRate });
  wav.channels.forEach((channel, i) => buffer.getChannelData(i).set(channel));
  if (wav.sha256) sampleHashes.set(buffer, wav.sha256);
  return buffer;
}

function sampleReferences(p: Project) {
  const refs = new Map<string, string | undefined>();
  for (const tr of p.tracks) for (const z of tr.samplerPatch?.zones ?? []) {
    if (isDemoSampleAssetId(z.assetId)) continue;
    const prior = refs.get(z.assetId);
    if (prior && z.sha256 && prior !== z.sha256) throw Error("Conflicting WAV checksums. Relink the samples.");
    refs.set(z.assetId, z.sha256 ?? prior);
  }
  return refs;
}

async function readSamplerAsset(id: string, store: ProjectStore) {
  const data = await store.getAudio(id);
  if (!data) return;
  const decoded = await decodeAndValidateSampleWav(data.data);
  if (decoded.ok) return createSampleBuffer(decoded.value);
}

// Share the same validation and memory budget across studio, playback, WAV and stems.
export async function prepareSamplerAudio(p: Project, db?: ProjectStore, current = () => true, pendingId?: string) {
  let bytes = 0;
  const missing = new Set<string>();
  for (const [id, expected] of sampleReferences(p)) {
    if (!current()) break;
    if (id === pendingId) continue;
    let buffer = samples.get(id);
    if (db && (!buffer || !sampleHashes.has(buffer))) {
      let task = pendingSamples.get(id);
      if (!task) {
        task = readSamplerAsset(id, db).finally(() => pendingSamples.delete(id));
        pendingSamples.set(id, task);
      }
      buffer = await task.catch(() => undefined);
    }
    if (!current()) break;
    if (!buffer || (expected && sampleHashes.get(buffer) !== expected)) {
      missing.add(id);
      continue;
    }
    bytes += buffer.length * buffer.numberOfChannels * 4;
    if (bytes > MAX_SAMPLER_PCM_BYTES) throw Error("Sampler exceeds the 96 MiB decoded project limit. Remove a zone or use a shorter WAV.");
    samples.set(id, buffer);
  }
  return { bytes, missing };
}

export async function prepareAudio(p: Project, db?: ProjectStore, retainOthers = false) {
  // Retain only this project’s decoded clips. Deleted clips can be reloaded on undo/play.
  const ids = new Set(
    p.tracks.flatMap((t) =>
      t.clips.flatMap((c) => (c.kind === "audio" ? [c.audioId] : [])),
    ),
  );
  for (const id of sampleReferences(p).keys()) ids.add(id);
  if (!retainOthers) for (const id of samples.keys()) if (!ids.has(id)) { samples.delete(id); peakById.delete(id); }
  const audible = new Set(audibleTracks(p.tracks, p.mixer?.group));
  const sampler = await prepareSamplerAudio(p, db);
  for (const track of audible) {
    if (track.samplerPatch?.zones.some(z => z.enabled && sampler.missing.has(z.assetId))) {
      throw Error("Local WAV missing or unreadable. Relink it in FX Rack › Sampler, or mute the track.");
    }
  }
  let missing = 0;
  for (const track of p.tracks)
    for (const c of track.clips) {
      if (c.kind !== "audio" || samples.has(c.audioId)) continue;
      let task = loading.get(c.audioId);
      if (!task) {
        task = (async () => {
          const audio = await db?.getAudio(c.audioId);
          if (audio) samples.set(c.audioId, await decode(audio.data));
        })().finally(() => loading.delete(c.audioId));
        loading.set(c.audioId, task);
      }
      await task;
      if (!samples.has(c.audioId) && audible.has(track)) missing++;
    }
  // Preload any custom cabinet IR WAVs referenced by tracks or mixer buses (non-fatal on missing: amp falls back to built-in cab).
  const irIds = new Set<string>();
  for (const track of p.tracks) {
    if (track.fx?.cabIrAssetId) irIds.add(track.fx.cabIrAssetId);
  }
  if (p.mixer) {
    for (const bus of [p.mixer.group, p.mixer.room, p.mixer.delay, p.mixer.master]) {
      if (bus?.fx?.cabIrAssetId) irIds.add(bus.fx.cabIrAssetId);
    }
  }
  let irLoaded = false;
  for (const irId of irIds) {
    if (cabinetIrRawBytes.has(irId)) continue;
    try {
      const audio = await db?.getAudio(irId);
      if (audio?.data && parseWavIr(audio.data).ok) {
        cabinetIrRawBytes.set(irId, audio.data.slice(0));
        irLoaded = true;
      }
    } catch {
      // Non-fatal: built-in cabinet fallback handles missing/corrupt IR
    }
  }
  if (irLoaded) bumpCabinetIrCacheVersion();
  if (missing)
    throw Error(
      "Missing local recordings. Mute their tracks to play the rest, or import the audio files.",
    );
}

export interface PeakLevel {
  readonly samplesPerBucket: number;
  readonly bucketCount: number;
  readonly min: Float32Array;
  readonly max: Float32Array;
}

export interface WaveformMipmap {
  readonly sampleRate: number;
  readonly lengthSamples: number;
  readonly duration: number;
  readonly channels: number;
  /** Combined min/max pyramid across all channels at [64, 256, 1024, 4096] samples/bucket. */
  readonly levels: readonly PeakLevel[];
  /** Per-channel min/max pyramids when channels >= 2 (for stereo L/R waveform rendering). */
  readonly channelLevels: readonly (readonly PeakLevel[])[];
}

const PEAK_BUCKETS = [64, 256, 1024, 4096] as const;
const peakCache = new WeakMap<AudioBuffer, WaveformMipmap>();
const peakById = new Map<string, WaveformMipmap>();

function buildChannelLevels(data: Float32Array): PeakLevel[] {
  const baseSize = PEAK_BUCKETS[0];
  const baseCount = Math.max(1, Math.ceil(data.length / baseSize));
  const min0 = new Float32Array(baseCount);
  const max0 = new Float32Array(baseCount);
  for (let b = 0; b < baseCount; b++) {
    const start = b * baseSize;
    const end = Math.min(data.length, start + baseSize);
    let lo = 0;
    let hi = 0;
    for (let i = start; i < end; i++) {
      const v = data[i];
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
    min0[b] = lo;
    max0[b] = hi;
  }
  const levels: PeakLevel[] = [{ samplesPerBucket: baseSize, bucketCount: baseCount, min: min0, max: max0 }];
  for (let l = 1; l < PEAK_BUCKETS.length; l++) {
    const prev = levels[l - 1];
    const ratio = PEAK_BUCKETS[l] / prev.samplesPerBucket;
    const count = Math.max(1, Math.ceil(prev.bucketCount / ratio));
    const min = new Float32Array(count);
    const max = new Float32Array(count);
    for (let b = 0; b < count; b++) {
      const s = b * ratio;
      const e = Math.min(prev.bucketCount, s + ratio);
      let lo = 0;
      let hi = 0;
      for (let i = s; i < e; i++) {
        if (prev.min[i] < lo) lo = prev.min[i];
        if (prev.max[i] > hi) hi = prev.max[i];
      }
      min[b] = lo;
      max[b] = hi;
    }
    levels.push({ samplesPerBucket: PEAK_BUCKETS[l], bucketCount: count, min, max });
  }
  return levels;
}

/** Build or retrieve cached multi-resolution waveform peaks for an AudioBuffer (single pass, O(N) once). */
export function getWaveformMipmap(audio: AudioBuffer): WaveformMipmap {
  const existing = peakCache.get(audio);
  if (existing) return existing;
  const chCount = Math.max(1, Math.min(2, audio.numberOfChannels || 1));
  const channelLevels: PeakLevel[][] = [];
  let lengthSamples = audio.length || 0;
  for (let ch = 0; ch < chCount; ch++) {
    const chData = audio.getChannelData(ch);
    if (chData.length > lengthSamples) lengthSamples = chData.length;
    channelLevels.push(buildChannelLevels(chData));
  }
  let combined: PeakLevel[];
  if (chCount === 1) {
    combined = channelLevels[0];
  } else {
    combined = PEAK_BUCKETS.map((samplesPerBucket, idx) => {
      const l = channelLevels[0][idx];
      const r = channelLevels[1][idx];
      const count = l.bucketCount;
      const min = new Float32Array(count);
      const max = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        min[i] = Math.min(l.min[i], r.min[i]);
        max[i] = Math.max(l.max[i], r.max[i]);
      }
      return { samplesPerBucket, bucketCount: count, min, max };
    });
  }
  const mip: WaveformMipmap = {
    sampleRate: audio.sampleRate,
    lengthSamples,
    duration: audio.duration || (audio.sampleRate > 0 ? lengthSamples / audio.sampleRate : 0),
    channels: chCount,
    levels: combined,
    channelLevels,
  };
  peakCache.set(audio, mip);
  return mip;
}

export function getWaveformMipmapById(audioId: string): WaveformMipmap | undefined {
  const cached = peakById.get(audioId);
  if (cached) return cached;
  const audio = samples.get(audioId);
  if (!audio) return undefined;
  const mip = getWaveformMipmap(audio);
  peakById.set(audioId, mip);
  return mip;
}

/** Choose coarsest mip level with samplesPerBucket <= samplesPerPixel. */
export function pickPeakLevel(levels: readonly PeakLevel[], samplesPerPixel: number): PeakLevel {
  let chosen = levels[0];
  for (let i = 1; i < levels.length; i++) {
    if (levels[i].samplesPerBucket <= samplesPerPixel) chosen = levels[i];
    else break;
  }
  return chosen;
}

/** Read peak amplitude in [0, 1] over sample range [s0, s1) from a precomputed mip level. */
export function samplePeakRange(level: PeakLevel, s0: number, s1: number): { min: number; max: number; absPeak: number } {
  if (s1 <= s0 || level.bucketCount === 0) return { min: 0, max: 0, absPeak: 0 };
  const b0 = Math.max(0, Math.min(level.bucketCount - 1, Math.floor(s0 / level.samplesPerBucket)));
  const b1 = Math.max(b0 + 1, Math.min(level.bucketCount, Math.ceil(s1 / level.samplesPerBucket)));
  let lo = 0;
  let hi = 0;
  for (let b = b0; b < b1; b++) {
    if (level.min[b] < lo) lo = level.min[b];
    if (level.max[b] > hi) hi = level.max[b];
  }
  return { min: lo, max: hi, absPeak: Math.max(Math.abs(lo), Math.abs(hi)) };
}

/**
 * Draw ONLY the visible horizontal slice of an audio clip's waveform onto a canvas
 * using cached multi-resolution peaks (never rescans the raw AudioBuffer per frame).
 */
export function drawWaveformSlice(
  canvas: HTMLCanvasElement,
  peaks: WaveformMipmap,
  offsetSec: number,
  durationSec: number,
  visibleStartSec: number,
  visibleEndSec: number,
  opts: { color?: string; stereo?: boolean } = {},
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  const startSec = Math.max(0, visibleStartSec);
  const endSec = Math.min(durationSec, visibleEndSec);
  if (w <= 0 || h <= 0 || endSec <= startSec) return;

  const s0 = (offsetSec + startSec) * peaks.sampleRate;
  const s1 = (offsetSec + endSec) * peaks.sampleRate;
  const spp = Math.max(1, (s1 - s0) / w);
  const color = opts.color ?? "#e8e3d9";
  ctx.fillStyle = color;

  const isStereo = (opts.stereo ?? true) && peaks.channels >= 2 && h >= 20;
  if (isStereo) {
    const halfH = h / 2;
    const midL = halfH * 0.5;
    const midR = halfH + halfH * 0.5;
    const amp = halfH * 0.44;
    const lvlL = pickPeakLevel(peaks.channelLevels[0], spp);
    const lvlR = pickPeakLevel(peaks.channelLevels[1], spp);
    for (let x = 0; x < w; x++) {
      const a = s0 + (x / w) * (s1 - s0);
      const b = s0 + ((x + 1) / w) * (s1 - s0);
      if (a >= peaks.lengthSamples) break;
      const pL = samplePeakRange(lvlL, a, Math.min(peaks.lengthSamples, b));
      const pR = samplePeakRange(lvlR, a, Math.min(peaks.lengthSamples, b));
      const barL = Math.max(0.8, Math.sqrt(pL.absPeak) * amp);
      const barR = Math.max(0.8, Math.sqrt(pR.absPeak) * amp);
      ctx.fillRect(x, midL - barL, 1, barL * 2);
      ctx.fillRect(x, midR - barR, 1, barR * 2);
    }
  } else {
    const mid = h / 2;
    const amp = h * 0.45;
    const lvl = pickPeakLevel(peaks.levels, spp);
    for (let x = 0; x < w; x++) {
      const a = s0 + (x / w) * (s1 - s0);
      const b = s0 + ((x + 1) / w) * (s1 - s0);
      if (a >= peaks.lengthSamples) break;
      const p = samplePeakRange(lvl, a, Math.min(peaks.lengthSamples, b));
      const bar = Math.max(0.8, Math.sqrt(p.absPeak) * amp);
      ctx.fillRect(x, mid - bar, 1, bar * 2);
    }
  }
}

const waveCache = new WeakMap<AudioBuffer, Map<string, string>>();
export function waveform(c: AudioClip, project: Project) {
  const audio = samples.get(c.audioId);
  if (!audio) return "<small>Local audio unavailable</small>";
  const cache = waveCache.get(audio) ?? new Map<string, string>();
  const key = [
    c.offsetSeconds,
    c.startTick,
    c.lengthTicks,
    project.tempoMap.map((t) => `${t.tick}@${t.bpm}`).join(","),
  ].join(":");
  if (cache.has(key)) return cache.get(key)!;
  const mip = getWaveformMipmap(audio);
  const tempo = new TempoMap(project.tempoMap);
  const totalSec = tempo.secondsBetween(c.startTick, c.startTick + c.lengthTicks);
  const avgSpp = Math.max(1, (totalSec * mip.sampleRate) / 180);
  const lvl = pickPeakLevel(mip.levels, avgSpp);
  const sampleAt = (x: number) =>
    Math.floor(
      mip.sampleRate *
        (c.offsetSeconds +
          tempo.secondsBetween(
            c.startTick,
            c.startTick + (x * c.lengthTicks) / 180,
          )),
    );
  let lines = "";
  for (let x = 0; x < 180; x++) {
    const a = sampleAt(x);
    const b = Math.min(mip.lengthSamples, sampleAt(x + 1));
    const { absPeak } = a < mip.lengthSamples ? samplePeakRange(lvl, a, b) : { absPeak: 0 };
    const h = Math.min(12, Math.round(12 * Math.sqrt(absPeak)));
    lines += "M" + x + " " + (12 - h) + "V" + (12 + h);
  }
  const svg = `<svg class="waveform" viewBox="0 0 180 24" width="100%" height="24" preserveAspectRatio="none" aria-hidden="true"><path stroke="currentColor" d="${lines}"/></svg>`;
  if (cache.size >= 64) cache.clear();
  cache.set(key, svg);
  waveCache.set(audio, cache);
  return svg;
}

function makeAudioClip(
  p: Project,
  startTick: number,
  seconds: number,
  audioId: string,
): AudioClip {
  const tempo = new TempoMap(p.tempoMap);
  const safeSeconds = Math.max(0, seconds);
  const lengthTicks = Math.max(
    1,
    Math.round(
      tempo.secondsToTick(tempo.tickToSeconds(startTick) + safeSeconds) -
        startTick,
    ),
  );
  return {
    kind: "audio",
    id: crypto.randomUUID(),
    audioId,
    offsetSeconds: 0,
    startTick,
    lengthTicks,
    recordedBpm: bpmAt(p, startTick),
    sourceDurationSeconds: Math.round(safeSeconds * 1000) / 1000,
  };
}

export function takeTrack(
  p: Project,
  startTick: number,
  seconds: number,
  name: string,
  audioId: string,
  fx?: Effects,
  insertSource?: Track,
): Track {
  const clip = makeAudioClip(p, startTick, seconds, audioId);
  const id = crypto.randomUUID();
  // Never discard a recording because there is no room to copy its monitor rack.
  const copyInserts = checkPluginBudget(p.tracks, id, insertSource?.plugins?.length ?? 0).ok;
  return {
    id,
    kind: "audio",
    instrument: "audio",
    name: name.slice(0, 200),
    gainDb: 0,
    pan: 0,
    mute: false,
    solo: false,
    color: "#f19b93",
    ...(fx && Object.keys(fx).length ? { fx: { ...fx } } : {}),
    ...(copyInserts && insertSource?.plugins?.length ? {
      plugins: insertSource.plugins.map(p => ({ ...structuredClone(p), instanceId: crypto.randomUUID() })),
    } : {}),
    ...(insertSource?.fxBypass ? { fxBypass: true } : {}),
    clips: [clip],
  };
}

function canOverdubOnTrack(
  track: Track,
  startTick: number,
  lengthTicks: number,
): boolean {
  if (track.kind !== "audio" || track.clips.length >= LIMITS.clipsPerTrack) {
    return false;
  }
  const endTick = startTick + lengthTicks;
  return !track.clips.some(
    (c) => c.startTick < endTick && startTick < c.startTick + c.lengthTicks,
  );
}

export interface AddTakeOptions {
  targetTrackId?: string;
  fx?: Effects;
  insertSource?: Track;
  parentTrackId?: string;
  compGroupId?: string;
  passNumber?: number;
  recordedAt?: number;
  offsetCompensationMs?: number;
  latencySource?: "measured" | "reported" | "estimated" | "manual";
  forceNewTrack?: boolean;
  silentStatus?: boolean;
  onRackOmitted?: () => void;
}

export async function addTake(
  host: Host,
  p: Project,
  tick: number,
  data: ArrayBuffer,
  mime: string,
  name: string,
  opts?: AddTakeOptions,
): Promise<{ trackId: string; clipId: string; audioId: string }> {
  if (!host.db) throw Error("Local audio storage is unavailable.");
  const buffer = await decode(data.slice(0));
  if (buffer.duration > 600.01) throw Error("Choose a file under ten minutes.");
  const id = crypto.randomUUID();
  const tempo = new TempoMap(p.tempoMap);
  let clip: AudioClip = makeAudioClip(p, tick, buffer.duration, id);
  clip.name = name.slice(0, 80);
  clip.takeId = "take-" + crypto.randomUUID().slice(0, 8);
  clip.recordedAt = opts?.recordedAt ?? Date.now();
  if (opts?.parentTrackId) clip.parentTrackId = opts.parentTrackId;
  if (opts?.compGroupId) clip.compGroupId = opts.compGroupId;
  if (opts?.passNumber !== undefined) clip.passNumber = opts.passNumber;
  if (opts?.offsetCompensationMs) {
    clip = applyOffsetCompensationNonDestructive(
      clip,
      opts.offsetCompensationMs,
      tempo,
      opts.latencySource ?? "manual",
      tick,
    );
  }
  const target = !opts?.forceNewTrack && opts?.targetTrackId
    ? p.tracks.find((t) => t.id === opts.targetTrackId)
    : undefined;
  const overdub = Boolean(
    target && canOverdubOnTrack(target, clip.startTick, clip.lengthTicks),
  );
  if (!overdub && p.tracks.length >= LIMITS.tracks) {
    throw Error("Track limit reached.");
  }
  if (host.project().id !== p.id)
    throw Error("Project changed during import. Please try again.");
  // Persist raw audio to IndexedDB FIRST so earlier material stays untouched if storage fails.
  await host.db.putAudio(id, data, mime);
  if (host.project().id !== p.id) {
    await host.db.deleteAudioIfUnreferenced(id).catch(() => {});
    throw Error("Project changed during import. Please try again.");
  }
  samples.set(id, buffer);

  const rackWarning = " · Insert limit reached. Take saved without copied inserts.";
  let rackOmitted = false;
  function makeNewTake(song: Project) {
    const next = takeTrack(song, tick, buffer.duration, name, id, opts?.fx, opts?.insertSource);
    if (opts?.insertSource?.plugins?.length && !next.plugins) {
      rackOmitted = true;
      opts.onRackOmitted?.();
    }
    return next;
  }
  if (overdub && target) {
    let createdTrackId = target.id;
    host.change((song) => {
      const liveTarget = song.tracks.find(
        (t) => t.id === target.id && t.kind === "audio",
      );
      if (
        liveTarget &&
        canOverdubOnTrack(liveTarget, clip.startTick, clip.lengthTicks)
      ) {
        if (!clip.parentTrackId) clip.parentTrackId = liveTarget.id;
        liveTarget.clips.push(clip);
        liveTarget.clips.sort((a, b) => a.startTick - b.startTick);
      } else {
        const fallback = makeNewTake(song);
        fallback.clips = [clip];
        if (opts?.compGroupId) fallback.compGroupId = opts.compGroupId;
        createdTrackId = fallback.id;
        song.tracks.push(fallback);
      }
    }, "Recorded onto " + target.name);
    host.select(createdTrackId, clip.id);
    host.seek(tick);
    host.render();
    if (!opts?.silentStatus) {
      host.status(
        "Recorded onto " +
          target.name +
          (rackOmitted ? rackWarning : " · Compare with Solo or Mute, then save the project."),
      );
    }
    return { trackId: createdTrackId, clipId: clip.id, audioId: id };
  }

  const track = makeNewTake(host.project());
  if (!clip.parentTrackId) clip.parentTrackId = opts?.parentTrackId ?? track.id;
  track.clips = [clip];
  if (opts?.compGroupId) track.compGroupId = opts.compGroupId;
  host.change((song) => song.tracks.push(track), "Added " + name);
  host.select(track.id, clip.id);
  host.seek(tick);
  host.render();
  if (!opts?.silentStatus) {
    const overlapNote =
      opts?.targetTrackId && target
        ? " (placed on new track to avoid overlap)"
        : "";
    host.status(
      "Added " +
        name +
        overlapNote +
        (rackOmitted ? rackWarning : " · Compare with Solo or Mute, then save the project."),
    );
  }
  return { trackId: track.id, clipId: clip.id, audioId: id };
}

function saveFile(name: string, data: ArrayBuffer) {
  const url = URL.createObjectURL(new Blob([data], { type: "audio/wav" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name.replace(/[^\w-]+/g, "-").slice(0, 80) + ".wav";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/** Keep a one-way cursor per capture so a storage retry never re-adds committed passes. */
export function loopPassWriter() {
  let completed = 0;
  return async <T>(passes: readonly T[], write: (pass: T) => Promise<void>) => {
    while (completed < passes.length) {
      await write(passes[completed]);
      completed++;
    }
  };
}

async function record(host: Host) {
  if (document.getElementById("record-dialog")) return;
  if (!host.db) throw Error("Local audio storage is unavailable.");
  if (
    !navigator.mediaDevices?.getUserMedia ||
    typeof AudioWorkletNode === "undefined"
  ) {
    throw Error(
      "Recording needs a browser with microphone access on HTTPS or localhost.",
    );
  }
  const p = host.project();
  const armedTrack = p.tracks.find((t) => t.armed && t.kind === "audio");
  const selectedTrack = armedTrack ?? host.selectedTrack?.();
  const canSelectOverdub = Boolean(selectedTrack && selectedTrack.kind === "audio");
  if (!canSelectOverdub && p.tracks.length >= LIMITS.tracks) {
    throw Error("Track limit reached.");
  }
  const openerEl =
    document.activeElement instanceof HTMLElement && document.activeElement !== document.body
      ? document.activeElement
      : document.getElementById("record");

  const countInEl = document.getElementById("count-in") as HTMLInputElement | null;
  if (countInEl) rigPrefs.countInBars = countInEl.checked ? rigPrefs.countInBars || 1 : 0;
  rigPrefs.monitor = "off";

  const startTick = Math.round(host.tick());
  host.stop();
  host.seek(startTick);

  const presetOptions = rigBanks.map(({ label, presets }) =>
    `<optgroup label="${escape(label)}">` +
    presets.map(({ id, label }) =>
      `<option value="${escape(id)}"${rigPrefs.preset === id ? " selected" : ""}>${escape(label)}</option>`,
    ).join("") + "</optgroup>",
  ).join("");

  const meterMap = new MeterMap(p.timeSignatures);
  const startBar = meterMap.barBeatAt(startTick).bar;
  if (!rigPrefs.punchEnabled) {
    rigPrefs.punchInBar = startBar;
    rigPrefs.punchOutBar = startBar + 2;
  }

  const dialog = document.createElement("dialog");
  dialog.id = "record-dialog";
  dialog.className = "live-rig-dialog";
  dialog.setAttribute("aria-labelledby", "record-title");
  dialog.innerHTML = `<div class="live-rig">
    <div class="live-rig-header">
      <div class="live-rig-title">
        <h2 id="record-title">Live Guitar &amp; Mic Rig</h2>
        <span class="rig-status-pill is-awaiting" id="record-state" data-rig-state="awaiting" role="status" aria-live="polite">Awaiting input access…</span>
      </div>
      <button type="button" class="close" id="rig-close-x" aria-label="Close Live Rig">×</button>
    </div>

    <div class="rig-signal-path" id="rig-signal-path" aria-label="Recording signal path">
      <span class="rig-path-node" id="rig-path-in">Input: System default · ${rigPrefs.channelCount === 2 ? "Stereo" : "Mono"}</span>
      <span class="rig-path-arrow" aria-hidden="true">→</span>
      <span class="rig-path-node" id="rig-path-mode">${rigPrefs.mode === "instrument" ? "Guitar (Hi-Z)" : "Mic"}</span>
      <span class="rig-path-arrow" aria-hidden="true">→</span>
      <span class="rig-path-node" id="rig-path-mon">Monitor: Off</span>
      <span class="rig-path-arrow" aria-hidden="true">→</span>
      <span class="rig-path-node is-dest" id="rig-path-dest">${canSelectOverdub && (rigPrefs.overdub || armedTrack) ? `${armedTrack ? "Armed: " : "Target: "}${escape(selectedTrack!.name)}` : "Destination: New Audio track"}</span>
    </div>

    <div class="rig-error-callout" id="rig-error-callout" role="alert" hidden>
      <div class="rig-error-copy">
        <strong id="rig-error-title">Audio input unavailable</strong>
        <p id="rig-error-detail">Your song and earlier takes are untouched.</p>
      </div>
      <div class="rig-error-actions">
        <button type="button" class="rig-mini-btn primary" id="rig-retry-input">Retry Input</button>
        <button type="button" class="rig-mini-btn" id="rig-error-close">Close Rig</button>
      </div>
    </div>

    <div class="live-rig-body">
    <div class="live-rig-grid">
      <section class="tuner-card" id="rig-tuner-card" aria-label="Chromatic tuner">
        <div class="tuner-header">
          <span class="tuner-string-pill" id="tuner-string">Play a string</span>
          <span class="tuner-freq" id="tuner-freq">--.- Hz</span>
        </div>
        <div class="tuner-note-row">
          <span class="tuner-note" id="tuner-note">--</span>
          <span class="tuner-cents" id="tuner-cents">0¢</span>
        </div>
        <div class="tuner-gauge" aria-hidden="true">
          <div class="tuner-track">
            <div class="tuner-center-zone"></div>
            <div class="tuner-needle" id="tuner-needle" style="--cents-pct:50%"></div>
          </div>
          <div class="tuner-scale"><span>-50¢</span><span>0</span><span>+50¢</span></div>
        </div>
        <div class="rig-hw-meta" id="rig-hw-meta" aria-live="polite">
          <span class="rig-meta-chip" id="rig-granted-chip">Input: awaiting access</span>
          <span class="rig-meta-chip" id="rig-latency-chip">Latency: reported unavailable</span>
        </div>
      </section>

      <section class="rig-controls" aria-label="Input and monitoring controls">
        <div class="input-meter-wrap">
          <div class="input-meter-head">
            <span class="rig-field-label">Input Level <small id="rig-peak-hold" class="rig-peak-hold">Peak -∞ dB</small></span>
            <button type="button" class="clip-led" id="rig-clip-led" title="Click to clear clip indicator">CLIP</button>
          </div>
          <div class="input-meter-row">
            <div class="input-meter-bar" aria-hidden="true">
              <div class="input-meter-rms" id="rig-meter-rms" style="--rms:0%"></div>
              <div class="input-meter-peak" id="rig-meter-peak" style="--peak:0%"></div>
            </div>
            <meter hidden id="input-level" aria-label="Input level" value="0" high=".9" optimum=".4"></meter>
          </div>
        </div>

        <div class="rig-device-row">
          <label class="rig-field">
            <span class="rig-field-label">Audio Interface / Mic</span>
            <select id="input-device" class="rig-device-select"><option value="">System default</option></select>
          </label>
          <label class="rig-field rig-field-narrow">
            <span class="rig-field-label">Channels</span>
            <select id="rig-channels" class="rig-device-select">
              <option value="1" ${rigPrefs.channelCount === 1 ? "selected" : ""}>Mono (Ch 1)</option>
              <option value="2" ${rigPrefs.channelCount === 2 ? "selected" : ""}>Stereo (1–2)</option>
            </select>
          </label>
        </div>
        <small id="rig-device-note" class="rig-inline-note">Device names appear once microphone access is granted.</small>

        <div class="rig-routing-row">
          <div class="rig-field">
            <span class="rig-field-label">Input Mode</span>
            <div class="rig-mode-pills" role="group" aria-label="Input mode">
              <button type="button" class="rig-mode-btn" data-rig-mode="instrument" aria-pressed="${rigPrefs.mode === "instrument"}">Guitar (Hi-Z)</button>
              <button type="button" class="rig-mode-btn" data-rig-mode="microphone" aria-pressed="${rigPrefs.mode === "microphone"}">Mic</button>
            </div>
          </div>
          <div class="rig-field">
            <span class="rig-field-label">Monitor (Off by default)</span>
            <div class="rig-monitor-seg" role="group" aria-label="Direct monitor">
              <button type="button" class="rig-seg-btn" data-rig-mon="off" aria-pressed="true">Off</button>
              <button type="button" class="rig-seg-btn" data-rig-mon="dry" aria-pressed="false">Dry</button>
              <button type="button" class="rig-seg-btn" data-rig-mon="fx" aria-pressed="false">Live FX</button>
            </div>
          </div>
        </div>
        <p class="rig-safety-note" id="rig-monitor-warning" hidden>Headphones required to prevent feedback. If your interface has hardware Direct Monitor on, keep software Monitor Off to avoid double monitoring.</p>

        <div class="rig-routing-row">
          <label class="rig-field">
            <span class="rig-field-label">Live Tone Preset</span>
            <select id="rig-preset" class="rig-device-select" aria-describedby="rig-tone-help">${presetOptions}</select>
          </label>
          <label class="rig-field">
            <span class="rig-field-label">Count-in</span>
            <select id="rig-count-in" class="rig-device-select">
              <option value="0" ${rigPrefs.countInBars === 0 ? "selected" : ""}>Off</option>
              <option value="1" ${rigPrefs.countInBars === 1 ? "selected" : ""}>1 bar</option>
              <option value="2" ${rigPrefs.countInBars === 2 ? "selected" : ""}>2 bars</option>
            </select>
          </label>
        </div>

        <small id="rig-tone-help">Records dry PCM by default. Live FX saves as editable track effects; track fader never changes recorded gain.</small>

        <div class="rig-sliders">
          <label class="rig-slider-row">
            <span class="rig-slider-top"><span>Preamp Input Gain</span><output class="rig-readout" id="rig-gain-out">${rigPrefs.gainDb >= 0 ? "+" : ""}${rigPrefs.gainDb} dB</output></span>
            <input type="range" id="rig-gain" min="-12" max="24" step="1" value="${rigPrefs.gainDb}" />
          </label>
          <label class="rig-slider-row">
            <span class="rig-slider-top"><span>Monitor Level</span><output class="rig-readout" id="rig-mon-gain-out">${rigPrefs.monitorGainDb >= 0 ? "+" : ""}${rigPrefs.monitorGainDb} dB</output></span>
            <input type="range" id="rig-mon-gain" min="-36" max="6" step="1" value="${rigPrefs.monitorGainDb}" />
          </label>
        </div>

        <div class="rig-sliders">
          <label class="rig-slider-row">
            <span class="rig-slider-top"><span>Playback Click Level</span><output class="rig-readout" id="rig-click-out">${Math.round(rigPrefs.clickLevel * 100)}%</output></span>
            <input type="range" id="rig-click-level" min="0" max="150" step="5" value="${Math.round(rigPrefs.clickLevel * 100)}" />
          </label>
          <label class="rig-slider-row">
            <span class="rig-slider-top">
              <span>Input Offset (+ late)</span>
              <span class="rig-lat-actions">
                <output class="rig-readout" id="rig-lat-out">${rigPrefs.latencyMs >= 0 ? "+" : ""}${rigPrefs.latencyMs} ms</output>
                <button type="button" class="rig-mini-btn" id="rig-lat-measure" title="Play loopback calibration click">Measure</button>
                <button type="button" class="rig-mini-btn" id="rig-lat-reset" title="Reset offset compensation to 0 ms">Reset</button>
              </span>
            </span>
            <input type="range" id="rig-latency" min="-100" max="250" step="1" value="${rigPrefs.latencyMs}" />
          </label>
        </div>

        <div class="rig-punch-grid" aria-label="Punch and loop recording">
          <label class="rig-check-chip">
            <input type="checkbox" id="rig-punch" ${rigPrefs.punchEnabled ? "checked" : ""} />
            <span>Punch</span>
          </label>
          <label class="rig-num-chip">
            <span>In Bar</span>
            <input type="number" id="rig-punch-in" min="1" max="512" step="1" value="${rigPrefs.punchInBar}" ${rigPrefs.punchEnabled ? "" : "disabled"} />
          </label>
          <label class="rig-num-chip">
            <span>Out Bar</span>
            <input type="number" id="rig-punch-out" min="2" max="513" step="1" value="${rigPrefs.punchOutBar}" ${rigPrefs.punchEnabled ? "" : "disabled"} />
          </label>
          <label class="rig-check-chip">
            <input type="checkbox" id="rig-loop-rec" ${rigPrefs.loopRecording ? "checked" : ""} ${rigPrefs.punchEnabled ? "" : "disabled"} />
            <span>Loop Takes</span>
          </label>
          <label class="rig-num-chip">
            <span>Pre</span>
            <select id="rig-preroll">
              <option value="0" ${rigPrefs.preRollBars === 0 ? "selected" : ""}>0b</option>
              <option value="1" ${rigPrefs.preRollBars === 1 ? "selected" : ""}>1b</option>
              <option value="2" ${rigPrefs.preRollBars === 2 ? "selected" : ""}>2b</option>
            </select>
          </label>
          <label class="rig-num-chip">
            <span>Post</span>
            <select id="rig-postroll">
              <option value="0" ${rigPrefs.postRollBars === 0 ? "selected" : ""}>0b</option>
              <option value="1" ${rigPrefs.postRollBars === 1 ? "selected" : ""}>1b</option>
              <option value="2" ${rigPrefs.postRollBars === 2 ? "selected" : ""}>2b</option>
            </select>
          </label>
        </div>

        <div class="rig-options-row">
          <label class="rig-overdub-row">
            <input type="checkbox" id="rig-overdub" ${canSelectOverdub && (rigPrefs.overdub || armedTrack) ? "checked" : ""} ${canSelectOverdub ? "" : "disabled"} />
            <span>${canSelectOverdub ? `Overdub on "${escape(selectedTrack!.name)}"` : "Records onto a new Audio track"}</span>
          </label>
          <label class="rig-overdub-row">
            <input type="checkbox" id="rig-unprocessed" ${rigPrefs.unprocessed ? "checked" : ""} />
            <span>Unprocessed music input</span>
          </label>
        </div>

        <details class="rig-guide">
          <summary>First-verse quick guide (no feedback, non-destructive)</summary>
          <ol>
            <li>Put on headphones before enabling Dry or Live FX monitoring (or leave Monitor Off if your interface has hardware direct monitoring).</li>
            <li>Set Preamp Input Gain so loud strums or vocals peak around -12 to -6 dB without lighting CLIP.</li>
            <li>Use 1-bar Count-in (plus Punch + Loop Takes for repeated chorus passes). Raw dry PCM is always preserved; adjust offset or comp takes later in the Takes tab.</li>
          </ol>
        </details>
      </section>
    </div>
    </div>

    <div class="rig-take-bar">
      <button type="button" id="start-take" class="rig-btn-record primary" disabled>Record</button>
      <button type="button" id="end-take" class="rig-btn-keep" disabled>Keep take</button>
      <button type="button" id="retake-take" class="rig-btn-retake" disabled>Retake</button>
      <button type="button" id="discard-take" class="rig-btn-stop">Close</button>
    </div>
  </div>`;

  document.body.append(dialog);
  dialog.showModal();

  const device = element<HTMLSelectElement>("input-device");
  const channelsSelect = element<HTMLSelectElement>("rig-channels");
  const deviceNote = element("rig-device-note");
  const grantedChip = element("rig-granted-chip");
  const latencyChip = element("rig-latency-chip");
  const monitorWarning = element("rig-monitor-warning");
  const peakHoldEl = element("rig-peak-hold");
  const state = element("record-state");
  const meter = element<HTMLMeterElement>("input-level");
  const meterRms = element("rig-meter-rms");
  const meterPeak = element("rig-meter-peak");
  const clipLed = element<HTMLButtonElement>("rig-clip-led");
  const tunerCard = element("rig-tuner-card");
  const tunerNote = element("tuner-note");
  const tunerCents = element("tuner-cents");
  const tunerFreq = element("tuner-freq");
  const tunerString = element("tuner-string");
  const tunerNeedle = element("tuner-needle");
  const presetSelect = element<HTMLSelectElement>("rig-preset");
  const countInSelect = element<HTMLSelectElement>("rig-count-in");
  const preRollSelect = element<HTMLSelectElement>("rig-preroll");
  const postRollSelect = element<HTMLSelectElement>("rig-postroll");
  const punchInput = element<HTMLInputElement>("rig-punch");
  const punchInInput = element<HTMLInputElement>("rig-punch-in");
  const punchOutInput = element<HTMLInputElement>("rig-punch-out");
  const loopRecInput = element<HTMLInputElement>("rig-loop-rec");
  const unprocessedInput = element<HTMLInputElement>("rig-unprocessed");
  const gainInput = element<HTMLInputElement>("rig-gain");
  const gainOut = element("rig-gain-out");
  const monGainInput = element<HTMLInputElement>("rig-mon-gain");
  const monGainOut = element("rig-mon-gain-out");
  const clickLevelInput = element<HTMLInputElement>("rig-click-level");
  const clickOut = element("rig-click-out");
  const latencyInput = element<HTMLInputElement>("rig-latency");
  const latencyOut = element("rig-lat-out");
  const latResetBtn = element<HTMLButtonElement>("rig-lat-reset");
  const latMeasureBtn = element<HTMLButtonElement>("rig-lat-measure");
  const overdubInput = element<HTMLInputElement>("rig-overdub");
  const trackOption = new Option("Track inserts · " + (selectedTrack?.name ?? ""), "track");
  const syncDestination = () => {
    if (canSelectOverdub && overdubInput.checked) {
      presetSelect.prepend(trackOption);
      presetSelect.value = "track";
    } else {
      trackOption.remove();
      presetSelect.value = rigPrefs.preset;
    }
  };
  syncDestination();
  const monitorTarget = () =>
    overdubInput.checked && presetSelect.value === "track" ? selectedTrack : undefined;
  let unavailable = 0;
  const start = element<HTMLButtonElement>("start-take");
  const end = element<HTMLButtonElement>("end-take");
  const retake = element<HTMLButtonElement>("retake-take");
  const discard = element<HTMLButtonElement>("discard-take");
  const closeX = element<HTMLButtonElement>("rig-close-x");
  const pathIn = element("rig-path-in");
  const pathMode = element("rig-path-mode");
  const pathMon = element("rig-path-mon");
  const pathDest = element("rig-path-dest");
  const errorCallout = element("rig-error-callout");
  const errorTitle = element("rig-error-title");
  const errorDetail = element("rig-error-detail");
  const retryInputBtn = element<HTMLButtonElement>("rig-retry-input");
  const errorCloseBtn = element<HTMLButtonElement>("rig-error-close");

  const chunksL: Float32Array[] = [];
  const chunksR: Float32Array[] = [];
  let session: LiveInputSession | undefined;
  let sink: WebAudioSink | undefined;
  let backing: Transport | undefined;
  let countInHandles: unknown[] = [];
  let worklet: AudioWorkletNode | undefined;
  let workletLoaded = false;
  let timer: number | undefined;
  let tunerRaf: number | undefined;
  let clipTimer: number | undefined;
  let peakHold = 0;
  let peakHoldTime = 0;
  let pendingSave = false;
  let recording = false;
  let opening = false;
  let stopping = false;
  let complete = false;
  let released = false;
  let activePlan = computeRecordingPlan({ project: p, cursorTick: startTick, countInBars: rigPrefs.countInBars });

  type RigPhase = "awaiting" | "live" | "countin" | "recording" | "stopping" | "saving" | "denied" | "error" | "idle";
  const setStatus = (text: string, mode: RigPhase = "idle") => {
    state.textContent = text;
    state.dataset.rigState = mode;
    dialog.dataset.rigState = mode;
    state.classList.toggle("is-awaiting", mode === "awaiting");
    state.classList.toggle("is-live", mode === "live");
    state.classList.toggle("is-countin", mode === "countin");
    state.classList.toggle("is-recording", mode === "recording");
    state.classList.toggle("is-saving", mode === "saving" || mode === "stopping");
    state.classList.toggle("is-error", mode === "denied" || mode === "error");
  };

  const updateSignalPath = () => {
    const selectedOpt = device.selectedOptions?.[0]?.textContent?.trim() || "System default";
    const granted = session?.getGrantedInfo();
    const chLabel = rigPrefs.channelCount !== 2 ? "Mono"
      : granted && granted.channelCount < 2 ? "Mono (stereo requested)" : "Stereo";
    pathIn.textContent = `Input: ${selectedOpt} · ${chLabel}`;
    pathMode.textContent = rigPrefs.mode === "instrument" ? "Guitar (Hi-Z)" : "Mic";
    const target = monitorTarget();
    const toneHelp = element("rig-tone-help");
    toneHelp.textContent = "Capture stays dry. " + (target
      ? target.fxBypass
        ? "Track effects bypassed. Live FX passes dry input."
        : "Live FX uses the track strip and inserts before the fader." +
          (rigPrefs.monitor === "fx" && unavailable ? " Unavailable inserts bypassed: " + unavailable + "." : "")
      : overdubInput.checked
        ? "Live FX previews the preset. Overdubbing keeps the destination track effects."
        : "Live FX saves the preset as editable effects on the new track.");
    const monLabel = rigPrefs.monitor === "off" ? "Off" : rigPrefs.monitor === "dry" ? "Dry (headphones)" : "Live FX (headphones)";
    pathMon.textContent = `Monitor: ${monLabel}`;
    pathMon.classList.toggle("is-warn", rigPrefs.monitor !== "off");
    if (canSelectOverdub && overdubInput.checked && selectedTrack) {
      pathDest.textContent = `${armedTrack?.id === selectedTrack.id ? "Armed: " : "Overdub: "}${selectedTrack.name}`;
    } else {
      pathDest.textContent = "Destination: New Audio track";
    }
  };

  const hideErrorCallout = () => {
    errorCallout.hidden = true;
    retryInputBtn.textContent = "Retry Input";
    retryInputBtn.onclick = () => {
      if (!recording && !complete) void openPreview().catch(fail);
    };
  };

  const showErrorCallout = (title: string, detail: string, retryLabel = "Retry Input", onRetry?: () => void) => {
    errorTitle.textContent = title;
    errorDetail.textContent = pendingSave ? detail : `${detail} Your song and earlier takes are untouched.`;
    retryInputBtn.textContent = retryLabel;
    retryInputBtn.onclick = onRetry ?? (() => {
      if (!recording && !complete) void openPreview().catch(fail);
    });
    errorCallout.hidden = false;
  };
  errorCloseBtn.onclick = () => discard.click();
  hideErrorCallout();

  const updateGrantedAndLatency = (granted?: GrantedInputInfo, latency?: LatencyDisclosure) => {
    if (granted) {
      const chLabel = granted.channelCount >= 2 ? `${granted.channelCount}ch stereo` : "1ch mono";
      const dspLabel = granted.unprocessedGranted ? "raw unprocessed" : "browser DSP active";
      grantedChip.textContent = `Granted: ${chLabel} · ${Math.round(granted.sampleRate / 100) / 10}kHz · ${dspLabel}`;
    } else {
      grantedChip.textContent = "Input: disconnected";
    }
    if (latency && latency.reportedMs !== null) {
      latencyChip.textContent = `Reported audio latency: ${latency.reportedMs} ms · Offset: ${rigPrefs.latencyMs >= 0 ? "+" : ""}${rigPrefs.latencyMs} ms (${rigPrefs.latencySource})`;
    } else {
      latencyChip.textContent = `Reported latency: unavailable · Offset: ${rigPrefs.latencyMs >= 0 ? "+" : ""}${rigPrefs.latencyMs} ms (${rigPrefs.latencySource})`;
    }
  };

  const populateDevices = async (current: LiveInputSession) => {
    const { inputs, labelsAvailable } = await listAudioInputsDetailed();
    if (current !== session) return;
    const prev = rigPrefs.deviceId || device.value;
    device.innerHTML = `<option value="">System default</option>`;
    for (const d of inputs) {
      if (d.deviceId && d.deviceId !== "default") {
        device.add(new Option(d.label, d.deviceId));
      }
    }
    if (prev && [...device.options].some((o) => o.value === prev)) {
      device.value = prev;
    }
    deviceNote.textContent = labelsAvailable
      ? `${inputs.length} audio input${inputs.length === 1 ? "" : "s"} detected.`
      : "Browser hid device labels (grant microphone access to list hardware names).";
  };

  const onVisibilityChange = () => {
    if (document.visibilityState === "hidden" && !complete) {
      if (recording && worklet) {
        worklet.port.postMessage("end");
        host.status("Tab backgrounded — finalizing captured audio.", true);
      } else if (session && rigPrefs.monitor !== "off") {
        // Safety: mute software monitoring if tab is backgrounded; never silently re-enable.
        rigPrefs.monitor = "off";
        session.setMonitor("off");
        for (const b of dialog.querySelectorAll<HTMLButtonElement>("[data-rig-mon]")) {
          b.setAttribute("aria-pressed", String(b.dataset.rigMon === "off"));
        }
        monitorWarning.hidden = true;
        updateSignalPath();
      }
    }
  };

  const stopTake = () => {
    recording = false;
    stopping = false;
    activeAudioRecording = pendingSave;
    if (timer !== undefined) {
      clearInterval(timer);
      timer = undefined;
    }
    for (const h of countInHandles) sink?.cancel(h);
    countInHandles = [];
    backing?.dispose();
    backing = undefined;
    if (worklet) {
      worklet.port.onmessage = null;
      worklet.onprocessorerror = null;
      try {
        session?.getInputNode()?.disconnect(worklet);
        worklet.disconnect();
        worklet.port.close();
      } catch {
        /* ignore disconnect race */
      }
      worklet = undefined;
    }
    chunksL.length = 0;
    chunksR.length = 0;
    const recBtn = document.getElementById("record");
    recBtn?.setAttribute("aria-pressed", "false");
    recBtn?.classList.remove("is-recording");
    const recStopLbl = recBtn?.querySelector(".btn-label");
    if (recStopLbl) recStopLbl.textContent = "Live Rig";
    start.classList.remove("is-recording");
    start.setAttribute("aria-pressed", "false");
    start.disabled = !Boolean(session?.getInputNode());
    start.textContent = session?.getInputNode() ? "Record" : "Connect Input";
    end.disabled = true;
    end.textContent = "Keep take";
    retake.disabled = true;
    device.disabled = false;
    channelsSelect.disabled = false;
    discard.textContent = "Close";
  };

  const releaseAll = () => {
    if (released) return;
    released = true;
    stopTake();
    if (tunerRaf !== undefined) {
      cancelAnimationFrame(tunerRaf);
      tunerRaf = undefined;
    }
    if (clipTimer !== undefined) {
      clearTimeout(clipTimer);
      clipTimer = undefined;
    }
    document.removeEventListener("visibilitychange", onVisibilityChange);
    session?.close();
    session = undefined;
    sink = undefined;
  };

  const close = () => {
    if (complete) return;
    complete = true;
    pendingSave = activeAudioRecording = false;
    releaseAll();
    window.removeEventListener("pagehide", close);
    dialog.close();
    dialog.remove();
    const focusTarget =
      openerEl && openerEl.isConnected ? openerEl : document.getElementById("record");
    focusTarget?.focus({ preventScroll: true });
  };

  const fail = (error: unknown) => {
    if (complete) return;
    if (recording) stopTake();
    const info = classifyInputError(error);
    if (info.code === "aborted") {
      close();
      return;
    }
    const phase: RigPhase = info.code === "denied" ? "denied" : "error";
    setStatus(info.message, phase);
    updateGrantedAndLatency(undefined, undefined);
    start.textContent = "Connect Input";
    start.disabled = false;
    showErrorCallout(info.message, info.recovery, "Retry Input");
    host.status(`${info.message} ${info.recovery}`, true);
  };

  const activeFx = () => monitorEffects(rigPrefs.monitor, rigPrefs.preset);
  const applyMonitor = () => {
    try {
      session?.setMonitor(rigPrefs.monitor, activeFx());
    } catch (error) {
      // Monitoring failures leave dry capture and backing playback intact.
      rigPrefs.monitor = "off";
      const reason = error instanceof Error ? error.message : "Invalid monitor chain";
      host.status("Monitor off. " + reason, true);
      showErrorCallout("Monitor off", reason, "Dismiss", hideErrorCallout);
    }
    for (const btn of dialog.querySelectorAll<HTMLButtonElement>("[data-rig-mon]")) {
      btn.setAttribute("aria-pressed", String(btn.dataset.rigMon === rigPrefs.monitor));
    }
    monitorWarning.hidden = rigPrefs.monitor === "off";
    updateSignalPath();
  };

  const openPreview = async () => {
    if (complete || released || recording || opening) return false;
    opening = true;
    hideErrorCallout();
    start.disabled = true;
    const inputControls = [
      device, channelsSelect, unprocessedInput,
      ...dialog.querySelectorAll<HTMLButtonElement>("[data-rig-mode]"),
    ];
    for (const control of inputControls) control.disabled = true;
    setStatus("Awaiting input access…", "awaiting");
    session?.close();
    sink = undefined;
    workletLoaded = false;
    const current = new LiveInputSession({
      onInputEnded: () => {
        if (current !== session) return;
        if (recording && worklet) {
          end.disabled = retake.disabled = true;
          worklet.port.postMessage("end");
          host.status("Input disconnected. Saving captured audio without auto-reconnecting.", true);
        } else {
          // Never silently reconnect a lost input.
          current.close();
          session = undefined;
          rigPrefs.monitor = "off";
          applyMonitor();
          start.disabled = false;
          start.textContent = "Connect Input";
          setStatus("Input disconnected — reconnect manually", "error");
          updateGrantedAndLatency(undefined, undefined);
          showErrorCallout(
            "Audio input disconnected",
            "Reconnect your guitar interface or mic, then click Retry Input.",
            "Retry Input",
          );
          host.status("Audio input disconnected. Reconnect your device and select an input.", true);
        }
      },
      buildFxChain: (ctx, opts) => {
        const chain = buildRigMonitorChain(ctx, opts.fx ?? {}, monitorTarget(), bpmAt(p, startTick));
        unavailable = chain.unavailable;
        return chain;
      },
    });
    session = current;
    try {
      const info = await current.open({
        deviceId: rigPrefs.deviceId || undefined,
        mode: rigPrefs.mode,
        channelCount: rigPrefs.channelCount,
        unprocessed: rigPrefs.unprocessed,
        gainDb: rigPrefs.gainDb,
        monitorGainDb: rigPrefs.monitorGainDb,
        monitor: "off",
      });
      if (current !== session) return false;
      current.setGainDb(rigPrefs.gainDb);
      current.setMonitorGainDb(rigPrefs.monitorGainDb);
      applyMonitor();
      const ctx = current.getAudioContext();
      if (!ctx) throw Error("Audio input is not ready.");
      sink = new WebAudioSink(ctx);
      await populateDevices(current);
      if (current !== session) return false;
      updateGrantedAndLatency(info.granted, info.latency);
      updateSignalPath();
      start.textContent = "Record";
      start.disabled = false;
      setStatus(`Input ready · ${info.deviceLabel}`, "live");
      return true;
    } catch (error) {
      if (current !== session) return false;
      current.close();
      session = undefined;
      rigPrefs.deviceId = "";
      throw error;
    } finally {
      opening = false;
      for (const control of inputControls) control.disabled = false;
    }
  };

  const startMeterLoop = () => {
    let frameCount = 0;
    const tickLoop = () => {
      if (complete) return;
      if (session && session.getInputNode()) {
        const reading = session.readMeter();
        const peakPct = Math.min(100, Math.round(reading.peak * 100));
        const rmsPct = Math.min(100, Math.round(Math.sqrt(reading.rms) * 100));
        meter.value = Math.min(1, reading.peak);
        meterPeak.style.setProperty("--peak", `${peakPct}%`);
        meterRms.style.setProperty("--rms", `${rmsPct}%`);
        const nowMs = performance.now();
        if (reading.peak >= peakHold || nowMs - peakHoldTime > 1500) {
          peakHold = reading.peak;
          peakHoldTime = nowMs;
        }
        const db = peakHold > 1e-5 ? Math.max(-60, Math.round(20 * Math.log10(peakHold))) : null;
        peakHoldEl.textContent = db !== null ? `Peak ${db} dB` : "Peak -∞ dB";

        if (reading.clipping) {
          clipLed.classList.add("is-clipping");
          if (clipTimer !== undefined) clearTimeout(clipTimer);
          clipTimer = window.setTimeout(
            () => clipLed.classList.remove("is-clipping"),
            1500,
          );
        }
        // Run YIN chromatic tuner at ~20 fps to stay lightweight
        if (frameCount++ % 3 === 0) {
          const ctx = session.getAudioContext();
          const pitch = ctx ? detectPitch(reading.samples, ctx.sampleRate) : null;
          if (pitch) {
            const inTune = Math.abs(pitch.cents) <= 5;
            const pct = Math.max(0, Math.min(100, 50 + pitch.cents));
            tunerCard.classList.toggle("in-tune", inTune);
            tunerNote.innerHTML = `${escape(pitch.note)}<span class="tuner-octave">${pitch.octave}</span>`;
            const sign = pitch.cents > 0 ? "+" : "";
            tunerCents.textContent = `${sign}${pitch.cents}¢`;
            tunerCents.classList.toggle("in-tune", inTune);
            tunerCents.classList.toggle("is-flat", pitch.cents < -5);
            tunerCents.classList.toggle("is-sharp", pitch.cents > 5);
            tunerFreq.textContent = `${pitch.frequency.toFixed(1)} Hz`;
            tunerNeedle.style.setProperty("--cents-pct", `${pct}%`);
            tunerString.textContent = pitch.closestString
              ? `${pitch.closestString.name} string`
              : "Chromatic";
          } else {
            tunerCard.classList.remove("in-tune");
          }
        }
      }
      tunerRaf = requestAnimationFrame(tickLoop);
    };
    tunerRaf = requestAnimationFrame(tickLoop);
  };

  clipLed.onclick = () => {
    clipLed.classList.remove("is-clipping");
    peakHold = 0;
  };

  device.onchange = () => {
    rigPrefs.deviceId = device.value;
    updateSignalPath();
    if (!recording) void openPreview().catch(fail);
  };

  channelsSelect.onchange = () => {
    rigPrefs.channelCount = Number(channelsSelect.value) === 2 ? 2 : 1;
    updateSignalPath();
    if (!recording) void openPreview().catch(fail);
  };

  unprocessedInput.onchange = () => {
    rigPrefs.unprocessed = unprocessedInput.checked;
    if (!recording) void openPreview().catch(fail);
  };

  for (const btn of dialog.querySelectorAll<HTMLButtonElement>("[data-rig-mode]")) {
    btn.onclick = () => {
      if (recording || released) return;
      rigPrefs.mode = btn.dataset.rigMode as InputMode;
      for (const b of dialog.querySelectorAll<HTMLButtonElement>("[data-rig-mode]")) {
        b.setAttribute("aria-pressed", String(b === btn));
      }
      updateSignalPath();
      void openPreview().catch(fail);
    };
  }

  for (const btn of dialog.querySelectorAll<HTMLButtonElement>("[data-rig-mon]")) {
    btn.onclick = () => {
      rigPrefs.monitor = btn.dataset.rigMon as MonitorMode;
      applyMonitor();
    };
  }

  presetSelect.onchange = () => {
    if (presetSelect.value !== "track") rigPrefs.preset = presetSelect.value;
    if (rigPrefs.monitor === "fx") applyMonitor();
    else updateSignalPath();
  };

  countInSelect.onchange = () => {
    rigPrefs.countInBars = Math.max(0, Math.min(2, Number(countInSelect.value) || 0));
    if (countInEl) countInEl.checked = rigPrefs.countInBars > 0;
  };

  preRollSelect.onchange = () => {
    rigPrefs.preRollBars = Math.max(0, Math.min(2, Number(preRollSelect.value) || 0));
  };

  postRollSelect.onchange = () => {
    rigPrefs.postRollBars = Math.max(0, Math.min(2, Number(postRollSelect.value) || 0));
  };

  punchInput.onchange = () => {
    rigPrefs.punchEnabled = punchInput.checked;
    punchInInput.disabled = !rigPrefs.punchEnabled;
    punchOutInput.disabled = !rigPrefs.punchEnabled;
    loopRecInput.disabled = !rigPrefs.punchEnabled;
    if (!rigPrefs.punchEnabled) {
      rigPrefs.loopRecording = false;
      loopRecInput.checked = false;
    }
  };

  punchInInput.onchange = () => {
    const v = Math.max(1, Math.round(Number(punchInInput.value) || 1));
    rigPrefs.punchInBar = v;
    if (rigPrefs.punchOutBar <= v) {
      rigPrefs.punchOutBar = v + 1;
      punchOutInput.value = String(rigPrefs.punchOutBar);
    }
  };

  punchOutInput.onchange = () => {
    const v = Math.max(rigPrefs.punchInBar + 1, Math.round(Number(punchOutInput.value) || rigPrefs.punchInBar + 1));
    rigPrefs.punchOutBar = v;
    punchOutInput.value = String(v);
  };

  loopRecInput.onchange = () => {
    rigPrefs.loopRecording = loopRecInput.checked;
  };

  gainInput.oninput = () => {
    rigPrefs.gainDb = Number(gainInput.value);
    gainOut.textContent = `${rigPrefs.gainDb >= 0 ? "+" : ""}${rigPrefs.gainDb} dB`;
    session?.setGainDb(rigPrefs.gainDb);
  };

  monGainInput.oninput = () => {
    rigPrefs.monitorGainDb = Number(monGainInput.value);
    monGainOut.textContent = `${rigPrefs.monitorGainDb >= 0 ? "+" : ""}${rigPrefs.monitorGainDb} dB`;
    session?.setMonitorGainDb(rigPrefs.monitorGainDb);
  };

  clickLevelInput.oninput = () => {
    const pct = Math.max(0, Math.min(150, Number(clickLevelInput.value) || 0));
    rigPrefs.clickLevel = pct / 100;
    clickOut.textContent = `${pct}%`;
    backing?.setClickGain(rigPrefs.clickLevel);
  };

  latencyInput.oninput = () => {
    rigPrefs.latencyMs = Number(latencyInput.value);
    rigPrefs.latencySource = "manual";
    latencyOut.textContent = `${rigPrefs.latencyMs >= 0 ? "+" : ""}${rigPrefs.latencyMs} ms`;
    updateGrantedAndLatency(session?.getGrantedInfo(), session?.getLatencyDisclosure());
  };

  latResetBtn.onclick = () => {
    rigPrefs.latencyMs = 0;
    rigPrefs.latencySource = "manual";
    latencyInput.value = "0";
    latencyOut.textContent = "+0 ms";
    updateGrantedAndLatency(session?.getGrantedInfo(), session?.getLatencyDisclosure());
  };

  latMeasureBtn.onclick = async () => {
    if (recording || complete || !session?.getInputNode()) return;
    const ctx = session.getAudioContext();
    const inputNode = session.getInputNode();
    if (!ctx || !inputNode) return;
    latMeasureBtn.disabled = true;
    setStatus("Measuring loopback latency…", "live");
    try {
      if (!workletLoaded) {
        await ctx.audioWorklet.addModule(new URL("../audio/capture.js", import.meta.url));
        workletLoaded = true;
      }
      const ref = generateLoopbackTestSignal(ctx.sampleRate, 0.5, 0.05);
      const refBuf = ctx.createBuffer(1, ref.length, ctx.sampleRate);
      refBuf.copyToChannel(new Float32Array(ref), 0);
      const cap = new AudioWorkletNode(ctx, "pocket-capture", { channelCount: 1, channelCountMode: "explicit" });
      const recChunks: Float32Array[] = [];
      const playAt = ctx.currentTime + 0.08;
      const done = new Promise<Float32Array>((resolve) => {
        cap.port.onmessage = ({ data }) => {
          if (data === "end") {
            const total = recChunks.reduce((n, c) => n + c.length, 0);
            const out = new Float32Array(total);
            let off = 0;
            for (const c of recChunks) { out.set(c, off); off += c.length; }
            resolve(out);
          } else if (data instanceof Float32Array) {
            recChunks.push(data);
          }
        };
      });
      inputNode.connect(cap);
      cap.connect(ctx.destination);
      cap.port.postMessage({ type: "start", atSeconds: playAt, channels: 1, stopAtSeconds: playAt + 0.5 });
      const src = ctx.createBufferSource();
      src.buffer = refBuf;
      src.connect(ctx.destination);
      src.start(playAt);
      const recorded = await done;
      try { inputNode.disconnect(cap); cap.disconnect(); cap.port.close(); } catch {}
      const res = measureLoopbackOffsetMs(ref, recorded, ctx.sampleRate, 250);
      if (res.kind === "measured" && res.measuredMs !== null) {
        rigPrefs.latencyMs = Math.round(res.measuredMs);
        rigPrefs.latencySource = "measured";
        latencyInput.value = String(rigPrefs.latencyMs);
        latencyOut.textContent = `+${rigPrefs.latencyMs} ms`;
        setStatus(`Measured loopback: +${res.measuredMs} ms`, "live");
      } else {
        setStatus("Loopback click not detected — keep speakers audible or use loopback cable", "live");
      }
      updateGrantedAndLatency(session.getGrantedInfo(), session.getLatencyDisclosure());
    } catch (err) {
      setStatus("Loopback test failed", "live");
      host.status(err instanceof Error ? err.message : String(err), true);
    } finally {
      latMeasureBtn.disabled = false;
    }
  };

  overdubInput.onchange = () => {
    rigPrefs.overdub = overdubInput.checked;
    syncDestination();
    if (rigPrefs.monitor === "fx") applyMonitor();
    else updateSignalPath();
  };

  discard.onclick = () => {
    if ((pendingSave || (recording && chunksL.length)) && !confirm("Discard this unsaved take?")) return;
    close();
    host.status("Live rig closed.");
  };
  closeX.onclick = () => discard.click();
  dialog.oncancel = (event) => {
    event.preventDefault();
    discard.click();
  };
  window.addEventListener("pagehide", close, { once: true });
  document.addEventListener("visibilitychange", onVisibilityChange);

  const barToTick = (bar1Based: number) => {
    const b = Math.max(1, Math.round(bar1Based));
    let tick = 0;
    for (let i = 1; i < b; i++) {
      tick += barTicks(meterMap.signatureAt(tick));
    }
    return tick;
  };

  async function beginTake() {
    if (complete || released || recording || opening) return;
    // Connecting or retrying permission must never double as a Record gesture.
    if (!session?.getInputNode() || state.dataset.rigState === "error" || state.dataset.rigState === "denied") {
      await openPreview();
      return;
    }
    const ctx = session?.getAudioContext();
    const inputNode = session?.getInputNode();
    if (!ctx || !inputNode || !sink) throw Error("Audio input is not ready.");
    recording = true;
    stopping = false;
    activeAudioRecording = true;
    chunksL.length = 0;
    chunksR.length = 0;
    start.disabled = device.disabled = channelsSelect.disabled = true;
    retake.disabled = true;
    end.textContent = "Stop & Keep take";
    discard.textContent = "Cancel";
    setStatus("Preparing take…", "countin");

    await sink.resume();
    if (complete) return;
    await prepareAudio(p, host.db);
    if (complete) return;
    if (!workletLoaded) {
      await ctx.audioWorklet.addModule(
        new URL("../audio/capture.js", import.meta.url),
      );
      workletLoaded = true;
    }
    if (complete || !recording) return;

    const grantedCh = session?.getGrantedInfo()?.channelCount ?? 1;
    const captureChannels: 1 | 2 = rigPrefs.channelCount === 2 && grantedCh >= 2 ? 2 : 1;

    activePlan = computeRecordingPlan({
      project: p,
      cursorTick: startTick,
      preRollBars: rigPrefs.preRollBars,
      countInBars: rigPrefs.countInBars,
      postRollBars: rigPrefs.postRollBars,
      punchEnabled: rigPrefs.punchEnabled,
      punchInTick: rigPrefs.punchEnabled ? barToTick(rigPrefs.punchInBar) : undefined,
      punchOutTick: rigPrefs.punchEnabled ? barToTick(rigPrefs.punchOutBar) : undefined,
      loopRecording: rigPrefs.loopRecording,
    });

    const node = (worklet = new AudioWorkletNode(ctx, "pocket-capture", {
      channelCount: captureChannels,
      channelCountMode: "explicit",
    }));
    // The capture node taps input gain BEFORE the separate monitor effects path -> raw dry PCM.
    inputNode.connect(node);
    node.connect(ctx.destination);

    const tempo = new TempoMap(p.tempoMap);
    const signature = new MeterMap(p.timeSignatures);
    const lead = 0.15 + activePlan.countInSeconds;

    backing = new Transport({
      clock: () => ctx.currentTime,
      sink,
      tempoMap: tempo,
      meterMap: signature,
      provider: projectEventProvider(p),
      startLatencySeconds: lead,
    });
    backing.setMetronome(host.click());
    backing.setClickGain(rigPrefs.clickLevel);
    if (activePlan.loopRecording && activePlan.recordEndTick !== null) {
      backing.setLoop({ startTick: activePlan.recordStartTick, endTick: activePlan.recordEndTick });
    } else if (activePlan.playbackEndTick !== null) {
      backing.setEndTick(activePlan.playbackEndTick);
    }
    backing.seek(activePlan.playbackStartTick);

    // Capture a single shared AudioContext timestamp for bit-exact backing & worklet alignment.
    const playbackDownbeatAt = ctx.currentTime + lead;
    const captureStartAt = playbackDownbeatAt + activePlan.preRollSeconds;
    const captureStopAt = !activePlan.loopRecording && activePlan.passDurationSeconds !== null
      ? captureStartAt + activePlan.passDurationSeconds
      : undefined;

    backing.play(playbackDownbeatAt);
    for (const h of countInHandles) sink.cancel(h);
    countInHandles = [];
    for (const click of activePlan.countInClicks) {
      countInHandles.push(
        sink.schedule(
          { kind: "click", tick: 0, accent: click.accent, gain: rigPrefs.clickLevel },
          playbackDownbeatAt + click.offsetFromPlaybackStartSeconds,
          0.05,
        ),
      );
    }

    const recBtn = document.getElementById("record");
    recBtn?.setAttribute("aria-pressed", "true");
    recBtn?.classList.add("is-recording");
    const recStartLbl = recBtn?.querySelector(".btn-label");
    if (recStartLbl) recStartLbl.textContent = "Recording";
    start.classList.add("is-recording");
    start.setAttribute("aria-pressed", "true");

    const concat = (arr: Float32Array[]) => {
      const out = new Float32Array(arr.reduce((n, c) => n + c.length, 0));
      let off = 0;
      for (const c of arr) { out.set(c, off); off += c.length; }
      return out;
    };

    const onCaptureMessage = (data: MessageEvent["data"]) => {
      if (complete || !recording) return;
      if (data === "end") {
        end.disabled = retake.disabled = discard.disabled = true;
        setStatus("Saving take locally…", "saving");
        const capturedL = concat(chunksL);
        const capturedR = captureChannels === 2 ? concat(chunksR) : null;
        const rawChannels = capturedR ? [capturedL, capturedR] : [capturedL];
        pendingSave = capturedL.length > 0;
        stopTake();

        if (!capturedL.length) {
          setStatus("Take was empty — ready to try again.", "live");
          discard.disabled = false;
          return;
        }

        const baseName =
          (rigPrefs.mode === "instrument" ? "Guitar Take " : "Mic Take ") +
          (p.tracks.filter((t) => t.kind === "audio").length + 1);
        const targetTrackId =
          canSelectOverdub && overdubInput.checked ? selectedTrack?.id : undefined;
        const insertSource = rigPrefs.monitor === "fx" ? monitorTarget() : undefined;
        const trackFx = insertSource ? insertSource.fx : activeFx();
        const recordedAt = Date.now();
        const compGroupId = activePlan.loopRecording ? "comp-" + crypto.randomUUID().slice(0, 8) : undefined;
        const offsetMs = rigPrefs.latencyMs;
        const latSource = rigPrefs.latencySource;

        releaseAll();
        start.disabled = device.disabled = true;

        let rackOmitted = false;
        const saveRemaining = loopPassWriter();
        const saveWork = async () => {
          if (activePlan.loopRecording && activePlan.passDurationSeconds !== null) {
            const passes = sliceLoopPasses(rawChannels, ctx.sampleRate, activePlan.passDurationSeconds, {
              maxPasses: activePlan.maxPasses,
              minPartialSeconds: 0.15,
            });
            if (!passes.length) throw Error("No complete or usable loop pass was captured.");
            await saveRemaining(passes, async (pass) => {
              const wav = encodeWav(pass.channels, ctx.sampleRate);
              const passName = `${baseName} · Pass ${pass.passNumber}${pass.partial ? " (partial)" : ""}`;
              await addTake(host, p, activePlan.recordStartTick, wav, "audio/wav", passName, {
                parentTrackId: targetTrackId,
                compGroupId,
                passNumber: pass.passNumber,
                recordedAt,
                offsetCompensationMs: offsetMs,
                latencySource: latSource,
                fx: trackFx,
                insertSource,
                forceNewTrack: true,
                silentStatus: true,
                onRackOmitted: () => { rackOmitted = true; },
              });
            });
            host.status(`Saved ${passes.length} loop take${passes.length === 1 ? "" : "s"} locally · Open Takes to comp.${rackOmitted ? " Insert limit reached. Some takes have no copied inserts." : ""}`);
          } else {
            // Preserve dry, untrimmed PCM; apply offset compensation non-destructively via clip metadata.
            const wav = encodeWav(rawChannels, ctx.sampleRate);
            await addTake(host, p, activePlan.recordStartTick, wav, "audio/wav", baseName, {
              targetTrackId,
              parentTrackId: targetTrackId,
              passNumber: 1,
              recordedAt,
              offsetCompensationMs: offsetMs,
              latencySource: latSource,
              fx: trackFx,
              insertSource,
            });
          }
        };

        const runSave = () =>
          void saveWork()
            .then(close)
            .catch((error) => {
              const fallbackWav = encodeWav(rawChannels, ctx.sampleRate);
              setStatus("Local save failed — download or retry.", "error");
              discard.disabled = false;
              start.disabled = false;
              discard.textContent = "Discard unsaved take";
              start.textContent = "Download take";
              start.onclick = () => saveFile(baseName, fallbackWav);
              showErrorCallout(
                "Could not save take to local storage",
                "Your captured audio is still in memory. Retry Save or download the WAV file before closing.",
                "Retry Save",
                () => {
                  hideErrorCallout();
                  setStatus("Saving take locally…", "saving");
                  start.disabled = discard.disabled = true;
                  runSave();
                },
              );
              start.focus();
              host.status(String(error), true);
            });
        runSave();
        return;
      }

      if (data instanceof Float32Array) {
        chunksL.push(data);
      } else if (data && typeof data === "object" && data.type === "chunk" && Array.isArray(data.channels)) {
        if (data.channels[0] instanceof Float32Array) chunksL.push(data.channels[0]);
        if (data.channels[1] instanceof Float32Array) chunksR.push(data.channels[1]);
      }
      if (chunksL.length === 1) {
        end.disabled = false;
        end.focus();
      }
    };

    node.port.onmessage = ({ data }) => onCaptureMessage(data);
    node.onprocessorerror = () => {
      if (!recording || node !== worklet) return;
      if (!chunksL.length) {
        fail(Error("Audio processor stopped unexpectedly."));
        return;
      }
      // The failed worklet cannot send its normal end message. Keep the PCM
      // already received, including the download fallback on storage failure.
      host.status("Input processing stopped. Saving the partial take.", true);
      onCaptureMessage("end");
    };

    node.port.postMessage({
      type: "start",
      atSeconds: captureStartAt,
      channels: captureChannels,
      ...(captureStopAt !== undefined ? { stopAtSeconds: captureStopAt } : {}),
    });

    end.onclick = () => {
      if (!recording || stopping) return;
      stopping = true;
      end.disabled = true;
      retake.disabled = true;
      setStatus("Stopping capture…", "stopping");
      node.port.postMessage("end");
    };
    retake.onclick = () => {
      stopTake();
      setStatus("Ready for retake", "live");
      start.focus();
    };
    retake.disabled = false;

    timer = window.setInterval(() => {
      if (stopping || !recording) return;
      const elapsed = ctx.currentTime - captureStartAt;
      let label: string;
      let phase: RigPhase;
      if (ctx.currentTime < playbackDownbeatAt) {
        const rem = playbackDownbeatAt - ctx.currentTime;
        label = activePlan.countInBeats
          ? "Count-in · " + Math.min(activePlan.countInBeats, Math.ceil(rem / activePlan.countInBeatSeconds))
          : "Ready…";
        phase = "countin";
      } else if (elapsed < 0) {
        label = "Pre-roll · " + Math.max(0.1, -elapsed).toFixed(1) + "s";
        phase = "countin";
      } else if (activePlan.loopRecording && activePlan.passDurationSeconds) {
        const passNum = Math.floor(elapsed / activePlan.passDurationSeconds) + 1;
        label = `● LOOP REC · Pass ${passNum} · ${Math.floor(elapsed / 60)}:${String(Math.floor(elapsed % 60)).padStart(2, "0")}`;
        phase = "recording";
      } else {
        label =
          "● REC " +
          Math.floor(elapsed / 60) +
          ":" +
          String(Math.floor(elapsed % 60)).padStart(2, "0");
        phase = "recording";
      }
      if (state.textContent !== label || state.dataset.rigState !== phase) {
        setStatus(label, phase);
      }
    }, 60);
  }

  start.onclick = () => {
    void beginTake().catch(fail);
  };

  startMeterLoop();
  void openPreview().catch((err) => {
    if (complete) return;
    fail(err);
    start.disabled = false;
  });
}

/**
 * Compact Recording Setup Strip rendered inline in Studio when a track is armed.
 * Requests microphone access ONLY on explicit user click ("Open Live Rig" / "Connect").
 */
export function renderRecordingSetupStrip(project: Project): string {
  const armed = project.tracks.find((t) => t.armed && t.kind === "audio");
  if (!armed) return "";
  const meter = new MeterMap(project.timeSignatures);
  const punchText = rigPrefs.punchEnabled
    ? `Punch Bar ${rigPrefs.punchInBar}–${rigPrefs.punchOutBar}${rigPrefs.loopRecording ? " (Loop Takes)" : ""}`
    : "Open take";
  const latSign = rigPrefs.latencyMs >= 0 ? "+" : "";
  const chText = rigPrefs.channelCount === 2 ? "Stereo" : "Mono";
  const modeText = rigPrefs.mode === "instrument" ? "Guitar (Hi-Z)" : "Mic";
  return `<div class="rec-setup-strip" id="rec-setup-strip" role="region" aria-label="Recording setup strip">
    <span class="rec-strip-badge">● ARMED · ${escape(armed.name)}</span>
    <span class="rec-strip-chip">${modeText} · ${chText}</span>
    <span class="rec-strip-chip">Monitor: <strong>${rigPrefs.monitor.toUpperCase()}</strong></span>
    <span class="rec-strip-chip">${punchText} · Count-in ${rigPrefs.countInBars}b · ${meter.signatureAt(0).numerator}/${meter.signatureAt(0).denominator}</span>
    <span class="rec-strip-chip">Offset ${latSign}${rigPrefs.latencyMs} ms (${rigPrefs.latencySource})</span>
    <span class="rec-strip-actions">
      <button type="button" class="rec-strip-btn primary" data-act="open-rig">Open Live Rig &amp; Connect</button>
      <button type="button" class="rec-strip-btn" data-act="disarm-all">Disarm</button>
    </span>
  </div>`;
}

export function setupRecording(host: Host) {
  const fail = (err: unknown) =>
    host.status(err instanceof Error ? err.message : String(err), true);
  element("record").addEventListener("click", () => {
    void record(host).catch(fail);
  });
  element("audio-import").addEventListener("click", () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "audio/*";
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;
      if (file.size > 120 * 1024 * 1024)
        return host.status("Choose audio smaller than 120 MB.", true);
      const p = host.project(),
        at = Math.round(host.tick());
      host.stop();
      host.status("Decoding audio…");
      void file
        .arrayBuffer()
        .then((data) =>
          addTake(host, p, at, data, file.type, file.name.trim() || "Audio"),
        )
        .catch(fail);
    };
    input.click();
  });
  const button = element<HTMLButtonElement>("wav-export");
  const protectedButton = element<HTMLButtonElement>("wav-protected");
  const exportMix = async (protectPeaks: boolean) => {
    const p = host.project();
    button.disabled = protectedButton.disabled = true;
    try {
      host.status("Rendering stereo WAV…");
      await prepareAudio(p, host.db);
      const res = await renderMixdownDetailed(p, { protectPeaks });
      saveFile(protectPeaks ? p.name.slice(0, 68) + "-protected" : p.name, res.wav);
      if (protectPeaks) {
        const reduction = res.peakReductionDb ?? 0;
        host.status(reduction > 0
          ? `Exported protected WAV. Both channels lowered by ${reduction.toFixed(2)} dB for an estimated −1 dBTP ceiling.`
          : "Exported protected WAV. Estimated peaks were within −1 dBTP. No reduction needed.");
        return;
      }
      const peakStr = Number.isFinite(res.peakDb) ? `${res.peakDb.toFixed(1)} dBFS` : "-∞ dBFS";
      if (res.clippedSamples > 0 || res.peakDb >= -0.1) {
        host.status(
          `Exported ${(res.sampleRate / 1000).toFixed(1)} kHz stereo WAV — clipping warning: peak ${peakStr} (${res.clippedSamples} clipped samples). Lower master or enable limiter.`,
          true,
        );
      } else {
        host.status(
          `Exported ${(res.sampleRate / 1000).toFixed(1)} kHz stereo WAV (peak ${peakStr}, ${res.durationSeconds.toFixed(1)}s).`,
        );
      }
    } catch (e) {
      fail(e);
    } finally {
      button.disabled = protectedButton.disabled = false;
    }
  };
  button.addEventListener("click", () => exportMix(false));
  protectedButton.addEventListener("click", () => exportMix(true));
  document.addEventListener(
    "toggle",
    (event) => {
      const node = event.target;
      if (
        node instanceof HTMLDetailsElement &&
        node.matches(".track-fx[data-channel]")
      ) {
        const id = node.dataset.channel!;
        if (node.open) expanded.add(id);
        else expanded.delete(id);
      }
    },
    true,
  );
  document.addEventListener("input", (event) => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || !input.dataset.fx) return;
    const output = input.parentElement?.querySelector("output");
    if (output) output.textContent = input.value + input.dataset.unit;
  });
  document.addEventListener("change", (event) => {
    const target = event.target;
    if (target instanceof HTMLSelectElement && target.dataset.fxPreset) {
      const channelId = target.dataset.fxPreset;
      const presetKey = target.value;
      try {
        host.change((p) => {
          const t = p.tracks.find((tr) => tr.id === channelId);
          if (t) applyPresetToTrack(t, presetKey);
        }, "Applied FX preset");
      } catch (e) {
        fail(e);
      }
      return;
    }
    if (!(target instanceof HTMLInputElement) || !target.dataset.fx) return;
    const key = target.dataset.fx as keyof Effects;
    if (!effects.includes(key)) return;
    try {
      host.change((p) => {
        const t = p.tracks.find((t) => t.id === target.dataset.channel);
        if (t) t.fx = { ...t.fx, [key]: Number(target.value) };
      }, "Adjusted effects");
      for (const next of document.querySelectorAll<HTMLInputElement>(
        "input[data-fx]",
      )) {
        if (
          next.dataset.channel === target.dataset.channel &&
          next.dataset.fx === key
        )
          next.focus({ preventScroll: true });
      }
    } catch (e) {
      fail(e);
    }
  });
  document.addEventListener("click", (event) => {
    const btn = (event.target as Element | null)?.closest<HTMLButtonElement>(
      "[data-fx-reset]",
    );
    if (!btn) return;
    const channelId = btn.dataset.fxReset!;
    try {
      host.change((p) => {
        const t = p.tracks.find((tr) => tr.id === channelId);
        if (t) applyPresetToTrack(t, "flat");
      }, "Reset track FX");
    } catch (e) {
      fail(e);
    }
  });
  const peakHold = new Map<string, { l: number; r: number; tL: number; tR: number; clipped: boolean }>();
  const dbToPct = (lin: number): number => {
    if (lin <= 1e-4) return 0;
    const db = 20 * Math.log10(lin);
    return Math.max(0, Math.min(100, ((db + 60) / 60) * 100));
  };

  document.addEventListener("click", (event) => {
    const target = event.target as Element | null;
    const resetOne = target?.closest<HTMLElement>("[data-clip-reset]");
    if (resetOne) {
      const id = resetOne.dataset.clipReset!;
      peakHold.delete(id);
      resetOne.classList.remove("is-clipped");
      return;
    }
    if (target?.closest("[data-act='mixer-reset-clips']")) {
      peakHold.clear();
      for (const el of document.querySelectorAll<HTMLElement>("[data-clip-reset]")) {
        el.classList.remove("is-clipped");
      }
    }
  });

  const updateMeterDom = (id: string, m: { peakL: number; peakR: number; rmsL: number; rmsR: number; clippedL?: boolean; clippedR?: boolean; gainReductionDb?: number; stripGainReductionDb?: number }, now: number) => {
    const prev = peakHold.get(id) ?? { l: 0, r: 0, tL: now, tR: now, clipped: false };
    if (m.peakL >= prev.l) { prev.l = m.peakL; prev.tL = now; }
    else if (now - prev.tL > 1200) { prev.l = Math.max(m.peakL, prev.l * 0.92); }
    if (m.peakR >= prev.r) { prev.r = m.peakR; prev.tR = now; }
    else if (now - prev.tR > 1200) { prev.r = Math.max(m.peakR, prev.r * 0.92); }
    if (m.clippedL || m.clippedR) prev.clipped = true;
    peakHold.set(id, prev);

    const esc = CSS.escape(id);
    const pL = document.querySelector<HTMLElement>(`[data-peak-l="${esc}"]`);
    if (pL) pL.style.height = `${dbToPct(m.peakL).toFixed(1)}%`;
    const pR = document.querySelector<HTMLElement>(`[data-peak-r="${esc}"]`);
    if (pR) pR.style.height = `${dbToPct(m.peakR).toFixed(1)}%`;
    const rL = document.querySelector<HTMLElement>(`[data-rms-l="${esc}"]`);
    if (rL) rL.style.height = `${dbToPct(m.rmsL).toFixed(1)}%`;
    const rR = document.querySelector<HTMLElement>(`[data-rms-r="${esc}"]`);
    if (rR) rR.style.height = `${dbToPct(m.rmsR).toFixed(1)}%`;
    const hL = document.querySelector<HTMLElement>(`[data-hold-l="${esc}"]`);
    if (hL) hL.style.bottom = `${dbToPct(prev.l).toFixed(1)}%`;
    const hR = document.querySelector<HTMLElement>(`[data-hold-r="${esc}"]`);
    if (hR) hR.style.bottom = `${dbToPct(prev.r).toFixed(1)}%`;
    const clipEl = document.querySelector<HTMLElement>(`[data-clip-reset="${esc}"]`);
    if (clipEl) clipEl.classList.toggle("is-clipped", prev.clipped);
    const dbEl = document.querySelector<HTMLElement>(`[data-peak-db="${esc}"]`);
    if (dbEl) {
      const peak = Math.max(m.peakL, m.peakR);
      dbEl.textContent = peak > 1e-4 ? `${(20 * Math.log10(peak)).toFixed(1)} dB` : "-∞ dB";
    }
    if (typeof m.gainReductionDb === "number") {
      const grBar = document.querySelector<HTMLElement>(`[data-gr-meter="${esc}"]`);
      const grVal = document.querySelector<HTMLElement>(`[data-gr-readout="${esc}"]`);
      const grAbs = Math.max(0, -(m.stripGainReductionDb ?? m.gainReductionDb));
      if (grBar) grBar.style.width = `${Math.min(100, (grAbs / 24) * 100).toFixed(1)}%`;
      if (grVal) grVal.textContent = grAbs > 0.05 ? `-${grAbs.toFixed(1)} dB` : "0.0 dB";
    }
  };

  let lastFrame = 0;
  const tickMeters = (now: number) => {
    window.requestAnimationFrame(tickMeters);
    if (document.hidden || now - lastFrame < 33) return;
    lastFrame = now;
    const sink = host.sink();
    if (!sink) return;
    for (const meter of document.querySelectorAll<HTMLMeterElement>(".track-meter")) {
      const ch = meter.dataset.channel;
      if (!ch) continue;
      const m = sink.readTrackMeter(ch);
      const value = Math.min(1, Math.max(m.peakL, m.peakR));
      if (meter.value !== value) meter.value = value;
      updateMeterDom(ch, m, now);
    }
    for (const busId of ["group", "room", "delay", "master"] as const) {
      const bm = sink.readBusMeter(busId);
      updateMeterDom(`bus:${busId}`, bm, now);
      updateMeterDom(busId, bm, now);
    }
    const masterMeters = document.querySelectorAll<HTMLMeterElement>("#master-meter, [data-master-meter]");
    if (masterMeters.length) {
      const peak = Math.min(1, sink.masterPeak());
      for (const m of masterMeters) {
        if (m.value !== peak) m.value = peak;
      }
    }
  };
  window.requestAnimationFrame(tickMeters);
}
