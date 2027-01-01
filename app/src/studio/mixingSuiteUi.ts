/**
 * Wave 06 Interactive 8-Band Parametric EQ Curve, Visibility-Gated Pre/Post Spectrum
 * Analyzer Controller, and Trustworthy Mixing Meter Strip UI.
 */
import {
  computeBandsResponseCurve,
  dbToY,
  extractEq8Bands,
  freqToX,
  logSpacedFrequencies,
  xToFreq,
  yToDb,
} from "../audio/plugin/eqDevices.ts";
import type { PluginInstance } from "../audio/plugin/types.ts";
import type { ClipMemoryState, LoudnessReading, MeterFrame } from "../audio/metering.ts";

function escapeHtml(raw: string): string {
  return String(raw)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const GRID_FREQS = [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000];
const GRID_DBS = [-12, -6, 0, 6, 12];

/**
 * Renders the interactive 8-band Parametric EQ plot on a logarithmic frequency axis
 * at the real sample rate `sampleRate`, with draggable/keyboard-focusable nodes
 * and pre/post spectrum analyzer canvas backing.
 */
export function renderEq8InteractiveCurve(
  trackId: string,
  inst: PluginInstance,
  sampleRate = 48000,
): string {
  const safeTrackId = escapeHtml(trackId);
  const safeInstId = escapeHtml(inst.instanceId);
  const bands = extractEq8Bands(inst.params);
  const outputGainDb = typeof inst.params.outputGainDb === "number" ? inst.params.outputGainDb : 0;
  const analyzerMode = typeof inst.params.analyzerMode === "string" ? inst.params.analyzerMode : "post";

  const W = 560;
  const H = 190;
  const padX = 28;
  const padY = 16;
  const plotW = W - padX * 2;
  const plotH = H - padY * 2;
  const freqs = logSpacedFrequencies(128, 20, 20000);
  const { totalDb } = computeBandsResponseCurve(bands, freqs, sampleRate, outputGainDb);

  const pathPts = freqs
    .map((f, i) => {
      const x = freqToX(f, plotW, padX).toFixed(1);
      const y = dbToY(totalDb[i], plotH, padY, 18).toFixed(1);
      return `${i === 0 ? "M" : "L"}${x},${y}`;
    })
    .join(" ");

  const vGrid = GRID_FREQS.map((f) => {
    const x = freqToX(f, plotW, padX).toFixed(1);
    const label = f >= 1000 ? `${f / 1000}k` : String(f);
    return (
      `<line x1="${x}" y1="${padY}" x2="${x}" y2="${padY + plotH}" stroke="currentColor" stroke-opacity="0.12" stroke-width="1" />` +
      `<text x="${x}" y="${H - 3}" text-anchor="middle" font-size="9" fill="currentColor" opacity="0.6">${label}</text>`
    );
  }).join("");

  const hGrid = GRID_DBS.map((db) => {
    const y = dbToY(db, plotH, padY, 18).toFixed(1);
    const op = db === 0 ? "0.35" : "0.12";
    return (
      `<line x1="${padX}" y1="${y}" x2="${padX + plotW}" y2="${y}" stroke="currentColor" stroke-opacity="${op}" stroke-width="1" />` +
      `<text x="${padX - 4}" y="${(Number(y) + 3).toFixed(1)}" text-anchor="end" font-size="8.5" fill="currentColor" opacity="0.55">${db > 0 ? `+${db}` : db}</text>`
    );
  }).join("");

  const nodes = bands
    .map((b, idx) => {
      const bandNum = idx + 1;
      const cx = freqToX(b.freq, plotW, padX).toFixed(1);
      const cy = dbToY(b.type === "highpass" || b.type === "lowpass" ? 0 : b.gain, plotH, padY, 18).toFixed(1);
      const aria = `Band ${bandNum} ${b.type} at ${Math.round(b.freq)} Hz, ${b.gain.toFixed(1)} dB, Q ${b.q.toFixed(2)}`;
      return (
        `<g class="eq8-node${b.enabled ? " is-enabled" : " is-disabled"}" ` +
        `tabindex="0" role="slider" aria-valuemin="20" aria-valuemax="20000" aria-valuenow="${b.freq}" aria-valuetext="${escapeHtml(aria)}" aria-label="EQ band ${bandNum}" ` +
        `data-eq8-node="${bandNum}" data-eq8-instance="${safeInstId}" data-track="${safeTrackId}" ` +
        `data-band-freq="${b.freq}" data-band-gain="${b.gain}" data-band-q="${b.q}" data-band-type="${escapeHtml(b.type)}">` +
        `<circle cx="${cx}" cy="${cy}" r="7.5" fill="${b.enabled ? "var(--accent, #2563eb)" : "#64748b"}" stroke="#ffffff" stroke-width="1.5" />` +
        `<text x="${cx}" y="${(Number(cy) + 3).toFixed(1)}" text-anchor="middle" font-size="8.5" font-weight="700" fill="#ffffff" pointer-events="none">${bandNum}</text>` +
        `</g>`
      );
    })
    .join("");

  return (
    `<div class="eq8-curve-wrap" data-eq8-curve-wrap data-eq8-instance="${safeInstId}" data-track="${safeTrackId}" data-analyzer-mode="${escapeHtml(analyzerMode)}" data-sample-rate="${Math.round(sampleRate)}">` +
    `<div class="eq8-curve-header">` +
    `<span class="eq8-curve-title">8-Band Parametric Response (${Math.round(sampleRate / 100) / 10} kHz log axis)</span>` +
    `<span class="eq8-curve-hint">Drag nodes or use Arrow keys (Shift = fine)</span>` +
    `</div>` +
    (analyzerMode === "off" ? "" : `<small class="eq8-curve-hint">Live FFT · ${analyzerMode === "both" ? "Pre (dashed) + Post (solid)" : analyzerMode === "pre" ? "Pre" : "Post"} · −96 to 0 dBFS</small>`) +
    `<div class="eq8-stage">` +
    `<canvas class="eq8-analyzer-canvas" data-eq8-analyzer="${safeInstId}" width="${W}" height="${H}" aria-hidden="true"></canvas>` +
    `<svg class="eq8-svg" viewBox="0 0 ${W} ${H}" data-eq8-svg="${safeInstId}" data-plot-w="${plotW}" data-plot-h="${plotH}" data-pad-x="${padX}" data-pad-y="${padY}">` +
    vGrid +
    hGrid +
    `<path d="${pathPts}" fill="none" stroke="var(--accent, #2563eb)" stroke-width="2.2" />` +
    nodes +
    `</svg>` +
    `</div>` +
    `</div>`
  );
}

/**
 * Pure helper to map pointer coordinates on an EQ-8 SVG back to (freqHz, gainDb).
 */
export function pointerToEq8FreqGain(
  svgX: number,
  svgY: number,
  plotW: number,
  plotH: number,
  padX: number,
  padY: number,
): { freq: number; gain: number } {
  const freq = Math.round(xToFreq(svgX, plotW, padX));
  const gain = Math.round(yToDb(svgY, plotH, padY, 18) * 10) / 10;
  return { freq, gain };
}

/**
 * Visibility-gated spectrum analyzer controller.
 * Stops requestAnimationFrame completely whenever `document.hidden`, the canvas is
 * disconnected or not intersecting, or `mode === "off"`.
 */
export class HiddenSafeAnalyzerController {
  private rafId = 0;
  private running = false;
  private isVisible = true;
  private drawCount = 0;
  private mode: "off" | "pre" | "post" | "both" = "post";
  private readonly onFrame: () => void;
  private readonly isHiddenCheck: () => boolean;
  private readonly scheduleFrame: (cb: () => void) => number;
  private readonly cancelFrame: (id: number) => void;

  constructor(options: {
    onFrame: () => void;
    isHiddenCheck?: () => boolean;
    scheduleFrame?: (cb: () => void) => number;
    cancelFrame?: (id: number) => void;
  }) {
    this.onFrame = options.onFrame;
    this.isHiddenCheck = options.isHiddenCheck ?? (() => (typeof document !== "undefined" ? document.hidden : false));
    this.scheduleFrame = options.scheduleFrame ?? ((cb) => requestAnimationFrame(cb));
    this.cancelFrame = options.cancelFrame ?? ((id) => cancelAnimationFrame(id));
  }

  setMode(mode: "off" | "pre" | "post" | "both"): void {
    this.mode = mode;
    this.syncState();
  }

  setVisible(visible: boolean): void {
    this.isVisible = visible;
    this.syncState();
  }

  isDrawing(): boolean {
    return this.running;
  }

  getDrawCount(): number {
    return this.drawCount;
  }

  syncState(): void {
    const shouldRun = this.mode !== "off" && this.isVisible && !this.isHiddenCheck();
    if (shouldRun && !this.running) {
      this.running = true;
      const tick = () => {
        if (!this.running || this.mode === "off" || !this.isVisible || this.isHiddenCheck()) {
          this.stop();
          return;
        }
        this.drawCount++;
        this.onFrame();
        this.rafId = this.scheduleFrame(tick);
      };
      this.rafId = this.scheduleFrame(tick);
    } else if (!shouldRun && this.running) {
      this.stop();
    }
  }

  stop(): void {
    this.running = false;
    if (this.rafId) {
      this.cancelFrame(this.rafId);
      this.rafId = 0;
    }
  }
}

export interface TrustworthyMeterRenderInput {
  readonly stripId: string;
  readonly frame: MeterFrame;
  readonly clipMemory: ClipMemoryState;
  readonly loudness?: LoudnessReading | null;
}

function fmtDb(v: number): string {
  if (!Number.isFinite(v) || v <= -119.5) return "-∞";
  return `${v >= 0 ? "+" : ""}${v.toFixed(1)}`;
}

/**
 * Renders the Trustworthy Mixing Meter readout strip:
 * Peak L/R, RMS L/R, Gain Reduction, Persistent Clipping Latch + Reset,
 * Stereo Phase Correlation [-1, +1], and BS.1770-4 K-Weighted LUFS.
 */
export function renderTrustworthyMeterStrip(input: TrustworthyMeterRenderInput): string {
  const safeId = escapeHtml(input.stripId);
  const { frame, clipMemory, loudness } = input;
  const clipped = clipMemory.clippedL || clipMemory.clippedR;
  const corr = Number.isFinite(frame.correlation) ? frame.correlation : 0;
  const corrPct = Math.round(((corr + 1) / 2) * 100);
  const lufsText = loudness && loudness.blockCount > 0
    ? `M ${fmtDb(loudness.momentaryLufs)} · I ${fmtDb(loudness.integratedLufs)} LUFS`
    : "LUFS (BS.1770-4) --";

  return (
    `<div class="trust-meter-strip" data-trust-meter="${safeId}" aria-label="Trustworthy Mixing Meters">` +
    `<div class="trust-meter-cell"><span class="trust-meter-lbl">Peak</span><strong class="trust-meter-val" data-meter-peak>${fmtDb(Math.max(frame.peakDbL, frame.peakDbR))} dBFS</strong></div>` +
    `<div class="trust-meter-cell"><span class="trust-meter-lbl">RMS</span><strong class="trust-meter-val" data-meter-rms>${fmtDb(Math.max(frame.rmsDbL, frame.rmsDbR))} dBFS</strong></div>` +
    `<div class="trust-meter-cell"><span class="trust-meter-lbl" title="Largest gain reduction reported by a single active strip or insert stage">Max GR</span><strong class="trust-meter-val" data-meter-gr>${frame.gainReductionDb.toFixed(1)} dB</strong></div>` +
    `<div class="trust-meter-cell"><span class="trust-meter-lbl">Phase</span><strong class="trust-meter-val" data-meter-corr>${corr >= 0 ? "+" : ""}${corr.toFixed(2)}</strong>` +
    `<span class="trust-corr-bar" aria-hidden="true"><span class="trust-corr-dot" style="left:${corrPct}%"></span></span></div>` +
    `<div class="trust-meter-cell"><span class="trust-meter-lbl" title="Estimated post-fader loudness. M covers 400 ms. I covers this uninterrupted playback in the open rack.">Live LUFS</span><strong class="trust-meter-val" data-meter-lufs>${escapeHtml(lufsText)}</strong></div>` +
    `<button type="button" class="trust-clip-btn${clipped ? " is-clipped" : ""}" data-act="meter-clip-reset" data-meter-id="${safeId}" title="Click to reset latched clip memory">${clipped ? "CLIP · Reset" : "Clean"}</button>` +
    `</div>`
  );
}

/** Update only the numeric cells, preserving the reset button and keyboard focus. */
export function updateRackStrip(strip: HTMLElement, input: TrustworthyMeterRenderInput) {
  const { frame, clipMemory, loudness } = input;
  function set(selector: string, value: string) {
    const el = strip.querySelector(selector);
    if (el && el.textContent !== value) el.textContent = value;
  }
  set("[data-meter-peak]", fmtDb(Math.max(frame.peakDbL, frame.peakDbR)) + " dBFS");
  set("[data-meter-rms]", fmtDb(Math.max(frame.rmsDbL, frame.rmsDbR)) + " dBFS");
  set("[data-meter-gr]", frame.gainReductionDb.toFixed(1) + " dB");
  set("[data-meter-corr]", (frame.correlation >= 0 ? "+" : "") + frame.correlation.toFixed(2));
  const dot = strip.querySelector<HTMLElement>(".trust-corr-dot");
  if (dot) dot.style.left = Math.round((frame.correlation + 1) * 50) + "%";
  set("[data-meter-lufs]", loudness?.blockCount
    ? "M " + fmtDb(loudness.momentaryLufs) + " · I " + fmtDb(loudness.integratedLufs) + " LUFS"
    : "LUFS (BS.1770-4) --");
  const clipped = clipMemory.clippedL || clipMemory.clippedR;
  const reset = strip.querySelector<HTMLButtonElement>(".trust-clip-btn");
  if (reset) {
    reset.classList.toggle("is-clipped", clipped);
    reset.title = "Peak hold " + fmtDb(Math.max(clipMemory.maxPeakDbL, clipMemory.maxPeakDbR)) +
      " dBFS · Click to reset";
    set(".trust-clip-btn", clipped ? "CLIP · Reset" : "Clean");
  }
}
