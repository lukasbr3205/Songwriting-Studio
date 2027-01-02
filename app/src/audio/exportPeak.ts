// Four equally spaced samples per original interval, including the original
// sample. This is a finite-bandwidth estimate for the final PCM export.
const radius = 16;
const phases = [0.25, 0.5, 0.75].map(phase => {
  const taps = Float64Array.from({ length: 2 * radius }, (_, k) => {
    const x = Math.PI * (k - radius + 1 - phase);
    return Math.sin(x) / x * (0.42 + 0.5 * Math.cos(x / radius) + 0.08 * Math.cos(2 * x / radius));
  });
  const sum = taps.reduce((a, b) => a + b, 0);
  return taps.map(x => x / sum);
});
const ceiling = 10 ** (-1 / 20);
const maxSum = Math.max(...phases.map(taps => taps.reduce((a, b) => a + Math.abs(b), 0)));

/** Attenuate the final render in place. Never boost, normalize channels
 * independently, add latency, or change duration. Returns reduction in dB. */
export async function protectExportPeak(channels: Float32Array[], signal?: AbortSignal): Promise<number> {
  let peak = 0;
  let nextYield = performance.now() + 24;
  for (const data of channels) {
    for (let start = -radius; start < data.length + radius; start += 8192) {
      signal?.throwIfAborted();
      if (performance.now() >= nextYield) {
        await new Promise<void>(resolve => setTimeout(resolve, 0));
        nextYield = performance.now() + 24;
      }
      const end = Math.min(data.length + radius, start + 8192);
      let local = 0;
      for (let i = Math.max(0, start - radius); i < Math.min(data.length, end + radius); i++) {
        if (!Number.isFinite(data[i])) throw Error("Invalid audio output. Check the effects chain.");
        local = Math.max(local, Math.abs(data[i]));
      }
      peak = Math.max(peak, local);
      // Even the worst possible sum cannot exceed the known peak or ceiling.
      if (local * maxSum <= Math.max(peak, ceiling)) continue;
      for (let i = start; i < end; i++) {
        const base = i - radius + 1;
        const lo = Math.max(0, -base), hi = Math.min(2 * radius, data.length - base);
        let a = 0, b = 0, c = 0;
        for (let k = lo; k < hi; k++) {
          const x = data[base + k];
          a += x * phases[0][k];
          b += x * phases[1][k];
          c += x * phases[2][k];
        }
        peak = Math.max(peak, Math.abs(a), Math.abs(b), Math.abs(c));
      }
    }
  }
  signal?.throwIfAborted();
  if (peak <= ceiling) return 0;
  // Reserve headroom for PCM16 rounding and its reconstruction.
  const gain = (ceiling - maxSum / 32767) / peak;
  for (const data of channels) {
    for (let i = 0; i < data.length; i++) data[i] *= gain;
  }
  return -20 * Math.log10(gain);
}
