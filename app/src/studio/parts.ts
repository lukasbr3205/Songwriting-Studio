import {
  PPQ,
  type ChordClip,
  type MidiClip,
  type Project,
  type Track,
} from "../storage/project.ts";
import { voiceChord } from "../theory/voicing.ts";
import { chordClip, makeId, makeTrack, starterProject } from "./editing.ts";
export const parts = ["Picked piano", "Bass", "Drums", "Guide tone"] as const;
export function backing(c: ChordClip, style: number, guide = 69): Track {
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
