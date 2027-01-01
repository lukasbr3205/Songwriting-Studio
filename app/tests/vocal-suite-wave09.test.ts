import test from "node:test";
import assert from "node:assert/strict";

import {
  analyzeVocalPitchTrace,
  correctVocalPitchOffline,
  type PitchCorrectionParams,
} from "../src/audio/vocalPitchEngine.ts";
import {
  applyBreathAttenuationOffline,
  computeMatchedLevelBypassGain,
  createDefaultVocalSuiteSettings,
  generateVocalHarmonyPlan,
  instantiateVocalChainPlugins,
  renderVocalDoublerOffline,
  renderVocalLeadOffline,
  renderVocalHarmonyOffline,
  validateVocalSuiteSettings,
  VOCAL_CHAIN_PRESETS,
  VOCAL_CHAIN_PRESET_IDS,
} from "../src/audio/vocalEffectsEngine.ts";
import { renderVocalSuitePanel } from "../src/studio/vocalSuiteUi.ts";
import { parseProject, type Project } from "../src/storage/project.ts";
import { MemoryProjectStore } from "../src/storage/db.ts";
import { createBackup, restoreBackup } from "../src/storage/backup.ts";
import { buildDeviceCatalog } from "../src/studio/deviceBrowser.ts";
import { TempoMap } from "../src/audio/tempo.ts";
import { defaultPluginRegistry, validateParamsAgainstDefinition } from "../src/audio/plugin/index.ts";

function makeSine(sr: number, sec: number, hz: number, amp = 0.45): Float32Array {
  const n = Math.round(sr * sec);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    out[i] = amp * Math.sin((2 * Math.PI * hz * i) / sr);
  }
  return out;
}

function makeVibrato(sr: number, sec: number, baseHz: number, rateHz = 5.6, depthCents = 32): Float32Array {
  const n = Math.round(sr * sec);
  const out = new Float32Array(n);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const f = baseHz * Math.pow(2, (depthCents * Math.sin(2 * Math.PI * rateHz * t)) / 1200);
    phase += (2 * Math.PI * f) / sr;
    out[i] = 0.42 * Math.sin(phase);
  }
  return out;
}

function makeSlide(sr: number, sec: number, startHz: number, endHz: number): Float32Array {
  const n = Math.round(sr * sec);
  const out = new Float32Array(n);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const frac = i / Math.max(1, n - 1);
    const f = startHz * Math.pow(endHz / startHz, frac);
    phase += (2 * Math.PI * f) / sr;
    out[i] = 0.42 * Math.sin(phase);
  }
  return out;
}

function makeNoise(sr: number, sec: number, amp = 0.08): Float32Array {
  const n = Math.round(sr * sec);
  const out = new Float32Array(n);
  let seed = 1337;
  for (let i = 0; i < n; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    out[i] = ((seed / 0xffffffff) * 2 - 1) * amp;
  }
  return out;
}

function concatBuffers(...parts: Float32Array[]): Float32Array {
  const total = parts.reduce((acc, p) => acc + p.length, 0);
  const out = new Float32Array(total);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}

test("Wave 09: preserves exact CP-06 catalog counts (91 instruments / 24 effects / 68 presets)", () => {
  const cat = buildDeviceCatalog();
  assert.equal(cat.entries.filter((e) => e.kind === "instrument").length, 91);
  assert.equal(defaultPluginRegistry.list().filter((d) => d.kind === "effect").length, 24);
  assert.equal(cat.entries.filter((e) => e.kind === "preset").length, 68);
});

test("Wave 09: pitch trace classifies silence, unvoiced noise, sustained tone, vibrato, and slide accurately + supports Stop abort", () => {
  const sr = 44100;
  const silence = new Float32Array(Math.round(sr * 0.25));
  const noise = makeNoise(sr, 0.25, 0.08);
  const sharpA4 = makeSine(sr, 0.4, 440 * Math.pow(2, 0.35 / 12)); // +35 cents
  const vibA4 = makeVibrato(sr, 0.9, 440, 5.6, 32);
  const slide = makeSlide(sr, 0.4, 330, 392);
  const combined = concatBuffers(silence, noise, sharpA4, vibA4, slide);

  const trace = analyzeVocalPitchTrace(combined, sr, {
    targetMode: "chromatic",
    keyRoot: "C",
    keyMode: "major",
  });

  assert.equal(trace.aborted, false);
  const states = new Set(trace.frames.map((f) => f.state));
  assert.ok(states.has("silence"), "Should detect silence frames");
  assert.ok(states.has("unvoiced"), "Should detect unvoiced noise frames");
  assert.ok(states.has("voiced"), "Should detect steady voiced frames");
  assert.ok(states.has("vibrato"), "Should detect vibrato frames");
  assert.ok(states.has("slide"), "Should detect slide frames");

  // Cooperative Stop / abort mid-analysis
  const signal = { aborted: true };
  const abortedTrace = analyzeVocalPitchTrace(combined, sr, { signal });
  assert.equal(abortedTrace.aborted, true);
  assert.equal(abortedTrace.frames.length, 0);
});

test("Wave 09: opt-in offline pitch correction measurably reduces cents error, preserves duration & unvoiced, and honors bypass/overrides", () => {
  const sr = 44100;
  const noise = makeNoise(sr, 0.2, 0.07);
  const sharpHz = 440 * Math.pow(2, 0.35 / 12); // +35 cents sharp
  const sharp = makeSine(sr, 0.8, sharpHz);
  const input = concatBuffers(noise, sharp);

  const trace = analyzeVocalPitchTrace(input, sr, { targetMode: "chromatic" });

  // Bypass must be bit-exact
  const bypassParams: PitchCorrectionParams = {
    enabled: true,
    amount: 100,
    timeResponseMs: 15,
    toleranceCents: 0,
    maxShiftSemitones: 2,
    bypass: true,
    overrides: {},
  };
  const bypassed = correctVocalPitchOffline(input, sr, trace, bypassParams);
  assert.equal(bypassed.samples.length, input.length);
  assert.equal(bypassed.correctedFrames, 0);
  assert.deepEqual(bypassed.samples, input);

  // Active correction must demonstrably pull pitch closer to 440 Hz
  const activeParams: PitchCorrectionParams = {
    ...bypassParams,
    bypass: false,
  };
  const corrected = correctVocalPitchOffline(input, sr, trace, activeParams);
  assert.equal(corrected.samples.length, input.length, "Duration must remain exact");
  assert.equal(corrected.formantPreserved, false, "Must explicitly flag formantPreserved=false");
  assert.equal(corrected.mode, "offline-render-to-new-take");
  assert.ok(corrected.correctedFrames > 10);
  assert.ok(corrected.unvoicedFramesUntouched > 0);
  assert.ok(
    corrected.measuredBeforeMeanAbsCents > 25,
    `Expected >25c initial error, got ${corrected.measuredBeforeMeanAbsCents}`,
  );
  assert.ok(
    corrected.measuredAfterMeanAbsCents < corrected.measuredBeforeMeanAbsCents - 12,
    `Expected measurable cents reduction: before=${corrected.measuredBeforeMeanAbsCents}, after=${corrected.measuredAfterMeanAbsCents}`,
  );
});

test("Wave 09: stereo doubler, key/chord harmony voice (slash chords + mute), breath attenuation, and 5 Wave 06 vocal chains", () => {
  const sr = 44100;
  const dry = makeSine(sr, 0.6, 261.63); // C4

  // Doubler bypass parity vs active stereo spread
  const dblBypass = renderVocalDoublerOffline(dry, sr, {
    enabled: true,
    delayMs: 20,
    pitchVariationCents: 8,
    stereoSpread: 0.8,
    mix: 0.4,
    bypass: true,
  });
  assert.deepEqual(dblBypass.left, dry);
  assert.deepEqual(dblBypass.right, dry);

  const dblActive = renderVocalDoublerOffline(dry, sr, {
    enabled: true,
    delayMs: 20,
    pitchVariationCents: 10,
    stereoSpread: 0.9,
    mix: 0.45,
    bypass: false,
  });
  let lrDiff = 0;
  for (let i = 2000; i < dry.length; i++) lrDiff += Math.abs(dblActive.left[i] - dblActive.right[i]);
  assert.ok(lrDiff > 5, "Stereo doubler should produce genuine L/R spread");

  // Harmony voice plan & mute silence
  const trace = analyzeVocalPitchTrace(dry, sr, { targetMode: "song-key", keyRoot: "C", keyMode: "major" });
  const plan = generateVocalHarmonyPlan(
    trace,
    "C",
    "major",
    [{ startSec: 0, endSec: 0.6, symbol: "C/E", key: "C", mode: "major" }],
    { enabled: true, interval: "3rd-above", levelDb: -3, muted: false, respectSlashChords: true, respectPhraseBoundaries: true },
  );
  assert.ok(plan.events.length >= 1);
  assert.equal(plan.events[0].targetMidi, 64, "3rd above C4 over C/E should be E4 (MIDI 64)");

  const renderedHarm = renderVocalHarmonyOffline(dry, sr, trace, plan, {
    enabled: true,
    interval: "3rd-above",
    levelDb: -3,
    muted: false,
    respectSlashChords: true,
    respectPhraseBoundaries: true,
  });
  const peakHarm = renderedHarm.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
  assert.ok(peakHarm > 0.05, "Active harmony render should produce audio");

  const mutedHarm = renderVocalHarmonyOffline(dry, sr, trace, plan, {
    enabled: true,
    interval: "3rd-above",
    levelDb: -3,
    muted: true,
    respectSlashChords: true,
    respectPhraseBoundaries: true,
  });
  const peakMuted = mutedHarm.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
  assert.equal(peakMuted, 0, "Muted harmony must output exact silence");

  // Breath attenuation attenuates low-energy unvoiced breath without damaging voiced tone
  const breath = makeNoise(sr, 0.25, 0.04);
  const phrase = concatBuffers(breath, dry);
  const phraseTrace = analyzeVocalPitchTrace(phrase, sr, { targetMode: "chromatic" });
  const deBreathed = applyBreathAttenuationOffline(phrase, sr, phraseTrace, 12);
  let rmsBeforeBreath = 0;
  let rmsAfterBreath = 0;
  for (let i = 1000; i < 9000; i++) {
    rmsBeforeBreath += phrase[i] * phrase[i];
    rmsAfterBreath += deBreathed[i] * deBreathed[i];
  }
  assert.ok(rmsAfterBreath < rmsBeforeBreath * 0.4, "Breath attenuation should reduce unvoiced breath energy");

  // Matched-level bypass gain
  const loudWet = dry.map((x) => x * 2);
  const matchGain = computeMatchedLevelBypassGain(dry, loudWet);
  assert.ok(Math.abs(matchGain - 2.0) < 0.05);

  // All 5 vocal starting chains reuse existing Wave 06 plugin IDs
  assert.equal(VOCAL_CHAIN_PRESET_IDS.length, 5);
  for (const pid of VOCAL_CHAIN_PRESET_IDS) {
    assert.ok(VOCAL_CHAIN_PRESETS[pid]);
    const plugins = instantiateVocalChainPlugins(pid);
    for (const plugin of plugins) {
      const definition = defaultPluginRegistry.get(plugin.typeId);
      assert.ok(definition);
      const validation = validateParamsAgainstDefinition(definition, plugin.params, plugin.stateVersion);
      assert.deepEqual(validation.issues, []);
      assert.deepEqual(validation.params, plugin.params);
    }
    assert.deepEqual(
      plugins.map((p) => p.typeId),
      ["pocket.mix.eq8", "pocket.mix.deesser", "pocket.mix.comp"],
    );
  }
});

test("Wave 09: project persistence & .pocket backup preserve vocalSuite and reset monitoring safely off", async () => {
  const store = new MemoryProjectStore();
  const vs = createDefaultVocalSuiteSettings();
  vs.micConsentGranted = true;
  vs.monitoringEnabled = true; // must reset to false on validate/reload
  vs.chainPreset = "upfront";
  vs.breathAttenuationDb = 9;
  vs.pitchCorrection.overrides[5] = true;
  assert.equal(vs.pitchCorrection.preserveExpression, true);
  const unmarked = structuredClone(vs);
  delete unmarked.pitchCorrection.preserveExpression;
  assert.equal(validateVocalSuiteSettings(unmarked).pitchCorrection.preserveExpression, false);

  const project: Project = {
    version: 2,
    id: crypto.randomUUID(),
    name: "Vocal Suite Roundtrip",
    key: "D",
    mode: "major",
    ppq: 480,
    tempoMap: [{ tick: 0, bpm: 96 }],
    timeSignatures: [{ tick: 0, numerator: 4, denominator: 4 }],
    tracks: [
      {
        id: "trk-vox",
        name: "Lead Vocal",
        kind: "audio",
        instrument: "vocal",
        gainDb: -3,
        pan: 0,
        mute: false,
        solo: false,
        clips: [],
        vocalSuite: vs,
      },
    ],
  };

  const parsed = parseProject(JSON.parse(JSON.stringify(project)));
  const restoredVs = parsed.tracks[0].vocalSuite;
  assert.ok(restoredVs);
  assert.equal(restoredVs.micConsentGranted, false);
  assert.equal(restoredVs.monitoringEnabled, false, "Monitoring must always start OFF on load");
  assert.equal(restoredVs.chainPreset, "upfront");
  assert.equal(restoredVs.breathAttenuationDb, 9);
  assert.equal(restoredVs.pitchCorrection.overrides[5], true);
  assert.equal(restoredVs.pitchCorrection.preserveExpression, true);

  await store.save(parsed);
  const blob = await createBackup(parsed, store);
  const restored = await restoreBackup(blob, store);
  assert.equal(restored.project.tracks[0].vocalSuite?.chainPreset, "upfront");
  assert.equal(restored.project.tracks[0].vocalSuite?.pitchCorrection.preserveExpression, true);
  assert.equal(restored.project.tracks[0].vocalSuite?.monitoringEnabled, false);
});

test("Wave 09: Vocal Suite UI enforces safety defaults, escapes XSS, renders trace/honesty note, and shows mic ownership", () => {
  const settings = validateVocalSuiteSettings({});
  const html = renderVocalSuitePanel({
    trackId: 't-1"><script>alert(1)</script>',
    trackName: "<img src=x onerror=alert(1)>",
    rawTakeId: null,
    settings,
    trace: null,
    harmonyPlan: null,
    playheadSec: 0,
    projectKey: "C",
    projectMode: "major",
    micOwner: "recording",
    micError: { code: "denied", message: "<script>bad()</script>Permission denied" },
    selectedFrameIndex: null,
  });

  assert.ok(!html.includes("<script>"));
  assert.ok(!html.includes("<img src=x"));
  assert.ok(html.includes('data-monitor-enabled="false"'));
  assert.ok(html.includes("Monitoring OFF"));
  assert.ok(html.includes("Mic: Owned by Recording"));
  assert.ok(html.includes('data-vocal-mic-error="denied"'));
  assert.ok(html.includes("data-vocal-honesty-note"));
  assert.ok(html.includes("Formant preservation"));
  assert.ok(html.includes("data-vocal-expression-policy"));
  assert.ok(html.includes('data-act="vocal-stop"'));
});

// Count rising crossings independently of the pitch estimator used for processing.
function measuredHz(signal: Float32Array, sr: number) {
  const times: number[] = [];
  for (let i = Math.round(0.2 * sr); i < signal.length - 0.12 * sr; i++) {
    if (signal[i] <= 0 && signal[i + 1] > 0) times.push(i - signal[i] / (signal[i + 1] - signal[i]));
  }
  return sr * (times.length - 1) / (times.at(-1)! - times[0]);
}

for (const sr of [44100, 48000]) {
  test("Wave 09: independent pitch, stereo lead, muted harmony and RMS comparison at " + sr, () => {
    const input = makeSine(sr, 0.8, 448);
    const original = input.slice();
    const trace = analyzeVocalPitchTrace(input, sr, { targetMode: "chromatic" });
    const settings = createDefaultVocalSuiteSettings();
    const untouched = renderVocalLeadOffline(input, sr, trace, settings);
    assert.deepEqual(untouched.left, input);
    assert.deepEqual(untouched.right, input);
    Object.assign(settings.pitchCorrection, { enabled: true, amount: 100, timeResponseMs: 10 });
    const corrected = renderVocalLeadOffline(input, sr, trace, settings);
    const hz = measuredHz(corrected.left, sr);
    assert.ok(Math.abs(hz - 440) < 0.4, "corrected A4 at " + hz);
    settings.doubler.enabled = true;
    const wet = renderVocalLeadOffline(input, sr, trace, settings);
    const match = computeMatchedLevelBypassGain(input, wet.left, wet.right);
    const dry = input.map(x => x * match);
    assert.notDeepEqual(wet.left, wet.right);
    assert.ok(Math.abs(computeMatchedLevelBypassGain(dry, wet.left, wet.right) - 1) < 0.001);
    assert.deepEqual(input, original);
    assert.equal(wet.left.length, input.length);
    settings.harmony.enabled = true;
    const plan = generateVocalHarmonyPlan(trace, "D", "major", [], settings.harmony);
    const harmony = renderVocalHarmonyOffline(input, sr, trace, plan, settings.harmony);
    const third = measuredHz(harmony, sr);
    // A4 to C#5 over D major, keeping the original 31 cents of expression.
    assert.equal(plan.events[0].targetMidi, 73);
    assert.ok(Math.abs(third - 448 * 2 ** (4 / 12)) < 0.4, "third at " + third);
    settings.harmony.enabled = false;
    assert.ok(renderVocalHarmonyOffline(input, sr, trace, plan, settings.harmony).every(x => x === 0));
  });
}

test("Wave 09: absolute clip offsets and chord/key boundaries, intentional and unvoiced hops", () => {
  const sr = 44100;
  const input = concatBuffers(makeSine(sr, 0.85, 448), makeNoise(sr, 0.2), new Float32Array(sr / 5));
  const trace = analyzeVocalPitchTrace(input, sr, {
    startOffsetSeconds: 2, targetMode: "current-chord",
    tempoMap: new TempoMap([{ tick: 0, bpm: 120 }]),
    chordClips: [{
      kind: "chord", id: "harmony", startTick: 1920, lengthTicks: 960,
      chords: [{ tick: 0, durationTicks: 480, symbol: "D/A" }, { tick: 480, durationTicks: 480, symbol: "F/A" }],
    }],
  });
  assert.equal(trace.frames[0].chordSymbol, "D/A");
  assert.equal(trace.frames[50].chordSymbol, "F/A");
  const settings = createDefaultVocalSuiteSettings();
  settings.pitchCorrection.enabled = true;
  settings.pitchCorrection.overrides[20] = true;
  const lead = correctVocalPitchOffline(input, sr, trace, settings.pitchCorrection);
  for (const f of trace.frames) {
    if (f.index !== 20 && f.state !== "unvoiced" && f.state !== "silence") continue;
    const end = f.startSample + trace.hopSize;
    assert.deepEqual(lead.samples.slice(f.startSample, end), input.slice(f.startSample, end));
  }
  const plan = generateVocalHarmonyPlan(trace, "C", "major", [
    { startSec: 2, endSec: 2.5, symbol: "Dmaj7/A", key: "D" },
    { startSec: 2.5, endSec: 3, symbol: "F/A", key: "F" },
  ], settings.harmony);
  assert.equal(plan.events[0].targetMidi, 73);
  assert.equal(plan.events[1].targetMidi, 72);
  assert.equal(plan.events[0].endSample, plan.events[1].startSample);
});
