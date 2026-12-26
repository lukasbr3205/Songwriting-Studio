import test from "node:test";
import assert from "node:assert/strict";
import { newProject, parseProject, type AudioClip, type ChordClip, type Track } from "../src/storage/project.ts";
import { cropVocal, vocalSource, vocalSendLevel } from "../src/studio/vocalTake.ts";
import { analyzeVocalPitchTrace } from "../src/audio/vocalPitchEngine.ts";
import { TempoMap } from "../src/audio/tempo.ts";
import { parseRawMidiMessage } from "../src/studio/livePerformance.ts";
import { createDemoMultisamplePatch, encodeMonoPcm16Wav } from "../src/audio/samplerEngine.ts";
import { createBackup } from "../src/storage/backup.ts";
import { MemoryProjectStore } from "../src/storage/db.ts";
import { projectNoteEvents } from "../src/audio/events.ts";
import { createBaseSynthPatch } from "../src/audio/synthEngine.ts";

const base: Track = { id: "lead", name: "Lead", gainDb: 0, pan: 0, kind: "audio", instrument: "vocal", mute: false, solo: false, clips: [] };
const clip: AudioClip = { id: "one", kind: "audio", startTick: 960, lengthTicks: 480, offsetSeconds: 0.25, audioId: "dry" };

test("CP09 selects the active crop, respects tempo changes and never writes to the source", () => {
  const take = { ...clip, id: "selected", vocalOverrides: { offset: 0.25, frames: [4] } };
  const tr: Track = { ...base, clips: [clip, take, { ...clip, id: "discarded", discarded: true }] };
  assert.equal(vocalSource(tr, "selected"), take);
  assert.equal(vocalSource(tr, "discarded"), clip);
  const p = parseProject({ ...newProject("p"), tracks: [tr] });
  assert.deepEqual(vocalSource(p.tracks[0], "selected")?.vocalOverrides?.frames, [4]);
  take.offsetSeconds = 0.5;
  assert.equal(vocalSource(parseProject({ ...newProject("p"), tracks: [tr] }).tracks[0], "selected")?.vocalOverrides, undefined);
  const tm = new TempoMap([{ tick: 0, bpm: 60 }, { tick: 960, bpm: 120 }]);
  for (const rate of [44100, 48000]) {
    const data = Float32Array.from({ length: rate }, (_, i) => i / rate);
    const buf = { numberOfChannels: 1, sampleRate: rate, length: rate, getChannelData: () => data };
    const mono = cropVocal(clip, buf, tm);
    assert.equal(mono.length, rate / 2);
    assert.equal(mono[0], 0.25);
    mono.fill(0);
    assert.equal(data[rate / 4], 0.25);
    assert.throws(() => cropVocal({ ...clip, offsetSeconds: 2 }, buf, tm), /past/);
  }
  assert.equal(vocalSendLevel(-60), 0);
  assert.equal(vocalSendLevel(0), 100);
  assert.equal(vocalSendLevel(-20), 10);
});

test("CP09 key changes are local to chord clips and manual scale has priority", () => {
  const chords: ChordClip = { id: "region", kind: "chord", startTick: 960, lengthTicks: 480,
    vocalKey: { root: "D", mode: "major" }, chords: [{ tick: 0, durationTicks: 480, symbol: "D" }] };
  const project = parseProject({ ...newProject("key-change"), key: "C", tracks: [{ ...base, kind: "chord", clips: [chords] }] });
  assert.deepEqual(project.tracks[0].clips[0], chords);
  const opts = { chordClips: [chords], startOffsetSeconds: 1, tempoMap: new TempoMap([{ tick: 0, bpm: 120 }]), keyRoot: "C" };
  const phrase = Float32Array.from({ length: 44100 }, (_, i) => 0.3 * Math.sin(2 * Math.PI * 365 * i / 44100));
  const trace = analyzeVocalPitchTrace(phrase, 44100, opts);
  assert.equal(trace.frames[5].targetMidi, 66);
  assert.equal(trace.frames.find(f => f.timeSeconds >= .6)?.targetMidi, 65);
  const manual = analyzeVocalPitchTrace(phrase, 44100, { ...opts, targetMode: "manual-scale", keyMode: "major" });
  assert.equal(manual.frames[5].targetMidi, 65);
});

test("CP09 rejects corrupt sampler backup data and mismatched WAV references", async () => {
  const bank = createDemoMultisamplePatch();
  const assetId = crypto.randomUUID();
  bank.zones[0] = { ...bank.zones[0], assetId, sha256: "0".repeat(64) };
  const p = parseProject({ ...newProject("sampler"), tracks: [{ ...base, kind: "midi", samplerPatch: bank }] });
  const store = new MemoryProjectStore();
  await store.putAudio(assetId, new ArrayBuffer(100), "audio/wav");
  await assert.rejects(createBackup(p, store), /Invalid sampler WAV/);
  await store.putAudio(assetId, encodeMonoPcm16Wav(new Float32Array(4096).fill(.125)).buffer as ArrayBuffer, "audio/wav");
  await assert.rejects(createBackup(p, store), /differs/);
});

test("CP09 MIDI stop messages and tempo-synced event anchors", () => {
  for (const cc of [120, 123]) assert.equal(parseRawMidiMessage([0xb1, cc, 0]).kind, "all-notes-off");
  const p = newProject("clock");
  p.tempoMap = [{ tick: 0, bpm: 90 }, { tick: 480, bpm: 133 }];
  p.tracks = [{ ...base, kind: "midi", instrument: "synth", synthPatch: createBaseSynthPatch(),
    clips: [{ id: "notes", startTick: 0, lengthTicks: 960, kind: "midi",
      notes: [0, 480].map(tick => ({ tick, durationTicks: 100, pitch: 60, velocity: 80 })) }] }];
  assert.deepEqual(projectNoteEvents(p).map(e => e.bpm), [90, 133]);
});
