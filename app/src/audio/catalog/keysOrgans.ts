// 14 Pianos, Vintage Keys & Organs catalog metadata and Web Audio synthesis voices.
// Compatible with both AudioContext and OfflineAudioContext.

export interface KeysOrganMeta {
  id: string;
  label: string;
  category: "Pianos & Keys" | "Organs";
  gmProgram: number;
  description: string;
  tags: readonly string[];
}

export const KEYS_ORGANS_CATALOG: readonly KeysOrganMeta[] = [
  {
    id: "piano-bright",
    label: "Bright Pop Grand",
    category: "Pianos & Keys",
    gmProgram: 1,
    description: "Crisp, clear studio pop grand piano with punchy attack that cuts through dense mixes.",
    tags: ["piano", "pop", "beatles", "bright", "cut", "ballad", "clear"],
  },
  {
    id: "piano-honkytonk",
    label: "Honky-Tonk Upright",
    category: "Pianos & Keys",
    gmProgram: 3,
    description: "Detuned vintage saloon upright with lively chorus beating and woody midrange bark.",
    tags: ["piano", "saloon", "vintage", "detuned", "rock", "ragtime", "retro"],
  },
  {
    id: "piano-lofi",
    label: "Lo-Fi Tape Piano",
    category: "Pianos & Keys",
    gmProgram: 1,
    description: "Warm, dusty mellow piano with gentle analog tape wobble and rolled-off highs.",
    tags: ["piano", "lofi", "chillhop", "warm", "dusty", "tape", "mellow", "wobble"],
  },
  {
    id: "piano-tack",
    label: "Vintage Tack Piano",
    category: "Pianos & Keys",
    gmProgram: 3,
    description: "Percussive thumbtack-prepared upright piano with bright metallic hammer click.",
    tags: ["piano", "percussive", "indie", "folk", "retro", "bright", "crisp"],
  },
  {
    id: "epiano-suitcase",
    label: "Suitcase Rhodes Bell",
    category: "Pianos & Keys",
    gmProgram: 4,
    description: "Warm Rhodes electric piano with shimmering tine bell overtones and smooth suitcase tremolo.",
    tags: ["rhodes", "epiano", "neosoul", "jazz", "rnb", "warm", "bell", "tremolo", "fleetwood mac", "frank ocean"],
  },
  {
    id: "epiano-fm",
    label: "DX7 80s FM EP",
    category: "Pianos & Keys",
    gmProgram: 5,
    description: "Glassy 1980s FM electric piano with sparkling bell-tine transient and silky sustain.",
    tags: ["fm", "80s", "ballad", "glassy", "pop", "rnb", "sparkle", "bell"],
  },
  {
    id: "organ-combo",
    label: "Vox Combo Organ",
    category: "Organs",
    gmProgram: 17,
    description: "Bright, reedy 1960s transistor combo organ with nasal bite and vintage vibrato.",
    tags: ["organ", "60s", "garage", "indie", "retro", "bright", "reedy"],
  },
  {
    id: "organ-pipe",
    label: "Cathedral Pipe Organ",
    category: "Organs",
    gmProgram: 19,
    description: "Majestic multi-rank cathedral pipe organ with deep sub-octave weight and airy chiff.",
    tags: ["organ", "classical", "epic", "cinematic", "gothic", "huge"],
  },
  {
    id: "organ-gospel",
    label: "Gospel Drawbar B3",
    category: "Organs",
    gmProgram: 16,
    description: "Rich Hammond B3 drawbar organ with key-click percussion, warm drive, and rotary swirl.",
    tags: ["organ", "gospel", "soul", "blues", "warm", "leslie", "rich", "rnb"],
  },
  {
    id: "harpsichord",
    label: "Baroque Harpsichord",
    category: "Pianos & Keys",
    gmProgram: 6,
    description: "Crisp quill-plucked baroque harpsichord with dual 8' and 4' choirs and chamber brilliance.",
    tags: ["harpsichord", "baroque", "beatles", "plucked", "bright", "chamber"],
  },
  {
    id: "celesta",
    label: "Dreamy Celesta",
    category: "Pianos & Keys",
    gmProgram: 8,
    description: "Delicate struck-plate celesta with crystalline bell shimmer and lullaby-like sustain.",
    tags: ["celesta", "bell", "radiohead", "lullaby", "cinematic", "magical", "delicate"],
  },
  {
    id: "piano-toy",
    label: "Indie Toy Piano",
    category: "Pianos & Keys",
    gmProgram: 8,
    description: "Quirky miniature metal-rod toy piano with plinky inharmonic bell overtones and woody clack.",
    tags: ["toy", "indie", "quirky", "percussive", "bell", "folk"],
  },
  {
    id: "mellotron-flute",
    label: "Mellotron Tape Flute",
    category: "Pianos & Keys",
    gmProgram: 73,
    description: "Psychedelic vintage tape-loop flute with breathy air, subtle pitch drift, and lo-fi warmth.",
    tags: ["mellotron", "beatles", "strawberry fields", "vintage", "tape", "psychedelic", "warm"],
  },
  {
    id: "accordion",
    label: "Parisian Accordion",
    category: "Organs",
    gmProgram: 21,
    description: "Warm French musette accordion with detuned dual reeds and expressive bellows swell.",
    tags: ["accordion", "folk", "french", "waltz", "warm", "reed", "indie"],
  },
];

// ---------------------------------------------------------------------------
// Shared Web Audio helpers
// ---------------------------------------------------------------------------

const MAX_VOICE_GAIN = 0.35;
const MIN_GAIN = 0.0001;

const midiToHz = (pitch: number): number => 440 * Math.pow(2, (pitch - 69) / 12);

function clampFreq(hz: number, nyquist: number): number {
  return Math.min(nyquist, Math.max(20, hz));
}

function normalizeVelocity(velocity: number): number {
  if (!Number.isFinite(velocity) || velocity <= 0) return 0;
  // Support both normalized 0..1 (+ headroom) and 0..127 MIDI velocity.
  return velocity > 2 ? Math.min(1, velocity / 127) : velocity;
}

const noiseBufferCache = new WeakMap<BaseAudioContext, AudioBuffer>();

function getNoiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  const cached = noiseBufferCache.get(ctx);
  if (cached) return cached;
  const sampleRate = ctx.sampleRate || 44100;
  const length = Math.max(1024, Math.floor(sampleRate * 1.5));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  // Deterministic linear congruential generator for consistent offline/realtime noise
  let seed = 0x12345678;
  for (let i = 0; i < length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    data[i] = (seed / 0xffffffff) * 2 - 1;
  }
  noiseBufferCache.set(ctx, buffer);
  return buffer;
}

let softClipCurveCache: Float32Array<ArrayBuffer> | null = null;
function getSoftClipCurve(): Float32Array<ArrayBuffer> {
  if (!softClipCurveCache) {
    const len = 512;
    const curve = new Float32Array(new ArrayBuffer(len * 4));
    for (let i = 0; i < len; i++) {
      const x = (i * 2) / (len - 1) - 1;
      curve[i] = Math.tanh(x * 1.8) / Math.tanh(1.8);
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
      // Gentle asymmetric tube-like warmth
      curve[i] = Math.tanh((x + 0.08 * x * x) * 2.3) / Math.tanh(2.3);
    }
    warmDriveCurveCache = curve;
  }
  return warmDriveCurveCache;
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

function scheduleAdsr(
  param: AudioParam,
  at: number,
  dur: number,
  peak: number,
  attackSec: number,
  decaySec: number,
  sustainRatio: number,
  releaseSec: number,
): { noteOff: number; releaseEnd: number; stopTime: number } {
  const safePeak = Math.max(MIN_GAIN, peak);
  const attack = Math.min(attackSec, dur * 0.4);
  const attackEnd = at + attack;
  const noteOff = at + dur;
  const decayEnd = Math.min(noteOff, attackEnd + decaySec);
  const sustain = Math.max(MIN_GAIN, safePeak * sustainRatio);
  const releaseEnd = noteOff + releaseSec;
  const stopTime = releaseEnd + 0.025;

  param.setValueAtTime(0, 0);
  param.setValueAtTime(0, at);
  param.linearRampToValueAtTime(safePeak, attackEnd);
  if (decayEnd > attackEnd) {
    param.exponentialRampToValueAtTime(sustain, decayEnd);
  }
  if (noteOff > decayEnd) {
    param.setValueAtTime(sustain, noteOff);
  }
  param.exponentialRampToValueAtTime(MIN_GAIN, releaseEnd);
  param.linearRampToValueAtTime(0, releaseEnd + 0.006);

  return { noteOff, releaseEnd, stopTime };
}

function addNoiseTransient(
  ctx: BaseAudioContext,
  target: AudioNode,
  sources: AudioScheduledSourceNode[],
  nodes: AudioNode[],
  at: number,
  durSec: number,
  level: number,
  filterType: BiquadFilterType,
  filterHz: number,
  q: number,
  nyquist: number,
): void {
  const safeLevel = Math.max(MIN_GAIN, level);
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);
  src.loop = true;

  const filt = ctx.createBiquadFilter();
  filt.type = filterType;
  filt.frequency.setValueAtTime(clampFreq(filterHz, nyquist), at);
  filt.Q.setValueAtTime(q, at);

  const g = ctx.createGain();
  g.gain.setValueAtTime(0, 0);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(safeLevel, at + Math.min(0.002, durSec * 0.25));
  g.gain.exponentialRampToValueAtTime(MIN_GAIN, at + durSec);
  g.gain.linearRampToValueAtTime(0, at + durSec + 0.004);

  src.connect(filt).connect(g).connect(target);
  src.start(at);
  src.stop(at + durSec + 0.015);
  sources.push(src);
  nodes.push(src, filt, g);
}

// ---------------------------------------------------------------------------
// 1. Bright Pop Grand (`piano-bright`)
// ---------------------------------------------------------------------------

function renderPianoBright(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.3));
  const env = ctx.createGain();
  const { stopTime } = scheduleAdsr(env.gain, at, dur, peak, 0.003, 1.35, 0.22, 0.26);

  const presence = ctx.createBiquadFilter();
  presence.type = "highshelf";
  presence.frequency.setValueAtTime(clampFreq(2800, nyquist), at);
  presence.gain.setValueAtTime(3.2 + normVel * 2.5, at);

  const lpf = ctx.createBiquadFilter();
  lpf.type = "lowpass";
  lpf.Q.setValueAtTime(0.8, at);
  const openHz = clampFreq(Math.max(hz * 7, 3600 + normVel * 5200), nyquist);
  const settleHz = clampFreq(Math.max(hz * 3.2, 1800 + normVel * 1900), nyquist);
  lpf.frequency.setValueAtTime(openHz, at);
  lpf.frequency.exponentialRampToValueAtTime(settleHz, at + Math.min(dur + 0.2, 0.55));

  lpf.connect(presence).connect(env).connect(dest);

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [env, presence, lpf];

  // Tightly tuned pop grand string pair
  const oscSpecs: Array<{ type: OscillatorType; ratio: number; detune: number; gain: number; decay?: number }> = [
    { type: "triangle", ratio: 1, detune: -1.8, gain: 0.56 },
    { type: "sawtooth", ratio: 1, detune: 1.8, gain: 0.26 },
    { type: "sine", ratio: 2, detune: 0.5, gain: 0.24 + normVel * 0.12, decay: 0.5 },
    { type: "sine", ratio: 3, detune: -1, gain: 0.1 + normVel * 0.1, decay: 0.25 },
  ];

  for (const spec of oscSpecs) {
    const freq = hz * spec.ratio;
    if (freq >= nyquist) continue;
    const osc = ctx.createOscillator();
    osc.type = spec.type;
    osc.frequency.setValueAtTime(clampFreq(freq, nyquist), at);
    osc.detune.setValueAtTime(spec.detune, at);
    const g = ctx.createGain();
    g.gain.setValueAtTime(spec.gain, at);
    if (spec.decay) {
      g.gain.exponentialRampToValueAtTime(MIN_GAIN, at + Math.min(dur + 0.15, spec.decay));
    }
    osc.connect(g).connect(lpf);
    osc.start(at);
    osc.stop(stopTime);
    sources.push(osc);
    nodes.push(osc, g);
  }

  // Crisp felt-hammer transient
  addNoiseTransient(ctx, lpf, sources, nodes, at, 0.014, 0.14 + normVel * 0.14, "bandpass", 3400, 1.4, nyquist);

  return createCancelFn(ctx, sources, nodes, env, at);
}

// ---------------------------------------------------------------------------
// 2. Honky-Tonk Upright (`piano-honkytonk`)
// ---------------------------------------------------------------------------

function renderPianoHonkytonk(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.29));
  const env = ctx.createGain();
  const { stopTime } = scheduleAdsr(env.gain, at, dur, peak, 0.003, 0.95, 0.18, 0.18);

  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.setValueAtTime(clampFreq(115, nyquist), at);

  const body = ctx.createBiquadFilter();
  body.type = "peaking";
  body.frequency.setValueAtTime(clampFreq(1450, nyquist), at);
  body.Q.setValueAtTime(1.5, at);
  body.gain.setValueAtTime(4.5, at);

  const lpf = ctx.createBiquadFilter();
  lpf.type = "lowpass";
  lpf.frequency.setValueAtTime(clampFreq(Math.max(hz * 6, 3400 + normVel * 3200), nyquist), at);
  lpf.frequency.exponentialRampToValueAtTime(clampFreq(Math.max(hz * 2.8, 1700), nyquist), at + Math.min(dur + 0.15, 0.4));

  hp.connect(body).connect(lpf).connect(env).connect(dest);

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [env, hp, body, lpf];

  // 3 detuned saloon strings for classic ragtime chorus beating
  const strings: Array<{ type: OscillatorType; detune: number; gain: number }> = [
    { type: "sawtooth", detune: -15, gain: 0.24 },
    { type: "triangle", detune: 0, gain: 0.44 },
    { type: "sawtooth", detune: 17, gain: 0.24 },
  ];

  for (const s of strings) {
    const osc = ctx.createOscillator();
    osc.type = s.type;
    osc.frequency.setValueAtTime(hz, at);
    osc.detune.setValueAtTime(s.detune, at);
    const g = ctx.createGain();
    g.gain.setValueAtTime(s.gain, at);
    osc.connect(g).connect(hp);
    osc.start(at);
    osc.stop(stopTime);
    sources.push(osc);
    nodes.push(osc, g);
  }

  // Bright detuned upper harmonic
  if (hz * 2 < nyquist) {
    const h2 = ctx.createOscillator();
    h2.type = "sine";
    h2.frequency.setValueAtTime(hz * 2, at);
    h2.detune.setValueAtTime(-19, at);
    const h2g = ctx.createGain();
    h2g.gain.setValueAtTime(0.18 + normVel * 0.12, at);
    h2g.gain.exponentialRampToValueAtTime(MIN_GAIN, at + Math.min(dur + 0.1, 0.32));
    h2.connect(h2g).connect(hp);
    h2.start(at);
    h2.stop(stopTime);
    sources.push(h2);
    nodes.push(h2, h2g);
  }

  addNoiseTransient(ctx, hp, sources, nodes, at, 0.015, 0.18 + normVel * 0.15, "bandpass", 2600, 1.8, nyquist);

  return createCancelFn(ctx, sources, nodes, env, at);
}

// ---------------------------------------------------------------------------
// 3. Lo-Fi Tape Piano (`piano-lofi`)
// ---------------------------------------------------------------------------

function renderPianoLofi(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.29));
  const env = ctx.createGain();
  const { stopTime } = scheduleAdsr(env.gain, at, dur, peak, 0.011, 1.25, 0.26, 0.34);

  const lpf = ctx.createBiquadFilter();
  lpf.type = "lowpass";
  lpf.Q.setValueAtTime(1.1, at);
  const startCut = clampFreq(Math.max(hz * 3.0, 1250 + normVel * 1100), nyquist);
  const endCut = clampFreq(Math.max(hz * 1.8, 780 + normVel * 550), nyquist);
  lpf.frequency.setValueAtTime(startCut, at);
  lpf.frequency.exponentialRampToValueAtTime(endCut, at + Math.min(dur + 0.2, 0.45));

  const sat = ctx.createWaveShaper();
  sat.curve = getSoftClipCurve();
  sat.oversample = "2x";

  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.setValueAtTime(clampFreq(95, nyquist), at);

  lpf.connect(sat).connect(hp).connect(env).connect(dest);

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [env, lpf, sat, hp];

  // Tape wow + flutter pitch drift LFOs
  const wowLfo = ctx.createOscillator();
  wowLfo.type = "sine";
  wowLfo.frequency.setValueAtTime(0.85, at);
  const wowDepth = ctx.createGain();
  wowDepth.gain.setValueAtTime(9.5, at);
  wowLfo.connect(wowDepth);

  const flutterLfo = ctx.createOscillator();
  flutterLfo.type = "sine";
  flutterLfo.frequency.setValueAtTime(4.6, at);
  const flutterDepth = ctx.createGain();
  flutterDepth.gain.setValueAtTime(3.2, at);
  flutterLfo.connect(flutterDepth);

  const body1 = ctx.createOscillator();
  body1.type = "triangle";
  body1.frequency.setValueAtTime(hz, at);
  body1.detune.setValueAtTime(-3, at);
  const g1 = ctx.createGain();
  g1.gain.setValueAtTime(0.62, at);

  const body2 = ctx.createOscillator();
  body2.type = "sine";
  body2.frequency.setValueAtTime(hz, at);
  body2.detune.setValueAtTime(4, at);
  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(0.38, at);

  wowDepth.connect(body1.detune);
  wowDepth.connect(body2.detune);
  flutterDepth.connect(body1.detune);
  flutterDepth.connect(body2.detune);

  body1.connect(g1).connect(lpf);
  body2.connect(g2).connect(lpf);

  for (const osc of [wowLfo, flutterLfo, body1, body2]) {
    osc.start(at);
    osc.stop(stopTime);
    sources.push(osc);
  }
  nodes.push(wowLfo, wowDepth, flutterLfo, flutterDepth, body1, g1, body2, g2);

  // Subtle dusty tape noise floor gated with note envelope
  const hiss = ctx.createBufferSource();
  hiss.buffer = getNoiseBuffer(ctx);
  hiss.loop = true;
  const hissFilter = ctx.createBiquadFilter();
  hissFilter.type = "bandpass";
  hissFilter.frequency.setValueAtTime(clampFreq(2100, nyquist), at);
  hissFilter.Q.setValueAtTime(0.9, at);
  const hissGain = ctx.createGain();
  hissGain.gain.setValueAtTime(0.025, at);
  hiss.connect(hissFilter).connect(hissGain).connect(env);
  hiss.start(at);
  hiss.stop(stopTime);
  sources.push(hiss);
  nodes.push(hiss, hissFilter, hissGain);

  return createCancelFn(ctx, sources, nodes, env, at);
}

// ---------------------------------------------------------------------------
// 4. Vintage Tack Piano (`piano-tack`)
// ---------------------------------------------------------------------------

function renderPianoTack(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.29));
  const env = ctx.createGain();
  const { stopTime } = scheduleAdsr(env.gain, at, dur, peak, 0.002, 0.85, 0.16, 0.18);

  const peakEq = ctx.createBiquadFilter();
  peakEq.type = "peaking";
  peakEq.frequency.setValueAtTime(clampFreq(2700, nyquist), at);
  peakEq.Q.setValueAtTime(1.6, at);
  peakEq.gain.setValueAtTime(5.5, at);

  const lpf = ctx.createBiquadFilter();
  lpf.type = "lowpass";
  lpf.frequency.setValueAtTime(clampFreq(Math.max(hz * 8, 5600 + normVel * 3800), nyquist), at);
  lpf.frequency.exponentialRampToValueAtTime(clampFreq(Math.max(hz * 3.5, 2200), nyquist), at + Math.min(dur + 0.1, 0.35));

  peakEq.connect(lpf).connect(env).connect(dest);

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [env, peakEq, lpf];

  const o1 = ctx.createOscillator();
  o1.type = "sawtooth";
  o1.frequency.setValueAtTime(hz, at);
  o1.detune.setValueAtTime(-4.5, at);
  const g1 = ctx.createGain();
  g1.gain.setValueAtTime(0.42, at);
  o1.connect(g1).connect(peakEq);

  const o2 = ctx.createOscillator();
  o2.type = "triangle";
  o2.frequency.setValueAtTime(hz, at);
  o2.detune.setValueAtTime(5, at);
  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(0.48, at);
  o2.connect(g2).connect(peakEq);

  o1.start(at);
  o2.start(at);
  o1.stop(stopTime);
  o2.stop(stopTime);
  sources.push(o1, o2);
  nodes.push(o1, g1, o2, g2);

  // Metallic thumbtack ping partial
  const pingFreq = hz * 6.15;
  if (pingFreq < nyquist) {
    const ping = ctx.createOscillator();
    ping.type = "sine";
    ping.frequency.setValueAtTime(clampFreq(pingFreq, nyquist), at);
    const pg = ctx.createGain();
    pg.gain.setValueAtTime(0.18 + normVel * 0.16, at);
    pg.gain.exponentialRampToValueAtTime(MIN_GAIN, at + 0.032);
    ping.connect(pg).connect(peakEq);
    ping.start(at);
    ping.stop(stopTime);
    sources.push(ping);
    nodes.push(ping, pg);
  }

  // Crisp tack-on-string click burst
  addNoiseTransient(ctx, peakEq, sources, nodes, at, 0.016, 0.3 + normVel * 0.22, "bandpass", 4600, 2.2, nyquist);

  return createCancelFn(ctx, sources, nodes, env, at);
}

// ---------------------------------------------------------------------------
// 5. Suitcase Rhodes Bell (`epiano-suitcase`)
// ---------------------------------------------------------------------------

function renderEpianoSuitcase(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.31));
  const env = ctx.createGain();
  const { stopTime } = scheduleAdsr(env.gain, at, dur, peak, 0.005, 1.5, 0.38, 0.28);

  const warmth = ctx.createBiquadFilter();
  warmth.type = "lowpass";
  warmth.Q.setValueAtTime(0.75, at);
  warmth.frequency.setValueAtTime(clampFreq(Math.max(hz * 5.2, 2200 + normVel * 3200), nyquist), at);
  warmth.frequency.exponentialRampToValueAtTime(clampFreq(Math.max(hz * 2.5, 1200 + normVel * 1100), nyquist), at + Math.min(dur + 0.1, 0.4));

  const tube = ctx.createWaveShaper();
  tube.curve = getWarmDriveCurve();
  tube.oversample = "2x";

  // Classic Suitcase tremolo stage (modulated around 0.84 ± 0.16)
  const tremGain = ctx.createGain();
  tremGain.gain.setValueAtTime(0.84, at);
  const tremLfo = ctx.createOscillator();
  tremLfo.type = "sine";
  tremLfo.frequency.setValueAtTime(4.6, at);
  const tremDepth = ctx.createGain();
  tremDepth.gain.setValueAtTime(0.16, at);
  tremLfo.connect(tremDepth).connect(tremGain.gain);

  warmth.connect(tube).connect(env).connect(tremGain).connect(dest);

  const sources: AudioScheduledSourceNode[] = [tremLfo];
  const nodes: AudioNode[] = [env, warmth, tube, tremGain, tremLfo, tremDepth];

  tremLfo.start(at);
  tremLfo.stop(stopTime);

  // Warm fundamental sine
  const body = ctx.createOscillator();
  body.type = "sine";
  body.frequency.setValueAtTime(hz, at);
  const bodyGain = ctx.createGain();
  bodyGain.gain.setValueAtTime(0.76, at);
  body.connect(bodyGain).connect(warmth);
  body.start(at);
  body.stop(stopTime);
  sources.push(body);
  nodes.push(body, bodyGain);

  // Bell tine harmonics
  const tines: Array<{ ratio: number; detune: number; level: number; decay: number }> = [
    { ratio: 2, detune: 1.4, level: 0.18 + normVel * 0.14, decay: 0.34 },
    { ratio: 3, detune: -1.8, level: 0.08 + normVel * 0.14, decay: 0.16 },
    { ratio: 7, detune: 2.5, level: 0.03 + normVel * normVel * 0.1, decay: 0.075 },
  ];

  for (const t of tines) {
    const freq = hz * t.ratio;
    if (freq >= nyquist) continue;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(clampFreq(freq, nyquist), at);
    osc.detune.setValueAtTime(t.detune, at);
    const g = ctx.createGain();
    g.gain.setValueAtTime(t.level, at);
    g.gain.exponentialRampToValueAtTime(MIN_GAIN, at + Math.min(dur + 0.12, t.decay));
    osc.connect(g).connect(warmth);
    osc.start(at);
    osc.stop(stopTime);
    sources.push(osc);
    nodes.push(osc, g);
  }

  return createCancelFn(ctx, sources, nodes, env, at);
}

// ---------------------------------------------------------------------------
// 6. DX7 80s FM EP (`epiano-fm`)
// ---------------------------------------------------------------------------

function renderEpianoFm(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.3));
  const env = ctx.createGain();
  const { stopTime } = scheduleAdsr(env.gain, at, dur, peak, 0.002, 1.4, 0.34, 0.32);

  const sparkle = ctx.createBiquadFilter();
  sparkle.type = "highshelf";
  sparkle.frequency.setValueAtTime(clampFreq(3400, nyquist), at);
  sparkle.gain.setValueAtTime(2.5 + normVel * 2.0, at);
  sparkle.connect(env).connect(dest);

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [env, sparkle];

  // Operator pair 1: Warm FM body (1:1 ratio)
  const car1 = ctx.createOscillator();
  car1.type = "sine";
  car1.frequency.setValueAtTime(hz, at);
  const mod1 = ctx.createOscillator();
  mod1.type = "sine";
  mod1.frequency.setValueAtTime(hz, at);
  const mod1Gain = ctx.createGain();
  const mod1Index = hz * (0.45 + normVel * 1.15);
  mod1Gain.gain.setValueAtTime(Math.max(MIN_GAIN, mod1Index), at);
  mod1Gain.gain.exponentialRampToValueAtTime(Math.max(MIN_GAIN, hz * 0.08), at + Math.min(dur + 0.2, 0.65));
  const car1Gain = ctx.createGain();
  car1Gain.gain.setValueAtTime(0.68, at);

  mod1.connect(mod1Gain).connect(car1.frequency);
  car1.connect(car1Gain).connect(sparkle);

  // Operator pair 2: Iconic DX7 14:1 glassy tine sparkle
  const car2 = ctx.createOscillator();
  car2.type = "sine";
  car2.frequency.setValueAtTime(hz, at);
  car2.detune.setValueAtTime(3.2, at);
  const car2Gain = ctx.createGain();
  car2Gain.gain.setValueAtTime(0.24 + normVel * 0.14, at);
  car2Gain.gain.exponentialRampToValueAtTime(Math.max(MIN_GAIN, 0.05), at + Math.min(dur + 0.15, 0.45));
  car2.connect(car2Gain).connect(sparkle);

  const mod2Hz = clampFreq(hz * 14, nyquist);
  const mod2 = ctx.createOscillator();
  mod2.type = "sine";
  mod2.frequency.setValueAtTime(mod2Hz, at);
  const mod2Gain = ctx.createGain();
  const tineIndex = Math.min(nyquist * 0.4, hz * (1.2 + normVel * 2.6));
  mod2Gain.gain.setValueAtTime(Math.max(MIN_GAIN, tineIndex), at);
  mod2Gain.gain.exponentialRampToValueAtTime(MIN_GAIN, at + Math.min(dur + 0.08, 0.15));
  mod2.connect(mod2Gain).connect(car2.frequency);

  for (const osc of [car1, mod1, car2, mod2]) {
    osc.start(at);
    osc.stop(stopTime);
    sources.push(osc);
  }
  nodes.push(car1, mod1, mod1Gain, car1Gain, car2, car2Gain, mod2, mod2Gain);

  return createCancelFn(ctx, sources, nodes, env, at);
}

// ---------------------------------------------------------------------------
// 7. Vox Combo Organ (`organ-combo`)
// ---------------------------------------------------------------------------

function renderOrganCombo(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.25));
  const env = ctx.createGain();
  const { stopTime } = scheduleAdsr(env.gain, at, dur, peak, 0.004, 0.04, 0.94, 0.06);

  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.setValueAtTime(clampFreq(170, nyquist), at);

  const reedFormant = ctx.createBiquadFilter();
  reedFormant.type = "peaking";
  reedFormant.frequency.setValueAtTime(clampFreq(1850, nyquist), at);
  reedFormant.Q.setValueAtTime(1.8, at);
  reedFormant.gain.setValueAtTime(5.2, at);

  const lpf = ctx.createBiquadFilter();
  lpf.type = "lowpass";
  lpf.frequency.setValueAtTime(clampFreq(4600 + normVel * 1800, nyquist), at);

  hp.connect(reedFormant).connect(lpf).connect(env).connect(dest);

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [env, hp, reedFormant, lpf];

  // Classic 60s transistor vibrato
  const vibLfo = ctx.createOscillator();
  vibLfo.type = "sine";
  vibLfo.frequency.setValueAtTime(6.2, at);
  const vibDepth = ctx.createGain();
  vibDepth.gain.setValueAtTime(11, at);
  vibLfo.connect(vibDepth);
  vibLfo.start(at);
  vibLfo.stop(stopTime);
  sources.push(vibLfo);
  nodes.push(vibLfo, vibDepth);

  // Reedy Vox drawbar partials
  const partials: Array<{ type: OscillatorType; ratio: number; gain: number }> = [
    { type: "sawtooth", ratio: 1, gain: 0.36 },
    { type: "square", ratio: 2, gain: 0.24 },
    { type: "triangle", ratio: 3, gain: 0.16 },
    { type: "sine", ratio: 4, gain: 0.14 },
  ];

  for (const part of partials) {
    const freq = hz * part.ratio;
    if (freq >= nyquist) continue;
    const osc = ctx.createOscillator();
    osc.type = part.type;
    osc.frequency.setValueAtTime(clampFreq(freq, nyquist), at);
    vibDepth.connect(osc.detune);
    const g = ctx.createGain();
    g.gain.setValueAtTime(part.gain, at);
    osc.connect(g).connect(hp);
    osc.start(at);
    osc.stop(stopTime);
    sources.push(osc);
    nodes.push(osc, g);
  }

  return createCancelFn(ctx, sources, nodes, env, at);
}

// ---------------------------------------------------------------------------
// 8. Cathedral Pipe Organ (`organ-pipe`)
// ---------------------------------------------------------------------------

function renderOrganPipe(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.28));
  const env = ctx.createGain();
  const { stopTime } = scheduleAdsr(env.gain, at, dur, peak, 0.036, 0.12, 0.92, 0.52);

  const lpf = ctx.createBiquadFilter();
  lpf.type = "lowpass";
  lpf.Q.setValueAtTime(0.65, at);
  lpf.frequency.setValueAtTime(clampFreq(3400 + normVel * 2400, nyquist), at);

  const warmth = ctx.createBiquadFilter();
  warmth.type = "lowshelf";
  warmth.frequency.setValueAtTime(clampFreq(240, nyquist), at);
  warmth.gain.setValueAtTime(3.0, at);

  lpf.connect(warmth).connect(env).connect(dest);

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [env, lpf, warmth];

  // Multi-rank cathedral organ stops: 16', 8', 4', 2-2/3', 2'
  const ranks: Array<{ type: OscillatorType; ratio: number; detune: number; gain: number }> = [
    { type: "sine", ratio: 0.5, detune: -1.5, gain: 0.34 },
    { type: "sawtooth", ratio: 1, detune: -2.2, gain: 0.24 },
    { type: "triangle", ratio: 1, detune: 2.2, gain: 0.28 },
    { type: "sawtooth", ratio: 2, detune: 1.5, gain: 0.14 },
    { type: "sine", ratio: 3, detune: -1.2, gain: 0.09 },
    { type: "triangle", ratio: 4, detune: 2.0, gain: 0.07 },
  ];

  for (const r of ranks) {
    const freq = hz * r.ratio;
    if (freq < 20 || freq >= nyquist) continue;
    const osc = ctx.createOscillator();
    osc.type = r.type;
    osc.frequency.setValueAtTime(clampFreq(freq, nyquist), at);
    osc.detune.setValueAtTime(r.detune, at);
    const g = ctx.createGain();
    g.gain.setValueAtTime(r.gain, at);
    osc.connect(g).connect(lpf);
    osc.start(at);
    osc.stop(stopTime);
    sources.push(osc);
    nodes.push(osc, g);
  }

  // Pipe speech chiff breath onset
  addNoiseTransient(
    ctx,
    lpf,
    sources,
    nodes,
    at,
    0.042,
    0.08 + normVel * 0.06,
    "bandpass",
    clampFreq(hz * 2.4, nyquist),
    3.2,
    nyquist,
  );

  return createCancelFn(ctx, sources, nodes, env, at);
}

// ---------------------------------------------------------------------------
// 9. Gospel Drawbar B3 (`organ-gospel`)
// ---------------------------------------------------------------------------

function renderOrganGospel(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.28));
  const env = ctx.createGain();
  const { stopTime } = scheduleAdsr(env.gain, at, dur, peak, 0.004, 0.05, 0.94, 0.08);

  // Warm B3 tube drive
  const drive = ctx.createWaveShaper();
  drive.curve = getWarmDriveCurve();
  drive.oversample = "2x";

  // Rotary Leslie speaker cabinet filter + subtle AM
  const leslieFilter = ctx.createBiquadFilter();
  leslieFilter.type = "lowpass";
  leslieFilter.Q.setValueAtTime(1.15, at);
  const baseCut = clampFreq(2100 + normVel * 1400, nyquist);
  leslieFilter.frequency.setValueAtTime(baseCut, at);

  const leslieGain = ctx.createGain();
  leslieGain.gain.setValueAtTime(0.9, at);

  drive.connect(leslieFilter).connect(env).connect(leslieGain).connect(dest);

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [env, drive, leslieFilter, leslieGain];

  // Leslie rotary LFO (~5.8 Hz) modulating pitch, filter cutoff, and gentle AM
  const leslieLfo = ctx.createOscillator();
  leslieLfo.type = "sine";
  leslieLfo.frequency.setValueAtTime(5.8, at);

  const pitchDepth = ctx.createGain();
  pitchDepth.gain.setValueAtTime(8.5, at);
  leslieLfo.connect(pitchDepth);

  const filterDepth = ctx.createGain();
  filterDepth.gain.setValueAtTime(480, at);
  leslieLfo.connect(filterDepth).connect(leslieFilter.frequency);

  const amDepth = ctx.createGain();
  amDepth.gain.setValueAtTime(0.1, at);
  leslieLfo.connect(amDepth).connect(leslieGain.gain);

  leslieLfo.start(at);
  leslieLfo.stop(stopTime);
  sources.push(leslieLfo);
  nodes.push(leslieLfo, pitchDepth, filterDepth, amDepth);

  // Full Gospel B3 drawbar registration: 888000000 + upper sparkle
  const drawbars: Array<{ ratio: number; gain: number }> = [
    { ratio: 0.5, gain: 0.34 }, // 16'
    { ratio: 1.0, gain: 0.36 }, // 8'
    { ratio: 1.5, gain: 0.26 }, // 5-1/3'
    { ratio: 2.0, gain: 0.24 }, // 4'
    { ratio: 3.0, gain: 0.14 }, // 2-2/3'
    { ratio: 4.0, gain: 0.12 }, // 2'
  ];

  for (const bar of drawbars) {
    const freq = hz * bar.ratio;
    if (freq < 20 || freq >= nyquist) continue;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(clampFreq(freq, nyquist), at);
    pitchDepth.connect(osc.detune);
    const g = ctx.createGain();
    g.gain.setValueAtTime(bar.gain, at);
    osc.connect(g).connect(drive);
    osc.start(at);
    osc.stop(stopTime);
    sources.push(osc);
    nodes.push(osc, g);
  }

  // B3 harmonic key-click percussion (3rd harmonic ping)
  if (hz * 3 < nyquist) {
    const perc = ctx.createOscillator();
    perc.type = "sine";
    perc.frequency.setValueAtTime(clampFreq(hz * 3, nyquist), at);
    const pg = ctx.createGain();
    pg.gain.setValueAtTime(0.2 + normVel * 0.14, at);
    pg.gain.exponentialRampToValueAtTime(MIN_GAIN, at + 0.055);
    perc.connect(pg).connect(drive);
    perc.start(at);
    perc.stop(stopTime);
    sources.push(perc);
    nodes.push(perc, pg);
  }

  return createCancelFn(ctx, sources, nodes, env, at);
}

// ---------------------------------------------------------------------------
// 10. Baroque Harpsichord (`harpsichord`)
// ---------------------------------------------------------------------------

function renderHarpsichord(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.27));
  const env = ctx.createGain();
  const { stopTime } = scheduleAdsr(env.gain, at, dur, peak, 0.002, 0.62, 0.14, 0.075);

  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.setValueAtTime(clampFreq(210, nyquist), at);

  const lpf = ctx.createBiquadFilter();
  lpf.type = "lowpass";
  lpf.Q.setValueAtTime(1.3, at);
  const startCut = clampFreq(Math.max(hz * 9, 5400 + normVel * 3200), nyquist);
  const endCut = clampFreq(Math.max(hz * 4, 2400), nyquist);
  lpf.frequency.setValueAtTime(startCut, at);
  lpf.frequency.exponentialRampToValueAtTime(endCut, at + Math.min(dur + 0.08, 0.35));

  hp.connect(lpf).connect(env).connect(dest);

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [env, hp, lpf];

  // 8' choir (sawtooth) + 4' upper octave choir
  const choir8 = ctx.createOscillator();
  choir8.type = "sawtooth";
  choir8.frequency.setValueAtTime(hz, at);
  choir8.detune.setValueAtTime(-2.5, at);
  const g8 = ctx.createGain();
  g8.gain.setValueAtTime(0.56, at);
  choir8.connect(g8).connect(hp);
  choir8.start(at);
  choir8.stop(stopTime);
  sources.push(choir8);
  nodes.push(choir8, g8);

  if (hz * 2 < nyquist) {
    const choir4 = ctx.createOscillator();
    choir4.type = "sawtooth";
    choir4.frequency.setValueAtTime(hz * 2, at);
    choir4.detune.setValueAtTime(3.0, at);
    const g4 = ctx.createGain();
    g4.gain.setValueAtTime(0.28, at);
    choir4.connect(g4).connect(hp);
    choir4.start(at);
    choir4.stop(stopTime);
    sources.push(choir4);
    nodes.push(choir4, g4);
  }

  // Quill plectrum pluck transient
  addNoiseTransient(ctx, hp, sources, nodes, at, 0.011, 0.24 + normVel * 0.16, "highpass", 3600, 1.0, nyquist);

  return createCancelFn(ctx, sources, nodes, env, at);
}

// ---------------------------------------------------------------------------
// 11. Dreamy Celesta (`celesta`)
// ---------------------------------------------------------------------------

function renderCelesta(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.29));
  const env = ctx.createGain();
  const { stopTime } = scheduleAdsr(env.gain, at, dur, peak, 0.003, 1.35, 0.16, 0.65);

  const shimmer = ctx.createBiquadFilter();
  shimmer.type = "highshelf";
  shimmer.frequency.setValueAtTime(clampFreq(3200, nyquist), at);
  shimmer.gain.setValueAtTime(2.8, at);
  shimmer.connect(env).connect(dest);

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [env, shimmer];

  // Pure bell fundamental + gentle FM bell shimmer
  const fund = ctx.createOscillator();
  fund.type = "sine";
  fund.frequency.setValueAtTime(hz, at);
  const fundGain = ctx.createGain();
  fundGain.gain.setValueAtTime(0.76, at);
  fund.connect(fundGain).connect(shimmer);
  fund.start(at);
  fund.stop(stopTime);
  sources.push(fund);
  nodes.push(fund, fundGain);

  // Subtle struck-plate overtones (2x octave + 2.756x & 5.404x bar modes)
  const modes: Array<{ ratio: number; level: number; decay: number }> = [
    { ratio: 2.0, level: 0.18 + normVel * 0.08, decay: 0.55 },
    { ratio: 2.756, level: 0.09 + normVel * 0.08, decay: 0.22 },
    { ratio: 5.404, level: 0.04 + normVel * 0.07, decay: 0.11 },
  ];

  for (const m of modes) {
    const freq = hz * m.ratio;
    if (freq >= nyquist) continue;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(clampFreq(freq, nyquist), at);
    const g = ctx.createGain();
    g.gain.setValueAtTime(m.level, at);
    g.gain.exponentialRampToValueAtTime(MIN_GAIN, at + Math.min(dur + 0.35, m.decay));
    osc.connect(g).connect(shimmer);
    osc.start(at);
    osc.stop(stopTime);
    sources.push(osc);
    nodes.push(osc, g);
  }

  // Soft felt mallet kiss
  addNoiseTransient(ctx, shimmer, sources, nodes, at, 0.01, 0.07 + normVel * 0.06, "bandpass", 3800, 1.5, nyquist);

  return createCancelFn(ctx, sources, nodes, env, at);
}

// ---------------------------------------------------------------------------
// 12. Indie Toy Piano (`piano-toy`)
// ---------------------------------------------------------------------------

function renderPianoToy(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.28));
  const env = ctx.createGain();
  const { stopTime } = scheduleAdsr(env.gain, at, dur, peak, 0.002, 0.42, 0.08, 0.16);

  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.setValueAtTime(clampFreq(250, nyquist), at);

  const boxPeak = ctx.createBiquadFilter();
  boxPeak.type = "peaking";
  boxPeak.frequency.setValueAtTime(clampFreq(2150, nyquist), at);
  boxPeak.Q.setValueAtTime(2.1, at);
  boxPeak.gain.setValueAtTime(4.8, at);

  hp.connect(boxPeak).connect(env).connect(dest);

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [env, hp, boxPeak];

  // Metal-rod toy piano inharmonic partials
  const rodPartials: Array<{ ratio: number; detune: number; level: number; decay: number }> = [
    { ratio: 1.0, detune: 0, level: 0.66, decay: 0.45 },
    { ratio: 2.83, detune: 6, level: 0.24 + normVel * 0.1, decay: 0.16 },
    { ratio: 4.92, detune: -8, level: 0.14 + normVel * 0.12, decay: 0.075 },
    { ratio: 7.45, detune: 5, level: 0.07 + normVel * 0.08, decay: 0.04 },
  ];

  for (const rp of rodPartials) {
    const freq = hz * rp.ratio;
    if (freq >= nyquist) continue;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(clampFreq(freq, nyquist), at);
    osc.detune.setValueAtTime(rp.detune, at);
    const g = ctx.createGain();
    g.gain.setValueAtTime(rp.level, at);
    g.gain.exponentialRampToValueAtTime(MIN_GAIN, at + Math.min(dur + 0.12, rp.decay));
    osc.connect(g).connect(hp);
    osc.start(at);
    osc.stop(stopTime);
    sources.push(osc);
    nodes.push(osc, g);
  }

  // Plastic hammer wooden clack
  addNoiseTransient(ctx, hp, sources, nodes, at, 0.014, 0.24 + normVel * 0.16, "bandpass", 3100, 2.4, nyquist);

  return createCancelFn(ctx, sources, nodes, env, at);
}

// ---------------------------------------------------------------------------
// 13. Mellotron Tape Flute (`mellotron-flute`)
// ---------------------------------------------------------------------------

function renderMellotronFlute(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.28));
  const env = ctx.createGain();
  const { stopTime } = scheduleAdsr(env.gain, at, dur, peak, 0.045, 0.12, 0.88, 0.24);

  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.setValueAtTime(clampFreq(165, nyquist), at);

  const lpf = ctx.createBiquadFilter();
  lpf.type = "lowpass";
  lpf.Q.setValueAtTime(0.9, at);
  lpf.frequency.setValueAtTime(clampFreq(Math.max(hz * 4.5, 2900 + normVel * 1200), nyquist), at);

  const tapeSat = ctx.createWaveShaper();
  tapeSat.curve = getSoftClipCurve();
  tapeSat.oversample = "2x";

  hp.connect(lpf).connect(tapeSat).connect(env).connect(dest);

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [env, hp, lpf, tapeSat];

  // Vintage tape wobble + gentle flute vibrato
  const wowLfo = ctx.createOscillator();
  wowLfo.type = "sine";
  wowLfo.frequency.setValueAtTime(1.15, at);
  const wowDepth = ctx.createGain();
  wowDepth.gain.setValueAtTime(7.5, at);
  wowLfo.connect(wowDepth);

  const vibLfo = ctx.createOscillator();
  vibLfo.type = "sine";
  vibLfo.frequency.setValueAtTime(4.9, at);
  const vibDepth = ctx.createGain();
  vibDepth.gain.setValueAtTime(6.0, at);
  vibLfo.connect(vibDepth);

  const body = ctx.createOscillator();
  body.type = "sine";
  body.frequency.setValueAtTime(hz, at);
  const bodyGain = ctx.createGain();
  bodyGain.gain.setValueAtTime(0.7, at);
  wowDepth.connect(body.detune);
  vibDepth.connect(body.detune);
  body.connect(bodyGain).connect(hp);

  const h2 = ctx.createOscillator();
  h2.type = "triangle";
  h2.frequency.setValueAtTime(clampFreq(hz * 2, nyquist), at);
  const h2Gain = ctx.createGain();
  h2Gain.gain.setValueAtTime(hz * 2 < nyquist ? 0.14 : 0, at);
  wowDepth.connect(h2.detune);
  vibDepth.connect(h2.detune);
  h2.connect(h2Gain).connect(hp);

  // Breathy pitch-tracked flute air noise
  const breath = ctx.createBufferSource();
  breath.buffer = getNoiseBuffer(ctx);
  breath.loop = true;
  const breathBp = ctx.createBiquadFilter();
  breathBp.type = "bandpass";
  breathBp.frequency.setValueAtTime(clampFreq(hz * 2, nyquist), at);
  breathBp.Q.setValueAtTime(4.2, at);
  const breathGain = ctx.createGain();
  breathGain.gain.setValueAtTime(0.11 + normVel * 0.06, at);
  breath.connect(breathBp).connect(breathGain).connect(hp);

  for (const src of [wowLfo, vibLfo, body, h2, breath]) {
    src.start(at);
    src.stop(stopTime);
    sources.push(src);
  }
  nodes.push(wowLfo, wowDepth, vibLfo, vibDepth, body, bodyGain, h2, h2Gain, breath, breathBp, breathGain);

  return createCancelFn(ctx, sources, nodes, env, at);
}

// ---------------------------------------------------------------------------
// 14. Parisian Accordion (`accordion`)
// ---------------------------------------------------------------------------

function renderAccordion(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.27));
  const env = ctx.createGain();
  const { stopTime } = scheduleAdsr(env.gain, at, dur, peak, 0.028, 0.08, 0.9, 0.14);

  const grille = ctx.createBiquadFilter();
  grille.type = "peaking";
  grille.frequency.setValueAtTime(clampFreq(1150, nyquist), at);
  grille.Q.setValueAtTime(1.5, at);
  grille.gain.setValueAtTime(4.2, at);

  const lpf = ctx.createBiquadFilter();
  lpf.type = "lowpass";
  lpf.Q.setValueAtTime(0.85, at);
  lpf.frequency.setValueAtTime(clampFreq(2900 + normVel * 1500, nyquist), at);

  // Subtle bellows tremolo
  const bellowsGain = ctx.createGain();
  bellowsGain.gain.setValueAtTime(0.93, at);
  const bellowsLfo = ctx.createOscillator();
  bellowsLfo.type = "sine";
  bellowsLfo.frequency.setValueAtTime(4.4, at);
  const bellowsDepth = ctx.createGain();
  bellowsDepth.gain.setValueAtTime(0.07, at);
  bellowsLfo.connect(bellowsDepth).connect(bellowsGain.gain);

  grille.connect(lpf).connect(env).connect(bellowsGain).connect(dest);

  const sources: AudioScheduledSourceNode[] = [bellowsLfo];
  const nodes: AudioNode[] = [env, grille, lpf, bellowsGain, bellowsLfo, bellowsDepth];

  bellowsLfo.start(at);
  bellowsLfo.stop(stopTime);

  // French musette reed bank: detuned center + sharp + flat reeds + warm bassoon undertone
  const reeds: Array<{ type: OscillatorType; ratio: number; detune: number; gain: number }> = [
    { type: "sawtooth", ratio: 1, detune: -9.5, gain: 0.25 },
    { type: "sawtooth", ratio: 1, detune: 0, gain: 0.28 },
    { type: "sawtooth", ratio: 1, detune: 10.5, gain: 0.25 },
    { type: "triangle", ratio: 0.5, detune: 1.5, gain: 0.18 },
  ];

  for (const r of reeds) {
    const freq = hz * r.ratio;
    if (freq < 20 || freq >= nyquist) continue;
    const osc = ctx.createOscillator();
    osc.type = r.type;
    osc.frequency.setValueAtTime(clampFreq(freq, nyquist), at);
    osc.detune.setValueAtTime(r.detune, at);
    const g = ctx.createGain();
    g.gain.setValueAtTime(r.gain, at);
    osc.connect(g).connect(grille);
    osc.start(at);
    osc.stop(stopTime);
    sources.push(osc);
    nodes.push(osc, g);
  }

  return createCancelFn(ctx, sources, nodes, env, at);
}

// ---------------------------------------------------------------------------
// Public dispatcher
// ---------------------------------------------------------------------------

const KEYS_ORGAN_RENDERERS: Record<string, (p: VoiceParams) => () => void> = {
  "piano-bright": renderPianoBright,
  "piano-honkytonk": renderPianoHonkytonk,
  "piano-lofi": renderPianoLofi,
  "piano-tack": renderPianoTack,
  "epiano-suitcase": renderEpianoSuitcase,
  "epiano-fm": renderEpianoFm,
  "organ-combo": renderOrganCombo,
  "organ-pipe": renderOrganPipe,
  "organ-gospel": renderOrganGospel,
  harpsichord: renderHarpsichord,
  celesta: renderCelesta,
  "piano-toy": renderPianoToy,
  "mellotron-flute": renderMellotronFlute,
  accordion: renderAccordion,
};

/**
 * Renders any of the 14 Keys & Organs catalog voices into `dest` and returns
 * a click-free, idempotent stop function. Returns `null` for unrecognized IDs.
 */
export function renderKeysOrganVoice(
  ctx: BaseAudioContext,
  dest: AudioNode,
  instrument: string,
  pitch: number,
  startSec: number,
  durationSec: number,
  velocity: number,
): (() => void) | null {
  if (!Object.hasOwn(KEYS_ORGAN_RENDERERS, instrument)) return null;
  const renderer = KEYS_ORGAN_RENDERERS[instrument];
  if (!renderer) return null;

  const vel = normalizeVelocity(velocity);
  if (vel <= 0) return () => {};

  const nyquist = (ctx.sampleRate || 44100) * 0.45;
  const safePitch = Number.isFinite(pitch) ? Math.max(0, Math.min(127, pitch)) : 60;
  const hz = clampFreq(midiToHz(safePitch), nyquist);
  const at = Number.isFinite(startSec)
    ? Math.max(0, startSec)
    : Math.max(0, Number.isFinite(ctx.currentTime) ? ctx.currentTime : 0);
  const dur = Number.isFinite(durationSec) ? Math.max(0.03, durationSec) : 0.03;
  const normVel = Math.min(1, vel);

  return renderer({ ctx, dest, hz, nyquist, at, dur, vel, normVel });
}
