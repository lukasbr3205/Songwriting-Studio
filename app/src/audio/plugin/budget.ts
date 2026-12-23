/**
 * Documented FX Rack resource budget & graceful limits (Wave 03).
 *
 * Rather than claiming unlimited browser CPU, Pocket Rehearsal enforces
 * clear per-track and project-wide insert budgets so live rehearsal playback
 * remains glitch-free on laptops and mobile devices.
 */

import type { PluginInstance } from "./types.ts";

export const MAX_PLUGINS_PER_TRACK = 8;
export const WARN_PLUGINS_PER_TRACK = 6;
export const MAX_PLUGINS_PER_PROJECT = 48;
export const WARN_PLUGINS_PER_PROJECT = 36;

export type BudgetLevel = "ok" | "warn" | "limit";

export interface PluginBudgetStatus {
  readonly ok: boolean;
  readonly level: BudgetLevel;
  readonly trackCount: number;
  readonly trackMax: number;
  readonly projectCount: number;
  readonly projectMax: number;
  readonly message: string;
}

export interface TrackLikeWithPlugins {
  readonly id: string;
  readonly plugins?: readonly PluginInstance[];
}

export function checkPluginBudget(
  tracks: readonly TrackLikeWithPlugins[],
  trackId: string,
  addCount = 1,
): PluginBudgetStatus {
  const safeAdd = Math.max(0, Math.floor(addCount));
  let trackCount = 0;
  let projectCount = 0;
  for (const t of tracks) {
    const n = t.plugins?.length ?? 0;
    projectCount += n;
    if (t.id === trackId) trackCount = n;
  }

  const nextTrack = trackCount + safeAdd;
  const nextProject = projectCount + safeAdd;

  if (safeAdd > 0 && nextTrack > MAX_PLUGINS_PER_TRACK) {
    return {
      ok: false,
      level: "limit",
      trackCount,
      trackMax: MAX_PLUGINS_PER_TRACK,
      projectCount,
      projectMax: MAX_PLUGINS_PER_PROJECT,
      message: `Track FX chain limit reached (${trackCount}/${MAX_PLUGINS_PER_TRACK} devices). Remove an unused device before adding another.`,
    };
  }

  if (safeAdd > 0 && nextProject > MAX_PLUGINS_PER_PROJECT) {
    return {
      ok: false,
      level: "limit",
      trackCount,
      trackMax: MAX_PLUGINS_PER_TRACK,
      projectCount,
      projectMax: MAX_PLUGINS_PER_PROJECT,
      message: `Project FX budget reached (${projectCount}/${MAX_PLUGINS_PER_PROJECT} devices across all tracks). Remove unused devices on other tracks to stay glitch-free.`,
    };
  }

  if (nextTrack >= WARN_PLUGINS_PER_TRACK || nextProject >= WARN_PLUGINS_PER_PROJECT) {
    return {
      ok: true,
      level: "warn",
      trackCount,
      trackMax: MAX_PLUGINS_PER_TRACK,
      projectCount,
      projectMax: MAX_PLUGINS_PER_PROJECT,
      message: `Approaching live CPU budget (${trackCount}/${MAX_PLUGINS_PER_TRACK} on track · ${projectCount}/${MAX_PLUGINS_PER_PROJECT} project).`,
    };
  }

  return {
    ok: true,
    level: "ok",
    trackCount,
    trackMax: MAX_PLUGINS_PER_TRACK,
    projectCount,
    projectMax: MAX_PLUGINS_PER_PROJECT,
    message: `${trackCount}/${MAX_PLUGINS_PER_TRACK} track slots · ${projectCount}/${MAX_PLUGINS_PER_PROJECT} project`,
  };
}
