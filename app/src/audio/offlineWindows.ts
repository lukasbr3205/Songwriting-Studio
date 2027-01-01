// Keep one graph for the entire song. Only the creation of future source nodes
// is deferred. Effects, automation, ringing voices and the audio clock continue
// across each pause. Never splice together independent renders.
const WINDOW_SECONDS = 2;
const LEAD_SECONDS = 0.25;

export async function renderOfflineWindows(
  ctx: OfflineAudioContext,
  times: readonly number[],
  schedule: (index: number) => void,
  signal?: AbortSignal,
): Promise<AudioBuffer> {
  signal?.throwIfAborted();
  const rolling = times.length >= 512 && typeof ctx.suspend === "function" && typeof ctx.resume === "function";
  if (times.some((time, i) => !Number.isFinite(time) || time < 0 || (i > 0 && times[i - 1] > time))) {
    throw new Error("Offline event times must be finite, nonnegative and ordered.");
  }
  let next = 0;
  const fill = () => {
    const through = rolling ? ctx.currentTime + WINDOW_SECONDS + LEAD_SECONDS : Infinity;
    while (next < times.length && times[next] <= through) {
      signal?.throwIfAborted();
      schedule(next++);
    }
    signal?.throwIfAborted();
    // Leave room for render-quantum rounding, even after long silent spans.
    return next < times.length ? ctx.suspend(times[next] - LEAD_SECONDS) : undefined;
  };

  let pause = fill();
  const rendered = ctx.startRendering();
  try {
    while (pause) {
      // A failed render may never reach its outstanding suspend point.
      const finished = await Promise.race([pause, rendered]);
      if (finished) throw new Error("Offline rendering ended before all events were scheduled.");
      pause = fill();
      // Observe rejection immediately, including if resume itself fails.
      if (pause) void pause.catch(() => {});
      await ctx.resume();
    }
    const buffer = await rendered;
    signal?.throwIfAborted();
    return buffer;
  } catch (error) {
    // Offline contexts have no close(). Release a paused engine and let the
    // caller disconnect its graph. Preserve the original error if cleanup fails.
    void rendered.catch(() => {});
    try { await ctx.resume(); } catch { /* already finished or unavailable */ }
    throw error;
  }
}
