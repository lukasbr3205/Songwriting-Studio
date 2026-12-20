import { isGuitarVoice } from "../audio/guitarVoices.ts";
import { getGmProgramForInstrument } from "../audio/instrumentBank.ts";
import { PPQ, type Project } from "../storage/project.ts";
import { audibleTracks, projectNoteEvents } from "../audio/events.ts";

type Event = { tick: number; data: number[] };
type CleanNote = { pitch: number; tick: number; endTick: number; velocity: number };

function vlq(value: number) {
  const bytes = [value & 127];
  while ((value >>= 7) > 0) bytes.unshift((value & 127) | 128);
  return bytes;
}
const word = (n: number) => [(n >> 8) & 255, n & 255];
function chunk(events: Event[]) {
  // Keep track metadata, patch and pan ahead of the first note. Release notes before retriggering.
  const order = (e: Event) => {
    const status = e.data[0] & 240;
    return status === 144 ? 2 : status === 128 ? 1 : 0;
  };
  const data: number[] = [];
  let last = 0;
  for (const e of events.sort(
    (a, b) => a.tick - b.tick || order(a) - order(b),
  )) {
    data.push(...vlq(e.tick - last), ...e.data);
    last = e.tick;
  }
  data.push(0, 255, 47, 0);
  return new Uint8Array([
    77,
    84,
    114,
    107,
    ...word(data.length >>> 16),
    ...word(data.length),
    ...data,
  ]);
}
/** SMF type 1. Track zero holds the shared clock. Channel ten is General MIDI percussion. */
export function midi(project: Project) {
  const clock: Event[] = project.tempoMap.map(({ tick, bpm }) => {
    const us = Math.round(60000000 / bpm);
    return { tick, data: [255, 81, 3, us >> 16, ...word(us)] };
  });
  for (const { tick, numerator, denominator } of project.timeSignatures)
    clock.push({
      tick,
      data: [255, 88, 4, numerator, Math.log2(denominator), 24, 8],
    });
  const chunks = [chunk(clock)];
  const events = projectNoteEvents(project);
  let channel = 0;
  for (const t of audibleTracks(project.tracks)) {
    const notes = events
      .filter((n) => n.trackId === t.id && n.durationTicks > 0)
      .sort((a, b) => a.tick - b.tick || a.pitch - b.pitch);
    // Trim overlapping same-pitch notes across clips and merge identical-tick collisions.
    const active = new Map<number, CleanNote>();
    const clean: CleanNote[] = [];
    for (const n of notes) {
      const tick = Math.max(0, Math.round(n.tick));
      const endTick = Math.round(n.tick + n.durationTicks);
      if (endTick <= tick) continue;
      const pitch = Math.max(0, Math.min(127, Math.round(n.pitch)));
      const velocity = Math.max(1, Math.min(127, Math.round(n.velocity)));
      const prev = active.get(pitch);
      if (prev) {
        if (prev.tick === tick) {
          prev.endTick = Math.max(prev.endTick, endTick);
          prev.velocity = Math.max(prev.velocity, velocity);
          continue;
        }
        prev.endTick = Math.min(prev.endTick, tick);
      }
      const entry: CleanNote = { tick, endTick, pitch, velocity };
      active.set(pitch, entry);
      clean.push(entry);
    }
    const valid = clean.filter((n) => n.endTick > n.tick);
    if (!valid.length) continue;

    let ch: number;
    if (t.kind === "drum") {
      ch = 9;
    } else {
      if (channel === 9) channel++;
      if (channel >= 16)
        throw Error("Solo up to 15 pitched parts per MIDI export.");
      ch = channel++;
    }
    const name = new TextEncoder().encode(t.name);
    const track: Event[] = [
      { tick: 0, data: [255, 3, ...vlq(name.length), ...name] },
    ];
    if (ch !== 9) {
      const hasGuitarChords =
        t.kind === "chord" &&
        t.clips.some(
          (c) =>
            c.kind === "chord" &&
            c.chords.some((chEv) => chEv.frets !== undefined || chEv.pattern !== undefined),
        );
      const effectiveInstrument =
        isGuitarVoice(t.instrument)
          ? t.instrument
          : t.instrument === "pad" && hasGuitarChords
            ? "guitar"
            : t.instrument;
      track.push({
        tick: 0,
        data: [
          192 + ch,
          getGmProgramForInstrument(effectiveInstrument),
        ],
      });
    }
    const panVal = Math.max(0, Math.min(127, Math.round((1 + t.pan) * 63.5)));
    track.push({
      tick: 0,
      data: [176 + ch, 10, panVal],
    });
    for (const n of valid) {
      track.push(
        { tick: n.tick, data: [144 + ch, n.pitch, n.velocity] },
        { tick: n.endTick, data: [128 + ch, n.pitch, 0] },
      );
    }
    chunks.push(chunk(track));
  }
  if (chunks.length === 1)
    throw Error("Add or unmute an instrument before exporting MIDI.");
  return new Blob(
    [
      new Uint8Array([
        77,
        84,
        104,
        100,
        0,
        0,
        0,
        6,
        0,
        1,
        ...word(chunks.length),
        ...word(PPQ),
      ]),
      ...chunks,
    ],
    { type: "audio/midi" },
  );
}

export {
  MIDI_IMPORT_LIMITS,
  MidiImportError,
  parseMidiFile,
  importMidiToProject,
  type ImportedMidiTrack,
  type ParsedMidiFile,
  type MidiImportOptions,
} from "./midiImport.ts";
