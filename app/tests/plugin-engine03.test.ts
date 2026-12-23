import assert from "node:assert/strict";
import test from "node:test";
import {
  defaultPluginRegistry, DELAY_DEVICE_TYPE_ID, DRIVE_DEVICE_TYPE_ID, GAIN_DEVICE_TYPE_ID,
  parseTrimDb, DeviceChainHost,
} from "../src/audio/plugin/index.ts";

function parameter() {
  return {
    value: 0,
    events: [] as string[],
    setValueAtTime(n: number) { this.value = n; this.events.push("set"); },
    setTargetAtTime(n: number) { this.value = n; this.events.push("target"); },
    cancelAndHoldAtTime() { this.events.push("hold"); },
    cancelScheduledValues() { this.events.push("cancel"); },
    linearRampToValueAtTime(n: number) { this.value = n; this.events.push("linear"); },
    exponentialRampToValueAtTime(n: number) { this.value = n; this.events.push("exponential"); },
  };
}

function mounted(typeId: string) {
  interface StubNode {
    kind: string;
    outputs: StubNode[];
    connect(target: StubNode): void;
    disconnect(): void;
    gain: ReturnType<typeof parameter>;
    delayTime: ReturnType<typeof parameter>;
    frequency: ReturnType<typeof parameter>;
    Q: ReturnType<typeof parameter>;
  }
  function node(kind: string): StubNode {
    return {
      kind, outputs: [] as StubNode[],
      connect(target: StubNode) { this.outputs.push(target); },
      disconnect() { this.outputs.length = 0; },
      gain: parameter(), delayTime: parameter(), frequency: parameter(), Q: parameter(),
    };
  }
  const gains: StubNode[] = [];
  const ctx = {
    currentTime: 0, sampleRate: 48000,
    createGain() { const n = node("gain"); gains.push(n); return n; },
    createDelay: () => node("delay"),
    createBiquadFilter: () => node("filter"),
    createWaveShaper: () => node("shaper"),
  } as unknown as BaseAudioContext;
  const initial = defaultPluginRegistry.createInstance(typeId);
  const chain = new DeviceChainHost(ctx, ctx.createGain(), ctx.createGain(), { initial: [initial] });
  return { chain, id: initial.instanceId, gains };
}

const frames = [{ time: 0, value: -10, ramp: false }, { time: 1, value: 10, ramp: true }];

test("dB automation uses exponential amplitude ramps and survives unrelated knob changes", () => {
  assert.equal(parseTrimDb("+17.5 dB"), 17.5);
  for (const type of [GAIN_DEVICE_TYPE_ID, DELAY_DEVICE_TYPE_ID, DRIVE_DEVICE_TYPE_ID]) {
    const { chain, gains, id } = mounted(type);
    const control = type === GAIN_DEVICE_TYPE_ID ? "gainDb" : "outputDb";
    assert.equal(chain.scheduleAutomation(id, control, frames), true);
    const trim = gains.find(n => n.gain.events.includes("exponential"))!.gain;
    assert.deepEqual(trim.events.slice(-3), ["hold", "set", "exponential"]);
    if (type !== GAIN_DEVICE_TYPE_ID) assert.equal(chain.setLiveParam(id, "mix", 30), true);
    assert.equal(trim.events.at(-1), "exponential");
    assert.equal(chain.scheduleAutomation(id, control, [{ time: 0, value: NaN, ramp: false }]), false);
    chain.dispose();
  }
});

test("Studio Delay reaches 100% wet and stops recording bypassed audio into the echo", () => {
  const { chain, gains, id } = mounted(DELAY_DEVICE_TYPE_ID);
  const stage = gains.find(n => n.outputs.some(out => out.outputs.some(o => o.kind === "delay")) && n.outputs.length === 2)!;
  const feed = stage.outputs.find(n => n.outputs[0]?.kind === "delay")!;
  const dry = stage.outputs.find(n => n !== feed)!;
  assert.equal(chain.setLiveParam(id, "mix", 100), true);
  assert.equal(dry.gain.value, 0);
  assert.equal(feed.gain.value, 1);
  chain.getProcessors()[0]!.setBypass(true);
  assert.equal(feed.gain.value, 0);
  chain.getProcessors()[0]!.setBypass(false);
  assert.equal(feed.gain.value, 1);
  chain.dispose();
});
