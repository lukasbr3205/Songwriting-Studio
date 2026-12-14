import test from "node:test";
import assert from "node:assert/strict";
import { Transport, type EventProvider, type Sink, type TransportEvent, type TransportState } from "../src/audio/transport.ts";
import { TempoMap, MeterMap } from "../src/audio/tempo.ts";

class FakeSink implements Sink {
  scheduled: { ev: TransportEvent; when: number; dur: number; handle: number }[] = [];
  cancelled: number[] = [];
  silenced = 0;
  schedule(ev: TransportEvent, when: number, dur: number) { const handle = this.scheduled.length; this.scheduled.push({ ev, when, dur, handle }); return handle; }
  cancel(h: unknown) { this.cancelled.push(h as number); }
  silence() { this.silenced++; }
  ticks() { return this.scheduled.map((s) => s.ev.tick); }
  whens() { return this.scheduled.map((s) => +s.when.toFixed(6)); }
}
const noteAt = (tick: number, durationTicks = 240): TransportEvent => ({ kind: "note", tick, durationTicks, trackId: "t", instrument: "piano", drum: false, pitch: 60, velocity: 90, gainDb: 0, pan: 0 });
const providerAt = (...ticks: number[]): EventProvider => (from, to) => ticks.filter((t) => t >= from && t < to).map((t) => noteAt(t));

function setup(o: { bpm?: { tick: number; bpm: number }[]; sig?: { numerator: number; denominator: number }; ticks?: number[]; lookahead?: number; latency?: number; start?: number } = {}) {
  const clock = { t: o.start ?? 0 };
  const sink = new FakeSink();
  const states: TransportState[] = [];
  const timer = { handle: 0, cleared: 0, set: 0, setInterval() { this.set++; return ++this.handle; }, clearInterval() { this.cleared++; } };
  const tr = new Transport({
    clock: () => clock.t, sink, timer,
    tempoMap: new TempoMap(o.bpm ?? [{ tick: 0, bpm: 120 }]),
    meterMap: new MeterMap([{ tick: 0, numerator: o.sig?.numerator ?? 4, denominator: o.sig?.denominator ?? 4 }]),
    provider: o.ticks ? providerAt(...o.ticks) : undefined,
    lookaheadSeconds: o.lookahead ?? 1, startLatencySeconds: o.latency ?? 0,
    onStateChange: (s) => states.push(s),
  });
  return { tr, clock, sink, states, timer };
}

test("play schedules only what is inside the look-ahead window, at the right audio time", () => {
  const { tr, clock, sink } = setup({ ticks: [0, 480, 960, 1440], latency: 0.05, start: 10 });
  tr.play();
  assert.deepEqual(sink.ticks(), [0, 480]);
  assert.deepEqual(sink.whens(), [10.05, 10.55]);
  clock.t = 10.5; tr.pump();
  assert.deepEqual(sink.ticks(), [0, 480, 960]);
  assert.deepEqual(sink.whens(), [10.05, 10.55, 11.05]);
});
test("repeated pumping never schedules an event twice", () => {
  const { tr, clock, sink } = setup({ ticks: [0, 240, 480, 720, 960, 1200, 1440] });
  tr.play();
  for (let i = 0; i < 40; i++) { clock.t += 0.025; tr.pump(); }
  assert.deepEqual(sink.ticks(), [0, 240, 480, 720, 960, 1200, 1440]);
});
test("tempo changes: events land at the correct audio times", () => {
  const { tr, sink } = setup({ bpm: [{ tick: 0, bpm: 120 }, { tick: 960, bpm: 60 }], ticks: [0, 960, 1440, 1920], lookahead: 5 });
  tr.play();
  assert.deepEqual(sink.whens(), [0, 1, 2, 3]);
  assert.ok(Math.abs(sink.scheduled[0].dur - 0.25) < 1e-9);   // 240 ticks = half a beat = 0.25 s at 120 bpm
  assert.ok(Math.abs(sink.scheduled[1].dur - 0.5) < 1e-9);    // ...and 0.5 s at 60 bpm
});
test("note durations are converted to seconds with the tempo at the note", () => {
  const { tr, sink } = setup({ bpm: [{ tick: 0, bpm: 120 }, { tick: 480, bpm: 60 }], ticks: [0, 480], lookahead: 5 });
  tr.play();
  assert.ok(Math.abs(sink.scheduled[0].dur - 0.25) < 1e-9);   // 240 ticks @120 bpm
  assert.ok(Math.abs(sink.scheduled[1].dur - 0.5) < 1e-9);    // 240 ticks @60 bpm
});
test("pause cancels unstarted events, silences, keeps position, and resume does not repeat played events", () => {
  const { tr, clock, sink, states } = setup({ ticks: [0, 480, 960, 1440] });
  tr.play();
  assert.deepEqual(sink.ticks(), [0, 480]);
  clock.t = 0.25; tr.pause();
  assert.equal(tr.state, "paused");
  assert.deepEqual(sink.cancelled, [1]);        // only the tick-480 note (when 0.5) had not started
  assert.equal(sink.silenced, 1);
  assert.ok(Math.abs(tr.positionTick() - 240) < 1e-6);
  clock.t = 5; tr.play();
  assert.deepEqual(sink.ticks().slice(2), [480, 960]);
  assert.deepEqual(sink.whens().slice(2), [5.25, 5.75]);
  assert.deepEqual(states, ["playing", "paused", "playing"]);
});
test("stop resets to the start and a new play begins from tick 0", () => {
  const { tr, clock, sink, timer } = setup({ ticks: [0, 480] });
  tr.play(); clock.t = 0.3; tr.stop();
  assert.equal(tr.state, "stopped");
  assert.equal(tr.positionTick(), 0);
  assert.equal(timer.cleared, 1);
  clock.t = 2; tr.play();
  assert.deepEqual(sink.whens().slice(-2), [2, 2.5]);
});
test("seek while playing cancels pending events, silences, and continues from the new position", () => {
  const { tr, clock, sink } = setup({ ticks: [0, 480, 1920, 2400] });
  tr.play();
  clock.t = 0.25; tr.seek(1920);
  assert.deepEqual(sink.cancelled, [1]);
  assert.equal(sink.silenced, 1);
  assert.deepEqual(sink.ticks().slice(2), [1920, 2400]);
  assert.deepEqual(sink.whens().slice(2), [0.25, 0.75]);
  clock.t = 0.75;
  assert.ok(Math.abs(tr.positionTick() - 2400) < 1e-6);
});
test("seek while stopped just moves the playhead; play starts there", () => {
  const { tr, sink } = setup({ ticks: [0, 960] });
  tr.seek(960);
  assert.equal(tr.positionTick(), 960);
  tr.play();
  assert.deepEqual(sink.ticks(), [960]);
  assert.throws(() => tr.seek(-5));
});
test("looping repeats the region on the audio clock and the playhead folds back", () => {
  const { tr, clock, sink } = setup({ ticks: [0, 480, 960, 1440], lookahead: 3 });
  tr.setLoop({ startTick: 0, endTick: 1920 });
  tr.play();
  assert.deepEqual(sink.whens(), [0, 0.5, 1, 1.5, 2, 2.5]);
  clock.t = 2.7; tr.pump();
  assert.deepEqual(sink.whens().slice(6), [3, 3.5, 4, 4.5, 5, 5.5]);
  assert.ok(Math.abs(tr.positionTick() - 672) < 1e-6, "0.7 s into the second pass");
  clock.t = 4.2;
  assert.ok(Math.abs(tr.positionTick() - 0.2 * 960) < 1e-6, "0.2 s into the third pass");
});
test("looping a region that does not start at 0, with a tempo change inside it", () => {
  const { tr, sink } = setup({ bpm: [{ tick: 0, bpm: 120 }, { tick: 1440, bpm: 60 }], ticks: [960, 1440, 1680], lookahead: 6 });
  tr.setLoop({ startTick: 960, endTick: 1920 });
  tr.seek(960); tr.play();
  // pass length: 480 ticks @120 = 0.5 s + 480 ticks @60 = 1.0 s = 1.5 s
  assert.deepEqual(sink.whens().slice(0, 6), [0, 0.5, 1, 1.5, 2, 2.5]);
  assert.deepEqual(sink.ticks().slice(0, 6), [960, 1440, 1680, 960, 1440, 1680]);
});
test("a note that would run past the loop end is shortened to the loop end", () => {
  const clock = { t: 0 }; const sink = new FakeSink();
  const tr = new Transport({ clock: () => clock.t, sink, tempoMap: new TempoMap([{ tick: 0, bpm: 120 }]), meterMap: new MeterMap([{ tick: 0, numerator: 4, denominator: 4 }]),
    provider: (f, t) => (1440 >= f && 1440 < t ? [noteAt(1440, 960)] : []), lookaheadSeconds: 1.8, startLatencySeconds: 0, timer: { setInterval: () => 1, clearInterval: () => {} } });
  tr.setLoop({ startTick: 0, endTick: 1920 });
  tr.play();
  assert.ok(Math.abs(sink.scheduled[0].dur - 0.5) < 1e-9, `duration ${sink.scheduled[0].dur}`);
});
test("seeking past the loop end plays on linearly instead of jumping back in time", () => {
  const { tr, sink } = setup({ ticks: [2400, 2880], lookahead: 2 });
  tr.setLoop({ startTick: 0, endTick: 1920 });
  tr.seek(2400); tr.play();
  assert.deepEqual(sink.ticks(), [2400, 2880]);
});
test("metronome: accent on the bar, 4/4 and 3/4", () => {
  const a = setup({ lookahead: 4 });
  a.tr.setMetronome(true); a.tr.play();
  assert.deepEqual(a.sink.scheduled.map((s) => s.ev.kind === "click" && s.ev.accent), [true, false, false, false, true, false, false, false]);
  assert.deepEqual(a.sink.ticks(), [0, 480, 960, 1440, 1920, 2400, 2880, 3360]);
  const b = setup({ lookahead: 3, sig: { numerator: 3, denominator: 4 } });
  b.tr.setMetronome(true); b.tr.play();
  assert.deepEqual(b.sink.scheduled.map((s) => s.ev.kind === "click" && s.ev.accent), [true, false, false, true, false, false]);
});
test("turning the metronome off mid-play cancels future clicks but does not silence sounding notes", () => {
  const { tr, clock, sink } = setup({ lookahead: 4 });
  tr.setMetronome(true); tr.play();
  assert.equal(sink.scheduled.length, 8);
  clock.t = 0.1; tr.setMetronome(false);
  assert.equal(sink.cancelled.length, 7);       // everything except the click already sounding at t=0
  assert.equal(sink.silenced, 0);
  assert.equal(sink.scheduled.length, 8);       // nothing new scheduled
  clock.t = 0.2; tr.setMetronome(true);         // and back on: the future clicks return exactly once
  assert.deepEqual(sink.ticks().slice(8), [480, 960, 1440, 1920, 2400, 2880, 3360, 3840]);
});
test("changing the tempo map mid-play re-times future events without duplicating or dropping any", () => {
  const { tr, clock, sink } = setup({ ticks: [0, 480, 960, 1440], lookahead: 1 });
  tr.play();
  assert.deepEqual(sink.ticks(), [0, 480]);
  clock.t = 0.5;
  tr.setTempoMap(new TempoMap([{ tick: 0, bpm: 60 }]));        // twice as slow from here
  clock.t = 0.9; tr.pump();                                     // look-ahead now reaches tick 960 at the slower tempo
  const live = sink.scheduled.filter((s) => !sink.cancelled.includes(s.handle));
  assert.deepEqual(live.map((s) => s.ev.tick), [0, 480, 960]);  // each tick exactly once
  const t960 = live.find((s) => s.ev.tick === 960)!;
  assert.ok(Math.abs(t960.when - 1.5) < 1e-6, `960 now sounds at ${t960.when}`); // 0.5 s per beat → 480 ticks = 1 s after tick 480
});
test("replacing the provider mid-play swaps future events and keeps played ones", () => {
  const { tr, clock, sink } = setup({ ticks: [0, 480, 960], lookahead: 2 });
  tr.play();
  clock.t = 0.6;
  tr.setProvider(providerAt(0, 480, 1200));
  const live = sink.scheduled.filter((s) => !sink.cancelled.includes(s.handle)).map((s) => s.ev.tick);
  assert.deepEqual(live, [0, 480, 1200]);
});
test("playback stops by itself at the end tick, and events past it are never scheduled", () => {
  const { tr, clock, sink, states } = setup({ ticks: [0, 480, 960, 1440], lookahead: 5 });
  tr.setEndTick(960);
  tr.play();
  assert.deepEqual(sink.ticks(), [0, 480]);
  clock.t = 1.1; tr.pump();
  assert.equal(tr.state, "stopped");
  assert.deepEqual(states, ["playing", "stopped"]);
});
test("play is idempotent; pause/stop when not playing are harmless; dispose stops the timer", () => {
  const { tr, timer } = setup({ ticks: [0] });
  tr.pause(); tr.stop();
  tr.play(); tr.play();
  assert.equal(timer.set, 1);
  tr.dispose();
  assert.equal(tr.state, "stopped");
  assert.equal(timer.cleared, 1);
});
test("loop validation", () => {
  const { tr } = setup();
  assert.throws(() => tr.setLoop({ startTick: 480, endTick: 480 }));
  assert.throws(() => tr.setLoop({ startTick: -1, endTick: 480 }));
  tr.setLoop(null);
});
