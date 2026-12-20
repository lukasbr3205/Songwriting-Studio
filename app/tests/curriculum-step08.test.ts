import assert from "node:assert/strict";
import test from "node:test";
import { lessons } from "../src/studio/lessons.ts";
import { workbook } from "../src/studio/curriculum/workbook.ts";
import { WORKBOOK_META } from "../src/studio/curriculum/meta/index.ts";
import { getLessonQuiz } from "../src/studio/curriculum/quizzes/index.ts";
import { quoteForLesson } from "../src/studio/lessonEnrichUi.ts";

const LESSON_IDS = new Set(lessons.map((l) => l.id));
const LENS_ARTISTS = [
  "Jeff Buckley",
  "John Mayer",
  "Daniel Caesar",
  "The Beatles",
  "Bruno Mars",
  "Audioslave",
  "Two Door Cinema Club",
];

test("Step 08 curriculum matrix: all 60 lessons have complete workbook metadata, 10 distinct pages, and valid follow-ups", () => {
  assert.equal(lessons.length, 60);
  for (const l of lessons) {
    const meta = WORKBOOK_META[l.id];
    assert.ok(meta, `Missing WORKBOOK_META for ${l.id}`);
    assert.ok(meta.prerequisite.trim().length > 3, `${l.id} missing prerequisite`);
    assert.ok(meta.listeningQuestion.trim().endsWith("?"), `${l.id} listeningQuestion must be a question`);
    assert.ok(meta.workedExample.trim().length >= 30, `${l.id} workedExample too short`);
    assert.ok(meta.contrast.variable.trim().length >= 5, `${l.id} contrast.variable missing`);
    assert.ok(meta.contrast.versionA.trim().length >= 15, `${l.id} contrast.versionA too short`);
    assert.ok(meta.contrast.versionB.trim().length >= 15, `${l.id} contrast.versionB too short`);
    assert.ok(meta.contrast.hear.trim().length >= 20, `${l.id} contrast.hear too short`);
    assert.ok(meta.contrast.alternative.trim().length >= 15, `${l.id} contrast.alternative too short`);
    assert.ok(meta.instrumentNote.trim().length >= 25, `${l.id} instrumentNote too short`);
    assert.ok(meta.commonMistake.trim().length >= 20, `${l.id} commonMistake too short`);
    assert.equal(meta.rubric.length, 3, `${l.id} must have 3 rubric checks`);
    assert.ok(
      LENS_ARTISTS.some((a) => meta.listeningLens.includes(a)),
      `${l.id} listeningLens should reference one of the approved listening-lens artists`,
    );
    assert.ok(LESSON_IDS.has(meta.followUp.id), `${l.id} followUp.id ${meta.followUp.id} must exist`);
    assert.ok(quoteForLesson(l.id), `${l.id} must have a sourced quote in songcraftLibrary`);

    const pages = workbook(l);
    assert.equal(pages.length, 10, `${l.id} must produce 10 workbook pages`);
    assert.equal(pages[0].prompt, meta.listeningQuestion);
    assert.ok(pages[4].label.includes(meta.contrast.variable));
    assert.equal(pages[8].rows.length, 4, `${l.id} page 9 should show Deliverable + 3 rubric checks`);
  }
});

test("Step 08 path-specific craft & safety: Guitar tuning/string-order/capo/alt grips and Voice & ear vocal comfort", () => {
  for (const l of lessons) {
    const meta = WORKBOOK_META[l.id];
    if (l.category === "Guitar") {
      assert.match(meta.instrumentNote, /EADGBE/i, `${l.id} must state standard tuning`);
      assert.match(meta.instrumentNote, /6E-1e/i, `${l.id} must state string order 6E-1e`);
      assert.match(meta.instrumentNote, /capo/i, `${l.id} must note capo option`);
      assert.match(meta.instrumentNote, /alt/i, `${l.id} must include an alternative grip`);
    }
    if (l.category === "Voice & ear") {
      const combined = JSON.stringify(meta);
      assert.doesNotMatch(
        combined,
        /\b(diagnos|nodule|push harder|force.*belt|guarantee.*range|expand.*octave)\b/i,
        `${l.id} must avoid diagnosis, forceful technique, or guaranteed range claims`,
      );
      assert.match(
        meta.instrumentNote,
        /(easy|comfortable|relaxed|break|rest|stop|discomfort|strain)/i,
        `${l.id} must encourage vocal comfort, breaks, or stopping at discomfort`,
      );
    }
  }
});

test("Step 08 quiz audit (720 questions): zero absolute giveaways, balanced answer indices, and no stock distractor endings", (t) => {
  const endings = new Map<string, Set<string>>();
  const idxCounts = [0, 0, 0, 0];
  let total = 0;
  let correctLongest = 0;
  let extremeLength = 0;

  for (const l of lessons) {
    const qs = getLessonQuiz(l.id);
    assert.equal(qs.length, 12, `${l.id} must have 12 quiz questions`);
    for (const q of qs) {
      total++;
      idxCounts[q.correctIndex]++;
      assert.ok(q.page >= 1 && q.page <= 10, `${q.id} page out of bounds`);
      assert.equal(new Set(q.options.map((o) => o.trim().toLowerCase())).size, 4, `${q.id} duplicate options`);
      assert.ok(q.explanation.trim().length >= 20, `${q.id} missing explanation`);

      const combined = [q.question, ...q.options, q.explanation].join(" ");
      assert.doesNotMatch(
        combined,
        /\b(always|never|guaranteed|must always|avoid note|only way)\b/i,
        `${q.id} contains absolute giveaway phrasing`,
      );

      // Reused filler on wrong choices can make lengths look balanced while
      // identifying the right answer without any knowledge of the material.
      for (const option of q.options) {
        const words = option.toLowerCase().replace(/[.!?]+$/, "").split(/\s+/);
        if (words.length < 6) continue;
        const end = words.slice(-6).join(" ");
        const ids = endings.get(end) ?? new Set<string>();
        ids.add(q.id);
        endings.set(end, ids);
      }

      const lens = q.options.map((o) => o.length);
      const cLen = lens[q.correctIndex];
      const dAvg = lens.filter((_, i) => i !== q.correctIndex).reduce((a, b) => a + b, 0) / 3;
      if (cLen === Math.max(...lens) && lens.filter((x) => x === cLen).length === 1) {
        correctLongest++;
      }
      if (cLen > dAvg * 1.45) {
        extremeLength++;
      }
    }
  }

  assert.equal(total, 720);
  for (const c of idxCounts) {
    assert.equal(c, 180, `Expected exact 180 per answer index, got ${JSON.stringify(idxCounts)}`);
  }
  for (const [end, ids] of endings) {
    assert.ok(ids.size < 5, `Review repeated answer ending in ${ids.size} questions: ${end}`);
  }
  t.diagnostic(`Correct answer uniquely longest: ${correctLongest}/${total}. More than 45% longer than mean distractor: ${extremeLength}/${total}.`);
});
