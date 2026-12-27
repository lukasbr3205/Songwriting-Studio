import type { WamDeviceProcessor } from "./wamAdapter.ts";

interface Note {
  pitch: number;
  velocity: number;
  start: number;
  end: number;
  sent: boolean;
  stop(at?: number): void;
}

/**
 * The SDK can clear a whole node's queue, but can't retract a single note.
 * Keep one ledger per instrument, and rebuild only the future portion when
 * the transport cancels lookahead events or a pitch is retriggered early.
 */
export class WamMidi {
  private notes = new Set<Note>();
  private lastByPitch = new Map<number, Note>();
  private rebuilding = false;
  private generation = 0;
  private readonly proc: Pick<WamDeviceProcessor, "sendNoteOn" | "sendNoteOff" | "clearQueuedEvents" | "cancelScheduled">;
  private readonly clock: () => number;

  constructor(proc: WamMidi["proc"], clock: () => number) {
    this.proc = proc;
    this.clock = clock;
  }

  schedule(pitch: number, velocity: number, start: number, end = Infinity): Note {
    const now = this.clock();
    // Offline renders keep the clock at zero, so never scan the full score per note.
    if (now > 0) this.prune(now);
    const previous = this.lastByPitch.get(pitch);
    if (previous && previous.start <= start && previous.end > start) {
      previous.end = start;
      this.rebuild();
    }
    const note: Note = {
      pitch, velocity, start, end, sent: false,
      stop: (at = this.clock()) => {
        if (!this.notes.has(note) || note.end <= at) return;
        if (note.start > at) {
          this.notes.delete(note);
          if (this.lastByPitch.get(pitch) === note) this.lastByPitch.delete(pitch);
          this.rebuild();
        } else {
          const live = note.end === Infinity;
          note.end = at;
          if (live && !this.rebuilding) this.proc.sendNoteOff(pitch, at);
          else this.rebuild();
        }
      },
    };
    this.notes.add(note);
    this.lastByPitch.set(pitch, note);
    if (!this.rebuilding) this.send(note, -Infinity);
    return note;
  }

  private prune(now: number): void {
    for (const note of this.notes) {
      if (note.end >= now) continue;
      this.notes.delete(note);
      if (this.lastByPitch.get(note.pitch) === note) this.lastByPitch.delete(note.pitch);
    }
  }

  private send(note: Note, after: number): void {
    if (!note.sent || note.start >= after) {
      this.proc.sendNoteOn(note.pitch, note.velocity, note.start);
      note.sent = true;
    }
    if (Number.isFinite(note.end) && note.end >= after) this.proc.sendNoteOff(note.pitch, note.end);
  }

  private rebuild(): void {
    if (this.rebuilding) return;
    this.rebuilding = true;
    const generation = this.generation;
    const now = this.clock();
    this.proc.clearQueuedEvents();
    // A transport replan can cancel and replace many notes in the same turn.
    queueMicrotask(() => {
      if (generation !== this.generation) return;
      this.rebuilding = false;
      for (const note of this.notes) this.send(note, now);
    });
  }

  silence(): void {
    this.generation++;
    this.rebuilding = false;
    this.notes.clear();
    this.lastByPitch.clear();
    this.proc.cancelScheduled(this.clock());
  }
}
