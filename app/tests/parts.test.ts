import test from "node:test";
import assert from "node:assert/strict";
import { demo, backing } from "../src/studio/parts.ts";
import { midi } from "../src/studio/midi.ts";
import { chordClip } from "../src/studio/editing.ts";
import { parseProject } from "../src/storage/project.ts";
test("editable backing follows uneven durations, slash bass, placement and guide", () => {
  const c = chordClip(["A/C#:1.5", "D:0.25"], 4, 120);
  const p = demo();
  p.tracks = [0, 1, 2, 3].map((i) => backing(c, i, 64));
  const clips = parseProject(p).tracks.map((t) => t.clips[0]);
  for (const clip of clips) {
    assert.equal(clip.startTick, 120);
    assert.equal(clip.lengthTicks, 840);
  }
  assert.equal(clips[1].kind === "midi" && clips[1].notes[0].pitch, 37);
  assert.deepEqual(
    clips[3].kind === "midi" && clips[3].notes.map((n) => n.pitch),
    [64, 64],
  );
});
test("MIDI has tempo, meter, pitched parts and channel ten drums and excludes mutes", async () => {
  const p = parseProject(demo());
  const bytes = Buffer.from(await midi(p).arrayBuffer());
  assert.equal(bytes.subarray(0, 4).toString(), "MThd");
  assert.equal(bytes.readUInt16BE(10), 5);
  assert.equal(bytes.readUInt16BE(12), 480);
  for (const msg of [
    [255, 81, 3],
    [255, 88, 4],
    [153, 36, 99],
  ])
    assert.ok(bytes.includes(Buffer.from(msg)));
  p.tracks[1].solo = true;
  assert.equal(Buffer.from(await midi(p).arrayBuffer()).readUInt16BE(10), 2);
});
test("MIDI initializes the bass program and pan before its first attack", async () => {
  const p = demo();
  p.tracks = p.tracks.filter((t) => t.instrument === "bass");
  const bytes = Buffer.from(await midi(p).arrayBuffer());
  assert.ok(bytes.includes(Buffer.from([0, 192, 33, 0, 176, 10, 64, 0, 144])));
});
test("off-grid chord durations round trip without dropping fractional beat boundaries", () => {
  const c = chordClip(["C", "G:" + 31 / 480], 31 / 480, 0);
  assert.equal(c.lengthTicks, 62);
  assert.equal(c.chords[1].tick, 31);
  assert.throws(() => chordClip(["C:0.001"], 1, 0));
});
