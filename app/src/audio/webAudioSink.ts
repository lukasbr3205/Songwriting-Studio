import { cloneSynthPatch, renderSynthVoice, type SynthPatch } from "./synthEngine.ts";
import {
  cloneSamplerPatch,
  getOrCreateDemoAudioBuffer,
  isDemoSampleAssetId,
  renderSamplerVoice,
  selectSamplerZone,
  type SamplerPatch,
} from "./samplerEngine.ts";
// Browser sound output for the transport: small built-in synths and drum sounds, no samples or paid services.
import type { Sink, TransportEvent } from "./transport.ts";

import { pluckSource } from "./pluck.ts";
import { renderEpianoVoice, renderAnalogSynthVoice, renderClapHit } from "./synthVoices.ts";
import { isGuitarVoice, renderGuitarVoice } from "./guitarVoices.ts";
import { renderBankVoice } from "./instrumentBank.ts";
import type { Effects, Project } from "../storage/project.ts";
import type { TempoMap } from "./tempo.ts";
import { MixGraph, resolveMixAudibility, type MixGraphOptions, type StereoMeterReading } from "./mixGraph.ts";
import { createSeededRandom } from "./seededNoise.ts";
import { WamMidi } from "./wam/wamMidi.ts";
import { resolveAllowlistedWam, isWamTypeId } from "./wam/wamAllowlist.ts";
import { createWamDeviceProcessor, WamDeviceProcessor } from "./wam/wamAdapter.ts";
import { isOfflineAudioContext, type PluginInstance } from "./plugin/types.ts";
export const samples = new Map<string, AudioBuffer>();
type AudioEv = Extract<TransportEvent, { kind: "audio" }>;
type NoteEv = Extract<TransportEvent, { kind: "note" }>;
interface Voice { stop(at?: number): void; release?(at: number): void; gateEnd?: number; end: number }
const midiToHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

export class WebAudioSink implements Sink {
  readonly ctx: AudioContext | OfflineAudioContext;
  readonly graph: MixGraph;
  private master: GainNode;
  private voices = new Set<Voice>();
  private liveVoices = new Map<number, Voice>();
  private liveOrder: number[] = [];
  private heldPitches = new Set<number>();
  private sustainedPitches = new Set<number>();
  private lastTrackPitch = new Map<string, number>();
  private synthTrackVoices = new Map<string, Voice[]>();
  private samplerTrackVoices = new Map<string, Voice[]>();
  private samplerChokeVoices = new Map<string, Voice[]>();
  private samplerRrState = new Map<string, number>();
  private wamInstruments = new Map<string, {
    sig: string;
    proc: WamDeviceProcessor | null;
    midi?: WamMidi;
    silence?: ConstantSourceNode;
  }>();
  private project?: Project;
  private disposed = false;
  private sustainDown = false;
  private openHatVoices = new Map<string, Voice>();
  private scheduledPitchVoices = new Map<string, Voice>();
  private scheduledGuitarVoices = new Map<string, Voice[]>();
  private noise?: AudioBuffer;
  private static readonly MAX_LIVE_VOICES = 36;

  constructor(ctx: AudioContext | OfflineAudioContext, masterGain = 0.8, options: MixGraphOptions = {}) {
    this.ctx = ctx;
    this.graph = new MixGraph(ctx, options);
    this.master = this.graph.masterInput;
    if (masterGain !== 0.8) {
      this.graph.masterGain.gain.setValueAtTime(masterGain, ctx.currentTime);
    }
  }

  now(): number { return this.ctx.currentTime; }
  get sampleRate(): number { return this.ctx.sampleRate; }
  get contextState(): string { return this.ctx.state; }
  get activeVoiceCount(): number { return this.voices.size; }
  resume(): Promise<void> { return this.ctx.state === "running" ? Promise.resolve() : this.ctx.resume(); }

  schedule(ev: TransportEvent, when: number, durationSeconds: number): unknown {
    const now = this.ctx.currentTime;
    // Drop stale percussive/click attacks after tab throttling or suspended AudioContext wake to avoid flam bursts.
    if ((ev.kind === "click" || (ev.kind === "note" && ev.drum)) && when < now - 0.05) {
      return { end: now, stop() {} };
    }
    const t = Math.max(when, now);
    if (ev.kind === "note" && !(ev.velocity > 0)) return { end: t, stop() {} };
    if (ev.kind === "note" && this.wamInstruments.has(ev.trackId)) {
      const end = when + durationSeconds;
      return end > t ? this.wamNote(ev, t, end) : { end: t, stop() {} };
    }
    const voice = ev.kind === "audio" ? this.sample(ev, t, durationSeconds, t - when) : ev.kind === "click" ? this.click(ev.accent, t, ev.gain ?? 1) : ev.drum ? this.drum(ev, t) : this.tone(ev, t, durationSeconds);
    if (voice.end > t) this.voices.add(voice);
    return voice;
  }

  cancel(handle: unknown): void { const v = handle as Voice; v.stop(); this.voices.delete(v); }

  silence(): void {
    const t = this.ctx.currentTime;
    for (const v of this.voices) v.stop(t);
    this.voices.clear();
    this.liveVoices.clear();
    this.heldPitches.clear();
    this.sustainedPitches.clear();
    this.liveOrder = [];
    this.sustainDown = false;
    this.openHatVoices.clear();
    this.scheduledPitchVoices.clear();
    this.synthTrackVoices.clear();
    this.samplerTrackVoices.clear();
    this.samplerChokeVoices.clear();
    this.samplerRrState.clear();
    this.lastTrackPitch.clear();
    this.scheduledGuitarVoices.clear();
    for (const entry of this.wamInstruments.values()) entry.midi?.silence();
    this.graph.resetTrackChannels(110, new Set(this.wamInstruments.keys()));
  }

  resetTracks() { this.silence(); }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.project = undefined;
    const t = this.ctx.currentTime;
    for (const v of this.voices) v.stop(t);
    this.voices.clear();
    this.liveVoices.clear();
    this.liveOrder = [];
    this.heldPitches.clear();
    this.sustainedPitches.clear();
    this.openHatVoices.clear();
    this.scheduledPitchVoices.clear();
    this.synthTrackVoices.clear();
    this.lastTrackPitch.clear();
    this.scheduledGuitarVoices.clear();
    this.samplerTrackVoices.clear();
    this.samplerChokeVoices.clear();
    this.samplerRrState.clear();
    for (const id of this.wamInstruments.keys()) this.removeInstrument(id);
    this.graph.dispose();
  }

  private removeInstrument(trackId: string): void {
    const entry = this.wamInstruments.get(trackId);
    if (!entry) return;
    this.wamInstruments.delete(trackId);
    entry.silence?.stop();
    entry.silence?.disconnect();
    entry.midi?.silence();
    entry.proc?.dispose();
  }

  syncProject(project: Project, bpm?: number, staticBounce = false): void {
    if (this.disposed) return;
    this.graph.syncProject(project, bpm, staticBounce);
    this.project = project;
    const activeIds = new Set<string>();
    const effectiveBpm = bpm ?? project.tempoMap[0]?.bpm ?? 120;
    const offline = isOfflineAudioContext(this.ctx);

    for (const tr of project.tracks) {
      const wi = tr.wamInstrument;
      if (!wi || !wi.enabled) continue;
      activeIds.add(tr.id);
      const sig = JSON.stringify([wi.instanceId, wi.typeId, wi.stateVersion]);
      const existing = this.wamInstruments.get(tr.id);
      if (existing && existing.sig === sig) {
        if (existing.proc) {
          const current = existing.proc.getState().params;
          const defaults = existing.proc.getStatus().entry?.defaultParams;
          for (const [k, v] of Object.entries({ ...defaults, ...wi.params })) {
            if (current[k] !== v) existing.proc.updateParam(k, v);
          }
        }
        continue;
      }
      if (existing) this.removeInstrument(tr.id);

      if (!resolveAllowlistedWam(wi.typeId, wi.stateVersion)?.supportsInstrument) {
        // Missing/unallowlisted WAM instrument: NEVER silently replace with a built-in instrument.
        this.wamInstruments.set(tr.id, { sig, proc: null });
        continue;
      }

      const inst: PluginInstance = {
        instanceId: wi.instanceId,
        typeId: wi.typeId,
        stateVersion: wi.stateVersion,
        bypass: false,
        params: { ...wi.params },
        ...(wi.label !== undefined ? { label: wi.label } : {}),
      };
      const proc = createWamDeviceProcessor(
        { context: this.ctx, sampleRate: this.ctx.sampleRate, isOffline: offline, bpm: effectiveBpm },
        inst, { instrument: true },
      );
      const ch = this.graph.ensureTrackChannel(tr.id, { fx: tr.fx, gainDb: tr.gainDb, pan: tr.pan, plugins: tr.plugins });
      // The dual-purpose template processes MIDI only when input and output
      // channel counts match. The adapter input is explicitly stereo.
      const silence = this.ctx.createConstantSource();
      silence.offset.value = 0;
      silence.connect(proc.input);
      silence.start();
      proc.output.connect(ch.input);
      this.wamInstruments.set(tr.id, { sig, proc, silence, midi: new WamMidi(proc, () => this.now()) });
      if (!offline) void proc.prepare();
    }

    for (const tid of this.wamInstruments.keys()) {
      if (!activeIds.has(tid)) this.removeInstrument(tid);
    }
  }

  private activeWams(inserts?: Set<string>): { proc: WamDeviceProcessor; track: string; instrument: boolean }[] {
    const devices: { proc: WamDeviceProcessor; track: string; instrument: boolean }[] = [];
    if (!this.project) return devices;
    const { trackAudible } = resolveMixAudibility(this.project);
    for (const tr of this.project.tracks) {
      if (!trackAudible.get(tr.id)) continue;
      if (!tr.fxBypass) inserts?.add(tr.id);
      for (const inst of tr.fxBypass ? [] : tr.plugins ?? []) {
        if (inst.bypass || !isWamTypeId(inst.typeId)) continue;
        const proc = this.getWamEffectProcessor(tr.id, inst.instanceId);
        if (!proc) throw new Error(`Missing or incompatible effect on “${tr.name}”. Bypass or remove the effect.`);
        devices.push({ proc, track: tr.name, instrument: false });
      }
      if (tr.wamInstrument?.enabled) {
        const proc = this.getWamInstrumentProcessor(tr.id);
        if (!proc) throw new Error(`Missing or incompatible instrument on “${tr.name}”. Restore the instrument or mute the track.`);
        devices.push({ proc, track: tr.name, instrument: true });
      }
    }
    return devices;
  }

  async preparePlugins(signal?: AbortSignal): Promise<void> {
    signal?.throwIfAborted();
    const inserts = new Set<string>();
    const devices = this.activeWams(inserts);
    await Promise.all([
      this.graph.prepareAsyncDevices(signal, inserts),
      ...devices.filter(d => d.instrument).map(d => d.proc.prepare(signal)),
    ]);
    signal?.throwIfAborted();
    this.assertReady();
  }

  private assertReady(): void {
    if (this.disposed) throw new Error("Audio session ended.");
    for (const { proc, track, instrument } of this.activeWams()) {
      const { status, error, entry } = proc.getStatus();
      if (this.graph.isOffline && !entry?.offlineCapable) {
        throw new Error(`WAM on “${track}” cannot render offline. Bypass the effect or mute the track.`);
      }
      if (status === "ready" && !proc.isDisposed) continue;
      const action = instrument ? "Restore the instrument or mute the track." : "Retry, bypass or remove the effect.";
      throw new Error(`WAM on “${track}” is ${status}. ${error ?? ""} ${action}`);
    }
  }

  async flushPluginEvents(signal?: AbortSignal): Promise<void> {
    // Let any batched MIDI replans finish before posting a FIFO barrier on
    // each worklet's MessagePort. Rendering cannot outrun queued events.
    await Promise.resolve();
    signal?.throwIfAborted();
    this.assertReady();
    await Promise.all(this.activeWams().map(({ proc }) => proc.flushEvents(signal)));
    signal?.throwIfAborted();
    this.assertReady();
  }

  getWamEffectProcessor(trackId: string, instanceId: string): WamDeviceProcessor | null {
    const proc = this.graph.getTrackPluginChainHost(trackId)?.getProcessor(instanceId);
    return proc instanceof WamDeviceProcessor ? proc : null;
  }

  getWamInstrumentProcessor(trackId: string): WamDeviceProcessor | null {
    return this.wamInstruments.get(trackId)?.proc ?? null;
  }

  setLiveTrackParam(trackId: string, param: "gainDb" | "pan" | "inputTrimDb" | "sendRoom" | "sendDelay", value: number, preFader = false): void {
    this.graph.setLiveTrackParam(trackId, param, value, preFader);
  }

  setLivePluginParam(trackId: string, instanceId: string, paramId: string, value: number | boolean | string): boolean {
    return this.graph.setLivePluginParam(trackId, instanceId, paramId, value);
  }

  setLiveBusParam(busId: "group" | "room" | "delay" | "master", param: "gainDb" | "pan", value: number): void {
    this.graph.setLiveBusParam(busId, param, value);
  }

  scheduleAutomationWindow(project: Project, tempo: TempoMap, windowStartTick: number, windowEndTick: number, anchorTick: number, anchorTime: number): void {
    this.graph.scheduleAutomationWindow(project, tempo, windowStartTick, windowEndTick, anchorTick, anchorTime);
  }

  applyAutomationAtTick(project: Project, tick: number): void {
    this.graph.applyAutomationAtTick(project, tick);
  }

  readTrackMeter(id: string): StereoMeterReading {
    return this.graph.readTrackMeter(id);
  }

  readBusMeter(busId: "group" | "room" | "delay" | "master"): StereoMeterReading {
    return this.graph.readBusMeter(busId);
  }

  /** Discrete live-performance note-on with polyphony cap (36 voices) and safe volume. */
  noteOn(opts: {
    pitch: number;
    velocity: number;
    trackId?: string;
    instrument?: string;
    drum?: boolean;
    gainDb?: number;
    pan?: number;
    fx?: Effects;
    bpm?: number;
    modWheel?: number;
    aftertouch?: number;
    synthPatch?: SynthPatch;
    samplerPatch?: SamplerPatch;
    when?: number;
  }): void {
    const pitch = Math.max(0, Math.min(127, Math.round(opts.pitch)));
    const velocity = Math.max(0, Math.min(127, Math.round(opts.velocity)));
    if (velocity <= 0) {
      this.noteOff(pitch);
      return;
    }
    const now = this.ctx.currentTime;
    const when = typeof opts.when === "number" && Number.isFinite(opts.when) ? Math.max(now, opts.when) : now;
    // Release any existing voice on this pitch to avoid stacking identical oscillators
    const prev = this.liveVoices.get(pitch);
    if (prev) {
      prev.stop(when);
      this.voices.delete(prev);
      this.liveVoices.delete(pitch);
      this.liveOrder = this.liveOrder.filter((p) => p !== pitch);
    }
    // Enforce polyphony cap with oldest-voice stealing
    while (this.liveOrder.length >= WebAudioSink.MAX_LIVE_VOICES) {
      const oldest = this.liveOrder.shift();
      if (oldest === undefined) break;
      const v = this.liveVoices.get(oldest);
      if (v) { v.stop(when); this.voices.delete(v); }
      this.liveVoices.delete(oldest);
      this.sustainedPitches.delete(oldest);
    }
    const ev: NoteEv = {
      kind: "note",
      tick: Math.round(when * (opts.bpm ?? 120) * 8),
      durationTicks: 480,
      pitch,
      velocity,
      trackId: opts.trackId ?? "live-keys",
      instrument: opts.instrument ?? "piano",
      drum: Boolean(opts.drum),
      gainDb: Math.min(-3, opts.gainDb ?? -4),
      pan: opts.pan ?? 0,
      ...(opts.fx ? { fx: opts.fx } : {}),
      ...(opts.synthPatch ? { synthPatch: cloneSynthPatch(opts.synthPatch), bpm: opts.bpm, modWheel: opts.modWheel, aftertouch: opts.aftertouch } : {}),
      ...(opts.samplerPatch ? { samplerPatch: cloneSamplerPatch(opts.samplerPatch) } : {}),
    };
    const wam = this.wamInstruments.has(ev.trackId);
    const voice = wam ? this.wamNote(ev, when) : ev.drum ? this.drum(ev, when) : this.tone(ev, when, 12);
    if (!wam && voice.end > when) this.voices.add(voice);
    if (!ev.drum || wam) {
      this.liveVoices.set(pitch, voice);
      this.liveOrder.push(pitch);
      this.heldPitches.add(pitch);
      this.sustainedPitches.delete(pitch);
    }
  }

  /** Discrete live-performance note-off respecting sustain pedal CC64. */
  noteOff(pitch: number, when?: number): void {
    const p = Math.max(0, Math.min(127, Math.round(pitch)));
    this.heldPitches.delete(p);
    if (this.sustainDown) {
      if (this.liveVoices.has(p)) this.sustainedPitches.add(p);
      return;
    }
    const v = this.liveVoices.get(p);
    if (v) {
      const t = typeof when === "number" && Number.isFinite(when) ? Math.max(this.ctx.currentTime, when) : this.ctx.currentTime;
      if (v.release) v.release(t);
      else { v.stop(t); this.voices.delete(v); }
      this.liveVoices.delete(p);
      this.liveOrder = this.liveOrder.filter((x) => x !== p);
    }
  }

  /** Toggle sustain pedal (CC64). Releasing sustain stops all non-held sustained voices. */
  setSustain(down: boolean): void {
    this.sustainDown = down;
    if (!down) {
      const t = this.ctx.currentTime;
      for (const p of [...this.sustainedPitches]) {
        if (!this.heldPitches.has(p)) {
          const v = this.liveVoices.get(p);
          if (v?.release) v.release(t);
          else if (v) { v.stop(t); this.voices.delete(v); }
          this.liveVoices.delete(p);
          this.liveOrder = this.liveOrder.filter((x) => x !== p);
        }
        this.sustainedPitches.delete(p);
      }
    }
  }

  /** All-notes-off safety control: stops all live and scheduled voices and clears sustain state. */
  panic(): void {
    this.sustainDown = false;
    this.heldPitches.clear();
    this.sustainedPitches.clear();
    this.liveVoices.clear();
    this.liveOrder = [];
    this.openHatVoices.clear();
    this.scheduledPitchVoices.clear();
    this.synthTrackVoices.clear();
    this.lastTrackPitch.clear();
    this.scheduledGuitarVoices.clear();
    this.silence();
  }
  level(id: string): number {
    const m = this.graph.readTrackMeter(id);
    return Math.max(m.peakL, m.peakR);
  }

  masterPeak(): number {
    const m = this.graph.readBusMeter("master");
    return Math.max(m.peakL, m.peakR);
  }

  private bus(ev: NoteEv | AudioEv): GainNode {
    return this.graph.ensureTrackChannel(ev.trackId, { gainDb: ev.gainDb, pan: ev.pan, fx: ev.fx }).input;
  }

  private sample(ev: AudioEv, at: number, dur: number, late: number): Voice {
    const buffer = samples.get(ev.audioId);
    if (!buffer) return { stop() {}, end: at };
    let playAt = at;
    let offset = ev.offsetSeconds + late;
    let targetDur = dur - late;
    if (late <= 0 && typeof ev.startAdjustSeconds === "number" && ev.startAdjustSeconds < 0) {
      const pull = Math.min(-ev.startAdjustSeconds, offset, Math.max(0, playAt - this.ctx.currentTime));
      if (pull > 0) {
        playAt -= pull;
        offset -= pull;
        targetDur += pull;
      }
    }
    if (typeof ev.endExtendSeconds === "number" && ev.endExtendSeconds > 0) {
      targetDur += ev.endExtendSeconds;
    }
    if (offset >= buffer.duration || targetDur <= 0) return { stop() {}, end: playAt };
    const length = Math.min(buffer.duration - offset, targetDur);
    const gain = 1;
    const { input, nodes } = this.out(0, 0, playAt, this.bus(ev));
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(input);

    const defaultFade = Math.min(length / 2, 0.003);
    let fadeIn = ev.fadeInSeconds !== undefined ? Math.max(0.001, ev.fadeInSeconds) : defaultFade;
    let fadeOut = ev.fadeOutSeconds !== undefined ? Math.max(0.001, ev.fadeOutSeconds) : defaultFade;
    if (fadeIn + fadeOut > length) {
      const scale = length / (fadeIn + fadeOut);
      fadeIn *= scale;
      fadeOut *= scale;
    }

    const useEqualPower = ev.fadeCurve === "equal-power" && typeof input.gain.setValueCurveAtTime === "function";
    if (useEqualPower && fadeIn > 0.0005) {
      const steps = 64;
      const curveIn = new Float32Array(steps);
      for (let i = 0; i < steps; i++) curveIn[i] = Math.sin((i / (steps - 1)) * (Math.PI / 2)) * gain;
      input.gain.setValueCurveAtTime(curveIn, playAt, fadeIn);
    } else {
      input.gain.linearRampToValueAtTime(gain, playAt + fadeIn);
    }

    const fadeOutStart = playAt + Math.max(fadeIn, length - fadeOut);
    if (fadeOutStart > playAt + fadeIn + 1e-6) {
      input.gain.setValueAtTime(gain, fadeOutStart);
    }
    if (useEqualPower && fadeOut > 0.0005) {
      const steps = 64;
      const curveOut = new Float32Array(steps);
      for (let i = 0; i < steps; i++) curveOut[i] = Math.cos((i / (steps - 1)) * (Math.PI / 2)) * gain;
      input.gain.setValueCurveAtTime(curveOut, fadeOutStart, Math.max(0.0005, playAt + length - fadeOutStart));
    } else {
      input.gain.linearRampToValueAtTime(0, playAt + length);
    }

    src.start(playAt, offset, length);
    return this.make([src], nodes, input, playAt, playAt + length);
  }

  private out(pan: number, gain: number, at: number, bus = this.master): { input: GainNode; nodes: AudioNode[] } {
    const g = this.ctx.createGain();
    g.gain.value = 0;
    g.gain.setValueAtTime(0, 0);
    g.gain.setValueAtTime(gain, at);
    const nodes: AudioNode[] = [g];
    if (typeof this.ctx.createStereoPanner === "function") {
      const p = this.ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      g.connect(p).connect(bus);
      nodes.push(p);
    } else g.connect(bus);
    return { input: g, nodes };
  }

  private make(sources: AudioScheduledSourceNode[], nodes: AudioNode[], gain: GainNode, startAt: number, end: number): Voice {
    const ctx = this.ctx;
    const voice: Voice = {
      end,
      stop: (at?: number) => {
        const t = at ?? ctx.currentTime;
        try {
          if (t < startAt) {
            gain.gain.cancelScheduledValues(t);
            gain.gain.setValueAtTime(0, t);
            for (const s of sources) s.stop(startAt);
          } else {
            if (typeof gain.gain.cancelAndHoldAtTime === "function") {
              gain.gain.cancelAndHoldAtTime(t);
            } else {
              gain.gain.cancelScheduledValues(t);
              gain.gain.setValueAtTime(gain.gain.value, t);
            }
            gain.gain.setTargetAtTime(0, t, 0.01);
            for (const s of sources) s.stop(t + 0.08);
          }
        } catch { /* already stopped */ }
      },
    };
    // Drum layers end at different times (e.g. snare body before wires).
    // Main-thread delivery of the first ended event must not truncate the rest.
    let remaining = sources.length;
    for (const source of sources) source.onended = () => {
      source.onended = null;
      if (--remaining !== 0) return;
      for (const n of nodes) n.disconnect();
      this.voices.delete(voice);
    };
    return voice;
  }

  private wamNote(ev: NoteEv, at: number, end?: number): Voice {
    const entry = this.wamInstruments.get(ev.trackId);
    if (!entry?.midi || entry.proc?.getStatus().status !== "ready") return { stop() {}, end: at };
    return entry.midi.schedule(ev.pitch, ev.velocity / 127, at, end);
  }

  private tone(ev: NoteEv, at: number, dur: number): Voice {
    const ctx = this.ctx;
    const vel = ev.velocity / 127;
    if (ev.samplerPatch) {
      const patch = ev.samplerPatch;
      const safeDur = Number.isFinite(dur) ? Math.max(0.001, dur) : 0.4;
      const zone = selectSamplerZone(patch, ev.pitch, ev.velocity, this.samplerRrState, ev.trackId);
      if (!zone) return { stop() {}, end: at };
      const buffer = samples.get(zone.assetId) ?? (isDemoSampleAssetId(zone.assetId) ? getOrCreateDemoAudioBuffer(ctx, zone.assetId) : null);
      if (!buffer) return { stop() {}, end: at };
      const { input, nodes } = this.out(0, 1, at, this.bus(ev));
      if (zone.chokeGroup > 0) {
        const chokeKey = `${ev.trackId}:choke:${zone.chokeGroup}`;
        const prevChoked = this.samplerChokeVoices.get(chokeKey) ?? [];
        for (const prev of prevChoked) {
          if (prev.end > at) {
            try { prev.stop(at); } catch { /* already stopped */ }
            prev.end = at;
          }
        }
        this.samplerChokeVoices.set(chokeKey, []);
      }
      const list = this.samplerTrackVoices.get(ev.trackId) ?? [];
      const activeList = list.filter((v) => v.end > at);
      const maxPoly = Math.max(1, Math.min(24, patch.maxPolyphony));
      while (activeList.length >= maxPoly) {
        const oldest = activeList.shift();
        if (oldest) {
          try { oldest.stop(at); } catch { /* ignore */ }
          oldest.end = at;
          this.voices.delete(oldest);
        }
      }
      const handle = renderSamplerVoice(ctx, input, patch, samples, {
        selectedZone: zone,
        pitch: ev.pitch,
        velocity: vel,
        when: at,
        durationSec: safeDur,
        onEnded: () => {
          for (const node of nodes) { try { node.disconnect(); } catch { /* ignore */ } }
          this.voices.delete(voice);
          const key = `${ev.trackId}:choke:${zone.chokeGroup}`;
          if (this.samplerChokeVoices.get(key)?.includes(voice)) this.samplerChokeVoices.delete(key);
          const cur = this.samplerTrackVoices.get(ev.trackId);
          if (cur) {
            const next = cur.filter((v) => v !== voice);
            if (next.length > 0) this.samplerTrackVoices.set(ev.trackId, next);
            else this.samplerTrackVoices.delete(ev.trackId);
          }
        },
      });
      const voice: Voice = {
        end: handle.end,
        release: (t) => { handle.release(t); },
        stop: (stopAt?: number) => {
          handle.stop(stopAt);
          this.voices.delete(voice);
        },
      };
      activeList.push(voice);
      this.samplerTrackVoices.set(ev.trackId, activeList);
      if (zone.chokeGroup > 0) {
        const chokeKey = `${ev.trackId}:choke:${zone.chokeGroup}`;
        const cList = this.samplerChokeVoices.get(chokeKey) ?? [];
        cList.push(voice);
        this.samplerChokeVoices.set(chokeKey, cList);
      }
      return voice;
    }
    if (ev.synthPatch) {
      const patch = ev.synthPatch;
      const safeDur = Number.isFinite(dur) ? Math.max(0.001, dur) : 0.4;
      const { input, nodes } = this.out(0, 1, at, this.bus(ev));
      const chokeKey = `${ev.trackId}:${ev.pitch}`;
      const prevSame = this.scheduledPitchVoices.get(chokeKey);
      if (prevSame && prevSame.end > at) {
        try { prevSame.stop(at); } catch { /* already stopped */ }
        prevSame.end = at;
      }
      // Enforce patch-level mono/legato or maxPolyphony cap per track
      const list = this.synthTrackVoices.get(ev.trackId) ?? [];
      const activeList = list.filter((v) => v.end > at);
      const maxPoly = patch.voiceMode === "poly" ? Math.max(1, Math.min(16, patch.maxPolyphony)) : 1;
      const hadOverlap = activeList.some(v => (v.gateEnd ?? v.end) > at);
      while (activeList.length >= maxPoly) {
        const oldest = activeList.shift();
        if (oldest) {
          try { oldest.stop(at); } catch { /* ignore */ }
          oldest.end = at;
          this.voices.delete(oldest);
        }
      }
      const prevPitch = this.lastTrackPitch.get(ev.trackId) ?? null;
      this.lastTrackPitch.set(ev.trackId, ev.pitch);
      const handle = renderSynthVoice(ctx, input, patch, {
        pitch: ev.pitch,
        when: at,
        durationSec: safeDur,
        velocity: vel,
        prevPitch,
        bpm: ev.bpm, phaseTick: ev.tick, modWheel: ev.modWheel, aftertouch: ev.aftertouch,
        legatoOverlap: hadOverlap && patch.voiceMode === "legato",
        onEnded: () => {
          for (const node of nodes) { try { node.disconnect(); } catch { /* ignore */ } }
          this.voices.delete(voice);
          if (this.scheduledPitchVoices.get(chokeKey) === voice) this.scheduledPitchVoices.delete(chokeKey);
          const cur = this.synthTrackVoices.get(ev.trackId);
          if (cur) {
            const next = cur.filter((v) => v !== voice);
            if (next.length > 0) this.synthTrackVoices.set(ev.trackId, next);
            else this.synthTrackVoices.delete(ev.trackId);
          }
        },
      });
      const voice: Voice = {
        end: handle.end,
        gateEnd: at + safeDur,
        release: (t) => { voice.gateEnd = t; voice.end = handle.release(t); },
        stop: (stopAt = ctx.currentTime) => {
          voice.end = Math.min(voice.end, stopAt);
          handle.stop(stopAt);
          this.voices.delete(voice);
        },
      };
      activeList.push(voice);
      this.synthTrackVoices.set(ev.trackId, activeList);
      this.scheduledPitchVoices.set(chokeKey, voice);
      return voice;
    }
    // Keep the original steel-string downstroke; picked chords use the softer
    // finger attack, including when the track uses the default acoustic model.
    if (ev.fingerstyle || !["guitar", "piano", "epiano", "synth", "pad", "bass", "drums"].includes(ev.instrument)) {
      const safeDur = Number.isFinite(dur) ? Math.max(0.025, dur) : 0.4;
      const { input, nodes } = this.out(0, 1, at, this.bus(ev));
      const ended = () => {
        for (const node of nodes) node.disconnect();
        this.voices.delete(voice);
      };
      // Both renderers also accept normalized velocities. Normalize here so
      // MIDI velocities 1 and 2 never become full-volume accents.
      const velocity = ev.velocity / 127;
      // Prevent repeated notes on the same track & pitch from stacking indefinitely.
      const chokeKey = `${ev.trackId}:${ev.pitch}`;
      const prevSame = this.scheduledPitchVoices.get(chokeKey);
      if (prevSame && prevSame.end > at) {
        try { prevSame.stop(at); } catch { /* already stopped */ }
        // Keep it cancellable until the scheduled fade has actually ended.
        prevSame.end = at;
      }
      // Deterministic event seed (trackId + tick + pitch) so loop and offline export agree bit-for-bit.
      let h = 2166136261;
      for (let i = 0; i < ev.trackId.length; i++) h = Math.imul(h ^ ev.trackId.charCodeAt(i), 16777619);
      const eventSeed = (Math.imul(h ^ (ev.tick >>> 0), 16777619) ^ (ev.pitch * 2654435761)) >>> 0;
      const isGtr = isGuitarVoice(ev.instrument);
      const stop = isGuitarVoice(ev.instrument)
        ? renderGuitarVoice(ctx, input, ev.pitch, at, safeDur, velocity, ev.instrument, { fingerstyle: ev.fingerstyle, eventSeed }, ended)
        : renderBankVoice(ctx, input, ev.instrument, ev.pitch, at, safeDur, velocity, ended);
      const voice: Voice = { end: at + safeDur + 0.45, stop: stop ?? ended };
      if (stop) {
        this.scheduledPitchVoices.set(chokeKey, voice);
        if (isGtr) {
          let list = this.scheduledGuitarVoices.get(ev.trackId);
          if (!list) list = [];
          // Earlier notes can outlast newer ones. Discard all expired or choked voices.
          list = list.filter((v) => v.end > at);
          this.scheduledGuitarVoices.set(ev.trackId, list);
          if (list.length >= 6) {
            const oldest = list.shift();
            if (oldest) {
              try { oldest.stop(at); } catch { /* already stopped */ }
              oldest.end = at;
            }
          }
          list.push(voice);
        }
        return voice;
      }
      ended();
    }
    if (ev.instrument === "guitar") {
      const src = pluckSource(ctx, ev.pitch);
      const rawDur = Number.isFinite(dur) ? Math.max(0.025, dur) : 0.025;
      const release = Math.min(0.045, rawDur);
      const rate = src.playbackRate?.value || 1;
      const bufDur = src.buffer ? src.buffer.duration / rate : 4;
      const safeDur = Math.min(rawDur, Math.max(0.025, bufDur - release - 0.015));
      const gain = Math.max(0.0001, vel * 0.34);
      const spread = ((Math.min(76, Math.max(40, ev.pitch)) - 58) / 18) * 0.18;
      const pan = Math.max(-1, Math.min(1, spread));
      const { input, nodes } = this.out(pan, gain, at, this.bus(ev));
      const color = ctx.createBiquadFilter();
      color.type = "lowpass";
      const bright = Math.min(
        ctx.sampleRate * 0.45,
        Math.max(midiToHz(ev.pitch) * 1.5, 1050 + 6800 * (ev.velocity / 127) ** 2),
      );
      const warm = Math.min(
        bright,
        Math.max(midiToHz(ev.pitch) * 2.2, 1100 + 1800 * (ev.velocity / 127)),
      );
      color.frequency.setValueAtTime(bright, at);
      color.frequency.exponentialRampToValueAtTime(warm, at + Math.min(safeDur, 0.35));
      src.connect(color).connect(input);
      nodes.push(color);
      const end = at + safeDur + release;
      input.gain.setValueAtTime(gain, at + safeDur);
      input.gain.exponentialRampToValueAtTime(0.0001, end);
      input.gain.setValueAtTime(0, end + 0.002);
      src.start(at, 0, safeDur + release + 0.015);
      return this.make([src], nodes, input, at, end + 0.015);
    }
    if (ev.instrument === "epiano" || ev.instrument === "synth") {
      const { input, nodes } = this.out(0, 1, at, this.bus(ev));
      const ended = () => {
        for (const node of nodes) node.disconnect();
        this.voices.delete(voice);
      };
      const voice = ev.instrument === "epiano"
        ? renderEpianoVoice(ctx, input, midiToHz(ev.pitch), at, dur, vel, ended)
        : renderAnalogSynthVoice(ctx, input, midiToHz(ev.pitch), at, dur, vel, ended);
      return voice;
    }
    const pad = ev.instrument === "pad";
    const bass = ev.instrument === "bass";
    const peak = vel * (pad ? 0.16 : bass ? 0.5 : 0.3);
    const { input, nodes } = this.out(0, 0.0001, at, this.bus(ev));
    const attack = Math.min(dur / 2, pad ? 0.08 : 0.005);
    const release = pad ? 0.25 : bass ? 0.08 : 0.2;
    const end = at + Math.max(dur, 0.05);
    input.gain.setValueAtTime(0.0001, at);
    input.gain.linearRampToValueAtTime(peak, at + attack);
    if (!pad) input.gain.exponentialRampToValueAtTime(peak * (bass ? 0.7 : 0.35), at + Math.min(0.6, dur));
    input.gain.setValueAtTime(peak * (pad ? 1 : bass ? 0.7 : 0.35), end);
    input.gain.exponentialRampToValueAtTime(0.0001, end + release);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = pad ? 1800 : bass ? 600 : 4200;
    filter.connect(input);
    nodes.push(filter);

    const types: OscillatorType[] = pad ? ["sawtooth", "sawtooth"] : bass ? ["sine", "triangle"] : ["triangle", "sine"];
    const detune = pad ? [-7, 7] : [0, 1200];
    const sources = types.map((type, i) => {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = midiToHz(ev.pitch);
      o.detune.value = detune[i];
      const og = ctx.createGain();
      og.gain.value = i === 0 ? 1 : 0.25;
      o.connect(og).connect(filter);
      nodes.push(og);
      o.start(at);
      o.stop(end + release + 0.05);
      return o;
    });
    return this.make(sources, nodes, input, at, end + release);
  }

  private noiseBuffer(): AudioBuffer {
    if (!this.noise) {
      const len = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      // Recreate the same noise table in each offline mix and isolated stem.
      // Keep normal playback varied and leave sampler round-robin policy alone.
      const random = isOfflineAudioContext(this.ctx) ? createSeededRandom(0x4452554d) : Math.random;
      for (let i = 0; i < len; i++) d[i] = random() * 2 - 1;
      this.noise = buf;
    }
    return this.noise;
  }

  /** General-MIDI style drum map with distinct kick, rim, snare, clap, choked hats, toms, crash, and ride. */
  private drum(ev: NoteEv, at: number): Voice {
    const ctx = this.ctx;
    const vel = ev.velocity / 127;
    const { input, nodes } = this.out(0, vel * 0.6, at, this.bus(ev));
    const p = ev.pitch;
    const sources: AudioScheduledSourceNode[] = [];
    let end = at + 0.2;
    if (p === 35 || p === 36) {
      // Kick: punchy pitch drop + sub body
      const o = ctx.createOscillator();
      o.frequency.setValueAtTime(p === 35 ? 135 : 155, at);
      o.frequency.exponentialRampToValueAtTime(44, at + 0.12);
      input.gain.setValueAtTime(vel * 0.92, at);
      input.gain.exponentialRampToValueAtTime(0.0001, at + 0.28);
      o.connect(input); o.start(at); o.stop(at + 0.3);
      sources.push(o); end = at + 0.3;
    } else if (p === 37) {
      // Rimshot / Side-Stick: crisp resonant wooden click (distinct from snare)
      const o = ctx.createOscillator();
      o.type = "triangle";
      o.frequency.setValueAtTime(920, at);
      o.frequency.exponentialRampToValueAtTime(420, at + 0.028);
      const clickGain = ctx.createGain();
      clickGain.gain.setValueAtTime(vel * 0.65, at);
      clickGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.042);
      o.connect(clickGain).connect(input);
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer();
      const f = ctx.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = 3400;
      f.Q.value = 4.0;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(vel * 0.4, at);
      nGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.032);
      n.connect(f).connect(nGain).connect(input);
      input.gain.setValueAtTime(1, at);
      o.start(at); o.stop(at + 0.05);
      n.start(at); n.stop(at + 0.045);
      nodes.push(clickGain, f, nGain);
      sources.push(o, n);
      end = at + 0.055;
    } else if (p === 39) {
      const voice = renderClapHit(ctx, input, this.noiseBuffer(), at, vel, () => {
        for (const node of nodes) node.disconnect();
        this.voices.delete(voice);
      });
      return voice;
    } else if (p === 38 || p === 40) {
      // Snare: tonal shell body + snappy wire noise
      const body = ctx.createOscillator();
      body.type = "triangle";
      body.frequency.setValueAtTime(p === 40 ? 210 : 185, at);
      body.frequency.exponentialRampToValueAtTime(115, at + 0.09);
      const bodyGain = ctx.createGain();
      bodyGain.gain.setValueAtTime(vel * 0.52, at);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.13);
      body.connect(bodyGain).connect(input);
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer();
      const f = ctx.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = p === 40 ? 2400 : 1950;
      f.Q.value = 1.1;
      const wireGain = ctx.createGain();
      wireGain.gain.setValueAtTime(vel * 0.68, at);
      wireGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.19);
      n.connect(f).connect(wireGain).connect(input);
      input.gain.setValueAtTime(1, at);
      body.start(at); body.stop(at + 0.15);
      n.start(at); n.stop(at + 0.21);
      nodes.push(bodyGain, f, wireGain);
      sources.push(body, n);
      end = at + 0.21;
    } else if (p >= 41 && p <= 50 && p !== 42 && p !== 44 && p !== 46 && p !== 49) {
      const o = ctx.createOscillator();
      o.frequency.setValueAtTime(midiToHz(p + 12), at);
      o.frequency.exponentialRampToValueAtTime(midiToHz(p), at + 0.15);
      input.gain.setValueAtTime(vel * 0.6, at);
      input.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);
      o.connect(input); o.start(at); o.stop(at + 0.32);
      sources.push(o); end = at + 0.32;
    } else if (p === 51 || p === 53 || p === 59) {
      // Ride cymbal: metallic ping + shimmering decay
      const ping = ctx.createOscillator();
      ping.type = "square";
      ping.frequency.setValueAtTime(p === 53 ? 1180 : 880, at);
      const pingF = ctx.createBiquadFilter();
      pingF.type = "bandpass";
      pingF.frequency.value = 4600;
      pingF.Q.value = 3.0;
      const pingG = ctx.createGain();
      pingG.gain.setValueAtTime(vel * 0.26, at);
      pingG.gain.exponentialRampToValueAtTime(0.0001, at + 0.38);
      ping.connect(pingF).connect(pingG).connect(input);
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer();
      const nf = ctx.createBiquadFilter();
      nf.type = "highpass";
      nf.frequency.value = 6200;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(vel * 0.22, at);
      ng.gain.exponentialRampToValueAtTime(0.0001, at + 0.44);
      n.connect(nf).connect(ng).connect(input);
      input.gain.setValueAtTime(1, at);
      ping.start(at); ping.stop(at + 0.42);
      n.start(at); n.stop(at + 0.46);
      nodes.push(pingF, pingG, nf, ng);
      sources.push(ping, n);
      end = at + 0.46;
    } else {
      // Hi-hats (42/44 closed/pedal choke 46 open) and Crash (49/57)
      if (p === 42 || p === 44) {
        const openV = this.openHatVoices.get(ev.trackId);
        if (openV) {
          openV.stop(at);
          this.openHatVoices.delete(ev.trackId);
        }
      }
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer();
      const f = ctx.createBiquadFilter();
      const hat = p === 42 || p === 44 || p === 46 || p === 49 || p === 57;
      f.type = hat ? "highpass" : "bandpass";
      f.frequency.value = p === 49 || p === 57 ? 5600 : p === 44 ? 6400 : hat ? 7600 : 1800;
      const len = p === 46 ? 0.28 : p === 49 || p === 57 ? 0.85 : p === 44 ? 0.07 : hat ? 0.045 : 0.16;
      input.gain.setValueAtTime(vel * (hat ? 0.36 : 0.65), at);
      input.gain.exponentialRampToValueAtTime(0.0001, at + len);
      n.connect(f).connect(input); n.start(at); n.stop(at + len + 0.02);
      nodes.push(f); sources.push(n); end = at + len + 0.02;
      const voice = this.make(sources, nodes, input, at, end);
      if (p === 46) this.openHatVoices.set(ev.trackId, voice);
      return voice;
    }
    return this.make(sources, nodes, input, at, end);
  }

  private click(accent: boolean, at: number, gainScale = 1): Voice {
    const scale = Math.max(0, Math.min(2, Number.isFinite(gainScale) ? gainScale : 1));
    if (scale <= 0.001) return { stop() {}, end: at };
    const ctx = this.ctx;
    const { input, nodes } = this.out(0, 0.0001, at);
    input.gain.setValueAtTime((accent ? 0.5 : 0.3) * scale, at);
    input.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);
    const o = ctx.createOscillator();
    o.type = "square";
    o.frequency.value = accent ? 1500 : 1000;
    o.connect(input); o.start(at); o.stop(at + 0.06);
    return this.make([o], nodes, input, at, at + 0.06);
  }
}
