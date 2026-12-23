import assert from "node:assert/strict";
import test from "node:test";
import { LiveLoudness, measureIntegratedLufsStereo } from "../src/audio/metering.ts";

for (const rate of [44100, 48000]) {
  test("Streaming LUFS respects 400 ms and matches offline gating at " + rate, () => {
    const samples = Float32Array.from({ length: rate * 4 }, (_, i) => {
      const amplitude = i < rate ? 0 : i < rate * 2 ? 0.001 : 0.15;
      return amplitude * Math.sin(2 * Math.PI * 440 * i / rate);
    });
    const meter = new LiveLoudness(rate);
    const early = samples.subarray(0, 0.4 * rate - 1);
    meter.push(early, early);
    assert.equal(meter.reading, null);
    const first = samples.subarray(early.length, early.length + 1);
    meter.push(first, first);
    const reading = () => meter.reading!;
    assert.equal(reading().momentaryLufs, -120);
    assert.equal(reading().blockCount, 1);
    for (let i = early.length + 1; i < samples.length; i += 1547) {
      const chunk = samples.subarray(i, i + 1547);
      meter.push(chunk, chunk);
    }
    const expected = measureIntegratedLufsStereo(samples, samples, rate);
    const actual = reading();
    assert.equal(actual.blockCount, expected.blockCount);
    assert.equal(actual.gatedBlockCount, expected.gatedBlockCount);
    assert.ok(Math.abs(actual.momentaryLufs - expected.momentaryLufs) < 0.001);
    assert.ok(Math.abs(actual.integratedLufs - expected.integratedLufs) < 0.001);
  });
}
