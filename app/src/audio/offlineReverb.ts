import type { Project, Track } from "../storage/project.ts";
import type { ResolvedAudibility } from "./mixGraph.ts";

export type ReverbTarget = { strip: ConvolverNode } | { pedal: GainNode };

/**
 * Convolution is linear. Tracks can share one impulse when the only downstream
 * operations before a common bus are fixed faders and the same static pan.
 * Moving either a varying fader or a different panner before the impulse
 * would change already ringing tails or cross-mix the stereo channels.
 */
export function offlineReverbGroups(project: Project, aud: ResolvedAudibility): Track[][] {
  if (aud.returnSoloOnly) return [];
  const groups = new Map<string, Track[]>();
  for (const track of project.tracks) {
    const fx = track.fx;
    if (!aud.trackAudible.get(track.id) || track.fxBypass || track.sends?.length ||
        track.automation?.some(lane => lane.enabled !== false && lane.points.length) ||
        !Number.isFinite(track.gainDb) || !Number.isFinite(track.pan) || Math.abs(track.pan) > 1) continue;
    const bus = track.outputBus ?? "master";
    if (bus === "group" && !aud.groupAudible) continue;

    let key: string;
    if (track.plugins?.length) {
      // A single linear pedal can run after the sum. Keep any other insert
      // chain on its own track, even if the extra devices are bypassed.
      const pedal = track.plugins[0];
      if (track.plugins.length !== 1 || pedal.typeId !== "pocket.space.reverb" ||
          pedal.stateVersion !== 1 || pedal.bypass) continue;
      const params = Object.entries(pedal.params).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
      if (params.some(([, value]) => !Number.isFinite(value))) continue;
      key = JSON.stringify([bus, track.pan, "pedal", !!fx?.calibratedDSP, params]);
    } else {
      if (fx?.bypassSpace || fx?.limiter || !(typeof fx?.reverb === "number" && Number.isFinite(fx.reverb) && fx.reverb > 0)) continue;
      key = JSON.stringify([bus, track.pan, "strip"]);
    }
    const group = groups.get(key);
    if (group) group.push(track);
    else groups.set(key, [track]);
  }
  return [...groups.values()].filter(group => group.length > 1);
}
