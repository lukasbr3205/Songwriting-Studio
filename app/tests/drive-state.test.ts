import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  DeviceChainHost,
  DISTORTION_PEDAL_DEFINITION,
  FUZZ_PEDAL_DEFINITION,
  defaultPluginRegistry,
  type PluginInstance,
} from "../src/audio/plugin/index.ts";
import { createBackup, restoreBackup } from "../src/storage/backup.ts";
import { newProject, parseProject, validateProject, type Project } from "../src/storage/project.ts";

interface ParamEvent {
  op: "set" | "target" | "ramp" | "cancel";
  value?: number;
  time: number;
  tc?: number;
}

class MockParam {
  value: number;
  events: ParamEvent[] = [];
  constructor(value = 0) {
    this.value = value;
  }
  setValueAtTime(value: number, time: number): void {
    this.events.push({ op: "set", value, time });
  }
  setTargetAtTime(value: number, time: number, tc: number): void {
    this.events.push({ op: "target", value, time, tc });
  }
  linearRampToValueAtTime(value: number, time: number): void {
    this.events.push({ op: "ramp", value, time });
  }
  cancelScheduledValues(time: number): void {
    this.events.push({ op: "cancel", time });
  }
}

class MockNode {
  outputs: unknown[] = [];
  disconnected = false;
  connect(dest: unknown): unknown {
    this.outputs.push(dest);
    return dest;
  }
  disconnect(dest?: unknown): void {
    if (dest !== undefined) {
      this.outputs = this.outputs.filter((o) => o !== dest);
    } else {
      this.outputs = [];
      this.disconnected = true;
    }
  }
}

class MockGain extends MockNode {
  gain = new MockParam(1);
}

class MockShaper extends MockNode {
  oversample = "none";
  curve: Float32Array | null = null;
}

class MockIir extends MockNode {
  feedforward: number[];
  feedback: number[];
  constructor(feedforward: number[], feedback: number[]) {
    super();
    this.feedforward = feedforward;
    this.feedback = feedback;
  }
}

class MockBiquad extends MockNode {
  type = "lowpass";
  Q = new MockParam(0);
  frequency = new MockParam(350);
}

function createMockContext() {
  const nodes: MockNode[] = [];
  const shapers: MockShaper[] = [];
  const iirs: MockIir[] = [];
  const track = <T extends MockNode>(n: T): T => {
    nodes.push(n);
    return n;
  };
  const ctx = {
    sampleRate: 48000,
    currentTime: 0,
    state: "running",
    createGain: () => track(new MockGain()),
    createWaveShaper: () => {
      const s = track(new MockShaper());
      shapers.push(s);
      return s;
    },
    createIIRFilter: (ff: number[], fb: number[]) => {
      const f = track(new MockIir(ff, fb));
      iirs.push(f);
      return f;
    },
    createBiquadFilter: () => track(new MockBiquad()),
  };
  return {
    ctx: ctx as unknown as BaseAudioContext,
    input: new MockGain() as unknown as AudioNode,
    output: new MockGain() as unknown as AudioNode,
    nodes,
    shapers,
    iirs,
  };
}

function makeProject(plugins: PluginInstance[]): Project {
  const project = newProject("proj-drive-state", "Drive State");
  project.tracks.push({
    id: "tr-guitar",
    name: "Guitar",
    kind: "audio",
    instrument: "guitar",
    gainDb: 0,
    pan: 0,
    mute: false,
    solo: false,
    clips: [],
    plugins,
  });
  return project;
}

const PEDALS = [
  {
    def: DISTORTION_PEDAL_DEFINITION,
    typeId: "pocket.drive.distortion",
    driveKey: "gain",
    driveValue: 40,
    driveAlt: 90,
    oldParams: { gain: 40, toneHz: 3000, mix: 80, outputDb: -1 },
  },
  {
    def: FUZZ_PEDAL_DEFINITION,
    typeId: "pocket.drive.fuzz",
    driveKey: "fuzz",
    driveValue: 50,
    driveAlt: 95,
    oldParams: { fuzz: 50, toneHz: 2200, gateBias: 20, outputDb: 1 },
  },
] as const;

describe("reduceAliasing state and toggle on distortion and fuzz pedals", () => {
  for (const pedal of PEDALS) {
    it(`${pedal.typeId}: defaults off and leaves smoothing branches unallocated`, () => {
      const reg = defaultPluginRegistry.get(pedal.typeId);
      assert.ok(reg);
      const desc = reg.parameters.find((p) => p.id === "reduceAliasing");
      assert.ok(desc);
      assert.equal(desc.type, "boolean");
      assert.equal(desc.defaultValue, false);
      assert.equal(desc.automatable, false);

      const inst = defaultPluginRegistry.createInstance(pedal.typeId, { instanceId: `def-${pedal.driveKey}` });
      assert.equal(inst.params.reduceAliasing, false);

      const mock = createMockContext();
      const proc = defaultPluginRegistry.createProcessor(
        { context: mock.ctx, sampleRate: 48000, isOffline: false, bpm: 120 },
        inst,
      );
      assert.equal(proc.getState().params.reduceAliasing, false);
      assert.equal(proc.getLatencySamples(), 0);
      assert.equal(mock.iirs.length, 0);
      assert.equal(mock.shapers.length, 1);
      proc.dispose();
    });

    it(`${pedal.typeId}: upgrades old saved state without reduceAliasing to off and preserves opt-in state`, () => {
      const oldInst: PluginInstance = {
        instanceId: `old-${pedal.driveKey}`,
        typeId: pedal.typeId,
        stateVersion: 1,
        bypass: false,
        params: { ...pedal.oldParams },
      };
      const optInInst: PluginInstance = {
        instanceId: `opt-${pedal.driveKey}`,
        typeId: pedal.typeId,
        stateVersion: 1,
        bypass: false,
        params: { ...pedal.oldParams, reduceAliasing: true },
      };

      const parsed = parseProject(JSON.stringify(makeProject([oldInst, optInInst])));
      const [loadedOld, loadedOpt] = parsed.tracks[0]!.plugins!;
      assert.equal(loadedOld!.stateVersion, 1);
      assert.equal(loadedOld!.params.reduceAliasing, false);
      assert.equal(loadedOld!.params[pedal.driveKey], pedal.driveValue);
      assert.equal(loadedOpt!.stateVersion, 1);
      assert.equal(loadedOpt!.params.reduceAliasing, true);

      const invalid = validateProject(
        makeProject([{ ...optInInst, params: { ...optInInst.params, reduceAliasing: "true" } }]),
      );
      assert.equal(invalid.ok, false);

      // Raw old state passed directly to createProcessor still defaults off without extra nodes.
      const mockOld = createMockContext();
      const rawProc = pedal.def.createProcessor(
        { context: mockOld.ctx, sampleRate: 48000, isOffline: false, bpm: 120 },
        oldInst,
      );
      assert.equal(rawProc.getState().params.reduceAliasing, false);
      assert.equal(mockOld.iirs.length, 0);
      assert.equal(mockOld.shapers.length, 1);
      rawProc.dispose();

      // Opt-in saved state initializes smoothing branches immediately at mount time.
      const mockOpt = createMockContext();
      const host = new DeviceChainHost(mockOpt.ctx, mockOpt.input, mockOpt.output, { initial: [loadedOpt!] });
      const proc = host.getProcessor(optInInst.instanceId)!;
      assert.equal(proc.getState().params.reduceAliasing, true);
      assert.equal(proc.getLatencySamples(), 0);
      assert.equal(mockOpt.iirs.length, 2);
      assert.deepEqual(mockOpt.iirs.map((f) => [f.feedforward, f.feedback]), [
        [[0.75, 0.25], [1]],
        [[1.25, -0.25], [1]],
      ]);
      assert.equal(mockOpt.shapers.length, 3);
      const classic = mockOpt.shapers[0]!;
      const direct = classic.outputs[0] as MockGain;
      const smooth = (mockOpt.shapers[1]!).outputs[0] as MockGain;
      assert.deepEqual(direct.gain.events.at(-1), { op: "set", value: 0, time: 0 });
      assert.deepEqual(smooth.gain.events.at(-1), { op: "set", value: 0.5, time: 0 });
      host.dispose();
    });

    it(`${pedal.typeId}: toggles reduceAliasing in place, updates branch curves, rejects automation, and disposes cleanly`, () => {
      const inst = defaultPluginRegistry.createInstance(pedal.typeId, { instanceId: `tog-${pedal.driveKey}` });
      const mock = createMockContext();
      const host = new DeviceChainHost(mock.ctx, mock.input, mock.output, { initial: [inst] });
      const proc = host.getProcessor(inst.instanceId)!;

      assert.equal(host.scheduleAutomation(inst.instanceId, "reduceAliasing", [{ time: 0, value: 1, ramp: false }]), false);
      assert.equal(mock.iirs.length, 0);
      assert.equal(mock.shapers.length, 1);

      assert.equal(host.setLiveParam(inst.instanceId, "reduceAliasing", true, 0.25), true);
      assert.equal(host.getRebuildCount(), 0);
      assert.equal(proc.getState().params.reduceAliasing, true);
      assert.equal(proc.getLatencySamples(), 0);
      assert.equal(mock.iirs.length, 2);
      assert.equal(mock.shapers.length, 3);

      const classic = mock.shapers[0]!;
      const branchA = mock.shapers[1]!;
      const branchB = mock.shapers[2]!;
      assert.ok(classic.curve);
      assert.equal(branchA.curve, classic.curve);
      assert.equal(branchB.curve, classic.curve);

      const direct = classic.outputs[0] as MockGain;
      const smooth = branchA.outputs[0] as MockGain;
      assert.deepEqual(direct.gain.events.slice(-2), [
        { op: "cancel", time: 0.25 },
        { op: "target", value: 0, time: 0.25, tc: 0.015 },
      ]);
      assert.deepEqual(smooth.gain.events.slice(-2), [
        { op: "cancel", time: 0.25 },
        { op: "target", value: 0.5, time: 0.25, tc: 0.015 },
      ]);

      // Updating drive propagates the new curve to classic and both smoothing branches.
      const prevCurve = classic.curve;
      assert.equal(host.setLiveParam(inst.instanceId, pedal.driveKey, pedal.driveAlt, 0.5), true);
      assert.notEqual(classic.curve, prevCurve);
      assert.equal(branchA.curve, classic.curve);
      assert.equal(branchB.curve, classic.curve);

      // Syncing back to false toggles off in place without recreating branches.
      const nextState = { ...proc.getState(), params: { ...proc.getState().params, reduceAliasing: false } };
      host.syncInstances([nextState]);
      assert.equal(host.getRebuildCount(), 0);
      assert.equal(proc.getState().params.reduceAliasing, false);
      assert.equal(mock.iirs.length, 2);
      assert.equal(mock.shapers.length, 3);
      assert.equal(direct.gain.events.at(-1)?.op, "target");
      assert.equal(direct.gain.events.at(-1)?.value, 1);
      assert.equal(smooth.gain.events.at(-1)?.op, "target");
      assert.equal(smooth.gain.events.at(-1)?.value, 0);

      host.dispose();
      assert.equal(smooth.disconnected, true);
      assert.equal(mock.iirs.every((n) => n.disconnected), true);
      assert.equal(mock.shapers.every((n) => n.disconnected), true);
    });
  }

  it("roundtrips reduceAliasing off and opt-in states through .pocket backups", async () => {
    const project = makeProject([
      defaultPluginRegistry.createInstance("pocket.drive.distortion", { instanceId: "dist-off", params: { reduceAliasing: false } }),
      defaultPluginRegistry.createInstance("pocket.drive.distortion", { instanceId: "dist-on", params: { reduceAliasing: true } }),
      defaultPluginRegistry.createInstance("pocket.drive.fuzz", { instanceId: "fuzz-off", params: { reduceAliasing: false } }),
      defaultPluginRegistry.createInstance("pocket.drive.fuzz", { instanceId: "fuzz-on", params: { reduceAliasing: true } }),
    ]);

    const blob = await createBackup(project);
    const stored: Project[] = [];
    const restored = await restoreBackup(blob, {
      async addWithAudio(next, recordings) {
        assert.equal(recordings.size, 0);
        stored.push(next);
      },
    });
    assert.equal(stored.length, 1);

    const byId = new Map((restored.project.tracks[0]?.plugins ?? []).map((p) => [p.instanceId, p]));
    assert.equal(byId.get("dist-off")?.params.reduceAliasing, false);
    assert.equal(byId.get("dist-on")?.params.reduceAliasing, true);
    assert.equal(byId.get("fuzz-off")?.params.reduceAliasing, false);
    assert.equal(byId.get("fuzz-on")?.params.reduceAliasing, true);
    assert.equal(stored[0]?.tracks[0]?.plugins?.length, 4);
  });
});
