import assert from "node:assert/strict";
import test from "node:test";
import { smartSearch, synthesizeCustomRig } from "../src/studio/smartSearch/engine.ts";
import { renderSmartSearchModal } from "../src/studio/smartSearch/ui.ts";

test("synthesizeCustomRig respects dry requests and explicit negations", () => {
  const dryDrums = synthesizeCustomRig("dry indie drums");
  assert.ok(dryDrums);
  assert.equal(dryDrums.instrument, "drums");
  assert.equal(dryDrums.fx.hpf, 0);
  assert.equal(dryDrums.fx.reverb, 0);
  assert.equal(dryDrums.fx.delay, 0);
  assert.equal(dryDrums.fx.delayMix, 0);
  assert.equal(dryDrums.fx.chorus, 0);
  assert.doesNotMatch(dryDrums.reasoning, /\d+%\s+studio\s+reverb|\d+\s+ms\s+delay/i);

  const noSpace = synthesizeCustomRig("guitar without reverb or delay");
  assert.ok(noSpace);
  assert.equal(noSpace.fx.reverb, 0);
  assert.equal(noSpace.fx.delay, 0);
  assert.equal(noSpace.fx.delayMix, 0);
  assert.equal(noSpace.fx.delayFeedback, 0);

  const cleanAcoustic = synthesizeCustomRig("clean acoustic guitar without distortion or chorus");
  assert.ok(cleanAcoustic);
  assert.equal(cleanAcoustic.instrument, "guitar");
  assert.equal(cleanAcoustic.amp, "acoustic-preamp");
  assert.equal(cleanAcoustic.fx.drive, 0);
  assert.equal(cleanAcoustic.fx.chorus, 0);
  assert.doesNotMatch(cleanAcoustic.title, /gritty/i);
  assert.doesNotMatch(cleanAcoustic.reasoning, /chorus|harmonic drive/i);

  assert.equal(synthesizeCustomRig("reverb off"), null);
});

test("synthesizeCustomRig avoids contradictory instruments, amps, and effects", () => {
  assert.equal(synthesizeCustomRig("rock organ")?.instrument, "organ");
  assert.equal(synthesizeCustomRig("electric organ")?.instrument, "organ");
  assert.equal(synthesizeCustomRig("blues organ")?.instrument, "organ");
  assert.equal(synthesizeCustomRig("blues rhodes")?.instrument, "epiano");
  assert.equal(synthesizeCustomRig("electric clavinet")?.instrument, "clavinet");

  const rockStrings = synthesizeCustomRig("rock strings");
  assert.equal(rockStrings?.instrument, "strings");
  assert.equal(rockStrings?.amp, "off");

  const heavyBrass = synthesizeCustomRig("heavy brass");
  assert.equal(heavyBrass?.instrument, "brass");
  assert.equal(heavyBrass?.amp, "off");

  const acousticStrings = synthesizeCustomRig("acoustic strings");
  assert.equal(acousticStrings?.instrument, "strings");
  assert.equal(acousticStrings?.amp, "off");

  const grittyAcoustic = synthesizeCustomRig("gritty acoustic guitar");
  assert.equal(grittyAcoustic?.instrument, "guitar");
  assert.equal(grittyAcoustic?.amp, "acoustic-preamp");
  assert.ok((grittyAcoustic?.fx.drive ?? 0) <= 14);

  assert.equal(synthesizeCustomRig("12-string acoustic")?.instrument, "guitar-12string");

  const cleanRock = synthesizeCustomRig("clean rock guitar");
  assert.ok(cleanRock);
  assert.equal(cleanRock.amp, "clean-twin");
  assert.equal(cleanRock.fx.drive, 0);
  assert.doesNotMatch(cleanRock.title, /gritty/i);

  const upright = synthesizeCustomRig("upright bass");
  assert.equal(upright?.instrument, "bass-upright");
  assert.equal(upright?.amp, "acoustic-preamp");

  const subBass = synthesizeCustomRig("808 sub bass");
  assert.equal(subBass?.instrument, "bass-sub");
  assert.equal(subBass?.amp, "off");

  const lofiSub = synthesizeCustomRig("lofi 808 sub bass");
  assert.ok(lofiSub);
  assert.ok((lofiSub.fx.hpf ?? 0) <= 45);

  const lofiDrums = synthesizeCustomRig("lofi drums");
  assert.ok(lofiDrums);
  assert.ok((lofiDrums.fx.hpf ?? 0) <= 60);
  assert.equal(lofiDrums.fx.chorus, 0);

  for (const query of ["solo piano", "solo cello", "solo acoustic guitar"]) {
    const rig = synthesizeCustomRig(query);
    assert.ok(rig, query);
    assert.equal(rig.fx.delay, 0, query);
    assert.equal(rig.fx.delayMix, 0, query);
  }

  const dreamyPad = synthesizeCustomRig("dreamy pad");
  assert.ok(dreamyPad);
  assert.equal(dreamyPad.fx.delay, 0);
  assert.ok((dreamyPad.fx.delayMix ?? 0) > 0);

  const grittyDrums = synthesizeCustomRig("gritty drums");
  assert.ok(grittyDrums);
  assert.equal(grittyDrums.amp, "off");
  assert.ok((grittyDrums.fx.drive ?? 0) > 0);
  assert.doesNotMatch(grittyDrums.reasoning, /direct clean studio signal/i);

  const brightDark = synthesizeCustomRig("bright dark synth");
  assert.ok(brightDark);
  assert.doesNotMatch(brightDark.title, /glassy/i);

  const brightLofi = synthesizeCustomRig("bright lofi piano");
  assert.ok(brightLofi);
  assert.ok((brightLofi.fx.presenceHz ?? 0) < (brightLofi.fx.lpf ?? 20000));
});

test("synthesizer searches and synthesis resolve to real built-in synth entries", () => {
  const synth = smartSearch("synthesizer");
  assert.equal(synth.results[0]?.id, "instrument:synth");
  assert.equal(synth.aiSuggestion, null);

  const guide = smartSearch("synthesizers", { filter: "guide" });
  assert.ok(guide.results.some((item) => item.id === "guide:synths-pads"));

  const lead = smartSearch("synthesizer lead");
  assert.equal(lead.results[0]?.id, "instrument:synth-lead");
  assert.equal(lead.aiSuggestion, null);
  assert.equal(smartSearch("synthesiser pluck").results[0]?.id, "instrument:synth-pluck");

  const rig = synthesizeCustomRig("warm synthesizer");
  assert.ok(rig);
  assert.equal(rig.instrument, "synth");
  assert.equal(rig.amp, "off");
  assert.ok((rig.fx.tape ?? 0) > 0);
});

test("external key requests show only labeled compressor alternatives in the rendered UI", () => {
  for (const query of ["sidechain", "side-chain", "side chaining", "ducking", "sidechain bass", "sidechain compression"]) {
    const res = smartSearch(query);
    assert.deepEqual(res.results.map((r) => r.id), [
      "guide:compressor", "effect:pocket.mix.comp", "effect:pocket.dynamics.comp",
    ], query);
    assert.equal(res.aiSuggestion, null, query);
    assert.equal(synthesizeCustomRig(query), null, query);
    assert.match(renderSmartSearchModal(res, true), /external sidechain routing is unavailable/i);
    for (const result of res.results) assert.match(result.summary, /volume automation/i);
  }
  const effects = smartSearch("sidechain", { filter: "effect", limit: 1 });
  assert.equal(effects.results.length, 1);
  assert.equal(effects.counts.effect, 2);
  const none = smartSearch("sidechain", { effects: [], guideSections: [] });
  assert.equal(none.counts.all, 0);
  assert.match(none.fallbackGuidance ?? "", /external sidechain routing is unavailable/i);
  assert.equal(smartSearch("bass without sidechain").fallbackGuidance, undefined);
  assert.equal(smartSearch("compressor").results[0]?.id, "guide:compressor");
});

test("negated cues do not promote conflicting presets or disappear behind a positive match", () => {
  const request = smartSearch("guitar without reverb or delay", { limit: 200 });
  assert.equal(request.aiSuggestion?.fx.reverb, 0);
  assert.equal(request.aiSuggestion?.fx.delayMix, 0);
  assert.ok(request.results.length > 0);
  for (const result of request.results) {
    assert.ok(!result.fx?.reverb && !result.fx?.delay && !result.fx?.delayMix, result.id);
    assert.ok(!result.recipe?.chain?.devices.some((d) => /reverb|echo/.test(d.typeId)), result.id);
  }
  for (const query of ["piano not guitar", "piano without drums", "classical piano"]) {
    assert.equal(synthesizeCustomRig(query)?.instrument, "piano", query);
  }
  assert.equal(synthesizeCustomRig("funk organ")?.instrument, "organ");
  assert.equal(synthesizeCustomRig("muted strings")?.instrument, "strings");
  assert.equal(smartSearch("reverb off").counts.all, 0);
});

test("explicit exclusions override defaults, mood cues, and explanations", () => {
  const rig = synthesizeCustomRig("warm rock guitar without distortion or tape, no amp, compressor off");
  assert.ok(rig);
  assert.equal(rig.amp, "off");
  assert.equal(rig.fx.ampGain, 0);
  assert.equal(rig.fx.compression, 0);
  assert.equal(rig.fx.compRatio, 1);
  assert.equal(rig.fx.drive, 0);
  assert.equal(rig.fx.tape, 0);
  assert.doesNotMatch(rig.reasoning, /drive|tape|dynamics/i);
  const dry = synthesizeCustomRig("dry dreamy synth lead");
  assert.ok(dry);
  assert.equal(dry.fx.delayMix, 0);
  assert.equal(dry.fx.reverb, 0);
  assert.equal(dry.fx.chorus, 0);
  const echo = synthesizeCustomRig("dry guitar with delay, without reverb");
  assert.ok(echo && echo.fx.delayMix && !echo.fx.reverb);
  assert.doesNotMatch(echo.title, /dry/i);
  assert.deepEqual(synthesizeCustomRig("unprocessed piano")?.fx, { amp: "off", compression: 0, limiter: false });
});
