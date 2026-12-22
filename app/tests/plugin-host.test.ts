import test from "node:test";
import assert from "node:assert/strict";
import {
  DeviceChainHost, GAIN_DEVICE_DEFINITION as gain, LEGACY_CHANNEL_STRIP_TYPE_ID,
  defaultPluginRegistry, PluginRegistry, type PluginInstance,
} from "../src/audio/plugin/index.ts";

function fakeContext() {
  const ctx = {
    currentTime: 0,
    sampleRate: 48000,
    createGain() {
      const outputs = new Set<unknown>();
      return {
        outputs,
        connect(n: unknown) { outputs.add(n); },
        disconnect(n?: unknown) { if (n) outputs.delete(n); else outputs.clear(); },
        gain: {
          value: 1, writes: 0,
          setValueAtTime(v: number) { this.value = v; this.writes++; },
          setTargetAtTime(v: number) { this.value = v; this.writes++; },
        },
      };
    },
  };
  return ctx as unknown as { createGain(): GainNode & { outputs: Set<unknown> } } & BaseAudioContext;
}

const makeGain = () => defaultPluginRegistry.createInstance(gain.typeId, { params: { gainDb: -6 } });

test("future, missing and legacy inserts stay inert through in-place state changes", () => {
  const ctx = fakeContext();
  const g = makeGain();
  const chain = new DeviceChainHost(ctx, ctx.createGain(), ctx.createGain(), { initial: [g] });
  const newer = { ...g, stateVersion: 9, params: { future: "abc", gainDb: 10 } };
  chain.syncInstances([newer]);
  const placeholder = chain.getProcessors()[0];
  assert.equal(placeholder.isPlaceholder, true);
  assert.equal(chain.setLiveParam(g.instanceId, "gainDb", 5), false);
  assert.deepEqual(placeholder.getState(), newer);
  const changed = { ...newer, params: { future: "def" } };
  chain.syncInstances([changed]);
  assert.deepEqual(chain.getProcessors()[0].getState(), changed);
  assert.throws(() => defaultPluginRegistry.createInstance(LEGACY_CHANNEL_STRIP_TYPE_ID), /metadata/);
  const legacy = { ...g, typeId: LEGACY_CHANNEL_STRIP_TYPE_ID, params: { drive: 20 } };
  chain.syncInstances([legacy]);
  assert.equal(chain.getProcessors()[0].isPlaceholder, true);
  assert.deepEqual(chain.getProcessors()[0].getState(), legacy);
  chain.syncInstances([g]);
  assert.equal(chain.getProcessors()[0].getState().params.gainDb, -6);
  chain.dispose();
});

test("unchanged devices leave automation alone and invalid live edits never reach DSP", () => {
  const ctx = fakeContext();
  const g = makeGain();
  const chain = new DeviceChainHost(ctx, ctx.createGain(), ctx.createGain(), { initial: [g] });
  const proc = chain.getProcessors()[0];
  const param = (proc.output as GainNode).gain as AudioParam & { writes: number };
  const writes = param.writes;
  chain.syncInstances([structuredClone(g)]);
  assert.equal(chain.setLiveParam(g.instanceId, "wrong", 1), false);
  assert.equal(chain.setLiveParam(g.instanceId, "gainDb", 99), false);
  assert.equal(chain.setLiveParam(g.instanceId, "gainDb", NaN), false);
  assert.equal(chain.setLiveParam(g.instanceId, "gainDb", 0, Infinity), false);
  assert.equal(param.writes, writes);
  chain.syncInstances([{ ...g, params: {} }]);
  assert.equal(param.value, 1);
  assert.equal(chain.getRebuildCount(), 0);
  chain.dispose();
});

test("failed and duplicate replacements preserve old wiring and successful retry leaves one path", () => {
  const ctx = fakeContext(), input = ctx.createGain(), output = ctx.createGain();
  const registry = new PluginRegistry();
  registry.register(gain);
  const g = makeGain();
  const chain = new DeviceChainHost(ctx, input, output, { registry, initial: [g] });
  const old = chain.getProcessors()[0];
  registry.register({ ...gain, typeId: "test.failing.plugin", createProcessor() { throw Error("factory failure"); } });
  const bad: PluginInstance = { ...g, instanceId: "bad", typeId: "test.failing.plugin" };
  assert.throws(() => chain.syncInstances([g, bad]), /factory failure/);
  assert.throws(() => chain.syncInstances([g, g]), /Duplicate/);
  assert.equal(input.outputs.size, 1);
  assert.ok(input.outputs.has(old.input));
  chain.syncInstances([makeGain()]);
  assert.equal(input.outputs.size, 1);
  assert.ok(!input.outputs.has(old.input));
  chain.syncInstances([]);
  assert.deepEqual([...input.outputs], [output]);
  chain.dispose();
  assert.equal(input.outputs.size, 0);
});

test("live monitoring safety and version migration are enforced on processor creation", () => {
  const ctx = fakeContext(), registry = new PluginRegistry();
  registry.register({ ...gain, version: 2, capabilities: { ...gain.capabilities, liveInputSafe: false },
    migrateState: (raw) => ({ gainDb: Number(raw.db) }) });
  const older = { ...makeGain(), params: { db: -9 } };
  const live = new DeviceChainHost(ctx, ctx.createGain(), ctx.createGain(),
    { registry, liveInput: true, initial: [older] });
  assert.equal(live.getProcessors()[0].isPlaceholder, true);
  const chain = new DeviceChainHost(ctx, ctx.createGain(), ctx.createGain(), { registry, initial: [older] });
  assert.equal(chain.getProcessors()[0].getState().params.gainDb, -9);
  chain.syncInstances([{ ...older, params: { db: -4 } }]);
  assert.equal(chain.getProcessors()[0].getState().params.gainDb, -4);
  live.dispose();
  chain.dispose();
});
