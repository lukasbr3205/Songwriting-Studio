import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { GATE_DEVICE_DEFINITION } from "../src/audio/plugin/index.ts";
import type { DeviceHostContext, PluginInstance } from "../src/audio/plugin/types.ts";

interface FakeParamCall {
  op: "setValueAtTime" | "setTargetAtTime" | "cancelScheduledValues" | "linearRampToValueAtTime" | "exponentialRampToValueAtTime";
  value?: number;
  time: number;
  tc?: number;
}

class FakeAudioParam {
  value: number;
  calls: FakeParamCall[] = [];
  constructor(initial = 0) {
    this.value = initial;
  }
  setValueAtTime(value: number, time: number) {
    this.value = value;
    this.calls.push({ op: "setValueAtTime", value, time });
  }
  setTargetAtTime(value: number, time: number, tc: number) {
    this.calls.push({ op: "setTargetAtTime", value, time, tc });
  }
  cancelScheduledValues(time: number) {
    this.calls.push({ op: "cancelScheduledValues", time });
  }
  linearRampToValueAtTime(value: number, time: number) {
    this.calls.push({ op: "linearRampToValueAtTime", value, time });
  }
  exponentialRampToValueAtTime(value: number, time: number) {
    this.calls.push({ op: "exponentialRampToValueAtTime", value, time });
  }
}

interface FakeConnection {
  from: FakeNode;
  to: FakeNode | FakeAudioParam;
  outputIndex: number;
}

class FakeNode {
  readonly kind: string;
  readonly connections: FakeConnection[] = [];
  disconnected = false;
  constructor(kind: string) {
    this.kind = kind;
  }
  connect(dest: FakeNode | FakeAudioParam, outputIndex = 0) {
    this.connections.push({ from: this, to: dest, outputIndex });
    return dest;
  }
  disconnect() {
    this.disconnected = true;
    this.connections.length = 0;
  }
}

class FakeGainNode extends FakeNode {
  gain = new FakeAudioParam(1);
  constructor() {
    super("gain");
  }
}

class FakeWaveShaperNode extends FakeNode {
  curve: Float32Array | null = null;
  oversample: OverSampleType = "none";
  constructor() {
    super("waveshaper");
  }
}

class FakeBiquadFilterNode extends FakeNode {
  type: BiquadFilterType = "lowpass";
  frequency = new FakeAudioParam(350);
  Q = new FakeAudioParam(1);
  constructor() {
    super("biquad");
  }
}

class FakeChannelSplitterNode extends FakeNode {
  readonly outputs: number;
  constructor(outputs: number) {
    super("splitter");
    this.outputs = outputs;
  }
}

function createFakeContext(sampleRate = 48000) {
  const nodes: FakeNode[] = [];
  const ctx = {
    sampleRate,
    currentTime: 0,
    createGain() {
      const n = new FakeGainNode();
      nodes.push(n);
      return n;
    },
    createWaveShaper() {
      const n = new FakeWaveShaperNode();
      nodes.push(n);
      return n;
    },
    createBiquadFilter() {
      const n = new FakeBiquadFilterNode();
      nodes.push(n);
      return n;
    },
    createChannelSplitter(outputs = 6) {
      const n = new FakeChannelSplitterNode(outputs);
      nodes.push(n);
      return n;
    },
  };
  return { ctx: ctx as unknown as BaseAudioContext, nodes };
}

function makeInstance(params: Record<string, number> = {}, bypass = false): PluginInstance {
  return {
    instanceId: "gate-test-1",
    typeId: GATE_DEVICE_DEFINITION.typeId,
    stateVersion: GATE_DEVICE_DEFINITION.version,
    bypass,
    params,
  };
}

describe("pocket.dynamics.gate stereo-linked envelope gate", () => {
  it("preserves existing schema, zero latency, zero tail, and clean disposal", () => {
    const paramIds = GATE_DEVICE_DEFINITION.parameters.map((p) => p.id);
    assert.deepEqual(paramIds, ["thresholdDb", "outputDb"]);
    const threshParam = GATE_DEVICE_DEFINITION.parameters[0];
    assert.equal(threshParam.min, -80);
    assert.equal(threshParam.max, -6);
    assert.equal(threshParam.defaultValue, -45);

    const { ctx, nodes } = createFakeContext(48000);
    const host: DeviceHostContext = { calibratedDSP: true, context: ctx, sampleRate: 48000, isOffline: true, bpm: 120 };
    const proc = GATE_DEVICE_DEFINITION.createProcessor(host, makeInstance({ thresholdDb: -40, outputDb: 3 }));
    assert.equal(proc.getLatencySamples(), 0);
    assert.equal(proc.getTailSeconds(), 0);
    assert.deepEqual(proc.getState().params, { thresholdDb: -40, outputDb: 3 });

    assert.equal(threshParam.automatable, false);
    assert.equal(GATE_DEVICE_DEFINITION.parameters[1].automatable, true);
    proc.updateParam("thresholdDb", -95);
    proc.updateParam("outputDb", 19);
    proc.setBypass(true);
    assert.deepEqual(proc.getState(), makeInstance({ thresholdDb: -80, outputDb: 18 }, true));
    proc.dispose();
    proc.dispose();
    proc.updateParam("outputDb", 0);
    assert.equal(proc.getState().params.outputDb, 18);
    assert.ok(nodes.every(n => n.disconnected));
  });

  it("keeps a linear gain path, with the detector driving its gain parameter", () => {
    const { ctx, nodes } = createFakeContext();
    const proc = GATE_DEVICE_DEFINITION.createProcessor(
      { calibratedDSP: true, context: ctx, sampleRate: 48000, isOffline: true, bpm: 120 }, makeInstance(),
    );
    const input = proc.input as unknown as FakeNode;
    const output = proc.output as unknown as FakeNode;
    const controlled = input.connections.map(c => c.to).find((n): n is FakeGainNode =>
      n instanceof FakeGainNode && nodes.some(driver => driver.connections.some(c => c.to === n.gain)));
    assert.ok(controlled);
    assert.equal(controlled.gain.value, 0);
    let audio = controlled;
    while (audio !== output) {
      assert.equal(audio.connections.length, 1);
      const next = audio.connections[0].to;
      assert.ok(next instanceof FakeGainNode);
      audio = next;
    }
    proc.dispose();
  });

  for (const isOffline of [false, true]) {
    it(`keeps output automation independent of ${isOffline ? "offline" : "live"} threshold and bypass changes`, () => {
      const { ctx, nodes } = createFakeContext();
      const proc = GATE_DEVICE_DEFINITION.createProcessor(
        { calibratedDSP: true, context: ctx, sampleRate: 48000, isOffline, bpm: 120 }, makeInstance(),
      );
      const gains = nodes.filter((n): n is FakeGainNode => n instanceof FakeGainNode).map(n => n.gain);
      proc.scheduleAutomation!("outputDb", [{ time: 0, value: 0, ramp: false }, { time: 3, value: -6, ramp: true }]);
      const output = gains.find(g => g.calls.some(c => c.op === "exponentialRampToValueAtTime"));
      assert.ok(output);
      const scheduled = [...output.calls];
      proc.updateParam("thresholdDb", -20, 1);
      const updates = gains.flatMap(g => g.calls).filter(c => c.time === 1 && c.op !== "cancelScheduledValues");
      assert.equal(updates.length, 1);
      assert.equal(updates[0].op, isOffline ? "setValueAtTime" : "setTargetAtTime");
      proc.setBypass(true, 2);
      assert.deepEqual(output.calls, scheduled);
      proc.dispose();
    });
  }
});
