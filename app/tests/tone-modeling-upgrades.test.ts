import test from "node:test";
import assert from "node:assert/strict";
import {
  AMP_MODEL_IDS,
  CAB_MODEL_IDS,
  DRIVE_MODEL_IDS,
  FUZZ_MODEL_IDS,
  DELAY_MODEL_IDS,
  REVERB_MODEL_IDS,
  newProject,
  parseProject,
  validateProject,
  type Effects,
} from "../src/storage/project.ts";
import { AMP_MODELS, CAB_MODELS, applyExtendedStudioChain, makeTubeCurve } from "../src/audio/ampRack.ts";
import { buildPluginChain } from "../src/audio/plugins.ts";
import { INSTRUMENT_CATALOG } from "../src/audio/instrumentBank.ts";
import { GEAR } from "../src/studio/gear.ts";
import { board, gearMatches, install, output, fxDetails } from "../src/studio/toneBoard.ts";
import { ICONIC_SONG_PRESETS } from "../src/studio/smartSearch/iconicSongPresets.ts";
import { TONE_RECIPES } from "../src/studio/smartSearch/toneRecipes.ts";
import { runSmartSearch, smartSearch, synthesizeCustomRig } from "../src/studio/smartSearch/engine.ts";
import { parseChord } from "../src/theory/chords.ts";
import { lessons } from "../src/studio/lessons.ts";

function makeMockAudioContext() {
  const nodes: { disconnected: boolean; stopped?: boolean }[] = [];
  const mkNode = () => {
    const n = {
      disconnected: false,
      channelCount: 2,
      channelCountMode: "max",
      type: "lowpass",
      oversample: "none",
      curve: null as Float32Array | null,
      buffer: null as unknown,
      gain: { value: 1 },
      frequency: { value: 1000 },
      Q: { value: 1 },
      threshold: { value: -24 },
      knee: { value: 12 },
      ratio: { value: 4 },
      attack: { value: 0.01 },
      release: { value: 0.2 },
      delayTime: { value: 0.25 },
      connect() { return this; },
      disconnect() { this.disconnected = true; },
      start() {},
      stop() { this.stopped = true; },
      stopped: false,
    };
    nodes.push(n);
    return n;
  };
  const ctx = {
    sampleRate: 48000,
    createGain: mkNode,
    createBiquadFilter: mkNode,
    createWaveShaper: mkNode,
    createDynamicsCompressor: mkNode,
    createDelay: mkNode,
    createOscillator: mkNode,
    createConvolver: mkNode,
  } as unknown as BaseAudioContext;
  return { ctx, nodes, input: mkNode() as unknown as AudioNode, output: mkNode() as unknown as AudioNode };
}

test("Expanded amp, cabinet, drive, fuzz, delay, and reverb models validate and round-trip", () => {
  assert.equal(AMP_MODELS.length, AMP_MODEL_IDS.length);
  assert.equal(CAB_MODELS.length, CAB_MODEL_IDS.length);
  assert.ok(AMP_MODEL_IDS.includes("vox-chime"));
  assert.ok(AMP_MODEL_IDS.includes("recto-modern"));
  assert.ok(AMP_MODEL_IDS.includes("dumble-smooth"));
  assert.ok(AMP_MODEL_IDS.includes("jazz-chorus"));

  const project = newProject("tone-upgrades");
  const fullFx: Effects = {
    amp: "recto-modern",
    cabModel: "4x12-v30",
    ampGain: 78,
    drive: 25,
    driveModel: "tube-od",
    fuzz: 60,
    fuzzModel: "octave",
    delayMix: 28,
    delayTime: 0.38,
    delayFeedback: 0.35,
    delayModel: "tape",
    reverb: 34,
    reverbModel: "spring",
    limiter: true,
  };
  project.tracks.push({
    id: "t1",
    name: "Lead",
    kind: "midi",
    instrument: "guitar-highgain",
    gainDb: 0,
    pan: 0,
    mute: false,
    solo: false,
    fx: fullFx,
    clips: [],
  });
  const roundTripped = parseProject(JSON.parse(JSON.stringify(project)));
  assert.deepEqual(roundTripped.tracks[0].fx, fullFx);

  // Reject invalid enum values cleanly
  const bad = JSON.parse(JSON.stringify(project));
  bad.tracks[0].fx.cabModel = "invalid-cab";
  bad.tracks[0].fx.driveModel = "invalid-drive";
  bad.tracks[0].fx.fuzzModel = "invalid-fuzz";
  bad.tracks[0].fx.delayModel = "invalid-delay";
  bad.tracks[0].fx.reverbModel = "invalid-reverb";
  const res = validateProject(bad);
  assert.equal(res.ok, false);
  assert.ok(res.issues.length >= 5);
});

test("Multi-stage DSP chains build and disconnect cleanly for every amp, cab, drive, fuzz, delay, and reverb model", () => {
  const dummyImpulse = () => ({} as AudioBuffer);
  for (const amp of AMP_MODEL_IDS) {
    for (const cabModel of CAB_MODEL_IDS) {
      const { ctx, input, output: out } = makeMockAudioContext();
      const handle = applyExtendedStudioChain(ctx, input, out, {
        amp,
        cabModel,
        ampGain: 72,
        delayMix: 24,
        delayTime: 0.36,
        delayFeedback: 0.32,
        delayModel: "tape",
        limiter: true,
      });
      handle.disconnect();
    }
  }
  for (const driveModel of DRIVE_MODEL_IDS) {
    for (const fuzzModel of FUZZ_MODEL_IDS) {
      for (const reverbModel of REVERB_MODEL_IDS) {
        for (const delayModel of DELAY_MODEL_IDS) {
          const { ctx, input, output: out } = makeMockAudioContext();
          const handle = buildPluginChain(
            ctx,
            input,
            out,
            {
              amp: "vox-chime",
              cabModel: "2x12-open",
              ampGain: 52,
              drive: 42,
              driveModel,
              fuzz: 58,
              fuzzModel,
              delayMix: 24,
              delayTime: 0.35,
              delayModel,
              reverb: 32,
              reverbModel,
              limiter: true,
            },
            dummyImpulse,
          );
          handle.disconnect();
        }
      }
    }
  }
  const curve = makeTubeCurve(0.75, true);
  assert.equal(curve.length, 2049);
  assert.ok(curve.every(Number.isFinite));
});

test("All 25 iconic song presets validate, parse chords, and match cleanly in Smart Search", () => {
  assert.equal(ICONIC_SONG_PRESETS.length, 25);
  const instIds = new Set(INSTRUMENT_CATALOG.map((i) => i.id));
  const lessonIds = new Set(lessons.map((l) => l.id));
  const allIds = new Set(TONE_RECIPES.map((r) => r.id));
  assert.equal(allIds.size, TONE_RECIPES.length, "All tone recipe IDs must be unique");

  const base = newProject("iconic-check");
  for (const recipe of ICONIC_SONG_PRESETS) {
    assert.ok(instIds.has(recipe.instrument), `Invalid instrument ${recipe.instrument} in ${recipe.id}`);
    for (const lid of recipe.lessonIds) {
      assert.ok(lessonIds.has(lid), `Invalid lessonId ${lid} in ${recipe.id}`);
    }
    if (recipe.progression) {
      for (const sym of recipe.progression.split(/\s+/)) {
        assert.doesNotThrow(() => parseChord(sym), `Invalid chord ${sym} in ${recipe.id}`);
      }
    }
    const checkProj = {
      ...base,
      tracks: [
        {
          id: "t1",
          name: recipe.title,
          kind: "midi" as const,
          instrument: recipe.instrument,
          gainDb: 0,
          pan: 0,
          mute: false,
          solo: false,
          fx: recipe.fx,
          clips: [],
        },
      ],
    };
    assert.equal(validateProject(checkProj).ok, true, `Invalid fx in ${recipe.id}`);
  }

  for (const [query, expectedId] of [
    ["Foo Fighters Everlong", "iconic-foo-fighters-everlong"],
    ["Weezer Say It Ain't So", "iconic-weezer-say-it-aint-so"],
    ["Oasis Don't Look Back in Anger", "iconic-oasis-dont-look-back"],
    ["Chris Stapleton Tennessee Whiskey", "iconic-stapleton-tennessee-whiskey"],
    ["Polyphia Playing God", "iconic-polyphia-playing-god"],
  ]) {
    const r = smartSearch(query);
    assert.equal(r.results[0]?.recipe?.id, expectedId, query);
  }
});

test("Smart Search synthesizes multi-gear amp, cab, drive, fuzz, delay, and reverb circuits", () => {
  const voxRig = synthesizeCustomRig("Vox AC30 with Big Muff and spring reverb")!;
  assert.equal(voxRig.amp, "vox-chime");
  assert.equal(voxRig.fx.fuzzModel, "muff");
  assert.equal(voxRig.fx.reverbModel, "spring");

  const rectoRig = synthesizeCustomRig("Dual Rectifier 4x12 V30 with gate")!;
  assert.equal(rectoRig.amp, "recto-modern");
  assert.equal(rectoRig.fx.cabModel, "4x12-v30");
  assert.ok((rectoRig.fx.gate ?? 0) > 0);

  const dumbleRig = synthesizeCustomRig("Dumble with Klon and tape delay 380ms")!;
  assert.equal(dumbleRig.amp, "dumble-smooth");
  assert.equal(dumbleRig.fx.driveModel, "klon-clean");
  assert.equal(dumbleRig.fx.delayModel, "tape");
  assert.equal(dumbleRig.fx.delayTime, 0.38);

  const jcRig = synthesizeCustomRig("JC-120 with shimmer reverb")!;
  assert.equal(jcRig.amp, "jazz-chorus");
  assert.equal(jcRig.fx.reverbModel, "shimmer");

  const octRig = synthesizeCustomRig("Hendrix octavia fuzz")!;
  assert.equal(octRig.fx.fuzzModel, "octave");
});

test("Expanded gear catalog matches new hardware aliases and preserves regression presets", () => {
  assert.ok(GEAR.length >= 78);
  assert.equal(gearMatches("TS-808")[0]?.id, "green-drive");
  assert.equal(gearMatches("Crown Top Boost")[0]?.id, "crown-top-boost");
  assert.equal(gearMatches("Dual Recto Grind")[0]?.id, "dual-recto-grind");
  assert.equal(gearMatches("Gold Centaur")[0]?.id, "gold-centaur");
  assert.equal(gearMatches("Octave Scream")[0]?.id, "octave-scream");
  assert.equal(gearMatches("Space Tape")[0]?.id, "space-tape");
  assert.equal(gearMatches("Tank Spring")[0]?.id, "tank-spring");

  // Verify fxDetails includes cabinet & circuit info cleanly
  const b = board();
  install(b, GEAR.find((g) => g.id === "crown-top-boost")!);
  install(b, GEAR.find((g) => g.id === "gold-centaur")!);
  const details = fxDetails(output(b)).map(([k]) => k).join(" | ");
  assert.match(details, /2x12 Open/);
  assert.match(details, /klon-clean/);

  // Guard core guitar preset regression contracts
  const bluesy = runSmartSearch("Bluesy Guitar").results[0]?.recipe!;
  assert.equal(bluesy.id, "style-bluesy");
  assert.equal(bluesy.fx.drive, 24);
  const dist = runSmartSearch("Distortion Guitar").results[0]?.recipe!;
  assert.equal(dist.id, "style-distortion");
  assert.equal(dist.fx.ampGain, 57);
  assert.equal(dist.fx.drive, 58);
});
