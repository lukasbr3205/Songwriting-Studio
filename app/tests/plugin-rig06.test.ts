import test from "node:test";
import assert from "node:assert/strict";
import { generateSyntheticCabinetWav, parseWavIr, resolveCabinetIrBuffer } from "../src/audio/cabinetIr.ts";
import { defaultPluginRegistry, DELAY_DEVICE_TYPE_ID, DeviceChainHost, WAH_PEDAL_DEFINITION } from "../src/audio/plugin/index.ts";
import { TempoMap, MeterMap } from "../src/audio/tempo.ts";
import { computeLoopSpan, TransportLooper } from "../src/audio/looper.ts";
import { PPQ } from "../src/storage/project.ts";

const t = new TempoMap([{ tick: 0, bpm: 120 }]);
const m = new MeterMap([{ tick: 0, numerator: 4, denominator: 4 }, { tick: PPQ * 4, numerator: 3, denominator: 4 }]);

test("Two-bar loops include meter changes and sum overdubs before clipping", () => {
  const span = computeLoopSpan(t, m, 0, 2, 8000);
  assert.equal(span.loopLengthTicks, PPQ * 7);
  assert.equal(span.loopFrames, 28000);
  const loop = new TransportLooper({ sampleRate: 8000, bars: 2 });
  loop.setSource("track-bus");
  assert.ok(loop.startRecording(t, m, 0).ok);
  loop.captureBlock([new Float32Array(span.loopFrames).fill(0.75)]);
  for (const val of [0.75, -0.75]) {
    assert.ok(loop.startOverdub().ok);
    loop.captureBlock([new Float32Array(span.loopFrames).fill(val)]);
    loop.play();
  }
  assert.equal(loop.renderMixdown()[0][50], 0.75);
  assert.equal(loop.readPlaybackBlock(100).channels[0][50], 0.75);
});

test("Cabinet IR rejects partial WAV frames and matches the export context sample rate", () => {
  const bytes = generateSyntheticCabinetWav({ channels: 2 });
  assert.ok(parseWavIr(bytes).ok);
  const view = new DataView(bytes.buffer);
  view.setUint32(40, view.getUint32(40, true) - 1, true);
  assert.equal(parseWavIr(bytes).ok, false);
  function buffer(length: number, sampleRate: number) {
    const data = new Float32Array(length);
    return { length, sampleRate, duration: length / sampleRate, numberOfChannels: 1,
      getChannelData: () => data } as unknown as AudioBuffer;
  }
  const ir = buffer(441, 44100);
  ir.getChannelData(0)[0] = 1;
  const ctx = { sampleRate: 48000, createBuffer: (_: number, n: number, rate: number) => buffer(n, rate) } as BaseAudioContext;
  const rendered = resolveCabinetIrBuffer(ctx, "cab", false, new Map([["cab", ir]]));
  assert.equal(rendered?.sampleRate, 48000);
  assert.equal(rendered?.length, 480);
  assert.equal(rendered?.getChannelData(0)[0], 1);
});

function param() {
  return {
    value: 0, scheduled: false,
    setValueAtTime(v: number) { this.value = v; },
    cancelScheduledValues() { this.scheduled = false; },
    linearRampToValueAtTime(v: number) { this.value = v; this.scheduled = true; },
  };
}

function mount(typeId: string) {
  const delay = param();
  const gains: ReturnType<typeof param>[] = [];
  const node = () => {
    const gain = param();
    gains.push(gain);
    return { gain, Q: param(), frequency: param(), delayTime: delay, connect() {}, disconnect() {} };
  };
  const ctx = {
    sampleRate: 48000, currentTime: 0, createGain: node, createDelay: node, createBiquadFilter: node,
  } as unknown as BaseAudioContext;
  const inst = defaultPluginRegistry.createInstance(typeId);
  const chain = new DeviceChainHost(ctx, ctx.createGain(), ctx.createGain(), { initial: [inst], bpm: 120 });
  return { chain, inst, delay, gains };
}

test("Studio Delay sync, division and tempo edits reach an already mounted delay", () => {
  const { chain, inst, delay } = mount(DELAY_DEVICE_TYPE_ID);
  assert.equal(delay.value, 0.24);
  const updated = { ...inst, params: { ...inst.params, sync: true, division: "1/4" } };
  chain.syncInstances([updated], 120);
  assert.equal(delay.value, 0.5);
  chain.syncInstances([updated], 60);
  assert.equal(delay.value, 1);
  chain.syncInstances([inst], 60);
  assert.equal(delay.value, 0.24);
  chain.dispose();
});

test("Wah mix automation drives both paths and survives a resonance edit", () => {
  const { chain, inst, gains } = mount(WAH_PEDAL_DEFINITION.typeId);
  assert.ok(chain.scheduleAutomation(inst.instanceId, "mix", [
    { time: 0, value: 0, ramp: false }, { time: 1, value: 100, ramp: true },
  ]));
  assert.ok(chain.setLiveParam(inst.instanceId, "resonance", 4));
  assert.deepEqual(gains.filter(g => g.scheduled).map(g => g.value).sort(), [0, 1.6]);
  chain.dispose();
});
