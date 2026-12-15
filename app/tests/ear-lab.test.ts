import assert from "node:assert/strict";
import test from "node:test";
import {
  CHORD_QUALITY_CATALOG,
  INTERVAL_CATALOG,
  SONGWRITING_SPARKS,
  generateEarQuestion,
  type EarQuestion,
} from "../src/studio/earTrainer.ts";
import { parseProgression } from "../src/studio/editing.ts";
import { parseChord, pitchClass } from "../src/theory/chords.ts";

function checkHarmony(question: EarQuestion) {
  const symbols = parseProgression(question.progression!);
  assert.equal(question.playback.length, symbols.length);
  symbols.forEach((symbol, index) => {
    const chord = parseChord(symbol);
    const { pitches } = question.playback[index];
    assert.equal(Math.min(...pitches) % 12, pitchClass(chord.bass));
    assert.deepEqual(
      new Set(pitches.map(p => p % 12)),
      new Set([...chord.notes, chord.bass].map(pitchClass)),
    );
  });
}

test("Ear Lab plays the interval or chord offered as the correct answer", () => {
  for (let seed = 1; seed <= 100; seed++) {
    for (const direction of ["ascending", "descending", "harmonic"] as const) {
      const q = generateEarQuestion("intervals", seed, { direction });
      const spec = INTERVAL_CATALOG.find(i => i.name === q.answer)!;
      const [a, b] = q.playback.flatMap(ev => ev.pitches);
      assert.equal(b - a, direction === "descending" ? -spec.semitones : spec.semitones);
      assert.equal(q.playback.length, direction === "harmonic" ? 1 : 2);
      assert.ok(q.choices.includes(q.answer));
    }
    const q = generateEarQuestion("chords", seed);
    const spec = CHORD_QUALITY_CATALOG.find(i => i.name === q.answer)!;
    const pitches = q.playback[0].pitches;
    assert.deepEqual(pitches.map(p => p - pitches[0]), spec.intervals);
    assert.ok(q.choices.includes(q.answer));
  }
});

test("all transpositions preserve bass, harmony and the Andalusian descent", () => {
  const ids = new Set<string>();
  for (let seed = 1; seed <= 2000 && ids.size < 70; seed++) {
    const q = generateEarQuestion("progressions", seed);
    if (ids.has(q.id)) continue;
    ids.add(q.id);
    checkHarmony(q);
    if (q.id.startsWith("prg-andalusian-")) {
      const bass = q.playback.map(ev => ev.pitches[0]);
      assert.deepEqual(bass.map(p => p - bass[0]), [0, -2, -4, -5]);
    }
  }
  assert.equal(ids.size, 70);
});

test("every songwriting spark imports and previews four beats per chord at its suggested tempo", () => {
  SONGWRITING_SPARKS.forEach((spark, sparkIndex) => {
    const q = generateEarQuestion("sparks", 1, { sparkIndex });
    checkHarmony(q);
    q.playback.forEach((event, i) => {
      assert.ok(Math.abs(event.offsetSec * spark.tempoBpm / 60 - 4 * i) < 1e-8);
      assert.ok(event.durationSec > 0 && event.durationSec < 240 / spark.tempoBpm);
    });
  });
});
