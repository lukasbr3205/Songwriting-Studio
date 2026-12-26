// Flattens a Project into time-ordered note events for the transport.
import { LIMITS, PPQ, type AudioClip, type ChordEvent, type Project, type Track } from "../storage/project.ts";
import { TempoMap } from "./tempo.ts";
import { voiceChord } from "../theory/voicing.ts";
import { guitarShapes } from "../studio/guitar.ts";
import { isGuitarVoice } from "./guitarVoices.ts";
import { pickNotes } from "../studio/picking.ts";
import type { EventProvider, TransportEvent } from "./transport.ts";

type NoteEvent = Extract<TransportEvent, { kind: "note" }>;
type AudioEvent = Extract<TransportEvent, { kind: "audio" }>;
const MAX_PROJECT_NOTES = LIMITS.notesPerClip * 4;
const DEFAULT_COMP_CROSSFADE_S = 0.012;

/** Mute/solo rule: honors track solo, soloIsolate, mute, and optional group bus mute/solo. */
export function audibleTracks(tracks: readonly Track[], groupBus?: { mute?: boolean; solo?: boolean }): Track[] {
  const anySolo = tracks.some((t) => t.solo) || Boolean(groupBus?.solo);
  return tracks.filter((t) => {
    const routedToGroup = t.outputBus === "group";
    if (anySolo) {
      if (t.solo) return true;
      if (t.mute || (routedToGroup && groupBus?.mute)) return false;
      return Boolean(t.soloIsolate || (routedToGroup && groupBus?.solo));
    }
    if (t.mute) return false;
    if (routedToGroup && groupBus?.mute) return false;
    return true;
  });
}

function expandGuitarChord(
  ch: ChordEvent,
  maxDuration: number,
  meter?: { numerator: number; denominator: number },
): { tick: number; durationTicks: number; pitch: number; velocity: number }[] | null {
  const duration = Math.min(ch.durationTicks, maxDuration);
  if (duration <= 0) return [];
  const capo = ch.capo ?? 0;
  const pattern = ch.pattern ?? "strum";
  const step = ch.stepTicks ?? PPQ / 2;
  const opts = ch.pickingSteps || meter ? { stepSpecs: ch.pickingSteps, meter } : undefined;
  if (ch.frets !== undefined) {
    // Explicit all-muted frets represent an intentional rest; do not fall back to pad voicing.
    if (ch.frets.every((f) => f < 0)) return [];
    return pickNotes(ch.frets, capo, pattern, step, duration, opts);
  }
  const shape = guitarShapes(ch.symbol, capo)[0];
  if (!shape) return null;
  return pickNotes(shape, capo, pattern, step, duration, opts);
}

export function projectNoteEvents(project: Project): NoteEvent[] {
  const out: NoteEvent[] = [];
  for (const t of audibleTracks(project.tracks, project.mixer?.group)) {
    const base = { kind: "note" as const, trackId: t.id, instrument: t.instrument, fx: t.fx, ...(t.synthPatch ? { synthPatch: t.synthPatch } : {}), ...(t.samplerPatch ? { samplerPatch: t.samplerPatch } : {}), drum: t.kind === "drum", gainDb: t.gainDb, pan: t.pan };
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
          const useGuitar = isGuitarVoice(t.instrument) || (t.instrument === "pad" && (ch.frets !== undefined || ch.pattern !== undefined));
          const picked = useGuitar ? expandGuitarChord(ch, remaining) : null;
          if (picked !== null) {
            const guitarBase = {
              ...base,
              instrument: isGuitarVoice(t.instrument) ? t.instrument : "guitar",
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
  const tempo = new TempoMap(project.tempoMap);
  for (const ev of out) if (ev.synthPatch) ev.bpm = tempo.bpmAt(ev.tick);
  return out.sort((a, b) => a.tick - b.tick);
}

function buildTrackAudioEvents(t: Track, tempo: TempoMap): AudioEvent[] {
  const audioClips = t.clips
    .filter((c): c is AudioClip => c.kind === "audio" && !c.discarded)
    .sort((a, b) => a.startTick - b.startTick || a.id.localeCompare(b.id));

  const built: Array<{ clip: AudioClip; ev: AudioEvent; durSec: number }> = audioClips.map((c) => {
    const durSec = Math.max(0.001, tempo.secondsBetween(c.startTick, c.startTick + c.lengthTicks));
    const ev: AudioEvent = {
      kind: "audio",
      tick: c.startTick,
      durationTicks: c.lengthTicks,
      trackId: t.id,
      audioId: c.audioId,
      offsetSeconds: c.offsetSeconds,
      gainDb: t.gainDb,
      pan: t.pan,
      fx: t.fx,
      ...(c.fadeInMs !== undefined ? { fadeInSeconds: c.fadeInMs / 1000 } : {}),
      ...(c.fadeOutMs !== undefined ? { fadeOutSeconds: c.fadeOutMs / 1000 } : {}),
      ...(c.fadeCurve ? { fadeCurve: c.fadeCurve } : {}),
    };
    return { clip: c, ev, durSec };
  });

  // Apply symmetric crossfades at adjacent seams on the same track (e.g. comped phrases)
  // so live playback, WAV mixdown, and stem export stay click-free with zero level jump.
  for (let i = 0; i < built.length - 1; i++) {
    const prev = built[i];
    const next = built[i + 1];
    const prevEndTick = prev.clip.startTick + prev.clip.lengthTicks;
    if (prevEndTick !== next.clip.startTick) continue;

    const requestedFade = Math.max(
      prev.ev.fadeOutSeconds ?? 0,
      next.ev.fadeInSeconds ?? 0,
      t.isComp ? DEFAULT_COMP_CROSSFADE_S : 0,
    );
    if (requestedFade <= 0) continue;

    // Limit crossfade to <= 40% of the shorter adjacent clip so brief phrases stay intact.
    const xfade = Math.min(requestedFade, prev.durSec * 0.4, next.durSec * 0.4);
    if (xfade <= 0.0005) continue;

    const correlated = prev.clip.audioId === next.clip.audioId;
    const curve: "equal-power" | "linear" =
      prev.clip.fadeCurve ?? next.clip.fadeCurve ?? (correlated ? "linear" : "equal-power");

    const half = xfade / 2;
    const prevHeadroom =
      prev.clip.sourceDurationSeconds !== undefined
        ? Math.max(0, prev.clip.sourceDurationSeconds - (prev.clip.offsetSeconds + prev.durSec))
        : half;
    const nextHeadroom = Math.max(0, next.clip.offsetSeconds);

    const extPrev = Math.min(half, prevHeadroom);
    const pullNext = Math.min(half, nextHeadroom);
    const effectiveXfade = Math.max(extPrev + pullNext, Math.min(xfade, 0.004));

    prev.ev.fadeOutSeconds = effectiveXfade;
    prev.ev.fadeCurve = curve;
    if (extPrev > 0) prev.ev.endExtendSeconds = extPrev;

    next.ev.fadeInSeconds = effectiveXfade;
    next.ev.fadeCurve = curve;
    if (pullNext > 0) next.ev.startAdjustSeconds = -pullNext;
  }

  return built.map((b) => b.ev);
}

/** Binary-searched provider over a snapshot of the project; rebuild it (and call transport.setProvider) after edits. */
export function projectEventProvider(project: Project): EventProvider {
  const tempo = new TempoMap(project.tempoMap);
  const events: Exclude<TransportEvent, { kind: "click" }>[] = projectNoteEvents(project);
  for (const t of audibleTracks(project.tracks, project.mixer?.group)) {
    events.push(...buildTrackAudioEvents(t, tempo));
  }
  events.sort((a, b) => a.tick - b.tick);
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
      if (remaining <= 0 || (ev.kind === "note" && (ev.drum || isGuitarVoice(ev.instrument)))) continue;
      const timing = { tick: from, durationTicks: remaining };
      if (ev.kind === "audio") {
        result.push({
          ...ev,
          ...timing,
          startAdjustSeconds: undefined,
          fadeInSeconds: 0.003,
          offsetSeconds: ev.offsetSeconds + tempo.secondsBetween(ev.tick, from),
        });
      } else {
        result.push({ ...ev, ...timing });
      }
    }
    // Chased notes must precede later retriggers, including in offline range renders.
    if (chase) result.sort((a, b) => a.tick - b.tick);
    return result;
  };
}

/** Last tick that has sound, used for auto-stop and arrangement length. */
export function projectEndTick(project: Project): number {
  let end = 0;
  for (const t of project.tracks) {
    for (const c of t.clips) {
      if (c.kind === "audio" && c.discarded) continue;
      end = Math.max(end, c.startTick + c.lengthTicks);
    }
  }
  return end;
}
