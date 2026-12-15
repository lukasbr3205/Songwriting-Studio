import test from "node:test";
import assert from "node:assert/strict";
import { renderPluck, pluckRate } from "../src/audio/pluck.ts";
import { demo } from "../src/studio/parts.ts";
import { midi } from "../src/studio/midi.ts";

test("guitar string has a tuned, repeatable attack and damped harmonics", () => {
  const samples = new Float32Array(4 * pluckRate);
  renderPluck(samples, 69);
  const repeated = samples.slice();
  renderPluck(repeated, 69);
  assert.deepEqual(samples, repeated);
  assert.equal(Math.abs(samples[0]), 0);
  assert.ok(samples.every(Number.isFinite));
  const power = (start: number, hz: number) => {
    let x = 0, y = 0;
    for (let i = 0; i < pluckRate / 4; i++) {
      const phase = 2 * Math.PI * hz * i / pluckRate;
      const value = samples[start + i];
      x += value * Math.sin(phase);
      y += value * Math.cos(phase);
    }
    return x * x + y * y;
  };
  assert.ok(power(0, 440) > 100 * power(0, 416));
  assert.ok(power(0, 440) > 100 * power(0, 468));
  assert.ok(power(0, 880) > 0.01 * power(0, 440));
  assert.ok(power(0, 440) > 50 * power(pluckRate, 440));
  assert.ok(power(pluckRate, 880) / power(0, 880) <
            power(pluckRate, 440) / power(0, 440));
});

test("MIDI sets guitar to the steel string acoustic patch before the first note", async () => {
  const p = demo();
  p.tracks = [p.tracks[1]];
  p.tracks[0].instrument = "guitar";
  const bytes = Buffer.from(await midi(p).arrayBuffer());
  assert.ok(bytes.includes(Buffer.from([0, 192, 25, 0, 176, 10, 64, 0, 144])));
});
