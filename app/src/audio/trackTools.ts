import type { Project, Track } from "../storage/project.ts";
import { projectEventProvider } from "./events.ts";
import { TransportLooper, computeLoopSpan, MAX_LOOP_SECONDS } from "./looper.ts";
import { TempoMap, MeterMap } from "./tempo.ts";
import { TunerTracker, tunerAnalyserFftSize } from "./tuner.ts";
import { WebAudioSink } from "./webAudioSink.ts";

/** Capture a selected arrangement track through its actual strip and inserts.
 * The loop is pre-master, so the live master processes it exactly once.
 * Rendering a bounded range avoids recording silence while transport is stopped,
 * and prevents the previous loop or microphone from feeding the capture bus.
 */
async function captureTrack(p: Project, start: number, end: number, frames: number, rate: number) {
  const events = projectEventProvider(p)(start, end, true).filter(e => e.kind !== "click");
  if (!events.length) throw Error("No clips in the selected bars. Choose a track and bar with audio or notes.");
  if (events.length > 30000) throw Error("Too many events to capture in this loop.");
  const tempo = new TempoMap(p.tempoMap);
  const ctx = new OfflineAudioContext(2, frames, rate);
  const sink = new WebAudioSink(ctx, 0.8, { includeReturns: false });
  try {
    sink.syncProject(p, tempo.bpmAt(start));
    await sink.preparePlugins();
    sink.graph.masterInput.disconnect(sink.graph.masterGain);
    sink.graph.masterInput.connect(ctx.destination);
    sink.scheduleAutomationWindow(p, tempo, start, end, start, 0);
    for (const event of events) {
      const stop = Math.min(end, event.tick + event.durationTicks);
      const bounded = event.kind === "audio" && stop === end ? { ...event, endExtendSeconds: undefined } : event;
      sink.schedule(bounded, Math.max(0, tempo.secondsBetween(start, event.tick)), tempo.secondsBetween(event.tick, stop));
    }
    await sink.flushPluginEvents();
    const rendered = await ctx.startRendering();
    const channels = [rendered.getChannelData(0), rendered.getChannelData(1)];
    let audible = false;
    for (const samples of channels) {
      for (const value of samples) {
        if (!Number.isFinite(value)) throw Error("Loop capture produced invalid samples.");
        if (Math.abs(value) > 1e-7) audible = true;
      }
    }
    if (!audible) throw Error("Selected bars are silent. Check the source clips and track settings.");
    return channels;
  } finally {
    sink.dispose();
  }
}

/** Session tools, deliberately separate from the persisted song. */
export class TrackTools {
  looper = new TransportLooper();
  private playback?: AudioBufferSourceNode;
  private generation = 0;
  private releaseTuner?: () => void;

  constructor() { this.looper.setSource("track-bus"); }

  reset() {
    this.stop();
    this.looper.clear(true);
    this.releaseTuner?.();
  }

  private stopPlayback() {
    if (this.playback) {
      this.playback.stop();
      this.playback.disconnect();
      this.playback = undefined;
    }
  }

  stop() {
    this.generation++;
    this.stopPlayback();
    this.looper.stop();
  }

  private play(sink: WebAudioSink) {
    const channels = this.looper.renderMixdown();
    if (!channels.length) throw Error("Capture a loop first.");
    const buffer = sink.ctx.createBuffer(channels.length, channels[0].length, this.looper.getMetrics().sampleRate);
    channels.forEach((ch, i) => buffer.getChannelData(i).set(ch));
    const src = sink.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.connect(sink.graph.masterInput);
    this.stopPlayback();
    src.start();
    this.playback = src;
    this.looper.play();
  }

  async action(act: string, sink: WebAudioSink, project: Project, trackId: string,
               tick: number, prepare: (p: Project) => Promise<unknown>): Promise<string> {
    const generation = ++this.generation;
    if (act === "looper-stop") { this.stop(); return "Loop stopped"; }
    if (act === "looper-clear") { this.stop(); this.looper.clear(true); return "Loop cleared"; }
    if (act === "looper-undo") {
      if (this.looper.getMetrics().layerCount < 2) throw Error("No overdub to undo.");
      this.looper.undoLastLayer();
      if (this.playback) this.play(sink);
      return "Undid the last overdub";
    }
    await sink.resume();
    if (generation !== this.generation) return "Loop command canceled";
    if (act === "looper-play") { this.play(sink); return "Playing loop"; }
    if (act !== "looper-rec" && act !== "looper-overdub") throw Error("Unknown looper action");
    const track = project.tracks.find(t => t.id === trackId);
    if (!track) throw Error("Select a source track first.");
    const tempo = new TempoMap(project.tempoMap);
    const meter = new MeterMap(project.timeSignatures);
    const bar = meter.barBeatAt(Math.max(tick, 0)).bar;
    const overdub = act === "looper-overdub";
    const metrics = this.looper.getMetrics();
    if (overdub && !metrics.layerCount) throw Error("Capture a loop first.");
    const rate = overdub ? metrics.sampleRate : sink.sampleRate;
    const span = computeLoopSpan(tempo, meter, meter.tickOfBar(bar), metrics.bars, rate);
    if (span.loopDurationSeconds > MAX_LOOP_SECONDS) throw Error("Loop is longer than 30 seconds.");
    if (overdub && span.loopFrames !== metrics.loopFrames)
      throw Error("Overdub requires the same bar duration as the base loop.");
    const snapshot = structuredClone({ ...project, tracks: [{ ...track, mute: false, solo: false, outputBus: "master" as const }] });
    delete snapshot.mixer;
    await prepare(snapshot);
    if (generation !== this.generation) return "Loop capture canceled";
    const channels = await captureTrack(snapshot, span.loopStartTick, span.loopStartTick + span.loopLengthTicks, span.loopFrames, rate);
    if (generation !== this.generation) return "Loop capture canceled";
    const next = overdub ? this.looper : new TransportLooper({ sampleRate: rate, bars: metrics.bars });
    next.setSource("track-bus");
    const result = overdub ? next.startOverdub() : next.startRecording(tempo, meter, span.loopStartTick);
    if (!result.ok) throw Error(result.error);
    next.captureBlock(channels);
    this.looper = next;
    this.play(sink);
    return (overdub ? "Overdubbed " : "Looping ") + track.name + " from bar " + bar;
  }

  /** Analyse the channel before its strip. Gate only the direct input-to-trim
   * connection, leaving automation, dry capture and unrelated tracks untouched. */
  tuner(sink: WebAudioSink | undefined, track: Track | undefined, muted: boolean) {
    this.releaseTuner?.();
    if (!sink || !track) return;
    const label = document.querySelector<HTMLElement>("[data-pedal-tuner-readout]");
    if (!label) return;
    const tracker = new TunerTracker();
    const tap = sink.ctx.createAnalyser();
    tap.fftSize = Math.max(4096, tunerAnalyserFftSize(sink.sampleRate));
    const samples = new Float32Array(tap.fftSize);
    let channel: ReturnType<typeof sink.graph.ensureTrackChannel> | undefined;
    const detach = () => {
      if (!channel) return;
      try { channel.input.disconnect(tap); } catch { /* retired graph */ }
      if (muted) channel.setTunerMuted(false);
    };
    const read = () => {
      if (!label.isConnected) { this.releaseTuner?.(); return; }
      const active = sink.graph.ensureTrackChannel(track.id, track);
      if (active !== channel) {
        detach();
        channel = active;
        tracker.reset();
        active.input.connect(tap);
        if (muted) active.setTunerMuted(true);
      }
      if (document.hidden) return;
      tap.getFloatTimeDomainData(samples);
      const value = tracker.push(samples, sink.sampleRate);
      label.textContent = value
        ? value.note + value.octave + " · " + (value.cents > 0 ? "+" : "") + value.cents + "¢ · " + value.frequency.toFixed(1) + " Hz"
        : "Play one note on this track";
    };
    const timer = setInterval(read, 100);
    this.releaseTuner = () => {
      clearInterval(timer);
      detach();
      tap.disconnect();
      this.releaseTuner = undefined;
    };
    read();
  }
}
