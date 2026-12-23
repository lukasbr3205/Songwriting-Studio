import type { DeviceAutomationKeyframe } from "./types.ts";

/** Preserve the ramp ending at this window boundary when scheduling the next one. */
export function scheduleDeviceParam(
  param: AudioParam,
  frames: readonly DeviceAutomationKeyframe[],
  start: number,
  map: (value: number) => number,
  decibels = false,
): void {
  if (typeof param.cancelAndHoldAtTime === "function") param.cancelAndHoldAtTime(start);
  else param.cancelScheduledValues?.(start + 1e-7);
  for (const [index, frame] of frames.entries()) {
    const value = map(frame.value);
    const t = Math.max(0, frame.time);
    if (index === 0 || !frame.ramp) param.setValueAtTime(value, t);
    // Interpolating linearly in dB means exponentially in amplitude.
    else if (decibels && typeof param.exponentialRampToValueAtTime === "function") {
      param.exponentialRampToValueAtTime(value, t);
    } else param.linearRampToValueAtTime(value, t);
  }
}
