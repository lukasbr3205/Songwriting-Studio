import test from "node:test";
import assert from "node:assert/strict";
import {
  DEVICE_TYPE_ID_RE,
  DeviceChainHost,
  DuplicatePluginError,
  GAIN_DEVICE_DEFINITION,
  GAIN_DEVICE_TYPE_ID,
  LEGACY_CHANNEL_STRIP_DEFINITION,
  LEGACY_CHANNEL_STRIP_TYPE_ID,
  PluginRegistry,
  UnsupportedLatencyError,
  dbToLinearGain,
  defaultPluginRegistry,
  formatGainDb,
  parseGainDb,
  type DeviceDefinition,
  type PluginInstance,
} from "../src/audio/plugin/index.ts";
import { newProject, parseProject, validateProject } from "../src/storage/project.ts";
import { MemoryProjectStore } from "../src/storage/db.ts";
import { createBackup, restoreBackup } from "../src/storage/backup.ts";
import { ProjectSession } from "../src/studio/sessionManager.ts";
import {
  addTrackDevice,
  removeTrackDevice,
  renderDeviceChainSection,
  resetTrackDevice,
  setTrackDeviceParam,
  toggleTrackDeviceBypass,
} from "../src/studio/deviceChainUi.ts";
import { renderProFxRack } from "../src/studio/ampRackUi.ts";

function makeTestProject() {
  const p = newProject("p-test", "Test Song");
  p.tracks.push({
    id: "t-1",
    name: "Guitar",
    kind: "midi",
    instrument: "guitar",
    gainDb: 0,
    pan: 0,
    mute: false,
    solo: false,
    clips: [],
  });
  return p;
}

/** Minimal deterministic Web Audio stub for Node unit tests (real DSP runs in Chrome). */
function makeStubAudioContext() {
  let gainCounter = 0;
  const createdGains: Array<{ id: number; gainValue: number; disconnected: number; connections: unknown[] }> = [];
  const ctx = {
    sampleRate: 44100,
    currentTime: 0,
    createGain() {
      const rec = { id: ++gainCounter, gainValue: 1, disconnected: 0, connections: [] as unknown[] };
      createdGains.push(rec);
      const node = {
        _rec: rec,
        gain: {
          get value() { return rec.gainValue; },
          set value(v: number) { rec.gainValue = v; },
          setValueAtTime(v: number) { rec.gainValue = v; },
          setTargetAtTime(v: number) { rec.gainValue = v; },
          cancelScheduledValues() {},
        },
        connect(dest: unknown) {
          rec.connections.push(dest);
          return dest;
        },
        disconnect(dest?: unknown) {
          rec.disconnected += 1;
          if (dest !== undefined) {
            rec.connections = rec.connections.filter((c) => c !== dest);
          } else {
            rec.connections = [];
          }
        },
      };
      return node;
    },
  };
  return { ctx: ctx as unknown as BaseAudioContext, createdGains };
}

test("Wave 01: PluginRegistry registration, lookup, duplicate rejection, and metadata contracts", () => {
  assert.equal(defaultPluginRegistry.has(GAIN_DEVICE_TYPE_ID), true);
  assert.equal(defaultPluginRegistry.has(LEGACY_CHANNEL_STRIP_TYPE_ID), true);

  const gainDef = defaultPluginRegistry.get(GAIN_DEVICE_TYPE_ID)!;
  assert.equal(gainDef.kind, "utility");
  assert.equal(gainDef.vendor, "Pocket Rehearsal");
  assert.equal(gainDef.capabilities.syncFastPath, true);
  assert.equal(gainDef.capabilities.offlineCapable, true);
  assert.equal(gainDef.parameters.length, 1);

  const p = gainDef.parameters[0]!;
  assert.equal(p.id, "gainDb");
  assert.equal(p.unit, "dB");
  assert.equal(p.valueDomain, "physical");
  assert.equal(p.min, -36);
  assert.equal(p.max, 12);
  assert.equal(p.defaultValue, 0);
  assert.equal(p.automatable, true);
  assert.equal(formatGainDb(-6), "-6.0 dB");
  assert.equal(formatGainDb(3.5), "+3.5 dB");
  assert.equal(parseGainDb("-6 dB"), -6);
  assert.ok(Math.abs(dbToLinearGain(-6) - 0.5011872336) < 1e-6);

  const legacyDrive = LEGACY_CHANNEL_STRIP_DEFINITION.parameters.find((d) => d.id === "drive");
  const legacyHpf = LEGACY_CHANNEL_STRIP_DEFINITION.parameters.find((d) => d.id === "hpf");
  assert.equal(legacyDrive?.valueDomain, "percent");
  assert.equal(legacyHpf?.valueDomain, "physical");

  const reg = new PluginRegistry();
  reg.register(GAIN_DEVICE_DEFINITION);
  assert.throws(() => reg.register(GAIN_DEVICE_DEFINITION), DuplicatePluginError);

  assert.equal(DEVICE_TYPE_ID_RE.test("pocket.utility.gain"), true);
  assert.equal(DEVICE_TYPE_ID_RE.test("bad"), false);
  assert.throws(() =>
    reg.register({ ...GAIN_DEVICE_DEFINITION, typeId: "not-namespaced" }),
  );
});

test("Wave 01: Project validation rejects invalid values & duplicate instanceIds, preserves old projects and unknown devices", () => {
  const legacy = makeTestProject();
  assert.equal(legacy.tracks[0]!.plugins, undefined);
  const parsedLegacy = parseProject(legacy);
  assert.equal(parsedLegacy.tracks[0]!.plugins, undefined);

  const p = makeTestProject();
  const g1 = defaultPluginRegistry.createInstance(GAIN_DEVICE_TYPE_ID, { params: { gainDb: -6 } });
  const g2 = defaultPluginRegistry.createInstance(GAIN_DEVICE_TYPE_ID, { params: { gainDb: 3 }, bypass: true });
  assert.notEqual(g1.instanceId, g2.instanceId);
  p.tracks[0]!.plugins = [g1, g2];
  const valid = validateProject(p);
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.project.tracks[0]!.plugins?.length, 2);
    assert.equal(valid.project.tracks[0]!.plugins?.[0]!.params.gainDb, -6);
    assert.equal(valid.project.tracks[0]!.plugins?.[1]!.bypass, true);
  }

  const badRange = structuredClone(p);
  badRange.tracks[0]!.plugins![0]!.params.gainDb = 99;
  assert.equal(validateProject(badRange).ok, false);

  const badNaN = structuredClone(p);
  badNaN.tracks[0]!.plugins![0]!.params.gainDb = Number.NaN;
  assert.equal(validateProject(badNaN).ok, false);

  const dupId = structuredClone(p);
  dupId.tracks[0]!.plugins![1]!.instanceId = dupId.tracks[0]!.plugins![0]!.instanceId;
  const dupRes = validateProject(dupId);
  assert.equal(dupRes.ok, false);

  const withUnknown = makeTestProject();
  const unknownInst: PluginInstance = {
    instanceId: "dev_unknown_01",
    typeId: "acme.future.tape-echo",
    stateVersion: 2,
    bypass: false,
    label: "Future Echo",
    params: { mix: 42, feedback: 0.35, sync: true, mode: "dotted" },
    assets: [{ id: "audio-ir-1", role: "audio" }],
  };
  withUnknown.tracks[0]!.plugins = [g1, unknownInst];
  const roundTripped = parseProject(JSON.stringify(withUnknown));
  assert.equal(roundTripped.tracks[0]!.plugins?.length, 2);
  const kept = roundTripped.tracks[0]!.plugins![1]!;
  assert.equal(kept.typeId, "acme.future.tape-echo");
  assert.equal(kept.stateVersion, 2);
  assert.deepEqual(kept.params, unknownInst.params);
  assert.deepEqual(kept.assets, unknownInst.assets);
});

test("Wave 01: Local store, linked asset GC protection, and .pocket backup preserve plugins & ordering", async () => {
  const store = new MemoryProjectStore();
  const audioBytes = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]).buffer;
  await store.putAudio("ir-blob-01", audioBytes, "audio/wav");

  const proj = makeTestProject();
  const g1 = defaultPluginRegistry.createInstance(GAIN_DEVICE_TYPE_ID, { params: { gainDb: -6 } });
  const unknownWithAsset: PluginInstance = {
    instanceId: "dev_ir_01",
    typeId: "acme.future.convolver",
    stateVersion: 1,
    bypass: false,
    params: { wet: 30 },
    assets: [{ id: "ir-blob-01", role: "audio" }],
  };
  proj.tracks[0]!.plugins = [g1, unknownWithAsset];
  await store.save(proj);

  const deleted = await store.deleteAudioIfUnreferenced("ir-blob-01");
  assert.equal(deleted, false);
  assert.ok(await store.getAudio("ir-blob-01"));

  const blob = await createBackup(proj, store, {});
  const restored = await restoreBackup(blob, store);
  const restoredPlugins = restored.project.tracks[0]!.plugins!;
  assert.equal(restoredPlugins.length, 2);
  assert.equal(restoredPlugins[0]!.typeId, GAIN_DEVICE_TYPE_ID);
  assert.equal(restoredPlugins[0]!.params.gainDb, -6);
  assert.equal(restoredPlugins[1]!.typeId, "acme.future.convolver");
  assert.equal(restoredPlugins[1]!.params.wet, 30);
  const newAssetId = restoredPlugins[1]!.assets![0]!.id;
  assert.notEqual(newAssetId, "ir-blob-01");
  const restoredAudio = await store.getAudio(newAssetId);
  assert.equal(restoredAudio?.data.byteLength, 8);
});

test("Wave 01: DeviceChainHost updates in place without rebuilding, guards latency, handles unknown devices & repeat dispose", () => {
  const { ctx } = makeStubAudioContext();
  const input = ctx.createGain();
  const output = ctx.createGain();

  const g1 = defaultPluginRegistry.createInstance(GAIN_DEVICE_TYPE_ID, { params: { gainDb: -6 } });
  const g2 = defaultPluginRegistry.createInstance(GAIN_DEVICE_TYPE_ID, { params: { gainDb: 0 } });
  const unknown: PluginInstance = {
    instanceId: "dev_missing_1",
    typeId: "acme.future.chorus",
    stateVersion: 1,
    bypass: false,
    params: { rate: 1.5 },
  };

  const host = new DeviceChainHost(ctx, input, output, { initial: [g1, g2, unknown] });
  assert.equal(host.getRebuildCount(), 0);
  assert.equal(host.getProcessors().length, 3);
  assert.equal(host.getProcessors()[2]!.isPlaceholder, true);

  const updatedG1 = { ...g1, params: { gainDb: -12 } };
  const updatedG2 = { ...g2, bypass: true };
  host.syncInstances([updatedG1, updatedG2, unknown]);
  assert.equal(host.getRebuildCount(), 0);
  assert.equal(host.getProcessors()[0]!.getState().params.gainDb, -12);
  assert.equal(host.getProcessors()[1]!.getState().bypass, true);

  assert.equal(host.setLiveParam(g1.instanceId, "gainDb", -3), true);
  assert.equal(host.getProcessors()[0]!.getState().params.gainDb, -3);
  assert.equal(host.getRebuildCount(), 0);

  host.dispose();
  host.dispose();

  const customReg = new PluginRegistry();
  const highLatencyDef: DeviceDefinition = {
    ...GAIN_DEVICE_DEFINITION,
    typeId: "pocket.test.high-latency",
    createProcessor(hostCtx, inst) {
      const inner = GAIN_DEVICE_DEFINITION.createProcessor(hostCtx, inst);
      return { ...inner, getLatencySamples: () => 256 };
    },
  };
  customReg.register(highLatencyDef);
  const hiInst = customReg.createInstance("pocket.test.high-latency");
  assert.throws(
    () => new DeviceChainHost(ctx, input, output, { registry: customReg, initial: [hiInst] }),
    UnsupportedLatencyError,
  );
});

test("Wave 01: Undo/redo and FX Rack UI helpers preserve legacy controls and escape unknown devices", () => {
  const session = new ProjectSession(makeTestProject());
  const tid = session.project.tracks[0]!.id;

  session.commit((p) => { addTrackDevice(p.tracks[0]!, GAIN_DEVICE_TYPE_ID); });
  session.commit((p) => { addTrackDevice(p.tracks[0]!, GAIN_DEVICE_TYPE_ID); });
  const inst1 = session.project.tracks[0]!.plugins![0]!.instanceId;
  const inst2 = session.project.tracks[0]!.plugins![1]!.instanceId;

  session.commit((p) => { setTrackDeviceParam(p.tracks[0]!, inst1, "gainDb", -6); });
  session.commit((p) => { toggleTrackDeviceBypass(p.tracks[0]!, inst2); });
  assert.equal(session.project.tracks[0]!.plugins![0]!.params.gainDb, -6);
  assert.equal(session.project.tracks[0]!.plugins![1]!.bypass, true);

  assert.ok(session.stepHistory(true));
  assert.equal(session.project.tracks[0]!.plugins![1]!.bypass, false);
  assert.ok(session.stepHistory(true));
  assert.equal(session.project.tracks[0]!.plugins![0]!.params.gainDb, 0);
  assert.ok(session.stepHistory(false));
  assert.equal(session.project.tracks[0]!.plugins![0]!.params.gainDb, -6);

  session.commit((p) => { resetTrackDevice(p.tracks[0]!, inst1); });
  assert.equal(session.project.tracks[0]!.plugins![0]!.params.gainDb, 0);
  session.commit((p) => { removeTrackDevice(p.tracks[0]!, inst2); });
  assert.equal(session.project.tracks[0]!.plugins!.length, 1);

  const unknown: PluginInstance = {
    instanceId: "dev_xss",
    typeId: "acme.future.weird",
    stateVersion: 1,
    bypass: false,
    label: "<img src=x onerror=alert(1)>",
    params: {},
  };
  const rackHtml = renderProFxRack(tid, "Warm pad", {}, true, false, [
    ...session.project.tracks[0]!.plugins!,
    unknown,
  ]);
  assert.match(rackHtml, /pro-fx-module--amp/);
  assert.match(rackHtml, /data-device-chain/);
  assert.match(rackHtml, /Utility Gain/);
  assert.match(rackHtml, /data-plugin-unavailable="true"/);
  assert.ok(!rackHtml.includes("<img src=x"));
  assert.ok(renderDeviceChainSection(tid, []).includes("No insert devices yet"));
});
