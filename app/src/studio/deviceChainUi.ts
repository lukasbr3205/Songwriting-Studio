/**
 * Pure, XSS-safe UI renderer and state mutation helpers for the extensible
 * Insert Devices chain inside FX Rack (Wave 01).
 */

import {
  GAIN_DEFAULT_DB,
  GAIN_DEVICE_TYPE_ID,
  GAIN_MAX_DB,
  GAIN_MIN_DB,
  clampGainDb,
  defaultPluginRegistry,
  formatGainDb,
  type PluginInstance,
  type PluginParamValue,
} from "../audio/plugin/index.ts";
import { MAX_TRACK_PLUGINS, type Track } from "../storage/project.ts";

function escapeHtml(s: string): string {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeDomId(s: string): string {
  return String(s).replace(/[^A-Za-z0-9_-]/g, "_");
}

export function addTrackDevice(track: Track, typeId: string): PluginInstance {
  if ((track.plugins?.length ?? 0) >= MAX_TRACK_PLUGINS) throw Error("Insert limit reached");
  const inst = defaultPluginRegistry.createInstance(typeId);
  track.plugins = [...(track.plugins ?? []), inst];
  return inst;
}

// Never create an editable control for a placeholder, even if its type ID is known.
export function insertDefinition(inst: PluginInstance) {
  const def = defaultPluginRegistry.getForState(inst.typeId, inst.stateVersion);
  return def && !def.metadataOnly && def.kind !== "instrument" ? def : undefined;
}

export function setTrackDeviceParam(
  track: Track,
  instanceId: string,
  paramId: string,
  value: PluginParamValue,
): boolean {
  const list = track.plugins;
  if (!list || list.length === 0) return false;
  let changed = false;
  track.plugins = list.map((inst) => {
    if (inst.instanceId !== instanceId) return inst;
    const def = insertDefinition(inst);
    let nextVal = value;
    if (!def) return inst;
    const desc = def.parameters.find((p) => p.id === paramId);
    if (!desc) return inst;
    if (desc.type === "boolean" && typeof value !== "boolean") return inst;
    if (desc.type === "enum" && !desc.enumValues?.some(opt => opt.value === value)) return inst;
    if (desc.type === "number") {
      if (typeof value !== "number" || !Number.isFinite(value)) return inst;
      const min = desc.min ?? -Infinity;
      const max = desc.max ?? Infinity;
      nextVal = Math.max(min, Math.min(max, value));
    }
    if (inst.params[paramId] === nextVal) return inst;
    changed = true;
    return {
      ...inst,
      params: { ...inst.params, [paramId]: nextVal },
    };
  });
  return changed;
}

export function toggleTrackDeviceBypass(track: Track, instanceId: string): boolean {
  const list = track.plugins;
  if (!list || list.length === 0) return false;
  let changed = false;
  track.plugins = list.map((inst) => {
    if (inst.instanceId !== instanceId) return inst;
    if (!insertDefinition(inst)) return inst;
    changed = true;
    return { ...inst, bypass: !inst.bypass };
  });
  return changed;
}

export function resetTrackDevice(track: Track, instanceId: string): boolean {
  const list = track.plugins;
  if (!list || list.length === 0) return false;
  let changed = false;
  track.plugins = list.map((inst) => {
    if (inst.instanceId !== instanceId) return inst;
    const def = insertDefinition(inst);
    if (!def) return inst;
    const defaults: Record<string, PluginParamValue> = def.defaultState
      ? { ...def.defaultState() }
      : Object.fromEntries(def.parameters.map((p) => [p.id, p.defaultValue]));
    changed = true;
    return { ...inst, bypass: false, params: defaults };
  });
  return changed;
}

export function removeTrackDevice(track: Track, instanceId: string): boolean {
  const list = track.plugins;
  if (!list || list.length === 0) return false;
  const next = list.filter((inst) => inst.instanceId !== instanceId);
  if (next.length === list.length) return false;
  if (next.length === 0) {
    delete track.plugins;
  } else {
    track.plugins = next;
  }
  return true;
}

export function formatPluginParamReadout(typeId: string, paramId: string, value: PluginParamValue): string {
  const def = defaultPluginRegistry.get(typeId);
  const desc = def?.parameters.find((p) => p.id === paramId);
  if (desc?.formatDisplay) return desc.formatDisplay(value);
  if (typeId === GAIN_DEVICE_TYPE_ID && paramId === "gainDb") return formatGainDb(value);
  return String(value);
}

/**
 * Renders the extensible Insert Devices section inside FX Rack.
 * Supports multiple independent instances of registered devices (such as Utility Gain)
 * and renders inert recovery cards for unknown/unavailable devices.
 */
export function renderDeviceChainSection(
  trackId: string,
  plugins: readonly PluginInstance[] = [],
  stripBypassed = false,
): string {
  const safeTrackId = escapeHtml(trackId);
  const domTrack = sanitizeDomId(trackId);
  const count = plugins.length;
  const countLabel = count === 1 ? "1 device" : `${count} devices`;

  const typeTotals = new Map<string, number>();
  for (const inst of plugins) {
    typeTotals.set(inst.typeId, (typeTotals.get(inst.typeId) ?? 0) + 1);
  }
  const typeSeen = new Map<string, number>();

  const cards =
    count === 0
      ? `<p class="device-chain-empty">No insert devices yet. Use Utility Gain to adjust the level after the channel strip.</p>`
      : `<div class="device-chain-list" role="list">` +
        plugins
          .map((inst, idx) => {
            const safeInstId = escapeHtml(inst.instanceId);
            const safeTypeId = escapeHtml(inst.typeId);
            const domInst = `${idx}-${sanitizeDomId(inst.instanceId)}`;
            const def = insertDefinition(inst);
            const seen = (typeSeen.get(inst.typeId) ?? 0) + 1;
            typeSeen.set(inst.typeId, seen);
            const multi = (typeTotals.get(inst.typeId) ?? 0) > 1;

            if (!def) {
              const title = escapeHtml(inst.label ?? "Unavailable device");
              const reason = defaultPluginRegistry.get(inst.typeId)?.metadataOnly
                ? "is controlled by the channel strip and cannot run twice"
                : "is unavailable at saved version " + inst.stateVersion;
              return (
                `<article class="device-card is-unavailable" role="listitem"` +
                ` data-plugin-instance="${safeInstId}" data-plugin-type="${safeTypeId}" data-plugin-unavailable="true">` +
                `<div class="device-card-head">` +
                `<div class="device-card-title-group">` +
                `<span class="device-slot-index">${idx + 1}</span>` +
                `<span class="device-card-title">${title}</span>` +
                `<span class="device-state-pill is-warn">Unavailable</span>` +
                `</div>` +
                `<div class="device-card-actions">` +
                `<button type="button" class="device-btn device-btn--remove"` +
                ` data-plugin-remove="${safeInstId}" data-track="${safeTrackId}"` +
                ` aria-label="Remove unavailable device ${safeTypeId}">Remove</button>` +
                `</div>` +
                `</div>` +
                `<p class="device-unavailable-copy">` +
                `<code>${safeTypeId}</code> ${reason}. Audio passes through unchanged and saved settings are preserved.` +
                `</p>` +
                `</article>`
              );
            }

            const displayName = escapeHtml(
              inst.label ?? (multi ? `${def.name} #${seen}` : def.name),
            );
            const bypassed = Boolean(inst.bypass);
            const statusClass = bypassed ? "is-bypassed" : "is-active";
            const statusText = bypassed ? "Bypassed" : stripBypassed ? "Rack bypassed" : "Active";

            const controlsHtml = def.parameters
              .map((param) => {
                if (param.type !== "number") return "";
                const rawVal = inst.params[param.id];
                const numVal =
                  typeof rawVal === "number" && Number.isFinite(rawVal)
                    ? rawVal
                    : typeof param.defaultValue === "number"
                      ? param.defaultValue
                      : GAIN_DEFAULT_DB;
                const clamped =
                  inst.typeId === GAIN_DEVICE_TYPE_ID && param.id === "gainDb"
                    ? clampGainDb(numVal)
                    : numVal;
                const min = param.min ?? GAIN_MIN_DB;
                const max = param.max ?? GAIN_MAX_DB;
                const step = param.step ?? 0.1;
                const safeParamId = escapeHtml(param.id);
                const safeLabel = escapeHtml(param.label);
                const readout = escapeHtml(formatPluginParamReadout(inst.typeId, param.id, clamped));
                const sliderId = `dev-${domTrack}-${domInst}-${sanitizeDomId(param.id)}`;
                const numId = `${sliderId}-num`;

                return (
                  `<div class="device-param-row" data-plugin-param-row="${safeParamId}">` +
                  `<label class="device-param-label" for="${sliderId}">${safeLabel}</label>` +
                  `<input id="${sliderId}" class="amp-slider device-param-slider" type="range"` +
                  ` min="${min}" max="${max}" step="${step}" value="${clamped}"` +
                  ` data-plugin-param="${safeParamId}" data-plugin-instance="${safeInstId}"` +
                  ` data-plugin-type="${safeTypeId}" data-track="${safeTrackId}"` +
                  ` aria-label="${displayName} ${safeLabel} (${escapeHtml(param.unit)})" />` +
                  `<input id="${numId}" class="device-param-number" type="number"` +
                  ` min="${min}" max="${max}" step="${step}" value="${clamped}"` +
                  ` data-plugin-param-num="${safeParamId}" data-plugin-instance="${safeInstId}"` +
                  ` data-plugin-type="${safeTypeId}" data-track="${safeTrackId}"` +
                  ` aria-label="${displayName} ${safeLabel} exact value in ${escapeHtml(param.unit)}" />` +
                  `<output class="device-param-output" for="${sliderId}"` +
                  ` data-plugin-output="${safeParamId}" data-plugin-instance="${safeInstId}">${readout}</output>` +
                  `</div>`
                );
              })
              .join("");

            return (
              `<article class="device-card ${statusClass}" role="listitem"` +
              ` data-plugin-instance="${safeInstId}" data-plugin-type="${safeTypeId}">` +
              `<div class="device-card-head">` +
              `<div class="device-card-title-group">` +
              `<span class="device-slot-index">${idx + 1}</span>` +
              `<span class="device-card-title">${displayName}</span>` +
              `<span class="device-state-pill ${statusClass}">${statusText}</span>` +
              `</div>` +
              `<div class="device-card-actions">` +
              `<button type="button" class="amp-bypass-btn device-btn${bypassed ? " is-bypassed" : ""}"` +
              ` data-plugin-bypass="${safeInstId}" data-track="${safeTrackId}"` +
              ` aria-pressed="${bypassed ? "true" : "false"}"` +
              ` aria-label="Bypass ${displayName}" title="Bypass ${displayName}">${bypassed ? "Bypassed" : "Bypass"}</button>` +
              `<button type="button" class="device-btn"` +
              ` data-plugin-reset="${safeInstId}" data-track="${safeTrackId}"` +
              ` aria-label="Reset ${displayName} to defaults" title="Reset to default">Reset</button>` +
              `<button type="button" class="device-btn device-btn--remove"` +
              ` data-plugin-remove="${safeInstId}" data-track="${safeTrackId}"` +
              ` aria-label="Remove ${displayName}" title="Remove device">Remove</button>` +
              `</div>` +
              `</div>` +
              `<div class="device-card-body">${controlsHtml}</div>` +
              `</article>`
            );
          })
          .join("") +
        `</div>`;

  return (
    `<section class="device-chain-section" data-device-chain data-track="${safeTrackId}" aria-label="Insert Devices">` +
    `<div class="device-chain-header">` +
    `<div class="device-chain-title-group">` +
    `<h4 class="device-chain-title">Insert Devices</h4>` +
    `<span class="device-chain-count" data-device-count>${countLabel}</span>` +
    `</div>` +
    `<button type="button" class="device-add-btn"` +
    `${count >= MAX_TRACK_PLUGINS ? ' disabled title="Insert limit reached"' : ""} data-act="plugin-add" data-plugin-type="${GAIN_DEVICE_TYPE_ID}" data-track="${safeTrackId}">` +
    `${count >= MAX_TRACK_PLUGINS ? "Insert limit reached" : "+ Utility Gain"}</button>` +
    `</div>` +
    cards +
    `</section>`
  );
}
