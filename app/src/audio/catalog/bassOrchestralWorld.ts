// Catalog and Web Audio synthesis for 18 Basses, Orchestral Strings, Brass,
// Woodwinds & Mallets. Compatible with both AudioContext and OfflineAudioContext.

import type { InstrumentCategory } from "../instrumentBank.ts";

export interface BassOrchestralInstrumentMeta {
  readonly id: string;
  readonly label: string;
  readonly category: InstrumentCategory;
  readonly gmProgram: number;
  readonly description: string;
  readonly tags: readonly string[];
}

export const BASS_ORCHESTRAL_CATALOG: readonly BassOrchestralInstrumentMeta[] = [
  // Bass (6)
  {
    id: "bass-pbass",
    label: "Motown P-Bass Flatwound",
    category: "Bass",
    gmProgram: 33,
    description:
      "Warm, round flatwound electric precision bass with vintage Motown thump and deep low-end bloom.",
    tags: ["bass", "motown", "jamerson", "warm", "soul", "vintage", "round", "pop"],
  },
  {
    id: "bass-jbass",
    label: "Jazz Bass Slap & Funk",
    category: "Bass",
    gmProgram: 36,
    description:
      "Punchy, bright funk jazz bass with snappy thumb-slap attack and crisp harmonic bite.",
    tags: ["bass", "funk", "slap", "bright", "punchy", "jazz", "groove"],
  },
  {
    id: "bass-fretless",
    label: "Fretless Mwah Bass",
    category: "Bass",
    gmProgram: 35,
    description:
      "Smooth singing fretless electric bass with expressive mid-range mwah swell and gentle vibrato.",
    tags: ["bass", "fretless", "smooth", "jazz", "ballad", "expressive", "warm"],
  },
  {
    id: "bass-reese",
    label: "Wide Reese Synth Bass",
    category: "Bass",
    gmProgram: 38,
    description:
      "Dark, wide detuned sawtooth Reese bass anchored by a clean sub fundamental for modern electronic and R&B.",
    tags: ["bass", "synth", "reese", "electronic", "rnb", "dark", "modern", "wide"],
  },
  {
    id: "bass-303",
    label: "Acid 303 Resonant Bass",
    category: "Bass",
    gmProgram: 38,
    description:
      "Classic squelchy acid bassline synth with steep resonant lowpass sweep and subtle diode overdrive.",
    tags: ["bass", "acid", "303", "electronic", "house", "squelch", "resonant"],
  },
  {
    id: "bass-acoustic",
    label: "Acoustic Bass Guitar",
    category: "Bass",
    gmProgram: 32,
    description:
      "Organic unplugged acoustic bass guitar with woody body resonance and natural fingerpicked warmth.",
    tags: ["bass", "acoustic", "folk", "unplugged", "warm", "organic"],
  },

  // Orchestral Strings (4)
  {
    id: "violin",
    label: "Expressive Solo Violin",
    category: "Orchestral",
    gmProgram: 40,
    description:
      "Lyrical solo violin with bowed attack, wood-body formants, and expressive delayed vibrato.",
    tags: ["violin", "strings", "orchestral", "folk", "emotional", "solo", "vibrato"],
  },
  {
    id: "cello",
    label: "Warm Solo Cello",
    category: "Orchestral",
    gmProgram: 42,
    description:
      "Deep, resonant solo cello with rich chest formants, gentle rosin bow texture, and warm vibrato.",
    tags: ["cello", "strings", "warm", "deep", "ballad", "cinematic", "emotional"],
  },
  {
    id: "strings-pizz",
    label: "Pizzicato Plucked Strings",
    category: "Orchestral",
    gmProgram: 45,
    description:
      "Playful finger-plucked chamber strings with crisp woody attack and tight acoustic decay.",
    tags: ["strings", "pizzicato", "plucked", "pop", "playful", "chamber", "indie"],
  },
  {
    id: "strings-chamber",
    label: "Chamber String Quartet",
    category: "Orchestral",
    gmProgram: 48,
    description:
      "Intimate four-piece chamber string ensemble with silky stereo spread and lush bowed sustain.",
    tags: [
      "strings",
      "quartet",
      "beatles",
      "taylor swift",
      "folklore",
      "intimate",
      "cinematic",
    ],
  },

  // Brass & Saxophone (4)
  {
    id: "trumpet",
    label: "Studio Solo Trumpet",
    category: "Orchestral",
    gmProgram: 56,
    description:
      "Bright, punchy studio solo trumpet with brass lip-attack bloom and focused bell resonance.",
    tags: ["trumpet", "brass", "jazz", "soul", "bright", "horn", "funk"],
  },
  {
    id: "trumpet-muted",
    label: "Harmon Muted Jazz Trumpet",
    category: "Orchestral",
    gmProgram: 59,
    description:
      "Intimate noir jazz trumpet shaped by narrow metallic Harmon mute formants and delicate air.",
    tags: ["trumpet", "muted", "miles davis", "jazz", "noir", "lofi", "intimate"],
  },
  {
    id: "sax-tenor",
    label: "Warm Tenor Saxophone",
    category: "Orchestral",
    gmProgram: 66,
    description:
      "Smoky, warm tenor saxophone with reedy attack scoop, vocal-tract formants, and smooth jazz vibrato.",
    tags: ["sax", "saxophone", "jazz", "soul", "rnb", "warm", "smooth", "solo"],
  },
  {
    id: "french-horn",
    label: "Cinematic French Horn",
    category: "Orchestral",
    gmProgram: 60,
    description:
      "Noble, warm orchestral French horn with majestic brass swell and rich low-mid bell bloom.",
    tags: ["horn", "brass", "cinematic", "epic", "warm", "orchestral"],
  },

  // Woodwinds (2)
  {
    id: "flute",
    label: "Breath Concert Flute",
    category: "Orchestral",
    gmProgram: 73,
    description:
      "Delicate concert flute combining pure sinusoidal tone with airy chiff breath articulation.",
    tags: ["flute", "woodwind", "airy", "folk", "jazz", "delicate", "bright"],
  },
  {
    id: "clarinet",
    label: "Woody Clarinet",
    category: "Orchestral",
    gmProgram: 71,
    description:
      "Warm, hollow cylindrical-bore clarinet rich in odd harmonics with gentle woody reed attack.",
    tags: ["clarinet", "woodwind", "warm", "jazz", "classical", "hollow"],
  },

  // Mallets (2)
  {
    id: "vibraphone",
    label: "Jazz Vibraphone",
    category: "Orchestral",
    gmProgram: 11,
    description:
      "Glassy jazz vibraphone with yarn-mallet strike, bell overtones, and motor-driven tremolo decay.",
    tags: ["vibraphone", "mallets", "jazz", "lofi", "neosoul", "warm", "tremolo"],
  },
  {
    id: "marimba",
    label: "Wooden Marimba",
    category: "Orchestral",
    gmProgram: 12,
    description:
      "Warm rosewood marimba with crisp percussive mallet attack, 4th-harmonic ring, and woody resonance.",
    tags: ["marimba", "mallets", "wood", "percussive", "tropical", "indie", "warm"],
  },
] as const;

// ---------------------------------------------------------------------------
// Shared synthesis utilities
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

const noiseBufferCache = new Map<number, AudioBuffer>();

function getNoiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  const sr = Math.max(8000, Math.round(ctx.sampleRate || 44100));
  const cached = noiseBufferCache.get(sr);
  if (cached) return cached;

  const length = sr * 2;
  const buf = ctx.createBuffer(1, length, sr);
  const data = buf.getChannelData(0);
  // Deterministic PRNG for consistent offline and live renders.
  let state = 0x12345678;
  for (let i = 0; i < length; i++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    data[i] = (state / 0xffffffff) * 2 - 1;
  }
  noiseBufferCache.set(sr, buf);
  return buf;
}

let warmDriveCurveCache: Float32Array<ArrayBuffer> | null = null;
function getWarmDriveCurve(): Float32Array<ArrayBuffer> {
  if (!warmDriveCurveCache) {
    const len = 512;
    const curve = new Float32Array(new ArrayBuffer(len * 4));
    for (let i = 0; i < len; i++) {
      const x = (i * 2) / (len - 1) - 1;
      curve[i] = Math.tanh((x + 0.08 * x * x) * 2.2) / Math.tanh(2.2);
    }
    warmDriveCurveCache = curve;
  }
  return warmDriveCurveCache;
}

let acidDriveCurveCache: Float32Array<ArrayBuffer> | null = null;
function getAcidDriveCurve(): Float32Array<ArrayBuffer> {
  if (!acidDriveCurveCache) {
    const len = 512;
    const curve = new Float32Array(new ArrayBuffer(len * 4));
    for (let i = 0; i < len; i++) {
      const x = (i * 2) / (len - 1) - 1;
      curve[i] = Math.tanh(x * 3.1) / Math.tanh(3.1);
    }
    acidDriveCurveCache = curve;
  }
  return acidDriveCurveCache;
}

function connectWithPan(
  ctx: BaseAudioContext,
  source: AudioNode,
  dest: AudioNode,
  pan: number,
  nodes: AudioNode[],
): void {
  if (typeof ctx.createStereoPanner === "function" && Math.abs(pan) > 0.001) {
    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), 0);
    source.connect(panner);
    panner.connect(dest);
    nodes.push(panner);
  } else {
    source.connect(dest);
  }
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
    const t = Math.max(0, Number.isFinite(ctx.currentTime) ? ctx.currentTime : 0);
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
// Basses (1-6)
// ---------------------------------------------------------------------------

/** 1. Motown P-Bass Flatwound: deep warm flatwound thump with tube warmth. */
function renderPBass(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.32));
  const attack = Math.min(0.01, dur * 0.2);
  const noteOff = at + dur;
  const release = 0.14;
  const stopTime = noteOff + release + 0.03;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, 0);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(peak, at + attack);
  const sustain = Math.max(MIN_GAIN, peak * 0.62);
  env.gain.exponentialRampToValueAtTime(sustain, at + Math.min(dur, 0.42));
  if (noteOff > at + 0.42) env.gain.setValueAtTime(sustain, noteOff);
  env.gain.exponentialRampToValueAtTime(MIN_GAIN, noteOff + release);
  env.gain.linearRampToValueAtTime(0, noteOff + release + 0.008);

  const lpf = ctx.createBiquadFilter();
  lpf.type = "lowpass";
  lpf.Q.setValueAtTime(0.85, at);
  lpf.frequency.setValueAtTime(clampFreq(Math.max(hz * 4.5, 520 + 480 * normVel), nyquist), at);
  lpf.frequency.exponentialRampToValueAtTime(
    clampFreq(Math.max(hz * 2.2, 240 + 170 * normVel), nyquist),
    at + Math.min(dur, 0.16),
  );

  const bodyBoost = ctx.createBiquadFilter();
  bodyBoost.type = "peaking";
  bodyBoost.frequency.setValueAtTime(clampFreq(115, nyquist), at);
  bodyBoost.Q.setValueAtTime(1.1, at);
  bodyBoost.gain.setValueAtTime(3.2, at);

  const shaper = ctx.createWaveShaper();
  shaper.curve = getWarmDriveCurve();
  shaper.oversample = "2x";

  const tri = ctx.createOscillator();
  tri.type = "triangle";
  tri.frequency.setValueAtTime(hz * 1.007, at);
  tri.frequency.exponentialRampToValueAtTime(hz, at + 0.022);
  const triGain = ctx.createGain();
  triGain.gain.setValueAtTime(0.75, at);

  const sine = ctx.createOscillator();
  sine.type = "sine";
  sine.frequency.setValueAtTime(hz, at);
  const sineGain = ctx.createGain();
  sineGain.gain.setValueAtTime(0.45, at);

  const saw = ctx.createOscillator();
  saw.type = "sawtooth";
  saw.frequency.setValueAtTime(hz, at);
  const sawGain = ctx.createGain();
  sawGain.gain.setValueAtTime(0.18, at);

  // Subtle flatwound finger-thump transient.
  const thumpSrc = ctx.createBufferSource();
  thumpSrc.buffer = getNoiseBuffer(ctx);
  const thumpFilter = ctx.createBiquadFilter();
  thumpFilter.type = "lowpass";
  thumpFilter.frequency.setValueAtTime(clampFreq(340, nyquist), at);
  const thumpGain = ctx.createGain();
  thumpGain.gain.setValueAtTime(0.14 * normVel, at);
  thumpGain.gain.exponentialRampToValueAtTime(MIN_GAIN, at + 0.02);

  tri.connect(triGain);
  sine.connect(sineGain);
  saw.connect(sawGain);
  thumpSrc.connect(thumpFilter);
  thumpFilter.connect(thumpGain);

  triGain.connect(shaper);
  sineGain.connect(shaper);
  sawGain.connect(shaper);
  thumpGain.connect(lpf);

  shaper.connect(lpf);
  lpf.connect(bodyBoost);
  bodyBoost.connect(env);
  env.connect(dest);

  const sources: AudioScheduledSourceNode[] = [tri, sine, saw, thumpSrc];
  const nodes: AudioNode[] = [
    tri,
    triGain,
    sine,
    sineGain,
    saw,
    sawGain,
    thumpSrc,
    thumpFilter,
    thumpGain,
    shaper,
    lpf,
    bodyBoost,
    env,
  ];

  tri.start(at);
  sine.start(at);
  saw.start(at);
  thumpSrc.start(at);

  tri.stop(stopTime);
  sine.stop(stopTime);
  saw.stop(stopTime);
  thumpSrc.stop(at + 0.03);

  return createCancelFn(ctx, sources, nodes, env, at);
}

/** 2. Jazz Bass Slap & Funk: bright snappy thumb slap with punchy filter drop. */
function renderJBass(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.31));
  const attack = 0.004;
  const noteOff = at + dur;
  const release = 0.1;
  const stopTime = noteOff + release + 0.03;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, 0);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(peak, at + attack);
  const sustain = Math.max(MIN_GAIN, peak * 0.42);
  env.gain.exponentialRampToValueAtTime(sustain, at + Math.min(dur, 0.24));
  if (noteOff > at + 0.24) env.gain.setValueAtTime(sustain, noteOff);
  env.gain.exponentialRampToValueAtTime(MIN_GAIN, noteOff + release);
  env.gain.linearRampToValueAtTime(0, noteOff + release + 0.006);

  const lpf = ctx.createBiquadFilter();
  lpf.type = "lowpass";
  lpf.Q.setValueAtTime(2.6, at);
  lpf.frequency.setValueAtTime(clampFreq(2400 + 2400 * normVel, nyquist), at);
  lpf.frequency.exponentialRampToValueAtTime(
    clampFreq(Math.max(hz * 3.2, 620 + 520 * normVel), nyquist),
    at + Math.min(dur, 0.095),
  );

  const midScoop = ctx.createBiquadFilter();
  midScoop.type = "peaking";
  midScoop.frequency.setValueAtTime(clampFreq(460, nyquist), at);
  midScoop.Q.setValueAtTime(1.4, at);
  midScoop.gain.setValueAtTime(-3.5, at);

  const saw = ctx.createOscillator();
  saw.type = "sawtooth";
  saw.frequency.setValueAtTime(hz * 1.018, at);
  saw.frequency.exponentialRampToValueAtTime(hz, at + 0.018);
  const sawGain = ctx.createGain();
  sawGain.gain.setValueAtTime(0.5, at);

  const square = ctx.createOscillator();
  square.type = "square";
  square.frequency.setValueAtTime(hz, at);
  const squareGain = ctx.createGain();
  squareGain.gain.setValueAtTime(0.22, at);

  const tri = ctx.createOscillator();
  tri.type = "triangle";
  tri.frequency.setValueAtTime(hz, at);
  const triGain = ctx.createGain();
  triGain.gain.setValueAtTime(0.55, at);

  // Metallic thumb-slap fret click.
  const slapSrc = ctx.createBufferSource();
  slapSrc.buffer = getNoiseBuffer(ctx);
  const slapBp = ctx.createBiquadFilter();
  slapBp.type = "bandpass";
  slapBp.frequency.setValueAtTime(clampFreq(2400 + 800 * normVel, nyquist), at);
  slapBp.Q.setValueAtTime(1.8, at);
  const slapGain = ctx.createGain();
  slapGain.gain.setValueAtTime(0.32 * normVel, at);
  slapGain.gain.exponentialRampToValueAtTime(MIN_GAIN, at + 0.022);

  saw.connect(sawGain);
  square.connect(squareGain);
  tri.connect(triGain);
  slapSrc.connect(slapBp);
  slapBp.connect(slapGain);

  sawGain.connect(lpf);
  squareGain.connect(lpf);
  triGain.connect(lpf);
  lpf.connect(midScoop);
  midScoop.connect(env);
  slapGain.connect(env);
  env.connect(dest);

  const sources: AudioScheduledSourceNode[] = [saw, square, tri, slapSrc];
  const nodes: AudioNode[] = [
    saw,
    sawGain,
    square,
    squareGain,
    tri,
    triGain,
    slapSrc,
    slapBp,
    slapGain,
    lpf,
    midScoop,
    env,
  ];

  saw.start(at);
  square.start(at);
  tri.start(at);
  slapSrc.start(at);

  saw.stop(stopTime);
  square.stop(stopTime);
  tri.stop(stopTime);
  slapSrc.stop(at + 0.03);

  return createCancelFn(ctx, sources, nodes, env, at);
}

/** 3. Fretless Mwah Bass: singing mid-formant bloom, pitch scoop, gentle vibrato. */
function renderFretlessBass(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.31));
  const attack = Math.min(0.028, dur * 0.3);
  const noteOff = at + dur;
  const release = 0.22;
  const stopTime = noteOff + release + 0.03;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, 0);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(peak, at + attack);
  const sustain = Math.max(MIN_GAIN, peak * 0.72);
  env.gain.exponentialRampToValueAtTime(sustain, at + Math.min(dur, 0.45));
  if (noteOff > at + 0.45) env.gain.setValueAtTime(sustain, noteOff);
  env.gain.exponentialRampToValueAtTime(MIN_GAIN, noteOff + release);
  env.gain.linearRampToValueAtTime(0, noteOff + release + 0.008);

  // Fretless singing "mwah" peaking resonance blooming after attack.
  const mwah = ctx.createBiquadFilter();
  mwah.type = "peaking";
  mwah.Q.setValueAtTime(3.2, at);
  mwah.frequency.setValueAtTime(clampFreq(Math.max(hz * 4.2, 620), nyquist), at);
  mwah.frequency.exponentialRampToValueAtTime(
    clampFreq(Math.max(hz * 5.8, 920 + 360 * normVel), nyquist),
    at + Math.min(dur * 0.55, 0.14),
  );
  mwah.gain.setValueAtTime(1.5, at);
  mwah.gain.linearRampToValueAtTime(6.5, at + Math.min(dur * 0.45, 0.12));
  mwah.gain.linearRampToValueAtTime(3.0, at + Math.min(dur, 0.45));

  const lpf = ctx.createBiquadFilter();
  lpf.type = "lowpass";
  lpf.Q.setValueAtTime(1.0, at);
  lpf.frequency.setValueAtTime(clampFreq(Math.max(hz * 6, 1300 + 800 * normVel), nyquist), at);

  const tri = ctx.createOscillator();
  tri.type = "triangle";
  tri.frequency.setValueAtTime(hz * 0.99, at);
  tri.frequency.exponentialRampToValueAtTime(hz, at + Math.min(0.055, dur * 0.3));
  const triGain = ctx.createGain();
  triGain.gain.setValueAtTime(0.62, at);

  const saw = ctx.createOscillator();
  saw.type = "sawtooth";
  saw.frequency.setValueAtTime(hz * 0.99, at);
  saw.frequency.exponentialRampToValueAtTime(hz, at + Math.min(0.055, dur * 0.3));
  const sawGain = ctx.createGain();
  sawGain.gain.setValueAtTime(0.32, at);

  const harmonic = ctx.createOscillator();
  harmonic.type = "sine";
  harmonic.frequency.setValueAtTime(hz * 2, at);
  const harmonicGain = ctx.createGain();
  harmonicGain.gain.setValueAtTime(0.18, at);

  // Subtle delayed vibrato on sustained notes.
  const vib = ctx.createOscillator();
  vib.type = "sine";
  vib.frequency.setValueAtTime(4.8, at);
  const vibDepth = ctx.createGain();
  vibDepth.gain.setValueAtTime(0, at);
  vibDepth.gain.setValueAtTime(0, at + Math.min(0.14, dur * 0.4));
  vibDepth.gain.linearRampToValueAtTime(8, at + Math.min(0.38, dur));
  vib.connect(vibDepth);
  vibDepth.connect(tri.detune);
  vibDepth.connect(saw.detune);

  tri.connect(triGain);
  saw.connect(sawGain);
  harmonic.connect(harmonicGain);
  triGain.connect(mwah);
  sawGain.connect(mwah);
  harmonicGain.connect(mwah);
  mwah.connect(lpf);
  lpf.connect(env);
  env.connect(dest);

  const sources: AudioScheduledSourceNode[] = [tri, saw, harmonic, vib];
  const nodes: AudioNode[] = [
    tri,
    triGain,
    saw,
    sawGain,
    harmonic,
    harmonicGain,
    vib,
    vibDepth,
    mwah,
    lpf,
    env,
  ];

  tri.start(at);
  saw.start(at);
  harmonic.start(at);
  vib.start(at);

  tri.stop(stopTime);
  saw.stop(stopTime);
  harmonic.stop(stopTime);
  vib.stop(stopTime);

  return createCancelFn(ctx, sources, nodes, env, at);
}

/** 4. Wide Reese Synth Bass: detuned stereo saws + clean mono sub + dark LPF. */
function renderReeseBass(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.3));
  const attack = Math.min(0.025, dur * 0.25);
  const noteOff = at + dur;
  const release = 0.2;
  const stopTime = noteOff + release + 0.03;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, 0);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(peak, at + attack);
  const sustain = Math.max(MIN_GAIN, peak * 0.88);
  env.gain.setValueAtTime(sustain, Math.max(at + attack + 0.005, noteOff));
  env.gain.exponentialRampToValueAtTime(MIN_GAIN, noteOff + release);
  env.gain.linearRampToValueAtTime(0, noteOff + release + 0.008);

  const lpf = ctx.createBiquadFilter();
  lpf.type = "lowpass";
  lpf.Q.setValueAtTime(1.8, at);
  const baseCut = clampFreq(Math.max(hz * 3.5, 360 + 540 * normVel), nyquist);
  lpf.frequency.setValueAtTime(clampFreq(baseCut * 1.45, nyquist), at);
  lpf.frequency.exponentialRampToValueAtTime(baseCut, at + Math.min(dur, 0.25));

  // Slow Reese filter movement.
  const lfo = ctx.createOscillator();
  lfo.type = "sine";
  lfo.frequency.setValueAtTime(0.95, at);
  const lfoDepth = ctx.createGain();
  lfoDepth.gain.setValueAtTime(baseCut * 0.22, at);
  lfo.connect(lfoDepth);
  lfoDepth.connect(lpf.frequency);

  const shaper = ctx.createWaveShaper();
  shaper.curve = getWarmDriveCurve();
  shaper.oversample = "2x";

  const sawBus = ctx.createGain();
  sawBus.gain.setValueAtTime(0.42, at);

  const detunes = [-15, 0, 15];
  const pans = [-0.55, 0, 0.55];
  const sources: AudioScheduledSourceNode[] = [lfo];
  const nodes: AudioNode[] = [lfo, lfoDepth, sawBus, shaper, lpf, env];

  for (let i = 0; i < detunes.length; i++) {
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(hz, at);
    osc.detune.setValueAtTime(detunes[i], at);
    connectWithPan(ctx, osc, sawBus, pans[i], nodes);
    osc.start(at);
    osc.stop(stopTime);
    sources.push(osc);
    nodes.push(osc);
  }

  // Clean mono sub sine for solid low-end foundation.
  const sub = ctx.createOscillator();
  sub.type = "sine";
  sub.frequency.setValueAtTime(hz, at);
  const subGain = ctx.createGain();
  subGain.gain.setValueAtTime(0.58, at);
  sub.connect(subGain);
  subGain.connect(env);
  sub.start(at);
  sub.stop(stopTime);
  sources.push(sub);
  nodes.push(sub, subGain);

  sawBus.connect(shaper);
  shaper.connect(lpf);
  lpf.connect(env);
  env.connect(dest);

  lfo.start(at);
  lfo.stop(stopTime);

  return createCancelFn(ctx, sources, nodes, env, at);
}

/** 5. Acid 303 Resonant Bass: steep resonant squelch sweep + diode overdrive. */
function renderAcid303Bass(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.28));
  const attack = 0.005;
  const noteOff = at + dur;
  const release = 0.09;
  const stopTime = noteOff + release + 0.03;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, 0);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(peak, at + attack);
  const sustain = Math.max(MIN_GAIN, peak * 0.55);
  env.gain.exponentialRampToValueAtTime(sustain, at + Math.min(dur, 0.22));
  if (noteOff > at + 0.22) env.gain.setValueAtTime(sustain, noteOff);
  env.gain.exponentialRampToValueAtTime(MIN_GAIN, noteOff + release);
  env.gain.linearRampToValueAtTime(0, noteOff + release + 0.006);

  // Two cascaded lowpass filters for a steep 303-style resonant squelch.
  const startCut = clampFreq(Math.max(hz * 8, 2200 + 3400 * normVel), nyquist);
  const endCut = clampFreq(Math.max(hz * 1.8, 180 + 180 * normVel), nyquist);
  const sweepDur = Math.min(Math.max(0.08, dur * 0.8), 0.24);

  const lpf1 = ctx.createBiquadFilter();
  lpf1.type = "lowpass";
  lpf1.Q.setValueAtTime(9.5 + 3.5 * normVel, at);
  lpf1.frequency.setValueAtTime(startCut, at);
  lpf1.frequency.exponentialRampToValueAtTime(endCut, at + sweepDur);

  const lpf2 = ctx.createBiquadFilter();
  lpf2.type = "lowpass";
  lpf2.Q.setValueAtTime(1.4, at);
  lpf2.frequency.setValueAtTime(clampFreq(startCut * 1.15, nyquist), at);
  lpf2.frequency.exponentialRampToValueAtTime(clampFreq(endCut * 1.5, nyquist), at + sweepDur);

  const shaper = ctx.createWaveShaper();
  shaper.curve = getAcidDriveCurve();
  shaper.oversample = "2x";

  const saw = ctx.createOscillator();
  saw.type = "sawtooth";
  saw.frequency.setValueAtTime(hz, at);
  const sawGain = ctx.createGain();
  sawGain.gain.setValueAtTime(0.68, at);

  const sq = ctx.createOscillator();
  sq.type = "square";
  sq.frequency.setValueAtTime(hz, at);
  const sqGain = ctx.createGain();
  sqGain.gain.setValueAtTime(0.24, at);

  saw.connect(sawGain);
  sq.connect(sqGain);
  sawGain.connect(lpf1);
  sqGain.connect(lpf1);
  lpf1.connect(lpf2);
  lpf2.connect(shaper);
  shaper.connect(env);
  env.connect(dest);

  const sources: AudioScheduledSourceNode[] = [saw, sq];
  const nodes: AudioNode[] = [saw, sawGain, sq, sqGain, lpf1, lpf2, shaper, env];

  saw.start(at);
  sq.start(at);
  saw.stop(stopTime);
  sq.stop(stopTime);

  return createCancelFn(ctx, sources, nodes, env, at);
}

/** 6. Acoustic Bass Guitar: woody body resonances and organic fingerpluck decay. */
function renderAcousticBass(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.32));
  const attack = 0.008;
  const decayEnd = at + Math.min(dur, 0.95);
  const noteOff = at + dur;
  const release = 0.2;
  const stopTime = noteOff + release + 0.03;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, 0);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(peak, at + attack);
  const sustain = Math.max(MIN_GAIN, peak * 0.26);
  env.gain.exponentialRampToValueAtTime(sustain, decayEnd);
  if (noteOff > decayEnd) env.gain.setValueAtTime(sustain, noteOff);
  env.gain.exponentialRampToValueAtTime(MIN_GAIN, noteOff + release);
  env.gain.linearRampToValueAtTime(0, noteOff + release + 0.008);

  const lpf = ctx.createBiquadFilter();
  lpf.type = "lowpass";
  lpf.Q.setValueAtTime(0.8, at);
  lpf.frequency.setValueAtTime(clampFreq(Math.max(hz * 6, 950 + 850 * normVel), nyquist), at);
  lpf.frequency.exponentialRampToValueAtTime(
    clampFreq(Math.max(hz * 2.4, 340 + 180 * normVel), nyquist),
    at + Math.min(dur, 0.28),
  );

  const bodyLow = ctx.createBiquadFilter();
  bodyLow.type = "peaking";
  bodyLow.frequency.setValueAtTime(clampFreq(110, nyquist), at);
  bodyLow.Q.setValueAtTime(1.8, at);
  bodyLow.gain.setValueAtTime(4.0, at);

  const bodyWood = ctx.createBiquadFilter();
  bodyWood.type = "peaking";
  bodyWood.frequency.setValueAtTime(clampFreq(275, nyquist), at);
  bodyWood.Q.setValueAtTime(2.2, at);
  bodyWood.gain.setValueAtTime(2.8, at);

  const tri = ctx.createOscillator();
  tri.type = "triangle";
  tri.frequency.setValueAtTime(hz, at);
  const triGain = ctx.createGain();
  triGain.gain.setValueAtTime(0.68, at);

  const sine = ctx.createOscillator();
  sine.type = "sine";
  sine.frequency.setValueAtTime(hz, at);
  const sineGain = ctx.createGain();
  sineGain.gain.setValueAtTime(0.38, at);

  const saw = ctx.createOscillator();
  saw.type = "sawtooth";
  saw.frequency.setValueAtTime(hz, at);
  const sawGain = ctx.createGain();
  sawGain.gain.setValueAtTime(0.24, at);

  // Woody finger-pluck transient.
  const pluckSrc = ctx.createBufferSource();
  pluckSrc.buffer = getNoiseBuffer(ctx);
  const pluckBp = ctx.createBiquadFilter();
  pluckBp.type = "bandpass";
  pluckBp.frequency.setValueAtTime(clampFreq(650, nyquist), at);
  pluckBp.Q.setValueAtTime(1.4, at);
  const pluckGain = ctx.createGain();
  pluckGain.gain.setValueAtTime(0.22 * normVel, at);
  pluckGain.gain.exponentialRampToValueAtTime(MIN_GAIN, at + 0.025);

  tri.connect(triGain);
  sine.connect(sineGain);
  saw.connect(sawGain);
  pluckSrc.connect(pluckBp);
  pluckBp.connect(pluckGain);

  triGain.connect(lpf);
  sineGain.connect(lpf);
  sawGain.connect(lpf);
  pluckGain.connect(bodyWood);

  lpf.connect(bodyLow);
  bodyLow.connect(bodyWood);
  bodyWood.connect(env);
  env.connect(dest);

  const sources: AudioScheduledSourceNode[] = [tri, sine, saw, pluckSrc];
  const nodes: AudioNode[] = [
    tri,
    triGain,
    sine,
    sineGain,
    saw,
    sawGain,
    pluckSrc,
    pluckBp,
    pluckGain,
    lpf,
    bodyLow,
    bodyWood,
    env,
  ];

  tri.start(at);
  sine.start(at);
  saw.start(at);
  pluckSrc.start(at);

  tri.stop(stopTime);
  sine.stop(stopTime);
  saw.stop(stopTime);
  pluckSrc.stop(at + 0.035);

  return createCancelFn(ctx, sources, nodes, env, at);
}

// ---------------------------------------------------------------------------
// Orchestral Strings (7-10)
// ---------------------------------------------------------------------------

/** 7. Expressive Solo Violin: bowed vibrato + wood/bridge formants + rosin air. */
function renderViolin(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.25));
  const attack = Math.min(0.085, dur * 0.4);
  const noteOff = at + dur;
  const release = 0.24;
  const stopTime = noteOff + release + 0.03;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, 0);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(peak, at + attack);
  const sustain = Math.max(MIN_GAIN, peak * 0.86);
  env.gain.linearRampToValueAtTime(sustain, Math.max(at + attack + 0.01, noteOff));
  env.gain.exponentialRampToValueAtTime(MIN_GAIN, noteOff + release);
  env.gain.linearRampToValueAtTime(0, noteOff + release + 0.008);

  const saw = ctx.createOscillator();
  saw.type = "sawtooth";
  saw.frequency.setValueAtTime(hz, at);
  const sawGain = ctx.createGain();
  sawGain.gain.setValueAtTime(0.68, at);

  const tri = ctx.createOscillator();
  tri.type = "triangle";
  tri.frequency.setValueAtTime(hz, at);
  tri.detune.setValueAtTime(3.5, at);
  const triGain = ctx.createGain();
  triGain.gain.setValueAtTime(0.28, at);

  // Expressive delayed vibrato.
  const vib = ctx.createOscillator();
  vib.type = "sine";
  vib.frequency.setValueAtTime(5.6, at);
  const vibDepth = ctx.createGain();
  const vibDelay = Math.min(0.13, dur * 0.35);
  vibDepth.gain.setValueAtTime(0, at);
  vibDepth.gain.setValueAtTime(0, at + vibDelay);
  vibDepth.gain.linearRampToValueAtTime(16, at + Math.min(dur, vibDelay + 0.24));
  vib.connect(vibDepth);
  vibDepth.connect(saw.detune);
  vibDepth.connect(tri.detune);

  // Violin body formants.
  const f1 = ctx.createBiquadFilter();
  f1.type = "peaking";
  f1.frequency.setValueAtTime(clampFreq(480, nyquist), at);
  f1.Q.setValueAtTime(2.4, at);
  f1.gain.setValueAtTime(4.5, at);

  const f2 = ctx.createBiquadFilter();
  f2.type = "peaking";
  f2.frequency.setValueAtTime(clampFreq(1150, nyquist), at);
  f2.Q.setValueAtTime(2.6, at);
  f2.gain.setValueAtTime(3.0, at);

  const f3 = ctx.createBiquadFilter();
  f3.type = "peaking";
  f3.frequency.setValueAtTime(clampFreq(2850, nyquist), at);
  f3.Q.setValueAtTime(2.8, at);
  f3.gain.setValueAtTime(3.8, at);

  const lpf = ctx.createBiquadFilter();
  lpf.type = "lowpass";
  lpf.Q.setValueAtTime(0.7, at);
  lpf.frequency.setValueAtTime(clampFreq(3400 + 2800 * normVel, nyquist), at);

  // Subtle bow rosin friction.
  const rosinSrc = ctx.createBufferSource();
  rosinSrc.buffer = getNoiseBuffer(ctx);
  rosinSrc.loop = true;
  const rosinBp = ctx.createBiquadFilter();
  rosinBp.type = "bandpass";
  rosinBp.frequency.setValueAtTime(clampFreq(3400, nyquist), at);
  rosinBp.Q.setValueAtTime(2.2, at);
  const rosinGain = ctx.createGain();
  rosinGain.gain.setValueAtTime(0.032 * normVel, at);

  saw.connect(sawGain);
  tri.connect(triGain);
  rosinSrc.connect(rosinBp);
  rosinBp.connect(rosinGain);

  sawGain.connect(f1);
  triGain.connect(f1);
  rosinGain.connect(f3);

  f1.connect(f2);
  f2.connect(f3);
  f3.connect(lpf);
  lpf.connect(env);
  env.connect(dest);

  const sources: AudioScheduledSourceNode[] = [saw, tri, vib, rosinSrc];
  const nodes: AudioNode[] = [
    saw,
    sawGain,
    tri,
    triGain,
    vib,
    vibDepth,
    rosinSrc,
    rosinBp,
    rosinGain,
    f1,
    f2,
    f3,
    lpf,
    env,
  ];

  saw.start(at);
  tri.start(at);
  vib.start(at);
  rosinSrc.start(at);

  saw.stop(stopTime);
  tri.stop(stopTime);
  vib.stop(stopTime);
  rosinSrc.stop(stopTime);

  return createCancelFn(ctx, sources, nodes, env, at);
}

/** 8. Warm Solo Cello: deep bowed formants, chest resonance, rich vibrato. */
function renderCello(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.28));
  const attack = Math.min(0.11, dur * 0.42);
  const noteOff = at + dur;
  const release = 0.28;
  const stopTime = noteOff + release + 0.03;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, 0);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(peak, at + attack);
  const sustain = Math.max(MIN_GAIN, peak * 0.88);
  env.gain.linearRampToValueAtTime(sustain, Math.max(at + attack + 0.01, noteOff));
  env.gain.exponentialRampToValueAtTime(MIN_GAIN, noteOff + release);
  env.gain.linearRampToValueAtTime(0, noteOff + release + 0.008);

  const saw = ctx.createOscillator();
  saw.type = "sawtooth";
  saw.frequency.setValueAtTime(hz, at);
  const sawGain = ctx.createGain();
  sawGain.gain.setValueAtTime(0.64, at);

  const tri = ctx.createOscillator();
  tri.type = "triangle";
  tri.frequency.setValueAtTime(hz, at);
  tri.detune.setValueAtTime(-3, at);
  const triGain = ctx.createGain();
  triGain.gain.setValueAtTime(0.42, at);

  const vib = ctx.createOscillator();
  vib.type = "sine";
  vib.frequency.setValueAtTime(4.7, at);
  const vibDepth = ctx.createGain();
  const vibDelay = Math.min(0.15, dur * 0.35);
  vibDepth.gain.setValueAtTime(0, at);
  vibDepth.gain.setValueAtTime(0, at + vibDelay);
  vibDepth.gain.linearRampToValueAtTime(14, at + Math.min(dur, vibDelay + 0.26));
  vib.connect(vibDepth);
  vibDepth.connect(saw.detune);
  vibDepth.connect(tri.detune);

  // Cello body formants (chest, wood, presence).
  const f1 = ctx.createBiquadFilter();
  f1.type = "peaking";
  f1.frequency.setValueAtTime(clampFreq(235, nyquist), at);
  f1.Q.setValueAtTime(2.0, at);
  f1.gain.setValueAtTime(5.0, at);

  const f2 = ctx.createBiquadFilter();
  f2.type = "peaking";
  f2.frequency.setValueAtTime(clampFreq(560, nyquist), at);
  f2.Q.setValueAtTime(2.2, at);
  f2.gain.setValueAtTime(3.4, at);

  const f3 = ctx.createBiquadFilter();
  f3.type = "peaking";
  f3.frequency.setValueAtTime(clampFreq(1480, nyquist), at);
  f3.Q.setValueAtTime(2.4, at);
  f3.gain.setValueAtTime(2.5, at);

  const lpf = ctx.createBiquadFilter();
  lpf.type = "lowpass";
  lpf.Q.setValueAtTime(0.75, at);
  lpf.frequency.setValueAtTime(clampFreq(1900 + 1800 * normVel, nyquist), at);

  const rosinSrc = ctx.createBufferSource();
  rosinSrc.buffer = getNoiseBuffer(ctx);
  rosinSrc.loop = true;
  const rosinBp = ctx.createBiquadFilter();
  rosinBp.type = "bandpass";
  rosinBp.frequency.setValueAtTime(clampFreq(1850, nyquist), at);
  rosinBp.Q.setValueAtTime(2.0, at);
  const rosinGain = ctx.createGain();
  rosinGain.gain.setValueAtTime(0.028 * normVel, at);

  saw.connect(sawGain);
  tri.connect(triGain);
  rosinSrc.connect(rosinBp);
  rosinBp.connect(rosinGain);

  sawGain.connect(f1);
  triGain.connect(f1);
  rosinGain.connect(f3);

  f1.connect(f2);
  f2.connect(f3);
  f3.connect(lpf);
  lpf.connect(env);
  env.connect(dest);

  const sources: AudioScheduledSourceNode[] = [saw, tri, vib, rosinSrc];
  const nodes: AudioNode[] = [
    saw,
    sawGain,
    tri,
    triGain,
    vib,
    vibDepth,
    rosinSrc,
    rosinBp,
    rosinGain,
    f1,
    f2,
    f3,
    lpf,
    env,
  ];

  saw.start(at);
  tri.start(at);
  vib.start(at);
  rosinSrc.start(at);

  saw.stop(stopTime);
  tri.stop(stopTime);
  vib.stop(stopTime);
  rosinSrc.stop(stopTime);

  return createCancelFn(ctx, sources, nodes, env, at);
}

/** 9. Pizzicato Plucked Strings: crisp woody finger-pluck with short decay. */
function renderPizzicatoStrings(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.3));
  const attack = 0.004;
  const decayTime = Math.min(Math.max(0.18, dur), 0.42);
  const stopTime = at + decayTime + 0.05;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, 0);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(peak, at + attack);
  env.gain.exponentialRampToValueAtTime(MIN_GAIN, at + decayTime);
  env.gain.linearRampToValueAtTime(0, at + decayTime + 0.008);

  const lpf = ctx.createBiquadFilter();
  lpf.type = "lowpass";
  lpf.Q.setValueAtTime(1.1, at);
  lpf.frequency.setValueAtTime(clampFreq(Math.max(hz * 6.5, 2000 + 1800 * normVel), nyquist), at);
  lpf.frequency.exponentialRampToValueAtTime(
    clampFreq(Math.max(hz * 2.1, 460 + 260 * normVel), nyquist),
    at + Math.min(decayTime, 0.12),
  );

  const body = ctx.createBiquadFilter();
  body.type = "peaking";
  body.frequency.setValueAtTime(clampFreq(390, nyquist), at);
  body.Q.setValueAtTime(2.0, at);
  body.gain.setValueAtTime(3.6, at);

  const tri = ctx.createOscillator();
  tri.type = "triangle";
  tri.frequency.setValueAtTime(hz, at);
  tri.detune.setValueAtTime(-3, at);
  const triGain = ctx.createGain();
  triGain.gain.setValueAtTime(0.65, at);

  const saw = ctx.createOscillator();
  saw.type = "sawtooth";
  saw.frequency.setValueAtTime(hz, at);
  saw.detune.setValueAtTime(3.5, at);
  const sawGain = ctx.createGain();
  sawGain.gain.setValueAtTime(0.35, at);

  const pluckSrc = ctx.createBufferSource();
  pluckSrc.buffer = getNoiseBuffer(ctx);
  const pluckBp = ctx.createBiquadFilter();
  pluckBp.type = "bandpass";
  pluckBp.frequency.setValueAtTime(clampFreq(1350, nyquist), at);
  pluckBp.Q.setValueAtTime(1.6, at);
  const pluckGain = ctx.createGain();
  pluckGain.gain.setValueAtTime(0.24 * normVel, at);
  pluckGain.gain.exponentialRampToValueAtTime(MIN_GAIN, at + 0.018);

  tri.connect(triGain);
  saw.connect(sawGain);
  pluckSrc.connect(pluckBp);
  pluckBp.connect(pluckGain);

  triGain.connect(lpf);
  sawGain.connect(lpf);
  pluckGain.connect(body);
  lpf.connect(body);
  body.connect(env);
  env.connect(dest);

  const sources: AudioScheduledSourceNode[] = [tri, saw, pluckSrc];
  const nodes: AudioNode[] = [
    tri,
    triGain,
    saw,
    sawGain,
    pluckSrc,
    pluckBp,
    pluckGain,
    lpf,
    body,
    env,
  ];

  tri.start(at);
  saw.start(at);
  pluckSrc.start(at);

  tri.stop(stopTime);
  saw.stop(stopTime);
  pluckSrc.stop(at + 0.028);

  return createCancelFn(ctx, sources, nodes, env, at);
}

/** 10. Chamber String Quartet: 4-voice intimate ensemble with stereo spread. */
function renderChamberStrings(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.24));
  const attack = Math.min(0.13, dur * 0.45);
  const noteOff = at + dur;
  const release = 0.36;
  const stopTime = noteOff + release + 0.03;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, 0);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(peak, at + attack);
  const sustain = Math.max(MIN_GAIN, peak * 0.88);
  env.gain.linearRampToValueAtTime(sustain, Math.max(at + attack + 0.01, noteOff));
  env.gain.exponentialRampToValueAtTime(MIN_GAIN, noteOff + release);
  env.gain.linearRampToValueAtTime(0, noteOff + release + 0.008);

  const body = ctx.createBiquadFilter();
  body.type = "peaking";
  body.frequency.setValueAtTime(clampFreq(520, nyquist), at);
  body.Q.setValueAtTime(1.5, at);
  body.gain.setValueAtTime(3.2, at);

  const silk = ctx.createBiquadFilter();
  silk.type = "lowpass";
  silk.Q.setValueAtTime(0.7, at);
  silk.frequency.setValueAtTime(clampFreq(2400 + 2100 * normVel, nyquist), at);

  const vib = ctx.createOscillator();
  vib.type = "sine";
  vib.frequency.setValueAtTime(4.6, at);
  const vibDepth = ctx.createGain();
  vibDepth.gain.setValueAtTime(0, at);
  vibDepth.gain.linearRampToValueAtTime(9, at + Math.min(dur, 0.32));
  vib.connect(vibDepth);

  const detunes = [-10, -3.5, 4, 11];
  const pans = [-0.5, -0.18, 0.18, 0.5];
  const types: OscillatorType[] = ["sawtooth", "triangle", "sawtooth", "sawtooth"];
  const gains = [0.27, 0.32, 0.27, 0.24];

  const sources: AudioScheduledSourceNode[] = [vib];
  const nodes: AudioNode[] = [vib, vibDepth, body, silk, env];

  for (let i = 0; i < detunes.length; i++) {
    const osc = ctx.createOscillator();
    osc.type = types[i];
    osc.frequency.setValueAtTime(hz, at);
    osc.detune.setValueAtTime(detunes[i], at);
    if (i === 0 || i === 2) {
      vibDepth.connect(osc.detune);
    }
    const g = ctx.createGain();
    g.gain.setValueAtTime(gains[i], at);
    osc.connect(g);
    connectWithPan(ctx, g, body, pans[i], nodes);
    osc.start(at);
    osc.stop(stopTime);
    sources.push(osc);
    nodes.push(osc, g);
  }

  body.connect(silk);
  silk.connect(env);
  env.connect(dest);

  vib.start(at);
  vib.stop(stopTime);

  return createCancelFn(ctx, sources, nodes, env, at);
}

// ---------------------------------------------------------------------------
// Brass & Saxophone (11-14)
// ---------------------------------------------------------------------------

/** 11. Studio Solo Trumpet: brass lip-attack filter envelope + bell formant. */
function renderTrumpet(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.27));
  const attack = Math.min(0.032, dur * 0.3);
  const noteOff = at + dur;
  const release = 0.14;
  const stopTime = noteOff + release + 0.03;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, 0);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(peak, at + attack);
  const sustain = Math.max(MIN_GAIN, peak * 0.85);
  env.gain.linearRampToValueAtTime(sustain, Math.max(at + attack + 0.01, noteOff));
  env.gain.exponentialRampToValueAtTime(MIN_GAIN, noteOff + release);
  env.gain.linearRampToValueAtTime(0, noteOff + release + 0.008);

  // Brass lip-attack filter bloom.
  const lpf = ctx.createBiquadFilter();
  lpf.type = "lowpass";
  lpf.Q.setValueAtTime(1.5, at);
  const openCut = clampFreq(Math.max(hz * 6.5, 2400 + 2800 * normVel), nyquist);
  const holdCut = clampFreq(Math.max(hz * 4.5, 1650 + 1800 * normVel), nyquist);
  lpf.frequency.setValueAtTime(clampFreq(Math.max(hz * 1.4, 420), nyquist), at);
  lpf.frequency.exponentialRampToValueAtTime(openCut, at + Math.min(0.055, dur * 0.4));
  lpf.frequency.exponentialRampToValueAtTime(holdCut, at + Math.min(0.22, dur));

  const bell = ctx.createBiquadFilter();
  bell.type = "peaking";
  bell.frequency.setValueAtTime(clampFreq(1250, nyquist), at);
  bell.Q.setValueAtTime(2.0, at);
  bell.gain.setValueAtTime(4.5, at);

  const saw1 = ctx.createOscillator();
  saw1.type = "sawtooth";
  saw1.frequency.setValueAtTime(hz * 1.006, at);
  saw1.frequency.exponentialRampToValueAtTime(hz, at + 0.025);
  const saw1Gain = ctx.createGain();
  saw1Gain.gain.setValueAtTime(0.62, at);

  const saw2 = ctx.createOscillator();
  saw2.type = "sawtooth";
  saw2.frequency.setValueAtTime(hz, at);
  saw2.detune.setValueAtTime(4.5, at);
  const saw2Gain = ctx.createGain();
  saw2Gain.gain.setValueAtTime(0.32, at);

  const vib = ctx.createOscillator();
  vib.type = "sine";
  vib.frequency.setValueAtTime(5.4, at);
  const vibDepth = ctx.createGain();
  const vibDelay = Math.min(0.16, dur * 0.4);
  vibDepth.gain.setValueAtTime(0, at);
  vibDepth.gain.setValueAtTime(0, at + vibDelay);
  vibDepth.gain.linearRampToValueAtTime(11, at + Math.min(dur, vibDelay + 0.25));
  vib.connect(vibDepth);
  vibDepth.connect(saw1.detune);
  vibDepth.connect(saw2.detune);

  saw1.connect(saw1Gain);
  saw2.connect(saw2Gain);
  saw1Gain.connect(lpf);
  saw2Gain.connect(lpf);
  lpf.connect(bell);
  bell.connect(env);
  env.connect(dest);

  const sources: AudioScheduledSourceNode[] = [saw1, saw2, vib];
  const nodes: AudioNode[] = [saw1, saw1Gain, saw2, saw2Gain, vib, vibDepth, lpf, bell, env];

  saw1.start(at);
  saw2.start(at);
  vib.start(at);

  saw1.stop(stopTime);
  saw2.stop(stopTime);
  vib.stop(stopTime);

  return createCancelFn(ctx, sources, nodes, env, at);
}

/** 12. Harmon Muted Jazz Trumpet: narrow nasal metallic mute formants + noir air. */
function renderMutedTrumpet(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.26));
  const attack = Math.min(0.036, dur * 0.3);
  const noteOff = at + dur;
  const release = 0.16;
  const stopTime = noteOff + release + 0.03;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, 0);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(peak, at + attack);
  const sustain = Math.max(MIN_GAIN, peak * 0.8);
  env.gain.linearRampToValueAtTime(sustain, Math.max(at + attack + 0.01, noteOff));
  env.gain.exponentialRampToValueAtTime(MIN_GAIN, noteOff + release);
  env.gain.linearRampToValueAtTime(0, noteOff + release + 0.008);

  const hpf = ctx.createBiquadFilter();
  hpf.type = "highpass";
  hpf.frequency.setValueAtTime(clampFreq(Math.min(540, hz * 1.15), nyquist), at);
  hpf.Q.setValueAtTime(0.9, at);

  // Harmon mute nasal metallic resonances.
  const mute1 = ctx.createBiquadFilter();
  mute1.type = "peaking";
  mute1.frequency.setValueAtTime(clampFreq(1850, nyquist), at);
  mute1.Q.setValueAtTime(4.2, at);
  mute1.gain.setValueAtTime(7.5, at);

  const mute2 = ctx.createBiquadFilter();
  mute2.type = "peaking";
  mute2.frequency.setValueAtTime(clampFreq(3250, nyquist), at);
  mute2.Q.setValueAtTime(4.8, at);
  mute2.gain.setValueAtTime(5.5, at);

  const lpf = ctx.createBiquadFilter();
  lpf.type = "lowpass";
  lpf.Q.setValueAtTime(1.1, at);
  lpf.frequency.setValueAtTime(clampFreq(1200, nyquist), at);
  lpf.frequency.exponentialRampToValueAtTime(
    clampFreq(3200 + 1800 * normVel, nyquist),
    at + Math.min(0.06, dur * 0.4),
  );

  const saw = ctx.createOscillator();
  saw.type = "sawtooth";
  saw.frequency.setValueAtTime(hz, at);
  const sawGain = ctx.createGain();
  sawGain.gain.setValueAtTime(0.65, at);

  const sq = ctx.createOscillator();
  sq.type = "square";
  sq.frequency.setValueAtTime(hz, at);
  sq.detune.setValueAtTime(3, at);
  const sqGain = ctx.createGain();
  sqGain.gain.setValueAtTime(0.24, at);

  // Intimate airy breath hiss.
  const airSrc = ctx.createBufferSource();
  airSrc.buffer = getNoiseBuffer(ctx);
  airSrc.loop = true;
  const airBp = ctx.createBiquadFilter();
  airBp.type = "bandpass";
  airBp.frequency.setValueAtTime(clampFreq(2900, nyquist), at);
  airBp.Q.setValueAtTime(1.8, at);
  const airGain = ctx.createGain();
  airGain.gain.setValueAtTime(0.04 * normVel, at);

  saw.connect(sawGain);
  sq.connect(sqGain);
  airSrc.connect(airBp);
  airBp.connect(airGain);

  sawGain.connect(hpf);
  sqGain.connect(hpf);
  hpf.connect(mute1);
  mute1.connect(mute2);
  mute2.connect(lpf);
  airGain.connect(lpf);
  lpf.connect(env);
  env.connect(dest);

  const sources: AudioScheduledSourceNode[] = [saw, sq, airSrc];
  const nodes: AudioNode[] = [
    saw,
    sawGain,
    sq,
    sqGain,
    airSrc,
    airBp,
    airGain,
    hpf,
    mute1,
    mute2,
    lpf,
    env,
  ];

  saw.start(at);
  sq.start(at);
  airSrc.start(at);

  saw.stop(stopTime);
  sq.stop(stopTime);
  airSrc.stop(stopTime);

  return createCancelFn(ctx, sources, nodes, env, at);
}

/** 13. Warm Tenor Saxophone: reedy saw+square blend, scoop, vocal formants, vibrato. */
function renderTenorSax(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.27));
  const attack = Math.min(0.055, dur * 0.35);
  const noteOff = at + dur;
  const release = 0.18;
  const stopTime = noteOff + release + 0.03;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, 0);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(peak, at + attack);
  const sustain = Math.max(MIN_GAIN, peak * 0.85);
  env.gain.linearRampToValueAtTime(sustain, Math.max(at + attack + 0.01, noteOff));
  env.gain.exponentialRampToValueAtTime(MIN_GAIN, noteOff + release);
  env.gain.linearRampToValueAtTime(0, noteOff + release + 0.008);

  const lpf = ctx.createBiquadFilter();
  lpf.type = "lowpass";
  lpf.Q.setValueAtTime(1.4, at);
  lpf.frequency.setValueAtTime(clampFreq(Math.max(hz * 1.6, 360), nyquist), at);
  lpf.frequency.exponentialRampToValueAtTime(
    clampFreq(Math.max(hz * 5.2, 1450 + 1450 * normVel), nyquist),
    at + Math.min(0.075, dur * 0.45),
  );

  const f1 = ctx.createBiquadFilter();
  f1.type = "peaking";
  f1.frequency.setValueAtTime(clampFreq(620, nyquist), at);
  f1.Q.setValueAtTime(2.0, at);
  f1.gain.setValueAtTime(4.2, at);

  const f2 = ctx.createBiquadFilter();
  f2.type = "peaking";
  f2.frequency.setValueAtTime(clampFreq(1450, nyquist), at);
  f2.Q.setValueAtTime(2.3, at);
  f2.gain.setValueAtTime(3.0, at);

  const shaper = ctx.createWaveShaper();
  shaper.curve = getWarmDriveCurve();
  shaper.oversample = "2x";

  const scoopDur = Math.min(0.055, dur * 0.3);
  const saw = ctx.createOscillator();
  saw.type = "sawtooth";
  saw.frequency.setValueAtTime(hz * 0.988, at);
  saw.frequency.exponentialRampToValueAtTime(hz, at + scoopDur);
  const sawGain = ctx.createGain();
  sawGain.gain.setValueAtTime(0.58, at);

  const sq = ctx.createOscillator();
  sq.type = "square";
  sq.frequency.setValueAtTime(hz * 0.988, at);
  sq.frequency.exponentialRampToValueAtTime(hz, at + scoopDur);
  const sqGain = ctx.createGain();
  sqGain.gain.setValueAtTime(0.32, at);

  const vib = ctx.createOscillator();
  vib.type = "sine";
  vib.frequency.setValueAtTime(5.1, at);
  const vibDepth = ctx.createGain();
  const vibDelay = Math.min(0.15, dur * 0.4);
  vibDepth.gain.setValueAtTime(0, at);
  vibDepth.gain.setValueAtTime(0, at + vibDelay);
  vibDepth.gain.linearRampToValueAtTime(14, at + Math.min(dur, vibDelay + 0.25));
  vib.connect(vibDepth);
  vibDepth.connect(saw.detune);
  vibDepth.connect(sq.detune);

  // Breathy reed air.
  const breathSrc = ctx.createBufferSource();
  breathSrc.buffer = getNoiseBuffer(ctx);
  breathSrc.loop = true;
  const breathBp = ctx.createBiquadFilter();
  breathBp.type = "bandpass";
  breathBp.frequency.setValueAtTime(clampFreq(2350, nyquist), at);
  breathBp.Q.setValueAtTime(1.6, at);
  const breathGain = ctx.createGain();
  breathGain.gain.setValueAtTime(0.045 * normVel, at);

  saw.connect(sawGain);
  sq.connect(sqGain);
  breathSrc.connect(breathBp);
  breathBp.connect(breathGain);

  sawGain.connect(shaper);
  sqGain.connect(shaper);
  shaper.connect(lpf);
  lpf.connect(f1);
  f1.connect(f2);
  breathGain.connect(f2);
  f2.connect(env);
  env.connect(dest);

  const sources: AudioScheduledSourceNode[] = [saw, sq, vib, breathSrc];
  const nodes: AudioNode[] = [
    saw,
    sawGain,
    sq,
    sqGain,
    vib,
    vibDepth,
    breathSrc,
    breathBp,
    breathGain,
    shaper,
    lpf,
    f1,
    f2,
    env,
  ];

  saw.start(at);
  sq.start(at);
  vib.start(at);
  breathSrc.start(at);

  saw.stop(stopTime);
  sq.stop(stopTime);
  vib.stop(stopTime);
  breathSrc.stop(stopTime);

  return createCancelFn(ctx, sources, nodes, env, at);
}

/** 14. Cinematic French Horn: warm majestic lip-attack bloom and noble bell tone. */
function renderFrenchHorn(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.29));
  const attack = Math.min(0.095, dur * 0.42);
  const noteOff = at + dur;
  const release = 0.34;
  const stopTime = noteOff + release + 0.03;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, 0);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(peak, at + attack);
  const sustain = Math.max(MIN_GAIN, peak * 0.88);
  env.gain.linearRampToValueAtTime(sustain, Math.max(at + attack + 0.01, noteOff));
  env.gain.exponentialRampToValueAtTime(MIN_GAIN, noteOff + release);
  env.gain.linearRampToValueAtTime(0, noteOff + release + 0.008);

  const lpf = ctx.createBiquadFilter();
  lpf.type = "lowpass";
  lpf.Q.setValueAtTime(1.2, at);
  const openCut = clampFreq(Math.max(hz * 4.2, 1150 + 1300 * normVel), nyquist);
  const holdCut = clampFreq(Math.max(hz * 3.0, 820 + 750 * normVel), nyquist);
  lpf.frequency.setValueAtTime(clampFreq(Math.max(hz * 1.2, 260), nyquist), at);
  lpf.frequency.exponentialRampToValueAtTime(openCut, at + Math.min(0.11, dur * 0.5));
  lpf.frequency.exponentialRampToValueAtTime(holdCut, at + Math.min(0.35, dur));

  const bellWarm = ctx.createBiquadFilter();
  bellWarm.type = "peaking";
  bellWarm.frequency.setValueAtTime(clampFreq(420, nyquist), at);
  bellWarm.Q.setValueAtTime(1.5, at);
  bellWarm.gain.setValueAtTime(4.2, at);

  const saw1 = ctx.createOscillator();
  saw1.type = "sawtooth";
  saw1.frequency.setValueAtTime(hz, at);
  saw1.detune.setValueAtTime(-5, at);
  const saw1Gain = ctx.createGain();
  saw1Gain.gain.setValueAtTime(0.45, at);

  const saw2 = ctx.createOscillator();
  saw2.type = "sawtooth";
  saw2.frequency.setValueAtTime(hz, at);
  saw2.detune.setValueAtTime(5, at);
  const saw2Gain = ctx.createGain();
  saw2Gain.gain.setValueAtTime(0.4, at);

  const tri = ctx.createOscillator();
  tri.type = "triangle";
  tri.frequency.setValueAtTime(hz, at);
  const triGain = ctx.createGain();
  triGain.gain.setValueAtTime(0.35, at);

  saw1.connect(saw1Gain);
  saw2.connect(saw2Gain);
  tri.connect(triGain);
  saw1Gain.connect(lpf);
  saw2Gain.connect(lpf);
  triGain.connect(lpf);
  lpf.connect(bellWarm);
  bellWarm.connect(env);
  env.connect(dest);

  const sources: AudioScheduledSourceNode[] = [saw1, saw2, tri];
  const nodes: AudioNode[] = [saw1, saw1Gain, saw2, saw2Gain, tri, triGain, lpf, bellWarm, env];

  saw1.start(at);
  saw2.start(at);
  tri.start(at);

  saw1.stop(stopTime);
  saw2.stop(stopTime);
  tri.stop(stopTime);

  return createCancelFn(ctx, sources, nodes, env, at);
}

// ---------------------------------------------------------------------------
// Woodwinds (15-16)
// ---------------------------------------------------------------------------

/** 15. Breath Concert Flute: pure sine + delicate harmonics + airy chiff breath. */
function renderFlute(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.27));
  const attack = Math.min(0.065, dur * 0.35);
  const noteOff = at + dur;
  const release = 0.2;
  const stopTime = noteOff + release + 0.03;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, 0);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(peak, at + attack);
  const sustain = Math.max(MIN_GAIN, peak * 0.84);
  env.gain.linearRampToValueAtTime(sustain, Math.max(at + attack + 0.01, noteOff));
  env.gain.exponentialRampToValueAtTime(MIN_GAIN, noteOff + release);
  env.gain.linearRampToValueAtTime(0, noteOff + release + 0.008);

  const fund = ctx.createOscillator();
  fund.type = "sine";
  fund.frequency.setValueAtTime(hz, at);
  const fundGain = ctx.createGain();
  fundGain.gain.setValueAtTime(0.82, at);

  const h2 = ctx.createOscillator();
  h2.type = "sine";
  h2.frequency.setValueAtTime(clampFreq(hz * 2, nyquist), at);
  const h2Gain = ctx.createGain();
  h2Gain.gain.setValueAtTime(0.16 + 0.08 * normVel, at);

  const h3 = ctx.createOscillator();
  h3.type = "sine";
  h3.frequency.setValueAtTime(clampFreq(hz * 3, nyquist), at);
  const h3Gain = ctx.createGain();
  h3Gain.gain.setValueAtTime(0.04, at);

  const vib = ctx.createOscillator();
  vib.type = "sine";
  vib.frequency.setValueAtTime(5.2, at);
  const vibDepth = ctx.createGain();
  const vibDelay = Math.min(0.14, dur * 0.38);
  vibDepth.gain.setValueAtTime(0, at);
  vibDepth.gain.setValueAtTime(0, at + vibDelay);
  vibDepth.gain.linearRampToValueAtTime(12, at + Math.min(dur, vibDelay + 0.24));
  vib.connect(vibDepth);
  vibDepth.connect(fund.detune);
  vibDepth.connect(h2.detune);

  // Breath chiff (stronger on initial attack, settles to airy whisper).
  const breathSrc = ctx.createBufferSource();
  breathSrc.buffer = getNoiseBuffer(ctx);
  breathSrc.loop = true;
  const breathBp = ctx.createBiquadFilter();
  breathBp.type = "bandpass";
  breathBp.frequency.setValueAtTime(clampFreq(Math.max(hz * 2.2, 2400), nyquist), at);
  breathBp.Q.setValueAtTime(1.5, at);
  const breathGain = ctx.createGain();
  const chiffPeak = Math.max(MIN_GAIN, 0.2 * normVel);
  const airyHold = Math.max(MIN_GAIN, 0.045 * normVel);
  breathGain.gain.setValueAtTime(0, at);
  breathGain.gain.linearRampToValueAtTime(chiffPeak, at + 0.015);
  breathGain.gain.exponentialRampToValueAtTime(airyHold, at + Math.min(dur, 0.08));

  fund.connect(fundGain);
  h2.connect(h2Gain);
  h3.connect(h3Gain);
  breathSrc.connect(breathBp);
  breathBp.connect(breathGain);

  fundGain.connect(env);
  h2Gain.connect(env);
  h3Gain.connect(env);
  breathGain.connect(env);
  env.connect(dest);

  const sources: AudioScheduledSourceNode[] = [fund, h2, h3, vib, breathSrc];
  const nodes: AudioNode[] = [
    fund,
    fundGain,
    h2,
    h2Gain,
    h3,
    h3Gain,
    vib,
    vibDepth,
    breathSrc,
    breathBp,
    breathGain,
    env,
  ];

  fund.start(at);
  h2.start(at);
  h3.start(at);
  vib.start(at);
  breathSrc.start(at);

  fund.stop(stopTime);
  h2.stop(stopTime);
  h3.stop(stopTime);
  vib.stop(stopTime);
  breathSrc.stop(stopTime);

  return createCancelFn(ctx, sources, nodes, env, at);
}

/** 16. Woody Clarinet: odd-harmonic hollow cylindrical bore + soft reed click. */
function renderClarinet(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.27));
  const attack = Math.min(0.04, dur * 0.3);
  const noteOff = at + dur;
  const release = 0.16;
  const stopTime = noteOff + release + 0.03;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, 0);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(peak, at + attack);
  const sustain = Math.max(MIN_GAIN, peak * 0.86);
  env.gain.linearRampToValueAtTime(sustain, Math.max(at + attack + 0.01, noteOff));
  env.gain.exponentialRampToValueAtTime(MIN_GAIN, noteOff + release);
  env.gain.linearRampToValueAtTime(0, noteOff + release + 0.008);

  // Square wave delivers pure odd harmonics (1, 3, 5, 7...) for clarinet hollowness.
  const sq = ctx.createOscillator();
  sq.type = "square";
  sq.frequency.setValueAtTime(hz, at);
  const sqGain = ctx.createGain();
  sqGain.gain.setValueAtTime(0.55, at);

  const sine = ctx.createOscillator();
  sine.type = "sine";
  sine.frequency.setValueAtTime(hz, at);
  const sineGain = ctx.createGain();
  sineGain.gain.setValueAtTime(0.45, at);

  const lpf = ctx.createBiquadFilter();
  lpf.type = "lowpass";
  lpf.Q.setValueAtTime(1.1, at);
  lpf.frequency.setValueAtTime(clampFreq(Math.max(hz * 2.5, 950), nyquist), at);
  lpf.frequency.exponentialRampToValueAtTime(
    clampFreq(Math.max(hz * 4.5, 1350 + 1050 * normVel), nyquist),
    at + Math.min(0.06, dur * 0.4),
  );

  const woodPeak = ctx.createBiquadFilter();
  woodPeak.type = "peaking";
  woodPeak.frequency.setValueAtTime(clampFreq(780, nyquist), at);
  woodPeak.Q.setValueAtTime(1.8, at);
  woodPeak.gain.setValueAtTime(3.2, at);

  // Subtle reed attack breath.
  const reedSrc = ctx.createBufferSource();
  reedSrc.buffer = getNoiseBuffer(ctx);
  const reedBp = ctx.createBiquadFilter();
  reedBp.type = "bandpass";
  reedBp.frequency.setValueAtTime(clampFreq(1850, nyquist), at);
  reedBp.Q.setValueAtTime(2.0, at);
  const reedGain = ctx.createGain();
  reedGain.gain.setValueAtTime(0.1 * normVel, at);
  reedGain.gain.exponentialRampToValueAtTime(MIN_GAIN, at + 0.025);

  sq.connect(sqGain);
  sine.connect(sineGain);
  reedSrc.connect(reedBp);
  reedBp.connect(reedGain);

  sqGain.connect(lpf);
  sineGain.connect(lpf);
  lpf.connect(woodPeak);
  reedGain.connect(woodPeak);
  woodPeak.connect(env);
  env.connect(dest);

  const sources: AudioScheduledSourceNode[] = [sq, sine, reedSrc];
  const nodes: AudioNode[] = [
    sq,
    sqGain,
    sine,
    sineGain,
    reedSrc,
    reedBp,
    reedGain,
    lpf,
    woodPeak,
    env,
  ];

  sq.start(at);
  sine.start(at);
  reedSrc.start(at);

  sq.stop(stopTime);
  sine.stop(stopTime);
  reedSrc.stop(at + 0.035);

  return createCancelFn(ctx, sources, nodes, env, at);
}

// ---------------------------------------------------------------------------
// Mallets (17-18)
// ---------------------------------------------------------------------------

/** 17. Jazz Vibraphone: glassy bar overtones + yarn mallet strike + motor tremolo. */
function renderVibraphone(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.28));
  const attack = 0.005;
  const ringDur = Math.max(dur + 0.55, 1.35);
  const stopTime = at + ringDur + 0.04;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, 0);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(peak, at + attack);
  env.gain.exponentialRampToValueAtTime(MIN_GAIN, at + ringDur);
  env.gain.linearRampToValueAtTime(0, at + ringDur + 0.01);

  // Motor-driven fan tremolo (5.5 Hz).
  const tremGain = ctx.createGain();
  tremGain.gain.setValueAtTime(0.84, at);
  const tremLfo = ctx.createOscillator();
  tremLfo.type = "sine";
  tremLfo.frequency.setValueAtTime(5.5, at);
  const tremDepth = ctx.createGain();
  tremDepth.gain.setValueAtTime(0.16, at);
  tremLfo.connect(tremDepth);
  tremDepth.connect(tremGain.gain);

  const fund = ctx.createOscillator();
  fund.type = "sine";
  fund.frequency.setValueAtTime(hz, at);
  const fundGain = ctx.createGain();
  fundGain.gain.setValueAtTime(0.85, at);

  // Classic vibraphone 4th-harmonic metallic bar overtone with faster decay.
  const h4 = ctx.createOscillator();
  h4.type = "sine";
  h4.frequency.setValueAtTime(clampFreq(hz * 4, nyquist), at);
  const h4Gain = ctx.createGain();
  h4Gain.gain.setValueAtTime(0.24 * normVel, at);
  h4Gain.gain.exponentialRampToValueAtTime(MIN_GAIN, at + Math.min(ringDur * 0.4, 0.36));

  // Soft yarn mallet strike thump.
  const malletSrc = ctx.createBufferSource();
  malletSrc.buffer = getNoiseBuffer(ctx);
  const malletLpf = ctx.createBiquadFilter();
  malletLpf.type = "lowpass";
  malletLpf.frequency.setValueAtTime(clampFreq(950, nyquist), at);
  const malletGain = ctx.createGain();
  malletGain.gain.setValueAtTime(0.16 * normVel, at);
  malletGain.gain.exponentialRampToValueAtTime(MIN_GAIN, at + 0.02);

  fund.connect(fundGain);
  h4.connect(h4Gain);
  malletSrc.connect(malletLpf);
  malletLpf.connect(malletGain);

  fundGain.connect(tremGain);
  h4Gain.connect(tremGain);
  malletGain.connect(tremGain);
  tremGain.connect(env);
  env.connect(dest);

  const sources: AudioScheduledSourceNode[] = [fund, h4, tremLfo, malletSrc];
  const nodes: AudioNode[] = [
    fund,
    fundGain,
    h4,
    h4Gain,
    tremLfo,
    tremDepth,
    tremGain,
    malletSrc,
    malletLpf,
    malletGain,
    env,
  ];

  fund.start(at);
  h4.start(at);
  tremLfo.start(at);
  malletSrc.start(at);

  fund.stop(stopTime);
  h4.stop(stopTime);
  tremLfo.stop(stopTime);
  malletSrc.stop(at + 0.03);

  return createCancelFn(ctx, sources, nodes, env, at);
}

/** 18. Wooden Marimba: rosewood bar fundamental + arch-tuned 4th harmonic + strike. */
function renderMarimba(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.3));
  const attack = 0.003;
  const ringDur = Math.min(Math.max(0.24, dur + 0.16), 0.72);
  const stopTime = at + ringDur + 0.04;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, 0);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(peak, at + attack);
  env.gain.exponentialRampToValueAtTime(MIN_GAIN, at + ringDur);
  env.gain.linearRampToValueAtTime(0, at + ringDur + 0.008);

  const fund = ctx.createOscillator();
  fund.type = "sine";
  fund.frequency.setValueAtTime(hz, at);
  const fundGain = ctx.createGain();
  fundGain.gain.setValueAtTime(0.84, at);

  const tri = ctx.createOscillator();
  tri.type = "triangle";
  tri.frequency.setValueAtTime(hz, at);
  const triGain = ctx.createGain();
  triGain.gain.setValueAtTime(0.16, at);

  // Arch-tuned rosewood 4th harmonic (decays quickly into pure fundamental).
  const h4 = ctx.createOscillator();
  h4.type = "sine";
  h4.frequency.setValueAtTime(clampFreq(hz * 4, nyquist), at);
  const h4Gain = ctx.createGain();
  h4Gain.gain.setValueAtTime(0.32 * normVel, at);
  h4Gain.gain.exponentialRampToValueAtTime(MIN_GAIN, at + Math.min(ringDur * 0.4, 0.095));

  // Snappy wooden mallet strike.
  const hitSrc = ctx.createBufferSource();
  hitSrc.buffer = getNoiseBuffer(ctx);
  const hitBp = ctx.createBiquadFilter();
  hitBp.type = "bandpass";
  hitBp.frequency.setValueAtTime(clampFreq(1450 + 500 * normVel, nyquist), at);
  hitBp.Q.setValueAtTime(1.8, at);
  const hitGain = ctx.createGain();
  hitGain.gain.setValueAtTime(0.28 * normVel, at);
  hitGain.gain.exponentialRampToValueAtTime(MIN_GAIN, at + 0.015);

  const resonator = ctx.createBiquadFilter();
  resonator.type = "peaking";
  resonator.frequency.setValueAtTime(clampFreq(360, nyquist), at);
  resonator.Q.setValueAtTime(1.6, at);
  resonator.gain.setValueAtTime(3.0, at);

  fund.connect(fundGain);
  tri.connect(triGain);
  h4.connect(h4Gain);
  hitSrc.connect(hitBp);
  hitBp.connect(hitGain);

  fundGain.connect(resonator);
  triGain.connect(resonator);
  h4Gain.connect(resonator);
  hitGain.connect(resonator);
  resonator.connect(env);
  env.connect(dest);

  const sources: AudioScheduledSourceNode[] = [fund, tri, h4, hitSrc];
  const nodes: AudioNode[] = [
    fund,
    fundGain,
    tri,
    triGain,
    h4,
    h4Gain,
    hitSrc,
    hitBp,
    hitGain,
    resonator,
    env,
  ];

  fund.start(at);
  tri.start(at);
  h4.start(at);
  hitSrc.start(at);

  fund.stop(stopTime);
  tri.stop(stopTime);
  h4.stop(stopTime);
  hitSrc.stop(at + 0.025);

  return createCancelFn(ctx, sources, nodes, env, at);
}

// ---------------------------------------------------------------------------
// Public voice dispatcher
// ---------------------------------------------------------------------------

const VOICE_RENDERERS: Record<string, (p: VoiceParams) => () => void> = {
  "bass-pbass": renderPBass,
  "bass-jbass": renderJBass,
  "bass-fretless": renderFretlessBass,
  "bass-reese": renderReeseBass,
  "bass-303": renderAcid303Bass,
  "bass-acoustic": renderAcousticBass,
  violin: renderViolin,
  cello: renderCello,
  "strings-pizz": renderPizzicatoStrings,
  "strings-chamber": renderChamberStrings,
  trumpet: renderTrumpet,
  "trumpet-muted": renderMutedTrumpet,
  "sax-tenor": renderTenorSax,
  "french-horn": renderFrenchHorn,
  flute: renderFlute,
  clarinet: renderClarinet,
  vibraphone: renderVibraphone,
  marimba: renderMarimba,
};

export function renderBassOrchestralVoice(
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
  if (vel <= 0 || !Number.isFinite(pitch)) {
    return () => {};
  }

  const nyquist = Math.max(1000, (ctx.sampleRate || 44100) * 0.45);
  const hz = clampFreq(midiToHz(pitch), nyquist);
  const at = Math.max(0, Number.isFinite(startSec) ? startSec : 0);
  const dur = Math.max(0.02, Number.isFinite(durationSec) ? durationSec : 0.25);
  const normVel = Math.min(1, Math.max(0, vel));

  return renderer({
    ctx,
    dest,
    hz,
    nyquist,
    at,
    dur,
    vel,
    normVel,
  });
}
