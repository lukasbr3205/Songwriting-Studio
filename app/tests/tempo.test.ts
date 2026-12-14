import test from "node:test";
import assert from "node:assert/strict";
import { TempoMap, MeterMap } from "../src/audio/tempo.ts";

const close = (a: number, b: number, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} !~ ${b}`);

test("constant tempo: 120 bpm = 0.5 s per beat", () => {
  const t = new TempoMap([{ tick: 0, bpm: 120 }]);
  close(t.tickToSeconds(480), 0.5);
  close(t.tickToSeconds(1920), 2);
  close(t.secondsToTick(2), 1920);
  assert.equal(t.bpmAt(99999), 120);
});
test("tempo changes: seconds accumulate segment by segment", () => {
  const t = new TempoMap([{ tick: 0, bpm: 120 }, { tick: 1920, bpm: 60 }, { tick: 3840, bpm: 240 }]);
  close(t.tickToSeconds(1920), 2);          // 4 beats at 120
  close(t.tickToSeconds(2400), 3);          // + 1 beat at 60 = 1 s
  close(t.tickToSeconds(3840), 6);          // + 4 beats at 60 = 4 s
  close(t.tickToSeconds(3840 + 480), 6.25); // 1 beat at 240
  assert.equal(t.bpmAt(1919), 120);
  assert.equal(t.bpmAt(1920), 60);
});
test("tick -> seconds -> tick round-trips across every segment, including fractional ticks", () => {
  const t = new TempoMap([{ tick: 0, bpm: 93 }, { tick: 960, bpm: 171 }, { tick: 5000, bpm: 47.5 }, { tick: 9000, bpm: 300 }]);
  for (const tick of [0, 1, 479.5, 959, 960, 961, 4999.25, 5000, 8999, 9000, 123456]) close(t.secondsToTick(t.tickToSeconds(tick)), tick, 1e-6);
});
test("secondsBetween and monotonicity", () => {
  const t = new TempoMap([{ tick: 0, bpm: 100 }, { tick: 480, bpm: 200 }]);
  close(t.secondsBetween(480, 960), 0.3);
  let prev = -1;
  for (let k = 0; k < 3000; k += 37) { const s = t.tickToSeconds(k); assert.ok(s > prev); prev = s; }
});
test("invalid tempo maps and inputs are rejected", () => {
  assert.throws(() => new TempoMap([]));
  assert.throws(() => new TempoMap([{ tick: 10, bpm: 100 }]), /tick 0/);
  assert.throws(() => new TempoMap([{ tick: 0, bpm: 100 }, { tick: 0, bpm: 90 }]), /increasing/);
  assert.throws(() => new TempoMap([{ tick: 0, bpm: 0 }]));
  assert.throws(() => new TempoMap([{ tick: 0, bpm: 100 }]).tickToSeconds(-1));
});
test("bar/beat display across a meter change", () => {
  const m = new MeterMap([{ tick: 0, numerator: 4, denominator: 4 }, { tick: 3840, numerator: 3, denominator: 4 }]);
  assert.deepEqual(m.barBeatAt(0), { bar: 1, beat: 1, tickInBeat: 0 });
  assert.deepEqual(m.barBeatAt(1920 + 480 + 10), { bar: 2, beat: 2, tickInBeat: 10 });
  assert.deepEqual(m.barBeatAt(3840), { bar: 3, beat: 1, tickInBeat: 0 });
  assert.deepEqual(m.barBeatAt(3840 + 1440), { bar: 4, beat: 1, tickInBeat: 0 });
  assert.equal(m.tickOfBar(3), 3840);
  assert.equal(m.tickOfBar(5), 3840 + 2 * 1440);
});
test("metronome clicks: accent on bar starts, 3/4 and 6/8", () => {
  const four = new MeterMap([{ tick: 0, numerator: 4, denominator: 4 }]);
  assert.deepEqual(four.clicks(0, 2400).map((c) => [c.tick, c.accent]), [[0, true], [480, false], [960, false], [1440, false], [1920, true]]);
  assert.deepEqual(four.clicks(481, 960), []);
  assert.deepEqual(four.clicks(480, 481).map((c) => c.tick), [480]);
  const three = new MeterMap([{ tick: 0, numerator: 3, denominator: 4 }]);
  assert.deepEqual(three.clicks(0, 2880).map((c) => c.accent), [true, false, false, true, false, false]);
  const six8 = new MeterMap([{ tick: 0, numerator: 6, denominator: 8 }]);
  assert.deepEqual(six8.clicks(0, 1440).map((c) => c.tick), [0, 240, 480, 720, 960, 1200]);
  const mixed = new MeterMap([{ tick: 0, numerator: 4, denominator: 4 }, { tick: 1920, numerator: 3, denominator: 4 }]);
  assert.deepEqual(mixed.clicks(1440, 3360).map((c) => [c.tick, c.accent]), [[1440, false], [1920, true], [2400, false], [2880, false]]);
});
test("meter maps reject changes that are not on a bar line", () => {
  assert.throws(() => new MeterMap([{ tick: 0, numerator: 4, denominator: 4 }, { tick: 1000, numerator: 3, denominator: 4 }]), /bar line/);
});
