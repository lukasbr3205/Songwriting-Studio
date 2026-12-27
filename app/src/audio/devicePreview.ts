// Isolated Device Browser preview engine for Pocket Rehearsal (Plugin Wave 02).
// - Instruments play a short original phrase in a sensible register on an isolated preview sink.
// - Audio effects & FX presets play a level-controlled, repeatable dry/wet example on a synthetic source.
// - Never calls getUserMedia, never pauses ongoing transport playback, and never leaks FX onto song tracks.

import { getInstrumentMeta } from "./instrumentBank.ts";
import { buildPluginChain, type PluginChainHandle } from "./plugins.ts";
import { impulse } from "./mix.ts";
import {
  DeviceChainHost,
  defaultPluginRegistry,
  type PluginInstance,
  type PluginRegistry,
} from "./plugin/index.ts";
import { WebAudioSink } from "./webAudioSink.ts";
import type { Effects } from "../storage/project.ts";
import type { AuditionPhrase } from "../studio/soundBrowser.ts";
import type { DeviceBrowserEntry, DeviceEffectPreviewMode } from "../studio/deviceBrowser.ts";

export type PreviewPhase = "idle" | "playing" | "dry" | "wet";

export interface PreviewCallbacks {
  onStateChange?: (playingId: string | null, phase: PreviewPhase) => void;
}

export interface PreviewNote {
  pitch: number;
  offset: number;
  dur: number;
  vel: number;
}

const midiToHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

/** Build a short original musical phrase in a sensible register for an instrument. */
export function buildInstrumentPreviewPhrase(
  instrumentId: string,
  phrase: AuditionPhrase = "arpeggio",
): { notes: PreviewNote[]; isDrum: boolean; totalDurationSec: number } {
  const meta = getInstrumentMeta(instrumentId === "audio" ? "pad-choir" : instrumentId);
  const isDrum = Boolean(meta.isDrum || instrumentId === "drums");
  const isBass = meta.category === "Bass";

  const notes: PreviewNote[] = isDrum
    ? [
        { pitch: 36, offset: 0, dur: 0.22, vel: 108 },
        { pitch: 42, offset: 0.18, dur: 0.12, vel: 82 },
        { pitch: 38, offset: 0.36, dur: 0.24, vel: 104 },
        { pitch: 42, offset: 0.54, dur: 0.12, vel: 84 },
        { pitch: 36, offset: 0.72, dur: 0.26, vel: 110 },
      ]
    : isBass
      ? [
          { pitch: 36, offset: 0, dur: 0.32, vel: 100 },
          { pitch: 43, offset: 0.34, dur: 0.3, vel: 94 },
          { pitch: 45, offset: 0.66, dur: 0.3, vel: 96 },
          { pitch: 48, offset: 0.98, dur: 0.48, vel: 98 },
        ]
      : phrase === "strum"
        ? [
            { pitch: 48, offset: 0.0, dur: 1.05, vel: 94 },
            { pitch: 55, offset: 0.022, dur: 1.03, vel: 90 },
            { pitch: 60, offset: 0.044, dur: 1.01, vel: 88 },
            { pitch: 64, offset: 0.066, dur: 0.99, vel: 92 },
            { pitch: 67, offset: 0.088, dur: 0.97, vel: 88 },
          ]
        : phrase === "riff"
          ? [
              { pitch: 57, offset: 0.0, dur: 0.24, vel: 98 },
              { pitch: 60, offset: 0.22, dur: 0.22, vel: 90 },
              { pitch: 62, offset: 0.44, dur: 0.24, vel: 94 },
              { pitch: 64, offset: 0.66, dur: 0.3, vel: 100 },
              { pitch: 60, offset: 0.94, dur: 0.4, vel: 88 },
            ]
          : phrase === "sustained"
            ? [
                { pitch: 60, offset: 0.0, dur: 1.25, vel: 84 },
                { pitch: 64, offset: 0.01, dur: 1.24, vel: 80 },
                { pitch: 67, offset: 0.02, dur: 1.23, vel: 82 },
                { pitch: 71, offset: 0.03, dur: 1.22, vel: 78 },
              ]
            : [
                { pitch: 60, offset: 0, dur: 0.68, vel: 88 },
                { pitch: 64, offset: 0.16, dur: 0.64, vel: 84 },
                { pitch: 67, offset: 0.32, dur: 0.62, vel: 86 },
                { pitch: 72, offset: 0.48, dur: 0.74, vel: 92 },
              ];

  const totalDurationSec = notes.reduce((acc, n) => Math.max(acc, n.offset + n.dur), 0.5);
  return { notes, isDrum, totalDurationSec };
}

/** Schedule a clean, level-controlled synthetic guitar/keys chord into `target` for effect A/B auditioning. */
function scheduleSyntheticTestChord(
  ctx: BaseAudioContext,
  target: AudioNode,
  startTime: number,
  durationSec: number,
  stopList: (() => void)[],
): void {
  const pitches = [52, 59, 64, 68]; // E3, B3, E4, G#4 warm open voicing
  const perVoiceGain = 0.14;
  for (let i = 0; i < pitches.length; i++) {
    const t0 = startTime + i * 0.012;
    const osc = ctx.createOscillator();
    const filt = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(midiToHz(pitches[i]), t0);

    filt.type = "lowpass";
    filt.frequency.setValueAtTime(2400, t0);
    filt.frequency.exponentialRampToValueAtTime(750, t0 + durationSec);

    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(perVoiceGain, t0 + 0.014);
    env.gain.exponentialRampToValueAtTime(0.0008, t0 + durationSec);

    osc.connect(filt);
    filt.connect(env);
    env.connect(target);

    osc.start(t0);
    osc.stop(t0 + durationSec + 0.03);
    stopList.push(() => {
      try { osc.stop(); } catch {}
      try { osc.disconnect(); } catch {}
      try { filt.disconnect(); } catch {}
      try { env.disconnect(); } catch {}
    });
  }
}

export class DevicePreviewEngine {
  private readonly ctx: AudioContext | OfflineAudioContext;
  private readonly destination: AudioNode;
  private readonly registry: PluginRegistry;
  private readonly isOffline: boolean;
  private readonly callbacks: PreviewCallbacks;

  private previewSink: WebAudioSink | null = null;
  private previewHandles: unknown[] = [];
  private activeStopFns: (() => void)[] = [];
  private activeTimers: ReturnType<typeof setTimeout>[] = [];
  private activeHost: DeviceChainHost | null = null;
  private activeFxChain: PluginChainHandle | null = null;
  private activeNodes: AudioNode[] = [];

  private token = 0;
  private _playingId: string | null = null;
  private _phase: PreviewPhase = "idle";

  constructor(
    ctx: AudioContext | OfflineAudioContext,
    destination: AudioNode = ctx.destination,
    registry: PluginRegistry = defaultPluginRegistry,
    callbacks: PreviewCallbacks = {},
  ) {
    this.ctx = ctx;
    this.destination = destination;
    this.registry = registry;
    this.isOffline = typeof OfflineAudioContext !== "undefined" && ctx instanceof OfflineAudioContext;
    this.callbacks = callbacks;
  }

  get playingId(): string | null {
    return this._playingId;
  }

  get phase(): PreviewPhase {
    return this._phase;
  }

  get isPlaying(): boolean {
    return this._playingId !== null;
  }

  private setState(id: string | null, phase: PreviewPhase): void {
    if (this._playingId === id && this._phase === phase) return;
    this._playingId = id;
    this._phase = phase;
    this.callbacks.onStateChange?.(id, phase);
  }

  private ensurePreviewSink(): WebAudioSink {
    if (!this.previewSink) {
      this.previewSink = new WebAudioSink(this.ctx, 0.72, {
        destination: this.destination,
        includeReturns: false,
        bypassMasterNonlinear: true,
      });
    }
    return this.previewSink;
  }

  /** Immediately cancel any running preview, dispose preview processors, and clear timers. */
  stop(): void {
    this.token++;
    for (const tid of this.activeTimers) clearTimeout(tid);
    this.activeTimers = [];

    for (const h of this.previewHandles) {
      try { this.previewSink?.cancel(h); } catch {}
    }
    this.previewHandles = [];
    this.previewSink?.resetTracks();

    for (const fn of this.activeStopFns) {
      try { fn(); } catch {}
    }
    this.activeStopFns = [];

    if (this.activeHost) {
      try { this.activeHost.dispose(); } catch {}
      this.activeHost = null;
    }
    if (this.activeFxChain) {
      try { this.activeFxChain.disconnect(); } catch {}
      this.activeFxChain = null;
    }
    for (const node of this.activeNodes) {
      try { node.disconnect(); } catch {}
    }
    this.activeNodes = [];

    this.setState(null, "idle");
  }

  dispose(): void {
    this.stop();
    if (this.previewSink) {
      try { this.previewSink.dispose(); } catch {}
      this.previewSink = null;
    }
  }

  private scheduleTimer(ms: number, expectedToken: number, fn: () => void): void {
    if (this.isOffline) return;
    const tid = setTimeout(() => {
      if (this.token !== expectedToken) return;
      fn();
    }, ms);
    this.activeTimers.push(tid);
  }

  /**
   * Preview any unified DeviceBrowserEntry (instrument, audio effect, or preset)
   * on the isolated preview bus. Never interrupts transport or leaks FX to song tracks.
   */
  async previewEntry(
    entry: DeviceBrowserEntry,
    opts: {
      phrase?: AuditionPhrase;
      effectMode?: DeviceEffectPreviewMode;
      effectGainDb?: number;
      fxOverride?: Effects;
      quietAlongsideTransport?: boolean;
    } = {},
  ): Promise<void> {
    this.stop();
    const myToken = this.token;

    if (!this.isOffline && "resume" in this.ctx && this.ctx.state !== "running") {
      await this.ctx.resume();
    }
    if (myToken !== this.token) return;

    const gainScale = opts.quietAlongsideTransport ? 0.65 : 1.0;

    if (entry.kind === "effect" && entry.pluginTypeId) {
      this.previewPluginEffect(entry.id, entry.pluginTypeId, opts.effectMode ?? "dry-wet", opts.effectGainDb ?? -6, gainScale, myToken);
      return;
    }

    if (entry.kind === "preset" && entry.presetKind === "fx-preset" && entry.fx) {
      this.previewFxPreset(entry.id, entry.fx, opts.effectMode ?? "dry-wet", gainScale, myToken);
      return;
    }

    // Instrument or Tone Recipe preset
    const instId = entry.targetInstrumentId && entry.targetInstrumentId !== "audio"
      ? entry.targetInstrumentId
      : entry.kind === "instrument"
        ? entry.id
        : "piano-felt";
    const fx = opts.fxOverride ?? entry.fx;
    this.previewInstrument(entry.id, instId, opts.phrase ?? "arpeggio", fx, gainScale, myToken);
  }

  /** Preview an instrument ID directly (e.g. from Smart Search or A/B compare). */
  async previewInstrumentId(
    instrumentId: string,
    fxOverride?: Effects,
    phrase: AuditionPhrase = "arpeggio",
    quietAlongsideTransport = false,
    inserts?: PluginInstance[],
  ): Promise<void> {
    this.stop();
    const myToken = this.token;
    if (!this.isOffline && "resume" in this.ctx && this.ctx.state !== "running") {
      await this.ctx.resume();
    }
    if (myToken !== this.token) return;
    const resolvedId = instrumentId === "audio" ? "pad-choir" : instrumentId;
    this.previewInstrument(resolvedId, resolvedId, phrase, fxOverride, quietAlongsideTransport ? 0.65 : 1.0, myToken, inserts);
  }

  private previewInstrument(
    playingId: string,
    instrumentId: string,
    phrase: AuditionPhrase,
    fx: Effects | undefined,
    gainScale: number,
    myToken: number,
    inserts?: PluginInstance[],
  ): void {
    const meta = getInstrumentMeta(instrumentId);
    const { notes, isDrum, totalDurationSec } = buildInstrumentPreviewPhrase(meta.id, phrase);
    const s = this.ensurePreviewSink();
    // Reset only the isolated preview sink's channels so changed FX are reflected cleanly.
    s.resetTracks();
    const t0 = this.ctx.currentTime + (this.isOffline ? 0 : 0.02);
    const gainDb = gainScale < 1 ? -8 : -4;
    // Build the same strip and ordered inserts as the applied recipe, on the
    // isolated preview bus. The dry comparison uses the same voice and phrase.
    if (inserts?.length) {
      s.graph.ensureTrackChannel("__device_preview__", { gainDb, pan: 0, fx, plugins: inserts });
    }

    for (const n of notes) {
      const handle = s.schedule(
        {
          kind: "note",
          tick: 0,
          durationTicks: 240,
          pitch: n.pitch,
          velocity: n.vel,
          trackId: "__device_preview__",
          instrument: meta.id,
          drum: isDrum,
          gainDb,
          pan: 0,
          fx,
        },
        t0 + n.offset,
        n.dur,
      );
      this.previewHandles.push(handle);
    }

    this.setState(playingId, "playing");
    this.scheduleTimer(Math.ceil((totalDurationSec + 0.15) * 1000), myToken, () => {
      this.setState(null, "idle");
    });
  }

  private previewPluginEffect(
    playingId: string,
    typeId: string,
    mode: DeviceEffectPreviewMode,
    effectGainDb: number,
    gainScale: number,
    myToken: number,
  ): void {
    const t0 = this.ctx.currentTime + (this.isOffline ? 0 : 0.02);
    const dryIn = this.ctx.createGain();
    const wetIn = this.ctx.createGain();
    const outGain = this.ctx.createGain();
    outGain.gain.setValueAtTime(0.85 * gainScale, t0);

    const inst: PluginInstance = this.registry.createInstance(typeId, {
      params: typeId === "pocket.utility.gain" ? { gainDb: effectGainDb } : undefined,
    });
    const host = new DeviceChainHost(this.ctx, wetIn, outGain, {
      registry: this.registry,
      initial: [inst],
    });

    dryIn.connect(outGain);
    outGain.connect(this.destination);

    this.activeHost = host;
    this.activeNodes.push(dryIn, wetIn, outGain);

    const segDur = 0.62;
    const gap = 0.14;

    if (mode === "dry") {
      scheduleSyntheticTestChord(this.ctx, dryIn, t0, segDur, this.activeStopFns);
      this.setState(playingId, "dry");
      this.scheduleTimer(Math.ceil((segDur + 0.12) * 1000), myToken, () => this.stop());
    } else if (mode === "wet") {
      scheduleSyntheticTestChord(this.ctx, wetIn, t0, segDur, this.activeStopFns);
      this.setState(playingId, "wet");
      this.scheduleTimer(Math.ceil((segDur + 0.12) * 1000), myToken, () => this.stop());
    } else {
      // Dry -> Wet repeatable comparison
      scheduleSyntheticTestChord(this.ctx, dryIn, t0, segDur, this.activeStopFns);
      scheduleSyntheticTestChord(this.ctx, wetIn, t0 + segDur + gap, segDur, this.activeStopFns);
      this.setState(playingId, "dry");
      this.scheduleTimer(Math.ceil((segDur + gap) * 1000), myToken, () => {
        this.setState(playingId, "wet");
      });
      this.scheduleTimer(Math.ceil((segDur * 2 + gap + 0.15) * 1000), myToken, () => {
        this.stop();
      });
    }
  }

  private previewFxPreset(
    playingId: string,
    fx: Effects,
    mode: DeviceEffectPreviewMode,
    gainScale: number,
    myToken: number,
  ): void {
    const t0 = this.ctx.currentTime + (this.isOffline ? 0 : 0.02);
    const dryIn = this.ctx.createGain();
    const wetIn = this.ctx.createGain();
    const outGain = this.ctx.createGain();
    outGain.gain.setValueAtTime(0.8 * gainScale, t0);

    const chain = buildPluginChain(
      this.ctx,
      wetIn,
      outGain,
      fx as Record<string, number | string | boolean | undefined>,
      impulse,
      120,
    );
    dryIn.connect(outGain);
    outGain.connect(this.destination);

    this.activeFxChain = chain;
    this.activeNodes.push(dryIn, wetIn, outGain);

    const segDur = 0.62;
    const gap = 0.14;

    if (mode === "dry") {
      scheduleSyntheticTestChord(this.ctx, dryIn, t0, segDur, this.activeStopFns);
      this.setState(playingId, "dry");
      this.scheduleTimer(Math.ceil((segDur + 0.12) * 1000), myToken, () => this.stop());
    } else if (mode === "wet") {
      scheduleSyntheticTestChord(this.ctx, wetIn, t0, segDur, this.activeStopFns);
      this.setState(playingId, "wet");
      this.scheduleTimer(Math.ceil((segDur + 0.45) * 1000), myToken, () => this.stop());
    } else {
      scheduleSyntheticTestChord(this.ctx, dryIn, t0, segDur, this.activeStopFns);
      scheduleSyntheticTestChord(this.ctx, wetIn, t0 + segDur + gap, segDur, this.activeStopFns);
      this.setState(playingId, "dry");
      this.scheduleTimer(Math.ceil((segDur + gap) * 1000), myToken, () => {
        this.setState(playingId, "wet");
      });
      this.scheduleTimer(Math.ceil((segDur * 2 + gap + 0.5) * 1000), myToken, () => {
        this.stop();
      });
    }
  }
}
