import test from "node:test";
import assert from "node:assert/strict";
import { projectNoteEvents } from "../src/audio/events.ts";
import { INSTRUMENT_CATALOG, getGmProgramForInstrument } from "../src/audio/instrumentBank.ts";
import { STUDIO_FX_PRESETS } from "../src/audio/ampRack.ts";
import { parseProject } from "../src/storage/project.ts";
import { demo } from "../src/studio/parts.ts";

test("every guitar model retains string order, timing and fingerstyle attack", () => {
  const project = demo();
  const track = project.tracks[0];
  project.tracks = [track];
  const c = track.clips[0];
  assert.ok(c.kind === "chord");
  c.chords[0].pattern = "1 3 4 -";
  c.chords[0].stepTicks = 240;
  c.chords[0].frets = [-1, -1, 0, 2, 2, 2];
  for (const voice of INSTRUMENT_CATALOG.filter(v => v.category === "Guitars")) {
    track.instrument = voice.id;
    const notes = projectNoteEvents(project).filter(n => n.tick < 960);
    assert.deepEqual(notes.map(n => [n.tick, n.pitch]), [[0, 66], [240, 57], [480, 50]]);
    assert.ok(notes.every(n => n.fingerstyle && n.instrument === voice.id));
  }
  assert.equal(getGmProgramForInstrument("guitar-muted"), 28);
});

test("rack presets survive the project schema with matching amp IDs and percentage units", () => {
  const project = demo();
  for (const { fx } of STUDIO_FX_PRESETS) {
    project.tracks[0].fx = fx;
    assert.deepEqual(parseProject(project).tracks[0].fx, fx);
    if (fx.ampGain) assert.ok(fx.ampGain > 1 && fx.ampGain <= 100);
  }
});
