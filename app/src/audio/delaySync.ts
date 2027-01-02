import type { DelayDivision } from "../storage/project.ts";
import type { TempoMap } from "./tempo.ts";
import { scheduleDeviceParam } from "./plugin/paramSchedule.ts";
import type { DeviceAutomationKeyframe } from "./plugin/types.ts";

export const delayBeats: Record<DelayDivision, number> = {
  "1/4": 1, "1/8": 0.5, "1/8d": 0.75, "1/16": 0.25, "1/4t": 2 / 3,
};
export interface SyncedDelay {
  param: AudioParam;
  division: DelayDivision;
}

/** Read the sample one musical subdivision behind the playhead. The lag is
 * piecewise linear in seconds. Its slope changes when either the current
 * position or the delayed position crosses a tempo marker. */
export function delayFrames(tempo: TempoMap, division: DelayDivision, start: number, end: number,
                            anchorTick: number, anchorTime: number): DeviceAutomationKeyframe[] {
  const span = delayBeats[division] * tempo.ppq;
  const offset = anchorTime - tempo.tickToSeconds(anchorTick);
  const breaks = new Set([start, end]);
  // Ignore changes earlier than a full echo behind the start of this
  // window. Index zero extends backwards for reads before the first note.
  const ticks = tempo.changeTicks;
  let lo = 1, hi = ticks.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (ticks[mid] <= start - span) lo = mid + 1;
    else hi = mid;
  }
  for (let i = lo; i < ticks.length; i++) {
    const tick = ticks[i];
    if (tick >= end) break;
    if (tick > start) breaks.add(tick);
    if (tick + span > start && tick + span < end) breaks.add(tick + span);
  }
  const frames: DeviceAutomationKeyframe[] = [];
  let lastTime = 0, lastLag = 0;
  for (const tick of [...breaks].sort((a, b) => a - b)) {
    const now = tempo.tickToSeconds(tick);
    const read = tick < span ? (tick - span) * 60 / (tempo.ppq * tempo.bpmAt(0)) : tempo.tickToSeconds(tick - span);
    const time = Math.max(0, offset + now);
    const lag = now - read;
    // Preserve the exact crossing of the DelayNode's two-second upper bound.
    if (frames.length && (lag - 2) * (lastLag - 2) < 0) {
      frames.push({ time: lastTime + (time - lastTime) * (2 - lastLag) / (lag - lastLag), value: 2, ramp: true });
    }
    frames.push({ time, value: Math.max(0.02, Math.min(2, lag)), ramp: frames.length > 0 });
    lastTime = time;
    lastLag = lag;
  }
  return frames;
}

export function delayWindow(tempo: TempoMap, start: number, end: number, anchorTick: number, anchorTime: number) {
  const cache = new Map<DelayDivision, DeviceAutomationKeyframe[]>();
  return ({ param, division }: SyncedDelay) => {
    let frames = cache.get(division);
    if (!frames) {
      frames = delayFrames(tempo, division, start, end, anchorTick, anchorTime);
      cache.set(division, frames);
    }
    scheduleDeviceParam(param, frames, frames[0].time, v => v);
  };
}
