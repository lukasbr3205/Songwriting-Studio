/**
 * Wave 05 Compact Guitar Pedalboard UI.
 * Single source of truth: renders and mutates the exact same `track.plugins`
 * array as `deviceChainUi.ts`, using identical `data-plugin-*` attributes so
 * all reordering, bypass, parameter editing, automation, undo/redo, and drag/drop
 * stay 100% synchronized between FX Rack and Pedalboard views.
 */
import {
  defaultPluginRegistry,
  type DeviceDefinition,
  type PluginInstance,
} from "../audio/plugin/index.ts";
import {
  formatPluginParamReadout,
  insertDefinition,
  type DeviceChainUiOptions,
} from "./deviceChainUi.ts";
import type { LooperMetrics } from "../audio/looper.ts";

function escapeHtml(raw: string): string {
  return String(raw)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function pedalAccentClass(def: DeviceDefinition): string {
  switch (def.category) {
    case "dynamics": return "pedal-card--dynamics";
    case "amp": return "pedal-card--drive";
    case "eq": return "pedal-card--filter";
    case "modulation": return "pedal-card--mod";
    case "space": return "pedal-card--space";
    default: return "pedal-card--utility";
  }
}

export interface PedalboardRenderOptions extends DeviceChainUiOptions {
  looper?: LooperMetrics;
  tunerOpen?: boolean;
  tunerMuted?: boolean;
}

export function renderPedalboardSection(
  trackId: string,
  plugins: readonly PluginInstance[],
  options: PedalboardRenderOptions = {},
): string {
  const safeTrackId = escapeHtml(trackId);
  const looper = options.looper;
  const tunerOpen = Boolean(options.tunerOpen);
  const tunerMuted = Boolean(options.tunerMuted);

  const availablePedals = defaultPluginRegistry
    .list()
    .filter((d) => !d.metadataOnly && d.kind !== "instrument")
    .sort((a, b) => a.name.localeCompare(b.name));

  const addOptions = availablePedals
    .map((d) => `<option value="${escapeHtml(d.typeId)}">${escapeHtml(d.name)}</option>`)
    .join("");

  const cards = plugins.length === 0
    ? `<div class="pedalboard-empty">Empty pedalboard — add a stompbox above or load a starter chain (Fingerstyle Warm or Ambient Swell).</div>`
    : plugins.map((inst, idx) => {
        const def = insertDefinition(inst);
        const safeInstId = escapeHtml(inst.instanceId);
        const safeTypeId = escapeHtml(inst.typeId);
        const isFirst = idx === 0;
        const isLast = idx === plugins.length - 1;
        if (!def) {
          return (
            `<article class="pedal-card pedal-card--unavailable" data-plugin-instance="${safeInstId}" data-plugin-index="${idx}" data-track="${safeTrackId}">` +
            `<div class="pedal-head"><span class="pedal-slot">#${idx + 1}</span><span class="pedal-name">${safeTypeId}</span></div>` +
            `<p class="pedal-unavailable-msg">Unavailable device (state preserved)</p>` +
            `<button type="button" class="pedal-mini-btn" data-plugin-remove="${safeInstId}" data-track="${safeTrackId}">Remove</button>` +
            `</article>`
          );
        }

        const layoutBadge = def.channelLayouts[0] ?? "stereo";
        const controls = def.parameters.map((param) => {
          const val = inst.params[param.id] ?? param.defaultValue;
          const safeParamId = escapeHtml(param.id);
          const safeLabel = escapeHtml(param.label);
          if (param.type === "number" && typeof val === "number") {
            const readout = formatPluginParamReadout(inst.typeId, param.id, val);
            return (
              `<div class="pedal-param-row">` +
              `<div class="pedal-param-head">` +
              `<label class="pedal-param-label" for="pb-${safeInstId}-${safeParamId}">${safeLabel}</label>` +
              `<output class="pedal-param-val" data-plugin-output="${safeParamId}">${escapeHtml(readout)}</output>` +
              `</div>` +
              `<input id="pb-${safeInstId}-${safeParamId}" class="pedal-knob-range" type="range" ` +
              `min="${param.min ?? 0}" max="${param.max ?? 100}" step="${param.step ?? 1}" value="${val}" ` +
              `data-plugin-param="${safeParamId}" data-plugin-instance="${safeInstId}" data-plugin-type="${safeTypeId}" data-track="${safeTrackId}" ` +
              `aria-label="${escapeHtml(def.name)} ${safeLabel}" />` +
              `</div>`
            );
          }
          if (param.type === "boolean") {
            return (
              `<label class="pedal-bool-row">` +
              `<input type="checkbox" data-plugin-param-bool="${safeParamId}" data-plugin-instance="${safeInstId}" data-plugin-type="${safeTypeId}" data-track="${safeTrackId}"${val ? " checked" : ""} />` +
              `<span>${safeLabel}</span></label>`
            );
          }
          if (param.type === "enum" && param.enumValues) {
            const opts = param.enumValues
              .map((opt) => `<option value="${escapeHtml(opt.value)}"${String(val) === opt.value ? " selected" : ""}>${escapeHtml(opt.label)}</option>`)
              .join("");
            return (
              `<div class="pedal-param-row">` +
              `<label class="pedal-param-label" for="pb-${safeInstId}-${safeParamId}">${safeLabel}</label>` +
              `<select id="pb-${safeInstId}-${safeParamId}" class="pedal-enum-select" data-plugin-param-enum="${safeParamId}" data-plugin-instance="${safeInstId}" data-plugin-type="${safeTypeId}" data-track="${safeTrackId}">${opts}</select>` +
              `</div>`
            );
          }
          return "";
        }).join("");

        return (
          `<article class="pedal-card ${pedalAccentClass(def)}${inst.bypass ? " is-bypassed" : " is-active"}" ` +
          `draggable="true" data-plugin-instance="${safeInstId}" data-plugin-index="${idx}" data-track="${safeTrackId}">` +
          `<div class="pedal-head">` +
          `<span class="pedal-slot">#${idx + 1}</span>` +
          `<span class="pedal-name">${escapeHtml(def.shortName || def.name)}</span>` +
          `<span class="pedal-layout-tag">${escapeHtml(layoutBadge)}</span>` +
          `</div>` +
          `<div class="pedal-knobs">${controls}</div>` +
          `<div class="pedal-footswitch-row">` +
          `<button type="button" class="pedal-footswitch${inst.bypass ? " is-bypassed" : " is-on"}" ` +
          `data-plugin-bypass="${safeInstId}" data-track="${safeTrackId}" aria-pressed="${inst.bypass ? "false" : "true"}">` +
          `<span class="pedal-led" aria-hidden="true"></span>${inst.bypass ? "Bypassed" : "Active"}</button>` +
          `</div>` +
          `<div class="pedal-footer-actions">` +
          `<button type="button" class="pedal-mini-btn" data-plugin-move="${safeInstId}" data-dir="-1" data-track="${safeTrackId}"${isFirst ? " disabled" : ""} title="Move earlier">←</button>` +
          `<button type="button" class="pedal-mini-btn" data-plugin-move="${safeInstId}" data-dir="1" data-track="${safeTrackId}"${isLast ? " disabled" : ""} title="Move later">→</button>` +
          `<button type="button" class="pedal-mini-btn" data-plugin-reset="${safeInstId}" data-track="${safeTrackId}" title="Reset pedal">Reset</button>` +
          `<button type="button" class="pedal-mini-btn" data-plugin-remove="${safeInstId}" data-track="${safeTrackId}" title="Remove pedal">×</button>` +
          `</div>` +
          `</article>`
        );
      }).join("");

  const looperStateLabel = looper ? `${looper.state.toUpperCase()} · ${looper.bars} bars · ${looper.layerCount} layer${looper.layerCount === 1 ? "" : "s"}` : "EMPTY · 2 bars";

  return (
    `<section class="pedalboard-shell" data-pedalboard-shell data-device-chain="${safeTrackId}" aria-label="Guitar Pedalboard">` +
    `<div class="pedalboard-toolbar">` +
    `<div class="pedalboard-toolbar-group">` +
    `<select class="pedalboard-add-select" data-pedal-add-select="${safeTrackId}" aria-label="Choose pedal to add">${addOptions}</select>` +
    `<button type="button" class="pedal-action-btn" data-act="pedal-add" data-track="${safeTrackId}">+ Add Pedal</button>` +
    `</div>` +
    `<div class="pedalboard-toolbar-group">` +
    `<button type="button" class="pedal-action-btn" data-act="pedal-chain-starter" data-chain-id="factory:rack:fingerstyle-warm" data-track="${safeTrackId}">Fingerstyle Chain</button>` +
    `<button type="button" class="pedal-action-btn" data-act="pedal-chain-starter" data-chain-id="factory:rack:ambient-swell" data-track="${safeTrackId}">Ambient Chain</button>` +
    `</div>` +
    `</div>` +
    `<div class="pedalboard-utilities">` +
    `<div class="pedalboard-util-card" data-pedal-tuner>` +
    `<span class="pedal-util-title">Tuner</span>` +
    `<button type="button" class="pedal-mini-btn${tunerOpen ? " is-active" : ""}" data-act="pedal-tuner-toggle" aria-pressed="${tunerOpen ? "true" : "false"}">${tunerOpen ? "Close Tuner" : "Open Tuner"}</button>` +
    `<button type="button" class="pedal-mini-btn${tunerMuted ? " is-active" : ""}" data-act="pedal-tuner-mute"${tunerOpen ? "" : " disabled"} aria-pressed="${tunerMuted ? "true" : "false"}">${tunerMuted ? "Output Muted" : "Mute Output"}</button>` +
    `<span class="pedal-tuner-readout" data-pedal-tuner-readout>${tunerOpen ? "Play one note on this track" : "Selected track input"}</span>` +
    `</div>` +
    `<div class="pedalboard-util-card" data-pedal-looper>` +
    `<span class="pedal-util-title">Looper</span>` +
    `<span class="pedal-looper-status" data-pedal-looper-status>${escapeHtml(looperStateLabel)}</span>` +
    `<button type="button" class="pedal-mini-btn" data-act="looper-rec" data-track="${safeTrackId}" title="Capture two bars of this track from the current bar">Capture 2 bars</button>` +
    `<button type="button" class="pedal-mini-btn" data-act="looper-play" data-track="${safeTrackId}">Play</button>` +
    `<button type="button" class="pedal-mini-btn" data-act="looper-overdub" data-track="${safeTrackId}">Overdub</button>` +
    `<button type="button" class="pedal-mini-btn" data-act="looper-stop" data-track="${safeTrackId}">Stop</button>` +
    `<button type="button" class="pedal-mini-btn" data-act="looper-undo" data-track="${safeTrackId}">Undo</button>` +
    `<button type="button" class="pedal-mini-btn" data-act="looper-place"${looper?.layerCount ? "" : " disabled"}>Place on new track</button>` +
    `<button type="button" class="pedal-mini-btn" data-act="looper-clear" data-track="${safeTrackId}">Clear</button>` +
    `</div>` +
    `</div>` +
    `<div class="pedalboard-strip" role="list" aria-label="Pedalboard signal chain">${cards}</div>` +
    `</section>`
  );
}
