import test from "node:test";
import assert from "node:assert/strict";
import { parseChord, pitchClass } from "../src/theory/chords.ts";
import { identify } from "../src/theory/identify.ts";
import { guitarShapes, tuning } from "../src/studio/guitar.ts";

test("moving or lifting one finger changes the sounding harmony", () => {
  assert.equal(identify([50, 57, 61, 66])[0], "Dmaj7");
  assert.equal(identify([50, 57, 62, 66], "Dmaj7")[0], "D");
  assert.equal(identify([50, 57, 62, 65], "D")[0], "Dm");
  assert.equal(identify([50, 57, 66], "Dmaj7")[0], "D");
  assert.deepEqual(identify([50, 57, 62], "D"), []);
});
test("inversions use the lowest MIDI pitch even when strings cross", () => {
  assert.equal(identify([60, 64, 67, 40, 52], "C")[0], "C/E");
  assert.equal(identify([67, 43, 48, 52])[0], "C/G");
  assert.equal(identify([51, 55, 60])[0], "Cm/Eb");
  assert.equal(identify([54, 57, 62])[0], "D/F#");
  assert.equal(identify([50, 55, 60, 64], "C/D")[0], "C/D");
});
test("ambiguity preserves matching preferred names while preferring complete root positions by default", () => {
  const notes = [45, 48, 52, 55];
  assert.equal(identify(notes)[0], "Am7");
  assert.equal(identify(notes, "C6/A")[0], "C6/A");
  assert.equal(identify(notes, "invalid")[0], "Am7");
  assert.equal(identify([48, 52, 55, 57])[0], "C6");
  assert.equal(identify([48, 50, 55])[0], "Csus2");
  assert.equal(identify([48, 50, 55], "Gsus4/C")[0], "Gsus4/C");
  assert.equal(identify([44, 48, 51], undefined, true)[0], "Ab");
  assert.equal(identify([44, 48, 51], "Ab")[0], "Ab");
});
test("shell grips allow missing perfect fifths but keep identifying extensions", () => {
  assert.equal(identify([50, 54, 60, 64])[0], "D9");
  assert.equal(identify([48, 52, 59])[0], "Cmaj7");
  assert.ok(!identify([48, 52, 55, 59], "Cmaj9").includes("Cmaj9"));
  for (const pitches of [
    [],
    [60],
    [48, 60, 64],
    [60, 61, 62],
    [-1, 50, 57, 66],
    [NaN, 50, 57, 66],
    [60.5, 64, 67],
    [128, 64, 67],
  ])
    assert.deepEqual(identify(pitches), []);
});
test("published grips round trip to playable symbols in every quality and multiple capo positions", () => {
  const names = [
    "C",
    "Dbm",
    "Ddim",
    "Ebaug",
    "E6",
    "Fm6",
    "F#7",
    "Gmaj7",
    "Abm7",
    "Am7b5",
    "Bbdim7",
    "Bsus2",
    "Csus4",
    "Dadd9",
    "E9",
    "Fmaj9",
    "Gm9",
    "A/C#",
    "D/F#",
    "Bb/D",
    "C/D",
    "Cmaj9/D",
  ];
  for (const symbol of names)
    for (const capo of [0, 2, 5, 9]) {
      const shapes = guitarShapes(symbol, capo);
      assert.ok(shapes.length, symbol);
      for (const frets of shapes) {
        const notes = frets.flatMap((f, i) =>
          f < 0 ? [] : [tuning[i] + capo + f],
        );
        const candidates = identify(notes, symbol);
        assert.equal(
          candidates[0],
          symbol,
          symbol + " at capo " + capo + " " + frets.join(","),
        );
        assert.equal(candidates.length, new Set(candidates).size);
        for (const name of candidates) {
          const chord = parseChord(name);
          assert.equal(pitchClass(chord.bass), Math.min(...notes) % 12);
          const allowed = [...chord.notes, chord.bass].map(pitchClass);
          assert.ok(
            notes.every((n) => allowed.includes(n % 12)),
            name,
          );
        }
      }
    }
});
