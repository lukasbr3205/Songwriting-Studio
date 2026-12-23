/**
 * Wave 06 Trustworthy Mixing Meters & ITU-R BS.1770-4 K-Weighted Gated Loudness.
 * Pure, deterministic DSP math shared across live AnalyserNode taps and offline
 * AudioBuffer / WAV loudness verification.
 */

export interface BiquadCoeffs {
  readonly b0: number;
  readonly b1: number;
  readonly b2: number;
  readonly a1: number; // a0 normalized to 1.0
  readonly a2: number;
}

export interface KWeightFilterCoeffs {
  readonly sampleRate: number;
  readonly stage1Shelf: BiquadCoeffs;
  readonly stage2RlbHpf: BiquadCoeffs;
}

export interface MeterFrame {
  readonly peakL: number;
  readonly peakR: number;
  readonly peakDbL: number;
  readonly peakDbR: number;
  readonly rmsL: number;
  readonly rmsR: number;
  readonly rmsDbL: number;
  readonly rmsDbR: number;
  readonly clippedL: boolean;
  readonly clippedR: boolean;
  readonly correlation: number; // [-1, +1]
  readonly gainReductionDb: number; // <= 0
}

export interface ClipMemoryState {
  clippedL: boolean;
  clippedR: boolean;
  maxPeakDbL: number;
  maxPeakDbR: number;
}

export interface LoudnessReading {
  readonly momentaryLufs: number;
  readonly shortTermLufs: number;
  readonly integratedLufs: number;
  readonly blockCount: number;
  readonly gatedBlockCount: number;
}

export const METER_FLOOR_DB = -120;
export const DEFAULT_CLIP_THRESHOLD = 0.999;

export function linearToMeterDb(lin: number): number {
  if (!Number.isFinite(lin) || lin <= 1e-6) return METER_FLOOR_DB;
  return 20 * Math.log10(lin);
}

/**
 * Stereo phase correlation r in [-1, +1].
 * +1 = identical mono, 0 = uncorrelated or silent/one-sided, -1 = opposite polarity (L = -R).
 */
export function computePhaseCorrelation(left: Float32Array, right: Float32Array): number {
  const n = Math.min(left.length, right.length);
  if (n === 0) return 0;
  let sumLR = 0;
  let sumL2 = 0;
  let sumR2 = 0;
  for (let i = 0; i < n; i++) {
    const l = left[i];
    const r = right[i];
    sumLR += l * r;
    sumL2 += l * l;
    sumR2 += r * r;
  }
  if (sumL2 <= 1e-12 || sumR2 <= 1e-12) return 0;
  const r = sumLR / Math.sqrt(sumL2 * sumR2);
  if (!Number.isFinite(r)) return 0;
  return Math.max(-1, Math.min(1, r));
}

export function computeStereoMeterFrame(
  left: Float32Array,
  right: Float32Array,
  gainReductionDb = 0,
  clipThreshold = DEFAULT_CLIP_THRESHOLD,
): MeterFrame {
  const n = Math.min(left.length, right.length);
  let peakL = 0;
  let peakR = 0;
  let sumL2 = 0;
  let sumR2 = 0;
  for (let i = 0; i < n; i++) {
    const l = left[i];
    const r = right[i];
    const al = Math.abs(l);
    const ar = Math.abs(r);
    if (al > peakL) peakL = al;
    if (ar > peakR) peakR = ar;
    sumL2 += l * l;
    sumR2 += r * r;
  }
  const rmsL = n > 0 ? Math.sqrt(sumL2 / n) : 0;
  const rmsR = n > 0 ? Math.sqrt(sumR2 / n) : 0;
  const gr = Number.isFinite(gainReductionDb) ? Math.min(0, gainReductionDb) : 0;
  return {
    peakL,
    peakR,
    peakDbL: linearToMeterDb(peakL),
    peakDbR: linearToMeterDb(peakR),
    rmsL,
    rmsR,
    rmsDbL: linearToMeterDb(rmsL),
    rmsDbR: linearToMeterDb(rmsR),
    clippedL: peakL >= clipThreshold,
    clippedR: peakR >= clipThreshold,
    correlation: computePhaseCorrelation(left, right),
    gainReductionDb: gr,
  };
}

/** Persistent per-channel clipping latch & peak hold that only clears on explicit reset. */
export class ClipMemory {
  private readonly store = new Map<string, ClipMemoryState>();

  record(id: string, frame: Pick<MeterFrame, "clippedL" | "clippedR" | "peakDbL" | "peakDbR">): ClipMemoryState {
    let entry = this.store.get(id);
    if (!entry) {
      entry = {
        clippedL: false,
        clippedR: false,
        maxPeakDbL: METER_FLOOR_DB,
        maxPeakDbR: METER_FLOOR_DB,
      };
      this.store.set(id, entry);
    }
    if (frame.clippedL) entry.clippedL = true;
    if (frame.clippedR) entry.clippedR = true;
    if (frame.peakDbL > entry.maxPeakDbL) entry.maxPeakDbL = frame.peakDbL;
    if (frame.peakDbR > entry.maxPeakDbR) entry.maxPeakDbR = frame.peakDbR;
    return { ...entry };
  }

  get(id: string): ClipMemoryState {
    const entry = this.store.get(id);
    if (!entry) {
      return {
        clippedL: false,
        clippedR: false,
        maxPeakDbL: METER_FLOOR_DB,
        maxPeakDbR: METER_FLOOR_DB,
      };
    }
    return { ...entry };
  }

  reset(id: string): void {
    this.store.set(id, {
      clippedL: false,
      clippedR: false,
      maxPeakDbL: METER_FLOOR_DB,
      maxPeakDbR: METER_FLOOR_DB,
    });
  }

  resetAll(): void {
    this.store.clear();
  }
}

// Verified ITU-R BS.1770-4 K-Weighting biquad coefficients for 48 kHz and 44.1 kHz
const BS1770_48K: KWeightFilterCoeffs = {
  sampleRate: 48000,
  stage1Shelf: {
    b0: 1.53512485958697,
    b1: -2.691696189406381,
    b2: 1.19839281085285,
    a1: -1.69065929318241,
    a2: 0.73248077421585,
  },
  stage2RlbHpf: {
    b0: 1.0,
    b1: -2.0,
    b2: 1.0,
    a1: -1.99004745483398,
    a2: 0.99007225036621,
  },
};

const BS1770_44K1: KWeightFilterCoeffs = {
  sampleRate: 44100,
  stage1Shelf: {
    b0: 1.530841230050348,
    b1: -2.65097999515473,
    b2: 1.169079079921587,
    a1: -1.66365511325602,
    a2: 0.712595428073225,
  },
  stage2RlbHpf: {
    b0: 1.0,
    b1: -2.0,
    b2: 1.0,
    a1: -1.989169673629796,
    a2: 0.989199035787039,
  },
};

/**
 * Returns ITU-R BS.1770-4 K-weighting biquad coefficients for any sample rate,
 * using verified tables at 44.1 kHz and 48 kHz and bilinear transform elsewhere.
 */
export function getKWeightingCoeffs(sampleRate: number): KWeightFilterCoeffs {
  if (Math.abs(sampleRate - 48000) < 1) return BS1770_48K;
  if (Math.abs(sampleRate - 44100) < 1) return BS1770_44K1;

  const fs = Math.max(8000, sampleRate);
  // Stage 1: Head-related high-shelf pre-filter
  const f0Shelf = 1681.974450955533;
  const gDb = 3.999843853973347;
  const qShelf = 0.7071752369554196;
  const k1 = Math.tan((Math.PI * f0Shelf) / fs);
  const vh = Math.pow(10, gDb / 20);
  const vb = Math.pow(vh, 0.4996667741545416);
  const a0_1 = 1 + k1 / qShelf + k1 * k1;
  const stage1Shelf: BiquadCoeffs = {
    b0: (vh + (vb * k1) / qShelf + k1 * k1) / a0_1,
    b1: (2 * (k1 * k1 - vh)) / a0_1,
    b2: (vh - (vb * k1) / qShelf + k1 * k1) / a0_1,
    a1: (2 * (k1 * k1 - 1)) / a0_1,
    a2: (1 - k1 / qShelf + k1 * k1) / a0_1,
  };

  // Stage 2: RLB high-pass filter (ITU-R unity b0=1, b1=-2, b2=1)
  const f0Hpf = 38.13547087602444;
  const qHpf = 0.5003270373238773;
  const k2 = Math.tan((Math.PI * f0Hpf) / fs);
  const a0_2 = 1 + k2 / qHpf + k2 * k2;
  const stage2RlbHpf: BiquadCoeffs = {
    b0: 1.0,
    b1: -2.0,
    b2: 1.0,
    a1: (2 * (k2 * k2 - 1)) / a0_2,
    a2: (1 - k2 / qHpf + k2 * k2) / a0_2,
  };

  return { sampleRate: fs, stage1Shelf, stage2RlbHpf };
}

export function applyBiquadFilter(input: Float32Array, c: BiquadCoeffs): Float32Array {
  const out = new Float32Array(input.length);
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < input.length; i++) {
    const x0 = input[i];
    const y0 = c.b0 * x0 + c.b1 * x1 + c.b2 * x2 - c.a1 * y1 - c.a2 * y2;
    out[i] = y0;
    x2 = x1;
    x1 = x0;
    y2 = y1;
    y1 = y0;
  }
  return out;
}

export function applyKWeighting(samples: Float32Array, sampleRate: number): Float32Array {
  const coeffs = getKWeightingCoeffs(sampleRate);
  const s1 = applyBiquadFilter(samples, coeffs.stage1Shelf);
  return applyBiquadFilter(s1, coeffs.stage2RlbHpf);
}

/**
 * Full ITU-R BS.1770-4 K-weighted gated loudness measurement for stereo audio.
 * 400 ms gating blocks, 75% overlap (100 ms hop), -70 LKFS absolute gate,
 * -10 LU relative gate.
 */
export function measureIntegratedLufsStereo(
  left: Float32Array,
  right: Float32Array,
  sampleRate: number,
): LoudnessReading {
  const n = Math.min(left.length, right.length);
  const blockLen = Math.max(1, Math.round(0.4 * sampleRate));
  const hopLen = Math.max(1, Math.round(0.1 * sampleRate));
  if (n < blockLen) {
    return {
      momentaryLufs: METER_FLOOR_DB,
      shortTermLufs: METER_FLOOR_DB,
      integratedLufs: METER_FLOOR_DB,
      blockCount: 0,
      gatedBlockCount: 0,
    };
  }

  const yL = applyKWeighting(left.subarray(0, n), sampleRate);
  const yR = applyKWeighting(right.subarray(0, n), sampleRate);

  const blockEnergies: number[] = [];
  const blockLufs: number[] = [];

  for (let start = 0; start + blockLen <= n; start += hopLen) {
    let sumL = 0;
    let sumR = 0;
    const end = start + blockLen;
    for (let i = start; i < end; i++) {
      sumL += yL[i] * yL[i];
      sumR += yR[i] * yR[i];
    }
    const zSum = sumL / blockLen + sumR / blockLen;
    blockEnergies.push(zSum);
    blockLufs.push(zSum > 1e-12 ? -0.691 + 10 * Math.log10(zSum) : METER_FLOOR_DB);
  }

  const momentaryLufs = blockLufs.length > 0 ? blockLufs[blockLufs.length - 1] : METER_FLOOR_DB;

  // Short-term (last 3 seconds = ~27 overlapping 100ms hops -> last 30 blocks avg)
  let shortTermLufs = momentaryLufs;
  if (blockEnergies.length > 0) {
    const stWindow = Math.min(blockEnergies.length, 27);
    let stSum = 0;
    for (let i = blockEnergies.length - stWindow; i < blockEnergies.length; i++) {
      stSum += blockEnergies[i];
    }
    const stMean = stSum / stWindow;
    shortTermLufs = stMean > 1e-12 ? -0.691 + 10 * Math.log10(stMean) : METER_FLOOR_DB;
  }

  // Stage 1: Absolute gate at -70 LKFS
  const aboveAbs: number[] = [];
  for (let i = 0; i < blockEnergies.length; i++) {
    if (blockLufs[i] > -70) aboveAbs.push(i);
  }
  if (aboveAbs.length === 0) {
    return {
      momentaryLufs,
      shortTermLufs,
      integratedLufs: METER_FLOOR_DB,
      blockCount: blockEnergies.length,
      gatedBlockCount: 0,
    };
  }

  let absEnergySum = 0;
  for (const idx of aboveAbs) absEnergySum += blockEnergies[idx];
  const meanAbsEnergy = absEnergySum / aboveAbs.length;
  const relativeGateThreshold = -0.691 + 10 * Math.log10(meanAbsEnergy) - 10;

  // Stage 2: Relative gate (-10 LU below ungated mean)
  let relEnergySum = 0;
  let relCount = 0;
  for (const idx of aboveAbs) {
    if (blockLufs[idx] > relativeGateThreshold) {
      relEnergySum += blockEnergies[idx];
      relCount++;
    }
  }
  if (relCount === 0) {
    return {
      momentaryLufs,
      shortTermLufs,
      integratedLufs: METER_FLOOR_DB,
      blockCount: blockEnergies.length,
      gatedBlockCount: 0,
    };
  }

  const integratedLufs = -0.691 + 10 * Math.log10(relEnergySum / relCount);
  return {
    momentaryLufs,
    shortTermLufs,
    integratedLufs,
    blockCount: blockEnergies.length,
    gatedBlockCount: relCount,
  };
}

/** Retain biquad state between nonoverlapping analyser reads. */
function filterStep(c: BiquadCoeffs) {
  let z1 = 0, z2 = 0;
  return (input: number) => {
    const y = c.b0 * input + z1;
    z1 = c.b1 * input - c.a1 * y + z2;
    z2 = c.b2 * input - c.a2 * y;
    return y;
  };
}

function kWeightStep(c: KWeightFilterCoeffs) {
  const shelf = filterStep(c.stage1Shelf);
  const highPass = filterStep(c.stage2RlbHpf);
  return (input: number) => highPass(shelf(input));
}

function lufs(energy: number) {
  return energy > 1e-12 ? -0.691 + 10 * Math.log10(energy) : METER_FLOOR_DB;
}

/** Incremental live estimate, gated over the current uninterrupted rack session. */
export class LiveLoudness {
  private readonly left: (input: number) => number;
  private readonly right: (input: number) => number;
  private readonly hop: number;
  private count = 0;
  private sum = 0;
  private readonly hops: number[] = [];
  private blocks = 0;
  private readonly aboveGate: number[] = [];
  private total = 0;
  reading: LoudnessReading | null = null;

  constructor(sampleRate: number) {
    this.hop = Math.max(1, Math.round(sampleRate / 10));
    const coeffs = getKWeightingCoeffs(sampleRate);
    this.left = kWeightStep(coeffs);
    this.right = kWeightStep(coeffs);
  }

  push(left: Float32Array, right: Float32Array): void {
    const n = Math.min(left.length, right.length);
    for (let i = 0; i < n; i++) {
      const l = this.left(left[i]);
      const r = this.right(right[i]);
      this.sum += l * l + r * r;
      if (++this.count === this.hop) {
        this.hops.push(this.sum / this.hop);
        this.count = this.sum = 0;
        if (this.hops.length > 30) this.hops.shift();
        if (this.hops.length >= 4) this.integrate();
      }
    }
  }

  private integrate() {
    const momentary = this.hops.slice(-4).reduce((a,b) => a + b) / 4;
    if (lufs(momentary) > -70) {
      this.aboveGate.push(momentary);
      this.total += momentary;
    }
    // -10 LU relative gate in the linear energy domain.
    const gate = this.total / (10 * Math.max(1, this.aboveGate.length));
    let gated = 0, sum = 0;
    for (const energy of this.aboveGate) {
      if (energy > gate) { sum += energy; gated++; }
    }
    this.reading = {
      blockCount: ++this.blocks,
      gatedBlockCount: gated,
      momentaryLufs: lufs(momentary),
      shortTermLufs: lufs(this.hops.reduce((a,b) => a + b) / this.hops.length),
      integratedLufs: lufs(sum / Math.max(1, gated)),
    };
  }
}
