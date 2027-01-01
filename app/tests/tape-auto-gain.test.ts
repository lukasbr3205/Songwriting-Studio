import assert from "node:assert/strict";
import test from "node:test";
import { applyExtendedStudioChain, computeTapeAutoGain } from "../src/audio/ampRack.ts";
import { buildPluginChain } from "../src/audio/plugins.ts";
import { defaultProjectMixer, newProject, parseProject, validateProject } from "../src/storage/project.ts";
import { renderProFxRack } from "../src/studio/ampRackUi.ts";

interface MockGain {
  gain: { value: number };
  connect: (dest: unknown) => unknown;
  disconnect: () => void;
}

function makeMockAudioContext() {
  const gains: MockGain[] = [];
  const makeNode = () => ({
    type: "",
    frequency: { value: 0 },
    Q: { value: 0 },
    gain: { value: 1 },
    curve: null as Float32Array | null,
    oversample: "none",
    connect: (dest: unknown) => dest,
    disconnect: () => {},
  });
  const ctx = {
    sampleRate: 48000,
    createGain: () => {
      const node: MockGain = {
        gain: { value: 1 },
        connect: (dest: unknown) => dest,
        disconnect: () => {},
      };
      gains.push(node);
      return node;
    },
    createBiquadFilter: makeNode,
    createWaveShaper: makeNode,
  };
  return {
    ctx: ctx as unknown as BaseAudioContext,
    input: makeNode() as unknown as AudioNode,
    output: makeNode() as unknown as AudioNode,
    gains,
  };
}

test("tapeAutoGain persists on tracks and buses while keeping undefined as legacy default", () => {
  const legacy = newProject("Legacy Tape");
  legacy.tracks.push({
    id: "t1",
    name: "Guitar",
    kind: "audio",
    instrument: "guitar",
    gainDb: 0,
    pan: 0,
    mute: false,
    solo: false,
    clips: [],
    fx: { tape: 60 },
  });
  const reparsedLegacy = parseProject(JSON.parse(JSON.stringify(legacy)));
  assert.equal(reparsedLegacy.tracks[0].fx?.tapeAutoGain, undefined);
  assert.equal(Object.hasOwn(reparsedLegacy.tracks[0].fx ?? {}, "tapeAutoGain"), false);

  const mixer = defaultProjectMixer();
  const proj = newProject("Opt-In Tape Auto-Gain");
  proj.tracks.push({
    id: "t1",
    name: "Guitar",
    kind: "audio",
    instrument: "guitar",
    gainDb: 0,
    pan: 0,
    mute: false,
    solo: false,
    clips: [],
    fx: { tape: 60, tapeAutoGain: true },
  });
  proj.mixer = {
    group: { ...mixer.group, fx: { tape: 45, tapeAutoGain: true } },
    room: { ...mixer.room, fx: { ...mixer.room.fx, tape: 30, tapeAutoGain: false } },
    delay: mixer.delay,
    master: { ...mixer.master, fx: { tape: 20, tapeAutoGain: true } },
  };
  const reparsed = parseProject(JSON.parse(JSON.stringify(proj)));
  assert.equal(reparsed.tracks[0].fx?.tapeAutoGain, true);
  assert.equal(reparsed.mixer?.group?.fx?.tapeAutoGain, true);
  assert.equal(reparsed.mixer?.room?.fx?.tapeAutoGain, false);
  assert.equal(reparsed.mixer?.master?.fx?.tapeAutoGain, true);

  const badTrack = JSON.parse(JSON.stringify(proj));
  badTrack.tracks[0].fx.tapeAutoGain = "yes";
  const trackRes = validateProject(badTrack);
  assert.equal(trackRes.ok, false);
  if (!trackRes.ok) {
    assert.ok(trackRes.issues.some((i) => i.includes("tracks[0].fx.tapeAutoGain")));
  }

  const badBus = JSON.parse(JSON.stringify(proj));
  badBus.mixer.group.fx.tapeAutoGain = 1;
  const busRes = validateProject(badBus);
  assert.equal(busRes.ok, false);
  if (!busRes.ok) {
    assert.ok(busRes.issues.some((i) => i.includes("mixer.group.fx.tapeAutoGain")));
  }
});

test("applyExtendedStudioChain and buildPluginChain respect saved tapeAutoGain flag", () => {
  const tapePct = 60;
  const legacyTrim = 1 / (1 + (tapePct / 100) * 0.45 * 22);
  const autoTrim = computeTapeAutoGain(tapePct);
  assert.ok(autoTrim > legacyTrim);
  assert.ok(autoTrim <= 1.0);

  const directLegacy = makeMockAudioContext();
  applyExtendedStudioChain(directLegacy.ctx, directLegacy.input, directLegacy.output, { tape: tapePct });
  assert.equal(directLegacy.gains.length, 1);
  assert.ok(Math.abs(directLegacy.gains[0].gain.value - legacyTrim) < 1e-6);

  const directFalse = makeMockAudioContext();
  applyExtendedStudioChain(directFalse.ctx, directFalse.input, directFalse.output, { tape: tapePct, tapeAutoGain: false });
  assert.equal(directFalse.gains.length, 1);
  assert.ok(Math.abs(directFalse.gains[0].gain.value - legacyTrim) < 1e-6);

  const directTrue = makeMockAudioContext();
  applyExtendedStudioChain(directTrue.ctx, directTrue.input, directTrue.output, { tape: tapePct, tapeAutoGain: true });
  assert.equal(directTrue.gains.length, 1);
  assert.ok(Math.abs(directTrue.gains[0].gain.value - autoTrim) < 1e-6);

  const directOverride = makeMockAudioContext();
  applyExtendedStudioChain(
    directOverride.ctx,
    directOverride.input,
    directOverride.output,
    { tape: tapePct, tapeAutoGain: true },
    120,
    { tapeTrimMode: "legacy" },
  );
  assert.equal(directOverride.gains.length, 1);
  assert.ok(Math.abs(directOverride.gains[0].gain.value - legacyTrim) < 1e-6);

  const dummyImpulse = (() => ({}) as AudioBuffer);
  const chainLegacy = makeMockAudioContext();
  buildPluginChain(chainLegacy.ctx, chainLegacy.input, chainLegacy.output, { tape: tapePct }, dummyImpulse);
  assert.equal(chainLegacy.gains.length, 2);
  assert.ok(Math.abs(chainLegacy.gains[1].gain.value - legacyTrim) < 1e-6);

  const chainOptIn = makeMockAudioContext();
  buildPluginChain(
    chainOptIn.ctx,
    chainOptIn.input,
    chainOptIn.output,
    { tape: tapePct, tapeAutoGain: true },
    dummyImpulse,
  );
  assert.equal(chainOptIn.gains.length, 2);
  assert.ok(Math.abs(chainOptIn.gains[1].gain.value - autoTrim) < 1e-6);
});

test("renderProFxRack renders accessible opt-in Tape level match toggle and volume disclosure", () => {
  const offHtml = renderProFxRack("trk_tape", "Acoustic Guitar", { tape: 60 });
  assert.ok(offHtml.includes('data-fx-key="tapeAutoGain"'));
  assert.ok(offHtml.includes('aria-label="Acoustic Guitar Tape level match"'));
  assert.ok(offHtml.includes('aria-describedby="profx-trk_tape-tapeAutoGain-note"'));
  assert.ok(offHtml.includes('id="profx-trk_tape-tapeAutoGain-note"'));
  assert.match(offHtml, /may raise volume/i);
  assert.doesNotMatch(offHtml, /data-fx-key="tapeAutoGain"[^>]*\bchecked\b/);

  const onHtml = renderProFxRack("trk_tape", "Acoustic Guitar", { tape: 60, tapeAutoGain: true });
  assert.match(onHtml, /data-fx-key="tapeAutoGain"[^>]*\bchecked\b/);
});
