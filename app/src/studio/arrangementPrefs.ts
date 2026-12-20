// Persistent arrangement view preferences (stored in localStorage, strictly
// separate from musical Project data so zooming/scrolling never dirties a song).
import { isSnapMode, snapModeFromLegacy, ZOOM_MAX, ZOOM_MIN, type SnapMode } from "./arrangementCoord.ts";

export const ARRANGE_PREFS_KEY = "pr-arrange-prefs-v1";

export const LANE_HEIGHTS = [
  { id: "compact", label: "S", title: "Compact lanes (52px)", px: 52 },
  { id: "standard", label: "M", title: "Standard lanes (68px)", px: 68 },
  { id: "tall", label: "L", title: "Tall lanes (92px)", px: 92 },
] as const;

export const TRACK_COLORS = [
  "#c97a3a", // warm amber
  "#3e8f7b", // studio sage
  "#4c7ec8", // cobalt
  "#b85c6b", // terracotta rose
  "#8a68c7", // slate violet
  "#b98c32", // ochre brass
  "#3d95a6", // deep teal
  "#c45d42", // burnt sienna
] as const;

export interface ArrangePrefs {
  zoom: number;
  snapMode: SnapMode;
  laneHeight: number;
  followPlayhead: boolean;
  loopPinned: boolean;
  showMinimap: boolean;
}

export const DEFAULT_ARRANGE_PREFS: ArrangePrefs = {
  zoom: 44,
  snapMode: "beat",
  laneHeight: 58,
  followPlayhead: true,
  loopPinned: false,
  showMinimap: true,
};

export function loadArrangePrefs(): ArrangePrefs {
  try {
    const raw = localStorage.getItem(ARRANGE_PREFS_KEY);
    if (!raw) return { ...DEFAULT_ARRANGE_PREFS };
    const parsed = JSON.parse(raw) as Partial<ArrangePrefs & { timelineStep?: number }>;
    const zoom = typeof parsed.zoom === "number" && Number.isFinite(parsed.zoom)
      ? Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, parsed.zoom))
      : DEFAULT_ARRANGE_PREFS.zoom;
    const snapMode: SnapMode = typeof parsed.snapMode === "string" && isSnapMode(parsed.snapMode)
      ? parsed.snapMode
      : parsed.timelineStep !== undefined
        ? snapModeFromLegacy(parsed.timelineStep)
        : DEFAULT_ARRANGE_PREFS.snapMode;
    const laneHeight = typeof parsed.laneHeight === "number" && Number.isFinite(parsed.laneHeight)
      ? Math.max(50, Math.min(112, Math.round(parsed.laneHeight)))
      : DEFAULT_ARRANGE_PREFS.laneHeight;
    return {
      zoom,
      snapMode,
      laneHeight,
      followPlayhead: typeof parsed.followPlayhead === "boolean" ? parsed.followPlayhead : DEFAULT_ARRANGE_PREFS.followPlayhead,
      loopPinned: typeof parsed.loopPinned === "boolean" ? parsed.loopPinned : DEFAULT_ARRANGE_PREFS.loopPinned,
      showMinimap: typeof parsed.showMinimap === "boolean" ? parsed.showMinimap : DEFAULT_ARRANGE_PREFS.showMinimap,
    };
  } catch {
    return { ...DEFAULT_ARRANGE_PREFS };
  }
}

export function saveArrangePrefs(prefs: ArrangePrefs): void {
  try {
    localStorage.setItem(ARRANGE_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore private-mode / quota errors for non-essential UI view prefs
  }
}
