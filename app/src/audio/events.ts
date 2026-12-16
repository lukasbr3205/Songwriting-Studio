// Flattens a Project into time-ordered note events for the transport.
import { LIMITS, PPQ, type ChordEvent, type Project, type Track } from "../storage/project.ts";
import { TempoMap } from "./tempo.ts";
import { voiceChord } from "../theory/voicing.ts";
import { guitarShapes } from "../studio/guitar.ts";
import { isGuitarVoice } from "./guitarVoices.ts";
import { getInstrumentMeta } from "./instrumentBank.ts";
const isAnyGuitar = (id: string) => isGuitarVoice(id) || getInstrumentMeta(id).category === "Guitars";
import { pickNotes } from "../studio/picking.ts";
import type { EventProvider, TransportEvent } from "./transport.ts";

type NoteEvent = Extract<TransportEvent, { kind: "note" }>;
const MAX_PROJECT_NOTES = LIMITS.notesPerClip * 4;

/** Mute/solo rule: if any track is soloed, only soloed tracks sound; otherwise muted tracks are silent. */
export function audibleTracks(tracks: readonly Track[]): Track[] {
  const anySolo = tracks.some((t) => t.solo);
  return tracks.filter((t) => (anySolo ? t.solo : !t.mute));
}

function expandGuitarChord(ch: ChordEvent, maxDuration: number): { tick: number; durationTicks: number; pitch: number; velocity: number }[] | null {
  const duration = Math.min(ch.durationTicks, maxDuration);
  if (duration <= 0) return [];
  const capo = ch.capo ?? 0;
  const pattern = ch.pattern ?? "strum";
  const step = ch.stepTicks ?? PPQ / 2;
  if (ch.frets !== undefined) {
    // Explicit all-muted frets represent an intentional rest; do not fall back to pad voicing.
    if (ch.frets.every((f) => f < 0)) return [];
    return pickNotes(ch.frets, capo, pattern, step, duration);
  }
  const shape = guitarShapes(ch.symbol, capo)[0];
  if (!shape) return null;
  return pickNotes(shape, capo, pattern, step, duration);
}

export function projectNoteEvents(project: Project): NoteEvent[] {
  const out: NoteEvent[] = [];
  for (const t of audibleTracks(project.tracks)) {
    const base = { kind: "note" as const, trackId: t.id, instrument: t.instrument, fx: t.fx, drum: t.kind === "drum", gainDb: t.gainDb, pan: t.pan };
    for (const c of t.clips) {
      const clipEnd = c.startTick + c.lengthTicks;
      if (c.kind === "midi") {
        for (const n of c.notes) {
          if (out.length >= MAX_PROJECT_NOTES) break;
          const tick = c.startTick + n.tick;
          if (tick >= clipEnd) continue;
          const durationTicks = Math.min(n.durationTicks, clipEnd - tick);
          if (durationTicks > 0) out.push({ ...base, tick, durationTicks, pitch: n.pitch, velocity: n.velocity });
        }
      } else if (c.kind === "chord") {
        for (const ch of c.chords) {
          if (out.length >= MAX_PROJECT_NOTES) break;
          const baseTick = c.startTick + ch.tick;
          const remaining = clipEnd - baseTick;
          if (remaining <= 0) continue;
          const useGuitar = isAnyGuitar(t.instrument) || (t.instrument === "pad" && (ch.frets !== undefined || ch.pattern !== undefined));
          const picked = useGuitar ? expandGuitarChord(ch, remaining) : null;
          if (picked !== null) {
            const guitarBase = {
              ...base,
              instrument: isAnyGuitar(t.instrument) ? t.instrument : "guitar",
              fingerstyle: !!ch.pattern && ch.pattern !== "strum",
            };
            for (const n of picked) {
              if (out.length >= MAX_PROJECT_NOTES) break;
              const tick = baseTick + n.tick;
              if (tick >= clipEnd) continue;
              const durationTicks = Math.min(n.durationTicks, clipEnd - tick);
              if (durationTicks > 0) out.push({ ...guitarBase, tick, durationTicks, pitch: n.pitch, velocity: n.velocity });
            }
          } else {
            const v = voiceChord(ch.symbol);
            const durationTicks = Math.min(ch.durationTicks, remaining);
            if (durationTicks <= 0) continue;
            for (const p of ch.symbol.includes("/") ? [v.bass, ...v.pad] : v.pad)
              out.push({ ...base, tick: baseTick, durationTicks, pitch: p, velocity: 70 });
          }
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
    // Skip percussive attacks (drums and plucked guitar strings) so seeking mid-strum never re-plucks.
    if (chase) for (let i = 0; i < first; i++) {
      const ev = events[i];
      const remaining = ev.tick + ev.durationTicks - from;
      if (remaining <= 0 || (ev.kind === "note" && (ev.drum || isAnyGuitar(ev.instrument)))) continue;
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
