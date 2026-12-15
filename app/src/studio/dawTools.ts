// Standalone DAW workflow power tools (Tap Tempo, Grid Snap, MIDI Quantize,
// MIDI Humanize, MIDI Transpose, and Audio Recording Latency Compensation).
// All clip/audio transforms are pure and immutable, preserving Project v2 invariants.
import { LIMITS, PPQ, type MidiClip, type Note } from "../storage/project.ts";

export type GridSnapId = "off" | "1/4" | "1/8" | "1/16" | "1/8T";

export interface GridSnapOption {
  label: string;
  ticks: number;
}

export const GRID_SNAPS: Record<GridSnapId, GridSnapOption> = {
  off: { label: "Off", ticks: 0 },
  "1/4": { label: "1/4", ticks: PPQ },
  "1/8": { label: "1/8", ticks: PPQ / 2 },
  "1/16": { label: "1/16", ticks: PPQ / 4 },
  "1/8T": { label: "1/8T", ticks: PPQ / 3 },
};

export interface HumanizeOptions {
  /** Maximum micro-timing shift in ticks (±timingTicks). Defaults to 12. */
  timingTicks?: number;
  /** Maximum normalized velocity spread (±velocitySpread on 0..1 scale). Defaults to 0.08. */
  velocitySpread?: number;
  /** Deterministic PRNG seed. Defaults to 1. */
  seed?: number;
}

const DEFAULT_TAP_RESET_MS = 2200;
const MAX_TAP_INTERVALS = 6;
const MIN_HUMANIZE_VELOCITY_NORM = 0.15;
const MAX_HUMANIZE_VELOCITY_NORM = 1.0;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function clampInt(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

/** Deterministic Mulberry32 PRNG returning floats in [0, 1). */
function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Resolves same-pitch overlaps and duplicate onsets cleanly:
 * - Same pitch + same tick: deduplicates, retaining max velocity and max duration.
 * - Same pitch + overlapping duration: trims earlier note's duration to end at the next onset.
 * - Returns notes sorted by tick ascending, then pitch ascending.
 */
function resolveSamePitchCollisions(notes: Note[], clipLengthTicks: number): Note[] {
  if (clipLengthTicks <= 0 || notes.length === 0) return [];

  const maxTick = Math.max(0, clipLengthTicks - 1);
  const normalized: Note[] = notes.map((n) => {
    const tick = clampInt(n.tick, 0, maxTick);
    const maxDur = Math.max(1, clipLengthTicks - tick);
    return {
      tick,
      durationTicks: clampInt(n.durationTicks, 1, maxDur),
      pitch: clampInt(n.pitch, 0, 127),
      velocity: clampInt(n.velocity, 1, 127),
    };
  });

  normalized.sort(
    (a, b) =>
      a.tick - b.tick ||
      a.pitch - b.pitch ||
      b.velocity - a.velocity ||
      b.durationTicks - a.durationTicks,
  );

  const lastByPitch = new Map<number, Note>();
  const resolved: Note[] = [];

  for (const note of normalized) {
    const prev = lastByPitch.get(note.pitch);
    if (!prev) {
      resolved.push(note);
      lastByPitch.set(note.pitch, note);
      continue;
    }

    if (note.tick === prev.tick) {
      // Exact onset collision on same pitch: merge into the retained note.
      prev.velocity = Math.max(prev.velocity, note.velocity);
      prev.durationTicks = Math.min(
        clipLengthTicks - prev.tick,
        Math.max(prev.durationTicks, note.durationTicks),
      );
      continue;
    }

    if (prev.tick + prev.durationTicks > note.tick) {
      // Overlap on same pitch: trim earlier note so it stops cleanly at the new onset.
      prev.durationTicks = Math.max(1, note.tick - prev.tick);
    }

    resolved.push(note);
    lastByPitch.set(note.pitch, note);
  }

  resolved.sort((a, b) => a.tick - b.tick || a.pitch - b.pitch);
  return resolved;
}

/**
 * Rolling-window Tap Tempo detector.
 * Resets after a > 2200 ms pause and averages up to the last 6 tap intervals.
 */
export class TapTempo {
  private taps: number[] = [];

  /**
   * Record a tap at `nowMs` (defaults to `Date.now()`).
   * Returns rounded integer BPM clamped to `LIMITS.bpm` (20..400), or `null` on first tap.
   */
  tap(nowMs: number = Date.now()): number | null {
    if (!Number.isFinite(nowMs)) return null;

    const prev = this.taps[this.taps.length - 1];
    if (prev !== undefined && (nowMs - prev > DEFAULT_TAP_RESET_MS || nowMs < prev)) {
      this.taps = [nowMs];
      return null;
    }

    this.taps.push(nowMs);
    if (this.taps.length > MAX_TAP_INTERVALS + 1) {
      this.taps = this.taps.slice(-(MAX_TAP_INTERVALS + 1));
    }

    if (this.taps.length < 2) return null;

    const intervalCount = this.taps.length - 1;
    const totalMs = this.taps[this.taps.length - 1] - this.taps[0];
    if (totalMs <= 0) return LIMITS.bpm[1];

    const avgIntervalMs = totalMs / intervalCount;
    const bpm = Math.round(60000 / avgIntervalMs);
    return clampInt(bpm, LIMITS.bpm[0], LIMITS.bpm[1]);
  }

  /** Clear all recorded tap timestamps. */
  reset(): void {
    this.taps = [];
  }

  /** Number of taps currently stored in the active rolling window. */
  count(): number {
    return this.taps.length;
  }
}

/**
 * Snap a tick position to the nearest grid line (integer ticks, clamped >= 0).
 * When `gridTicks <= 0`, returns the rounded non-negative tick unchanged.
 */
export function snapTick(tick: number, gridTicks: number): number {
  if (!Number.isFinite(tick)) return 0;
  if (!Number.isFinite(gridTicks) || gridTicks <= 0) {
    return Math.max(0, Math.round(tick));
  }
  const snapped = Math.round(tick / gridTicks) * gridTicks;
  return Math.max(0, Math.round(snapped));
}

/**
 * Pure immutable MIDI clip quantizer.
 * Moves each note's `tick` toward the nearest grid line by `strength` (0..1),
 * clamps within clip bounds, trims duration if needed, and resolves same-pitch collisions.
 */
export function quantizeMidiClip(
  clip: MidiClip,
  gridTicks: number,
  strength = 1,
): MidiClip {
  if (clip.lengthTicks <= 0 || clip.notes.length === 0) {
    return { ...clip, notes: [] };
  }

  const clampedStrength = Number.isFinite(strength) ? clamp(strength, 0, 1) : 1;
  if (!Number.isFinite(gridTicks) || gridTicks <= 0 || clampedStrength === 0) {
    return { ...clip, notes: clip.notes.map((n) => ({ ...n })) };
  }

  const maxTick = Math.max(0, clip.lengthTicks - 1);
  const moved: Note[] = clip.notes.map((note) => {
    const targetTick = snapTick(note.tick, gridTicks);
    const nextTick = clampInt(
      note.tick + (targetTick - note.tick) * clampedStrength,
      0,
      maxTick,
    );
    const maxDuration = Math.max(1, clip.lengthTicks - nextTick);
    const nextDuration = clampInt(note.durationTicks, 1, maxDuration);
    return {
      ...note,
      tick: nextTick,
      durationTicks: nextDuration,
    };
  });

  return {
    ...clip,
    notes: resolveSamePitchCollisions(moved, clip.lengthTicks),
  };
}

/**
 * Pure immutable, deterministic-seedable MIDI clip humanizer.
 * Applies subtle micro-timing (±timingTicks, default 12) and velocity variation
 * (±velocitySpread on 0..1 scale, default 0.08, clamped 0.15..1.0 and stored as
 * integer MIDI velocity 1..127), keeping all notes inside [0, clip.lengthTicks]
 * and free of same-pitch collisions.
 */
export function humanizeMidiClip(
  clip: MidiClip,
  options: HumanizeOptions = {},
): MidiClip {
  if (clip.lengthTicks <= 0 || clip.notes.length === 0) {
    return { ...clip, notes: [] };
  }

  const timingTicks =
    options.timingTicks !== undefined && Number.isFinite(options.timingTicks)
      ? Math.max(0, options.timingTicks)
      : 12;
  const velocitySpread =
    options.velocitySpread !== undefined && Number.isFinite(options.velocitySpread)
      ? Math.max(0, options.velocitySpread)
      : 0.08;
  const seed =
    options.seed !== undefined && Number.isFinite(options.seed)
      ? Math.trunc(options.seed)
      : 1;

  const rand = createSeededRandom(seed);
  const maxTick = Math.max(0, clip.lengthTicks - 1);

  const humanized: Note[] = clip.notes.map((note) => {
    const tickDelta =
      timingTicks > 0 ? Math.round((rand() * 2 - 1) * timingTicks) : 0;
    const nextTick = clampInt(note.tick + tickDelta, 0, maxTick);
    const maxDuration = Math.max(1, clip.lengthTicks - nextTick);
    const nextDuration = clampInt(note.durationTicks, 1, maxDuration);

    const velDelta =
      velocitySpread > 0 ? (rand() * 2 - 1) * velocitySpread : 0;
    const baseNorm = clamp(note.velocity / 127, 0, 1);
    const nextNorm = clamp(
      baseNorm + velDelta,
      MIN_HUMANIZE_VELOCITY_NORM,
      MAX_HUMANIZE_VELOCITY_NORM,
    );
    const nextVelocity = clampInt(nextNorm * 127, 1, 127);

    return {
      ...note,
      tick: nextTick,
      durationTicks: nextDuration,
      velocity: nextVelocity,
    };
  });

  return {
    ...clip,
    notes: resolveSamePitchCollisions(humanized, clip.lengthTicks),
  };
}

/**
 * Pure immutable MIDI semitone/octave transpose.
 * Shifts note pitches safely within MIDI 0..127 without dropping notes and
 * resolves any pitch collisions introduced by clamping.
 */
export function transposeMidiClip(clip: MidiClip, semitones: number): MidiClip {
  if (clip.lengthTicks <= 0 || clip.notes.length === 0) {
    return { ...clip, notes: [] };
  }

  const shift = Number.isFinite(semitones) ? Math.round(semitones) : 0;
  if (shift === 0) {
    return { ...clip, notes: clip.notes.map((n) => ({ ...n })) };
  }

  const transposed: Note[] = clip.notes.map((note) => ({
    ...note,
    pitch: clampInt(note.pitch + shift, 0, 127),
  }));

  return {
    ...clip,
    notes: resolveSamePitchCollisions(transposed, clip.lengthTicks),
  };
}

/**
 * Pure latency compensation helper for recorded PCM audio.
 * Trims leading `round(sampleRate * latencyMs / 1000)` samples safely
 * (clamped to `0..samples.length - 1`) and returns a new `Float32Array`.
 */
export function trimLatencyOffset(
  samples: Float32Array,
  sampleRate: number,
  latencyMs: number,
): Float32Array {
  if (samples.length === 0) return new Float32Array(0);
  if (
    !Number.isFinite(sampleRate) ||
    sampleRate <= 0 ||
    !Number.isFinite(latencyMs) ||
    latencyMs <= 0
  ) {
    return samples.slice(0);
  }

  const rawOffset = Math.round((sampleRate * latencyMs) / 1000);
  const clampedOffset = clampInt(rawOffset, 0, samples.length - 1);
  return samples.slice(clampedOffset);
}
