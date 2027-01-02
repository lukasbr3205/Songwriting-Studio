import assert from "node:assert/strict";
import test from "node:test";
import {
  createTunerMuteTap,
  detectPitch,
  tunerAnalyserFftSize,
} from "../src/audio/tuner.ts";

const STANDARD_RATES = [44100, 48000, 88200, 96000, 176400, 192000, 384000] as const;

function makeTone(freq: number, sampleRate: number, length: number, harmonics = 1): Float32Array {
  const buf = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    let v = 0;
    for (let h = 1; h <= harmonics; h++) {
      v += (1 / h) * Math.sin((2 * Math.PI * freq * h * i) / sampleRate);
    }
    buf[i] = 0.45 * v;
  }
  return buf;
}

function makeFakeContext(sampleRate: number) {
  const analyser = { fftSize: 0, connect() {}, disconnect() {} };
  const gain = {
    value: 1,
    cancelScheduledValues() {},
    setTargetAtTime(v: number) { this.value = v; },
    setValueAtTime(v: number) { this.value = v; },
  };
  const muteGain = { gain, connect() {}, disconnect() {} };
  const input = { connect() {}, disconnect() {} };
  const output = { connect() {}, disconnect() {} };
  const ctx = {
    sampleRate,
    currentTime: 0,
    createAnalyser: () => analyser,
    createGain: () => muteGain,
  };
  return {
    ctx: ctx as unknown as BaseAudioContext,
    input: input as unknown as AudioNode,
    output: output as unknown as AudioNode,
    analyser,
    muteGain,
  };
}

test("tunerAnalyserFftSize scales cleanly across rates without bloating latency", () => {
  const expectedBass = [4096, 4096, 8192, 8192, 16384, 16384, 32768];
  const expectedGuitar = [2048, 2048, 4096, 4096, 8192, 8192, 16384];

  STANDARD_RATES.forEach((rate, idx) => {
    const bassSize = tunerAnalyserFftSize(rate, 30);
    assert.equal(bassSize, expectedBass[idx], `bass fftSize mismatch at ${rate} Hz`);
    const bassMs = (bassSize / rate) * 1000;
    assert.ok(bassMs <= 100, `excessive bass window ${bassMs.toFixed(1)} ms at ${rate} Hz`);

    const guitarSize = tunerAnalyserFftSize(rate, 60);
    assert.equal(guitarSize, expectedGuitar[idx], `60 Hz fftSize mismatch at ${rate} Hz`);
    const guitarMs = (guitarSize / rate) * 1000;
    assert.ok(guitarMs <= 50, `excessive 60 Hz window ${guitarMs.toFixed(1)} ms at ${rate} Hz`);
  });

  // Respects Web Audio AnalyserNode bounds [32, 32768] and handles invalid input.
  assert.equal(tunerAnalyserFftSize(48000, 20000), 32);
  assert.equal(tunerAnalyserFftSize(768000, 30), 32768);
  assert.equal(tunerAnalyserFftSize(Number.NaN), 2048);
  assert.equal(tunerAnalyserFftSize(0, 60), 2048);
});

test("createTunerMuteTap sizes analyser for sampleRate and minHz option", () => {
  for (const rate of [44100, 48000, 96000, 192000, 384000]) {
    const fake = makeFakeContext(rate);
    const tap = createTunerMuteTap(fake.ctx, fake.input, fake.output);
    assert.equal(fake.analyser.fftSize, tunerAnalyserFftSize(rate));
    assert.equal(tap.isMuted(), false);
    tap.setMuted(true);
    assert.equal(tap.isMuted(), true);
    assert.equal(fake.muteGain.gain.value, 0);
    tap.dispose();
    tap.setMuted(false);
    assert.equal(tap.isMuted(), true);
  }

  const fakeBass = makeFakeContext(96000);
  createTunerMuteTap(fakeBass.ctx, fakeBass.input, fakeBass.output, { minHz: 30 });
  assert.equal(fakeBass.analyser.fftSize, 8192);
});

test("detectPitch tracks bass B0/E1, guitar E2, 60 Hz and 1200 Hz across 44.1–384 kHz", () => {
  for (const rate of STANDARD_RATES) {
    const bassLen = tunerAnalyserFftSize(rate, 30);

    // 5-string bass B0 (~30.87 Hz) and 4-string bass E1 (~41.20 Hz)
    for (const [hz, expectedNote, expectedOctave] of [
      [30.8677, "B", 0],
      [41.2034, "E", 1],
    ] as const) {
      const reading = detectPitch(makeTone(hz, rate, bassLen), rate, { minHz: 30 });
      assert.ok(reading, `expected reading for ${hz} Hz at ${rate} Hz`);
      assert.equal(reading.note, expectedNote);
      assert.equal(reading.octave, expectedOctave);
      assert.ok(Math.abs(reading.cents) < 2, `cents error ${reading.cents} for ${hz} Hz at ${rate} Hz`);
    }

    // Default 60–1200 Hz range with compact 60 Hz sizing
    const compactLen = tunerAnalyserFftSize(rate, 60);
    const low60 = detectPitch(makeTone(60, rate, compactLen), rate);
    assert.ok(low60, `expected reading for 60 Hz at ${rate} Hz (fftSize=${compactLen})`);
    assert.ok(Math.abs(low60.frequency - 60) < 0.3);

    const lowE2 = detectPitch(makeTone(82.4069, rate, compactLen, 3), rate);
    assert.ok(lowE2, `expected reading for harmonic E2 at ${rate} Hz`);
    assert.equal(lowE2.note, "E");
    assert.equal(lowE2.octave, 2);
    assert.equal(lowE2.closestString?.name, "E2");
    assert.ok(Math.abs(lowE2.cents) < 2);

    const high1200 = detectPitch(makeTone(1200, rate, compactLen), rate);
    assert.ok(high1200, `expected reading for 1200 Hz at ${rate} Hz`);
    assert.ok(Math.abs(high1200.frequency - 1200) < 2);
  }
});

test("detectPitch rejects ultrasonic alias tones after high-rate decimation", () => {
  // 47.56 kHz sits 440 Hz below the 48 kHz fold frequency at 96/192 kHz.
  for (const rate of [96000, 192000]) {
    const len = tunerAnalyserFftSize(rate);
    const reading = detectPitch(makeTone(47560, rate, len), rate);
    assert.equal(reading, null, `expected ultrasonic tone rejected at ${rate} Hz`);
  }
});

test("detectPitch remains accurate for minimal non-power-of-two high-rate buffers", () => {
  const rate = 192000;
  const minSamples = 2 * (Math.ceil(rate / 60) + 2);
  const reading = detectPitch(makeTone(60, rate, minSamples), rate);
  assert.ok(reading, "expected reading on minimal 60 Hz buffer at 192 kHz");
  assert.ok(Math.abs(reading.frequency - 60) < 0.5);
});
