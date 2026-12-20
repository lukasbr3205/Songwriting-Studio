// Calibrates DOMHighResTimeStamp (performance.now / MIDIMessageEvent.timeStamp)
// into the Web Audio AudioContext.currentTime domain without relying on rAF paint callbacks.

export interface AudioClockSource {
  readonly currentTime: number;
  readonly sampleRate?: number;
  getOutputTimestamp?: () => { contextTime?: number; performanceTime?: number };
}

export interface ClockCalibration {
  audioTime: number;
  usedOutputTimestamp: boolean;
  sampleRate: number;
}

/**
 * Convert a DOMHighResTimeStamp (in ms, same time origin as `performance.now()`)
 * into `AudioContext.currentTime` (seconds).
 *
 * Uses `AudioContext.getOutputTimestamp()` when both `contextTime` and `performanceTime`
 * are positive finite numbers (hardware-calibrated DAC clock), falling back cleanly to
 * `ctx.currentTime + (eventPerfMs - nowPerfMs) / 1000`.
 */
export function perfMsToAudioTime(
  ctx: AudioClockSource,
  eventPerfMs: number,
  nowPerfMs: number = typeof performance !== "undefined" ? performance.now() : eventPerfMs,
): ClockCalibration {
  const sr = typeof ctx.sampleRate === "number" && ctx.sampleRate > 0 ? ctx.sampleRate : 48000;
  if (typeof ctx.getOutputTimestamp === "function") {
    try {
      const ts = ctx.getOutputTimestamp();
      if (
        ts &&
        typeof ts.contextTime === "number" &&
        typeof ts.performanceTime === "number" &&
        Number.isFinite(ts.contextTime) &&
        Number.isFinite(ts.performanceTime) &&
        ts.contextTime > 0 &&
        ts.performanceTime > 0
      ) {
        const deltaSec = (eventPerfMs - ts.performanceTime) / 1000;
        const audioTime = Math.max(0, ts.contextTime + deltaSec);
        return { audioTime, usedOutputTimestamp: true, sampleRate: sr };
      }
    } catch {
      // Fallback below if browser blocks or throws on getOutputTimestamp.
    }
  }
  const deltaSec = (eventPerfMs - nowPerfMs) / 1000;
  const audioTime = Math.max(0, ctx.currentTime + deltaSec);
  return { audioTime, usedOutputTimestamp: false, sampleRate: sr };
}
