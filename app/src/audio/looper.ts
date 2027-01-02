/**
 * Transport-Synced Guitar Looper (Wave 05).
 * Pure, deterministic loop engine with:
 * - Explicit source selection ("none" | "live-input" | "track-bus")
 * - Transport-aligned bar/beat quantization across any tempo and meter (4/4, 3/4, 6/8, etc.)
 * - Zero cumulative drift via exact integer frame modulo phase
 * - Discrete overdub layers with non-destructive undoLastLayer()
 * - Safe clear requiring explicit confirmation
 * - Hard memory (64 MiB), length (30 s), and layer (8) caps
 * - Place-in-arrangement export producing PCM16 WAV + validated AudioClip
 */
import { type AudioClip, type TimeSignature } from "../storage/project.ts";
import { TempoMap, MeterMap } from "./tempo.ts";
import { encodeWav } from "./wav.ts";

export type LooperSource = "none" | "live-input" | "track-bus";
export type LooperState = "empty" | "armed" | "recording" | "playing" | "overdubbing" | "stopped";

export const MAX_LOOP_SECONDS = 30;
export const MAX_LOOP_LAYERS = 8;
export const MAX_LOOP_MEMORY_BYTES = 64 * 1024 * 1024; // 64 MiB

export interface LooperMetrics {
  readonly state: LooperState;
  readonly source: LooperSource;
  readonly bars: number;
  readonly loopStartTick: number;
  readonly loopLengthTicks: number;
  readonly loopDurationSeconds: number;
  readonly loopFrames: number;
  readonly sampleRate: number;
  readonly channels: 1 | 2;
  readonly layerCount: number;
  readonly memoryBytes: number;
  readonly recordedBpm: number;
  readonly recordedMeter: TimeSignature;
  readonly tempoMismatched: boolean;
}

export interface LooperArrangementExport {
  readonly wav: ArrayBuffer;
  readonly clip: AudioClip;
  readonly durationSeconds: number;
  readonly sampleRate: number;
}

export function computeLoopSpan(
  tempoMap: TempoMap,
  meterMap: MeterMap,
  startTick: number,
  bars: number,
  sampleRate: number,
): {
  loopStartTick: number;
  loopLengthTicks: number;
  loopDurationSeconds: number;
  loopFrames: number;
  meter: TimeSignature;
  bpm: number;
} {
  const safeBars = Math.max(1, Math.min(16, Math.round(bars)));
  const meter = meterMap.signatureAt(startTick);
  const firstBar = meterMap.barBeatAt(startTick).bar;
  const loopLengthTicks = meterMap.tickOfBar(firstBar + safeBars) - meterMap.tickOfBar(firstBar);
  const loopDurationSeconds = tempoMap.secondsBetween(startTick, startTick + loopLengthTicks);
  const loopFrames = Math.max(1, Math.round(loopDurationSeconds * sampleRate));
  const bpm = tempoMap.bpmAt(startTick);
  return {
    loopStartTick: startTick,
    loopLengthTicks,
    loopDurationSeconds,
    loopFrames,
    meter,
    bpm,
  };
}

export class TransportLooper {
  private state: LooperState = "empty";
  private source: LooperSource = "none";
  private bars = 2;
  private sampleRate: number;
  private channels: 1 | 2;
  private loopStartTick = 0;
  private loopLengthTicks = 0;
  private loopDurationSeconds = 0;
  private loopFrames = 0;
  private recordedBpm = 120;
  private recordedMeter: TimeSignature = { tick: 0, numerator: 4, denominator: 4 };
  private layers: Float32Array[][] = [];
  private currentPhaseFrame = 0;

  constructor(options: { sampleRate?: number; channels?: 1 | 2; bars?: number } = {}) {
    this.sampleRate = options.sampleRate ?? 44100;
    this.channels = options.channels ?? 2;
    this.bars = Math.max(1, Math.min(16, Math.round(options.bars ?? 2)));
  }

  setSource(source: LooperSource): void {
    this.source = source;
  }

  setBars(bars: number): void {
    if (this.state === "empty" || this.state === "armed") {
      this.bars = Math.max(1, Math.min(16, Math.round(bars)));
    }
  }

  memoryBytes(): number {
    let bytes = 0;
    for (const layer of this.layers) {
      for (const ch of layer) bytes += ch.byteLength;
    }
    return bytes;
  }

  getMetrics(currentBpm = this.recordedBpm): LooperMetrics {
    return {
      state: this.state,
      source: this.source,
      bars: this.bars,
      loopStartTick: this.loopStartTick,
      loopLengthTicks: this.loopLengthTicks,
      loopDurationSeconds: this.loopDurationSeconds,
      loopFrames: this.loopFrames,
      sampleRate: this.sampleRate,
      channels: this.channels,
      layerCount: this.layers.length,
      memoryBytes: this.memoryBytes(),
      recordedBpm: this.recordedBpm,
      recordedMeter: { ...this.recordedMeter },
      tempoMismatched: this.layers.length > 0 && Math.abs(currentBpm - this.recordedBpm) > 0.05,
    };
  }

  arm(): { ok: boolean; error?: string } {
    if (this.source === "none") {
      return { ok: false, error: "Select an explicit looper source before arming." };
    }
    if (this.state === "empty") this.state = "armed";
    return { ok: true };
  }

  startRecording(tempoMap: TempoMap, meterMap: MeterMap, startTick: number): { ok: boolean; error?: string } {
    if (this.source === "none") {
      return { ok: false, error: "Select an explicit looper source before recording." };
    }
    const span = computeLoopSpan(tempoMap, meterMap, startTick, this.bars, this.sampleRate);
    if (span.loopDurationSeconds > MAX_LOOP_SECONDS) {
      return {
        ok: false,
        error: `Loop length (${span.loopDurationSeconds.toFixed(1)} s) exceeds the ${MAX_LOOP_SECONDS} s limit.`,
      };
    }
    const neededBytes = span.loopFrames * this.channels * 4;
    if (neededBytes > MAX_LOOP_MEMORY_BYTES) {
      return { ok: false, error: "Loop exceeds maximum memory budget." };
    }
    this.loopStartTick = span.loopStartTick;
    this.loopLengthTicks = span.loopLengthTicks;
    this.loopDurationSeconds = span.loopDurationSeconds;
    this.loopFrames = span.loopFrames;
    this.recordedBpm = span.bpm;
    this.recordedMeter = span.meter;
    this.layers = [Array.from({ length: this.channels }, () => new Float32Array(span.loopFrames))];
    this.currentPhaseFrame = 0;
    this.state = "recording";
    return { ok: true };
  }

  /**
   * Feeds a block of captured audio frames into the active recording or overdubbing layer.
   * Wraps seamlessly at exact integer `loopFrames` with zero cumulative drift.
   */
  captureBlock(inputChannels: Float32Array[]): { wrapped: boolean; phaseFrame: number } {
    if ((this.state !== "recording" && this.state !== "overdubbing") || this.layers.length === 0) {
      return { wrapped: false, phaseFrame: this.currentPhaseFrame };
    }
    const target = this.layers[this.layers.length - 1];
    const blockLen = inputChannels[0]?.length ?? 0;
    let wrapped = false;
    for (let i = 0; i < blockLen; i++) {
      const idx = this.currentPhaseFrame;
      for (let ch = 0; ch < this.channels; ch++) {
        const src = inputChannels[Math.min(ch, inputChannels.length - 1)];
        target[ch][idx] = src && Number.isFinite(src[i]) ? src[i] : 0;
      }
      this.currentPhaseFrame += 1;
      if (this.currentPhaseFrame >= this.loopFrames) {
        this.currentPhaseFrame = 0;
        wrapped = true;
        if (this.state === "recording") {
          this.state = "playing";
          break;
        }
      }
    }
    return { wrapped, phaseFrame: this.currentPhaseFrame };
  }

  startOverdub(): { ok: boolean; error?: string } {
    if (this.layers.length === 0 || this.loopFrames <= 0) {
      return { ok: false, error: "Record a base loop before overdubbing." };
    }
    if (this.layers.length >= MAX_LOOP_LAYERS) {
      return { ok: false, error: `Maximum overdub layers (${MAX_LOOP_LAYERS}) reached.` };
    }
    const neededBytes = this.loopFrames * this.channels * 4;
    if (this.memoryBytes() + neededBytes > MAX_LOOP_MEMORY_BYTES) {
      return { ok: false, error: "Memory budget reached — undo or clear layers before overdubbing." };
    }
    this.layers.push(Array.from({ length: this.channels }, () => new Float32Array(this.loopFrames)));
    this.state = "overdubbing";
    return { ok: true };
  }

  play(): void {
    if (this.layers.length > 0) {
      this.state = "playing";
    }
  }

  stop(): void {
    if (this.layers.length > 0) {
      this.state = "stopped";
    } else {
      this.state = "empty";
    }
  }

  /** Non-destructively pops the most recent overdub layer (or clears base layer if only 1 exists). */
  undoLastLayer(): boolean {
    if (this.layers.length === 0) return false;
    this.layers.pop();
    if (this.layers.length === 0) {
      this.state = "empty";
      this.loopFrames = 0;
      this.currentPhaseFrame = 0;
    } else if (this.state === "overdubbing") {
      this.state = "playing";
    }
    return true;
  }

  /** Safe clear: requires explicit `confirm: true` so accidental taps never wipe a take. */
  clear(confirm: boolean): boolean {
    if (!confirm) return false;
    this.layers = [];
    this.loopFrames = 0;
    this.loopLengthTicks = 0;
    this.loopDurationSeconds = 0;
    this.currentPhaseFrame = 0;
    this.state = "empty";
    return true;
  }

  /** Renders all layers summed together into a clean mixdown buffer. */
  renderMixdown(): Float32Array[] {
    if (this.layers.length === 0 || this.loopFrames <= 0) return [];
    const out = Array.from({ length: this.channels }, () => new Float32Array(this.loopFrames));
    for (const layer of this.layers) {
      for (let ch = 0; ch < this.channels; ch++) {
        const src = layer[ch];
        const dst = out[ch];
        for (let i = 0; i < this.loopFrames; i++) {
          dst[i] += src[i];
        }
      }
    }
    // Keep raw layers intact so previews, playback and exports fade exactly once.
    const fadeSamples = this.edgeFadeSamples();
    for (const channel of out) {
      for (let i = 0; i < channel.length; i++) channel[i] = Math.max(-1, Math.min(1, channel[i] * this.edgeFadeGain(i, fadeSamples)));
    }
    return out;
  }

  /** Advances playback phase by `frames` and returns the summed block (zero drift across N wraps). */
  readPlaybackBlock(frames: number): { channels: Float32Array[]; wraps: number; phaseFrame: number } {
    const out = Array.from({ length: this.channels }, () => new Float32Array(frames));
    if ((this.state !== "playing" && this.state !== "overdubbing") || this.layers.length === 0 || this.loopFrames <= 0) {
      return { channels: out, wraps: 0, phaseFrame: this.currentPhaseFrame };
    }
    const fadeSamples = this.edgeFadeSamples();
    let wraps = 0;
    for (let i = 0; i < frames; i++) {
      const idx = this.currentPhaseFrame;
      const gain = this.edgeFadeGain(idx, fadeSamples);
      for (let ch = 0; ch < this.channels; ch++) {
        let value = 0;
        for (const layer of this.layers) value += layer[ch][idx];
        out[ch][i] = Math.max(-1, Math.min(1, value * gain));
      }
      this.currentPhaseFrame += 1;
      if (this.currentPhaseFrame >= this.loopFrames) {
        this.currentPhaseFrame = 0;
        wraps += 1;
      }
    }
    return { channels: out, wraps, phaseFrame: this.currentPhaseFrame };
  }

  /** Encodes the current loop as a PCM16 WAV and builds a validated AudioClip for the arrangement. */
  placeInArrangement(options: { clipId: string; audioId: string; startTick?: number }): LooperArrangementExport | null {
    if (this.layers.length === 0 || this.loopFrames <= 0) return null;
    const mix = this.renderMixdown();
    const wav = encodeWav(mix, this.sampleRate);
    const clip: AudioClip = {
      id: options.clipId,
      kind: "audio",
      startTick: options.startTick ?? this.loopStartTick,
      lengthTicks: Math.max(1, this.loopLengthTicks),
      audioId: options.audioId,
      offsetSeconds: 0,
      recordedBpm: this.recordedBpm,
      sourceDurationSeconds: this.loopFrames / this.sampleRate,
    };
    return {
      wav,
      clip,
      durationSeconds: this.loopFrames / this.sampleRate,
      sampleRate: this.sampleRate,
    };
  }

  private edgeFadeSamples(): number {
    return Math.min(Math.floor(this.sampleRate * 0.003), Math.floor(this.loopFrames / 8));
  }

  private edgeFadeGain(frame: number, fadeSamples: number): number {
    if (fadeSamples <= 1) return 1;
    if (frame < fadeSamples) return frame / fadeSamples;
    const fromEnd = this.loopFrames - 1 - frame;
    if (fromEnd < fadeSamples) return fromEnd / fadeSamples;
    return 1;
  }
}
