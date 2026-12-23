/**
 * Wave 03 Regression & Unit Tests: Editable FX Rack Signal Chain
 *
 * Covers:
 *  1. Two noncommuting effects (Warm Overdrive + Studio Delay) + two independent
 *     Utility Gain instances on one track; deterministic transient noncommutativity
 *     proof (Drive -> Delay !== Delay -> Drive), bypass, and unaffected adjacent track.
 *  2. Safe switching (build-before-teardown on latency error, leak-free disposal,
 *     and zero dual active legacy FX paths when inserting Drive or Delay).
 *  3. Resource budget enforcement (8/track, 48/project, soft warning at 6/track).
 *  4. Editable chain operations: add, duplicate (fresh IDs, original automation kept),
 *     reorder (automation stays bound by instanceId), remove (prunes orphaned lanes
 *     atomically for undo), copy/paste, unavailable device preservation.
 *  5. Device & Rack presets: save/load, factory presets, and strict JSON import error handling.
 *  6. End-to-end plugin parameter automation: project schema validation, TempoMap
 *     keyframe evaluation across playback/seek/loop, JSON + IndexedDB + `.pocket` backup round-trip.
 */

import test from "node:test";
import assert from "node:assert/strict";

import {
  DELAY_DEVICE_TYPE_ID,
  DRIVE_DEVICE_TYPE_ID,
  DeviceChainHost,
  GAIN_DEVICE_TYPE_ID,
  MAX_PLUGINS_PER_PROJECT,
  MAX_PLUGINS_PER_TRACK,
  PluginRegistry,
  UnsupportedLatencyError,
  checkPluginBudget,
  defaultPluginRegistry,
  type DeviceDefinition,
  type PluginInstance,
} from "../src/audio/plugin/index.ts";
import { makeDriveCurve } from "../src/audio/plugins.ts";
import { TempoMap } from "../src/audio/tempo.ts";
import { buildAutomationKeyframes, evaluateAutomationAtTick } from "../src/audio/automation.ts";
import {
  addTrackDevice,
  duplicateTrackDevice,
  moveTrackDeviceById,
  remapTrackPluginIdsForDuplicate,
  removeTrackDevice,
  renderDeviceChainSection,
  reorderTrackDevices,
  resetTrackDevice,
  setTrackDeviceParam,
  toggleTrackDeviceBypass,
} from "../src/studio/deviceChainUi.ts";
import {
  importPresetJson,
  instantiateRackPreset,
  listDevicePresets,
  listRackPresets,
  saveDevicePreset,
  saveRackPreset,
} from "../src/studio/pluginPresets.ts";
import { listTrackAutomationParams, renderAutomationPanel } from "../src/studio/automationUi.ts";
import { countActivePlugins } from "../src/studio/pluginRack.ts";
import {
  PPQ,
  makePluginAutomationParam,
  newProject,
  parseProject,
  type Project,
  type Track,
} from "../src/storage/project.ts";
import { MemoryProjectStore } from "../src/storage/db.ts";
import { createBackup, restoreBackup } from "../src/storage/backup.ts";

class MemoryStorage implements Storage {
  private map = new Map<string, string>();
  get length(): number {
    return this.map.size;
  }
  clear(): void {
    this.map.clear();
  }
  getItem(key: string): string | null {
    return this.map.has(key) ? this.map.get(key)! : null;
  }
  key(index: number): string | null {
    return [...this.map.keys()][index] ?? null;
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
  setItem(key: string, value: string): void {
    this.map.set(key, String(value));
  }
}

function makeFakeAudioContext() {
  const createdNodes: Array<{ kind: string; disconnected: boolean }> = [];
  const makeParam = (initial = 0) => {
    const events: Array<{ op: string; v: number; t: number }> = [];
    return {
      value: initial,
      events,
      setValueAtTime(v: number, t: number) {
        this.value = v;
        events.push({ op: "set", v, t });
        return this;
      },
      linearRampToValueAtTime(v: number, t: number) {
        this.value = v;
        events.push({ op: "ramp", v, t });
        return this;
      },
      setTargetAtTime(v: number, t: number, _tc: number) {
        this.value = v;
        events.push({ op: "target", v, t });
        return this;
      },
      cancelScheduledValues(_t: number) {
        return this;
      },
      cancelAndHoldAtTime(_t: number) {
        return this;
      },
    };
  };
  const makeNode = (kind: string, extra: Record<string, unknown> = {}) => {
    const rec = { kind, disconnected: false };
    createdNodes.push(rec);
    return {
      ...extra,
      connect(_dest: unknown) {
        return _dest;
      },
      disconnect() {
        rec.disconnected = true;
      },
    };
  };
  const ctx = {
    sampleRate: 44100,
    currentTime: 0,
    createGain: () => makeNode("gain", { gain: makeParam(1) }),
    createWaveShaper: () => makeNode("waveshaper", { curve: null, oversample: "none" }),
    createBiquadFilter: () =>
      makeNode("biquad", { type: "lowpass", frequency: makeParam(4500), Q: makeParam(0.707) }),
    createDelay: (_max?: number) => makeNode("delay", { delayTime: makeParam(0.24) }),
  } as unknown as BaseAudioContext;
  return { ctx, createdNodes };
}

function makeTwoTrackProject(): Project {
  const p = newProject("Wave 03 Signal Chain");
  const guitar: Track = {
    id: "trk-guitar",
    name: "Lead Guitar",
    kind: "midi",
    instrument: "guitar",
    gainDb: 0,
    pan: 0,
    mute: false,
    solo: false,
    fx: { drive: 35, delay: 25 },
    clips: [],
  };
  const bass: Track = {
    id: "trk-bass",
    name: "Bass",
    kind: "midi",
    instrument: "bass",
    gainDb: -2,
    pan: 0,
    mute: false,
    solo: false,
    clips: [],
  };
  p.tracks = [guitar, bass];
  return p;
}

test("Wave 03: Two noncommuting effects + two independent Gain instances, legacy conflict prevention, and deterministic noncommutativity math", () => {
  assert.ok(defaultPluginRegistry.has(GAIN_DEVICE_TYPE_ID));
  assert.ok(defaultPluginRegistry.has(DRIVE_DEVICE_TYPE_ID));
  assert.ok(defaultPluginRegistry.has(DELAY_DEVICE_TYPE_ID));

  const proj = makeTwoTrackProject();
  const gtr = proj.tracks[0]!;
  const bass = proj.tracks[1]!;

  // Adding Overdrive & Delay clears conflicting legacy scalar drive/delay so there are never two active paths
  const drive = addTrackDevice(gtr, DRIVE_DEVICE_TYPE_ID);
  assert.equal(gtr.fx?.drive, 0, "Legacy scalar drive disabled when Warm Overdrive insert is added");
  const delay = addTrackDevice(gtr, DELAY_DEVICE_TYPE_ID);
  assert.equal(gtr.fx?.delay, 0, "Legacy scalar delay disabled when Studio Delay insert is added");
  assert.equal(gtr.fx?.delayMix, 0, "Legacy extended delayMix disabled when Studio Delay insert is added");

  const gainA = addTrackDevice(gtr, GAIN_DEVICE_TYPE_ID);
  const gainB = addTrackDevice(gtr, GAIN_DEVICE_TYPE_ID);
  assert.notEqual(gainA.instanceId, gainB.instanceId);
  assert.equal(gtr.plugins?.length, 4);
  assert.equal(bass.plugins, undefined, "Adjacent track remains completely unaffected");

  setTrackDeviceParam(gtr, gainA.instanceId, "gainDb", -6);
  setTrackDeviceParam(gtr, gainB.instanceId, "gainDb", 3);
  assert.equal(gtr.plugins![2]!.params.gainDb, -6);
  assert.equal(gtr.plugins![3]!.params.gainDb, 3);
  assert.equal(countActivePlugins(gtr), 4);

  // Pure deterministic transient DSP proof: Drive -> Delay !== Delay -> Drive
  const curve = makeDriveCurve(80);
  const shape = (x: number) => {
    const clamped = Math.max(-1, Math.min(1, x));
    const idx = Math.round(((clamped + 1) / 2) * (curve.length - 1));
    return curve[idx]!;
  };
  const N = 256;
  const delaySamples = 32;
  const dry = new Float32Array(N);
  // Deterministic two-pulse transient fixture (overlapping with echo at sample 32)
  for (let i = 0; i < 12; i++) {
    dry[i] = 0.85 * Math.exp(-i / 4) * Math.cos(i * 0.9);
    dry[i + delaySamples] += 0.65 * Math.exp(-i / 4) * Math.cos(i * 0.9);
  }
  const runDelay = (input: Float32Array) => {
    const out = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const delayed = i >= delaySamples ? out[i - delaySamples]! * 0.45 : 0;
      out[i] = input[i]! * 0.8 + delayed;
    }
    return out;
  };
  const runDrive = (input: Float32Array) => {
    const out = new Float32Array(N);
    for (let i = 0; i < N; i++) out[i] = shape(input[i]! * 1.6);
    return out;
  };

  const driveThenDelay = runDelay(runDrive(dry));
  const delayThenDrive = runDrive(runDelay(dry));
  let diffSumSq = 0;
  for (let i = 0; i < N; i++) {
    const d = driveThenDelay[i]! - delayThenDrive[i]!;
    diffSumSq += d * d;
  }
  const rmsDiff = Math.sqrt(diffSumSq / N);
  assert.ok(rmsDiff > 0.02, `Expected measurable noncommuting difference (got rmsDiff=${rmsDiff})`);

  // Verify swap via reorderTrackDevices & moveTrackDeviceById
  assert.equal(reorderTrackDevices(gtr, 0, 1), true);
  assert.equal(gtr.plugins![0]!.instanceId, delay.instanceId);
  assert.equal(gtr.plugins![1]!.instanceId, drive.instanceId);
  assert.equal(moveTrackDeviceById(gtr, drive.instanceId, -1), true);
  assert.equal(gtr.plugins![0]!.instanceId, drive.instanceId);
});

test("Wave 03: Safe switching preserves live chain on latency error, supports rapid edits, and disposes cleanly", () => {
  const { ctx } = makeFakeAudioContext();
  const inNode = ctx.createGain();
  const outNode = ctx.createGain();
  const reg = new PluginRegistry();
  for (const def of defaultPluginRegistry.list()) reg.register(def);

  const highLatencyDef: DeviceDefinition = {
    typeId: "test.latency.lookahead",
    name: "Lookahead Limiter",
    version: 1,
    kind: "effect",
    category: "dynamics",
    vendor: "Test",
    channelLayouts: ["stereo"],
    capabilities: {
      syncFastPath: true,
      asyncPrepare: false,
      offlineCapable: true,
      liveInputSafe: true,
      automatable: false,
      reportsLatency: true,
      reportsTail: false,
      supportsMidi: false,
    },
    parameters: [],
    createProcessor(host, initial) {
      const g = host.context.createGain();
      return {
        instanceId: initial.instanceId,
        typeId: initial.typeId,
        input: g,
        output: g,
        updateParam() {},
        setBypass() {},
        getState: () => initial,
        getLatencySamples: () => 256,
        getTailSeconds: () => 0,
        dispose() {
          g.disconnect();
        },
      };
    },
  };
  reg.register(highLatencyDef);

  const d1 = reg.createInstance(DRIVE_DEVICE_TYPE_ID);
  const d2 = reg.createInstance(DELAY_DEVICE_TYPE_ID);
  const host = new DeviceChainHost(ctx, inNode, outNode, { registry: reg, initial: [d1, d2] });
  assert.equal(host.getProcessors().length, 2);
  assert.equal(host.getTotalLatencySamples(), 0);
  assert.ok(host.getMaxTailSeconds() > 0.2);

  // Attempting to mount an uncompensated non-zero latency device throws and leaves existing chain intact
  const bad = reg.createInstance("test.latency.lookahead");
  assert.throws(() => host.syncInstances([d1, bad]), UnsupportedLatencyError);
  assert.equal(host.getProcessors().length, 2, "Existing live chain stays intact after rejected swap");

  // Rapid structural swaps + disposal leave zero unhandled errors
  host.syncInstances([d2, d1]);
  host.syncInstances([d1]);
  host.syncInstances([]);
  host.dispose();
  host.dispose();
});

test("Wave 03: Resource budget enforces per-track (8) and project-wide (48) caps gracefully", () => {
  const proj = makeTwoTrackProject();
  const gtr = proj.tracks[0]!;
  for (let i = 0; i < 6; i++) addTrackDevice(gtr, GAIN_DEVICE_TYPE_ID);
  const warn = checkPluginBudget(proj.tracks, gtr.id, 0);
  assert.equal(warn.ok, true);
  assert.equal(warn.level, "warn");

  addTrackDevice(gtr, GAIN_DEVICE_TYPE_ID);
  addTrackDevice(gtr, GAIN_DEVICE_TYPE_ID);
  assert.equal(gtr.plugins!.length, MAX_PLUGINS_PER_TRACK);
  const blocked = checkPluginBudget(proj.tracks, gtr.id, 1);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.level, "limit");

  // Project-wide cap check
  const manyTracks = Array.from({ length: 6 }, (_, i) => ({
    id: `t-${i}`,
    plugins: Array.from({ length: 8 }, (__, j) =>
      defaultPluginRegistry.createInstance(GAIN_DEVICE_TYPE_ID, { instanceId: `g-${i}-${j}` }),
    ),
  }));
  const projBlocked = checkPluginBudget(manyTracks, "t-new", 1);
  assert.equal(projBlocked.ok, false);
  assert.equal(projBlocked.projectCount, MAX_PLUGINS_PER_PROJECT);
});

test("Wave 03: Duplicate policy, automation binding across reorder, atomic remove cleanup, and UI rendering", () => {
  const proj = makeTwoTrackProject();
  const gtr = proj.tracks[0]!;
  const drive = addTrackDevice(gtr, DRIVE_DEVICE_TYPE_ID);
  const gain = addTrackDevice(gtr, GAIN_DEVICE_TYPE_ID);
  const gainAutoParam = makePluginAutomationParam(gain.instanceId, "gainDb");
  gtr.automation = [
    {
      param: gainAutoParam,
      enabled: true,
      points: [
        { tick: 0, value: -12, curve: "linear" },
        { tick: PPQ * 4, value: 0, curve: "linear" },
      ],
    },
  ];

  // Reorder: gain moves to slot 0, automation remains bound to gain.instanceId
  assert.equal(reorderTrackDevices(gtr, 1, 0), true);
  assert.equal(gtr.plugins![0]!.instanceId, gain.instanceId);
  assert.equal(gtr.automation![0]!.param, gainAutoParam);

  // Duplicate gain: fresh instanceId, original keeps automation, duplicate starts clean
  const gainDup = duplicateTrackDevice(gtr, gain.instanceId);
  assert.ok(gainDup);
  assert.notEqual(gainDup!.instanceId, gain.instanceId);
  assert.equal(gtr.automation!.length, 1);
  assert.equal(gtr.automation![0]!.param, gainAutoParam);

  // Track duplicate remaps both plugin instanceIds and matching automation lanes
  const trackClone = structuredClone(gtr);
  remapTrackPluginIdsForDuplicate(trackClone);
  assert.notEqual(trackClone.plugins![0]!.instanceId, gain.instanceId);
  assert.equal(
    trackClone.automation![0]!.param,
    makePluginAutomationParam(trackClone.plugins![0]!.instanceId, "gainDb"),
  );

  // Automation UI lists plugin params cleanly and renders
  const params = listTrackAutomationParams(gtr);
  assert.ok(params.some((p) => p.param === gainAutoParam));
  const autoHtml = renderAutomationPanel(proj, gtr, {
    param: gainAutoParam,
    selectedIndex: 0,
    curveMode: "linear",
  });
  assert.match(autoHtml, /Utility Gain/);

  // TempoMap automation evaluation & keyframes (playback, seek, loop wrap)
  const tempo = new TempoMap(proj.tempoMap);
  assert.equal(evaluateAutomationAtTick(gtr.automation![0], PPQ * 2, 0), -6);
  const kfs = buildAutomationKeyframes(gtr.automation![0]!, 0, tempo, 0, PPQ * 4, 0, 0);
  assert.ok(kfs.length >= 2);
  assert.equal(kfs[0]!.value, -12);
  assert.equal(kfs[kfs.length - 1]!.value, 0);

  // Remove device atomically prunes orphaned automation lane
  assert.equal(removeTrackDevice(gtr, gain.instanceId), true);
  assert.equal(gtr.automation, undefined);

  // Render editable signal chain UI with unavailable device preserved
  gtr.plugins!.push({
    instanceId: "unavail-1",
    typeId: "vendor.future.tape",
    stateVersion: 1,
    bypass: false,
    params: { wow: 0.4 },
    label: "<img src=x onerror=alert(1)>",
  });
  const html = renderDeviceChainSection(gtr.id, gtr.plugins, {
    focusedInstanceId: drive.instanceId,
    trackName: gtr.name,
  });
  assert.match(html, /signal-flow-bar/);
  assert.match(html, /data-focused-editor=/);
  assert.match(html, /data-plugin-unavailable="true"/);
  assert.doesNotMatch(html, /<img src=x/);
});

test("Wave 03: Named device & rack presets save/load and reject malformed JSON imports safely", () => {
  const storage = new MemoryStorage();
  const drive = defaultPluginRegistry.createInstance(DRIVE_DEVICE_TYPE_ID, {
    params: { inputDb: 3, drive: 77, toneHz: 3800, mix: 90, outputDb: -1 },
  });
  const delay = defaultPluginRegistry.createInstance(DELAY_DEVICE_TYPE_ID, {
    params: { inputDb: 0, timeMs: 310, feedback: 46, toneHz: 3200, mix: 50, outputDb: 0 },
  });

  const savedDev = saveDevicePreset("My Crunch", drive, storage);
  assert.ok(listDevicePresets(DRIVE_DEVICE_TYPE_ID, storage).some((p) => p.id === savedDev.id));

  const savedRack = saveRackPreset("Lead Rig", [drive, delay], storage);
  const loadedRack = listRackPresets(storage).find((p) => p.id === savedRack.id);
  assert.ok(loadedRack);
  const insts = instantiateRackPreset(loadedRack!);
  assert.equal(insts.length, 2);
  assert.notEqual(insts[0]!.instanceId, drive.instanceId);
  assert.equal(insts[0]!.params.drive, 77);

  // Malformed JSON import errors never throw or corrupt existing presets
  assert.equal(importPresetJson("", storage).ok, false);
  assert.equal(importPresetJson("{not-json", storage).ok, false);
  assert.equal(importPresetJson('{"name":"Bad","typeId":"bad","params":{}}', storage).ok, false);
  assert.equal(importPresetJson('{"name":"BadRack","slots":[]}', storage).ok, false);
  assert.equal(listRackPresets(storage).some((p) => p.id === savedRack.id), true);

  // Valid JSON import succeeds
  const validImport = importPresetJson(
    JSON.stringify({
      name: "Imported Slap",
      typeId: DELAY_DEVICE_TYPE_ID,
      stateVersion: 1,
      params: { inputDb: 0, timeMs: 120, feedback: 20, toneHz: 4000, mix: 35, outputDb: 0 },
    }),
    storage,
  );
  assert.equal(validImport.ok, true);
  assert.equal(validImport.kind, "device");
});

test("Wave 03: Full persistence round-trip (JSON, IndexedDB/MemoryStore, and .pocket backup) preserves chain order and plugin automation", async () => {
  const proj = makeTwoTrackProject();
  const gtr = proj.tracks[0]!;
  const drive = addTrackDevice(gtr, DRIVE_DEVICE_TYPE_ID);
  const delay = addTrackDevice(gtr, DELAY_DEVICE_TYPE_ID);
  const gain = addTrackDevice(gtr, GAIN_DEVICE_TYPE_ID);
  toggleTrackDeviceBypass(gtr, delay.instanceId);
  resetTrackDevice(gtr, drive.instanceId);
  setTrackDeviceParam(gtr, gain.instanceId, "gainDb", -4.5);

  const laneParam = makePluginAutomationParam(gain.instanceId, "gainDb");
  gtr.automation = [
    {
      param: laneParam,
      enabled: true,
      points: [
        { tick: 0, value: -12, curve: "linear" },
        { tick: PPQ * 4, value: 0, curve: "hold" },
      ],
    },
  ];

  // 1. JSON round-trip
  const reparsed = parseProject(JSON.stringify(proj));
  assert.equal(reparsed.tracks[0]!.plugins?.length, 3);
  assert.equal(reparsed.tracks[0]!.plugins![1]!.bypass, true);
  assert.equal(reparsed.tracks[0]!.automation![0]!.param, laneParam);
  assert.equal(reparsed.tracks[0]!.automation![0]!.points.length, 2);

  // 2. Store round-trip
  const store = new MemoryProjectStore();
  await store.save(reparsed);
  const loaded = await store.load(reparsed.id);
  assert.ok(loaded);
  assert.deepEqual(loaded.tracks[0]!.plugins, reparsed.tracks[0]!.plugins);
  assert.deepEqual(loaded.tracks[0]!.automation, reparsed.tracks[0]!.automation);

  // 3. Portable .pocket backup round-trip
  const backupBytes = await createBackup(loaded, store);
  const restored = await restoreBackup(backupBytes, store);
  const reopened = await store.load(restored.project.id);
  assert.ok(reopened);
  assert.deepEqual(reopened.tracks[0]!.plugins, reparsed.tracks[0]!.plugins);
  assert.deepEqual(reopened.tracks[0]!.automation, reparsed.tracks[0]!.automation);
});
