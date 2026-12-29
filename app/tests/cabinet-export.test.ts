import assert from "node:assert/strict";
import test from "node:test";
import { cabinetIrBuffers, cabinetIrRawBytes, generateSyntheticCabinetWav } from "../src/audio/cabinetIr.ts";
import { MixGraph } from "../src/audio/mixGraph.ts";
import { createDemoMultisamplePatch } from "../src/audio/samplerEngine.ts";
import { renderStems, stemPlan } from "../src/audio/stems.ts";
import { mixdown } from "../src/audio/wav.ts";
import { samples } from "../src/audio/webAudioSink.ts";
import { defaultProjectMixer, newProject, PPQ, type Track } from "../src/storage/project.ts";

const fx = { cabModel: "custom-ir", cabIrAssetId: "cab" } as const;
function fixture() {
  const p = newProject("test");
  const track: Track = {
    id: "lead", name: "Lead", kind: "audio", instrument: "audio", gainDb: 0, pan: 0, mute: false, solo: false, fx,
    clips: [{ kind: "audio", id: "take", audioId: "source", startTick: 0, lengthTicks: PPQ, offsetSeconds: 0 }],
  };
  p.tracks.push(track);
  const mixer = p.mixer = defaultProjectMixer();
  return { p, track, mixer };
}

function samplerPart(): Track {
  const samplerPatch = createDemoMultisamplePatch();
  samplerPatch.zones[0].assetId = "missing";
  return {
    id: "later", name: "Keys", kind: "midi", instrument: "piano", gainDb: 0, pan: 0, mute: false, solo: false,
    samplerPatch, clips: [{ kind: "midi", id: "later-midi", startTick: PPQ, lengthTicks: PPQ,
      notes: [{ pitch: 60, velocity: 90, tick: 0, durationTicks: PPQ }] }],
  };
}

// Exercise graph routing and file policy only. Chrome checks the rendered samples.
function buffer(numberOfChannels = 1, length = 32, sampleRate = 48000) {
  const data = Array.from({ length: numberOfChannels }, () => new Float32Array(length));
  data[0][0] = 0.5;
  return { numberOfChannels, length, sampleRate, duration: length / sampleRate,
    getChannelData: (i: number) => data[i] } as AudioBuffer;
}
function node() {
  const gain = { value: 0, setValueAtTime(v: number) { this.value = v; }, linearRampToValueAtTime() {} };
  return { gain, Q: { ...gain }, frequency: { ...gain }, delayTime: { ...gain }, buffer: null as AudioBuffer | null,
    connect() {}, disconnect() {}, start() {}, stop() {} };
}
class Context {
  currentTime = 0;
  sampleRate = 48000;
  destination = node();
  createBuffer = buffer;
  createGain = node;
  createDelay = node;
  createBiquadFilter = node;
  createBufferSource = node;
  convolvers: ReturnType<typeof node>[] = [];
  createConvolver() {
    const conv = node();
    this.convolvers.push(conv);
    return conv;
  }
  async startRendering() { return buffer(2); }
}

test("explicit cabinet IR reaches track creation, rebuild and standalone channels", () => {
  const { p, track } = fixture();
  const context = new Context();
  const ir = buffer();
  const graph = new MixGraph(context as unknown as BaseAudioContext, { irBuffers: new Map([["cab", ir]]) });
  graph.syncProject(p);
  track.fx = { ...fx, hpf: 120 };
  graph.syncProject(p);
  graph.ensureTrackChannel("standalone", { fx });
  assert.equal(context.convolvers.filter(c => c.buffer === ir).length, 3);
  graph.dispose();
});

test("static seek applies interpolated pre and post sends, respecting disabled lanes", () => {
  const { p, track } = fixture();
  track.sends = [{ target: "room", level: 10, preFader: true }, { target: "delay", level: 15 }];
  track.automation = [
    { param: "sendRoom", points: [{ tick: 0, value: 60 }, { tick: PPQ, value: 100 }] },
    { param: "sendDelay", points: [{ tick: 0, value: 70 }] },
  ];
  const graph = new MixGraph(new Context() as unknown as BaseAudioContext);
  graph.syncProject(p);
  const c = graph.ensureTrackChannel(track.id);
  graph.applyAutomationAtTick(p, PPQ / 2);
  assert.deepEqual([c.sendRoomPre, c.sendRoomPost, c.sendDelayPre, c.sendDelayPost].map(n => n.gain.value), [.8, 0, 0, .7]);
  track.automation[0].enabled = false;
  graph.syncProject(p);
  graph.applyAutomationAtTick(p, 0);
  assert.equal(c.sendRoomPre.gain.value, .1);
  graph.dispose();
});

test("processed WAV and stems require a usable IR only for active, routed cabinets", async t => {
  const saved = globalThis.OfflineAudioContext;
  globalThis.OfflineAudioContext = Context as unknown as typeof OfflineAudioContext;
  samples.set("source", buffer());
  t.after(() => {
    globalThis.OfflineAudioContext = saved;
    samples.delete("source");
    cabinetIrBuffers.delete("cab");
    cabinetIrRawBytes.delete("cab");
  });
  const { p, track, mixer } = fixture();
  const stem = (wet: boolean, ir?: AudioBuffer) => renderStems(p, stemPlan(p), wet,
    new AbortController().signal, () => {}, undefined, { irBuffers: ir && new Map([["cab", ir]]) });
  await assert.rejects(mixdown(p), /cabinet IR.*Lead/);
  await assert.rejects(stem(true), /cabinet IR.*Lead/);
  await stem(false);
  await stem(true, buffer());
  track.fxBypass = true;
  await mixdown(p);
  track.fxBypass = false;
  for (const bypass of [{ cabBypass: true }, { bypassAmp: true }]) {
    track.fx = { ...fx, ...bypass };
    await mixdown(p);
  }
  track.fx = undefined;
  mixer.group.fx = fx;
  p.tracks.push({ ...track, id: "muted", mute: true, fx });
  await mixdown(p);
  p.tracks.push({ ...samplerPart(), fx });
  await mixdown(p, { rangeEndTick: PPQ });
  p.tracks.pop();
  track.outputBus = "group";
  await assert.rejects(mixdown(p), /cabinet IR.*group bus/);
  await assert.rejects(stem(true), /cabinet IR.*group bus/);
  await stem(false);
  // The full mix ignores a solo-excluded group. Explicitly selecting that
  // stem for export still prints its group processing, even when muted.
  p.tracks.push({ ...track, id: "direct", outputBus: "master", solo: true });
  await mixdown(p);
  const direct = stemPlan(p).filter(s => s.track.id === "direct");
  await renderStems(p, direct, true, new AbortController().signal, () => {});
  await assert.rejects(stem(true), /cabinet IR.*group bus/);
  p.tracks.pop();
  cabinetIrBuffers.set("cab", buffer());
  await mixdown(p);
  const bad = buffer();
  for (const value of [NaN, 0]) {
    bad.getChannelData(0)[0] = value;
    await assert.rejects(mixdown(p, { irBuffers: new Map([["cab", bad]]) }), /cabinet IR/);
  }
  cabinetIrBuffers.delete("cab");
  cabinetIrRawBytes.set("cab", generateSyntheticCabinetWav().slice().buffer);
  await mixdown(p);
});

test("silent padding requires a playable recording or sampler elsewhere", async t => {
  const { p, track } = fixture();
  delete track.fx;
  track.clips[0].startTick = PPQ;
  const render = () => mixdown(p, { rangeEndTick: PPQ, allowSilentRange: true });
  await assert.rejects(render(), /Missing local recording/);
  samples.set("source", buffer());
  t.after(() => { samples.delete("source"); });
  await render();
  p.tracks = [samplerPart()];
  await assert.rejects(render(), /Missing local WAV/);
  p.tracks[0].samplerPatch!.zones[0].enabled = false;
  await render();
});
