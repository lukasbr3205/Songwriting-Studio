import assert from "node:assert/strict";
import test from "node:test";
import { detectPitch } from "../src/audio/tuner.ts";
import { measureMatch, nextTarget } from "../src/studio/pitchCoach.ts";

function tone(hz: number, sampleRate = 48000) {
  const samples = Float32Array.from({ length: 2048 }, (_, n) =>
    0.15 * Math.sin(2 * Math.PI * n * hz / sampleRate));
  const pitch = detectPitch(samples, sampleRate);
  assert.ok(pitch);
  return pitch;
}

test("the coach measures absolute pitch relative to the target, including octave errors", () => {
  const a = tone(220);
  assert.ok(Math.abs(measureMatch(57, a, 0).cents!) < 1);
  assert.equal(measureMatch(69, a, 0).hold, undefined);
  assert.ok(Math.abs(measureMatch(69, a, 0).cents! + 1200) < 1);
  assert.ok(measureMatch(57, tone(225), 0).cents! > 25);
  assert.ok(measureMatch(57, tone(215), 0).cents! < -25);
  assert.ok(measureMatch(40, tone(82.41), 0).hold);
  assert.ok(measureMatch(72, tone(523.25, 44100), 0).hold);
});

test("a match requires a continuous 800 ms hold with a clear tone in the tuning window", () => {
  const a = tone(440);
  let check = measureMatch(69, a, 0);
  for (let n = 1; n <= 10; n++) {
    assert.ok(check.progress < 1);
    check = measureMatch(69, a, n * 0.08, check.hold);
  }
  assert.equal(check.progress, 1);
  assert.equal(measureMatch(69, null, 0.9, check.hold).progress, 0);
  assert.equal(measureMatch(69, { ...a, clarity: 0.5 }, 0.9, check.hold).hold, undefined);
  assert.equal(measureMatch(69, { ...a, cents: 25.1 }, 0.9, check.hold).hold, undefined);
  assert.equal(measureMatch(69, { ...a, cents: -25 }, 0.9, check.hold).progress, 1);
  assert.equal(measureMatch(69, a, 1.1, check.hold).progress, 0);
});

test("next pitches move within a fifth and stay in the offered register", () => {
  for (let target = 40; target <= 72; target++) {
    for (let step = 0; step < 20; step++) {
      const n = nextTarget(target, () => step / 20);
      assert.ok(n >= 40 && n <= 72);
      assert.ok(n !== target && Math.abs(n - target) <= 7);
    }
  }
});
