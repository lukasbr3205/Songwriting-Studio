import { test } from "node:test";
import assert from "node:assert/strict";
import { protectExportPeak } from "../src/audio/exportPeak.ts";
import { decodeWav, encodeWav } from "../src/audio/wav.ts";

test("inter-sample protection leaves quiet and silent channels bit identical", async () => {
  const quiet = Float32Array.from({ length: 18000 }, (_, i) => Math.sin(i / 20) * 0.7);
  const copy = quiet.slice();
  assert.equal(await protectExportPeak([quiet, new Float32Array(18000)]), 0);
  assert.deepEqual(quiet, copy);
});

test("peak export protects a phase-offset sine between samples, including across processing blocks", async () => {
  const data = Float32Array.from({ length: 17000 }, (_, i) =>
    Math.sin(i * Math.PI / 2 + Math.PI / 4) * Math.max(0, 1 - ((i - 8176) / 1000) ** 2));
  const half = data.map(v => -v * 0.5);
  const reduction = await protectExportPeak([data, half]);
  assert.ok(Math.abs(reduction - 1) < 0.01);
  const [l,r] = decodeWav(encodeWav([data,half], 48000)).channelData;
  assert.ok(Math.hypot(l[8175], l[8176]) <= 10 ** (-1 / 20));
  for (let i = 0; i < data.length; i++) assert.ok(Math.abs(l[i] + 2 * r[i]) < 0.0001);
});

test("over-full-scale edge peaks are bounded and invalid or canceled work stops", async () => {
  const x = Float32Array.of(2, 0, -2);
  assert.ok(await protectExportPeak([x]) > 7);
  assert.ok(Math.max(...x.map(Math.abs)) <= 10 ** (-1 / 20));
  await assert.rejects(protectExportPeak([Float32Array.of(NaN)]), /Invalid audio/);
  await assert.rejects(protectExportPeak([x], AbortSignal.abort()), { name: "AbortError" });
});
