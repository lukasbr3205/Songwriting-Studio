/** First-order 10 Hz high-pass with a zero at DC and unity gain at Nyquist. */
export function createDcBlocker(ctx: BaseAudioContext): AudioNode {
  const cutoff = 10;
  if (typeof ctx.createIIRFilter === "function") {
    const r = Math.exp(-2 * Math.PI * cutoff / ctx.sampleRate);
    const g = (1 + r) / 2;
    return ctx.createIIRFilter([g, -g], [1, -r]);
  }
  const fallback = ctx.createBiquadFilter();
  fallback.type = "highpass";
  fallback.frequency.value = cutoff;
  fallback.Q.value = 20 * Math.log10(Math.SQRT1_2);
  return fallback;
}

/** Keep the wet path unfiltered while the drive curve is the identity. */
export function wireDriveOutput(ctx: BaseAudioContext, shaper: WaveShaperNode, output: AudioNode) {
  let blocker: AudioNode | undefined;
  shaper.connect(output);
  return {
    setActive(active: boolean) {
      if (active === Boolean(blocker)) return;
      if (active) {
        blocker = createDcBlocker(ctx);
        shaper.disconnect(output);
        shaper.connect(blocker);
        blocker.connect(output);
      } else if (blocker) {
        shaper.disconnect(blocker);
        blocker.disconnect();
        blocker = undefined;
        shaper.connect(output);
      }
    },
    disconnect() {
      blocker?.disconnect();
      blocker = undefined;
    },
  };
}
