import assert from "node:assert/strict";
import test from "node:test";
import { AMP_MODELS, CABINET_MODELS } from "../src/audio/ampRack.ts";
import {
  parseWavIr,
  prepareIrData,
  generateSyntheticCabinetWav,
  MAX_IR_BYTES,
  MAX_IR_SECONDS,
} from "../src/audio/cabinetIr.ts";
import {
  parseProject,
  newProject,
  effectRanges,
} from "../src/storage/project.ts";
import { projectReferencesAudio } from "../src/storage/db.ts";
import {
  PRO_FX_PRESETS,
  AMP_MODELS as UI_AMP_MODELS,
  CAB_MODELS as UI_CAB_MODELS,
  renderProFxRack,
} from "../src/studio/ampRackUi.ts";

test("Wave 04: Amp & Cabinet catalogs include all 7 amps, 8 cabinets, and 6 playable guitar presets + legacy clean-twin-studio", () => {
  const ampIds = new Set(AMP_MODELS.map((a) => a.id));
  for (const required of [
    "off",
    "clean-twin",
    "blues-breakup",
    "tweed-crunch",
    "brit-stack",
    "modern-high-gain",
    "acoustic-preamp",
    "bass-svt",
  ]) {
    assert.ok(ampIds.has(required as never), `Missing amp model ${required}`);
  }
  for (const opt of UI_AMP_MODELS) {
    assert.ok(ampIds.has(opt.value), `UI amp option ${opt.value} missing from AMP_MODELS`);
  }

  const cabIds = new Set(CABINET_MODELS.map((c) => c.id));
  for (const required of ["auto", "off", "1x12-open", "2x12-open", "4x12-closed", "8x10-bass", "acoustic-di", "custom-ir"]) {
    assert.ok(cabIds.has(required as never), `Missing cabinet model ${required}`);
  }
  assert.equal(UI_CAB_MODELS.length, 8);

  const presetIds = new Set(PRO_FX_PRESETS.map((p) => p.id));
  for (const required of [
    "warm-fingerstyle",
    "glassy-clean",
    "dynamic-blues",
    "bright-indie-rhythm",
    "tight-high-gain",
    "natural-acoustic",
    "clean-twin-studio",
  ]) {
    assert.ok(presetIds.has(required), `Missing preset ${required}`);
  }
});

test("Wave 04: WAV IR parser validates bounds, decodes mono & stereo PCM16, trims silence, resamples, and normalizes", () => {
  const monoWav = generateSyntheticCabinetWav({ sampleRate: 48000, channels: 1, durationSec: 0.08, bright: true });
  const parsedMono = parseWavIr(monoWav);
  assert.equal(parsedMono.ok, true);
  if (!parsedMono.ok) return;
  assert.equal(parsedMono.data.channels.length, 1);
  assert.equal(parsedMono.data.sampleRate, 48000);

  const prepared441 = prepareIrData(parsedMono.data, { targetSampleRate: 44100, normalize: true });
  assert.equal(prepared441.sampleRate, 44100);
  assert.ok(prepared441.channels[0].length > 100);
  assert.ok(prepared441.normalizationGain > 0);

  const stereoWav = generateSyntheticCabinetWav({ sampleRate: 44100, channels: 2, durationSec: 0.06, bright: false });
  const parsedStereo = parseWavIr(stereoWav);
  assert.equal(parsedStereo.ok, true);
  if (!parsedStereo.ok) return;
  assert.equal(parsedStereo.data.channels.length, 2);

  // Reject corrupt / non-WAV
  const bad = parseWavIr(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]).buffer);
  assert.equal(bad.ok, false);

  // Reject oversized buffer
  const huge = new Uint8Array(MAX_IR_BYTES + 16);
  assert.equal(parseWavIr(huge.buffer).ok, false);

  // Reject IR longer than MAX_IR_SECONDS
  const tooLong = generateSyntheticCabinetWav({ sampleRate: 44100, channels: 1, durationSec: MAX_IR_SECONDS + 0.15 });
  assert.equal(parseWavIr(tooLong).ok, false);
});

test("Wave 04: Project persistence, validation, and IndexedDB GC protect cabIrAssetId", () => {
  const proj = newProject("Wave 04 IR Test");
  proj.tracks.push({ id: "t1", name: "Guitar", kind: "audio", instrument: "guitar", gainDb: 0, pan: 0, mute: false, solo: false, clips: [] });
  proj.tracks[0].fx = {
    amp: "modern-high-gain",
    ampInputTrimDb: 3,
    ampGain: 75,
    ampBass: 1.5,
    ampMid: -1,
    ampTreble: 2.5,
    ampMaster: 82,
    ampOutputDb: -2,
    cabModel: "custom-ir",
    cabBypass: false,
    cabMicPos: 40,
    cabIrAssetId: "ir_test123456",
    cabIrName: "vintage-4x12.wav",
    cabIrNormalize: true,
  };

  assert.equal(projectReferencesAudio(proj, "ir_test123456"), true);
  assert.equal(projectReferencesAudio(proj, "ir_unrelated"), false);

  const reparsed = parseProject(JSON.parse(JSON.stringify(proj)));
  assert.equal(reparsed.tracks[0].fx?.amp, "modern-high-gain");
  assert.equal(reparsed.tracks[0].fx?.cabModel, "custom-ir");
  assert.equal(reparsed.tracks[0].fx?.cabIrAssetId, "ir_test123456");
  assert.equal(reparsed.tracks[0].fx?.cabIrName, "vintage-4x12.wav");
  assert.equal(reparsed.tracks[0].fx?.cabIrNormalize, true);
  assert.equal(reparsed.tracks[0].fx?.ampInputTrimDb, 3);
  assert.equal(reparsed.tracks[0].fx?.ampMaster, 82);

  assert.deepEqual(effectRanges.ampInputTrimDb, [-18, 18]);
  assert.deepEqual(effectRanges.ampMaster, [0, 100]);
});

test("Wave 04: Amp & Cabinet Studio UI renders all controls and avoids duplicate presence inputs", () => {
  const html = renderProFxRack("trk_gtr", "Lead Guitar", {
    amp: "blues-breakup",
    ampInputTrimDb: 2,
    ampGain: 50,
    ampBass: 1,
    ampMid: 2,
    ampTreble: 1,
    ampMaster: 80,
    cabModel: "custom-ir",
    cabIrAssetId: "ir_abc",
    cabIrName: "my-cab.wav",
  });
  assert.ok(html.includes('data-amp-clip-led="trk_gtr"'));
  assert.ok(html.includes('data-amp-reset="trk_gtr"'));
  assert.ok(html.includes('data-cab-ir-upload="trk_gtr"'));
  assert.ok(html.includes('data-cab-ir-clear="trk_gtr"'));
  assert.ok(html.includes("my-cab.wav"));
  const presenceMatches = html.match(/data-fx-key="presence"/g) ?? [];
  assert.equal(presenceMatches.length, 1, "Must not duplicate data-fx-key='presence'");
});
