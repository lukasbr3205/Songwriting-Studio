/**
 * Tick-based AudioParam automation engine for Pocket Rehearsal (Step 06).
 *
 * Semantics:
 * - Points are stored in validated project ticks (ascending order).
 * - Before the first point: holds the first point's value (or track fallback if lane is empty/bypassed).
 * - At identical ticks: the LAST point in array order at that tick takes effect for tick >= point.tick
 *   (enabling instant vertical step jumps by placing two points at the same tick).
 * - Between points A and B:
 *   - curve === "hold": holds A.value until B.tick, then jumps to B.value.
 *   - curve === "linear" (default): linearly interpolates in tick space from A.value to B.value.
 * - After the last point: holds the last point's value.
 * - Tempo changes inside a linear ramp are handled by subdividing across tempo change ticks so
 *   wall-clock AudioParam linear ramps track musical tick interpolation accurately.
 */
import type { AutomationLane, AutomationParam, AutomationPoint, Track } from "../storage/project.ts";
import {
  AUTOMATION_PARAM_RANGES,
  isBuiltinAutomationParam,
  parsePluginAutomationParam,
} from "../storage/project.ts";
import { defaultPluginRegistry } from "./plugin/index.ts";
import type { TempoMap } from "./tempo.ts";

export function clampAutomationValue(
  param: AutomationParam,
  value: number,
  track?: Track,
): number {
  let min = -1e6;
  let max = 1e6;
  if (isBuiltinAutomationParam(param)) {
    [min, max] = AUTOMATION_PARAM_RANGES[param];
  } else {
    const parsed = parsePluginAutomationParam(param);
    if (parsed && track?.plugins?.length) {
      const inst = track.plugins.find((pl) => pl.instanceId === parsed.instanceId);
      const def = inst ? defaultPluginRegistry.get(inst.typeId) : undefined;
      const desc = def?.parameters.find((p) => p.id === parsed.paramId);
      if (desc && desc.type === "number") {
        if (typeof desc.min === "number") min = desc.min;
        if (typeof desc.max === "number") max = desc.max;
      }
    }
  }
  if (!Number.isFinite(value)) return Math.max(min, Math.min(max, 0));
  return Math.max(min, Math.min(max, value));
}

export function getTrackAutomationLane(track: Track, param: AutomationParam): AutomationLane | undefined {
  return track.automation?.find((l) => l.param === param);
}

/** Skip all entries at the boundary, including repeated automation ticks. */
function firstAfter(entries: readonly (AutomationPoint | number)[], tick: number): number {
  let lo = 0;
  let hi = entries.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    const entry = entries[mid];
    if ((typeof entry === "number" ? entry : entry.tick) <= tick) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

function interpolate(left: AutomationPoint, right: AutomationPoint, tick: number): number {
  const t = (tick - left.tick) / (right.tick - left.tick);
  return left.value + (right.value - left.value) * t;
}

/**
 * Evaluates an automation lane at an exact musical tick.
 * Returns `fallback` when the lane is absent, bypassed (`enabled === false`), or has no points.
 */
export function evaluateAutomationAtTick(
  lane: AutomationLane | undefined,
  tick: number,
  fallback: number,
): number {
  if (!lane || lane.enabled === false || lane.points.length === 0) return fallback;
  const pts = lane.points;
  const leftIdx = firstAfter(pts, tick) - 1;
  if (leftIdx < 0) return pts[0].value;
  const left = pts[leftIdx];
  if (left.tick === tick || leftIdx === pts.length - 1) return left.value;

  const right = pts[leftIdx + 1];
  if (left.curve === "hold" || right.tick <= left.tick) return left.value;

  return interpolate(left, right, tick);
}

/**
 * Pure helper: computes the exact list of (audioTime, mappedValue, mode) keyframes
 * for scheduling an AudioParam over `[windowStartTick, windowEndTick]`.
 *
 * `anchorTick` corresponds to `anchorTime` on the AudioContext clock, so:
 *   `timeForTick(tk) = anchorTime + (tempo.tickToSeconds(tk) - tempo.tickToSeconds(anchorTick))`
 */
export interface ScheduledAutomationKeyframe {
  tick: number;
  time: number;
  value: number;
  mode: "set" | "linear";
}

export function buildAutomationKeyframes(
  lane: AutomationLane | undefined,
  fallback: number,
  tempo: TempoMap,
  windowStartTick: number,
  windowEndTick: number,
  anchorTick: number,
  anchorTime: number,
  mapValue: (v: number) => number = (v) => v,
): ScheduledAutomationKeyframe[] {
  const anchorSec = tempo.tickToSeconds(anchorTick);
  const tickToTime = (tk: number) => Math.max(0, anchorTime + (tempo.tickToSeconds(tk) - anchorSec));
  const startVal = mapValue(evaluateAutomationAtTick(lane, windowStartTick, fallback));
  const startTime = tickToTime(windowStartTick);

  const out: ScheduledAutomationKeyframe[] = [
    { tick: windowStartTick, time: startTime, value: startVal, mode: "set" },
  ];
  if (!lane || lane.enabled === false || lane.points.length === 0 || windowEndTick <= windowStartTick) {
    return out;
  }

  const pts = lane.points;
  const changes = tempo.changeTicks;
  let change = firstAfter(changes, windowStartTick);
  const emit = (tick: number, raw: number, mode: "set" | "linear") => {
    out.push({ tick, time: tickToTime(tick), value: mapValue(raw), mode });
  };

  // Merge the two sorted sequences. Read one point beyond the window to
  // finish a partial ramp, but never emit a future hold or a duplicate endpoint.
  for (let i = firstAfter(pts, windowStartTick); i < pts.length; i++) {
    const left = pts[i - 1];
    const right = pts[i];
    const end = Math.min(right.tick, windowEndTick);
    if (!left || left.curve === "hold" || right.tick === left.tick) {
      if (right.tick <= windowEndTick) emit(right.tick, right.value, "set");
    } else if (left.tick < end) {
      while (change < changes.length && changes[change] <= left.tick) change++;
      while (change < changes.length && changes[change] < end) {
        const tick = changes[change++];
        emit(tick, interpolate(left, right, tick), "linear");
      }
      emit(end, end === right.tick ? right.value : interpolate(left, right, end), "linear");
    }
    if (right.tick > windowEndTick) break;
  }

  return out;
}

/**
 * Applies automation keyframes to a live or offline Web Audio `AudioParam`.
 * Cancels stale scheduled ramps from `startTime` onward before applying new keyframes.
 */
export function scheduleAutomationOnParam(
  param: AudioParam,
  lane: AutomationLane | undefined,
  fallback: number,
  tempo: TempoMap,
  windowStartTick: number,
  windowEndTick: number,
  anchorTick: number,
  anchorTime: number,
  mapValue: (v: number) => number = (v) => v,
): ScheduledAutomationKeyframe[] {
  const frames = buildAutomationKeyframes(
    lane,
    fallback,
    tempo,
    windowStartTick,
    windowEndTick,
    anchorTick,
    anchorTime,
    mapValue,
  );
  if (frames.length === 0) return frames;
  const t0 = frames[0].time;
  if (typeof param.cancelScheduledValues === "function") {
    param.cancelScheduledValues(t0);
  }
  for (const f of frames) {
    if (f.mode === "set") {
      param.setValueAtTime(f.value, f.time);
    } else {
      param.linearRampToValueAtTime(f.value, f.time);
    }
  }
  return frames;
}

/** Mutates (immutably returns new array) a lane by adding/updating a point at `tick`. */
export function upsertAutomationPoint(
  points: AutomationPoint[],
  point: AutomationPoint,
  replaceSameTick = false,
): AutomationPoint[] {
  const next = replaceSameTick
    ? points.filter((p) => p.tick !== point.tick)
    : [...points];
  next.push(point);
  next.sort((a, b) => a.tick - b.tick);
  return next;
}

/** Tempo-synced delay time helper (seconds), clamped to legal Web Audio delay bounds [0.02, 2.0]. */
export function syncedDelaySeconds(bpm: number, division: "1/4" | "1/8" | "1/8d" | "1/16" | "1/4t"): number {
  const safeBpm = Math.max(20, Math.min(400, Number.isFinite(bpm) ? bpm : 120));
  const quarter = 60 / safeBpm;
  const mult: Record<typeof division, number> = {
    "1/4": 1,
    "1/8": 0.5,
    "1/8d": 0.75,
    "1/16": 0.25,
    "1/4t": 2 / 3,
  };
  return Math.max(0.02, Math.min(2.0, quarter * (mult[division] ?? 0.5)));
}
