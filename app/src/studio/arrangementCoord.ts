// Single coordinate authority for the multitrack arrangement timeline.
// Maps deterministically between integer project ticks, meter-aware bars/beats,
// tempo-integrated elapsed seconds, screen pixels, and scroll offsets without
// cumulative rounding error.
import { LIMITS, PPQ, barTicks, beatTicks, type Project, type TimeSignature } from "../storage/project.ts";
import { MeterMap, TempoMap, type BarBeat } from "../audio/tempo.ts";

export type SnapMode = "off" | "bar" | "beat" | "1/4" | "1/8" | "1/16" | "1/8T" | "1/16T";

export interface SnapOption {
  readonly mode: SnapMode;
  readonly label: string;
  readonly shortLabel: string;
  /** Fixed tick step for non-meter-dependent grids (null for dynamic bar/beat). */
  readonly fixedTicks: number | null;
}

/** Exact integer divisors of PPQ = 480 (480 = 2^5 * 3 * 5). */
export const SNAP_OPTIONS: readonly SnapOption[] = [
  { mode: "off", label: "Off (Free)", shortLabel: "Off", fixedTicks: 1 },
  { mode: "bar", label: "Bar", shortLabel: "Bar", fixedTicks: null },
  { mode: "beat", label: "Beat", shortLabel: "Beat", fixedTicks: null },
  { mode: "1/4", label: "1/4 (Quarter)", shortLabel: "1/4", fixedTicks: PPQ },
  { mode: "1/8", label: "1/8 (Eighth)", shortLabel: "1/8", fixedTicks: PPQ / 2 },
  { mode: "1/16", label: "1/16 (Sixteenth)", shortLabel: "1/16", fixedTicks: PPQ / 4 },
  { mode: "1/8T", label: "1/8T (Eighth triplet)", shortLabel: "1/8T", fixedTicks: PPQ / 3 },
  { mode: "1/16T", label: "1/16T (16th triplet)", shortLabel: "1/16T", fixedTicks: PPQ / 6 },
];

export const ZOOM_MIN = 8;
export const ZOOM_MAX = 240;

export function isSnapMode(v: string): v is SnapMode {
  return SNAP_OPTIONS.some((o) => o.mode === v);
}

/** Map legacy numeric timelineStep values (e.g. 480, 240, 120, 160, 1) to SnapMode. */
export function snapModeFromLegacy(step: number | string): SnapMode {
  if (typeof step === "string" && isSnapMode(step)) return step;
  const n = Number(step);
  if (n <= 1) return "off";
  if (n >= PPQ * 4) return "bar";
  if (n === PPQ * 2) return "beat";
  if (n === PPQ) return "1/4";
  if (n === PPQ / 2) return "1/8";
  if (n === PPQ / 3) return "1/8T";
  if (n === PPQ / 4) return "1/16";
  if (n === PPQ / 6) return "1/16T";
  return "beat";
}

export function snapLabel(mode: SnapMode): string {
  return SNAP_OPTIONS.find((o) => o.mode === mode)?.shortLabel ?? mode;
}

/**
 * Single coordinate projection object bound to a project's meter & tempo maps
 * and a horizontal zoom level (`pxPerBeat`, where 1 beat = PPQ ticks).
 */
export class ArrangementCoord {
  readonly meter: MeterMap;
  readonly tempo: TempoMap;
  readonly pxPerBeat: number;
  readonly pxPerTick: number;
  readonly timeSignatures: readonly TimeSignature[];

  constructor(
    project: Pick<Project, "tempoMap" | "timeSignatures">,
    pxPerBeat: number,
    meter?: MeterMap,
    tempo?: TempoMap,
  ) {
    this.timeSignatures = project.timeSignatures;
    this.meter = meter ?? new MeterMap(project.timeSignatures);
    this.tempo = tempo ?? new TempoMap(project.tempoMap);
    this.pxPerBeat = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, Number.isFinite(pxPerBeat) ? pxPerBeat : 44));
    this.pxPerTick = this.pxPerBeat / PPQ;
  }

  /** Convert project tick to horizontal pixel offset relative to tick 0. */
  tickToPx(tick: number): number {
    return tick * this.pxPerTick;
  }

  /** Convert horizontal pixel offset (relative to tick 0) to exact integer tick clamped to [0, maxTick]. */
  pxToTick(px: number): number {
    return Math.max(0, Math.min(LIMITS.maxTick, Math.round(px / this.pxPerTick)));
  }

  /** Convert screen clientX to project tick given scroll container geometry and sticky track-header width. */
  clientXToTick(clientX: number, scrollerLeft: number, scrollLeft: number, headerWidth: number): number {
    const px = clientX - scrollerLeft + scrollLeft - headerWidth;
    return this.pxToTick(px);
  }

  /** Find the active TimeSignature segment and its next boundary tick for any tick >= 0. */
  segmentAt(tick: number): { sig: TimeSignature; nextTick: number } {
    const t = Math.max(0, Math.floor(tick));
    let i = 0;
    while (i + 1 < this.timeSignatures.length && this.timeSignatures[i + 1].tick <= t) i++;
    const sig = this.timeSignatures[i];
    const nextTick = i + 1 < this.timeSignatures.length ? this.timeSignatures[i + 1].tick : LIMITS.maxTick;
    return { sig, nextTick };
  }

  /** Effective snap interval in integer ticks at the given tick position. */
  effectiveSnapTicks(tick: number, mode: SnapMode): number {
    const { sig } = this.segmentAt(tick);
    if (mode === "off") return 1;
    if (mode === "bar") return barTicks(sig);
    if (mode === "beat") return beatTicks(sig);
    const opt = SNAP_OPTIONS.find((o) => o.mode === mode);
    return opt?.fixedTicks ?? beatTicks(sig);
  }

  /**
   * Snap an arbitrary tick to the selected grid, anchored cleanly to the active
   * meter segment's bar boundary so 4/4 -> 3/4 transitions never introduce drift
   * or cumulative rounding error.
   */
  snapTick(tick: number, mode: SnapMode, rounding: "round" | "floor" | "ceil" = "round"): number {
    const clamped = Math.max(0, Math.min(LIMITS.maxTick, tick));
    if (mode === "off") return Math.round(clamped);
    const { sig, nextTick } = this.segmentAt(clamped);
    const step = this.effectiveSnapTicks(clamped, mode);
    const rel = clamped - sig.tick;
    const fn = rounding === "floor" ? Math.floor : rounding === "ceil" ? Math.ceil : Math.round;
    let snapped = sig.tick + fn(rel / step) * step;
    if (snapped < sig.tick) snapped = sig.tick;
    if (snapped > nextTick) {
      // Allow snapping cleanly onto the exact next meter boundary (which is always a bar line).
      snapped = nextTick;
    }
    return Math.max(0, Math.min(LIMITS.maxTick, Math.round(snapped)));
  }

  /**
   * Compute a snapped delta for a drag operation starting from `originTick` + `rawDeltaTicks`,
   * preserving exact grid alignment on the primary anchor clip without cumulative drift.
   */
  snapMoveDelta(originTick: number, rawDeltaTicks: number, mode: SnapMode): number {
    const target = Math.max(0, originTick + rawDeltaTicks);
    const snapped = this.snapTick(target, mode);
    return snapped - originTick;
  }

  /** Convert 1-based bar, 1-based beat, and optional tickInBeat to an exact project tick. */
  barBeatToTick(bar: number, beat = 1, tickInBeat = 0): number {
    const safeBar = Math.max(1, Math.floor(bar));
    const barStart = this.meter.tickOfBar(safeBar);
    const { sig } = this.segmentAt(barStart);
    const bt = beatTicks(sig);
    const safeBeat = Math.max(1, Math.min(sig.numerator, Math.floor(beat)));
    const safeSub = Math.max(0, Math.min(bt - 1, Math.floor(tickInBeat)));
    return Math.min(LIMITS.maxTick, barStart + (safeBeat - 1) * bt + safeSub);
  }

  /** Format a tick as compact `Bar:Beat` (or `Bar:Beat.sub` when off-beat). */
  formatBarBeat(tick: number, includeSub = true): string {
    const pos: BarBeat = this.meter.barBeatAt(Math.max(0, Math.round(tick)));
    if (!includeSub || pos.tickInBeat === 0) return `${pos.bar}:${pos.beat}`;
    return `${pos.bar}:${pos.beat}.${String(pos.tickInBeat).padStart(3, "0")}`;
  }

  /** Format a tick length as bars/beats relative to a starting tick (meter-aware). */
  formatLength(startTick: number, lengthTicks: number): string {
    const { sig } = this.segmentAt(startTick);
    const bt = barTicks(sig);
    const beat = beatTicks(sig);
    const bars = Math.floor(lengthTicks / bt);
    const rem = lengthTicks % bt;
    const beats = Math.floor(rem / beat);
    const ticks = rem % beat;
    if (bars > 0 && beats === 0 && ticks === 0) return `${bars} bar${bars === 1 ? "" : "s"}`;
    if (bars === 0 && ticks === 0) return `${beats} beat${beats === 1 ? "" : "s"}`;
    if (ticks === 0) return `${bars}b ${beats}bt`;
    return `${bars}b ${beats}bt +${ticks}t`;
  }

  /** Elapsed time in seconds integrated through TempoMap. */
  tickToSeconds(tick: number): number {
    return this.tempo.tickToSeconds(Math.max(0, tick));
  }

  /** Format elapsed time as `M:SS.s` (matching transport `#elapsed`). */
  formatElapsed(tick: number): string {
    const sec = Math.max(0, this.tickToSeconds(tick));
    const m = Math.floor(sec / 60);
    const s = sec - m * 60;
    return `${m}:${s < 10 ? "0" : ""}${s.toFixed(1)}`;
  }
}

export interface RulerBarMark {
  readonly bar: number;
  readonly tick: number;
  readonly px: number;
  readonly widthPx: number;
  readonly meterChange?: string;
  readonly showLabel?: boolean;
  readonly beats: readonly { beat: number; tick: number; px: number }[];
  readonly subdivisions?: readonly number[];
}

/**
 * Generate meter-accurate bar and beat tick marks for `[startTick, endTick]`.
 * Adapts beat subdivision density to `pxPerBeat` so zoomed-out views stay clean.
 */
export function computeRulerBars(
  coord: ArrangementCoord,
  endTick: number,
): RulerBarMark[] {
  const marks: RulerBarMark[] = [];
  const showBeats = coord.pxPerBeat >= 22;
  const showSubs = coord.pxPerBeat >= 64;
  const barStep = coord.pxPerBeat < 11 ? 4 : coord.pxPerBeat < 17 ? 2 : 1;
  let bar = 1;
  while (true) {
    const tick = coord.meter.tickOfBar(bar);
    if (tick >= endTick) break;
    const { sig } = coord.segmentAt(tick);
    const bLen = barTicks(sig);
    const beatLen = beatTicks(sig);
    const isMeterStart = sig.tick === tick;
    const showLabel = isMeterStart || bar === 1 || (bar - 1) % barStep === 0;
    const beats: { beat: number; tick: number; px: number }[] = [];
    const subdivisions: number[] = [];
    if (showBeats) {
      for (let b = 2; b <= sig.numerator; b++) {
        const bTick = tick + (b - 1) * beatLen;
        if (bTick < endTick) beats.push({ beat: b, tick: bTick, px: coord.tickToPx(bTick) });
      }
    }
    if (showSubs) {
      const halfBeat = beatLen / 2;
      for (let b = 0; b < sig.numerator; b++) {
        const sTick = tick + b * beatLen + halfBeat;
        if (sTick < endTick) subdivisions.push(coord.tickToPx(sTick));
      }
    }
    marks.push({
      bar,
      tick,
      px: coord.tickToPx(tick),
      widthPx: coord.tickToPx(bLen),
      showLabel,
      ...(isMeterStart ? { meterChange: `${sig.numerator}/${sig.denominator}` } : {}),
      beats,
      ...(subdivisions.length ? { subdivisions } : {}),
    });
    bar++;
    if (bar > 10000) break;
  }
  return marks;
}

/**
 * Compute the new `scrollLeft` that keeps the tick directly under `pointerClientX`
 * pinned to the exact same screen pixel when zooming from `oldPxPerBeat` to `newPxPerBeat`.
 */
export function anchoredZoomScrollLeft(
  oldPxPerBeat: number,
  newPxPerBeat: number,
  pointerClientX: number,
  scrollerLeft: number,
  scrollLeft: number,
  headerWidth: number,
  maxScrollLeft = Number.POSITIVE_INFINITY,
): number {
  const safeOld = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, oldPxPerBeat));
  const safeNew = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, newPxPerBeat));
  const localX = Math.max(0, pointerClientX - scrollerLeft - headerWidth);
  const anchorPxOld = scrollLeft + localX;
  const anchorTick = (anchorPxOld / safeOld) * PPQ;
  const anchorPxNew = (anchorTick / PPQ) * safeNew;
  const next = Math.round(anchorPxNew - localX);
  return Math.max(0, Math.min(Math.max(0, maxScrollLeft), next));
}

/**
 * Compute `pxPerBeat` to fit a tick range cleanly inside the visible timeline lane width.
 */
export function fitRangeZoom(
  rangeTicks: number,
  scrollerClientWidth: number,
  headerWidth: number,
  paddingPx = 32,
): number {
  const avail = Math.max(120, scrollerClientWidth - headerWidth - paddingPx);
  const beats = Math.max(4, rangeTicks / PPQ);
  const raw = avail / beats;
  return Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, Math.round(raw * 10) / 10));
}
