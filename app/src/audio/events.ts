// Flattens a Project into time-ordered note events for the transport.
import type { Project, Track } from "../storage/project.ts";
import { TempoMap } from "./tempo.ts";
import { voiceChord } from "../theory/voicing.ts";
import type { EventProvider, TransportEvent } from "./transport.ts";

type NoteEvent = Extract<TransportEvent, { kind: "note" }>;

/** Mute/solo rule: if any track is soloed, only soloed tracks sound; otherwise muted tracks are silent. */
export function audibleTracks(tracks: readonly Track[]): Track[] {
  const anySolo = tracks.some((t) => t.solo);
  return tracks.filter((t) => (anySolo ? t.solo : !t.mute));
}

export function projectNoteEvents(project: Project): NoteEvent[] {
  const out: NoteEvent[] = [];
  for (const t of audibleTracks(project.tracks)) {
    const base = { kind: "note" as const, trackId: t.id, instrument: t.instrument, fx: t.fx, drum: t.kind === "drum", gainDb: t.gainDb, pan: t.pan };
    for (const c of t.clips) {
      if (c.kind === "midi") {
        for (const n of c.notes) out.push({ ...base, tick: c.startTick + n.tick, durationTicks: n.durationTicks, pitch: n.pitch, velocity: n.velocity });
      } else if (c.kind === "chord") {
        for (const ch of c.chords) {
          const v = voiceChord(ch.symbol);
          const tick = c.startTick + ch.tick;
          for (const p of ch.symbol.includes("/") ? [v.bass,...v.pad] : v.pad) out.push({ ...base, tick, durationTicks: ch.durationTicks, pitch: p, velocity: 70 });
        }
      }
    }
  }
  return out.sort((a, b) => a.tick - b.tick);
}

/** Binary-searched provider over a snapshot of the project; rebuild it (and call transport.setProvider) after edits. */
export function projectEventProvider(project: Project): EventProvider {
  const tempo = new TempoMap(project.tempoMap);
  const events: Exclude<TransportEvent, {kind:"click"}>[] = projectNoteEvents(project);
  for (const t of audibleTracks(project.tracks)) {
    for (const c of t.clips) if (c.kind === "audio") {
      events.push({
        kind: "audio", tick: c.startTick, durationTicks: c.lengthTicks,
        trackId: t.id, audioId: c.audioId, offsetSeconds: c.offsetSeconds,
        gainDb: t.gainDb, pan: t.pan, fx: t.fx,
      });
    }
  }
  events.sort((a,b) => a.tick - b.tick);
  const lowerBound = (tick: number) => {
    let lo = 0, hi = events.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (events[mid].tick < tick) lo = mid + 1; else hi = mid; }
    return lo;
  };
  return (from, to, chase = false) => {
    const first = lowerBound(from);
    const result = events.slice(first, lowerBound(to));
    // Only chase at an anchor (seek, edit, loop wrap or resume), never on each pump.
    if (chase) for (let i = 0; i < first; i++) {
      const ev = events[i];
      const remaining = ev.tick + ev.durationTicks - from;
      if (remaining <= 0 || (ev.kind === "note" && ev.drum)) continue;
      const timing = {tick: from, durationTicks: remaining};
      if (ev.kind === "audio") result.push({...ev, ...timing,
        offsetSeconds: ev.offsetSeconds + tempo.secondsBetween(ev.tick, from)});
      else result.push({...ev, ...timing});
    }
    return result;
  };
}

/** Last tick that has sound, used for auto-stop and arrangement length. */
export function projectEndTick(project: Project): number {
  let end = 0;
  for (const t of project.tracks) for (const c of t.clips) end = Math.max(end, c.startTick + c.lengthTicks);
  return end;
}
