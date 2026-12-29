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

const ROOM_IR_SEED = 0x6d2b79f5;
const ROOM_IR_DURATION_SECONDS = 1.6;

function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rooms = new WeakMap<BaseAudioContext, AudioBuffer>();
export function impulse(ctx: BaseAudioContext) {
  const cached = rooms.get(ctx);
  if (cached) return cached;
  const rng = createSeededRandom(ROOM_IR_SEED);
  const buffer = ctx.createBuffer(2, Math.round(ctx.sampleRate * ROOM_IR_DURATION_SECONDS), ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buffer.getChannelData(ch);
    for (let i = 0; i < d.length; ++i) {
      const decay = 1 - i / d.length;
      d[i] = (rng() * 2 - 1) * decay * decay * decay;
    }
  }
  rooms.set(ctx, buffer);
  return buffer;
}
