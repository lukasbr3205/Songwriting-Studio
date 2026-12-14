// Turns chord symbols into MIDI pitches. Pure functions; does not modify chords.ts.
import { parseChord, pitchClass } from "./chords.ts";

/** Closed-position pad voicing starting near middle C, plus a bass note two octaves below. */
export function voiceChord(symbol: string): { bass: number; pad: number[] } {
  const c = parseChord(symbol);
  const bass = 36 + pitchClass(c.bass); // C2 = 36
  const pad: number[] = [];
  let prev = -1;
  for (const n of c.notes) {
    const pc = pitchClass(n);
    let p = 60 + pc; // C4 = 60
    if (prev >= 0) { p = prev - (prev % 12) + pc; while (p <= prev) p += 12; }
    else if (pc >= 6) p -= 12; // keep the root low enough for a comfortable pad register
    pad.push(p);
    prev = p;
  }
  return { bass, pad };
}
