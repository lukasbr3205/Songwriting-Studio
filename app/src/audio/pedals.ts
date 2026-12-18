// Serial pedal stages used by the channel strip, including live monitoring and
// offline renders. The host owns every node, input tap and oscillator so it can
// tear the graph down synchronously, even if playback stops mid-note.
import type { Effects } from "../storage/project.ts";

interface PedalGraph {
  ctx: BaseAudioContext;
  track: <T extends AudioNode>(node: T) => T;
  connect: (from: AudioNode, to: AudioNode) => AudioNode;
  oscillators: OscillatorNode[];
}

function amount(value?: number) {
  return value && Number.isFinite(value) ? Math.min(1, Math.max(0, value / 100)) : 0;
}

function transfer(fn: (x: number) => number, size = 2049): Float32Array<ArrayBuffer> {
  // Odd sizes give zero its own sample, including on the rectifier.
  const curve = new Float32Array(size);
  for (let i = 0; i < size; i++) curve[i] = fn(2 * i / (size - 1) - 1);
  return curve;
}

const rectify = transfer(Math.abs, 3);
const gateKnee = transfer((x) => {
  const t = Math.min(1, Math.max(0, 2 * x - 0.5));
  return t * t * (3 - 2 * t);
}, 129);
const wahSweep = transfer(x => Math.tanh(9 * Math.max(0, x)));
const boostKnee = transfer(x => {
  const m = Math.abs(x);
  return m <= 0.7 ? x : Math.sign(x) * (0.7 + 0.25 * Math.tanh((m - 0.7) / 0.25));
});

// Rectify before summing channels so out-of-phase stereo cannot close the gate.
// A critically damped detector follows the pick envelope, not individual cycles.
function smooth(g: PedalGraph, source: AudioNode, hz: number) {
  const filter = g.track(g.ctx.createBiquadFilter());
  filter.type = "lowpass";
  filter.Q.value = -6;
  filter.frequency.value = hz;
  g.connect(source, filter);
  return filter;
}

export function inputPedals(g: PedalGraph, input: AudioNode, fx: Effects): AudioNode {
  const gate = amount(fx.gate);
  const wah = amount(fx.wah);
  if (!gate && !wah) return input;
  const rectifier = g.track(g.ctx.createWaveShaper());
  rectifier.curve = rectify;
  g.connect(input, rectifier);
  const mono = g.track(g.ctx.createGain());
  mono.channelCount = 1;
  mono.channelCountMode = "explicit";
  rectifier.connect(mono);

  let last = input;
  if (gate) {
    // The knee spans 0.5–1.5x the user threshold. Scale the sidechain first
    // to keep sub-millivolt inputs well resolved without a huge lookup table.
    const threshold = 10 ** ((-66 + 36 * gate) / 20);
    const sensitivity = g.track(g.ctx.createGain());
    sensitivity.gain.value = 0.5 / threshold;
    smooth(g, mono, 32).connect(sensitivity);
    const open = g.track(g.ctx.createWaveShaper());
    open.curve = gateKnee;
    sensitivity.connect(open);
    const vca = g.track(g.ctx.createGain());
    vca.gain.value = 0;
    smooth(g, open, 58).connect(vca.gain);
    last = g.connect(last, vca);
  }

  if (wah) {
    const sweep = g.track(g.ctx.createWaveShaper());
    sweep.curve = wahSweep;
    smooth(g, mono, 7).connect(sweep);
    const range = g.track(g.ctx.createGain());
    range.gain.value = Math.min(2250, g.ctx.sampleRate * 0.44 - 350);
    sweep.connect(range);
    const peak = g.track(g.ctx.createBiquadFilter());
    peak.type = "peaking";
    peak.frequency.value = 350;
    peak.Q.value = 2.8;
    peak.gain.value = 13 * wah;
    range.connect(peak.frequency);
    const trim = g.track(g.ctx.createGain());
    trim.gain.value = 10 ** (-4 * wah / 20);
    g.connect(last, peak);
    last = g.connect(peak, trim);
  }
  return last;
}

export function drivePedals(g: PedalGraph, input: AudioNode, fx: Effects): AudioNode {
  let last = input;
  const boost = amount(fx.boost);
  if (boost) {
    const level = g.track(g.ctx.createGain());
    level.gain.value = 10 ** (9 * boost / 20);
    const headroom = g.track(g.ctx.createWaveShaper());
    headroom.curve = boostKnee;
    g.connect(last, level);
    last = g.connect(level, headroom);
  }
  const fuzz = amount(fx.fuzz);
  if (fuzz) {
    const mode = fx.fuzzModel ?? "silicon";
    if (mode === "germanium") {
      // Warm asymmetric germanium transistor fuzz with woody low-mid body
      const body = g.track(g.ctx.createBiquadFilter());
      body.type = "peaking";
      body.frequency.value = 320;
      body.Q.value = 0.9;
      body.gain.value = 3.0 * fuzz;
      last = g.connect(last, body);

      const clip = g.track(g.ctx.createWaveShaper());
      const preGain = 1 + 48 * fuzz ** 1.5;
      const bias = 0.14 * fuzz;
      const dc = Math.tanh(preGain * bias);
      const trim = 1 / (1 + 3.8 * fuzz);
      clip.curve = transfer(x => trim * (Math.tanh(preGain * (x + bias)) - dc));
      clip.oversample = "2x";
      g.connect(last, clip);

      const tone = g.track(g.ctx.createBiquadFilter());
      tone.type = "lowpass";
      tone.frequency.value = Math.min(g.ctx.sampleRate * 0.45, 5200 - fuzz * 2400);
      tone.Q.value = -2;
      last = g.connect(clip, tone);
    } else if (mode === "muff") {
      // Cascaded Big Muff style sustaining fuzz with iconic 900 Hz mid-scoop
      const clip1 = g.track(g.ctx.createWaveShaper());
      const pre1 = 1 + 55 * fuzz ** 1.4;
      clip1.curve = transfer(x => Math.tanh(pre1 * x));
      clip1.oversample = "2x";
      g.connect(last, clip1);

      const scoop = g.track(g.ctx.createBiquadFilter());
      scoop.type = "peaking";
      scoop.frequency.value = 900;
      scoop.Q.value = 1.1;
      scoop.gain.value = -5.5 * fuzz;
      g.connect(clip1, scoop);

      const clip2 = g.track(g.ctx.createWaveShaper());
      const trim = 1 / (1 + 4.8 * fuzz);
      clip2.curve = transfer(x => trim * Math.tanh(4.5 * x));
      clip2.oversample = "2x";
      g.connect(scoop, clip2);

      const tone = g.track(g.ctx.createBiquadFilter());
      tone.type = "lowpass";
      tone.frequency.value = Math.min(g.ctx.sampleRate * 0.45, 5600 - fuzz * 1800);
      tone.Q.value = -2;
      last = g.connect(clip2, tone);
    } else if (mode === "octave") {
      // Full-wave rectified upper-octave fuzz (Octavia / Super-Fuzz character)
      const hpf = g.track(g.ctx.createBiquadFilter());
      hpf.type = "highpass";
      hpf.frequency.value = 160;
      last = g.connect(last, hpf);

      const clip = g.track(g.ctx.createWaveShaper());
      const preGain = 1 + 60 * fuzz ** 1.5;
      const trim = 1 / (1 + 4.4 * fuzz);
      clip.curve = transfer(x => {
        const sat = Math.tanh(preGain * x);
        const oct = Math.tanh(preGain * (Math.abs(x) - 0.18));
        return trim * (0.62 * sat + 0.38 * oct);
      });
      clip.oversample = "2x";
      g.connect(last, clip);

      const dcBlock = g.track(g.ctx.createBiquadFilter());
      dcBlock.type = "highpass";
      dcBlock.frequency.value = 90;
      g.connect(clip, dcBlock);

      const tone = g.track(g.ctx.createBiquadFilter());
      tone.type = "lowpass";
      tone.frequency.value = Math.min(g.ctx.sampleRate * 0.45, 6800 - fuzz * 2200);
      tone.Q.value = -2;
      last = g.connect(dcBlock, tone);
    } else {
      const clip = g.track(g.ctx.createWaveShaper());
      const preGain = 1 + 70 * fuzz ** 1.65;
      const trim = 1 / (1 + 4.5 * fuzz);
      clip.curve = transfer(x => trim * Math.tanh(preGain * x));
      clip.oversample = "2x";
      g.connect(last, clip);
      const tone = g.track(g.ctx.createBiquadFilter());
      tone.type = "lowpass";
      tone.frequency.value = Math.min(g.ctx.sampleRate * 0.45, 7400 - fuzz * 3400);
      tone.Q.value = -3;
      last = g.connect(clip, tone);
    }
  }
  return last;
}

function lfo(g: PedalGraph, target: AudioParam, rate: number, depth: number) {
  const osc = g.track(g.ctx.createOscillator());
  osc.frequency.value = rate;
  const scale = g.track(g.ctx.createGain());
  scale.gain.value = depth;
  osc.connect(scale);
  scale.connect(target);
  g.oscillators.push(osc);
  osc.start();
}

export function modulationPedals(g: PedalGraph, input: AudioNode, fx: Effects): AudioNode {
  let last = input;
  const flange = amount(fx.flanger);
  if (flange) {
    // Feed-forward comb. No feedback cycle, so sub-block delays are possible
    // and the output is bounded by the peak of the input.
    const tap = g.track(g.ctx.createDelay(0.01));
    tap.delayTime.value = 0.0027;
    const rate = fx.flangerRate;
    lfo(g, tap.delayTime, rate && Number.isFinite(rate) ? Math.max(0.1, Math.min(5, rate)) : 0.32, 0.00235);
    const dry = g.track(g.ctx.createGain());
    const wet = g.track(g.ctx.createGain());
    const sum = g.track(g.ctx.createGain());
    wet.gain.value = flange * 0.5;
    dry.gain.value = 1 - wet.gain.value;
    g.connect(last, dry);
    dry.connect(sum);
    g.connect(last, tap);
    tap.connect(wet);
    wet.connect(sum);
    last = sum;
  }
  const depth = amount(fx.tremolo);
  if (depth) {
    const trem = g.track(g.ctx.createGain());
    trem.gain.value = 1 - depth * 0.5;
    const rate = fx.tremoloRate;
    lfo(g, trem.gain, rate && Number.isFinite(rate) ? Math.max(0.5, Math.min(12, rate)) : 4, depth * 0.5);
    last = g.connect(last, trem);
  }
  return last;
}
