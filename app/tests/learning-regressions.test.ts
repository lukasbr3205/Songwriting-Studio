import assert from "node:assert/strict";
import test from "node:test";
import {
  answerFetQuestion, buildDegree4ComparisonPlayback, buildWrongAnswerCoaching,
  createEmptyFetLocalHistory, createFetSession, evaluateSingBackReading,
  nextFetQuestion, startTargetedReviewSession,
} from "../src/studio/functionalEarTrainer.ts";
import { renderFunctionalEarPanel } from "../src/studio/functionalEarUi.ts";
import {
  buildLyricsBeatPlayback, getLessonStates, getPracticeStorageStatus, loadPracticeLabStore,
  PRODUCTION_AB_SCENARIOS, resetMemoryPracticeLabForTests, updateLessonState,
} from "../src/studio/practiceLab.ts";

test("degree 4 resolves by a whole step in minor in both the comparison and the coach", () => {
  const state = createFetSession({ mode: "minor", fixedKey: "C" }, 34);
  const coaching = buildWrongAnswerCoaching(state.current, "4");
  assert.match(coaching.chordContext, /whole step above ♭3/);
  const html = renderFunctionalEarPanel(state, { history: createEmptyFetLocalHistory() });
  assert.match(html, /Hear 4 over i \(pulls to ♭3\)/);
  assert.match(html, /Hear 4 over iv \(stable root\)/);
  const { overI, overIV } = buildDegree4ComparisonPlayback("C", "minor");
  assert.deepEqual(overI.map(e => e.pitches), [[48, 60, 63, 67], [65], [63]]);
  assert.deepEqual(overIV.map(e => e.pitches), [[53, 65, 68, 72], [65]]);
  assert.deepEqual(buildDegree4ComparisonPlayback("C").overI[2].pitches, [64]);
});

test("restarting the same targeted review starts a fresh six-question round", () => {
  const history = createEmptyFetLocalHistory();
  const { state } = startTargetedReviewSession(createFetSession(), history, 81);
  const answered = answerFetQuestion(state, state.current.targetDegree.id);
  const fresh = startTargetedReviewSession(answered, history, 82).state;
  assert.equal(fresh.history.length, 0);
  assert.equal(fresh.answered, false);
  let round = fresh;
  for (let i = 0; i < 6; i++) {
    round = nextFetQuestion(answerFetQuestion(round, round.current.targetDegree.id), i + 3);
  }
  assert.equal(round.completed, true);
  assert.match(renderFunctionalEarPanel(round), /Start New 6-Question Set/);
});

test("invalid pitch confidence cannot finish a sing-back hold", () => {
  const ev = evaluateSingBackReading(64, { midi: 64, cents: 0, clarity: NaN }, 1, { start: 0, last: 0.95 });
  assert.equal(ev.status, "silence");
  assert.equal(ev.hold, undefined);
});

test("lyric practice places COR on beat three and moves the pickup ahead of the click", () => {
  const normal = buildLyricsBeatPlayback([0, 4], false);
  const pickup = buildLyricsBeatPlayback([0, 4], true);
  assert.equal(normal[2].offsetSec, normal[5].offsetSec);
  assert.equal(normal[0].offsetSec, normal[4].offsetSec);
  assert.equal(pickup[0].offsetSec - pickup[4].offsetSec, 0.25);
});

test("A/B production exercises isolate bass removal, melody lift and onset delay", () => {
  const [bass, melody, rhythm] = PRODUCTION_AB_SCENARIOS;
  assert.deepEqual(bass.mixB, bass.mixA.map(e => ({ ...e, pitches: e.pitches.slice(1) })));
  assert.deepEqual(melody.mixB, melody.mixA.map(e => ({ ...e, pitches: [...e.pitches.slice(0,-1), 69] })));
  assert.deepEqual(rhythm.mixB, [rhythm.mixA[0], { ...rhythm.mixA[1], offsetSec: 1.15 }]);
});

test("a readable but full browser store cannot roll back this session's practice", () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  resetMemoryPracticeLabForTests();
  let full = false;
  let saved = "";
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    getItem: (key: string) => key === "pr-practice-lab-v1" ? saved : null,
    setItem: (_: string, value: string) => {
      if (full) throw new Error("quota");
      saved = value;
    },
  }});
  try {
    const first = updateLessonState(loadPracticeLabStore(), "held", { reading: true });
    full = true;
    updateLessonState(first, "held", { practice: true });
    const latest = loadPracticeLabStore();
    assert.equal(getLessonStates(latest, "held").practice, true);
    assert.equal(getPracticeStorageStatus().available, false);
    full = false;
    updateLessonState(latest, "held", { assignment: true });
    resetMemoryPracticeLabForTests();
    assert.equal(getLessonStates(loadPracticeLabStore(), "held").practice, true);
  } finally {
    resetMemoryPracticeLabForTests();
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else Reflect.deleteProperty(globalThis, "localStorage");
  }
});
