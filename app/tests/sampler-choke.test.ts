import test from "node:test";
import assert from "node:assert/strict";

import {
  createEmptySamplerPatch,
  renderSamplerVoice,
  type SamplerPatch,
  type SamplerVoiceHandle,
  type SamplerZone,
} from "../src/audio/samplerEngine.ts";

interface FakeParam {
  value: number;
  cancelAndHoldCalls: number[];
  setValueAtTime: (value: number, time: number) => void;
  linearRampToValueAtTime: (value: number, time: number) => void;
  cancelScheduledValues: (time: number) => void;
  cancelAndHoldAtTime: (time: number) => void;
  setTargetAtTime: (target: number, time: number, tc: number) => void;
}

interface FakeSource {
  buffer: AudioBuffer | null;
  playbackRate: FakeParam;
  loop: boolean;
  loopStart: number;
  loopEnd: number;
  onended: (() => void) | null;
  stopCalls: number[];
  connect: (node: AudioNode) => AudioNode;
  disconnect: () => void;
  start: (when?: number) => void;
  stop: (when?: number) => void;
}

function makeFakeContext(sampleRate = 48000) {
  const sources: FakeSource[] = [];
  const gainParams: FakeParam[] = [];
  const makeParam = (initial = 0): FakeParam => {
    const param: FakeParam = {
      value: initial,
      cancelAndHoldCalls: [],
      setValueAtTime(v) { param.value = v; },
      linearRampToValueAtTime(v) { param.value = v; },
      cancelScheduledValues() {},
      cancelAndHoldAtTime(t) { param.cancelAndHoldCalls.push(t); },
      setTargetAtTime(v) { param.value = v; },
    };
    return param;
  };
  const ctx = {
    currentTime: 0,
    sampleRate,
    createBuffer(channels: number, length: number, sr: number) {
      const data = Array.from({ length: channels }, () => new Float32Array(length));
      return {
        sampleRate: sr,
        length,
        duration: length / sr,
        numberOfChannels: channels,
        getChannelData: (c: number) => data[c],
      };
    },
    createBufferSource() {
      const src: FakeSource = {
        buffer: null,
        playbackRate: makeParam(1),
        loop: false,
        loopStart: 0,
        loopEnd: 0,
        onended: null,
        stopCalls: [],
        connect: (node) => node,
        disconnect: () => {},
        start: () => {},
        stop: (when = 0) => { src.stopCalls.push(when); },
      };
      sources.push(src);
      return src;
    },
    createGain() {
      const gain = makeParam(1);
      gainParams.push(gain);
      return { gain, connect: (node: AudioNode) => node, disconnect: () => {} };
    },
    createStereoPanner() {
      return { pan: makeParam(0), connect: (node: AudioNode) => node, disconnect: () => {} };
    },
  };
  const dest = { connect: (node: AudioNode) => node, disconnect: () => {} };
  const makeBuffer = (durationSec = 1.5) => ctx.createBuffer(1, Math.floor(sampleRate * durationSec), sampleRate) as unknown as AudioBuffer;
  return {
    ctx: ctx as unknown as BaseAudioContext,
    dest: dest as unknown as AudioNode,
    sources,
    gainParams,
    makeBuffer,
    setTime(t: number) { ctx.currentTime = t; },
  };
}

function makeZone(id: string, assetId: string, velMin: number, velMax: number, chokeGroup: number): SamplerZone {
  return {
    id,
    assetId,
    enabled: true,
    lowKey: 36,
    highKey: 84,
    rootKey: 60,
    velMin,
    velMax,
    rrGroup: 0,
    startFrac: 0,
    endFrac: 1,
    loopEnabled: false,
    loopStartFrac: 0.2,
    loopEndFrac: 0.8,
    loopCrossfadeMs: 0,
    triggerMode: "note",
    reverse: false,
    tuneCents: 0,
    gainDb: 0,
    pan: 0,
    chokeGroup,
  };
}

function makeFadePatch(chokeA: number, chokeB: number): SamplerPatch {
  const patch = createEmptySamplerPatch("Choke Test");
  patch.velocityFade = 10;
  patch.ampEnv = { attack: 0.002, decay: 0.1, sustain: 0.8, release: 0.2 };
  patch.zones = [
    makeZone("z-soft", "soft", 1, 64, chokeA),
    makeZone("z-hard", "hard", 65, 127, chokeB),
  ];
  return patch;
}

test("velocity fade in same choke group does not self-choke and shares group lifetime", () => {
  const fake = makeFakeContext();
  const patch = makeFadePatch(1, 1);
  const buffers = new Map<string, AudioBuffer>([
    ["soft", fake.makeBuffer(1.5)],
    ["hard", fake.makeBuffer(1.5)],
  ]);
  const chokeRegistry = new Map<number, SamplerVoiceHandle[]>();
  let firstEnded = 0;

  const h1 = renderSamplerVoice(fake.ctx, fake.dest, patch, buffers, {
    pitch: 60,
    when: 0,
    durationSec: 1.0,
    velocity: 62 / 127,
    chokeRegistry,
    onEnded: () => { firstEnded++; },
  });

  assert.equal(fake.sources.length, 2);
  assert.equal(fake.gainParams[0].cancelAndHoldCalls.length, 0);
  assert.equal(fake.gainParams[1].cancelAndHoldCalls.length, 0);
  assert.deepEqual(chokeRegistry.get(1), [h1]);

  fake.setTime(0.3);
  const h2 = renderSamplerVoice(fake.ctx, fake.dest, patch, buffers, {
    pitch: 60,
    when: 0.3,
    durationSec: 1.0,
    velocity: 0.9,
    chokeRegistry,
  });

  assert.deepEqual(fake.gainParams[0].cancelAndHoldCalls, [0.3]);
  assert.deepEqual(fake.gainParams[1].cancelAndHoldCalls, [0.3]);
  assert.equal(fake.gainParams[2].cancelAndHoldCalls.length, 0);
  assert.deepEqual(chokeRegistry.get(1), [h2]);

  fake.sources[0].onended?.();
  assert.equal(firstEnded, 0);
  assert.deepEqual(chokeRegistry.get(1), [h2]);

  fake.sources[1].onended?.();
  assert.equal(firstEnded, 1);
  assert.deepEqual(chokeRegistry.get(1), [h2]);

  fake.sources[2].onended?.();
  assert.equal(chokeRegistry.has(1), false);
});

test("velocity fade across different choke groups preserves independent lifetimes", () => {
  const fake = makeFakeContext();
  const patch = makeFadePatch(1, 2);
  const buffers = new Map<string, AudioBuffer>([
    ["soft", fake.makeBuffer(1.5)],
    ["hard", fake.makeBuffer(1.5)],
  ]);
  const chokeRegistry = new Map<number, SamplerVoiceHandle[]>();
  let fadeEnded = 0;

  renderSamplerVoice(fake.ctx, fake.dest, patch, buffers, {
    pitch: 60,
    when: 0,
    durationSec: 1.0,
    velocity: 62 / 127,
    chokeRegistry,
    onEnded: () => { fadeEnded++; },
  });

  assert.equal(fake.sources.length, 2);
  assert.equal(fake.gainParams[0].cancelAndHoldCalls.length, 0);
  assert.equal(fake.gainParams[1].cancelAndHoldCalls.length, 0);
  assert.equal(chokeRegistry.get(1)?.length, 1);
  assert.equal(chokeRegistry.get(2)?.length, 1);

  const g1Patch = createEmptySamplerPatch("G1");
  g1Patch.zones = [makeZone("z-g1", "soft", 1, 127, 1)];
  const g2Patch = createEmptySamplerPatch("G2");
  g2Patch.zones = [makeZone("z-g2", "hard", 1, 127, 2)];

  fake.setTime(0.25);
  const newerG1 = renderSamplerVoice(fake.ctx, fake.dest, g1Patch, buffers, {
    pitch: 60,
    when: 0.25,
    durationSec: 1.0,
    velocity: 0.8,
    chokeRegistry,
  });

  assert.deepEqual(fake.gainParams[0].cancelAndHoldCalls, [0.25]);
  assert.equal(fake.gainParams[1].cancelAndHoldCalls.length, 0);
  assert.deepEqual(chokeRegistry.get(1), [newerG1]);
  assert.equal(chokeRegistry.get(2)?.length, 1);

  fake.sources[0].onended?.();
  assert.equal(fadeEnded, 0);
  assert.deepEqual(chokeRegistry.get(1), [newerG1]);

  fake.setTime(0.4);
  const newerG2 = renderSamplerVoice(fake.ctx, fake.dest, g2Patch, buffers, {
    pitch: 60,
    when: 0.4,
    durationSec: 1.0,
    velocity: 0.8,
    chokeRegistry,
  });

  assert.deepEqual(fake.gainParams[1].cancelAndHoldCalls, [0.4]);
  assert.equal(fake.gainParams[2].cancelAndHoldCalls.length, 0);
  assert.deepEqual(chokeRegistry.get(2), [newerG2]);

  fake.sources[1].onended?.();
  assert.equal(fadeEnded, 1);
  assert.deepEqual(chokeRegistry.get(1), [newerG1]);
  assert.deepEqual(chokeRegistry.get(2), [newerG2]);

  fake.sources[2].onended?.();
  fake.sources[3].onended?.();
  assert.equal(chokeRegistry.has(1), false);
  assert.equal(chokeRegistry.has(2), false);
});

test("velocity fade with one unchoked layer only chokes the grouped layer", () => {
  const fake = makeFakeContext();
  const patch = makeFadePatch(1, 0);
  const buffers = new Map<string, AudioBuffer>([
    ["soft", fake.makeBuffer(1.5)],
    ["hard", fake.makeBuffer(1.5)],
  ]);
  const chokeRegistry = new Map<number, SamplerVoiceHandle[]>();

  renderSamplerVoice(fake.ctx, fake.dest, patch, buffers, {
    pitch: 60,
    when: 0,
    durationSec: 1.0,
    velocity: 62 / 127,
    chokeRegistry,
  });

  assert.equal(chokeRegistry.get(1)?.length, 1);
  assert.equal(chokeRegistry.has(0), false);

  const g1Patch = createEmptySamplerPatch("G1");
  g1Patch.zones = [makeZone("z-g1", "soft", 1, 127, 1)];
  fake.setTime(0.2);
  renderSamplerVoice(fake.ctx, fake.dest, g1Patch, buffers, {
    pitch: 60,
    when: 0.2,
    durationSec: 1.0,
    velocity: 0.8,
    chokeRegistry,
  });

  assert.deepEqual(fake.gainParams[0].cancelAndHoldCalls, [0.2]);
  assert.equal(fake.gainParams[1].cancelAndHoldCalls.length, 0);
});

test("ending an older single voice removes only itself and preserves newer entries", () => {
  const fake = makeFakeContext();
  const patch = createEmptySamplerPatch("Single");
  patch.zones = [makeZone("z1", "buf", 1, 127, 3)];
  const buffers = new Map<string, AudioBuffer>([["buf", fake.makeBuffer(1.5)]]);
  const chokeRegistry = new Map<number, SamplerVoiceHandle[]>();

  const h1 = renderSamplerVoice(fake.ctx, fake.dest, patch, buffers, {
    pitch: 60,
    when: 0,
    durationSec: 1.0,
    velocity: 0.8,
    chokeRegistry,
  });
  const h2 = renderSamplerVoice(fake.ctx, fake.dest, patch, buffers, {
    pitch: 60,
    when: 0.3,
    durationSec: 1.0,
    velocity: 0.8,
    chokeRegistry,
  });

  assert.deepEqual(fake.gainParams[0].cancelAndHoldCalls, [0.3]);
  // Simulate a registry list still holding both older and newer handles.
  chokeRegistry.set(3, [h1, h2]);

  fake.sources[0].onended?.();
  assert.deepEqual(chokeRegistry.get(3), [h2]);

  fake.sources[1].onended?.();
  assert.equal(chokeRegistry.has(3), false);
});
