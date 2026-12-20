import {
  LIMITS,
  PPQ,
  type ChordClip,
  type MidiClip,
  type Note,
  type Project,
  type Track,
} from "../storage/project.ts";
import { voiceChord } from "../theory/voicing.ts";
import { presets } from "../theory/pattern.ts";
import { chordClip, makeId, makeTrack, starterProject } from "./editing.ts";
import { guitarShapes } from "./guitar.ts";
import { pickNotes } from "./picking.ts";

export const parts = ["Picked piano", "Bass", "Drums", "Guide tone", "Acoustic guitar"] as const;

export function guitarTrackFromClip(
  c: ChordClip,
  fallback?: { capo?: number; pattern?: string; stepTicks?: number },
): Track {
  const t = makeTrack("midi", 4);
  t.name = "Acoustic guitar";
  t.instrument = "guitar";
  t.gainDb = -8;
  const clip: MidiClip = {
    kind: "midi",
    id: makeId(),
    startTick: c.startTick,
    lengthTicks: c.lengthTicks,
    notes: [],
  };
  const raw: { tick: number; endTick: number; pitch: number; velocity: number }[] = [];
  const chords = [...c.chords].sort((a, b) => a.tick - b.tick);
  for (const ch of chords) {
    const capo = ch.capo ?? fallback?.capo ?? 0;
    const pattern = ch.pattern ?? fallback?.pattern ?? presets["Travis picking"];
    const step = ch.stepTicks ?? fallback?.stepTicks ?? PPQ / 2;
    const frets = ch.frets ?? guitarShapes(ch.symbol, capo)[0];
    if (!frets || frets.every((f) => f < 0)) continue;
    const dur = Math.min(ch.durationTicks, c.lengthTicks - ch.tick);
    if (ch.tick < 0 || dur <= 0) continue;
    for (const n of pickNotes(frets, capo, pattern, step, dur, ch.pickingSteps ? { stepSpecs: ch.pickingSteps } : undefined)) {
      const tick = ch.tick + n.tick;
      const endTick = Math.min(c.lengthTicks, tick + n.durationTicks);
      if (tick >= 0 && endTick > tick) {
        raw.push({ tick, endTick, pitch: n.pitch, velocity: n.velocity });
      }
    }
  }
  raw.sort((a, b) => a.tick - b.tick || a.pitch - b.pitch);
  const previous = new Map<number, Note>();
  for (const n of raw) {
    const prev = previous.get(n.pitch);
    if (prev) {
      if (prev.tick === n.tick) {
        prev.durationTicks = Math.max(prev.durationTicks, n.endTick - n.tick);
        prev.velocity = Math.max(prev.velocity, n.velocity);
        continue;
      }
      prev.durationTicks = Math.min(prev.durationTicks, n.tick - prev.tick);
    }
    if (clip.notes.length >= LIMITS.notesPerClip)
      throw Error(
        "Too many picked notes. Shorten the section or choose a slower subdivision.",
      );
    const note: Note = {
      tick: n.tick,
      pitch: n.pitch,
      durationTicks: n.endTick - n.tick,
      velocity: n.velocity,
    };
    previous.set(n.pitch, note);
    clip.notes.push(note);
  }
  clip.notes = clip.notes.filter((n) => n.durationTicks > 0);
  t.clips = [clip];
  return t;
}

export function backing(c: ChordClip, style: number, guide = 69): Track {
  if (style === 4) return guitarTrackFromClip(c);
  const t = makeTrack(style === 2 ? "drum" : "midi", style + 1);
  t.name = parts[style];
  t.instrument = style === 1 ? "bass" : style === 2 ? "drums" : "piano";
  t.gainDb = style === 0 ? -9 : -6;
  const clip: MidiClip = {
    kind: "midi",
    id: makeId(),
    startTick: c.startTick,
    lengthTicks: c.lengthTicks,
    notes: [],
  };
  t.clips = [clip];
  const add = (
    tick: number,
    pitch: number,
    durationTicks: number,
    velocity: number,
  ) => clip.notes.push({ tick, pitch, durationTicks, velocity });
  if (style === 2) {
    for (let tick = 0; tick < c.lengthTicks; tick += PPQ / 2) {
      const step = (tick / (PPQ / 2)) % 8,
        len = Math.min(110, c.lengthTicks - tick);
      add(tick, step === 7 ? 46 : 42, len, step % 2 ? 46 : 69);
      if ([0, 3, 4].includes(step)) add(tick, 36, len, step === 3 ? 71 : 99);
      if (step === 2 || step === 6) add(tick, 38, len, 92);
    }
  } else
    for (const ch of c.chords) {
      const { bass, pad } = voiceChord(ch.symbol);
      if (style === 3) {
        add(ch.tick, guide, ch.durationTicks, 78);
        continue;
      }
      const offsets = style === 0 ? [0, 1, 2, 3, 4, 5, 6, 7] : [0, 3, 6];
      for (let i = 0; i < ch.durationTicks; i += 4 * PPQ)
        for (const n of offsets) {
          const offset = i + (n * PPQ) / 2;
          if (offset >= ch.durationTicks) continue;
          const pitch =
            style === 0
              ? pad[[0, 1, 2, 1, 3, 2, 1, 2][n] % pad.length]
              : bass + (n === 6 ? 12 : 0);
          add(
            ch.tick + offset,
            pitch,
            Math.min(
              style === 0 ? 210 : n === 6 ? 330 : 570,
              ch.durationTicks - offset,
            ),
            style === 0
              ? [83, 58, 71, 62, 78, 62, 69, 56][n]
              : n === 0
                ? 91
                : 75,
          );
        }
    }
  return t;
}
export function demo(): Project {
  const p = starterProject();
  p.name = "Blue Hour";
  p.tempoMap[0].bpm = 92;
  const t = p.tracks[0];
  t.name = "Warm pad";
  const a = chordClip(["Dmaj7", "Gadd9", "Bm7", "A"], 4, 0);
  const b = chordClip(["Gmaj7", "A", "F#m7", "Bm7"], 4, a.lengthTicks);
  a.section = "Verse";
  b.section = "Chorus";
  t.clips = [a, b];
  p.tracks = [
    t,
    ...[0, 1, 2].map((style) => {
      const tr = backing(a, style);
      tr.clips.push(...backing(b, style).clips);
      return tr;
    }),
  ];
  return p;
}
