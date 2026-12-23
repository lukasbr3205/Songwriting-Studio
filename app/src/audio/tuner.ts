/**
 * Zero-dependency real-time chromatic pitch detector for guitar and vocals.
 * Uses the YIN algorithm (difference function + cumulative mean normalized
 * difference + parabolic interpolation) for sub-cent accuracy across 60–1200 Hz.
 */

export interface GuitarString {
  readonly name: string;
  readonly midi: number;
}

export interface ClosestStringMatch {
  name: string;
  midi: number;
  cents: number;
}

export interface TunerReading {
  frequency: number;
  midi: number;
  note: string;
  octave: number;
  cents: number;
  clarity: number;
  closestString?: { name: string; midi: number; cents: number };
}

export interface DetectPitchOptions {
  minHz?: number;
  maxHz?: number;
  threshold?: number;
  minRms?: number;
}

export const STANDARD_GUITAR_STRINGS: readonly GuitarString[] = [
  { name: 'E2', midi: 40 },
  { name: 'A2', midi: 45 },
  { name: 'D3', midi: 50 },
  { name: 'G3', midi: 55 },
  { name: 'B3', midi: 59 },
  { name: 'E4', midi: 64 },
] as const;

const NOTE_NAMES: readonly string[] = [
  'C',
  'C#',
  'D',
  'Eb',
  'E',
  'F',
  'F#',
  'G',
  'Ab',
  'A',
  'Bb',
  'B',
];

const DEFAULT_MIN_HZ = 60;
const DEFAULT_MAX_HZ = 1200;
const DEFAULT_THRESHOLD = 0.15;
const DEFAULT_MIN_RMS = 0.01;
const MAX_STRING_CENTS = 600;

/**
 * Detect the fundamental pitch of a mono audio buffer using the YIN algorithm.
 * Returns `null` for silent, noisy, or out-of-range buffers.
 */
export function detectPitch(
  samples: Float32Array,
  sampleRate: number,
  options?: DetectPitchOptions,
): TunerReading | null {
  const n = samples.length;
  if (n < 8 || !Number.isFinite(sampleRate) || sampleRate <= 0) {
    return null;
  }

  const minHz = options?.minHz ?? DEFAULT_MIN_HZ;
  const maxHz = options?.maxHz ?? DEFAULT_MAX_HZ;
  const threshold = options?.threshold ?? DEFAULT_THRESHOLD;
  const minRms = options?.minRms ?? DEFAULT_MIN_RMS;

  if (
    !Number.isFinite(minHz) ||
    !Number.isFinite(maxHz) ||
    !Number.isFinite(threshold) ||
    !Number.isFinite(minRms) ||
    minHz <= 0 ||
    maxHz <= minHz
  ) {
    return null;
  }

  // Compute AC-coupled RMS so silence and pure DC offsets are rejected cleanly.
  let mean = 0;
  for (let i = 0; i < n; i++) {
    mean += samples[i];
  }
  mean /= n;

  let energy = 0;
  for (let i = 0; i < n; i++) {
    const v = samples[i] - mean;
    energy += v * v;
  }
  const rms = Math.sqrt(energy / n);
  if (rms < minRms) {
    return null;
  }

  const halfN = Math.floor(n / 2);
  // Leave a 1-sample margin on both ends so boundary frequencies (e.g. 60 Hz, 1200 Hz)
  // have valid neighbors for parabolic interpolation.
  const minTau = Math.max(2, Math.floor(sampleRate / maxHz) - 1);
  const maxTau = Math.min(Math.ceil(sampleRate / minHz) + 1, halfN - 1);
  if (maxTau <= minTau) {
    return null;
  }

  // Step 2 & 3 (YIN): Difference function d(tau) and Cumulative Mean Normalized Difference d'(tau).
  // Computing up to maxTau + 1 guarantees tau + 1 is available for parabolic interpolation.
  const maxLag = maxTau + 1;
  const windowSize = halfN;
  const diff = new Float64Array(maxLag + 1);
  const cmnd = new Float64Array(maxLag + 1);
  cmnd[0] = 1;

  let runningSum = 0;
  for (let tau = 1; tau <= maxLag; tau++) {
    let sum = 0;
    for (let j = 0; j < windowSize; j++) {
      const delta = samples[j] - samples[j + tau];
      sum += delta * delta;
    }
    diff[tau] = sum;
    runningSum += sum;
    cmnd[tau] = runningSum > 0 ? (sum * tau) / runningSum : 1;
  }

  // Step 4 (YIN): Absolute threshold — pick the first dip below `threshold`
  // and descend to its local minimum to prevent subharmonic (octave-down) errors.
  let bestTau = -1;
  for (let tau = minTau; tau <= maxTau; tau++) {
    if (cmnd[tau] < threshold) {
      while (tau + 1 <= maxTau && cmnd[tau + 1] < cmnd[tau]) {
        tau++;
      }
      bestTau = tau;
      break;
    }
  }

  if (bestTau === -1) {
    return null;
  }

  const cmndMin = cmnd[bestTau];

  // Step 5 (YIN): Parabolic interpolation on the raw difference function d(tau)
  // to avoid the slight normalization slope bias in d'(tau).
  let interpTau = bestTau;
  if (interpTau > 1 && diff[interpTau - 1] < diff[interpTau]) {
    interpTau--;
  } else if (interpTau < maxLag && diff[interpTau + 1] < diff[interpTau]) {
    interpTau++;
  }

  let refinedTau = interpTau;
  if (interpTau > 0 && interpTau < maxLag) {
    const s0 = diff[interpTau - 1];
    const s1 = diff[interpTau];
    const s2 = diff[interpTau + 1];
    const denom = 2 * (s0 - 2 * s1 + s2);
    if (denom > 0) {
      const shift = (s0 - s2) / denom;
      if (Math.abs(shift) <= 1) {
        refinedTau = interpTau + shift;
      }
    }
  }

  if (refinedTau <= 0) {
    return null;
  }

  const frequency = sampleRate / refinedTau;
  // Allow a tiny 0.1% boundary margin (~1.7 cents) so exact minHz/maxHz tones are not dropped.
  if (frequency < minHz * 0.999 || frequency > maxHz * 1.001) {
    return null;
  }

  const exactMidi = 69 + 12 * Math.log2(frequency / 440);
  const midi = Math.round(exactMidi);
  const rawCents = (exactMidi - midi) * 100;
  const clampedCents = Math.max(-50, Math.min(50, rawCents));
  const cents = clampedCents === 0 ? 0 : clampedCents;

  const pitchClass = ((midi % 12) + 12) % 12;
  const note = NOTE_NAMES[pitchClass];
  const octave = Math.floor(midi / 12) - 1;
  const clarity = Math.max(0, Math.min(1, 1 - cmndMin));

  const reading: TunerReading = {
    frequency,
    midi,
    note,
    octave,
    cents,
    clarity,
  };

  let bestString: GuitarString | null = null;
  let bestStringCents = Infinity;
  for (const str of STANDARD_GUITAR_STRINGS) {
    const diffCents = (exactMidi - str.midi) * 100;
    if (Math.abs(diffCents) < Math.abs(bestStringCents)) {
      bestStringCents = diffCents;
      bestString = str;
    }
  }

  if (bestString !== null && Math.abs(bestStringCents) <= MAX_STRING_CENTS) {
    reading.closestString = {
      name: bestString.name,
      midi: bestString.midi,
      cents: bestStringCents === 0 ? 0 : bestStringCents,
    };
  }

  return reading;
}

export interface SmoothedTunerReading {
  readonly frequency: number;
  readonly midi: number;
  readonly note: string;
  readonly octave: number;
  readonly cents: number;
  readonly confidence: number;
  readonly inTune: boolean;
}

/** Smooths consecutive YIN readings and gates out low-confidence noise. */
export class TunerTracker {
  private lastMidi: number | null = null;
  private emaCents = 0;
  private readonly minConfidence: number;

  constructor(minConfidence = 0.75) {
    this.minConfidence = minConfidence;
  }

  push(samples: Float32Array, sampleRate: number): SmoothedTunerReading | null {
    const raw = detectPitch(samples, sampleRate);
    if (!raw || raw.clarity < this.minConfidence) {
      this.lastMidi = null;
      return null;
    }
    if (this.lastMidi !== raw.midi) {
      this.lastMidi = raw.midi;
      this.emaCents = raw.cents;
    } else {
      this.emaCents = this.emaCents * 0.65 + raw.cents * 0.35;
    }
    const cents = Math.round(this.emaCents * 10) / 10;
    return {
      frequency: raw.frequency,
      midi: raw.midi,
      note: raw.note,
      octave: raw.octave,
      cents,
      confidence: raw.clarity,
      inTune: Math.abs(cents) <= 5,
    };
  }

  reset(): void {
    this.lastMidi = null;
    this.emaCents = 0;
  }
}

export function createTunerMuteTap(
  ctx: BaseAudioContext,
  input: AudioNode,
  output: AudioNode,
): { analyser: AnalyserNode; setMuted: (muted: boolean) => void; isMuted: () => boolean; dispose: () => void } {
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 2048;
  const muteGain = ctx.createGain();
  muteGain.gain.value = 1;
  input.connect(analyser);
  input.connect(muteGain);
  muteGain.connect(output);
  let muted = false;
  let disposed = false;
  return {
    analyser,
    setMuted(m: boolean) {
      if (disposed) return;
      muted = Boolean(m);
      const t = ctx.currentTime;
      if (typeof muteGain.gain.setTargetAtTime === "function") {
        muteGain.gain.cancelScheduledValues(t);
        muteGain.gain.setTargetAtTime(muted ? 0 : 1, t, 0.008);
      } else {
        muteGain.gain.setValueAtTime(muted ? 0 : 1, Math.max(0, t));
      }
    },
    isMuted: () => muted,
    dispose() {
      if (disposed) return;
      disposed = true;
      try { input.disconnect(analyser); } catch {}
      try { input.disconnect(muteGain); } catch {}
      try { analyser.disconnect(); } catch {}
      try { muteGain.disconnect(); } catch {}
    },
  };
}
