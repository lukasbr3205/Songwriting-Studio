import test from "node:test";
import assert from "node:assert/strict";
// Initialize the project and legacy plugin registry in application order.
import { newProject, type Project, type Track } from "../src/storage/project.ts";
import { TempoMap } from "../src/audio/tempo.ts";
import { impulse } from "../src/audio/mix.ts";
import { MixGraph } from "../src/audio/mixGraph.ts";
import { buildPluginChain } from "../src/audio/plugins.ts";

class FakeParam {
  value: number;
  constructor(initial = 0) {
    this.value = initial;
  }
  setValueAtTime(v: number) { this.value = v; return this; }
  setTargetAtTime(v: number) { this.value = v; return this; }
  linearRampToValueAtTime(v: number) { this.value = v; return this; }
  exponentialRampToValueAtTime(v: number) { this.value = v; return this; }
  cancelScheduledValues() { return this; }
}

class FakeNode {
  readonly context: FakeAudioContext;
  readonly connections: FakeNode[] = [];
  disconnected = false;
  constructor(context: FakeAudioContext) {
    this.context = context;
  }
  connect(target: FakeNode) {
    if (!this.connections.includes(target)) this.connections.push(target);
    return target;
  }
  disconnect(target?: FakeNode) {
    if (!target) {
      this.connections.length = 0;
      this.disconnected = true;
      return;
    }
    const idx = this.connections.indexOf(target);
    if (idx >= 0) this.connections.splice(idx, 1);
  }
}

class FakeConvolver extends FakeNode {
  buffer: AudioBuffer | null = null;
  normalize = true;
}

class FakeAudioContext {
  readonly sampleRate: number;
  currentTime = 0;
  readonly destination: FakeNode;
  readonly convolvers: FakeConvolver[] = [];
  createBufferCalls = 0;

  constructor(sampleRate = 48000) {
    this.sampleRate = sampleRate;
    this.destination = new FakeNode(this);
  }

  createBuffer(channels: number, length: number, sampleRate: number): AudioBuffer {
    this.createBufferCalls += 1;
    const data = Array.from({ length: channels }, () => new Float32Array(length));
    return {
      numberOfChannels: channels,
      length,
      sampleRate,
      duration: length / sampleRate,
      getChannelData: (ch: number) => data[ch],
    } as unknown as AudioBuffer;
  }

  createWaveShaper() {
    return Object.assign(new FakeNode(this), { curve: null, oversample: "none" });
  }

  createGain() {
    return Object.assign(new FakeNode(this), { gain: new FakeParam(1) });
  }

  createBiquadFilter() {
    return Object.assign(new FakeNode(this), {
      type: "lowpass",
      frequency: new FakeParam(350),
      Q: new FakeParam(1),
      gain: new FakeParam(0),
    });
  }

  createDelay() {
    return Object.assign(new FakeNode(this), { delayTime: new FakeParam(0) });
  }

  createStereoPanner() {
    return Object.assign(new FakeNode(this), { pan: new FakeParam(0) });
  }

  createConvolver() {
    const node = new FakeConvolver(this);
    this.convolvers.push(node);
    return node;
  }

  createDynamicsCompressor() {
    return Object.assign(new FakeNode(this), {
      threshold: new FakeParam(-24),
      knee: new FakeParam(30),
      ratio: new FakeParam(12),
      attack: new FakeParam(0.003),
      release: new FakeParam(0.25),
      reduction: 0,
    });
  }
}

function makeTrack(overrides: Partial<Track> = {}): Track {
  return {
    id: overrides.id ?? "t1",
    name: overrides.name ?? "Track 1",
    kind: overrides.kind ?? "midi",
    instrument: overrides.instrument ?? "piano",
    gainDb: overrides.gainDb ?? 0,
    pan: overrides.pan ?? 0,
    mute: overrides.mute ?? false,
    solo: overrides.solo ?? false,
    clips: overrides.clips ?? [],
    ...overrides,
  };
}

function makeProject(tracks: Track[], mixer?: Project["mixer"]): Project {
  const project = newProject("reverb-test", "Reverb Test");
  project.tracks = tracks;
  if (mixer) project.mixer = mixer;
  return project;
}

const asCtx = (ctx: FakeAudioContext) => ctx as unknown as BaseAudioContext;

test("impulse() is deterministic and reproducible across contexts", () => {
  const ctxA = new FakeAudioContext(48000);
  const ctxB = new FakeAudioContext(48000);

  const irA1 = impulse(asCtx(ctxA));
  const irA2 = impulse(asCtx(ctxA));
  const irB = impulse(asCtx(ctxB));

  assert.equal(irA1, irA2, "same context returns cached AudioBuffer");
  assert.equal(irA1.numberOfChannels, 2);
  assert.equal(irA1.length, Math.round(48000 * 1.6));
  assert.equal(irB.length, irA1.length);

  const aL = irA1.getChannelData(0);
  const aR = irA1.getChannelData(1);
  const bL = irB.getChannelData(0);
  const bR = irB.getChannelData(1);

  assert.deepEqual(aL, bL, "left channel must match bit-for-bit across contexts");
  assert.deepEqual(aR, bR, "right channel must match bit-for-bit across contexts");
  assert.notDeepEqual(aL, aR, "stereo channels remain decorrelated");

  for (let i = 0; i < aL.length; i += 257) {
    assert.ok(Number.isFinite(aL[i]) && Math.abs(aL[i]) <= 1);
    assert.ok(Number.isFinite(aR[i]) && Math.abs(aR[i]) <= 1);
  }
  const latePeak = Math.max(...Array.from(aL.slice(-1024), Math.abs));
  assert.ok(latePeak < 0.01, `expected decayed tail, got ${latePeak}`);
});

test("impulse() honors different sample rates", () => {
  const ir441 = impulse(asCtx(new FakeAudioContext(44100)));
  const ir480 = impulse(asCtx(new FakeAudioContext(48000)));
  assert.equal(ir441.length, Math.round(44100 * 1.6));
  assert.equal(ir480.length, Math.round(48000 * 1.6));
});

test("MixGraph skips room convolver when includeReturns is false", () => {
  const ctx = new FakeAudioContext(48000);
  const graph = new MixGraph(asCtx(ctx), { includeReturns: false });
  graph.syncProject(makeProject([
    makeTrack({
      sends: [{ target: "room", level: 50 }],
      automation: [{ param: "sendRoom", points: [{ tick: 0, value: 80 }] }],
    }),
  ]));
  graph.setLiveTrackParam("t1", "sendRoom", 100);
  graph.setLiveBusParam("room", "gainDb", 0);

  assert.equal(ctx.convolvers.length, 0);
  assert.equal(ctx.createBufferCalls, 0);
  graph.dispose();
});

test("room stays idle for dry and muted tracks, including zero and disabled automation", () => {
  const ctx = new FakeAudioContext();
  const graph = new MixGraph(asCtx(ctx));
  const project = makeProject([
    makeTrack({ sends: [{ target: "room", level: 0 }], automation: [
      { param: "sendRoom", points: [{ tick: 0, value: 0 }] },
    ] }),
    makeTrack({ id: "disabled", automation: [
      { param: "sendRoom", enabled: false, points: [{ tick: 0, value: 90 }] },
    ] }),
    makeTrack({ id: "muted", mute: true, sends: [{ target: "room", level: 40 }] }),
  ]);
  graph.syncProject(project);
  graph.scheduleAutomationWindow(project, new TempoMap(project.tempoMap), 0, 480, 0, 0);
  assert.equal(ctx.convolvers.length, 0);
  assert.equal(ctx.createBufferCalls, 0);
  graph.dispose();
  assert.equal(ctx.convolvers.length, 0);
});

test("one room handles pre/post sends even when muted and retains tails until disposal", () => {
  const ctx = new FakeAudioContext();
  const graph = new MixGraph(asCtx(ctx));
  const project = makeProject([
    makeTrack({ sends: [{ target: "room", level: 40, preFader: true }] }),
    makeTrack({ id: "t2", sends: [{ target: "room", level: 60 }] }),
  ], { room: { id: "room", name: "Room", gainDb: -60, pan: 0, mute: true, solo: false } });
  graph.syncProject(project);
  assert.equal(graph.ensureTrackChannel("t1").sendRoomPre.gain.value, 0.4);
  assert.equal(graph.ensureTrackChannel("t2").sendRoomPost.gain.value, 0.6);
  assert.equal(ctx.convolvers.length, 1);
  const room = ctx.convolvers[0];
  assert.equal(room.buffer, impulse(asCtx(ctx)));
  graph.syncProject(makeProject([makeTrack()]));
  assert.equal(ctx.convolvers.length, 1);
  assert.equal(room.connections.length, 1);
  assert.equal(room.disconnected, false);
  graph.dispose();
  assert.equal(room.disconnected, true);
});

test("live sends on fallback channels activate the shared room exactly once", () => {
  const ctx = new FakeAudioContext();
  const graph = new MixGraph(asCtx(ctx));
  const channel = graph.ensureTrackChannel("t1");
  graph.setLiveTrackParam("t1", "sendRoom", 0);
  assert.equal(ctx.convolvers.length, 0);
  graph.setLiveTrackParam("t1", "sendRoom", 35, true);
  assert.equal(ctx.convolvers.length, 1);
  assert.equal(channel.sendRoomPre.gain.value, 0.35);
  graph.setLiveTrackParam("t1", "sendRoom", 60);
  assert.equal(channel.sendRoomPre.gain.value, 0);
  assert.equal(channel.sendRoomPost.gain.value, 0.6);
  assert.equal(ctx.convolvers.length, 1);
  graph.dispose();
});

test("automation alone activates the room before the first positive ramp", () => {
  const ctx = new FakeAudioContext();
  const graph = new MixGraph(asCtx(ctx));
  const project = makeProject([makeTrack({ automation: [{
    param: "sendRoom", points: [{ tick: 0, value: 0 }, { tick: 480, value: 80 }],
  }] })]);
  graph.scheduleAutomationWindow(project, new TempoMap(project.tempoMap), 0, 480, 0, 0);
  assert.equal(ctx.convolvers.length, 1);
  assert.equal(graph.ensureTrackChannel("t1").sendRoomPost.gain.value, 0.8);
  graph.dispose();
});

test("track and group wet paths stay connected across bypass and share only the impulse", () => {
  const ctx = new FakeAudioContext();
  const graph = new MixGraph(asCtx(ctx));
  const track = makeTrack({ fxBypass: true, fx: { reverb: 40 }, outputBus: "group" });
  const project = makeProject([track], {
    group: { id: "group", name: "Group", gainDb: 0, pan: 0, mute: false, solo: false, fx: { reverb: 30 } },
  });
  graph.syncProject(project);
  assert.equal(ctx.convolvers.length, 2);
  track.fxBypass = false;
  graph.syncProject(project);
  track.fxBypass = true;
  graph.syncProject(project);
  assert.equal(ctx.convolvers.length, 2);
  assert.equal(ctx.createBufferCalls, 1);
  for (const node of ctx.convolvers) {
    assert.equal(node.buffer, impulse(asCtx(ctx)));
    assert.equal(node.connections.length, 1);
  }
  graph.dispose();
});

test("buildPluginChain skips convolver when reverb is 0 or space is bypassed", () => {
  const ctx = new FakeAudioContext(48000);
  const input = ctx.createGain();
  const output = ctx.createGain();

  const h1 = buildPluginChain(asCtx(ctx), input as unknown as AudioNode, output as unknown as AudioNode, { reverb: 0 }, impulse);
  const h2 = buildPluginChain(asCtx(ctx), input as unknown as AudioNode, output as unknown as AudioNode, { reverb: 50, bypassSpace: true }, impulse);
  assert.equal(ctx.convolvers.length, 0);

  const h3 = buildPluginChain(asCtx(ctx), input as unknown as AudioNode, output as unknown as AudioNode, { reverb: 50 }, impulse);
  assert.equal(ctx.convolvers.length, 1);

  h1.disconnect();
  h2.disconnect();
  h3.disconnect();
});
