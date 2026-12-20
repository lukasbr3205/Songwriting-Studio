import assert from "node:assert/strict";
import test from "node:test";
import {
  answerFetQuestion, createFetSession, getFetCadencesForMode, getFetDegreesForMode,
  nextFetQuestion, updateFetConfig, FET_KEYS,
} from "../src/studio/functionalEarTrainer.ts";
import { renderFunctionalEarPanel } from "../src/studio/functionalEarUi.ts";
import { ALL_LESSON_QUIZZES } from "../src/studio/curriculum/quizzes/index.ts";
import {
  createQuizSession, answerQuizQuestion, renderLessonQuizPanel, nextQuizQuestion,
} from "../src/studio/curriculum/quizzes/quizUi.ts";
import { pitchClass } from "../src/theory/chords.ts";

test("Every lesson balances displayed answer letters and retains the same grading order on review", () => {
  for (const [lesson, questions] of Object.entries(ALL_LESSON_QUIZZES)) {
    let state = createQuizSession(lesson, questions);
    const frequencies = [0, 0, 0, 0];
    const first = questions[0];
    const letters = "ABCD";
    for (const q of questions) {
      const order = state.choiceOrder[q.id];
      assert.deepEqual([...order].sort(), [0, 1, 2, 3]);
      const answer = order.indexOf(q.correctIndex);
      frequencies[answer]++;
      const chosen = q === first ? (answer + 1) % 4 : answer;
      state = answerQuizQuestion(state, q.id, order[chosen]);
      const html = renderLessonQuizPanel(lesson, lesson, questions, state, null);
      assert.match(html, q === first ? new RegExp("Answer " + letters[answer]) : /Correct/);
      state = nextQuizQuestion(state);
    }
    assert.deepEqual(frequencies, [3, 3, 3, 3]);
    const summary = renderLessonQuizPanel(lesson, lesson, questions, state, null);
    const letter = letters[state.choiceOrder[first.id].indexOf(first.correctIndex)];
    assert.ok(summary.includes("Correct answer:</strong> " + letter + ":"));
    assert.ok(summary.includes("11 / 12"));
  }
});

test("Ear trainer covers the entire chromatic set, plays the selected cadence and resolves to the right tonic", () => {
  for (const mode of ["major", "minor"] as const) {
    const activeChromatics = getFetDegreesForMode(mode).chromatic.map(d => d.id);
    for (const fixedKey of FET_KEYS) {
      const tonic = pitchClass(fixedKey);
      for (const cadence of getFetCadencesForMode(mode)) {
        let state = createFetSession({mode, fixedKey, keyMode: "fixed", cadenceId: cadence.id, activeChromatics}, 14);
        while (!state.completed) {
          const q = state.current;
          assert.equal(q.cadenceAndNotePlayback.length, cadence.chordsInC.length + 1);
          assert.equal(q.cadenceAndNotePlayback[0].pitches[0] % 12, tonic);
          assert.equal(q.cadenceAndNotePlayback.at(-2)!.pitches[0] % 12, tonic);
          assert.equal(q.cadenceAndNotePlayback.at(-1)!.pitches[0], q.targetMidi);
          assert.equal(q.resolutionPlayback[0].pitches[0], q.targetMidi);
          assert.equal(q.resolutionPlayback.at(-1)!.pitches[0] % 12, tonic);
          state = nextFetQuestion(answerFetQuestion(state, q.targetDegree.id), q.index + 17);
        }
        assert.equal(state.history.length, 15);
        assert.equal(new Set(state.history.map(h => h.targetId)).size, 12);
      }
    }
  }
});

test("Two-note drills permit repeats, reject inactive answers and preserve extra chromatics", () => {
  let state = createFetSession({activeDegrees: ["2", "5"], activeChromatics: ["#4"]}, 42);
  state = updateFetConfig(state, {includeCommonChromatics: true});
  state = updateFetConfig(state, {includeCommonChromatics: false});
  assert.deepEqual(state.config.activeChromatics, ["#4"]);
  state = updateFetConfig(state, {activeChromatics: []}, 87);
  assert.equal(nextFetQuestion(state), state);
  assert.equal(answerFetQuestion(state, "1"), state);
  const wrong = answerFetQuestion(state, state.current.targetDegree.id === "2" ? "5" : "2");
  const html = renderFunctionalEarPanel(wrong);
  assert.equal(html.match(/data-act="fet-play-resolution"/g)?.length, 1);
  assert.ok(html.includes("How This Note Feels in Key"));
  while (!state.completed) {
    state = nextFetQuestion(answerFetQuestion(state, state.current.targetDegree.id), state.current.index + 52);
  }
  assert.ok(state.history.some((h, i) => h.targetId === state.history[i - 1]?.targetId));
});

test("Changing mode preserves the chosen degree roles and repeated settings preserve progress", () => {
  let state = createFetSession({activeDegrees: ["3", "5"], activeChromatics: ["#4", "b7"]}, 9);
  state = answerFetQuestion(state, state.current.targetDegree.id);
  assert.equal(updateFetConfig(state, {mode: "major"}), state);
  state = updateFetConfig(state, {mode: "minor"});
  assert.deepEqual(state.config.activeDegrees, ["b3", "5"]);
  assert.deepEqual(state.config.activeChromatics, ["#4", "7"]);
  assert.equal(state.bestStreak, 0);
  assert.equal(state.history.length, 0);
  state = updateFetConfig(state, {mode: "major"});
  assert.deepEqual(state.config.activeChromatics, ["#4", "b7"]);
});
