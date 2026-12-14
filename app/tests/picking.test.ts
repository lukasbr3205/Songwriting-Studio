import { test } from "node:test";
import assert from "node:assert/strict";
import { pickNotes, parsePattern, presets } from "../src/studio/picking.ts";
import { LIMITS, PPQ } from "../src/storage/project.ts";

const dMaj7 = [-1, -1, 0, 2, 2, 2];
const open = [0, 0, 0, 0, 0, 0];

test("Pattern parser normalizes whitespace and bass symbols, rejects malformed steps", () => {
  assert.deepEqual(parsePattern("  b+2  3 \na  - 1  "), [
    "B+2",
    "3",
    "A",
    "-",
    "1",
  ]);
  for (const s of [
    "",
    "   ",
    "5+",
    "+1",
    "0",
    "12",
    "7",
    "1++2",
    "1+1",
    "b+B",
    "-+1",
    "x",
    "1 ".repeat(65),
  ])
    assert.throws(() => parsePattern(s), s);
});

test("Physical string order, explicit mutes, skips, pinch, capo, repetitions and partial last step", () => {
  const notes = pickNotes(dMaj7, 2, "6 4 2+1 - 3", 120, 741);
  assert.deepEqual(
    notes.map((n) => [n.tick, n.pitch]),
    [
      [120, 52],
      [240, 63],
      [240, 68],
      [480, 59],
      [720, 52],
    ],
  );
  assert.equal(notes.at(-1)?.durationTicks, 21);
  assert.deepEqual(
    pickNotes(open, 0, "1 2 3 4 5 6", 120, 720).map((n) => n.pitch),
    [64, 59, 55, 50, 45, 40],
  );
  assert.deepEqual(pickNotes(dMaj7, 0, "6 5 -", 120, 720), []);
  assert.deepEqual(pickNotes(Array(6).fill(-1), 0, "B A 1", 120, 720), []);
});

test("Travis picking alternates thumb pitches on the beat across chord shapes", () => {
  for (const [shape, bass, alternate] of [
    [dMaj7, 50, 57],
    [[-1, 3, 2, 0, 1, 0], 48, 52],
    [open, 40, 45],
    [[12, 0, 0, 0, 0, 0], 45, 50],
  ] as const) {
    const notes = pickNotes(
      shape,
      0,
      presets["Travis picking"],
      PPQ / 2,
      4 * PPQ,
    );
    assert.deepEqual(
      [0, 1, 2, 3].map((i) => notes.find((n) => n.tick === PPQ * i)?.pitch),
      [bass, alternate, bass, alternate],
    );
  }
});

test("Custom unisons coalesce and repeated attacks release before retriggering", () => {
  const notes = pickNotes([5, 0, 0, 0, 0, 0], 0, "B+6+5 5", 100, 234);
  assert.deepEqual(
    notes.map((n) => [n.tick, n.pitch, n.durationTicks]),
    [
      [0, 45, 100],
      [100, 45, 100],
      [200, 45, 34],
    ],
  );
});

test("A strum attacks the active strings once and rings to the chord boundary", () => {
  const notes = pickNotes(dMaj7, 0, "strum", 120, 960);
  assert.deepEqual(
    notes.map((n) => n.pitch),
    [50, 57, 61, 66],
  );
  assert.ok(
    notes.every(
      (n, i) =>
        n.tick + n.durationTicks === 960 && (!i || n.tick > notes[i - 1].tick),
    ),
  );
  assert.equal(pickNotes(open, 0, "strum", 120, 1).length, 6);
});

test("Every preset produces valid bounded events even at off-grid lengths", () => {
  for (const pattern of Object.values(presets)) {
    const notes = pickNotes(dMaj7, 3, pattern, 160, 3891);
    assert.ok(notes.length > 0);
    for (const n of notes) {
      assert.ok(
        n.tick >= 0 && n.durationTicks > 0 && n.tick + n.durationTicks <= 3891,
      );
      assert.ok(
        Number.isInteger(n.velocity) && n.velocity > 0 && n.velocity <= 127,
      );
    }
  }
  assert.throws(() => pickNotes(open, 0, "B", 0, 4 * PPQ));
  assert.throws(() => pickNotes(open, 0, "B", 120, 1.25));
  assert.throws(() => pickNotes(open, 0, "1", 1, LIMITS.notesPerClip + 1));
  assert.throws(() => pickNotes([-1, 0], 0, "B", 120, 120));
});
