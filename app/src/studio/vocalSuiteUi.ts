/**
 * Wave 09: Pure, XSS-safe UI renderer for the Singer-First Vocal Production Suite.
 * Zero DOM dependencies — mounts inside the FX Rack dock as the 5th sub-tab ("Vocal").
 */

import {
  VOCAL_CHAIN_PRESETS,
  VOCAL_CHAIN_PRESET_IDS,
  VOCAL_HARMONY_INTERVALS,
  type VocalHarmonyPlan,
  type VocalSuiteSettings,
} from "../audio/vocalEffectsEngine.ts";
import {
  isPitchedFrameState,
  vocalMidiToNoteName,
  type VocalPitchTrace,
} from "../audio/vocalPitchEngine.ts";

export type VocalMicOwner = "none" | "sing-back" | "recording" | "vocal-monitor";

export interface VocalSuiteUiOptions {
  trackId: string;
  trackName: string;
  rawTakeId: string | null;
  keyRegions?: Array<{ id: string; label: string; key?: string }>;
  clipOptions?: {id: string; label: string; selected: boolean}[];
  settings: VocalSuiteSettings;
  trace: VocalPitchTrace | null;
  harmonyPlan: VocalHarmonyPlan | null;
  playheadSec: number;
  projectKey: string;
  projectMode: "major" | "minor";
  micOwner: VocalMicOwner;
  micError: { code: "denied" | "input-lost" | "unavailable"; message: string } | null;
  selectedFrameIndex: number | null;
  lastRenderSummary?: string | null;
}

function esc(s: string): string {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function ownerLabel(owner: VocalMicOwner): string {
  switch (owner) {
    case "sing-back":
      return "Mic: Owned by Sing-Back";
    case "recording":
      return "Mic: Owned by Recording";
    case "vocal-monitor":
      return "Mic: Owned by Vocal Monitor";
    default:
      return "Mic: Idle";
  }
}

function playheadX(trace: VocalPitchTrace, playheadSec: number): string {
  const fraction = (playheadSec - trace.startOffsetSeconds) * trace.sampleRate / Math.max(1, trace.sampleCount);
  return (38 + 594 * Math.max(0, Math.min(1, fraction))).toFixed(1);
}

export function updateVocalPlayhead(el: ParentNode, trace: VocalPitchTrace, playheadSec: number): void {
  const cursor = el.querySelector("[data-vocal-playhead]");
  if (!cursor) return;
  const x = playheadX(trace, playheadSec);
  cursor.setAttribute("x1", x);
  cursor.setAttribute("x2", x);
}

export function renderVocalPitchSvg(
  trace: VocalPitchTrace | null,
  playheadSec: number,
  overrides: Readonly<Record<number, boolean>>,
  selectedIndex: number | null = null,
): string {
  const viewW = 640;
  const viewH = 176;
  if (!trace || trace.frames.length === 0) {
    return `<svg class="vocal-pitch-svg" data-vocal-pitch-svg viewBox="0 0 ${viewW} ${viewH}" role="img" aria-label="Empty vocal pitch trace">
      <line x1="0" y1="${viewH / 2}" x2="${viewW}" y2="${viewH / 2}" class="vocal-grid-line" />
      <text x="${viewW / 2}" y="${viewH / 2 + 4}" text-anchor="middle" class="vocal-svg-empty">Record or import a vocal, then choose Analyze Take</text>
    </svg>`;
  }

  const durationSec = Math.max(1e-6, trace.sampleCount / Math.max(1, trace.sampleRate));
  const pitched = trace.frames.filter((f) => f.midi !== null);
  let minMidi = 48;
  let maxMidi = 72;
  if (pitched.length > 0) {
    let lo = Infinity;
    let hi = -Infinity;
    for (const f of pitched) {
      if (f.midi !== null) {
        lo = Math.min(lo, f.midi, f.targetMidi ?? f.midi);
        hi = Math.max(hi, f.midi, f.targetMidi ?? f.midi);
      }
    }
    minMidi = Math.floor(lo) - 2;
    maxMidi = Math.max(minMidi + 6, Math.ceil(hi) + 2);
  }
  const spanMidi = Math.max(1, maxMidi - minMidi);
  const leftPad = 38;
  const plotW = viewW - leftPad - 8;
  const toX = (tSec: number) => leftPad + Math.max(0, Math.min(1, tSec / durationSec)) * plotW;
  const toY = (midi: number) => viewH - 18 - ((midi - minMidi) / spanMidi) * (viewH - 32);

  const gridLines: string[] = [];
  const step = spanMidi > 16 ? 3 : 2;
  for (let m = minMidi; m <= maxMidi; m += step) {
    const y = toY(m).toFixed(1);
    gridLines.push(
      `<line x1="${leftPad}" y1="${y}" x2="${viewW - 8}" y2="${y}" class="vocal-grid-line" />` +
      `<text x="4" y="${(Number(y) + 3).toFixed(1)}" class="vocal-grid-label">${esc(vocalMidiToNoteName(m))}</text>`,
    );
  }

  // Downsample markers cleanly so SVG stays light even for long takes
  const stride = Math.max(1, Math.floor(trace.frames.length / 180));
  const markers: string[] = [];
  for (let i = 0; i < trace.frames.length; i++) {
    if (i % stride && i !== selectedIndex && !overrides[i]) continue;
    const f = trace.frames[i];
    const x = toX(f.timeSeconds);
    const xStr = x.toFixed(1);
    const isIntentional = Boolean(overrides[f.index]);
    const extraCls = isIntentional ? " is-intentional" : "";

    if (f.state === "silence") {
      markers.push(`<line data-kind="silence" x1="${(x - 2).toFixed(1)}" y1="${viewH - 8}" x2="${(x + 2).toFixed(1)}" y2="${viewH - 8}" class="vocal-m-silence" />`);
    } else if (f.state === "unvoiced") {
      markers.push(`<rect data-kind="unvoiced" x="${(x - 2.5).toFixed(1)}" y="${viewH - 15}" width="5" height="5" class="vocal-m-unvoiced" />`);
    } else if (f.midi !== null) {
      const y = toY(f.midi);
      const yStr = y.toFixed(1);
      if (f.targetMidi !== null && !isIntentional) {
        const targetY = toY(f.targetMidi).toFixed(1);
        markers.push(`<line x1="${xStr}" x2="${toX(f.timeSeconds + stride * trace.hopSize / trace.sampleRate).toFixed(1)}" y1="${targetY}" y2="${targetY}" stroke="currentColor" opacity="0.55" />`);
      }
      if (f.state === "vibrato") {
        markers.push(`<polygon data-kind="vibrato" points="${xStr},${(y - 4).toFixed(1)} ${(x + 4).toFixed(1)},${yStr} ${xStr},${(y + 4).toFixed(1)} ${(x - 4).toFixed(1)},${yStr}" class="vocal-m-vibrato${extraCls}" />`);
      } else if (f.state === "slide") {
        markers.push(`<path data-kind="slide" d="M ${(x - 3).toFixed(1)} ${(y + 2).toFixed(1)} L ${(x + 3).toFixed(1)} ${(y - 2).toFixed(1)}" class="vocal-m-slide${extraCls}" />`);
      } else {
        markers.push(`<circle data-kind="voiced" cx="${xStr}" cy="${yStr}" r="3" class="vocal-m-voiced${extraCls}" />`);
      }
      if (isIntentional) {
        markers.push(`<circle cx="${xStr}" cy="${yStr}" r="5.5" class="vocal-m-override-ring" />`);
      }
    }
  }

  const playX = playheadX(trace, playheadSec);
  const selected = selectedIndex === null ? null : trace.frames[selectedIndex];
  if (selected) {
    const x = toX(selected.timeSeconds).toFixed(1);
    markers.push(`<line x1="${x}" x2="${x}" y1="4" y2="${viewH - 4}" stroke="currentColor" stroke-dasharray="4 4" />`);
  }
  return `<svg class="vocal-pitch-svg" data-vocal-pitch-svg viewBox="0 0 ${viewW} ${viewH}" role="img" aria-label="Aligned vocal pitch trace">
    ${gridLines.join("")}
    ${markers.join("")}
    <line data-vocal-playhead x1="${playX}" y1="4" x2="${playX}" y2="${viewH - 4}" class="vocal-playhead" />
  </svg>`;
}

export function renderVocalSuitePanel(opts: VocalSuiteUiOptions): string {
  const { trackId, trackName, settings, trace, harmonyPlan, micOwner, micError } = opts;
  const pc = settings.pitchCorrection;
  const dbl = settings.doubler;
  const hrm = settings.harmony;

  const selectedFrame =
    trace && opts.selectedFrameIndex !== null
      ? trace.frames[opts.selectedFrameIndex] ?? null
      : trace?.frames.find((f) => isPitchedFrameState(f.state)) ?? trace?.frames[0] ?? null;

  const activeCents =
    selectedFrame?.centsError !== null && selectedFrame?.centsError !== undefined
      ? `${selectedFrame.centsError >= 0 ? "+" : ""}${selectedFrame.centsError.toFixed(1)} ct`
      : "—";
  const activeConf =
    selectedFrame !== null ? `${Math.round(selectedFrame.confidence * 100)}%` : "—";
  const activeNote = selectedFrame?.targetNote ?? "—";
  const selectedIdx = selectedFrame?.index ?? null;
  const isOverridden = selectedIdx !== null && Boolean(pc.overrides[selectedIdx]);

  const vibratoCount = trace ? trace.frames.filter((f) => f.state === "vibrato").length : 0;
  const slideCount = trace ? trace.frames.filter((f) => f.state === "slide").length : 0;
  const unvoicedCount = trace ? trace.frames.filter((f) => f.state === "unvoiced").length : 0;

  const clipSelect = opts.clipOptions?.length
    ? `<label>Take <select data-vocal-clip aria-label="Vocal take">${opts.clipOptions.map(c => `<option value="${esc(c.id)}"${c.selected ? " selected" : ""}>${esc(c.label)}</option>`).join("")}</select></label>` : "";
  const roots = [...new Set(["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B", settings.manualScaleRoot])];
  const regionControls = opts.keyRegions?.length ? `<details class="vocal-regions">
    <summary>Vocal key changes by chord clip</summary>
    <p>Song Key and harmony follow these changes for the duration of each clip. Manual Scale overrides pitch targets.</p>
    ${opts.keyRegions.map(region => `<label>${esc(region.label)}
      <select data-vocal-region="${esc(region.id)}">
        <option value="">Use song key</option>
        ${[...new Set([...roots.flatMap(root => [root + " major", root + " minor"]), ...(region.key ? [region.key] : [])])]
          .map(key => `<option${region.key === key ? " selected" : ""}>${esc(key)}</option>`).join("")}
      </select></label>`).join("")}
  </details>` : "";
  const manualScale = settings.targetMode !== "manual-scale" ? "" : `
    <select data-vocal-scale-root aria-label="Manual scale root">${roots.map(r => `<option${r === settings.manualScaleRoot ? " selected" : ""}>${esc(r)}</option>`).join("")}</select>
    <select data-vocal-scale-mode aria-label="Manual scale mode">${["major", "minor"].map(m => `<option${m === settings.manualScaleMode ? " selected" : ""}>${m}</option>`).join("")}</select>`;
  const frameControl = trace && selectedFrame ? `<div class="vocal-inline-controls">
    <label>Inspect <input type="range" min="0" max="${trace.frames.length - 1}" step="1" value="${selectedIdx}" data-vocal-frame aria-label="Inspect pitch frame" /></label>
    <span>${(trace.startOffsetSeconds + selectedFrame.timeSeconds).toFixed(3)} s · ${esc(selectedFrame.state)}${selectedFrame.phraseId ? " · phrase " + selectedFrame.phraseId : ""}${selectedFrame.chordSymbol ? " · " + esc(selectedFrame.chordSymbol) : ""}</span>
  </div>` : "";
  const needsTake = opts.rawTakeId ? "" : "disabled";
  const micBlocked = !settings.micConsentGranted || micOwner === "recording" || micOwner === "sing-back";

  const errorBanner = micError
    ? `<div class="vocal-alert" role="alert" data-vocal-mic-error="${esc(micError.code)}">
        <span><strong>Microphone ${esc(micError.code)}:</strong> ${esc(micError.message)}</span>
        <button type="button" class="synth-btn" data-act="vocal-mic-retry" data-track="${esc(trackId)}">Retry</button>
      </div>`
    : "";

  const chainBtns = VOCAL_CHAIN_PRESET_IDS.map((pid) => {
    const preset = VOCAL_CHAIN_PRESETS[pid];
    const active = settings.chainPreset === pid;
    return `<button type="button" class="synth-btn${active ? " synth-btn-primary" : ""}" data-act="vocal-chain-preset" data-vocal-preset="${esc(pid)}" data-track="${esc(trackId)}" aria-pressed="${active ? "true" : "false"}" title="${esc(preset.description)}">${esc(preset.label)}</button>`;
  }).join("");

  const intervalOpts = VOCAL_HARMONY_INTERVALS.map((iv) => {
    const labelMap: Record<string, string> = {
      "3rd-above": "3rd Above",
      "3rd-below": "3rd Below",
      "5th-above": "5th Above",
      "octave-above": "Octave Above",
    };
    return `<option value="${esc(iv)}"${hrm.interval === iv ? " selected" : ""}>${esc(labelMap[iv] ?? iv)}</option>`;
  }).join("");

  return `<section class="vocal-suite" data-vocal-suite data-track="${esc(trackId)}" data-mic-owner="${esc(micOwner)}" data-monitor-enabled="${settings.monitoringEnabled ? "true" : "false"}" aria-label="${esc(trackName)} Vocal Production Suite">
    <div class="vocal-safety-bar">
      <div class="vocal-badge-row">
        <span class="vocal-badge${settings.monitoringEnabled ? " is-warn" : " is-safe"}" data-vocal-monitor-badge>${settings.monitoringEnabled ? "MONITOR ON (HEADPHONES)" : "Monitoring OFF"}</span>
        <span class="vocal-badge" data-vocal-mode-badge>Offline edits · New take</span>
        <span class="vocal-badge" data-vocal-mic-owner-status>${esc(ownerLabel(micOwner))}</span>
      </div>
      <div class="vocal-safety-actions">
        <label class="vocal-toggle"><input type="checkbox" ${settings.micConsentGranted ? "checked" : ""} data-vocal-mic-consent data-track="${esc(trackId)}" /> Local mic consent (never uploaded)</label>
        <button type="button" class="synth-btn" data-act="vocal-monitor-toggle" data-track="${esc(trackId)}" aria-pressed="${settings.monitoringEnabled ? "true" : "false"}" ${micBlocked ? "disabled" : ""}>${settings.monitoringEnabled ? "Mute Monitor" : "Enable Monitor"}</button>
        <button type="button" class="synth-btn vocal-stop-btn" data-act="vocal-stop" data-track="${esc(trackId)}" aria-label="Stop vocal monitoring and pitch analysis immediately">■ Stop</button>
      </div>
      <p class="vocal-callout" data-vocal-headphone-note>Use headphones before enabling live monitoring to prevent feedback. Monitoring uses rack inserts only. Your recording stays dry. Render to create a separate take and keep the original.</p>
      ${errorBanner}
    </div>

    <div class="vocal-card" data-vocal-trace-card>
      <div class="vocal-card-head">
        <strong>Aligned Pitch Trace</strong>
        <div class="vocal-inline-controls">
          ${clipSelect}
          <select data-vocal-target-mode data-track="${esc(trackId)}" aria-label="Pitch target mode">
            <option value="song-key"${settings.targetMode === "song-key" ? " selected" : ""}>Song Key (${esc(opts.projectKey)} ${esc(opts.projectMode)})</option>
            <option value="manual-scale"${settings.targetMode === "manual-scale" ? " selected" : ""}>Manual Scale (${esc(settings.manualScaleRoot)} ${esc(settings.manualScaleMode)})</option>
            <option value="current-chord"${settings.targetMode === "current-chord" ? " selected" : ""}>Current Chord</option>
            <option value="chromatic"${settings.targetMode === "chromatic" ? " selected" : ""}>Chromatic</option>
          </select>
          ${manualScale}
          <button type="button" class="synth-btn" ${needsTake} data-act="vocal-analyze" data-track="${esc(trackId)}">Analyze Take</button>
          <button type="button" class="synth-btn" data-act="vocal-mark-intentional" data-track="${esc(trackId)}" data-frame-index="${selectedIdx !== null ? selectedIdx : ""}" aria-pressed="${isOverridden ? "true" : "false"}" ${selectedFrame?.midi == null ? "disabled" : ""}>${isOverridden ? "Remove override" : "Keep this pitch"}</button>
        </div>
      </div>
      ${regionControls}
      ${frameControl}
      <div class="vocal-readout-row">
        <span>Target: <strong data-vocal-note-out>${esc(activeNote)}</strong></span>
        <span>Cents: <strong data-vocal-cents-out>${esc(activeCents)}</strong></span>
        <span>Confidence: <strong data-vocal-confidence-out>${esc(activeConf)}</strong></span>
        <span>Vibrato: <strong>${vibratoCount}</strong> · Slides: <strong>${slideCount}</strong> · Unvoiced: <strong>${unvoicedCount}</strong></span>
      </div>
      <div class="vocal-trace-scroll">
        ${renderVocalPitchSvg(trace, opts.playheadSec, pc.overrides, selectedIdx)}
      </div>
      <div class="vocal-legend" aria-label="Pitch trace legend">
        <span>● Voiced</span>
        <span>◆ Vibrato</span>
        <span>╱ Slide</span>
        <span>□ Unvoiced</span>
        <span>— Silence</span>
        <span>◌ Intentional</span><span>━ Target</span><span>┊ Selection</span>
      </div>
    </div>

    <div class="vocal-grid">
      <div class="vocal-card" data-vocal-correction-card>
        <div class="vocal-card-head">
          <strong>Opt-In Pitch Correction</strong>
          <label class="vocal-toggle"><input type="checkbox" ${pc.enabled ? "checked" : ""} data-vocal-corr="enabled" data-track="${esc(trackId)}" /> Enable</label>
        </div>
        <p class="vocal-honesty-note" data-vocal-honesty-note>Offline only. Select a phrase up to 2 minutes. Stereo input is mixed to mono. Use one clear voice. Other voices and instruments can confuse pitch detection. Formant preservation is unavailable, so large shifts change vocal tone.</p>
        <div class="synth-field"><label>Amount</label><input aria-label="Amount" type="range" min="0" max="100" step="1" value="${Math.round(pc.amount)}" data-vocal-corr="amount" data-track="${esc(trackId)}" /><output data-vocal-corr-out="amount">${Math.round(pc.amount)}%</output></div>
        <div class="synth-field"><label>Time Response</label><input aria-label="Time Response" type="range" min="5" max="250" step="5" value="${Math.round(pc.timeResponseMs)}" data-vocal-corr="timeResponseMs" data-track="${esc(trackId)}" /><output data-vocal-corr-out="timeResponseMs">${Math.round(pc.timeResponseMs)} ms</output></div>
        <div class="synth-field"><label>Tolerance</label><input aria-label="Tolerance" type="range" min="0" max="50" step="1" value="${Math.round(pc.toleranceCents)}" data-vocal-corr="toleranceCents" data-track="${esc(trackId)}" /><output data-vocal-corr-out="toleranceCents">${Math.round(pc.toleranceCents)} ct</output></div>
        <div class="synth-field"><label>Max Shift</label><input aria-label="Max Shift" type="range" min="0.5" max="4" step="0.5" value="${pc.maxShiftSemitones}" data-vocal-corr="maxShiftSemitones" data-track="${esc(trackId)}" /><output data-vocal-corr-out="maxShiftSemitones">${pc.maxShiftSemitones.toFixed(1)} st</output></div>
        <div class="vocal-card-foot">
          <label class="vocal-toggle"><input type="checkbox" ${pc.preserveExpression ? "checked" : ""} data-vocal-corr="preserveExpression" data-track="${esc(trackId)}" /> Preserve vibrato and slides</label>
          <label class="vocal-toggle"><input type="checkbox" ${pc.bypass ? "checked" : ""} data-vocal-corr="bypass" data-track="${esc(trackId)}" /> Bypass</label>

        </div>
        ${opts.lastRenderSummary ? `<p class="vocal-render-summary" data-vocal-render-summary>${esc(opts.lastRenderSummary)}</p>` : ""}
      </div>

      <div class="vocal-card" data-vocal-doubler-card>
        <div class="vocal-card-head">
          <strong>Editable Doubler</strong>
          <label class="vocal-toggle"><input type="checkbox" ${dbl.enabled ? "checked" : ""} data-vocal-doubler="enabled" data-track="${esc(trackId)}" /> Enable</label>
        </div>
        <div class="synth-field"><label>Delay</label><input aria-label="Delay" type="range" min="8" max="45" step="1" value="${Math.round(dbl.delayMs)}" data-vocal-doubler="delayMs" data-track="${esc(trackId)}" /><output data-vocal-doubler-out="delayMs">${Math.round(dbl.delayMs)} ms</output></div>
        <div class="synth-field"><label>Pitch Var</label><input aria-label="Pitch Var" type="range" min="0" max="25" step="1" value="${Math.round(dbl.pitchVariationCents)}" data-vocal-doubler="pitchVariationCents" data-track="${esc(trackId)}" /><output data-vocal-doubler-out="pitchVariationCents">${Math.round(dbl.pitchVariationCents)} ct</output></div>
        <div class="synth-field"><label>Stereo Spread</label><input aria-label="Stereo Spread" type="range" min="0" max="1" step="0.05" value="${dbl.stereoSpread}" data-vocal-doubler="stereoSpread" data-track="${esc(trackId)}" /><output data-vocal-doubler-out="stereoSpread">${Math.round(dbl.stereoSpread * 100)}%</output></div>
        <div class="synth-field"><label>Mix</label><input aria-label="Mix" type="range" min="0" max="1" step="0.05" value="${dbl.mix}" data-vocal-doubler="mix" data-track="${esc(trackId)}" /><output data-vocal-doubler-out="mix">${Math.round(dbl.mix * 100)}%</output></div>
        <div class="vocal-card-foot">
          <label class="vocal-toggle"><input type="checkbox" ${dbl.bypass ? "checked" : ""} data-vocal-doubler="bypass" data-track="${esc(trackId)}" /> Bypass</label>
        </div>
      </div>

      <div class="vocal-card" data-vocal-harmony-card>
        <div class="vocal-card-head">
          <strong>Harmony Voice (From Your Melody)</strong>
          <label class="vocal-toggle"><input type="checkbox" ${hrm.enabled ? "checked" : ""} data-vocal-harmony="enabled" data-track="${esc(trackId)}" /> Enable</label>
        </div>
        <div class="synth-field"><label>Interval</label><select aria-label="Interval" data-vocal-harmony="interval" data-track="${esc(trackId)}">${intervalOpts}</select></div>
        <div class="synth-field"><label>Level</label><input aria-label="Level" type="range" min="-24" max="6" step="0.5" value="${hrm.levelDb}" data-vocal-harmony="levelDb" data-track="${esc(trackId)}" /><output data-vocal-harmony-out="levelDb">${hrm.levelDb.toFixed(1)} dB</output></div>
        <div class="vocal-check-row">
          <label class="vocal-toggle"><input type="checkbox" ${hrm.muted ? "checked" : ""} data-vocal-harmony="muted" data-track="${esc(trackId)}" /> Mute Harmony</label>
          <label class="vocal-toggle"><input type="checkbox" ${hrm.respectSlashChords ? "checked" : ""} data-vocal-harmony="respectSlashChords" data-track="${esc(trackId)}" /> Slash Chords</label>
          <label class="vocal-toggle"><input type="checkbox" ${hrm.respectPhraseBoundaries ? "checked" : ""} data-vocal-harmony="respectPhraseBoundaries" data-track="${esc(trackId)}" /> Phrase Boundaries</label>
        </div>
        <div class="vocal-card-foot">
          <span class="vocal-mini-stat">${harmonyPlan ? `${harmonyPlan.events.length} harmony notes` : "Derived from your dry melody"}</span>
          <div class="vocal-inline-controls">
            <button type="button" class="synth-btn" data-act="vocal-harmony-audition" ${needsTake} data-track="${esc(trackId)}">Audition</button>
            <button type="button" class="synth-btn synth-btn-primary" data-act="vocal-render-harmony" data-track="${esc(trackId)}" ${!opts.rawTakeId ? "disabled" : ""}>Render Harmony Take</button>
          </div>
        </div>
      </div>

      <div class="vocal-card" data-vocal-chains-card>
        <div class="vocal-card-head">
          <strong>Vocal chains · EQ, de-esser and compressor</strong>
        </div>
        <div class="vocal-preset-row">${chainBtns}</div>
        <div class="synth-field"><label>Breath Attenuation</label><input aria-label="Breath Attenuation" type="range" min="0" max="18" step="0.5" value="${settings.breathAttenuationDb}" data-vocal-chain="breathAttenuationDb" data-track="${esc(trackId)}" /><output data-vocal-chain-out="breathAttenuationDb">-${settings.breathAttenuationDb.toFixed(1)} dB</output></div>
        <div class="synth-field"><label>Delay Send</label><input aria-label="Delay Send" type="range" min="-60" max="0" step="1" value="${Math.round(settings.delaySendDb)}" data-vocal-chain="delaySendDb" data-track="${esc(trackId)}" /><output data-vocal-chain-out="delaySendDb">${Math.round(settings.delaySendDb)} dB</output></div>
        <div class="synth-field"><label>Reverb Send</label><input aria-label="Reverb Send" type="range" min="-60" max="0" step="1" value="${Math.round(settings.reverbSendDb)}" data-vocal-chain="reverbSendDb" data-track="${esc(trackId)}" /><output data-vocal-chain-out="reverbSendDb">${Math.round(settings.reverbSendDb)} dB</output></div>
        <div class="vocal-card-foot">
          <p class="vocal-callout">Rack inserts and sends stay editable on the new lead track. Breath reduction prints into the new audio.</p>
        </div>
      </div>
    </div>

    <div class="vocal-coach-box" data-vocal-coaching-card>
      <strong>Compare your lead</strong>
      <p>Hear edits includes enabled pitch correction, breath reduction and stereo doubling through your rack and sends. Match dry level adjusts the dry preview to the edited level. Harmony renders separately.</p>
      <div class="vocal-inline-controls">
        <button type="button" class="synth-btn" data-act="vocal-audition-dry" data-track="${esc(trackId)}" ${needsTake}>Hear dry</button>
        <button type="button" class="synth-btn" data-act="vocal-audition-processed" data-track="${esc(trackId)}" ${needsTake}>Hear edits</button>
        <button type="button" class="synth-btn synth-btn-primary" data-act="vocal-render-corrected" data-track="${esc(trackId)}" ${needsTake}>Render Lead Take</button>
        <label class="vocal-toggle"><input type="checkbox" ${settings.matchedLevelBypass ? "checked" : ""} data-vocal-matched-bypass data-track="${esc(trackId)}" /> Match dry level</label>
      </div>
      <div class="synth-field"><label>Optional pitch goal</label><input aria-label="Optional pitch goal" type="range" min="5" max="60" step="1" value="${Math.round(settings.listenBackGoalCents)}" data-vocal-chain="listenBackGoalCents" data-track="${esc(trackId)}" /><output data-vocal-chain-out="listenBackGoalCents">±${Math.round(settings.listenBackGoalCents)} ct</output></div>
      <p>Play back your phrase once dry, then audition subtle tweaks. Focus on phrasing and vowel relaxation first.</p>
      <p class="vocal-coach-note" data-vocal-expression-policy>Personal expression — vibrato, slides, and marked intentional overrides — is never graded as an error.</p>
    </div>
  </section>`;
}
