import test from "node:test";
import assert from "node:assert/strict";
import { buildPluginChain } from "../src/audio/plugins.ts";
import { newProject, parseProject, type Effects, type Track } from "../src/storage/project.ts";

const board: Effects = {
  gate: 35, wah: 70, boost: 24, fuzz: 50,
  tremolo: 38, tremoloRate: 4.5, flanger: 42, flangerRate: 0.32,
};

test("Pedals round-trip with project FX, reject invalid rates and leave legacy tracks untouched", () => {
  const track: Track = {
    name: "Guitar", id: "g1", kind: "audio", instrument: "audio",
    gainDb: 0, pan: 0, clips: [], mute: false, solo: false,
  };
  const read = (fx: Effects) => parseProject({
    ...newProject("rig"), tracks: [{...track, fx}],
  }).tracks[0].fx;
  assert.deepEqual(read(board), board);
  assert.deepEqual(read({drive: 40, amp: "clean-twin"}), {drive: 40, amp: "clean-twin"});
  for (const bad of [{wah: 101}, {gate: -1}, {fuzz: NaN}, {boost: Infinity},
    {flanger: 120}, {flangerRate: 0}, {tremolo: -1}, {tremoloRate: 13}])
    assert.throws(() => read(bad));
});

// Track graph ownership independently from the waveform checks in verify-pedals.mjs.
test("Pedal bypass creates no nodes and disposal stops every LFO without disconnecting other paths", () => {
  class Node {
    targets = new Set<unknown>();
    gain = {value: 1};
    frequency = {value: 0};
    delayTime = {value: 0};
    Q = {value: 0};
    running = false;
    connect(other: unknown) { this.targets.add(other); return other; }
    disconnect(other?: unknown) { if (other) this.targets.delete(other); else this.targets.clear(); }
    start() { this.running = true; }
    stop() { this.running = false; }
  }
  const nodes: Node[] = [];
  function create() {
    const n = new Node();
    nodes.push(n);
    return n;
  }
  const ctx = {
    sampleRate: 48000, createGain: create, createWaveShaper: create, createBiquadFilter: create,
    createDelay: create, createOscillator: create,
  } as unknown as BaseAudioContext;
  const input = new Node(), spare = new Node(), output = new Node();
  input.connect(spare);
  const attach = (fx: Effects) => buildPluginChain(ctx, input as unknown as AudioNode,
    output as unknown as AudioNode, fx, () => {throw Error("Unexpected reverb")});
  const bypass = attach({gate: 0, wah: 0, boost: 0, fuzz: 0,
    flangerRate: 4, tremoloRate: 7, tremolo: 0, flanger: 0});
  assert.equal(nodes.length, 0);
  assert.ok(input.targets.has(output));
  bypass.disconnect();
  const rig = attach(board);
  assert.deepEqual(nodes.filter(n => n.running).map(n => n.frequency.value), [0.32, 4.5]);
  assert.ok(nodes.some(n => n.targets.has(output)));
  rig.disconnect();
  rig.disconnect();
  assert.equal(input.targets.size, 1);
  assert.ok(input.targets.has(spare));
  assert.ok(nodes.every(n => !n.running && n.targets.size === 0));
});
