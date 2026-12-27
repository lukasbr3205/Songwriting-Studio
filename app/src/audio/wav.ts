import type { Project } from "../storage/project.ts";
import { projectEndTick, projectEventProvider } from "./events.ts";
import { WebAudioSink } from "./webAudioSink.ts";
import { evaluateWamExportPolicy } from "./wam/wamAdapter.ts";
import { TempoMap } from "./tempo.ts";
import { linearToDb, resolveMixAudibility } from "./mixGraph.ts";

export interface MixdownOptions {
  sampleRate?: 44100 | 48000;
  rangeStartTick?: number;
  rangeEndTick?: number;
  tailSeconds?: number;
  /** When true, bypasses nonlinear master compression/limiting (used for dry linear stems & summing proof). */
  bypassMasterNonlinear?: boolean;
  /** When false, mutes shared Room and Delay return buses. */
  includeReturns?: boolean;
  signal?: AbortSignal;
  /** Optional custom cabinet IR AudioBuffers keyed by asset ID. */
  irBuffers?: ReadonlyMap<string, AudioBuffer>;
}

export interface MixdownResult {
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

/** Interleaved little-endian PCM16 WAV encoder for portable stems, mixdowns, and local raw takes. */
export function encodeWav(channels: Float32Array[], rate: number): ArrayBuffer {
  if (!channels.length || channels.length > 2 || channels.some((c) => c.length !== channels[0].length)) {
    throw new Error("WAV needs matching mono or stereo channels.");
  }
  const size = channels[0].length * channels.length * 2;
  const data = new ArrayBuffer(44 + size);
  const view = new DataView(data);
  const ascii = (at: number, s: string) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  ascii(0, "RIFF");
  view.setUint32(4, 36 + size, true);
  ascii(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels.length, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * channels.length * 2, true);
  view.setUint16(32, channels.length * 2, true);
  view.setUint16(34, 16, true);
  ascii(36, "data");
  view.setUint32(40, size, true);
  let offset = 44;
  for (let i = 0; i < channels[0].length; i++) {
    for (const channel of channels) {
      const v = Math.min(1, Math.max(-1, channel[i]));
      view.setInt16(offset, Math.round(v * (v < 0 ? 32768 : 32767)), true);
      offset += 2;
    }
  }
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
  const tempo = new TempoMap(p.tempoMap);
  const projEnd = projectEndTick(p);
  const startTick = Math.max(0, Math.min(projEnd, Math.round(options.rangeStartTick ?? 0)));
  const endTick = Math.max(startTick, Math.min(projEnd, Math.round(options.rangeEndTick ?? projEnd)));
  const startSec = tempo.tickToSeconds(startTick);
  const endSec = tempo.tickToSeconds(endTick);
  const rangeSec = Math.max(0, endSec - startSec);
  const tailSeconds = Math.max(0, Math.min(12, options.tailSeconds ?? 2));
  const totalSec = rangeSec + tailSeconds;

  if (rangeSec > 600) throw new Error("Mixdown supports up to ten minutes per project.");
  // Enforce WAM 2.x offline export policy — never silently omit an active external device.
  const { trackAudible } = resolveMixAudibility(p);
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
  const events = projectEventProvider(p)(startTick, endTick, startTick > 0);
  if (!events.length) throw new Error("No audible clips. Check mute and solo.");
  if (events.length > 30000) throw new Error("Mixdown supports up to 30,000 simultaneous and scheduled voices.");

  const sampleRate: 44100 | 48000 = options.sampleRate === 48000 ? 48000 : 44100;
  const totalFrames = Math.max(1, Math.ceil(totalSec * sampleRate));
  const context = new OfflineAudioContext(2, totalFrames, sampleRate);
  const sink = new WebAudioSink(context, 0.8, {
    bypassMasterNonlinear: options.bypassMasterNonlinear,
    includeReturns: options.includeReturns,
    bpm: p.tempoMap[0]?.bpm ?? 120,
    irBuffers: options.irBuffers,
  });

  let buffer: AudioBuffer;
  try {
    // Configure full mix graph (trim, inserts, pan, fader, sends, group, returns, master)
    sink.syncProject(p);
    // Await allowlisted async WAM 2.x AudioWorklets before offline rendering.
    await sink.preparePlugins(options.signal);
    // Schedule all tick-based automation anchored at time 0 -> startTick
    sink.scheduleAutomationWindow(p, tempo, startTick, endTick, startTick, 0);

    for (const event of events) {
      if (event.kind === "click") continue;
      const when = Math.max(0, tempo.tickToSeconds(event.tick) - startSec);
      // The tail is for releases and effects, never additional source material.
      const stopTick = Math.min(endTick, event.tick + event.durationTicks);
      const dur = tempo.secondsBetween(event.tick, stopTick);
      const bounded = event.kind === "audio" && stopTick === endTick
        ? { ...event, endExtendSeconds: undefined }
        : event;
      sink.schedule(bounded, when, dur);
    }

    await sink.flushPluginEvents(options.signal);
    buffer = await context.startRendering();
    options.signal?.throwIfAborted();
  } finally {
    sink.dispose();
  }

  const ch0 = buffer.getChannelData(0);
  const ch1 = buffer.getChannelData(1);
  let peak = 0;
  let sumSq = 0;
  let clippedSamples = 0;
  const n = ch0.length;
  for (let i = 0; i < n; i++) {
    const l = Number.isFinite(ch0[i]) ? ch0[i] : 0;
    const r = Number.isFinite(ch1[i]) ? ch1[i] : 0;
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
