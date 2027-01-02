/**
 * Unified Signal-Path Graph Builder for Pocket Rehearsal (Step 06).
 *
 * Used identically by BOTH live playback (`WebAudioSink`) and offline rendering
 * (`mixdown` / `renderStems`).
 *
 * Signal Flow Diagram:
 *   Voice(s) [velocity & clip fade only]
 *     │
 *     ▼
 *   [Track Input Trim Gain (dB)]
 *     │
 *     ▼
 *   [Insert Chain: HPF -> Parametric EQ -> Drive/Amp/Tape -> Compressor (+GR tap) -> Mod -> Per-track Space -> Limiter]
 *     │ (with click-free wet/dry fxBypass crossfade)
 *     ├──► [Pre-Fader Sends (when send.preFader === true)] ──► Shared Room / Delay Return
 *     ▼
 *   [Channel Fader Gain (dB, automatable)]
 *     │
 *     ▼
 *   [Channel StereoPanner (Equal-Power Pan Law, automatable)]
 *     │
 *     ├──► [Post-Fader Stereo Peak + RMS Meter Tap (L/R)]
 *     ├──► [Post-Fader Sends (automatable)] ──► Shared Room Return / Shared Delay Return
 *     ▼
 *   [Output Destination]: "master" OR "group"
 *     │
 *     ▼ (if "group")
 *   [Group Bus: Insert Chain -> Group Fader -> Group Pan -> Group Meter] ──► Master
 *     │
 *     ▼ (1 shared ConvolverNode for Room, 1 shared tempo-synced Delay for Delay)
 *   [Shared Room Return: HPF/LPF -> ConvolverNode(shared impulse) -> Return Fader -> Pan -> Meter] ──► Master
 *   [Shared Delay Return: HPF/LPF -> Tempo-Synced Delay + Damped FB -> Return Fader -> Pan -> Meter] ──► Master
 *     │
 *     ▼
 *   [Master Bus: Master Gain (0.8 * dB) -> Optional Master Bus Comp/Limiter -> Master L/R Meter] ──► ctx.destination
 */
import type {
  BusConfig,
  Effects,
  Project,
  Track,
  TrackSend,
} from "../storage/project.ts";
import { defaultProjectMixer, parsePluginAutomationParam } from "../storage/project.ts";
import { WamDeviceProcessor } from "./wam/wamAdapter.ts";
import { offlineReverbGroups, type ReverbTarget } from "./offlineReverb.ts";
import { impulse } from "./mix.ts";
import { buildPluginChain, type PluginChainHandle } from "./plugins.ts";
import { getCabinetIrCacheVersion } from "./cabinetIr.ts";
import { computePhaseCorrelation } from "./metering.ts";
import { DeviceChainHost, type PluginInstance, type PluginParamValue } from "./plugin/index.ts";
import {
  buildAutomationKeyframes,
  evaluateAutomationAtTick,
  getTrackAutomationLane,
  scheduleAutomationOnParam,
  syncedDelaySeconds,
} from "./automation.ts";
import { TempoMap } from "./tempo.ts";
import { delayWindow, type SyncedDelay } from "./delaySync.ts";

export const LEGACY_MASTER_HEADROOM = 0.8;

export function dbToLinear(db: number): number {
  if (!Number.isFinite(db) || db <= -60) return 0;
  return Math.pow(10, db / 20);
}

export function linearToDb(lin: number): number {
  if (!Number.isFinite(lin) || lin <= 1e-6) return -120;
  return 20 * Math.log10(lin);
}

/**
 * Documented Equal-Power Pan Law matching Web Audio StereoPannerNode:
 *   L = cos((pan + 1) * π / 4), R = sin((pan + 1) * π / 4)
 * Center (pan = 0) yields -3.01 dB (0.7071) per channel so L^2 + R^2 = 1.
 */
export function equalPowerPanGains(pan: number): { left: number; right: number } {
  const p = Math.max(-1, Math.min(1, Number.isFinite(pan) ? pan : 0));
  const angle = ((p + 1) * Math.PI) / 4;
  return { left: Math.cos(angle), right: Math.sin(angle) };
}

export interface StereoMeterReading {
  peakL: number;
  peakR: number;
  peakDbL: number;
  peakDbR: number;
  rmsL: number;
  rmsR: number;
  rmsDbL: number;
  rmsDbR: number;
  clippedL: boolean;
  clippedR: boolean;
  /** Deepest reported gain reduction across the strip and active inserts. */
  gainReductionDb: number;
  stripGainReductionDb?: number;
  correlation: number;
}

export const SILENT_METER: StereoMeterReading = {
  peakL: 0, peakR: 0, peakDbL: -120, peakDbR: -120,
  rmsL: 0, rmsR: 0, rmsDbL: -120, rmsDbR: -120,
  clippedL: false, clippedR: false, gainReductionDb: 0, correlation: 0,
};

export interface ResolvedAudibility {
  trackAudible: Map<string, boolean>;
  groupAudible: boolean;
  roomAudible: boolean;
  delayAudible: boolean;
  anySolo: boolean;
  returnSoloOnly: boolean;
}

/**
 * Computes deterministic solo/mute/solo-isolate audibility across tracks,
 * the Group Bus, and the Room & Delay Returns.
 */
export function resolveMixAudibility(project: Project): ResolvedAudibility {
  const defaults = defaultProjectMixer();
  const groupCfg = project.mixer?.group ?? defaults.group;
  const roomCfg = project.mixer?.room ?? defaults.room;
  const delayCfg = project.mixer?.delay ?? defaults.delay;

  const anyTrackSolo = project.tracks.some((t) => t.solo);
  const anyBusSolo = Boolean(groupCfg.solo || roomCfg.solo || delayCfg.solo);
  const anySolo = anyTrackSolo || anyBusSolo;
  // A return needs the same source tracks as normal playback, with no dry outputs.
  const returnSoloOnly = anySolo && !anyTrackSolo && !groupCfg.solo;

  const trackAudible = new Map<string, boolean>();
  for (const t of project.tracks) {
    const routedToGroup = t.outputBus === "group";
    if (anySolo && !returnSoloOnly) {
      if (t.solo) {
        trackAudible.set(t.id, true);
      } else if (t.mute || (routedToGroup && groupCfg.mute)) {
        trackAudible.set(t.id, false);
      } else {
        trackAudible.set(t.id, Boolean(t.soloIsolate || (routedToGroup && groupCfg.solo)));
      }
    } else {
      trackAudible.set(t.id, !t.mute && !(routedToGroup && groupCfg.mute));
    }
  }

  // Group bus is audible unless explicitly muted (individual tracks inside it are already gated above).
  const groupAudible = !returnSoloOnly && !groupCfg.mute && (!anySolo || groupCfg.solo || project.tracks.some((t) => t.outputBus === "group" && trackAudible.get(t.id)));
  // Shared returns are solo-safe by default unless explicitly muted (or unless another return is exclusively soloed and no track is soloed).
  const roomAudible = !roomCfg.mute && (!anySolo || roomCfg.solo || anyTrackSolo || groupCfg.solo);
  const delayAudible = !delayCfg.mute && (!anySolo || delayCfg.solo || anyTrackSolo || groupCfg.solo);

  return { trackAudible, groupAudible, roomAudible, delayAudible, anySolo, returnSoloOnly };
}

class StereoMeterTap {
  private splitter: ChannelSplitterNode | null = null;
  private analyserL: AnalyserNode | null = null;
  private analyserR: AnalyserNode | null = null;
  private bufL = new Float32Array(1024);
  private bufR = new Float32Array(1024);
  private isOffline: boolean;

  constructor(ctx: BaseAudioContext, source: AudioNode) {
    this.isOffline = typeof OfflineAudioContext !== "undefined" && ctx instanceof OfflineAudioContext;
    if (this.isOffline || typeof ctx.createChannelSplitter !== "function" || typeof ctx.createAnalyser !== "function") {
      return;
    }
    this.splitter = ctx.createChannelSplitter(2);
    this.analyserL = ctx.createAnalyser();
    this.analyserR = ctx.createAnalyser();
    this.analyserL.fftSize = this.bufL.length;
    this.analyserR.fftSize = this.bufR.length;
    source.connect(this.splitter);
    this.splitter.connect(this.analyserL, 0);
    this.splitter.connect(this.analyserR, 1);
  }

  read(gainReductionDb = 0): StereoMeterReading {
    if (!this.analyserL || !this.analyserR) return { ...SILENT_METER, gainReductionDb };
    this.analyserL.getFloatTimeDomainData(this.bufL);
    this.analyserR.getFloatTimeDomainData(this.bufR);
    let peakL = 0, peakR = 0, sumSqL = 0, sumSqR = 0;
    const n = this.bufL.length;
    for (let i = 0; i < n; i++) {
      const l = this.bufL[i];
      const r = this.bufR[i];
      const al = Math.abs(l);
      const ar = Math.abs(r);
      if (al > peakL) peakL = al;
      if (ar > peakR) peakR = ar;
      sumSqL += l * l;
      sumSqR += r * r;
    }
    const rmsL = Math.sqrt(sumSqL / n);
    const rmsR = Math.sqrt(sumSqR / n);
    return {
      peakL,
      peakR,
      peakDbL: linearToDb(peakL),
      peakDbR: linearToDb(peakR),
      rmsL,
      rmsR,
      rmsDbL: linearToDb(rmsL),
      rmsDbR: linearToDb(rmsR),
      clippedL: peakL >= 0.999,
      clippedR: peakR >= 0.999,
      gainReductionDb,
      correlation: computePhaseCorrelation(this.bufL, this.bufR),
    };
  }

  disconnect(): void {
    try { this.splitter?.disconnect(); } catch {}
    try { this.analyserL?.disconnect(); } catch {}
    try { this.analyserR?.disconnect(); } catch {}
    this.splitter = null;
    this.analyserL = null;
    this.analyserR = null;
  }
}

function setParamSmooth(param: AudioParam, value: number, now: number, isOffline: boolean): void {
  if (!Number.isFinite(value)) return;
  if (isOffline || typeof param.setTargetAtTime !== "function") {
    param.setValueAtTime(value, Math.max(0, now));
  } else {
    try {
      param.cancelScheduledValues(now);
      param.setTargetAtTime(value, now, 0.012);
    } catch {
      param.value = value;
    }
  }
}

function fxTopologySignature(fx: Effects | undefined): string {
  if (!fx) return "empty";
  const irVer = fx.cabModel === "custom-ir" && fx.cabIrAssetId ? getCabinetIrCacheVersion() : 0;
  return JSON.stringify({ ...fx, _irVer: irVer });
}

const sendAutomation = [
  ["sendRoom", "room", "sendRoomPre", "sendRoomPost"],
  ["sendDelay", "delay", "sendDelayPre", "sendDelayPost"],
] as const;

function sendGain(level: number): number {
  return Math.max(0, Math.min(1, level / 100));
}

export class TrackMixChannel {
  readonly trackId: string;
  readonly input: GainNode;
  private stripBpm: number;
  private readonly tunerGate: GainNode;
  readonly inputTrim: GainNode;
  readonly postInsert: GainNode;
  readonly fader: GainNode;
  readonly panner: StereoPannerNode | GainNode;
  readonly postPan: GainNode;
  readonly muteGate: GainNode;

  // Sends (pre- and post-fader taps to shared Room & Delay returns)
  readonly sendRoomPre: GainNode;
  readonly sendRoomPost: GainNode;
  readonly sendDelayPre: GainNode;
  readonly sendDelayPost: GainNode;

  private wetBus: GainNode;
  private dryBypass: GainNode;
  private wetGain: GainNode;
  private chain: PluginChainHandle;
  private readonly deviceChain: DeviceChainHost;
  private readonly scheduledDeviceLanes = new Set<string>();
  private fxSig: string;
  private fxBypassed = false;
  private meter: StereoMeterTap;
  private currentOutput: "master" | "group" = "master";
  private readonly ctx: BaseAudioContext;
  private readonly isOffline: boolean;
  private readonly masterInput: AudioNode;
  private readonly groupInput: AudioNode;
  private readonly irBuffers?: ReadonlyMap<string, AudioBuffer>;
  private readonly ensureRoom?: () => void;
  private disconnected = false;

  constructor(
    ctx: BaseAudioContext,
    trackId: string,
    masterInput: AudioNode,
    groupInput: AudioNode,
    roomInput: AudioNode,
    delayInput: AudioNode,
    initial: {
      gainDb?: number;
      pan?: number;
      inputTrimDb?: number;
      fx?: Effects;
      fxBypass?: boolean;
      plugins?: PluginInstance[];
      outputBus?: string;
      sends?: TrackSend[];
      ensureRoom?: () => void;
      offlineReverb?: ReverbTarget;
      audible?: boolean;
      returnSoloOnly?: boolean;
      bpm?: number;
      irBuffers?: ReadonlyMap<string, AudioBuffer>;
    } = {},
  ) {
    this.ctx = ctx;
    this.trackId = trackId;
    this.masterInput = masterInput;
    this.groupInput = groupInput;
    this.irBuffers = initial.irBuffers;
    this.ensureRoom = initial.ensureRoom;
    this.isOffline = typeof OfflineAudioContext !== "undefined" && ctx instanceof OfflineAudioContext;

    this.input = ctx.createGain();
    this.tunerGate = ctx.createGain();
    this.inputTrim = ctx.createGain();
    this.wetBus = ctx.createGain();
    this.wetGain = ctx.createGain();
    this.dryBypass = ctx.createGain();
    this.postInsert = ctx.createGain();
    this.fader = ctx.createGain();
    this.panner = typeof ctx.createStereoPanner === "function" ? ctx.createStereoPanner() : ctx.createGain();
    this.postPan = ctx.createGain();
    this.muteGate = ctx.createGain();

    this.sendRoomPre = ctx.createGain();
    this.sendRoomPost = ctx.createGain();
    this.sendDelayPre = ctx.createGain();
    this.sendDelayPost = ctx.createGain();

    // Wire fixed structural path:
    // input -> tunerGate -> inputTrim -> [dryBypass | pluginChain -> wetGain] -> postInsert -> fader -> panner -> postPan -> muteGate -> dest
    this.input.connect(this.tunerGate);
    this.tunerGate.connect(this.inputTrim);
    this.inputTrim.connect(this.dryBypass);
    this.dryBypass.connect(this.postInsert);
    this.wetGain.connect(this.postInsert);

    const bpm = initial.bpm ?? 120;
    this.stripBpm = bpm;
    this.fxSig = fxTopologySignature(initial.fx);
    const pool = initial.offlineReverb;
    const strip = pool && "strip" in pool ? pool.strip : undefined;
    const pedal = pool && "pedal" in pool ? pool.pedal : undefined;
    if (strip) {
      // The original stereo reverb also upmixed any mono dry signal before pan.
      this.wetBus.channelCount = 2;
      this.wetBus.channelCountMode = "explicit";
    }
    this.chain = buildPluginChain(ctx, this.inputTrim, this.wetBus, initial.fx ?? {}, impulse, bpm, {
      irBuffers: this.irBuffers,
      offlineReverb: strip && {
        input: strip, gain: dbToLinear(initial.gainDb ?? 0),
      },
    });
    try {
      this.deviceChain = new DeviceChainHost(ctx, this.wetBus, this.wetGain, { bpm, initial: pedal ? undefined : initial.plugins, calibratedDSP: initial.fx?.calibratedDSP });
    } catch (error) {
      this.chain.disconnect();
      throw error;
    }

    this.postInsert.connect(this.fader);
    this.fader.connect(pedal ?? this.panner);
    this.panner.connect(this.postPan);
    this.postPan.connect(this.muteGate);

    // Gate postInsert before both sends so automation cannot override track mute.
    this.postInsert.connect(this.sendRoomPre);
    this.sendRoomPre.connect(roomInput);
    this.postInsert.connect(this.sendDelayPre);
    this.sendDelayPre.connect(delayInput);

    // Tap after pan but before the dry gate so soloed returns still get signal.
    this.postPan.connect(this.sendRoomPost);
    this.sendRoomPost.connect(roomInput);
    this.postPan.connect(this.sendDelayPost);
    this.sendDelayPost.connect(delayInput);

    // Post-fader stereo meter tap
    this.meter = new StereoMeterTap(ctx, this.muteGate);

    // Initial output routing
    this.currentOutput = initial.outputBus === "group" ? "group" : "master";
    this.muteGate.connect(this.currentOutput === "group" ? this.groupInput : this.masterInput);

    // Apply initial parameter values immediately (no ramp at t=0)
    const now = ctx.currentTime;
    this.inputTrim.gain.setValueAtTime(dbToLinear(initial.inputTrimDb ?? 0), now);
    const bypassed = initial.fxBypass === true;
    this.fxBypassed = bypassed;
    this.dryBypass.gain.setValueAtTime(bypassed ? 1 : 0, now);
    this.wetGain.gain.setValueAtTime(bypassed ? 0 : 1, now);
    this.fader.gain.setValueAtTime(dbToLinear(initial.gainDb ?? 0), now);
    if ("pan" in this.panner) {
      this.panner.pan.setValueAtTime(Math.max(-1, Math.min(1, initial.pan ?? 0)), now);
    }
    const audible = initial.audible ?? true;
    this.postInsert.gain.setValueAtTime(audible ? 1 : 0, now);
    this.muteGate.gain.setValueAtTime(initial.returnSoloOnly ? 0 : 1, now);
    this.applySends(initial.sends, audible, now, true);
  }

  private applySends(sends: TrackSend[] | undefined, audible: boolean, now: number, immediate: boolean): void {
    const roomSend = sends?.find((s) => s.target === "room");
    const delaySend = sends?.find((s) => s.target === "delay");
    const rLevel = audible && roomSend ? Math.max(0, Math.min(1, roomSend.level / 100)) : 0;
    const dLevel = audible && delaySend ? Math.max(0, Math.min(1, delaySend.level / 100)) : 0;
    if (rLevel > 0) this.ensureRoom?.();
    const rPre = roomSend?.preFader === true ? rLevel : 0;
    const rPost = roomSend?.preFader === true ? 0 : rLevel;
    const dPre = delaySend?.preFader === true ? dLevel : 0;
    const dPost = delaySend?.preFader === true ? 0 : dLevel;

    if (immediate) {
      this.sendRoomPre.gain.setValueAtTime(rPre, now);
      this.sendRoomPost.gain.setValueAtTime(rPost, now);
      this.sendDelayPre.gain.setValueAtTime(dPre, now);
      this.sendDelayPost.gain.setValueAtTime(dPost, now);
    } else {
      setParamSmooth(this.sendRoomPre.gain, rPre, now, this.isOffline);
      setParamSmooth(this.sendRoomPost.gain, rPost, now, this.isOffline);
      setParamSmooth(this.sendDelayPre.gain, dPre, now, this.isOffline);
      setParamSmooth(this.sendDelayPost.gain, dPost, now, this.isOffline);
    }
  }

  /**
   * Smoothly updates track strip parameters in place without rebuilding the audio graph
   * unless insert FX topology actually changed.
   */
  syncTrack(track: Track, audible: boolean, bpm: number, returnSoloOnly = false): void {
    if (this.disconnected) return;
    const now = this.ctx.currentTime;

    setParamSmooth(this.inputTrim.gain, dbToLinear(track.inputTrimDb ?? 0), now, this.isOffline);
    setParamSmooth(this.fader.gain, dbToLinear(track.gainDb), now, this.isOffline);
    if ("pan" in this.panner) {
      setParamSmooth(this.panner.pan, Math.max(-1, Math.min(1, track.pan)), now, this.isOffline);
    }
    setParamSmooth(this.postInsert.gain, audible ? 1 : 0, now, this.isOffline);
    setParamSmooth(this.muteGate.gain, returnSoloOnly ? 0 : 1, now, this.isOffline);

    // Click-free global FX bypass crossfade
    const bypassed = track.fxBypass === true;
    this.fxBypassed = bypassed;
    setParamSmooth(this.dryBypass.gain, bypassed ? 1 : 0, now, this.isOffline);
    setParamSmooth(this.wetGain.gain, bypassed ? 0 : 1, now, this.isOffline);

    // Sends
    this.applySends(track.sends, audible, now, false);

    // Output destination switch (Master <-> Group)
    const desiredOut: "master" | "group" = track.outputBus === "group" ? "group" : "master";
    if (desiredOut !== this.currentOutput) {
      try { this.muteGate.disconnect(this.currentOutput === "group" ? this.groupInput : this.masterInput); } catch {}
      this.currentOutput = desiredOut;
      this.muteGate.connect(this.currentOutput === "group" ? this.groupInput : this.masterInput);
    }

    // Rebuild insert chain ONLY when FX settings actually changed
    const nextSig = fxTopologySignature(track.fx);
    if (nextSig !== this.fxSig) {
      this.fxSig = nextSig;
      this.chain.disconnect();
      this.chain = buildPluginChain(
        this.ctx,
        this.inputTrim,
        this.wetBus,
        (track.fx ?? {}) as Record<string, number | string | boolean | undefined>,
        impulse,
        bpm,
        { irBuffers: this.irBuffers },
      );
    }
    if (this.stripBpm !== bpm) {
      this.stripBpm = bpm;
      for (const { param, division } of this.chain.syncedDelays) setParamSmooth(param, syncedDelaySeconds(bpm, division), now, this.isOffline);
    }
    // Update extensible insert devices in place (rebuilds only this track on add/remove/reorder)
    this.deviceChain.syncInstances(track.plugins, bpm, track.fx?.calibratedDSP === true);
    // Scheduling writes directly to AudioParams, leaving the stored base value
    // unchanged. When a lane disappears, restore just that control and cancel
    // its pending ramps without disrupting the rest of the device.
    for (const key of this.scheduledDeviceLanes) {
      const parsed = parsePluginAutomationParam(key)!;
      const inst = track.plugins?.find(p => p.instanceId === parsed.instanceId);
      if (inst && !inst.bypass && track.automation?.some(l =>
        l.param === key && l.enabled !== false && l.points.length)) continue;
      this.scheduledDeviceLanes.delete(key);
      if (!inst) continue;
      const proc = this.deviceChain.getProcessors().find(p => p.instanceId === inst.instanceId);
      if (proc instanceof WamDeviceProcessor) proc.clearQueuedEvents();
      const base = inst.params[parsed.paramId] ?? (proc instanceof WamDeviceProcessor
        ? proc.getStatus().entry?.defaultParams[parsed.paramId] : proc?.getState().params[parsed.paramId]);
      if (typeof base === "number") this.deviceChain.setLiveParam(inst.instanceId, parsed.paramId, base, now);
    }
  }

  setLivePluginParam(instanceId: string, paramId: string, value: PluginParamValue, atTime?: number): boolean {
    if (this.disconnected) return false;
    return this.deviceChain.setLiveParam(instanceId, paramId, value, atTime);
  }

  get cabinetIrFallback(): boolean {
    return this.chain.cabinetIrFallback;
  }

  forEachSyncedDelay(visit: (delay: SyncedDelay) => void): void {
    for (const delay of this.chain.syncedDelays) visit(delay);
    for (const proc of this.deviceChain.getProcessors()) {
      const delay = proc.syncedDelay;
      if (delay) visit(delay);
    }
  }

  getPluginChainHost(): DeviceChainHost {
    return this.deviceChain;
  }

  /** Fast live parameter update while dragging a fader/pan/trim/send slider (zero DOM/graph rebuild). */
  setLiveParam(param: "gainDb" | "pan" | "inputTrimDb" | "sendRoom" | "sendDelay", value: number, preFader = false): void {
    if (this.disconnected) return;
    const now = this.ctx.currentTime;
    if (param === "gainDb") setParamSmooth(this.fader.gain, dbToLinear(value), now, this.isOffline);
    else if (param === "inputTrimDb") setParamSmooth(this.inputTrim.gain, dbToLinear(value), now, this.isOffline);
    else if (param === "pan" && "pan" in this.panner) setParamSmooth(this.panner.pan, Math.max(-1, Math.min(1, value)), now, this.isOffline);
    else if (param === "sendRoom") {
      const g = Math.max(0, Math.min(1, value / 100));
      if (g > 0) this.ensureRoom?.();
      setParamSmooth(this.sendRoomPre.gain, preFader ? g : 0, now, this.isOffline);
      setParamSmooth(this.sendRoomPost.gain, preFader ? 0 : g, now, this.isOffline);
    } else if (param === "sendDelay") {
      const g = Math.max(0, Math.min(1, value / 100));
      setParamSmooth(this.sendDelayPre.gain, preFader ? g : 0, now, this.isOffline);
      setParamSmooth(this.sendDelayPost.gain, preFader ? 0 : g, now, this.isOffline);
    }
  }

  scheduleAutomation(
    track: Track,
    tempo: TempoMap,
    windowStartTick: number,
    windowEndTick: number,
    anchorTick: number,
    anchorTime: number,
  ): void {
    if (this.disconnected) return;
    const gainLane = getTrackAutomationLane(track, "gainDb");
    if (gainLane && gainLane.enabled !== false && gainLane.points.length > 0) {
      scheduleAutomationOnParam(
        this.fader.gain, gainLane, track.gainDb, tempo,
        windowStartTick, windowEndTick, anchorTick, anchorTime,
        dbToLinear,
      );
    }
    const panLane = getTrackAutomationLane(track, "pan");
    if (panLane && panLane.enabled !== false && panLane.points.length > 0 && "pan" in this.panner) {
      scheduleAutomationOnParam(
        this.panner.pan, panLane, track.pan, tempo,
        windowStartTick, windowEndTick, anchorTick, anchorTime,
        (v) => Math.max(-1, Math.min(1, v)),
      );
    }
    for (const [param, target, pre, post] of sendAutomation) {
      const lane = getTrackAutomationLane(track, param);
      if (!lane?.points.length || lane.enabled === false) continue;
      const send = track.sends?.find((s) => s.target === target);
      const frames = scheduleAutomationOnParam(
        this[send?.preFader ? pre : post].gain, lane, send?.level ?? 0, tempo,
        windowStartTick, windowEndTick, anchorTick, anchorTime, sendGain,
      );
      if (target === "room" && frames.some(frame => frame.value > 0)) this.ensureRoom?.();
    }
    if (track.automation?.length && track.plugins?.length) {
      const t0 = Math.max(
        0,
        anchorTime + (tempo.tickToSeconds(windowStartTick) - tempo.tickToSeconds(anchorTick)),
      );
      for (const lane of track.automation) {
        if (lane.enabled === false || !lane.points.length) continue;
        const parsed = parsePluginAutomationParam(lane.param);
        if (!parsed) continue;
        const inst = track.plugins.find((pl) => pl.instanceId === parsed.instanceId);
        if (!inst || inst.bypass) continue;
        const rawFallback = inst.params[parsed.paramId];
        const fallback = typeof rawFallback === "number" && Number.isFinite(rawFallback) ? rawFallback : 0;
        const keyframes = buildAutomationKeyframes(
          lane,
          fallback,
          tempo,
          windowStartTick,
          windowEndTick,
          anchorTick,
          anchorTime,
        );
        if (this.deviceChain.scheduleAutomation(
          parsed.instanceId, parsed.paramId,
          keyframes.map((kf) => ({ time: kf.time, value: kf.value, ramp: kf.mode === "linear" })), t0,
        )) this.scheduledDeviceLanes.add(lane.param);
      }
    }
  }

  /** Keep the pre-strip tuner listening without touching trim automation or rewiring audio. */
  setTunerMuted(muted: boolean): void {
    if (this.disconnected) return;
    // This dedicated parameter has no scheduled automation to cancel.
    this.tunerGate.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.008);
  }

  readMeter(): StereoMeterReading {
    if (this.disconnected) return SILENT_METER;
    if (this.fxBypassed) return this.meter.read(0);
    const stripGr = this.chain.getGainReductionDb?.() ?? 0;
    const deviceGr = this.deviceChain.getGainReductionDb();
    const reading = this.meter.read(Math.min(0, stripGr, deviceGr));
    reading.stripGainReductionDb = stripGr;
    return reading;
  }

  isAmpClipping(): boolean {
    if (this.disconnected) return false;
    return this.chain.isAmpClipping?.() ?? false;
  }

  peak(): number {
    const m = this.readMeter();
    return Math.max(m.peakL, m.peakR);
  }

  disconnect(): void {
    if (this.disconnected) return;
    this.disconnected = true;
    this.deviceChain.dispose();
    this.chain.disconnect();
    this.meter.disconnect();
    for (const n of [
      this.input, this.tunerGate, this.inputTrim, this.wetBus, this.wetGain, this.dryBypass,
      this.postInsert, this.fader, this.panner, this.postPan, this.muteGate,
      this.sendRoomPre, this.sendRoomPost, this.sendDelayPre, this.sendDelayPost,
    ]) {
      try { n.disconnect(); } catch {}
    }
  }
}

export interface MixGraphOptions {
  /** When true, bypasses the nonlinear master bus compressor/limiter (used for dry linear stem verification). */
  bypassMasterNonlinear?: boolean;
  /** When false, mutes shared Room and Delay returns (used for dry isolated stems). */
  includeReturns?: boolean;
  /** Initial BPM for tempo-synced shared delay return. */
  bpm?: number;
  /** Optional custom output AudioNode (defaults to ctx.destination). Used for isolated preview routing. */
  destination?: AudioNode;
  /** Optional decoded custom cabinet IR buffers keyed by asset ID. */
  irBuffers?: ReadonlyMap<string, AudioBuffer>;
}

export class MixGraph {
  readonly ctx: BaseAudioContext;
  readonly isOffline: boolean;
  private irBuffers?: ReadonlyMap<string, AudioBuffer>;

  // Bus inputs
  readonly groupInput: GainNode;
  private readonly roomSendInput: GainNode;
  readonly delayInput: GainNode;
  readonly masterInput: GainNode;

  // Bus strips
  private groupFader: GainNode;
  private groupPanner: StereoPannerNode | GainNode;
  private groupMuteGate: GainNode;
  private groupChain: PluginChainHandle | null = null;
  private groupPostInsert: GainNode;
  private groupFxSig = "empty";
  private groupMeter: StereoMeterTap;

  // Shared Room Return (at most one convolver per graph)
  private roomHpf: BiquadFilterNode;
  private roomLpf: BiquadFilterNode;
  private roomConvolver?: ConvolverNode;
  private roomFader: GainNode;
  private roomPanner: StereoPannerNode | GainNode;
  private roomMuteGate: GainNode;
  private roomMeter: StereoMeterTap;

  // Shared Delay Return (1 tempo-synced DelayNode per context)
  private delayHpf: BiquadFilterNode;
  private delayLpf: BiquadFilterNode;
  private sharedDivision?: SyncedDelay["division"];
  private delayNode: DelayNode;
  private delayFeedback: GainNode;
  private delayFader: GainNode;
  private delayPanner: StereoPannerNode | GainNode;
  private delayMuteGate: GainNode;
  private delayMeter: StereoMeterTap;

  // Master bus
  readonly masterGain: GainNode;
  private masterComp: DynamicsCompressorNode | null = null;
  private masterGuard: WaveShaperNode | null = null;
  private masterLimiterDry: GainNode;
  private masterLimiterWet: GainNode;
  private masterLimiterOn = true;
  private masterOut: GainNode;
  private masterMeter: StereoMeterTap;

  private readonly pooledPedals: DeviceChainHost[] = [];
  private readonly pooledNodes: AudioNode[] = [];
  private readonly channels = new Map<string, TrackMixChannel>();
  private readonly includeReturns: boolean;
  private readonly bypassMasterNonlinear: boolean;
  private currentBpm: number;
  private disposed = false;

  constructor(ctx: BaseAudioContext, options: MixGraphOptions = {}) {
    this.ctx = ctx;
    this.irBuffers = options.irBuffers;
    this.isOffline = typeof OfflineAudioContext !== "undefined" && ctx instanceof OfflineAudioContext;
    this.includeReturns = options.includeReturns ?? true;
    this.bypassMasterNonlinear = options.bypassMasterNonlinear ?? false;
    this.currentBpm = options.bpm ?? 120;

    const defaults = defaultProjectMixer();
    const now = ctx.currentTime;

    // --- Master Bus ---
    this.masterInput = ctx.createGain();
    this.masterGain = ctx.createGain();
    this.masterGain.gain.setValueAtTime(LEGACY_MASTER_HEADROOM, now);
    this.masterLimiterDry = ctx.createGain();
    this.masterLimiterWet = ctx.createGain();
    this.masterOut = ctx.createGain();

    this.masterInput.connect(this.masterGain);
    this.masterGain.connect(this.masterLimiterDry);
    this.masterLimiterDry.connect(this.masterOut);

    if (!this.bypassMasterNonlinear && typeof ctx.createDynamicsCompressor === "function") {
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -3;
      comp.knee.value = 6;
      comp.ratio.value = 8;
      comp.attack.value = 0.002;
      comp.release.value = 0.15;
      this.masterComp = comp;
      this.masterGain.connect(comp);
      // A finite attack leaves transients above full scale. Guard the wet
      // branch only. Bypass and linear stem summing must remain unrestricted.
      const guard = this.masterGuard = ctx.createWaveShaper();
      guard.curve = new Float32Array([-1, 0, 1]);
      guard.oversample = "none";
      comp.connect(guard);
      guard.connect(this.masterLimiterWet);
      this.masterLimiterWet.connect(this.masterOut);
      this.masterLimiterDry.gain.setValueAtTime(0, now);
      this.masterLimiterWet.gain.setValueAtTime(1, now);
    } else {
      this.masterLimiterDry.gain.setValueAtTime(1, now);
      this.masterLimiterWet.gain.setValueAtTime(0, now);
    }
    this.masterMeter = new StereoMeterTap(ctx, this.masterOut);
    this.masterOut.connect(options.destination ?? ctx.destination);

    // --- Group Bus ---
    this.groupInput = ctx.createGain();
    this.groupPostInsert = ctx.createGain();
    this.groupInput.connect(this.groupPostInsert);
    this.groupFader = ctx.createGain();
    this.groupPanner = typeof ctx.createStereoPanner === "function" ? ctx.createStereoPanner() : ctx.createGain();
    this.groupMuteGate = ctx.createGain();
    this.groupPostInsert.connect(this.groupFader);
    this.groupFader.connect(this.groupPanner);
    this.groupPanner.connect(this.groupMuteGate);
    this.groupMuteGate.connect(this.masterInput);
    this.groupMeter = new StereoMeterTap(ctx, this.groupMuteGate);

    // --- Shared Room Return (1 ConvolverNode per MixGraph) ---
    this.roomSendInput = ctx.createGain();
    this.roomHpf = ctx.createBiquadFilter();
    this.roomHpf.type = "highpass";
    this.roomHpf.frequency.value = 120;
    this.roomLpf = ctx.createBiquadFilter();
    this.roomLpf.type = "lowpass";
    this.roomLpf.frequency.value = 9500;
    this.roomFader = ctx.createGain();
    this.roomFader.gain.setValueAtTime(dbToLinear(defaults.room.gainDb), now);
    this.roomPanner = typeof ctx.createStereoPanner === "function" ? ctx.createStereoPanner() : ctx.createGain();
    this.roomMuteGate = ctx.createGain();
    this.roomMuteGate.gain.setValueAtTime(this.includeReturns ? 1 : 0, now);

    this.roomSendInput.connect(this.roomHpf);
    this.roomHpf.connect(this.roomLpf);
    this.roomFader.connect(this.roomPanner);
    this.roomPanner.connect(this.roomMuteGate);
    this.roomMuteGate.connect(this.masterInput);
    this.roomMeter = new StereoMeterTap(ctx, this.roomMuteGate);

    // --- Shared Delay Return (1 Tempo-Synced DelayNode per MixGraph) ---
    this.delayInput = ctx.createGain();
    this.delayHpf = ctx.createBiquadFilter();
    this.delayHpf.type = "highpass";
    this.delayHpf.frequency.value = 180;
    this.delayLpf = ctx.createBiquadFilter();
    this.delayLpf.type = "lowpass";
    this.delayLpf.frequency.value = 5500;
    this.delayNode = ctx.createDelay(2.0);
    this.delayNode.delayTime.value = syncedDelaySeconds(this.currentBpm, "1/8");
    this.delayFeedback = ctx.createGain();
    this.delayFeedback.gain.value = 0.35;
    this.delayFader = ctx.createGain();
    this.delayFader.gain.setValueAtTime(dbToLinear(defaults.delay.gainDb), now);
    this.delayPanner = typeof ctx.createStereoPanner === "function" ? ctx.createStereoPanner() : ctx.createGain();
    this.delayMuteGate = ctx.createGain();
    this.delayMuteGate.gain.setValueAtTime(this.includeReturns ? 1 : 0, now);

    this.delayInput.connect(this.delayHpf);
    this.delayHpf.connect(this.delayNode);
    this.delayNode.connect(this.delayLpf);
    this.delayLpf.connect(this.delayFeedback);
    this.delayFeedback.connect(this.delayNode);
    this.delayLpf.connect(this.delayFader);
    this.delayFader.connect(this.delayPanner);
    this.delayPanner.connect(this.delayMuteGate);
    this.delayMuteGate.connect(this.masterInput);
    this.delayMeter = new StereoMeterTap(ctx, this.delayMuteGate);
  }

  // A muted return can still receive sound. Keep the wet path connected from
  // the first send until disposal so raising the fader reveals the existing tail.
  private readonly ensureRoom = (): void => {
    if (!this.includeReturns || this.roomConvolver || this.disposed) return;
    const convolver = this.ctx.createConvolver();
    convolver.buffer = impulse(this.ctx);
    this.roomLpf.connect(convolver);
    convolver.connect(this.roomFader);
    this.roomConvolver = convolver;
  };

  /** Direct bus clients can connect without going through a track send. */
  get roomInput(): GainNode {
    this.ensureRoom();
    return this.roomSendInput;
  }

  get activeChannelCount(): number {
    return this.channels.size;
  }

  get groupCabinetIrFallback(): boolean {
    return this.groupChain?.cabinetIrFallback ?? false;
  }

  /** Gets or creates a track channel (for standalone event scheduling or full project sync). */
  ensureTrackChannel(
    trackId: string,
    fallback: { gainDb?: number; pan?: number; fx?: Effects; plugins?: PluginInstance[]; fxBypass?: boolean } = {},
  ): TrackMixChannel {
    let ch = this.channels.get(trackId);
    if (!ch) {
      ch = new TrackMixChannel(
        this.ctx,
        trackId,
        this.masterInput,
        this.groupInput,
        this.roomSendInput,
        this.delayInput,
        {
          ensureRoom: this.ensureRoom,
          gainDb: fallback.gainDb ?? 0,
          pan: fallback.pan ?? 0,
          fx: fallback.fx,
          plugins: fallback.plugins,
          fxBypass: fallback.fxBypass,
          irBuffers: this.irBuffers,
          bpm: this.currentBpm,
        },
      );
      this.channels.set(trackId, ch);
    }
    return ch;
  }

  // Only a one-shot WAV render has immutable routing for the graph lifetime.
  private poolOfflineReverbs(project: Project, aud: ResolvedAudibility) {
    const inputs = new Map<string, ReverbTarget>();
    for (const group of offlineReverbGroups(project, aud)) {
      const first = group[0];
      const pan = this.ctx.createStereoPanner();
      pan.pan.value = first.pan;
      pan.connect(first.outputBus === "group" ? this.groupInput : this.masterInput);
      this.pooledNodes.push(pan);
      let target: ReverbTarget;
      if (first.plugins?.length) {
        const pedal = this.ctx.createGain();
        pedal.channelCount = 2;
        pedal.channelCountMode = "explicit";
        this.pooledNodes.push(pedal);
        this.pooledPedals.push(new DeviceChainHost(this.ctx, pedal, pan, {
          initial: first.plugins, bpm: this.currentBpm, calibratedDSP: first.fx?.calibratedDSP,
        }));
        target = { pedal };
      } else {
        const strip = this.ctx.createConvolver();
        strip.buffer = impulse(this.ctx);
        strip.channelCount = 2;
        strip.channelCountMode = "explicit";
        strip.connect(pan);
        this.pooledNodes.push(strip);
        target = { strip };
      }
      for (const track of group) inputs.set(track.id, target);
    }
    return inputs;
  }

  /** Synchronizes all tracks, Group Bus, Shared Returns, and Master Bus smoothly in place. */
  syncProject(project: Project, bpmOverride?: number, staticBounce = false): void {
    if (this.disposed) return;
    const bpm = bpmOverride ?? project.tempoMap[0]?.bpm ?? 120;
    const tempoChanged = bpm !== this.currentBpm;
    this.currentBpm = bpm;
    const now = this.ctx.currentTime;
    const defaults = defaultProjectMixer();
    const aud = resolveMixAudibility(project);

    if (this.pooledNodes.length) throw new Error("Cannot reconfigure a fixed offline mix.");
    const pooled = staticBounce && this.isOffline && this.channels.size === 0 && typeof this.ctx.createStereoPanner === "function"
      ? this.poolOfflineReverbs(project, aud) : undefined;

    // Sync Group Bus
    const grp: BusConfig = project.mixer?.group ?? defaults.group;
    setParamSmooth(this.groupFader.gain, dbToLinear(grp.gainDb), now, this.isOffline);
    if ("pan" in this.groupPanner) setParamSmooth(this.groupPanner.pan, Math.max(-1, Math.min(1, grp.pan)), now, this.isOffline);
    setParamSmooth(this.groupMuteGate.gain, aud.groupAudible ? 1 : 0, now, this.isOffline);
    const grpSig = fxTopologySignature(grp.fx);
    if (grpSig !== this.groupFxSig) {
      this.groupFxSig = grpSig;
      this.groupChain?.disconnect();
      this.groupChain = null;
      try { this.groupInput.disconnect(); } catch {}
      if (grp.fx && Object.keys(grp.fx).length > 0) {
        this.groupChain = buildPluginChain(this.ctx, this.groupInput, this.groupPostInsert, grp.fx as Record<string, number | string | boolean | undefined>, impulse, bpm, { irBuffers: this.irBuffers });
      } else {
        this.groupInput.connect(this.groupPostInsert);
      }
    }

    if (tempoChanged) {
      for (const { param, division } of this.groupChain?.syncedDelays ?? []) {
        setParamSmooth(param, syncedDelaySeconds(bpm, division), now, this.isOffline);
      }
    }

    // Sync Shared Room Return
    const room: BusConfig = project.mixer?.room ?? defaults.room;
    setParamSmooth(this.roomFader.gain, dbToLinear(room.gainDb), now, this.isOffline);
    if ("pan" in this.roomPanner) setParamSmooth(this.roomPanner.pan, Math.max(-1, Math.min(1, room.pan)), now, this.isOffline);
    setParamSmooth(this.roomMuteGate.gain, this.includeReturns && aud.roomAudible ? 1 : 0, now, this.isOffline);
    if (room.fx?.hpf !== undefined) setParamSmooth(this.roomHpf.frequency, Math.max(20, Math.min(400, room.fx.hpf)), now, this.isOffline);
    if (room.fx?.lpf !== undefined) setParamSmooth(this.roomLpf.frequency, Math.max(1200, Math.min(20000, room.fx.lpf)), now, this.isOffline);

    // Sync Shared Delay Return
    const dly: BusConfig = project.mixer?.delay ?? defaults.delay;
    setParamSmooth(this.delayFader.gain, dbToLinear(dly.gainDb), now, this.isOffline);
    if ("pan" in this.delayPanner) setParamSmooth(this.delayPanner.pan, Math.max(-1, Math.min(1, dly.pan)), now, this.isOffline);
    setParamSmooth(this.delayMuteGate.gain, this.includeReturns && aud.delayAudible ? 1 : 0, now, this.isOffline);
    const previousDivision = this.sharedDivision;
    this.sharedDivision = dly.fx?.delaySync === false ? undefined : dly.fx?.delayDivision ?? "1/8";
    if (!this.sharedDivision || tempoChanged || previousDivision !== this.sharedDivision) {
      const dlyTime = this.sharedDivision
        ? syncedDelaySeconds(bpm, this.sharedDivision)
        : Math.max(0.05, Math.min(0.8, dly.fx?.delayTime ?? 0.32));
      setParamSmooth(this.delayNode.delayTime, dlyTime, now, this.isOffline);
    }
    const fb = typeof dly.fx?.delayFeedback === "number" ? Math.max(0, Math.min(0.75, dly.fx.delayFeedback)) : 0.35;
    setParamSmooth(this.delayFeedback.gain, fb, now, this.isOffline);

    // Sync Master Bus
    const masterCfg = project.mixer?.master ?? defaults.master;
    const masterLin = LEGACY_MASTER_HEADROOM * dbToLinear(masterCfg.gainDb ?? 0);
    setParamSmooth(this.masterGain.gain, masterLin, now, this.isOffline);
    if (!this.bypassMasterNonlinear && this.masterComp) {
      const limOn = masterCfg.limiter !== false;
      this.masterLimiterOn = limOn;
      setParamSmooth(this.masterLimiterWet.gain, limOn ? 1 : 0, now, this.isOffline);
      setParamSmooth(this.masterLimiterDry.gain, limOn ? 0 : 1, now, this.isOffline);
    }

    // Sync Tracks (keep existing channels alive for smooth updates; retire removed tracks)
    const activeIds = new Set<string>();
    for (const track of project.tracks) {
      activeIds.add(track.id);
      const audible = aud.trackAudible.get(track.id) ?? !track.mute;
      let ch = this.channels.get(track.id);
      if (!ch) {
        ch = new TrackMixChannel(
          this.ctx,
          track.id,
          this.masterInput,
          this.groupInput,
          this.roomSendInput,
          this.delayInput,
          {
            ensureRoom: this.ensureRoom,
            offlineReverb: pooled?.get(track.id),
            gainDb: track.gainDb,
            pan: track.pan,
            inputTrimDb: track.inputTrimDb,
            fx: track.fx,
            fxBypass: track.fxBypass,
            plugins: track.plugins,
            outputBus: track.outputBus,
            sends: track.sends,
            audible,
            returnSoloOnly: aud.returnSoloOnly,
            irBuffers: this.irBuffers,
            bpm,
          },
        );
        this.channels.set(track.id, ch);
      } else {
        ch.syncTrack(track, audible, bpm, aud.returnSoloOnly);
      }
    }
    for (const [id, ch] of this.channels) {
      if (!activeIds.has(id)) {
        ch.disconnect();
        this.channels.delete(id);
      }
    }
  }

  /** Fast live slider update for a track or bus without graph rebuild. */
  setLiveTrackParam(trackId: string, param: "gainDb" | "pan" | "inputTrimDb" | "sendRoom" | "sendDelay", value: number, preFader = false): void {
    this.channels.get(trackId)?.setLiveParam(param, value, preFader);
  }

  /** Fast live in-place update for a single insert device parameter without rebuilding any channel. */
  setLivePluginParam(trackId: string, instanceId: string, paramId: string, value: PluginParamValue): boolean {
    return this.channels.get(trackId)?.setLivePluginParam(instanceId, paramId, value) ?? false;
  }

  getTrackPluginChainHost(trackId: string): DeviceChainHost | undefined {
    return this.channels.get(trackId)?.getPluginChainHost();
  }

  async prepareAsyncDevices(signal?: AbortSignal, tracks?: ReadonlySet<string>): Promise<void> {
    const tasks: Promise<void>[] = [];
    for (const [id, ch] of this.channels) {
      if (tracks && !tracks.has(id)) continue;
      tasks.push(ch.getPluginChainHost().prepareAsyncDevices(signal));
    }
    if (tasks.length > 0) await Promise.all(tasks);
  }

  setLiveBusParam(busId: "group" | "room" | "delay" | "master", param: "gainDb" | "pan", value: number): void {
    if (this.disposed) return;
    const now = this.ctx.currentTime;
    if (busId === "master" && param === "gainDb") {
      setParamSmooth(this.masterGain.gain, LEGACY_MASTER_HEADROOM * dbToLinear(value), now, this.isOffline);
    } else if (busId === "group") {
      if (param === "gainDb") setParamSmooth(this.groupFader.gain, dbToLinear(value), now, this.isOffline);
      else if ("pan" in this.groupPanner) setParamSmooth(this.groupPanner.pan, Math.max(-1, Math.min(1, value)), now, this.isOffline);
    } else if (busId === "room") {
      if (param === "gainDb") setParamSmooth(this.roomFader.gain, dbToLinear(value), now, this.isOffline);
      else if ("pan" in this.roomPanner) setParamSmooth(this.roomPanner.pan, Math.max(-1, Math.min(1, value)), now, this.isOffline);
    } else if (busId === "delay") {
      if (param === "gainDb") setParamSmooth(this.delayFader.gain, dbToLinear(value), now, this.isOffline);
      else if ("pan" in this.delayPanner) setParamSmooth(this.delayPanner.pan, Math.max(-1, Math.min(1, value)), now, this.isOffline);
    }
  }

  private forEachSyncedDelay(visit: (delay: SyncedDelay) => void): void {
    if (this.sharedDivision) visit({ param: this.delayNode.delayTime, division: this.sharedDivision });
    for (const delay of this.groupChain?.syncedDelays ?? []) visit(delay);
    for (const ch of this.channels.values()) ch.forEachSyncedDelay(visit);
  }

  /** Schedules AudioParam automation for every track over [windowStartTick, windowEndTick]. */
  scheduleAutomationWindow(
    project: Project,
    tempo: TempoMap,
    windowStartTick: number,
    windowEndTick: number,
    anchorTick: number,
    anchorTime: number,
  ): void {
    if (this.disposed) return;
    // A playing seek retires all channels before scheduling its first window.
    // Recreate complete strips before automation or events request fallback strips.
    if (project.tracks.some((track) => !this.channels.has(track.id))) this.syncProject(project, tempo.bpmAt(windowStartTick));
    this.forEachSyncedDelay(delayWindow(tempo, windowStartTick, windowEndTick, anchorTick, anchorTime));
    for (const track of project.tracks) {
      if (!track.automation?.length) continue;
      const ch = this.channels.get(track.id);
      if (!ch) continue;
      ch.scheduleAutomation(track, tempo, windowStartTick, windowEndTick, anchorTick, anchorTime);
    }
  }

  /** Applies static automation values at a given tick (used when seeking while paused or starting). */
  applyAutomationAtTick(project: Project, tick: number): void {
    if (this.disposed) return;
    const now = this.ctx.currentTime;
    const tempo = new TempoMap(project.tempoMap);
    this.forEachSyncedDelay(delayWindow(tempo, tick, tick, tick, now));
    for (const track of project.tracks) {
      if (!track.automation?.length) continue;
      const ch = this.channels.get(track.id);
      if (!ch) continue;
      const gLane = getTrackAutomationLane(track, "gainDb");
      if (gLane && gLane.enabled !== false && gLane.points.length) {
        const v = evaluateAutomationAtTick(gLane, tick, track.gainDb);
        ch.fader.gain.setValueAtTime(dbToLinear(v), now);
      }
      const pLane = getTrackAutomationLane(track, "pan");
      if (pLane && pLane.enabled !== false && pLane.points.length && "pan" in ch.panner) {
        const v = evaluateAutomationAtTick(pLane, tick, track.pan);
        ch.panner.pan.setValueAtTime(Math.max(-1, Math.min(1, v)), now);
      }
      for (const [param, target, pre, post] of sendAutomation) {
        const lane = getTrackAutomationLane(track, param);
        if (!lane?.points.length || lane.enabled === false) continue;
        const send = track.sends?.find((s) => s.target === target);
        const value = evaluateAutomationAtTick(lane, tick, send?.level ?? 0);
        if (target === "room" && value > 0) this.ensureRoom();
        ch[send?.preFader ? pre : post].gain.setValueAtTime(sendGain(value), now);
      }
      if (track.plugins?.length) {
        for (const lane of track.automation) {
          if (lane.enabled === false || !lane.points.length) continue;
          const parsed = parsePluginAutomationParam(lane.param);
          if (!parsed) continue;
          const inst = track.plugins.find((pl) => pl.instanceId === parsed.instanceId);
          if (!inst || inst.bypass) continue;
          const rawFallback = inst.params[parsed.paramId];
          const fallback = typeof rawFallback === "number" && Number.isFinite(rawFallback) ? rawFallback : 0;
          const v = evaluateAutomationAtTick(lane, tick, fallback);
          ch.setLivePluginParam(parsed.instanceId, parsed.paramId, v, now);
        }
      }
    }
  }

  /** Post-fader stereo tap for the visible rack. Never create a missing channel. */
  trackMeterSource(trackId: string, point: "input" | "output" = "output"): AudioNode | undefined {
    const channel = this.channels.get(trackId);
    return point === "input" ? channel?.inputTrim : channel?.muteGate;
  }

  readTrackMeter(trackId: string): StereoMeterReading {
    return this.channels.get(trackId)?.readMeter() ?? SILENT_METER;
  }

  readBusMeter(busId: "group" | "room" | "delay" | "master"): StereoMeterReading {
    if (this.disposed) return SILENT_METER;
    if (busId === "group") return this.groupMeter.read(this.groupChain?.getGainReductionDb?.() ?? 0);
    if (busId === "room") return this.roomMeter.read(0);
    if (busId === "delay") return this.delayMeter.read(0);
    const masterGr = this.masterLimiterOn && this.masterComp && typeof this.masterComp.reduction === "number" && Number.isFinite(this.masterComp.reduction)
      ? Math.min(0, this.masterComp.reduction) : 0;
    return this.masterMeter.read(masterGr);
  }

  /** Keep prepared worklets and their input connections alive across transport resets. */
  resetTrackChannels(delayDisconnectMs = 0, instrumentTracks?: ReadonlySet<string>): void {
    this.forEachSyncedDelay(({ param }) => param.cancelScheduledValues(this.ctx.currentTime));
    const retired: TrackMixChannel[] = [];
    for (const [id, channel] of this.channels) {
      const chain = channel.getPluginChainHost();
      if (instrumentTracks?.has(id) || chain.getProcessors().some(p => p instanceof WamDeviceProcessor)) {
        chain.cancelScheduled(this.ctx.currentTime);
      } else {
        retired.push(channel);
        this.channels.delete(id);
      }
    }
    if (!retired.length) return;
    if (this.isOffline || delayDisconnectMs <= 0 || typeof setTimeout === "undefined") {
      for (const ch of retired) ch.disconnect();
    } else {
      setTimeout(() => {
        for (const ch of retired) ch.disconnect();
      }, delayDisconnectMs);
    }
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    for (const ch of this.channels.values()) ch.disconnect();
    this.channels.clear();
    for (const host of this.pooledPedals) host.dispose();
    this.pooledPedals.length = 0;
    for (const node of this.pooledNodes) node.disconnect();
    this.pooledNodes.length = 0;
    this.groupChain?.disconnect();
    this.groupMeter.disconnect();
    this.roomMeter.disconnect();
    this.delayMeter.disconnect();
    this.masterMeter.disconnect();
    for (const n of [
      this.groupInput, this.groupPostInsert, this.groupFader, this.groupPanner, this.groupMuteGate,
      this.roomSendInput, this.roomHpf, this.roomLpf, this.roomConvolver, this.roomFader, this.roomPanner, this.roomMuteGate,
      this.delayInput, this.delayHpf, this.delayLpf, this.delayNode, this.delayFeedback, this.delayFader, this.delayPanner, this.delayMuteGate,
      this.masterInput, this.masterGain, this.masterComp, this.masterGuard, this.masterLimiterDry, this.masterLimiterWet, this.masterOut,
    ]) {
      try { n?.disconnect(); } catch {}
    }
  }
}
