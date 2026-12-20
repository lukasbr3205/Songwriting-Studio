// Safe Standard MIDI File (SMF) Type 0 & Type 1 PPQ parser and project importer.
// Bounds file size and event counts, handles running status, note-on vel=0, overlapping
// equal pitches, CC64 sustain pedal, tempo/time-signature meta events, channel 10 drums,
// and cleanly rejects SMPTE time-division or truncated/corrupt chunks.

import {
  LIMITS,
  PPQ,
  newProject,
  parseProject,
  type MidiClip,
  type Note,
  type Project,
  type TempoChange,
  type TimeSignature,
  type Track,
} from "../storage/project.ts";

export const MIDI_IMPORT_LIMITS = {
  maxBytes: 5 * 1024 * 1024, // 5 MiB
  maxTracks: 64,
  maxTotalEvents: 250_000,
  maxNotesPerTrack: LIMITS.notesPerClip,
} as const;

export class MidiImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MidiImportError";
  }
}

export interface ImportedMidiTrack {
  id: string;
  sourceTrackIndex: number;
  channel: number; // 0..15 (9 = GM percussion)
  name: string;
  isDrum: boolean;
  program: number | null;
  noteCount: number;
  startTick: number;
  endTick: number;
  notes: Note[];
}

export interface ParsedMidiFile {
  format: 0 | 1;
  sourcePpq: number;
  trackCount: number;
  tempoMap: TempoChange[];
  timeSignatures: TimeSignature[];
  tracks: ImportedMidiTrack[];
  warnings: string[];
  totalTicks: number;
}

export interface MidiImportOptions {
  mode: "new-project" | "align-current";
  selectedTrackIds?: string[];
  projectName?: string;
  currentProject?: Project;
}

const GM_PROGRAM_INSTRUMENT = (program: number | null, isDrum: boolean): string => {
  if (isDrum) return "drums";
  if (program === null) return "piano";
  if (program >= 0 && program <= 3) return "piano";
  if (program >= 4 && program <= 7) return "epiano";
  if (program >= 24 && program <= 31) return "guitar";
  if (program >= 32 && program <= 39) return "bass";
  if (program >= 40 && program <= 55) return "pad";
  if (program >= 80 && program <= 87) return "synth";
  if (program >= 88 && program <= 95) return "pad";
  return "piano";
};

function readU16BE(bytes: Uint8Array, pos: number): number {
  if (pos + 2 > bytes.length) throw new MidiImportError("Unexpected end of MIDI file while reading 16-bit integer.");
  return (bytes[pos] << 8) | bytes[pos + 1];
}

function readU32BE(bytes: Uint8Array, pos: number): number {
  if (pos + 4 > bytes.length) throw new MidiImportError("Unexpected end of MIDI file while reading 32-bit integer.");
  return ((bytes[pos] << 24) >>> 0) + (bytes[pos + 1] << 16) + (bytes[pos + 2] << 8) + bytes[pos + 3];
}

function readAscii(bytes: Uint8Array, pos: number, len: number): string {
  if (pos + len > bytes.length) throw new MidiImportError("Unexpected end of MIDI file while reading chunk header.");
  let out = "";
  for (let i = 0; i < len; i++) out += String.fromCharCode(bytes[pos + i]);
  return out;
}

function readVlq(bytes: Uint8Array, pos: number, end: number): { value: number; next: number } {
  let value = 0;
  for (let i = 0; i < 4; i++) {
    if (pos >= end) throw new MidiImportError("Truncated variable-length quantity (VLQ) in MIDI track.");
    const b = bytes[pos++];
    value = (value << 7) | (b & 0x7f);
    if ((b & 0x80) === 0) return { value, next: pos };
  }
  throw new MidiImportError("Malformed variable-length quantity (exceeds 4 bytes) in MIDI track.");
}

function scaleTick(sourceTick: number, sourcePpq: number): number {
  if (sourcePpq === PPQ) return Math.round(sourceTick);
  return Math.round((sourceTick * PPQ) / sourcePpq);
}

/**
 * Parse a Standard MIDI File (SMF Type 0 or Type 1 with PPQ timing) into a safe,
 * validated preview structure ready for either new-project import or current-project alignment.
 */
export function parseMidiFile(bytes: Uint8Array): ParsedMidiFile {
  if (!(bytes instanceof Uint8Array) || bytes.length < 14) {
    throw new MidiImportError("File is too small to be a valid Standard MIDI File.");
  }
  if (bytes.length > MIDI_IMPORT_LIMITS.maxBytes) {
    throw new MidiImportError(`MIDI file exceeds the ${Math.round(MIDI_IMPORT_LIMITS.maxBytes / (1024 * 1024))} MB safety limit.`);
  }

  const magic = readAscii(bytes, 0, 4);
  if (magic !== "MThd") {
    throw new MidiImportError("Invalid MIDI header (expected MThd).");
  }
  const headerLen = readU32BE(bytes, 4);
  if (headerLen < 6 || 8 + headerLen > bytes.length) {
    throw new MidiImportError("Corrupt or truncated MIDI MThd header chunk.");
  }

  const format = readU16BE(bytes, 8);
  if (format !== 0 && format !== 1) {
    throw new MidiImportError(`Unsupported MIDI format type ${format}. Only SMF Type 0 and Type 1 are supported.`);
  }
  const declaredTracks = readU16BE(bytes, 10);
  if (declaredTracks < 1 || declaredTracks > MIDI_IMPORT_LIMITS.maxTracks) {
    throw new MidiImportError(`MIDI track count (${declaredTracks}) is outside the supported range (1..${MIDI_IMPORT_LIMITS.maxTracks}).`);
  }
  const division = readU16BE(bytes, 12);
  if ((division & 0x8000) !== 0) {
    throw new MidiImportError("SMPTE timecode MIDI files are not supported. Export using PPQ (ticks per quarter note).");
  }
  const sourcePpq = division & 0x7fff;
  if (sourcePpq <= 0) {
    throw new MidiImportError("MIDI header specifies an invalid PPQ timing division of 0.");
  }

  const warnings: string[] = [];
  const rawTempos: Array<{ tick: number; bpm: number }> = [];
  const rawMeters: Array<{ tick: number; numerator: number; denominator: number }> = [];
  const importedTracks: ImportedMidiTrack[] = [];

  let pos = 8 + headerLen;
  let totalEvents = 0;
  let trackIndex = 0;
  let maxEndTick = 0;
  const decoder = new TextDecoder("utf-8", { fatal: false });

  while (pos < bytes.length && trackIndex < declaredTracks) {
    if (pos + 8 > bytes.length) {
      throw new MidiImportError(`Truncated chunk header before track ${trackIndex + 1}.`);
    }
    const chunkId = readAscii(bytes, pos, 4);
    const chunkLen = readU32BE(bytes, pos + 4);
    const chunkStart = pos + 8;
    const chunkEnd = chunkStart + chunkLen;
    if (chunkEnd > bytes.length) {
      throw new MidiImportError(`Truncated ${chunkId} chunk (expected ${chunkLen} bytes, only ${bytes.length - chunkStart} available).`);
    }
    pos = chunkEnd;

    if (chunkId !== "MTrk") {
      // Skip non-standard/unknown chunks safely
      continue;
    }

    let cursor = chunkStart;
    let absSourceTick = 0;
    let runningStatus = 0;
    let trackName = "";

    // Track per-channel state so Type 0 and multi-channel Type 1 tracks separate cleanly.
    interface OpenNote {
      startTick: number;
      velocity: number;
      sustained: boolean;
    }
    interface ChannelState {
      channel: number;
      program: number | null;
      sustainDown: boolean;
      open: Map<number, OpenNote>;
      notes: Array<{ tick: number; endTick: number; pitch: number; velocity: number }>;
    }
    const channels = new Map<number, ChannelState>();
    const getCh = (ch: number): ChannelState => {
      let s = channels.get(ch);
      if (!s) {
        s = { channel: ch, program: null, sustainDown: false, open: new Map(), notes: [] };
        channels.set(ch, s);
      }
      return s;
    };

    const closeNote = (chState: ChannelState, pitch: number, endTick: number) => {
      const o = chState.open.get(pitch);
      if (!o) return;
      const finalEnd = Math.max(o.startTick + 1, endTick);
      chState.notes.push({
        tick: o.startTick,
        endTick: finalEnd,
        pitch,
        velocity: o.velocity,
      });
      chState.open.delete(pitch);
    };

    while (cursor < chunkEnd) {
      const delta = readVlq(bytes, cursor, chunkEnd);
      cursor = delta.next;
      absSourceTick += delta.value;
      totalEvents++;
      if (totalEvents > MIDI_IMPORT_LIMITS.maxTotalEvents) {
        throw new MidiImportError(`MIDI file exceeds the ${MIDI_IMPORT_LIMITS.maxTotalEvents.toLocaleString()} event safety limit.`);
      }
      if (cursor >= chunkEnd) {
        throw new MidiImportError(`Truncated event payload in track ${trackIndex + 1}.`);
      }

      let status = bytes[cursor];
      if ((status & 0x80) !== 0) {
        cursor++;
        if (status < 0xf0) runningStatus = status;
      } else {
        if (runningStatus === 0) {
          throw new MidiImportError(`Missing status byte before data byte in track ${trackIndex + 1}.`);
        }
        status = runningStatus;
      }

      if (status === 0xff) {
        // Meta event
        if (cursor >= chunkEnd) throw new MidiImportError(`Truncated meta event in track ${trackIndex + 1}.`);
        const metaType = bytes[cursor++];
        const lenInfo = readVlq(bytes, cursor, chunkEnd);
        cursor = lenInfo.next;
        if (cursor + lenInfo.value > chunkEnd) {
          throw new MidiImportError(`Truncated meta event data in track ${trackIndex + 1}.`);
        }
        const metaData = bytes.subarray(cursor, cursor + lenInfo.value);
        cursor += lenInfo.value;

        const scaledTick = Math.max(0, Math.min(LIMITS.maxTick, scaleTick(absSourceTick, sourcePpq)));
        if (metaType === 0x2f) {
          // End of Track
          break;
        } else if (metaType === 0x03 && !trackName) {
          trackName = decoder.decode(metaData).replace(/\0/g, "").trim().slice(0, 64);
        } else if (metaType === 0x51 && metaData.length === 3) {
          const usPerQuarter = (metaData[0] << 16) | (metaData[1] << 8) | metaData[2];
          if (usPerQuarter > 0) {
            const rawBpm = 60_000_000 / usPerQuarter;
            const clampedBpm = Math.max(LIMITS.bpm[0], Math.min(LIMITS.bpm[1], Math.round(rawBpm * 100) / 100));
            rawTempos.push({ tick: scaledTick, bpm: clampedBpm });
          }
        } else if (metaType === 0x58 && metaData.length >= 2) {
          const num = Math.max(LIMITS.numerator[0], Math.min(LIMITS.numerator[1], metaData[0]));
          const denom = 1 << metaData[1];
          if ((LIMITS.denominators as readonly number[]).includes(denom)) {
            rawMeters.push({ tick: scaledTick, numerator: num, denominator: denom });
          }
        }
        continue;
      }

      if (status === 0xf0 || status === 0xf7) {
        // SysEx event: skip safely
        const lenInfo = readVlq(bytes, cursor, chunkEnd);
        cursor = lenInfo.next;
        if (cursor + lenInfo.value > chunkEnd) {
          throw new MidiImportError(`Truncated SysEx event in track ${trackIndex + 1}.`);
        }
        cursor += lenInfo.value;
        continue;
      }

      const hi = status & 0xf0;
      const ch = status & 0x0f;
      const dataLen = hi === 0xc0 || hi === 0xd0 ? 1 : 2;
      if (cursor + dataLen > chunkEnd) {
        throw new MidiImportError(`Truncated channel message in track ${trackIndex + 1}.`);
      }
      const d1 = bytes[cursor++];
      const d2 = dataLen === 2 ? bytes[cursor++] : 0;
      const scaledTick = Math.max(0, Math.min(LIMITS.maxTick - 1, scaleTick(absSourceTick, sourcePpq)));

      if (hi === 0x90 && d2 > 0) {
        const chState = getCh(ch);
        const pitch = d1 & 0x7f;
        const velocity = Math.max(1, Math.min(127, d2 & 0x7f));
        // Trim any already-open note on the same pitch cleanly before retriggering
        if (chState.open.has(pitch)) {
          closeNote(chState, pitch, scaledTick);
        }
        chState.open.set(pitch, { startTick: scaledTick, velocity, sustained: false });
      } else if (hi === 0x80 || (hi === 0x90 && d2 === 0)) {
        const chState = getCh(ch);
        const pitch = d1 & 0x7f;
        const o = chState.open.get(pitch);
        if (o) {
          if (chState.sustainDown) {
            o.sustained = true;
          } else {
            closeNote(chState, pitch, scaledTick);
          }
        }
      } else if (hi === 0xb0 && (d1 & 0x7f) === 64) {
        // Sustain pedal CC64
        const chState = getCh(ch);
        const down = (d2 & 0x7f) >= 64;
        chState.sustainDown = down;
        if (!down) {
          for (const [pitch, o] of [...chState.open.entries()]) {
            if (o.sustained) {
              closeNote(chState, pitch, scaledTick);
            }
          }
        }
      } else if (hi === 0xc0) {
        const chState = getCh(ch);
        chState.program = d1 & 0x7f;
      }
    }

    // Close any dangling/sustained open notes cleanly at the track end tick
    const trackEndScaled = Math.max(1, Math.min(LIMITS.maxTick, scaleTick(absSourceTick, sourcePpq)));
    for (const chState of channels.values()) {
      if (chState.open.size > 0) {
        warnings.push(`Closed ${chState.open.size} sustained/unterminated note(s) at end of track ${trackIndex + 1} (ch ${chState.channel + 1}).`);
        for (const pitch of [...chState.open.keys()]) {
          closeNote(chState, pitch, trackEndScaled);
        }
      }
      if (!chState.notes.length) continue;

      // Sort, deduplicate exact same-pitch same-tick, trim overlaps, and enforce note cap
      chState.notes.sort((a, b) => a.tick - b.tick || a.pitch - b.pitch);
      const lastByPitch = new Map<number, { tick: number; endTick: number; pitch: number; velocity: number }>();
      const cleanNotes: Note[] = [];
      for (const n of chState.notes) {
        if (cleanNotes.length >= MIDI_IMPORT_LIMITS.maxNotesPerTrack) {
          warnings.push(`Truncated track ${trackIndex + 1} (ch ${chState.channel + 1}) at ${MIDI_IMPORT_LIMITS.maxNotesPerTrack} notes.`);
          break;
        }
        const prev = lastByPitch.get(n.pitch);
        if (prev) {
          if (prev.tick === n.tick) {
            prev.endTick = Math.max(prev.endTick, n.endTick);
            prev.velocity = Math.max(prev.velocity, n.velocity);
            continue;
          }
          if (prev.endTick > n.tick) {
            prev.endTick = Math.max(prev.tick + 1, n.tick);
          }
        }
        const entry = { tick: n.tick, endTick: Math.max(n.tick + 1, n.endTick), pitch: n.pitch, velocity: n.velocity };
        lastByPitch.set(n.pitch, entry);
        cleanNotes.push({
          tick: entry.tick,
          durationTicks: Math.max(1, entry.endTick - entry.tick),
          pitch: entry.pitch,
          velocity: entry.velocity,
        });
      }
      // Re-sync durations after any overlap trims on `prev`
      // (since cleanNotes holds separate objects, sync from lastByPitch or rebuild cleanly)
      const finalClean: Note[] = [];
      const ordered = [...chState.notes].sort((a, b) => a.tick - b.tick || a.pitch - b.pitch);
      const activeByPitch = new Map<number, Note>();
      for (const raw of ordered) {
        if (finalClean.length >= MIDI_IMPORT_LIMITS.maxNotesPerTrack) break;
        const prev = activeByPitch.get(raw.pitch);
        const dur = Math.max(1, raw.endTick - raw.tick);
        if (prev) {
          if (prev.tick === raw.tick) {
            prev.durationTicks = Math.max(prev.durationTicks, dur);
            prev.velocity = Math.max(prev.velocity, raw.velocity);
            continue;
          }
          if (prev.tick + prev.durationTicks > raw.tick) {
            prev.durationTicks = Math.max(1, raw.tick - prev.tick);
          }
        }
        const note: Note = {
          tick: raw.tick,
          durationTicks: dur,
          pitch: raw.pitch,
          velocity: raw.velocity,
        };
        activeByPitch.set(raw.pitch, note);
        finalClean.push(note);
      }

      const isDrum = chState.channel === 9;
      const startTick = finalClean[0].tick;
      const endTick = Math.max(...finalClean.map((n) => n.tick + n.durationTicks));
      if (endTick > maxEndTick) maxEndTick = endTick;
      const baseName = trackName || (isDrum ? "Drums" : `MIDI Track ${trackIndex + 1}`);
      const label = channels.size > 1 ? `${baseName} (Ch ${chState.channel + 1})` : baseName;

      importedTracks.push({
        id: `m-${trackIndex}-c-${chState.channel}`,
        sourceTrackIndex: trackIndex,
        channel: chState.channel,
        name: label,
        isDrum,
        program: chState.program,
        noteCount: finalClean.length,
        startTick,
        endTick,
        notes: finalClean,
      });
    }

    trackIndex++;
  }

  if (trackIndex < declaredTracks) {
    throw new MidiImportError(`MIDI file ended early (found ${trackIndex} of ${declaredTracks} declared tracks).`);
  }

  // Deduplicate & sort tempo map (must start at tick 0)
  const tempoByTick = new Map<number, number>();
  for (const tc of rawTempos) tempoByTick.set(tc.tick, tc.bpm);
  if (!tempoByTick.has(0)) tempoByTick.set(0, 120);
  const tempoMap: TempoChange[] = [...tempoByTick.entries()]
    .sort((a, b) => a[0] - b[0])
    .slice(0, LIMITS.tempoChanges)
    .map(([tick, bpm]) => ({ tick, bpm }));

  // Deduplicate & validate bar-aligned time signatures (must start at tick 0)
  const meterByTick = new Map<number, { numerator: number; denominator: number }>();
  for (const ms of rawMeters) meterByTick.set(ms.tick, { numerator: ms.numerator, denominator: ms.denominator });
  if (!meterByTick.has(0)) meterByTick.set(0, { numerator: 4, denominator: 4 });
  const sortedMeters = [...meterByTick.entries()].sort((a, b) => a[0] - b[0]);
  const timeSignatures: TimeSignature[] = [];
  for (const [tick, m] of sortedMeters) {
    if (timeSignatures.length === 0) {
      timeSignatures.push({ tick: 0, numerator: m.numerator, denominator: m.denominator });
      continue;
    }
    const prev = timeSignatures[timeSignatures.length - 1];
    const barTicks = (PPQ * 4 * prev.numerator) / prev.denominator;
    if (barTicks > 0 && (tick - prev.tick) % barTicks === 0) {
      timeSignatures.push({ tick, numerator: m.numerator, denominator: m.denominator });
    } else {
      warnings.push(`Skipped non-bar-aligned time signature ${m.numerator}/${m.denominator} at tick ${tick}.`);
    }
  }

  return {
    format: format as 0 | 1,
    sourcePpq,
    trackCount: declaredTracks,
    tempoMap,
    timeSignatures,
    tracks: importedTracks,
    warnings,
    totalTicks: Math.max(PPQ * 4, maxEndTick),
  };
}

const IMPORT_COLORS = ["#4c7ec8", "#3e8f7b", "#c97a3a", "#8a68c7", "#3d95a6", "#b85c6b"];

/**
 * Convert a parsed MIDI file into a validated Project (either brand new with the MIDI file's
 * tempo/meter map, or merged into the current project aligned to the current tempo map).
 */
export function importMidiToProject(parsed: ParsedMidiFile, options: MidiImportOptions): Project {
  const chosenSet = options.selectedTrackIds ? new Set(options.selectedTrackIds) : null;
  const selected = parsed.tracks.filter((t) => !chosenSet || chosenSet.has(t.id));
  if (!selected.length) {
    throw new MidiImportError("Select at least one MIDI track with notes to import.");
  }

  const base: Project =
    options.mode === "align-current" && options.currentProject
      ? structuredClone(options.currentProject)
      : {
          ...newProject(
            "midi-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6),
            (options.projectName || "Imported MIDI").trim().slice(0, 80) || "Imported MIDI",
          ),
          tempoMap: parsed.tempoMap.map((t) => ({ ...t })),
          timeSignatures: parsed.timeSignatures.map((m) => ({ ...m })),
        };

  const existingTrackIds = new Set(base.tracks.map((t) => t.id));
  const existingClipIds = new Set(base.tracks.flatMap((t) => t.clips.map((c) => c.id)));
  const uniqueId = (prefix: string, used: Set<string>): string => {
    let idx = 1;
    let id = `${prefix}-${idx}`;
    while (used.has(id)) {
      idx++;
      id = `${prefix}-${idx}`;
    }
    used.add(id);
    return id;
  };

  for (let i = 0; i < selected.length; i++) {
    if (base.tracks.length >= LIMITS.tracks) break;
    const src = selected[i];
    const trackId = uniqueId("midi-tr", existingTrackIds);
    const clipId = uniqueId("midi-cl", existingClipIds);
    // Keep clip starting at tick 0 so pickup notes / opening rests preserve exact song position.
    const clipLength = Math.max(PPQ * 4, Math.ceil(src.endTick / PPQ) * PPQ);
    const clip: MidiClip = {
      kind: "midi",
      id: clipId,
      name: src.name.slice(0, 80),
      startTick: 0,
      lengthTicks: Math.min(LIMITS.maxTick, clipLength),
      notes: src.notes.map((n) => ({
        tick: n.tick,
        durationTicks: Math.min(n.durationTicks, Math.max(1, clipLength - n.tick)),
        pitch: n.pitch,
        velocity: n.velocity,
      })),
    };
    const track: Track = {
      id: trackId,
      name: src.name.slice(0, 64),
      kind: src.isDrum ? "drum" : "midi",
      instrument: GM_PROGRAM_INSTRUMENT(src.program, src.isDrum),
      color: IMPORT_COLORS[(base.tracks.length + i) % IMPORT_COLORS.length],
      gainDb: 0,
      pan: 0,
      mute: false,
      solo: false,
      clips: [clip],
    };
    base.tracks.push(track);
  }

  return parseProject(base);
}
