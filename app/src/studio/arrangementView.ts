// High-performance arrangement timeline view controller:
// - Visible-window canvas waveform painting (zero full-audio rescan per frame)
// - Compact song overview minimap with viewport drag scrubbing
// - Zero-re-render pointer gesture engine for multi-clip drag, left/right trim,
//   ruler loop-brace drag/resize, marquee selection, edge auto-scroll, live HUD,
//   invalid-target feedback, and Escape/blur cancellation.
import { PPQ, type AudioClip, type Clip, type Project, type Track } from "../storage/project.ts";
import { ArrangementCoord, snapLabel, type SnapMode } from "./arrangementCoord.ts";
import { findOverlaps, isTrackCompatible } from "./arrange.ts";
import { drawWaveformSlice, getWaveformMipmapById } from "./recording.ts";

export interface TimelineGestureCallbacks {
  getProject: () => Project;
  getCoord: () => ArrangementCoord;
  getSnapMode: () => SnapMode;
  getSelectedClipIds: () => ReadonlySet<string>;
  getLoopRange: () => { startTick: number; endTick: number };
  setSelection: (trackId: string, clipId: string, mode?: "replace" | "toggle" | "range") => void;
  setMultiSelection: (clipIds: string[], primaryTrackId?: string, primaryClipId?: string) => void;
  commitMove: (
    refs: { trackId: string; clipId: string }[],
    deltaTicks: number,
    trackDelta: number,
    targetTrackId: string | undefined,
    altNewLane: boolean,
  ) => void;
  commitTrimLeft: (trackId: string, clipId: string, newStartTick: number) => void;
  commitTrimRight: (trackId: string, clipId: string, newLengthTicks: number) => void;
  commitLoopRange: (startTick: number, endTick: number) => void;
  onStatus: (msg: string) => void;
  onError: (err: unknown) => void;
  onSeek: (tick: number) => void;
  onDoubleClickClip: (trackId: string, clipId: string) => void;
  onUserScroll: () => void;
  onWheelZoom: (deltaY: number, clientX: number) => void;
}

const TRACK_HEAD_FALLBACK = 208;

function getHeaderWidth(scroller: HTMLElement): number {
  const head = scroller.querySelector<HTMLElement>(".track-head");
  return head ? head.getBoundingClientRect().width : TRACK_HEAD_FALLBACK;
}

/**
 * Paint ONLY the visible horizontal interval of every audio clip's `<canvas class="clip-wave-canvas">`
 * inside `#timeline-scroll`, reading exclusively from cached multi-resolution waveform peaks.
 */
export function paintVisibleWaveforms(
  scroller: HTMLElement | null,
  project: Project,
  coord: ArrangementCoord,
): void {
  if (!scroller) return;
  const canvases = scroller.querySelectorAll<HTMLCanvasElement>("canvas.clip-wave-canvas");
  if (!canvases.length) return;
  const headW = getHeaderWidth(scroller);
  const viewStartPx = Math.max(0, scroller.scrollLeft - 80);
  const viewEndPx = scroller.scrollLeft + Math.max(300, scroller.clientWidth - headW) + 80;
  const clipIndex = new Map<string, AudioClip>();
  for (const t of project.tracks) {
    for (const c of t.clips) {
      if (c.kind === "audio") clipIndex.set(c.id, c);
    }
  }
  const dpr = Math.min(2, window.devicePixelRatio || 1);

  canvases.forEach((canvas) => {
    const clipId = canvas.dataset.clip;
    if (!clipId) return;
    const c = clipIndex.get(clipId);
    if (!c) return;
    const peaks = getWaveformMipmapById(c.audioId);
    if (!peaks) return;

    const clipLeftPx = coord.tickToPx(c.startTick);
    const clipWidthPx = Math.max(12, coord.tickToPx(c.lengthTicks) - 2);
    const clipRightPx = clipLeftPx + clipWidthPx;
    if (clipRightPx < viewStartPx || clipLeftPx > viewEndPx) return;

    const visLeftInClip = Math.max(0, viewStartPx - clipLeftPx);
    const visRightInClip = Math.min(clipWidthPx, viewEndPx - clipLeftPx);
    const drawCssW = Math.max(1, Math.ceil(visRightInClip - visLeftInClip));
    const drawCssH = Math.max(16, Math.round(canvas.parentElement?.clientHeight ? canvas.parentElement.clientHeight - 16 : 24));

    canvas.style.left = `${Math.floor(visLeftInClip)}px`;
    canvas.style.width = `${drawCssW}px`;
    canvas.style.height = `${drawCssH}px`;

    const targetW = Math.max(1, Math.round(drawCssW * dpr));
    const targetH = Math.max(16, Math.round(drawCssH * dpr));
    if (canvas.width !== targetW) canvas.width = targetW;
    if (canvas.height !== targetH) canvas.height = targetH;

    const totalSec = coord.tempo.secondsBetween(c.startTick, c.startTick + c.lengthTicks);
    const visStartTick = c.startTick + (visLeftInClip / clipWidthPx) * c.lengthTicks;
    const visEndTick = c.startTick + (visRightInClip / clipWidthPx) * c.lengthTicks;
    const visStartSec = coord.tempo.secondsBetween(c.startTick, visStartTick);
    const visEndSec = coord.tempo.secondsBetween(c.startTick, visEndTick);

    const styleColor = getComputedStyle(canvas).color || "rgba(244,238,229,0.85)";
    drawWaveformSlice(canvas, peaks, c.offsetSeconds, totalSec, visStartSec, visEndSec, {
      color: styleColor,
      stereo: true,
    });
  });
}

/**
 * Draw the compact song overview minimap (all clips in track color, loop band, playhead, and viewport box).
 */
export function drawMinimap(
  canvas: HTMLCanvasElement | null,
  scroller: HTMLElement | null,
  project: Project,
  coord: ArrangementCoord,
  totalTicks: number,
  playheadTick: number,
  loop: { enabled: boolean; startTick: number; endTick: number },
): void {
  if (!canvas || !scroller) return;
  const rect = canvas.getBoundingClientRect();
  const cssW = Math.max(120, Math.round(rect.width || canvas.clientWidth || 400));
  const cssH = Math.max(24, Math.round(rect.height || canvas.clientHeight || 28));
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (canvas.width !== Math.round(cssW * dpr)) canvas.width = Math.round(cssW * dpr);
  if (canvas.height !== Math.round(cssH * dpr)) canvas.height = Math.round(cssH * dpr);

  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, cssW, cssH);

  const span = Math.max(PPQ * 4, totalTicks);
  const toX = (t: number) => (t / span) * cssW;

  // Loop highlight
  if (loop.enabled && loop.endTick > loop.startTick) {
    ctx.fillStyle = "rgba(201, 122, 58, 0.22)";
    ctx.fillRect(toX(loop.startTick), 0, Math.max(2, toX(loop.endTick - loop.startTick)), cssH);
  }

  // Track clips
  const trackCount = Math.max(1, project.tracks.length);
  const rowH = Math.max(2, (cssH - 4) / trackCount);
  project.tracks.forEach((t, idx) => {
    const y = 2 + idx * rowH;
    ctx.fillStyle = t.color || "#c97a3a";
    ctx.globalAlpha = t.mute ? 0.25 : 0.85;
    for (const c of t.clips) {
      const x = toX(c.startTick);
      const w = Math.max(2, toX(c.lengthTicks));
      ctx.fillRect(x, y, w, Math.max(1.5, rowH - 1));
    }
  });
  ctx.globalAlpha = 1;

  // Playhead tick
  const phX = toX(playheadTick);
  ctx.fillStyle = "#e07a3f";
  ctx.fillRect(Math.max(0, Math.min(cssW - 1.5, phX)), 0, 1.5, cssH);

  // Viewport rectangle
  const headW = getHeaderWidth(scroller);
  const visiblePx = Math.max(40, scroller.clientWidth - headW);
  const viewStartTick = coord.pxToTick(scroller.scrollLeft);
  const viewSpanTicks = coord.pxToTick(visiblePx);
  const vx = toX(viewStartTick);
  const vw = Math.max(14, Math.min(cssW - vx, toX(viewSpanTicks)));
  ctx.strokeStyle = "rgba(235, 229, 218, 0.85)";
  ctx.lineWidth = 1.5;
  ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
  ctx.fillRect(vx, 1, vw, cssH - 2);
  ctx.strokeRect(vx + 0.5, 1, Math.max(4, vw - 1), cssH - 2);
  ctx.restore();
}

interface ActiveGesture {
  kind: "move" | "trim-left" | "trim-right" | "loop-move" | "loop-left" | "loop-right" | "marquee";
  pointerId: number;
  pointerType: string;
  captureEl: HTMLElement;
  scroller: HTMLElement;
  startClientX: number;
  startClientY: number;
  lastClientX: number;
  lastClientY: number;
  startScrollLeft: number;
  startScrollTop: number;
  moved: boolean;
  // Move state
  refs: { trackId: string; clipId: string; trackIndex: number; origStartTick: number; lengthTicks: number; el: HTMLElement | null }[];
  primaryRefIndex: number;
  deltaTicks: number;
  trackDelta: number;
  targetTrackId?: string;
  invalidReason?: string;
  // Trim state
  trimTrackId?: string;
  trimClipId?: string;
  trimOrigStart?: number;
  trimOrigLen?: number;
  trimNewStart?: number;
  trimNewLen?: number;
  trimEl?: HTMLElement | null;
  originalWidth?: string;
  originalLeft?: string;
  // Loop state
  loopOrigStart?: number;
  loopOrigEnd?: number;
  loopNewStart?: number;
  loopNewEnd?: number;
  loopBandEl?: HTMLElement | null;
  // Marquee state
  marqueeEl?: HTMLElement | null;
  marqueeAdditive?: boolean;
  // Auto-scroll rAF
  scrollRaf?: number;
  // Cached lane geometry for O(1) drag hit-testing & highlighting
  cachedLanes?: { laneEl: HTMLElement; trackId: string; trackIndex: number; top: number; bottom: number }[];
  cachedLaneH?: number;
  cachedScrollTop?: number;
  highlightedLanes?: Set<HTMLElement>;
}

export interface TimelineGestureHandle {
  isActive: () => boolean;
  cancel: () => boolean;
  destroy: () => void;
}

/**
 * Attach delegated pointer/wheel/scroll gesture handling onto `#main` (survives innerHTML re-renders).
 */
export function attachTimelineGestures(
  root: HTMLElement,
  cb: TimelineGestureCallbacks,
): TimelineGestureHandle {
  let gesture: ActiveGesture | null = null;
  let hudEl: HTMLElement | null = null;
  let scrollPaintRaf = 0;

  function ensureHud(): HTMLElement {
    if (!hudEl || !hudEl.isConnected) {
      hudEl = document.createElement("div");
      hudEl.className = "timeline-hud";
      hudEl.setAttribute("role", "status");
      hudEl.setAttribute("aria-live", "polite");
      hudEl.hidden = true;
      document.body.appendChild(hudEl);
    }
    return hudEl;
  }

  function showHud(clientX: number, clientY: number, text: string, invalid = false): void {
    const hud = ensureHud();
    hud.textContent = text;
    hud.classList.toggle("is-invalid", invalid);
    hud.hidden = false;
    const x = Math.min(window.innerWidth - 260, Math.max(8, clientX + 14));
    const y = Math.min(window.innerHeight - 44, Math.max(8, clientY - 38));
    hud.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  }

  function hideHud(): void {
    if (hudEl) hudEl.hidden = true;
  }

  function clearVisuals(g: ActiveGesture): void {
    if (g.scrollRaf) cancelAnimationFrame(g.scrollRaf);
    g.scrollRaf = undefined;
    for (const r of g.refs) {
      if (r.el) {
        r.el.style.transform = "";
        r.el.classList.remove("is-dragging", "is-invalid-drop");
      }
    }
    if (g.trimEl) {
      g.trimEl.style.transform = "";
      g.trimEl.style.width = g.originalWidth ?? "";
      g.trimEl.classList.remove("is-dragging", "is-invalid-drop");
    }
    if (g.loopBandEl) {
      g.loopBandEl.style.transform = "";
      g.loopBandEl.style.width = g.originalWidth ?? "";
      g.loopBandEl.style.left = g.originalLeft ?? "";
      g.loopBandEl.classList.remove("is-dragging");
    }
    if (g.marqueeEl) {
      g.marqueeEl.remove();
      g.marqueeEl = null;
    }
    g.scroller.querySelectorAll(".lane.drop-ok, .lane.drop-invalid").forEach((l) => {
      l.classList.remove("drop-ok", "drop-invalid");
    });
    hideHud();
    try {
      if (g.captureEl.hasPointerCapture?.(g.pointerId)) {
        g.captureEl.releasePointerCapture(g.pointerId);
      }
    } catch { /* ignore */ }
  }

  // A cancelled drag can still dispatch a click on the lane after pointerup.
  // Consume just that click. A new pointerdown always starts a fresh gesture.
  let cancelledPointer: number | null = null;
  function suppressReleaseClick() {
    const suppress = (e: MouseEvent) => {
      if (e.detail > 0) { e.stopImmediatePropagation(); e.preventDefault(); }
    };
    window.addEventListener("click", suppress, { capture: true, once: true });
    setTimeout(() => window.removeEventListener("click", suppress, { capture: true }), 0);
  }

  function cancel(): boolean {
    if (!gesture) return false;
    const g = gesture;
    gesture = null;
    if (g.moved) {
      cancelledPointer = g.pointerId;
      suppressReleaseClick();
    }
    clearVisuals(g);
    cb.onStatus("Edit cancelled");
    return true;
  }

  function ensureLaneCache(g: ActiveGesture) {
    if (g.cachedLanes) return g.cachedLanes;
    const lanes = g.scroller.querySelectorAll<HTMLElement>(".lane");
    const list: NonNullable<ActiveGesture["cachedLanes"]> = [];
    for (let i = 0; i < lanes.length; i++) {
      const r = lanes[i].getBoundingClientRect();
      list.push({ laneEl: lanes[i], trackId: lanes[i].dataset.track ?? "", trackIndex: i, top: r.top, bottom: r.bottom });
    }
    g.cachedLanes = list;
    g.cachedLaneH = list[0] ? list[0].bottom - list[0].top : 58;
    g.cachedScrollTop = g.scroller.scrollTop;
    g.highlightedLanes = new Set();
    return list;
  }

  function findLaneAtY(g: ActiveGesture, clientY: number): { laneEl: HTMLElement; trackId: string; trackIndex: number } | null {
    const lanes = ensureLaneCache(g);
    const scrollDeltaY = g.scroller.scrollTop - (g.cachedScrollTop ?? 0);
    const adjustedY = clientY + scrollDeltaY;
    for (let i = 0; i < lanes.length; i++) {
      if (adjustedY >= lanes[i].top && adjustedY <= lanes[i].bottom) {
        return lanes[i];
      }
    }
    return null;
  }

  function updateMoveVisuals(g: ActiveGesture, altKey: boolean): void {
    const coord = cb.getCoord();
    const project = cb.getProject();
    const snapMode = cb.getSnapMode();
    const dxPx = (g.lastClientX - g.startClientX) + (g.scroller.scrollLeft - g.startScrollLeft);
    const rawDeltaTicks = dxPx / coord.pxPerTick;
    const primary = g.refs[g.primaryRefIndex];
    const snappedDelta = coord.snapMoveDelta(primary.origStartTick, rawDeltaTicks, snapMode);
    // Clamp so no selected clip goes below tick 0
    const minOrig = Math.min(...g.refs.map((r) => r.origStartTick));
    const clampedDelta = Math.max(-minOrig, snappedDelta);
    g.deltaTicks = clampedDelta;

    // Determine trackDelta from pointer Y (cached O(1) geometry)
    const hoveredLane = findLaneAtY(g, g.lastClientY);
    const trackDelta = hoveredLane ? hoveredLane.trackIndex - primary.trackIndex : 0;
    g.trackDelta = trackDelta;
    g.targetTrackId = g.refs.length === 1 && hoveredLane ? hoveredLane.trackId : undefined;

    // Validate legal targets & overlaps
    let invalidReason: string | undefined;
    const movingIds = new Set(g.refs.map((r) => r.clipId));
    const destTrackIds = new Set<string>();
    for (const r of g.refs) {
      const srcTrack: Track | undefined = project.tracks[r.trackIndex];
      const destIdx = r.trackIndex + trackDelta;
      const destTrack: Track | undefined = destIdx >= 0 && destIdx < project.tracks.length ? project.tracks[destIdx] : undefined;
      if (!srcTrack || !destTrack) {
        invalidReason = "Outside track list";
        break;
      }
      destTrackIds.add(destTrack.id);
      if (!isTrackCompatible(srcTrack.kind, destTrack.kind)) {
        invalidReason = `Cannot drop ${srcTrack.kind} clip on ${destTrack.kind} track`;
        break;
      }
      if (!altKey) {
        const overlaps = findOverlaps(destTrack, r.origStartTick + clampedDelta, r.lengthTicks, movingIds);
        if (overlaps.length > 0) {
          invalidReason = `Overlaps clip on ${destTrack.name} (hold Alt for new lane)`;
          break;
        }
      }
    }
    g.invalidReason = invalidReason;

    // Visual delta in pixels (pure transform, zero layout/re-render!)
    const visualDx = coord.tickToPx(clampedDelta);
    const laneH = g.cachedLaneH ?? 58;
    const visualDy = trackDelta * laneH;

    for (const r of g.refs) {
      if (r.el) {
        r.el.classList.add("is-dragging");
        r.el.classList.toggle("is-invalid-drop", Boolean(invalidReason));
        r.el.style.transform = `translate3d(${visualDx}px, ${visualDy}px, 0)`;
      }
    }
    const prevHighlighted = g.highlightedLanes ?? new Set<HTMLElement>();
    const nextHighlighted = new Set<HTMLElement>();
    for (const entry of ensureLaneCache(g)) {
      if (destTrackIds.has(entry.trackId)) {
        nextHighlighted.add(entry.laneEl);
        entry.laneEl.classList.toggle("drop-ok", !invalidReason);
        entry.laneEl.classList.toggle("drop-invalid", Boolean(invalidReason));
      }
    }
    for (const oldEl of prevHighlighted) {
      if (!nextHighlighted.has(oldEl)) {
        oldEl.classList.remove("drop-ok", "drop-invalid");
      }
    }
    g.highlightedLanes = nextHighlighted;

    const newStart = primary.origStartTick + clampedDelta;
    const newEnd = newStart + primary.lengthTicks;
    const multiTag = g.refs.length > 1 ? ` (${g.refs.length} clips)` : "";
    const hudText = invalidReason
      ? `✕ ${invalidReason}`
      : `Snap ${snapLabel(snapMode)} · ${coord.formatBarBeat(newStart)} → ${coord.formatBarBeat(newEnd)}${multiTag}${altKey ? " · +New Lane" : ""}`;
    showHud(g.lastClientX, g.lastClientY, hudText, Boolean(invalidReason));
  }

  function updateTrimVisuals(g: ActiveGesture): void {
    const coord = cb.getCoord();
    const snapMode = cb.getSnapMode();
    const origStart = g.trimOrigStart ?? 0;
    const origLen = g.trimOrigLen ?? PPQ;
    const origEnd = origStart + origLen;
    const dxPx = (g.lastClientX - g.startClientX) + (g.scroller.scrollLeft - g.startScrollLeft);
    const rawDeltaTicks = dxPx / coord.pxPerTick;
    const minLen = Math.max(60, Math.min(origLen, coord.effectiveSnapTicks(origStart, snapMode)));

    if (g.kind === "trim-left") {
      const snappedStart = coord.snapTick(Math.max(0, origStart + rawDeltaTicks), snapMode);
      const clampedStart = Math.max(0, Math.min(origEnd - minLen, snappedStart));
      g.trimNewStart = clampedStart;
      g.trimNewLen = origEnd - clampedStart;
      if (g.trimEl) {
        g.trimEl.classList.add("is-dragging");
        const shiftPx = coord.tickToPx(clampedStart - origStart);
        g.trimEl.style.transform = `translate3d(${shiftPx}px, 0, 0)`;
        g.trimEl.style.width = `${Math.max(12, coord.tickToPx(g.trimNewLen) - 2)}px`;
      }
      showHud(
        g.lastClientX,
        g.lastClientY,
        `Trim Start · Snap ${snapLabel(snapMode)} · ${coord.formatBarBeat(clampedStart)} → ${coord.formatBarBeat(origEnd)} (${coord.formatLength(clampedStart, g.trimNewLen)})`,
      );
    } else {
      const snappedEnd = coord.snapTick(Math.max(origStart + minLen, origEnd + rawDeltaTicks), snapMode);
      const clampedEnd = Math.max(origStart + minLen, snappedEnd);
      g.trimNewStart = origStart;
      g.trimNewLen = clampedEnd - origStart;
      if (g.trimEl) {
        g.trimEl.classList.add("is-dragging");
        g.trimEl.style.width = `${Math.max(12, coord.tickToPx(g.trimNewLen) - 2)}px`;
      }
      showHud(
        g.lastClientX,
        g.lastClientY,
        `Trim End · Snap ${snapLabel(snapMode)} · ${coord.formatBarBeat(origStart)} → ${coord.formatBarBeat(clampedEnd)} (${coord.formatLength(origStart, g.trimNewLen)})`,
      );
    }
  }

  function updateLoopVisuals(g: ActiveGesture): void {
    const coord = cb.getCoord();
    const snapMode = cb.getSnapMode();
    const origStart = g.loopOrigStart ?? 0;
    const origEnd = g.loopOrigEnd ?? PPQ * 4;
    const dxPx = (g.lastClientX - g.startClientX) + (g.scroller.scrollLeft - g.startScrollLeft);
    const rawDelta = dxPx / coord.pxPerTick;
    const minLoop = Math.max(PPQ / 4, coord.effectiveSnapTicks(origStart, snapMode));

    let nextStart = origStart;
    let nextEnd = origEnd;
    if (g.kind === "loop-move") {
      const len = origEnd - origStart;
      nextStart = coord.snapTick(Math.max(0, origStart + rawDelta), snapMode);
      nextEnd = nextStart + len;
    } else if (g.kind === "loop-left") {
      nextStart = Math.min(origEnd - minLoop, coord.snapTick(Math.max(0, origStart + rawDelta), snapMode));
    } else {
      nextEnd = Math.max(origStart + minLoop, coord.snapTick(origEnd + rawDelta, snapMode));
    }
    g.loopNewStart = nextStart;
    g.loopNewEnd = nextEnd;

    if (g.loopBandEl) {
      g.loopBandEl.classList.add("is-dragging");
      g.loopBandEl.style.left = `${coord.tickToPx(nextStart)}px`;
      g.loopBandEl.style.width = `${Math.max(6, coord.tickToPx(nextEnd - nextStart))}px`;
    }
    showHud(
      g.lastClientX,
      g.lastClientY,
      `Loop · Snap ${snapLabel(snapMode)} · ${coord.formatBarBeat(nextStart)} → ${coord.formatBarBeat(nextEnd)}`,
    );
  }

  function updateMarqueeVisuals(g: ActiveGesture): void {
    const timeline = g.scroller.querySelector<HTMLElement>(".timeline");
    if (!timeline) return;
    if (!g.marqueeEl) {
      const box = document.createElement("div");
      box.className = "marquee-box";
      timeline.appendChild(box);
      g.marqueeEl = box;
    }
    const tlRect = timeline.getBoundingClientRect();
    const x1 = g.startClientX - tlRect.left;
    const y1 = g.startClientY - tlRect.top;
    const x2 = g.lastClientX - tlRect.left;
    const y2 = g.lastClientY - tlRect.top;
    const left = Math.min(x1, x2);
    const top = Math.min(y1, y2);
    const width = Math.abs(x2 - x1);
    const height = Math.abs(y2 - y1);
    g.marqueeEl.style.left = `${left}px`;
    g.marqueeEl.style.top = `${top}px`;
    g.marqueeEl.style.width = `${width}px`;
    g.marqueeEl.style.height = `${height}px`;
  }

  function startEdgeAutoScroll(g: ActiveGesture): void {
    if (g.scrollRaf) return;
    const step = () => {
      if (!gesture || gesture !== g) return;
      const rect = g.scroller.getBoundingClientRect();
      const headW = getHeaderWidth(g.scroller);
      const edge = 36;
      let sx = 0;
      let sy = 0;
      if (g.lastClientX > rect.right - edge) sx = Math.min(20, (g.lastClientX - (rect.right - edge)) * 0.6);
      else if (g.lastClientX < rect.left + headW + edge) sx = -Math.min(20, (rect.left + headW + edge - g.lastClientX) * 0.6);
      if (g.lastClientY > rect.bottom - edge) sy = Math.min(14, (g.lastClientY - (rect.bottom - edge)) * 0.5);
      else if (g.lastClientY < rect.top + 36 + edge) sy = -Math.min(14, (rect.top + 36 + edge - g.lastClientY) * 0.5);

      if (sx !== 0 || sy !== 0) {
        g.scroller.scrollLeft += sx;
        g.scroller.scrollTop += sy;
        if (g.kind === "move") updateMoveVisuals(g, false);
        else if (g.kind === "trim-left" || g.kind === "trim-right") updateTrimVisuals(g);
        else if (g.kind === "loop-move" || g.kind === "loop-left" || g.kind === "loop-right") updateLoopVisuals(g);
        else if (g.kind === "marquee") updateMarqueeVisuals(g);
      }
      g.scrollRaf = requestAnimationFrame(step);
    };
    g.scrollRaf = requestAnimationFrame(step);
  }

  function onPointerDown(e: PointerEvent): void {
    cancelledPointer = null;
    if (e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (!target) return;
    const scroller = target.closest<HTMLElement>("#timeline-scroll");
    if (!scroller) return;

    // 1. Loop brace handles or body on ruler
    const loopHandle = target.closest<HTMLElement>(".loop-handle");
    const loopBand = target.closest<HTMLElement>(".loop-band");
    if (loopHandle || loopBand) {
      e.preventDefault();
      e.stopPropagation();
      const range = cb.getLoopRange();
      const bandEl = loopBand ?? loopHandle?.closest<HTMLElement>(".loop-band") ?? null;
      const kind = loopHandle?.classList.contains("left")
        ? "loop-left"
        : loopHandle?.classList.contains("right")
          ? "loop-right"
          : "loop-move";
      const cap = loopHandle ?? loopBand!;
      try { cap.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      gesture = {
        kind,
        pointerId: e.pointerId,
        pointerType: e.pointerType,
        captureEl: cap,
        scroller,
        startClientX: e.clientX,
        startClientY: e.clientY,
        lastClientX: e.clientX,
        lastClientY: e.clientY,
        startScrollLeft: scroller.scrollLeft,
        startScrollTop: scroller.scrollTop,
        moved: false,
        refs: [],
        primaryRefIndex: 0,
        deltaTicks: 0,
        trackDelta: 0,
        loopOrigStart: range.startTick,
        loopOrigEnd: range.endTick,
        loopNewStart: range.startTick,
        loopNewEnd: range.endTick,
        loopBandEl: bandEl,
        originalWidth: bandEl?.style.width,
        originalLeft: bandEl?.style.left,
      };
      return;
    }

    // 2. Clip edge trim handles (.clip-handle.left / .clip-handle.right)
    const clipHandle = target.closest<HTMLElement>(".clip-handle");
    if (clipHandle) {
      const clipEl = clipHandle.closest<HTMLElement>(".clip");
      if (!clipEl) return;
      const tId = clipEl.dataset.track ?? "";
      const cId = clipEl.dataset.clip ?? "";
      const project = cb.getProject();
      const t = project.tracks.find((x) => x.id === tId);
      const c = t?.clips.find((x) => x.id === cId);
      if (!t || !c) return;
      e.preventDefault();
      e.stopPropagation();
      try { clipHandle.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      gesture = {
        kind: clipHandle.classList.contains("left") ? "trim-left" : "trim-right",
        pointerId: e.pointerId,
        pointerType: e.pointerType,
        captureEl: clipHandle,
        scroller,
        startClientX: e.clientX,
        startClientY: e.clientY,
        lastClientX: e.clientX,
        lastClientY: e.clientY,
        startScrollLeft: scroller.scrollLeft,
        startScrollTop: scroller.scrollTop,
        moved: false,
        refs: [],
        primaryRefIndex: 0,
        deltaTicks: 0,
        trackDelta: 0,
        trimTrackId: t.id,
        trimClipId: c.id,
        trimOrigStart: c.startTick,
        trimOrigLen: c.lengthTicks,
        trimNewStart: c.startTick,
        trimNewLen: c.lengthTicks,
        trimEl: clipEl,
        originalWidth: clipEl.style.width,
      };
      return;
    }

    // 3. Clip body drag (on mouse/pen; on touch, let native pan scroll work safely!)
    const clipEl = target.closest<HTMLElement>(".clip");
    if (clipEl) {
      if (e.pointerType === "touch") return; // Preserve native vertical & horizontal touch scroll on mobile!
      const tId = clipEl.dataset.track ?? "";
      const cId = clipEl.dataset.clip ?? "";
      const project = cb.getProject();
      const selected = cb.getSelectedClipIds();
      const isSelected = selected.has(cId);
      // If clicking an unselected clip without modifier, prepare single drag; if already in multi-selection, drag all selected!
      const activeIds = isSelected && !e.metaKey && !e.ctrlKey && !e.shiftKey
        ? selected
        : new Set([cId]);
      const refs: ActiveGesture["refs"] = [];
      project.tracks.forEach((tr, ti) => {
        for (const cl of tr.clips) {
          if (activeIds.has(cl.id)) {
            const el = scroller.querySelector<HTMLElement>(`.clip[data-clip="${CSS.escape(cl.id)}"]`);
            refs.push({
              trackId: tr.id,
              clipId: cl.id,
              trackIndex: ti,
              origStartTick: cl.startTick,
              lengthTicks: cl.lengthTicks,
              el,
            });
          }
        }
      });
      const primaryRefIndex = Math.max(0, refs.findIndex((r) => r.clipId === cId));
      if (!refs.length) return;
      try { clipEl.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      gesture = {
        kind: "move",
        pointerId: e.pointerId,
        pointerType: e.pointerType,
        captureEl: clipEl,
        scroller,
        startClientX: e.clientX,
        startClientY: e.clientY,
        lastClientX: e.clientX,
        lastClientY: e.clientY,
        startScrollLeft: scroller.scrollLeft,
        startScrollTop: scroller.scrollTop,
        moved: false,
        refs,
        primaryRefIndex,
        deltaTicks: 0,
        trackDelta: 0,
      };
      return;
    }

    // 4. Empty lane marquee selection (mouse/pen only so touch scrolls normally)
    const laneEl = target.closest<HTMLElement>(".lane");
    if (laneEl && e.pointerType !== "touch") {
      try { laneEl.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      gesture = {
        kind: "marquee",
        pointerId: e.pointerId,
        pointerType: e.pointerType,
        captureEl: laneEl,
        scroller,
        startClientX: e.clientX,
        startClientY: e.clientY,
        lastClientX: e.clientX,
        lastClientY: e.clientY,
        startScrollLeft: scroller.scrollLeft,
        startScrollTop: scroller.scrollTop,
        moved: false,
        refs: [],
        primaryRefIndex: 0,
        deltaTicks: 0,
        trackDelta: 0,
        marqueeAdditive: e.shiftKey || e.metaKey || e.ctrlKey,
      };
    }
  }

  function onPointerMove(e: PointerEvent): void {
    if (!gesture || e.pointerId !== gesture.pointerId) return;
    gesture.lastClientX = e.clientX;
    gesture.lastClientY = e.clientY;
    const dist = Math.hypot(e.clientX - gesture.startClientX, e.clientY - gesture.startClientY);
    if (!gesture.moved && dist < 4) return;
    if (!gesture.moved) {
      gesture.moved = true;
      startEdgeAutoScroll(gesture);
    }
    e.preventDefault();
    if (gesture.kind === "move") {
      updateMoveVisuals(gesture, e.altKey);
    } else if (gesture.kind === "trim-left" || gesture.kind === "trim-right") {
      updateTrimVisuals(gesture);
    } else if (gesture.kind === "loop-move" || gesture.kind === "loop-left" || gesture.kind === "loop-right") {
      updateLoopVisuals(gesture);
    } else if (gesture.kind === "marquee") {
      updateMarqueeVisuals(gesture);
    }
  }

  function onPointerUp(e: PointerEvent): void {
    if (e.pointerId === cancelledPointer) {
      cancelledPointer = null;
      suppressReleaseClick();
      return;
    }
    if (!gesture || e.pointerId !== gesture.pointerId) return;
    const g = gesture;
    gesture = null;

    if (!g.moved) {
      clearVisuals(g);
      return;
    }

    if (g.kind === "marquee") {
      const boxRect = g.marqueeEl?.getBoundingClientRect();
      clearVisuals(g);
      if (boxRect && boxRect.width > 3 && boxRect.height > 3) {
        const hitIds: string[] = g.marqueeAdditive ? [...cb.getSelectedClipIds()] : [];
        let firstTrackId: string | undefined;
        let firstClipId: string | undefined;
        g.scroller.querySelectorAll<HTMLElement>(".clip").forEach((el) => {
          const r = el.getBoundingClientRect();
          const intersects = !(r.right < boxRect.left || r.left > boxRect.right || r.bottom < boxRect.top || r.top > boxRect.bottom);
          if (intersects && el.dataset.clip) {
            if (!hitIds.includes(el.dataset.clip)) hitIds.push(el.dataset.clip);
            if (!firstClipId) {
              firstClipId = el.dataset.clip;
              firstTrackId = el.dataset.track;
            }
          }
        });
        cb.setMultiSelection(hitIds, firstTrackId, firstClipId);
        // Suppress the trailing click on the lane so it doesn't clear the marquee selection
        suppressReleaseClick();
      }
      return;
    }

    clearVisuals(g);
    // Suppress trailing synthetic click after a real drag/trim
    suppressReleaseClick();

    try {
      if (g.kind === "move") {
        if (g.invalidReason) {
          cb.onError(new Error(g.invalidReason));
          return;
        }
        if (g.deltaTicks !== 0 || g.trackDelta !== 0) {
          cb.commitMove(
            g.refs.map((r) => ({ trackId: r.trackId, clipId: r.clipId })),
            g.deltaTicks,
            g.trackDelta,
            g.targetTrackId,
            e.altKey,
          );
        }
      } else if (g.kind === "trim-left" && g.trimTrackId && g.trimClipId && g.trimNewStart !== undefined) {
        if (g.trimNewStart !== g.trimOrigStart) {
          cb.commitTrimLeft(g.trimTrackId, g.trimClipId, g.trimNewStart);
        }
      } else if (g.kind === "trim-right" && g.trimTrackId && g.trimClipId && g.trimNewLen !== undefined) {
        if (g.trimNewLen !== g.trimOrigLen) {
          cb.commitTrimRight(g.trimTrackId, g.trimClipId, g.trimNewLen);
        }
      } else if (
        (g.kind === "loop-move" || g.kind === "loop-left" || g.kind === "loop-right") &&
        g.loopNewStart !== undefined &&
        g.loopNewEnd !== undefined
      ) {
        if (g.loopNewStart !== g.loopOrigStart || g.loopNewEnd !== g.loopOrigEnd) {
          cb.commitLoopRange(g.loopNewStart, g.loopNewEnd);
        }
      }
    } catch (err) {
      cb.onError(err);
    }
  }

  function onPointerCancel(e: PointerEvent): void {
    if (gesture && e.pointerId === gesture.pointerId) cancel();
  }

  function onWindowBlur(): void {
    if (gesture) cancel();
  }

  function onKeyDown(e: KeyboardEvent): void {
    if (e.key === "Escape" && gesture) {
      e.preventDefault();
      e.stopImmediatePropagation();
      cancel();
    }
  }

  function onDblClick(e: MouseEvent): void {
    const clipEl = (e.target as HTMLElement | null)?.closest<HTMLElement>(".clip");
    if (!clipEl || !clipEl.dataset.track || !clipEl.dataset.clip) return;
    if ((e.target as HTMLElement).closest(".clip-handle")) return;
    e.preventDefault();
    cb.onDoubleClickClip(clipEl.dataset.track, clipEl.dataset.clip);
  }

  function onWheel(e: WheelEvent): void {
    const scroller = (e.target as HTMLElement | null)?.closest<HTMLElement>("#timeline-scroll");
    if (!scroller) return;
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      cb.onWheelZoom(e.deltaY, e.clientX);
    }
  }

  function onScroll(e: Event): void {
    const target = e.target as HTMLElement | null;
    if (!target || target.id !== "timeline-scroll") return;
    cb.onUserScroll();
    if (!scrollPaintRaf) {
      scrollPaintRaf = requestAnimationFrame(() => {
        scrollPaintRaf = 0;
        const scroller = document.getElementById("timeline-scroll");
        if (scroller) paintVisibleWaveforms(scroller, cb.getProject(), cb.getCoord());
      });
    }
  }

  root.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove, { passive: false });
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerCancel);
  window.addEventListener("blur", onWindowBlur);
  window.addEventListener("keydown", onKeyDown, true);
  root.addEventListener("dblclick", onDblClick);
  root.addEventListener("wheel", onWheel, { passive: false });
  root.addEventListener("scroll", onScroll, true);

  return {
    isActive: () => gesture !== null,
    cancel,
    destroy: () => {
      cancel();
      if (hudEl) { hudEl.remove(); hudEl = null; }
      root.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerCancel);
      window.removeEventListener("blur", onWindowBlur);
      window.removeEventListener("keydown", onKeyDown, true);
      root.removeEventListener("dblclick", onDblClick);
      root.removeEventListener("wheel", onWheel);
      root.removeEventListener("scroll", onScroll, true);
    },
  };
}
