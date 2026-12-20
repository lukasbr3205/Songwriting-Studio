// Release graphs on the audio clock. A suspended context must retain its notes,
// and an offline render can complete well before its wall-clock duration.
export function createCancelFn(
  ctx: BaseAudioContext,
  sources: AudioScheduledSourceNode[],
  nodes: AudioNode[],
  envGain: GainNode,
  startAt: number,
  onEnded?: () => void,
): (when?: number) => void {
  let stopTime = Infinity;
  let finished = false;

  const disconnectAll = () => {
    if (finished) return;
    finished = true;
    onEnded?.();
    for (const node of nodes) {
      try {
        node.disconnect();
      } catch {
        /* already disconnected */
      }
    }
  };

  let remaining = sources.length;
  for (const source of sources) {
    source.onended = () => {
      if (--remaining === 0) disconnectAll();
    };
  }

  return (when = ctx.currentTime) => {
    const clock = Number.isFinite(ctx.currentTime) ? Math.max(0, ctx.currentTime) : 0;
    const t = Number.isFinite(when) ? Math.max(clock, when) : clock;
    // A future retrigger must not prevent an earlier stop or seek.
    if (finished || t >= stopTime) return;
    stopTime = t;
    const param = envGain.gain;

    try {
      if (t < startAt) {
        param.cancelScheduledValues(t);
        param.setValueAtTime(0, t);
        for (const src of sources) {
          try {
            src.stop(startAt);
          } catch {
            /* already stopped */
          }
        }
      } else {
        if (typeof param.cancelAndHoldAtTime === "function") {
          param.cancelAndHoldAtTime(t);
        } else {
          param.cancelScheduledValues(t);
          param.setValueAtTime(Math.max(0, param.value), t);
        }
        param.setTargetAtTime(0, t, 0.012);
        for (const src of sources) {
          try {
            src.stop(t + 0.08);
          } catch {
            /* already stopped */
          }
        }
      }
    } catch {
      disconnectAll();
    }
  };
}
