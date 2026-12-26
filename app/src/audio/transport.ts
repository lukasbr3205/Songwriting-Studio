import type { SamplerPatch } from "./samplerEngine.ts";
import type { SynthPatch } from "./synthEngine.ts";
// Audio-clock transport: a look-ahead scheduler that is independent of audio hardware.
// Everything with side effects (clock, timer, sound output) is injected so it can be tested deterministically.
import type { TempoMap, MeterMap } from "./tempo.ts";

import type { Effects } from "../storage/project.ts";

export type TransportEvent =
  | {
      kind: "audio";
      tick: number;
      durationTicks: number;
      trackId: string;
      audioId: string;
      offsetSeconds: number;
      gainDb: number;
      pan: number;
      fx?: Effects;
      fadeInSeconds?: number;
      fadeOutSeconds?: number;
      fadeCurve?: "equal-power" | "linear";
      startAdjustSeconds?: number;
      endExtendSeconds?: number;
    }
  | { kind: "note"; fingerstyle?: boolean; fx?: Effects; bpm?: number; modWheel?: number; aftertouch?: number; synthPatch?: SynthPatch; samplerPatch?: SamplerPatch; tick: number; durationTicks: number; trackId: string; instrument: string; drum: boolean; pitch: number; velocity: number; gainDb: number; pan: number }
  | { kind: "click"; tick: number; accent: boolean; gain?: number };

/** Must return events with fromTick <= tick < toTick. */
export type EventProvider = (fromTick: number, toTick: number, chase?: boolean) => TransportEvent[];

export interface Sink {
  /** Schedule `ev` to sound at audio-clock time `when` (seconds). Return a handle usable with cancel(). */
  schedule(ev: TransportEvent, when: number, durationSeconds: number): unknown;
  /** Cancel a scheduled event that has not started yet. */
  cancel(handle: unknown): void;
  /** Stop everything currently sounding (used on pause, stop, seek). */
  silence(): void;
  /** Opt into restarting sustained events when seeking or resetting tracks. */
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
  /** Invoked whenever a playback window [from, to) is scheduled on the audio clock (for AudioParam automation). */
  onWindowScheduled?: (fromTick: number, toTick: number, anchorTick: number, anchorTime: number) => void;
}

interface Anchor { tick: number; time: number }
interface Pending {
  handle: unknown;
  when: number;
  tick: number;
  endTick: number;
  kind: TransportEvent["kind"];
}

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
  private onWindowScheduled?: (fromTick: number, toTick: number, anchorTick: number, anchorTime: number) => void;

  private _state: TransportState = "stopped";
  private idleTick = 0;
  private anchors: Anchor[] = [];
  private scheduledUntil = 0;
  private pending: Pending[] = [];
  private handle: unknown = undefined;
  private loop: LoopRegion | null = null;
  private metronome = false;
  private clickGain = 1;
  private endTick: number | null = null;

  constructor(o: TransportOptions) {
    this.clock = o.clock; this.sink = o.sink; this.tempo = o.tempoMap; this.meter = o.meterMap;
    this.provider = o.provider ?? (() => []);
    this.timer = o.timer ?? defaultTimer;
    this.lookahead = o.lookaheadSeconds ?? 0.15;
    this.intervalMs = o.tickIntervalMs ?? 25;
    this.latency = o.startLatencySeconds ?? 0.05;
    this.onState = o.onStateChange;
    this.onWindowScheduled = o.onWindowScheduled;
  }

  get state(): TransportState { return this._state; }
  get pendingCount(): number { return this.pending.length; }

  /** Current playhead in ticks. Safe to call every animation frame. */
  positionTick(): number {
    if (this._state !== "playing") return this.idleTick;
    return this.tickAt(this.clock());
  }
  positionSeconds(): number { return this.tempo.tickToSeconds(this.positionTick()); }

  /**
   * Map a calibrated AudioContext timestamp (seconds) to its exact musical tick
   * across tempo changes and loop wraps. Returns null when not playing or when
   * `audioTime` precedes the first playback anchor (e.g. during count-in lead-in).
   */
  tickAtAudioTime(audioTime: number): number | null {
    if (this._state !== "playing" || !this.anchors.length) return null;
    if (!Number.isFinite(audioTime)) return null;
    const first = this.anchors[0];
    if (audioTime < first.time - 1e-6) return null;
    let a = first;
    for (const c of this.anchors) if (c.time <= audioTime) a = c; else break;
    const elapsed = Math.max(0, audioTime - a.time);
    const rawSec = this.tempo.tickToSeconds(a.tick) + elapsed;
    if (this.loop && a.tick < this.loop.endTick) {
      const loopEndSec = this.tempo.tickToSeconds(this.loop.endTick);
      if (rawSec >= loopEndSec) {
        const loopStartSec = this.tempo.tickToSeconds(this.loop.startTick);
        const loopSpanSec = loopEndSec - loopStartSec;
        if (loopSpanSec > 0) {
          const wrappedSec = loopStartSec + ((rawSec - loopStartSec) % loopSpanSec);
          return this.tempo.secondsToTick(wrappedSec);
        }
      }
    }
    return this.tempo.secondsToTick(rawSec);
  }

  play(startAtAudioTime?: number): void {
    if (this._state === "playing") return;
    const anchorTime = typeof startAtAudioTime === "number" && Number.isFinite(startAtAudioTime)
      ? startAtAudioTime
      : this.clock() + this.latency;
    this.anchors = [{ tick: this.idleTick, time: anchorTime }];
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
      this.reanchorSeek(tick);
    } else this.idleTick = tick;
  }

  setLoop(loop: LoopRegion | null): void {
    if (loop && !(loop.endTick > loop.startTick && loop.startTick >= 0)) throw new RangeError("Loop end must be after loop start");
    this.loop = loop ? { ...loop } : null;
    if (this._state === "playing") {
      const now = this.clock();
      if (this.loop) {
        // Cancel any unstarted events or future notes that would bleed past a newly shortened loop end
        const keep: Pending[] = [];
        for (const p of this.pending) {
          if (p.when > now || p.endTick > this.loop.endTick) this.sink.cancel(p.handle);
          else keep.push(p);
        }
        this.pending = keep;
      }
      this.replanFrom(this.tickAt(now));
    }
  }

  setMetronome(on: boolean): void {
    if (this.metronome === on) return;
    this.metronome = on;
    if (this._state !== "playing") return;
    const now = this.clock();
    if (!on) {
      // Cancel only future click events; never disturb sounding musical notes or FX channels
      const keep: Pending[] = [];
      for (const p of this.pending) {
        if (p.kind === "click" && p.when > now) this.sink.cancel(p.handle);
        else keep.push(p);
      }
      this.pending = keep;
      return;
    }
    this.replanFrom(this.tickAt(now), true);
  }

  setClickGain(gain: number): void {
    const clamped = Number.isFinite(gain) ? Math.max(0, Math.min(2, gain)) : 1;
    if (this.clickGain === clamped) return;
    this.clickGain = clamped;
    if (this._state === "playing" && this.metronome) {
      this.replanFrom(this.tickAt(this.clock()), true);
    }
  }

  getClickGain(): number { return this.clickGain; }

  setTempoMap(t: TempoMap): void { this.replanWith(() => { this.tempo = t; }); }
  setMeterMap(m: MeterMap): void { this.replanWith(() => { this.meter = m; }); }
  setProvider(p: EventProvider): void { this.provider = p; this.reschedule(); }

  /** Playback stops by itself when it reaches this tick (ignored while looping). */
  setEndTick(t: number | null): void {
    if (t !== null && !(Number.isFinite(t) && t >= 0)) {
      throw new RangeError(`End tick must be null or >= 0, got ${t}`);
    }
    this.endTick = t;
    if (this._state === "playing" && t !== null && !this.loop) {
      const now = this.clock();
      const keep: Pending[] = [];
      for (const p of this.pending) {
        if (p.when > now && p.tick >= t) this.sink.cancel(p.handle);
        else keep.push(p);
      }
      this.pending = keep;
      if (this.tickAt(now) >= t) this.finishAtEnd();
    }
  }

  dispose(): void { this.stop(); }

  /** Schedule everything that falls inside the look-ahead window. Called by the timer; tests call it directly. */
  pump(): void {
    if (this._state !== "playing") return;
    const now = this.clock();
    this.pending = this.pending.filter((p) => p.when >= now - 0.5);
    const horizon = now + this.lookahead;

    for (let guard = 0; guard < 128; guard++) {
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

    if (this.endTick !== null && !this.loop && this.tickAt(now) >= this.endTick) this.finishAtEnd();
  }

  // ---- internals ----

  private tickAt(now: number): number {
    let a = this.anchors[0];
    for (const c of this.anchors) { if (c.time <= now) a = c; else break; }
    const elapsed = Math.max(0, now - a.time);
    return this.tempo.secondsToTick(this.tempo.tickToSeconds(a.tick) + elapsed);
  }

  private scheduleWindow(from: number, to: number, a: Anchor, aSec: number, clicksOnly = false): void {
    if (to <= from) return;
    if (!clicksOnly) {
      this.onWindowScheduled?.(from, to, a.tick, a.time);
    }
    const events: TransportEvent[] = clicksOnly
      ? []
      : [...this.provider(from, to, from === a.tick)];
    if (this.metronome) {
      for (const c of this.meter.clicks(from, to)) {
        events.push({ kind: "click", tick: c.tick, accent: c.accent, ...(this.clickGain !== 1 ? { gain: this.clickGain } : {}) });
      }
    }
    events.sort((x, y) => x.tick - y.tick);
    const loop = this.loop;
    for (const ev of events) {
      const when = a.time + (this.tempo.tickToSeconds(ev.tick) - aSec);
      let dur = 0.05;
      let endTick = ev.tick;
      if (ev.kind !== "click") {
        let end = ev.tick + ev.durationTicks;
        if (loop && a.tick < loop.endTick && end > loop.endTick) end = loop.endTick;
        endTick = end;
        dur = Math.max(0.001, this.tempo.tickToSeconds(end) - this.tempo.tickToSeconds(ev.tick));
      }
      this.pending.push({
        handle: this.sink.schedule(ev, when, dur),
        when,
        tick: ev.tick,
        endTick,
        kind: ev.kind,
      });
    }
    if (!clicksOnly) this.scheduledUntil = to;
  }

  /** Cancel everything that has not started sounding yet and forget all pending handles. */
  private cancelUnstarted(): void {
    const now = this.clock();
    for (const p of this.pending) if (p.when > now) this.sink.cancel(p.handle);
    this.pending = [];
  }

  /** Cancel only future scheduled events at or after `fromTick` (or not yet started). */
  private cancelFuture(fromTick: number, clicksOnly = false): void {
    const now = this.clock();
    const keep: Pending[] = [];
    for (const p of this.pending) {
      const matchKind = !clicksOnly || p.kind === "click";
      if (matchKind && p.when > now && (p.tick >= fromTick || !clicksOnly)) {
        this.sink.cancel(p.handle);
      } else {
        keep.push(p);
      }
    }
    this.pending = keep;
  }

  private halt(): void {
    this.cancelUnstarted();
    this.sink.silence();
    if (this.handle !== undefined) { this.timer.clearInterval(this.handle); this.handle = undefined; }
    this.anchors = [];
  }

  /** Natural completion at endTick: stop scheduling without hard-cutting release tails. */
  private finishAtEnd(): void {
    this.cancelUnstarted();
    if (this.handle !== undefined) { this.timer.clearInterval(this.handle); this.handle = undefined; }
    this.anchors = [];
    this.idleTick = 0;
    this.setState("stopped");
  }

  /** Hard reanchor used only on explicit seek() while playing. */
  private reanchorSeek(tickExact: number): void {
    const from = Math.ceil(tickExact - 1e-6);
    this.cancelUnstarted();
    this.sink.resetTracks?.();
    const lead = Math.max(0, this.tempo.tickToSeconds(from) - this.tempo.tickToSeconds(Math.max(0, tickExact)));
    this.anchors = [{ tick: from, time: this.clock() + this.latency + lead }];
    this.scheduledUntil = from;
    this.pump();
  }

  /**
   * Non-destructive replan for live edits (metronome, loop, tempo, meter, provider).
   * Preserves sounding voices and FX channels, avoids adding start latency,
   * and normalizes exclusive loop-end boundaries cleanly.
   */
  private replanFrom(tickExact: number, clicksOnly = false): void {
    const now = this.clock();
    let from = Math.ceil(tickExact - 1e-6);
    let lead = Math.max(0, this.tempo.tickToSeconds(from) - this.tempo.tickToSeconds(Math.max(0, tickExact)));
    // If looping and playhead is right at the exclusive loop end, fold cleanly to loop start
    if (this.loop && tickExact < this.loop.endTick && from >= this.loop.endTick) {
      lead = Math.max(0, this.tempo.tickToSeconds(this.loop.endTick) - this.tempo.tickToSeconds(Math.max(0, tickExact)));
      from = this.loop.startTick;
    }
    if (clicksOnly) {
      this.cancelFuture(from, true);
      const a: Anchor = { tick: from, time: now + lead };
      const aSec = this.tempo.tickToSeconds(a.tick);
      const horizon = now + this.lookahead;
      let windowEnd = this.tempo.secondsToTick(aSec + Math.max(0, horizon - a.time));
      if (this.loop && a.tick < this.loop.endTick && windowEnd > this.loop.endTick) {
        windowEnd = this.loop.endTick;
      } else if (this.endTick !== null && !this.loop && windowEnd > this.endTick) {
        windowEnd = this.endTick;
      }
      if (windowEnd > from) this.scheduleWindow(from, windowEnd, a, aSec, true);
      return;
    }
    this.cancelFuture(from, false);
    // If an event right at `from` already sounded at `when <= now`, do not schedule it a second time.
    const startedAtFrom = this.pending.some((p) => p.tick === from && p.when <= now);
    this.anchors = [{ tick: from, time: now + lead }];
    this.scheduledUntil = startedAtFrom ? from + 1 : from;
    this.pump();
  }

  private reschedule(): void {
    if (this._state !== "playing") return;
    this.replanFrom(this.tickAt(this.clock()));
  }

  private replanWith(swap: () => void): void {
    if (this._state !== "playing") { swap(); return; }
    const tick = this.tickAt(this.clock()); // convert with the old map before swapping
    swap();
    this.replanFrom(tick);
  }

  private setState(s: TransportState): void {
    if (this._state === s) return;
    this._state = s;
    this.onState?.(s);
  }
}
