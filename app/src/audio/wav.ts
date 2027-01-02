import { protectExportPeak } from "./exportPeak.ts";
import type { Project } from "../storage/project.ts";
import { projectEndTick, projectEventProvider } from "./events.ts";
import { isDemoSampleAssetId } from "./samplerEngine.ts";
import { samples, WebAudioSink } from "./webAudioSink.ts";
import { evaluateWamExportPolicy } from "./wam/wamAdapter.ts";
import { isWamTypeId } from "./wam/wamAllowlist.ts";
import { renderOfflineWindows } from "./offlineWindows.ts";
import { TempoMap } from "./tempo.ts";
import { linearToDb, resolveMixAudibility } from "./mixGraph.ts";

export interface MixdownOptions {
  /** Optional final stereo-linked gain trim to an estimated −1 dBTP. */
  protectPeaks?: boolean;
  sampleRate?: 44100 | 48000;
  rangeStartTick?: number;
  rangeEndTick?: number;
  tailSeconds?: number;
  /** When true, bypasses nonlinear master compression/limiting (used for dry linear stems & summing proof). */
  bypassMasterNonlinear?: boolean;
  /** When false, mutes shared Room and Delay return buses. */
  includeReturns?: boolean;
  signal?: AbortSignal;
  /** Allow exporting an aligned silent WAV when a selected stem has no clips inside a loop range. */
  allowSilentRange?: boolean;
  /** Optional custom cabinet IR AudioBuffers keyed by asset ID. */
  irBuffers?: ReadonlyMap<string, AudioBuffer>;
}

export interface MixdownResult {
  peakReductionDb?: number;
  wav: ArrayBuffer;
  peak: number;
  peakDb: number;
  rmsDb: number;
  clippedSamples: number;
  durationSeconds: number;
  sampleRate: 44100 | 48000;
}

export interface DecodedWav {
  sampleRate: number;
  channels: number;
  bitsPerSample: number;
  frameCount: number;
  dataByteLength: number;
  channelData: Float32Array[];
}

const LITTLE_ENDIAN = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;

function pcm16(sample: number): number {
  const v = Math.min(1, Math.max(-1, sample));
  return Math.round(v * (v < 0 ? 32768 : 32767));
}

/** Interleaved little-endian PCM16 WAV encoder for portable stems, mixdowns, and local raw takes. */
export function encodeWav(channels: Float32Array[], rate: number): ArrayBuffer {
  if (!channels.length || channels.length > 2 || channels.some((c) => c.length !== channels[0].length)) {
    throw new Error("WAV needs matching mono or stereo channels.");
  }
  const frames = channels[0].length;
  const data = pcmWavBuffer(frames, channels.length, rate);
  if (LITTLE_ENDIAN) {
    const out = new Int16Array(data, 44);
    const [left, right] = channels;
    if (right) {
      for (let i = 0; i < frames; i++) {
        out[2 * i] = pcm16(left[i]);
        out[2 * i + 1] = pcm16(right[i]);
      }
    } else {
      for (let i = 0; i < frames; i++) out[i] = pcm16(left[i]);
    }
    return data;
  }
  const view = new DataView(data);
  let offset = 44;
  for (let i = 0; i < frames; i++) {
    for (const channel of channels) {
      view.setInt16(offset, pcm16(channel[i]), true);
      offset += 2;
    }
  }
  return data;
}

// A zero-filled PCM payload is already silence. Avoid allocating two extra float
// channels and converting millions of zeros for a long, inactive stem.
function pcmWavBuffer(frames: number, channels: number, rate: number) {
  const size = frames * channels * 2;
  const data = new ArrayBuffer(44 + size);
  const view = new DataView(data);
  const ascii = (at: number, s: string) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  ascii(0, "RIFF");
  view.setUint32(4, 36 + size, true);
  ascii(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * channels * 2, true);
  view.setUint16(32, channels * 2, true);
  view.setUint16(34, 16, true);
  ascii(36, "data");
  view.setUint32(40, size, true);
  return data;
}

/** Pure PCM16 WAV parser for verification, analysis, and round-trip stem re-import. */
export function decodeWav(buffer: ArrayBuffer): DecodedWav {
  if (buffer.byteLength < 44) throw new Error("WAV buffer too small.");
  const view = new DataView(buffer);
  const str = (at: number, len: number) =>
    String.fromCharCode(...new Uint8Array(buffer, at, len));
  if (str(0, 4) !== "RIFF" || str(8, 4) !== "WAVE") throw new Error("Invalid RIFF/WAVE header.");
  let pos = 12;
  let channels = 0, sampleRate = 0, bitsPerSample = 0, dataOffset = -1, dataByteLength = 0;
  while (pos + 8 <= buffer.byteLength) {
    const id = str(pos, 4);
    const size = view.getUint32(pos + 4, true);
    const body = pos + 8;
    if (id === "fmt " && size >= 16) {
      const fmt = view.getUint16(body, true);
      if (fmt !== 1) throw new Error(`Unsupported WAV format ${fmt}; expected PCM (1).`);
      channels = view.getUint16(body + 2, true);
      sampleRate = view.getUint32(body + 4, true);
      bitsPerSample = view.getUint16(body + 14, true);
    } else if (id === "data") {
      dataOffset = body;
      dataByteLength = Math.min(size, buffer.byteLength - body);
      break;
    }
    pos = body + size + (size % 2);
  }
  if (!channels || !sampleRate || bitsPerSample !== 16 || dataOffset < 0) {
    throw new Error("Incomplete or non-16-bit PCM WAV data.");
  }
  const frameCount = Math.floor(dataByteLength / (channels * 2));
  const channelData = Array.from({ length: channels }, () => new Float32Array(frameCount));
  let off = dataOffset;
  for (let i = 0; i < frameCount; i++) {
    for (let ch = 0; ch < channels; ch++) {
      const s = view.getInt16(off, true);
      channelData[ch][i] = s < 0 ? s / 32768 : s / 32767;
      off += 2;
    }
  }
  return { sampleRate, channels, bitsPerSample, frameCount, dataByteLength, channelData };
}

/** Use identical tick rounding and PCM frame counts for previews, stems and stereo WAVs. */
export function wavRange(p: Project, options: MixdownOptions = {}) {
  const tempo = new TempoMap(p.tempoMap);
  const projEnd = projectEndTick(p);
  const startTick = Math.max(0, Math.min(projEnd, Math.round(options.rangeStartTick ?? 0)));
  const endTick = Math.max(0, Math.min(projEnd, Math.round(options.rangeEndTick ?? projEnd)));
  const ranged = options.rangeStartTick !== undefined || options.rangeEndTick !== undefined;
  if (ranged && !(endTick > startTick)) throw Error("Choose a non-empty range inside the song.");
  const startSec = tempo.tickToSeconds(startTick);
  const endSec = tempo.tickToSeconds(endTick);
  const seconds = endSec - startSec;
  // Subtracting large absolute times can put an exact frame just above an integer.
  const tolerance = 4 * Number.EPSILON * Math.max(1, endSec);
  if (seconds > 600 + tolerance) throw Error("WAV export supports up to ten minutes per range.");
  if (!Number.isFinite(options.tailSeconds ?? 2)) throw Error("Choose a finite tail length.");
  const tail = Math.max(0, Math.min(12, options.tailSeconds ?? 2));
  const sampleRate: 44100 | 48000 = options.sampleRate === 48000 ? 48000 : 44100;
  const frames = (seconds + tail) * sampleRate;
  const nearest = Math.round(frames);
  const totalFrames = Math.max(1, Math.abs(frames - nearest) <= tolerance * sampleRate ? nearest : Math.ceil(frames));
  return { tempo, projEnd, startTick, endTick, startSec, endSec, sampleRate, totalFrames, ranged } as const;
}

/**
 * Renders the project through the exact unified MixGraph (inserts, pan, fader, sends,
 * group bus, shared returns, master bus, and tick-based AudioParam automation) and
 * returns the encoded WAV plus peak/RMS/clip telemetry.
 */
export async function renderMixdownDetailed(
  p: Project,
  options: MixdownOptions = {},
): Promise<MixdownResult> {
  options.signal?.throwIfAborted();
  const { tempo, projEnd, startTick, endTick, startSec, endSec, sampleRate, totalFrames, ranged } = wavRange(p, options);
  // Enforce WAM 2.x offline export policy — never silently omit an active external device.
  const { trackAudible, groupAudible } = resolveMixAudibility(p);
  for (const tr of p.tracks) {
    if (!trackAudible.get(tr.id)) continue;
    const policy = evaluateWamExportPolicy(tr.fxBypass ? [] : tr.plugins ?? [], tr.wamInstrument ?? null);
    if (!policy.allowed) {
      const first = policy.blockedDevices[0];
      throw new Error(
        `Offline export blocked on track "${tr.name}": ${first.reason} Alternatives: ${first.alternatives.join(" or ")}.`,
      );
    }
  }
  const provider = projectEventProvider(p);
  const events = provider(startTick, endTick, startTick > 0);
  const musicalEvents = events.filter((e) => e.kind !== "click");
  if (musicalEvents.length > 30000) throw new Error("Mixdown supports up to 30,000 simultaneous and scheduled voices.");
  function checkSources(sources: typeof musicalEvents) {
    const playing = new Set<string>();
    for (const event of sources) {
      playing.add(event.trackId);
      if (event.kind !== "audio") continue;
      const source = samples.get(event.audioId);
      if (!source) throw Error("Missing local recording. Restore the recording or mute its track.");
      if (event.offsetSeconds >= source.duration) throw Error("Recording offset is past the end of its source. Check the clip trim.");
    }
    for (const track of p.tracks) {
      if (!playing.has(track.id) || track.wamInstrument?.enabled) continue;
      if (track.samplerPatch?.zones.some(z => z.enabled && !isDemoSampleAssetId(z.assetId) && !samples.has(z.assetId))) {
        throw Error(`Missing local WAV on "${track.name}". Relink the sampler or mute the track.`);
      }
    }
    return playing;
  }
  if (!musicalEvents.length) {
    // Only a part that actually plays elsewhere in the arrangement may be padded.
    const elsewhere = ranged && options.allowSilentRange ? provider(0, projEnd).filter(e => e.kind !== "click") : [];
    if (!elsewhere.length) {
      throw new Error("No audible clips. Check the export range, mute and solo.");
    }
    checkSources(elsewhere);
    return {
      wav: pcmWavBuffer(totalFrames, 2, sampleRate),
      peak: 0,
      peakDb: linearToDb(0),
      rmsDb: linearToDb(0),
      clippedSamples: 0,
      durationSeconds: totalFrames / sampleRate,
      sampleRate,
    };
  }
  const bpm = tempo.bpmAt(startTick);
  const context = new OfflineAudioContext(2, totalFrames, sampleRate);
  const sink = new WebAudioSink(context, 0.8, {
    bypassMasterNonlinear: options.bypassMasterNonlinear,
    includeReturns: options.includeReturns,
    bpm,
    irBuffers: options.irBuffers,
  });

  let buffer: AudioBuffer;
  try {
    // Configure full mix graph (trim, inserts, pan, fader, sends, group, returns, master)
    sink.syncProject(p, bpm, true);
    // Await allowlisted async WAM 2.x AudioWorklets before offline rendering.
    await sink.preparePlugins(options.signal);
    // Playback tolerates an unavailable IR. Never print its substitute in a file.
    // Inspect the actual chains so the check uses the same cache and sample rate.
    const playing = checkSources(musicalEvents);
    for (const track of p.tracks) {
      if (!playing.has(track.id) || !trackAudible.get(track.id)) continue;
      if (!track.fxBypass && sink.graph.ensureTrackChannel(track.id).cabinetIrFallback) {
        throw Error(`Missing or invalid custom cabinet IR on "${track.name}". Restore the IR or bypass the cabinet.`);
      }
      if (track.outputBus === "group" && groupAudible && sink.graph.groupCabinetIrFallback) {
        throw Error("Missing or invalid custom cabinet IR on the group bus. Restore the IR or bypass the cabinet.");
      }
    }
    // Schedule all tick-based automation anchored at time 0 -> startTick
    sink.scheduleAutomationWindow(p, tempo, startTick, endTick, startTick, 0);

    const seconds = musicalEvents.map(event => tempo.tickToSeconds(event.tick));
    const schedule = (index: number) => {
      const event = musicalEvents[index];
      const eventSec = seconds[index];
      const when = Math.max(0, eventSec - startSec);
      // The tail is for releases and effects, never additional source material.
      const stopTick = Math.min(endTick, event.tick + event.durationTicks);
      const stopSec = stopTick === endTick ? endSec : tempo.tickToSeconds(stopTick);
      const dur = stopSec - eventSec;
      const bounded = event.kind === "audio" && event.endExtendSeconds
        ? { ...event, endExtendSeconds: Math.min(event.endExtendSeconds, endSec - stopSec) }
        : event;
      sink.schedule(bounded, when, dur);
    };

    // WAM MIDI must be delivered and acknowledged before the first quantum.
    // Crossfades can pull a clip forward. Without cancelAndHoldAtTime,
    // voice stealing also reads the live parameter value at schedule time.
    const eager = typeof AudioParam === "undefined" || typeof AudioParam.prototype.cancelAndHoldAtTime !== "function" ||
      p.tracks.some(t => t.wamInstrument?.enabled || t.plugins?.some(inst => isWamTypeId(inst.typeId))) ||
      musicalEvents.some(event => event.kind === "audio" && (event.startAdjustSeconds ?? 0) < 0);
    if (eager) {
      for (let i = 0; i < musicalEvents.length; i++) schedule(i);
      await sink.flushPluginEvents(options.signal);
      buffer = await context.startRendering();
    } else {
      buffer = await renderOfflineWindows(context, seconds.map(t => Math.max(0, t - startSec)), schedule, options.signal);
    }
    options.signal?.throwIfAborted();
  } finally {
    sink.dispose();
  }

  const ch0 = buffer.getChannelData(0);
  const ch1 = buffer.getChannelData(1);
  const peakReductionDb = options.protectPeaks ? await protectExportPeak([ch0, ch1], options.signal) : undefined;
  let peak = 0;
  let sumSq = 0;
  let clippedSamples = 0;
  const n = ch0.length;
  for (let i = 0; i < n; i++) {
    const l = ch0[i];
    const r = ch1[i];
    if (!Number.isFinite(l) || !Number.isFinite(r)) throw Error("Invalid audio output. Check the effects chain.");
    const al = Math.abs(l);
    const ar = Math.abs(r);
    if (al > peak) peak = al;
    if (ar > peak) peak = ar;
    if (al >= 0.9999) clippedSamples++;
    if (ar >= 0.9999) clippedSamples++;
    sumSq += l * l + r * r;
  }
  const rms = Math.sqrt(sumSq / Math.max(1, n * 2));

  return {
    wav: encodeWav([ch0, ch1], sampleRate),
    peakReductionDb,
    peak,
    peakDb: linearToDb(peak),
    rmsDb: linearToDb(rms),
    clippedSamples,
    durationSeconds: totalFrames / sampleRate,
    sampleRate,
  };
}

/** Drive the exact live synth, effects, sample and mix graph from an offline audio clock. */
export async function mixdown(p: Project, options?: MixdownOptions): Promise<ArrayBuffer> {
  const res = await renderMixdownDetailed(p, options);
  return res.wav;
}
