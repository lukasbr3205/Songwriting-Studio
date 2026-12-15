import test from "node:test";
import assert from "node:assert/strict";
import { cueAt, sections, guitarGuide } from "../src/studio/rehearsal.ts";
import { demo } from "../src/studio/parts.ts";
import { stemPlan } from "../src/audio/stems.ts";

test("rehearsal cues use relative chord boundaries, silence and section wrap", () => {
  const p = demo();
  const clip = sections(p)[1].clip;
  clip.chords[0].durationTicks = 120;
  const start = clip.startTick;
  assert.deepEqual(cueAt(clip, start), { index: 0, next: 1 });
  assert.deepEqual(cueAt(clip, start + 120), { index: -1, next: 1 });
  assert.deepEqual(cueAt(clip, start + clip.chords[1].tick), {
    index: 1,
    next: 2,
  });
  assert.deepEqual(cueAt(clip, start + clip.lengthTicks - 1), {
    index: 3,
    next: 0,
  });
});

test("slower guitar preserves the clip, model and tempo changes without touching the project", () => {
  const p = demo();
  p.tempoMap.push({ tick: 1920, bpm: 110 });
  const t = p.tracks[0];
  t.instrument = "guitar-nylon";
  t.mute = true;
  const c = t.clips[0];
  assert.ok(c.kind === "chord");
  c.chords[0].pattern = "1 2 3";
  c.chords.reverse();
  const original = structuredClone(p);
  const guide = guitarGuide(p, sections(p)[0].clip, 0.75);
  assert.deepEqual(
    guide.tempoMap.map((t) => t.bpm),
    [69, 82.5],
  );
  assert.equal(guide.tracks.length, 1);
  assert.equal(guide.tracks[0].mute, false);
  assert.equal(guide.tracks[0].instrument, "guitar-nylon");
  const clip = guide.tracks[0].clips[0];
  assert.ok(clip.kind === "chord");
  assert.equal(clip.chords[0].pattern, "1 2 3");
  assert.deepEqual(p, original);
});

test("stem export checks the entire arrangement length before decoding audio", () => {
  const p = demo();
  p.tracks[1].mute = true;
  p.tracks[1].clips[0].startTick = 480 * 1200;
  assert.throws(() => stemPlan(p), /ten minutes/);
});
