import test from "node:test";
import assert from "node:assert/strict";

import {
  analyzeVocalPitchTrace,
  correctVocalPitchOffline,
  type PitchCorrectionParams,
} from "../src/audio/vocalPitchEngine.ts";

function makeSine(sr: number, sec: number, hz: number, amp = 0.42): Float32Array {
  const n = Math.round(sr * sec);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    out[i] = amp * Math.sin((2 * Math.PI * hz * i) / sr);
  }
  return out;
}

function makeDriftingVibrato(
  sr: number,
  sec: number,
  baseHz: number,
  startCents: number,
  endCents: number,
  rateHz = 5.0,
  depthCents = 32,
  amp = 0.42,
): Float32Array {
  const n = Math.round(sr * sec);
  const out = new Float32Array(n);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const frac = i / Math.max(1, n - 1);
    const t = i / sr;
    const drift = startCents + (endCents - startCents) * frac;
    const vib = depthCents * Math.sin(2 * Math.PI * rateHz * t);
    const f = baseHz * Math.pow(2, (drift + vib) / 1200);
    phase += (2 * Math.PI * f) / sr;
    out[i] = amp * Math.sin(phase);
  }
  return out;
}

function makeSlide(sr: number, sec: number, startHz: number, endHz: number, amp = 0.42): Float32Array {
  const n = Math.round(sr * sec);
  const out = new Float32Array(n);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const frac = i / Math.max(1, n - 1);
    const f = startHz * Math.pow(endHz / startHz, frac);
    phase += (2 * Math.PI * f) / sr;
    out[i] = amp * Math.sin(phase);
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

interface ContourStats {
  meanCents: number;
  amp5Hz: number;
  count: number;
}

/** Measures pitch contour independently from rising zero crossings. */
function measureContour(
  signal: Float32Array,
  sr: number,
  refHz: number,
  startSec: number,
  endSec: number,
): ContourStats {
  const iStart = Math.max(0, Math.round(startSec * sr));
  const iEnd = Math.min(signal.length - 1, Math.round(endSec * sr));
  const crossings: number[] = [];
  for (let i = iStart; i < iEnd; i++) {
    if (signal[i] <= 0 && signal[i + 1] > 0) {
      crossings.push(i - signal[i] / (signal[i + 1] - signal[i]));
    }
  }
  assert.ok(crossings.length > 10, `Expected enough zero crossings in [${startSec}, ${endSec}]`);

  const times: number[] = [];
  const cents: number[] = [];
  let sum = 0;
  for (let k = 0; k + 1 < crossings.length; k++) {
    const periodSamples = crossings[k + 1] - crossings[k];
    const hz = sr / periodSamples;
    const c = 1200 * Math.log2(hz / refHz);
    times.push((crossings[k] + crossings[k + 1]) / (2 * sr));
    cents.push(c);
    sum += c;
  }
  const count = cents.length;
  const meanCents = sum / count;

  let re = 0;
  let im = 0;
  for (let k = 0; k < count; k++) {
    const r = cents[k] - meanCents;
    const angle = 2 * Math.PI * 5.0 * times[k];
    re += r * Math.cos(angle);
    im += r * Math.sin(angle);
  }
  const amp5Hz = (2 / count) * Math.hypot(re, im);
  return { meanCents, amp5Hz, count };
}

for (const sr of [44100, 48000]) {
  test(`M12: legacy correction flattens 5 Hz vibrato; preserveExpression keeps vibrato and corrects drifting mean at ${sr} Hz`, () => {
    const input = makeDriftingVibrato(sr, 1.2, 440, 18, 50, 5.0, 32);
    const trace = analyzeVocalPitchTrace(input, sr, {
      targetMode: "song-key",
      keyRoot: "C",
      keyMode: "major",
    });

    const vibFrames = trace.frames.filter((f) => f.state === "vibrato");
    assert.ok(
      vibFrames.length >= trace.frames.length * 0.9,
      `Expected >=90% vibrato frames, got ${vibFrames.length}/${trace.frames.length}`,
    );
    const rates = vibFrames
      .map((f) => f.vibratoRateHz)
      .filter((r): r is number => r !== null)
      .sort((a, b) => a - b);
    const medianRate = rates[rates.length >> 1];
    assert.ok(
      medianRate >= 4.6 && medianRate <= 5.4,
      `Expected median vibrato rate near 5 Hz, got ${medianRate}`,
    );

    const baseParams: PitchCorrectionParams = {
      enabled: true,
      amount: 100,
      timeResponseMs: 15,
      toleranceCents: 0,
      maxShiftSemitones: 2,
      bypass: false,
      overrides: {},
    };

    const orig = measureContour(input, sr, 440, 0.2, 1.0);
    assert.ok(orig.meanCents > 28, `Expected sharp original mean, got ${orig.meanCents}`);
    assert.ok(orig.amp5Hz > 25, `Expected strong 5 Hz vibrato, got ${orig.amp5Hz}`);

    // Unmarked settings flatten vibrato while pulling pitch to target.
    const flattened = correctVocalPitchOffline(input, sr, trace, baseParams);
    assert.equal(flattened.samples.length, input.length);
    assert.equal(flattened.formantPreserved, false);
    assert.equal(flattened.mode, "offline-render-to-new-take");
    const flatStats = measureContour(flattened.samples, sr, 440, 0.2, 1.0);
    assert.ok(Math.abs(flatStats.meanCents) < 6, `Expected flattened mean near 0c, got ${flatStats.meanCents}`);
    assert.ok(
      flatStats.amp5Hz < orig.amp5Hz * 0.55,
      `Expected legacy correction to flatten 5 Hz vibrato: orig=${orig.amp5Hz}, flat=${flatStats.amp5Hz}`,
    );

    // Expression preservation keeps original 5 Hz vibrato while correcting mean & drift.
    const preserved = correctVocalPitchOffline(input, sr, trace, {
      ...baseParams,
      preserveExpression: true,
    });
    assert.equal(preserved.samples.length, input.length);
    assert.equal(preserved.formantPreserved, false);
    assert.equal(preserved.mode, "offline-render-to-new-take");
    assert.ok(preserved.samples.every((x) => Number.isFinite(x)));

    const presStats = measureContour(preserved.samples, sr, 440, 0.2, 1.0);
    assert.ok(
      Math.abs(presStats.meanCents) < 6,
      `Expected preserved mean near 0c, got ${presStats.meanCents}`,
    );
    assert.ok(
      presStats.amp5Hz > orig.amp5Hz * 0.82,
      `Expected preserved vibrato depth close to original: orig=${orig.amp5Hz}, preserved=${presStats.amp5Hz}`,
    );
    assert.ok(
      presStats.amp5Hz > flatStats.amp5Hz * 1.8,
      `Expected preserved vibrato to far exceed flattened: preserved=${presStats.amp5Hz}, flat=${flatStats.amp5Hz}`,
    );

    // Both halves (2 full vibrato cycles each) should center near target with drift removed.
    const origFirst = measureContour(input, sr, 440, 0.2, 0.6);
    const origSecond = measureContour(input, sr, 440, 0.6, 1.0);
    const presFirst = measureContour(preserved.samples, sr, 440, 0.2, 0.6);
    const presSecond = measureContour(preserved.samples, sr, 440, 0.6, 1.0);
    assert.ok(origSecond.meanCents - origFirst.meanCents > 8);
    assert.ok(
      Math.abs(presSecond.meanCents - presFirst.meanCents) < 4,
      `Expected drift removed: first=${presFirst.meanCents}, second=${presSecond.meanCents}`,
    );
  });
}

test("M12: preserveExpression handles chromatic vibrato crossing the +50c semitone boundary", () => {
  const sr = 44100;
  const input = makeDriftingVibrato(sr, 1.2, 440, 26, 44, 5.0, 30);
  const trace = analyzeVocalPitchTrace(input, sr, { targetMode: "chromatic" });
  assert.ok(
    trace.frames.some((f) => f.state === "vibrato" && f.targetMidi === 70),
    "Test signal should cross +50c so chromatic target flips to Bb4 on peaks",
  );

  const preserved = correctVocalPitchOffline(input, sr, trace, {
    enabled: true,
    amount: 100,
    timeResponseMs: 15,
    toleranceCents: 0,
    maxShiftSemitones: 2,
    bypass: false,
    overrides: {},
    preserveExpression: true,
  });

  const orig = measureContour(input, sr, 440, 0.2, 1.0);
  const stats = measureContour(preserved.samples, sr, 440, 0.2, 1.0);
  assert.ok(Math.abs(stats.meanCents) < 7, `Expected A4 mean near 0c, got ${stats.meanCents}`);
  assert.ok(
    stats.amp5Hz > orig.amp5Hz * 0.82,
    `Expected preserved vibrato across boundary: orig=${orig.amp5Hz}, got=${stats.amp5Hz}`,
  );
});

test("M12: preserveExpression handles plain notes, step transitions, drifting 5 Hz vibrato, slide, and silence", () => {
  const sr = 44100;
  const g4 = 392.0;
  const c4 = 261.63;
  const a4 = 440.0;
  const b4 = 493.88;

  const silence = new Float32Array(Math.round(sr * 0.2));
  const plainG4 = makeSine(sr, 0.5, g4 * Math.pow(2, 30 / 1200));
  const plainC4 = makeSine(sr, 0.5, c4 * Math.pow(2, -28 / 1200));
  const vibA4 = makeDriftingVibrato(sr, 1.0, a4, 20, 40, 5.0, 30);
  const slideA4ToB4 = makeSlide(
    sr,
    0.2,
    a4 * Math.pow(2, 40 / 1200),
    b4 * Math.pow(2, 28 / 1200),
  );
  const plainB4 = makeSine(sr, 0.45, b4 * Math.pow(2, 28 / 1200));
  const input = concatBuffers(silence, plainG4, plainC4, vibA4, slideA4ToB4, plainB4);

  const trace = analyzeVocalPitchTrace(input, sr, {
    targetMode: "song-key",
    keyRoot: "C",
    keyMode: "major",
  });

  const states = new Set(trace.frames.map((f) => f.state));
  assert.ok(states.has("silence"));
  assert.ok(states.has("voiced"));
  assert.ok(states.has("vibrato"));
  assert.ok(states.has("slide"));

  // Plain notes isolated by step transitions must stay voiced rather than vibrato.
  const g4Frames = trace.frames.filter((f) => f.timeSeconds >= 0.28 && f.timeSeconds <= 0.62);
  const c4Frames = trace.frames.filter((f) => f.timeSeconds >= 0.78 && f.timeSeconds <= 1.12);
  const b4Frames = trace.frames.filter((f) => f.timeSeconds >= 2.48 && f.timeSeconds <= 2.78);
  assert.ok(g4Frames.length > 0 && g4Frames.every((f) => f.state === "voiced"));
  assert.ok(c4Frames.length > 0 && c4Frames.every((f) => f.state === "voiced"));
  assert.ok(b4Frames.length > 0 && b4Frames.every((f) => f.state === "voiced"));

  const out = correctVocalPitchOffline(input, sr, trace, {
    enabled: true,
    amount: 100,
    timeResponseMs: 15,
    toleranceCents: 0,
    maxShiftSemitones: 2,
    bypass: false,
    overrides: {},
    preserveExpression: true,
  });

  assert.equal(out.samples.length, input.length);
  assert.equal(out.formantPreserved, false);
  assert.equal(out.mode, "offline-render-to-new-take");
  assert.ok(out.samples.every((x) => Number.isFinite(x)));

  // Silence hops remain bit-exact.
  for (const f of trace.frames) {
    if (f.state !== "silence") continue;
    const end = Math.min(input.length, f.startSample + trace.hopSize);
    assert.deepEqual(out.samples.slice(f.startSample, end), input.slice(f.startSample, end));
  }

  // Plain notes are corrected to target pitch.
  const g4Stats = measureContour(out.samples, sr, g4, 0.35, 0.65);
  const c4Stats = measureContour(out.samples, sr, c4, 0.85, 1.15);
  const b4Stats = measureContour(out.samples, sr, b4, 2.55, 2.8);
  assert.ok(Math.abs(g4Stats.meanCents) < 6, `G4 mean=${g4Stats.meanCents}`);
  assert.ok(Math.abs(c4Stats.meanCents) < 6, `C4 mean=${c4Stats.meanCents}`);
  assert.ok(Math.abs(b4Stats.meanCents) < 6, `B4 mean=${b4Stats.meanCents}`);

  // Drifting 5 Hz vibrato note keeps its vibrato while correcting mean pitch.
  const origVib = measureContour(input, sr, a4, 1.35, 2.15);
  const presVib = measureContour(out.samples, sr, a4, 1.35, 2.15);
  assert.ok(Math.abs(presVib.meanCents) < 6, `A4 vibrato mean=${presVib.meanCents}`);
  assert.ok(
    presVib.amp5Hz > origVib.amp5Hz * 0.8,
    `A4 vibrato depth orig=${origVib.amp5Hz}, preserved=${presVib.amp5Hz}`,
  );

  // Slide transition stays smoothly between A4 and B4 without snapping to silence or dropping pitch.
  const midSlide = measureContour(out.samples, sr, a4, 2.26, 2.34);
  const midSlideHz = a4 * Math.pow(2, midSlide.meanCents / 1200);
  assert.ok(
    midSlideHz > 445 && midSlideHz < 490,
    `Expected smooth mid-slide pitch between A4 and B4, got ${midSlideHz} Hz`,
  );
});
