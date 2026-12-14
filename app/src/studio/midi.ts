import { PPQ, type Project } from "../storage/project.ts";
import { audibleTracks, projectNoteEvents } from "../audio/events.ts";

type Event = { tick: number; data: number[] };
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
    const notes = events.filter((n) => n.trackId === t.id);
    if (!notes.length) continue;
    if (channel === 9) channel++;
    const ch = t.kind === "drum" ? 9 : channel++ % 16;
    if (channel > 16)
      throw Error("Solo up to 15 pitched parts per MIDI export.");
    const name = new TextEncoder().encode(t.name);
    const track: Event[] = [
      { tick: 0, data: [255, 3, ...vlq(name.length), ...name] },
    ];
    if (ch !== 9)
      track.push({
        tick: 0,
        data: [
          192 + ch,
          t.instrument === "guitar" ? 25 : t.instrument === "bass" ? 33 : t.instrument === "pad" ? 89 : 0,
        ],
      });
    track.push({
      tick: 0,
      data: [176 + ch, 10, Math.round((1 + t.pan) * 63.5)],
    });
    for (const n of notes) {
      track.push(
        { tick: n.tick, data: [144 + ch, n.pitch, n.velocity] },
        { tick: n.tick + n.durationTicks, data: [128 + ch, n.pitch, 0] },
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
