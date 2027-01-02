import assert from "node:assert/strict";
import test from "node:test";
import {
  MAX_IR_SECONDS,
  prepareIrData,
  resampleChannel,
  resolveCabinetIrBuffer,
  type DecodedIrData,
} from "../src/audio/cabinetIr.ts";

function makeAudioBuffer(channels: Float32Array[], sampleRate: number): AudioBuffer {
  const length = channels[0].length;
  return {
    numberOfChannels: channels.length,
    length,
    sampleRate,
    duration: length / sampleRate,
    getChannelData: (i: number) => channels[i],
  } as AudioBuffer;
}

function makeContext(sampleRate: number) {
  let createBufferCalls = 0;
  const ctx = {
    sampleRate,
    createBuffer(numberOfChannels: number, length: number, sr: number) {
      createBufferCalls += 1;
      const data = Array.from({ length: numberOfChannels }, () => new Float32Array(length));
      return makeAudioBuffer(data, sr);
    },
  } as unknown as BaseAudioContext;
  return { ctx, getCreateBufferCalls: () => createBufferCalls };
}

function toneAmp(samples: Float32Array, start: number, len: number, freq: number, sampleRate: number): number {
  let re = 0;
  let im = 0;
  const w = (2 * Math.PI * freq) / sampleRate;
  for (let n = 0; n < len; n++) {
    const v = samples[start + n];
    const angle = w * n;
    re += v * Math.cos(angle);
    im += v * Math.sin(angle);
  }
  return (2 / len) * Math.hypot(re, im);
}

function peakIndex(samples: Float32Array): number {
  let best = 0;
  let bestAbs = Math.abs(samples[0]);
  for (let i = 1; i < samples.length; i++) {
    const a = Math.abs(samples[i]);
    if (a > bestAbs) {
      bestAbs = a;
      best = i;
    }
  }
  return best;
}

function makeDecoded(channels: Float32Array[], sampleRate: number): DecodedIrData {
  const frames = channels[0].length;
  return {
    sampleRate,
    channels,
    bitDepth: 32,
    format: "float32",
    originalFrames: frames,
    trimmedLeadingFrames: 0,
    durationSec: frames / sampleRate,
  };
}

test("96k to 48k and 44.1k downsampling attenuates 30k folding while keeping 1.5k passband", () => {
  const fromRate = 96000;
  const frames = 9600;
  const src = new Float32Array(frames);
  for (let i = 0; i < frames; i++) {
    const t = i / fromRate;
    src[i] = 0.5 * Math.sin(2 * Math.PI * 1500 * t) + 0.5 * Math.sin(2 * Math.PI * 30000 * t);
  }

  for (const [toRate, winLen, aliasHz] of [
    [48000, 1920, 18000],
    [44100, 1470, 14100],
  ] as const) {
    const out = resampleChannel(src, fromRate, toRate);
    assert.equal(out.length, Math.round((frames * toRate) / fromRate));
    const pass = toneAmp(out, 200, winLen, 1500, toRate);
    const alias = toneAmp(out, 200, winLen, aliasHz, toRate);
    assert.ok(pass > 0.49 && pass < 0.51, `expected passband ~0.5 at ${toRate}, got ${pass}`);
    assert.ok(alias < 0.001, `expected 30k alias < -54 dB at ${toRate} (${aliasHz} Hz), got ${alias}`);
  }
});

test("downsampling preserves onset alignment for trimmed and interior impulses", () => {
  const fromRate = 96000;
  const lead = 200;
  const raw = new Float32Array(1200);
  raw[lead] = 0.85;

  for (const toRate of [48000, 44100]) {
    const prepared = prepareIrData(makeDecoded([raw], fromRate), {
      targetSampleRate: toRate,
      alignStart: true,
      normalize: false,
    });
    assert.equal(prepared.trimmedLeadingFrames, lead);
    assert.equal(peakIndex(prepared.channels[0]), 0);

    const interior = resampleChannel(raw, fromRate, toRate);
    const expected = Math.round((lead * toRate) / fromRate);
    assert.ok(Math.abs(peakIndex(interior) - expected) <= 1);
  }

  const zeroOnset = new Float32Array(1024);
  zeroOnset[0] = 0.9;
  assert.equal(peakIndex(resampleChannel(zeroOnset, 96000, 48000)), 0);
  assert.equal(peakIndex(resampleChannel(zeroOnset, 96000, 44100)), 0);
});

test("DC gain stays flat in the interior and short IRs match explicit zero padding", () => {
  for (const toRate of [48000, 44100, 44101]) {
    const dc = resampleChannel(new Float32Array(960).fill(0.37), 96000, toRate);
    for (const v of dc.subarray(32, -32)) assert.ok(Math.abs(v - 0.37) < 1e-5);
    const short = new Float32Array(16).fill(-0.25);
    const padded = new Float32Array(128);
    padded.set(short);
    const out = resampleChannel(short, 96000, toRate);
    assert.deepEqual(out, resampleChannel(padded, 96000, toRate).slice(0, out.length));
  }
});

test("downsampling preserves stereo separation, inter-channel offset, and balance", () => {
  const fromRate = 96000;
  const left = new Float32Array(2048);
  const right = new Float32Array(2048);
  left[200] = 0.8;
  right[260] = 0.4;

  for (const toRate of [48000, 44100]) {
    const { ctx } = makeContext(toRate);
    const srcBuf = makeAudioBuffer([left, right], fromRate);
    const resolved = resolveCabinetIrBuffer(ctx, "stereo", false, new Map([["stereo", srcBuf]]));
    assert.ok(resolved);
    assert.equal(resolved.numberOfChannels, 2);
    const outL = resolved.getChannelData(0);
    const outR = resolved.getChannelData(1);
    const peakL = peakIndex(outL);
    const peakR = peakIndex(outR);
    const expectedGap = Math.round((60 * toRate) / fromRate);
    assert.ok(Math.abs(peakR - peakL - expectedGap) <= 1);
    // Fractional sample offsets change the highest sample, even when the
    // integrated energy and low-frequency transfer are unchanged.
    const norm = (ch: Float32Array) => Math.sqrt(ch.reduce((a, x) => a + x * x, 0));
    const sum = (ch: Float32Array) => ch.reduce((a, x) => a + x, 0);
    assert.ok(Math.abs(norm(outL) / norm(outR) - 2) < 0.002);
    assert.ok(Math.abs(sum(outL) / sum(outR) - 2) < 0.002);
    assert.equal(outL[peakR], 0);
    assert.equal(outR[peakL], 0);
    const trimmed = prepareIrData(makeDecoded([left, right], fromRate), { targetSampleRate: toRate });
    const [l, r] = trimmed.channels;
    assert.equal(peakIndex(l), 0);
    assert.ok(Math.abs(peakIndex(r) - expectedGap) <= 1);
    assert.ok(Math.abs(20 * Math.log10(norm(l) / norm(r) / 2)) < 0.5);
  }
});

test("stereo phase and trim do not create a channel-dependent gain", () => {
  for (const offset of [0, 1, 17, 200, 260]) {
    const l = new Float32Array(960);
    l[offset] = 0.8;
    const r = l.map(v => v / 2);
    const [left, right] = prepareIrData(makeDecoded([l, r], 96000), {
      targetSampleRate: 44100, alignStart: false, normalize: false,
    }).channels;
    assert.deepEqual(left, right.map(v => v * 2));
  }
  // At 96 -> 44.1 kHz, exactly 320 input frames equal 147 output frames.
  const padded = new Float32Array(1280);
  padded[320] = 1;
  const full = resampleChannel(padded, 96000, 44100);
  const start = resampleChannel(padded.subarray(320), 96000, 44100);
  assert.deepEqual(start, full.subarray(147));
});

test("same-rate cabinet IR avoids conversion and buffer allocation overhead", () => {
  const ch = new Float32Array(256);
  ch[0] = 0.75;
  ch[1] = -0.2;
  const { ctx, getCreateBufferCalls } = makeContext(48000);
  const srcBuf = makeAudioBuffer([ch], 48000);
  const resolved = resolveCabinetIrBuffer(ctx, "same", true, new Map([["same", srcBuf]]));
  assert.equal(resolved, srcBuf);
  assert.equal(getCreateBufferCalls(), 0);

  const prepared = prepareIrData(makeDecoded([ch], 48000), {
    targetSampleRate: 48000,
    alignStart: false,
    normalize: false,
  });
  assert.deepEqual(prepared.channels[0], ch);
});

test("downsampling respects IR duration, sample-rate, and finite-value limits", () => {
  const overLong = new Float32Array(120000).fill(0.1);
  assert.equal(resampleChannel(overLong, 96000, 48000).length, Math.floor(MAX_IR_SECONDS * 48000));
  assert.equal(resampleChannel(overLong, 96000, 44100).length, Math.floor(MAX_IR_SECONDS * 44100));

  const extremeDc = new Float32Array(19200).fill(0.5);
  const extremeOut = resampleChannel(extremeDc, 192000, 8000);
  assert.equal(extremeOut.length, 800);
  assert.ok(Math.abs(extremeOut[400] - 0.5) < 1e-5);

  const valid = new Float32Array(1024);
  valid[0] = 0.5;
  const badCtx = makeContext(4000).ctx;
  assert.equal(resolveCabinetIrBuffer(badCtx, "x", false, new Map([["x", makeAudioBuffer([valid], 96000)]])), undefined);

  const ctx48 = makeContext(48000).ctx;
  assert.equal(resolveCabinetIrBuffer(ctx48, "x", false, new Map([["x", makeAudioBuffer([valid], 384000)]])), undefined);

  const withNan = new Float32Array(1024);
  withNan[0] = 0.5;
  withNan[50] = NaN;
  assert.equal(resolveCabinetIrBuffer(ctx48, "x", false, new Map([["x", makeAudioBuffer([withNan], 96000)]])), undefined);

  const tooLongBuf = makeAudioBuffer([new Float32Array(96000 + 500).fill(0.1)], 96000);
  assert.equal(resolveCabinetIrBuffer(ctx48, "x", false, new Map([["x", tooLongBuf]])), undefined);
});
