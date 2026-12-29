import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildAutomationKeyframes,
  evaluateAutomationAtTick,
} from "../src/audio/automation.ts";
import { MeterMap, TempoMap } from "../src/audio/tempo.ts";
import { Transport, type Sink, type TransportEvent } from "../src/audio/transport.ts";
import { decodeWav, encodeWav } from "../src/audio/wav.ts";
import type { AutomationLane, AutomationPoint, TempoChange } from "../src/storage/project.ts";

describe("offline scheduling scaling regressions", () => {
  it("evaluates automation lanes accurately with binary search including duplicate ticks and hold segments", () => {
    const lane: AutomationLane = {
      param: "gainDb",
      points: [
        { tick: 100, value: -12, curve: "linear" },
        { tick: 300, value: 0, curve: "linear" },
        { tick: 300, value: -6, curve: "hold" },
        { tick: 500, value: 3, curve: "linear" },
        { tick: 900, value: -3, curve: "linear" },
      ],
    };

    assert.equal(evaluateAutomationAtTick(undefined, 200, -1), -1);
    assert.equal(evaluateAutomationAtTick({ ...lane, enabled: false }, 200, -1), -1);
    assert.equal(evaluateAutomationAtTick({ ...lane, points: [] }, 200, -1), -1);
    assert.equal(evaluateAutomationAtTick(lane, 0, -1), -12);
    assert.equal(evaluateAutomationAtTick(lane, 100, -1), -12);
    assert.equal(evaluateAutomationAtTick(lane, 200, -1), -6);
    assert.equal(evaluateAutomationAtTick(lane, 300, -1), -6);
    assert.equal(evaluateAutomationAtTick(lane, 450, -1), -6);
    assert.equal(evaluateAutomationAtTick(lane, 500, -1), 3);
    assert.equal(evaluateAutomationAtTick(lane, 700, -1), 0);
    assert.equal(evaluateAutomationAtTick(lane, 1200, -1), -3);

    const tempo = new TempoMap([0, 250, 300, 400, 500, 600, 700].map((tick, i) => ({ tick, bpm: 100 + i })));
    const frames = (start: number, end: number) =>
      buildAutomationKeyframes(lane, 0, tempo, start, end, start, 0, (v) => v * 2)
        .map(({ tick, value, mode }) => [tick, value, mode]);
    assert.deepEqual(frames(200, 300), [
      [200, -12, "set"], [250, -6, "linear"], [300, 0, "linear"], [300, -12, "set"],
    ]);
    assert.deepEqual(frames(300, 450), [[300, -12, "set"]]);
    assert.deepEqual(frames(300, 750), [
      [300, -12, "set"], [500, 6, "set"], [600, 3, "linear"], [700, 0, "linear"], [750, -1.5, "linear"],
    ]);
  });

  it("emits exact automation keyframes across dense tempo breaks and partial windows", () => {
    const tempoChanges: TempoChange[] = [];
    for (let i = 0; i < 400; i++) {
      tempoChanges.push({ tick: i * 100, bpm: 90 + (i % 5) * 15 });
    }
    const tempo = new TempoMap(tempoChanges);

    const points: AutomationPoint[] = [];
    for (let i = 0; i < 1200; i++) {
      const tick = i * 40;
      points.push({
        tick,
        value: (i % 20) - 10,
        curve: i % 17 === 0 ? "hold" : "linear",
      });
    }
    // Add an explicit identical-tick step jump inside the test window.
    points.push({ tick: 12000, value: 4, curve: "linear" });
    points.sort((a, b) => a.tick - b.tick);

    const lane: AutomationLane = { param: "gainDb", points };
    const winStart = 2015;
    const winEnd = 35985;
    const anchorTick = 1000;
    const anchorTime = 1.25;
    const anchorSec = tempo.tickToSeconds(anchorTick);

    const frames = buildAutomationKeyframes(
      lane,
      0,
      tempo,
      winStart,
      winEnd,
      anchorTick,
      anchorTime,
    );

    assert.equal(frames[0].tick, winStart);
    assert.equal(frames[0].mode, "set");
    assert.equal(frames[frames.length - 1].tick, winEnd);
    // Odd multiples of 100 fall halfway between points. Include them only on ramps.
    const expectedTicks = points.filter(p => p.tick > winStart && p.tick <= winEnd).map(p => p.tick);
    for (const { tick } of tempoChanges) {
      if (tick > winStart && tick < winEnd && tick % 40 && Math.floor(tick / 40) % 17 !== 0) {
        expectedTicks.push(tick);
      }
    }
    assert.deepEqual(frames.map(f => f.tick), [winStart, ...expectedTicks.sort((a, b) => a - b), winEnd]);
    assert.deepEqual(frames.filter(f => f.tick === 12000).map(f => [f.value, f.mode]), [
      [-10, "linear"], [4, "set"],
    ]);

    for (let i = 0; i < frames.length; i++) {
      const f = frames[i];
      if (i > 0) assert.ok(f.tick >= frames[i - 1].tick);
      const expectedTime = Math.max(0, anchorTime + (tempo.tickToSeconds(f.tick) - anchorSec));
      assert.ok(Math.abs(f.time - expectedTime) <= 1e-12);
      // Skip the first of a duplicate-tick pair since evaluateAutomationAtTick returns the last.
      const isShadowed = i + 1 < frames.length && frames[i + 1].tick === f.tick;
      if (!isShadowed) {
        const expectedVal = evaluateAutomationAtTick(lane, f.tick, 0);
        assert.ok(Math.abs(f.value - expectedVal) <= 1e-12);
      }
    }

  });

  it("matches reference DataView PCM16 encoding byte-for-byte for mono, stereo, clamping, and empty buffers", () => {
    const referenceEncode = (channels: Float32Array[], rate: number): Uint8Array => {
      const frames = channels[0].length;
      const size = frames * channels.length * 2;
      const data = new ArrayBuffer(44 + size);
      const view = new DataView(data);
      const ascii = (at: number, s: string) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
      ascii(0, "RIFF");
      view.setUint32(4, 36 + size, true);
      ascii(8, "WAVEfmt ");
      view.setUint32(16, 16, true);
      view.setUint16(20, 1, true);
      view.setUint16(22, channels.length, true);
      view.setUint32(24, rate, true);
      view.setUint32(28, rate * channels.length * 2, true);
      view.setUint16(32, channels.length * 2, true);
      view.setUint16(34, 16, true);
      ascii(36, "data");
      view.setUint32(40, size, true);
      let off = 44;
      for (let i = 0; i < frames; i++) {
        for (const ch of channels) {
          const v = Math.min(1, Math.max(-1, ch[i]));
          view.setInt16(off, Math.round(v * (v < 0 ? 32768 : 32767)), true);
          off += 2;
        }
      }
      return new Uint8Array(data);
    };

    const left = new Float32Array([-1.5, -1, -0.5, -0, 0, 0.25, 0.75, 1, 1.5, Number.NaN]);
    const right = new Float32Array([1.5, 1, 0.3333, 0, -0.0001, -0.5, -0.9999, -1, -2, Number.NaN]);

    assert.deepEqual(new Uint8Array(encodeWav([left], 44100)), referenceEncode([left], 44100));
    assert.deepEqual(new Uint8Array(encodeWav([left, right], 48000)), referenceEncode([left, right], 48000));
    assert.deepEqual(
      new Uint8Array(encodeWav([new Float32Array(0), new Float32Array(0)], 44100)),
      referenceEncode([new Float32Array(0), new Float32Array(0)], 44100),
    );

    const decoded = decodeWav(encodeWav([left, right], 48000));
    assert.equal(decoded.sampleRate, 48000);
    assert.equal(decoded.channels, 2);
    assert.equal(decoded.frameCount, left.length);
  });

  it("preserves transport event timing and loop-end clamping across dense lookahead windows", () => {
    const tempo = new TempoMap([
      { tick: 0, bpm: 120 },
      { tick: 480, bpm: 150 },
    ]);
    const meter = new MeterMap([{ tick: 0, numerator: 4, denominator: 4 }]);
    const scheduled: Array<{ tick: number; when: number; dur: number }> = [];
    const sink: Sink = {
      schedule(ev: TransportEvent, when: number, durationSeconds: number) {
        scheduled.push({ tick: ev.tick, when, dur: durationSeconds });
        return scheduled.length;
      },
      cancel() {},
      silence() {},
    };

    const events: TransportEvent[] = Array.from({ length: 24 }, (_, i) => ({
      kind: "note" as const,
      tick: i * 60,
      durationTicks: 240,
      trackId: "t1",
      instrument: "piano",
      drum: false,
      pitch: 60 + (i % 12),
      velocity: 90,
      gainDb: 0,
      pan: 0,
    }));

    const now = 0;
    const transport = new Transport({
      clock: () => now,
      sink,
      tempoMap: tempo,
      meterMap: meter,
      provider: (from, to) => events.filter((e) => e.tick >= from && e.tick < to),
      timer: { setInterval: () => 1, clearInterval: () => {} },
      lookaheadSeconds: 2,
      startLatencySeconds: 0.1,
    });
    transport.setLoop({ startTick: 0, endTick: 960 });
    transport.play(0.1);
    transport.dispose();

    // Two complete 0.9 s loops and the first two notes of the next pass.
    assert.equal(scheduled.length, 34);
    for (const [i, s] of scheduled.entries()) {
      assert.equal(s.tick, (i % 16) * 60);
      const anchor = 0.1 + Math.floor(i / 16) * 0.9;
      assert.ok(Math.abs(s.when - (anchor + tempo.tickToSeconds(s.tick))) <= 1e-12);
      const clampedEnd = Math.min(960, s.tick + 240);
      const expectedDur = Math.max(0.001, tempo.secondsBetween(s.tick, clampedEnd));
      assert.ok(Math.abs(s.dur - expectedDur) <= 1e-12);
    }
  });
});
