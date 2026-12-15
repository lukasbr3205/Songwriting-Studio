import test from "node:test";
import assert from "node:assert/strict";
import { stemPlan, stemSize, renderStems } from "../src/audio/stems.ts";
import { demo } from "../src/studio/parts.ts";
import { audibleTracks, projectEndTick } from "../src/audio/events.ts";

test("stem choices match solo and mute, exclude empty tracks and sanitize paths", () => {
  const p = demo();
  p.tracks[0].name = "../Lead/Ω";
  p.tracks[1].mute = true;
  p.tracks[2].clips = [];
  assert.deepEqual(
    stemPlan(p).map((s) => s.selected),
    [true, false, true],
  );
  p.tracks[3].solo = true;
  const stems = stemPlan(p);
  assert.deepEqual(
    stems.map((s) => s.selected),
    [false, false, true],
  );
  assert.equal(stems[0].filename, "01 -Lead-Ω.wav");
});

test("ZIP retains aligned song end, independent track gain and pan with optional FX", async () => {
  const p = demo();
  p.tracks[0].clips.pop();
  p.tracks[0].fx = { reverb: 24 };
  p.tracks[1].mute = true;
  const snapshot = structuredClone(p);
  const chosen = stemPlan(p).slice(0, 2);
  const signal = new AbortController().signal;
  const progress: number[] = [];
  const zip = await renderStems(
    p,
    chosen,
    false,
    signal,
    (i) => progress.push(i),
    async (project) => {
      const [only, extra] = audibleTracks(project.tracks);
      assert.equal(extra, undefined);
      assert.equal(only.id, chosen[progress.length - 1].track.id);
      assert.equal(only.fx, undefined);
      assert.equal(only.gainDb, chosen[progress.length - 1].track.gainDb);
      assert.equal(only.pan, chosen[progress.length - 1].track.pan);
      assert.equal(projectEndTick(project), projectEndTick(p));
      return new TextEncoder().encode("123456789").buffer;
    },
  );
  const bytes = Buffer.from(await zip.arrayBuffer());
  assert.equal(bytes.readUInt32LE(0), 0x04034b50);
  assert.equal(bytes.readUInt32LE(14), 0xcbf43926);
  assert.equal(bytes.readUInt16LE(bytes.length - 12), 2);
  assert.equal(
    bytes.readUInt32LE(bytes.readUInt32LE(bytes.length - 6)),
    0x02014b50,
  );
  assert.deepEqual(progress, [0, 1]);
  assert.deepEqual(p, snapshot);
  assert.equal(stemSize(p), Math.ceil(((32 * 60) / 92 + 2) * 44100) * 4 + 44);
});

test("cancelled renders stop between tracks and never return a partial ZIP", async () => {
  const p = demo();
  const controller = new AbortController();
  let calls = 0;
  await assert.rejects(
    renderStems(
      p,
      stemPlan(p),
      true,
      controller.signal,
      () => {},
      async () => {
        calls++;
        controller.abort();
        return new ArrayBuffer(8);
      },
    ),
    { name: "AbortError" },
  );
  assert.equal(calls, 1);
  await assert.rejects(
    renderStems(p, [], true, new AbortController().signal, () => {}),
    /at least one/,
  );
});
