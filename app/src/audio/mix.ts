import type { Effects } from "../storage/project.ts";

// Track inserts and sends are shared by all simultaneous voices on that track.
export class Channel {
  readonly input: GainNode;
  private analyser: AnalyserNode;
  private samples = new Float32Array(1024);

  constructor(master: GainNode, fx: Effects = {}) {
    const ctx = master.context;
    this.input = ctx.createGain();
    const meter = this.analyser = ctx.createAnalyser();
    meter.fftSize = this.samples.length;
    let last: AudioNode = this.input;
    for (const [type, frequency, value] of [["lowshelf", 200, fx.low], ["highshelf", 4000, fx.high]] as const) {
      if (!value) continue;
      const filter = ctx.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = frequency;
      filter.gain.value = value;
      last = last.connect(filter);
    }
    if (fx.compression) {
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -8 - 0.3 * fx.compression;
      comp.ratio.value = 1 + fx.compression / 12;
      comp.attack.value = 0.01;
      comp.release.value = 0.18;
      last = last.connect(comp);
    }
    if (fx.delay) {
      const delay = ctx.createDelay();
      delay.delayTime.value = 0.32;
      const send = ctx.createGain();
      send.gain.value = fx.delay / 125;
      const feedback = ctx.createGain();
      feedback.gain.value = 0.3;
      last.connect(send).connect(delay).connect(meter);
      delay.connect(feedback).connect(delay);
    }
    if (fx.reverb) {
      const room = ctx.createConvolver();
      room.buffer = impulse(ctx);
      const send = ctx.createGain();
      send.gain.value = fx.reverb / 100;
      last.connect(send).connect(room).connect(meter);
    }
    last.connect(meter).connect(master);
  }

  disconnect() { this.input.disconnect(); this.analyser.disconnect(); }
  peak() {
    this.analyser.getFloatTimeDomainData(this.samples);
    let peak = 0;
    for (const v of this.samples) peak = Math.max(peak, Math.abs(v));
    return peak;
  }
}

const rooms = new WeakMap<BaseAudioContext, AudioBuffer>();
function impulse(ctx: BaseAudioContext) {
  const cached = rooms.get(ctx);
  if (cached) return cached;
  const buffer = ctx.createBuffer(2, Math.round(ctx.sampleRate * 1.6), ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buffer.getChannelData(ch);
    for (let i = 0; i < d.length; ++i) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
  }
  rooms.set(ctx, buffer);
  return buffer;
}
