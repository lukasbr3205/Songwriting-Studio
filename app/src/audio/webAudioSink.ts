// Browser sound output for the transport: small built-in synths and drum sounds, no samples or paid services.
import type { Sink, TransportEvent } from "./transport.ts";

import { pluckSource } from "./pluck.ts";
import { Channel } from "./mix.ts";
export const samples = new Map<string, AudioBuffer>();
type AudioEv = Extract<TransportEvent, { kind: "audio" }>;
type NoteEv = Extract<TransportEvent, { kind: "note" }>;
interface Voice { stop(at?: number): void; end: number }

const dbToGain = (db: number) => Math.pow(10, db / 20);
const midiToHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

export class WebAudioSink implements Sink {
  readonly ctx: AudioContext | OfflineAudioContext;
  private channels = new Map<string,Channel>();
  private master: GainNode;
  private voices = new Set<Voice>();
  private noise?: AudioBuffer;

  constructor(ctx: AudioContext | OfflineAudioContext, masterGain = 0.8) {
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = masterGain;
    const comp = ctx.createDynamicsCompressor();
    this.master.connect(comp).connect(ctx.destination);
  }

  now(): number { return this.ctx.currentTime; }
  resume(): Promise<void> { return this.ctx.state === "running" ? Promise.resolve() : this.ctx.resume(); }

  schedule(ev: TransportEvent, when: number, durationSeconds: number): unknown {
    const t = Math.max(when, this.ctx.currentTime);
    const voice = ev.kind === "audio" ? this.sample(ev, t, durationSeconds, t - when) : ev.kind === "click" ? this.click(ev.accent, t) : ev.drum ? this.drum(ev, t) : this.tone(ev, t, durationSeconds);
    if (voice.end > t) this.voices.add(voice);
    return voice;
  }

  cancel(handle: unknown): void { const v = handle as Voice; v.stop(); this.voices.delete(v); }

  silence(): void {
    const t = this.ctx.currentTime;
    for (const v of this.voices) v.stop(t);
    this.voices.clear();
    for (const channel of this.channels.values()) channel.disconnect();
    this.channels.clear();
  }

  resetTracks() { this.silence(); }
  level(id: string) { return this.channels.get(id)?.peak() ?? 0; }

  private bus(ev: NoteEv | AudioEv): GainNode {
    let channel = this.channels.get(ev.trackId);
    if (!channel) {
      channel = new Channel(this.master, ev.fx);
      this.channels.set(ev.trackId, channel);
    }
    return channel.input;
  }

  private sample(ev: AudioEv, at: number, dur: number, late: number): Voice {
    const buffer = samples.get(ev.audioId);
    const offset = ev.offsetSeconds + late;
    if (!buffer || offset >= buffer.duration || dur <= late) return { stop() {}, end: at };
    const length = Math.min(buffer.duration - offset, dur - late);
    const gain = dbToGain(ev.gainDb);
    const { input, nodes } = this.out(ev.pan, 0, at, this.bus(ev));
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(input);
    const fade = Math.min(length / 2, 0.003);
    input.gain.linearRampToValueAtTime(gain, at + fade);
    input.gain.setValueAtTime(gain, at + length - fade);
    input.gain.linearRampToValueAtTime(0, at + length);
    src.start(at, offset, length);
    return this.make([src], nodes, input, at + length);
  }

  private out(pan: number, gain: number, at: number, bus = this.master): { input: GainNode; nodes: AudioNode[] } {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, at);
    const nodes: AudioNode[] = [g];
    if (typeof this.ctx.createStereoPanner === "function") {
      const p = this.ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      g.connect(p).connect(bus);
      nodes.push(p);
    } else g.connect(bus);
    return { input: g, nodes };
  }

  private make(sources: AudioScheduledSourceNode[], nodes: AudioNode[], gain: GainNode, end: number): Voice {
    const ctx = this.ctx;
    const voice: Voice = {
      end,
      stop: (at?: number) => {
        const t = at ?? ctx.currentTime;
        try {
          gain.gain.cancelScheduledValues(t);
          gain.gain.setTargetAtTime(0, t, 0.01);
          for (const s of sources) s.stop(t + 0.08);
        } catch { /* already stopped */ }
      },
    };
    sources[0].onended = () => { for (const n of nodes) n.disconnect(); this.voices.delete(voice); };
    return voice;
  }

  private tone(ev: NoteEv, at: number, dur: number): Voice {
    const ctx = this.ctx;
    const vel = (ev.velocity / 127) * dbToGain(ev.gainDb);
    if (ev.instrument === "guitar") {
      const src = pluckSource(ctx, ev.pitch);
      const { input, nodes } = this.out(ev.pan, vel * 0.49, at, this.bus(ev));
      const color = ctx.createBiquadFilter();
      color.type = "lowpass";
      color.frequency.value = Math.min(ctx.sampleRate / 2, Math.max(
        midiToHz(ev.pitch) * 1.5, 1050 + 6800 * (ev.velocity / 127) ** 2,
      ));
      src.connect(color).connect(input);
      nodes.push(color);
      const end = at + dur + 0.045;
      input.gain.setValueAtTime(vel * 0.49, at + dur);
      input.gain.linearRampToValueAtTime(0, end);
      src.start(at);
      src.stop(end);
      return this.make([src], nodes, input, end);
    }
    const pad = ev.instrument === "pad";
    const bass = ev.instrument === "bass";
    const peak = vel * (pad ? 0.16 : bass ? 0.5 : 0.3);
    const { input, nodes } = this.out(ev.pan, 0.0001, at, this.bus(ev));
    const attack = Math.min(dur / 2, pad ? 0.08 : 0.005);
    const release = pad ? 0.25 : bass ? 0.08 : 0.2;
    const end = at + Math.max(dur, 0.05);
    input.gain.setValueAtTime(0.0001, at);
    input.gain.linearRampToValueAtTime(peak, at + attack);
    if (!pad) input.gain.exponentialRampToValueAtTime(peak * (bass ? 0.7 : 0.35), at + Math.min(0.6, dur));
    input.gain.setValueAtTime(peak * (pad ? 1 : bass ? 0.7 : 0.35), end);
    input.gain.exponentialRampToValueAtTime(0.0001, end + release);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = pad ? 1800 : bass ? 600 : 4200;
    filter.connect(input);
    nodes.push(filter);

    const types: OscillatorType[] = pad ? ["sawtooth", "sawtooth"] : bass ? ["sine", "triangle"] : ["triangle", "sine"];
    const detune = pad ? [-7, 7] : [0, 1200];
    const sources = types.map((type, i) => {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = midiToHz(ev.pitch);
      o.detune.value = detune[i];
      const og = ctx.createGain();
      og.gain.value = i === 0 ? 1 : 0.25;
      o.connect(og).connect(filter);
      nodes.push(og);
      o.start(at);
      o.stop(end + release + 0.05);
      return o;
    });
    return this.make(sources, nodes, input, end + release);
  }

  private noiseBuffer(): AudioBuffer {
    if (!this.noise) {
      const len = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noise = buf;
    }
    return this.noise;
  }

  /** General-MIDI style drum map: 35/36 kick, 37-40 snare/rim/clap, 42/44/46 hats, 49/57 crash, 41-50 toms. */
  private drum(ev: NoteEv, at: number): Voice {
    const ctx = this.ctx;
    const vel = (ev.velocity / 127) * dbToGain(ev.gainDb);
    const { input, nodes } = this.out(ev.pan, vel * 0.6, at, this.bus(ev));
    const p = ev.pitch;
    const sources: AudioScheduledSourceNode[] = [];
    let end = at + 0.2;
    if (p === 35 || p === 36) {
      const o = ctx.createOscillator();
      o.frequency.setValueAtTime(150, at);
      o.frequency.exponentialRampToValueAtTime(45, at + 0.12);
      input.gain.setValueAtTime(vel * 0.9, at);
      input.gain.exponentialRampToValueAtTime(0.0001, at + 0.28);
      o.connect(input); o.start(at); o.stop(at + 0.3);
      sources.push(o); end = at + 0.3;
    } else if (p >= 41 && p <= 50 && p !== 42 && p !== 44 && p !== 46 && p !== 49) {
      const o = ctx.createOscillator();
      o.frequency.setValueAtTime(midiToHz(p + 12), at);
      o.frequency.exponentialRampToValueAtTime(midiToHz(p), at + 0.15);
      input.gain.setValueAtTime(vel * 0.6, at);
      input.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);
      o.connect(input); o.start(at); o.stop(at + 0.32);
      sources.push(o); end = at + 0.32;
    } else {
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer();
      const f = ctx.createBiquadFilter();
      const hat = p === 42 || p === 44 || p === 46 || p === 49 || p === 51 || p === 57;
      f.type = hat ? "highpass" : "bandpass";
      f.frequency.value = hat ? 7000 : 1800;
      const len = p === 46 ? 0.25 : p === 49 || p === 57 ? 0.8 : hat ? 0.05 : 0.18;
      input.gain.setValueAtTime(vel * (hat ? 0.35 : 0.7), at);
      input.gain.exponentialRampToValueAtTime(0.0001, at + len);
      n.connect(f).connect(input); n.start(at); n.stop(at + len + 0.02);
      nodes.push(f); sources.push(n); end = at + len + 0.02;
    }
    return this.make(sources, nodes, input, end);
  }

  private click(accent: boolean, at: number): Voice {
    const ctx = this.ctx;
    const { input, nodes } = this.out(0, 0.0001, at);
    input.gain.setValueAtTime(accent ? 0.5 : 0.3, at);
    input.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);
    const o = ctx.createOscillator();
    o.type = "square";
    o.frequency.value = accent ? 1500 : 1000;
    o.connect(input); o.start(at); o.stop(at + 0.06);
    return this.make([o], nodes, input, at + 0.06);
  }
}
