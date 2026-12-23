import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  defaultPluginRegistry,
  DELAY_DEVICE_TYPE_ID,
} from "../src/audio/plugin/index.ts";
import { WAVE05_PEDAL_DEFINITIONS } from "../src/audio/plugin/pedalDevices.ts";
import { TransportLooper, computeLoopSpan, MAX_LOOP_LAYERS } from "../src/audio/looper.ts";
import { TempoMap, MeterMap } from "../src/audio/tempo.ts";
import { TunerTracker } from "../src/audio/tuner.ts";
import { listRackPresets } from "../src/studio/pluginPresets.ts";
import { renderPedalboardSection } from "../src/studio/pedalboardUi.ts";
import {
  addTrackDevice,
  moveTrackDeviceById,
  toggleTrackDeviceBypass,
  removeTrackDevice,
} from "../src/studio/deviceChainUi.ts";
import { newProject, type Track } from "../src/storage/project.ts";

describe("Wave 05: Guitar Pedalboard Devices", () => {
  it("registers all 12 new Wave 05 zero-latency, live-input-safe, offline-capable pedals", () => {
    assert.equal(WAVE05_PEDAL_DEFINITIONS.length, 12);
    for (const def of WAVE05_PEDAL_DEFINITIONS) {
      const reg = defaultPluginRegistry.get(def.typeId);
      assert.ok(reg, `Missing pedal definition: ${def.typeId}`);
      assert.equal(reg.kind, "effect");
      assert.equal(Boolean(reg.metadataOnly), false);
      assert.equal(reg.capabilities.liveInputSafe, true, `${def.typeId} must be liveInputSafe`);
      assert.equal(reg.capabilities.offlineCapable, true, `${def.typeId} must be offlineCapable`);
      assert.ok(reg.parameters.length >= 2, `${def.typeId} should expose controls`);
      const inst = defaultPluginRegistry.createInstance(def.typeId);
      assert.equal(inst.typeId, def.typeId);
      assert.equal(inst.bypass, false);
    }
  });

  it("supports tempo-synced delay parameters on pocket.delay.echo", () => {
    const delayDef = defaultPluginRegistry.get(DELAY_DEVICE_TYPE_ID);
    assert.ok(delayDef);
    assert.ok(delayDef.parameters.some((p) => p.id === "sync"));
    assert.ok(delayDef.parameters.some((p) => p.id === "division"));
    const inst = defaultPluginRegistry.createInstance(DELAY_DEVICE_TYPE_ID);
    assert.equal(typeof inst.params.sync, "boolean");
    assert.equal(typeof inst.params.division, "string");
  });

  it("provides editable Fingerstyle Warm and Ambient Swell starter pedal chains", () => {
    const presets = listRackPresets();
    const finger = presets.find((p) => p.id === "factory:rack:fingerstyle-warm");
    const ambient = presets.find((p) => p.id === "factory:rack:ambient-swell");
    assert.ok(finger, "Missing factory:rack:fingerstyle-warm");
    assert.ok(ambient, "Missing factory:rack:ambient-swell");
    assert.ok(finger.slots.length >= 3);
    assert.ok(ambient.slots.length >= 3);
    for (const slot of [...finger.slots, ...ambient.slots]) {
      assert.ok(defaultPluginRegistry.get(slot.typeId), `Unknown preset slot device: ${slot.typeId}`);
    }
  });

  it("keeps Pedalboard UI 1:1 synced with track.plugins mutations", () => {
    const proj = newProject("Wave 05 Test");
    const tr: Track = { id: "tr-guitar", name: "Guitar", kind: "audio", instrument: "guitar", gainDb: 0, pan: 0, mute: false, solo: false, clips: [], plugins: [] };
    proj.tracks.push(tr);
    const p1 = addTrackDevice(tr, "pocket.mod.chorus");
    const p2 = addTrackDevice(tr, "pocket.space.reverb");
    assert.equal(tr.plugins?.length, 2);

    const html1 = renderPedalboardSection(tr.id, tr.plugins ?? [], { tunerOpen: true, tunerMuted: true });
    assert.ok(html1.includes(p1.instanceId));
    assert.ok(html1.includes(p2.instanceId));
    assert.ok(html1.includes('data-act="pedal-chain-starter"'));
    assert.ok(html1.includes("Output Muted"));

    moveTrackDeviceById(tr, p2.instanceId, -1);
    assert.equal(tr.plugins?.[0].instanceId, p2.instanceId);

    toggleTrackDeviceBypass(tr, p1.instanceId);
    assert.equal(tr.plugins?.[1].bypass, true);

    removeTrackDevice(tr, p1.instanceId);
    assert.equal(tr.plugins?.length, 1);
  });
});

describe("Wave 05: TunerTracker Confidence & Smoothing", () => {
  it("tracks a clean A4 440 Hz sine with high confidence and low cents error, and gates silence", () => {
    const sr = 44100;
    const buf = new Float32Array(4096);
    for (let i = 0; i < buf.length; i++) {
      buf[i] = 0.5 * Math.sin((2 * Math.PI * 440 * i) / sr);
    }
    const tracker = new TunerTracker(0.6);
    let reading = tracker.push(buf, sr);
    reading = tracker.push(buf, sr);
    assert.ok(reading, "Expected non-null tuner reading for 440Hz sine");
    assert.ok(reading.note.startsWith("A"), `Expected A4, got ${reading.note}`);
    assert.ok(Math.abs(reading.cents) < 6, `Expected < 6 cents error, got ${reading.cents}`);
    assert.ok(reading.confidence >= 0.6, `Expected confidence >= 0.6, got ${reading.confidence}`);

    const silence = new Float32Array(4096);
    const silentReading = tracker.push(silence, sr);
    assert.equal(silentReading, null);
  });
});

describe("Wave 05: TransportLooper Exact Timing, Meters, Overdub & Export", () => {
  it("computes exact loop spans across 2 tempos (80 & 120 BPM) and non-4/4 meters (3/4, 6/8)", () => {
    const tm120 = new TempoMap([{ tick: 0, bpm: 120 }]);
    const tm80 = new TempoMap([{ tick: 0, bpm: 80 }]);
    const mm44 = new MeterMap([{ tick: 0, numerator: 4, denominator: 4 }]);
    const mm34 = new MeterMap([{ tick: 0, numerator: 3, denominator: 4 }]);
    const mm68 = new MeterMap([{ tick: 0, numerator: 6, denominator: 8 }]);

    const s44_120 = computeLoopSpan(tm120, mm44, 0, 2, 48000);
    assert.ok(Math.abs(s44_120.loopDurationSeconds - 4.0) < 1e-6);
    assert.equal(s44_120.loopFrames, 192000);

    const s34_80 = computeLoopSpan(tm80, mm34, 0, 2, 48000);
    assert.ok(Math.abs(s34_80.loopDurationSeconds - 4.5) < 1e-6);
    assert.equal(s34_80.loopFrames, 216000);

    const s68_120 = computeLoopSpan(tm120, mm68, 0, 2, 48000);
    assert.ok(Math.abs(s68_120.loopDurationSeconds - 3.0) < 1e-6);
    assert.equal(s68_120.loopFrames, 144000);
  });

  it("records, wraps 16 times with zero drift, overdubs, undoes layers, enforces safe clear, and exports WAV + AudioClip", () => {
    const tm = new TempoMap([{ tick: 0, bpm: 120 }]);
    const mm = new MeterMap([{ tick: 0, numerator: 3, denominator: 4 }]);
    const looper = new TransportLooper({ sampleRate: 8000, channels: 2, bars: 1 });
    // Requires explicit source
    const blocked = looper.startRecording(tm, mm, 0);
    assert.equal(blocked.ok, false);

    looper.setSource("live-input");
    const started = looper.startRecording(tm, mm, 0);
    assert.equal(started.ok, true);
    const m0 = looper.getMetrics(120);
    assert.equal(m0.loopFrames, 12000);

    const block = new Float32Array(12000).fill(0.25);
    const cap = looper.captureBlock([block, block]);
    assert.equal(cap.wrapped, true);
    assert.equal(looper.getMetrics(120).state, "playing");
    assert.equal(looper.getMetrics(120).layerCount, 1);

    // 16 full loop wraps: phase returns to exact 0 (zero cumulative drift)
    let lastPhase = -1;
    let firstSample = 0;
    for (let wrap = 0; wrap < 16; wrap++) {
      const pb = looper.readPlaybackBlock(12000);
      lastPhase = pb.phaseFrame;
      firstSample = pb.channels[0][500];
    }
    assert.equal(lastPhase, 0);
    assert.ok(Math.abs(firstSample - 0.25) < 1e-5);

    // Overdub layer 2
    const ov = looper.startOverdub();
    assert.equal(ov.ok, true);
    const overdubBlock = new Float32Array(12000).fill(0.15);
    looper.captureBlock([overdubBlock, overdubBlock]);
    assert.equal(looper.getMetrics(120).layerCount, 2);

    const pb2 = looper.readPlaybackBlock(12000);
    assert.ok(Math.abs(pb2.channels[0][500] - 0.4) < 1e-5);

    // Undo last layer restores exact layer 1
    assert.equal(looper.undoLastLayer(), true);
    assert.equal(looper.getMetrics(120).layerCount, 1);
    const pb3 = looper.readPlaybackBlock(12000);
    assert.ok(Math.abs(pb3.channels[0][500] - 0.25) < 1e-5);

    // Place in arrangement produces valid WAV + AudioClip
    const exported = looper.placeInArrangement({ clipId: "clip-loop-1", audioId: "asset-loop-1", startTick: 0 });
    assert.ok(exported, "Expected non-null arrangement export");
    assert.ok(exported.wav.byteLength > 44);
    assert.equal(exported.clip.kind, "audio");
    assert.equal(exported.clip.audioId, "asset-loop-1");
    assert.ok(Math.abs(exported.durationSeconds - m0.loopDurationSeconds) < 1e-3);

    // Safe clear requires explicit confirm
    assert.equal(looper.clear(false), false);
    assert.equal(looper.getMetrics(120).layerCount, 1);
    assert.equal(looper.clear(true), true);
    assert.equal(looper.getMetrics(120).state, "empty");
    assert.equal(looper.getMetrics(120).layerCount, 0);
    assert.ok(MAX_LOOP_LAYERS >= 4);
  });
});
