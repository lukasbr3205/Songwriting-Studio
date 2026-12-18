import assert from "node:assert/strict";
import test from "node:test";
import { parseChord } from "../src/theory/chords.ts";
import { lessonSwitcher } from "../src/studio/sessionLibrary.ts";
import {
  THEORY_CHAPTERS,
  TRANSPOSER_KEYS,
  findExampleById,
  getTheoryRunthroughStats,
  searchTheorySections,
  transposeExampleChords,
} from "../src/studio/theoryRunthrough/index.ts";
import {
  createInitialTheoryState,
  getPlayableExample,
  renderTheoryRunthrough,
} from "../src/studio/theoryRunthrough/ui.ts";
import {
  analyzeVoiceLeading,
  chordTensionScore,
  renderChordInspectorPanel,
  getGuitarVoicingCount,
  getGuitarVoicingMidiPitches,
  renderGuitarFretboardSvg,
  renderPianoKeyboardSvg,
  renderTensionCurveSvg,
} from "../src/studio/theoryRunthrough/visuals.ts";
import {
  CIRCLE_OF_FIFTHS_KEYS,
  SCALE_CATALOG,
  applyReharmTransform,
  getSandboxPalette,
  getSandboxPreset,
  renderCircleOfFifthsLab,
  renderSandboxLab,
  renderScaleExplorerLab,
  transposeSandboxSteps,
  type ReharmTransform,
} from "../src/studio/theoryRunthrough/labs.ts";
import {
  THEORY_QUIZ_QUESTIONS,
  getChapterQuiz,
  getQuizProgressSummary,
  renderChapterQuizPanel,
} from "../src/studio/theoryRunthrough/quizzes.ts";
import { renderMasterCheatSheet } from "../src/studio/theoryRunthrough/cheatsheet.ts";

test("Complete Music Theory Runthrough has 12 ordered, deeply populated chapters", () => {
  assert.equal(THEORY_CHAPTERS.length, 12);
  const chapterIds = new Set<string>();
  const sectionIds = new Set<string>();
  const exampleIds = new Set<string>();

  for (let i = 0; i < THEORY_CHAPTERS.length; i++) {
    const ch = THEORY_CHAPTERS[i];
    assert.equal(ch.number, i + 1, `Chapter index ${i} should have number ${i + 1}`);
    assert.ok(!chapterIds.has(ch.id), `Duplicate chapter id: ${ch.id}`);
    chapterIds.add(ch.id);
    assert.ok(ch.sections.length >= 4, `Chapter ${ch.number} should have at least 4 sections`);
    assert.ok(ch.drills.length >= 3, `Chapter ${ch.number} should have at least 3 drills`);
    assert.ok(ch.keyTakeaways.length >= 3, `Chapter ${ch.number} should have key takeaways`);

    for (const sec of ch.sections) {
      assert.ok(!sectionIds.has(sec.id), `Duplicate section id: ${sec.id}`);
      sectionIds.add(sec.id);
      assert.ok(sec.deepDive.length >= 2, `Section ${sec.id} should have deep-dive paragraphs`);
      assert.ok(sec.examples.length >= 2, `Section ${sec.id} should have at least 2 playable examples`);

      for (const ex of sec.examples) {
        assert.ok(!exampleIds.has(ex.id), `Duplicate example id: ${ex.id}`);
        exampleIds.add(ex.id);
        assert.ok(ex.chords.length >= 2, `Example ${ex.id} should have at least 2 chords`);
        assert.ok(ex.realSongs.length >= 1, `Example ${ex.id} should cite real songs`);
      }
    }
  }

  const stats = getTheoryRunthroughStats();
  assert.equal(stats.chapters, 12);
  assert.ok(stats.sections >= 48, `Expected >= 48 sections, got ${stats.sections}`);
  assert.ok(stats.examples >= 96, `Expected >= 96 playable examples, got ${stats.examples}`);
  assert.ok(stats.drills >= 36, `Expected >= 36 practice drills, got ${stats.drills}`);
});

test("Every progression example chord and drill targetProgression parses cleanly with parseChord", () => {
  for (const ch of THEORY_CHAPTERS) {
    for (const sec of ch.sections) {
      for (const ex of sec.examples) {
        for (const step of ex.chords) {
          assert.doesNotThrow(
            () => parseChord(step.symbol),
            `Unparseable chord symbol "${step.symbol}" in ${ch.id} -> ${sec.id} -> ${ex.id} (${step.roman})`,
          );
        }
      }
    }
    for (const drill of ch.drills) {
      if (!drill.targetProgression) continue;
      const tokens = drill.targetProgression.trim().split(/\s+/).filter(Boolean);
      assert.ok(tokens.length >= 2, `Drill "${drill.title}" should have >= 2 chords`);
      for (const tok of tokens) {
        assert.doesNotThrow(
          () => parseChord(tok),
          `Unparseable drill chord "${tok}" in ${ch.id} -> "${drill.title}"`,
        );
      }
    }
  }
});

test("Live key transposer transposes examples cleanly across all 12 keys", () => {
  const sample = THEORY_CHAPTERS[0].sections[0].examples[0];
  assert.ok(sample, "Expected a sample example");

  for (const key of TRANSPOSER_KEYS) {
    const out = transposeExampleChords(sample, key);
    assert.equal(out.chords.length, sample.chords.length);
    for (const step of out.chords) {
      assert.doesNotThrow(
        () => parseChord(step.symbol),
        `Transposed chord "${step.symbol}" in key ${key} should remain parseable`,
      );
    }
  }

  const playable = getPlayableExample(sample.id, "G");
  assert.ok(playable);
  assert.equal(playable.chords.length, sample.chords.length);
  assert.equal(findExampleById(sample.id)?.id, sample.id);
});

test("Search and difficulty filtering locate Hooktheory II and advanced concepts", () => {
  const secDom = searchTheorySections("secondary dominant");
  assert.ok(secDom.length >= 1, "Should find secondary dominant sections");

  const tritone = searchTheorySections("tritone");
  assert.ok(tritone.length >= 1, "Should find tritone substitution sections");

  const masterclass = searchTheorySections("", "Masterclass");
  assert.ok(masterclass.length >= 3, "Should find Masterclass sections");
});

test("Visuals engine renders piano keyboard, guitar fretboard, voice-leading, tension curve, and chord inspector", () => {
  const symbols = ["C", "Dm7", "G7", "Cmaj9", "F/G", "Bdim7"];
  for (const sym of symbols) {
    const piano = renderPianoKeyboardSvg(sym);
    assert.ok(piano.includes("<svg"), `Piano SVG should render for ${sym}`);
    const guitar = renderGuitarFretboardSvg(sym);
    assert.ok(
      guitar.includes("<svg") || guitar.includes("tr-guitar-fallback"),
      `Guitar visual should render for ${sym}`,
    );
  }

  const vl = analyzeVoiceLeading("G7", "Cmaj7");
  assert.ok(vl, "Expected voice-leading analysis for G7 -> Cmaj7");
  assert.ok(vl.commonTones.length >= 1, "G7 -> Cmaj7 should share at least 1 common tone (G or B)");
  assert.ok(vl.halfStepMoves.length >= 1, "G7 -> Cmaj7 should detect half-step resolution (F -> E)");
  assert.ok(vl.bassMotion.length > 0, "Should describe bass motion");

  const tonicScore = chordTensionScore({ roman: "I", symbol: "C", degree: "1", functionTag: "Tonic" });
  const domScore = chordTensionScore({ roman: "V7", symbol: "G7", degree: "5", functionTag: "Dominant" });
  assert.ok(domScore > tonicScore, `Dominant tension (${domScore}) should exceed Tonic tension (${tonicScore})`);

  const curve = renderTensionCurveSvg([
    { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic" },
    { roman: "IV", symbol: "F", degree: "4", functionTag: "Pre-Dominant" },
    { roman: "V7", symbol: "G7", degree: "5", functionTag: "Dominant" },
    { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic" },
  ]);
  assert.ok(curve.includes("<svg") && curve.includes("<path"), "Tension curve should render SVG path");

  const panel = renderChordInspectorPanel("G7", "V7", "Cmaj7", "Imaj7");
  assert.ok(panel.includes("tr-inspector") && panel.includes("G7") && panel.includes("Cmaj7"));
});

test("Interactive Theory Labs: Circle of Fifths, 14-scale Explorer, and Hookpad Mini Reharmonizer", () => {
  assert.equal(CIRCLE_OF_FIFTHS_KEYS.length, 12);
  for (const keyMeta of CIRCLE_OF_FIFTHS_KEYS) {
    const cofHtml = renderCircleOfFifthsLab(keyMeta.major);
    assert.ok(cofHtml.includes("tr-cof-svg"), `Circle of Fifths should render SVG for ${keyMeta.major}`);
    assert.ok(cofHtml.includes("tr-cof-wedge"), `Circle of Fifths should render clickable wedges for ${keyMeta.major}`);
  }

  assert.equal(SCALE_CATALOG.length, 14);
  for (const scale of SCALE_CATALOG) {
    for (const sym of scale.vampChordsInC) {
      assert.doesNotThrow(
        () => parseChord(sym),
        `Scale "${scale.name}" vamp chord "${sym}" should parse cleanly`,
      );
    }
    const scaleHtml = renderScaleExplorerLab("D", scale.id);
    assert.ok(scaleHtml.includes(scale.name) && scaleHtml.includes("<svg"), `Scale lab should render for ${scale.id}`);
  }

  const palette = getSandboxPalette("G");
  assert.ok(palette.diatonic.length >= 6);
  assert.ok(palette.chromatic.length >= 4);

  const preset = getSandboxPreset("C", "pop");
  assert.ok(preset.length >= 4);
  const transforms: ReharmTransform[] = ["jazz7", "secDom", "tritone", "borrowed", "slashBass", "backdoor"];
  for (const t of transforms) {
    const steps = applyReharmTransform(preset, "C", t);
    assert.ok(steps.length >= 2, `Transform ${t} should return progression steps`);
    for (const step of steps) {
      assert.doesNotThrow(
        () => parseChord(step.symbol),
        `Reharmonizer transform "${t}" produced unparseable chord "${step.symbol}"`,
      );
    }
  }

  const sbHtml = renderSandboxLab("C", preset, "Added 7ths");
  assert.ok(sbHtml.includes("tr-sb-timeline") && sbHtml.includes("tr-sb-reharm-grid"));
});

test("Chapter Mastery Quizzes have 60 valid questions (5 per chapter) with parseable audio chords", () => {
  assert.equal(THEORY_QUIZ_QUESTIONS.length, 60);
  const qIds = new Set<string>();

  for (const ch of THEORY_CHAPTERS) {
    const qs = getChapterQuiz(ch.id);
    assert.equal(qs.length, 5, `Chapter ${ch.id} should have exactly 5 quiz questions`);
    for (const q of qs) {
      assert.ok(!qIds.has(q.id), `Duplicate quiz question id: ${q.id}`);
      qIds.add(q.id);
      assert.ok(q.options.length === 4, `Quiz ${q.id} should have 4 options`);
      assert.ok(q.correctIndex >= 0 && q.correctIndex < q.options.length, `Invalid correctIndex in ${q.id}`);
      assert.ok(q.explanation.length > 10, `Quiz ${q.id} should have an explanation`);
      if (q.audioChords) {
        for (const tok of q.audioChords.trim().split(/\s+/).filter(Boolean)) {
          assert.doesNotThrow(
            () => parseChord(tok),
            `Unparseable quiz audio chord "${tok}" in ${q.id}`,
          );
        }
      }
    }
  }

  const sampleQ = THEORY_QUIZ_QUESTIONS[0];
  const answers = { [sampleQ.id]: sampleQ.correctIndex };
  const summary = getQuizProgressSummary(answers);
  assert.equal(summary.total, 60);
  assert.equal(summary.answered, 1);
  assert.equal(summary.correct, 1);

  const panel = renderChapterQuizPanel(THEORY_CHAPTERS[0].id, 1, answers);
  assert.ok(panel.includes("tr-quiz") && panel.includes("is-correct"));
});

test("Master Cheat Sheet renders and transposes cleanly with parseable chord tokens", () => {
  for (const key of ["Original", "C", "G", "Eb", "F#"] as const) {
    const html = renderMasterCheatSheet(key);
    assert.ok(html.includes("tr-cs-sheet"), `Cheat sheet should render for key ${key}`);
    assert.ok(html.includes("tr-cs-panel"), `Cheat sheet should include panels for key ${key}`);

    for (const m of html.matchAll(/data-symbol="([^"]+)"/g)) {
      const sym = m[1];
      assert.doesNotThrow(() => parseChord(sym), `Cheat sheet chord "${sym}" in key ${key} should parse`);
    }
    for (const m of html.matchAll(/data-chords="([^"]+)"/g)) {
      for (const tok of m[1].trim().split(/\s+/).filter(Boolean)) {
        assert.doesNotThrow(
          () => parseChord(tok),
          `Cheat sheet progression chord "${tok}" in key ${key} should parse`,
        );
      }
    }
  }
});

test("UI rendering supports all 4 sub-views, inspector, bookmarks, notes, lessonSwitcher, and escapes HTML", () => {
  const state = createInitialTheoryState([THEORY_CHAPTERS[0].id]);
  const html = renderTheoryRunthrough(state);
  assert.ok(html.includes("Complete Music Theory Runthrough"));
  assert.ok(html.includes("tr-transpose"));
  assert.ok(html.includes("tr-chord-strip"));
  assert.ok(html.includes("Chapter 1 of 12"));
  assert.ok(html.includes("tr-subnav"));
  assert.ok(html.includes("tr-tension-svg"));
  assert.ok(html.includes("tr-quiz"));
  assert.ok(html.includes("tr-notes-box"));

  // Labs sub-view
  state.subView = "labs";
  state.activeLab = "circle";
  assert.ok(renderTheoryRunthrough(state).includes("tr-cof-svg"));
  state.activeLab = "scales";
  assert.ok(renderTheoryRunthrough(state).includes("tr-scale-stage"));
  state.activeLab = "sandbox";
  assert.ok(renderTheoryRunthrough(state).includes("tr-sb-timeline"));

  // Cheat sheet sub-view
  state.subView = "cheatsheet";
  assert.ok(renderTheoryRunthrough(state).includes("tr-cs-sheet"));

  // Bookmarks sub-view
  state.subView = "bookmarks";
  state.bookmarkedExamples = [THEORY_CHAPTERS[0].sections[0].examples[0].id];
  assert.ok(renderTheoryRunthrough(state).includes("tr-bookmarks-wrap"));

  // Verify XSS escaping on search query
  state.subView = "chapters";
  state.searchQuery = '<img src=x onerror="alert(1)">';
  const searchHtml = renderTheoryRunthrough(state);
  assert.ok(!searchHtml.includes("<img src=x"));
  assert.ok(searchHtml.includes("&lt;img"));

  // Verify lessonSwitcher backward compatibility + new theory tab
  const guidedHtml = lessonSwitcher(false);
  assert.ok(guidedHtml.includes('data-mode="guided" aria-pressed="true"'));
  assert.ok(guidedHtml.includes('data-mode="theory" aria-pressed="false"'));

  const theoryHtml = lessonSwitcher("theory");
  assert.ok(theoryHtml.includes('data-mode="theory" aria-pressed="true"'));
  assert.ok(theoryHtml.includes("Theory Runthrough"));
});

test("Polish upgrades: guitar voicing switcher, Play Scale, Sandbox inspector, Copy/Print, Arpeggio toggle, and persisted preferences", () => {
  const cCount = getGuitarVoicingCount("C");
  assert.ok(cCount >= 1, "C major should have at least 1 guitar voicing");
  const svg0 = renderGuitarFretboardSvg("C", 0);
  const svg1 = renderGuitarFretboardSvg("C", 1);
  assert.ok(svg0.includes("<svg") && svg1.includes("<svg"));

  const insp = renderChordInspectorPanel("G7", "V7", "C", "I", 1, { canPrev: true, canNext: true });
  assert.ok(insp.includes("tr-inspect-prev") && insp.includes("tr-inspect-next"));
  if (getGuitarVoicingCount("G7") > 1) {
    assert.ok(insp.includes("tr-voicing-next"));
  }

  const scaleHtml = renderScaleExplorerLab("D", "dorian");
  assert.ok(scaleHtml.includes('data-act="tr-play-scale"'));

  const preset = getSandboxPreset("C", "axis");
  const sbHtml = renderSandboxLab("C", preset, "Note", true, 0, 0);
  assert.ok(sbHtml.includes("tr-inspector"), "Sandbox should render inline Chord Inspector when a step is inspected");
  assert.ok(sbHtml.includes('data-act="tr-copy-chords"'));

  const csHtml = renderMasterCheatSheet("G");
  assert.ok(csHtml.includes('data-act="tr-print"'));

  const state = createInitialTheoryState({
    completedChapters: [THEORY_CHAPTERS[0].id],
    activeChapterId: THEORY_CHAPTERS[2].id,
    transposeKey: "G",
    instrument: "epiano",
    tempoScale: 0.75,
    voicingStyle: "arp",
  });
  assert.equal(state.activeChapterId, THEORY_CHAPTERS[2].id);
  assert.equal(state.transposeKey, "G");
  assert.equal(state.instrument, "epiano");
  assert.equal(state.tempoScale, 0.75);
  assert.equal(state.voicingStyle, "arp");

  const html = renderTheoryRunthrough(state);
  assert.ok(html.includes("tr-mastery-bar-wrap"));
  assert.ok(html.includes('data-act="tr-voicing-style"'));
  assert.ok(html.includes('data-act="tr-copy-chords"'));
});

test("10/10 polish: exact guitar grip MIDI pitches, Strum Grip button, Sandbox move/beats, and theme-aware SVGs", () => {
  const cPitches = getGuitarVoicingMidiPitches("C", 0);
  assert.ok(cPitches && cPitches.length >= 4, "C major open grip should yield >= 4 sounding MIDI pitches");
  assert.ok(cPitches.every((p) => p >= 40 && p <= 88), "Guitar grip MIDI pitches should lie within playable neck range");

  const insp = renderChordInspectorPanel("G", "V", "C", "I", 0);
  assert.ok(insp.includes('data-act="tr-strum-grip"'), "Guitar pane should expose Strum Grip button");
  assert.ok(insp.includes("var(--tr-svg-bg"), "Guitar fretboard SVG should use theme-aware background token");

  const preset = getSandboxPreset("C", "axis");
  const sbHtml = renderSandboxLab("C", [{ ...preset[0], beats: 2 }, ...preset.slice(1)], "", true, 0, 0);
  assert.ok(sbHtml.includes('data-act="tr-sb-move"'), "Sandbox tiles should expose left/right reorder buttons");
  assert.ok(sbHtml.includes('data-act="tr-sb-beats"'), "Sandbox tiles should expose 2b/4b beat toggle");
  assert.ok(sbHtml.includes('data-act="tr-play-sandbox"'), "Sandbox should use beat-accurate synced playback");
  assert.ok(sbHtml.includes("2b"), "2-beat sandbox step should display 2b badge");
});

test("Bug-fix regressions (#1-#7): Sandbox transposition preserves beats/roman, data-beats export, Stop toggle, roman in getPlayableExample, and theme-aware labs SVGs", () => {
  const custom = [
    { symbol: "C", roman: "I", degree: "1" as const, beats: 2 as const },
    { symbol: "Fm", roman: "iv", degree: "chromatic" as const, beats: 2 as const },
    { symbol: "G7", roman: "V7", degree: "5" as const, beats: 4 as const },
  ];
  const inEb = transposeSandboxSteps(custom, "C", "Eb");
  assert.equal(inEb.length, 3);
  assert.equal(inEb[0].symbol, "Eb");
  assert.equal(inEb[0].beats, 2);
  assert.equal(inEb[1].symbol, "Abm");
  assert.equal(inEb[1].roman, "iv");
  assert.equal(inEb[2].symbol, "Bb7");
  assert.equal(inEb[2].beats, 4);

  const sbPlaying = renderSandboxLab("Eb", inEb, "", true, -1, 0, true);
  assert.ok(sbPlaying.includes('data-beats="2,2,4"'));
  assert.ok(sbPlaying.includes("■ Stop") && sbPlaying.includes("is-playing"));

  const playable = getPlayableExample(THEORY_CHAPTERS[0].sections[0].examples[0].id, "G");
  assert.ok(playable && playable.chords.every((c) => c.roman.length > 0));

  const cofHtml = renderCircleOfFifthsLab("C");
  const scaleHtml = renderScaleExplorerLab("C", "lydian");
  assert.ok(cofHtml.includes("var(--tr-svg-"));
  assert.ok(scaleHtml.includes("var(--tr-piano-white") || scaleHtml.includes("var(--tr-svg-"));
});
