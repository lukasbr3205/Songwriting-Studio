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
