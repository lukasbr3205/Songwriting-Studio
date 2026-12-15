// Audio-clock transport: a look-ahead scheduler that is independent of audio hardware.
// Everything with side effects (clock, timer, sound output) is injected so it can be tested deterministically.
import type { TempoMap, MeterMap } from "./tempo.ts";

import type { Effects } from "../storage/project.ts";

export type TransportEvent =
  | { kind: "audio"; tick: number; durationTicks: number; trackId: string; audioId: string; offsetSeconds: number; gainDb: number; pan: number; fx?: Effects }
  | { kind: "note"; fingerstyle?: boolean; fx?: Effects; tick: number; durationTicks: number; trackId: string; instrument: string; drum: boolean; pitch: number; velocity: number; gainDb: number; pan: number }
  | { kind: "click"; tick: number; accent: boolean };

/** Must return events with fromTick <= tick < toTick. */
export type EventProvider = (fromTick: number, toTick: number, chase?: boolean) => TransportEvent[];

export interface Sink {
  /** Schedule `ev` to sound at audio-clock time `when` (seconds). Return a handle usable with cancel(). */
  schedule(ev: TransportEvent, when: number, durationSeconds: number): unknown;
  /** Cancel a scheduled event that has not started yet. */
  cancel(handle: unknown): void;
  /** Stop everything currently sounding (used on pause, stop, seek). */
  silence(): void;
  /** Opt into restarting sustained events when editing or seeking. */
  resetTracks?(): void;
}

export interface Timer { setInterval(fn: () => void, ms: number): unknown; clearInterval(handle: unknown): void }
export type TransportState = "stopped" | "playing" | "paused";
export interface LoopRegion { startTick: number; endTick: number }

export interface TransportOptions {
  clock: () => number;
  sink: Sink;
  tempoMap: TempoMap;
  meterMap: MeterMap;
  provider?: EventProvider;
  timer?: Timer;
  lookaheadSeconds?: number;
  tickIntervalMs?: number;
  startLatencySeconds?: number;
  onStateChange?: (state: TransportState) => void;
}

interface Anchor { tick: number; time: number }
interface Pending { handle: unknown; when: number; tick: number }

const defaultTimer: Timer = {
  setInterval: (fn, ms) => globalThis.setInterval(fn, ms),
  clearInterval: (h) => globalThis.clearInterval(h as ReturnType<typeof setInterval>),
};

export class Transport {
  private clock: () => number;
  private sink: Sink;
  private timer: Timer;
  private tempo: TempoMap;
  private meter: MeterMap;
  private provider: EventProvider;
  private lookahead: number;
  private intervalMs: number;
  private latency: number;
  private onState?: (s: TransportState) => void;

  private _state: TransportState = "stopped";
  private idleTick = 0;
  private anchors: Anchor[] = [];
  private scheduledUntil = 0;
  private pending: Pending[] = [];
  private handle: unknown = undefined;
  private loop: LoopRegion | null = null;
  private metronome = false;
  private endTick: number | null = null;

  constructor(o: TransportOptions) {
    this.clock = o.clock; this.sink = o.sink; this.tempo = o.tempoMap; this.meter = o.meterMap;
    this.provider = o.provider ?? (() => []);
    this.timer = o.timer ?? defaultTimer;
    this.lookahead = o.lookaheadSeconds ?? 0.15;
    this.intervalMs = o.tickIntervalMs ?? 25;
    this.latency = o.startLatencySeconds ?? 0.05;
    this.onState = o.onStateChange;
  }

  get state(): TransportState { return this._state; }

  /** Current playhead in ticks. Safe to call every animation frame. */
  positionTick(): number {
    if (this._state !== "playing") return this.idleTick;
    return this.tickAt(this.clock());
  }
  positionSeconds(): number { return this.tempo.tickToSeconds(this.positionTick()); }

  play(): void {
    if (this._state === "playing") return;
    this.anchors = [{ tick: this.idleTick, time: this.clock() + this.latency }];
    this.scheduledUntil = this.idleTick;
    this.setState("playing");
    this.handle = this.timer.setInterval(() => this.pump(), this.intervalMs);
    this.pump();
  }

  pause(): void {
    if (this._state !== "playing") return;
    this.idleTick = this.tickAt(this.clock());
    this.halt();
    this.setState("paused");
  }

  stop(): void {
    if (this._state === "stopped" && this.idleTick === 0) return;
    if (this._state === "playing") this.halt();
    this.idleTick = 0;
    this.setState("stopped");
  }

  seek(tick: number): void {
    if (!(tick >= 0)) throw new RangeError(`Tick must be >= 0, got ${tick}`);
    if (this._state === "playing") {
      this.cancelUnstarted();
      this.sink.silence();
      this.reanchor(tick);
    } else this.idleTick = tick;
  }

  setLoop(loop: LoopRegion | null): void {
    if (loop && !(loop.endTick > loop.startTick && loop.startTick >= 0)) throw new RangeError("Loop end must be after loop start");
    this.loop = loop ? { ...loop } : null;
    this.reschedule();
  }
  setMetronome(on: boolean): void { this.metronome = on; this.reschedule(); }
  setTempoMap(t: TempoMap): void { this.reanchorWith(() => { this.tempo = t; }); }
  setMeterMap(m: MeterMap): void { this.reanchorWith(() => { this.meter = m; }); }
  setProvider(p: EventProvider): void { this.provider = p; this.reschedule(); }
  /** Playback stops by itself when it reaches this tick (ignored while looping). */
  setEndTick(t: number | null): void { this.endTick = t; }

  dispose(): void { this.stop(); }

  /** Schedule everything that falls inside the look-ahead window. Called by the timer; tests call it directly. */
  pump(): void {
    if (this._state !== "playing") return;
    const now = this.clock();
    this.pending = this.pending.filter((p) => p.when >= now - 0.5);
    const horizon = now + this.lookahead;

    for (let guard = 0; guard < 64; guard++) {
      const a = this.anchors[this.anchors.length - 1];
      const aSec = this.tempo.tickToSeconds(a.tick);
      if (horizon <= a.time) break;
      let windowEnd = this.tempo.secondsToTick(aSec + (horizon - a.time));
      const loop = this.loop;
      const wraps = !!loop && a.tick < loop.endTick && windowEnd >= loop.endTick;
      if (wraps) windowEnd = loop!.endTick;
      else if (this.endTick !== null && !loop && windowEnd > this.endTick) windowEnd = this.endTick;

      if (windowEnd > this.scheduledUntil) this.scheduleWindow(this.scheduledUntil, windowEnd, a, aSec);
      if (wraps) {
        const wrapTime = a.time + (this.tempo.tickToSeconds(loop!.endTick) - aSec);
        this.anchors.push({ tick: loop!.startTick, time: wrapTime });
        this.scheduledUntil = loop!.startTick;
        continue;
      }
      break;
    }

    // forget anchors that are fully in the past
    while (this.anchors.length > 1 && this.anchors[1].time <= now) this.anchors.shift();

    if (this.endTick !== null && !this.loop && this.tickAt(now) >= this.endTick) this.stop();
  }

  // ---- internals ----

  private tickAt(now: number): number {
    let a = this.anchors[0];
    for (const c of this.anchors) { if (c.time <= now) a = c; else break; }
    const elapsed = Math.max(0, now - a.time);
    return this.tempo.secondsToTick(this.tempo.tickToSeconds(a.tick) + elapsed);
  }

  private scheduleWindow(from: number, to: number, a: Anchor, aSec: number): void {
    const events: TransportEvent[] = [...this.provider(from, to, from === a.tick)];
    if (this.metronome) for (const c of this.meter.clicks(from, to)) events.push({ kind: "click", tick: c.tick, accent: c.accent });
    events.sort((x, y) => x.tick - y.tick);
    const loop = this.loop;
    for (const ev of events) {
      const when = a.time + (this.tempo.tickToSeconds(ev.tick) - aSec);
      let dur = 0.05;
      if (ev.kind !== "click") {
        let end = ev.tick + ev.durationTicks;
        if (loop && a.tick < loop.endTick && end > loop.endTick) end = loop.endTick;
        dur = Math.max(0.001, this.tempo.tickToSeconds(end) - this.tempo.tickToSeconds(ev.tick));
      }
      this.pending.push({ handle: this.sink.schedule(ev, when, dur), when, tick: ev.tick });
    }
    this.scheduledUntil = to;
  }

  /** Cancel everything that has not started sounding yet and forget all pending handles. */
  private cancelUnstarted(): void {
    const now = this.clock();
    for (const p of this.pending) if (p.when > now) this.sink.cancel(p.handle);
    this.pending = [];
  }

  /** Cancel scheduled events at or after `fromTick` so they can be planned again. */
  private cancelFromTick(fromTick: number): void {
    const keep: Pending[] = [];
    for (const p of this.pending) { if (p.tick >= fromTick) this.sink.cancel(p.handle); else keep.push(p); }
    this.pending = keep;
  }

  private halt(): void {
    this.cancelUnstarted();
    this.sink.silence();
    if (this.handle !== undefined) { this.timer.clearInterval(this.handle); this.handle = undefined; }
    this.anchors = [];
  }

  /**
   * Plan events again from `tickExact` (the playhead). Events are on integer ticks, so planning restarts at the
   * next whole tick and everything already scheduled at or after it is cancelled first: no event is doubled or lost.
   */
  private reanchor(tickExact: number): void {
    const from = Math.ceil(tickExact - 1e-6);
    this.cancelFromTick(from);
    this.cancelUnstarted();
    this.sink.resetTracks?.();
    const lead = Math.max(0, this.tempo.tickToSeconds(from) - this.tempo.tickToSeconds(Math.max(0, tickExact)));
    this.anchors = [{ tick: from, time: this.clock() + this.latency + lead }];
    this.scheduledUntil = from;
    this.pump();
  }

  /** Re-plan future events from the current position (after loop/metronome/provider edits). Sinks supporting resetTracks will chase sustained notes. */
  private reschedule(): void {
    if (this._state !== "playing") return;
    this.reanchor(this.tickAt(this.clock()));
  }

  private reanchorWith(swap: () => void): void {
    if (this._state !== "playing") { swap(); return; }
    const tick = this.tickAt(this.clock()); // convert with the old map before swapping
    swap();
    this.reanchor(tick);
  }

  private setState(s: TransportState): void {
    if (this._state === s) return;
    this._state = s;
    this.onState?.(s);
  }
}
