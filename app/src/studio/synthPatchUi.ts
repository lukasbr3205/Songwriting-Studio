import {
  computePreviewSpectrum,
  explainSynthMacros,
  FM_ALGORITHMS,
  LFO_SYNC_DIVS,
  LFO_WAVEFORMS,
  MAX_MOD_ROUTES,
  MOD_DESTINATIONS,
  MOD_SOURCES,
  resolveEffectiveSynthParams,
  SUB_OSC_WAVES,
  supportsModRoute,
  SYNTH_FILTER_TYPES,
  SYNTH_MODES,
  SYNTH_VOICE_MODES,
  WAVETABLE_BANKS,
  type SynthAdsr,
  type SynthPatch,
} from "../audio/synthEngine.ts";
import { SYNTH_FACTORY_PRESETS } from "./synthPresets.ts";

export type SynthEditorSection = "macros" | "osc" | "filter-env" | "mod" | "play";

export interface SynthPatchUiOptions {
  trackId: string;
  attached?: boolean;
  trackName: string;
  patch: SynthPatch;
  section: SynthEditorSection;
  userPatches: readonly SynthPatch[];
  otherMidiTracks: readonly { id: string; name: string }[];
}

function esc(s: string): string {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function modeLabel(mode: SynthPatch["mode"]): string {
  switch (mode) {
    case "subtractive": return "Subtractive";
    case "wavetable": return "Wavetable";
    case "fm": return "FM (3-Op)";
    case "additive": return "Additive (16-Partial)";
  }
}

function bankLabel(bank: SynthPatch["wtBank"]): string {
  switch (bank) {
    case "basic-shapes": return "Basic Shapes";
    case "vocal-formant": return "Vocal Formant";
    case "glass-harmonic": return "Glass Harmonic";
    case "warm-analog": return "Warm Analog";
  }
}

export function renderSynthSpectrumSvg(patch: SynthPatch): string {
  const bars = computePreviewSpectrum(patch);
  const eff = resolveEffectiveSynthParams(patch);
  const w = 320;
  const h = 92;
  const padX = 8;
  const padY = 8;
  const innerW = w - padX * 2;
  const innerH = h - padY * 2;
  const step = innerW / bars.length;

  const rects = bars
    .map((amp, i) => {
      const barH = Math.max(2, Math.round(amp * innerH));
      const x = (padX + i * step + 2).toFixed(1);
      const y = (h - padY - barH).toFixed(1);
      const bw = Math.max(4, step - 4).toFixed(1);
      return `<rect class="synth-spec-bar" x="${x}" y="${y}" width="${bw}" height="${barH}" rx="2" data-spec-bar="${i + 1}"></rect>`;
    })
    .join("");

  // Log-mapped filter cutoff overlay
  const cutNorm = Math.max(
    0,
    Math.min(1, (Math.log10(Math.max(20, eff.filterCutoff)) - Math.log10(20)) / (Math.log10(20000) - Math.log10(20))),
  );
  const cutX = padX + cutNorm * innerW;
  const qPeak = Math.min(22, (eff.filterQ - 0.5) * 2.2);
  let pathD = "";
  if (patch.filterType === "highpass") {
    pathD = `M ${padX} ${h - padY} L ${Math.max(padX, cutX - 18).toFixed(1)} ${h - padY} Q ${cutX.toFixed(1)} ${Math.max(padY, padY + 18 - qPeak).toFixed(1)} ${Math.min(w - padX, cutX + 14).toFixed(1)} ${padY + 14} L ${w - padX} ${padY + 14}`;
  } else if (patch.filterType === "bandpass") {
    pathD = `M ${padX} ${h - padY} Q ${Math.max(padX, cutX - 28).toFixed(1)} ${h - padY} ${cutX.toFixed(1)} ${Math.max(padY, padY + 16 - qPeak).toFixed(1)} Q ${Math.min(w - padX, cutX + 28).toFixed(1)} ${h - padY} ${w - padX} ${h - padY}`;
  } else if (patch.filterType === "notch") {
    pathD = `M ${padX} ${padY + 16} L ${cutX - 10} ${padY + 16} Q ${cutX} ${h + 35} ${cutX + 10} ${padY + 16} L ${w - padX} ${padY + 16}`;
  } else {
    pathD = `M ${padX} ${padY + 16} L ${Math.max(padX, cutX - 16).toFixed(1)} ${padY + 16} Q ${cutX.toFixed(1)} ${Math.max(padY, padY + 16 - qPeak).toFixed(1)} ${Math.min(w - padX, cutX + 22).toFixed(1)} ${h - padY} L ${w - padX} ${h - padY}`;
  }

  return `<svg class="synth-spectrum-svg" data-synth-spectrum-svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Harmonic spectrum and filter cutoff preview">
    <line class="synth-spec-grid" x1="${padX}" y1="${h - padY}" x2="${w - padX}" y2="${h - padY}"></line>
    ${rects}
    <path class="synth-spec-filter" d="${pathD}" fill="none"></path>
  </svg>`;
}

export function renderSynthAdsrSvg(env: SynthAdsr, kind: "amp" | "filter"): string {
  const w = 180;
  const h = 56;
  const pad = 6;
  const iw = w - pad * 2;
  const ih = h - pad * 2;
  const totalT = Math.max(0.2, env.attack + env.decay + 0.35 + env.release);
  const x0 = pad;
  const xA = x0 + (env.attack / totalT) * iw;
  const xD = xA + (env.decay / totalT) * iw;
  const xS = xD + (0.35 / totalT) * iw;
  const xR = Math.min(w - pad, xS + (env.release / totalT) * iw);
  const yBot = h - pad;
  const yTop = pad + 2;
  const ySus = yBot - env.sustain * (ih - 2);
  const d = `M ${x0.toFixed(1)} ${yBot} L ${xA.toFixed(1)} ${yTop} L ${xD.toFixed(1)} ${ySus.toFixed(1)} L ${xS.toFixed(1)} ${ySus.toFixed(1)} L ${xR.toFixed(1)} ${yBot}`;
  return `<svg class="synth-env-svg" data-synth-env-svg="${kind}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${kind === "amp" ? "Amp" : "Filter"} envelope shape">
    <path class="synth-env-path" d="${d}" fill="none"></path>
  </svg>`;
}

function renderMacrosSection(patch: SynthPatch, trackId: string): string {
  const explanations = explainSynthMacros(patch);
  const cards = explanations
    .map((m) => {
      const pct = Math.max(0, Math.min(100, m.value));
      const fillLeft = Math.min(50, pct);
      const fillWidth = Math.abs(pct - 50);
      const deltas = m.targets
        .map(
          (t) =>
            `<div class="synth-macro-pill" data-synth-macro-delta="${esc(m.id)}:${esc(t.param)}">
              <span class="synth-macro-pill-label">${esc(t.label)}</span>
              <span class="synth-macro-pill-val">${esc(t.formattedEffective)}</span>
              <span class="synth-macro-pill-delta ${t.delta > 0.0001 ? "is-pos" : t.delta < -0.0001 ? "is-neg" : ""}">${esc(t.formattedDelta)}</span>
            </div>`,
        )
        .join("");

      return `<div class="synth-macro-card" data-synth-macro-card="${esc(m.id)}">
        <div class="synth-macro-head">
          <label class="synth-macro-title" for="synth-macro-${esc(trackId)}-${esc(m.id)}">${esc(m.label)}</label>
          <div class="synth-macro-head-right">
            <output class="synth-mono-val" data-synth-macro-output="${esc(m.id)}">${m.value}</output>
            <button type="button" class="synth-mini-btn" data-act="synth-macro-reset" data-track="${esc(trackId)}" data-synth-macro="${esc(m.id)}" title="Reset ${esc(m.label)} to neutral (50)">50</button>
          </div>
        </div>
        <div class="synth-macro-bar-wrap">
          <div class="synth-macro-center-tick" aria-hidden="true"></div>
          <div class="synth-macro-fill" style="left:${fillLeft}%;width:${fillWidth}%" aria-hidden="true"></div>
          <input id="synth-macro-${esc(trackId)}-${esc(m.id)}" class="synth-slider" type="range" min="0" max="100" step="1" value="${m.value}" data-synth-macro="${esc(m.id)}" data-track="${esc(trackId)}" aria-label="${esc(m.label)} macro" ${m.targets.length ? "" : "disabled"} />
        </div>
        <div class="synth-macro-targets" data-synth-macro-targets="${esc(m.id)}">${deltas || "Choose a wavetable, add unison voices or route LFO 1 in free mode."}</div>
      </div>`;
    })
    .join("");

  return `<div class="synth-panel synth-macros-panel" data-synth-panel="macros">
    <div class="synth-macros-intro">
      <span>Macros apply non-destructive bipolar offsets from neutral <strong>50</strong>. The numbers show effective values and total changes including other macros.</span>
      <button type="button" class="synth-mini-btn" data-act="synth-macros-reset-all" data-track="${esc(trackId)}">Reset All Macros</button>
    </div>
    <div class="synth-macro-grid">${cards}</div>
  </div>`;
}

function renderOscSection(patch: SynthPatch, trackId: string): string {
  const modeBtns = SYNTH_MODES.map(
    (m) =>
      `<button type="button" class="synth-seg-btn ${patch.mode === m ? "is-active" : ""}" data-act="synth-set-mode" data-track="${esc(trackId)}" data-synth-mode="${m}" aria-pressed="${patch.mode === m ? "true" : "false"}">${esc(modeLabel(m))}</button>`,
  ).join("");

  let modeControls = "";
  const waveOpts = (sel: string) =>
      SUB_OSC_WAVES.map((w) => `<option value="${w}" ${sel === w ? "selected" : ""}>${w.toUpperCase()}</option>`).join("");
  const pulse = patch.osc1Wave === "pwm" || patch.osc2Wave === "pwm"
    ? `<div class="synth-field"><label>Pulse width (both)</label><input type="range" min="0.08" max="0.92" step="0.01" value="${patch.osc1Pw}" aria-label="Pulse width (both)" data-synth-param="osc1Pw" data-track="${esc(trackId)}" /><output data-synth-param-out="osc1Pw">${Math.round(patch.osc1Pw * 100)}%</output></div>` : "";
  const secondTune = `<div class="synth-field"><label>Osc 2 Semi</label><input type="range" min="-24" max="24" step="1" value="${patch.osc2Semi}" aria-label="Osc 2 Semi" data-synth-param="osc2Semi" data-track="${esc(trackId)}" /><output data-synth-param-out="osc2Semi">${patch.osc2Semi} st</output></div>`;
  if (patch.mode === "subtractive") {
    modeControls = `<div class="synth-two-col">
      <div class="synth-card">
        <div class="synth-card-title">Oscillator 1</div>
        <div class="synth-field"><label>Wave</label><select aria-label="Wave" data-synth-param="osc1Wave" data-track="${esc(trackId)}">${waveOpts(patch.osc1Wave)}</select></div>
        <div class="synth-field"><label>Level</label><input type="range" min="0" max="1" step="0.01" value="${patch.osc1Level}" aria-label="Level" data-synth-param="osc1Level" data-track="${esc(trackId)}" /><output data-synth-param-out="osc1Level">${Math.round(patch.osc1Level * 100)}%</output></div>
        <div class="synth-field"><label>Semi</label><input type="range" min="-24" max="24" step="1" value="${patch.osc1Semi}" aria-label="Semi" data-synth-param="osc1Semi" data-track="${esc(trackId)}" /><output data-synth-param-out="osc1Semi">${patch.osc1Semi} st</output></div>
        <div class="synth-field"><label>Fine</label><input type="range" min="-100" max="100" step="1" value="${patch.osc1Cents}" aria-label="Fine" data-synth-param="osc1Cents" data-track="${esc(trackId)}" /><output data-synth-param-out="osc1Cents">${patch.osc1Cents} ct</output></div>
        ${pulse}
      </div>
      <div class="synth-card">
        <div class="synth-card-title">Oscillator 2, Sub &amp; Noise</div>
        <div class="synth-field"><label>Osc 2 Wave</label><select aria-label="Osc 2 Wave" data-synth-param="osc2Wave" data-track="${esc(trackId)}">${waveOpts(patch.osc2Wave)}</select></div>
        <div class="synth-field"><label>Osc 2 Level</label><input type="range" min="0" max="1" step="0.01" value="${patch.osc2Level}" aria-label="Osc 2 Level" data-synth-param="osc2Level" data-track="${esc(trackId)}" /><output data-synth-param-out="osc2Level">${Math.round(patch.osc2Level * 100)}%</output></div>
        <div class="synth-field"><label>Osc 2 Detune</label><input type="range" min="-100" max="100" step="1" value="${patch.osc2Cents}" aria-label="Osc 2 Detune" data-synth-param="osc2Cents" data-track="${esc(trackId)}" /><output data-synth-param-out="osc2Cents">${patch.osc2Cents} ct</output></div>
        ${secondTune}
        <div class="synth-field"><label>Sub octave</label><select aria-label="Sub octave" data-synth-param="subOctave" data-track="${esc(trackId)}"><option value="-1" ${patch.subOctave === -1 ? "selected" : ""}>−1</option><option value="-2" ${patch.subOctave === -2 ? "selected" : ""}>−2</option></select></div>
        <div class="synth-field"><label>Sub Level</label><input type="range" min="0" max="1" step="0.01" value="${patch.subLevel}" aria-label="Sub Level" data-synth-param="subLevel" data-track="${esc(trackId)}" /><output data-synth-param-out="subLevel">${Math.round(patch.subLevel * 100)}%</output></div>
        <div class="synth-field"><label>Noise</label><input type="range" min="0" max="1" step="0.01" value="${patch.noiseLevel}" aria-label="Noise" data-synth-param="noiseLevel" data-track="${esc(trackId)}" /><output data-synth-param-out="noiseLevel">${Math.round(patch.noiseLevel * 100)}%</output></div>
        <div class="synth-field"><label>Analog Drift</label><input type="range" min="0" max="1" step="0.01" value="${patch.analogDrift}" aria-label="Analog Drift" data-synth-param="analogDrift" data-track="${esc(trackId)}" /><output data-synth-param-out="analogDrift">${Math.round(patch.analogDrift * 100)}%</output></div>
      </div>
    </div>`;
  } else if (patch.mode === "wavetable") {
    const bankOpts = WAVETABLE_BANKS.map(
      (b) => `<option value="${b}" ${patch.wtBank === b ? "selected" : ""}>${esc(bankLabel(b))}</option>`,
    ).join("");
    modeControls = `<div class="synth-card">
      <div class="synth-card-title">Band-Limited Wavetable Oscillator</div>
      <div class="synth-field"><label>Table Bank</label><select aria-label="Table Bank" data-synth-param="wtBank" data-track="${esc(trackId)}">${bankOpts}</select></div>
      <div class="synth-field"><label>Morph Position</label><input type="range" min="0" max="1" step="0.01" value="${patch.wtPos}" aria-label="Morph Position" data-synth-param="wtPos" data-track="${esc(trackId)}" /><output data-synth-param-out="wtPos">${Math.round(patch.wtPos * 100)}%</output></div>
      <div class="synth-field"><label>Harmonic Warp</label><input type="range" min="0" max="1" step="0.01" value="${patch.wtWarp}" aria-label="Harmonic Warp" data-synth-param="wtWarp" data-track="${esc(trackId)}" /><output data-synth-param-out="wtWarp">${Math.round(patch.wtWarp * 100)}%</output></div>
        <div class="synth-field"><label>Osc 2 Wave</label><select aria-label="Osc 2 Wave" data-synth-param="osc2Wave" data-track="${esc(trackId)}">${waveOpts(patch.osc2Wave)}</select></div>
        <div class="synth-field"><label>Osc 2 Detune</label><input type="range" min="-100" max="100" step="1" value="${patch.osc2Cents}" aria-label="Osc 2 Detune" data-synth-param="osc2Cents" data-track="${esc(trackId)}" /><output data-synth-param-out="osc2Cents">${patch.osc2Cents} ct</output></div>
      ${secondTune}
      ${patch.osc2Wave === "pwm" ? pulse : ""}
      <div class="synth-field"><label>Support Osc 2</label><input type="range" min="0" max="1" step="0.01" value="${patch.osc2Level}" aria-label="Support Osc 2" data-synth-param="osc2Level" data-track="${esc(trackId)}" /><output data-synth-param-out="osc2Level">${Math.round(patch.osc2Level * 100)}%</output></div>
      <div class="synth-field"><label>Air / Noise</label><input type="range" min="0" max="1" step="0.01" value="${patch.noiseLevel}" aria-label="Air / Noise" data-synth-param="noiseLevel" data-track="${esc(trackId)}" /><output data-synth-param-out="noiseLevel">${Math.round(patch.noiseLevel * 100)}%</output></div>
    </div>`;
  } else if (patch.mode === "fm") {
    const algoOpts = FM_ALGORITHMS.map(
      (a) => `<option value="${a}" ${patch.fmAlgorithm === a ? "selected" : ""}>${a === "series" ? "Series (Mod2 → Mod1 → Carrier)" : "Parallel (Mod1 + Mod2 → Carrier)"}</option>`,
    ).join("");
    modeControls = `<div class="synth-card">
      <div class="synth-card-title">Three-operator FM</div>
      <div class="synth-field"><label>Algorithm</label><select aria-label="Algorithm" data-synth-param="fmAlgorithm" data-track="${esc(trackId)}">${algoOpts}</select></div>
      <div class="synth-field"><label>Mod 1 Ratio</label><input type="range" min="0.25" max="12" step="0.25" value="${patch.fmRatio1}" aria-label="Mod 1 Ratio" data-synth-param="fmRatio1" data-track="${esc(trackId)}" /><output data-synth-param-out="fmRatio1">${patch.fmRatio1.toFixed(2)}x</output></div>
      <div class="synth-field"><label>Mod 1 Index</label><input type="range" min="0" max="12" step="0.1" value="${patch.fmIndex1}" aria-label="Mod 1 Index" data-synth-param="fmIndex1" data-track="${esc(trackId)}" /><output data-synth-param-out="fmIndex1">${patch.fmIndex1.toFixed(1)}</output></div>
      <div class="synth-field"><label>Mod 2 Ratio</label><input type="range" min="0.25" max="12" step="0.25" value="${patch.fmRatio2}" aria-label="Mod 2 Ratio" data-synth-param="fmRatio2" data-track="${esc(trackId)}" /><output data-synth-param-out="fmRatio2">${patch.fmRatio2.toFixed(2)}x</output></div>
      <div class="synth-field"><label>Mod 2 Index</label><input type="range" min="0" max="12" step="0.1" value="${patch.fmIndex2}" aria-label="Mod 2 Index" data-synth-param="fmIndex2" data-track="${esc(trackId)}" /><output data-synth-param-out="fmIndex2">${patch.fmIndex2.toFixed(1)}</output></div>
      <div class="synth-field"><label>Feedback</label><input type="range" min="0" max="0.85" step="0.01" value="${patch.fmFeedback}" aria-label="Feedback" data-synth-param="fmFeedback" data-track="${esc(trackId)}" /><output data-synth-param-out="fmFeedback">${Math.round(patch.fmFeedback * 100)}%</output></div>
      <div class="synth-field"><label>Mod Decay</label><input type="range" min="0.02" max="4" step="0.02" value="${patch.fmModDecay}" aria-label="Mod Decay" data-synth-param="fmModDecay" data-track="${esc(trackId)}" /><output data-synth-param-out="fmModDecay">${patch.fmModDecay.toFixed(2)} s</output></div>
    </div>`;
  } else {
    const partialSliders = patch.additivePartials
      .map(
        (val, i) =>
          `<div class="synth-harm-col">
            <input class="synth-harm-slider" type="range" min="0" max="1" step="0.01" value="${val}" data-synth-harmonic="${i + 1}" data-track="${esc(trackId)}" aria-label="Harmonic partial ${i + 1}" />
            <span class="synth-harm-label">${i + 1}</span>
          </div>`,
      )
      .join("");
    modeControls = `<div class="synth-card">
      <div class="synth-card-title-row">
        <span class="synth-card-title">Additive 16-Partial Bank</span>
        <div class="synth-harm-presets">
          ${(["saw", "square", "odd", "organ", "bell", "reset"] as const)
            .map(
              (s) =>
                `<button type="button" class="synth-mini-btn" data-act="synth-harm-preset" data-track="${esc(trackId)}" data-harm-shape="${s}">${s}</button>`,
            )
            .join("")}
        </div>
      </div>
      <div class="synth-harm-grid">${partialSliders}</div>
      <div class="synth-two-col">
        <div class="synth-field"><label>Spectral Tilt</label><input type="range" min="-1" max="1" step="0.02" value="${patch.additiveTilt}" aria-label="Spectral Tilt" data-synth-param="additiveTilt" data-track="${esc(trackId)}" /><output data-synth-param-out="additiveTilt">${patch.additiveTilt.toFixed(2)}</output></div>
        <div class="synth-field"><label>Odd / Even</label><input type="range" min="-1" max="1" step="0.02" value="${patch.additiveEvenOdd}" aria-label="Odd / Even" data-synth-param="additiveEvenOdd" data-track="${esc(trackId)}" /><output data-synth-param-out="additiveEvenOdd">${patch.additiveEvenOdd.toFixed(2)}</output></div>
      </div>
    </div>`;
  }

  return `<div class="synth-panel" data-synth-panel="osc">
    <div class="synth-mode-bar" role="group" aria-label="Synth engine mode">${modeBtns}</div>
    <div class="synth-spec-box">
      <div class="synth-spec-caption"><span>Estimated harmonic shape · Filter sketch</span><span class="synth-mono-val">${esc(modeLabel(patch.mode))}</span></div>
      ${renderSynthSpectrumSvg(patch)}
    </div>
    ${modeControls}
    ${patch.mode !== "subtractive" ? `<div class="synth-card">
        <div class="synth-card-title">Main oscillator</div>
        <div class="synth-field"><label>Level</label><input type="range" min="0" max="1" step="0.01" value="${patch.osc1Level}" aria-label="Level" data-synth-param="osc1Level" data-track="${esc(trackId)}" /><output data-synth-param-out="osc1Level">${Math.round(patch.osc1Level * 100)}%</output></div>
        <div class="synth-field"><label>Semi</label><input type="range" min="-24" max="24" step="1" value="${patch.osc1Semi}" aria-label="Semi" data-synth-param="osc1Semi" data-track="${esc(trackId)}" /><output data-synth-param-out="osc1Semi">${patch.osc1Semi} st</output></div>
        <div class="synth-field"><label>Fine</label><input type="range" min="-100" max="100" step="1" value="${patch.osc1Cents}" aria-label="Fine" data-synth-param="osc1Cents" data-track="${esc(trackId)}" /><output data-synth-param-out="osc1Cents">${patch.osc1Cents} ct</output></div>
        <div class="synth-field"><label>Analog Drift</label><input type="range" min="0" max="1" step="0.01" value="${patch.analogDrift}" aria-label="Analog Drift" data-synth-param="analogDrift" data-track="${esc(trackId)}" /><output data-synth-param-out="analogDrift">${Math.round(patch.analogDrift * 100)}%</output></div>
        ${patch.mode !== "wavetable" ? `<div class="synth-field"><label>Noise</label><input type="range" min="0" max="1" step="0.01" value="${patch.noiseLevel}" aria-label="Noise" data-synth-param="noiseLevel" data-track="${esc(trackId)}" /><output data-synth-param-out="noiseLevel">${Math.round(patch.noiseLevel * 100)}%</output></div>` : ""}
    </div>` : ""}
  </div>`;
}

function renderFilterEnvSection(patch: SynthPatch, trackId: string): string {
  const fTypes = SYNTH_FILTER_TYPES.map(
    (t) => `<option value="${t}" ${patch.filterType === t ? "selected" : ""}>${t.toUpperCase()}</option>`,
  ).join("");
  return `<div class="synth-panel" data-synth-panel="filter-env">
    <div class="synth-card">
      <div class="synth-card-title">Multimode Resonant Filter</div>
      <div class="synth-two-col">
        <div class="synth-field"><label>Type</label><select aria-label="Type" data-synth-param="filterType" data-track="${esc(trackId)}">${fTypes}</select></div>
        <div class="synth-field"><label>Cutoff</label><input type="range" min="20" max="20000" step="10" value="${Math.round(patch.filterCutoff)}" aria-label="Cutoff" data-synth-param="filterCutoff" data-track="${esc(trackId)}" /><output data-synth-param-out="filterCutoff">${Math.round(patch.filterCutoff)} Hz</output></div>
        <div class="synth-field"><label>Resonance Q</label><input type="range" min="0.3" max="18" step="0.1" value="${patch.filterQ}" aria-label="Resonance Q" data-synth-param="filterQ" data-track="${esc(trackId)}" /><output data-synth-param-out="filterQ">${patch.filterQ.toFixed(1)}</output></div>
        <div class="synth-field"><label>Env Depth</label><input type="range" min="-1" max="1" step="0.02" value="${patch.filterEnvAmount}" aria-label="Env Depth" data-synth-param="filterEnvAmount" data-track="${esc(trackId)}" /><output data-synth-param-out="filterEnvAmount">${Math.round(patch.filterEnvAmount * 100)}%</output></div>
        <div class="synth-field"><label>Key Track</label><input type="range" min="0" max="1" step="0.02" value="${patch.filterKeyTrack}" aria-label="Key Track" data-synth-param="filterKeyTrack" data-track="${esc(trackId)}" /><output data-synth-param-out="filterKeyTrack">${Math.round(patch.filterKeyTrack * 100)}%</output></div>
        <div class="synth-field"><label>Drive</label><input type="range" min="0" max="1" step="0.02" value="${patch.filterDrive}" aria-label="Drive" data-synth-param="filterDrive" data-track="${esc(trackId)}" /><output data-synth-param-out="filterDrive">${Math.round(patch.filterDrive * 100)}%</output></div>
      </div>
    </div>
    <div class="synth-two-col">
      <div class="synth-card">
        <div class="synth-card-title-row"><span class="synth-card-title">Amp Envelope</span>${renderSynthAdsrSvg(patch.ampEnv, "amp")}</div>
        <div class="synth-field"><label>Attack</label><input type="range" min="0.001" max="5" step="0.001" value="${patch.ampEnv.attack}" aria-label="Amp Attack" data-synth-param="ampEnv.attack" data-track="${esc(trackId)}" /><output data-synth-param-out="ampEnv.attack">${patch.ampEnv.attack.toFixed(3)} s</output></div>
        <div class="synth-field"><label>Decay</label><input type="range" min="0.005" max="8" step="0.005" value="${patch.ampEnv.decay}" aria-label="Amp Decay" data-synth-param="ampEnv.decay" data-track="${esc(trackId)}" /><output data-synth-param-out="ampEnv.decay">${patch.ampEnv.decay.toFixed(2)} s</output></div>
        <div class="synth-field"><label>Sustain</label><input type="range" min="0" max="1" step="0.01" value="${patch.ampEnv.sustain}" aria-label="Amp Sustain" data-synth-param="ampEnv.sustain" data-track="${esc(trackId)}" /><output data-synth-param-out="ampEnv.sustain">${Math.round(patch.ampEnv.sustain * 100)}%</output></div>
        <div class="synth-field"><label>Release</label><input type="range" min="0.005" max="8" step="0.005" value="${patch.ampEnv.release}" aria-label="Amp Release" data-synth-param="ampEnv.release" data-track="${esc(trackId)}" /><output data-synth-param-out="ampEnv.release">${patch.ampEnv.release.toFixed(2)} s</output></div>
      </div>
      <div class="synth-card">
        <div class="synth-card-title-row"><span class="synth-card-title">Filter Envelope</span>${renderSynthAdsrSvg(patch.filterEnv, "filter")}</div>
        <div class="synth-field"><label>Attack</label><input type="range" min="0.001" max="5" step="0.001" value="${patch.filterEnv.attack}" aria-label="Filter Attack" data-synth-param="filterEnv.attack" data-track="${esc(trackId)}" /><output data-synth-param-out="filterEnv.attack">${patch.filterEnv.attack.toFixed(3)} s</output></div>
        <div class="synth-field"><label>Decay</label><input type="range" min="0.005" max="8" step="0.005" value="${patch.filterEnv.decay}" aria-label="Filter Decay" data-synth-param="filterEnv.decay" data-track="${esc(trackId)}" /><output data-synth-param-out="filterEnv.decay">${patch.filterEnv.decay.toFixed(2)} s</output></div>
        <div class="synth-field"><label>Sustain</label><input type="range" min="0" max="1" step="0.01" value="${patch.filterEnv.sustain}" aria-label="Filter Sustain" data-synth-param="filterEnv.sustain" data-track="${esc(trackId)}" /><output data-synth-param-out="filterEnv.sustain">${Math.round(patch.filterEnv.sustain * 100)}%</output></div>
        <div class="synth-field"><label>Release</label><input type="range" min="0.005" max="8" step="0.005" value="${patch.filterEnv.release}" aria-label="Filter Release" data-synth-param="filterEnv.release" data-track="${esc(trackId)}" /><output data-synth-param-out="filterEnv.release">${patch.filterEnv.release.toFixed(2)} s</output></div>
      </div>
    </div>
  </div>`;
}

function renderModSection(patch: SynthPatch, trackId: string): string {
  const renderLfoCard = (num: 1 | 2) => {
    const key = num === 1 ? "lfo1" : "lfo2";
    const lfo = patch[key];
    return `<div class="synth-card" data-synth-lfo="${num}">
      <div class="synth-card-title">LFO ${num}</div>
      <div class="synth-field"><label>Shape</label><select aria-label="LFO ${num} Shape" data-synth-param="${key}.waveform" data-track="${esc(trackId)}">${LFO_WAVEFORMS.map((w) => `<option value="${w}" ${lfo.waveform === w ? "selected" : ""}>${w}</option>`).join("")}</select></div>
      <div class="synth-field"><label>Restart on note</label><input type="checkbox" ${lfo.retrigger ? "checked" : ""} aria-label="LFO ${num} Restart on note" data-synth-param="${key}.retrigger" data-track="${esc(trackId)}" /></div>
      <div class="synth-field"><label>Tempo Sync</label><input type="checkbox" ${lfo.sync ? "checked" : ""} aria-label="LFO ${num} Tempo Sync" data-synth-param="${key}.sync" data-track="${esc(trackId)}" /></div>
      ${
        lfo.sync
          ? `<div class="synth-field"><label>Division</label><select aria-label="LFO ${num} Division" data-synth-param="${key}.syncDiv" data-track="${esc(trackId)}">${LFO_SYNC_DIVS.map((d) => `<option value="${d}" ${lfo.syncDiv === d ? "selected" : ""}>${d}</option>`).join("")}</select></div>`
          : `<div class="synth-field"><label>Rate</label><input type="range" min="0.05" max="25" step="0.01" value="${lfo.rateHz}" aria-label="LFO ${num} Rate" data-synth-param="${key}.rateHz" data-track="${esc(trackId)}" /><output data-synth-param-out="${key}.rateHz">${lfo.rateHz.toFixed(2)} Hz</output></div>`
      }
      <div class="synth-field"><label>Fade-In</label><input type="range" min="0" max="2" step="0.02" value="${lfo.delaySec}" aria-label="LFO ${num} Fade-In" data-synth-param="${key}.delaySec" data-track="${esc(trackId)}" /><output data-synth-param-out="${key}.delaySec">${lfo.delaySec.toFixed(2)} s</output></div>
    </div>`;
  };

  const rows = patch.modMatrix
    .map((r, i) => {
      const pct = Math.round(r.depth * 100);
      const dormant = !supportsModRoute(patch, r.source, r.dest);
      const destinations = MOD_DESTINATIONS.map(d => {
        const inactive = !supportsModRoute(patch, r.source, d);
        return `<option value="${d}" ${r.dest === d ? "selected" : ""} ${inactive ? "disabled" : ""}>${d}${inactive ? " · inactive" : ""}</option>`;
      }).join("");
      return `<div class="synth-mod-row ${r.bypass || dormant ? "is-bypassed" : ""}" data-synth-mod-row="${i}">
        <select data-synth-mod-source="${i}" data-track="${esc(trackId)}" aria-label="Mod route ${i + 1} source">${MOD_SOURCES.map((s) => `<option value="${s}" ${r.source === s ? "selected" : ""}>${s}</option>`).join("")}</select>
        <span class="synth-mod-arrow" aria-hidden="true">→</span>
        <select data-synth-mod-dest="${i}" data-track="${esc(trackId)}" aria-label="Mod route ${i + 1} destination">${destinations}</select>
        <input type="range" min="-100" max="100" step="1" value="${pct}" data-synth-mod-depth="${i}" data-track="${esc(trackId)}" aria-label="Mod route ${i + 1} depth" />
        <output class="synth-mono-val" data-synth-mod-depth-out="${i}">${pct >= 0 ? "+" : ""}${pct}%</output>
        <button type="button" class="synth-mini-btn" data-act="synth-mod-reset" data-track="${esc(trackId)}" data-mod-row="${i}" title="Reset route">Reset</button>
      </div>`;
    })
    .join("");

  return `<div class="synth-panel" data-synth-panel="mod">
    <div class="synth-two-col">${renderLfoCard(1)}${renderLfoCard(2)}</div>
    <div class="synth-card" data-synth-mod-matrix>
      <div class="synth-card-title-row">
        <span class="synth-card-title">Bipolar Modulation Matrix (${patch.modMatrix.length}/${MAX_MOD_ROUTES})</span>
        <div class="synth-harm-presets">
          <button type="button" class="synth-mini-btn" data-act="synth-mod-add" data-track="${esc(trackId)}" ${patch.modMatrix.length >= MAX_MOD_ROUTES ? "disabled" : ""}>+ Add Route</button>
          <button type="button" class="synth-mini-btn" data-act="synth-mod-reset-all" data-track="${esc(trackId)}">Reset Matrix</button>
        </div>
      </div>
      <p class="synth-empty-note">Mod wheel and channel pressure are sampled at note-on. Inactive destinations depend on the engine, unison and LFO sync. Route a non-LFO source to a free rate.</p>
      <div class="synth-mod-list">${rows || `<div class="synth-empty-note">No modulation routes active. Click + Add Route to connect LFOs, envelopes, or velocity.</div>`}</div>
    </div>
  </div>`;
}

function renderPlaySection(patch: SynthPatch, trackId: string): string {
  const vmOpts = SYNTH_VOICE_MODES.map(
    (m) => `<option value="${m}" ${patch.voiceMode === m ? "selected" : ""}>${m.toUpperCase()}</option>`,
  ).join("");
  return `<div class="synth-panel" data-synth-panel="play">
    <div class="synth-two-col">
      <div class="synth-card">
        <div class="synth-card-title">Voice Allocation &amp; Glide</div>
        <div class="synth-field"><label>Voice Mode</label><select aria-label="Voice Mode" data-synth-param="voiceMode" data-track="${esc(trackId)}">${vmOpts}</select></div>
        <div class="synth-field"><label>Max Polyphony</label><input type="range" min="1" max="16" step="1" value="${patch.maxPolyphony}" aria-label="Max Polyphony" data-synth-param="maxPolyphony" data-track="${esc(trackId)}" ${patch.voiceMode !== "poly" ? "disabled" : ""} /><output data-synth-param-out="maxPolyphony">${patch.voiceMode === "poly" ? patch.maxPolyphony : 1}</output></div>
        <div class="synth-field"><label>Glide / Portamento</label><input type="range" min="0" max="500" step="5" value="${patch.glideMs}" aria-label="Glide / Portamento" data-synth-param="glideMs" ${patch.voiceMode === "poly" ? "disabled" : ""} data-track="${esc(trackId)}" /><output data-synth-param-out="glideMs">${Math.round(patch.glideMs)} ms</output></div>
        <div class="synth-field"><label>Master Gain</label><input type="range" min="0.05" max="1.2" step="0.01" value="${patch.masterGain}" aria-label="Master Gain" data-synth-param="masterGain" data-track="${esc(trackId)}" /><output data-synth-param-out="masterGain">${Math.round(patch.masterGain * 100)}%</output></div>
      </div>
      <div class="synth-card">
        <div class="synth-card-title">Unison &amp; Velocity</div>
        <div class="synth-field"><label>Unison Voices</label><input type="range" min="1" max="4" step="1" value="${patch.unisonVoices}" aria-label="Unison Voices" data-synth-param="unisonVoices" data-track="${esc(trackId)}" /><output data-synth-param-out="unisonVoices">${patch.unisonVoices}</output></div>
        <div class="synth-field"><label>Unison Detune</label><input type="range" min="0" max="50" step="1" value="${patch.unisonDetune}" aria-label="Unison Detune" data-synth-param="unisonDetune" data-track="${esc(trackId)}" /><output data-synth-param-out="unisonDetune">${Math.round(patch.unisonDetune)} ct</output></div>
        <div class="synth-field"><label>Stereo Spread</label><input type="range" min="0" max="1" step="0.02" value="${patch.unisonSpread}" aria-label="Stereo Spread" data-synth-param="unisonSpread" data-track="${esc(trackId)}" /><output data-synth-param-out="unisonSpread">${Math.round(patch.unisonSpread * 100)}%</output></div>
        <div class="synth-field"><label>Vel → Amp</label><input type="range" min="0" max="1" step="0.02" value="${patch.velToAmp}" aria-label="Vel → Amp" data-synth-param="velToAmp" data-track="${esc(trackId)}" /><output data-synth-param-out="velToAmp">${Math.round(patch.velToAmp * 100)}%</output></div>
        <div class="synth-field"><label>Vel → Filter</label><input type="range" min="0" max="1" step="0.02" value="${patch.velToFilter}" aria-label="Vel → Filter" data-synth-param="velToFilter" data-track="${esc(trackId)}" /><output data-synth-param-out="velToFilter">${Math.round(patch.velToFilter * 100)}%</output></div>
      </div>
    </div>
  </div>`;
}

export function renderSynthPatchEditor(opts: SynthPatchUiOptions): string {
  const { trackId, trackName, patch, section, userPatches } = opts;

  const attached = opts.attached !== false;
  const factoryOpts = SYNTH_FACTORY_PRESETS.map(
    (p) =>
      `<option value="${esc(p.id)}" ${attached && patch.presetId === p.id ? "selected" : ""}>${esc(p.name)} (${esc(p.category)})</option>`,
  ).join("");
  const userOpts = userPatches
    .map(
      (p) =>
        `<option value="${esc(p.id)}" ${attached && patch.presetId === p.id ? "selected" : ""}>${esc(p.name)}</option>`,
    )
    .join("");

  const tabs: { id: SynthEditorSection; label: string }[] = [
    { id: "macros", label: "Macros" },
    { id: "osc", label: "Oscillator" },
    { id: "filter-env", label: "Filter & Env" },
    { id: "mod", label: "LFO & Mod" },
    { id: "play", label: "Playability" },
  ];

  const tabBar = tabs
    .map(
      (t) =>
        `<button type="button" role="tab" class="synth-tab-btn ${section === t.id ? "is-active" : ""}" data-act="synth-section-tab" data-track="${esc(trackId)}" data-synth-section="${t.id}" data-synth-tab-btn="${t.id}" aria-selected="${section === t.id ? "true" : "false"}">${esc(t.label)}</button>`,
    )
    .join("");

  let body = "";
  if (section === "macros") body = renderMacrosSection(patch, trackId);
  else if (section === "osc") body = renderOscSection(patch, trackId);
  else if (section === "filter-env") body = renderFilterEnvSection(patch, trackId);
  else if (section === "mod") body = renderModSection(patch, trackId);
  else body = renderPlaySection(patch, trackId);

  return `<section class="synth-editor" data-synth-editor data-track="${esc(trackId)}" aria-label="${esc(trackName)} Synth Patch Editor">
    <div class="synth-toolbar">
      <div class="synth-toolbar-left">
        <span class="synth-engine-badge" data-synth-mode-badge>${esc(modeLabel(patch.mode))}</span>
        <select class="synth-preset-select" data-synth-preset-select data-track="${esc(trackId)}" aria-label="Synth preset">
          ${!attached ? '<option value="" selected disabled>Choose a synth preset…</option>' : ""}
          ${attached && !SYNTH_FACTORY_PRESETS.some(p => p.id === patch.presetId) && !userPatches.some(p => p.id === patch.presetId) ? `<option value="" selected disabled>${esc(patch.name)} (on track)</option>` : ""}
          <optgroup label="Factory Presets">${factoryOpts}</optgroup>
          ${userOpts ? `<optgroup label="User Patches">${userOpts}</optgroup>` : ""}
        </select>
        <span class="synth-dirty-pill" data-synth-dirty="${patch.dirty ? "true" : "false"}">${!attached ? "Preview" : patch.dirty ? "Modified" : "Saved"}</span>
      </div>
      <div class="synth-toolbar-actions">
        <button type="button" class="synth-btn synth-btn-primary" data-act="synth-audition" data-track="${esc(trackId)}">▶ Audition</button>
        <button type="button" class="synth-btn" data-act="synth-save-patch" data-track="${esc(trackId)}">Save Patch</button>
        <button type="button" class="synth-btn" data-act="synth-dup-to-track" data-track="${esc(trackId)}">Duplicate Track</button>
        <button type="button" class="synth-btn" data-act="synth-revert-patch" data-track="${esc(trackId)}" ${attached ? "" : "disabled"}>Revert</button>
        <button type="button" class="synth-btn" data-act="midi-panic" title="Stop all sounding notes">Panic</button>
      </div>
    </div>
    ${attached ? "" : `<div class="synth-macros-intro">
      <span>Audition Warm Keys without changing this track. Choosing or editing a patch replaces its instrument.</span>
      <button type="button" class="synth-btn" data-act="synth-create-track">+ New Synth Track</button>
    </div>`}
    <div class="synth-tabs" role="tablist" aria-label="Synth editor sections">${tabBar}</div>
    ${body}
  </section>`;
}
