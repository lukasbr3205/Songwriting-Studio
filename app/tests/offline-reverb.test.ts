import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { offlineReverbGroups } from "../src/audio/offlineReverb.ts";
import { resolveMixAudibility, type ResolvedAudibility } from "../src/audio/mixGraph.ts";
import {
  newProject,
  type PluginInstance,
  type Project,
  type Track,
} from "../src/storage/project.ts";

function reverbPedal(
  overrides: Partial<PluginInstance> = {},
): PluginInstance {
  return {
    instanceId: "rev-1",
    typeId: "pocket.space.reverb",
    stateVersion: 1,
    bypass: false,
    params: { decaySec: 1.8, preDelayMs: 18, dampingHz: 4800, mix: 28, outputDb: 0 },
    ...overrides,
  };
}

function makeTrack(id: string, overrides: Partial<Track> = {}): Track {
  return {
    id,
    name: id,
    kind: "midi",
    instrument: "guitar",
    gainDb: 0,
    pan: 0,
    mute: false,
    solo: false,
    clips: [],
    fx: { reverb: 25 },
    ...overrides,
  };
}

function makeProject(tracks: Track[]): Project {
  return { ...newProject("offline-reverb-test"), tracks };
}

function makeAudibility(
  tracks: readonly Track[],
  overrides: Partial<ResolvedAudibility> = {},
): ResolvedAudibility {
  return {
    trackAudible: new Map(tracks.map((t) => [t.id, !t.mute])),
    groupAudible: true,
    roomAudible: true,
    delayAudible: true,
    anySolo: false,
    returnSoloOnly: false,
    ...overrides,
  };
}

function groupIds(groups: readonly Track[][]): string[][] {
  return groups.map((g) => g.map((t) => t.id));
}

function freezeDeep<T>(value: T): T {
  if (value && typeof value === "object" && !(value instanceof Map)) {
    Object.freeze(value);
    for (const child of Object.values(value as Record<string, unknown>)) {
      freezeDeep(child);
    }
  }
  return value;
}

describe("offlineReverbGroups: strip pooling", () => {
  it("groups audible strip tracks sharing outputBus and static pan regardless of gainDb or reverb amount", () => {
    const tracks = [
      makeTrack("a", { outputBus: undefined, pan: 0, gainDb: -6, fx: { reverb: 20, drive: 10 } }),
      makeTrack("b", { outputBus: "master", pan: -0, gainDb: 3, fx: { reverb: 80, hpf: 100 } }),
      makeTrack("c", { outputBus: "group", pan: 0.5, fx: { reverb: 15 } }),
      makeTrack("d", { outputBus: "group", pan: 0.5, fx: { reverb: 45 }, plugins: [] }),
      makeTrack("solo-pan", { outputBus: "master", pan: -0.25, fx: { reverb: 30 } }),
    ];
    const project = makeProject(tracks);
    const groups = offlineReverbGroups(project, resolveMixAudibility(project));
    assert.deepEqual(groupIds(groups), [
      ["a", "b"],
      ["c", "d"],
    ]);
  });

  it("enforces strip fallback boundaries", () => {
    const tracks = [
      makeTrack("ok1"),
      makeTrack("ok2"),
      makeTrack("bypass-space", { fx: { reverb: 30, bypassSpace: true } }),
      makeTrack("limiter", { fx: { reverb: 30, limiter: true } }),
      makeTrack("zero-rev", { fx: { reverb: 0 } }),
      makeTrack("neg-rev", { fx: { reverb: -5 } }),
      makeTrack("nan-rev", { fx: { reverb: Number.NaN } }),
      makeTrack("missing-rev", { fx: {} }),
      makeTrack("missing-fx", { fx: undefined }),
      makeTrack("fx-bypass", { fxBypass: true }),
      makeTrack("with-zero-send", { sends: [{ target: "room", level: 0 }] }),
      makeTrack("with-automation", {
        automation: [{ param: "gainDb", enabled: true, points: [{ tick: 0, value: 0 }] }],
      }),
      makeTrack("nan-gain", { gainDb: Number.NaN }),
      makeTrack("inf-gain", { gainDb: Number.POSITIVE_INFINITY }),
      makeTrack("nan-pan", { pan: Number.NaN }),
      makeTrack("neg-inf-pan", { pan: Number.NEGATIVE_INFINITY }),
      makeTrack("muted", { mute: true }),
      makeTrack("unclamped-a", { pan: 1 }),
      makeTrack("unclamped-b", { pan: 1.5 }),
    ];
    const project = makeProject(tracks);
    const groups = offlineReverbGroups(project, makeAudibility(tracks));
    assert.deepEqual(groupIds(groups), [["ok1", "ok2"]]);
  });

  it("allows empty sends and disabled or empty automation lanes", () => {
    const tracks = [
      makeTrack("a", {
        sends: [],
        automation: [{ param: "pan", enabled: false, points: [{ tick: 0, value: 0.2 }] }],
      }),
      makeTrack("b", {
        automation: [{ param: "gainDb", enabled: true, points: [] }],
      }),
    ];
    const project = makeProject(tracks);
    assert.deepEqual(groupIds(offlineReverbGroups(project, makeAudibility(tracks))), [["a", "b"]]);
  });
});

describe("offlineReverbGroups: pedal pooling", () => {
  it("groups single unbypassed v1 pocket.space.reverb pedals matching bus, pan, calibratedDSP, and params", () => {
    const tracks = [
      makeTrack("p1", {
        fx: { limiter: true, calibratedDSP: false },
        plugins: [reverbPedal({ instanceId: "r1" })],
      }),
      makeTrack("p2", {
        fx: { calibratedDSP: undefined },
        plugins: [reverbPedal({ instanceId: "r2" })],
      }),
      makeTrack("cal1", {
        fx: { calibratedDSP: true },
        plugins: [reverbPedal({ instanceId: "r3" })],
      }),
      makeTrack("cal2", {
        fx: { calibratedDSP: true },
        plugins: [reverbPedal({ instanceId: "r4" })],
      }),
      makeTrack("strip1", { fx: { reverb: 28 } }),
      makeTrack("strip2", { fx: { reverb: 28 } }),
    ];
    const project = makeProject(tracks);
    assert.deepEqual(groupIds(offlineReverbGroups(project, resolveMixAudibility(project))), [
      ["p1", "p2"],
      ["cal1", "cal2"],
      ["strip1", "strip2"],
    ]);
  });

  it("enforces pedal fallback boundaries and accepts reordered parameter keys", () => {
    const reorderedParams = { mix: 28, outputDb: 0, decaySec: 1.8, preDelayMs: 18, dampingHz: 4800 };
    const tracks = [
      makeTrack("ok1", { fx: undefined, plugins: [reverbPedal({ instanceId: "a" })] }),
      makeTrack("ok2", { fx: undefined, plugins: [reverbPedal({ instanceId: "b" })] }),
      makeTrack("diff-key-order", {
        fx: undefined,
        plugins: [reverbPedal({ instanceId: "c", params: reorderedParams })],
      }),
      makeTrack("diff-mix", {
        fx: undefined,
        plugins: [reverbPedal({ instanceId: "d", params: { ...reverbPedal().params, mix: 0 } })],
      }),
      makeTrack("bypassed-pedal", {
        fx: undefined,
        plugins: [reverbPedal({ instanceId: "e", bypass: true })],
      }),
      makeTrack("wrong-version", {
        fx: undefined,
        plugins: [reverbPedal({ instanceId: "f", stateVersion: 2 })],
      }),
      makeTrack("wrong-type", {
        fx: undefined,
        plugins: [reverbPedal({ instanceId: "g", typeId: "pocket.space.delay" })],
      }),
      makeTrack("extra-bypassed-insert", {
        fx: undefined,
        plugins: [
          reverbPedal({ instanceId: "h1" }),
          reverbPedal({ instanceId: "h2", typeId: "pocket.dynamics.gate", bypass: true }),
        ],
      }),
    ];
    const project = makeProject(tracks);
    assert.deepEqual(groupIds(offlineReverbGroups(project, makeAudibility(tracks))), [["ok1", "ok2", "diff-key-order"]]);
  });
});

describe("offlineReverbGroups: audibility and immutability", () => {
  it("returns empty when returnSoloOnly is true and skips muted group bus tracks", () => {
    const tracks = [
      makeTrack("m1", { outputBus: "master" }),
      makeTrack("m2", { outputBus: "master" }),
      makeTrack("g1", { outputBus: "group" }),
      makeTrack("g2", { outputBus: "group" }),
    ];
    const project = makeProject(tracks);
    assert.deepEqual(
      offlineReverbGroups(project, makeAudibility(tracks, { returnSoloOnly: true })),
      [],
    );
    assert.deepEqual(
      groupIds(offlineReverbGroups(project, makeAudibility(tracks, { groupAudible: false }))),
      [["m1", "m2"]],
    );
  });

  it("integrates with resolveMixAudibility for room-only solo and group mute", () => {
    const tracks = [
      makeTrack("m1", { outputBus: "master" }),
      makeTrack("m2", { outputBus: "master" }),
      makeTrack("g1", { outputBus: "group" }),
      makeTrack("g2", { outputBus: "group" }),
    ];
    const roomSolo = makeProject(tracks);
    roomSolo.mixer = {
      room: { id: "room", name: "Room", gainDb: 0, pan: 0, mute: false, solo: true },
    };
    assert.deepEqual(offlineReverbGroups(roomSolo, resolveMixAudibility(roomSolo)), []);

    const groupMuted = makeProject(tracks);
    groupMuted.mixer = {
      group: { id: "group", name: "Group", gainDb: 0, pan: 0, mute: true, solo: false },
    };
    assert.deepEqual(
      groupIds(offlineReverbGroups(groupMuted, resolveMixAudibility(groupMuted))),
      [["m1", "m2"]],
    );
  });

  it("does not mutate project, tracks, plugins, or audibility inputs", () => {
    const tracks = [
      makeTrack("a", { fx: { reverb: 30 }, sends: [] }),
      makeTrack("b", { fx: { reverb: 30 }, automation: [] }),
      makeTrack("p1", { fx: { calibratedDSP: true }, plugins: [reverbPedal({ instanceId: "r1" })] }),
      makeTrack("p2", { fx: { calibratedDSP: true }, plugins: [reverbPedal({ instanceId: "r2" })] }),
    ];
    const project = freezeDeep(makeProject(tracks));
    const aud = makeAudibility(tracks);
    const audSnapshot = new Map(aud.trackAudible);
    Object.freeze(aud);

    const before = JSON.stringify(project);
    const groups = offlineReverbGroups(project, aud);

    assert.equal(JSON.stringify(project), before);
    assert.deepEqual([...aud.trackAudible.entries()], [...audSnapshot.entries()]);
    assert.deepEqual(groupIds(groups), [
      ["a", "b"],
      ["p1", "p2"],
    ]);
    assert.equal(groups[0][0], project.tracks[0]);
    assert.equal(groups[1][0], project.tracks[2]);
  });
});
