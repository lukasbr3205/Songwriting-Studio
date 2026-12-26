import { isDemoSampleAssetId, MAX_SAMPLER_PCM_BYTES, parseSampleWav } from "../audio/samplerEngine.ts";
import type { AudioBlob, ProjectStore } from "./db.ts";
import { parseProject, type AudioClip, type Project } from "./project.ts";

// .pocket v1: 8-byte signature, uint32 LE manifest length, SHA-256 of the
// UTF-8 JSON manifest, then the manifest and raw audio in first-use order.
// Implicit offsets keep clip references unambiguous even for comp tracks.
const MAGIC = "POCKET01";
const HEADER = 44;
const MAX_MANIFEST = 16 * 1024 * 1024;
const MAX_RECORDINGS = 2048;
const MAX_AUDIO = 256 * 1024 * 1024;

interface Extras {
  songbook?: unknown;
  legacy?: string;
  stars?: readonly string[];
}

const kinds = new Set([
  "Verse", "Chorus", "Bridge", "Lyrics", "Melody", "Chords",
  "Title & concept", "Project notes", "Assignment",
]);

function check(test: unknown, issue: string): asserts test {
  if (!test) throw Error(issue);
}

function object(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function draft(v: unknown) {
  check(object(v) && typeof v.kind === "string" && kinds.has(v.kind) &&
    typeof v.title === "string" && typeof v.body === "string", "Invalid songbook entry.");
  return { kind: v.kind, title: v.title, body: v.body };
}

// Rebuild the supported fields instead of exposing arbitrary storage keys to the UI.
function notebook(value: unknown, legacy?: string) {
  if (value == null) {
    if (!legacy) return null;
    value = { entries: [{ kind: "Project notes", title: "Project notes", body: legacy, history: [] }], cursor: 0 };
  }
  check(object(value) && Array.isArray(value.entries) && typeof value.cursor === "number" &&
    Number.isInteger(value.cursor) && value.cursor >= 0 && value.cursor < value.entries.length, "Invalid songbook.");
  const entries = value.entries.map((entry: unknown) => {
    check(object(entry) && Array.isArray(entry.history) && entry.history.length <= 20, "Invalid songbook history.");
    const history = entry.history.map((item: unknown) => {
      check(object(item) && typeof item.at === "number" && Number.isSafeInteger(item.at) &&
        item.at >= 0 && item.at <= 8.64e15, "Invalid revision date.");
      return { ...draft(item), at: item.at };
    });
    return { ...draft(entry), history };
  });
  return { entries, cursor: value.cursor };
}

function describe(source: unknown, book: unknown, favorites: unknown, legacy?: string) {
  const project = parseProject(source);
  const clips: AudioClip[] = [];
  const pluginAudioRefs: { id: string; role: string }[] = [];
  const irFxRefs: { cabIrAssetId?: string }[] = [];
  const samplerZoneRefs: { assetId: string; sha256?: string }[] = [];
  for (const track of project.tracks) {
    for (const clip of track.clips) if (clip.kind === "audio") clips.push(clip);
    for (const inst of track.plugins ?? []) {
      for (const asset of inst.assets ?? []) {
        if (asset.role === "audio") pluginAudioRefs.push(asset);
      }
    }
    if (track.fx?.cabIrAssetId) irFxRefs.push(track.fx);
    for (const zone of track.samplerPatch?.zones ?? []) {
      if (zone.assetId && !isDemoSampleAssetId(zone.assetId)) {
        samplerZoneRefs.push(zone);
      }
    }
  }
  if (project.mixer) {
    for (const bus of [project.mixer.group, project.mixer.room, project.mixer.delay, project.mixer.master]) {
      if (bus?.fx?.cabIrAssetId) irFxRefs.push(bus.fx);
    }
  }
  const ids = [
    ...new Set([
      ...clips.map(c => c.audioId),
      ...pluginAudioRefs.map(a => a.id),
      ...irFxRefs.map(fx => fx.cabIrAssetId!),
      ...samplerZoneRefs.map(z => z.assetId),
    ]),
  ];
  check(ids.length <= MAX_RECORDINGS, "A backup can include up to 2,048 recordings.");
  check(Array.isArray(favorites) && favorites.every(id => typeof id === "string"), "Invalid take stars.");
  const starred = new Set(favorites);
  const stars = clips.filter(c => starred.has(c.id)).map(c => c.id);
  return { project, clips, pluginAudioRefs, irFxRefs, samplerZoneRefs, ids, stars, songbook: notebook(book, legacy) };
}

function audioMime(v: unknown) {
  // A decoded audio file may have been imported with an empty browser MIME type.
  return typeof v === "string" && /^audio\/[a-z0-9.+_-]{1,80}$/i.test(v) ? v : "application/octet-stream";
}

async function hash(data: ArrayBuffer) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", data));
}

async function checksum(data: ArrayBuffer) {
  return Array.from(await hash(data), byte => byte.toString(16).padStart(2, "0")).join("");
}

function sampleValidator(refs: { assetId: string; sha256?: string }[]) {
  const samples = new Map<string, string | undefined>();
  for (const z of refs) {
    const existing = samples.get(z.assetId);
    check(!existing || !z.sha256 || z.sha256 === existing, "Conflicting sampler WAV references.");
    samples.set(z.assetId, existing ?? z.sha256);
  }
  let bytes = 0;
  return (id: string, data: ArrayBuffer, digest: string) => {
    if (!samples.has(id)) return;
    const wav = parseSampleWav(data);
    check(wav.ok, "Invalid sampler WAV in backup.");
    check(!samples.get(id) || samples.get(id) === digest, "Sampler asset differs from the referenced WAV.");
    bytes += wav.value.frameCount * wav.value.channelCount * 4;
    check(bytes <= MAX_SAMPLER_PCM_BYTES, "Sampler exceeds the 96 MiB decoded project limit.");
  };
}

export async function createBackup(
  source: Project, db?: Pick<ProjectStore, "getAudio">, extras: Extras = {},
): Promise<Blob> {
  const { project, ids, songbook, stars, samplerZoneRefs } = describe(source, extras.songbook, extras.stars ?? [], extras.legacy);
  const checkSample = sampleValidator(samplerZoneRefs);
  const recordings = [];
  const payload: Blob[] = [];
  let total = 0;
  for (const id of ids) {
    const audio = await db?.getAudio(id);
    check(audio?.data.byteLength, "A recording is missing. Reopen the project in its original browser to back it up.");
    const size = audio.data.byteLength;
    total += size;
    check(total <= MAX_AUDIO, "Backups support up to 256 MiB of audio. Export larger takes separately.");
    const digest = await checksum(audio.data);
    checkSample(id, audio.data, digest);
    recordings.push({ size, mime: audioMime(audio.mime), checksum: digest });
    payload.push(new Blob([audio.data]));
  }
  const json = JSON.stringify({ project, songbook, stars, recordings });
  const manifest = new TextEncoder().encode(json);
  check(manifest.length <= MAX_MANIFEST, "Project and songbook data exceed the 16 MiB backup limit.");
  const header = new Uint8Array(HEADER);
  header.set(new TextEncoder().encode(MAGIC));
  new DataView(header.buffer).setUint32(8, manifest.length, true);
  header.set(await hash(manifest.buffer), 12);
  return new Blob([header, manifest, ...payload], { type: "application/octet-stream" });
}

export async function restoreBackup(file: Blob, db: Pick<ProjectStore, "addWithAudio">) {
  check(file.size >= HEADER && file.size <= HEADER + MAX_MANIFEST + MAX_AUDIO, "Invalid backup size.");
  const header = await file.slice(0, HEADER).arrayBuffer();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  check(decoder.decode(header.slice(0, 8)) === MAGIC, "Choose a supported .pocket backup.");
  const length = new DataView(header).getUint32(8, true);
  let offset = HEADER + length;
  check(length > 0 && length <= MAX_MANIFEST && offset <= file.size && file.size - offset <= MAX_AUDIO,
    "Incomplete or oversized backup.");
  const manifest = await file.slice(HEADER, offset).arrayBuffer();
  const expected = new Uint8Array(header, 12);
  check((await hash(manifest)).every((byte, i) => byte === expected[i]), "Damaged backup manifest.");
  const raw: unknown = JSON.parse(decoder.decode(manifest));
  check(object(raw) && Array.isArray(raw.recordings), "Invalid backup manifest.");
  const { project, ids, clips, pluginAudioRefs, irFxRefs, samplerZoneRefs, songbook, stars } = describe(raw.project, raw.songbook, raw.stars);
  check(ids.length === raw.recordings.length, "Recording count does not match the project.");
  const checkSample = sampleValidator(samplerZoneRefs);
  const replacements = new Map<string, string>();
  const recordings = new Map<string, AudioBlob>();
  for (const [i, id] of ids.entries()) {
    const item: unknown = raw.recordings[i];
    check(object(item) && typeof item.size === "number" && Number.isSafeInteger(item.size) &&
      item.size > 0 && item.size <= file.size - offset, "Incomplete recording in backup.");
    const data = await file.slice(offset, offset + item.size).arrayBuffer();
    check(await checksum(data) === item.checksum, "Damaged recording in backup.");
    checkSample(id, data, item.checksum);
    offset += item.size;
    const fresh = crypto.randomUUID();
    replacements.set(id, fresh);
    recordings.set(fresh, { data, mime: audioMime(item.mime) });
  }
  check(offset === file.size, "Unexpected data after the last recording.");
  for (const clip of clips) clip.audioId = replacements.get(clip.audioId)!;
  for (const asset of pluginAudioRefs) asset.id = replacements.get(asset.id)!;
  for (const fx of irFxRefs) if (fx.cabIrAssetId) fx.cabIrAssetId = replacements.get(fx.cabIrAssetId)!;
  for (const zone of samplerZoneRefs) zone.assetId = replacements.get(zone.assetId)!;
  project.id = crypto.randomUUID();
  project.name = project.name.slice(0, 189) + " (restored)";
  await db.addWithAudio(project, recordings);
  return { project, songbook, stars };
}
