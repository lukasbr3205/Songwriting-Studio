import test from "node:test";
import assert from "node:assert/strict";

import {
  INSTRUMENT_CATALOG,
  getInstrumentMeta,
  getGmProgramForInstrument,
  renderInstrumentOptionsHtml,
} from "../src/audio/instrumentBank.ts";
import { parseProject } from "../src/storage/project.ts";
import { parseProgression } from "../src/studio/editing.ts";
import { lessons } from "../src/studio/lessons.ts";
import { sessions } from "../src/studio/curriculum/sessions.ts";
import { TONE_RECIPES } from "../src/studio/smartSearch/toneRecipes.ts";
import {
  runSmartSearch,
  synthesizeCustomRig,
} from "../src/studio/smartSearch/engine.ts";
import {
  renderSmartSearchModal,
  renderSmartSearchTrigger,
} from "../src/studio/smartSearch/ui.ts";
import {
  filterSounds,
  renderSoundBrowser,
  SOUND_BROWSER_CATEGORIES,
} from "../src/studio/soundBrowser.ts";

test("Wave 9: 90+ studio instrument catalog has unique IDs, valid GM programs, and grouped HTML", () => {
  assert.ok(
    INSTRUMENT_CATALOG.length >= 90,
    `Expected at least 90 instruments, got ${INSTRUMENT_CATALOG.length}`,
  );

  const seen = new Set<string>();
  const categories = new Set<string>();
  for (const inst of INSTRUMENT_CATALOG) {
    assert.ok(inst.id.trim().length > 0, "Instrument ID must be non-empty");
    assert.ok(!seen.has(inst.id), `Duplicate instrument ID: ${inst.id}`);
    seen.add(inst.id);
    assert.ok(inst.label.trim().length > 0, `Missing label for ${inst.id}`);
    assert.ok(inst.description.trim().length > 10, `Short description for ${inst.id}`);
    assert.ok(
      Number.isInteger(inst.gmProgram) && inst.gmProgram >= 0 && inst.gmProgram <= 127,
      `Invalid GM program ${inst.gmProgram} for ${inst.id}`,
    );
    assert.equal(getInstrumentMeta(inst.id).id, inst.id);
    assert.equal(getGmProgramForInstrument(inst.id), inst.gmProgram);
    categories.add(inst.category);
  }

  for (const expectedCat of [
    "Guitars",
    "Plucked & World",
    "Pianos & Keys",
    "Organs",
    "Synths & Pads",
    "Bass",
    "Orchestral",
    "Drums",
  ]) {
    assert.ok(categories.has(expectedCat), `Missing category: ${expectedCat}`);
  }

  const html = renderInstrumentOptionsHtml("guitar-strat-neck", true);
  assert.ok(html.includes('<optgroup label="Guitars">'));
  assert.ok(html.includes('<optgroup label="Plucked &amp; World">'));
  assert.ok(html.includes('<optgroup label="Organs">'));
  assert.ok(html.includes('value="guitar-strat-neck" selected'));
});

test("Wave 9: All 60+ Tone Recipes reference valid instruments, FX, progressions, lessons, and sessions", () => {
  assert.ok(
    TONE_RECIPES.length >= 60,
    `Expected at least 60 tone recipes, got ${TONE_RECIPES.length}`,
  );

  const instIds = new Set(INSTRUMENT_CATALOG.map((i) => i.id));
  const lessonIds = new Set(lessons.map((l) => l.id));
  const sessionIds = new Set(sessions.map((s) => s.id));
  const seenRecipes = new Set<string>();

  for (const recipe of TONE_RECIPES) {
    assert.ok(!seenRecipes.has(recipe.id), `Duplicate recipe ID: ${recipe.id}`);
    seenRecipes.add(recipe.id);

    assert.ok(
      (recipe.instrument === "audio" || instIds.has(recipe.instrument)),
      `Recipe ${recipe.id} references unknown instrument "${recipe.instrument}"`,
    );

    // Validate FX via parseProject round-trip
    const proj = parseProject({
      version: 2,
      id: "recipe-check",
      name: recipe.title,
      key: "C",
      mode: "major",
      ppq: 480,
      tempoMap: [{ tick: 0, bpm: recipe.bpm ?? 100 }],
      timeSignatures: [{ tick: 0, numerator: 4, denominator: 4 }],
      tracks: [
        {
          id: "t1",
          name: recipe.title,
          kind: recipe.instrument === "audio" ? "audio" : "midi",
          instrument: recipe.instrument,
          gainDb: 0,
          pan: 0,
          mute: false,
          solo: false,
          fx: recipe.fx,
          clips: [],
        },
      ],
    });
    assert.equal(proj.tracks[0].instrument, recipe.instrument);
    assert.equal(proj.tracks[0].fx?.amp, recipe.fx.amp, `Recipe ${recipe.id} amp mismatch`);

    if (recipe.progression) {
      const parsed = parseProgression(recipe.progression);
      assert.ok(
        parsed.length >= 2,
        `Recipe ${recipe.id} progression "${recipe.progression}" did not parse cleanly`,
      );
    }

    for (const lid of recipe.lessonIds ?? []) {
      assert.ok(
        lessonIds.has(lid),
        `Recipe ${recipe.id} references unknown lesson ID "${lid}"`,
      );
    }

    for (const sid of recipe.sessionIds ?? []) {
      assert.ok(
        sessionIds.has(sid),
        `Recipe ${recipe.id} references unknown session ID "${sid}"`,
      );
    }
  }
});

test("Wave 9: Smart Search ranks John Mayer Gravity #1 with Strat Neck + Clean Twin rig", () => {
  const res = runSmartSearch("John Mayer Gravity");
  assert.ok(res.results.length > 0, "Expected results for John Mayer Gravity");
  const top = res.results[0];
  assert.equal(top.kind, "recipe");
  assert.match(top.title, /gravity/i);
  assert.match(top.artist ?? "", /john mayer/i);
  assert.equal(top.instrument, "guitar-strat-neck");
  assert.equal(top.fx?.amp, "clean-twin");
  assert.ok((top.fx?.reverb ?? 0) > 0.25);
  assert.ok(top.progression && top.progression.includes("G"));
  assert.ok(res.counts.recipe >= 1);
});

test("Wave 9: Smart Search spans instruments, lessons, sessions, and guide sections", () => {
  const synthRes = runSmartSearch("juno 106 chorus");
  assert.ok(
    synthRes.results.some((r) => r.kind === "instrument" || r.kind === "recipe"),
    "Expected instrument or recipe results for juno 106 chorus",
  );

  const lessonRes = runSmartSearch("chord progressions", "lesson");
  assert.ok(lessonRes.results.length > 0);
  assert.ok(lessonRes.results.every((r) => r.kind === "lesson"));

  const sessionRes = runSmartSearch("mixing compression", "session");
  assert.ok(sessionRes.results.length > 0);
  assert.ok(sessionRes.results.every((r) => r.kind === "session"));

  const guideRes = runSmartSearch("compressor eq", "guide");
  assert.ok(guideRes.results.length > 0);
  assert.ok(guideRes.results.every((r) => r.kind === "guide"));
});

test("Wave 9: Dynamic AI Rig Synthesizer creates valid rigs for novel natural-language prompts", () => {
  const prompts = [
    "dreamy slow acoustic indie ballad",
    "heavy metal scooped high gain lead guitar",
    "warm dusty lofi rhodes neo soul keys",
    "dark cinematic 80s analog synthwave bass",
  ];

  const instIds = new Set(INSTRUMENT_CATALOG.map((i) => i.id));
  for (const prompt of prompts) {
    const rig = synthesizeCustomRig(prompt);
    assert.ok(rig, `Expected synthesized rig for "${prompt}"`);
    assert.ok(
      instIds.has(rig.instrument),
      `Synthesized rig chose unknown instrument "${rig.instrument}" for "${prompt}"`,
    );
    assert.ok(rig.reasoning.length > 10);
    // Validate FX via parseProject
    const proj = parseProject({
      version: 2,
      id: "synth-rig-check",
      name: rig.title,
      key: "C",
      mode: "major",
      ppq: 480,
      tempoMap: [{ tick: 0, bpm: rig.bpm ?? 100 }],
      timeSignatures: [{ tick: 0, numerator: 4, denominator: 4 }],
      tracks: [
        {
          id: "t1",
          name: rig.title,
          kind: "midi",
          instrument: rig.instrument,
          gainDb: 0,
          pan: 0,
          mute: false,
          solo: false,
          fx: rig.fx,
          clips: [],
        },
      ],
    });
    assert.equal(proj.tracks[0].fx?.amp, rig.fx.amp);
  }
});

test("Wave 9: Smart Search UI and Sound Browser escape HTML safely and filter accurately", () => {
  const trigger = renderSmartSearchTrigger();
  assert.ok(trigger.includes('data-act="ss-open"'));

  const xssQuery = '"><script>alert(1)</script>';
  const xssRes = runSmartSearch(xssQuery);
  const modalHtml = renderSmartSearchModal(xssRes, true, '<img src=x onerror=alert(1)>');
  assert.ok(!modalHtml.includes("<script>alert(1)</script>"));
  assert.ok(!modalHtml.includes("<img src=x onerror=alert(1)>"));
  assert.ok(modalHtml.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));

  assert.ok(SOUND_BROWSER_CATEGORIES.includes("All"));
  assert.ok(SOUND_BROWSER_CATEGORIES.includes("Guitars"));
  assert.ok(SOUND_BROWSER_CATEGORIES.includes("Organs"));

  const stratMatches = filterSounds(INSTRUMENT_CATALOG, {
    category: "Guitars",
    query: "strat",
  });
  assert.ok(stratMatches.length >= 1);
  assert.ok(stratMatches.every((m) => m.category === "Guitars"));

  const sbHtml = renderSoundBrowser(
    INSTRUMENT_CATALOG,
    { category: "All", query: '<svg onload=alert(1)>' },
    "guitar-strat-neck",
    '<b>Track</b>',
  );
  assert.ok(!sbHtml.includes("<svg onload=alert(1)>"));
  assert.ok(!sbHtml.includes("<b>Track</b>"));
});

test("Smart Search opens the chosen library item from both the result row and detail pane", () => {
  for (const kind of ["lesson", "session"] as const) {
    const response = runSmartSearch("", kind);
    const selected = response.results[1];
    const id = selected[kind]?.id;
    assert.ok(id && selected.id !== id);
    const modal = renderSmartSearchModal(response, true, "Keys", kind + ":" + selected.id);
    const destinations = Array.from(modal.matchAll(new RegExp('data-' + kind + '="([^"]+)"', 'g')), m => m[1]);
    assert.deepEqual(destinations, [...response.results.map(item => item[kind]?.id), id]);
    assert.equal(modal.split('id="ss-selection-title"').length - 1, 1);
    const rows = modal.split('class="ss-list-pane"')[1].split('<aside')[0];
    assert.equal(rows.match(/tabindex="0"/g)?.length, 2, "Only current selection and its action are tab stops");
    assert.match(rows, /tabindex="0" class="ss-row-select"[^>]*aria-current="true"/);
    assert.match(rows, new RegExp('tabindex="0" class="ss-row-action[^>]*data-' + kind + '="' + id + '"'));
  }
});

test("Smart Search shows the starting tempo change before loading a progression", () => {
  const modal = renderSmartSearchModal(runSmartSearch("John Mayer Gravity"), true, "Keys");
  assert.match(modal, /data-act="ss-load-chords"[^>]*>Load chords and set starting tempo to 62 BPM</);
});
