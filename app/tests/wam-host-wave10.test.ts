import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  WAM_ALLOWLIST,
  WAM_MAX_PARAM_BYTES,
  WAM_MAX_PARAM_KEYS,
  WAM_SDK_INFO,
  isAllowlistedWamType,
  isWamTypeId,
  resolveAllowlistedWam,
  resolveRelativeWamUrl,
  validateWamSavedParams,
} from "../src/audio/wam/wamAllowlist.ts";
import {
  WamHostManager,
  WamSecurityError,
  isWamRuntimeSupported,
  type WamModuleConstructor,
  type WamModuleInstance,
  type WamNodeLike,
  type WamParameterInfoLike,
  type WamScheduledEventLike,
} from "../src/audio/wam/wamHost.ts";
import {
  WamDeviceProcessor,
  evaluateWamExportPolicy,
  getWamExportPolicy,
} from "../src/audio/wam/wamAdapter.ts";
import { defaultPluginRegistry } from "../src/audio/plugin/registry.ts";
import { DeviceChainHost } from "../src/audio/plugin/chainHost.ts";
import { buildDeviceCatalog } from "../src/studio/deviceBrowser.ts";
import {
  newProject,
  parseProject,
  validateProject,
  type PluginInstance,
} from "../src/storage/project.ts";
import { createBackup, restoreBackup } from "../src/storage/backup.ts";
import { MemoryProjectStore } from "../src/storage/db.ts";
import { renderWamSuiteHtml, WamGuiMountController } from "../src/studio/wamUi.ts";

/* ── Minimal deterministic AudioContext / GainNode harness (error-state & contract tests) ── */

class FakeAudioParam {
  value: number;
  readonly ops: Array<{ op: string; value?: number; time?: number }> = [];
  constructor(initial = 0) {
    this.value = initial;
  }
  setValueAtTime(value: number, time: number): this {
    this.value = value;
    this.ops.push({ op: "setValueAtTime", value, time });
    return this;
  }
  setTargetAtTime(value: number, time: number): this {
    this.value = value;
    this.ops.push({ op: "setTargetAtTime", value, time });
    return this;
  }
  linearRampToValueAtTime(value: number, time: number): this {
    this.value = value;
    this.ops.push({ op: "linearRampToValueAtTime", value, time });
    return this;
  }
  cancelScheduledValues(time: number): this {
    this.ops.push({ op: "cancelScheduledValues", time });
    return this;
  }
}

class FakeAudioNode {
  readonly connections = new Set<object>();
  disconnectedCount = 0;
  connect(dest: object): object {
    this.connections.add(dest);
    return dest;
  }
  disconnect(dest?: object): void {
    this.disconnectedCount += 1;
    if (dest) this.connections.delete(dest);
    else this.connections.clear();
  }
}

class FakeGainNode extends FakeAudioNode {
  readonly gain = new FakeAudioParam(1);
}

function makeFakeAudioContext(options?: { withWorklet?: boolean; sampleRate?: number }): BaseAudioContext {
  const withWorklet = options?.withWorklet ?? true;
  const ctx: Record<string, unknown> = {
    currentTime: 1.0,
    sampleRate: options?.sampleRate ?? 48000,
    createGain: () => new FakeGainNode(),
    destination: new FakeAudioNode(),
  };
  if (withWorklet) {
    ctx.audioWorklet = {
      addModule: async () => undefined,
    };
  }
  return ctx as unknown as BaseAudioContext;
}

interface FakeWamHarness {
  loaderCalls: string[];
  groupInitCount: number;
  instances: Array<{
    groupId: string;
    destroyed: number;
    params: Record<string, number>;
    scheduledEvents: WamScheduledEventLike[];
    clearedCount: number;
    node: WamNodeLike & FakeAudioNode;
  }>;
  createLoader: (opts?: { failCount?: number; delayMs?: number }) => (url: string) => Promise<unknown>;
}

function makeFakeWamHarness(
  configure?: (instance: WamModuleInstance) => void | Promise<void>,
): FakeWamHarness {
  const harness: FakeWamHarness = {
    loaderCalls: [],
    groupInitCount: 0,
    instances: [],
    createLoader(opts) {
      let remainingFailures = opts?.failCount ?? 0;
      const delayMs = opts?.delayMs ?? 0;
      return async (url: string) => {
        harness.loaderCalls.push(url);
        if (delayMs > 0) {
          await new Promise((resolve) => setTimeout(resolve, delayMs));
        }
        if (url.endsWith("/wam/sdk/index.js") || url.includes("wam/sdk/index.js")) {
          return {
            apiVersion: WAM_SDK_INFO.apiVersion,
            initializeWamHost: async () => {
              harness.groupInitCount += 1;
              return [`group-${harness.groupInitCount}`, `key-${harness.groupInitCount}`];
            },
          };
        }
        if (remainingFailures > 0) {
          remainingFailures -= 1;
          throw new Error("Simulated deterministic module load failure");
        }
        const ModuleClass: WamModuleConstructor = {
          async createInstance(groupId: string) {
            const record = {
              groupId,
              destroyed: 0,
              params: { gain: 1.0, bypass: 0 } as Record<string, number>,
              scheduledEvents: [] as WamScheduledEventLike[],
              clearedCount: 0,
              node: null as unknown as WamNodeLike & FakeAudioNode,
            };
            const node = Object.assign(new FakeAudioNode(), {
              async getParameterInfo(): Promise<Record<string, WamParameterInfoLike>> {
                return {
                  gain: {
                    id: "gain",
                    label: "Gain",
                    type: "float",
                    defaultValue: 1.0,
                    minValue: 0.0,
                    maxValue: 2.0,
                  },
                  bypass: {
                    id: "bypass",
                    label: "Bypass",
                    type: "boolean",
                    defaultValue: 0,
                    minValue: 0,
                    maxValue: 1,
                  },
                };
              },
              async getParameterValues() {
                return {
                  gain: { id: "gain", value: record.params.gain, normalized: false },
                  bypass: { id: "bypass", value: record.params.bypass, normalized: false },
                };
              },
              async setParameterValues(values: Record<string, { value: number }>) {
                for (const [k, v] of Object.entries(values)) {
                  record.params[k] = v.value;
                }
              },
              scheduleEvents(...events: WamScheduledEventLike[]) {
                record.scheduledEvents.push(...events);
              },
              clearEvents() {
                record.clearedCount += 1;
              },
              destroy() {
                record.destroyed += 1;
              },
            });
            record.node = node;
            harness.instances.push(record);
            const instance: WamModuleInstance = {
              audioNode: node,
              descriptor: {
                identifier: WAM_ALLOWLIST[0].wamIdentifier,
                apiVersion: WAM_ALLOWLIST[0].apiVersion,
                name: "WamExampleTemplate",
                vendor: "WebAudioModules",
                version: "1.0.0",
              },
              async createGui() {
                return { tagName: "DIV", dataset: {} } as unknown as HTMLElement;
              },
              destroyGui() {
                // no-op in headless Node unit test
              },
            };
            await configure?.(instance);
            return instance;
          },
        };
        return { default: ModuleClass };
      };
    },
  };
  return harness;
}

function testProcessor(harness: FakeWamHarness, stateVersion = 1, instrument = false): WamDeviceProcessor {
  return new WamDeviceProcessor(
    { context: makeFakeAudioContext(), sampleRate: 48000, bpm: 120, isOffline: false },
    { instanceId: "test", typeId: WAM_ALLOWLIST[0].typeId, stateVersion, bypass: false,
      params: { gain: 0.5, bypass: true, opaque: "keep me" } },
    { hostManager: new WamHostManager({ moduleLoader: harness.createLoader() }), instrument },
  );
}

describe("Wave 10: WAM Host Contract, Security & Deterministic Edge Cases", () => {
  it("preserves exact CP-09 built-in catalog counts (91 instruments / 24 effects / 68 presets)", () => {
    const { entries } = buildDeviceCatalog();
    const instruments = entries.filter((d) => d.kind === "instrument");
    const effects = entries.filter((d) => d.kind === "effect");
    const presets = entries.filter((d) => d.kind === "preset");
    assert.equal(instruments.length, 91, "Built-in instrument count must remain exactly 91");
    assert.equal(effects.length, 24, "Built-in effect count must remain exactly 24");
    assert.equal(presets.length, 68, "Built-in preset count must remain exactly 68");
  });

  it("enforces strict local allowlist and blocks arbitrary or unknown WAM typeIds with zero loader calls", async () => {
    assert.equal(WAM_ALLOWLIST.length, 1);
    assert.equal(WAM_SDK_INFO.version, "0.0.12");
    assert.equal(WAM_SDK_INFO.apiVersion, "2.0.0-alpha.6");

    assert.equal(isWamTypeId("wam.webaudiomodules.example-template"), true);
    assert.equal(isAllowlistedWamType("wam.webaudiomodules.example-template"), true);
    assert.equal(isAllowlistedWamType("wam.evil.remote-synth"), false);
    assert.equal(resolveAllowlistedWam("https://evil.example/plugin.js"), null);
    assert.equal(resolveAllowlistedWam("pocket.fx.gain"), null);

    const harness = makeFakeWamHarness();
    const manager = new WamHostManager({
      moduleLoader: harness.createLoader(),
      baseUrl: "https://studio.local/app/",
    });
    const ctx = makeFakeAudioContext();

    await assert.rejects(
      () => manager.createWamInstance(ctx, "wam.unknown.external-plugin"),
      (err: unknown) => err instanceof WamSecurityError,
    );
    assert.equal(harness.loaderCalls.length, 0, "Blocked WAM typeId must trigger zero loader/network calls");
  });

  it("resolves subpath-safe relative WAM URLs and rejects absolute, scheme, and traversal URLs", () => {
    assert.equal(
      resolveRelativeWamUrl("wam/sdk/index.js", "https://example.com/"),
      "https://example.com/wam/sdk/index.js",
    );
    assert.equal(
      resolveRelativeWamUrl("wam/modules/wam-example-template/index.js", "https://example.com/nested/studio/index.html"),
      "https://example.com/nested/studio/wam/modules/wam-example-template/index.js",
    );

    const forbidden = [
      "https://cdn.evil.test/wam.js",
      "http://localhost/wam.js",
      "//cdn.evil.test/wam.js",
      "data:text/javascript,alert(1)",
      "blob:https://example.com/1234",
      "/wam/sdk/index.js",
      "../escape/index.js",
      "wam/../../etc/passwd",
      "wam\\sdk\\index.js",
      "",
    ];
    for (const bad of forbidden) {
      assert.throws(
        () => resolveRelativeWamUrl(bad, "https://example.com/nested/studio/"),
        Error,
        `Expected Error for path: ${bad}`,
      );
    }
  });

  it("enforces bounded saved parameter state (max 128 keys, 32 KiB UTF-8, finite primitives)", () => {
    const valid = validateWamSavedParams({ gain: 1.25, bypass: false, mode: "warm" });
    assert.equal(valid.issues.length, 0);
    assert.deepEqual(valid.params, { gain: 1.25, bypass: false, mode: "warm" });

    // Too many keys
    const many: Record<string, number> = {};
    for (let i = 0; i <= WAM_MAX_PARAM_KEYS; i++) many[`p${i}`] = i;
    const manyRes = validateWamSavedParams(many);
    assert.ok(manyRes.issues.length > 0);
    assert.equal(Object.keys(manyRes.params).length, WAM_MAX_PARAM_KEYS);

    // Oversized UTF-8 bytes
    const big: Record<string, string> = {};
    for (let i = 0; i < 30; i++) big[`k${i}`] = "a".repeat(1500);
    assert.ok(JSON.stringify(big).length > WAM_MAX_PARAM_BYTES);
    const bigRes = validateWamSavedParams(big);
    assert.ok(bigRes.issues.length > 0);

    // Non-finite number & nested object
    assert.ok(validateWamSavedParams({ gain: Number.NaN }).issues.length > 0);
    assert.ok(validateWamSavedParams({ nested: { a: 1 } }).issues.length > 0);
  });

  it("deduplicates host group per BaseAudioContext via WeakMap and detects missing AudioWorklet", async () => {
    assert.equal(isWamRuntimeSupported(null).supported, false);
    assert.equal(isWamRuntimeSupported(makeFakeAudioContext({ withWorklet: false })).supported, false);
    assert.equal(isWamRuntimeSupported(makeFakeAudioContext({ withWorklet: true })).supported, true);

    const harness = makeFakeWamHarness();
    const manager = new WamHostManager({
      moduleLoader: harness.createLoader(),
      baseUrl: "https://studio.local/",
    });
    const ctx1 = makeFakeAudioContext();
    const ctx2 = makeFakeAudioContext();

    const [g1a, g1b] = await Promise.all([
      manager.getHostGroup(ctx1),
      manager.getHostGroup(ctx1),
    ]);
    assert.equal(g1a.hostGroupId, g1b.hostGroupId);
    assert.equal(harness.groupInitCount, 1, "Concurrent host-group init on same context must deduplicate");

    const g2 = await manager.getHostGroup(ctx2);
    assert.notEqual(g2.hostGroupId, g1a.hostGroupId);
    assert.equal(harness.groupInitCount, 2, "Distinct BaseAudioContext must initialize its own host group");
  });

  it("handles load failure, retry, abort during loading with zero node leaks, and idempotent disposal", async () => {
    const harness = makeFakeWamHarness();
    const manager = new WamHostManager({
      moduleLoader: harness.createLoader({ failCount: 1 }),
      baseUrl: "https://studio.local/",
    });
    const ctx = makeFakeAudioContext();
    const inst: PluginInstance = {
      instanceId: "wam-slot-1",
      typeId: "wam.webaudiomodules.example-template",
      stateVersion: 1,
      bypass: false,
      params: { gain: 1.4 },
    };

    const proc = new WamDeviceProcessor(
      { context: ctx, sampleRate: 48000, bpm: 120, isOffline: false, liveInput: false },
      inst,
      { hostManager: manager, baseUrl: "https://studio.local/" },
    );

    // First prepare fails cleanly
    await proc.prepare();
    assert.equal(proc.getStatus().status, "failed");
    assert.ok(proc.getStatus().error);

    // Retry succeeds
    await proc.retry();
    assert.equal(proc.getStatus().status, "ready");
    assert.equal(harness.instances.length, 1);
    assert.equal(harness.instances[0].params.gain, 1.4);

    // Idempotent repeated disposal
    proc.dispose();
    proc.dispose();
    assert.equal(harness.instances[0].destroyed, 1, "Repeated dispose must destroy underlying WAM node exactly once");

    // Abort / dispose during slow in-flight load must destroy late-arriving node
    const slowHarness = makeFakeWamHarness();
    const slowManager = new WamHostManager({
      moduleLoader: slowHarness.createLoader({ delayMs: 25 }),
      baseUrl: "https://studio.local/",
    });
    const slowProc = new WamDeviceProcessor(
      { context: ctx, sampleRate: 48000, bpm: 120, isOffline: false, liveInput: false },
      { ...inst, instanceId: "wam-slot-abort" },
      { hostManager: slowManager, baseUrl: "https://studio.local/" },
    );
    const pending = slowProc.prepare();
    slowProc.dispose();
    await pending;
    for (const created of slowHarness.instances) {
      assert.equal(created.destroyed, 1, "Late-arriving WAM node after mid-load disposal must be destroyed");
    }
  });

  it("supports two independent instances, dry/wet bypass, MIDI & automation scheduling, and CC123 cancel", async () => {
    const harness = makeFakeWamHarness();
    const manager = new WamHostManager({
      moduleLoader: harness.createLoader(),
      baseUrl: "https://studio.local/",
    });
    const ctx = makeFakeAudioContext();

    const p1 = new WamDeviceProcessor(
      { context: ctx, sampleRate: 48000, bpm: 120, isOffline: false, liveInput: false },
      {
        instanceId: "wam-a",
        typeId: "wam.webaudiomodules.example-template",
        stateVersion: 1,
        bypass: false,
        params: { gain: 0.25 },
      },
      { hostManager: manager, baseUrl: "https://studio.local/" },
    );
    const p2 = new WamDeviceProcessor(
      { context: ctx, sampleRate: 48000, bpm: 120, isOffline: false, liveInput: false },
      {
        instanceId: "wam-b",
        typeId: "wam.webaudiomodules.example-template",
        stateVersion: 1,
        bypass: false,
        params: { gain: 1.5 },
      },
      { hostManager: manager, baseUrl: "https://studio.local/" },
    );

    await Promise.all([p1.prepare(), p2.prepare()]);
    assert.equal(harness.instances.length, 2);
    assert.equal(harness.instances[0].params.gain, 0.25);
    assert.equal(harness.instances[1].params.gain, 1.5);

    // Mutating p1 must not affect p2
    p1.updateParam("gain", 0.5);
    assert.equal(harness.instances[0].params.gain, 0.5);
    assert.equal(harness.instances[1].params.gain, 1.5);

    // Bypass toggles dry/wet cleanly
    p1.setBypass(true, 1.0);
    p1.setBypass(false, 1.1);

    // MIDI scheduling + automation + cancel (clearEvents + CC123)
    p1.sendNoteOn(60, 0.8, 1.2);
    p1.sendNoteOff(60, 1.7);
    p1.scheduleAutomation("gain", [{ time: 1.3, value: 1.75, ramp: false }], 0);
    const events = harness.instances[0].scheduledEvents;
    assert.ok(events.some((e) => e.type === "wam-midi" && e.data.bytes[0] === 0x90 && e.data.bytes[1] === 60));
    assert.ok(events.some((e) => e.type === "wam-midi" && e.data.bytes[0] === 0x80 && e.data.bytes[1] === 60));
    assert.ok(events.some((e) => e.type === "wam-automation" && e.data.id === "gain" && e.data.value === 1.75));

    p1.cancelScheduled(1.4);
    assert.ok(harness.instances[0].clearedCount >= 1);
    assert.ok(
      harness.instances[0].scheduledEvents.some(
        (e) => e.type === "wam-midi" && e.data.bytes[0] === 0xb0 && e.data.bytes[1] === 123,
      ),
      "cancelScheduled must emit MIDI CC 123 All Notes Off",
    );

    p1.dispose();
    p2.dispose();
  });

  it("keeps unknown WAM effects inert in DeviceChainHost and enforces offline export policy", () => {
    const ctx = makeFakeAudioContext();
    const input = ctx.createGain();
    const output = ctx.createGain();
    const chain = new DeviceChainHost(ctx, input, output, {
      registry: defaultPluginRegistry,
      bpm: 120,
      liveInput: false,
    });

    chain.syncInstances([
      {
        instanceId: "unknown-wam-1",
        typeId: "wam.thirdparty.missing-reverb",
        stateVersion: 1,
        bypass: false,
        params: { decay: 0.7 },
      },
    ]);

    const proc = chain.getProcessor("unknown-wam-1");
    assert.ok(proc);
    assert.equal(proc.isPlaceholder, true);

    // Export policy: allowlisted offline-capable module passes
    const allowPolicy = getWamExportPolicy("wam.webaudiomodules.example-template");
    assert.equal(allowPolicy.mode, "offline-render");

    const okInstances: PluginInstance[] = [
      {
        instanceId: "wam-ok",
        typeId: "wam.webaudiomodules.example-template",
        stateVersion: 1,
        bypass: false,
        params: { gain: 1.2 },
      },
    ];
    assert.equal(evaluateWamExportPolicy(okInstances).allowed, true);

    // Unknown active WAM effect blocks export with explicit bypass/remove alternatives
    const withMissingFx: PluginInstance[] = [
      ...okInstances,
      {
        instanceId: "wam-missing-fx",
        typeId: "wam.thirdparty.missing-reverb",
        stateVersion: 1,
        bypass: false,
        params: {},
      },
    ];
    const blockedFx = evaluateWamExportPolicy(withMissingFx);
    assert.equal(blockedFx.allowed, false);
    assert.equal(blockedFx.blockedDevices.length, 1);
    assert.ok(blockedFx.blockedDevices[0].alternatives.some((a) => /bypass/i.test(a)));

    // Bypassing the missing effect unblocks export
    withMissingFx[1].bypass = true;
    assert.equal(evaluateWamExportPolicy(withMissingFx).allowed, true);

    // Missing active WAM instrument blocks export and is never silently replaced
    const blockedInst = evaluateWamExportPolicy(okInstances, {
      typeId: "wam.thirdparty.missing-synth",
      enabled: true,
    });
    assert.equal(blockedInst.allowed, false);
    assert.equal(blockedInst.blockedDevices.length, 1);
    assert.equal(blockedInst.blockedDevices[0].typeId, "wam.thirdparty.missing-synth");

    chain.dispose();
  });

  it("round-trips Track.wamInstrument and WAM insert plugins through JSON and .pocket backup", async () => {
    const project = newProject("wam-persist-1", "WAM Persistence");
    const tr = {
      id: "tr-wam-1",
      name: "Lead Synth",
      kind: "midi" as const,
      instrument: "synth",
      gainDb: 0,
      pan: 0,
      mute: false,
      solo: false,
      clips: [],
      plugins: [] as PluginInstance[],
      wamInstrument: undefined as any,
    };
    project.tracks.push(tr);
    tr.plugins = [
      {
        instanceId: "wam-fx-1",
        typeId: "wam.webaudiomodules.example-template",
        stateVersion: 1,
        bypass: false,
        params: { gain: 0.75, bypass: false },
      },
    ];
    tr.wamInstrument = {
      instanceId: "wam-inst-1",
      typeId: "wam.webaudiomodules.example-template",
      stateVersion: 1,
      enabled: true,
      params: { gain: 1.1 },
    };

    const validated = validateProject(project);
    assert.equal(validated.ok, true);
    if (!validated.ok) return;
    assert.equal(validated.project.tracks[0].wamInstrument?.typeId, "wam.webaudiomodules.example-template");
    assert.equal(validated.project.tracks[0].plugins?.[0].typeId, "wam.webaudiomodules.example-template");

    const json = JSON.stringify(validated.project);
    const fromJson = parseProject(json);
    assert.deepEqual(fromJson.tracks[0].wamInstrument, validated.project.tracks[0].wamInstrument);
    assert.deepEqual(fromJson.tracks[0].plugins, validated.project.tracks[0].plugins);

    const store = new MemoryProjectStore();
    await store.save(validated.project);
    const backupBlob = await createBackup(validated.project, store);
    const targetStore = new MemoryProjectStore();
    const restored = await restoreBackup(backupBlob, targetStore);
    assert.deepEqual(restored.project.tracks[0].wamInstrument, validated.project.tracks[0].wamInstrument);
    assert.deepEqual(restored.project.tracks[0].plugins, validated.project.tracks[0].plugins);

    const future = JSON.parse(json);
    future.tracks[0].wamInstrument.stateVersion = 99;
    future.tracks[0].plugins[0].stateVersion = 99;
    const futureTrack = parseProject(JSON.stringify(future)).tracks[0];
    assert.deepEqual(futureTrack.wamInstrument, future.tracks[0].wamInstrument);
    assert.deepEqual(futureTrack.plugins, future.tracks[0].plugins);
    for (const field of [{ enabled: "false" }, { stateVersion: 1001 }, { instanceId: "wam-fx-1" }, { params: null }]) {
      const invalid = JSON.parse(json);
      Object.assign(invalid.tracks[0].wamInstrument, field);
      assert.equal(validateProject(invalid).ok, false);
    }
    const invalidEffect = JSON.parse(json);
    invalidEffect.tracks[0].plugins[0].params.constructor = 1;
    assert.equal(validateProject(invalidEffect).ok, false);

    // Malformed wamInstrument rejected cleanly
    const bad = JSON.parse(json);
    bad.tracks[0].wamInstrument.typeId = "not-a-wam-id";
    const badRes = validateProject(bad);
    assert.equal(badRes.ok, false);
  });

  it("preserves future versions without loading them or allowing active export", async () => {
    const harness = makeFakeWamHarness();
    const proc = testProcessor(harness, 2);
    const state = proc.getState();
    await proc.prepare();
    await proc.retry();
    assert.equal(proc.getStatus().status, "unavailable");
    assert.match(proc.unavailableReason!, /state version 2/);
    assert.deepEqual(proc.getState(), state);
    assert.equal(harness.loaderCalls.length, 0);
    assert.equal(evaluateWamExportPolicy([state]).allowed, false);
    assert.equal(evaluateWamExportPolicy([], { ...state, enabled: true }).allowed, false);
    assert.equal(evaluateWamExportPolicy([{ ...state, bypass: true }]).allowed, true);
    proc.dispose();
  });

  it("destroys wrong-version, incompatible and non-restoring nodes before wet routing", async () => {
    const faults: Array<(instance: WamModuleInstance) => void> = [
      (instance) => { instance.descriptor!.version = "9.0.0"; },
      (instance) => { instance.descriptor!.identifier = "unknown"; },
      (instance) => { instance.audioNode.scheduleEvents = undefined; },
      (instance) => { instance.audioNode.setParameterValues = async () => {}; },
      (instance) => { instance.audioNode.getCompensationDelay = async () => 128; },
    ];
    for (const fault of faults) {
      const harness = makeFakeWamHarness(fault);
      const proc = testProcessor(harness);
      await proc.prepare();
      assert.equal(proc.getStatus().status, "failed");
      assert.equal(harness.instances[0].node.connections.size, 0);
      assert.equal(harness.instances[0].destroyed, 1);
      assert.equal(proc.getState().params.opaque, "keep me");
      proc.dispose();
    }
  });

  it("aborts a hung query promptly, permits retry and destroys late GUI results once", async () => {
    let queryStarted!: () => void;
    const started = new Promise<void>((resolve) => { queryStarted = resolve; });
    let releaseGui!: (el: Element) => void;
    let destroyed = 0;
    let firstAttempt = true;
    const harness = makeFakeWamHarness((instance) => {
      if (firstAttempt) {
        firstAttempt = false;
        instance.audioNode.getParameterInfo = () => {
          queryStarted();
          return new Promise(() => {});
        };
      }
      instance.createGui = () => new Promise<Element>((resolve) => { releaseGui = resolve; });
      instance.destroyGui = () => { destroyed++; };
    });
    const proc = testProcessor(harness);
    const controller = new AbortController();
    const pending = proc.prepare(controller.signal);
    await started;
    controller.abort();
    await pending;
    assert.equal(harness.instances[0].destroyed, 1);
    assert.equal(proc.getStatus().status, "idle");
    await proc.prepare();
    assert.equal(proc.getStatus().status, "ready");
    const opening = proc.createGui();
    proc.dispose();
    releaseGui({} as Element);
    assert.equal(await opening, null);
    assert.equal(destroyed, 1);
    assert.equal(harness.instances[1].destroyed, 1);
  });

  it("cleans up an instance created after removal with no wet connection", async () => {
    let entered!: () => void;
    let resume!: () => void;
    const started = new Promise<void>((resolve) => { entered = resolve; });
    const harness = makeFakeWamHarness(() => {
      entered();
      return new Promise<void>((resolve) => { resume = resolve; });
    });
    const proc = testProcessor(harness);
    const pending = proc.prepare();
    await started;
    proc.dispose();
    resume();
    await pending;
    await new Promise<void>((resolve) => setImmediate(resolve));
    assert.equal(harness.instances.length, 1);
    assert.equal(harness.instances[0].destroyed, 1);
    assert.equal(harness.instances[0].node.connections.size, 0);
  });

  it("honors slot bypass separately from instrument settings, ramps, panic and the render barrier", async () => {
    const harness = makeFakeWamHarness();
    const effect = testProcessor(harness);
    const instrument = testProcessor(harness, 1, true);
    await effect.prepare();
    await instrument.prepare();
    assert.equal(harness.instances[0].params.bypass, 0);
    assert.equal(harness.instances[1].params.bypass, 1);
    assert.equal(harness.instances[0].params.opaque, undefined);
    effect.scheduleAutomation("gain", [
      { time: 1, value: 0, ramp: false },
      { time: 2, value: 2, ramp: true },
      { time: 3, value: 0, ramp: false },
    ]);
    effect.scheduleAutomation("unknown", [{ time: 4, value: 99, ramp: false }]);
    const events = harness.instances[0].scheduledEvents;
    assert.equal(events.length, 42);
    assert.deepEqual(events[20], {
      type: "wam-automation", time: 1.5, data: { id: "gain", value: 1, normalized: false },
    });
    instrument.sendNoteOn(60, 0.8, 1.01);
    instrument.sendNoteOff(60, 2);
    instrument.cancelScheduled(1.4);
    assert.ok(harness.instances[1].scheduledEvents.some((event) =>
      event.type === "wam-midi" && event.time === 1.4 && event.data.bytes[0] === 0x80 && event.data.bytes[1] === 60));
    await effect.flushEvents();
    harness.instances[0].node.getParameterValues = async () => { throw new Error("processor lost"); };
    await assert.rejects(effect.flushEvents(), /processor lost/);
    effect.dispose();
    instrument.dispose();
  });

  it("renders XSS-safe WAM Suite UI across states and restores focus on Escape via WamGuiMountController", async () => {
    const html = renderWamSuiteHtml({
      trackId: "tr-1",
      trackName: `<img src=x onerror="alert(1)">`,
      runtimeSupported: true,
      catalog: [
        {
          typeId: "wam.webaudiomodules.example-template",
          name: "WAM Example Template",
          vendor: "WebAudioModules",
          version: "1.0.0",
          license: "MIT",
          capabilities: ["effect", "instrument", "midi", "gui", "offline"],
          supportsEffect: true,
          supportsInstrument: true,
          supportsMidi: true,
          hasGui: true,
          offlineCapable: true,
        },
      ],
      effectSlots: [
        {
          instanceId: "wam-fx-1",
          typeId: "wam.webaudiomodules.example-template",
          name: "WAM Example Template",
          vendor: "WebAudioModules",
          version: "1.0.0",
          bypass: false,
          status: "failed",
          errorMessage: `<script>alert("xss")</script>`,
          unallowlisted: false,
          hasGui: true,
          guiOpen: false,
          offlineCapable: true,
          parameters: [
            { id: "gain", label: "Gain", type: "number", value: 1.0, min: 0, max: 2, defaultValue: 1 },
          ],
        },
      ],
      wamInstrument: {
        instanceId: "wam-missing-inst",
        typeId: "wam.unknown.synth",
        name: "wam.unknown.synth",
        vendor: "Unknown",
        version: "1",
        status: "unavailable",
        missing: true,
        errorMessage: "Not in local allowlist",
        unallowlisted: true,
        hasGui: false,
        guiOpen: false,
        offlineCapable: false,
        parameters: [],
      },
    });

    assert.ok(!html.includes(`<img src=x`), "Track name must be HTML-escaped");
    assert.ok(!html.includes(`<script>alert("xss")</script>`), "Error text must be HTML-escaped");
    assert.ok(html.includes(`data-wam-action="retry-effect"`), "Failed slot must render Retry action");
    assert.ok(html.includes(`data-wam-param="gain"`), "Generic parameter control fallback must render");
    assert.ok(
      /not silently replaced/i.test(html),
      "Missing instrument notice must render",
    );

    // Verify controller openGui / closeGui & Escape focus restore contract
    let focusRestored = false;
    let guiDestroyed = 0;
    const triggerEl = {
      isConnected: true,
      focus() {
        focusRestored = true;
      },
    } as unknown as HTMLElement;
    const fakeGuiEl = { nodeType: 1 } as unknown as HTMLElement;
    const listeners = new Map<string, Array<(ev: unknown) => void>>();
    const appended: unknown[] = [];
    const container = {
      textContent: "",
      appendChild(el: unknown) {
        appended.push(el);
        return el;
      },
      addEventListener(type: string, fn: (ev: unknown) => void) {
        const list = listeners.get(type) ?? [];
        list.push(fn);
        listeners.set(type, list);
      },
      removeEventListener(type: string, fn: (ev: unknown) => void) {
        const list = listeners.get(type) ?? [];
        listeners.set(type, list.filter((x) => x !== fn));
      },
      focus() {},
    } as unknown as HTMLElement;

    const controller = new WamGuiMountController();
    const res = await controller.openGui(
      "wam-fx-1",
      container,
      {
        createGui: async () => fakeGuiEl,
        destroyGui: () => {
          guiDestroyed += 1;
        },
      },
      triggerEl,
    );
    assert.equal(res.ok, true);
    assert.equal(controller.isMounted("wam-fx-1"), true);
    assert.equal(appended.length, 1);

    // Simulate Escape keydown on container
    const keyHandlers = listeners.get("keydown") ?? [];
    for (const h of keyHandlers) {
      h({ key: "Escape", preventDefault() {}, stopPropagation() {} });
    }
    assert.equal(controller.isMounted("wam-fx-1"), false);
    assert.equal(guiDestroyed, 1);
    assert.equal(focusRestored, true);
  });
});
