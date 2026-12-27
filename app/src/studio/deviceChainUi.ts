/**
 * Pure, XSS-safe UI renderer and state mutation helpers for the editable
 * FX Rack Signal Chain (Waves 01–03).
 *
 * Wave 03 capabilities:
 *  - Visible serial signal flow strip (IN -> [1] -> [2] -> ... -> OUT)
 *  - Add, remove, bypass, duplicate, reorder (drag + keyboard move buttons),
 *    reset, copy/paste, compare A/B (device & rack), and device/rack presets
 *  - Collapsed & expanded cards plus a focused device editor (Escape closes & restores focus)
 *  - Documented CPU/slot resource budget indicator and graceful limit enforcement
 *  - Prevents dual active paths when adding insert Drive or Delay over legacy scalar FX
 *  - Preserves automation bindings by (instanceId, paramId) on reorder and cleans up
 *    orphaned automation lanes atomically on remove
 */

import {
  MIX_COMP_TYPE_ID,
  DELAY_DEVICE_TYPE_ID,
  EQ8_DEVICE_TYPE_ID,
  MIX_LIMITER_TYPE_ID,
  DRIVE_DEVICE_TYPE_ID,
  GAIN_DEFAULT_DB,
  GAIN_DEVICE_TYPE_ID,
  GAIN_MAX_DB,
  GAIN_MIN_DB,
  checkPluginBudget,
  clampGainDb,
  clonePluginInstance,
  defaultPluginRegistry,
  validateParamsAgainstDefinition,
  formatGainDb,
  type PluginBudgetStatus,
  type PluginInstance,
  type PluginParamValue,
} from "../audio/plugin/index.ts";
import {
  MAX_TRACK_PLUGINS,
  makePluginAutomationParam,
  parsePluginAutomationParam,
  type Track,
} from "../storage/project.ts";
import { isWamTypeId, resolveAllowlistedWam } from "../audio/wam/wamAllowlist.ts";
import { renderEq8InteractiveCurve } from "./mixingSuiteUi.ts";
import type { ClipMemoryState, LoudnessReading, MeterFrame } from "../audio/metering.ts";
import {
  listDevicePresets,
  listRackPresets,
  type DevicePreset,
  type RackPreset,
} from "./pluginPresets.ts";

export interface DeviceClipboard {
  readonly typeId: string;
  readonly stateVersion: number;
  readonly params: Record<string, PluginParamValue>;
  readonly sourceName: string;
}

export interface DeviceChainUiOptions {
  readonly collapsedIds?: ReadonlySet<string>;
  readonly focusedInstanceId?: string | null;
  readonly deviceAbActive?: ReadonlySet<string>;
  readonly rackAbActive?: boolean;
  readonly clipboard?: DeviceClipboard | null;
  readonly budget?: PluginBudgetStatus;
  readonly storage?: Storage | null;
  readonly trackName?: string;
  readonly stripBypassed?: boolean;
  readonly viewMode?: "rack" | "pedalboard" | "synth" | "sampler" | "vocal" | "wam";
  readonly synthHtml?: string;
  readonly samplerHtml?: string;
  readonly vocalHtml?: string;
  readonly wamHtml?: string;
  readonly tunerOpen?: boolean;
  readonly tunerMuted?: boolean;
  readonly looper?: import("../audio/looper.ts").LooperMetrics;
  readonly sampleRate?: number;
  readonly meterStrip?: {
    readonly frame: MeterFrame;
    readonly clipMemory: ClipMemoryState;
    readonly loudness?: LoudnessReading | null;
  };
}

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

/**
 * Prevents two active paths for the same legacy effect when inserting a modern
 * Drive or Delay device onto a track that previously used legacy scalar `track.fx`.
 */
export function disableConflictingLegacyFx(track: Track, typeId: string): boolean {
  if (!track.fx) return false;
  let cleared = false;
  if (typeId === DRIVE_DEVICE_TYPE_ID) {
    if (typeof track.fx.drive === "number" && track.fx.drive > 0) {
      track.fx = { ...track.fx, drive: 0 };
      cleared = true;
    }
  } else if (typeId === DELAY_DEVICE_TYPE_ID) {
    const hasLegacyDelay =
      (typeof track.fx.delay === "number" && track.fx.delay > 0) ||
      (typeof track.fx.delayMix === "number" && track.fx.delayMix > 0);
    if (hasLegacyDelay) {
      track.fx = { ...track.fx, delay: 0, delayMix: 0 };
      cleared = true;
    }
  }
  return cleared;
}

export function addTrackDevice(track: Track, typeId: string): PluginInstance {
  if ((track.plugins?.length ?? 0) >= MAX_TRACK_PLUGINS) throw Error("Insert limit reached");
  const inst = defaultPluginRegistry.createInstance(typeId);
  disableConflictingLegacyFx(track, typeId);
  track.plugins = [...(track.plugins ?? []), inst];
  return inst;
}

// Never create an editable control for a placeholder, even if its type ID is known.
export function insertDefinition(inst: PluginInstance) {
  const def = defaultPluginRegistry.getForState(inst.typeId, inst.stateVersion);
  return def && !def.metadataOnly && def.kind !== "instrument" ? def : undefined;
}

export function duplicateTrackDevice(track: Track, instanceId: string): PluginInstance | null {
  const list = track.plugins;
  if (!list || list.length === 0) return null;
  const idx = list.findIndex((inst) => inst.instanceId === instanceId);
  if (idx < 0) return null;
  const src = list[idx]!;
  if (list.length >= MAX_TRACK_PLUGINS) return null;
  const copy: PluginInstance = { ...clonePluginInstance(src), instanceId: crypto.randomUUID() };
  const next = [...list];
  next.splice(idx + 1, 0, copy);
  track.plugins = next;
  return copy;
}

export function reorderTrackDevices(track: Track, fromIndex: number, toIndex: number): boolean {
  const list = track.plugins;
  if (!list || list.length < 2) return false;
  if (fromIndex < 0 || fromIndex >= list.length) return false;
  if (toIndex < 0 || toIndex >= list.length || fromIndex === toIndex) return false;
  const next = [...list];
  const [moved] = next.splice(fromIndex, 1);
  if (!moved) return false;
  next.splice(toIndex, 0, moved);
  track.plugins = next;
  return true;
}

export function moveTrackDeviceById(track: Track, instanceId: string, delta: -1 | 1): boolean {
  const list = track.plugins;
  if (!list || list.length < 2) return false;
  const idx = list.findIndex((inst) => inst.instanceId === instanceId);
  if (idx < 0) return false;
  return reorderTrackDevices(track, idx, idx + delta);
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
    if (!insertDefinition(inst) && !isWamTypeId(inst.typeId)) return inst;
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
  // Atomically prune orphaned automation lanes bound to the removed instanceId
  // so undo restores both the device and its automation together.
  if (track.automation?.length) {
    const remainingAuto = track.automation.filter((lane) => {
      const parsed = parsePluginAutomationParam(lane.param);
      return !parsed || parsed.instanceId !== instanceId;
    });
    if (remainingAuto.length === 0) delete track.automation;
    else track.automation = remainingAuto;
  }
  return true;
}

export function applyDeviceParamsToTrack(
  track: Track,
  instanceId: string,
  params: Readonly<Record<string, PluginParamValue>>,
): boolean {
  const list = track.plugins;
  if (!list || list.length === 0) return false;
  let changed = false;
  track.plugins = list.map((inst) => {
    if (inst.instanceId !== instanceId) return inst;
    const def = insertDefinition(inst);
    if (!def) return inst;
    const result = validateParamsAgainstDefinition(def, { ...inst.params, ...params });
    if (result.issues.length) return inst;
    changed = true;
    return { ...inst, params: result.params };
  });
  return changed;
}

/**
 * Remaps every plugin instanceId (and any matching plugin automation lanes)
 * when duplicating an entire track so two tracks never share instance IDs.
 */
export function remapTrackPluginIdsForDuplicate(track: Track): void {
  if (!track.plugins?.length) return;
  const idMap = new Map<string, string>();
  track.plugins = track.plugins.map((inst) => {
    const freshId = crypto.randomUUID();
    idMap.set(inst.instanceId, freshId);
    return { ...clonePluginInstance(inst), instanceId: freshId };
  });
  if (track.automation?.length) {
    track.automation = track.automation.map((lane) => {
      const parsed = parsePluginAutomationParam(lane.param);
      if (!parsed) return lane;
      const mapped = idMap.get(parsed.instanceId);
      if (!mapped) return lane;
      return { ...lane, param: makePluginAutomationParam(mapped, parsed.paramId) };
    });
  }
}

export function formatPluginParamReadout(
  typeId: string,
  paramId: string,
  value: PluginParamValue,
): string {
  const def = defaultPluginRegistry.get(typeId);
  const desc = def?.parameters.find((p) => p.id === paramId);
  if (desc?.formatDisplay) return desc.formatDisplay(value);
  if (typeId === GAIN_DEVICE_TYPE_ID && paramId === "gainDb") return formatGainDb(value);
  return String(value);
}

function renderParamRows(
  trackId: string,
  inst: PluginInstance,
  displayName: string,
  idSuffix: string,
): string {
  const def = insertDefinition(inst);
  if (!def) return "";
  const safeTrackId = escapeHtml(trackId);
  const safeInstId = escapeHtml(inst.instanceId);
  const safeTypeId = escapeHtml(inst.typeId);
  const domTrack = sanitizeDomId(trackId);
  const domInst = sanitizeDomId(inst.instanceId);

  const parameters = inst.typeId === EQ8_DEVICE_TYPE_ID
    ? [...def.parameters].sort((a, b) => Number(b.id === "analyzerMode") - Number(a.id === "analyzerMode"))
    : def.parameters;
  return parameters
    .map((param) => {
      if (param.type !== "number") {
        const key = escapeHtml(param.id);
        const val = inst.params[param.id] ?? param.defaultValue;
        const data = `data-plugin-instance="${safeInstId}" data-plugin-type="${safeTypeId}" data-track="${safeTrackId}"`;
        const label = `<span class="device-param-label">${escapeHtml(param.label)}</span>`;
        const id = `dev-${domTrack}-${domInst}-${sanitizeDomId(param.id)}${idSuffix}`;
        if (param.type === "boolean") {
          return `<label class="device-param-row device-choice">${label}<input id="${id}" type="checkbox" data-plugin-param-bool="${key}" ${data}${val ? " checked" : ""}></label>`;
        }
        if (param.type === "enum" && param.enumValues) {
          const options = param.enumValues.map(o =>
            `<option value="${escapeHtml(o.value)}"${o.value === val ? " selected" : ""}>${escapeHtml(o.label)}</option>`).join("");
          return `<label class="device-param-row device-choice">${label}<select id="${id}" data-plugin-param-enum="${key}" ${data}>${options}</select></label>`;
        }
        return "";
      }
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
      const sliderId = `dev-${domTrack}-${domInst}-${sanitizeDomId(param.id)}${idSuffix}`;
      const numId = `${sliderId}-num`;
      const autoBtn = param.automatable
        ? `<button type="button" class="device-btn device-btn--auto" data-act="plugin-automate" data-plugin-instance="${safeInstId}" data-plugin-param="${safeParamId}" data-track="${safeTrackId}" title="Automate ${safeLabel}">Auto</button>`
        : "";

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
        autoBtn +
        `</div>`
      );
    })
    .join("");
}

/**
 * Renders the editable FX Rack Signal Chain section inside FX Rack.
 */
export function renderDeviceChainSection(
  trackId: string,
  plugins: readonly PluginInstance[] = [],
  chainOptions: DeviceChainUiOptions | boolean = {},
): string {
  const options = typeof chainOptions === "boolean" ? {stripBypassed: chainOptions} : chainOptions;
  const safeTrackId = escapeHtml(trackId);
  const count = plugins.length;
  const countLabel = count === 1 ? "1 device" : `${count} devices`;
  const budget =
    options.budget ?? checkPluginBudget([{ id: trackId, plugins }], trackId, 0);
  const insertDisabled = budget.trackCount >= budget.trackMax || budget.projectCount >= budget.projectMax
    ? ' disabled title="Insert limit reached"' : "";
  const rackPresets: RackPreset[] = listRackPresets(options.storage);
  const collapsedIds = options.collapsedIds ?? new Set<string>();
  const deviceAbActive = options.deviceAbActive ?? new Set<string>();
  const focusedId = options.focusedInstanceId ?? null;
  const clipboard = options.clipboard ?? null;

  const typeTotals = new Map<string, number>();
  for (const inst of plugins) {
    typeTotals.set(inst.typeId, (typeTotals.get(inst.typeId) ?? 0) + 1);
  }
  const typeSeen = new Map<string, number>();
  const displayNames = new Map<string, string>();
  for (const inst of plugins) {
    const def = insertDefinition(inst);
    const seen = (typeSeen.get(inst.typeId) ?? 0) + 1;
    typeSeen.set(inst.typeId, seen);
    const multi = (typeTotals.get(inst.typeId) ?? 0) > 1;
    const device = def ?? resolveAllowlistedWam(inst.typeId, inst.stateVersion);
    displayNames.set(
      inst.instanceId,
      device
        ? inst.label ?? (multi ? `${device.name} #${seen}` : device.name)
        : inst.label ?? "Unavailable device",
    );
  }

  // Visible signal flow strip: IN -> [1. Drive] -> [2. Delay] -> OUT
  const flowStrip =
    `<div class="signal-flow-bar" role="region" aria-label="Signal flow order">` +
    `<span class="signal-flow-endpoint">IN</span>` +
    (count === 0
      ? `<span class="signal-flow-arrow" aria-hidden="true">→</span><span class="signal-flow-direct">Direct (no inserts)</span>`
      : plugins
          .map((inst, idx) => {
            const def = insertDefinition(inst);
            const name = escapeHtml(displayNames.get(inst.instanceId) ?? inst.typeId);
            const isFocused = focusedId === inst.instanceId;
            const wam = isWamTypeId(inst.typeId);
            const cls = !def && !resolveAllowlistedWam(inst.typeId, inst.stateVersion)
              ? "is-unavailable"
              : inst.bypass || options.stripBypassed
                ? "is-bypassed"
                : "is-active";
            return (
              `<span class="signal-flow-arrow" aria-hidden="true">→</span>` +
              `<button type="button" class="signal-flow-node ${cls}${isFocused ? " is-focused" : ""}"` +
              ` data-act="${wam ? "wam-focus" : "plugin-focus"}" data-plugin-instance="${escapeHtml(inst.instanceId)}" data-track="${safeTrackId}"` +
              ` aria-pressed="${isFocused ? "true" : "false"}"` +
              ` title="Focus ${name} (slot ${idx + 1})">` +
              `<span class="signal-flow-idx">${idx + 1}</span>` +
              `<span class="signal-flow-name">${name}</span>` +
              (inst.bypass ? `<span class="signal-flow-flag">BYP</span>` : "") +
              `</button>`
            );
          })
          .join("")) +
    `<span class="signal-flow-arrow" aria-hidden="true">→</span>` +
    `<span class="signal-flow-endpoint">OUT</span>` +
    `</div>`;

  // Rack preset & A/B bar
  const rackPresetOptions =
    `<option value="">Load rack preset…</option>` +
    rackPresets
      .map(
        (rp) =>
          `<option value="${escapeHtml(rp.id)}">${escapeHtml(rp.name)}${rp.factory ? "" : " (Saved)"}</option>`,
      )
      .join("");

  const rackTools =
    `<div class="device-chain-toolbar">` +
    `<div class="device-chain-add-group">` +
    `<button type="button" class="amp-action-btn device-add-btn" data-act="plugin-add" data-plugin-type="${DRIVE_DEVICE_TYPE_ID}" data-track="${safeTrackId}"${insertDisabled}>+ Overdrive</button>` +
    `<button type="button" class="amp-action-btn device-add-btn" data-act="plugin-add" data-plugin-type="${DELAY_DEVICE_TYPE_ID}" data-track="${safeTrackId}"${insertDisabled}>+ Delay</button>` +
    `<button type="button" class="amp-action-btn device-add-btn" data-act="plugin-add" data-plugin-type="${GAIN_DEVICE_TYPE_ID}" data-track="${safeTrackId}"${insertDisabled}>+ Utility Gain</button>` +
    `<button type="button" class="amp-action-btn device-add-btn" data-act="plugin-add" data-plugin-type="${EQ8_DEVICE_TYPE_ID}" data-track="${safeTrackId}"${insertDisabled}>+ EQ-8</button>` +
    `<button type="button" class="amp-action-btn device-add-btn" data-act="plugin-add" data-plugin-type="${MIX_COMP_TYPE_ID}" data-track="${safeTrackId}"${insertDisabled}>+ Comp</button>` +
    `<button type="button" class="amp-action-btn device-add-btn" data-act="plugin-add" data-plugin-type="${MIX_LIMITER_TYPE_ID}" data-track="${safeTrackId}"${insertDisabled}>+ Limiter</button>` +
    `<button type="button" class="device-btn" data-act="plugin-open-browser" data-track="${safeTrackId}">Browse…</button>` +
    `</div>` +
    `<div class="device-chain-preset-group">` +
    `<button type="button" class="device-btn${options.rackAbActive ? " is-active-ab" : ""}" data-act="rack-ab-toggle" data-track="${safeTrackId}" aria-pressed="${options.rackAbActive ? "true" : "false"}" title="Compare A/B rack chain">${options.rackAbActive ? "Rack B" : "Rack A/B"}</button>` +
    `<select class="device-preset-select" data-rack-preset-select="${safeTrackId}" aria-label="Load rack preset">${rackPresetOptions}</select>` +
    `<button type="button" class="device-btn" data-act="rack-preset-save" data-track="${safeTrackId}"${count === 0 ? " disabled" : ""}>Save Rack</button>` +
    `<button type="button" class="device-btn" data-act="rack-preset-import" data-track="${safeTrackId}">Import JSON</button>` +
    `</div>` +
    `</div>`;

  const cards =
    count === 0
      ? `<div class="device-chain-empty">` +
        `<p>No insert devices yet. Choose an effect above or drag one from Sounds.</p>` +
        `</div>`
      : `<div class="device-chain-list" role="list">` +
        plugins
          .map((inst, idx) => {
            const safeInstId = escapeHtml(inst.instanceId);
            const safeTypeId = escapeHtml(inst.typeId);
            const def = insertDefinition(inst);
            const rawName = displayNames.get(inst.instanceId) ?? inst.typeId;
            const displayName = escapeHtml(rawName);
            const isCollapsed = collapsedIds.has(inst.instanceId);
            const isFocused = focusedId === inst.instanceId;
            const isFirst = idx === 0;
            const isLast = idx === count - 1;
            const isAbB = deviceAbActive.has(inst.instanceId);
            const canPaste = Boolean(clipboard && clipboard.typeId === inst.typeId && clipboard.stateVersion === inst.stateVersion);

            const moveButtons =
              `<button type="button" class="device-btn device-btn--icon" data-plugin-move="${safeInstId}" data-dir="-1" data-track="${safeTrackId}"${isFirst ? " disabled" : ""} aria-label="Move ${displayName} earlier in signal chain" title="Move earlier">←</button>` +
              `<button type="button" class="device-btn device-btn--icon" data-plugin-move="${safeInstId}" data-dir="1" data-track="${safeTrackId}"${isLast ? " disabled" : ""} aria-label="Move ${displayName} later in signal chain" title="Move later">→</button>`;

            if (isWamTypeId(inst.typeId)) {
              const available = !!resolveAllowlistedWam(inst.typeId, inst.stateVersion);
              return (
                `<article class="device-card${available ? "" : " is-unavailable"}" role="listitem" draggable="true"` +
                ` data-plugin-instance="${safeInstId}" data-plugin-type="${safeTypeId}" data-plugin-index="${idx}">` +
                `<div class="device-card-head"><div class="device-card-title-group">` +
                `<span class="device-slot-index">${idx + 1}</span><span class="device-card-title">${displayName}</span>` +
                `<span class="device-state-pill">${available ? "WAM" : "WAM unavailable"}</span></div>` +
                `<div class="device-card-actions">${moveButtons}` +
                `<button type="button" class="device-btn" data-act="wam-focus" data-plugin-instance="${safeInstId}">Edit WAM</button>` +
                `<button type="button" class="amp-bypass-btn device-btn" data-plugin-bypass="${safeInstId}" data-track="${safeTrackId}" aria-pressed="${inst.bypass}">${inst.bypass ? "Bypassed" : "Bypass"}</button>` +
                `<button type="button" class="device-btn device-btn--remove" data-plugin-remove="${safeInstId}" data-track="${safeTrackId}">Remove</button>` +
                `</div></div></article>`
              );
            }

            if (!def) {
              const reason = defaultPluginRegistry.get(inst.typeId)?.metadataOnly
                ? "is controlled by the channel strip and cannot run twice"
                : "is unavailable at saved version " + inst.stateVersion;
              return (
                `<article class="device-card is-unavailable${isFocused ? " is-focused" : ""}" role="listitem" draggable="true"` +
                ` data-plugin-instance="${safeInstId}" data-plugin-type="${safeTypeId}" data-plugin-index="${idx}" data-plugin-unavailable="true">` +
                `<div class="device-card-head">` +
                `<div class="device-card-title-group">` +
                `<span class="device-slot-index">${idx + 1}</span>` +
                `<span class="device-card-title">${displayName}</span>` +
                `<span class="device-state-pill is-warn">Unavailable</span>` +
                `</div>` +
                `<div class="device-card-actions">` +
                moveButtons +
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

            const bypassed = Boolean(inst.bypass);
            const statusClass = bypassed || options.stripBypassed ? "is-bypassed" : "is-active";
            const statusText = bypassed ? "Bypassed" : options.stripBypassed ? "Rack bypassed" : "Active";
            const eqCurveHtml = !isCollapsed && inst.typeId === EQ8_DEVICE_TYPE_ID ? renderEq8InteractiveCurve(trackId, inst, options.sampleRate ?? 48000) : "";
            const controlsHtml = isCollapsed ? "" : eqCurveHtml + renderParamRows(trackId, inst, displayName, "-" + idx);

            return (
              `<article class="device-card ${statusClass}${isCollapsed ? " is-collapsed" : ""}${isFocused ? " is-focused" : ""}" role="listitem" draggable="true"` +
              ` data-plugin-instance="${safeInstId}" data-plugin-type="${safeTypeId}" data-plugin-index="${idx}">` +
              `<div class="device-card-head">` +
              `<div class="device-card-title-group">` +
              `<button type="button" class="device-collapse-btn" data-plugin-collapse="${safeInstId}" data-track="${safeTrackId}" aria-expanded="${isCollapsed ? "false" : "true"}" aria-label="${isCollapsed ? "Expand" : "Collapse"} ${displayName}">${isCollapsed ? "▸" : "▾"}</button>` +
              `<span class="device-slot-index">${idx + 1}</span>` +
              `<span class="device-card-title">${displayName}</span>` +
              `<span class="device-state-pill ${statusClass}">${statusText}</span>` +
              `</div>` +
              `<div class="device-card-actions">` +
              moveButtons +
              `<button type="button" class="device-btn${isFocused ? " is-active-ab" : ""}" data-act="plugin-focus" data-plugin-instance="${safeInstId}" data-track="${safeTrackId}" aria-pressed="${isFocused ? "true" : "false"}" title="Open focused editor">Edit</button>` +
              `<button type="button" class="amp-bypass-btn device-btn${bypassed ? " is-bypassed" : ""}"` +
              ` data-plugin-bypass="${safeInstId}" data-track="${safeTrackId}"` +
              ` aria-pressed="${bypassed ? "true" : "false"}"` +
              ` aria-label="Bypass ${displayName}" title="Bypass ${displayName}">${bypassed ? "Bypassed" : "Bypass"}</button>` +
              `<button type="button" class="device-btn${isAbB ? " is-active-ab" : ""}" data-plugin-ab="${safeInstId}" data-track="${safeTrackId}" aria-pressed="${isAbB ? "true" : "false"}" title="Compare A/B settings">${isAbB ? "B" : "A/B"}</button>` +
              `<button type="button" class="device-btn" data-plugin-duplicate="${safeInstId}" data-track="${safeTrackId}"${insertDisabled} title="Duplicate ${displayName}">Dup</button>` +
              `<button type="button" class="device-btn" data-plugin-copy="${safeInstId}" data-track="${safeTrackId}" title="Copy settings">Copy</button>` +
              (canPaste
                ? `<button type="button" class="device-btn" data-plugin-paste="${safeInstId}" data-track="${safeTrackId}" title="Paste ${escapeHtml(clipboard!.sourceName)} settings">Paste</button>`
                : "") +
              `<button type="button" class="device-btn"` +
              ` data-plugin-reset="${safeInstId}" data-track="${safeTrackId}"` +
              ` aria-label="Reset ${displayName} to defaults" title="Reset to default">Reset</button>` +
              `<button type="button" class="device-btn device-btn--remove"` +
              ` data-plugin-remove="${safeInstId}" data-track="${safeTrackId}"` +
              ` aria-label="Remove ${displayName}" title="Remove device">Remove</button>` +
              `</div>` +
              `</div>` +
              (isCollapsed ? "" : `<div class="device-card-body">${controlsHtml}</div>`) +
              `</article>`
            );
          })
          .join("") +
        `</div>`;

  // Focused device editor panel (when a device slot is selected for focused editing)
  let focusedEditorHtml = "";
  const focusedInst = focusedId ? plugins.find((p) => p.instanceId === focusedId) : undefined;
  if (focusedInst) {
    const def = insertDefinition(focusedInst);
    const displayName = escapeHtml(displayNames.get(focusedInst.instanceId) ?? focusedInst.typeId);
    const safeInstId = escapeHtml(focusedInst.instanceId);
    if (def) {
      const devPresets: DevicePreset[] = listDevicePresets(focusedInst.typeId, options.storage);
      const devPresetOpts =
        `<option value="">Device preset…</option>` +
        devPresets
          .map(
            (dp) =>
              `<option value="${escapeHtml(dp.id)}">${escapeHtml(dp.name)}${dp.factory ? "" : " (Saved)"}</option>`,
          )
          .join("");
      const isAbB = deviceAbActive.has(focusedInst.instanceId);
      focusedEditorHtml =
        `<div class="device-focused-editor" role="region" aria-label="Focused editor for ${displayName}" data-focused-editor="${safeInstId}">` +
        `<div class="device-focused-head">` +
        `<div class="device-focused-title"><strong>${displayName}</strong> <span class="device-focused-meta">${escapeHtml(def.vendor)} · 0 ms latency</span></div>` +
        `<div class="device-focused-actions">` +
        `<select class="device-preset-select" data-device-preset-select="${safeInstId}" data-track="${safeTrackId}" aria-label="Load preset for ${displayName}">${devPresetOpts}</select>` +
        `<button type="button" class="device-btn" data-plugin-preset-save="${safeInstId}" data-track="${safeTrackId}">Save Preset</button>` +
        `<button type="button" class="device-btn${isAbB ? " is-active-ab" : ""}" data-plugin-ab="${safeInstId}" data-track="${safeTrackId}" aria-pressed="${isAbB ? "true" : "false"}">${isAbB ? "Compare B" : "Compare A/B"}</button>` +
        `<button type="button" class="device-btn" data-act="plugin-focus-close" data-track="${safeTrackId}" aria-label="Close focused editor (Escape)">Close (Esc)</button>` +
        `</div>` +
        `</div>` +
        `<div class="device-focused-body">${focusedInst.typeId === EQ8_DEVICE_TYPE_ID ? renderEq8InteractiveCurve(trackId, focusedInst, options.sampleRate ?? 48000) : ""}${renderParamRows(trackId, focusedInst, displayName, "-focus")}</div>` +
        `</div>`;
    }
  }

  const budgetClass =
    budget.level === "limit" ? "is-limit" : budget.level === "warn" ? "is-warn" : "is-ok";

  return (
    `<section class="device-chain-section" data-device-chain="${safeTrackId}" aria-label="Insert Devices Signal Chain">` +
    `<header class="device-chain-header">` +
    `<div class="device-chain-heading">` +
    `<h4 class="device-chain-title">Signal Chain${options.trackName ? ` · ${escapeHtml(options.trackName)}` : ""}</h4>` +
    `<span class="device-chain-count">${countLabel}</span>` +
    `<span class="device-budget-pill ${budgetClass}" data-plugin-budget="${budget.level}" title="${escapeHtml(budget.message)}">${budget.trackCount}/${budget.trackMax} slots</span>` +
    `</div>` +
    `</header>` +
    flowStrip +
    rackTools +
    focusedEditorHtml +
    cards +
    `</section>`
  );
}
