import assert from "node:assert/strict";
import test from "node:test";
import { parseProject, newProject } from "../src/storage/project.ts";
import { createInitialMelodyState } from "../src/studio/melody/melodyState.ts";
import { projectEndTick } from "../src/audio/events.ts";

const draft = {
  instrument: "piano-felt",
  mode: "dorian",
  notes: [{ tick: 720, durationTicks: 480, pitch: 62, velocity: 87 }],
};

test("A draft survives a JSON round trip without creating playable arrangement events", () => {
  const song = parseProject(
    JSON.stringify({
      ...newProject("draft"),
      mode: "minor",
      melodyDraft: draft,
    }),
  );
  assert.equal(projectEndTick(song), 0);
  const restored = createInitialMelodyState(song);
  assert.equal(restored.notes[0].pitch, 62);
  assert.equal(restored.notes[0].startStep, 3);
  assert.equal(restored.notes[0].durationSteps, 2);
  assert.equal(restored.notes[0].velocity, 87);
  assert.equal(restored.instrument, "piano-felt");
  assert.equal(restored.mode, "dorian");
});
test("Drafts validate imported note ranges, mode and shape before rendering", () => {
  for (const bad of [
    false,
    { ...draft, mode: "nope" },
    { ...draft, notes: {} },
    { ...draft, notes: [{ ...draft.notes[0], velocity: -1 }] },
  ])
    assert.throws(
      () => parseProject({ ...newProject("bad"), melodyDraft: bad }),
      /melodyDraft/,
    );
  assert.equal(createInitialMelodyState(newProject("empty")).notes.length, 0);
});
