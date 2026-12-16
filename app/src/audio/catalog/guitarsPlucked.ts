// Zero-dependency Web Audio synthesis catalog for 18 distinct Guitars &
// Plucked World Instruments. Compatible with both AudioContext and
// OfflineAudioContext.

export interface CatalogInstrumentMeta {
  id: string;
  label: string;
  category: string;
  gmProgram: number;
  description: string;
  tags: readonly string[];
  isDrum?: boolean;
}

export const GUITARS_PLUCKED_CATALOG: readonly CatalogInstrumentMeta[] = [
  {
    id: "guitar-strat-neck",
    label: "Strat Neck Clean",
    category: "Guitars",
    gmProgram: 27,
    description:
      "Glassy, warm single-coil neck-pickup electric guitar with bell-like harmonic chime.",
    tags: ["electric", "clean", "blues", "john mayer", "hendrix", "glassy", "single-coil", "warm"],
  },
  {
    id: "guitar-tele-twang",
    label: "Telecaster Twang",
    category: "Guitars",
    gmProgram: 27,
    description:
      "Bright, snappy bridge-pickup electric guitar with crisp country and indie bite.",
    tags: ["electric", "country", "indie", "bright", "snappy", "twang", "rockabilly"],
  },
  {
    id: "guitar-lespaul-warm",
    label: "Les Paul Humbucker",
    category: "Guitars",
    gmProgram: 29,
    description:
      "Thick, singing dual-coil humbucker electric guitar with warm mahogany sustain.",
    tags: ["electric", "rock", "blues", "warm", "thick", "humbucker", "sustain"],
  },
  {
    id: "guitar-brit-lead",
    label: "British Crunch Lead",
    category: "Guitars",
    gmProgram: 30,
    description:
      "Mid-forward British tube overdrive lead guitar with classic-rock cabinet punch.",
    tags: ["electric", "rock", "lead", "marshall", "overdrive", "classic rock", "solo"],
  },
  {
    id: "guitar-highgain",
    label: "Modern High-Gain Metal",
    category: "Guitars",
    gmProgram: 30,
    description:
      "Tight, aggressive high-gain electric guitar with scooped mids and saturated bite.",
    tags: ["electric", "metal", "heavy", "distortion", "palm-mute", "aggressive"],
  },
  {
    id: "guitar-surf",
    label: "Surf Reverb Tremolo",
    category: "Guitars",
    gmProgram: 27,
    description:
      "Retro clean electric guitar drenched in bright spring-style shimmer and optical tremolo.",
    tags: ["electric", "surf", "vintage", "tremolo", "clean", "retro"],
  },
  {
    id: "guitar-shoegaze",
    label: "Shoegaze Chorus Dream",
    category: "Guitars",
    gmProgram: 27,
    description:
      "Lush, swirling detuned electric guitar with dreamy chorus modulation and soft attack.",
    tags: ["electric", "shoegaze", "dreamy", "indie", "ambient", "chorus", "washy"],
  },
  {
    id: "guitar-parlor",
    label: "Parlor Fingerpick Acoustic",
    category: "Guitars",
    gmProgram: 25,
    description:
      "Intimate small-body acoustic guitar with warm woody focus and gentle fingerstyle attack.",
    tags: ["acoustic", "folk", "fingerstyle", "intimate", "warm", "singer-songwriter"],
  },
  {
    id: "guitar-resonator",
    label: "Resonator Dobro",
    category: "Guitars",
    gmProgram: 25,
    description:
      "Rootsy aluminum-cone resonator guitar with unmistakable metallic midrange ring.",
    tags: ["acoustic", "blues", "roots", "metallic", "slide", "americana"],
  },
  {
    id: "guitar-slide",
    label: "Acoustic Slide Guitar",
    category: "Guitars",
    gmProgram: 25,
    description:
      "Expressive acoustic bottleneck slide guitar with upward pitch glissando and singing vibrato.",
    tags: ["acoustic", "slide", "blues", "country", "expressive", "glissando"],
  },
  {
    id: "guitar-flamenco",
    label: "Flamenco Nylon",
    category: "Guitars",
    gmProgram: 24,
    description:
      "Bright, percussive Spanish cypress nylon-string guitar with crisp bridge-side snap.",
    tags: ["acoustic", "nylon", "spanish", "latin", "percussive", "bright"],
  },
  {
    id: "guitar-baritone",
    label: "Baritone Twang Electric",
    category: "Guitars",
    gmProgram: 26,
    description:
      "Deep, cinematic baritone electric guitar with resonant low-end weight and western twang.",
    tags: ["electric", "baritone", "deep", "cinematic", "western", "low"],
  },
  {
    id: "mandolin",
    label: "Acoustic Mandolin",
    category: "Plucked & World",
    gmProgram: 25,
    description:
      "Sparkling double-course acoustic mandolin with crisp pick attack and bluegrass shimmer.",
    tags: ["folk", "bluegrass", "bright", "mandolin", "acoustic", "tremolo"],
  },
  {
    id: "banjo",
    label: "5-String Banjo",
    category: "Plucked & World",
    gmProgram: 105,
    description:
      "Snappy, percussive 5-string bluegrass banjo with tight drumhead resonance.",
    tags: ["country", "folk", "bluegrass", "banjo", "snappy", "americana"],
  },
  {
    id: "ukulele",
    label: "Concert Ukulele",
    category: "Plucked & World",
    gmProgram: 24,
    description:
      "Bright, cheerful concert ukulele with sweet nylon pluck and compact mahogany warmth.",
    tags: ["ukulele", "island", "bright", "happy", "indie", "acoustic"],
  },
  {
    id: "harp",
    label: "Concert Harp",
    category: "Plucked & World",
    gmProgram: 46,
    description:
      "Delicate, lush orchestral concert harp with pure gut-string bloom and shimmering sustain.",
    tags: ["harp", "orchestral", "dreamy", "cinematic", "delicate", "lush"],
  },
  {
    id: "sitar",
    label: "Resonant Sitar",
    category: "Plucked & World",
    gmProgram: 104,
    description:
      "Hypnotic Indian sitar with jawari bridge buzz, gourd resonance, and sympathetic shimmer.",
    tags: ["sitar", "psychedelic", "beatles", "world", "drone", "buzz"],
  },
  {
    id: "koto",
    label: "Japanese Koto",
    category: "Plucked & World",
    gmProgram: 107,
    description:
      "Delicate traditional Japanese 13-string koto with crisp plectrum attack and wooden resonance.",
    tags: ["koto", "world", "plucked", "delicate", "cinematic", "ambient"],
  },
] as const;

type GuitarPluckedId =
  | "guitar-strat-neck"
  | "guitar-tele-twang"
  | "guitar-lespaul-warm"
  | "guitar-brit-lead"
  | "guitar-highgain"
  | "guitar-surf"
  | "guitar-shoegaze"
  | "guitar-parlor"
  | "guitar-resonator"
  | "guitar-slide"
  | "guitar-flamenco"
  | "guitar-baritone"
  | "mandolin"
  | "banjo"
  | "ukulele"
  | "harp"
  | "sitar"
  | "koto";

const INSTRUMENT_ID_SET: ReadonlySet<string> = new Set<string>(
  GUITARS_PLUCKED_CATALOG.map((m) => m.id),
);

// Polyphonic headroom ceiling: 6 simultaneous voices stay cleanly below 0 dBFS.
const MAX_VOICE_GAIN = 0.24;
const MIN_GAIN = 0.0001;
const STRING_SAMPLE_RATE = 32000;
const MAX_BUFFER_BANK_ENTRIES = 192;

type StringProfile =
  | "electric-neck"
  | "electric-bridge"
  | "electric-humbucker"
  | "acoustic-parlor"
  | "acoustic-metallic"
  | "nylon-flamenco"
  | "mandolin-steel"
  | "banjo-drum"
  | "ukulele-nylon"
  | "harp-gut"
  | "sitar-jawari"
  | "koto-silk";

interface StringRenderSpec {
  durationSec: number;
  maxPartials: number;
  pluckPos: number;
  rolloffExp: number;
  stiffness: number;
  dampBase: number;
  dampFreqDiv: number;
  dampPartialSq: number;
  transientNoise: number;
  transientDecay: number;
  bodyHz: number;
  bodyAmp: number;
  bodyDecay: number;
  attackSlope: number;
  bufferScale: number;
}

const STRING_SPECS: Record<StringProfile, StringRenderSpec> = {
  "electric-neck": {
    durationSec: 4.6,
    maxPartials: 22,
    pluckPos: 0.34,
    rolloffExp: 1.48,
    stiffness: 0.00005,
    dampBase: 0.82,
    dampFreqDiv: 680,
    dampPartialSq: 0.05,
    transientNoise: 0.11,
    transientDecay: 360,
    bodyHz: 150,
    bodyAmp: 0.04,
    bodyDecay: 85,
    attackSlope: 880,
    bufferScale: 0.62,
  },
  "electric-bridge": {
    durationSec: 4.5,
    maxPartials: 26,
    pluckPos: 0.12,
    rolloffExp: 1.28,
    stiffness: 0.00007,
    dampBase: 0.86,
    dampFreqDiv: 740,
    dampPartialSq: 0.042,
    transientNoise: 0.16,
    transientDecay: 410,
    bodyHz: 185,
    bodyAmp: 0.035,
    bodyDecay: 95,
    attackSlope: 1050,
    bufferScale: 0.6,
  },
  "electric-humbucker": {
    durationSec: 5.0,
    maxPartials: 20,
    pluckPos: 0.25,
    rolloffExp: 1.56,
    stiffness: 0.00005,
    dampBase: 0.72,
    dampFreqDiv: 640,
    dampPartialSq: 0.055,
    transientNoise: 0.09,
    transientDecay: 310,
    bodyHz: 130,
    bodyAmp: 0.06,
    bodyDecay: 70,
    attackSlope: 780,
    bufferScale: 0.64,
  },
  "acoustic-parlor": {
    durationSec: 3.8,
    maxPartials: 20,
    pluckPos: 0.27,
    rolloffExp: 1.62,
    stiffness: 0.00007,
    dampBase: 1.65,
    dampFreqDiv: 410,
    dampPartialSq: 0.13,
    transientNoise: 0.08,
    transientDecay: 210,
    bodyHz: 135,
    bodyAmp: 0.18,
    bodyDecay: 56,
    attackSlope: 420,
    bufferScale: 0.65,
  },
  "acoustic-metallic": {
    durationSec: 3.9,
    maxPartials: 26,
    pluckPos: 0.15,
    rolloffExp: 1.24,
    stiffness: 0.00022,
    dampBase: 1.35,
    dampFreqDiv: 560,
    dampPartialSq: 0.075,
    transientNoise: 0.21,
    transientDecay: 340,
    bodyHz: 580,
    bodyAmp: 0.16,
    bodyDecay: 44,
    attackSlope: 960,
    bufferScale: 0.6,
  },
  "nylon-flamenco": {
    durationSec: 2.9,
    maxPartials: 18,
    pluckPos: 0.16,
    rolloffExp: 1.62,
    stiffness: 0.00004,
    dampBase: 2.35,
    dampFreqDiv: 360,
    dampPartialSq: 0.18,
    transientNoise: 0.2,
    transientDecay: 330,
    bodyHz: 118,
    bodyAmp: 0.19,
    bodyDecay: 62,
    attackSlope: 980,
    bufferScale: 0.64,
  },
  "mandolin-steel": {
    durationSec: 2.6,
    maxPartials: 24,
    pluckPos: 0.14,
    rolloffExp: 1.32,
    stiffness: 0.00014,
    dampBase: 2.2,
    dampFreqDiv: 620,
    dampPartialSq: 0.09,
    transientNoise: 0.22,
    transientDecay: 420,
    bodyHz: 410,
    bodyAmp: 0.12,
    bodyDecay: 75,
    attackSlope: 1150,
    bufferScale: 0.6,
  },
  "banjo-drum": {
    durationSec: 2.2,
    maxPartials: 24,
    pluckPos: 0.17,
    rolloffExp: 1.26,
    stiffness: 0.00012,
    dampBase: 2.9,
    dampFreqDiv: 520,
    dampPartialSq: 0.11,
    transientNoise: 0.24,
    transientDecay: 390,
    bodyHz: 265,
    bodyAmp: 0.26,
    bodyDecay: 48,
    attackSlope: 1200,
    bufferScale: 0.6,
  },
  "ukulele-nylon": {
    durationSec: 2.5,
    maxPartials: 15,
    pluckPos: 0.23,
    rolloffExp: 1.75,
    stiffness: 0.00004,
    dampBase: 2.4,
    dampFreqDiv: 480,
    dampPartialSq: 0.16,
    transientNoise: 0.11,
    transientDecay: 280,
    bodyHz: 215,
    bodyAmp: 0.17,
    bodyDecay: 64,
    attackSlope: 720,
    bufferScale: 0.65,
  },
  "harp-gut": {
    durationSec: 4.8,
    maxPartials: 18,
    pluckPos: 0.42,
    rolloffExp: 1.82,
    stiffness: 0.00003,
    dampBase: 0.92,
    dampFreqDiv: 540,
    dampPartialSq: 0.12,
    transientNoise: 0.04,
    transientDecay: 220,
    bodyHz: 175,
    bodyAmp: 0.09,
    bodyDecay: 42,
    attackSlope: 460,
    bufferScale: 0.66,
  },
  "sitar-jawari": {
    durationSec: 4.4,
    maxPartials: 28,
    pluckPos: 0.11,
    rolloffExp: 1.08,
    stiffness: 0.00018,
    dampBase: 0.95,
    dampFreqDiv: 880,
    dampPartialSq: 0.032,
    transientNoise: 0.15,
    transientDecay: 310,
    bodyHz: 320,
    bodyAmp: 0.11,
    bodyDecay: 46,
    attackSlope: 860,
    bufferScale: 0.58,
  },
  "koto-silk": {
    durationSec: 3.6,
    maxPartials: 22,
    pluckPos: 0.15,
    rolloffExp: 1.38,
    stiffness: 0.00009,
    dampBase: 1.45,
    dampFreqDiv: 580,
    dampPartialSq: 0.085,
    transientNoise: 0.19,
    transientDecay: 440,
    bodyHz: 168,
    bodyAmp: 0.16,
    bodyDecay: 52,
    attackSlope: 1080,
    bufferScale: 0.62,
  },
};

const stringBank = new Map<string, AudioBuffer>();
let cachedWarmCurve: Float32Array<ArrayBuffer> | null = null;
let cachedCrunchCurve: Float32Array<ArrayBuffer> | null = null;
let cachedHighGainCurve: Float32Array<ArrayBuffer> | null = null;
let cachedJawariCurve: Float32Array<ArrayBuffer> | null = null;

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function clampFreq(hz: number, nyquist: number): number {
  const safeNyquist = Number.isFinite(nyquist) && nyquist > 40 ? nyquist : 18000;
  const safeHz = Number.isFinite(hz) ? hz : 440;
  return clamp(safeHz, 20, safeNyquist);
}

function midiToHz(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

function normalizeVelocity(velocity: number): number {
  if (!Number.isFinite(velocity) || velocity <= 0) return 0;
  if (velocity > 2.5) return clamp(velocity / 127, 0, 1);
  return clamp(velocity, 0, 2);
}

function hashProfile(profile: StringProfile): number {
  let h = 17;
  for (let i = 0; i < profile.length; i++) {
    h = (Math.imul(h, 31) + profile.charCodeAt(i)) >>> 0;
  }
  return h;
}

/** Synthesize a deterministic mono string buffer for the given profile and semitone. */
function renderStringBuffer(
  data: Float32Array,
  pitch: number,
  profile: StringProfile,
): void {
  const spec = STRING_SPECS[profile];
  const safePitch = clamp(Number.isFinite(pitch) ? pitch : 60, 0, 127);
  const fundamental = midiToHz(safePitch);
  data.fill(0);

  for (let n = 1; n <= spec.maxPartials; n++) {
    const hz = fundamental * n * Math.sqrt(1 + spec.stiffness * (n * n - 1));
    if (hz >= STRING_SAMPLE_RATE * 0.46) break;
    const omega = (2 * Math.PI * hz) / STRING_SAMPLE_RATE;
    const comb = Math.sin(spec.pluckPos * Math.PI * n);
    if (Math.abs(comb) < 1e-4) continue;
    const strength = comb / n ** spec.rolloffExp;
    const damping = spec.dampBase + hz / spec.dampFreqDiv + spec.dampPartialSq * n * n;
    const r = Math.exp(-damping / STRING_SAMPLE_RATE);
    const a = 2 * r * Math.cos(omega);
    const b = r * r;
    const frames = Math.min(data.length, Math.ceil((10 * STRING_SAMPLE_RATE) / damping));
    let prev = 0;
    let now = strength * Math.sin(omega);
    for (let i = 1; i < frames; i++) {
      data[i] += now;
      const next = a * now - b * prev;
      prev = now;
      now = next;
    }
  }

  // Deterministic seeded pick/finger transient + body tap so live & offline match.
  let seed = ((Math.round(safePitch) + 1) * 37 + hashProfile(profile)) >>> 0;
  const transientFrames = Math.min(Math.round(0.08 * STRING_SAMPLE_RATE), data.length);
  for (let i = 0; i < transientFrames; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const t = i / STRING_SAMPLE_RATE;
    const noise =
      (seed / 2147483648 - 1) * spec.transientNoise * Math.exp(-spec.transientDecay * t);
    const body =
      spec.bodyAmp * Math.sin(2 * Math.PI * spec.bodyHz * t) * Math.exp(-spec.bodyDecay * t);
    data[i] = (data[i] + noise + body) * Math.min(1, t * spec.attackSlope);
  }

  let maxAbs = 0;
  for (let i = 0; i < data.length; i++) {
    const a = Math.abs(data[i]);
    if (a > maxAbs) maxAbs = a;
  }
  const scale = maxAbs > 1e-6 ? Math.min(spec.bufferScale, 0.85 / maxAbs) : spec.bufferScale;
  for (let i = 0; i < data.length; i++) {
    data[i] *= scale;
  }

  // 20 ms cosine fade-out at buffer EOF so sustained notes never click.
  const fadeFrames = Math.min(data.length, Math.round(0.02 * STRING_SAMPLE_RATE));
  for (let i = 0; i < fadeFrames; i++) {
    const idx = data.length - fadeFrames + i;
    data[idx] *= 0.5 * (1 + Math.cos((Math.PI * i) / fadeFrames));
  }
}

function getStringBuffer(
  ctx: BaseAudioContext,
  pitch: number,
  profile: StringProfile,
): { buffer: AudioBuffer; basePitch: number } {
  const safePitch = clamp(Number.isFinite(pitch) ? pitch : 60, 0, 127);
  const basePitch = Math.round(safePitch);
  const key = `${profile}:${basePitch}`;
  let buffer = stringBank.get(key);
  if (buffer) {
    stringBank.delete(key);
    stringBank.set(key, buffer);
  } else {
    if (stringBank.size >= MAX_BUFFER_BANK_ENTRIES) {
      const oldest = stringBank.keys().next().value;
      if (oldest !== undefined) stringBank.delete(oldest);
    }
    const frameCount = Math.round(STRING_SPECS[profile].durationSec * STRING_SAMPLE_RATE);
    buffer =
      typeof AudioBuffer === "function"
        ? new AudioBuffer({
            numberOfChannels: 1,
            length: frameCount,
            sampleRate: STRING_SAMPLE_RATE,
          })
        : ctx.createBuffer(1, frameCount, STRING_SAMPLE_RATE);
    renderStringBuffer(buffer.getChannelData(0), basePitch, profile);
    stringBank.set(key, buffer);
  }
  return { buffer, basePitch };
}

function createStringSource(
  ctx: BaseAudioContext,
  pitch: number,
  profile: StringProfile,
  detuneCents = 0,
): { src: AudioBufferSourceNode; durationSec: number; rate: number } {
  const safePitch = clamp(Number.isFinite(pitch) ? pitch : 60, 0, 127);
  const { buffer, basePitch } = getStringBuffer(ctx, safePitch, profile);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const semitoneDiff = safePitch - basePitch + detuneCents / 100;
  const rate = Math.max(0.125, 2 ** (semitoneDiff / 12));
  src.playbackRate.value = rate;
  const durationSec = buffer.duration / rate;
  return { src, durationSec, rate };
}

function buildAsymmetricTanhCurve(drive: number, bias: number): Float32Array<ArrayBuffer> {
  const samples = 2048;
  const curve = new Float32Array(new ArrayBuffer(samples * 4));
  const zeroOffset = Math.tanh(drive * bias);
  const maxPos = Math.tanh(drive * (1 + bias)) - zeroOffset;
  const maxNeg = Math.abs(Math.tanh(drive * (-1 + bias)) - zeroOffset);
  const norm = Math.max(maxPos, maxNeg, 1e-6);
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / (samples - 1) - 1;
    curve[i] = (Math.tanh(drive * (x + bias)) - zeroOffset) / norm;
  }
  return curve;
}

function getWarmCurve(): Float32Array<ArrayBuffer> {
  if (!cachedWarmCurve) {
    cachedWarmCurve = buildAsymmetricTanhCurve(2.1, 0.06);
  }
  return cachedWarmCurve;
}

function getCrunchCurve(): Float32Array<ArrayBuffer> {
  if (!cachedCrunchCurve) {
    cachedCrunchCurve = buildAsymmetricTanhCurve(4.2, 0.1);
  }
  return cachedCrunchCurve;
}

function getHighGainCurve(): Float32Array<ArrayBuffer> {
  if (!cachedHighGainCurve) {
    const samples = 2048;
    const curve = new Float32Array(new ArrayBuffer(samples * 4));
    const drive = 8.5;
    const bias = 0.05;
    const zeroOffset = Math.tanh(drive * bias);
    const norm = Math.max(
      Math.abs(Math.tanh(drive * (1 + bias)) - zeroOffset),
      Math.abs(Math.tanh(drive * (-1 + bias)) - zeroOffset),
      1e-6,
    );
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / (samples - 1) - 1;
      const clipped = (Math.tanh(drive * (x + bias)) - zeroOffset) / norm;
      // Add crisp diode-like hard-knee edge for modern high-gain articulation.
      curve[i] = clamp(clipped * 1.12, -1, 1);
    }
    cachedHighGainCurve = curve;
  }
  return cachedHighGainCurve;
}

/** Subtle jawari bridge wavefold/rectification buzz for resonant sitar. */
function getJawariCurve(): Float32Array<ArrayBuffer> {
  if (!cachedJawariCurve) {
    const samples = 2048;
    const curve = new Float32Array(new ArrayBuffer(samples * 4));
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / (samples - 1) - 1;
      const buzz = x + 0.24 * Math.sin(Math.PI * 3 * x) + 0.1 * (x * x * Math.sign(x));
      curve[i] = clamp(Math.tanh(buzz * 1.45), -1, 1);
    }
    cachedJawariCurve = curve;
  }
  return cachedJawariCurve;
}

function createPeaking(
  ctx: BaseAudioContext,
  freq: number,
  q: number,
  gainDb: number,
  nyquist: number,
  at: number,
): BiquadFilterNode {
  const f = ctx.createBiquadFilter();
  f.type = "peaking";
  f.frequency.setValueAtTime(clampFreq(freq, nyquist), at);
  f.Q.setValueAtTime(clamp(q, 0.2, 12), at);
  f.gain.setValueAtTime(clamp(gainDb, -18, 18), at);
  return f;
}

function createHighpass(
  ctx: BaseAudioContext,
  freq: number,
  q: number,
  nyquist: number,
  at: number,
): BiquadFilterNode {
  const f = ctx.createBiquadFilter();
  f.type = "highpass";
  f.frequency.setValueAtTime(clampFreq(freq, nyquist), at);
  f.Q.setValueAtTime(clamp(q, 0.2, 12), at);
  return f;
}

function attachWaveShaper(
  ctx: BaseAudioContext,
  input: AudioNode,
  driveLevel: number,
  postLevel: number,
  curve: Float32Array<ArrayBuffer>,
  at: number,
  nodes: AudioNode[],
): AudioNode {
  const driveGain = ctx.createGain();
  driveGain.gain.setValueAtTime(clamp(driveLevel, 0.1, 12), at);
  const postGain = ctx.createGain();
  postGain.gain.setValueAtTime(clamp(postLevel, 0.05, 2), at);

  if (typeof ctx.createWaveShaper === "function") {
    const shaper = ctx.createWaveShaper();
    shaper.curve = curve;
    shaper.oversample = "2x";
    input.connect(driveGain).connect(shaper).connect(postGain);
    nodes.push(driveGain, shaper, postGain);
  } else {
    input.connect(driveGain).connect(postGain);
    nodes.push(driveGain, postGain);
  }
  return postGain;
}

/**
 * Attaches feedback-free feedforward delay taps (spring drip / slapback / chorus wash)
 * upstream of the output envelope so cancel() silences both dry and wet paths cleanly.
 */
function attachFeedforwardTaps(
  ctx: BaseAudioContext,
  input: AudioNode,
  taps: ReadonlyArray<{
    delaySec: number;
    level: number;
    filterType: BiquadFilterType;
    filterHz: number;
    filterQ: number;
  }>,
  nyquist: number,
  at: number,
  nodes: AudioNode[],
): AudioNode {
  if (typeof ctx.createDelay !== "function" || taps.length === 0) {
    return input;
  }
  const mix = ctx.createGain();
  mix.gain.setValueAtTime(1, at);
  input.connect(mix);
  nodes.push(mix);

  for (const tap of taps) {
    const delay = ctx.createDelay(Math.max(0.1, tap.delaySec + 0.02));
    delay.delayTime.setValueAtTime(clamp(tap.delaySec, 0.005, 0.15), at);
    const filter = ctx.createBiquadFilter();
    filter.type = tap.filterType;
    filter.frequency.setValueAtTime(clampFreq(tap.filterHz, nyquist), at);
    filter.Q.setValueAtTime(clamp(tap.filterQ, 0.2, 8), at);
    const wetGain = ctx.createGain();
    wetGain.gain.setValueAtTime(clamp(tap.level, 0, 0.6), at);

    input.connect(delay).connect(filter).connect(wetGain).connect(mix);
    nodes.push(delay, filter, wetGain);
  }
  return mix;
}

function createCancelHandle(
  ctx: BaseAudioContext,
  sources: AudioScheduledSourceNode[],
  nodes: AudioNode[],
  envGain: GainNode,
  startAt: number,
): () => void {
  let stopped = false;
  let disconnected = false;

  const disconnectAll = () => {
    if (disconnected) return;
    disconnected = true;
    for (const node of nodes) {
      try {
        node.disconnect();
      } catch {
        /* already disconnected */
      }
    }
  };

  let remaining = sources.length;
  for (const src of sources) {
    src.onended = () => {
      remaining -= 1;
      if (remaining <= 0) disconnectAll();
    };
  }

  return () => {
    if (stopped) return;
    stopped = true;

    const rawNow = ctx.currentTime;
    const now = Number.isFinite(rawNow) ? Math.max(0, rawNow) : 0;
    const param = envGain.gain;

    try {
      if (now < startAt) {
        param.cancelScheduledValues(now);
        param.setValueAtTime(0, now);
        for (const src of sources) {
          try {
            src.stop(startAt);
          } catch {
            /* already stopped */
          }
        }
        disconnectAll();
      } else {
        if (typeof param.cancelAndHoldAtTime === "function") {
          param.cancelAndHoldAtTime(now);
        } else {
          param.cancelScheduledValues(now);
          const cur = Number.isFinite(param.value) ? Math.max(0, param.value) : 0;
          param.setValueAtTime(cur, now);
        }
        const fadeEnd = now + 0.015;
        param.linearRampToValueAtTime(0, fadeEnd);
        for (const src of sources) {
          try {
            src.stop(fadeEnd + 0.005);
          } catch {
            /* already stopped */
          }
        }
      }
    } catch {
      disconnectAll();
    }
  };
}

/**
 * Renders one note for any of the 18 Guitars & Plucked World Instruments into `dest`
 * and returns an idempotent, click-free cancel/stop function.
 * Returns `null` if `instrument` is not one of the 18 catalog IDs.
 */
export function renderGuitarPluckedVoice(
  ctx: BaseAudioContext,
  dest: AudioNode,
  instrument: string,
  pitch: number,
  startSec: number,
  durationSec: number,
  velocity: number,
): (() => void) | null {
  if (!INSTRUMENT_ID_SET.has(instrument)) return null;
  const voiceId = instrument as GuitarPluckedId;

  const safeVel = normalizeVelocity(velocity);
  if (safeVel <= 0) return () => {};

  const safePitch = clamp(Number.isFinite(pitch) ? pitch : 60, 0, 127);
  const fundamental = midiToHz(safePitch);
  const rawCtxNow = Number.isFinite(ctx.currentTime) ? Math.max(0, ctx.currentTime) : 0;
  const safeStart = Number.isFinite(startSec) ? Math.max(0, startSec) : rawCtxNow;
  const rawDur = Number.isFinite(durationSec) ? clamp(durationSec, 0.025, 12) : 0.5;
  const normVel = clamp(safeVel, 0, 1);
  const nyquist =
    (Number.isFinite(ctx.sampleRate) && ctx.sampleRate > 0 ? ctx.sampleRate : 44100) * 0.45;

  const sources: AudioScheduledSourceNode[] = [];
  const sourceOffsets: number[] = [];
  const lfoSources: OscillatorNode[] = [];
  const nodes: AudioNode[] = [];

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, 0);
  env.gain.setValueAtTime(0, safeStart);
  env.connect(dest);
  nodes.push(env);

  const voiceIn = ctx.createGain();
  voiceIn.gain.setValueAtTime(1, safeStart);
  nodes.push(voiceIn);

  let maxBufDur = 4.0;
  let basePeakScale = 0.21;
  let attackSec = 0.002;
  let releaseSec = 0.065;
  let sustainRatio = 0.76;
  let decayWindow = 0.5;
  let brightStartHz = 4200;
  let warmEndHz = 2200;
  let toneQ = 0.8;
  let filterDecaySec = 0.4;

  let chainHead: AudioNode = voiceIn;

  switch (voiceId) {
    case "guitar-strat-neck": {
      const { src, durationSec: bufDur } = createStringSource(ctx, safePitch, "electric-neck", 0);
      src.connect(voiceIn);
      sources.push(src);
      sourceOffsets.push(0);
      nodes.push(src);
      maxBufDur = bufDur;

      const hp = createHighpass(ctx, 85, 0.7, nyquist, safeStart);
      const neckWarm = createPeaking(ctx, 260, 1.3, 2.8, nyquist, safeStart);
      const glassScoop = createPeaking(ctx, 620, 1.2, -3.2, nyquist, safeStart);
      const bellChime = createPeaking(ctx, 3100, 2.0, 4.5, nyquist, safeStart);
      voiceIn.connect(hp).connect(neckWarm).connect(glassScoop).connect(bellChime);
      nodes.push(hp, neckWarm, glassScoop, bellChime);
      chainHead = bellChime;

      basePeakScale = 0.2;
      attackSec = 0.0022;
      releaseSec = 0.095;
      sustainRatio = 0.86;
      decayWindow = 0.72;
      brightStartHz = Math.max(fundamental * 2.8, 3200 + 3600 * normVel);
      warmEndHz = Math.max(fundamental * 2.3, 2500 + 2100 * normVel);
      toneQ = 0.85;
      filterDecaySec = 0.52;
      break;
    }

    case "guitar-tele-twang": {
      const { src, durationSec: bufDur } = createStringSource(ctx, safePitch, "electric-bridge", 0);
      src.connect(voiceIn);
      sources.push(src);
      sourceOffsets.push(0);
      nodes.push(src);
      maxBufDur = bufDur;

      const hp = createHighpass(ctx, 110, 0.75, nyquist, safeStart);
      const lowTrim = createPeaking(ctx, 340, 1.1, -2.5, nyquist, safeStart);
      const snapMid = createPeaking(ctx, 1850, 1.6, 4.2, nyquist, safeStart);
      const twangTop = createPeaking(ctx, 4200, 1.9, 5.2, nyquist, safeStart);
      voiceIn.connect(hp).connect(lowTrim).connect(snapMid).connect(twangTop);
      nodes.push(hp, lowTrim, snapMid, twangTop);
      chainHead = twangTop;

      basePeakScale = 0.19;
      attackSec = 0.0014;
      releaseSec = 0.075;
      sustainRatio = 0.78;
      decayWindow = 0.52;
      brightStartHz = Math.max(fundamental * 3.2, 4200 + 4600 * normVel);
      warmEndHz = Math.max(fundamental * 2.6, 3300 + 2600 * normVel);
      toneQ = 0.95;
      filterDecaySec = 0.42;
      break;
    }

    case "guitar-lespaul-warm": {
      const { src, durationSec: bufDur } = createStringSource(
        ctx,
        safePitch,
        "electric-humbucker",
        0,
      );
      src.connect(voiceIn);
      sources.push(src);
      sourceOffsets.push(0);
      nodes.push(src);
      maxBufDur = bufDur;

      const hp = createHighpass(ctx, 75, 0.7, nyquist, safeStart);
      const mahogany = createPeaking(ctx, 240, 1.2, 3.6, nyquist, safeStart);
      const vocalMid = createPeaking(ctx, 780, 1.1, 3.2, nyquist, safeStart);
      voiceIn.connect(hp).connect(mahogany).connect(vocalMid);
      nodes.push(hp, mahogany, vocalMid);

      chainHead = attachWaveShaper(
        ctx,
        vocalMid,
        1.35 + normVel * 0.7,
        0.72,
        getWarmCurve(),
        safeStart,
        nodes,
      );

      basePeakScale = 0.21;
      attackSec = 0.003;
      releaseSec = 0.11;
      sustainRatio = 0.89;
      decayWindow = 0.82;
      brightStartHz = Math.max(fundamental * 2.2, 2300 + 2200 * normVel);
      warmEndHz = Math.max(fundamental * 1.9, 1750 + 1400 * normVel);
      toneQ = 0.85;
      filterDecaySec = 0.58;
      break;
    }

    case "guitar-brit-lead": {
      const { src, durationSec: bufDur } = createStringSource(ctx, safePitch, "electric-bridge", 0);
      src.connect(voiceIn);
      sources.push(src);
      sourceOffsets.push(0);
      nodes.push(src);
      maxBufDur = bufDur;

      const hp = createHighpass(ctx, 125, 0.8, nyquist, safeStart);
      const preMid = createPeaking(ctx, 900, 1.2, 3.5, nyquist, safeStart);
      voiceIn.connect(hp).connect(preMid);
      nodes.push(hp, preMid);

      const driven = attachWaveShaper(
        ctx,
        preMid,
        2.4 + normVel * 1.8,
        0.5,
        getCrunchCurve(),
        safeStart,
        nodes,
      );

      const cabPunch = createPeaking(ctx, 1450, 1.25, 5.0, nyquist, safeStart);
      const cabPresence = createPeaking(ctx, 3400, 1.6, 2.8, nyquist, safeStart);
      driven.connect(cabPunch).connect(cabPresence);
      nodes.push(cabPunch, cabPresence);
      chainHead = cabPresence;

      basePeakScale = 0.19;
      attackSec = 0.0018;
      releaseSec = 0.09;
      sustainRatio = 0.88;
      decayWindow = 0.78;
      brightStartHz = Math.max(fundamental * 2.5, 2900 + 1800 * normVel);
      warmEndHz = Math.max(fundamental * 2.1, 2400 + 1200 * normVel);
      toneQ = 1.15;
      filterDecaySec = 0.48;
      break;
    }

    case "guitar-highgain": {
      const { src, durationSec: bufDur } = createStringSource(
        ctx,
        safePitch,
        "electric-humbucker",
        0,
      );
      src.connect(voiceIn);
      sources.push(src);
      sourceOffsets.push(0);
      nodes.push(src);
      maxBufDur = bufDur;

      const tightHp = createHighpass(ctx, 145, 0.85, nyquist, safeStart);
      const preTight = createPeaking(ctx, 220, 1.2, -3.0, nyquist, safeStart);
      voiceIn.connect(tightHp).connect(preTight);
      nodes.push(tightHp, preTight);

      const distorted = attachWaveShaper(
        ctx,
        preTight,
        4.2 + normVel * 2.6,
        0.42,
        getHighGainCurve(),
        safeStart,
        nodes,
      );

      const chugLow = createPeaking(ctx, 125, 1.4, 3.8, nyquist, safeStart);
      const metalScoop = createPeaking(ctx, 650, 1.0, -5.0, nyquist, safeStart);
      const metalBite = createPeaking(ctx, 2700, 1.5, 4.5, nyquist, safeStart);
      distorted.connect(chugLow).connect(metalScoop).connect(metalBite);
      nodes.push(chugLow, metalScoop, metalBite);
      chainHead = metalBite;

      basePeakScale = 0.18;
      attackSec = 0.0014;
      releaseSec = 0.065;
      sustainRatio = 0.9;
      decayWindow = 0.85;
      brightStartHz = Math.max(fundamental * 2.6, 3400 + 1400 * normVel);
      warmEndHz = Math.max(fundamental * 2.2, 2800 + 1100 * normVel);
      toneQ = 1.25;
      filterDecaySec = 0.4;
      break;
    }

    case "guitar-surf": {
      const { src, durationSec: bufDur } = createStringSource(ctx, safePitch, "electric-bridge", 0);
      src.connect(voiceIn);
      sources.push(src);
      sourceOffsets.push(0);
      nodes.push(src);
      maxBufDur = bufDur;

      const hp = createHighpass(ctx, 115, 0.75, nyquist, safeStart);
      const bfScoop = createPeaking(ctx, 520, 1.15, -3.2, nyquist, safeStart);
      const surfChime = createPeaking(ctx, 3400, 1.9, 4.8, nyquist, safeStart);
      voiceIn.connect(hp).connect(bfScoop).connect(surfChime);
      nodes.push(hp, bfScoop, surfChime);

      // Spring-style bright splash taps.
      const springMix = attachFeedforwardTaps(
        ctx,
        surfChime,
        [
          { delaySec: 0.029, level: 0.28, filterType: "bandpass", filterHz: 2400, filterQ: 1.4 },
          { delaySec: 0.053, level: 0.18, filterType: "bandpass", filterHz: 1850, filterQ: 1.6 },
        ],
        nyquist,
        safeStart,
        nodes,
      );

      // Classic optical tremolo (5.6 Hz sine modulating gain around 0.81 +/- 0.19).
      const tremGain = ctx.createGain();
      tremGain.gain.setValueAtTime(0.81, safeStart);
      const tremLfo = ctx.createOscillator();
      tremLfo.type = "sine";
      tremLfo.frequency.setValueAtTime(5.6, safeStart);
      const tremDepth = ctx.createGain();
      tremDepth.gain.setValueAtTime(0.19, safeStart);
      tremLfo.connect(tremDepth).connect(tremGain.gain);
      springMix.connect(tremGain);
      lfoSources.push(tremLfo);
      nodes.push(tremGain, tremLfo, tremDepth);
      chainHead = tremGain;

      basePeakScale = 0.2;
      attackSec = 0.0018;
      releaseSec = 0.14;
      sustainRatio = 0.84;
      decayWindow = 0.72;
      brightStartHz = Math.max(fundamental * 3.0, 3800 + 3600 * normVel);
      warmEndHz = Math.max(fundamental * 2.5, 3100 + 2200 * normVel);
      toneQ = 0.9;
      filterDecaySec = 0.55;
      break;
    }

    case "guitar-shoegaze": {
      const courseA = createStringSource(ctx, safePitch, "electric-neck", -9.5);
      const courseB = createStringSource(ctx, safePitch, "electric-neck", 9.5);
      const gainA = ctx.createGain();
      const gainB = ctx.createGain();
      gainA.gain.setValueAtTime(0.58, safeStart);
      gainB.gain.setValueAtTime(0.58, safeStart);
      courseA.src.connect(gainA).connect(voiceIn);
      courseB.src.connect(gainB).connect(voiceIn);
      sources.push(courseA.src, courseB.src);
      sourceOffsets.push(0, 0.004);
      nodes.push(courseA.src, courseB.src, gainA, gainB);
      maxBufDur = Math.min(courseA.durationSec, courseB.durationSec);

      // Slow chorus pitch drift on the secondary voice.
      const chorusLfo = ctx.createOscillator();
      chorusLfo.type = "sine";
      chorusLfo.frequency.setValueAtTime(0.55, safeStart);
      const chorusDepth = ctx.createGain();
      chorusDepth.gain.setValueAtTime(courseB.rate * 0.006, safeStart);
      chorusLfo.connect(chorusDepth).connect(courseB.src.playbackRate);
      lfoSources.push(chorusLfo);
      nodes.push(chorusLfo, chorusDepth);

      const hp = createHighpass(ctx, 90, 0.7, nyquist, safeStart);
      const dreamScoop = createPeaking(ctx, 550, 1.0, -2.5, nyquist, safeStart);
      const airLift = createPeaking(ctx, 3800, 1.4, 3.2, nyquist, safeStart);
      voiceIn.connect(hp).connect(dreamScoop).connect(airLift);
      nodes.push(hp, dreamScoop, airLift);

      const haze = attachWaveShaper(
        ctx,
        airLift,
        1.15 + normVel * 0.35,
        0.82,
        getWarmCurve(),
        safeStart,
        nodes,
      );

      chainHead = attachFeedforwardTaps(
        ctx,
        haze,
        [
          { delaySec: 0.023, level: 0.3, filterType: "lowpass", filterHz: 2800, filterQ: 0.7 },
          { delaySec: 0.049, level: 0.22, filterType: "lowpass", filterHz: 2100, filterQ: 0.7 },
        ],
        nyquist,
        safeStart,
        nodes,
      );

      basePeakScale = 0.2;
      attackSec = 0.014;
      releaseSec = 0.22;
      sustainRatio = 0.88;
      decayWindow = 0.9;
      brightStartHz = Math.max(fundamental * 2.6, 3000 + 2600 * normVel);
      warmEndHz = Math.max(fundamental * 2.2, 2300 + 1800 * normVel);
      toneQ = 0.75;
      filterDecaySec = 0.75;
      break;
    }

    case "guitar-parlor": {
      const { src, durationSec: bufDur } = createStringSource(
        ctx,
        safePitch,
        "acoustic-parlor",
        0,
      );
      src.connect(voiceIn);
      sources.push(src);
      sourceOffsets.push(0);
      nodes.push(src);
      maxBufDur = bufDur;

      const bodyAir = createPeaking(ctx, 135, 2.5, 3.8, nyquist, safeStart);
      const bodyWood = createPeaking(ctx, 290, 2.1, 2.6, nyquist, safeStart);
      const bodyFocus = createPeaking(ctx, 620, 1.8, 1.6, nyquist, safeStart);
      voiceIn.connect(bodyAir).connect(bodyWood).connect(bodyFocus);
      nodes.push(bodyAir, bodyWood, bodyFocus);
      chainHead = bodyFocus;

      basePeakScale = 0.22;
      attackSec = 0.0065;
      releaseSec = 0.075;
      sustainRatio = 0.7;
      decayWindow = 0.42;
      brightStartHz = Math.max(fundamental * 2.0, 1550 + 3200 * normVel);
      warmEndHz = Math.max(fundamental * 1.7, 1100 + 1500 * normVel);
      toneQ = 0.7;
      filterDecaySec = 0.34;
      break;
    }

    case "guitar-resonator": {
      const { src, durationSec: bufDur } = createStringSource(
        ctx,
        safePitch,
        "acoustic-metallic",
        0,
      );
      src.connect(voiceIn);
      sources.push(src);
      sourceOffsets.push(0);
      nodes.push(src);
      maxBufDur = bufDur;

      const hp = createHighpass(ctx, 120, 0.75, nyquist, safeStart);
      const coneLow = createPeaking(ctx, 680, 2.6, 5.5, nyquist, safeStart);
      const coneRing = createPeaking(ctx, 1650, 3.2, 6.0, nyquist, safeStart);
      const coneEdge = createPeaking(ctx, 3200, 2.4, 3.8, nyquist, safeStart);
      voiceIn.connect(hp).connect(coneLow).connect(coneRing).connect(coneEdge);
      nodes.push(hp, coneLow, coneRing, coneEdge);
      chainHead = coneEdge;

      basePeakScale = 0.19;
      attackSec = 0.0016;
      releaseSec = 0.065;
      sustainRatio = 0.74;
      decayWindow = 0.48;
      brightStartHz = Math.max(fundamental * 2.6, 2600 + 4400 * normVel);
      warmEndHz = Math.max(fundamental * 2.1, 1950 + 2100 * normVel);
      toneQ = 0.95;
      filterDecaySec = 0.4;
      break;
    }

    case "guitar-slide": {
      const { src, durationSec: bufDur, rate } = createStringSource(
        ctx,
        safePitch,
        "acoustic-parlor",
        0,
      );
      // Bottleneck upward glissando (~1.6 semitones into target pitch).
      const slideStartRate = Math.max(0.125, rate * 2 ** (-1.6 / 12));
      const slideDur = clamp(0.068 - normVel * 0.015, 0.04, 0.085);
      src.playbackRate.setValueAtTime(slideStartRate, safeStart);
      src.playbackRate.exponentialRampToValueAtTime(rate, safeStart + slideDur);

      // Singing slide vibrato (~5.2 Hz, subtle +/-14 cents) blooming after the glide.
      const vibLfo = ctx.createOscillator();
      vibLfo.type = "sine";
      vibLfo.frequency.setValueAtTime(5.2, safeStart);
      const vibGain = ctx.createGain();
      vibGain.gain.setValueAtTime(0, safeStart);
      vibGain.gain.linearRampToValueAtTime(rate * 0.008, safeStart + slideDur + 0.09);
      vibLfo.connect(vibGain).connect(src.playbackRate);
      lfoSources.push(vibLfo);

      src.connect(voiceIn);
      sources.push(src);
      sourceOffsets.push(0);
      nodes.push(src, vibLfo, vibGain);
      maxBufDur = bufDur;

      const bodyLow = createPeaking(ctx, 115, 2.2, 3.2, nyquist, safeStart);
      const bodyMid = createPeaking(ctx, 260, 1.9, 2.4, nyquist, safeStart);
      const glassSing = createPeaking(ctx, 1150, 2.0, 2.8, nyquist, safeStart);
      voiceIn.connect(bodyLow).connect(bodyMid).connect(glassSing);
      nodes.push(bodyLow, bodyMid, glassSing);
      chainHead = glassSing;

      basePeakScale = 0.21;
      attackSec = 0.011;
      releaseSec = 0.1;
      sustainRatio = 0.84;
      decayWindow = 0.65;
      brightStartHz = Math.max(fundamental * 2.2, 2000 + 2800 * normVel);
      warmEndHz = Math.max(fundamental * 1.9, 1500 + 1600 * normVel);
      toneQ = 0.8;
      filterDecaySec = 0.52;
      break;
    }

    case "guitar-flamenco": {
      const { src, durationSec: bufDur } = createStringSource(
        ctx,
        safePitch,
        "nylon-flamenco",
        0,
      );
      src.connect(voiceIn);
      sources.push(src);
      sourceOffsets.push(0);
      nodes.push(src);
      maxBufDur = bufDur;

      const hp = createHighpass(ctx, 95, 0.7, nyquist, safeStart);
      const cypressLow = createPeaking(ctx, 115, 2.2, 2.8, nyquist, safeStart);
      const cypressPunch = createPeaking(ctx, 310, 2.0, 3.4, nyquist, safeStart);
      const nailSnap = createPeaking(ctx, 2100, 1.8, 3.8, nyquist, safeStart);
      voiceIn.connect(hp).connect(cypressLow).connect(cypressPunch).connect(nailSnap);
      nodes.push(hp, cypressLow, cypressPunch, nailSnap);
      chainHead = nailSnap;

      basePeakScale = 0.21;
      attackSec = 0.0014;
      releaseSec = 0.05;
      sustainRatio = 0.56;
      decayWindow = 0.28;
      brightStartHz = Math.max(fundamental * 2.4, 2100 + 4000 * normVel);
      warmEndHz = Math.max(fundamental * 1.8, 1250 + 1500 * normVel);
      toneQ = 0.8;
      filterDecaySec = 0.26;
      break;
    }

    case "guitar-baritone": {
      const { src, durationSec: bufDur } = createStringSource(ctx, safePitch, "electric-bridge", 0);
      src.connect(voiceIn);
      sources.push(src);
      sourceOffsets.push(0);
      nodes.push(src);
      maxBufDur = bufDur;

      const deepLow = createPeaking(ctx, 95, 1.5, 4.2, nyquist, safeStart);
      const lowBody = createPeaking(ctx, 220, 1.3, 2.4, nyquist, safeStart);
      const westernScoop = createPeaking(ctx, 600, 1.1, -3.0, nyquist, safeStart);
      const bariTwang = createPeaking(ctx, 2400, 1.8, 4.5, nyquist, safeStart);
      voiceIn.connect(deepLow).connect(lowBody).connect(westernScoop).connect(bariTwang);
      nodes.push(deepLow, lowBody, westernScoop, bariTwang);

      const warmBari = attachWaveShaper(
        ctx,
        bariTwang,
        1.2 + normVel * 0.45,
        0.78,
        getWarmCurve(),
        safeStart,
        nodes,
      );

      chainHead = attachFeedforwardTaps(
        ctx,
        warmBari,
        [{ delaySec: 0.038, level: 0.2, filterType: "bandpass", filterHz: 1600, filterQ: 1.2 }],
        nyquist,
        safeStart,
        nodes,
      );

      basePeakScale = 0.21;
      attackSec = 0.002;
      releaseSec = 0.11;
      sustainRatio = 0.84;
      decayWindow = 0.68;
      brightStartHz = Math.max(fundamental * 2.8, 2800 + 3200 * normVel);
      warmEndHz = Math.max(fundamental * 2.2, 2100 + 1800 * normVel);
      toneQ = 0.85;
      filterDecaySec = 0.5;
      break;
    }

    case "mandolin": {
      // Paired unison courses for classic double-course mandolin shimmer.
      const primary = createStringSource(ctx, safePitch, "mandolin-steel", -4.0);
      const secondary = createStringSource(ctx, safePitch, "mandolin-steel", 5.5);
      const g1 = ctx.createGain();
      const g2 = ctx.createGain();
      g1.gain.setValueAtTime(0.62, safeStart);
      g2.gain.setValueAtTime(0.56, safeStart);
      primary.src.connect(g1).connect(voiceIn);
      secondary.src.connect(g2).connect(voiceIn);
      sources.push(primary.src, secondary.src);
      sourceOffsets.push(0, 0.0018);
      nodes.push(primary.src, secondary.src, g1, g2);
      maxBufDur = Math.min(primary.durationSec, secondary.durationSec);

      const hp = createHighpass(ctx, 190, 0.75, nyquist, safeStart);
      const pearBody = createPeaking(ctx, 420, 2.2, 3.8, nyquist, safeStart);
      const mandoMid = createPeaking(ctx, 1150, 1.9, 3.4, nyquist, safeStart);
      const sparkle = createPeaking(ctx, 3400, 1.8, 4.2, nyquist, safeStart);
      voiceIn.connect(hp).connect(pearBody).connect(mandoMid).connect(sparkle);
      nodes.push(hp, pearBody, mandoMid, sparkle);
      chainHead = sparkle;

      basePeakScale = 0.19;
      attackSec = 0.0013;
      releaseSec = 0.045;
      sustainRatio = 0.54;
      decayWindow = 0.24;
      brightStartHz = Math.max(fundamental * 3.0, 3200 + 5200 * normVel);
      warmEndHz = Math.max(fundamental * 2.2, 2100 + 2200 * normVel);
      toneQ = 0.9;
      filterDecaySec = 0.25;
      break;
    }

    case "banjo": {
      const { src, durationSec: bufDur } = createStringSource(ctx, safePitch, "banjo-drum", 0);
      src.connect(voiceIn);
      sources.push(src);
      sourceOffsets.push(0);
      nodes.push(src);
      maxBufDur = bufDur;

      const hp = createHighpass(ctx, 180, 0.8, nyquist, safeStart);
      const drumHead = createPeaking(ctx, 380, 2.4, 4.5, nyquist, safeStart);
      const banjoTwang = createPeaking(ctx, 1450, 2.2, 5.2, nyquist, safeStart);
      const crispSnap = createPeaking(ctx, 3100, 1.9, 3.6, nyquist, safeStart);
      voiceIn.connect(hp).connect(drumHead).connect(banjoTwang).connect(crispSnap);
      nodes.push(hp, drumHead, banjoTwang, crispSnap);
      chainHead = crispSnap;

      basePeakScale = 0.2;
      attackSec = 0.0011;
      releaseSec = 0.04;
      sustainRatio = 0.34;
      decayWindow = 0.18;
      brightStartHz = Math.max(fundamental * 2.8, 3000 + 4800 * normVel);
      warmEndHz = Math.max(fundamental * 2.0, 1850 + 2000 * normVel);
      toneQ = 0.95;
      filterDecaySec = 0.2;
      break;
    }

    case "ukulele": {
      const { src, durationSec: bufDur } = createStringSource(ctx, safePitch, "ukulele-nylon", 0);
      src.connect(voiceIn);
      sources.push(src);
      sourceOffsets.push(0);
      nodes.push(src);
      maxBufDur = bufDur;

      const hp = createHighpass(ctx, 185, 0.7, nyquist, safeStart);
      const ukeBody = createPeaking(ctx, 260, 2.1, 3.6, nyquist, safeStart);
      const ukeWarm = createPeaking(ctx, 580, 1.8, 3.0, nyquist, safeStart);
      const ukePop = createPeaking(ctx, 1850, 1.6, 2.2, nyquist, safeStart);
      voiceIn.connect(hp).connect(ukeBody).connect(ukeWarm).connect(ukePop);
      nodes.push(hp, ukeBody, ukeWarm, ukePop);
      chainHead = ukePop;

      basePeakScale = 0.21;
      attackSec = 0.0024;
      releaseSec = 0.055;
      sustainRatio = 0.56;
      decayWindow = 0.26;
      brightStartHz = Math.max(fundamental * 2.2, 2200 + 3000 * normVel);
      warmEndHz = Math.max(fundamental * 1.7, 1400 + 1400 * normVel);
      toneQ = 0.72;
      filterDecaySec = 0.26;
      break;
    }

    case "harp": {
      const { src, durationSec: bufDur } = createStringSource(ctx, safePitch, "harp-gut", 0);
      src.connect(voiceIn);
      sources.push(src);
      sourceOffsets.push(0);
      nodes.push(src);
      maxBufDur = bufDur;

      const hp = createHighpass(ctx, 60, 0.7, nyquist, safeStart);
      const soundboard = createPeaking(ctx, 180, 1.8, 2.8, nyquist, safeStart);
      const lushMid = createPeaking(ctx, 520, 1.5, 1.8, nyquist, safeStart);
      const harpAir = createPeaking(ctx, 4400, 1.4, 2.6, nyquist, safeStart);
      voiceIn.connect(hp).connect(soundboard).connect(lushMid).connect(harpAir);
      nodes.push(hp, soundboard, lushMid, harpAir);
      chainHead = harpAir;

      basePeakScale = 0.22;
      attackSec = 0.0035;
      releaseSec = 0.26;
      sustainRatio = 0.78;
      decayWindow = 0.85;
      brightStartHz = Math.max(fundamental * 2.6, 2600 + 4200 * normVel);
      warmEndHz = Math.max(fundamental * 1.9, 1500 + 1700 * normVel);
      toneQ = 0.65;
      filterDecaySec = 0.65;
      break;
    }

    case "sitar": {
      const main = createStringSource(ctx, safePitch, "sitar-jawari", 0);
      // Subtle ornamental meend scoop settling into target pitch over 38 ms.
      const meendStart = Math.max(0.125, main.rate * 2 ** (0.35 / 12));
      main.src.playbackRate.setValueAtTime(meendStart, safeStart);
      main.src.playbackRate.exponentialRampToValueAtTime(main.rate, safeStart + 0.038);

      const mainGain = ctx.createGain();
      mainGain.gain.setValueAtTime(0.84, safeStart);
      main.src.connect(mainGain).connect(voiceIn);
      sources.push(main.src);
      sourceOffsets.push(0);
      nodes.push(main.src, mainGain);
      maxBufDur = main.durationSec;

      // Sympathetic taraf shimmer (octave up when in MIDI range).
      if (safePitch + 12 <= 127) {
        const symp = createStringSource(ctx, safePitch + 12, "sitar-jawari", 3.5);
        const sympGain = ctx.createGain();
        sympGain.gain.setValueAtTime(0.01, safeStart);
        sympGain.gain.linearRampToValueAtTime(0.17, safeStart + 0.055);
        symp.src.connect(sympGain).connect(voiceIn);
        sources.push(symp.src);
        sourceOffsets.push(0.006);
        nodes.push(symp.src, sympGain);
        maxBufDur = Math.min(maxBufDur, symp.durationSec);
      }

      const hp = createHighpass(ctx, 110, 0.75, nyquist, safeStart);
      voiceIn.connect(hp);
      nodes.push(hp);

      const buzzed = attachWaveShaper(
        ctx,
        hp,
        1.55 + normVel * 0.65,
        0.72,
        getJawariCurve(),
        safeStart,
        nodes,
      );

      const gourdLow = createPeaking(ctx, 540, 2.5, 4.2, nyquist, safeStart);
      const nasalMid = createPeaking(ctx, 1380, 3.0, 5.8, nyquist, safeStart);
      const jawariAir = createPeaking(ctx, 2900, 2.6, 4.6, nyquist, safeStart);
      buzzed.connect(gourdLow).connect(nasalMid).connect(jawariAir);
      nodes.push(gourdLow, nasalMid, jawariAir);
      chainHead = jawariAir;

      basePeakScale = 0.18;
      attackSec = 0.0025;
      releaseSec = 0.16;
      sustainRatio = 0.8;
      decayWindow = 0.72;
      brightStartHz = Math.max(fundamental * 3.0, 3400 + 3800 * normVel);
      warmEndHz = Math.max(fundamental * 2.4, 2600 + 2000 * normVel);
      toneQ = 1.05;
      filterDecaySec = 0.6;
      break;
    }

    case "koto": {
      const { src, durationSec: bufDur, rate } = createStringSource(ctx, safePitch, "koto-silk", 0);
      // Crisp Japanese koto pitch-release ornament (+0.25 semitone settling in 32 ms).
      const kotoStart = Math.max(0.125, rate * 2 ** (0.25 / 12));
      src.playbackRate.setValueAtTime(kotoStart, safeStart);
      src.playbackRate.exponentialRampToValueAtTime(rate, safeStart + 0.032);
      src.connect(voiceIn);
      sources.push(src);
      sourceOffsets.push(0);
      nodes.push(src);
      maxBufDur = bufDur;

      const hp = createHighpass(ctx, 110, 0.75, nyquist, safeStart);
      const paulownia = createPeaking(ctx, 210, 2.0, 3.2, nyquist, safeStart);
      const kotoWood = createPeaking(ctx, 780, 2.2, 3.4, nyquist, safeStart);
      const tsumeSnap = createPeaking(ctx, 2600, 1.8, 4.0, nyquist, safeStart);
      voiceIn.connect(hp).connect(paulownia).connect(kotoWood).connect(tsumeSnap);
      nodes.push(hp, paulownia, kotoWood, tsumeSnap);
      chainHead = tsumeSnap;

      basePeakScale = 0.2;
      attackSec = 0.0015;
      releaseSec = 0.11;
      sustainRatio = 0.64;
      decayWindow = 0.38;
      brightStartHz = Math.max(fundamental * 2.8, 2800 + 4400 * normVel);
      warmEndHz = Math.max(fundamental * 2.0, 1750 + 1800 * normVel);
      toneQ = 0.85;
      filterDecaySec = 0.35;
      break;
    }
  }

  // Dynamic velocity-sensitive lowpass filter.
  const tone = ctx.createBiquadFilter();
  tone.type = "lowpass";
  tone.Q.setValueAtTime(clamp(toneQ, 0.2, 12), safeStart);
  const startCutoff = clampFreq(brightStartHz, nyquist);
  const endCutoff = clampFreq(Math.min(startCutoff, warmEndHz), nyquist);
  chainHead.connect(tone);
  tone.connect(env);
  nodes.push(tone);

  const effectiveRelease = Math.min(releaseSec, rawDur);
  const effectiveDur = Math.min(rawDur, Math.max(0.025, maxBufDur - effectiveRelease - 0.02));
  const safeAttack = Math.min(attackSec, effectiveDur * 0.35);

  tone.frequency.setValueAtTime(startCutoff, safeStart);
  tone.frequency.exponentialRampToValueAtTime(
    endCutoff,
    safeStart + Math.max(0.015, Math.min(effectiveDur, filterDecaySec)),
  );

  // Schedule clickless amplitude envelope with strict polyphonic headroom clamp.
  const peak = clamp(safeVel * basePeakScale, MIN_GAIN, MAX_VOICE_GAIN);
  const sustain = Math.max(MIN_GAIN, peak * sustainRatio);
  const attackEnd = safeStart + safeAttack;
  const noteOff = safeStart + effectiveDur;
  const decayEnd = Math.min(noteOff, attackEnd + Math.max(0.02, decayWindow));
  const releaseEnd = noteOff + effectiveRelease;

  env.gain.linearRampToValueAtTime(peak, attackEnd);
  if (decayEnd > attackEnd + 0.001) {
    env.gain.exponentialRampToValueAtTime(sustain, decayEnd);
  }
  if (noteOff > decayEnd + 0.001) {
    env.gain.setValueAtTime(sustain, noteOff);
  }
  env.gain.exponentialRampToValueAtTime(MIN_GAIN, releaseEnd);
  env.gain.linearRampToValueAtTime(0, releaseEnd + 0.004);

  const totalStopDur = effectiveDur + effectiveRelease + 0.02;
  const allScheduled: AudioScheduledSourceNode[] = [];

  sources.forEach((src, index) => {
    const offset = sourceOffsets[index] ?? 0;
    if ("buffer" in src) {
      (src as AudioBufferSourceNode).start(safeStart + offset, 0, totalStopDur);
    } else {
      src.start(safeStart + offset);
      src.stop(safeStart + offset + totalStopDur);
    }
    allScheduled.push(src);
  });

  for (const lfo of lfoSources) {
    lfo.start(safeStart);
    lfo.stop(safeStart + totalStopDur);
    allScheduled.push(lfo);
  }

  return createCancelHandle(ctx, allScheduled, nodes, env, safeStart);
}
