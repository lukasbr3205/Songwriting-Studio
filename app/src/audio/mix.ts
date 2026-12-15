import type { Effects } from "../storage/project.ts";
import { buildPluginChain, type PluginChainHandle } from "./plugins.ts";

// Track inserts and sends are shared by all simultaneous voices on that track.
export class Channel {
  readonly input: GainNode;
  private analyser: AnalyserNode;
  private samples = new Float32Array(1024);
  private chain: PluginChainHandle;

  constructor(master: GainNode, fx: Effects = {}) {
    const ctx = master.context;
    this.input = ctx.createGain();
    const meter = this.analyser = ctx.createAnalyser();
    meter.fftSize = this.samples.length;
    this.chain = buildPluginChain(ctx, this.input, meter, fx, impulse);
    meter.connect(master);
  }

  disconnect() {
    this.chain.disconnect();
    this.input.disconnect();
    this.analyser.disconnect();
  }

  peak() {
    this.analyser.getFloatTimeDomainData(this.samples);
    let peak = 0;
    for (let i = 0; i < this.samples.length; i++) {
      const a = Math.abs(this.samples[i]);
      if (a > peak) peak = a;
    }
    return peak;
  }
}

const rooms = new WeakMap<BaseAudioContext, AudioBuffer>();
export function impulse(ctx: BaseAudioContext) {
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
