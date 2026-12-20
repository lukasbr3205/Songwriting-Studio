import {
  LIMITS,
  PPQ,
  parseProject,
  newProject,
  type Project,
  type Track,
  type TrackKind,
  type ChordClip,
  type ChordEvent,
  type MidiClip,
  type Clip,
} from "../storage/project.ts";
import {
  parseChord,
  transpose,
  transposeChord,
  progressionInKey,
  type Quality,
} from "../theory/chords.ts";

export const PALETTE = [
  "#b9a0ff",
  "#6fd4c0",
  "#77b5ff",
  "#ffab78",
  "#e78e95",
  "#73c7e6",
];
export const makeId = (): string => crypto.randomUUID();
export function makeTrack(
  kind: Exclude<TrackKind, "audio">,
  index: number,
  id = makeId(),
  opts?: { name?: string; instrument?: string },
): Track {
  const label =
    opts?.name?.trim() ||
    (kind === "chord" ? "Harmony" : kind === "drum" ? "Drums" : "Melody");
  const defaultInst =
    kind === "chord" ? "pad" : kind === "drum" ? "drums" : "piano";
  return {
    id,
    name: label,
    kind,
    instrument: opts?.instrument?.trim() || defaultInst,
    gainDb: -6,
    pan: 0,
    mute: false,
    solo: false,
    color: PALETTE[index % PALETTE.length],
    clips: [],
  };
}
export function parseProgression(text: string): string[] {
  const symbols = text
    .trim()
    .split(/[\s,;|]+/)
    .filter(Boolean);
  if (!symbols.length || symbols.length > 2000)
    throw new Error(
      "Enter 1–2000 chord symbols, separated by spaces or commas.",
    );
  for (const token of symbols) parseChordToken(token);
  return symbols;
}
const wholeTicks = (beats: number) =>
  Number.isFinite(beats) &&
  Math.round(beats * PPQ) > 0 &&
  Math.abs(beats * PPQ - Math.round(beats * PPQ)) < 1e-8;
export function parseChordToken(token: string): {
  symbol: string;
  beats?: number;
} {
  const [symbol, time, ...extra] = token.split(":");
  if (extra.length || !symbol)
    throw new Error("Use chord or chord:beats, e.g. Dm7:2.");
  parseChord(symbol);
  if (time === undefined) return { symbol };
  const beats = Number(time);
  if (
    !time.trim() ||
    !Number.isFinite(beats) ||
    beats <= 0 ||
    beats > 32 ||
    !wholeTicks(beats)
  )
    throw new Error(
      "Chord duration must be greater than 0 and at most 32 beats, in whole ticks.",
    );
  return { symbol, beats };
}
export function chordDraft(c: ChordClip, defaultBeats: number): string {
  return c.chords
    .map(
      (ch) =>
        ch.symbol +
        (ch.durationTicks === Math.round(defaultBeats * PPQ)
          ? ""
          : ":" + ch.durationTicks / PPQ),
    )
    .join(" ");
}
export function transposeDraft(text: string, semitones: number): string {
  return parseProgression(text)
    .map((token) => {
      const { symbol, beats } = parseChordToken(token);
      return (
        transposeChord(symbol, semitones) +
        (beats === undefined ? "" : ":" + beats)
      );
    })
    .join(" ");
}
export function progressionPreview(text: string): string {
  return parseProgression(text)
    .map((token) => {
      const { symbol, beats } = parseChordToken(token);
      return (
        symbol +
        (beats === undefined ? "" : " (" + beats + " beats)") +
        ": " +
        parseChord(symbol).notes.join(" ")
      );
    })
    .join(" · ");
}
export function chordClip(
  symbols: string[],
  beats: number,
  startTick: number,
  id = makeId(),
): ChordClip {
  if (
    !wholeTicks(beats) ||
    beats <= 0 ||
    beats > 32 ||
    !Number.isInteger(startTick) ||
    startTick < 0 ||
    !symbols.length ||
    symbols.length > 2000
  )
    throw new Error("Invalid chord clip timing or length.");
  let tick = 0;
  const chords = symbols.map((token) => {
    const parsed = parseChordToken(token);
    const durationTicks = Math.round((parsed.beats ?? beats) * PPQ);
    const ch = { symbol: parsed.symbol, tick, durationTicks };
    tick += durationTicks;
    return ch;
  });
  return { kind: "chord", id, startTick, lengthTicks: tick, chords };
}
const suffix: Record<Quality, string> = {
  maj: "",
  min: "m",
  dim: "dim",
  aug: "aug",
  "6": "6",
  m6: "m6",
  "7": "7",
  maj7: "maj7",
  min7: "m7",
  m7b5: "m7b5",
  dim7: "dim7",
  sus2: "sus2",
  sus4: "sus4",
  add9: "add9",
  "9": "9",
  maj9: "maj9",
  min9: "m9",
};
export function diatonicSymbols(
  p: Pick<Project, "key" | "mode">,
  sevenths: boolean,
): string[] {
  return progressionInKey(p.key, [1, 2, 3, 4, 5, 6, 7], {
    mode: p.mode,
    sevenths,
  }).map((c) => {
    const root =
      c.root.length > 2 ? transpose(c.root, 0, c.root.includes("b")) : c.root;
    return root + suffix[c.quality];
  });
}
/** Carry the nth performance of each symbol through duration edits and reordering.
 * Extra duplicates inherit the last matching voicing. Never share mutable fret arrays. */
export function preserveGuitar(source: ChordClip, target: ChordClip) {
  const groups = new Map<string, ChordEvent[]>();
  for (const ch of source.chords) {
    if (!groups.has(ch.symbol)) groups.set(ch.symbol, []);
    groups.get(ch.symbol)!.push(ch);
  }
  const seen = new Map<string, number>();
  for (const ch of target.chords) {
    const group = groups.get(ch.symbol);
    if (!group) continue;
    const i = seen.get(ch.symbol) ?? 0;
    seen.set(ch.symbol, i + 1);
    const prev = group[Math.min(i, group.length - 1)];
    if (prev.frets) ch.frets = [...prev.frets];
    if (prev.capo !== undefined) ch.capo = prev.capo;
    if (prev.pattern !== undefined) ch.pattern = prev.pattern;
    if (prev.stepTicks !== undefined) ch.stepTicks = prev.stepTicks;
    if (prev.writtenSymbol !== undefined) ch.writtenSymbol = prev.writtenSymbol;
    if (prev.rootOverride !== undefined) ch.rootOverride = prev.rootOverride;
    if (prev.patternId !== undefined) ch.patternId = prev.patternId;
    if (prev.pickingSteps !== undefined) ch.pickingSteps = prev.pickingSteps.map((s) => ({ ...s, tokens: [...s.tokens] }));
  }
}
export function shiftChordClip(c: ChordClip, semitones: number, flats?: boolean): ChordClip {
  if (semitones === 0) {
    return {
      ...c,
      chords: c.chords.map((ch) => ({
        ...ch,
        ...(ch.frets ? { frets: [...ch.frets] } : {}),
        ...(ch.pickingSteps ? { pickingSteps: ch.pickingSteps.map((s) => ({ ...s, tokens: [...s.tokens] })) } : {}),
      })),
    };
  }
  return {
    ...c,
    chords: c.chords.map((ch) => {
      const next: ChordEvent = {
        ...ch,
        symbol: transposeChord(ch.symbol, semitones, flats),
        ...(ch.pickingSteps ? { pickingSteps: ch.pickingSteps.map((s) => ({ ...s, tokens: [...s.tokens] })) } : {}),
      };
      if (ch.frets !== undefined) {
        if (ch.frets.every((f) => f < 0)) {
          next.frets = [...ch.frets];
        } else {
          const shifted = ch.frets.map((f) => (f < 0 ? -1 : f + semitones));
          const capo = ch.capo ?? 0;
          if (ch.frets.every((orig, i) => orig < 0 || (shifted[i] >= 0 && shifted[i] + capo <= LIMITS.maxFret))) {
            next.frets = shifted;
          } else {
            // Re-voice from transposed symbol rather than clamping individual strings.
            delete next.frets;
          }
        }
      }
      return next;
    }),
  };
}
export function resizeClip(c: Clip, lengthTicks: number): Clip {
  if (!Number.isInteger(lengthTicks) || lengthTicks <= 0)
    throw new Error("Clip length must be positive.");
  const events =
    c.kind === "midi" ? c.notes : c.kind === "chord" ? c.chords : [];
  if (events.some((n) => n.tick + n.durationTicks > lengthTicks))
    throw new Error(
      "Shorter length would cut existing notes or chords. Remove them first.",
    );
  return { ...c, lengthTicks };
}
export function toggleNote(
  c: MidiClip,
  pitch: number,
  tick: number,
  durationTicks: number,
  velocity: number,
): MidiClip {
  if (
    ![pitch, tick, durationTicks, velocity].every(Number.isInteger) ||
    pitch < 0 ||
    pitch > 127 ||
    tick < 0 ||
    durationTicks <= 0 ||
    tick + durationTicks > c.lengthTicks ||
    velocity < 1 ||
    velocity > 127
  )
    throw new Error(
      "Note must fit inside the clip and have valid MIDI values.",
    );
  const present = c.notes.some((n) => n.pitch === pitch && n.tick === tick);
  return {
    ...c,
    notes: present
      ? c.notes.filter((n) => !(n.pitch === pitch && n.tick === tick))
      : [...c.notes, { pitch, tick, durationTicks, velocity }].sort(
          (a, b) => a.tick - b.tick || a.pitch - b.pitch,
        ),
  };
}
export function starterProject(id = makeId(), demo = true): Project {
  const p = newProject(id, demo ? "First sketch" : "Untitled song");
  const harmony = makeTrack("chord", 0),
    melody = makeTrack("midi", 1),
    drums = makeTrack("drum", 2);
  if (demo) harmony.clips.push(chordClip(["D", "G", "Bm7", "A"], 4, 0));
  p.tracks = [harmony, melody, drums];
  return parseProject(p);
}
