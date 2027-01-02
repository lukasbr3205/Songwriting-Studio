import test from "node:test";
import assert from "node:assert/strict";
import { LiveInputSession } from "../src/audio/liveInput.ts";
import { buildRigMonitorChain, takeTrack } from "../src/studio/recording.ts";
import { newProject, parseProject } from "../src/storage/project.ts";

// Connection audit only. The Chrome suite measures actual Web Audio samples.
class Port {
  targets = new Set<Port>();
  gain = {
    value: 1,
    setValueAtTime(n: number) { this.value = n; },
    setTargetAtTime(n: number) { this.value = n; },
    linearRampToValueAtTime(n: number) { this.value = n; },
    cancelScheduledValues() {},
  };
  connect(node: Port) { this.targets.add(node); return node; }
  disconnect(node?: Port) { if (node) this.targets.delete(node); else this.targets.clear(); }
  transfer(to: Port): number {
    return this.gain.value * (this === to ? 1 :
      [...this.targets].reduce((sum, n) => sum + n.transfer(to), 0));
  }
}

const project = newProject("Monitor test");
function sourceTrack() {
  const track = takeTrack(project, 0, 1, "Guitar", "dry-audio");
  track.plugins = [-6, -3].map((gainDb, i) => ({
    instanceId: "gain-" + i, typeId: "pocket.utility.gain", stateVersion: 1,
    bypass: false, params: { gainDb },
  }));
  return track;
}

test("loop passes preserve insert settings and use independent device IDs", () => {
  const source = sourceTrack();
  source.fx = { low: 3 };
  source.fxBypass = true;
  const pass = takeTrack(project, 0, 1, "Pass", "pass-audio", source.fx, source);
  const saved = parseProject({ ...project, tracks: [source, pass] }).tracks[1];
  assert.equal(saved.fxBypass, true);
  assert.deepEqual(saved.fx, source.fx);
  assert.equal(saved.plugins?.length, 2);
  assert.notEqual(saved.plugins![0].instanceId, source.plugins![0].instanceId);
  pass.plugins![0].params.gainDb = 1;
  assert.equal(source.plugins![0].params.gainDb, -6);
});

test("dry tap is isolated from monitor mode, bypass, cleanup and failed inserts", async t => {
  const audio = { stop() {}, label: "Synthetic" };
  const stream = { getTracks: () => [audio], getAudioTracks: () => [audio] };
  const original = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: { mediaDevices: { getUserMedia: async () => stream } },
  });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "navigator", original);
    else Reflect.deleteProperty(globalThis, "navigator");
  });
  const headphones = new Port(), capture = new Port(), source = new Port();
  const ctx = {
    createGain: () => new Port(), createAnalyser: () => new Port(),
    createMediaStreamSource: () => source, destination: headphones,
    sampleRate: 48000, currentTime: 0,
  } as unknown as AudioContext;
  // The session learns its actual sample rate only when the input opens.
  for (const [sampleRate, requested, expected] of [[48000, undefined, 2048], [96000, undefined, 4096],
    [192000, undefined, 8192], [96000, 1024, 1024]] as const) {
    const probe = new LiveInputSession({
      audioContext: { ...ctx, sampleRate, createAnalyser: () => Object.assign(new Port(), {
        getFloatTimeDomainData() {},
      }) } as unknown as AudioContext,
      analyserFftSize: requested,
    });
    await probe.open({ mode: "instrument", gainDb: 0, monitor: "off" });
    try { assert.equal(probe.readMeter().samples.length, expected); }
    finally { probe.close(); }
  }
  const track = sourceTrack();
  let fail = false;
  const session = new LiveInputSession({
    audioContext: ctx,
    buildFxChain: context => {
      if (fail) throw Error("Broken insert");
      return buildRigMonitorChain(context, {}, track, 92);
    },
  });
  await session.open({ mode: "instrument", gainDb: 0, monitor: "off" });
  t.after(() => session.close());
  session.getInputNode()!.connect(capture as unknown as AudioNode);
  const verify = (audibleGain: number) => {
    assert.equal(source.transfer(capture), 1);
    assert.ok(Math.abs(source.transfer(headphones) - audibleGain) < 1e-8);
  };
  verify(0);
  session.setMonitor("fx");
  verify(10 ** (-9 / 20));
  track.plugins![0].bypass = true;
  session.setMonitor("fx");
  verify(10 ** (-3 / 20));
  track.fxBypass = true;
  session.setMonitor("fx");
  verify(1);
  track.fxBypass = false;
  session.setMonitor("dry");
  verify(1);
  session.setMonitor("off");
  verify(0);
  session.setMonitor("fx");
  verify(10 ** (-3 / 20));
  fail = true;
  assert.throws(() => session.setMonitor("fx"), /Broken insert/);
  assert.equal(session.getMonitorMode(), "off");
  verify(0);
  session.close();
  assert.equal(source.targets.size, 0);
});
