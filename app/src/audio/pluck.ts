// A small bank of synthesized steel strings. Cache lazily per semitone (bounded LRU)
// and share buffers across both live and offline contexts.
export const pluckRate = 32000;
const MAX_BANK_ENTRIES = 64;
const bank = new Map<number, AudioBuffer>();

/** Fill a mono buffer with a freely ringing string. Note-off is handled by the sink. */
export function renderPluck(data: Float32Array, pitch: number) {
  const safePitch = Number.isFinite(pitch) ? Math.max(0, Math.min(127, pitch)) : 60;
  const fundamental = 440 * 2 ** ((safePitch - 69) / 12);
  data.fill(0);

  // A pluck near the bridge suppresses particular harmonics. Stiffness
  // stretches the upper partials slightly, and they lose energy first.
  for (let n = 1; n <= 22; n++) {
    const hz = fundamental * n * Math.sqrt(1 + 0.00008 * (n * n - 1));
    if (hz >= pluckRate * 0.46) break;
    const omega = (2 * Math.PI * hz) / pluckRate;
    const strength = Math.sin(0.19 * Math.PI * n) / n ** 1.45;
    const damping = 1.6 + hz / 440 + 0.11 * n * n;
    // A damped sinusoid needs just two samples of history per partial.
    const r = Math.exp(-damping / pluckRate);
    const a = 2 * r * Math.cos(omega);
    const b = r * r;
    const frames = Math.min(data.length, Math.ceil((10 * pluckRate) / damping));
    let prev = 0,
      now = strength * Math.sin(omega);
    for (let i = 1; i < frames; i++) {
      data[i] += now;
      const next = a * now - b * prev;
      prev = now;
      now = next;
    }
  }

  // A short contact sound excites the body. Seed it so mixdown and playback
  // have identical attacks and do not depend on Math.random.
  let seed = Math.round(safePitch) + 1;
  for (let i = 0; i < Math.min(0.08 * pluckRate, data.length); i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const t = i / pluckRate;
    const noise = (seed / 2147483648 - 1) * 0.16 * Math.exp(-270 * t);
    const body = 0.18 * Math.sin(2 * Math.PI * 103 * t) * Math.exp(-60 * t);
    data[i] = (data[i] + noise + body) * Math.min(1, t * 800);
  }

  // Peak-normalize safely below 0 dBFS across all 128 MIDI pitches.
  let maxAbs = 0;
  for (let i = 0; i < data.length; i++) {
    const a = Math.abs(data[i]);
    if (a > maxAbs) maxAbs = a;
  }
  const scale = maxAbs > 0.0001 ? Math.min(0.68, 0.85 / maxAbs) : 0.68;
  for (let i = 0; i < data.length; i++) data[i] *= scale;

  // Apply a 20 ms cosine fade-out at buffer EOF so sustained low notes never click.
  const fadeFrames = Math.min(data.length, Math.round(0.02 * pluckRate));
  for (let i = 0; i < fadeFrames; i++) {
    const idx = data.length - fadeFrames + i;
    data[idx] *= 0.5 * (1 + Math.cos((Math.PI * i) / fadeFrames));
  }
}

export function pluckSource(ctx: BaseAudioContext, pitch: number) {
  const safePitch = Number.isFinite(pitch) ? Math.max(0, Math.min(127, pitch)) : 60;
  const key = Math.round(safePitch);
  let buffer = bank.get(key);
  if (buffer) {
    // Refresh LRU order.
    bank.delete(key);
    bank.set(key, buffer);
  } else {
    if (bank.size >= MAX_BANK_ENTRIES) {
      const oldest = bank.keys().next().value;
      if (oldest !== undefined) bank.delete(oldest);
    }
    buffer =
      typeof AudioBuffer === "function"
        ? new AudioBuffer({
            numberOfChannels: 1,
            length: pluckRate * 4,
            sampleRate: pluckRate,
          })
        : ctx.createBuffer(1, pluckRate * 4, pluckRate);
    renderPluck(buffer.getChannelData(0), key);
    bank.set(key, buffer);
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.playbackRate.value = 2 ** ((safePitch - key) / 12);
  return src;
}
