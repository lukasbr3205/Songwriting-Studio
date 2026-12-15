// Standalone Pro Multi-Track Mixer Console UI module (Logic Pro / Ableton Live style).
// Reuses existing data-act="select-track" | "mute" | "solo", .track-meter[data-channel],
// and [data-fx-preset] contracts so main.ts and recording.ts drive metering and actions seamlessly.
import { LIMITS, type Project, type Track } from "../storage/project.ts";
import { PALETTE } from "./editing.ts";
import {
  FX_PRESET_OPTIONS,
  countActivePlugins,
  detectPresetKey,
} from "./pluginRack.ts";

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function safeTrackColor(color: string | undefined, index: number): string {
  if (typeof color === "string" && HEX_COLOR_RE.test(color)) {
    return escapeHtml(color);
  }
  return escapeHtml(PALETTE[index % PALETTE.length]);
}

/** Format stereo pan value (-1..1) as a DAW-style readout (e.g. "L50", "C", "R50"). */
export function formatPan(pan: number): string {
  const clamped = Number.isFinite(pan) ? clamp(pan, LIMITS.pan[0], LIMITS.pan[1]) : 0;
  const pct = Math.round(clamped * 100);
  if (pct === 0) return "C";
  return pct < 0 ? `L${Math.abs(pct)}` : `R${pct}`;
}

/** Format channel gain in dB (-60..12) as a live readout (e.g. "+3 dB", "0 dB", "-6 dB"). */
export function formatGainDb(gainDb: number): string {
  const clamped = Number.isFinite(gainDb)
    ? clamp(Math.round(gainDb), LIMITS.gainDb[0], LIMITS.gainDb[1])
    : 0;
  return `${clamped > 0 ? "+" : ""}${clamped} dB`;
}

function renderTrackStrip(
  track: Track,
  index: number,
  isSelected: boolean,
  anySolo: boolean,
): string {
  const id = escapeHtml(track.id);
  const name = escapeHtml(track.name);
  const instrument = escapeHtml(track.instrument);
  const color = safeTrackColor(track.color, index);

  const gainDb = Number.isFinite(track.gainDb)
    ? clamp(Math.round(track.gainDb), LIMITS.gainDb[0], LIMITS.gainDb[1])
    : 0;
  const pan = Number.isFinite(track.pan)
    ? clamp(track.pan, LIMITS.pan[0], LIMITS.pan[1])
    : 0;
  const panValue = Number(pan.toFixed(2));

  const activeFxCount = countActivePlugins(track);
  const activePreset = detectPresetKey(track);
  const fxPillLabel = activeFxCount > 0 ? `${activeFxCount} FX` : "Clean";
  const isEffectivelyMuted = anySolo ? !track.solo : track.mute;

  const presetOptions = FX_PRESET_OPTIONS.map(
    ({ key, label }) =>
      `<option value="${escapeHtml(key)}"${key === activePreset ? " selected" : ""}>${escapeHtml(label)}</option>`,
  ).join("");

  const stripClasses = [
    "mixer-strip",
    isSelected ? "is-selected" : "",
    track.mute ? "is-muted" : "",
    track.solo ? "is-solo" : "",
    isEffectivelyMuted && !track.mute ? "is-dimmed" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    `<article class="${stripClasses}" data-track="${id}" style="--strip-color:${color};">` +
    `<div class="mixer-color-bar" style="background:${color};" aria-hidden="true"></div>` +
    `<button type="button" class="mixer-strip-header" data-act="select-track" data-track="${id}"` +
    `${isSelected ? ' aria-current="true"' : ""} title="${name} (${instrument})">` +
    `<span class="mixer-track-name">${name}</span>` +
    `<span class="mixer-instrument-badge">${instrument}</span>` +
    `</button>` +
    `<div class="mixer-fx-section">` +
    `<span class="mixer-fx-pill${activeFxCount > 0 ? " is-active" : ""}" data-mixer-fx-count="${id}">${fxPillLabel}</span>` +
    `<select class="mixer-fx-preset" data-fx-preset="${id}" aria-label="${name} FX preset">${presetOptions}</select>` +
    `</div>` +
    `<div class="mixer-pan-section">` +
    `<div class="mixer-pan-head">` +
    `<span class="mixer-label">PAN</span>` +
    `<output class="mixer-pan-readout" data-mixer-pan-out="${id}">${formatPan(panValue)}</output>` +
    `</div>` +
    `<input type="range" class="mixer-pan-slider" min="${LIMITS.pan[0]}" max="${LIMITS.pan[1]}" step="0.05" ` +
    `value="${panValue}" data-mixer-pan="${id}" data-track="${id}" aria-label="${name} pan">` +
    `</div>` +
    `<div class="mixer-fader-bank">` +
    `<div class="mixer-fader-wrap">` +
    `<input type="range" class="mixer-fader" min="${LIMITS.gainDb[0]}" max="${LIMITS.gainDb[1]}" step="1" ` +
    `value="${gainDb}" data-mixer-gain="${id}" data-track="${id}" aria-label="${name} volume" orient="vertical">` +
    `</div>` +
    `<meter class="track-meter mixer-meter" data-channel="${id}" aria-label="${name} peak" ` +
    `min="0" max="1" low="0.6" high="0.9" optimum="0.4" value="0"></meter>` +
    `</div>` +
    `<output class="mixer-gain-readout" data-mixer-gain-out="${id}">${formatGainDb(gainDb)}</output>` +
    `<div class="mixer-ms-row" role="group" aria-label="${name} mute and solo">` +
    `<button type="button" class="mixer-btn mixer-mute${track.mute ? " is-active" : ""}" ` +
    `data-act="mute" data-track="${id}" aria-pressed="${track.mute}" aria-label="Mute ${name}">M</button>` +
    `<button type="button" class="mixer-btn mixer-solo${track.solo ? " is-active" : ""}" ` +
    `data-act="solo" data-track="${id}" aria-pressed="${track.solo}" aria-label="Solo ${name}">S</button>` +
    `</div>` +
    `</article>`
  );
}

function renderMasterStrip(project: Project): string {
  const total = project.tracks.length;
  const soloCount = project.tracks.filter((t) => t.solo).length;
  const mutedCount = project.tracks.filter((t) => t.mute).length;
  const audibleCount =
    soloCount > 0
      ? soloCount
      : total - mutedCount;

  const trackLabel = `${total} ${total === 1 ? "track" : "tracks"}`;
  const statusDetail =
    soloCount > 0
      ? `${audibleCount} audible · ${soloCount} solo`
      : mutedCount > 0
        ? `${audibleCount} audible · ${mutedCount} muted`
        : `${audibleCount} audible`;

  return (
    `<article class="mixer-strip mixer-master" aria-label="Master bus">` +
    `<div class="mixer-color-bar mixer-master-bar" aria-hidden="true"></div>` +
    `<div class="mixer-strip-header mixer-master-header">` +
    `<span class="mixer-track-name">MASTER</span>` +
    `<span class="mixer-instrument-badge">Stereo Out</span>` +
    `</div>` +
    `<div class="mixer-master-meter-bank">` +
    `<meter class="mixer-meter master-console-meter" data-master-meter aria-label="Master peak" ` +
    `min="0" max="1" low="0.6" high="0.9" optimum="0.4" value="0"></meter>` +
    `</div>` +
    `<div class="mixer-master-summary">` +
    `<span class="mixer-master-count">${trackLabel}</span>` +
    `<small class="mixer-master-status">${statusDetail}</small>` +
    `</div>` +
    `</article>`
  );
}

/**
 * Render a horizontal scrollable multi-track Mixer Console with one vertical channel strip
 * per project track plus a dedicated Master Bus strip at the right end.
 */
export function renderMixerConsole(
  project: Project,
  selectedTrackId?: string,
): string {
  const anySolo = project.tracks.some((t) => t.solo);
  const strips =
    project.tracks.length > 0
      ? project.tracks
          .map((track, index) =>
            renderTrackStrip(
              track,
              index,
              selectedTrackId !== undefined && track.id === selectedTrackId,
              anySolo,
            ),
          )
          .join("")
      : `<div class="mixer-empty">No tracks yet. Add a track in the arrangement to mix.</div>`;

  return (
    `<div class="mixer-console" role="region" aria-label="Multi-Track Mixer Console">` +
    `<div class="mixer-strips">` +
    strips +
    `</div>` +
    renderMasterStrip(project) +
    `</div>`
  );
}
