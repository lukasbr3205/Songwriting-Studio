// 16 Synths, Leads, Arps & Atmospheric Pads for Web Audio synthesis.
// Zero-dependency and compatible with both AudioContext and OfflineAudioContext.

export interface SynthPadCatalogEntry {
  id: string;
  label: string;
  category: "Synths & Pads";
  gmProgram: number;
  description: string;
  tags: readonly string[];
}

export const SYNTHS_PADS_CATALOG: readonly SynthPadCatalogEntry[] = [
  {
    id: "synth-juno",
    label: "Juno Chorus Poly",
    category: "Synths & Pads",
    gmProgram: 81,
    description:
      "Warm 80s analog polysynth with saw-and-sub pulse body, velvety lowpass sweep, and lush BBD-style chorus.",
    tags: ["synth", "80s", "juno", "warm", "chorus", "synthpop", "indie", "daft punk"],
  },
  {
    id: "synth-prophet",
    label: "Prophet Brass Poly",
    category: "Synths & Pads",
    gmProgram: 62,
    description:
      "Rich detuned dual-saw poly brass with classic analog filter bloom and gentle harmonic saturation.",
    tags: ["synth", "brass", "80s", "analog", "warm", "filter-sweep", "retro"],
  },
  {
    id: "synth-moog",
    label: "Moog Analog Lead",
    category: "Synths & Pads",
    gmProgram: 80,
    description:
      "Fat three-oscillator analog mono lead driven through a steep resonant ladder-style filter with subtle vibrato.",
    tags: ["synth", "moog", "lead", "fat", "analog", "funk", "stevie wonder", "solo"],
  },
  {
    id: "synth-supersaw",
    label: "Anthem Supersaw",
    category: "Synths & Pads",
    gmProgram: 81,
    description:
      "Wide seven-voice detuned supersaw stack with airy stereo spread for soaring pop and EDM hooks.",
    tags: ["synth", "edm", "pop", "wide", "detuned", "big", "chorus", "anthem"],
  },
  {
    id: "synth-chiptune",
    label: "8-Bit Chiptune Square",
    category: "Synths & Pads",
    gmProgram: 80,
    description:
      "Crisp retro arcade pulse-square synth with snappy attack, tight envelope, and classic pixel vibrato.",
    tags: ["chiptune", "8bit", "retro", "game", "square", "arcade", "pixel"],
  },
  {
    id: "synth-bell",
    label: "FM Glass Bell Synth",
    category: "Synths & Pads",
    gmProgram: 88,
    description:
      "Crystalline FM bell synth with shimmering inharmonic modulation decay and delicate glass sustain.",
    tags: ["bell", "fm", "sparkle", "pop", "ambient", "crystalline", "rnb"],
  },
  {
    id: "synth-glass",
    label: "Glassy Mallet Keys",
    category: "Synths & Pads",
    gmProgram: 98,
    description:
      "Delicate glass mallet keys pairing a crisp struck transient with luminous tuned bar overtones.",
    tags: ["glass", "mallet", "ambient", "chill", "electronic", "delicate"],
  },
  {
    id: "synth-wave",
    label: "Synthwave Arp Pluck",
    category: "Synths & Pads",
    gmProgram: 81,
    description:
      "Driving 80s retrowave arp pluck with punchy resonant filter snap and neon analog bite.",
    tags: ["synthwave", "80s", "arp", "pluck", "neon", "driving", "retrowave"],
  },
  {
    id: "pad-tape",
    label: "Warm Analog Tape Pad",
    category: "Synths & Pads",
    gmProgram: 89,
    description:
      "Nostalgic lo-fi analog tape pad with gentle pitch wow-and-flutter, warm saturation, and mellow rolloff.",
    tags: ["pad", "warm", "tape", "lofi", "chill", "nostalgic", "ambient"],
  },
  {
    id: "pad-choir",
    label: "Ethereal Choir Pad",
    category: "Synths & Pads",
    gmProgram: 52,
    description:
      "Heavenly vocal choir pad sculpted with parallel vowel formant filters and soft breathy air.",
    tags: ["pad", "choir", "vocal", "billie eilish", "cinematic", "heavenly", "lush"],
  },
  {
    id: "pad-dark",
    label: "Dark Cinematic Drone",
    category: "Synths & Pads",
    gmProgram: 95,
    description:
      "Deep moody cinematic drone blending sub-octave weight with slowly evolving dark resonant filtering.",
    tags: ["pad", "dark", "moody", "cinematic", "minor", "trap", "rnb", "deep"],
  },
  {
    id: "pad-swell",
    label: "Slow Swell String Pad",
    category: "Synths & Pads",
    gmProgram: 49,
    description:
      "Lush ensemble string pad with an expressive slow bloom and warm chorused harmonic richness.",
    tags: ["pad", "strings", "swell", "ballad", "emotional", "lush", "ambient"],
  },
  {
    id: "pad-lofi",
    label: "Lo-Fi Vinyl Cloud Pad",
    category: "Synths & Pads",
    gmProgram: 90,
    description:
      "Dusty chillhop cloud pad with soft tape drift, warm vintage filtering, and subtle vinyl air.",
    tags: ["pad", "lofi", "chillhop", "dusty", "mellow", "warm", "study"],
  },
  {
    id: "pad-sub",
    label: "Sub Octave Warm Drone",
    category: "Synths & Pads",
    gmProgram: 89,
    description:
      "Deep modern ambient foundation pairing a pure sub-octave sine with gently saturated fundamental warmth.",
    tags: ["pad", "sub", "deep", "bass", "foundation", "ambient", "modern"],
  },
  {
    id: "pad-crystal",
    label: "Crystal Shimmer Pad",
    category: "Synths & Pads",
    gmProgram: 91,
    description:
      "Dreamy shoegaze shimmer pad layering warm harmonic roots with sparkling octave and fifth overtones.",
    tags: ["pad", "crystal", "shimmer", "dreamy", "shoegaze", "ambient", "bright"],
  },
  {
    id: "synth-vox",
    label: "Pop Vocal Chop Synth",
    category: "Synths & Pads",
    gmProgram: 54,
    description:
      "Modern pitched vocal chop synth with quick formant-filtered attack and subtle pitch-scoop inflection.",
    tags: ["vocal", "chop", "pop", "formant", "modern", "rnb", "electronic"],
  },
] as const;

// ---------------------------------------------------------------------------
// Shared Web Audio Synthesis Utilities
// ---------------------------------------------------------------------------

const MAX_VOICE_GAIN = 0.34;
const MIN_GAIN = 0.0001;

const midiToHz = (pitch: number): number => 440 * Math.pow(2, (pitch - 69) / 12);

function clampFreq(hz: number, nyquist: number): number {
  return Math.min(nyquist, Math.max(20, hz));
}

function normalizeVelocity(velocity: number): number {
  if (!Number.isFinite(velocity) || velocity <= 0) return 0;
  return velocity > 2 ? Math.min(1, velocity / 127) : velocity;
}

let softClipCurveCache: Float32Array<ArrayBuffer> | null = null;
function getSoftClipCurve(): Float32Array<ArrayBuffer> {
  if (!softClipCurveCache) {
    const len = 512;
    const curve = new Float32Array(new ArrayBuffer(len * 4));
    for (let i = 0; i < len; i++) {
      const x = (i * 2) / (len - 1) - 1;
      curve[i] = Math.tanh(x * 1.85) / Math.tanh(1.85);
    }
    softClipCurveCache = curve;
  }
  return softClipCurveCache;
}

let warmDriveCurveCache: Float32Array<ArrayBuffer> | null = null;
function getWarmDriveCurve(): Float32Array<ArrayBuffer> {
  if (!warmDriveCurveCache) {
    const len = 512;
    const curve = new Float32Array(new ArrayBuffer(len * 4));
    for (let i = 0; i < len; i++) {
      const x = (i * 2) / (len - 1) - 1;
      curve[i] = Math.tanh((x + 0.09 * x * x) * 2.5) / Math.tanh(2.5);
    }
    warmDriveCurveCache = curve;
  }
  return warmDriveCurveCache;
}

const noiseBufferCache = new WeakMap<BaseAudioContext, AudioBuffer>();
function getNoiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  const cached = noiseBufferCache.get(ctx);
  if (cached) return cached;
  const sampleRate = ctx.sampleRate || 44100;
  const length = Math.max(1024, Math.floor(sampleRate * 2));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  // Deterministic LCG PRNG for consistent realtime & offline renders
  let seed = 0x12345678;
  for (let i = 0; i < length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    data[i] = (seed / 0xffffffff) * 2 - 1;
  }
  noiseBufferCache.set(ctx, buffer);
  return buffer;
}

function createCancelFn(
  ctx: BaseAudioContext,
  sources: AudioScheduledSourceNode[],
  nodes: AudioNode[],
  envGain: GainNode,
  startAt: number,
): () => void {
  let stopped = false;

  const disconnectAll = () => {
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

  return () => {
    if (stopped) return;
    stopped = true;
    const rawTime = Number.isFinite(ctx.currentTime) ? ctx.currentTime : 0;
    const t = Math.max(0, rawTime);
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
      /* safe fallback for OfflineAudioContext or already-ended voices */
    }
  };
}

interface AdsrTiming {
  attackEnd: number;
  decayEnd: number;
  noteOff: number;
  releaseEnd: number;
  stopTime: number;
}

function scheduleAdsr(
  env: GainNode,
  at: number,
  dur: number,
  peak: number,
  attackSec: number,
  decaySec: number,
  sustainRatio: number,
  releaseSec: number,
): AdsrTiming {
  const safePeak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, peak));
  const attack = Math.max(0.002, Math.min(attackSec, dur * 0.45));
  const attackEnd = at + attack;
  const noteOff = at + dur;
  const decayEnd = Math.min(noteOff, attackEnd + Math.max(0.01, decaySec));
  const sustain = Math.max(MIN_GAIN, safePeak * Math.max(0.01, Math.min(1, sustainRatio)));
  const releaseEnd = noteOff + Math.max(0.02, releaseSec);
  const stopTime = releaseEnd + 0.03;

  env.gain.setValueAtTime(0, 0);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(safePeak, attackEnd);
  if (decayEnd > attackEnd + 0.001) {
    env.gain.exponentialRampToValueAtTime(sustain, decayEnd);
  } else {
    env.gain.setValueAtTime(sustain, decayEnd);
  }
  if (noteOff > decayEnd) {
    env.gain.setValueAtTime(sustain, noteOff);
  }
  env.gain.exponentialRampToValueAtTime(MIN_GAIN, releaseEnd);
  env.gain.linearRampToValueAtTime(0, releaseEnd + 0.008);

  return { attackEnd, decayEnd, noteOff, releaseEnd, stopTime };
}

function connectPanned(
  ctx: BaseAudioContext,
  src: AudioNode,
  dest: AudioNode,
  pan: number,
  at: number,
  nodes: AudioNode[],
): void {
  if (typeof ctx.createStereoPanner === "function" && Math.abs(pan) > 0.001) {
    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), at);
    src.connect(panner).connect(dest);
    nodes.push(panner);
  } else {
    src.connect(dest);
  }
}

function addChorusTap(
  ctx: BaseAudioContext,
  input: AudioNode,
  output: AudioNode,
  at: number,
  stopTime: number,
  baseDelaySec: number,
  depthSec: number,
  rateHz: number,
  wetLevel: number,
  pan: number,
  sources: AudioScheduledSourceNode[],
  nodes: AudioNode[],
): void {
  const delay = ctx.createDelay(0.05);
  delay.delayTime.setValueAtTime(baseDelaySec, at);

  const lfo = ctx.createOscillator();
  lfo.type = "sine";
  lfo.frequency.setValueAtTime(rateHz, at);

  const lfoDepth = ctx.createGain();
  lfoDepth.gain.setValueAtTime(depthSec, at);

  const wet = ctx.createGain();
  wet.gain.setValueAtTime(wetLevel, at);

  lfo.connect(lfoDepth).connect(delay.delayTime);
  input.connect(delay).connect(wet);
  connectPanned(ctx, wet, output, pan, at, nodes);

  lfo.start(at);
  lfo.stop(stopTime);

  sources.push(lfo);
  nodes.push(delay, lfo, lfoDepth, wet);
}

interface VoiceParams {
  ctx: BaseAudioContext;
  dest: AudioNode;
  hz: number;
  nyquist: number;
  at: number;
  dur: number;
  vel: number;
  normVel: number;
}

// ---------------------------------------------------------------------------
// 16 Voice Synthesizers
// ---------------------------------------------------------------------------

/** 1. Juno Chorus Poly: saw + sub-octave square, warm LPF sweep, dual BBD chorus. */
function renderJunoChorusPoly(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const env = ctx.createGain();
  const timing = scheduleAdsr(env, at, dur, vel * 0.27, 0.014, 0.34, 0.72, 0.32);

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.Q.setValueAtTime(1.8 + normVel * 1.4, at);
  const fStart = clampFreq(Math.max(hz * 1.6, 420 + normVel * 520), nyquist);
  const fPeak = clampFreq(Math.max(hz * 4.5, 1600 + normVel * 3600), nyquist);
  const fSustain = clampFreq(Math.max(hz * 2.4, 850 + normVel * 1300), nyquist);
  const fClose = clampFreq(Math.max(hz * 1.3, 360), nyquist);

  filter.frequency.setValueAtTime(fStart, at);
  filter.frequency.exponentialRampToValueAtTime(fPeak, at + Math.min(0.032, dur * 0.3));
  filter.frequency.exponentialRampToValueAtTime(fSustain, timing.decayEnd);
  if (timing.noteOff > timing.decayEnd) {
    filter.frequency.setValueAtTime(fSustain, timing.noteOff);
  }
  filter.frequency.exponentialRampToValueAtTime(fClose, timing.releaseEnd);

  const dry = ctx.createGain();
  dry.gain.setValueAtTime(0.72, at);

  filter.connect(dry).connect(env);
  env.connect(dest);

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [env, filter, dry];

  // Primary bright sawtooth
  const saw = ctx.createOscillator();
  saw.type = "sawtooth";
  saw.frequency.setValueAtTime(hz, at);
  saw.detune.setValueAtTime(-3, at);
  const sawGain = ctx.createGain();
  sawGain.gain.setValueAtTime(0.56, at);
  saw.connect(sawGain).connect(filter);
  saw.start(at);
  saw.stop(timing.stopTime);
  sources.push(saw);
  nodes.push(saw, sawGain);

  // Warm pulse-like square slightly detuned
  const sq = ctx.createOscillator();
  sq.type = "square";
  sq.frequency.setValueAtTime(hz, at);
  sq.detune.setValueAtTime(4, at);
  const sqGain = ctx.createGain();
  sqGain.gain.setValueAtTime(0.24, at);
  sq.connect(sqGain).connect(filter);
  sq.start(at);
  sq.stop(timing.stopTime);
  sources.push(sq);
  nodes.push(sq, sqGain);

  // Classic Juno sub-octave square
  const sub = ctx.createOscillator();
  sub.type = "square";
  sub.frequency.setValueAtTime(clampFreq(hz * 0.5, nyquist), at);
  const subGain = ctx.createGain();
  subGain.gain.setValueAtTime(0.18, at);
  sub.connect(subGain).connect(filter);
  sub.start(at);
  sub.stop(timing.stopTime);
  sources.push(sub);
  nodes.push(sub, subGain);

  // Dual stereo BBD-style chorus taps
  addChorusTap(ctx, filter, env, at, timing.stopTime, 0.009, 0.0028, 0.56, 0.34, -0.65, sources, nodes);
  addChorusTap(ctx, filter, env, at, timing.stopTime, 0.013, 0.0032, 0.81, 0.34, 0.65, sources, nodes);

  return createCancelFn(ctx, sources, nodes, env, at);
}

/** 2. Prophet Brass Poly: detuned saw stack with warm analog brass filter bloom. */
function renderProphetBrassPoly(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const env = ctx.createGain();
  const timing = scheduleAdsr(env, at, dur, vel * 0.28, 0.028, 0.4, 0.78, 0.28);

  const shaper = ctx.createWaveShaper();
  shaper.curve = getSoftClipCurve();
  shaper.oversample = "2x";

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.Q.setValueAtTime(2.6 + normVel * 1.8, at);

  const fStart = clampFreq(Math.max(hz * 1.35, 340 + normVel * 320), nyquist);
  const fPeak = clampFreq(Math.max(hz * 5.2, 1800 + normVel * 4200), nyquist);
  const fSustain = clampFreq(Math.max(hz * 2.8, 920 + normVel * 1700), nyquist);
  const fClose = clampFreq(Math.max(hz * 1.2, 300), nyquist);

  const brassBloom = Math.min(0.085, dur * 0.42);
  filter.frequency.setValueAtTime(fStart, at);
  filter.frequency.exponentialRampToValueAtTime(fPeak, at + brassBloom);
  filter.frequency.exponentialRampToValueAtTime(fSustain, Math.max(at + brassBloom + 0.01, timing.decayEnd));
  if (timing.noteOff > timing.decayEnd) {
    filter.frequency.setValueAtTime(fSustain, timing.noteOff);
  }
  filter.frequency.exponentialRampToValueAtTime(fClose, timing.releaseEnd);

  shaper.connect(filter).connect(env).connect(dest);

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [env, shaper, filter];

  const detunes = [-8, 0, 8];
  const gains = [0.36, 0.34, 0.36];
  for (let i = 0; i < detunes.length; i++) {
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(hz, at);
    osc.detune.setValueAtTime(detunes[i], at);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gains[i], at);
    osc.connect(g).connect(shaper);
    osc.start(at);
    osc.stop(timing.stopTime);
    sources.push(osc);
    nodes.push(osc, g);
  }

  return createCancelFn(ctx, sources, nodes, env, at);
}

/** 3. Moog Analog Lead: fat 3-osc stack + warm drive + steep dual-cascaded ladder LPF + vibrato. */
function renderMoogAnalogLead(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const env = ctx.createGain();
  const timing = scheduleAdsr(env, at, dur, vel * 0.29, 0.008, 0.26, 0.76, 0.18);

  const drive = ctx.createWaveShaper();
  drive.curve = getWarmDriveCurve();
  drive.oversample = "2x";

  // Dual cascaded LPF for steeper 24dB/oct ladder character
  const lpf1 = ctx.createBiquadFilter();
  lpf1.type = "lowpass";
  lpf1.Q.setValueAtTime(2.2 + normVel * 2.4, at);

  const lpf2 = ctx.createBiquadFilter();
  lpf2.type = "lowpass";
  lpf2.Q.setValueAtTime(1.1 + normVel * 0.9, at);

  const fStart = clampFreq(Math.max(hz * 1.8, 420 + normVel * 480), nyquist);
  const fPeak = clampFreq(Math.max(hz * 6.0, 2200 + normVel * 4800), nyquist);
  const fSustain = clampFreq(Math.max(hz * 2.5, 780 + normVel * 1400), nyquist);
  const fClose = clampFreq(Math.max(hz * 1.2, 260), nyquist);

  for (const f of [lpf1, lpf2]) {
    f.frequency.setValueAtTime(fStart, at);
    f.frequency.exponentialRampToValueAtTime(fPeak, at + Math.min(0.018, dur * 0.25));
    f.frequency.exponentialRampToValueAtTime(fSustain, timing.decayEnd);
    if (timing.noteOff > timing.decayEnd) {
      f.frequency.setValueAtTime(fSustain, timing.noteOff);
    }
    f.frequency.exponentialRampToValueAtTime(fClose, timing.releaseEnd);
  }

  drive.connect(lpf1).connect(lpf2).connect(env).connect(dest);

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [env, drive, lpf1, lpf2];

  // Subtle expressive vibrato LFO
  const vibLfo = ctx.createOscillator();
  vibLfo.type = "sine";
  vibLfo.frequency.setValueAtTime(5.3, at);
  const vibDepth = ctx.createGain();
  vibDepth.gain.setValueAtTime(0, at);
  vibDepth.gain.linearRampToValueAtTime(7.5, at + Math.min(0.28, dur * 0.6));
  vibLfo.connect(vibDepth);
  vibLfo.start(at);
  vibLfo.stop(timing.stopTime);
  sources.push(vibLfo);
  nodes.push(vibLfo, vibDepth);

  const oscSpecs: Array<{ type: OscillatorType; mult: number; detune: number; gain: number }> = [
    { type: "sawtooth", mult: 1, detune: 0, gain: 0.44 },
    { type: "sawtooth", mult: 1, detune: -9, gain: 0.36 },
    { type: "square", mult: 0.5, detune: 4, gain: 0.32 },
  ];

  for (const spec of oscSpecs) {
    const osc = ctx.createOscillator();
    osc.type = spec.type;
    osc.frequency.setValueAtTime(clampFreq(hz * spec.mult, nyquist), at);
    osc.detune.setValueAtTime(spec.detune, at);
    vibDepth.connect(osc.detune);
    const g = ctx.createGain();
    g.gain.setValueAtTime(spec.gain, at);
    osc.connect(g).connect(drive);
    osc.start(at);
    osc.stop(timing.stopTime);
    sources.push(osc);
    nodes.push(osc, g);
  }

  return createCancelFn(ctx, sources, nodes, env, at);
}

/** 4. Anthem Supersaw: 7-voice stereo-spread detuned supersaw stack with airy sheen. */
function renderAnthemSupersaw(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const env = ctx.createGain();
  const timing = scheduleAdsr(env, at, dur, vel * 0.27, 0.01, 0.25, 0.82, 0.3);

  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.setValueAtTime(clampFreq(95, nyquist), at);
  hp.Q.setValueAtTime(0.7, at);

  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.Q.setValueAtTime(1.2, at);
  const fPeak = clampFreq(Math.max(hz * 7.5, 4200 + normVel * 6500), nyquist);
  const fSustain = clampFreq(Math.max(hz * 5.0, 2800 + normVel * 4200), nyquist);
  lp.frequency.setValueAtTime(fPeak, at);
  lp.frequency.exponentialRampToValueAtTime(fSustain, timing.decayEnd);

  const air = ctx.createBiquadFilter();
  air.type = "highshelf";
  air.frequency.setValueAtTime(clampFreq(4500, nyquist), at);
  air.gain.setValueAtTime(2.5, at);

  hp.connect(lp).connect(air).connect(env).connect(dest);

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [env, hp, lp, air];

  const detunes = [-28, -17, -7, 0, 7, 17, 28];
  const pans = [-0.85, -0.55, -0.25, 0, 0.25, 0.55, 0.85];
  const weights = [0.13, 0.16, 0.18, 0.24, 0.18, 0.16, 0.13];

  for (let i = 0; i < detunes.length; i++) {
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(hz, at);
    osc.detune.setValueAtTime(detunes[i], at);
    const g = ctx.createGain();
    g.gain.setValueAtTime(weights[i], at);
    osc.connect(g);
    connectPanned(ctx, g, hp, pans[i], at, nodes);
    osc.start(at);
    osc.stop(timing.stopTime);
    sources.push(osc);
    nodes.push(osc, g);
  }

  return createCancelFn(ctx, sources, nodes, env, at);
}

/** 5. 8-Bit Chiptune Square: crisp retro pulse-square with tight envelope & arcade vibrato. */
function renderChiptuneSquare(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel } = p;
  const env = ctx.createGain();
  const timing = scheduleAdsr(env, at, dur, vel * 0.23, 0.002, 0.12, 0.78, 0.055);

  // Band-limit slightly to keep arcade square crisp without harsh digital aliasing
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.setValueAtTime(clampFreq(Math.max(hz * 8, 6200), nyquist), at);
  lp.Q.setValueAtTime(0.7, at);

  lp.connect(env).connect(dest);

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [env, lp];

  const osc = ctx.createOscillator();
  osc.type = "square";
  osc.frequency.setValueAtTime(hz, at);

  const mainGain = ctx.createGain();
  mainGain.gain.setValueAtTime(0.76, at);
  osc.connect(mainGain).connect(lp);

  // Subtle retro vibrato that kicks in on held notes
  const vib = ctx.createOscillator();
  vib.type = "triangle";
  vib.frequency.setValueAtTime(6.8, at);
  const vibDepth = ctx.createGain();
  vibDepth.gain.setValueAtTime(0, at);
  vibDepth.gain.setValueAtTime(0, at + Math.min(0.14, dur * 0.5));
  vibDepth.gain.linearRampToValueAtTime(14, at + Math.min(0.26, dur * 0.85));
  vib.connect(vibDepth).connect(osc.detune);

  osc.start(at);
  vib.start(at);
  osc.stop(timing.stopTime);
  vib.stop(timing.stopTime);
  sources.push(osc, vib);
  nodes.push(osc, mainGain, vib, vibDepth);

  // Subtle 2nd-harmonic pulse accent for 25%-duty chiptune bite
  if (hz * 2 < nyquist) {
    const overtone = ctx.createOscillator();
    overtone.type = "square";
    overtone.frequency.setValueAtTime(hz * 2, at);
    const otGain = ctx.createGain();
    otGain.gain.setValueAtTime(0.16, at);
    overtone.connect(otGain).connect(lp);
    vibDepth.connect(overtone.detune);
    overtone.start(at);
    overtone.stop(timing.stopTime);
    sources.push(overtone);
    nodes.push(overtone, otGain);
  }

  return createCancelFn(ctx, sources, nodes, env, at);
}

/** 6. FM Glass Bell Synth: 2-op FM crystalline bell with decaying modulation index + sparkle overtone. */
function renderFmGlassBell(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const env = ctx.createGain();
  const timing = scheduleAdsr(env, at, dur, vel * 0.28, 0.004, Math.min(1.6, Math.max(0.45, dur)), 0.22, 0.72);

  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.setValueAtTime(clampFreq(110, nyquist), at);
  hp.connect(env).connect(dest);

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [env, hp];

  // FM Carrier
  const carrier = ctx.createOscillator();
  carrier.type = "sine";
  carrier.frequency.setValueAtTime(hz, at);
  const carrierGain = ctx.createGain();
  carrierGain.gain.setValueAtTime(0.72, at);
  carrier.connect(carrierGain).connect(hp);

  // FM Modulator at glassy bell ratio 3.5x
  const mod = ctx.createOscillator();
  mod.type = "sine";
  mod.frequency.setValueAtTime(clampFreq(hz * 3.5, nyquist), at);
  const modDepth = ctx.createGain();
  const peakIndex = hz * (1.8 + normVel * 3.4);
  modDepth.gain.setValueAtTime(peakIndex, at);
  modDepth.gain.exponentialRampToValueAtTime(Math.max(1, hz * 0.14), at + Math.min(0.65, dur + 0.35));
  mod.connect(modDepth).connect(carrier.frequency);

  carrier.start(at);
  mod.start(at);
  carrier.stop(timing.stopTime);
  mod.stop(timing.stopTime);
  sources.push(carrier, mod);
  nodes.push(carrier, carrierGain, mod, modDepth);

  // Sparkling high crystalline harmonic (2x & 4x)
  if (hz * 2 < nyquist) {
    const h2 = ctx.createOscillator();
    h2.type = "sine";
    h2.frequency.setValueAtTime(hz * 2, at);
    h2.detune.setValueAtTime(3.5, at);
    const h2Gain = ctx.createGain();
    h2Gain.gain.setValueAtTime(0.24 + 0.12 * normVel, at);
    h2Gain.gain.exponentialRampToValueAtTime(MIN_GAIN, at + Math.min(0.9, dur + 0.4));
    h2.connect(h2Gain).connect(hp);
    h2.start(at);
    h2.stop(timing.stopTime);
    sources.push(h2);
    nodes.push(h2, h2Gain);
  }

  if (hz * 4 < nyquist) {
    const h4 = ctx.createOscillator();
    h4.type = "sine";
    h4.frequency.setValueAtTime(hz * 4, at);
    h4.detune.setValueAtTime(-4, at);
    const h4Gain = ctx.createGain();
    h4Gain.gain.setValueAtTime(0.08 + 0.1 * normVel, at);
    h4Gain.gain.exponentialRampToValueAtTime(MIN_GAIN, at + Math.min(0.32, dur + 0.15));
    h4.connect(h4Gain).connect(hp);
    h4.start(at);
    h4.stop(timing.stopTime);
    sources.push(h4);
    nodes.push(h4, h4Gain);
  }

  return createCancelFn(ctx, sources, nodes, env, at);
}

/** 7. Glassy Mallet Keys: struck glass bar transient + tuned bar partials + ambient tail. */
function renderGlassyMalletKeys(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const env = ctx.createGain();
  const timing = scheduleAdsr(env, at, dur, vel * 0.29, 0.003, Math.min(0.95, Math.max(0.35, dur)), 0.18, 0.55);

  const warmth = ctx.createBiquadFilter();
  warmth.type = "lowpass";
  warmth.frequency.setValueAtTime(clampFreq(Math.max(hz * 6, 3600 + normVel * 3200), nyquist), at);
  warmth.Q.setValueAtTime(0.7, at);
  warmth.connect(env).connect(dest);

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [env, warmth];

  // Fundamental sine body
  const body = ctx.createOscillator();
  body.type = "sine";
  body.frequency.setValueAtTime(hz, at);
  const bodyGain = ctx.createGain();
  bodyGain.gain.setValueAtTime(0.74, at);
  body.connect(bodyGain).connect(warmth);
  body.start(at);
  body.stop(timing.stopTime);
  sources.push(body);
  nodes.push(body, bodyGain);

  // Tuned glass bar overtone (2.756x marimba/glass mode)
  if (hz * 2.756 < nyquist) {
    const bar = ctx.createOscillator();
    bar.type = "sine";
    bar.frequency.setValueAtTime(hz * 2.756, at);
    const barGain = ctx.createGain();
    barGain.gain.setValueAtTime(0.18 + 0.16 * normVel, at);
    barGain.gain.exponentialRampToValueAtTime(MIN_GAIN, at + Math.min(0.22, dur + 0.08));
    bar.connect(barGain).connect(warmth);
    bar.start(at);
    bar.stop(timing.stopTime);
    sources.push(bar);
    nodes.push(bar, barGain);
  }

  // Soft octave triangle sheen
  if (hz * 2 < nyquist) {
    const oct = ctx.createOscillator();
    oct.type = "triangle";
    oct.frequency.setValueAtTime(hz * 2, at);
    oct.detune.setValueAtTime(2, at);
    const octGain = ctx.createGain();
    octGain.gain.setValueAtTime(0.15 + 0.08 * normVel, at);
    octGain.gain.exponentialRampToValueAtTime(MIN_GAIN, at + Math.min(0.45, dur + 0.2));
    oct.connect(octGain).connect(warmth);
    oct.start(at);
    oct.stop(timing.stopTime);
    sources.push(oct);
    nodes.push(oct, octGain);
  }

  // Delicate mallet click transient
  const noiseSrc = ctx.createBufferSource();
  noiseSrc.buffer = getNoiseBuffer(ctx);
  const clickBp = ctx.createBiquadFilter();
  clickBp.type = "bandpass";
  clickBp.frequency.setValueAtTime(clampFreq(Math.max(hz * 4.5, 2900), nyquist), at);
  clickBp.Q.setValueAtTime(2.6, at);
  const clickGain = ctx.createGain();
  clickGain.gain.setValueAtTime(0.12 + 0.14 * normVel, at);
  clickGain.gain.exponentialRampToValueAtTime(MIN_GAIN, at + 0.016);
  clickGain.gain.linearRampToValueAtTime(0, at + 0.02);
  noiseSrc.connect(clickBp).connect(clickGain).connect(warmth);
  noiseSrc.start(at);
  noiseSrc.stop(at + 0.025);
  sources.push(noiseSrc);
  nodes.push(noiseSrc, clickBp, clickGain);

  return createCancelFn(ctx, sources, nodes, env, at);
}

/** 8. Synthwave Arp Pluck: snappy resonant filter envelope over detuned saw/square core. */
function renderSynthwaveArpPluck(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const env = ctx.createGain();
  const timing = scheduleAdsr(env, at, dur, vel * 0.29, 0.003, 0.16, 0.34, 0.14);

  const drive = ctx.createWaveShaper();
  drive.curve = getSoftClipCurve();

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.Q.setValueAtTime(3.6 + normVel * 2.2, at);

  const fPeak = clampFreq(Math.max(hz * 7.0, 2600 + normVel * 5400), nyquist);
  const fSustain = clampFreq(Math.max(hz * 1.4, 340 + normVel * 480), nyquist);
  const fClose = clampFreq(Math.max(hz * 1.1, 220), nyquist);

  const fDecayEnd = at + Math.min(0.15, dur);
  filter.frequency.setValueAtTime(fPeak, at);
  filter.frequency.exponentialRampToValueAtTime(fSustain, fDecayEnd);
  if (timing.noteOff > fDecayEnd) {
    filter.frequency.setValueAtTime(fSustain, timing.noteOff);
  }
  filter.frequency.exponentialRampToValueAtTime(fClose, timing.releaseEnd);

  drive.connect(filter).connect(env).connect(dest);

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [env, drive, filter];

  const saw1 = ctx.createOscillator();
  saw1.type = "sawtooth";
  saw1.frequency.setValueAtTime(hz, at);
  saw1.detune.setValueAtTime(-5, at);
  const g1 = ctx.createGain();
  g1.gain.setValueAtTime(0.52, at);
  saw1.connect(g1).connect(drive);

  const sq = ctx.createOscillator();
  sq.type = "square";
  sq.frequency.setValueAtTime(hz, at);
  sq.detune.setValueAtTime(5, at);
  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(0.36, at);
  sq.connect(g2).connect(drive);

  saw1.start(at);
  sq.start(at);
  saw1.stop(timing.stopTime);
  sq.stop(timing.stopTime);
  sources.push(saw1, sq);
  nodes.push(saw1, g1, sq, g2);

  return createCancelFn(ctx, sources, nodes, env, at);
}

/** 9. Warm Analog Tape Pad: slow wow-and-flutter pitch drift, tape saturation, mellow LPF. */
function renderWarmTapePad(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const env = ctx.createGain();
  const timing = scheduleAdsr(env, at, dur, vel * 0.25, 0.24, 0.5, 0.84, 0.72);

  const sat = ctx.createWaveShaper();
  sat.curve = getSoftClipCurve();

  const lpf = ctx.createBiquadFilter();
  lpf.type = "lowpass";
  lpf.Q.setValueAtTime(0.9, at);
  const fStart = clampFreq(Math.max(hz * 1.6, 620 + normVel * 480), nyquist);
  const fBloom = clampFreq(Math.max(hz * 3.0, 1250 + normVel * 1100), nyquist);
  lpf.frequency.setValueAtTime(fStart, at);
  lpf.frequency.exponentialRampToValueAtTime(fBloom, at + Math.min(0.45, dur * 0.6));

  sat.connect(lpf).connect(env).connect(dest);

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [env, sat, lpf];

  // Slow analog tape wow (0.38 Hz) + subtle flutter (3.6 Hz)
  const wowLfo = ctx.createOscillator();
  wowLfo.type = "sine";
  wowLfo.frequency.setValueAtTime(0.38, at);
  const wowDepth = ctx.createGain();
  wowDepth.gain.setValueAtTime(11, at);
  wowLfo.connect(wowDepth);

  const flutterLfo = ctx.createOscillator();
  flutterLfo.type = "sine";
  flutterLfo.frequency.setValueAtTime(3.6, at);
  const flutterDepth = ctx.createGain();
  flutterDepth.gain.setValueAtTime(3.2, at);
  flutterLfo.connect(flutterDepth);

  wowLfo.start(at);
  flutterLfo.start(at);
  wowLfo.stop(timing.stopTime);
  flutterLfo.stop(timing.stopTime);
  sources.push(wowLfo, flutterLfo);
  nodes.push(wowLfo, wowDepth, flutterLfo, flutterDepth);

  const oscSpecs: Array<{ type: OscillatorType; detune: number; gain: number; pan: number }> = [
    { type: "sawtooth", detune: -9, gain: 0.32, pan: -0.45 },
    { type: "triangle", detune: 0, gain: 0.48, pan: 0 },
    { type: "sawtooth", detune: 8, gain: 0.3, pan: 0.45 },
  ];

  for (const spec of oscSpecs) {
    const osc = ctx.createOscillator();
    osc.type = spec.type;
    osc.frequency.setValueAtTime(hz, at);
    osc.detune.setValueAtTime(spec.detune, at);
    wowDepth.connect(osc.detune);
    flutterDepth.connect(osc.detune);
    const g = ctx.createGain();
    g.gain.setValueAtTime(spec.gain, at);
    osc.connect(g);
    connectPanned(ctx, g, sat, spec.pan, at, nodes);
    osc.start(at);
    osc.stop(timing.stopTime);
    sources.push(osc);
    nodes.push(osc, g);
  }

  return createCancelFn(ctx, sources, nodes, env, at);
}

/** 10. Ethereal Choir Pad: detuned saw source + breathy air through 3 parallel vocal formants. */
function renderEtherealChoirPad(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const env = ctx.createGain();
  const timing = scheduleAdsr(env, at, dur, vel * 0.27, 0.34, 0.45, 0.86, 0.88);

  const sourceBus = ctx.createGain();
  sourceBus.gain.setValueAtTime(1.0, at);

  const formantSum = ctx.createGain();
  formantSum.gain.setValueAtTime(1.15, at);

  const silkLpf = ctx.createBiquadFilter();
  silkLpf.type = "lowpass";
  silkLpf.frequency.setValueAtTime(clampFreq(3800 + normVel * 1800, nyquist), at);
  silkLpf.Q.setValueAtTime(0.6, at);

  formantSum.connect(silkLpf).connect(env).connect(dest);

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [env, sourceBus, formantSum, silkLpf];

  // Parallel vocal choir formants ("Ooh/Ah" ethereal vowel)
  const formants = [
    { freq: 580, q: 5.2, gain: 0.95, pan: -0.35 },
    { freq: 1120, q: 6.4, gain: 0.72, pan: 0.35 },
    { freq: 2520, q: 7.5, gain: 0.42, pan: 0 },
  ];

  for (const fm of formants) {
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(clampFreq(fm.freq, nyquist), at);
    bp.Q.setValueAtTime(fm.q, at);
    const g = ctx.createGain();
    g.gain.setValueAtTime(fm.gain, at);
    sourceBus.connect(bp).connect(g);
    connectPanned(ctx, g, formantSum, fm.pan, at, nodes);
    nodes.push(bp, g);
  }

  // Gentle vocal vibrato
  const vib = ctx.createOscillator();
  vib.type = "sine";
  vib.frequency.setValueAtTime(4.7, at);
  const vibDepth = ctx.createGain();
  vibDepth.gain.setValueAtTime(6.5, at);
  vib.connect(vibDepth);
  vib.start(at);
  vib.stop(timing.stopTime);
  sources.push(vib);
  nodes.push(vib, vibDepth);

  // Warm ensemble saw voices
  const detunes = [-10, -2, 8];
  for (const det of detunes) {
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(hz, at);
    osc.detune.setValueAtTime(det, at);
    vibDepth.connect(osc.detune);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.32, at);
    osc.connect(g).connect(sourceBus);
    osc.start(at);
    osc.stop(timing.stopTime);
    sources.push(osc);
    nodes.push(osc, g);
  }

  // Subtle fundamental sine bed for pitch stability across registers
  const body = ctx.createOscillator();
  body.type = "sine";
  body.frequency.setValueAtTime(hz, at);
  const bodyGain = ctx.createGain();
  bodyGain.gain.setValueAtTime(0.22, at);
  body.connect(bodyGain).connect(silkLpf);
  body.start(at);
  body.stop(timing.stopTime);
  sources.push(body);
  nodes.push(body, bodyGain);

  // Soft breathy choir air
  const air = ctx.createBufferSource();
  air.buffer = getNoiseBuffer(ctx);
  air.loop = true;
  const airBp = ctx.createBiquadFilter();
  airBp.type = "bandpass";
  airBp.frequency.setValueAtTime(clampFreq(2100, nyquist), at);
  airBp.Q.setValueAtTime(1.4, at);
  const airGain = ctx.createGain();
  airGain.gain.setValueAtTime(0.055, at);
  air.connect(airBp).connect(airGain).connect(silkLpf);
  air.start(at);
  air.stop(timing.stopTime);
  sources.push(air);
  nodes.push(air, airBp, airGain);

  return createCancelFn(ctx, sources, nodes, env, at);
}

/** 11. Dark Cinematic Drone: ominous detuned saws + sub sine + slowly modulated dark LPF. */
function renderDarkCinematicDrone(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const env = ctx.createGain();
  const timing = scheduleAdsr(env, at, dur, vel * 0.27, 0.3, 0.6, 0.88, 0.85);

  const sat = ctx.createWaveShaper();
  sat.curve = getWarmDriveCurve();

  const lpf = ctx.createBiquadFilter();
  lpf.type = "lowpass";
  lpf.Q.setValueAtTime(2.6, at);
  const baseCut = clampFreq(Math.max(hz * 1.7, 360 + normVel * 480), nyquist);
  lpf.frequency.setValueAtTime(baseCut, at);

  // Slow ominous filter sweep LFO
  const lfo = ctx.createOscillator();
  lfo.type = "sine";
  lfo.frequency.setValueAtTime(0.24, at);
  const lfoDepth = ctx.createGain();
  lfoDepth.gain.setValueAtTime(Math.min(baseCut * 0.45, 220), at);
  lfo.connect(lfoDepth).connect(lpf.frequency);

  sat.connect(lpf).connect(env).connect(dest);

  const sources: AudioScheduledSourceNode[] = [lfo];
  const nodes: AudioNode[] = [env, sat, lpf, lfo, lfoDepth];

  lfo.start(at);
  lfo.stop(timing.stopTime);

  // Dark detuned saws
  for (const [det, pan] of [
    [-12, -0.5],
    [11, 0.5],
  ] as const) {
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(hz, at);
    osc.detune.setValueAtTime(det, at);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.34, at);
    osc.connect(g);
    connectPanned(ctx, g, sat, pan, at, nodes);
    osc.start(at);
    osc.stop(timing.stopTime);
    sources.push(osc);
    nodes.push(osc, g);
  }

  // Deep sub-octave sine foundation
  const sub = ctx.createOscillator();
  sub.type = "sine";
  sub.frequency.setValueAtTime(clampFreq(hz * 0.5, nyquist), at);
  const subGain = ctx.createGain();
  subGain.gain.setValueAtTime(0.42, at);
  sub.connect(subGain).connect(lpf);
  sub.start(at);
  sub.stop(timing.stopTime);
  sources.push(sub);
  nodes.push(sub, subGain);

  return createCancelFn(ctx, sources, nodes, env, at);
}

/** 12. Slow Swell String Pad: 4-voice chorused string ensemble with slow blooming filter. */
function renderSlowSwellStringPad(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const env = ctx.createGain();
  const timing = scheduleAdsr(env, at, dur, vel * 0.25, 0.42, 0.4, 0.88, 0.85);

  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.setValueAtTime(clampFreq(130, nyquist), at);

  const lpf = ctx.createBiquadFilter();
  lpf.type = "lowpass";
  lpf.Q.setValueAtTime(0.85, at);
  const fStart = clampFreq(Math.max(hz * 1.4, 520), nyquist);
  const fBloom = clampFreq(Math.max(hz * 4.2, 2200 + normVel * 2400), nyquist);
  const fClose = clampFreq(Math.max(hz * 1.3, 460), nyquist);
  lpf.frequency.setValueAtTime(fStart, at);
  lpf.frequency.exponentialRampToValueAtTime(fBloom, timing.attackEnd);
  if (timing.noteOff > timing.attackEnd) {
    lpf.frequency.setValueAtTime(fBloom, timing.noteOff);
  }
  lpf.frequency.exponentialRampToValueAtTime(fClose, timing.releaseEnd);

  hp.connect(lpf);
  const dry = ctx.createGain();
  dry.gain.setValueAtTime(0.68, at);
  lpf.connect(dry).connect(env).connect(dest);

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [env, hp, lpf, dry];

  const detunes = [-14, -5, 5, 14];
  const pans = [-0.65, -0.22, 0.22, 0.65];

  for (let i = 0; i < detunes.length; i++) {
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(hz, at);
    osc.detune.setValueAtTime(detunes[i], at);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.24, at);
    osc.connect(g);
    connectPanned(ctx, g, hp, pans[i], at, nodes);
    osc.start(at);
    osc.stop(timing.stopTime);
    sources.push(osc);
    nodes.push(osc, g);
  }

  // Lush string ensemble chorus
  addChorusTap(ctx, lpf, env, at, timing.stopTime, 0.011, 0.0032, 0.62, 0.34, -0.55, sources, nodes);
  addChorusTap(ctx, lpf, env, at, timing.stopTime, 0.015, 0.0036, 0.91, 0.34, 0.55, sources, nodes);

  return createCancelFn(ctx, sources, nodes, env, at);
}

/** 13. Lo-Fi Vinyl Cloud Pad: mellow vintage band-limited pad with tape drift & dusty vinyl air. */
function renderLofiVinylCloudPad(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const env = ctx.createGain();
  const timing = scheduleAdsr(env, at, dur, vel * 0.26, 0.18, 0.45, 0.8, 0.68);

  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.setValueAtTime(clampFreq(125, nyquist), at);

  const lpf = ctx.createBiquadFilter();
  lpf.type = "lowpass";
  lpf.frequency.setValueAtTime(clampFreq(Math.max(hz * 2.5, 1150 + normVel * 750), nyquist), at);
  lpf.Q.setValueAtTime(1.1, at);

  hp.connect(lpf).connect(env).connect(dest);

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [env, hp, lpf];

  // Gentle lo-fi pitch drift
  const drift = ctx.createOscillator();
  drift.type = "sine";
  drift.frequency.setValueAtTime(0.48, at);
  const driftDepth = ctx.createGain();
  driftDepth.gain.setValueAtTime(13, at);
  drift.connect(driftDepth);
  drift.start(at);
  drift.stop(timing.stopTime);
  sources.push(drift);
  nodes.push(drift, driftDepth);

  const specs: Array<{ type: OscillatorType; detune: number; gain: number }> = [
    { type: "triangle", detune: -5, gain: 0.48 },
    { type: "sine", detune: 4, gain: 0.34 },
    { type: "sawtooth", detune: -11, gain: 0.16 },
  ];

  for (const s of specs) {
    const osc = ctx.createOscillator();
    osc.type = s.type;
    osc.frequency.setValueAtTime(hz, at);
    osc.detune.setValueAtTime(s.detune, at);
    driftDepth.connect(osc.detune);
    const g = ctx.createGain();
    g.gain.setValueAtTime(s.gain, at);
    osc.connect(g).connect(hp);
    osc.start(at);
    osc.stop(timing.stopTime);
    sources.push(osc);
    nodes.push(osc, g);
  }

  // Subtle dusty vinyl texture
  const dust = ctx.createBufferSource();
  dust.buffer = getNoiseBuffer(ctx);
  dust.loop = true;
  const dustBp = ctx.createBiquadFilter();
  dustBp.type = "bandpass";
  dustBp.frequency.setValueAtTime(clampFreq(2450, nyquist), at);
  dustBp.Q.setValueAtTime(1.6, at);
  const dustGain = ctx.createGain();
  dustGain.gain.setValueAtTime(0.032, at);
  dust.connect(dustBp).connect(dustGain).connect(env);
  dust.start(at);
  dust.stop(timing.stopTime);
  sources.push(dust);
  nodes.push(dust, dustBp, dustGain);

  return createCancelFn(ctx, sources, nodes, env, at);
}

/** 14. Sub Octave Warm Drone: deep sub sine + fundamental sine + soft saturated warm triangle. */
function renderSubOctaveWarmDrone(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const env = ctx.createGain();
  const timing = scheduleAdsr(env, at, dur, vel * 0.3, 0.16, 0.35, 0.88, 0.62);

  const sat = ctx.createWaveShaper();
  sat.curve = getSoftClipCurve();

  const lpf = ctx.createBiquadFilter();
  lpf.type = "lowpass";
  lpf.frequency.setValueAtTime(clampFreq(Math.max(hz * 2.2, 320 + normVel * 320), nyquist), at);
  lpf.Q.setValueAtTime(0.8, at);

  sat.connect(lpf).connect(env).connect(dest);

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [env, sat, lpf];

  // Pure sub-octave sine
  const sub = ctx.createOscillator();
  sub.type = "sine";
  sub.frequency.setValueAtTime(clampFreq(hz * 0.5, nyquist), at);
  const subGain = ctx.createGain();
  subGain.gain.setValueAtTime(0.56, at);
  sub.connect(subGain).connect(env);
  sub.start(at);
  sub.stop(timing.stopTime);
  sources.push(sub);
  nodes.push(sub, subGain);

  // Fundamental warm sine
  const fund = ctx.createOscillator();
  fund.type = "sine";
  fund.frequency.setValueAtTime(hz, at);
  const fundGain = ctx.createGain();
  fundGain.gain.setValueAtTime(0.36, at);
  fund.connect(fundGain).connect(sat);
  fund.start(at);
  fund.stop(timing.stopTime);
  sources.push(fund);
  nodes.push(fund, fundGain);

  // Subtle detuned warm triangle for midrange presence
  const tri = ctx.createOscillator();
  tri.type = "triangle";
  tri.frequency.setValueAtTime(hz, at);
  tri.detune.setValueAtTime(5, at);
  const triGain = ctx.createGain();
  triGain.gain.setValueAtTime(0.24, at);
  tri.connect(triGain).connect(sat);
  tri.start(at);
  tri.stop(timing.stopTime);
  sources.push(tri);
  nodes.push(tri, triGain);

  return createCancelFn(ctx, sources, nodes, env, at);
}

/** 15. Crystal Shimmer Pad: dreamy shoegaze pad with swelling octave & fifth shimmer harmonics. */
function renderCrystalShimmerPad(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const env = ctx.createGain();
  const timing = scheduleAdsr(env, at, dur, vel * 0.25, 0.28, 0.5, 0.84, 0.98);

  const mixBus = ctx.createGain();
  mixBus.gain.setValueAtTime(1.0, at);

  const air = ctx.createBiquadFilter();
  air.type = "highshelf";
  air.frequency.setValueAtTime(clampFreq(3200, nyquist), at);
  air.gain.setValueAtTime(3.2, at);

  const dry = ctx.createGain();
  dry.gain.setValueAtTime(0.7, at);

  mixBus.connect(air).connect(dry).connect(env).connect(dest);

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [env, mixBus, air, dry];

  // Warm dreamy root bed
  for (const [type, det, gain, pan] of [
    ["triangle", -7, 0.42, -0.4],
    ["sawtooth", 7, 0.2, 0.4],
  ] as const) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(hz, at);
    osc.detune.setValueAtTime(det, at);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, at);
    osc.connect(g);
    connectPanned(ctx, g, mixBus, pan, at, nodes);
    osc.start(at);
    osc.stop(timing.stopTime);
    sources.push(osc);
    nodes.push(osc, g);
  }

  // Swelling octave-up crystalline shimmer
  if (hz * 2 < nyquist) {
    const oct = ctx.createOscillator();
    oct.type = "sine";
    oct.frequency.setValueAtTime(hz * 2, at);
    oct.detune.setValueAtTime(4, at);
    const octGain = ctx.createGain();
    const target = 0.24 + 0.12 * normVel;
    octGain.gain.setValueAtTime(MIN_GAIN, at);
    octGain.gain.linearRampToValueAtTime(target, at + Math.min(0.55, dur * 0.75 + 0.12));
    oct.connect(octGain);
    connectPanned(ctx, octGain, mixBus, -0.6, at, nodes);
    oct.start(at);
    oct.stop(timing.stopTime);
    sources.push(oct);
    nodes.push(oct, octGain);
  }

  // Swelling octave + fifth (3x) airy sparkle
  if (hz * 3 < nyquist) {
    const fifth = ctx.createOscillator();
    fifth.type = "sine";
    fifth.frequency.setValueAtTime(hz * 3, at);
    fifth.detune.setValueAtTime(-5, at);
    const fifthGain = ctx.createGain();
    const target = 0.12 + 0.08 * normVel;
    fifthGain.gain.setValueAtTime(MIN_GAIN, at);
    fifthGain.gain.linearRampToValueAtTime(target, at + Math.min(0.7, dur * 0.85 + 0.15));
    fifth.connect(fifthGain);
    connectPanned(ctx, fifthGain, mixBus, 0.6, at, nodes);
    fifth.start(at);
    fifth.stop(timing.stopTime);
    sources.push(fifth);
    nodes.push(fifth, fifthGain);
  }

  // Dreamy stereo chorus
  addChorusTap(ctx, air, env, at, timing.stopTime, 0.01, 0.0034, 0.52, 0.36, -0.7, sources, nodes);
  addChorusTap(ctx, air, env, at, timing.stopTime, 0.014, 0.0038, 0.77, 0.36, 0.7, sources, nodes);

  return createCancelFn(ctx, sources, nodes, env, at);
}

/** 16. Pop Vocal Chop Synth: pitched vocal chop with quick pitch-scoop + parallel pop formants. */
function renderPopVocalChop(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const env = ctx.createGain();
  const timing = scheduleAdsr(env, at, dur, vel * 0.29, 0.012, 0.2, 0.62, 0.16);

  const sourceBus = ctx.createGain();
  sourceBus.gain.setValueAtTime(1.0, at);

  const formantOut = ctx.createGain();
  formantOut.gain.setValueAtTime(1.2, at);

  const bright = ctx.createBiquadFilter();
  bright.type = "highshelf";
  bright.frequency.setValueAtTime(clampFreq(2800, nyquist), at);
  bright.gain.setValueAtTime(2.0 + normVel * 2.0, at);

  formantOut.connect(bright).connect(env).connect(dest);

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [env, sourceBus, formantOut, bright];

  // Bright modern pop vocal chop formants ("Eh/Ah" shifted slightly bright)
  const formants = [
    { freq: 720, q: 4.8, gain: 0.92 },
    { freq: 1680, q: 6.0, gain: 0.78 },
    { freq: 2850, q: 7.2, gain: 0.45 },
  ];

  for (const fm of formants) {
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(clampFreq(fm.freq, nyquist), at);
    bp.Q.setValueAtTime(fm.q, at);
    const g = ctx.createGain();
    g.gain.setValueAtTime(fm.gain, at);
    sourceBus.connect(bp).connect(g).connect(formantOut);
    nodes.push(bp, g);
  }

  // Saw + pulse core with authentic quick vocal pitch-scoop attack (-35 cents -> 0)
  const scoopEnd = at + Math.min(0.028, dur * 0.35);

  const saw = ctx.createOscillator();
  saw.type = "sawtooth";
  saw.frequency.setValueAtTime(hz, at);
  saw.detune.setValueAtTime(-35, at);
  saw.detune.linearRampToValueAtTime(0, scoopEnd);
  const sawGain = ctx.createGain();
  sawGain.gain.setValueAtTime(0.62, at);
  saw.connect(sawGain).connect(sourceBus);

  const sq = ctx.createOscillator();
  sq.type = "square";
  sq.frequency.setValueAtTime(hz, at);
  sq.detune.setValueAtTime(-28, at);
  sq.detune.linearRampToValueAtTime(5, scoopEnd);
  const sqGain = ctx.createGain();
  sqGain.gain.setValueAtTime(0.28, at);
  sq.connect(sqGain).connect(sourceBus);

  saw.start(at);
  sq.start(at);
  saw.stop(timing.stopTime);
  sq.stop(timing.stopTime);
  sources.push(saw, sq);
  nodes.push(saw, sawGain, sq, sqGain);

  return createCancelFn(ctx, sources, nodes, env, at);
}

// ---------------------------------------------------------------------------
// Public Dispatcher
// ---------------------------------------------------------------------------

const VOICE_RENDERERS: Record<string, (p: VoiceParams) => () => void> = {
  "synth-juno": renderJunoChorusPoly,
  "synth-prophet": renderProphetBrassPoly,
  "synth-moog": renderMoogAnalogLead,
  "synth-supersaw": renderAnthemSupersaw,
  "synth-chiptune": renderChiptuneSquare,
  "synth-bell": renderFmGlassBell,
  "synth-glass": renderGlassyMalletKeys,
  "synth-wave": renderSynthwaveArpPluck,
  "pad-tape": renderWarmTapePad,
  "pad-choir": renderEtherealChoirPad,
  "pad-dark": renderDarkCinematicDrone,
  "pad-swell": renderSlowSwellStringPad,
  "pad-lofi": renderLofiVinylCloudPad,
  "pad-sub": renderSubOctaveWarmDrone,
  "pad-crystal": renderCrystalShimmerPad,
  "synth-vox": renderPopVocalChop,
};

export function renderSynthPadVoice(
  ctx: BaseAudioContext,
  dest: AudioNode,
  instrument: string,
  pitch: number,
  startSec: number,
  durationSec: number,
  velocity: number,
): (() => void) | null {
  const renderer = VOICE_RENDERERS[instrument];
  if (!renderer) return null;

  const vel = normalizeVelocity(velocity);
  if (vel <= 0) return () => {};

  const nyquist = (ctx.sampleRate || 44100) * 0.45;
  const rawHz = Number.isFinite(pitch) ? midiToHz(pitch) : 440;
  const hz = clampFreq(rawHz > 0 ? rawHz : 440, nyquist);
  const at = Number.isFinite(startSec) ? Math.max(0, startSec) : Math.max(0, ctx.currentTime);
  const dur = Number.isFinite(durationSec) ? Math.max(0.03, durationSec) : 0.03;
  const normVel = Math.min(1, vel);

  return renderer({ ctx, dest, hz, nyquist, at, dur, vel, normVel });
}
