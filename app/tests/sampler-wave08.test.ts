import test from "node:test";
import assert from "node:assert/strict";

import {
  cloneSamplerPatch,
  computeWaveformPeaks,
  createDemoMultisamplePatch,
  createEmptySamplerPatch,
  decodeAndValidateSampleWav,
  encodeMonoPcm16Wav,
  isDemoSampleAssetId,
  parseSampleWav,
  selectSamplerZone,
  synthesizeDemoSamplePcm,
  validateSamplerPatch,
} from "../src/audio/samplerEngine.ts";
import { renderSamplerEditor } from "../src/studio/samplerUi.ts";
import { parseProject, type Project } from "../src/storage/project.ts";
import { MemoryProjectStore } from "../src/storage/db.ts";
import { createBackup, restoreBackup } from "../src/storage/backup.ts";
import { projectNoteEvents } from "../src/audio/events.ts";
import { buildDeviceCatalog } from "../src/studio/deviceBrowser.ts";
import { defaultPluginRegistry } from "../src/audio/plugin/index.ts";

function makeStereoFloat32Wav(sampleRate: number, frames: number, amp = 0.5): Uint8Array {
  const numChannels = 2;
  const bytesPerSample = 4;
  const dataSize = frames * numChannels * bytesPerSample;
  const buf = new ArrayBuffer(44 + dataSize);
  const v = new DataView(buf);
  const str = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i));
  };
  str(0, "RIFF");
  v.setUint32(4, 36 + dataSize, true);
  str(8, "WAVE");
  str(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 3, true); // IEEE Float32
  v.setUint16(22, numChannels, true);
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * numChannels * bytesPerSample, true);
  v.setUint16(32, numChannels * bytesPerSample, true);
  v.setUint16(34, 32, true);
  str(36, "data");
  v.setUint32(40, dataSize, true);
  let off = 44;
  for (let i = 0; i < frames; i++) {
    const val = amp * Math.sin((2 * Math.PI * 440 * i) / sampleRate);
    v.setFloat32(off, val, true);
    v.setFloat32(off + 4, val * 0.8, true);
    off += 8;
  }
  return new Uint8Array(buf);
}

test("Wave 08: preserves exact CP-06 catalog counts (91 instruments / 24 effects / 68 presets)", () => {
  const cat = buildDeviceCatalog();
  const instruments = cat.entries.filter((e) => e.kind === "instrument").length;
  const effects = defaultPluginRegistry.list().filter((d) => d.kind === "effect").length;
  const presets = cat.entries.filter((e) => e.kind === "preset").length;
  assert.equal(instruments, 91);
  assert.equal(effects, 24);
  assert.equal(presets, 68);
});

test("Wave 08: bounded WAV decoder handles PCM16 & Float32, flags clipping without silent normalization, and rejects bad inputs", async () => {
  const sr = 44100;
  const cleanPcm = new Float32Array(sr / 10);
  for (let i = 0; i < cleanPcm.length; i++) cleanPcm[i] = 0.5 * Math.sin((2 * Math.PI * 440 * i) / sr);
  const cleanWav = encodeMonoPcm16Wav(cleanPcm, sr);
  const resClean = await decodeAndValidateSampleWav(cleanWav.buffer as ArrayBuffer);
  assert.equal(resClean.ok, true);
  if (resClean.ok) {
    assert.equal(resClean.value.format, "pcm16");
    assert.equal(resClean.value.sampleRate, sr);
    assert.equal(resClean.value.clippedSamples, 0);
    assert.ok(resClean.value.sha256 && resClean.value.sha256.length === 64);
  }

  // Clipped source: preserved without silent normalization and reported via clippedSamples > 0
  const clippedWav = makeStereoFloat32Wav(48000, 4800, 1.25);
  const resClip = parseSampleWav(clippedWav);
  assert.equal(resClip.ok, true);
  if (resClip.ok) {
    assert.equal(resClip.value.format, "float32");
    assert.equal(resClip.value.channelCount, 2);
    assert.ok(resClip.value.clippedSamples > 0);
    assert.ok(resClip.value.peak > 1.2, "Peak should be preserved without silent normalization");
  }

  // Corrupt header rejected
  const junk = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]);
  const resBad = parseSampleWav(junk);
  assert.equal(resBad.ok, false);
});

test("Wave 08: strict anti-base64 validation rejects embedded data URLs and base64 blobs", () => {
  const patch = createEmptySamplerPatch("Hostile");
  patch.zones.push({
    id: "z1",
    name: "Bad",
    enabled: true,
    assetId: "data:audio/wav;base64,UklGRiQAAABXQVZF",
    lowKey: 36,
    highKey: 84,
    rootKey: 60,
    velMin: 1,
    velMax: 127,
    rrGroup: 0,
    chokeGroup: 0,
    startFrac: 0,
    endFrac: 1,
    loopEnabled: false,
    loopStartFrac: 0.1,
    loopEndFrac: 0.9,
    loopCrossfadeMs: 10,
    reverse: false,
    triggerMode: "note",
    tuneCents: 0,
    gainDb: 0,
    pan: 0,
  });
  const check = validateSamplerPatch(patch);
  assert.equal(check.ok, false);
  assert.ok(check.errors.length > 0);
});

test("Wave 08: deterministic demo multisample bank supports key zones, velocity layers, and round robin", () => {
  const demo = createDemoMultisamplePatch();
  assert.equal(demo.zones.length, 12);
  for (const z of demo.zones) {
    assert.equal(isDemoSampleAssetId(z.assetId), true);
    const pcm = synthesizeDemoSamplePcm(z.assetId, 44100);
    assert.ok(pcm.length > 4000);
    const peaks = computeWaveformPeaks(pcm, 64);
    assert.equal(peaks.length, 64);
  }

  const rr = new Map<string, number>();
  const soft1 = selectSamplerZone(demo, 60, 50, rr, "t1");
  const soft2 = selectSamplerZone(demo, 60, 50, rr, "t1");
  const loud1 = selectSamplerZone(demo, 60, 115, rr, "t1");
  assert.ok(soft1 && soft2 && loud1);
  assert.notEqual(soft1.id, soft2.id, "Round robin should alternate on consecutive hits");
  assert.notEqual(soft1.id, loud1.id, "Velocity layers should select distinct zones");
  assert.equal(soft1.rootKey, 60);
  assert.equal(loud1.rootKey, 60);
});

test("Wave 08: project persistence, GC protection, .pocket backup/restore remap, and event propagation", async () => {
  const store = new MemoryProjectStore();
  const project: Project = {
    version: 2,
    id: crypto.randomUUID(),
    name: "Sampler Roundtrip",
    key: "C",
    mode: "major",
    ppq: 480,
    tempoMap: [{ tick: 0, bpm: 120 }],
    timeSignatures: [{ tick: 0, numerator: 4, denominator: 4 }],
    tracks: [],
  };
  const customId = crypto.randomUUID();
  const pcm = new Float32Array(2205);
  for (let i = 0; i < pcm.length; i++) pcm[i] = 0.4 * Math.sin((2 * Math.PI * 330 * i) / 44100);
  const wavBytes = encodeMonoPcm16Wav(pcm, 44100);
  await store.putAudio(customId, wavBytes.buffer as ArrayBuffer, "audio/wav");

  const patch = createDemoMultisamplePatch();
  patch.zones.push({
    id: "custom-z1",
    name: "User Pluck",
    enabled: true,
    assetId: customId,
    lowKey: 73,
    highKey: 96,
    rootKey: 76,
    velMin: 1,
    velMax: 127,
    rrGroup: 0,
    chokeGroup: 0,
    startFrac: 0,
    endFrac: 1,
    loopEnabled: false,
    loopStartFrac: 0.2,
    loopEndFrac: 0.8,
    loopCrossfadeMs: 12,
    reverse: false,
    triggerMode: "note",
    tuneCents: 0,
    gainDb: 0,
    pan: 0,
  });

  project.tracks.push({
    id: "trk-sampler",
    name: "My Sampler",
    kind: "midi",
    instrument: "piano",
    gainDb: -3,
    pan: 0,
    mute: false,
    solo: false,
    clips: [
      {
        id: "clip-1",
        kind: "midi",
        startTick: 0,
        lengthTicks: 480,
        notes: [{ pitch: 60, tick: 0, durationTicks: 240, velocity: 90 }],
      },
    ],
    samplerPatch: cloneSamplerPatch(patch),
  });

  const roundtripped = parseProject(JSON.parse(JSON.stringify(project)));
  assert.equal(roundtripped.tracks.find((t) => t.id === "trk-sampler")?.samplerPatch?.zones.length, 13);

  // Event propagation includes samplerPatch
  const evs = projectNoteEvents(roundtripped);
  const samplerEv = evs.find((e) => e.trackId === "trk-sampler");
  assert.ok(samplerEv?.samplerPatch);

  // Save to store and verify GC preserves custom sampler asset
  await store.save(roundtripped);
  const kept = await store.getAudio(customId);
  assert.ok(kept && kept.data.byteLength === wavBytes.byteLength);

  // Backup and restore remaps customId and skips demo asset IDs
  const blob = await createBackup(roundtripped, store);
  const restored = await restoreBackup(blob, store);
  const restoredPatch = restored.project.tracks.find((t) => t.id === "trk-sampler")?.samplerPatch;
  assert.ok(restoredPatch);
  const restoredCustom = restoredPatch.zones.find((z) => z.id === "custom-z1");
  assert.ok(restoredCustom);
  assert.notEqual(restoredCustom.assetId, customId, "Restored backup should remap asset UUID");
  const restoredAudio = await store.getAudio(restoredCustom.assetId);
  assert.ok(restoredAudio && restoredAudio.data.byteLength === wavBytes.byteLength);
});

test("Wave 08: Sampler UI escapes XSS, shows waveform/keyboard, missing-asset relink banner, and clip warning", () => {
  const patch = createDemoMultisamplePatch();
  patch.name = '<img src=x onerror="alert(1)">';
  patch.zones[0].name = '<script>evil()</script>';
  const html = renderSamplerEditor({
    trackId: "t-1",
    trackName: '<b>Track</b>',
    patch,
    selectedZoneId: patch.zones[0].id,
    zoom: 4,
    missingAssetIds: new Set([patch.zones[0].assetId]),
    clippedAssetIds: new Set([patch.zones[0].assetId]),
    peaksByAssetId: { [patch.zones[0].assetId]: [0.1, 0.5, 0.8, 0.3] },
  });
  assert.ok(!html.includes("<script>"));
  assert.ok(!html.includes("<img src=x"));
  assert.ok(html.includes("data-sampler-relink-banner"));
  assert.ok(html.includes("data-sampler-clip-warning"));
  assert.ok(html.includes('data-zoom="4"'));
  assert.ok(html.includes("data-sampler-keyboard"));
});
