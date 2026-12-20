// Standalone DAW workflow power tools (Tap Tempo, Grid Snap, MIDI Quantize,
// MIDI Humanize, MIDI Transpose, and Audio Recording Latency Compensation).
// All clip/audio transforms are pure and immutable, preserving Project v2 invariants.
import { LIMITS, PPQ, type ChordClip, type MidiClip, type Note, type Project } from "../storage/project.ts";
import { keyPrefersFlats, parseChord, pitchClass, transpose as transposeName } from "../theory/chords.ts";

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
export function resolveSamePitchCollisions(notes: Note[], clipLengthTicks: number): Note[] {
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


/* ── Step 04: Scale/Chord Helpers & Previewable Non-Drifting Quantize Pipeline ── */

const MAJOR_INTERVALS = [0, 2, 4, 5, 7, 9, 11] as const;
const MINOR_INTERVALS = [0, 2, 3, 5, 7, 8, 10] as const;

export function scalePitchClasses(key: string, mode: "major" | "minor" = "major"): Set<number> {
  const root = pitchClass(key);
  const intervals = mode === "minor" ? MINOR_INTERVALS : MAJOR_INTERVALS;
  return new Set(intervals.map((i) => (root + i) % 12));
}

/** Spell a MIDI pitch (0..127) with correct enharmonic flats/sharps for the active key/mode. */
export function spellPitchInKey(pitch: number, key = "C", mode: "major" | "minor" = "major"): string {
  const clamped = clampInt(pitch, 0, 127);
  const flats = keyPrefersFlats(key, mode);
  const name = transposeName("C", clamped % 12, flats);
  const octave = Math.floor(clamped / 12) - 1;
  return `${name}${octave}`;
}

/** Find active chord tones (pitch classes) from Studio chord tracks at an absolute song tick. */
export function chordTonesAtTick(
  project: Project,
  absTick: number,
): { symbol: string; rootPc: number; pitchClasses: Set<number> } | null {
  for (const track of project.tracks) {
    if (track.kind !== "chord" || track.mute) continue;
    for (const clip of track.clips) {
      if (clip.kind !== "chord") continue;
      if (absTick < clip.startTick || absTick >= clip.startTick + clip.lengthTicks) continue;
      const rel = absTick - clip.startTick;
      for (const ch of (clip as ChordClip).chords) {
        if (rel >= ch.tick && rel < ch.tick + ch.durationTicks) {
          try {
            const parsed = parseChord(ch.symbol);
            const pcs = new Set(parsed.notes.map((n) => pitchClass(n)));
            return { symbol: ch.symbol, rootPc: pitchClass(parsed.root), pitchClasses: pcs };
          } catch {
            return null;
          }
        }
      }
    }
  }
  return null;
}

/** Explicit pitch correction: snap a single MIDI pitch to the nearest pitch in key/mode. */
export function snapPitchToScale(pitch: number, key: string, mode: "major" | "minor" = "major"): number {
  const p = clampInt(pitch, 0, 127);
  const scale = scalePitchClasses(key, mode);
  if (scale.has(p % 12)) return p;
  const down = p - 1;
  const up = p + 1;
  if (up <= 127 && scale.has(up % 12)) return up;
  if (down >= 0 && scale.has(down % 12)) return down;
  return p;
}

export interface QuantizeTransformOptions {
  /** Grid step in ticks (0 = off / no grid snap). */
  gridTicks: number;
  /** Quantize strength 0..1 (0 = original, 1 = full grid target). */
  strength: number;
  /** Quantize note start onsets (default true). */
  quantizeOnset?: boolean;
  /** Quantize note durations (default false). */
  quantizeDuration?: boolean;
  /** Swing percentage 50..67 applied ONCE relative to canonical grid slots (50 = straight). */
  swingPercent?: number;
  /** Seeded timing humanization ±ticks (0 = off). */
  humanizeTimingTicks?: number;
  /** Seeded velocity humanization 0..0.35 (0 = off). */
  humanizeVelocitySpread?: number;
  /** Deterministic PRNG seed so moving sliders never drifts. */
  seed?: number;
  /** Optional subset of note indices (relative to `originalClip.notes`). Omit/empty = whole clip. */
  selectedIndices?: ReadonlySet<number>;
}

export interface QuantizeTransformStats {
  affectedCount: number;
  movedCount: number;
  avgDeltaTicks: number;
  maxDeltaTicks: number;
}

/**
 * Pure, non-drifting single-pass Quantize + Swing + Seeded Humanize pipeline.
 * Always pass the immutable ORIGINAL clip snapshot (never a previously previewed clip)
 * so repeated slider moves never accumulate drift or double-apply swing.
 */
export function transformMidiClip(
  originalClip: MidiClip,
  options: QuantizeTransformOptions,
): { clip: MidiClip; stats: QuantizeTransformStats } {
  const len = originalClip.lengthTicks;
  if (len <= 0 || originalClip.notes.length === 0) {
    return {
      clip: { ...originalClip, notes: [] },
      stats: { affectedCount: 0, movedCount: 0, avgDeltaTicks: 0, maxDeltaTicks: 0 },
    };
  }

  const grid = Number.isFinite(options.gridTicks) && options.gridTicks > 0 ? Math.round(options.gridTicks) : 0;
  const strength = clamp(Number.isFinite(options.strength) ? options.strength : 1, 0, 1);
  const doOnset = options.quantizeOnset !== false;
  const doDuration = Boolean(options.quantizeDuration);
  const swingPct = clamp(Number.isFinite(options.swingPercent ?? 50) ? (options.swingPercent ?? 50) : 50, 50, 67);
  const swingOffset = grid > 0 && swingPct > 50 ? Math.round(grid * (swingPct / 50 - 1)) : 0;
  const humTicks = Math.max(0, Math.round(options.humanizeTimingTicks ?? 0));
  const humVel = clamp(options.humanizeVelocitySpread ?? 0, 0, 0.35);
  const rng = createSeededRandom(Math.trunc(options.seed ?? 1) >>> 0);
  const subset = options.selectedIndices && options.selectedIndices.size > 0 ? options.selectedIndices : null;

  let affectedCount = 0;
  let movedCount = 0;
  let sumDelta = 0;
  let maxDelta = 0;

  const transformed: Note[] = originalClip.notes.map((note, idx) => {
    const rTime = rng() * 2 - 1;
    const rVel = rng() * 2 - 1;
    if (subset && !subset.has(idx)) {
      return { ...note };
    }
    affectedCount++;

    let nextTick = note.tick;
    let nextDur = note.durationTicks;
    let nextVel = note.velocity;

    if (grid > 0 && doOnset) {
      const slot = Math.max(0, Math.round(note.tick / grid));
      const swungTarget = slot * grid + (slot % 2 === 1 ? swingOffset : 0);
      nextTick = Math.round(note.tick + (swungTarget - note.tick) * strength);
    }

    if (grid > 0 && doDuration) {
      const targetDur = Math.max(grid, Math.round(note.durationTicks / grid) * grid);
      nextDur = Math.max(1, Math.round(note.durationTicks + (targetDur - note.durationTicks) * strength));
    }

    if (humTicks > 0) {
      nextTick += Math.round(rTime * humTicks);
    }

    if (humVel > 0) {
      const baseNorm = clamp(note.velocity / 127, 1 / 127, 1);
      const nextNorm = clamp(baseNorm + rVel * humVel, MIN_HUMANIZE_VELOCITY_NORM, MAX_HUMANIZE_VELOCITY_NORM);
      nextVel = clampInt(nextNorm * 127, 1, 127);
    }

    nextTick = clampInt(nextTick, 0, len - 1);
    nextDur = clampInt(nextDur, 1, len - nextTick);

    const delta = Math.abs(nextTick - note.tick);
    if (delta > 0 || nextDur !== note.durationTicks || nextVel !== note.velocity) {
      movedCount++;
      sumDelta += delta;
      if (delta > maxDelta) maxDelta = delta;
    }

    return {
      ...note,
      tick: nextTick,
      durationTicks: nextDur,
      velocity: nextVel,
    };
  });

  const resolved = resolveSamePitchCollisions(transformed, len);
  return {
    clip: { ...originalClip, notes: resolved },
    stats: {
      affectedCount,
      movedCount,
      avgDeltaTicks: movedCount > 0 ? Math.round((sumDelta / movedCount) * 10) / 10 : 0,
      maxDeltaTicks: maxDelta,
    },
  };
}
