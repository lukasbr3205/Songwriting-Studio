/**
 * Interactive Tick-Based Automation Lane Editor (Step 06).
 * Supports Volume (dB), Pan, Room Send (%), and Delay Send (%):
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
  Project,
  Track,
} from "../storage/project.ts";
import { AUTOMATION_PARAM_RANGES, PPQ } from "../storage/project.ts";
import { evaluateAutomationAtTick, getTrackAutomationLane } from "../audio/automation.ts";
import { projectEndTick } from "../audio/events.ts";

export interface AutomationUiState {
  param: AutomationParam;
  selectedIndex: number;
  curveMode: AutomationCurve;
}

const PARAM_LABELS: Record<AutomationParam, { label: string; unit: string; step: number }> = {
  gainDb: { label: "Volume", unit: "dB", step: 0.5 },
  pan: { label: "Pan", unit: "", step: 0.05 },
  sendRoom: { label: "Room Send", unit: "%", step: 1 },
  sendDelay: { label: "Delay Send", unit: "%", step: 1 },
};

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}

export function trackFallbackValue(track: Track, param: AutomationParam): number {
  if (param === "gainDb") return track.gainDb;
  if (param === "pan") return track.pan;
  if (param === "sendRoom") return track.sends?.find((s) => s.target === "room")?.level ?? 0;
  return track.sends?.find((s) => s.target === "delay")?.level ?? 0;
}

function formatAutoVal(param: AutomationParam, value: number): string {
  if (param === "gainDb") return `${value > 0 ? "+" : ""}${value.toFixed(1)} dB`;
  if (param === "pan") {
    if (Math.abs(value) < 0.02) return "C";
    return value < 0 ? `L${Math.round(Math.abs(value) * 100)}` : `R${Math.round(value * 100)}`;
  }
  return `${Math.round(value)}%`;
}

export function renderAutomationPanel(
  project: Project,
  track: Track | undefined,
  state: AutomationUiState,
): string {
  if (!track) {
    return `<div class="auto-panel auto-panel--empty">Select a track to edit Volume, Pan, or Send automation.</div>`;
  }
  const param = state.param;
  const meta = PARAM_LABELS[param];
  const [minVal, maxVal] = AUTOMATION_PARAM_RANGES[param];
  const lane: AutomationLane | undefined = getTrackAutomationLane(track, param);
  const enabled = lane ? lane.enabled !== false : true;
  const points = lane?.points ?? [];
  const fallback = trackFallbackValue(track, param);
  const maxTick = Math.max(PPQ * 16, projectEndTick(project));
  const selIdx = state.selectedIndex >= 0 && state.selectedIndex < points.length ? state.selectedIndex : points.length - 1;
  const selPt = selIdx >= 0 ? points[selIdx] : undefined;

  const W = 680;
  const H = 128;
  const padX = 12;
  const padY = 12;
  const plotW = W - padX * 2;
  const plotH = H - padY * 2;
  const xOf = (tick: number) => padX + (Math.max(0, Math.min(maxTick, tick)) / maxTick) * plotW;
  const yOf = (val: number) => padY + (1 - (Math.max(minVal, Math.min(maxVal, val)) - minVal) / (maxVal - minVal)) * plotH;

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
  const zeroY = param === "gainDb" || param === "pan" ? yOf(0) : null;

  // Polyline path honoring linear & hold segments and pre-first-point flat value
  let pathD = "";
  if (points.length === 0) {
    const y = yOf(fallback).toFixed(1);
    pathD = `M ${padX} ${y} L ${W - padX} ${y}`;
  } else {
    const y0 = yOf(evaluateAutomationAtTick(lane, 0, fallback)).toFixed(1);
    pathD = `M ${xOf(0).toFixed(1)} ${y0}`;
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const px = xOf(p.tick).toFixed(1);
      const py = yOf(p.value).toFixed(1);
      const prev = i > 0 ? points[i - 1] : undefined;
      if (prev && prev.curve === "hold") {
        pathD += ` L ${px} ${yOf(prev.value).toFixed(1)} L ${px} ${py}`;
      } else {
        pathD += ` L ${px} ${py}`;
      }
    }
    const last = points[points.length - 1];
    pathD += ` L ${xOf(maxTick).toFixed(1)} ${yOf(last.value).toFixed(1)}`;
  }

  const circles = points.map((p, idx) => {
    const cx = xOf(p.tick).toFixed(1);
    const cy = yOf(p.value).toFixed(1);
    const isSel = idx === selIdx;
    return `<circle cx="${cx}" cy="${cy}" r="${isSel ? 6 : 4.5}" class="auto-pt${isSel ? " is-selected" : ""}${p.curve === "hold" ? " is-hold" : ""}" data-auto-pt="${idx}" tabindex="0" aria-label="Point ${idx + 1}: tick ${p.tick}, ${esc(formatAutoVal(param, p.value))}"/>`;
  }).join("");

  const paramOpts = (Object.keys(PARAM_LABELS) as AutomationParam[]).map((k) =>
    `<option value="${k}"${k === param ? " selected" : ""}>${esc(PARAM_LABELS[k].label)}</option>`,
  ).join("");

  return `<section class="auto-panel" data-auto-track="${esc(track.id)}" data-auto-param="${param}" data-auto-max-tick="${maxTick}" aria-label="Track automation">
    <div class="auto-toolbar">
      <strong class="auto-title">Automation · ${esc(track.name)}</strong>
      <label class="auto-field">Lane
        <select class="auto-select" data-auto-lane-select>${paramOpts}</select>
      </label>
      <button type="button" class="auto-btn${enabled ? " is-active" : ""}" data-act="auto-toggle-enabled" aria-pressed="${enabled ? "true" : "false"}">${enabled ? "Read: ON" : "Bypassed"}</button>
      <label class="auto-field">Curve
        <select class="auto-select" data-auto-curve-select>
          <option value="linear"${state.curveMode === "linear" ? " selected" : ""}>Linear</option>
          <option value="hold"${state.curveMode === "hold" ? " selected" : ""}>Hold (Step)</option>
        </select>
      </label>
      <button type="button" class="auto-btn" data-act="auto-add-point">+ Point</button>
      ${selPt ? `<label class="auto-field">Tick <input type="number" class="auto-num" data-auto-num-tick min="0" max="${maxTick}" step="120" value="${selPt.tick}"/></label>
      <label class="auto-field">${esc(meta.label)} <input type="number" class="auto-num" data-auto-num-val min="${minVal}" max="${maxVal}" step="${meta.step}" value="${selPt.value}"/>${meta.unit ? `<span>${meta.unit}</span>` : ""}</label>
      <button type="button" class="auto-btn auto-btn--danger" data-act="auto-delete-point">Delete Pt</button>` : ""}
      <button type="button" class="auto-btn" data-act="auto-clear-lane"${points.length ? "" : " disabled"}>Clear Lane</button>
    </div>
    <div class="auto-canvas-wrap">
      <svg class="auto-svg${enabled ? "" : " is-bypassed"}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" data-auto-svg data-min="${minVal}" data-max="${maxVal}" data-max-tick="${maxTick}" role="img" aria-label="${esc(meta.label)} automation curve">
        ${gridLines.join("")}
        ${zeroY !== null ? `<line x1="${padX}" y1="${zeroY.toFixed(1)}" x2="${W - padX}" y2="${zeroY.toFixed(1)}" class="auto-zero-line"/>` : ""}
        <path d="${pathD}" class="auto-curve"/>
        ${circles}
      </svg>
      <div class="auto-hint">Click the lane to add a point · Drag points to move · Click a point to edit exact tick &amp; value · Identical ticks create an instant jump.</div>
    </div>
  </section>`;
}
