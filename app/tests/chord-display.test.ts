import test from "node:test";
import assert from "node:assert/strict";
import { chordDisplay, chordKeyboard, chordWheel } from "../src/studio/chordDisplay.ts";

test("chord highlights keep harmony spelling even across octaves", () => {
  const shape = chordDisplay("Dmaj7", false);
  assert.deepEqual(shape.pitches, [50,54,57,61]);
  assert.deepEqual(shape.pitches.map(p => shape.names[p%12]), ["D","F#","A","C#"]);
  assert.equal(chordDisplay("F#maj7", true).names[5], "E#");
  assert.equal(chordDisplay("Bb", false).names[10], "Bb");
});

test("preview puts inversions and non-chord bass first without doubling", () => {
  assert.deepEqual(chordDisplay("C/E",false).pitches,[52,55,60]);
  assert.deepEqual(chordDisplay("C/Bb",true).pitches,[58,60,64,67]);
  assert.deepEqual(chordDisplay("C/C",false).pitches,[48,52,55]);
  assert.equal(chordDisplay("C/Bb",true).root,0);
});

test("unfinished chords have no stale or invented chord tones", () => {
  assert.throws(()=>chordDisplay("?",false));
  assert.doesNotMatch(chordWheel(null), /hear-chord/);
  assert.doesNotMatch(chordKeyboard(null), /voiced|hear-chord/);
  assert.equal(chordKeyboard(null).match(/hear-pitch/g)?.length,24);
});
