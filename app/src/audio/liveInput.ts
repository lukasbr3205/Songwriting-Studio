// Live Input Rig: manages an active plugged-in guitar or microphone session
// with raw/mic capture constraints, gain staging, metering/tuner buffer, and click-free monitoring.

import { tunerAnalyserFftSize } from "./tuner.ts";

export type InputMode = "instrument" | "microphone";
export type MonitorMode = "off" | "dry" | "fx";
type MonitorEffects = Record<string, number | string | boolean | undefined>;

export interface LiveInputConfig {
  deviceId?: string;
  mode: InputMode;
  gainDb: number;
  monitor: MonitorMode;
  /** Separate monitor level in dB (-36..+6), independent of preamp input gain and track fader. */
  monitorGainDb?: number;
  /** Requested channel count (1 = mono default, 2 = stereo where supported). */
  channelCount?: 1 | 2;
  /** Request unprocessed raw music audio when available (default true). */
  unprocessed?: boolean;
  fxPreset?: string;
  fx?: MonitorEffects;
  /** Optional override for microphone mode (defaults to false when unprocessed=true, always false for "instrument"). */
  noiseSuppression?: boolean;
}

export interface GrantedInputInfo {
  deviceId: string;
  deviceLabel: string;
  channelCount: number;
  sampleRate: number;
  echoCancellation: boolean | null;
  noiseSuppression: boolean | null;
  autoGainControl: boolean | null;
  unprocessedGranted: boolean;
}

export interface LatencyDisclosure {
  baseLatencyMs: number | null;
  outputLatencyMs: number | null;
  reportedMs: number | null;
  kind: "reported" | "unavailable";
}

export interface InputErrorInfo {
  code: "denied" | "busy" | "not-found" | "overconstrained" | "aborted" | "unsupported" | "unknown";
  message: string;
  recovery: string;
}

export function classifyInputError(err: unknown): InputErrorInfo {
  const name = err && typeof err === "object" && "name" in err ? String((err as { name?: unknown }).name) : "";
  const msg = err instanceof Error ? err.message : String(err ?? "");
  if (name === "AbortError") {
    return { code: "aborted", message: "Input request cancelled.", recovery: "Click Connect Input when ready." };
  }
  if (name === "NotAllowedError" || name === "PermissionDeniedError" || name === "SecurityError") {
    return {
      code: "denied",
      message: "Microphone access was denied by the browser.",
      recovery: "Allow microphone access in your browser site settings, then click Connect Input.",
    };
  }
  if (name === "NotReadableError" || name === "TrackStartError") {
    return {
      code: "busy",
      message: "Audio input is busy or in use by another app.",
      recovery: "Close other apps using the interface or select another input device.",
    };
  }
  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return {
      code: "not-found",
      message: "No matching audio input device was found.",
      recovery: "Plug in your interface or microphone and refresh devices.",
    };
  }
  if (name === "OverconstrainedError" || name === "ConstraintNotSatisfiedError") {
    return {
      code: "overconstrained",
      message: "Selected input does not support the requested channel or format.",
      recovery: "Try switching back to Mono or Default Input.",
    };
  }
  if (msg.toLowerCase().includes("https") || msg.toLowerCase().includes("microphone access")) {
    return {
      code: "unsupported",
      message: msg || "Browser audio input is unavailable.",
      recovery: "Open Pocket Rehearsal on HTTPS or localhost in a supported browser.",
    };
  }
  return {
    code: "unknown",
    message: msg || "Could not open audio input.",
    recovery: "Check your audio interface connection and click Connect Input to retry.",
  };
}

export interface FxChainHandle {
  input: AudioNode;
  output: AudioNode;
  dispose?: () => void;
}

export type BuildFxChain = (
  ctx: AudioContext,
  options: { preset?: string; fx?: MonitorEffects },
) => FxChainHandle;

export interface LiveInputSessionOptions {
  /** Called if a device disconnects while this session is active. */
  onInputEnded?: () => void;
  /** Optional shared AudioContext. If omitted, the session creates and owns its own context. */
  audioContext?: AudioContext;
  /** Optional custom FX chain builder (e.g. from plugins.ts). Falls back to a local Biquad/WaveShaper chain. */
  buildFxChain?: BuildFxChain;
  /** Optional analyser size. By default the window scales with the actual input sample rate. */
  analyserFftSize?: number;
}

export interface LiveMeterReading {
  peak: number;
  rms: number;
  clipping: boolean;
  samples: Float32Array;
}

const MIN_GAIN_DB = -12;
const MAX_GAIN_DB = 24;
const CLIP_THRESHOLD = 0.99;
const MONITOR_RAMP_SECONDS = 0.015;
const MONITOR_TEARDOWN_MS = 25;

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const dbToGain = (db: number) => Math.pow(10, db / 20);

function normalizeFftSize(size: number | undefined): number {
  if (!size || !Number.isFinite(size)) return 2048;
  const clamped = clamp(Math.round(size), 32, 32768);
  let pow = 32;
  while (pow < clamped && pow < 32768) pow *= 2;
  return pow;
}

function makeDriveCurve(drive: number): Float32Array<ArrayBuffer> {
  const n = 1024;
  const curve = new Float32Array(n);
  const k = Math.max(0.5, drive * 20);
  const norm = Math.tanh(k);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / (n - 1) - 1;
    curve[i] = Math.tanh(k * x) / norm;
  }
  return curve;
}

function resolveFallbackFxParams(
  preset?: string,
  fx?: MonitorEffects,
): { drive: number; lowDb: number; highDb: number; toneHz: number; level: number } {
  let drive = 0;
  let lowDb = 0;
  let highDb = 0;
  let toneHz = 6500;
  let level = 1;

  switch (preset?.toLowerCase()) {
    case "crunch":
      drive = 0.35;
      lowDb = 2;
      highDb = 1.5;
      toneHz = 4500;
      level = 0.85;
      break;
    case "overdrive":
    case "lead":
      drive = 0.7;
      lowDb = 1.5;
      highDb = 2;
      toneHz = 3800;
      level = 0.75;
      break;
    case "warm":
      drive = 0.1;
      lowDb = 3;
      highDb = -2.5;
      toneHz = 3200;
      break;
    case "bright":
    case "sparkle":
      lowDb = -1.5;
      highDb = 3.5;
      toneHz = 9000;
      break;
    default:
      break;
  }

  if (fx) {
    if (typeof fx.drive === "number") drive = clamp(fx.drive > 1 ? fx.drive / 100 : fx.drive, 0, 1);
    if (typeof fx.low === "number") lowDb = clamp(fx.low, -12, 12);
    if (typeof fx.bass === "number") lowDb = clamp(fx.bass, -12, 12);
    if (typeof fx.high === "number") highDb = clamp(fx.high, -12, 12);
    if (typeof fx.treble === "number") highDb = clamp(fx.treble, -12, 12);
    if (typeof fx.tone === "number") {
      toneHz = fx.tone > 100 ? clamp(fx.tone, 500, 12000) : 800 + clamp(fx.tone, 0, 1) * 8200;
    }
    if (typeof fx.level === "number") level = clamp(fx.level, 0, 2);
  }

  return { drive, lowDb, highDb, toneHz, level };
}

function buildFallbackFxChain(
  ctx: AudioContext,
  options: { preset?: string; fx?: MonitorEffects },
): FxChainHandle {
  const { drive, lowDb, highDb, toneHz, level } = resolveFallbackFxParams(
    options.preset,
    options.fx,
  );
  const nodes: AudioNode[] = [];

  const lowShelf = ctx.createBiquadFilter();
  lowShelf.type = "lowshelf";
  lowShelf.frequency.value = 180;
  lowShelf.gain.value = lowDb;
  nodes.push(lowShelf);

  let tail: AudioNode = lowShelf;

  if (drive > 0.01) {
    const shaper = ctx.createWaveShaper();
    shaper.curve = makeDriveCurve(drive);
    shaper.oversample = "2x";
    tail = tail.connect(shaper);
    nodes.push(shaper);
  }

  const tone = ctx.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = toneHz;
  tail = tail.connect(tone);
  nodes.push(tone);

  const highShelf = ctx.createBiquadFilter();
  highShelf.type = "highshelf";
  highShelf.frequency.value = 3800;
  highShelf.gain.value = highDb;
  tail = tail.connect(highShelf);
  nodes.push(highShelf);

  const output = ctx.createGain();
  output.gain.value = level;
  tail.connect(output);
  nodes.push(output);

  return {
    input: lowShelf,
    output,
    dispose: () => {
      for (const node of nodes) {
        try {
          node.disconnect();
        } catch {
          /* already disconnected */
        }
      }
    },
  };
}

export interface DetailedAudioInputs {
  inputs: Array<{ deviceId: string; label: string; groupId?: string }>;
  labelsAvailable: boolean;
}

export async function listAudioInputsDetailed(): Promise<DetailedAudioInputs> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.enumerateDevices) {
    return { inputs: [], labelsAvailable: false };
  }
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const seen = new Set<string>();
    const inputs: Array<{ deviceId: string; label: string; groupId?: string }> = [];
    let labelsAvailable = false;
    for (const device of devices) {
      if (device.kind !== "audioinput" || !device.deviceId || seen.has(device.deviceId)) {
        continue;
      }
      seen.add(device.deviceId);
      const rawLabel = device.label.trim();
      if (rawLabel) labelsAvailable = true;
      inputs.push({
        deviceId: device.deviceId,
        label: rawLabel || `Audio Input ${inputs.length + 1}`,
        ...(device.groupId ? { groupId: device.groupId } : {}),
      });
    }
    return { inputs, labelsAvailable };
  } catch {
    return { inputs: [], labelsAvailable: false };
  }
}

export async function listAudioInputs(): Promise<Array<{ deviceId: string; label: string }>> {
  const { inputs } = await listAudioInputsDetailed();
  return inputs.map(({ deviceId, label }) => ({ deviceId, label }));
}

export class LiveInputSession {
  private generation = 0;
  private readonly onInputEnded?: () => void;
  private readonly externalContext?: AudioContext;
  private readonly buildFxChain?: BuildFxChain;
  private readonly analyserFftSize?: number;

  private ctx?: AudioContext;
  private ownsContext = false;
  private stream?: MediaStream;
  private source?: MediaStreamAudioSourceNode;
  private inputGain?: GainNode;
  private analyser?: AnalyserNode;
  private meterBuffer: Float32Array<ArrayBuffer>;

  private monitorMode: MonitorMode = "off";
  private monitorGainDb = 0;
  private monitorGain?: GainNode;
  private monitorTapTarget?: AudioNode;
  private fxChain?: FxChainHandle;
  private fxPreset?: string;
  private fxParams?: MonitorEffects;
  private monitorTeardownTimer?: ReturnType<typeof setTimeout>;
  private grantedInfo?: GrantedInputInfo;
  private latencyInfo: LatencyDisclosure = { baseLatencyMs: null, outputLatencyMs: null, reportedMs: null, kind: "unavailable" };

  private gainDb = 0;

  constructor(options: LiveInputSessionOptions = {}) {
    this.onInputEnded = options.onInputEnded;
    this.externalContext = options.audioContext;
    this.buildFxChain = options.buildFxChain;
    this.analyserFftSize = options.analyserFftSize === undefined ? undefined : normalizeFftSize(options.analyserFftSize);
    this.meterBuffer = new Float32Array(this.analyserFftSize ?? 2048);
  }

  async open(config: LiveInputConfig): Promise<{ sampleRate: number; deviceLabel: string; granted: GrantedInputInfo; latency: LatencyDisclosure }> {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      throw new Error("Audio input requires a browser with microphone access on HTTPS or localhost.");
    }

    // Tear down any active session cleanly before opening a new one.
    this.close();
    const generation = this.generation;

    const isInstrument = config.mode === "instrument";
    const wantUnprocessed = config.unprocessed !== false;
    const requestedChannels = config.channelCount === 2 ? 2 : 1;
    const audioConstraints: MediaTrackConstraints = {
      ...(config.deviceId ? { deviceId: { exact: config.deviceId } } : {}),
      channelCount: requestedChannels === 2 ? { ideal: 2 } : 1,
      echoCancellation: false,
      autoGainControl: false,
      noiseSuppression: isInstrument ? false : (config.noiseSuppression ?? !wantUnprocessed),
    };

    const stream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraints });
    // The permission prompt can outlive the dialog or a device switch.
    if (generation !== this.generation) {
      stream.getTracks().forEach((track) => track.stop());
      throw new DOMException("Input request cancelled.", "AbortError");
    }
    this.stream = stream;

    try {
      const ctx = this.externalContext ?? new AudioContext({ latencyHint: "interactive" });
      this.ctx = ctx;
      this.ownsContext = !this.externalContext;
      for (const track of stream.getAudioTracks()) {
        track.onended = () => {
          if (generation === this.generation) this.onInputEnded?.();
        };
      }

      if (ctx.state === "suspended") {
        await ctx.resume();
      }
      if (generation !== this.generation) {
        throw new DOMException("Input request cancelled.", "AbortError");
      }

      const source = ctx.createMediaStreamSource(stream);
      const inputGain = ctx.createGain();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = this.analyserFftSize ?? tunerAnalyserFftSize(ctx.sampleRate);
      analyser.smoothingTimeConstant = 0;

      source.connect(inputGain);
      inputGain.connect(analyser);

      this.source = source;
      this.inputGain = inputGain;
      this.analyser = analyser;
      if (this.meterBuffer.length !== analyser.fftSize) {
        this.meterBuffer = new Float32Array(analyser.fftSize);
      }
      this.fxPreset = config.fxPreset;
      this.fxParams = config.fx;

      this.setGainDb(config.gainDb);
      if (config.monitorGainDb !== undefined) this.setMonitorGainDb(config.monitorGainDb);
      // Default to "off" to prevent speaker feedback unless explicitly enabled.
      this.setMonitor(config.monitor ?? "off", config.fx, config.fxPreset);

      const audioTrack = stream.getAudioTracks()[0];
      const settings = typeof audioTrack?.getSettings === "function" ? audioTrack.getSettings() : {};
      const deviceLabel = audioTrack?.label?.trim() || "Audio Input";
      const echoCancellation = typeof settings.echoCancellation === "boolean" ? settings.echoCancellation : null;
      const noiseSuppression = typeof settings.noiseSuppression === "boolean" ? settings.noiseSuppression : null;
      const autoGainControl = typeof settings.autoGainControl === "boolean" ? settings.autoGainControl : null;
      const granted: GrantedInputInfo = {
        deviceId: typeof settings.deviceId === "string" ? settings.deviceId : (config.deviceId ?? ""),
        deviceLabel,
        channelCount: typeof settings.channelCount === "number" && settings.channelCount >= 1 ? settings.channelCount : requestedChannels,
        sampleRate: typeof settings.sampleRate === "number" && settings.sampleRate > 0 ? settings.sampleRate : ctx.sampleRate,
        echoCancellation,
        noiseSuppression,
        autoGainControl,
        unprocessedGranted: echoCancellation === false && noiseSuppression === false && autoGainControl === false,
      };
      this.grantedInfo = granted;

      const baseSec = typeof (ctx as AudioContext & { baseLatency?: number }).baseLatency === "number"
        && Number.isFinite((ctx as AudioContext & { baseLatency?: number }).baseLatency)
        ? (ctx as AudioContext & { baseLatency?: number }).baseLatency!
        : null;
      const outSec = typeof (ctx as AudioContext & { outputLatency?: number }).outputLatency === "number"
        && Number.isFinite((ctx as AudioContext & { outputLatency?: number }).outputLatency)
        && (ctx as AudioContext & { outputLatency?: number }).outputLatency! > 0
        ? (ctx as AudioContext & { outputLatency?: number }).outputLatency!
        : null;
      const reportedMs = baseSec !== null || outSec !== null
        ? Math.round(((baseSec ?? 0) + (outSec ?? 0)) * 1000 * 10) / 10
        : null;
      const latency: LatencyDisclosure = {
        baseLatencyMs: baseSec !== null ? Math.round(baseSec * 1000 * 10) / 10 : null,
        outputLatencyMs: outSec !== null ? Math.round(outSec * 1000 * 10) / 10 : null,
        reportedMs,
        kind: reportedMs !== null ? "reported" : "unavailable",
      };
      this.latencyInfo = latency;

      return { sampleRate: ctx.sampleRate, deviceLabel, granted, latency };
    } catch (error) {
      if (generation === this.generation) this.close();
      throw error;
    }
  }

  setGainDb(db: number): void {
    const safeDb = Number.isFinite(db) ? clamp(db, MIN_GAIN_DB, MAX_GAIN_DB) : 0;
    this.gainDb = safeDb;
    if (!this.inputGain || !this.ctx) return;
    const linear = dbToGain(safeDb);
    const now = this.ctx.currentTime;
    try {
      this.inputGain.gain.cancelScheduledValues(now);
      this.inputGain.gain.setTargetAtTime(linear, now, 0.015);
    } catch {
      this.inputGain.gain.value = linear;
    }
  }

  setMonitor(mode: MonitorMode, fx?: MonitorEffects, fxPreset?: string): void {
    this.monitorMode = mode;
    if (fx !== undefined) this.fxParams = fx;
    if (fxPreset !== undefined) this.fxPreset = fxPreset;

    if (!this.ctx || !this.inputGain) return;

    if (mode === "off") {
      this.fadeOutAndTeardownMonitor();
      return;
    }

    this.cancelPendingTeardown();
    this.teardownMonitorPath();

    const ctx = this.ctx;
    const monitorGain = this.monitorGain = ctx.createGain();
    try {
      if (mode === "dry") {
        this.monitorTapTarget = monitorGain;
      } else {
        const builder = this.buildFxChain ?? buildFallbackFxChain;
        this.fxChain = builder(ctx, { preset: this.fxPreset, fx: this.fxParams });
        this.fxChain.output.connect(monitorGain);
        this.monitorTapTarget = this.fxChain.input;
      }
      // Attach output last. A failed insert must never leave a partial path audible.
      this.inputGain.connect(this.monitorTapTarget);
      const now = ctx.currentTime;
      monitorGain.gain.setValueAtTime(0, now);
      monitorGain.gain.linearRampToValueAtTime(dbToGain(this.monitorGainDb), now + MONITOR_RAMP_SECONDS);
      monitorGain.connect(ctx.destination);
    } catch (error) {
      this.monitorMode = "off";
      this.teardownMonitorPath();
      throw error;
    }
  }

  readMeter(): LiveMeterReading {
    if (!this.analyser) {
      this.meterBuffer.fill(0);
      return { peak: 0, rms: 0, clipping: false, samples: this.meterBuffer };
    }

    this.analyser.getFloatTimeDomainData(this.meterBuffer);
    let peak = 0;
    let sumSq = 0;
    const len = this.meterBuffer.length;
    for (let i = 0; i < len; i++) {
      const v = this.meterBuffer[i];
      const abs = Math.abs(v);
      if (abs > peak) peak = abs;
      sumSq += v * v;
    }
    const rms = len > 0 ? Math.sqrt(sumSq / len) : 0;
    return {
      peak,
      rms,
      clipping: peak >= CLIP_THRESHOLD,
      samples: this.meterBuffer,
    };
  }

  setMonitorGainDb(db: number): void {
    const safeDb = Number.isFinite(db) ? clamp(db, -36, 6) : 0;
    this.monitorGainDb = safeDb;
    if (!this.monitorGain || !this.ctx || this.monitorMode === "off") return;
    const linear = dbToGain(safeDb);
    const now = this.ctx.currentTime;
    try {
      this.monitorGain.gain.cancelScheduledValues(now);
      this.monitorGain.gain.setTargetAtTime(linear, now, 0.015);
    } catch {
      this.monitorGain.gain.value = linear;
    }
  }

  getMonitorMode(): MonitorMode { return this.monitorMode; }
  getGrantedInfo(): GrantedInputInfo | undefined { return this.grantedInfo; }
  getLatencyDisclosure(): LatencyDisclosure { return this.latencyInfo; }
  isOpen(): boolean { return Boolean(this.stream && this.ctx); }

  getAudioContext(): AudioContext | undefined {
    return this.ctx;
  }

  getInputNode(): AudioNode | undefined {
    return this.inputGain;
  }

  close(): void {
    ++this.generation;
    this.cancelPendingTeardown();
    this.teardownMonitorPath();

    if (this.source) {
      try {
        this.source.disconnect();
      } catch {
        /* already disconnected */
      }
      this.source = undefined;
    }

    if (this.inputGain) {
      try {
        this.inputGain.disconnect();
      } catch {
        /* already disconnected */
      }
      this.inputGain = undefined;
    }

    if (this.analyser) {
      try {
        this.analyser.disconnect();
      } catch {
        /* already disconnected */
      }
      this.analyser = undefined;
    }

    if (this.stream) {
      for (const track of this.stream.getTracks()) {
        track.stop();
      }
      this.stream = undefined;
    }

    if (this.ctx) {
      if (this.ownsContext && this.ctx.state !== "closed") {
        void this.ctx.close().catch(() => {});
      }
      this.ctx = undefined;
      this.ownsContext = false;
    }

    this.monitorMode = "off";
    this.grantedInfo = undefined;
    this.latencyInfo = { baseLatencyMs: null, outputLatencyMs: null, reportedMs: null, kind: "unavailable" };
    this.meterBuffer.fill(0);
  }

  private cancelPendingTeardown(): void {
    if (this.monitorTeardownTimer !== undefined) {
      clearTimeout(this.monitorTeardownTimer);
      this.monitorTeardownTimer = undefined;
    }
  }

  private fadeOutAndTeardownMonitor(): void {
    this.cancelPendingTeardown();
    if (!this.monitorGain || !this.ctx) {
      this.teardownMonitorPath();
      return;
    }
    const now = this.ctx.currentTime;
    try {
      this.monitorGain.gain.cancelScheduledValues(now);
      this.monitorGain.gain.setValueAtTime(this.monitorGain.gain.value, now);
      this.monitorGain.gain.linearRampToValueAtTime(0, now + MONITOR_RAMP_SECONDS);
    } catch {
      this.monitorGain.gain.value = 0;
    }
    this.monitorTeardownTimer = setTimeout(() => {
      this.monitorTeardownTimer = undefined;
      this.teardownMonitorPath();
    }, MONITOR_TEARDOWN_MS);
  }

  private teardownMonitorPath(): void {
    if (this.inputGain && this.monitorTapTarget) {
      try {
        this.inputGain.disconnect(this.monitorTapTarget);
      } catch {
        /* already disconnected */
      }
      this.monitorTapTarget = undefined;
    }

    if (this.fxChain) {
      try {
        this.fxChain.output.disconnect();
      } catch {
        /* already disconnected */
      }
      this.fxChain.dispose?.();
      this.fxChain = undefined;
    }

    if (this.monitorGain) {
      try {
        this.monitorGain.disconnect();
      } catch {
        /* already disconnected */
      }
      this.monitorGain = undefined;
    }
  }
}
