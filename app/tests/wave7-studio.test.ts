import test from "node:test";
import assert from "node:assert/strict";
import {
  INSTRUMENT_CATALOG,
  getGmProgramForInstrument,
  getInstrumentMeta,
  renderInstrumentOptionsHtml,
} from "../src/audio/instrumentBank.ts";
import { GUITAR_VOICE_IDS, isGuitarVoice } from "../src/audio/guitarVoices.ts";
import {
  AMP_MODELS,
  COMP_MODELS,
  STUDIO_FX_PRESETS,
  makeTubeCurve,
} from "../src/audio/ampRack.ts";
import { renderProFxRack, PRO_FX_PRESETS } from "../src/studio/ampRackUi.ts";
import {
  GUIDE_SECTIONS,
  SIGNAL_CHAIN_STEPS,
  FREQUENCY_BANDS,
  filterGuideSections,
} from "../src/studio/guide.ts";
import {
  collectTakesForTrack,
  promoteTake,
  buildCompTrack,
  renderTakeCompPanel,
} from "../src/studio/takeComping.ts";
import {
  createInitialEarLabState,
  generateEarQuestion,
  submitEarAnswer,
  switchEarMode,
  renderEarLabPanel,
  SONGWRITING_SPARKS,
} from "../src/studio/earTrainer.ts";
import {
  FAMOUS_SONGWRITER_QUOTES,
  SONG_STRUCTURE_BLUEPRINTS,
  PROGRESSION_EMOTION_MAP,
  renderSongcraftReferenceSection,
} from "../src/studio/curriculum/songcraftLibrary.ts";
import { parseProgression } from "../src/studio/editing.ts";
import { newProject, parseProject, type Track } from "../src/storage/project.ts";

test("Wave 7 Instrument Bank covers 24 categorized instruments, 6+ guitar models, GM programs, and XSS-safe optgroups", () => {
  assert.ok(INSTRUMENT_CATALOG.length >= 24);
  assert.ok(GUITAR_VOICE_IDS.length >= 6);
  for (const id of GUITAR_VOICE_IDS) assert.equal(isGuitarVoice(id), true);
  assert.equal(isGuitarVoice("piano"), false);

  assert.equal(getGmProgramForInstrument("guitar"), 25);
  assert.equal(getGmProgramForInstrument("guitar-nylon"), 24);
  assert.equal(getGmProgramForInstrument("guitar-clean"), 27);
  assert.equal(getGmProgramForInstrument("guitar-crunch"), 29);
  assert.equal(getGmProgramForInstrument("epiano"), 4);
  assert.equal(getGmProgramForInstrument("organ"), 16);
  assert.equal(getGmProgramForInstrument("synth"), 81);
  assert.equal(getGmProgramForInstrument("strings"), 48);
  assert.equal(getInstrumentMeta("unknown-id").id, "piano");

  const html = renderInstrumentOptionsHtml("guitar-12string", false);
  assert.ok(html.includes("<optgroup"));
  assert.ok(html.includes('value="guitar-12string"'));
  assert.ok(html.includes("selected"));
});

test("Wave 7 Pro Amps, Compressors, EQ, and Extended Studio FX validate, round-trip, and generate finite tube curves", () => {
  assert.ok(AMP_MODELS.length >= 6);
  assert.ok(COMP_MODELS.length >= 3);
  assert.ok(STUDIO_FX_PRESETS.length >= 12);
  assert.ok(PRO_FX_PRESETS.length >= 10);

  const curve = makeTubeCurve(0.8, true);
  assert.ok(curve.length >= 256);
  for (let i = 0; i < curve.length; i++) {
    assert.ok(Number.isFinite(curve[i]), `non-finite curve sample at ${i}`);
  }

  const p = newProject("w7-fx", "Wave 7 FX Test");
  p.tracks.push({
    id: "t1",
    name: "Lead Guitar",
    kind: "midi",
    instrument: "guitar-crunch",
    gainDb: -4,
    pan: -0.2,
    mute: false,
    solo: false,
    fx: {
      amp: "tweed-crunch",
      ampGain: 65,
      compModel: "fet",
      compression: 40,
      compThreshold: -18,
      compRatio: 4,
      hpf: 90,
      lpf: 12000,
      tape: 30,
      delayMix: 25,
      delayTime: 0.35,
      phaser: 15,
      limiter: true,
    },
    clips: [],
  });
  const roundTripped = parseProject(p);
  assert.equal(roundTripped.tracks[0].fx?.amp, "tweed-crunch");
  assert.equal(roundTripped.tracks[0].fx?.compModel, "fet");
  assert.equal(roundTripped.tracks[0].fx?.limiter, true);
  assert.equal(roundTripped.tracks[0].fx?.lpf, 12000);

  const rackHtml = renderProFxRack("t1", '<script>alert(1)</script>', roundTripped.tracks[0].fx as Record<string, unknown>);
  assert.ok(!rackHtml.includes("<script>"));
  assert.ok(rackHtml.includes("./guide.html#amps"));
  assert.ok(rackHtml.includes("./guide.html#compressor"));
  assert.ok(rackHtml.includes("./guide.html#eq"));
});

test("Wave 7 Studio Gear & FX Guide has 20+ plain-English sections, signal chain, frequency map, and search/filtering", () => {
  assert.ok(GUIDE_SECTIONS.length >= 20);
  assert.ok(SIGNAL_CHAIN_STEPS.length >= 6);
  assert.ok(FREQUENCY_BANDS.length >= 5);

  const ids = new Set(GUIDE_SECTIONS.map((s) => s.id));
  for (const required of ["compressor", "eq", "amps", "reverb", "delay", "guitars", "pianos-keys"]) {
    assert.ok(ids.has(required), `Missing required guide section #${required}`);
  }

  const compMatches = filterGuideSections("threshold", "All");
  assert.ok(compMatches.some((s) => s.id === "compressor"));

  const dynOnly = filterGuideSections("", "Dynamics");
  assert.ok(dynOnly.length >= 2);
  assert.ok(dynOnly.every((s) => s.category === "Dynamics"));
});

test("Wave 7 Vocal Comping collects takes, promotes immutably, builds non-overlapping comp tracks, and escapes HTML", () => {
  const tr: Track = {
    id: "vox",
    name: "Lead <Vox>",
    kind: "audio",
    instrument: "audio",
    gainDb: -3,
    pan: 0,
    mute: false,
    solo: false,
    clips: [
      { id: "c1", kind: "audio", startTick: 0, lengthTicks: 1920, audioId: "s1", offsetSeconds: 0 },
      { id: "c2", kind: "audio", startTick: 0, lengthTicks: 1920, audioId: "s2", offsetSeconds: 0 },
    ],
  };

  const takes = collectTakesForTrack(tr);
  assert.equal(takes.length, 2);

  const promoted = promoteTake(tr, "c2");
  assert.notEqual(promoted, tr);
  assert.equal(tr.clips[0].id, "c1"); // input untouched

  const comp = buildCompTrack(
    [tr],
    [
      { startTick: 0, endTick: 960, sourceClipId: "c1", takeNumber: 1 },
      { startTick: 960, endTick: 1920, sourceClipId: "c2", takeNumber: 2 },
    ],
    "comp-1",
    "Vocal Comp",
  );
  assert.equal(comp.clips.length, 2);
  assert.equal(comp.clips[0].startTick, 0);
  assert.equal(comp.clips[0].lengthTicks, 960);
  assert.equal(comp.clips[1].startTick, 960);
  assert.equal(comp.clips[1].lengthTicks, 960);

  const panel = renderTakeCompPanel(tr, new Set(["c2"]), "c2");
  assert.ok(!panel.includes("<Vox>"));
  assert.ok(panel.includes("&lt;Vox&gt;"));
});

test("Wave 7 Interactive Ear Lab and Songcraft Reference Library work cleanly and all progressions parse", () => {
  let state = createInitialEarLabState(42);
  assert.equal(state.mode, "intervals");
  assert.ok(state.current.playback.length > 0);
  assert.ok(state.current.choices.includes(state.current.answer));

  state = submitEarAnswer(state, state.current.answer);
  assert.equal(state.correct, 1);
  assert.equal(state.streak, 1);

  for (const mode of ["intervals", "chords", "progressions", "sparks"] as const) {
    const q = generateEarQuestion(mode, 7);
    assert.ok(q.prompt.length > 0);
    const switched = switchEarMode(state, mode);
    const html = renderEarLabPanel(switched);
    assert.ok(html.includes('data-act="ear-mode"'));
  }

  assert.ok(SONGWRITING_SPARKS.length >= 15);
  assert.ok(FAMOUS_SONGWRITER_QUOTES.length >= 20);
  assert.ok(SONG_STRUCTURE_BLUEPRINTS.length >= 6);
  assert.ok(PROGRESSION_EMOTION_MAP.length >= 10);

  for (const item of PROGRESSION_EMOTION_MAP) {
    const parsed = parseProgression(item.progression);
    assert.ok(parsed.length >= 2, `Progression should parse: ${item.progression}`);
  }

  const refHtml = renderSongcraftReferenceSection(0);
  assert.ok(refHtml.includes("data-act=\"ear-send-progression\""));
});
