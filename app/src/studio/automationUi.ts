import { resolveAllowlistedWam } from "../audio/wam/wamAllowlist.ts";
/**
 * Interactive Tick-Based Automation Lane Editor (Step 06, extended Wave 03).
 * Supports Volume (dB), Pan, Room Send (%), Delay Send (%), and any automatable
 * insert device parameter bound by stable (instanceId, paramId).
 * - Draw, Select, Move, Delete points
 * - Linear vs Hold segment curve
 * - Read / Bypass lane toggle
 * - Numeric Tick & Value editing
 * - Identical-tick vertical step support
 */
import type {
  AutomationCurve,
  AutomationLane,
  AutomationParam,
  BuiltinAutomationParam,
  Project,
  Track,
} from "../storage/project.ts";
import {
  AUTOMATION_PARAM_RANGES,
  MAX_AUTOMATION_LANES,
  MAX_AUTOMATION_POINTS_PER_TRACK,
  MAX_POINTS_PER_LANE,
  PPQ,
  countAutomationPoints,
  isBuiltinAutomationParam,
  makePluginAutomationParam,
  parsePluginAutomationParam,
} from "../storage/project.ts";
import { defaultPluginRegistry } from "../audio/plugin/index.ts";
import { evaluateAutomationAtTick, getTrackAutomationLane } from "../audio/automation.ts";
import { projectEndTick } from "../audio/events.ts";

export interface AutomationUiState {
  param: AutomationParam;
  selectedIndex: number;
  curveMode: AutomationCurve;
}

export interface AutomationParamMeta {
  readonly param: AutomationParam;
  readonly label: string;
  readonly unit: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly isPlugin: boolean;
}

const BUILTIN_LABELS: Record<BuiltinAutomationParam, { label: string; unit: string; step: number }> = {
  gainDb: { label: "Volume", unit: "dB", step: 0.5 },
  pan: { label: "Pan", unit: "", step: 0.05 },
  sendRoom: { label: "Room Send", unit: "%", step: 1 },
  sendDelay: { label: "Delay Send", unit: "%", step: 1 },
};

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}

/** Adding at an existing tick creates a step and consumes another point. */
export function automationEditLimit(
  track: Track | undefined, param: AutomationParam, action: "toggle" | "add",
): string | undefined {
  if (!track) return "Select a track to edit automation.";
  const lanes = track.automation ?? [];
  const lane = getTrackAutomationLane(track, param);
  if (!lane && lanes.length >= MAX_AUTOMATION_LANES) {
    return `This track has ${MAX_AUTOMATION_LANES} automation lanes. Clear a lane before adding another.`;
  }
  if (action === "toggle") return;
  if (lane && lane.points.length >= MAX_POINTS_PER_LANE) {
    return `This lane has ${MAX_POINTS_PER_LANE} points. Delete a point before adding another.`;
  }
  if (countAutomationPoints(lanes) >= MAX_AUTOMATION_POINTS_PER_TRACK) {
    return `This track has ${MAX_AUTOMATION_POINTS_PER_TRACK} automation points. Delete a point before adding another.`;
  }
}

export function listTrackAutomationParams(track: Track | undefined): AutomationParamMeta[] {
  const out: AutomationParamMeta[] = (Object.keys(BUILTIN_LABELS) as BuiltinAutomationParam[]).map(
    (k) => {
      const [min, max] = AUTOMATION_PARAM_RANGES[k];
      return {
        param: k,
        label: BUILTIN_LABELS[k].label,
        unit: BUILTIN_LABELS[k].unit,
        min,
        max,
        step: BUILTIN_LABELS[k].step,
        isPlugin: false,
      };
    },
  );
  if (!track?.plugins?.length) return out;

  const totals = new Map<string, number>();
  for (const inst of track.plugins) {
    totals.set(inst.typeId, (totals.get(inst.typeId) ?? 0) + 1);
  }
  const seen = new Map<string, number>();

  for (const inst of track.plugins) {
    const def = defaultPluginRegistry.getForState(inst.typeId, inst.stateVersion);
    const idx = (seen.get(inst.typeId) ?? 0) + 1;
    seen.set(inst.typeId, idx);
    const wam = resolveAllowlistedWam(inst.typeId, inst.stateVersion);
    if (wam?.supportsAutomation && wam.supportsEffect && typeof wam.defaultParams.gain === "number") {
      const label = inst.label ?? (totals.get(inst.typeId)! > 1 ? `${wam.name} #${idx}` : wam.name);
      out.push({ param: makePluginAutomationParam(inst.instanceId, "gain"), label: `${label} · Gain`,
        unit: "", min: 0, max: 2, step: 0.01, isPlugin: true });
      continue;
    }
    if (!def || def.metadataOnly || def.kind === "instrument" || !def.capabilities.automatable) continue;
    const devLabel = inst.label ?? ((totals.get(inst.typeId) ?? 0) > 1 ? `${def.name} #${idx}` : def.name);
    for (const p of def.parameters) {
      if (!p.automatable || p.type !== "number") continue;
      out.push({
        param: makePluginAutomationParam(inst.instanceId, p.id),
        label: `${devLabel} · ${p.label}`,
        unit: p.unit,
        min: p.min ?? 0,
        max: p.max ?? 100,
        step: p.step ?? 0.5,
        isPlugin: true,
      });
    }
  }
  return out;
}

export function getAutomationParamMeta(
  track: Track | undefined,
  param: AutomationParam,
): AutomationParamMeta {
  const list = listTrackAutomationParams(track);
  const exact = list.find((m) => m.param === param);
  if (exact) return exact;
  if (isBuiltinAutomationParam(param)) {
    const [min, max] = AUTOMATION_PARAM_RANGES[param];
    return {
      param,
      label: BUILTIN_LABELS[param].label,
      unit: BUILTIN_LABELS[param].unit,
      min,
      max,
      step: BUILTIN_LABELS[param].step,
      isPlugin: false,
    };
  }
  const parsed = parsePluginAutomationParam(param);
  return {
    param,
    label: parsed ? `Device (${parsed.paramId})` : String(param),
    unit: "",
    min: -36,
    max: 100,
    step: 0.5,
    isPlugin: true,
  };
}

export function trackFallbackValue(track: Track, param: AutomationParam): number {
  if (param === "gainDb") return track.gainDb;
  if (param === "pan") return track.pan;
  if (param === "sendRoom") return track.sends?.find((s) => s.target === "room")?.level ?? 0;
  if (param === "sendDelay") return track.sends?.find((s) => s.target === "delay")?.level ?? 0;
  const parsed = parsePluginAutomationParam(param);
  if (parsed && track.plugins?.length) {
    const inst = track.plugins.find((pl) => pl.instanceId === parsed.instanceId);
    if (inst) {
      const def = defaultPluginRegistry.getForState(inst.typeId, inst.stateVersion);
      const wam = resolveAllowlistedWam(inst.typeId, inst.stateVersion);
      if (wam?.supportsAutomation && parsed.paramId === "gain" && typeof wam.defaultParams.gain === "number") {
        return typeof inst.params.gain === "number" ? inst.params.gain : wam.defaultParams.gain;
      }
      const desc = def?.parameters.find((p) => p.id === parsed.paramId);
      if (!desc?.automatable || desc.type !== "number" || !def?.capabilities.automatable) return 0;
      const val = inst.params[parsed.paramId];
      if (typeof val === "number" && Number.isFinite(val)) return val;
      if (typeof desc.defaultValue === "number") return desc.defaultValue;
    }
  }
  return 0;
}

function formatAutoVal(track: Track, param: AutomationParam, value: number): string {
  if (param === "gainDb") return `${value > 0 ? "+" : ""}${value.toFixed(1)} dB`;
  if (param === "pan") {
    if (Math.abs(value) < 0.02) return "C";
    return value < 0 ? `L${Math.round(Math.abs(value) * 100)}` : `R${Math.round(value * 100)}`;
  }
  if (param === "sendRoom" || param === "sendDelay") return `${Math.round(value)}%`;
  const parsed = parsePluginAutomationParam(param);
  if (parsed && track.plugins?.length) {
    const inst = track.plugins.find((pl) => pl.instanceId === parsed.instanceId);
    const def = inst ? defaultPluginRegistry.getForState(inst.typeId, inst.stateVersion) : undefined;
    const desc = def?.parameters.find((p) => p.id === parsed.paramId);
    if (desc?.formatDisplay) return desc.formatDisplay(value);
    if (desc?.unit) return `${value.toFixed(1)} ${desc.unit}`;
  }
  return value.toFixed(1);
}

export function renderAutomationPanel(
  project: Project,
  track: Track | undefined,
  state: AutomationUiState,
): string {
  if (!track) {
    return `<div class="auto-panel auto-panel--empty">Select a track to edit Volume, Pan, Send, or FX Device automation.</div>`;
  }
  const available = listTrackAutomationParams(track);
  const param: AutomationParam = available.some((a) => a.param === state.param)
    ? state.param
    : "gainDb";
  const meta = getAutomationParamMeta(track, param);
  const minVal = meta.min;
  const maxVal = meta.max;
  const lane: AutomationLane | undefined = getTrackAutomationLane(track, param);
  const enabled = lane ? lane.enabled !== false : true;
  const points = lane?.points ?? [];
  const fallback = trackFallbackValue(track, param);
  const maxTick = Math.max(PPQ * 16, projectEndTick(project), points.at(-1)?.tick ?? 0);
  const selIdx = state.selectedIndex >= 0 && state.selectedIndex < points.length ? state.selectedIndex : points.length - 1;
  const selPt = selIdx >= 0 ? points[selIdx] : undefined;

  const curve = selPt ? (selPt.curve ?? "linear") : state.curveMode;
  // Event handlers must use the rendered lane even after switching tracks or removing an insert.
  const target = `data-auto-track="${esc(track.id)}" data-auto-param="${esc(param)}" data-auto-index="${selIdx}"`;
  const W = 680;
  const H = 128;
  const padX = 12;
  const padY = 12;
  const plotW = W - padX * 2;
  const plotH = H - padY * 2;
  const span = Math.max(1e-6, maxVal - minVal);
  const xOf = (tick: number) => padX + (Math.max(0, Math.min(maxTick, tick)) / maxTick) * plotW;
  const yOf = (val: number) => padY + (1 - (Math.max(minVal, Math.min(maxVal, val)) - minVal) / span) * plotH;

  // Bar grid lines
  const barTicks = PPQ * 4;
  const gridLines: string[] = [];
  for (let tk = 0; tk <= maxTick; tk += barTicks) {
    const x = xOf(tk).toFixed(1);
    const barNum = Math.floor(tk / barTicks) + 1;
    gridLines.push(`<line x1="${x}" y1="${padY}" x2="${x}" y2="${H - padY}" class="auto-grid-line"/>`);
    if (barNum === 1 || barNum % 2 === 1) {
      gridLines.push(`<text x="${(Number(x) + 3).toFixed(1)}" y="${H - 2}" class="auto-grid-label">B${barNum}</text>`);
    }
  }
  const zeroY = minVal < 0 && maxVal > 0 ? yOf(0) : null;

  // Polyline path honoring linear & hold segments and pre-first-point flat value
  let pathD = "";
  if (points.length === 0) {
    const y = yOf(fallback).toFixed(1);
    pathD = `M ${padX} ${y} L ${W - padX} ${y}`;
  } else {
    const y0 = yOf(evaluateAutomationAtTick(lane, 0, fallback)).toFixed(1);
    pathD = `M ${xOf(0).toFixed(1)} ${y0}`;
    for (let i = 0; i < points.length; i++) {
      const p = points[i]!;
      const px = xOf(p.tick).toFixed(1);
      const py = yOf(p.value).toFixed(1);
      const prev = i > 0 ? points[i - 1] : undefined;
      if (prev && prev.curve === "hold") {
        pathD += ` L ${px} ${yOf(prev.value).toFixed(1)} L ${px} ${py}`;
      } else {
        pathD += ` L ${px} ${py}`;
      }
    }
    const last = points[points.length - 1]!;
    pathD += ` L ${xOf(maxTick).toFixed(1)} ${yOf(last.value).toFixed(1)}`;
  }

  const circles = points.map((p, idx) => {
    const cx = xOf(p.tick).toFixed(1);
    const cy = yOf(p.value).toFixed(1);
    const isSel = idx === selIdx;
    return `<circle cx="${cx}" cy="${cy}" r="${isSel ? 6 : 4.5}" class="auto-pt${isSel ? " is-selected" : ""}${p.curve === "hold" ? " is-hold" : ""}" data-auto-pt="${idx}" tabindex="0" aria-label="Point ${idx + 1}: tick ${p.tick}, ${esc(formatAutoVal(track, param, p.value))}"/>`;
  }).join("");

  const paramOpts = available.map((m) =>
    `<option value="${esc(m.param)}"${m.param === param ? " selected" : ""}>${esc(m.label)}</option>`,
  ).join("");

  return `<section class="auto-panel" data-auto-track="${esc(track.id)}" data-auto-param="${esc(param)}" data-auto-max-tick="${maxTick}" aria-label="Track automation">
    <div class="auto-toolbar">
      <strong class="auto-title">Automation · ${esc(track.name)}</strong>
      <label class="auto-field">Lane
        <select class="auto-select" data-auto-lane-select>${paramOpts}</select>
      </label>
      <button type="button" class="auto-btn${enabled ? " is-active" : ""}" data-act="auto-toggle-enabled" ${target} aria-pressed="${enabled ? "true" : "false"}">${enabled ? "Read: ON" : "Bypassed"}</button>
      <label class="auto-field">Curve
        <select class="auto-select" data-auto-curve-select ${target}>
          <option value="linear"${curve === "linear" ? " selected" : ""}>Linear</option>
          <option value="hold"${curve === "hold" ? " selected" : ""}>Hold (Step)</option>
        </select>
      </label>
      <button type="button" class="auto-btn" data-act="auto-add-point" ${target}>+ Point</button>
      ${selPt ? `<label class="auto-field">Tick <input type="number" class="auto-num" data-auto-num-tick ${target} min="0" max="${maxTick}" step="1" value="${selPt.tick}"/></label>
      <label class="auto-field">${esc(meta.label)} <input type="number" class="auto-num" data-auto-num-val ${target} min="${minVal}" max="${maxVal}" step="${meta.step}" value="${selPt.value}"/>${meta.unit ? `<span>${esc(meta.unit)}</span>` : ""}</label>
      <button type="button" class="auto-btn auto-btn--danger" data-act="auto-delete-point" ${target}>Delete Pt</button>` : ""}
      <button type="button" class="auto-btn" data-act="auto-clear-lane" ${target}${lane ? "" : " disabled"}>Clear Lane</button>
    </div>
    <div class="auto-canvas-wrap">
      <svg class="auto-svg${enabled ? "" : " is-bypassed"}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" data-auto-svg ${target} data-pad-x="${padX}" data-pad-y="${padY}" data-min="${minVal}" data-max="${maxVal}" data-max-tick="${maxTick}" role="img" aria-label="${esc(meta.label)} automation curve">
        ${gridLines.join("")}
        ${zeroY !== null ? `<line x1="${padX}" y1="${zeroY.toFixed(1)}" x2="${W - padX}" y2="${zeroY.toFixed(1)}" class="auto-zero-line"/>` : ""}
        <path d="${pathD}" class="auto-curve"/>
        ${circles}
      </svg>
      <div class="auto-hint">Click the lane to add a point · Click a point to edit exact tick &amp; value · Identical ticks create an instant jump.</div>
    </div>
  </section>`;
}
