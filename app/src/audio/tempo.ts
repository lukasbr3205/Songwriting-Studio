// Tick <-> seconds conversion across stepped tempo changes, and bar/beat math across meter changes.
import { PPQ, beatTicks, barTicks, type TempoChange, type TimeSignature } from "../storage/project.ts";

export class TempoMap {
  private readonly ticks: number[] = [];
  private readonly bpms: number[] = [];
  private readonly secs: number[] = [];
  readonly ppq: number;

  constructor(changes: readonly TempoChange[], ppq: number = PPQ) {
    if (changes.length === 0) throw new Error("Tempo map needs at least one entry");
    this.ppq = ppq;
    changes.forEach((c, i) => {
      if (!(c.bpm > 0) || !Number.isFinite(c.bpm)) throw new RangeError(`Invalid bpm at entry ${i}: ${c.bpm}`);
      if (!Number.isInteger(c.tick) || c.tick < 0) throw new RangeError(`Invalid tick at entry ${i}: ${c.tick}`);
      if (i === 0 && c.tick !== 0) throw new RangeError("First tempo entry must be at tick 0");
      if (i > 0 && c.tick <= changes[i - 1].tick) throw new RangeError("Tempo ticks must be strictly increasing");
      this.ticks.push(c.tick);
      this.bpms.push(c.bpm);
      this.secs.push(i === 0 ? 0 : this.secs[i - 1] + ((c.tick - this.ticks[i - 1]) * 60) / (this.bpms[i - 1] * ppq));
    });
  }

  private index(arr: number[], value: number): number {
    let lo = 0, hi = arr.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (arr[mid] <= value) lo = mid; else hi = mid - 1;
    }
    return lo;
  }

  get changeTicks(): readonly number[] { return this.ticks; }
  bpmAt(tick: number): number { return this.bpms[this.index(this.ticks, tick)]; }

  tickToSeconds(tick: number): number {
    if (!(tick >= 0)) throw new RangeError(`Tick must be >= 0, got ${tick}`);
    const i = this.index(this.ticks, tick);
    return this.secs[i] + ((tick - this.ticks[i]) * 60) / (this.bpms[i] * this.ppq);
  }

  secondsToTick(seconds: number): number {
    if (!(seconds >= 0)) throw new RangeError(`Seconds must be >= 0, got ${seconds}`);
    const i = this.index(this.secs, seconds);
    return this.ticks[i] + ((seconds - this.secs[i]) * this.bpms[i] * this.ppq) / 60;
  }

  secondsBetween(fromTick: number, toTick: number): number {
    return this.tickToSeconds(toTick) - this.tickToSeconds(fromTick);
  }
}

export interface BarBeat { bar: number; beat: number; tickInBeat: number }
export interface Click { tick: number; accent: boolean }

export class MeterMap {
  private readonly sigs: TimeSignature[];
  private readonly barStarts: number[] = []; // 0-based bar index at the start of each segment

  constructor(sigs: readonly TimeSignature[]) {
    if (sigs.length === 0) throw new Error("Meter map needs at least one entry");
    this.sigs = sigs.map((s) => ({ ...s }));
    if (this.sigs[0].tick !== 0) throw new RangeError("First time signature must be at tick 0");
    let bars = 0;
    this.sigs.forEach((s, i) => {
      this.barStarts.push(bars);
      const next = this.sigs[i + 1];
      if (next) {
        if (next.tick <= s.tick) throw new RangeError("Time signature ticks must be strictly increasing");
        const span = next.tick - s.tick;
        if (span % barTicks(s) !== 0) throw new RangeError(`Time signature change at tick ${next.tick} is not on a bar line`);
        bars += span / barTicks(s);
      }
    });
  }

  signatureAt(tick: number): TimeSignature {
    let s = this.sigs[0];
    for (const c of this.sigs) { if (c.tick <= tick) s = c; else break; }
    return s;
  }

  /** 1-based bar and beat for display, e.g. { bar: 3, beat: 2, tickInBeat: 0 }. */
  barBeatAt(tick: number): BarBeat {
    let idx = 0;
    this.sigs.forEach((s, i) => { if (s.tick <= tick) idx = i; });
    const s = this.sigs[idx];
    const rel = tick - s.tick;
    const bt = barTicks(s), beat = beatTicks(s);
    const bar = this.barStarts[idx] + Math.floor(rel / bt) + 1;
    const inBar = rel % bt;
    return { bar, beat: Math.floor(inBar / beat) + 1, tickInBeat: inBar % beat };
  }

  /** Tick where the given 1-based bar starts (extends the last signature indefinitely). */
  tickOfBar(bar: number): number {
    const target = bar - 1;
    let idx = 0;
    this.barStarts.forEach((b, i) => { if (b <= target) idx = i; });
    const s = this.sigs[idx];
    return s.tick + (target - this.barStarts[idx]) * barTicks(s);
  }

  /** Metronome clicks with tick in [fromTick, toTick). The first beat of each bar is accented. */
  clicks(fromTick: number, toTick: number): Click[] {
    const out: Click[] = [];
    this.sigs.forEach((s, i) => {
      const segEnd = this.sigs[i + 1]?.tick ?? Infinity;
      const lo = Math.max(fromTick, s.tick), hi = Math.min(toTick, segEnd);
      if (hi <= lo) return;
      const beat = beatTicks(s), bar = barTicks(s);
      for (let k = Math.ceil((lo - s.tick) / beat); s.tick + k * beat < hi; k++) {
        const tick = s.tick + k * beat;
        out.push({ tick, accent: (tick - s.tick) % bar === 0 });
      }
    });
    return out;
  }
}
