import test from "node:test";
import assert from "node:assert/strict";

import { lessons } from "../src/studio/lessons.ts";
import { starterProject } from "../src/studio/editing.ts";
import {
  PATH_PROFILES,
  DEFAULT_LESSON_FILTER,
  loadPracticeLabStore,
  savePracticeLabStore,
  resetMemoryPracticeLabForTests,
  getLessonStates,
  updateLessonState,
  setResumePoint,
  setJumpReturnLesson,
  filterLessons,
  suggestNextLesson,
  getExerciseForLesson,
  createMelodyEndingState,
  checkMelodyEndingVariation,
  createHarmonyBassState,
  checkHarmonyBassChange,
  createGuitarVoicingState,
  checkGuitarVoicingChoice,
  computeFingerMoves,
  GUITAR_START_VOICING,
  GUITAR_CANDIDATE_VOICINGS,
  createVoiceChordToneState,
  checkVoiceChordToneMatch,
  getVoiceTargetMidi,
  createLyricsStressState,
  checkLyricsStress,
  createProductionAbState,
  checkProductionAbChoice,
  PRODUCTION_AB_SCENARIOS,
  buildImportPreview,
  addSavedProjectLink,
  resolveProjectLinkStatus,
  relinkSavedProject,
  getPracticeStorageStatus,
} from "../src/studio/practiceLab.ts";
import {
  createFetSession,
  createDefaultFetConfig,
  answerFetQuestion,
  nextFetQuestion,
  restartFetWithMissed,
  updateFetConfig,
  getFetDegreesForMode,
  computeFetStats,
  buildWrongAnswerCoaching,
  buildMistakenComparisonPlayback,
  buildDegree4ComparisonPlayback,
  evaluateSingBackReading,
  createEmptyFetLocalHistory,
  recordFetLocalAttempt,
  buildTargetedReviewPlan,
  startTargetedReviewSession,
} from "../src/studio/functionalEarTrainer.ts";
import { renderFunctionalEarPanel } from "../src/studio/functionalEarUi.ts";

test("Step 09 Practice Lab: all 60 lessons map to valid exercise contracts, 6 paths, filters, and 4 separate states", () => {
  resetMemoryPracticeLabForTests();
  assert.equal(Object.keys(PATH_PROFILES).length, 6);
  assert.equal(lessons.length, 60);

  for (const l of lessons) {
    const spec = getExerciseForLesson(l.id);
    assert.equal(spec.lessonId, l.id);
    assert.ok(spec.title.length > 5);
    assert.ok(spec.listeningQuestion.length > 10);
    assert.ok(spec.deliverable.length > 5);
    assert.ok(spec.hint.length > 5);
  }

  let store = loadPracticeLabStore();
  // Quiz alone must NOT mark assignment complete
  store = updateLessonState(store, "held", { quiz: true });
  const states = getLessonStates(store, "held");
  assert.equal(states.quiz, true);
  assert.equal(states.assignment, false);
  assert.equal(states.practice, false);
  assert.equal(states.reading, false);

  // Resume point and jump-ahead return
  store = setResumePoint(store, "held", "held::harmony-bass");
  store = setJumpReturnLesson(store, "held");
  assert.equal(store.resume?.lessonId, "held");
  assert.equal(store.jumpReturnLessonId, "held");

  const next = suggestNextLesson(lessons, store);
  assert.equal(next.lesson.id, "held");

  // Filters by difficulty, instrument, goal, time
  const guitarFoundation = filterLessons(
    lessons,
    { ...DEFAULT_LESSON_FILTER, difficulty: "Foundation", instrument: "Guitar" },
    store,
  );
  assert.ok(guitarFoundation.length > 0);
  assert.ok(guitarFoundation.every((l) => l.level === "Foundation"));

  const lyricsOnly = filterLessons(
    lessons,
    { ...DEFAULT_LESSON_FILTER, instrument: "No instrument" },
    store,
  );
  assert.ok(lyricsOnly.length > 0);
  assert.ok(lyricsOnly.every((l) => l.category === "Lyrics"));
});

test("Step 09 Practice Lab: all 6 deep interactive path exercises validate mechanics without grading artistic taste", () => {
  // 1. Melody: vary only the ending of a motif
  const mel = createMelodyEndingState();
  assert.equal(checkMelodyEndingVariation(mel).passed, false);
  mel.ending = [62, 64, 67];
  assert.equal(checkMelodyEndingVariation(mel).passed, true);

  // 2. Harmony: hold melody while changing one bass note
  const harm = createHarmonyBassState();
  assert.equal(checkHarmonyBassChange(harm).passed, false);
  harm.selectedBassId = "A";
  assert.equal(checkHarmonyBassChange(harm).passed, true);

  // 3. Guitar: minimum finger movement voicing
  const movesA = computeFingerMoves(GUITAR_START_VOICING.frets, GUITAR_CANDIDATE_VOICINGS[0].frets);
  const movesB = computeFingerMoves(GUITAR_START_VOICING.frets, GUITAR_CANDIDATE_VOICINGS[1].frets);
  assert.equal(movesA, 1);
  assert.ok(movesB > movesA);
  const gtr = createGuitarVoicingState();
  gtr.selectedId = "Am7-barre5";
  assert.equal(checkGuitarVoicingChoice(gtr).passed, false);
  gtr.selectedId = "Am7-open";
  assert.equal(checkGuitarVoicingChoice(gtr).passed, true);

  // 4. Voice & ear: comfortable octave chord tone (no mic required)
  const voice = createVoiceChordToneState();
  voice.octaveShift = -12;
  assert.equal(getVoiceTargetMidi(voice), 52); // E3
  assert.equal(checkVoiceChordToneMatch(voice, "root", "ear-button").passed, false);
  assert.equal(checkVoiceChordToneMatch(voice, "third", "ear-button").passed, true);

  // 5. Lyrics: spoken stresses against beats
  const lyr = createLyricsStressState();
  assert.equal(checkLyricsStress(lyr).passed, false);
  lyr.marked = [0, 4, 8, 9];
  assert.equal(checkLyricsStress(lyr).passed, true);

  // 6. Production: level-matched A/B single change identification
  const prod = createProductionAbState(0);
  prod.selectedId = PRODUCTION_AB_SCENARIOS[1].id;
  assert.equal(checkProductionAbChoice(prod).passed, false);
  prod.selectedId = PRODUCTION_AB_SCENARIOS[0].id;
  assert.equal(checkProductionAbChoice(prod).passed, true);
});

test("Step 09 Practice Lab: isolated import preview, durable project links (found/renamed/duplicated/missing), and storage failure fallback", () => {
  resetMemoryPracticeLabForTests();
  const p1 = starterProject("proj-1", false);
  p1.name = "Autumn Sketch";
  const lesson = lessons.find((l) => l.id === "held")!;
  const preview = buildImportPreview(lesson, p1, 4, 5);
  assert.equal(preview.lessonId, "held");
  assert.equal(preview.targetTempo, p1.tempoMap[0].bpm);
  assert.match(preview.targetRegionLabel, /Bars 5–8/);

  let store = loadPracticeLabStore();
  const added = addSavedProjectLink(store, {
    lessonId: "held",
    lessonTitle: lesson.title,
    projectId: p1.id,
    projectName: p1.name,
    sectionLabel: "Chorus",
    lyricExcerpt: "Waiting in the hallway",
    reflection: "Am7 bass lifted the chorus hook.",
  });
  store = added.store;
  const link = added.link;

  // Found
  assert.equal(resolveProjectLinkStatus(link, [p1], p1).status, "found");

  // Renamed (same ID, new name)
  const p1Renamed = { ...p1, name: "Autumn Sketch v2" };
  assert.equal(resolveProjectLinkStatus(link, [p1Renamed], p1Renamed).status, "renamed");

  // Duplicated (two projects with same name)
  const pDup = { ...starterProject("proj-2", false), name: "Autumn Sketch" };
  assert.equal(resolveProjectLinkStatus(link, [p1, pDup], p1).status, "duplicated");

  // Missing
  const other = { ...starterProject("proj-other", false), name: "Unrelated Song" };
  assert.equal(resolveProjectLinkStatus(link, [other], other).status, "missing");

  // Re-link to active project
  store = relinkSavedProject(store, link.id, other);
  assert.equal(resolveProjectLinkStatus(store.links[0], [other], other).status, "found");

  // Simulate localStorage throwing SecurityError / QuotaExceededError
  const origLS = (globalThis as unknown as { localStorage?: Storage }).localStorage;
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem() { throw new Error("QuotaExceededError"); },
      setItem() { throw new Error("QuotaExceededError"); },
      removeItem() { throw new Error("QuotaExceededError"); },
    },
  });
  try {
    const status = savePracticeLabStore(store);
    assert.equal(status.available, false);
    assert.ok(status.warning && status.warning.length > 10);
    assert.equal(getPracticeStorageStatus().available, false);
  } finally {
    Object.defineProperty(globalThis, "localStorage", { configurable: true, value: origLS });
  }
});

test("Step 09 Functional Ear Trainer: seeded major/minor/chromatic rounds, double-submit guard, contextual coaching, non-leak, sing-back, and local history", () => {
  // 1. Minor mode has natural b3, b6, b7 diatonic with zero duplicate pitch classes and raised 6/7 in chromatics
  const minorDegs = getFetDegreesForMode("minor");
  const allMinorSemis = [...minorDegs.diatonic, ...minorDegs.chromatic].map((d) => d.semitones);
  assert.equal(new Set(allMinorSemis).size, 12);
  assert.ok(minorDegs.diatonic.some((d) => d.id === "b3"));
  assert.ok(minorDegs.diatonic.some((d) => d.id === "b6"));
  assert.ok(minorDegs.diatonic.some((d) => d.id === "b7"));
  assert.ok(minorDegs.chromatic.some((d) => d.id === "7"));
  assert.ok(minorDegs.chromatic.some((d) => d.id === "6"));

  // 2. Seeded all-correct Major round of 15 + double-submission guard + screen-reader non-leak
  let state = createFetSession(createDefaultFetConfig("major"), 42);
  assert.ok(state.current.cadenceOnlyPlayback.length > 0);

  // Non-leak check BEFORE answering: rendered HTML must not reveal target note name or verdict
  const preHtml = renderFunctionalEarPanel(state);
  assert.ok(!preHtml.includes(state.current.targetNoteName), "Target note name leaked before guess");
  assert.ok(!preHtml.includes("fet-feel-popup"), "Feel popup leaked before guess");

  for (let i = 0; i < 15; i++) {
    const targetId = state.current.targetDegree.id;
    const answered = answerFetQuestion(state, targetId);
    // Double submission must be a no-op
    const doubleSub = answerFetQuestion(answered, targetId === "1" ? "2" : "1");
    assert.equal(doubleSub.history.length, answered.history.length);
    assert.equal(doubleSub.lastChoiceId, targetId);
    state = nextFetQuestion(answered, 100 + i);
  }
  assert.equal(state.completed, true);
  assert.equal(computeFetStats(state).accuracy, 100);

  // 3. Seeded mostly-wrong Minor round with custom chromatics + retry missed + local history + targeted review
  let minorState = updateFetConfig(
    createFetSession(createDefaultFetConfig("minor"), 77),
    { activeDegrees: ["1", "b3", "4", "5", "b6"], activeChromatics: ["7", "6"], includeCommonChromatics: false },
    77,
  );
  let history = createEmptyFetLocalHistory();
  for (let i = 0; i < 15; i++) {
    const targetId = minorState.current.targetDegree.id;
    const wrongChoice = targetId === "1" ? "4" : "1";
    const choice = i < 3 ? targetId : wrongChoice;
    minorState = answerFetQuestion(minorState, choice);
    const item = minorState.history[minorState.history.length - 1];
    history = recordFetLocalAttempt(history, item, i >= 5);

    if (!item.correct) {
      const coaching = buildWrongAnswerCoaching(minorState.current, choice);
      assert.ok(coaching.chosenFeel.length > 20);
      assert.ok(coaching.actualTendency.length > 20);
      assert.ok(coaching.chordContext.length > 20);
      assert.ok(coaching.singablePath.length > 10);
      const cmp = buildMistakenComparisonPlayback(minorState.current, choice);
      assert.ok(cmp.mistakenPlayback.length > 1);
      assert.ok(cmp.correctPlayback.length > 1);
    }
    minorState = nextFetQuestion(minorState, 200 + i);
  }
  assert.equal(minorState.completed, true);
  assert.equal(computeFetStats(minorState).correct, 3);
  assert.equal(history.attempts, 15);
  assert.equal(history.firstTryTotal, 5);
  assert.equal(history.repetitions, 10);

  const retryState = restartFetWithMissed(minorState, 300);
  assert.equal(retryState.completed, false);
  assert.equal(retryState.current.index, 0);

  const plan = buildTargetedReviewPlan(history, "minor");
  assert.ok(plan.degreeIds.length >= 2);
  assert.match(plan.reason, /Focused 6-question review/);
  const targeted = startTargetedReviewSession(minorState, history, 400);
  assert.equal(targeted.state.config.sessionLength, 6);

  // 4. Degree 4 over I vs over IV audible comparison
  const d4 = buildDegree4ComparisonPlayback("C");
  assert.ok(d4.overI.length === 3);
  assert.ok(d4.overIV.length === 2);

  // 5. Sing-back evaluator: silence, noisy-mic retry without penalty, octave tolerance
  const silence = evaluateSingBackReading(64, null, 1.0);
  assert.equal(silence.status, "silence");
  const noisy = evaluateSingBackReading(64, { midi: 64, cents: 0, clarity: 0.7 }, 1.1);
  assert.equal(noisy.status, "noisy");
  assert.match(noisy.message, /without penalty/i);
  // Octave below (E3 = 52 vs E4 = 64) should still match!
  const hold1 = evaluateSingBackReading(64, { midi: 52, cents: 5, clarity: 0.94 }, 2.0);
  assert.equal(hold1.status, "holding");
  const hold2 = evaluateSingBackReading(64, { midi: 52, cents: -4, clarity: 0.95 }, 2.15, hold1.hold);
  const hold3 = evaluateSingBackReading(64, { midi: 52, cents: 2, clarity: 0.95 }, 2.35, hold2.hold);
  const hold4 = evaluateSingBackReading(64, { midi: 52, cents: 0, clarity: 0.95 }, 2.55, hold3.hold);
  const matched = evaluateSingBackReading(64, { midi: 52, cents: 0, clarity: 0.95 }, 2.7, hold4.hold);
  assert.equal(matched.status, "matched");
});
