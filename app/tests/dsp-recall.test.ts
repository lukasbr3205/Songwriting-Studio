import assert from "node:assert/strict";
import test from "node:test";
import { BUTTERWORTH_Q_DB, computeTapeAutoGain } from "../src/audio/ampRack.ts";
import { DeviceChainHost } from "../src/audio/plugin/chainHost.ts";
import { buildPluginChain } from "../src/audio/plugins.ts";
import { createBackup, restoreBackup } from "../src/storage/backup.ts";
import type { AudioBlob } from "../src/storage/db.ts";
import {
  defaultProjectMixer,
  newProject,
  parseProject,
  validateProject,
  type Project,
} from "../src/storage/project.ts";
import { renderProFxRack } from "../src/studio/ampRackUi.ts";

interface MockGain {
  gain: {
    value: number;
    setValueAtTime: (value: number, time: number) => void;
    linearRampToValueAtTime: (value: number, time: number) => void;
    cancelScheduledValues: (time: number) => void;
  };
  connect: (dest: unknown) => unknown;
  disconnect: (dest?: unknown) => void;
}

interface MockFilter {
  type: string;
  frequency: { value: number };
  Q: { value: number };
  gain: { value: number };
  connect: (dest: unknown) => unknown;
  disconnect: (dest?: unknown) => void;
}

function makeMockAudioContext() {
  const gains: MockGain[] = [];
  const filters: MockFilter[] = [];
  const makeGain = (): MockGain => {
    const node: MockGain = {
      gain: {
        value: 1,
        setValueAtTime(value: number) {
          node.gain.value = value;
        },
        linearRampToValueAtTime(value: number) {
          node.gain.value = value;
        },
        cancelScheduledValues() {},
      },
      connect: (dest: unknown) => dest,
      disconnect: () => {},
    };
    gains.push(node);
    return node;
  };
  const makeFilter = (): MockFilter => {
    const node: MockFilter = {
      type: "",
      frequency: { value: 0 },
      Q: { value: 0 },
      gain: { value: 1 },
      connect: (dest: unknown) => dest,
      disconnect: () => {},
    };
    filters.push(node);
    return node;
  };
  const makeShaper = () => ({
    curve: null as Float32Array | null,
    oversample: "none",
    connect: (dest: unknown) => dest,
    disconnect: () => {},
  });
  const ctx = {
    sampleRate: 48000,
    currentTime: 0,
    createGain: makeGain,
    createBiquadFilter: makeFilter,
    createWaveShaper: makeShaper,
  };
  const input = makeGain();
  const output = makeGain();
  gains.length = 0;
  return {
    ctx: ctx as unknown as BaseAudioContext,
    input: input as unknown as AudioNode,
    output: output as unknown as AudioNode,
    gains,
    filters,
  };
}

function makeSyntheticProject(): Project {
  const mixer = defaultProjectMixer();
  const proj = newProject("dsp_recall_syn", "DSP Recall Synthetic");
  proj.tracks.push(
    {
      id: "t_legacy",
      name: "Legacy Track",
      kind: "midi",
      instrument: "guitar",
      gainDb: 0,
      pan: 0,
      mute: false,
      solo: false,
      clips: [],
      fx: { hpf: 100, lpf: 4000, tape: 60 },
    },
    {
      id: "t_calibrated",
      name: "Calibrated Track",
      kind: "midi",
      instrument: "guitar",
      gainDb: 0,
      pan: 0,
      mute: false,
      solo: false,
      clips: [],
      fx: { hpf: 100, lpf: 4000, tape: 60, calibratedDSP: true, tapeAutoGain: true },
    },
    {
      id: "t_explicit_false",
      name: "Explicit Off Track",
      kind: "midi",
      instrument: "piano",
      gainDb: 0,
      pan: 0,
      mute: false,
      solo: false,
      clips: [],
      fx: { hpf: 100, lpf: 4000, tape: 60, calibratedDSP: false, tapeAutoGain: false },
    },
  );
  proj.mixer = {
    group: { ...mixer.group, fx: { tape: 40, calibratedDSP: true, tapeAutoGain: true } },
    room: { ...mixer.room, fx: { ...mixer.room.fx, calibratedDSP: true, tapeAutoGain: false } },
    delay: { ...mixer.delay, fx: { ...mixer.delay.fx, calibratedDSP: false, tapeAutoGain: true } },
    master: { ...mixer.master, fx: { tape: 25, calibratedDSP: true, tapeAutoGain: true } },
  };
  return proj;
}

test("calibratedDSP and tapeAutoGain survive parseProject, backup, and restore with legacy undefined preserved", async () => {
  const source = makeSyntheticProject();
  const parsed = parseProject(JSON.parse(JSON.stringify(source)));

  // Backup and restore using an in-memory store with no external I/O or media.
  const backup = await createBackup(parsed, {
    async getAudio(): Promise<AudioBlob | undefined> {
      return undefined;
    },
  });
  let stored: Project | undefined;
  const restoredResult = await restoreBackup(backup, {
    async addWithAudio(project: Project, recordings: ReadonlyMap<string, AudioBlob>) {
      assert.equal(recordings.size, 0);
      stored = project;
    },
  });
  assert.ok(stored);
  const restored = parseProject(restoredResult.project);

  // Track 0: legacy undefined stays absent (not coerced to false).
  assert.equal(restored.tracks[0].fx?.calibratedDSP, undefined);
  assert.equal(restored.tracks[0].fx?.tapeAutoGain, undefined);
  assert.equal(Object.hasOwn(restored.tracks[0].fx ?? {}, "calibratedDSP"), false);
  assert.equal(Object.hasOwn(restored.tracks[0].fx ?? {}, "tapeAutoGain"), false);

  // Track 1: explicit true values survive intact.
  assert.equal(restored.tracks[1].fx?.calibratedDSP, true);
  assert.equal(restored.tracks[1].fx?.tapeAutoGain, true);

  // Track 2: explicit false values remain false.
  assert.equal(restored.tracks[2].fx?.calibratedDSP, false);
  assert.equal(restored.tracks[2].fx?.tapeAutoGain, false);

  // Mixer bus flags survive parseProject + backup + restore.
  assert.equal(restored.mixer?.group?.fx?.calibratedDSP, true);
  assert.equal(restored.mixer?.group?.fx?.tapeAutoGain, true);
  assert.equal(restored.mixer?.room?.fx?.calibratedDSP, true);
  assert.equal(restored.mixer?.room?.fx?.tapeAutoGain, false);
  assert.equal(restored.mixer?.delay?.fx?.calibratedDSP, false);
  assert.equal(restored.mixer?.delay?.fx?.tapeAutoGain, true);
  assert.equal(restored.mixer?.master?.fx?.calibratedDSP, true);
  assert.equal(restored.mixer?.master?.fx?.tapeAutoGain, true);

  // Validation rejects non-boolean calibratedDSP / tapeAutoGain on tracks and buses.
  const badTrack = JSON.parse(JSON.stringify(source));
  badTrack.tracks[1].fx.calibratedDSP = "true";
  const badTrackRes = validateProject(badTrack);
  assert.equal(badTrackRes.ok, false);
  if (!badTrackRes.ok) {
    assert.ok(badTrackRes.issues.some((i) => i.includes("tracks[1].fx.calibratedDSP")));
  }

  const badBus = JSON.parse(JSON.stringify(source));
  badBus.mixer.master.fx.calibratedDSP = 1;
  const badBusRes = validateProject(badBus);
  assert.equal(badBusRes.ok, false);
  if (!badBusRes.ok) {
    assert.ok(badBusRes.issues.some((i) => i.includes("mixer.master.fx.calibratedDSP")));
  }
});

test("restored DSP flags control buildPluginChain Q calibration, tape trim, and bypass cleanly", async () => {
  const backup = await createBackup(makeSyntheticProject(), {
    async getAudio(): Promise<AudioBlob | undefined> {
      return undefined;
    },
  });
  const { project: restored } = await restoreBackup(backup, {
    async addWithAudio() {},
  });

  const dummyImpulse = () => ({}) as AudioBuffer;
  const legacyTrim = 1 / (1 + (60 / 100) * 0.45 * 22);
  const autoTrim = computeTapeAutoGain(60);

  // Legacy unmarked track uses legacy linear Q and legacy tape trim.
  const legacyMock = makeMockAudioContext();
  const legacyHandle = buildPluginChain(
    legacyMock.ctx,
    legacyMock.input,
    legacyMock.output,
    (restored.tracks[0].fx ?? {}) as Record<string, number | string | boolean | undefined>,
    dummyImpulse,
  );
  const legacyCuts = legacyMock.filters.filter((f) => f.type === "highpass" || f.type === "lowpass");
  assert.equal(legacyCuts.length, 3);
  for (const f of legacyCuts) assert.equal(f.Q.value, Math.SQRT1_2);
  assert.ok(Math.abs(legacyMock.gains[1].gain.value - legacyTrim) < 1e-6);
  legacyHandle.disconnect();

  // Calibrated + tapeAutoGain track uses BUTTERWORTH_Q_DB and RMS-matched tape trim.
  const calMock = makeMockAudioContext();
  const calHandle = buildPluginChain(
    calMock.ctx,
    calMock.input,
    calMock.output,
    (restored.tracks[1].fx ?? {}) as Record<string, number | string | boolean | undefined>,
    dummyImpulse,
  );
  const calCuts = calMock.filters.filter((f) => f.type === "highpass" || f.type === "lowpass");
  assert.equal(calCuts.length, 3);
  for (const f of calCuts) assert.equal(f.Q.value, BUTTERWORTH_Q_DB);
  assert.ok(Math.abs(calMock.gains[1].gain.value - autoTrim) < 1e-6);
  calHandle.disconnect();

  // Bypassing EQ and Amp leaves filters and tape trim inactive even when flags are true.
  const bypassMock = makeMockAudioContext();
  const bypassHandle = buildPluginChain(
    bypassMock.ctx,
    bypassMock.input,
    bypassMock.output,
    {
      ...restored.tracks[1].fx,
      bypassEq: true,
      bypassAmp: true,
    } as Record<string, number | string | boolean | undefined>,
    dummyImpulse,
  );
  assert.equal(bypassMock.filters.length, 0);
  assert.equal(bypassMock.gains.length, 0);
  bypassHandle.disconnect();
});

test("renderProFxRack reflects restored calibratedDSP and tapeAutoGain checkbox states", async () => {
  const backup = await createBackup(makeSyntheticProject(), {
    async getAudio(): Promise<AudioBlob | undefined> {
      return undefined;
    },
  });
  const { project: restored } = await restoreBackup(backup, {
    async addWithAudio() {},
  });

  const legacyHtml = renderProFxRack("t_legacy", "Legacy Track", (restored.tracks[0].fx ?? {}) as Record<string, unknown>);
  assert.doesNotMatch(legacyHtml, /data-fx-key="calibratedDSP"[^>]*\bchecked\b/);
  assert.doesNotMatch(legacyHtml, /data-fx-key="tapeAutoGain"[^>]*\bchecked\b/);

  const calHtml = renderProFxRack("t_calibrated", "Calibrated Track", (restored.tracks[1].fx ?? {}) as Record<string, unknown>);
  assert.match(calHtml, /data-fx-key="calibratedDSP"[^>]*\bchecked\b/);
  assert.match(calHtml, /data-fx-key="tapeAutoGain"[^>]*\bchecked\b/);
});

test("DeviceChainHost keeps an empty chain stable across calibration changes", () => {
  const mock = makeMockAudioContext();
  const host = new DeviceChainHost(mock.ctx, mock.input, mock.output, { calibratedDSP: false });
  assert.equal(host.getRebuildCount(), 0);

  host.syncInstances([], 120, false);
  assert.equal(host.getRebuildCount(), 0);

  host.syncInstances([], 120, true);
  assert.equal(host.getRebuildCount(), 0);
  host.dispose();
});
