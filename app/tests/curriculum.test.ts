import test from "node:test";
import assert from "node:assert/strict";
import { lessons } from "../src/studio/lessons.ts";
import { chordClip, parseProgression } from "../src/studio/editing.ts";
import { newProject, parseProject } from "../src/storage/project.ts";

test("six learning paths progress from foundation to advanced without losing original lesson IDs", () => {
  const old = "held motif contour rhythm target major minor seventh borrow secondary voicelead bass ear pitch object prosody hook story groove arrange mix finish";
  for (const id of old.split(" ")) assert.ok(lessons.some(l => l.id === id), id);
  assert.ok(lessons.length >= 60);
  const paths = new Set(lessons.map(l => l.category));
  assert.equal(paths.size, 6);
  for (const category of paths) {
    const path = lessons.filter(l => l.category === category);
    assert.deepEqual([...new Set(path.map(l => l.level))], ["Foundation", "Intermediate", "Advanced"]);
    assert.ok(path.length >= 8);
  }
});

test("each lesson has writing, reflection and extension material with a complete video reference", () => {
  for (const l of lessons) {
    assert.equal(l.steps.length, 4);
    for (const field of [l.explanation, l.challenge, l.goal, l.deliverable, l.video.title, l.video.teacher, l.video.watch]) {
      assert.ok(field.trim(), l.id);
    }
    if (l.video.start) {
      const stamp = l.video.watch.match(/^Start at (\d+):(\d\d)/);
      assert.ok(stamp, l.id);
      assert.equal(Number(stamp[1])*60 + Number(stamp[2]), l.video.start);
    }
  }
  assert.equal(new Set(lessons.map(l => l.challenge)).size, lessons.length);
});

test("all practice accompaniments load as editable project clips", () => {
  for (const l of lessons) {
    if (!l.progression) continue;
    const p = newProject(l.id, l.title);
    const clip = chordClip(parseProgression(l.progression), 4, 0);
    p.tracks.push({kind:"chord", instrument:"pad", id:"example", name:l.title, clips:[clip], gainDb:-6, pan:0, mute:false, solo:false});
    assert.deepEqual(parseProject(p).tracks[0].clips[0], clip);
  }
});
