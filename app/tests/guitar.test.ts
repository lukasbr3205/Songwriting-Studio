import { test } from "node:test";
import assert from "node:assert/strict";
import { parseChord, pitchClass } from "../src/theory/chords.ts";
import {
  guitarShapes,
  harmonyColors,
  guitarPanel,
  tuning,
} from "../src/studio/guitar.ts";

test("capo transposes the shape while preserving concert pitch", () => {
  assert.deepEqual(guitarShapes("D", 2)[0], [-1, 3, 2, 0, 1, 0]);
  assert.deepEqual(guitarShapes("A/C#")[0], [-1, 4, 2, 2, 2, 0]);
  assert.throws(() => guitarShapes("C", -1));
  assert.throws(() => guitarShapes("C", 1.5));
});

test("alternate guitar shapes respect bass, chord quality and a four-fret span", () => {
  for (const symbol of [
    "D",
    "A/C#",
    "Fmaj7",
    "D/F#",
    "G/B",
    "Dm9",
    "C7",
    "E7/G#",
    "Bbm7b5",
    "Gadd9",
    "C/D",
    "Fsus4",
  ]) {
    const c = parseChord(symbol);
    for (const capo of [0, 2, 5]) {
      const shapes = guitarShapes(symbol, capo);
      assert.ok(shapes.length >= 2, symbol + " capo " + capo);
      assert.equal(new Set(shapes.map((s) => s.join(","))).size, shapes.length);
      for (const shape of shapes) {
        const played = shape.flatMap((f, i) =>
          f < 0 ? [] : [tuning[i] + capo + f],
        );
        assert.equal(Math.min(...played) % 12, pitchClass(c.bass));
        const pcs = played.map((n) => n % 12);
        const tones = c.notes.map(pitchClass);
        assert.ok(pcs.slice(1).every((pc) => tones.includes(pc)));
        for (const tone of tones)
          if (tones.length < 4 || (tone + 12 - tones[0]) % 12 !== 7)
            assert.ok(pcs.includes(tone));
        assert.ok(
          Math.max(...shape) - Math.min(...shape.filter((f) => f > 0)) <= 3,
        );
      }
    }
  }
});

test("modal borrowing and secondary dominants spell valid cadences for every palette key", () => {
  assert.deepEqual(harmonyColors("C", "major").borrowed, [
    "Fm",
    "Ab",
    "Bb",
    "Eb",
  ]);
  assert.deepEqual(harmonyColors("C", "major").pairs[0], ["A7", "Dm"]);
  assert.deepEqual(harmonyColors("A", "minor").pairs[1], ["A7", "Dm"]);
  for (const key of "C Db D Eb E F F# Gb G Ab A Bb B".split(" "))
    for (const mode of ["major", "minor"] as const) {
      const { borrowed, pairs } = harmonyColors(key, mode);
      borrowed.forEach(parseChord);
      for (const [dominant, target] of pairs) {
        const a = parseChord(dominant),
          b = parseChord(target);
        assert.equal(a.quality, "7");
        assert.equal((pitchClass(a.root) + 5) % 12, pitchClass(b.root));
      }
    }
});

test("guitar panel shows relative frets and safely handles unfinished chord input", () => {
  assert.match(
    guitarPanel("D:2 Bm7:3", "D", "major"),
    /low to high, mute, mute, open, 2, 3, 2/,
  );
  assert.doesNotMatch(guitarPanel("<img src=x>", "D", "major"), /<img/);
  assert.match(guitarPanel("", "C", "major"), /data-symbol="A7 Dm"/);
});
