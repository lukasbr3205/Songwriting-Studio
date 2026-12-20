import assert from "node:assert/strict";
import test from "node:test";
import { lessons } from "../src/studio/lessons.ts";
import { ALL_LESSON_QUIZZES, getLessonQuiz } from "../src/studio/curriculum/quizzes/index.ts";
import {
  createQuizSession,
  answerQuizQuestion,
  nextQuizQuestion,
  prevQuizQuestion,
  jumpToQuizQuestion,
  computeQuizSummary,
  retryMissedQuestions,
  renderLessonQuizPanel,
} from "../src/studio/curriculum/quizzes/quizUi.ts";
import {
  FET_CADENCES,
  FET_DEGREE_PRESETS,
  FET_SESSION_LENGTH,
  createFetSession,
  updateFetConfig,
  applyFetPreset,
  toggleFetDegree,
  answerFetQuestion,
  nextFetQuestion,
  restartFetWithMissed,
  getFetDegreesForMode,
  getFetCadencesForMode,
  computeFetStats,
} from "../src/studio/functionalEarTrainer.ts";
import { renderFunctionalEarPanel } from "../src/studio/functionalEarUi.ts";
import { renderEarLabPanel, createInitialEarLabState, switchEarMode } from "../src/studio/earTrainer.ts";

test("Wave 11: All 60 lessons have 10-15 grounded MCQs with 4 options, valid page refs, and explanations", () => {
  assert.equal(lessons.length, 60);
  assert.equal(Object.keys(ALL_LESSON_QUIZZES).length, 60);

  let totalQuestions = 0;
  for (const lesson of lessons) {
    const qs = getLessonQuiz(lesson.id);
    assert.ok(
      qs.length >= 10 && qs.length <= 15,
      `Lesson ${lesson.id} should have 10-15 questions, got ${qs.length}`,
    );
    totalQuestions += qs.length;

    const seenIds = new Set<string>();
    const pagesCovered = new Set<number>();
    for (const q of qs) {
      assert.ok(!seenIds.has(q.id), `Duplicate question ID ${q.id}`);
      seenIds.add(q.id);
      assert.ok(q.page >= 1 && q.page <= 10, `Invalid page ${q.page} on ${q.id}`);
      pagesCovered.add(q.page);
      assert.equal(q.options.length, 4, `${q.id} must have 4 options`);
      assert.equal(new Set(q.options).size, 4, `${q.id} options must be distinct`);
      assert.ok(q.correctIndex >= 0 && q.correctIndex <= 3, `Invalid correctIndex on ${q.id}`);
      assert.ok(q.question.trim().length >= 15, `Question too short on ${q.id}`);
      assert.ok(q.explanation.trim().length >= 25, `Explanation too short on ${q.id}`);
    }
    assert.ok(pagesCovered.size >= 8, `Lesson ${lesson.id} should cover at least 8 of 10 pages`);
  }
  assert.equal(totalQuestions, 720);
});

test("Wave 11: Lesson Quiz session engine, retryMissed, and XSS-safe HTML renderer", () => {
  const qs = getLessonQuiz("held");
  assert.equal(qs.length, 12);

  let session = createQuizSession("held", qs);
  assert.equal(session.currentIndex, 0);
  assert.equal(session.completed, false);

  // Answer Q1 right, Q2 wrong
  session = answerQuizQuestion(session, qs[0].id, qs[0].correctIndex);
  // Second attempt on same question is ignored
  session = answerQuizQuestion(session, qs[0].id, (qs[0].correctIndex + 1) % 4);
  assert.equal(session.answers[qs[0].id], qs[0].correctIndex);

  session = nextQuizQuestion(session);
  assert.equal(session.currentIndex, 1);
  const wrongChoice = ((qs[1].correctIndex + 1) % 4) as 0 | 1 | 2 | 3;
  session = answerQuizQuestion(session, qs[1].id, wrongChoice);

  session = prevQuizQuestion(session);
  assert.equal(session.currentIndex, 0);
  session = jumpToQuizQuestion(session, 11);
  assert.equal(session.currentIndex, 11);

  // Answer remaining 10 questions correctly
  for (let i = 2; i < qs.length; i++) {
    session = answerQuizQuestion(session, qs[i].id, qs[i].correctIndex);
  }
  const summary = computeQuizSummary(session, qs);
  assert.equal(summary.correct, 11);
  assert.equal(summary.missed, 1);
  assert.deepEqual(summary.missedIds, [qs[1].id]);

  // Retry missed creates focused review session
  const missedSession = retryMissedQuestions(session, qs);
  assert.deepEqual(missedSession.questionIds, [qs[1].id]);
  assert.equal(missedSession.reviewMode, "missed");

  // XSS escaping in quiz UI
  const html = renderLessonQuizPanel("held", '<img src=x onerror="alert(1)">', qs, session, null);
  assert.ok(!html.includes("<img src=x"));
  assert.ok(html.includes("&lt;img src=x"));
});

test("Wave 11: Functional Ear Trainer supports Major/Minor cadences, degree presets, and common-first chromatics", () => {
  assert.equal(FET_SESSION_LENGTH, 15);
  assert.ok(getFetCadencesForMode("major").length >= 4);
  assert.ok(getFetCadencesForMode("minor").length >= 4);
  assert.ok(FET_DEGREE_PRESETS.some((p) => p.id === "1-3"));
  assert.ok(FET_DEGREE_PRESETS.some((p) => p.id === "1-4"));
  assert.ok(FET_DEGREE_PRESETS.some((p) => p.id === "4-7"));

  // Chromatics ordered common-first in Major: b3, b6, b7 first
  const majDeg = getFetDegreesForMode("major");
  assert.equal(majDeg.diatonic.length, 7);
  assert.equal(majDeg.chromatic.length, 5);
  assert.deepEqual(
    majDeg.chromatic.slice(0, 3).map((d) => d.id),
    ["b3", "b6", "b7"],
  );

  // Every cadence starts or ends on tonic
  for (const c of FET_CADENCES) {
    assert.ok(c.chordsInC.length >= 3, `Cadence ${c.id} should have >=3 chords`);
    const first = c.chordsInC[0];
    const last = c.chordsInC[c.chordsInC.length - 1];
    assert.ok(
      first.startsWith("C") || last.startsWith("C"),
      `Cadence ${c.id} must start or resolve on tonic C`,
    );
  }

  let st = createFetSession({ mode: "major", keyMode: "fixed", fixedKey: "C" }, 42);
  st = applyFetPreset(st, "4-7", 43);
  assert.deepEqual(st.config.activeDegrees, ["4", "5", "6", "7"]);

  // Toggle common chromatics on
  st = updateFetConfig(st, { includeCommonChromatics: true }, 44);
  assert.ok(st.config.activeChromatics.includes("b3"));
  assert.ok(st.config.activeChromatics.includes("b6"));
  assert.ok(st.config.activeChromatics.includes("b7"));

  // Switch to minor updates cadence cleanly
  st = updateFetConfig(st, { mode: "minor" }, 45);
  assert.ok(st.config.cadenceId.startsWith("min-"));
  st = toggleFetDegree(st, "4", false, 46);
  assert.ok(st.config.activeDegrees.length >= 2);
});

test("Wave 11: Functional Ear Trainer 15-question lifecycle, wrong-answer feel callout, and resolution playback", () => {
  let st = createFetSession({ mode: "major", keyMode: "random" }, 100);
  assert.equal(st.current.total, 15);
  assert.ok(st.current.cadenceAndNotePlayback.length >= 4);
  assert.equal(st.current.noteOnlyPlayback.length, 1);
  assert.ok(st.current.resolutionPlayback.length >= 1);

  // Answer question 1 wrongly and verify feel callout renders in UI
  const wrongId = st.current.targetDegree.id === "1" ? "4" : "1";
  st = answerFetQuestion(st, wrongId);
  assert.equal(st.answered, true);
  assert.equal(st.lastCorrect, false);

  const wrongHtml = renderFunctionalEarPanel(st);
  assert.ok(wrongHtml.includes(st.current.targetDegree.feelTitle));
  assert.ok(wrongHtml.includes("fet-play-resolution"));

  // Complete all 15 questions
  for (let i = 1; i < 15; i++) {
    st = nextFetQuestion(st, 100 + i);
    st = answerFetQuestion(st, st.current.targetDegree.id);
  }
  st = nextFetQuestion(st, 200);
  assert.equal(st.completed, true);

  const stats = computeFetStats(st);
  assert.equal(stats.answered, 15);
  assert.equal(stats.correct, 14);
  assert.equal(stats.missedIds.length, 1);

  // Restart focusing on missed degrees
  const retry = restartFetWithMissed(st, 300);
  assert.equal(retry.completed, false);
  assert.equal(retry.history.length, 0);

  // Ear Lab host renders Functional Ear tab cleanly
  const ear = switchEarMode(createInitialEarLabState(1), "functional");
  const hostHtml = renderEarLabPanel(ear, renderFunctionalEarPanel(retry));
  assert.ok(hostHtml.includes("Functional Ear"));
  assert.ok(hostHtml.includes("fet-play-full"));
});
