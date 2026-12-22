// Pure immutable state and Studio bridge for the Hooktheory-style Melody Builder.
import {
  LIMITS,
  PPQ,
  type ChordClip,
  type Clip,
  type MidiClip,
  type Note as NoteEvent,
  type Project,
  type Track,
} from "../../storage/project.ts";
import { diatonicSymbols, makeId } from "../editing.ts";

export type MelodyMode =
  | "major"
  | "minor"
  | "dorian"
  | "mixolydian"
  | "harmonic-minor"
  | "lydian"
  | "phrygian";

export interface MelodyNote {
  readonly id: string;
  readonly startStep: number; // 0-indexed eighth-note (or 16th-note) grid step
  readonly durationSteps: number; // >= 1
  readonly pitch: number; // MIDI 36..96
  readonly velocity: number; // 1..127
}

export interface StudioChordBlock {
  readonly id: string;
  readonly symbol: string;
  readonly startStep: number;
  readonly durationSteps: number;
  readonly startTick: number;
  readonly durationTicks: number;
  readonly isFractional?: boolean;
}

export interface StudioChordSectionOption {
  readonly trackId: string;
  readonly trackName: string;
  readonly clipId: string;
  readonly section: string;
  readonly startTick: number;
  readonly lengthTicks: number;
  readonly barStart: number;
  readonly barCount: number;
  readonly chordCount: number;
  readonly label: string;
}

export interface MelodyBuilderState {
  readonly key: string;
  readonly mode: MelodyMode;
  readonly showChromatic: boolean;
  readonly octaveBase: number; // e.g. 4 (shows ~2 octaves around C4..C6 or A3..A5)
  readonly stepTicks: number; // default 240 (eighth notes at PPQ=480)
  readonly totalSteps: number; // derived from the active Studio section, including rests
  readonly instrument: string; // any ID from INSTRUMENT_CATALOG, default "piano"
  readonly visualizer: "piano" | "guitar";
  readonly visualizerShow: "melody" | "chords" | "both";
  readonly modulationTransform: "transpose" | "pivot";
  readonly loop: boolean;
  readonly selectedNoteId: string | null;
  readonly selectedStep: number; // active playhead / inspect step
  readonly notes: readonly MelodyNote[];
  readonly undoStack: readonly (readonly MelodyNote[])[];
  readonly redoStack: readonly (readonly MelodyNote[])[];
  readonly sectionTrackId?: string | null;
  readonly sectionClipId?: string | null;
  readonly compareClipId?: string | null;
  readonly activeHarmonySlot?: "A" | "B";
  readonly draftLocked?: boolean;
  readonly pendingModulationId?: string | null;
  readonly inspectedPitch?: number | null;
  readonly inspectorDismissed?: boolean;
}

export const DEFAULT_STEP_TICKS = 240;
export const MIN_MELODY_PITCH = 36;
export const MAX_MELODY_PITCH = 96;
export const DEFAULT_VELOCITY = 96;
export const MIN_TOTAL_STEPS = 16;
export const DEFAULT_TOTAL_STEPS = 32;
export const MAX_UNDO_HISTORY = 100;

const FALLBACK_SOURCE_LABEL = "Default progression (add chords in Studio to sync)";

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function sanitizeStepTicks(stepTicks: number): number {
  return Number.isInteger(stepTicks) && stepTicks > 0 ? stepTicks : DEFAULT_STEP_TICKS;
}

function sortMelodyNotes(notes: readonly MelodyNote[]): MelodyNote[] {
  return [...notes].sort(
    (a, b) => a.startStep - b.startStep || a.pitch - b.pitch || a.id.localeCompare(b.id),
  );
}

function isPopulatedChordClip(clip: Clip): clip is ChordClip {
  return clip.kind === "chord" && clip.chords.length > 0;
}

function resolveSamePitchOverlaps(
  notes: readonly MelodyNote[],
  target: MelodyNote,
): MelodyNote[] {
  const targetStart = target.startStep;
  const targetEnd = target.startStep + target.durationSteps;
  const result: MelodyNote[] = [];

  for (const n of notes) {
    if (n.id === target.id) continue;
    if (n.pitch !== target.pitch) {
      result.push(n);
      continue;
    }

    const nStart = n.startStep;
    const nEnd = n.startStep + n.durationSteps;

    if (nEnd <= targetStart || nStart >= targetEnd) {
      result.push(n);
      continue;
    }

    // Preceding note overlaps target: trim its tail cleanly to targetStart.
    if (nStart < targetStart) {
      result.push({ ...n, durationSteps: targetStart - nStart });
    }

    // Trailing portion extends past targetEnd: keep the non-overlapping tail.
    if (nEnd > targetEnd) {
      result.push({
        ...n,
        id: nStart < targetStart ? makeId() : n.id,
        startStep: targetEnd,
        durationSteps: nEnd - targetEnd,
      });
    }
  }

  result.push(target);
  return sortMelodyNotes(result);
}

function commitNotes(
  state: MelodyBuilderState,
  nextNotes: readonly MelodyNote[],
  overrides?: Partial<Pick<MelodyBuilderState, "selectedNoteId" | "selectedStep">>,
): MelodyBuilderState {
  const nextUndoStack = [...state.undoStack, state.notes].slice(-MAX_UNDO_HISTORY);
  return {
    ...state,
    notes: sortMelodyNotes(nextNotes),
    undoStack: nextUndoStack,
    redoStack: [],
    ...(overrides ?? {}),
  };
}

export interface MelodyChordSource {
  blocks: StudioChordBlock[];
  totalSteps: number;
  sourceLabel: string;
  clipStartTick: number;
  clipId?: string;
  trackId?: string;
}

function buildFallbackChordBlocks(
  project: Pick<Project, "key" | "mode">,
  stepTicks: number,
): MelodyChordSource {
  let symbols: string[];
  try {
    const diatonic = diatonicSymbols({ key: project.key, mode: project.mode }, false);
    // I - V - vi - IV (or i - v - VI - iv in minor)
    symbols = [diatonic[0], diatonic[4], diatonic[5], diatonic[3]];
  } catch {
    symbols = ["C", "G", "Am", "F"];
  }

  const barSteps = Math.max(1, Math.round((PPQ * 4) / stepTicks));
  const blocks: StudioChordBlock[] = symbols.map((symbol, index) => {
    const startStep = index * barSteps;
    return {
      id: `fallback-chord-${index}`,
      symbol,
      startStep,
      durationSteps: barSteps,
      startTick: startStep * stepTicks,
      durationTicks: barSteps * stepTicks,
    };
  });

  const totalSteps = Math.max(MIN_TOTAL_STEPS, barSteps * symbols.length);
  return {
    blocks,
    totalSteps,
    sourceLabel: FALLBACK_SOURCE_LABEL,
    clipStartTick: 0,
  };
}

function findActiveChordClip(
  project: Project,
  preferredTrackId?: string,
  preferredClipId?: string,
): { track: Track; clip: ChordClip } | null {
  const chordTracks = project.tracks.filter((t) => t.kind === "chord");
  if (chordTracks.length === 0) return null;

  if (preferredTrackId) {
    const preferredTrack = chordTracks.find((t) => t.id === preferredTrackId);
    if (preferredTrack) {
      if (preferredClipId) {
        const preferredClip = preferredTrack.clips.find(
          (c): c is ChordClip => c.id === preferredClipId && isPopulatedChordClip(c),
        );
        if (preferredClip) return { track: preferredTrack, clip: preferredClip };
      }
      const firstOnTrack = [...preferredTrack.clips]
        .filter(isPopulatedChordClip)
        .sort((a, b) => a.startTick - b.startTick)[0];
      if (firstOnTrack) return { track: preferredTrack, clip: firstOnTrack };
    }
  }

  if (preferredClipId) {
    for (const track of chordTracks) {
      const match = track.clips.find(
        (c): c is ChordClip => c.id === preferredClipId && isPopulatedChordClip(c),
      );
      if (match) return { track, clip: match };
    }
  }

  for (const track of chordTracks) {
    const firstClip = [...track.clips]
      .filter(isPopulatedChordClip)
      .sort((a, b) => a.startTick - b.startTick)[0];
    if (firstClip) return { track, clip: firstClip };
  }

  return null;
}

export function listChordSectionsFromProject(project: Project): StudioChordSectionOption[] {
  const out: StudioChordSectionOption[] = [];
  const barTicks = PPQ * 4;
  for (const track of project.tracks) {
    if (track.kind !== "chord") continue;
    const sorted = [...track.clips]
      .filter(isPopulatedChordClip)
      .sort((a, b) => a.startTick - b.startTick);
    for (const clip of sorted) {
      const barStart = Math.floor(clip.startTick / barTicks) + 1;
      const barCount = Math.max(1, Math.round(clip.lengthTicks / barTicks));
      const sec = clip.section?.trim() || `Bars ${barStart}–${barStart + barCount - 1}`;
      out.push({
        trackId: track.id,
        trackName: track.name,
        clipId: clip.id,
        section: sec,
        startTick: clip.startTick,
        lengthTicks: clip.lengthTicks,
        barStart,
        barCount,
        chordCount: clip.chords.length,
        label: `${sec} · ${track.name} (Bar ${barStart}, ${clip.chords.length} ch)`,
      });
    }
  }
  return out;
}

export function extractChordBlocksFromProject(
  project: Project,
  preferredTrackId?: string,
  preferredClipId?: string,
  stepTicks = DEFAULT_STEP_TICKS,
): MelodyChordSource {
  const safeStepTicks = sanitizeStepTicks(stepTicks);
  const active = findActiveChordClip(project, preferredTrackId, preferredClipId);
  if (!active) {
    return buildFallbackChordBlocks(project, safeStepTicks);
  }

  const { track, clip } = active;
  const sortedChords = [...clip.chords].sort((a, b) => a.tick - b.tick);
  // Keep the original clip origin, including any rests before the first chord.

  const blocks: StudioChordBlock[] = sortedChords.map((ch, index) => {
    const startStep = Math.round(ch.tick / safeStepTicks);
    const endStep = Math.round((ch.tick + ch.durationTicks) / safeStepTicks);
    const durationSteps = Math.max(1, endStep - startStep);
    return {
      id: `${clip.id}-chord-${index}`,
      symbol: ch.symbol,
      startStep,
      durationSteps,
      startTick: ch.tick,
      durationTicks: ch.durationTicks,
      isFractional: ch.tick % safeStepTicks !== 0 || ch.durationTicks % safeStepTicks !== 0,
    };
  });

  const maxChordEndStep = blocks.reduce(
    (max, block) => Math.max(max, block.startStep + block.durationSteps),
    0,
  );
  const clipSpanSteps = Math.ceil(clip.lengthTicks / safeStepTicks);
  const totalSteps = Math.max(1, maxChordEndStep, clipSpanSteps);

  const sourceLabel = clip.section
    ? `${track.name} · ${clip.section}`
    : `${track.name} (${blocks.length} chord${blocks.length === 1 ? "" : "s"})`;

  return { blocks, totalSteps, sourceLabel, clipStartTick: clip.startTick, clipId: clip.id, trackId: track.id };
}

export function createInitialMelodyState(project: Project): MelodyBuilderState {
  const saved = project.melodyDraft;
  const stepTicks = sanitizeStepTicks(saved?.stepTicks ?? DEFAULT_STEP_TICKS);
  const extracted = extractChordBlocksFromProject(
    project,
    saved?.trackId,
    saved?.clipId,
    stepTicks,
  );
  return {
    key: saved?.key ?? project.key,
    mode: (saved?.mode as MelodyMode | undefined) ?? project.mode,
    showChromatic: false,
    octaveBase: 4,
    stepTicks,
    totalSteps: extracted.totalSteps || DEFAULT_TOTAL_STEPS,
    instrument: saved?.instrument ?? "piano",
    visualizer: "piano",
    visualizerShow: "both",
    modulationTransform: "transpose",
    loop: true,
    selectedNoteId: null,
    selectedStep: 0,
    notes: saved ? midiClipToMelodyNotes({
      kind: "midi", id: "draft", startTick: 0, lengthTicks: LIMITS.maxTick, notes: saved.notes,
    }, stepTicks) : [],
    undoStack: [],
    redoStack: [],
    sectionTrackId: saved?.trackId ?? null,
    sectionClipId: saved?.clipId ?? null,
    compareClipId: saved?.compareClipId ?? null,
    activeHarmonySlot: saved?.activeHarmonySlot ?? "A",
    draftLocked: saved?.locked ?? false,
    pendingModulationId: null,
  };
}

export function toggleMelodyNoteAt(
  state: MelodyBuilderState,
  pitch: number,
  startStep: number,
  defaultDuration = 2,
): MelodyBuilderState {
  if (!Number.isFinite(pitch) || !Number.isFinite(startStep)) return state;
  const clampedPitch = clamp(Math.round(pitch), MIN_MELODY_PITCH, MAX_MELODY_PITCH);
  const step = Math.round(startStep);
  if (step < 0 || step >= state.totalSteps) return state;

  const existing = state.notes.find(
    (n) =>
      n.pitch === clampedPitch &&
      step >= n.startStep &&
      step < n.startStep + n.durationSteps,
  );

  if (existing) {
    const remaining = state.notes.filter((n) => n.id !== existing.id);
    return commitNotes(state, remaining, {
      selectedNoteId: state.selectedNoteId === existing.id ? null : state.selectedNoteId,
      selectedStep: step,
    });
  }

  // Cap duration so the newly placed note fits before the grid end and before the next note on the same pitch.
  let maxDuration = Math.max(1, state.totalSteps - step);
  for (const n of state.notes) {
    if (n.pitch === clampedPitch && n.startStep > step) {
      maxDuration = Math.min(maxDuration, n.startStep - step);
    }
  }

  const requestedDuration = Number.isFinite(defaultDuration) ? Math.round(defaultDuration) : 2;
  const durationSteps = clamp(requestedDuration, 1, Math.max(1, maxDuration));

  const newNote: MelodyNote = {
    id: makeId(),
    startStep: step,
    durationSteps,
    pitch: clampedPitch,
    velocity: DEFAULT_VELOCITY,
  };

  const nextNotes = resolveSamePitchOverlaps(state.notes, newNote);
  return commitNotes(state, nextNotes, {
    selectedNoteId: newNote.id,
    selectedStep: step,
  });
}

export function resizeMelodyNote(
  state: MelodyBuilderState,
  noteId: string,
  deltaSteps: number,
): MelodyBuilderState {
  if (!Number.isFinite(deltaSteps) || deltaSteps === 0) return state;
  const note = state.notes.find((n) => n.id === noteId);
  if (!note) return state;

  const maxDuration = Math.max(1, state.totalSteps - note.startStep);
  const nextDuration = clamp(Math.round(note.durationSteps + deltaSteps), 1, maxDuration);
  if (nextDuration === note.durationSteps) return state;

  const updated: MelodyNote = { ...note, durationSteps: nextDuration };
  const nextNotes = resolveSamePitchOverlaps(state.notes, updated);
  return commitNotes(state, nextNotes, {
    selectedNoteId: note.id,
    selectedStep: note.startStep,
  });
}

export function shiftMelodyNotePitch(
  state: MelodyBuilderState,
  noteId: string,
  deltaSemitones: number,
): MelodyBuilderState {
  if (!Number.isFinite(deltaSemitones) || deltaSemitones === 0) return state;
  const note = state.notes.find((n) => n.id === noteId);
  if (!note) return state;

  const nextPitch = clamp(
    Math.round(note.pitch + deltaSemitones),
    MIN_MELODY_PITCH,
    MAX_MELODY_PITCH,
  );
  if (nextPitch === note.pitch) return state;

  const updated: MelodyNote = { ...note, pitch: nextPitch };
  const nextNotes = resolveSamePitchOverlaps(state.notes, updated);
  return commitNotes(state, nextNotes, {
    selectedNoteId: note.id,
    selectedStep: note.startStep,
  });
}

export function moveMelodyNoteStep(
  state: MelodyBuilderState,
  noteId: string,
  deltaSteps: number,
): MelodyBuilderState {
  if (!Number.isFinite(deltaSteps) || deltaSteps === 0) return state;
  const note = state.notes.find((n) => n.id === noteId);
  if (!note) return state;

  const maxStart = Math.max(0, state.totalSteps - note.durationSteps);
  const nextStart = clamp(Math.round(note.startStep + deltaSteps), 0, maxStart);
  if (nextStart === note.startStep) return state;

  const updated: MelodyNote = { ...note, startStep: nextStart };
  const nextNotes = resolveSamePitchOverlaps(state.notes, updated);
  return commitNotes(state, nextNotes, {
    selectedNoteId: note.id,
    selectedStep: nextStart,
  });
}

export function deleteMelodyNote(
  state: MelodyBuilderState,
  noteId: string,
): MelodyBuilderState {
  if (!state.notes.some((n) => n.id === noteId)) return state;
  const remaining = state.notes.filter((n) => n.id !== noteId);
  return commitNotes(state, remaining, {
    selectedNoteId: state.selectedNoteId === noteId ? null : state.selectedNoteId,
  });
}

export function clearMelodyNotes(state: MelodyBuilderState): MelodyBuilderState {
  if (state.notes.length === 0) return state;
  return commitNotes(state, [], { selectedNoteId: null });
}

export function undoMelody(state: MelodyBuilderState): MelodyBuilderState {
  if (state.undoStack.length === 0) return state;
  const previous = state.undoStack[state.undoStack.length - 1];
  const nextUndoStack = state.undoStack.slice(0, -1);
  const nextRedoStack = [...state.redoStack, state.notes].slice(-MAX_UNDO_HISTORY);
  const nextSelectedNoteId =
    state.selectedNoteId && previous.some((n) => n.id === state.selectedNoteId)
      ? state.selectedNoteId
      : null;

  return {
    ...state,
    notes: previous,
    undoStack: nextUndoStack,
    redoStack: nextRedoStack,
    selectedNoteId: nextSelectedNoteId,
    selectedStep: previous.find((note) => note.id === nextSelectedNoteId)?.startStep ?? state.selectedStep,
  };
}

export function redoMelody(state: MelodyBuilderState): MelodyBuilderState {
  if (state.redoStack.length === 0) return state;
  const next = state.redoStack[state.redoStack.length - 1];
  const nextRedoStack = state.redoStack.slice(0, -1);
  const nextUndoStack = [...state.undoStack, state.notes].slice(-MAX_UNDO_HISTORY);
  const nextSelectedNoteId =
    state.selectedNoteId && next.some((n) => n.id === state.selectedNoteId)
      ? state.selectedNoteId
      : null;

  return {
    ...state,
    notes: next,
    undoStack: nextUndoStack,
    redoStack: nextRedoStack,
    selectedNoteId: nextSelectedNoteId,
    selectedStep: next.find((note) => note.id === nextSelectedNoteId)?.startStep ?? state.selectedStep,
  };
}

export function melodyNotesToMidiClip(
  notes: readonly MelodyNote[],
  stepTicks: number,
  totalSteps: number,
  name = "Melody",
): MidiClip {
  void name;
  const safeStepTicks = sanitizeStepTicks(stepTicks);
  const safeTotalSteps =
    Number.isFinite(totalSteps) && totalSteps > 0 ? Math.round(totalSteps) : DEFAULT_TOTAL_STEPS;

  const rawEvents: NoteEvent[] = [];
  for (const n of notes) {
    if (
      !Number.isFinite(n.startStep) ||
      !Number.isFinite(n.durationSteps) ||
      !Number.isFinite(n.pitch) ||
      !Number.isFinite(n.velocity)
    ) {
      continue;
    }
    const tick = clamp(Math.round(n.startStep) * safeStepTicks, 0, LIMITS.maxTick - 1);
    const maxDur = LIMITS.maxTick - tick;
    const durationTicks = clamp(Math.round(n.durationSteps) * safeStepTicks, 1, maxDur);
    const pitch = clamp(Math.round(n.pitch), 0, 127);
    const velocity = clamp(Math.round(n.velocity), 1, 127);
    rawEvents.push({ tick, durationTicks, pitch, velocity });
  }

  rawEvents.sort((a, b) => a.tick - b.tick || a.pitch - b.pitch);

  // Enforce strictly non-overlapping notes per pitch.
  const lastByPitch = new Map<number, NoteEvent>();
  const cleaned: NoteEvent[] = [];

  for (const ev of rawEvents) {
    const prev = lastByPitch.get(ev.pitch);
    if (prev) {
      if (prev.tick === ev.tick) {
        if (ev.durationTicks > prev.durationTicks) {
          prev.durationTicks = ev.durationTicks;
          prev.velocity = ev.velocity;
        }
        continue;
      }
      if (prev.tick + prev.durationTicks > ev.tick) {
        prev.durationTicks = ev.tick - prev.tick;
      }
    }
    const copy: NoteEvent = { ...ev };
    cleaned.push(copy);
    lastByPitch.set(copy.pitch, copy);
    if (cleaned.length >= LIMITS.notesPerClip) break;
  }

  const maxEndTick = cleaned.reduce(
    (max, ev) => Math.max(max, ev.tick + ev.durationTicks),
    0,
  );
  const lengthTicks = clamp(
    Math.max(safeStepTicks * safeTotalSteps, maxEndTick),
    1,
    LIMITS.maxTick,
  );

  return {
    kind: "midi",
    id: makeId(),
    startTick: 0,
    lengthTicks,
    notes: cleaned,
  };
}

export function midiClipToMelodyNotes(clip: MidiClip, stepTicks: number): MelodyNote[] {
  const safeStepTicks = sanitizeStepTicks(stepTicks);
  const quantized = [...clip.notes]
    .filter(
      (n) =>
        Number.isFinite(n.tick) &&
        Number.isFinite(n.durationTicks) &&
        Number.isFinite(n.pitch) &&
        Number.isFinite(n.velocity),
    )
    .sort((a, b) => a.tick - b.tick || a.pitch - b.pitch)
    .map((n): MelodyNote => ({
      id: makeId(),
      startStep: Math.max(0, Math.round(n.tick / safeStepTicks)),
      durationSteps: Math.max(1, Math.round(n.durationTicks / safeStepTicks)),
      pitch: clamp(Math.round(n.pitch), MIN_MELODY_PITCH, MAX_MELODY_PITCH),
      velocity: clamp(Math.round(n.velocity), 1, 127),
    }));

  // Ensure non-overlapping notes per pitch after step quantization.
  const lastByPitch = new Map<number, { note: MelodyNote; index: number }>();
  const result: MelodyNote[] = [];

  for (const note of quantized) {
    const prevEntry = lastByPitch.get(note.pitch);
    if (prevEntry) {
      const prev = prevEntry.note;
      if (prev.startStep === note.startStep) {
        if (note.durationSteps > prev.durationSteps) {
          const updated: MelodyNote = {
            ...prev,
            durationSteps: note.durationSteps,
            velocity: note.velocity,
          };
          result[prevEntry.index] = updated;
          lastByPitch.set(note.pitch, { note: updated, index: prevEntry.index });
        }
        continue;
      }
      if (prev.startStep + prev.durationSteps > note.startStep) {
        const trimmed: MelodyNote = {
          ...prev,
          durationSteps: Math.max(1, note.startStep - prev.startStep),
        };
        result[prevEntry.index] = trimmed;
        lastByPitch.set(note.pitch, { note: trimmed, index: prevEntry.index });
      }
    }
    const index = result.length;
    result.push(note);
    lastByPitch.set(note.pitch, { note, index });
  }

  return sortMelodyNotes(result);
}

export function getChordAtStep(
  blocks: readonly StudioChordBlock[],
  step: number,
): StudioChordBlock | null {
  if (!Number.isFinite(step) || blocks.length === 0) return null;
  return (
    blocks.find(
      (block) => step >= block.startStep && step < block.startStep + block.durationSteps,
    ) ?? null
  );
}

export function getChordAtTick(
  blocks: readonly StudioChordBlock[],
  tick: number,
): StudioChordBlock | null {
  if (!Number.isFinite(tick) || blocks.length === 0) return null;
  return (
    blocks.find(
      (block) => tick >= block.startTick && tick < block.startTick + block.durationTicks,
    ) ?? null
  );
}
