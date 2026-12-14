import test from "node:test";
import assert from "node:assert/strict";
import { pitchClass, transpose, chordNotes, parseChord, progressionInKey } from "../src/theory/chords.ts";
import { newProject, PPQ } from "../src/storage/project.ts";

test("major I V vi IV",()=>{
  assert.deepEqual(progressionInKey("C",[1,5,6,4]).map(c=>[c.root,c.quality]),
    [["C","maj"],["G","maj"],["A","min"],["F","maj"]]);
});
test("flats, accidentals and negative transposition",()=>{
  assert.equal(pitchClass("Bb"),10);
  assert.equal(pitchClass("Cb"),11);
  assert.equal(transpose("C",-1),"B");
  assert.equal(transpose("Bb",2),"C");
});
test("minor seventh, add9 and slash chord",()=>{
  assert.deepEqual(chordNotes("B","min7"),["B","D","F#","A"]);
  assert.deepEqual(parseChord("E/G#"),{root:"E",quality:"maj",bass:"G#",notes:["E","G#","B"]});
  assert.deepEqual(parseChord("Cadd9").notes,["C","E","G","D"]);
});
test("invalid inputs reject instead of silently wrapping",()=>{
  assert.throws(()=>transpose("H",1));
  assert.throws(()=>transpose("C",0.5));
  assert.throws(()=>progressionInKey("C",[0]));
  assert.throws(()=>parseChord("Cunknown"));
});
test("project defaults and JSON round trip",()=>{
  const p=newProject("project-1");
  assert.equal(p.ppq,PPQ);
  assert.equal(p.version,1);
  assert.deepEqual(JSON.parse(JSON.stringify(p)),p);
  assert.throws(()=>newProject(""));
});

import { transposeChord, keyPrefersFlats, spellInterval } from "../src/theory/chords.ts";

test("chords are spelled with correct letter names", () => {
  assert.deepEqual(chordNotes("Eb", "maj"), ["Eb", "G", "Bb"]);
  assert.deepEqual(parseChord("Cm").notes, ["C", "Eb", "G"]);
  assert.deepEqual(parseChord("Bbmaj7").notes, ["Bb", "D", "F", "A"]);
  assert.deepEqual(chordNotes("F#", "7"), ["F#", "A#", "C#", "E"]);
  assert.deepEqual(chordNotes("G#", "aug"), ["G#", "B#", "D##"]);
  assert.deepEqual(chordNotes("C", "9"), ["C", "E", "G", "Bb", "D"]);
});
test("extended chords parse", () => {
  assert.deepEqual(parseChord("Cm9").notes, ["C", "Eb", "G", "Bb", "D"]);
  assert.deepEqual(parseChord("Am6").notes, ["A", "C", "E", "F#"]);
});
test("flat keys give flat roots", () => {
  assert.deepEqual(progressionInKey("Gb", [1, 4, 5]).map((c) => c.root), ["Gb", "Cb", "Db"]);
  assert.deepEqual(progressionInKey("Bb", [1, 4, 5]).map((c) => c.root), ["Bb", "Eb", "F"]);
});
test("minor mode and sevenths", () => {
  assert.deepEqual(progressionInKey("A", [1, 3, 6, 7], { mode: "minor" }).map((c) => c.root + c.quality),
    ["Amin", "Cmaj", "Fmaj", "Gmaj"]);
  assert.deepEqual(progressionInKey("C", [2, 5, 1], { sevenths: true }).map((c) => c.root + c.quality),
    ["Dmin7", "G7", "Cmaj7"]);
  assert.deepEqual(progressionInKey("C", [7], { sevenths: true })[0].notes, ["B", "D", "F", "A"]);
});
test("transpose keeps flat spelling and chord suffix", () => {
  assert.equal(transpose("Bb", 0), "Bb");
  assert.equal(transpose("C", 3, true), "Eb");
  assert.equal(transposeChord("Bb7/D", 2), "C7/E");
  assert.equal(transposeChord("Am7", 3), "Cm7");
  assert.equal(transposeChord("Am7", 3, true), "Cm7");
  assert.equal(transposeChord("Em", -2, true), "Dm");
  assert.equal(keyPrefersFlats("Eb"), true);
  assert.equal(keyPrefersFlats("E"), false);
  assert.equal(spellInterval("E", 2, 4), "G#");
});
