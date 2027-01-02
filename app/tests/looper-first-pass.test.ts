import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { TransportLooper } from "../src/audio/looper.ts";
import { TrackTools } from "../src/audio/trackTools.ts";
import { TempoMap, MeterMap } from "../src/audio/tempo.ts";
import { newProject } from "../src/storage/project.ts";
import type { WebAudioSink } from "../src/audio/webAudioSink.ts";

interface FakeBuffer {
  readonly sampleRate: number;
  readonly length: number;
  readonly data: Float32Array[];
  getChannelData(index: number): Float32Array;
}

interface FakeSource {
  buffer?: FakeBuffer;
  loop: boolean;
  stopped: boolean;
  disconnected: boolean;
  connect(target: unknown): void;
  start(): void;
  stop(): void;
  disconnect(): void;
}

function makeFakeSink(sampleRate = 8000, overrides?: {
  onCreateBuffer?: () => void;
  onStart?: () => void;
}) {
  const sources: FakeSource[] = [];
  const sink = {
    sampleRate,
    resume: async () => {},
    graph: { masterInput: {} },
    ctx: {
      createBuffer(channels: number, length: number, rate: number): FakeBuffer {
        overrides?.onCreateBuffer?.();
        const data = Array.from({ length: channels }, () => new Float32Array(length));
        return {
          sampleRate: rate,
          length,
          data,
          getChannelData(index: number) {
            return data[index];
          },
        };
      },
      createBufferSource(): FakeSource {
        const src: FakeSource = {
          loop: false,
          stopped: false,
          disconnected: false,
          connect() {},
          start() {
            overrides?.onStart?.();
          },
          stop() {
            src.stopped = true;
          },
          disconnect() {
            src.disconnected = true;
          },
        };
        sources.push(src);
        return src;
      },
    },
  };
  return { sink: sink as unknown as WebAudioSink, sources };
}

function makeStereoBlock(length: number, left: number, right: number): Float32Array[] {
  return [new Float32Array(length).fill(left), new Float32Array(length).fill(right)];
}

describe("M18: Looper first-pass edge fading and non-destructive playback", () => {
  it("applies edge fade on first and repeated overdub playback without re-fading", async () => {
    const tempo = new TempoMap([{ tick: 0, bpm: 120 }]);
    const meter = new MeterMap([{ tick: 0, numerator: 3, denominator: 4 }]);
    const sampleRate = 8000;
    const loopFrames = 12000;
    const fadeSamples = 24;
    const proj = newProject("M18 Test");
    const tools = new TrackTools();
    tools.looper = new TransportLooper({ sampleRate, channels: 2, bars: 1 });
    tools.looper.setSource("track-bus");

    assert.equal(tools.looper.startRecording(tempo, meter, 0).ok, true);
    tools.looper.captureBlock(makeStereoBlock(loopFrames, 0.4, -0.4));
    assert.equal(tools.looper.getMetrics().state, "playing");

    assert.equal(tools.looper.startOverdub().ok, true);
    tools.looper.captureBlock(makeStereoBlock(loopFrames, 0.2, -0.2));
    assert.equal(tools.looper.getMetrics().state, "overdubbing");

    const { sink, sources } = makeFakeSink(sampleRate);
    await tools.action("looper-play", sink, proj, "tr-1", 0, async () => {});
    assert.equal(sources.length, 1);
    assert.equal(tools.looper.getMetrics().state, "playing");
    assert.equal(sources[0].loop, true);
    const first = sources[0].buffer!;
    assert.equal(first.length, loopFrames);
    assert.equal(first.sampleRate, sampleRate);

    for (let i = 0; i < fadeSamples; i++) {
      const g = i / fadeSamples;
      assert.ok(Math.abs(first.data[0][i] - 0.6 * g) < 1e-6);
      assert.ok(Math.abs(first.data[0][loopFrames - 1 - i] - 0.6 * g) < 1e-6);
      assert.ok(Math.abs(first.data[1][i] + 0.6 * g) < 1e-6);
      assert.ok(Math.abs(first.data[1][loopFrames - 1 - i] + 0.6 * g) < 1e-6);
    }
    assert.ok(Math.abs(first.data[0][fadeSamples] - 0.6) < 1e-6);
    assert.ok(Math.abs(first.data[0][loopFrames - 1 - fadeSamples] - 0.6) < 1e-6);

    await tools.action("looper-play", sink, proj, "tr-1", 0, async () => {});
    assert.equal(sources.length, 2);
    assert.equal(sources[0].stopped, true);
    assert.deepEqual(sources[1].buffer!.data, first.data);

    await tools.action("looper-stop", sink, proj, "tr-1", 0, async () => {});
    assert.equal(tools.looper.getMetrics().state, "stopped");
    await tools.action("looper-play", sink, proj, "tr-1", 0, async () => {});
    assert.equal(sources.length, 3);
    assert.deepEqual(sources[2].buffer!.data, first.data);

    await tools.action("looper-undo", sink, proj, "tr-1", 0, async () => {});
    assert.equal(sources.length, 4);
    const undone = sources[3].buffer!;
    assert.ok(Math.abs(undone.data[0][0]) < 1e-6);
    assert.ok(Math.abs(undone.data[0][1] - 0.4 * (1 / fadeSamples)) < 1e-6);
    assert.ok(Math.abs(undone.data[0][500] - 0.4) < 1e-6);
    assert.ok(Math.abs(undone.data[1][loopFrames - 2] + 0.4 * (1 / fadeSamples)) < 1e-6);
  });

  it("fades first playback of a partial recording", async () => {
    const tempo = new TempoMap([{ tick: 0, bpm: 120 }]);
    const meter = new MeterMap([{ tick: 0, numerator: 3, denominator: 4 }]);
    const sampleRate = 8000;
    const fadeSamples = 24;
    const proj = newProject("M18 Partial");
    const tools = new TrackTools();
    tools.looper = new TransportLooper({ sampleRate, channels: 2, bars: 1 });
    tools.looper.setSource("track-bus");

    assert.equal(tools.looper.startRecording(tempo, meter, 0).ok, true);
    tools.looper.captureBlock(makeStereoBlock(600, 0.5, 0.5));
    assert.equal(tools.looper.getMetrics().state, "recording");

    const { sink, sources } = makeFakeSink(sampleRate);
    await tools.action("looper-play", sink, proj, "tr-1", 0, async () => {});
    assert.equal(tools.looper.getMetrics().state, "playing");
    const first = sources[0].buffer!;
    assert.equal(first.data[0][0], 0);
    assert.ok(Math.abs(first.data[0][1] - 0.5 * (1 / fadeSamples)) < 1e-6);
    assert.ok(Math.abs(first.data[0][100] - 0.5) < 1e-6);

    await tools.action("looper-play", sink, proj, "tr-1", 0, async () => {});
    assert.deepEqual(sources[1].buffer!.data, first.data);
  });

  it("preserves raw layers and exact wrap timing across repeated reads and exports", () => {
    const tempo = new TempoMap([{ tick: 0, bpm: 120 }]);
    const meter = new MeterMap([{ tick: 0, numerator: 3, denominator: 4 }]);
    const sampleRate = 8000;
    const loopFrames = 12000;
    const fadeSamples = 24;
    const looper = new TransportLooper({ sampleRate, channels: 2, bars: 1 });
    looper.setSource("track-bus");

    const base = makeStereoBlock(loopFrames, 0.5, -0.5);
    const overdub = makeStereoBlock(loopFrames, 0.25, -0.25);
    assert.equal(looper.startRecording(tempo, meter, 0).ok, true);
    looper.captureBlock(base);
    assert.equal(looper.startOverdub().ok, true);
    looper.captureBlock(overdub);

    const mix1 = looper.renderMixdown();
    const pb = looper.readPlaybackBlock(loopFrames);
    assert.equal(pb.wraps, 1);
    assert.equal(pb.phaseFrame, 0);
    assert.deepEqual(pb.channels[0], mix1[0]);
    assert.deepEqual(pb.channels[1], mix1[1]);

    looper.stop();
    looper.play();
    const mix2 = looper.renderMixdown();
    assert.deepEqual(mix2, mix1);

    let lastPhase = -1;
    let firstEdge = 0;
    let interior = 0;
    for (let wrap = 0; wrap < 16; wrap++) {
      const block = looper.readPlaybackBlock(loopFrames);
      lastPhase = block.phaseFrame;
      firstEdge = block.channels[0][1];
      interior = block.channels[0][500];
    }
    assert.equal(lastPhase, 0);
    assert.ok(Math.abs(firstEdge - 0.75 * (1 / fadeSamples)) < 1e-6);
    assert.ok(Math.abs(interior - 0.75) < 1e-6);

    const exported = looper.placeInArrangement({ clipId: "c1", audioId: "a1", startTick: 0 });
    assert.ok(exported);
    assert.equal(exported.durationSeconds, loopFrames / sampleRate);

    const rawLayers = (looper as unknown as { layers: Float32Array[][] }).layers;
    assert.equal(rawLayers[0][0][0], 0.5);
    assert.equal(rawLayers[0][0][1], 0.5);
    assert.equal(rawLayers[0][0][loopFrames - 1], 0.5);
    assert.equal(rawLayers[1][0][0], 0.25);
    assert.equal(rawLayers[1][0][1], 0.25);
    assert.equal(rawLayers[1][0][loopFrames - 1], 0.25);
    assert.equal(base[0][0], 0.5);
    assert.equal(overdub[0][0], 0.25);
  });

  it("preserves error and state behavior when playback fails to start or loop is empty", async () => {
    const tempo = new TempoMap([{ tick: 0, bpm: 120 }]);
    const meter = new MeterMap([{ tick: 0, numerator: 3, denominator: 4 }]);
    const proj = newProject("M18 Errors");
    const tools = new TrackTools();
    const emptySink = makeFakeSink(8000);

    await assert.rejects(
      () => tools.action("looper-play", emptySink.sink, proj, "tr-1", 0, async () => {}),
      /Capture a loop first\./,
    );
    assert.equal(tools.looper.getMetrics().state, "empty");

    tools.looper = new TransportLooper({ sampleRate: 8000, channels: 2, bars: 1 });
    tools.looper.setSource("track-bus");
    assert.equal(tools.looper.startRecording(tempo, meter, 0).ok, true);
    tools.looper.captureBlock(makeStereoBlock(12000, 0.3, 0.3));
    await assert.rejects(
      () => tools.action("looper-undo", emptySink.sink, proj, "tr-1", 0, async () => {}),
      /No overdub to undo\./,
    );

    assert.equal(tools.looper.startOverdub().ok, true);
    tools.looper.captureBlock(makeStereoBlock(12000, 0.2, 0.2));
    assert.equal(tools.looper.getMetrics().state, "overdubbing");

    const failingBufferSink = makeFakeSink(8000, {
      onCreateBuffer: () => { throw Error("buffer failed"); },
    });
    await assert.rejects(
      () => tools.action("looper-play", failingBufferSink.sink, proj, "tr-1", 0, async () => {}),
      /buffer failed/,
    );
    assert.equal(tools.looper.getMetrics().state, "overdubbing");

    const failingStartSink = makeFakeSink(8000, {
      onStart: () => { throw Error("start failed"); },
    });
    await assert.rejects(
      () => tools.action("looper-play", failingStartSink.sink, proj, "tr-1", 0, async () => {}),
      /start failed/,
    );
    assert.equal(tools.looper.getMetrics().state, "overdubbing");
  });

  it("leaves tiny loops unfaded when fadeSamples <= 1", () => {
    const tempo = new TempoMap([{ tick: 0, bpm: 120 }]);
    const meter = new MeterMap([{ tick: 0, numerator: 4, denominator: 4 }]);
    const looper = new TransportLooper({ sampleRate: 100, channels: 1, bars: 1 });
    looper.setSource("track-bus");
    assert.equal(looper.startRecording(tempo, meter, 0).ok, true);
    looper.captureBlock([new Float32Array(200).fill(0.4)]);
    const mix = looper.renderMixdown();
    assert.ok(Math.abs(mix[0][0] - 0.4) < 1e-6);
    assert.ok(Math.abs(mix[0][199] - 0.4) < 1e-6);
  });
});
