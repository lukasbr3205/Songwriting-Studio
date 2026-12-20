import { EXTRA_GUITAR_IDS, renderGuitarPluckedVoice } from "./catalog/guitarsPlucked.ts";
// Zero-dependency Web Audio synthesis for distinct guitar voices with
// articulation and fingerstyle dynamics. Compatible with both AudioContext
// and OfflineAudioContext.

export const GUITAR_VOICE_IDS = [
  "guitar",
  "guitar-steel",
  "guitar-nylon",
  "guitar-clean",
  "guitar-crunch",
  "guitar-12string",
  "guitar-jazz",
  "guitar-muted",
  ...EXTRA_GUITAR_IDS,
] as const;

export type GuitarVoiceId = typeof GUITAR_VOICE_IDS[number];

export interface GuitarArticulation {
  palmMute?: boolean;
  fingerstyle?: boolean;
  strumOffsetSec?: number;
  /** Pluck position along string (0.08 = bridge bright, 0.42 = warm neck). */
  pluckPosition?: number;
  /** Suppresses pick transient and softens attack for hammer-on / pull-off / legato. */
  legato?: boolean;
  /** Deterministic seed (e.g. from trackId + tick + pitch) so loops & offline exports agree without machine-gunning. */
  eventSeed?: number;
  /** Additional damping multiplier (>1 shorter decay, <1 longer sustain). */
  dampRatio?: number;
}

const GUITAR_VOICE_SET: ReadonlySet<string> = new Set<string>(GUITAR_VOICE_IDS);

export function isGuitarVoice(instrument: string): instrument is GuitarVoiceId {
  return GUITAR_VOICE_SET.has(instrument);
}

// Polyphonic headroom ceiling: 6 simultaneous strings stay cleanly below 0 dBFS.
const MAX_VOICE_GAIN = 0.24;
const MIN_GAIN = 0.0001;
const STRING_SAMPLE_RATE = 32000;
const MAX_BUFFER_BANK_ENTRIES = 128;

type StringBufferProfile = "steel" | "nylon" | "electric" | "jazz" | "muted";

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

const STRING_SPECS: Record<StringBufferProfile, StringRenderSpec> = {
  steel: {
    durationSec: 4.0,
    maxPartials: 24,
    pluckPos: 0.19,
    rolloffExp: 1.42,
    stiffness: 0.00008,
    dampBase: 1.5,
    dampFreqDiv: 440,
    dampPartialSq: 0.1,
    transientNoise: 0.18,
    transientDecay: 290,
    bodyHz: 103,
    bodyAmp: 0.17,
    bodyDecay: 58,
    attackSlope: 850,
    bufferScale: 0.64,
  },
  nylon: {
    durationSec: 3.6,
    maxPartials: 14,
    pluckPos: 0.28,
    rolloffExp: 1.95,
    stiffness: 0.00003,
    dampBase: 1.85,
    dampFreqDiv: 320,
    dampPartialSq: 0.21,
    transientNoise: 0.055,
    transientDecay: 165,
    bodyHz: 94,
    bodyAmp: 0.15,
    bodyDecay: 48,
    attackSlope: 320,
    bufferScale: 0.66,
  },
  electric: {
    durationSec: 4.6,
    maxPartials: 24,
    pluckPos: 0.22,
    rolloffExp: 1.38,
    stiffness: 0.00006,
    dampBase: 0.85,
    dampFreqDiv: 680,
    dampPartialSq: 0.045,
    transientNoise: 0.12,
    transientDecay: 340,
    bodyHz: 145,
    bodyAmp: 0.04,
    bodyDecay: 90,
    attackSlope: 920,
    bufferScale: 0.62,
  },
  jazz: {
    durationSec: 4.2,
    maxPartials: 15,
    pluckPos: 0.31,
    rolloffExp: 1.85,
    stiffness: 0.00004,
    dampBase: 1.25,
    dampFreqDiv: 420,
    dampPartialSq: 0.12,
    transientNoise: 0.05,
    transientDecay: 190,
    bodyHz: 118,
    bodyAmp: 0.12,
    bodyDecay: 55,
    attackSlope: 420,
    bufferScale: 0.66,
  },
  muted: {
    durationSec: 1.4,
    maxPartials: 14,
    pluckPos: 0.16,
    rolloffExp: 1.72,
    stiffness: 0.00009,
    dampBase: 5.2,
    dampFreqDiv: 240,
    dampPartialSq: 0.34,
    transientNoise: 0.22,
    transientDecay: 420,
    bodyHz: 168,
    bodyAmp: 0.21,
    bodyDecay: 72,
    attackSlope: 1100,
    bufferScale: 0.68,
  },
};

const stringBank = new Map<string, AudioBuffer>();
let cachedTubeCurve: Float32Array<ArrayBuffer> | null = null;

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
  // Accept both normalized linear velocity (0..2) and MIDI velocity (3..127).
  if (velocity > 2.5) return clamp(velocity / 127, 0, 1);
  return clamp(velocity, 0, 2);
}

/** Synthesize a deterministic mono string buffer for the given profile and semitone. */
function renderStringBuffer(
  data: Float32Array,
  pitch: number,
  profile: StringBufferProfile,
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
  let seed = (Math.round(safePitch) + 1) * 31 + profile.charCodeAt(0);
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

  // Normalize peak safely below 0 dBFS.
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
  profile: StringBufferProfile,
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
  profile: StringBufferProfile,
  detuneCents = 0,
): { src: AudioBufferSourceNode; durationSec: number } {
  const safePitch = clamp(Number.isFinite(pitch) ? pitch : 60, 0, 127);
  const { buffer, basePitch } = getStringBuffer(ctx, safePitch, profile);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const semitoneDiff = safePitch - basePitch + detuneCents / 100;
  const rate = Math.max(0.125, 2 ** (semitoneDiff / 12));
  src.playbackRate.value = rate;
  const durationSec = buffer.duration / rate;
  return { src, durationSec };
}

/** Asymmetric soft-clipping tube saturation curve for guitar-crunch. */
function getTubeCurve(): Float32Array<ArrayBuffer> {
  if (cachedTubeCurve) return cachedTubeCurve;
  const samples = 2048;
  const curve = new Float32Array(new ArrayBuffer(samples * 4));
  const drive = 3.6;
  const bias = 0.08;
  const zeroOffset = Math.tanh(drive * bias);
  const maxPos = Math.tanh(drive * (1 + bias)) - zeroOffset;
  const maxNeg = Math.abs(Math.tanh(drive * (-1 + bias)) - zeroOffset);
  const norm = Math.max(maxPos, maxNeg, 1e-6);
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / (samples - 1) - 1;
    // Slight even-harmonic asymmetry characteristic of class-A tube overdrive.
    curve[i] = (Math.tanh(drive * (x + bias)) - zeroOffset) / norm;
  }
  cachedTubeCurve = curve;
  return curve;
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

function createCancelHandle(
  ctx: BaseAudioContext,
  sources: AudioScheduledSourceNode[],
  nodes: AudioNode[],
  envGain: GainNode,
  startAt: number,
  onEnded?: () => void,
): (when?: number) => void {
  let stopTime = Infinity;

  let disconnected = false;
  const disconnectAll = () => {
    if (disconnected) return;
    disconnected = true;
    onEnded?.();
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

  return (when = ctx.currentTime) => {
    const clock = Number.isFinite(ctx.currentTime) ? Math.max(0, ctx.currentTime) : 0;
    const now = Number.isFinite(when) ? Math.max(clock, when) : clock;
    if (disconnected || now >= stopTime) return;
    stopTime = now;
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
        // Smooth 15 ms click-free fade to 0 before stopping sources.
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
 * Render one guitar note into `dest` using realistic Web Audio synthesis for any
 * of the guitar voices ("guitar" aliases "guitar-steel"), with optional palm-mute,
 * fingerstyle, and strum-offset articulation.
 *
 * Returns an idempotent cancel/stop function that ramps gain cleanly to 0 without
 * clicks and stops/disconnects all created audio nodes.
 */
export function renderGuitarVoice(
  ctx: BaseAudioContext,
  dest: AudioNode,
  pitch: number,
  startSec: number,
  durationSec: number,
  velocity: number,
  voiceId: GuitarVoiceId,
  articulation?: GuitarArticulation,
  onEnded?: () => void,
): (when?: number) => void {
  const safeVel = normalizeVelocity(velocity);
  if (safeVel <= 0) return () => {};

  const safePitch = clamp(Number.isFinite(pitch) ? pitch : 60, 0, 127);
  const fundamental = midiToHz(safePitch);
  const rawCtxNow = Number.isFinite(ctx.currentTime) ? Math.max(0, ctx.currentTime) : 0;
  const baseStart = Number.isFinite(startSec) ? Math.max(0, startSec) : rawCtxNow;
  const strumOffset =
    articulation?.strumOffsetSec !== undefined && Number.isFinite(articulation.strumOffsetSec)
      ? clamp(articulation.strumOffsetSec, 0, 0.5)
      : 0;
  const safeStart = baseStart + strumOffset;
  const rawDur = Number.isFinite(durationSec) ? clamp(durationSec, 0.025, 12) : 0.5;
  const normVel = clamp(safeVel, 0, 1);

  const expanded = renderGuitarPluckedVoice(
    ctx, dest, voiceId, safePitch, safeStart, rawDur, normVel, onEnded, articulation,
  );
  if (expanded) return expanded;

  const palmMute = voiceId === "guitar-muted" || Boolean(articulation?.palmMute);
  const fingerstyle = Boolean(articulation?.fingerstyle);
  const legato = Boolean(articulation?.legato);
  const seedRaw = Number.isFinite(articulation?.eventSeed) ? (articulation!.eventSeed! >>> 0) : 0;
  const seedHash = seedRaw ? (((Math.imul(seedRaw ^ 0x9e3779b9, 0x85ebca6b) >>> 0) / 4294967296) * 2 - 1) : 0;
  const seedHash2 = seedRaw ? (((Math.imul((seedRaw + 17) ^ 0xc2b2ae35, 0x27d4eb2f) >>> 0) / 4294967296) * 2 - 1) : 0;
  const nyquist = ((Number.isFinite(ctx.sampleRate) && ctx.sampleRate > 0 ? ctx.sampleRate : 44100)) * 0.45;
  const resolvedVoice: Exclude<GuitarVoiceId, "guitar"> =
    voiceId === "guitar" ? "guitar-steel" : voiceId;

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [];

  // Output envelope gain (always connected to dest).
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, 0);
  env.gain.setValueAtTime(0, safeStart);
  env.connect(dest);
  nodes.push(env);

  // Input summing bus for one or two string courses.
  const voiceIn = ctx.createGain();
  voiceIn.gain.setValueAtTime(1, safeStart);
  nodes.push(voiceIn);

  let maxBufDur = 4.0;
  let basePeakScale = 0.21;
  let attackSec = fingerstyle ? 0.007 : 0.002;
  let releaseSec = 0.055;
  let sustainRatio = 0.72;
  let decayWindow = 0.45;
  let brightStartHz = 4200;
  let warmEndHz = 2000;
  let toneQ = 0.75;
  let filterDecaySec = 0.35;

  // Build source(s) and voice-specific tone/body/amp chain.
  let chainHead: AudioNode = voiceIn;

  switch (resolvedVoice) {
    case "guitar-steel": {
      const { src, durationSec: bufDur } = createStringSource(ctx, safePitch, "steel", 0);
      src.connect(voiceIn);
      sources.push(src);
      nodes.push(src);
      maxBufDur = bufDur;

      // Dreadnought wooden body formants around 100 Hz / 220 Hz / 420 Hz.
      const f100 = createPeaking(ctx, 100, 2.8, 3.8, nyquist, safeStart);
      const f220 = createPeaking(ctx, 220, 2.4, 3.0, nyquist, safeStart);
      const f420 = createPeaking(ctx, 420, 2.1, 2.2, nyquist, safeStart);
      voiceIn.connect(f100).connect(f220).connect(f420);
      nodes.push(f100, f220, f420);
      chainHead = f420;

      basePeakScale = 0.21;
      attackSec = fingerstyle ? 0.0065 : 0.0018;
      releaseSec = 0.055;
      sustainRatio = 0.75;
      brightStartHz = Math.max(fundamental * 2.2, 1600 + 6200 * normVel * normVel);
      warmEndHz = Math.max(fundamental * 1.9, 1250 + 2100 * normVel);
      toneQ = 0.75;
      filterDecaySec = 0.38;
      break;
    }

    case "guitar-nylon": {
      const { src, durationSec: bufDur } = createStringSource(ctx, safePitch, "nylon", 0);
      src.connect(voiceIn);
      sources.push(src);
      nodes.push(src);
      maxBufDur = bufDur;

      // Classical guitar warm body resonances around 95 Hz / 200 Hz.
      const bodyLow = createPeaking(ctx, 95, 2.2, 3.5, nyquist, safeStart);
      const bodyMid = createPeaking(ctx, 200, 2.0, 2.4, nyquist, safeStart);
      voiceIn.connect(bodyLow).connect(bodyMid);
      nodes.push(bodyLow, bodyMid);
      chainHead = bodyMid;

      basePeakScale = 0.22;
      attackSec = fingerstyle ? 0.009 : 0.0055;
      releaseSec = 0.07;
      sustainRatio = 0.68;
      brightStartHz = Math.max(fundamental * 1.8, 1400 + 2100 * normVel);
      warmEndHz = Math.max(fundamental * 1.5, 920 + 900 * normVel);
      toneQ = 0.65;
      filterDecaySec = 0.32;
      break;
    }

    case "guitar-clean": {
      const { src, durationSec: bufDur } = createStringSource(ctx, safePitch, "electric", 0);
      src.connect(voiceIn);
      sources.push(src);
      nodes.push(src);
      maxBufDur = bufDur;

      // Fender-style single-coil chime: tight low cut, subtle mid scoop, 2.8 kHz presence.
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.setValueAtTime(clampFreq(85, nyquist), safeStart);
      hp.Q.setValueAtTime(0.7, safeStart);

      const scoop = createPeaking(ctx, 480, 1.1, -2.6, nyquist, safeStart);
      const presence = createPeaking(ctx, 2800, 1.8, 4.8, nyquist, safeStart);

      voiceIn.connect(hp).connect(scoop).connect(presence);
      nodes.push(hp, scoop, presence);
      chainHead = presence;

      basePeakScale = 0.2;
      attackSec = fingerstyle ? 0.006 : 0.0016;
      releaseSec = 0.095;
      sustainRatio = 0.86;
      decayWindow = 0.7;
      brightStartHz = Math.max(fundamental * 2.8, 3400 + 3800 * normVel);
      warmEndHz = Math.max(fundamental * 2.4, 2900 + 2400 * normVel);
      toneQ = 0.85;
      filterDecaySec = 0.55;
      break;
    }

    case "guitar-crunch": {
      const { src, durationSec: bufDur } = createStringSource(ctx, safePitch, "electric", 0);
      src.connect(voiceIn);
      sources.push(src);
      nodes.push(src);
      maxBufDur = bufDur;

      // Pre-shaper tight bass + velocity-sensitive tube drive.
      const preHp = ctx.createBiquadFilter();
      preHp.type = "highpass";
      preHp.frequency.setValueAtTime(clampFreq(115, nyquist), safeStart);
      preHp.Q.setValueAtTime(0.75, safeStart);

      const driveGain = ctx.createGain();
      const driveLevel = 1.65 + normVel * 1.45;
      driveGain.gain.setValueAtTime(driveLevel, safeStart);

      const postShaper = ctx.createGain();
      postShaper.gain.setValueAtTime(0.54, safeStart);

      // 12" guitar cabinet EQ: mid-bump around 1.15 kHz + speaker low-pass rolloff.
      const cabMid = createPeaking(ctx, 1150, 1.15, 4.4, nyquist, safeStart);

      if (typeof ctx.createWaveShaper === "function") {
        const shaper = ctx.createWaveShaper();
        shaper.curve = getTubeCurve();
        shaper.oversample = "2x";
        voiceIn.connect(preHp).connect(driveGain).connect(shaper).connect(postShaper).connect(cabMid);
        nodes.push(preHp, driveGain, shaper, postShaper, cabMid);
      } else {
        voiceIn.connect(preHp).connect(driveGain).connect(postShaper).connect(cabMid);
        nodes.push(preHp, driveGain, postShaper, cabMid);
      }
      chainHead = cabMid;

      basePeakScale = 0.19;
      attackSec = fingerstyle ? 0.0055 : 0.0018;
      releaseSec = 0.085;
      sustainRatio = 0.84;
      decayWindow = 0.65;
      brightStartHz = Math.max(fundamental * 2.4, 2700 + 1800 * normVel);
      warmEndHz = Math.max(fundamental * 2.0, 2200 + 1200 * normVel);
      toneQ = 1.15;
      filterDecaySec = 0.45;
      break;
    }

    case "guitar-12string": {
      // Primary course slightly flat (-3.5 cents).
      const primary = createStringSource(ctx, safePitch, "steel", -3.5);
      const primaryGain = ctx.createGain();
      primaryGain.gain.setValueAtTime(0.68, safeStart);
      primary.src.connect(primaryGain).connect(voiceIn);
      sources.push(primary.src);
      nodes.push(primary.src, primaryGain);

      // Secondary course: octave-up shimmer on lower strings (<= B3 / MIDI 59),
      // detuned unison chorus (+7.5 cents) on upper strings (> MIDI 59).
      const useOctaveCourse = safePitch <= 59 && safePitch + 12 <= 127;
      const secondaryPitch = useOctaveCourse ? safePitch + 12 : safePitch;
      const secondaryDetune = useOctaveCourse ? 4.0 : 7.5;
      const secondaryLevel = useOctaveCourse ? 0.36 : 0.62;
      const secondary = createStringSource(ctx, secondaryPitch, "steel", secondaryDetune);
      const secondaryGain = ctx.createGain();
      secondaryGain.gain.setValueAtTime(secondaryLevel, safeStart);
      secondary.src.connect(secondaryGain).connect(voiceIn);
      sources.push(secondary.src);
      nodes.push(secondary.src, secondaryGain);

      maxBufDur = Math.min(primary.durationSec, secondary.durationSec);

      // Bright acoustic 12-string body formants (100 Hz / 225 Hz / 435 Hz).
      const f100 = createPeaking(ctx, 100, 2.6, 3.2, nyquist, safeStart);
      const f225 = createPeaking(ctx, 225, 2.3, 2.8, nyquist, safeStart);
      const f435 = createPeaking(ctx, 435, 2.0, 2.4, nyquist, safeStart);
      voiceIn.connect(f100).connect(f225).connect(f435);
      nodes.push(f100, f225, f435);
      chainHead = f435;

      basePeakScale = 0.2;
      attackSec = fingerstyle ? 0.006 : 0.0018;
      releaseSec = 0.065;
      sustainRatio = 0.78;
      brightStartHz = Math.max(fundamental * 2.8, 2200 + 6200 * normVel * normVel);
      warmEndHz = Math.max(fundamental * 2.2, 1650 + 2500 * normVel);
      toneQ = 0.8;
      filterDecaySec = 0.44;
      break;
    }

    case "guitar-muted": {
      const { src, durationSec: bufDur } = createStringSource(ctx, safePitch, "muted", 0);
      src.connect(voiceIn);
      sources.push(src);
      nodes.push(src);
      maxBufDur = bufDur;

      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.setValueAtTime(clampFreq(95, nyquist), safeStart);
      hp.Q.setValueAtTime(0.7, safeStart);
      const body = createPeaking(ctx, 185, 1.5, 3.4, nyquist, safeStart);
      const scoop = createPeaking(ctx, 680, 1.1, -2.5, nyquist, safeStart);
      voiceIn.connect(hp).connect(body).connect(scoop);
      nodes.push(hp, body, scoop);
      chainHead = scoop;

      basePeakScale = 0.23;
      attackSec = 0.0014;
      releaseSec = 0.028;
      sustainRatio = 0.16;
      decayWindow = 0.11;
      brightStartHz = Math.max(fundamental * 1.5, 1350 + 1850 * normVel);
      warmEndHz = Math.max(fundamental * 1.2, 720 + 620 * normVel);
      toneQ = 0.9;
      filterDecaySec = 0.14;
      break;
    }

    case "guitar-jazz": {
      const { src, durationSec: bufDur } = createStringSource(ctx, safePitch, "jazz", 0);
      src.connect(voiceIn);
      sources.push(src);
      nodes.push(src);
      maxBufDur = bufDur;

      // Hollowbody archtop neck-pickup humbucker warmth: woody 180 Hz & 340 Hz body.
      const woodyLow = createPeaking(ctx, 180, 1.8, 3.2, nyquist, safeStart);
      const woodyMid = createPeaking(ctx, 340, 1.5, 2.0, nyquist, safeStart);
      voiceIn.connect(woodyLow).connect(woodyMid);
      nodes.push(woodyLow, woodyMid);
      chainHead = woodyMid;

      basePeakScale = 0.22;
      attackSec = fingerstyle ? 0.0085 : 0.0045;
      releaseSec = 0.085;
      sustainRatio = 0.74;
      brightStartHz = Math.max(fundamental * 1.7, 1300 + 1250 * normVel);
      warmEndHz = Math.max(fundamental * 1.45, 880 + 620 * normVel);
      toneQ = 0.7;
      filterDecaySec = 0.34;
      break;
    }
  }

  // Apply fingerstyle & palm-mute tonal and envelope adjustments.
  if (seedRaw && sources[0] && "detune" in sources[0]) {
    try { (sources[0] as AudioBufferSourceNode).detune.setValueAtTime(seedHash * 1.5, safeStart); } catch { /* ignore */ }
  }
  if (typeof articulation?.pluckPosition === "number" && Number.isFinite(articulation.pluckPosition)) {
    const pos = clamp(articulation.pluckPosition, 0.08, 0.45);
    const brightFactor = clamp(1.22 - (pos - 0.12) * 1.35, 0.68, 1.32);
    brightStartHz *= brightFactor;
    warmEndHz *= (0.5 + 0.5 * brightFactor);
  }
  if (seedRaw) {
    brightStartHz *= 1 + seedHash2 * 0.045;
    basePeakScale *= 1 + seedHash * 0.035;
  }
  if (fingerstyle) {
    brightStartHz *= 0.72;
    warmEndHz *= 0.78;
    basePeakScale *= 0.94;
  }
  if (legato) {
    attackSec = Math.max(attackSec, 0.011);
    brightStartHz *= 0.68;
    basePeakScale *= 0.88;
  }
  if (typeof articulation?.dampRatio === "number" && Number.isFinite(articulation.dampRatio) && articulation.dampRatio > 0) {
    const dr = clamp(articulation.dampRatio, 0.35, 3.0);
    decayWindow /= dr;
    releaseSec = clamp(releaseSec / Math.sqrt(dr), 0.018, 0.25);
  }

  if (palmMute) {
    brightStartHz = Math.max(fundamental * 1.45, brightStartHz * 0.42);
    warmEndHz = Math.max(fundamental * 1.25, warmEndHz * 0.45);
    releaseSec = Math.min(releaseSec, 0.03);
    sustainRatio = 0.14;
    decayWindow = 0.12;
    basePeakScale *= 0.92;
  }

  // Dynamic velocity-sensitive lowpass filter.
  const tone = ctx.createBiquadFilter();
  tone.type = "lowpass";
  tone.Q.setValueAtTime(toneQ, safeStart);
  const startCutoff = clampFreq(brightStartHz, nyquist);
  const endCutoff = clampFreq(Math.min(startCutoff, warmEndHz), nyquist);

  // Palm-mute low-mid thump when muted.
  if (palmMute) {
    const muteThump = createPeaking(ctx, 175, 1.6, 2.8, nyquist, safeStart);
    chainHead.connect(muteThump).connect(tone);
    nodes.push(muteThump);
  } else {
    chainHead.connect(tone);
  }
  tone.connect(env);
  nodes.push(tone);

  // Compute safe durations bounded by the underlying string buffer length.
  const effectiveRelease = Math.min(releaseSec, rawDur);
  const effectiveDur = palmMute
    ? Math.min(rawDur, 0.2)
    : Math.min(rawDur, Math.max(0.025, maxBufDur - effectiveRelease - 0.02));
  const safeAttack = Math.min(attackSec, effectiveDur * 0.35);

  // Schedule filter sweep.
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

  // Start all buffer sources with exact stop bounds (12-string secondary gets subtle 2.2 ms pick offset).
  const totalStopDur = effectiveDur + effectiveRelease + 0.015;
  sources.forEach((src, index) => {
    const courseOffset = resolvedVoice === "guitar-12string" && index === 1 ? 0.0022 : 0;
    if ("buffer" in src) {
      (src as AudioBufferSourceNode).start(safeStart + courseOffset, 0, totalStopDur);
    } else {
      src.start(safeStart + courseOffset);
      src.stop(safeStart + courseOffset + totalStopDur);
    }
  });

  return createCancelHandle(ctx, sources, nodes, env, safeStart, onEnded);
}
