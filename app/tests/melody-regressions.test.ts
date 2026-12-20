import test from "node:test";
import assert from "node:assert/strict";
import { demo } from "../src/studio/parts.ts";
import { spellPitchInKey } from "../src/studio/melody/scaleFeel.ts";
import { analyzeNoteOverChord, chordToRomanNumeral } from "../src/studio/melody/chordStability.ts";
import {
  createInitialMelodyState,
  extractChordBlocksFromProject,
  getChordAtStep,
  moveMelodyNoteStep,
  redoMelody,
  toggleMelodyNoteAt,
  undoMelody,
} from "../src/studio/melody/melodyState.ts";
import { renderMelodyBuilderView } from "../src/studio/melody/melodyView.ts";

test("Scale spelling respects the written octave and degree even in remote keys", () => {
  assert.equal(spellPitchInKey(59, "Gb", "major").full, "Cb4");
  assert.equal(spellPitchInKey(65, "F#", "major").full, "E#4");
  assert.equal(spellPitchInKey(60, "C#", "major").full, "B#3");
  assert.equal(spellPitchInKey(64, "Db", "minor").full, "Fb4");
  assert.equal(spellPitchInKey(68, "C", "major").full, "Ab4");
});

test("The inspector retains flat tonics and recognizes the harmonic-minor mode identifier", () => {
  assert.equal(chordToRomanNumeral("Eb", "Bb", "major").roman, "IV");
  assert.equal(chordToRomanNumeral("Dbm", "Db", "minor").roman, "i");
  assert.equal(chordToRomanNumeral("E7", "A", "harmonic-minor").isBorrowed, false);
  assert.match(analyzeNoteOverChord(68, null, "C", "major").explanation, /Ab/);
  assert.match(analyzeNoteOverChord(70, null, "Bb", "major").explanation, /tonic/);
});

test("A Studio section retains its clip identity, opening rest, precise timing and meter", () => {
  const project = demo();
  const track = project.tracks.find((t) => t.kind === "chord");
  const clip = track?.clips.find((c) => c.kind === "chord");
  assert.ok(track && clip && clip.kind === "chord");
  clip.startTick = 3840;
  clip.lengthTicks = 2880;
  clip.chords = [{ ...clip.chords[0], tick: 490, durationTicks: 711 }];
  project.timeSignatures.push({ tick: 3840, numerator: 3, denominator: 4 });
  const source = extractChordBlocksFromProject(project, track.id, clip.id);
  assert.equal(source.clipStartTick, 3840);
  assert.equal(source.trackId, track.id);
  assert.equal(source.clipId, clip.id);
  assert.equal(source.totalSteps, 12);
  assert.equal(getChordAtStep(source.blocks, 0), null);
  assert.equal(getChordAtStep(source.blocks, 2)?.startTick, 490);
  assert.equal(source.blocks[0].durationTicks, 711);
  const html = renderMelodyBuilderView(project, createInitialMelodyState(project), {
    isPlaying: false, preferredClipId: clip.id, preferredTrackId: track.id,
  });
  assert.match(html, /grid-column:7 \/ span 6" data-bar="2"/);
});

test("Pitch edits, moving and undoing preserve the visible selected note and inspection step", () => {
  const project = demo();
  const base = { ...createInitialMelodyState(project), key: "C", showChromatic: false };
  const state = toggleMelodyNoteAt(base, 61, 2, 1);
  const moved = moveMelodyNoteStep(state, state.notes[0].id, 3);
  assert.equal(moved.selectedStep, 5);
  assert.equal(undoMelody(moved).selectedStep, 2);
  assert.equal(redoMelody(undoMelody(moved)).selectedStep, 5);
  const html = renderMelodyBuilderView(project, { ...moved, octaveBase: 5 }, { isPlaying: false });
  assert.ok(html.includes(`data-note-wrap="${moved.notes[0].id}"`));
  assert.match(html, /data-act="mel-note-left"/);
  assert.match(html, /data-act="mel-note-del"/);
});

test("High-octave chromatic auditions supply twelve distinct, correctly named notes", () => {
  const project = demo();
  const state = { ...createInitialMelodyState(project), key: "B", octaveBase: 5, showChromatic: true };
  const html = renderMelodyBuilderView(project, state, { isPlaying: false });
  const pitches = [...html.matchAll(/class="mel-feel-card [^>]*data-pitch="(\d+)"/g)].map((m) => +m[1]);
  assert.deepEqual(pitches, Array.from({ length: 12 }, (_, i) => 83 + i));
});

test("Long sections page by whole bars with absolute step numbers and no stacked tail events", () => {
  const project = demo();
  const state = { ...createInitialMelodyState(project), totalSteps: 550 };
  const edited = toggleMelodyNoteAt(state, 62, 528, 2);
  const first = renderMelodyBuilderView(project, { ...edited, selectedStep: 0, selectedNoteId: null }, { isPlaying: false });
  assert.ok(!first.includes("data-note-wrap="));
  const last = renderMelodyBuilderView(project, edited, { isPlaying: false });
  assert.match(last, /data-note-wrap=/);
  assert.match(last, /data-step="528" aria-label="Step 529/);
  assert.match(last, /data-bar="65"/);
});
