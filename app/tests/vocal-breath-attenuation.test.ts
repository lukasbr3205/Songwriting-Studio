import test from "node:test";
import assert from "node:assert/strict";

import { analyzeVocalPitchTrace } from "../src/audio/vocalPitchEngine.ts";
import { applyBreathAttenuationOffline } from "../src/audio/vocalEffectsEngine.ts";

function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return (s / 0xffffffff) * 2 - 1;
  };
}

function normalizeRms(buf: Float32Array, targetRms: number): Float32Array {
  let sumSq = 0;
  for (let i = 0; i < buf.length; i++) sumSq += buf[i] * buf[i];
  const rms = Math.sqrt(sumSq / Math.max(1, buf.length));
  if (rms <= 1e-12) return buf;
  const scale = targetRms / rms;
  for (let i = 0; i < buf.length; i++) buf[i] *= scale;
  return buf;
}

function applyOnePoleLp(buf: Float32Array, sr: number, cutoffHz: number): void {
  const a = 1 - Math.exp((-2 * Math.PI * cutoffHz) / sr);
  let y = 0;
  for (let i = 0; i < buf.length; i++) {
    y += (buf[i] - y) * a;
    buf[i] = y;
  }
}

function applyOnePoleHp(buf: Float32Array, sr: number, cutoffHz: number): void {
  const r = Math.exp((-2 * Math.PI * cutoffHz) / sr);
  let y = 0;
  let prevX = 0;
  for (let i = 0; i < buf.length; i++) {
    const x = buf[i];
    y = r * (y + x - prevX);
    prevX = x;
    buf[i] = y;
  }
}

function makeWhiteNoise(sr: number, sec: number, targetRms = 0.025, seed = 101): Float32Array {
  const n = Math.round(sr * sec);
  const out = new Float32Array(n);
  const rand = makeRng(seed);
  for (let i = 0; i < n; i++) out[i] = rand();
  return normalizeRms(out, targetRms);
}

function makeLowpassNoise(
  sr: number,
  sec: number,
  cutoffHz: number,
  stages = 3,
  targetRms = 0.025,
  seed = 202,
): Float32Array {
  const out = makeWhiteNoise(sr, sec, 1, seed);
  for (let k = 0; k < stages; k++) applyOnePoleLp(out, sr, cutoffHz);
  return normalizeRms(out, targetRms);
}

function makeHighpassNoise(
  sr: number,
  sec: number,
  cutoffHz: number,
  stages = 3,
  targetRms = 0.025,
  seed = 303,
): Float32Array {
  const out = makeWhiteNoise(sr, sec, 1, seed);
  for (let k = 0; k < stages; k++) applyOnePoleHp(out, sr, cutoffHz);
  return normalizeRms(out, targetRms);
}

function makeBandpassNoise(
  sr: number,
  sec: number,
  loHz: number,
  hiHz: number,
  stages = 3,
  targetRms = 0.025,
  seed = 404,
): Float32Array {
  const out = makeWhiteNoise(sr, sec, 1, seed);
  for (let k = 0; k < stages; k++) applyOnePoleHp(out, sr, loHz);
  for (let k = 0; k < stages; k++) applyOnePoleLp(out, sr, hiHz);
  return normalizeRms(out, targetRms);
}

function makePinkNoise(sr: number, sec: number, targetRms = 0.025, seed = 505): Float32Array {
  const n = Math.round(sr * sec);
  const out = new Float32Array(n);
  const rand = makeRng(seed);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;
  for (let i = 0; i < n; i++) {
    const w = rand();
    b0 = 0.99886 * b0 + w * 0.0555179;
    b1 = 0.99332 * b1 + w * 0.0750759;
    b2 = 0.96900 * b2 + w * 0.153852;
    b3 = 0.86650 * b3 + w * 0.3104856;
    b4 = 0.55000 * b4 + w * 0.5329522;
    b5 = -0.7616 * b5 - w * 0.016898;
    out[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362;
    b6 = w * 0.115926;
  }
  return normalizeRms(out, targetRms);
}

function makeVoicedVowel(sr: number, sec: number, f0Hz = 220, amp = 0.25): Float32Array {
  const n = Math.round(sr * sec);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    out[i] =
      amp *
      (0.65 * Math.sin(2 * Math.PI * f0Hz * t) +
        0.25 * Math.sin(2 * Math.PI * f0Hz * 2 * t) +
        0.1 * Math.sin(2 * Math.PI * f0Hz * 3 * t));
  }
  return out;
}

function concatBuffers(...parts: Float32Array[]): Float32Array {
  const total = parts.reduce((acc, p) => acc + p.length, 0);
  const out = new Float32Array(total);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}

function rmsDb(buf: Float32Array, start: number, end: number): number {
  let sumSq = 0;
  const lo = Math.max(0, start);
  const hi = Math.min(buf.length, end);
  const count = hi - lo;
  if (count <= 0) return -120;
  for (let i = lo; i < hi; i++) sumSq += buf[i] * buf[i];
  const rms = Math.sqrt(sumSq / count);
  return rms > 1e-9 ? 20 * Math.log10(rms) : -120;
}

function allFinite(buf: Float32Array): boolean {
  for (let i = 0; i < buf.length; i++) {
    if (!Number.isFinite(buf[i])) return false;
  }
  return true;
}

function attenuationDbInRange(
  dry: Float32Array,
  wet: Float32Array,
  start: number,
  end: number,
): number {
  return rmsDb(dry, start, end) - rmsDb(wet, start, end);
}

test("breath attenuation reduces shaped breath noises and broadband noise while preserving duration and finiteness", () => {
  const sr = 44100;
  const cases: Array<{ name: string; signal: Float32Array; minDropDb: number }> = [
    { name: "lowpass 1.8 kHz breath", signal: makeLowpassNoise(sr, 0.35, 1800, 3, 0.025, 11), minDropDb: 7 },
    { name: "bandpass 300-2500 Hz breath", signal: makeBandpassNoise(sr, 0.35, 300, 2500, 2, 0.025, 22), minDropDb: 7 },
    { name: "pink noise breath", signal: makePinkNoise(sr, 0.35, 0.025, 33), minDropDb: 7 },
    { name: "broadband white noise", signal: makeWhiteNoise(sr, 0.35, 0.025, 44), minDropDb: 5 },
  ];

  for (const c of cases) {
    const trace = analyzeVocalPitchTrace(c.signal, sr, { targetMode: "chromatic" });
    const out = applyBreathAttenuationOffline(c.signal, sr, trace, 12);
    assert.equal(out.length, c.signal.length, `${c.name}: duration must remain exact`);
    assert.ok(allFinite(out), `${c.name}: output must remain finite`);
    const dropDb = attenuationDbInRange(
      c.signal,
      out,
      Math.round(sr * 0.08),
      Math.round(sr * 0.32),
    );
    assert.ok(dropDb >= c.minDropDb, `${c.name}: expected >= ${c.minDropDb} dB drop, got ${dropDb.toFixed(2)} dB`);
  }
});

test("breath attenuation keeps sibilants and fricatives audible", () => {
  const sr = 44100;
  const voiced = makeVoicedVowel(sr, 0.2, 220, 0.22);
  const cases: Array<{ name: string; noise: Float32Array }> = [
    { name: "/s/ 4.5-9 kHz", noise: makeBandpassNoise(sr, 0.28, 4500, 9000, 3, 0.028, 101) },
    { name: "/sh/ 2.5-5.5 kHz", noise: makeBandpassNoise(sr, 0.28, 2500, 5500, 3, 0.028, 102) },
    { name: "/f/ highpass 2.5 kHz", noise: makeHighpassNoise(sr, 0.28, 2500, 3, 0.028, 103) },
    { name: "/th/ 2.5-10 kHz", noise: makeBandpassNoise(sr, 0.28, 2500, 10000, 3, 0.028, 104) },
  ];

  // Voiced /z/: 200 Hz fundamental mixed with 5-9 kHz sibilance
  const zHum = makeVoicedVowel(sr, 0.28, 200, 0.025);
  const zSib = makeBandpassNoise(sr, 0.28, 5000, 9000, 3, 0.025, 105);
  const zMix = new Float32Array(zHum.length);
  for (let i = 0; i < zMix.length; i++) zMix[i] = zHum[i] + zSib[i];
  cases.push({ name: "/z/ voiced sibilant", noise: zMix });

  for (const c of cases) {
    const phrase = concatBuffers(c.noise, voiced);
    const trace = analyzeVocalPitchTrace(phrase, sr, { targetMode: "chromatic" });
    const out = applyBreathAttenuationOffline(phrase, sr, trace, 12);
    assert.equal(out.length, phrase.length);
    assert.ok(allFinite(out));
    const dropDb = attenuationDbInRange(
      phrase,
      out,
      Math.round(sr * 0.04),
      Math.round(sr * 0.24),
    );
    assert.ok(dropDb < 1.5, `${c.name}: expected < 1.5 dB attenuation, got ${dropDb.toFixed(2)} dB`);
  }
});

test("breath attenuation preserves quiet gaps, voiced material, and smooth transitions in mixed phrases", () => {
  for (const sr of [44100, 48000]) {
    const silence = new Float32Array(Math.round(sr * 0.15));
    const breath1 = makeBandpassNoise(sr, 0.25, 300, 2200, 2, 0.025, 701);
    const sib = makeBandpassNoise(sr, 0.18, 4800, 9200, 3, 0.028, 702);
    const vowel = makeVoicedVowel(sr, 0.3, 261.63, 0.28);
    const fric = makeHighpassNoise(sr, 0.18, 2600, 3, 0.026, 703);
    const breath2 = makeLowpassNoise(sr, 0.25, 1900, 3, 0.025, 704);
    const roomTone = makeWhiteNoise(sr, 0.2, Math.pow(10, -68 / 20), 705);
    const tailVowel = makeVoicedVowel(sr, 0.2, 329.63, 0.25);

    const parts = [silence, breath1, sib, vowel, fric, breath2, roomTone, tailVowel];
    const spans: number[] = [];
    let cursor = 0;
    for (const p of parts) {
      spans.push(cursor);
      cursor += p.length;
    }
    const phrase = concatBuffers(...parts);
    const original = phrase.slice();
    const trace = analyzeVocalPitchTrace(phrase, sr, { targetMode: "chromatic" });
    const out = applyBreathAttenuationOffline(phrase, sr, trace, 12);

    assert.deepEqual(phrase, original, "Input buffer must not be mutated");
    assert.equal(out.length, phrase.length, `Exact duration required at ${sr} Hz`);
    assert.ok(allFinite(out), `Output must be finite at ${sr} Hz`);

    const pad = Math.round(sr * 0.03);
    const padLate = Math.round(sr * 0.08);
    const at = (idx: number, offsetStart: number, offsetEnd = pad) => [
      spans[idx] + offsetStart,
      spans[idx] + parts[idx].length - offsetEnd,
    ] as const;

    // Digital silence remains exact silence
    for (let i = 0; i < silence.length; i++) assert.equal(out[i], 0);

    // Breaths attenuated measurably
    const [b1a, b1b] = at(1, padLate);
    const [b2a, b2b] = at(5, padLate);
    assert.ok(attenuationDbInRange(phrase, out, b1a, b1b) >= 6, `breath1 at ${sr} Hz`);
    assert.ok(attenuationDbInRange(phrase, out, b2a, b2b) >= 6, `breath2 at ${sr} Hz`);

    // Sibilant and fricative stay audible right next to breaths
    const [sa, sb] = at(2, pad);
    const [fa, fb] = at(4, pad);
    assert.ok(attenuationDbInRange(phrase, out, sa, sb) < 1.5, `/s/ after breath at ${sr} Hz`);
    assert.ok(attenuationDbInRange(phrase, out, fa, fb) < 1.5, `/f/ after vowel at ${sr} Hz`);

    // Voiced vowels remain untouched
    const [v1a, v1b] = at(3, pad);
    const [v2a, v2b] = at(7, pad);
    assert.ok(Math.abs(attenuationDbInRange(phrase, out, v1a, v1b)) < 0.25, `vowel1 at ${sr} Hz`);
    assert.ok(Math.abs(attenuationDbInRange(phrase, out, v2a, v2b)) < 0.25, `vowel2 at ${sr} Hz`);

    // Quiet room-tone gap after breath does not jump upward above dry level
    const [ga, gb] = at(6, pad);
    assert.ok(rmsDb(out, ga, gb) <= rmsDb(phrase, ga, gb) + 0.25, `room tone at ${sr} Hz`);
  }
});

test("overlapping breath plus sibilant protects the sibilant band", () => {
  for (const sr of [44100, 48000]) {
    const breath = makeBandpassNoise(sr, 0.3, 300, 1800, 2, 0.025, 801);
    const sib = makeBandpassNoise(sr, 0.3, 5000, 9000, 3, 0.025, 802);
    const mixed = new Float32Array(breath.length);
    for (let i = 0; i < mixed.length; i++) mixed[i] = breath[i] + sib[i];

    const trace = analyzeVocalPitchTrace(mixed, sr, { targetMode: "chromatic" });
    const out = applyBreathAttenuationOffline(mixed, sr, trace, 12);
    assert.equal(out.length, mixed.length);
    assert.ok(allFinite(out));

    const dropDb = attenuationDbInRange(
      mixed,
      out,
      Math.round(sr * 0.06),
      Math.round(sr * 0.25),
    );
    assert.ok(dropDb < 1.5, `Overlapping breath + /s/ should stay audible, got ${dropDb.toFixed(2)} dB drop`);
  }
});

test("breath attenuation handles bypass, short buffers, and non-finite inputs safely", () => {
  const sr = 44100;
  const breath = makeLowpassNoise(sr, 0.2, 1800, 3, 0.025, 901);
  const trace = analyzeVocalPitchTrace(breath, sr, { targetMode: "chromatic" });

  // Exact bypass at 0 dB
  const bypassed = applyBreathAttenuationOffline(breath, sr, trace, 0);
  assert.deepEqual(bypassed, breath);

  // Non-finite input samples are sanitized when attenuation is active
  const poisoned = breath.slice();
  poisoned[100] = Number.NaN;
  poisoned[2000] = Number.POSITIVE_INFINITY;
  poisoned[4000] = Number.NEGATIVE_INFINITY;
  const cleaned = applyBreathAttenuationOffline(poisoned, sr, trace, 12);
  assert.equal(cleaned.length, poisoned.length);
  assert.ok(allFinite(cleaned));

  // Very short buffer preserves exact length and finiteness
  const tiny = new Float32Array(32).fill(0.02);
  const tinyTrace = analyzeVocalPitchTrace(tiny, sr, { targetMode: "chromatic" });
  const tinyOut = applyBreathAttenuationOffline(tiny, sr, tinyTrace, 12);
  assert.equal(tinyOut.length, tiny.length);
  assert.ok(allFinite(tinyOut));
});
