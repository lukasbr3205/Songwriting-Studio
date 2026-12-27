import assert from "node:assert/strict";
import test from "node:test";
import { WamMidi } from "../src/audio/wam/wamMidi.ts";
import { renderMixdownDetailed } from "../src/audio/wav.ts";
import { newProject, type Track } from "../src/storage/project.ts";
import { Transport } from "../src/audio/transport.ts";
import { MeterMap, TempoMap } from "../src/audio/tempo.ts";
import { projectEventProvider } from "../src/audio/events.ts";

function fakeMidi() {
  const queue: [string, number, number][] = [];
  const clock = { now: 0 };
  const midi = new WamMidi({
    sendNoteOn(pitch, _velocity, at) { queue.push(["on", pitch, at!]); },
    sendNoteOff(pitch, at) { queue.push(["off", pitch, at!]); },
    clearQueuedEvents() { queue.length = 0; },
    cancelScheduled() { queue.length = 0; },
  }, () => clock.now);
  return { midi, queue, clock };
}

test("WAM cancellation retracts future attacks while preserving held notes and their releases", async () => {
  const { midi, queue, clock } = fakeMidi();
  midi.schedule(60, 1, 0, 2);
  const canceled = midi.schedule(64, 1, 1, 2);
  midi.schedule(67, 1, 1, 2);
  clock.now = 0.5;
  canceled.stop();
  await Promise.resolve();
  assert.deepEqual(queue, [["off", 60, 2], ["on", 67, 1], ["off", 67, 2]]);
});

test("WAM retriggers replace obsolete releases and panic invalidates queued replans", async () => {
  const { midi, queue } = fakeMidi();
  midi.schedule(60, 1, 0, 2);
  midi.schedule(60, 1, 1, 3);
  await Promise.resolve();
  assert.deepEqual(queue, [["on", 60, 0], ["off", 60, 1], ["on", 60, 1], ["off", 60, 3]]);
  midi.schedule(61, 1, 1, 2).stop();
  midi.silence();
  await Promise.resolve();
  assert.deepEqual(queue, []);
  const held = midi.schedule(64, 1, 0);
  held.stop(15);
  assert.deepEqual(queue, [["on", 64, 0], ["off", 64, 15]]);
});

function track(): Track {
  return {
    id: "keys", name: "Keys", kind: "midi", instrument: "piano", mute: false, solo: false,
    gainDb: 0, pan: 0, clips: [],
  };
}

test("WAM transport chases at seek and resume and releases before every loop restart", () => {
  const { midi, queue, clock } = fakeMidi();
  const p = newProject("fake");
  p.tempoMap[0].bpm = 120;
  p.tracks.push({ ...track(), clips: [{
    kind: "midi", id: "clip", startTick: 0, lengthTicks: 960,
    notes: [{ pitch: 60, velocity: 90, tick: 0, durationTicks: 960 }],
  }] });
  const transport = new Transport({
    tempoMap: new TempoMap(p.tempoMap), meterMap: new MeterMap(p.timeSignatures),
    provider: projectEventProvider(p), clock: () => clock.now, startLatencySeconds: 0,
    timer: { setInterval() { return 1; }, clearInterval() {} },
    sink: {
      schedule(ev, when, duration) {
        assert.equal(ev.kind, "note");
        return midi.schedule(ev.pitch, ev.velocity / 127, when, when + duration);
      },
      cancel(handle) { (handle as { stop(): void }).stop(); },
      silence() { midi.silence(); },
    },
  });
  transport.setLoop({ startTick: 0, endTick: 480 });
  transport.play();
  clock.now = 0.375;
  transport.pump();
  assert.deepEqual(queue, [["on", 60, 0], ["off", 60, 0.5], ["on", 60, 0.5], ["off", 60, 1]]);
  transport.pause();
  assert.deepEqual(queue, []);
  clock.now = 1;
  transport.play();
  assert.deepEqual(queue.slice(0, 2), [["on", 60, 1], ["off", 60, 1.125]]);
  transport.seek(240);
  assert.deepEqual(queue, [["on", 60, 1], ["off", 60, 1.25]]);
  transport.stop();
  assert.deepEqual(queue, []);
});

test("WAM export policy follows mixer solo, mute and global insert bypass", async () => {
  const p = newProject("policy");
  const tr = track();
  tr.plugins = [{ typeId: "wam.missing.effect", stateVersion: 1, params: {}, instanceId: "fx", bypass: false }];
  p.tracks.push(tr);
  tr.mute = true;
  await assert.rejects(renderMixdownDetailed(p), /No audible clips/);
  tr.solo = true;
  await assert.rejects(renderMixdownDetailed(p), /Offline export blocked/);
  tr.fxBypass = true;
  await assert.rejects(renderMixdownDetailed(p), /No audible clips/);
  tr.wamInstrument = { typeId: "wam.missing.synth", stateVersion: 1, params: {}, enabled: true, instanceId: "inst" };
  await assert.rejects(renderMixdownDetailed(p), /Offline export blocked/);
});
