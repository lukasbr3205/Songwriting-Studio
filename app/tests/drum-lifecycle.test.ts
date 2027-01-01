import assert from "node:assert/strict";
import test from "node:test";
import type { TransportEvent } from "../src/audio/transport.ts";
import { WebAudioSink } from "../src/audio/webAudioSink.ts";

class FakeAudioParam {
  value = 0;
  readonly calls: Array<{ op: string; args: number[] }> = [];

  setValueAtTime(value: number, startTime: number): this {
    this.value = value;
    this.calls.push({ op: "setValueAtTime", args: [value, startTime] });
    return this;
  }

  linearRampToValueAtTime(value: number, endTime: number): this {
    this.value = value;
    this.calls.push({ op: "linearRampToValueAtTime", args: [value, endTime] });
    return this;
  }

  exponentialRampToValueAtTime(value: number, endTime: number): this {
    this.value = value;
    this.calls.push({ op: "exponentialRampToValueAtTime", args: [value, endTime] });
    return this;
  }

  setTargetAtTime(target: number, startTime: number, timeConstant: number): this {
    this.value = target;
    this.calls.push({ op: "setTargetAtTime", args: [target, startTime, timeConstant] });
    return this;
  }

  cancelScheduledValues(cancelTime: number): this {
    this.calls.push({ op: "cancelScheduledValues", args: [cancelTime] });
    return this;
  }

  cancelAndHoldAtTime(cancelTime: number): this {
    this.calls.push({ op: "cancelAndHoldAtTime", args: [cancelTime] });
    return this;
  }
}

class FakeNode {
  readonly kind: string;
  readonly connections: FakeNode[] = [];
  disconnectCount = 0;

  constructor(kind: string) {
    this.kind = kind;
  }

  connect(destination: FakeNode): FakeNode {
    this.connections.push(destination);
    return destination;
  }

  disconnect(destination?: FakeNode): void {
    this.disconnectCount += 1;
    if (destination) {
      const idx = this.connections.indexOf(destination);
      if (idx >= 0) this.connections.splice(idx, 1);
    } else {
      this.connections.length = 0;
    }
  }
}

class FakeGainNode extends FakeNode {
  readonly gain = new FakeAudioParam();

  constructor() {
    super("gain");
  }
}

class FakeStereoPannerNode extends FakeNode {
  readonly pan = new FakeAudioParam();

  constructor() {
    super("stereoPanner");
  }
}

class FakeBiquadFilterNode extends FakeNode {
  type = "lowpass";
  readonly frequency = new FakeAudioParam();
  readonly Q = new FakeAudioParam();

  constructor() {
    super("biquadFilter");
  }
}

class FakeDelayNode extends FakeNode {
  readonly delayTime = new FakeAudioParam();

  constructor() {
    super("delay");
  }
}

class FakeSourceNode extends FakeNode {
  type = "sine";
  buffer: unknown = null;
  readonly frequency = new FakeAudioParam();
  readonly detune = new FakeAudioParam();
  onended: (() => void) | null = null;
  readonly starts: number[] = [];
  readonly stops: number[] = [];

  start(when = 0): void {
    this.starts.push(when);
  }

  stop(when = 0): void {
    this.stops.push(when);
  }
}

class FakeAudioContext {
  currentTime = 0;
  readonly sampleRate = 48000;
  readonly state = "running";
  readonly destination = new FakeNode("destination");
  readonly nodes: FakeNode[] = [];

  private track<T extends FakeNode>(node: T): T {
    this.nodes.push(node);
    return node;
  }

  resume(): Promise<void> {
    return Promise.resolve();
  }

  createGain(): FakeGainNode {
    return this.track(new FakeGainNode());
  }

  createStereoPanner(): FakeStereoPannerNode {
    return this.track(new FakeStereoPannerNode());
  }

  createBiquadFilter(): FakeBiquadFilterNode {
    return this.track(new FakeBiquadFilterNode());
  }

  createDelay(): FakeDelayNode {
    return this.track(new FakeDelayNode());
  }

  createOscillator(): FakeSourceNode {
    return this.track(new FakeSourceNode("oscillator"));
  }

  createBufferSource(): FakeSourceNode {
    return this.track(new FakeSourceNode("bufferSource"));
  }

  createBuffer(numberOfChannels: number, length: number, sampleRate: number) {
    return {
      length,
      numberOfChannels,
      sampleRate,
      duration: length / sampleRate,
      getChannelData: () => new Float32Array(length),
    };
  }
}

interface VoiceHandle {
  end: number;
  stop(at?: number): void;
}

function snareEvent(pitch = 38): TransportEvent {
  return {
    kind: "note",
    tick: 0,
    durationTicks: 120,
    pitch,
    velocity: 100,
    trackId: "drums",
    instrument: "drums",
    drum: true,
    gainDb: 0,
    pan: 0,
  };
}

function assertNear(actual: number, expected: number, label: string): void {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${label}: expected ${expected}, got ${actual}`);
}

function setupSnareHarness(currentTime: number) {
  const ctx = new FakeAudioContext();
  ctx.currentTime = currentTime;
  const sink = new WebAudioSink(ctx as unknown as AudioContext, 0.8, {
    includeReturns: false,
    bypassMasterNonlinear: true,
  });
  const channelInput = sink.graph.ensureTrackChannel("drums").input as unknown as FakeNode;
  return { ctx, sink, channelInput };
}

function captureSnare(ctx: FakeAudioContext, sink: WebAudioSink, when: number, pitch = 38) {
  const before = ctx.nodes.length;
  const handle = sink.schedule(snareEvent(pitch), when, 0.25) as VoiceHandle;
  const created = ctx.nodes.slice(before);
  const bodies = created.filter((n): n is FakeSourceNode => n.kind === "oscillator");
  const noises = created.filter((n): n is FakeSourceNode => n.kind === "bufferSource");
  assert.equal(bodies.length, 1, "expected one snare body oscillator");
  assert.equal(noises.length, 1, "expected one snare wire noise source");
  const [body] = bodies;
  const [noise] = noises;
  const cleanupNodes = created.filter((n) => n !== body && n !== noise);
  const voiceGain = cleanupNodes[0] as FakeGainNode;
  assert.equal(voiceGain?.kind, "gain", "expected voice envelope gain node");
  return { handle, created, body, noise, cleanupNodes, voiceGain };
}

function assertAcyclicToChannel(roots: FakeNode[], boundary: FakeNode, scopeNodes: FakeNode[]): void {
  const scope = new Set(scopeNodes);
  const visiting = new Set<FakeNode>();
  const visited = new Set<FakeNode>();
  let reachedBoundary = false;

  const visit = (node: FakeNode): void => {
    if (node === boundary) {
      reachedBoundary = true;
      return;
    }
    assert.ok(!visiting.has(node), `feedback cycle detected at ${node.kind}`);
    if (visited.has(node)) return;
    assert.ok(scope.has(node), `unexpected connection outside snare subgraph to ${node.kind}`);
    visiting.add(node);
    for (const next of node.connections) visit(next);
    visiting.delete(node);
    visited.add(node);
  };

  for (const root of roots) visit(root);
  assert.ok(reachedBoundary, "snare sources should route to the track channel input");
}

function fireEnded(source: FakeSourceNode): boolean {
  const fn = source.onended;
  if (!fn) return false;
  fn();
  return true;
}

test("snare cleans up once after body end and noise end with an acyclic voice graph", () => {
  for (const pitch of [38, 40]) {
    const { ctx, sink, channelInput } = setupSnareHarness(1.0);
    const { body, noise, cleanupNodes, created } = captureSnare(ctx, sink, 1.0, pitch);

    assert.equal(sink.activeVoiceCount, 1);
    assertNear(body.starts[0], 1.0, "body start");
    assertNear(body.stops[0], 1.15, "body stop");
    assertNear(noise.starts[0], 1.0, "noise start");
    assertNear(noise.stops[0], 1.21, "noise stop");
    assertAcyclicToChannel([body, noise], channelInput, created);

    assert.equal(fireEnded(body), true, "body onended handler assigned");
    assert.equal(body.onended, null, "body onended cleared after first fire");
    assert.equal(sink.activeVoiceCount, 1, "voice remains active after body ends first");
    assert.ok(cleanupNodes.every((n) => n.disconnectCount === 0), "no disconnect before noise ends");

    assert.equal(fireEnded(noise), true, "noise onended handler assigned");
    assert.equal(noise.onended, null, "noise onended cleared after first fire");
    assert.equal(sink.activeVoiceCount, 0, "voice removed once both layers end");
    assert.ok(cleanupNodes.every((n) => n.disconnectCount === 1), "each node disconnects exactly once");

    // Re-invoking live handlers does not repeat cleanup.
    assert.equal(fireEnded(body), false);
    assert.equal(fireEnded(noise), false);
    assert.ok(cleanupNodes.every((n) => n.disconnectCount === 1));
  }
});

test("early stop before and after start silences layers and still cleans up once after both end", () => {
  // Stop before scheduled startAt.
  {
    const { ctx, sink } = setupSnareHarness(0.5);
    const { handle, body, noise, cleanupNodes, voiceGain } = captureSnare(ctx, sink, 1.0);
    sink.cancel(handle);

    assert.equal(sink.activeVoiceCount, 0);
    assert.ok(voiceGain.gain.calls.some((c) => c.op === "cancelScheduledValues" && Math.abs(c.args[0] - 0.5) < 1e-9));
    assert.ok(voiceGain.gain.calls.some((c) => c.op === "setValueAtTime" && c.args[0] === 0 && Math.abs(c.args[1] - 0.5) < 1e-9));
    assertNear(body.stops[body.stops.length - 1], 1.0, "body stop at startAt");
    assertNear(noise.stops[noise.stops.length - 1], 1.0, "noise stop at startAt");

    body.onended!();
    assert.ok(cleanupNodes.every((n) => n.disconnectCount === 0));
    noise.onended!();
    assert.ok(cleanupNodes.every((n) => n.disconnectCount === 1));
  }

  // Stop mid-hit after startAt.
  {
    const { ctx, sink } = setupSnareHarness(1.0);
    const { handle, body, noise, cleanupNodes, voiceGain } = captureSnare(ctx, sink, 1.0);
    ctx.currentTime = 1.04;
    handle.stop(1.04);

    assert.ok(voiceGain.gain.calls.some((c) => c.op === "cancelAndHoldAtTime" && Math.abs(c.args[0] - 1.04) < 1e-9));
    assert.ok(voiceGain.gain.calls.some((c) => c.op === "setTargetAtTime" && c.args[0] === 0 && Math.abs(c.args[1] - 1.04) < 1e-9));
    assertNear(body.stops[body.stops.length - 1], 1.12, "body fade stop");
    assertNear(noise.stops[noise.stops.length - 1], 1.12, "noise fade stop");

    noise.onended!();
    assert.equal(sink.activeVoiceCount, 1);
    assert.ok(cleanupNodes.every((n) => n.disconnectCount === 0));
    body.onended!();
    assert.equal(sink.activeVoiceCount, 0);
    assert.ok(cleanupNodes.every((n) => n.disconnectCount === 1));
  }
});

test("late snare clamps within grace window and drops beyond 50 ms stale threshold", () => {
  // 20 ms late: clamped to now, full lifecycle preserved.
  {
    const { ctx, sink } = setupSnareHarness(1.02);
    const { body, noise, cleanupNodes } = captureSnare(ctx, sink, 1.0);

    assert.equal(sink.activeVoiceCount, 1);
    assertNear(body.starts[0], 1.02, "clamped body start");
    assertNear(body.stops[0], 1.17, "clamped body stop");
    assertNear(noise.starts[0], 1.02, "clamped noise start");
    assertNear(noise.stops[0], 1.23, "clamped noise stop");

    body.onended!();
    assert.ok(cleanupNodes.every((n) => n.disconnectCount === 0));
    noise.onended!();
    assert.equal(sink.activeVoiceCount, 0);
    assert.ok(cleanupNodes.every((n) => n.disconnectCount === 1));
  }

  // 60 ms late: dropped without creating audio nodes.
  {
    const { ctx, sink } = setupSnareHarness(1.06);
    const before = ctx.nodes.length;
    const handle = sink.schedule(snareEvent(38), 1.0, 0.25) as VoiceHandle;

    assert.equal(ctx.nodes.length, before, "stale snare must not allocate nodes");
    assert.equal(sink.activeVoiceCount, 0);
    assertNear(handle.end, 1.06, "dropped handle end");
    handle.stop(1.06);
  }
});
