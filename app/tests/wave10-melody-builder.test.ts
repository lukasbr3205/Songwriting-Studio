import test from "node:test";
import assert from "node:assert/strict";

import { demo } from "../src/studio/parts.ts";
import { parseProject } from "../src/storage/project.ts";
import { parseProgression } from "../src/studio/editing.ts";
import {
  ALL_MODES,
  buildPitchRows,
  getDegreeInfoForOffset,
  getDegreeInfoForPitch,
} from "../src/studio/melody/scaleFeel.ts";
import {
  analyzeNoteOverChord,
  chordToRomanNumeral,
} from "../src/studio/melody/chordStability.ts";
import {
  getCommonKeyChanges,
  transposeChordSymbols,
  transposeMidiNotes,
} from "../src/studio/melody/modulations.ts";
import {
  createInitialMelodyState,
  extractChordBlocksFromProject,
  melodyNotesToMidiClip,
  midiClipToMelodyNotes,
  toggleMelodyNoteAt,
  undoMelody,
  redoMelody,
} from "../src/studio/melody/melodyState.ts";
import {
  MELODY_STARTER_PRESETS,
  generateMelodyStarter,
} from "../src/studio/melody/melodyGenerators.ts";
import { computeMelodySongStats } from "../src/studio/melody/melodyStats.ts";
import {
  MELODY_STUDY_EXAMPLES,
  renderMelodyBuilderView,
} from "../src/studio/melody/melodyView.ts";

test("Wave 10: Scale-degree & chromatic feel covers all 12 pitch classes across all 7 modes", () => {
  assert.equal(ALL_MODES.length, 7);
  for (const mode of ALL_MODES) {
    let diatonicCount = 0;
    for (let offset = 0; offset < 12; offset++) {
      const info = getDegreeInfoForOffset(offset, mode.id);
      assert.ok(info.degree.length > 0);
      assert.ok(info.color.startsWith("#"));
      assert.ok(info.feelShort.length > 2);
      assert.ok(info.feelDetail.length > 10);
      assert.ok(info.inKeyTension >= 0 && info.inKeyTension <= 100);
      if (info.diatonic) diatonicCount++;
    }
    assert.equal(diatonicCount, 7, `Expected 7 diatonic degrees in ${mode.id}`);
  }

  const majorRoot = getDegreeInfoForPitch(60, "C", "major");
  assert.equal(majorRoot.degree, "1");
  assert.equal(majorRoot.inKeyStability, "home");

  const diatonicRows = buildPitchRows("C", "major", 60, 72, false);
  const chromaticRows = buildPitchRows("C", "major", 60, 72, true);
  assert.equal(diatonicRows.length, 8);
  assert.equal(chromaticRows.length, 13);
  assert.ok(diatonicRows[0].midi > diatonicRows[diatonicRows.length - 1].midi);
});

test("Wave 10: Chord-context stability detects 4 stabilizing on IV/ii, b6 on iv/bVI, and b7 on bVII", () => {
  // Degree 4 (F = MIDI 65) in C Major
  const fourOverI = analyzeNoteOverChord(65, "C", "C", "major");
  assert.ok(
    fourOverI.stability === "avoid" || fourOverI.stability === "tension",
    `Expected 4 over I to be avoid/tension, got ${fourOverI.stability}`,
  );
  assert.equal(fourOverI.isChordTone, false);

  const fourOverIV = analyzeNoteOverChord(65, "F", "C", "major");
  assert.equal(fourOverIV.isChordTone, true);
  assert.equal(fourOverIV.stability, "stable");
  assert.equal(fourOverIV.stabilizedByChord, true);

  const fourOverIi = analyzeNoteOverChord(65, "Dm", "C", "major");
  assert.equal(fourOverIi.isChordTone, true);
  assert.equal(fourOverIi.stabilizedByChord, true);

  // Chromatic b6 (Ab = MIDI 68) in C Major over borrowed iv (Fm) and bVI (Ab)
  const b6OverIv = analyzeNoteOverChord(68, "Fm", "C", "major");
  assert.equal(b6OverIv.isChordTone, true);
  assert.equal(b6OverIv.stability, "borrowed-stable");
  assert.equal(b6OverIv.stabilizedByChord, true);

  const b6OverBVI = analyzeNoteOverChord(68, "Ab", "C", "major");
  assert.equal(b6OverBVI.isChordTone, true);
  assert.equal(b6OverBVI.stability, "borrowed-stable");
  assert.equal(b6OverBVI.stabilizedByChord, true);

  // Chromatic b7 (Bb = MIDI 70) in C Major over borrowed bVII (Bb)
  const b7OverBVII = analyzeNoteOverChord(70, "Bb", "C", "major");
  assert.equal(b7OverBVII.isChordTone, true);
  assert.equal(b7OverBVII.stability, "borrowed-stable");
  assert.equal(b7OverBVII.stabilizedByChord, true);

  // Roman numerals match Hooktheory examples (A Major & C Minor)
  assert.equal(chordToRomanNumeral("A", "A", "major").roman, "I");
  assert.equal(chordToRomanNumeral("D", "A", "major").roman, "IV");
  assert.match(chordToRomanNumeral("Ab", "C", "minor").roman, /VI/i);
  assert.match(chordToRomanNumeral("Bb", "C", "minor").roman, /VII/i);
  assert.match(chordToRomanNumeral("Gm", "C", "minor").roman, /v/i);
});

test("Wave 10: Key-change modulations include parallel minor, relative minor, and clean transposition", () => {
  const mods = getCommonKeyChanges("C", "major");
  assert.ok(mods.length >= 8);
  assert.ok(
    mods.some((m) => m.category === "parallel" && m.targetKey === "C" && m.targetMode === "minor"),
    "Expected Parallel Minor option for C Major",
  );
  assert.ok(
    mods.some((m) => m.category === "relative" && m.targetKey === "A" && m.targetMode === "minor"),
    "Expected Relative Minor option for C Major",
  );
  assert.ok(
    mods.some((m) => m.semitoneShift === 1),
    "Expected +1 semitone truck-driver lift option",
  );

  const shiftedNotes = transposeMidiNotes([{ pitch: 60 }, { pitch: 64 }], 2);
  assert.deepEqual(
    shiftedNotes.map((n) => n.pitch),
    [62, 66],
  );

  const shiftedChords = transposeChordSymbols(["C", "F", "G"], 2, "D", "major");
  assert.deepEqual(shiftedChords, ["D", "G", "A"]);
});

test("Wave 10: Studio chord bridge, melody generators, MidiClip round-trip, and undo/redo", () => {
  const proj = demo();
  const extracted = extractChordBlocksFromProject(proj);
  assert.ok(extracted.blocks.length >= 2);

  let state = createInitialMelodyState(proj);
  state = toggleMelodyNoteAt(state, 62, 0, 2);
  assert.equal(state.notes.length, 1);
  state = undoMelody(state);
  assert.equal(state.notes.length, 0);
  state = redoMelody(state);
  assert.equal(state.notes.length, 1);

  for (const preset of MELODY_STARTER_PRESETS) {
    const notes = generateMelodyStarter(
      preset.id,
      proj.key,
      proj.mode,
      extracted.blocks,
      extracted.totalSteps,
      4,
    );
    assert.ok(notes.length >= 4, `Generator ${preset.id} produced too few notes`);
    const clip = melodyNotesToMidiClip(notes, state.stepTicks, extracted.totalSteps);
    const cloned = structuredClone(proj);
    cloned.tracks.push({
      id: "mel_test",
      name: "Melody",
      kind: "midi",
      instrument: "piano",
      gainDb: 0,
      pan: 0,
      mute: false,
      solo: false,
      clips: [clip],
    });
    const validated = parseProject(cloned);
    const roundTripped = midiClipToMelodyNotes(
      validated.tracks[validated.tracks.length - 1].clips[0] as typeof clip,
      state.stepTicks,
    );
    assert.equal(roundTripped.length, notes.length);
  }
});

test("Wave 10: Study examples parse cleanly, Song Stats stay bounded, and full UI escapes XSS", () => {
  for (const ex of MELODY_STUDY_EXAMPLES) {
    const parsed = parseProgression(ex.progression);
    assert.ok(parsed.length >= 2, `Example ${ex.id} progression failed to parse`);
    const stats = computeMelodySongStats({
      key: ex.key,
      mode: ex.mode,
      bpm: ex.bpm,
      meter: "4/4",
      notes: ex.notes,
      chords: parsed.map((c, i) => ({
        symbol: c,
        startStep: i * 8,
        durationSteps: 8,
      })),
    });
    assert.ok(stats.chordComplexity >= 0 && stats.chordComplexity <= 100);
    assert.ok(stats.melodicComplexity >= 0 && stats.melodicComplexity <= 100);
    assert.ok(stats.chordMelodyTension >= 0 && stats.chordMelodyTension <= 100);
    assert.ok(stats.chordProgNovelty >= 0 && stats.chordProgNovelty <= 100);
    assert.ok(stats.insights.length >= 1);
  }

  const proj = demo();
  proj.tracks[0].name = '<script>alert("xss")</script>';
  const state = toggleMelodyNoteAt(createInitialMelodyState(proj), 62, 0, 2);
  const html = renderMelodyBuilderView(proj, state, { isPlaying: false });
  assert.ok(html.includes("mel-workspace"));
  assert.ok(html.includes("mel-chord-strip"));
  assert.ok(html.includes("mel-feel-strip"));
  assert.ok(html.includes("mel-stats-card"));
  assert.ok(!html.includes('<script>alert("xss")</script>'));
});
