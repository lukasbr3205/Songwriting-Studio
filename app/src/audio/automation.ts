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
  const first = pts[0];
  if (tick < first.tick) return first.value;

  // Find the last point with p.tick <= tick
  let leftIdx = 0;
  for (let i = 0; i < pts.length; i++) {
    if (pts[i].tick <= tick) leftIdx = i;
    else break;
  }
  const left = pts[leftIdx];
  if (left.tick === tick || leftIdx === pts.length - 1) return left.value;

  const right = pts[leftIdx + 1];
  if (left.curve === "hold" || right.tick <= left.tick) return left.value;

  const t = (tick - left.tick) / (right.tick - left.tick);
  return left.value + (right.value - left.value) * t;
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
  const tempoBreaks = tempo.changeTicks.filter((tk) => tk > windowStartTick && tk < windowEndTick);

  // Collect all event ticks strictly inside (windowStartTick, windowEndTick]
  // plus handle identical-tick jumps cleanly.
  const interestingIndices: number[] = [];
  for (let i = 0; i < pts.length; i++) {
    if (pts[i].tick > windowStartTick && pts[i].tick <= windowEndTick) {
      interestingIndices.push(i);
    }
  }

  // Helper to emit a ramp segment from prevTick -> nextTick respecting tempo breaks
  const emitSegment = (fromTick: number, toTick: number, isHold: boolean, targetValRaw: number) => {
    if (toTick <= fromTick) {
      out.push({ tick: toTick, time: tickToTime(toTick), value: mapValue(targetValRaw), mode: "set" });
      return;
    }
    if (isHold) {
      out.push({ tick: toTick, time: tickToTime(toTick), value: mapValue(targetValRaw), mode: "set" });
      return;
    }
    // Insert intermediate keyframes at tempo change ticks inside (fromTick, toTick)
    for (const bt of tempoBreaks) {
      if (bt > fromTick && bt < toTick) {
        const midRaw = evaluateAutomationAtTick(lane, bt, fallback);
        out.push({ tick: bt, time: tickToTime(bt), value: mapValue(midRaw), mode: "linear" });
      }
    }
    out.push({ tick: toTick, time: tickToTime(toTick), value: mapValue(targetValRaw), mode: "linear" });
  };

  // Find active segment at windowStartTick
  let cursorTick = windowStartTick;
  let prevIdx = -1;
  for (let i = 0; i < pts.length; i++) {
    if (pts[i].tick <= windowStartTick) prevIdx = i;
    else break;
  }

  for (let k = 0; k < interestingIndices.length; k++) {
    const idx = interestingIndices[k];
    const pt = pts[idx];
    const isSameTickAsPrev = k > 0 && pts[interestingIndices[k - 1]].tick === pt.tick;
    if (isSameTickAsPrev) {
      // Instant step jump at identical tick
      out.push({ tick: pt.tick, time: tickToTime(pt.tick), value: mapValue(pt.value), mode: "set" });
    } else {
      const prevPt = prevIdx >= 0 ? pts[prevIdx] : undefined;
      const isHold = !prevPt || prevPt.curve === "hold";
      emitSegment(cursorTick, pt.tick, isHold, pt.value);
    }
    cursorTick = pt.tick;
    prevIdx = idx;
  }

  // If windowEndTick falls in the middle of a linear ramp to a point AFTER windowEndTick,
  // schedule the interpolated ramp endpoint at windowEndTick so loop-wraps / partial windows are exact.
  const nextAfterWindow = pts.find((p) => p.tick > windowEndTick);
  if (nextAfterWindow && prevIdx >= 0 && pts[prevIdx].curve !== "hold" && cursorTick < windowEndTick) {
    const endRaw = evaluateAutomationAtTick(lane, windowEndTick, fallback);
    emitSegment(cursorTick, windowEndTick, false, endRaw);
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
