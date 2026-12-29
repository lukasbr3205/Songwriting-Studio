import {
  audibleTracks,
  projectEventProvider,
} from "./events.ts";
import { mixdown, wavRange, type MixdownOptions } from "./wav.ts";
import type { Project, Track } from "../storage/project.ts";

// Store uncompressed stereo PCM in a standard ZIP. Blobs let the browser retain
// completed tracks without allocating a second archive-sized ArrayBuffer.
const crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let bit = 0; bit < 8; bit++) n = (n >>> 1) ^ (n & 1 ? 0xedb88320 : 0);
  return n >>> 0;
});
function crc32(data: ArrayBuffer) {
  let crc = 0xffffffff;
  const bytes = new Uint8Array(data);
  for (let i = 0; i < bytes.length; i++)
    crc = (crc >>> 8) ^ crcTable[(crc ^ bytes[i]) & 255];
  return (crc ^ 0xffffffff) >>> 0;
}
class WavArchive {
  private files: Blob[] = [];
  private entries: ArrayBuffer[] = [];
  private offset = 0;
  add(filename: string, audio: ArrayBuffer) {
    const name = new TextEncoder().encode(filename);
    const local = new DataView(new ArrayBuffer(30 + name.length));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x800, true); // UTF-8
    local.setUint16(12, 33, true); // Jan 1, 1980
    local.setUint32(14, crc32(audio), true);
    local.setUint32(18, audio.byteLength, true);
    local.setUint32(22, audio.byteLength, true);
    local.setUint16(26, name.length, true);
    new Uint8Array(local.buffer, 30).set(name);
    const central = new DataView(new ArrayBuffer(46 + name.length));
    central.setUint32(0, 0x02014b50, true);
    central.setUint16(4, 20, true);
    new Uint8Array(central.buffer, 6, 26).set(
      new Uint8Array(local.buffer, 4, 26),
    );
    central.setUint32(42, this.offset, true);
    new Uint8Array(central.buffer, 46).set(name);
    this.entries.push(central.buffer);
    const file = new Blob([local.buffer, audio]);
    this.files.push(file);
    this.offset += file.size;
  }
  finish() {
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, this.entries.length, true);
    end.setUint16(10, this.entries.length, true);
    end.setUint32(
      12,
      this.entries.reduce((n, e) => n + e.byteLength, 0),
      true,
    );
    end.setUint32(16, this.offset, true);
    return new Blob([...this.files, ...this.entries, end.buffer], {
      type: "application/zip",
    });
  }
}

export interface Stem {
  track: Track;
  selected: boolean;
  filename: string;
}

export function stemPlan(
  project: Project,
  options?: Pick<StemExportOptions, "rangeStartTick" | "rangeEndTick">,
): Stem[] {
  const { projEnd } = wavRange(project, options);
  const audible = new Set(audibleTracks(project.tracks, project.mixer?.group));
  return project.tracks.flatMap((track, index) => {
    const source = {
      ...project,
      tracks: [{ ...track, mute: false, solo: true }],
    };
    if (!projectEventProvider(source)(0, projEnd).length) return [];
    const name =
      Array.from(
        track.name.replace(/[^\p{Letter}\p{Number} _-]+/gu, "-").trim(),
      )
        .slice(0, 55)
        .join("") || "Track";
    return [
      {
        track,
        selected: audible.has(track),
        filename: String(index + 1).padStart(2, "0") + " " + name + ".wav",
      },
    ];
  });
}

export interface StemExportOptions {
  irBuffers?: ReadonlyMap<string, AudioBuffer>;
  sampleRate?: 44100 | 48000;
  rangeStartTick?: number;
  rangeEndTick?: number;
  tailSeconds?: number;
  includeReturns?: boolean;
  bypassMasterNonlinear?: boolean;
}

export function stemSize(project: Project, options: StemExportOptions = {}) {
  return wavRange(project, options).totalFrames * 4 + 44;
}

export async function renderStems(
  project: Project,
  selected: Stem[],
  includeEffects: boolean,
  signal: AbortSignal,
  progress: (index: number, filename: string) => void,
  render: (p: Project, opts?: MixdownOptions) => Promise<ArrayBuffer> = mixdown,
  options?: StemExportOptions,
) {
  signal.throwIfAborted();
  if (!selected.length) throw Error("Select at least one track.");
  if (stemSize(project, options) * selected.length > 512 * 1024 * 1024)
    throw Error("Choose fewer tracks per ZIP to stay under 512 MiB.");
  const archive = new WavArchive();
  const isRanged = options?.rangeStartTick !== undefined || options?.rangeEndTick !== undefined;
  const mixOpts: MixdownOptions = {
    ...options,
    includeReturns: includeEffects && (options?.includeReturns ?? false),
    bypassMasterNonlinear: !includeEffects || (options?.bypassMasterNonlinear ?? false),
    allowSilentRange: isRanged,
    signal,
  };
  const mixer = structuredClone(project.mixer);
  if (mixer?.group) {
    mixer.group.mute = false;
    mixer.group.solo = false;
    if (!includeEffects) delete mixer.group.fx;
  }
  for (const [i, { track, filename }] of selected.entries()) {
    signal.throwIfAborted();
    progress(i, filename);
    // Retain all clip boundaries for the same duration even when this part ends early.
    const tracks = project.tracks.map((t) => ({
      ...t,
      solo: t.id === track.id,
      mute: t.id !== track.id,
      soloIsolate: false,
      fx: includeEffects && t.id === track.id ? t.fx : undefined,
      plugins: includeEffects && t.id === track.id ? t.plugins : undefined,
      wamInstrument: t.id === track.id ? t.wamInstrument : undefined,
      ...(includeEffects ? {} : { sends: undefined }),
    }));
    const stemProj: Project = { ...project, mixer, tracks };
    const audio = await render(stemProj, mixOpts);
    signal.throwIfAborted();
    archive.add(filename, audio);
  }
  return archive.finish();
}
