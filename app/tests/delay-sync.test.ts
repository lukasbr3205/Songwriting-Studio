import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { delayFrames } from "../src/audio/delaySync.ts";
import { TempoMap } from "../src/audio/tempo.ts";
import type { DeviceAutomationKeyframe } from "../src/audio/plugin/types.ts";
import type { DelayDivision } from "../src/storage/project.ts";

function near(actual: number, expected: number, label: string, eps = 1e-9): void {
  assert.ok(Math.abs(actual - expected) <= eps, `${label}: expected ${expected}, got ${actual}`);
}

function assertKeyframes(actual: readonly DeviceAutomationKeyframe[], expected: readonly DeviceAutomationKeyframe[], label: string): void {
  assert.equal(actual.length, expected.length, `${label} length`);
  expected.forEach((exp, i) => {
    assert.equal(actual[i].ramp, exp.ramp, `${label}[${i}].ramp`);
    near(actual[i].time, exp.time, `${label}[${i}].time`);
    near(actual[i].value, exp.value, `${label}[${i}].value`);
  });
}

function lagAt(frames: readonly DeviceAutomationKeyframe[], t: number): number {
  if (t <= frames[0].time) return frames[0].value;
  for (let i = 1; i < frames.length; i++) {
    const a = frames[i - 1], b = frames[i];
    if (t <= b.time) {
      if (!b.ramp || b.time === a.time) return t === b.time ? b.value : a.value;
      return a.value + ((b.value - a.value) * (t - a.time)) / (b.time - a.time);
    }
  }
  return frames[frames.length - 1].value;
}

describe("delayFrames tempo-sync phase accuracy", () => {
  it("lands a 1/4 repeat across 120 to 90 BPM after half beat at frame 28000 (48 kHz)", () => {
    const tempo = new TempoMap([{ tick: 0, bpm: 120 }, { tick: 240, bpm: 90 }]);
    const frames = delayFrames(tempo, "1/4", 0, 960, 0, 0);
    assertKeyframes(frames, [
      { time: 0, value: 0.5, ramp: false },
      { time: 0.25, value: 0.5, ramp: true },
      { time: 11 / 12, value: 2 / 3, ramp: true },
      { time: 1.25, value: 2 / 3, ramp: true },
    ], "120->90 1/4");
    const repeatTime = 28000 / 48000;
    near(repeatTime - lagAt(frames, repeatTime), 0, "repeat origin at frame 28000");
    near(0.75 - lagAt(frames, 0.75), 0.125, "mid-ramp read origin at tick 600");
  });

  it("preserves phase across stepped tempos for every division", () => {
    const tempo = new TempoMap([{ tick: 0, bpm: 120 }, { tick: 240, bpm: 90 }, { tick: 720, bpm: 150 }]);
    const divisions: readonly [DelayDivision, number][] = [
      ["1/4", 480], ["1/8", 240], ["1/8d", 360], ["1/16", 120], ["1/4t", 320],
    ];
    for (const [division, spanTicks] of divisions) {
      const frames = delayFrames(tempo, division, 0, 1440, 0, 0);
      assert.equal(frames[0].ramp, false, `${division} starts with set`);
      for (let i = 1; i < frames.length; i++) {
        assert.equal(frames[i].ramp, true, `${division}[${i}] ramps`);
        assert.ok(frames[i].time >= frames[i - 1].time, `${division}[${i}] monotonic`);
      }
      for (const tick of [0, 120, 240, 360, 480, 600, 720, 840, 960, 1200, 1440]) {
        const now = tempo.tickToSeconds(tick);
        const readTick = tick - spanTicks;
        const expectedRead = readTick < 0 ? (readTick * 60) / (480 * 120) : tempo.tickToSeconds(readTick);
        near(now - lagAt(frames, now), expectedRead, `${division} @ tick ${tick}`);
      }
    }
  });

  it("applies exact loop seek window offsets relative to anchorTick and anchorTime", () => {
    const tempo = new TempoMap([{ tick: 0, bpm: 120 }, { tick: 240, bpm: 90 }]);
    assertKeyframes(delayFrames(tempo, "1/4", 360, 840, 240, 4.0), [
      { time: 3.75 + 5 / 12, value: 13 / 24, ramp: false },
      { time: 3.75 + 11 / 12, value: 2 / 3, ramp: true },
      { time: 3.75 + 13 / 12, value: 2 / 3, ramp: true },
    ], "loop seek");
  });

  it("clamps time and lag bounds and marks exact 2 s crossings", () => {
    const slow = new TempoMap([{ tick: 0, bpm: 60 }, { tick: 480, bpm: 20 }, { tick: 960, bpm: 60 }]);
    assertKeyframes(delayFrames(slow, "1/4", 0, 1440, 0, 0), [
      { time: 0, value: 1, ramp: false },
      { time: 1, value: 1, ramp: true },
      { time: 2.5, value: 2, ramp: true },
      { time: 4, value: 2, ramp: true },
      { time: 4.5, value: 2, ramp: true },
      { time: 5, value: 1, ramp: true },
    ], "2 s crossings");
    const fast = new TempoMap([{ tick: 0, bpm: 900 }]);
    assert.ok(delayFrames(fast, "1/16", 0, 480, 0, 0).every((f) => f.value === 0.02));
    assertKeyframes(delayFrames(slow, "1/4", 0, 480, 480, 0.25), [{ time: 0, value: 1, ramp: false }, { time: 0.25, value: 1, ramp: true }], "negative offset");
  });
});
