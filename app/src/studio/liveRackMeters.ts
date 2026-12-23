import { ClipMemory, computeStereoMeterFrame, LiveLoudness } from "../audio/metering.ts";
import { SILENT_METER, type MixGraph } from "../audio/mixGraph.ts";
import { freqToX } from "../audio/plugin/eqDevices.ts";
import type { DeviceProcessor } from "../audio/plugin/types.ts";
import { updateRackStrip } from "./mixingSuiteUi.ts";

function disconnectTap(source: AudioNode, tap: AudioNode) {
  // A device or the entire graph may already have been retired.
  try { source.disconnect(tap); } catch { /* already disconnected */ }
  tap.disconnect();
}

function stereoTap(source: AudioNode, loudness = true) {
  const ctx = source.context;
  const split = ctx.createChannelSplitter(2);
  const channels = [ctx.createAnalyser(), ctx.createAnalyser()];
  // Keep ~170 ms of history to bridge display jitter. Consume each sample once.
  const size = Math.min(32768, 2 ** Math.ceil(Math.log2(ctx.sampleRate / 6)));
  const left = new Float32Array(size);
  const right = new Float32Array(size);
  let session = new LiveLoudness(ctx.sampleRate);
  let cursor = Math.round(ctx.currentTime * ctx.sampleRate);
  source.connect(split);
  channels.forEach((ch, i) => {
    ch.fftSize = size;
    split.connect(ch, i);
  });
  return {
    source,
    read(gr: number) {
      const now = Math.round(ctx.currentTime * ctx.sampleRate);
      const count = now - cursor;
      cursor = now;
      if (count <= 0) return;
      if (count > size) session = new LiveLoudness(ctx.sampleRate);
      channels[0].getFloatTimeDomainData(left);
      channels[1].getFloatTimeDomainData(right);
      const start = Math.max(0, size - count);
      const l = left.subarray(start);
      const r = right.subarray(start);
      if (loudness) session.push(l, r);
      return { frame: computeStereoMeterFrame(l, r, gr), loudness: session.reading };
    },
    close() { disconnectTap(source, split); },
  };
}

function spectrumTrace(source: AudioNode, pre: boolean) {
  const analyser = source.context.createAnalyser();
  analyser.fftSize = 4096;
  analyser.smoothingTimeConstant = 0.68;
  const bins = new Float32Array(analyser.frequencyBinCount);
  const hz = source.context.sampleRate / analyser.fftSize;
  const xs = Array.from(bins, (_, i) => Math.round(freqToX(i * hz, 504, 28)));
  source.connect(analyser);
  return {
    draw(c: CanvasRenderingContext2D, light: boolean) {
      analyser.getFloatFrequencyData(bins);
      c.beginPath();
      c.setLineDash(pre ? [4, 3] : []);
      c.strokeStyle = pre ? (light ? "#8a4900" : "#ffc671") : (light ? "#00635b" : "#50e8c2");
      c.lineWidth = 1.35;
      // Keep the strongest bin for each horizontal pixel on the log axis.
      let peak = -96;
      for (let i = Math.ceil(20 / hz); i < bins.length && i * hz <= 20000; i++) {
        peak = Math.max(peak, bins[i]);
        if (xs[i + 1] === xs[i] && (i + 1) * hz <= 20000) continue;
        c.lineTo(xs[i], 16 - Math.min(0, peak) * 158 / 96);
        peak = -96;
      }
      c.stroke();
    },
    close() { disconnectTap(source, analyser); },
  };
}

function spectrum(canvas: HTMLCanvasElement, processor: DeviceProcessor, mode: string) {
  const ctx = canvas.getContext("2d");
  const traces: ReturnType<typeof spectrumTrace>[] = [];
  if (mode === "both" || mode === "pre") traces.push(spectrumTrace(processor.input, true));
  if (mode === "both" || mode === "post") traces.push(spectrumTrace(processor.output, false));
  let frames = 0;
  return {
    processor, mode,
    draw() {
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const trace of traces) trace.draw(ctx, document.documentElement.dataset.theme === "light");
      canvas.dataset.frames = String(++frames);
    },
    close() {
      for (const trace of traces) trace.close();
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      delete canvas.dataset.frames;
    },
  };
}

/** Uses the studio's single animation loop. No audio taps remain while idle. */
export class LiveRackMeters {
  private readonly clips: ClipMemory;
  private tap?: ReturnType<typeof stereoTap>;
  private inputTap?: ReturnType<typeof stereoTap>;
  private led?: HTMLElement | null;
  private clipUntil = 0;
  private strip?: HTMLElement;
  private lastPoll = -Infinity;
  private readonly charts = new Map<HTMLCanvasElement, ReturnType<typeof spectrum>>();
  private readonly visible = new Set<HTMLCanvasElement>();
  private observer?: IntersectionObserver;

  constructor(clips: ClipMemory) {
    this.clips = clips;
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) this.stop();
    });
  }

  update(graph: MixGraph | undefined, trackId: string) {
    if (!graph || !trackId || document.hidden) {
      if (this.tap) this.stop();
      return;
    }
    const source = graph.trackMeterSource(trackId);
    if (!source || source.context.state !== "running") { this.stop(); return; }
    if (this.tap?.source !== source) this.stop();
    const time = performance.now();
    if (time - this.lastPoll < 40) return;
    this.lastPoll = time;
    const strip = this.strip?.isConnected ? this.strip :
      document.querySelector<HTMLElement>("[data-trust-meter]");
    if (!strip || strip.dataset.trustMeter !== trackId) { this.stop(); return; }
    this.tap ??= stereoTap(source);
    if (this.strip !== strip) {
      this.resetCharts();
      this.strip = strip;
      this.led = document.querySelector<HTMLElement>("[data-amp-clip-led]");
      if (typeof IntersectionObserver !== "undefined") {
        this.observer = new IntersectionObserver(entries => {
          for (const e of entries) {
            const el = e.target as HTMLCanvasElement;
            if (e.isIntersecting && el.isConnected) this.visible.add(el);
            else this.visible.delete(el);
          }
        });
      }
      for (const canvas of document.querySelectorAll<HTMLCanvasElement>("[data-eq8-analyzer]")) {
        if (canvas.closest("[data-analyzer-mode]")?.getAttribute("data-analyzer-mode") === "off") continue;
        if (this.observer) this.observer.observe(canvas);
        else this.visible.add(canvas);
      }
    }
    const input = graph.trackMeterSource(trackId, "input");
    if (input && this.led) {
      this.inputTap ??= stereoTap(input, false);
      const peak = this.inputTap.read(0)?.frame;
      if (peak?.clippedL || peak?.clippedR) this.clipUntil = time + 500;
      this.led.classList.toggle("is-clipping", time < this.clipUntil);
    }
    const data = this.tap.read(graph.readTrackMeter(trackId).gainReductionDb);
    if (data) {
      const clipMemory = this.clips.record(trackId, data.frame);
      updateRackStrip(strip, { ...data, clipMemory, stripId: trackId });
    }
    for (const [canvas, chart] of this.charts) {
      if (!this.visible.has(canvas)) {
        chart.close();
        this.charts.delete(canvas);
      }
    }
    for (const canvas of this.visible) {
      const mode = canvas.closest<HTMLElement>("[data-analyzer-mode]")?.dataset.analyzerMode;
      const processor = graph.getTrackPluginChainHost(trackId)?.getProcessors()
        .find(p => p.instanceId === canvas.dataset.eq8Analyzer && !p.isPlaceholder);
      let chart = this.charts.get(canvas);
      if (chart && (processor !== chart.processor || mode !== chart.mode)) {
        chart.close();
        this.charts.delete(canvas);
        chart = undefined;
      }
      if (!processor || !mode || mode === "off") continue;
      if (!chart) {
        chart = spectrum(canvas, processor, mode);
        this.charts.set(canvas, chart);
      }
      chart.draw();
    }
  }

  private resetCharts() {
    this.observer?.disconnect();
    this.observer = undefined;
    this.visible.clear();
    for (const chart of this.charts.values()) chart.close();
    this.charts.clear();
  }

  stop() {
    this.resetCharts();
    this.tap?.close();
    this.tap = undefined;
    this.inputTap?.close();
    this.inputTap = undefined;
    this.led?.classList.remove("is-clipping");
    this.led = null;
    this.clipUntil = 0;
    if (this.strip?.isConnected) {
      const stripId = this.strip.dataset.trustMeter!;
      updateRackStrip(this.strip, { stripId, frame: SILENT_METER, clipMemory: this.clips.get(stripId) });
    }
    this.strip = undefined;
  }
}
