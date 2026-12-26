import test from "node:test";
import assert from "node:assert/strict";
import {
  cloneSynthPatch,
  computeAdditiveSpectrum,
  computePreviewSpectrum,
  createBaseSynthPatch,
  explainSynthMacros,
  lfoSyncToHz,
  midiToHz,
  resolveEffectiveSynthParams,
  validateSynthPatch,
} from "../src/audio/synthEngine.ts";
import {
  deleteUserSynthPatch,
  findSynthPresetById,
  getFactorySynthPreset,
  harmonicShapePartials,
  loadUserSynthPatches,
  saveUserSynthPatch,
  SYNTH_FACTORY_PRESETS,
  type StorageLike,
} from "../src/studio/synthPresets.ts";
import { renderSynthPatchEditor } from "../src/studio/synthPatchUi.ts";
import { parseProject, validateProject, type Project } from "../src/storage/project.ts";
import { projectNoteEvents } from "../src/audio/events.ts";
import { buildDeviceCatalog } from "../src/studio/deviceBrowser.ts";
import { defaultPluginRegistry } from "../src/audio/plugin/index.ts";

function makeMemStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => { map.set(k, v); },
  };
}

function makeBaseProject(withSynth = false): Project {
  return {
    version: 2,
    ppq: 480,
    id: "p-w07",
    name: "Wave 07 Synth Test",
    key: "C",
    mode: "major",
    tempoMap: [{ tick: 0, bpm: 120 }],
    timeSignatures: [{ tick: 0, numerator: 4, denominator: 4 }],
    tracks: [
      {
        id: "t-synth",
        name: "Lead Synth",
        kind: "midi",
        instrument: "synth",
        gainDb: -4,
        pan: 0,
        mute: false,
        solo: false,
        ...(withSynth ? { synthPatch: getFactorySynthPreset("factory:warm-keys")! } : {}),
        clips: [
          {
            id: "c1",
            kind: "midi",
            startTick: 0,
            lengthTicks: 1920,
            notes: [
              { tick: 0, durationTicks: 480, pitch: 60, velocity: 96 },
              { tick: 480, durationTicks: 480, pitch: 64, velocity: 112 },
            ],
          },
        ],
      },
    ],
  };
}

test("Wave 07: preserves exact CP-06 registry counts (91 instruments / 24 effects / 68 presets)", () => {
  const { stats, entries } = buildDeviceCatalog();
  const realEffects = defaultPluginRegistry
    .list()
    .filter((d) => !d.metadataOnly && d.kind !== "instrument").length;
  assert.equal(stats.instrumentCount, 91);
  assert.equal(realEffects, 24);
  assert.equal(stats.effectCount, 24);
  assert.equal(stats.presetCount, 68);
  assert.equal(entries.length, 91 + 24 + 68);
});

test("Wave 07: factory presets cover >= 5 original patches across all 4 synth modes", () => {
  assert.ok(SYNTH_FACTORY_PRESETS.length >= 6);
  const modes = new Set(SYNTH_FACTORY_PRESETS.map((p) => p.patch.mode));
  assert.deepEqual([...modes].sort(), ["additive", "fm", "subtractive", "wavetable"]);
  for (const preset of SYNTH_FACTORY_PRESETS) {
    const res = validateSynthPatch(preset.patch);
    assert.equal(res.ok, true, `Factory preset ${preset.id} failed validation: ${res.errors.join(", ")}`);
  }
});

test("Wave 07: project schema backward compatibility and strict synthPatch validation", () => {
  // Legacy CP-06 project without synthPatch round-trips cleanly with synthPatch omitted
  const legacy = makeBaseProject(false);
  const legacyRes = validateProject(legacy);
  assert.equal(legacyRes.ok, true);
  assert.equal("synthPatch" in legacyRes.project.tracks[0], false);

  // Project with synthPatch round-trips through JSON parseProject
  const withPatch = makeBaseProject(true);
  const parsed = parseProject(JSON.stringify(withPatch));
  assert.equal(parsed.tracks[0].synthPatch?.id, "factory:warm-keys");
  assert.equal(parsed.tracks[0].synthPatch?.mode, "subtractive");

  // Invalid synthPatch cases are rejected
  const badMode = structuredClone(withPatch) as unknown as Record<string, unknown>;
  ((badMode.tracks as Record<string, unknown>[])[0].synthPatch as Record<string, unknown>).mode = "granular-unknown";
  assert.equal(validateProject(badMode).ok, false);

  const badCutoff = structuredClone(withPatch) as unknown as Record<string, unknown>;
  ((badCutoff.tracks as Record<string, unknown>[])[0].synthPatch as Record<string, unknown>).filterCutoff = 999999;
  assert.equal(validateProject(badCutoff).ok, false);

  const badFeedback = structuredClone(withPatch) as unknown as Record<string, unknown>;
  ((badFeedback.tracks as Record<string, unknown>[])[0].synthPatch as Record<string, unknown>).fmFeedback = 0.99;
  assert.equal(validateProject(badFeedback).ok, false);
});

test("Wave 07: macro visual & numeric explanations compute exact non-destructive deltas", () => {
  const patch = getFactorySynthPreset("factory:warm-keys")!;
  const neutral = explainSynthMacros(patch);
  assert.equal(neutral.length, 6);
  for (const m of neutral) {
    assert.equal(m.value, 50);
    for (const t of m.targets) {
      assert.ok(Math.abs(t.delta) < 1e-9, `Expected 0 delta at neutral for ${m.id}:${t.param}`);
    }
  }
  patch.macros.brightness = 80;
  patch.macros.space = 75;
  const eff = resolveEffectiveSynthParams(patch);
  assert.ok(eff.filterCutoff > patch.filterCutoff);
  assert.ok(eff.ampRelease > patch.ampEnv.release);
  const shifted = explainSynthMacros(patch);
  const bright = shifted.find((m) => m.id === "brightness")!;
  assert.ok(bright.targets[0].formattedDelta.startsWith("+"));
  // Returning to 50 restores exact base value
  patch.macros.brightness = 50;
  assert.equal(resolveEffectiveSynthParams(patch).filterCutoff, patch.filterCutoff);
});

test("Wave 07: additive Nyquist capping, spectrum preview, LFO sync & deterministic pitch math", () => {
  assert.ok(Math.abs(midiToHz(69) - 440) < 1e-6);
  assert.ok(Math.abs(midiToHz(60) - 261.625565) < 1e-3);
  assert.equal(lfoSyncToHz("1/4", 120), 2);
  assert.equal(lfoSyncToHz("1/8", 120), 4);

  // High fundamental caps upper partials above 0.45 * sampleRate
  const spec = computeAdditiveSpectrum(new Array(16).fill(1), 0, 0, 3000, 44100);
  // k=7 -> 21000 Hz > 0.45 * 44100 (19845 Hz) => must be 0
  assert.equal(spec[6], 0);
  assert.ok(spec[0] > 0);

  for (const mode of ["subtractive", "wavetable", "fm", "additive"] as const) {
    const p = createBaseSynthPatch({ mode });
    const bars = computePreviewSpectrum(p);
    assert.equal(bars.length, 16);
    assert.ok(bars.some((b) => b > 0.1));
  }
  assert.equal(harmonicShapePartials("organ").length, 16);
});

test("Wave 07: user patch save, duplicate onto another track, independent edit, and event propagation", () => {
  const storage = makeMemStorage();
  const base = getFactorySynthPreset("factory:percussive-bell")!;
  base.fmIndex1 = 6.5;
  const saved = saveUserSynthPatch(base, "My Shimmer Bell", storage);
  assert.ok(saved.id.startsWith("user:synth-"));
  assert.equal(saved.dirty, false);

  const loaded = loadUserSynthPatches(storage);
  assert.equal(loaded.length, 1);
  assert.equal(loaded[0].name, "My Shimmer Bell");
  assert.equal(findSynthPresetById(saved.id, storage)?.fmIndex1, 6.5);

  // Duplicate onto a second track and mutate independently
  const proj = makeBaseProject(true);
  proj.tracks[0].synthPatch = cloneSynthPatch(saved);
  const dupTrack = structuredClone(proj.tracks[0]);
  dupTrack.id = "t-synth-2";
  dupTrack.synthPatch!.filterCutoff = 1200;
  proj.tracks.push(dupTrack);

  assert.equal(proj.tracks[0].synthPatch!.filterCutoff, 9200);
  assert.equal(proj.tracks[1].synthPatch!.filterCutoff, 1200);

  // Events carry per-track synthPatch for live & offline parity
  const evs = projectNoteEvents(proj);
  const t1Ev = evs.find((e) => e.trackId === "t-synth");
  const t2Ev = evs.find((e) => e.trackId === "t-synth-2");
  assert.equal(t1Ev?.synthPatch?.filterCutoff, 9200);
  assert.equal(t2Ev?.synthPatch?.filterCutoff, 1200);

  deleteUserSynthPatch(saved.id, storage);
  assert.equal(loadUserSynthPatches(storage).length, 0);
});

test("Wave 07: synth patch editor UI renders XSS-safe controls across all 5 sections", () => {
  const patch = getFactorySynthPreset("factory:harmonic-glass-organ")!;
  for (const section of ["macros", "osc", "filter-env", "mod", "play"] as const) {
    const html = renderSynthPatchEditor({
      trackId: "t1",
      trackName: "<script>alert(1)</script>Synth",
      patch,
      section,
      userPatches: [],
      otherMidiTracks: [],
    });
    assert.ok(!html.includes("<script>"));
    assert.ok(html.includes('data-synth-editor'));
    if (section === "macros") assert.ok(html.includes("data-synth-macro-delta"));
    if (section === "osc") assert.ok(html.includes("data-synth-spectrum-svg"));
    if (section === "mod") assert.ok(html.includes("data-synth-mod-matrix"));
  }
});

test("Wave 07: modulation wheel and channel pressure use normalized MIDI values", async () => {
  const { parseRawMidiMessage } = await import("../src/studio/livePerformance.ts");
  assert.deepEqual(parseRawMidiMessage([0xb2, 1, 127]), { kind: "modWheel", channel: 2, value: 1 });
  assert.deepEqual(parseRawMidiMessage([0xd3, 64]), { kind: "aftertouch", channel: 3, value: 64 / 127 });
  assert.equal(parseRawMidiMessage([0xb0, 1]).kind, "other");
});

test("Wave 07: modulation cannot recursively alter LFO rates or bypass tempo lock", async () => {
  const { supportsModRoute } = await import("../src/audio/synthEngine.ts");
  const patch = createBaseSynthPatch();
  assert.ok(supportsModRoute(patch, "velocity", "lfo1Rate"));
  assert.ok(!supportsModRoute(patch, "lfo1", "lfo1Rate"));
  assert.ok(!supportsModRoute(patch, "velocity", "lfo2Rate"));
  assert.ok(!supportsModRoute(patch, "lfo1", "wtPos"));
  patch.mode = "wavetable";
  assert.ok(supportsModRoute(patch, "filterEnv", "wtPos"));
  assert.ok(!supportsModRoute(patch, "velocity", "fmIndex"));
});

test("Wave 07: preset storage failure is reported without changing the live patch", () => {
  const patch = createBaseSynthPatch({ dirty: true });
  const before = structuredClone(patch);
  assert.throws(() => saveUserSynthPatch(patch, "Lost preset", null), /unavailable/);
  assert.throws(() => saveUserSynthPatch(patch, "Lost preset", {
    getItem: () => null, setItem: () => { throw Error("Quota exceeded"); },
  }), /Quota/);
  assert.deepEqual(patch, before);
});

test("Wave 07: unattached preview offers the first preset and every edit has a label", () => {
  const patch = createBaseSynthPatch({ osc2Wave:"pwm" });
  for (const section of ["macros", "osc", "filter-env", "mod", "play"] as const) {
    const html = renderSynthPatchEditor({
      trackId: "t1", trackName: "Old piano", attached:false,
      patch, section, userPatches: [], otherMidiTracks: [],
    });
    assert.ok(html.includes('Choose a synth preset'));
    if (section === "osc") assert.ok(html.includes('data-synth-param="osc1Pw"'));
    for (const field of html.match(/<(?:input|select)\b[^>]*>/g) ?? []) {
      assert.match(field, /aria-label="/, field);
    }
  }
});
