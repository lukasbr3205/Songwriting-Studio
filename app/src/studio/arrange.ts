import {
  LIMITS, PPQ,
  type AudioClip, type ChordClip, type ChordEvent, type Clip, type MidiClip,
  type Note, type Project, type SectionMarker, type Track, type TrackKind,
} from "../storage/project.ts";
import type { TempoMap } from "../audio/tempo.ts";
import { makeTrack } from "./editing.ts";

const genUid = () => crypto.randomUUID();

function createCompatLane(source: Track, trackCount: number, id: string, suffix: string): Track {
  if (source.kind === "audio") {
    return {
      id,
      name: `${source.name} ${suffix}`,
      kind: "audio",
      instrument: source.instrument || "audio",
      ...(source.color ? { color: source.color } : {}),
      gainDb: source.gainDb,
      pan: source.pan,
      mute: false,
      solo: false,
      clips: [],
    };
  }
  const lane = makeTrack(source.kind, trackCount, id);
  lane.name = `${source.name} ${suffix}`;
  lane.instrument = source.instrument;
  if (source.color) lane.color = source.color;
  return lane;
}

export type OverlapPolicy = "reject" | "new-lane";

export interface SplitOptions {
  /**
   * When true (legacy default), notes crossing the split cut are sliced into both halves.
   * When false, notes starting before the cut keep their tail up to the cut on the left
   * and do not create a duplicate onset on the right clip.
   */
  splitCrossingNotes?: boolean;
}

export interface ClipPlacementRef {
  trackId: string;
  clipId: string;
}

export interface MoveClipsOptions {
  /** Destination track ID override (used when moving single/same-track clips to a specific lane). */
  targetTrackId?: string;
  /** Overlap handling policy: default "reject" protects existing clips non-destructively. */
  overlapPolicy?: OverlapPolicy;
  /** Optional deterministic ID generator for newly created lanes (for testing). */
  newTrackId?: () => string;
}

export interface MoveClipsResult {
  moved: { clipId: string; fromTrackId: string; toTrackId: string; startTick: number }[];
  createdTrackIds: string[];
}

export interface DuplicateClipsOptions {
  /** Explicit tick offset from original positions; if omitted, places right after the selection span. */
  deltaTicks?: number;
  /** Overlap handling policy when duplicating. Default: "new-lane" if target collides, or "reject". */
  overlapPolicy?: OverlapPolicy;
  /** Optional deterministic ID generator. */
  makeId?: () => string;
}

export interface DuplicateClipsResult {
  created: { trackId: string; clipId: string; sourceClipId: string }[];
  createdTrackIds: string[];
}

/** Allowed clip kind for a track kind (matches validateProject). */
export function expectedClipKind(trackKind: TrackKind): Clip["kind"] {
  return trackKind === "drum" ? "midi" : trackKind;
}

/** Whether a clip from `sourceKind` can legally be placed on a `destKind` track. */
export function isTrackCompatible(sourceKind: TrackKind, destKind: TrackKind): boolean {
  return sourceKind === destKind;
}

/** Whether a clip's kind is valid on a track kind. */
export function isClipAllowedOnTrack(trackKind: TrackKind, clipKind: Clip["kind"]): boolean {
  return expectedClipKind(trackKind) === clipKind;
}

/** Find clips on `track` overlapping the half-open interval `[startTick, startTick + lengthTicks)`. */
export function findOverlaps(
  track: Pick<Track, "clips">,
  startTick: number,
  lengthTicks: number,
  excludeClipIds?: ReadonlySet<string>,
): Clip[] {
  const endTick = startTick + lengthTicks;
  return track.clips.filter((c) => {
    if (excludeClipIds?.has(c.id)) return false;
    return c.startTick < endTick && startTick < c.startTick + c.lengthTicks;
  });
}

// Intersect each event with a half-open slice [from, to).
function cropEvents<T extends { tick: number; durationTicks: number; frets?: number[] }>(
  events: T[],
  from: number,
  to: number,
  includeCrossingFromBefore: boolean,
): T[] {
  return events.flatMap((e) => {
    if (!includeCrossingFromBefore && e.tick < from) return [];
    const start = Math.max(from, e.tick);
    const end = Math.min(to, e.tick + e.durationTicks);
    if (end <= start) return [];
    const copy = { ...e, tick: start - from, durationTicks: end - start };
    if (e.frets) copy.frets = [...e.frets];
    return [copy];
  });
}

function cloneChord(e: ChordEvent, tickOffset = 0): ChordEvent {
  const copy: ChordEvent = { ...e, tick: e.tick + tickOffset };
  if (e.frets) copy.frets = [...e.frets];
  return copy;
}

function cloneClipWithId(c: Clip, id: string, startTick: number): Clip {
  switch (c.kind) {
    case "midi":
      return { ...c, id, startTick, notes: c.notes.map((n) => ({ ...n })) };
    case "chord":
      return { ...c, id, startTick, chords: c.chords.map((ch) => cloneChord(ch)) };
    case "audio":
      return { ...c, id, startTick };
  }
}

export function splitClip(
  c: Clip,
  at: number,
  tempo: TempoMap,
  rightId: string,
  opts: SplitOptions = {},
): [Clip, Clip] {
  const cut = at - c.startTick;
  if (!Number.isInteger(at) || cut <= 0 || cut >= c.lengthTicks)
    throw Error("Click the ruler inside the selected clip to place the cut.");
  const splitCrossing = opts.splitCrossingNotes ?? true;
  function slice(from: number, to: number, id: string, isRight: boolean): Clip {
    const placement = { id, startTick: c.startTick + from, lengthTicks: to - from };
    switch (c.kind) {
      case "midi":
        return { ...c, ...placement, notes: cropEvents(c.notes, from, to, !isRight || splitCrossing) };
      case "chord":
        return { ...c, ...placement, chords: cropEvents(c.chords, from, to, true) };
      case "audio":
        return {
          ...c,
          ...placement,
          offsetSeconds: c.offsetSeconds + tempo.secondsBetween(c.startTick, placement.startTick),
        };
    }
  }
  return [slice(0, cut, c.id, false), slice(cut, c.lengthTicks, rightId, true)];
}

/**
 * Rejoin two adjacent clips of the same kind into a single clip (inverse of split).
 * Merges notes/chords seamlessly and verifies continuous audio source offset.
 */
export function rejoinClips(left: Clip, right: Clip, tempo: TempoMap): Clip {
  if (left.kind !== right.kind) throw Error("Only clips of the same type can be rejoined.");
  const boundary = left.startTick + left.lengthTicks;
  if (right.startTick !== boundary) throw Error("Clips must be directly adjacent to rejoin.");
  const totalLen = left.lengthTicks + right.lengthTicks;
  if (left.startTick + totalLen > LIMITS.maxTick) throw Error("Rejoined clip exceeds maximum song length.");

  if (left.kind === "midi" && right.kind === "midi") {
    const merged: Note[] = left.notes.map((n) => ({ ...n }));
    for (const rn of right.notes) {
      const shiftedTick = rn.tick + left.lengthTicks;
      // If a split note re-attacked right at the boundary, coalesce it back into the sustained note.
      const prev = rn.tick === 0
        ? merged.find((ln) => ln.pitch === rn.pitch && ln.tick + ln.durationTicks === left.lengthTicks)
        : undefined;
      if (prev) {
        prev.durationTicks += rn.durationTicks;
      } else {
        merged.push({ ...rn, tick: shiftedTick });
      }
    }
    merged.sort(order);
    return { ...left, lengthTicks: totalLen, notes: merged };
  }

  if (left.kind === "chord" && right.kind === "chord") {
    const merged: ChordEvent[] = left.chords.map((ch) => cloneChord(ch));
    for (const rc of right.chords) {
      const shiftedTick = rc.tick + left.lengthTicks;
      const prev = rc.tick === 0
        ? merged.find((lc) =>
            lc.symbol === rc.symbol &&
            lc.tick + lc.durationTicks === left.lengthTicks &&
            lc.capo === rc.capo &&
            lc.pattern === rc.pattern &&
            lc.stepTicks === rc.stepTicks &&
            JSON.stringify(lc.frets ?? null) === JSON.stringify(rc.frets ?? null))
        : undefined;
      if (prev) {
        prev.durationTicks += rc.durationTicks;
      } else {
        merged.push(cloneChord(rc, left.lengthTicks));
      }
    }
    merged.sort((a, b) => a.tick - b.tick);
    return { ...left, lengthTicks: totalLen, chords: merged };
  }

  if (left.kind === "audio" && right.kind === "audio") {
    if (left.audioId !== right.audioId) throw Error("Audio clips must share the same recording to rejoin.");
    const expectedOffset = left.offsetSeconds + tempo.secondsBetween(left.startTick, right.startTick);
    if (Math.abs(right.offsetSeconds - expectedOffset) > 0.005)
      throw Error("Audio clips are not continuous in their source recording.");
    return { ...left, lengthTicks: totalLen };
  }

  throw Error("Cannot rejoin incompatible clips.");
}

/**
 * Trim or extend the left edge of a clip to `newStartTick` while keeping the right edge fixed.
 * - Audio: integrates elapsed seconds across tempo boundaries via `TempoMap` and supports
 *   recovering previously trimmed audio back toward `offsetSeconds = 0` (never negative).
 * - MIDI: shifts/drops notes cleanly without creating duplicate onsets.
 * - Chord: preserves slash chords, guitar frets, capo, picking pattern, stepTicks, and durations.
 */
export function trimClipLeft(c: Clip, newStartTick: number, tempo: TempoMap): Clip {
  if (!Number.isInteger(newStartTick) || newStartTick < 0)
    throw Error("Clip start must be at or after bar 1.");
  const endTick = c.startTick + c.lengthTicks;
  const newLength = endTick - newStartTick;
  if (newLength < 1) throw Error("Clip length must stay at least 1 tick.");
  const delta = newStartTick - c.startTick;
  if (delta === 0) return cloneClipWithId(c, c.id, c.startTick);

  if (c.kind === "audio") {
    const rawOffset = c.offsetSeconds + tempo.secondsBetween(c.startTick, newStartTick);
    // Allow tiny floating-point tolerance near 0 when recovering back to exact start.
    const nextOffset = Math.abs(rawOffset) < 1e-6 ? 0 : rawOffset;
    if (nextOffset < 0)
      throw Error("Cannot trim earlier than the start of the audio source (0.00s).");
    if (c.sourceDurationSeconds !== undefined && nextOffset >= c.sourceDurationSeconds)
      throw Error("Cannot trim past the end of the audio source.");
    return { ...c, startTick: newStartTick, lengthTicks: newLength, offsetSeconds: nextOffset };
  }

  if (c.kind === "midi") {
    if (delta > 0) {
      // Trimming inward from left: drop notes starting before delta (no duplicate onset on boundary).
      const notes = cropEvents(c.notes, delta, c.lengthTicks, false);
      return { ...c, startTick: newStartTick, lengthTicks: newLength, notes };
    } else {
      // Extending left edge earlier: shift existing notes forward by -delta.
      const shift = -delta;
      const notes = c.notes.map((n) => ({ ...n, tick: n.tick + shift }));
      return { ...c, startTick: newStartTick, lengthTicks: newLength, notes };
    }
  }

  if (c.kind === "chord") {
    if (delta > 0) {
      const chords = cropEvents(c.chords, delta, c.lengthTicks, true);
      return { ...c, startTick: newStartTick, lengthTicks: newLength, chords };
    } else {
      const shift = -delta;
      const chords = c.chords.map((ch) => cloneChord(ch, shift));
      return { ...c, startTick: newStartTick, lengthTicks: newLength, chords };
    }
  }

  throw Error("Unsupported clip kind.");
}

/**
 * Trim or extend the right edge of a clip to `newLengthTicks` while keeping `startTick` fixed.
 * - Audio: adjusts clip window length without modifying `offsetSeconds` or stretching audio.
 * - MIDI / Chord: truncates or extends cleanly, preserving all chord voicing/guitar metadata.
 */
export function trimClipRight(c: Clip, newLengthTicks: number, _tempo?: TempoMap): Clip {
  if (!Number.isInteger(newLengthTicks) || newLengthTicks < 1)
    throw Error("Clip length must stay at least 1 tick.");
  if (c.startTick + newLengthTicks > LIMITS.maxTick)
    throw Error("Clip end exceeds maximum song length.");
  if (newLengthTicks === c.lengthTicks) return cloneClipWithId(c, c.id, c.startTick);

  if (c.kind === "audio") {
    return { ...c, lengthTicks: newLengthTicks };
  }
  if (c.kind === "midi") {
    const notes = newLengthTicks < c.lengthTicks
      ? cropEvents(c.notes, 0, newLengthTicks, true)
      : c.notes.map((n) => ({ ...n }));
    return { ...c, lengthTicks: newLengthTicks, notes };
  }
  if (c.kind === "chord") {
    const chords = newLengthTicks < c.lengthTicks
      ? cropEvents(c.chords, 0, newLengthTicks, true)
      : c.chords.map((ch) => cloneChord(ch));
    return { ...c, lengthTicks: newLengthTicks, chords };
  }
  throw Error("Unsupported clip kind.");
}

// Called only on a draft project, which is validated before committing to history.
export function moveClip(p: Project, from: string, to: string, id: string, startTick: number) {
  if (!Number.isInteger(startTick) || startTick < 0 || startTick > LIMITS.maxTick)
    throw Error("Clip start must be a valid non-negative tick.");
  const src = p.tracks.find((t) => t.id === from), dest = p.tracks.find((t) => t.id === to);
  if (!src || !dest || src.kind !== dest.kind) throw Error("Choose a track of the same type.");
  const index = src.clips.findIndex((c) => c.id === id);
  if (index < 0) throw Error("Clip no longer exists.");
  const [clip] = src.clips.splice(index, 1);
  dest.clips.push({ ...clip, startTick });
}

/**
 * Atomically move one or more selected clips by `deltaTicks` and `trackDelta` (or to `targetTrackId`),
 * preserving exact relative tick and lane offsets.
 * Validates track-kind compatibility and enforces the non-destructive overlap policy BEFORE mutating.
 */
export function moveClips(
  p: Project,
  refs: readonly ClipPlacementRef[],
  deltaTicks: number,
  trackDelta = 0,
  opts: MoveClipsOptions = {},
): MoveClipsResult {
  if (!refs.length) return { moved: [], createdTrackIds: [] };
  if (!Number.isInteger(deltaTicks)) throw Error("Move delta must be an integer number of ticks.");
  const policy: OverlapPolicy = opts.overlapPolicy ?? "reject";

  // 1. Resolve all clips & validate before any mutation
  const movingIds = new Set(refs.map((r) => r.clipId));
  type Plan = {
    clip: Clip;
    srcTrack: Track;
    srcIndex: number;
    destTrack: Track;
    newStartTick: number;
  };
  const plans: Plan[] = [];
  for (const ref of refs) {
    const srcIndex = p.tracks.findIndex((t) => t.id === ref.trackId);
    if (srcIndex < 0) throw Error("Source track no longer exists.");
    const srcTrack = p.tracks[srcIndex];
    const clip = srcTrack.clips.find((c) => c.id === ref.clipId);
    if (!clip) throw Error("Selected clip no longer exists.");

    let destTrack: Track | undefined;
    if (opts.targetTrackId) {
      destTrack = p.tracks.find((t) => t.id === opts.targetTrackId);
    } else {
      const destIndex = srcIndex + trackDelta;
      destTrack = destIndex >= 0 && destIndex < p.tracks.length ? p.tracks[destIndex] : undefined;
    }
    if (!destTrack) throw Error("Drop target is outside the track list.");
    if (!isTrackCompatible(srcTrack.kind, destTrack.kind)) {
      throw Error(`Cannot move a ${srcTrack.kind} clip onto a ${destTrack.kind} track.`);
    }

    const newStartTick = clip.startTick + deltaTicks;
    if (newStartTick < 0 || newStartTick + clip.lengthTicks > LIMITS.maxTick) {
      throw Error("Clip placement would extend outside the timeline bounds.");
    }
    plans.push({ clip, srcTrack, srcIndex, destTrack, newStartTick });
  }

  // 2. Check overlaps against non-moving clips AND among moving clips themselves
  const createdTrackIds: string[] = [];
  const laneOverrides = new Map<string, Track>();
  const finalPlacements = new Map<string, { startTick: number; lengthTicks: number; id: string }[]>();

  for (const plan of plans) {
    let dest = plan.destTrack;
    const staticOverlaps = findOverlaps(dest, plan.newStartTick, plan.clip.lengthTicks, movingIds);
    const peerList = finalPlacements.get(dest.id) ?? [];
    const peerOverlaps = peerList.some(
      (o) => o.startTick < plan.newStartTick + plan.clip.lengthTicks && plan.newStartTick < o.startTick + o.lengthTicks,
    );

    if (staticOverlaps.length > 0 || peerOverlaps) {
      if (policy === "reject") {
        throw Error(`Cannot overlap existing clip on "${dest.name}". Move to an open bar or hold Alt to create a new lane.`);
      }
      // policy === "new-lane": create a compatible track directly below destination
      let newLane = laneOverrides.get(dest.id);
      if (!newLane) {
        if (p.tracks.length + 1 > LIMITS.tracks) throw Error("Track limit reached.");
        const laneId = opts.newTrackId ? opts.newTrackId() : genUid();
        newLane = createCompatLane(dest, p.tracks.length, laneId, "(Alt)");
        const insertAt = p.tracks.findIndex((t) => t.id === dest.id) + 1;
        p.tracks.splice(insertAt, 0, newLane);
        createdTrackIds.push(newLane.id);
        laneOverrides.set(dest.id, newLane);
      }
      dest = newLane;
      plan.destTrack = dest;
    }

    const list = finalPlacements.get(dest.id) ?? [];
    list.push({ startTick: plan.newStartTick, lengthTicks: plan.clip.lengthTicks, id: plan.clip.id });
    finalPlacements.set(dest.id, list);
  }

  // 3. Apply atomically
  for (const plan of plans) {
    const idx = plan.srcTrack.clips.findIndex((c) => c.id === plan.clip.id);
    if (idx >= 0) plan.srcTrack.clips.splice(idx, 1);
  }
  const moved: MoveClipsResult["moved"] = [];
  for (const plan of plans) {
    plan.destTrack.clips.push({ ...plan.clip, startTick: plan.newStartTick });
    plan.destTrack.clips.sort((a, b) => a.startTick - b.startTick || a.id.localeCompare(b.id));
    moved.push({
      clipId: plan.clip.id,
      fromTrackId: plan.srcTrack.id,
      toTrackId: plan.destTrack.id,
      startTick: plan.newStartTick,
    });
  }
  return { moved, createdTrackIds };
}

/**
 * Duplicate one or more clips with fresh unique IDs, preserving audio references intact.
 * Default placement is immediately after the selected span; if that collides on a track,
 * obeys `overlapPolicy` (defaults to "new-lane" so duplication never overwrites existing clips).
 */
export function duplicateClips(
  p: Project,
  clipIds: readonly string[],
  opts: DuplicateClipsOptions = {},
): DuplicateClipsResult {
  const idSet = new Set(clipIds);
  const found: { track: Track; clip: Clip }[] = [];
  for (const track of p.tracks) {
    for (const clip of track.clips) {
      if (idSet.has(clip.id)) found.push({ track, clip });
    }
  }
  if (!found.length) throw Error("Select at least one clip to duplicate.");

  const minStart = Math.min(...found.map((f) => f.clip.startTick));
  const maxEnd = Math.max(...found.map((f) => f.clip.startTick + f.clip.lengthTicks));
  const deltaTicks = opts.deltaTicks ?? (maxEnd - minStart);
  const policy: OverlapPolicy = opts.overlapPolicy ?? "new-lane";
  const genId = opts.makeId ?? genUid;

  const created: DuplicateClipsResult["created"] = [];
  const createdTrackIds: string[] = [];
  const newLanes = new Map<string, Track>();

  for (const { track, clip } of found) {
    const nextStart = clip.startTick + deltaTicks;
    if (nextStart < 0 || nextStart + clip.lengthTicks > LIMITS.maxTick)
      throw Error("Duplicated clip would extend past the song limit.");

    let dest = track;
    const overlaps = findOverlaps(dest, nextStart, clip.lengthTicks);
    if (overlaps.length > 0) {
      if (policy === "reject")
        throw Error(`Cannot duplicate onto "${dest.name}" because another clip is already there.`);
      let lane = newLanes.get(track.id);
      if (!lane) {
        if (p.tracks.length + 1 > LIMITS.tracks) throw Error("Track limit reached.");
        lane = createCompatLane(track, p.tracks.length, genId(), "Copy");
        const insertAt = p.tracks.findIndex((t) => t.id === track.id) + 1;
        p.tracks.splice(insertAt, 0, lane);
        createdTrackIds.push(lane.id);
        newLanes.set(track.id, lane);
      }
      dest = lane;
    }

    const copyId = genId();
    const copy = cloneClipWithId(clip, copyId, nextStart);
    dest.clips.push(copy);
    dest.clips.sort((a, b) => a.startTick - b.startTick || a.id.localeCompare(b.id));
    created.push({ trackId: dest.id, clipId: copyId, sourceClipId: clip.id });
  }
  return { created, createdTrackIds };
}

export function renameClip(p: Project, trackId: string, clipId: string, name: string): void {
  const clean = name.trim().slice(0, 80);
  const track = p.tracks.find((t) => t.id === trackId);
  const clip = track?.clips.find((c) => c.id === clipId);
  if (!clip) throw Error("Clip no longer exists.");
  if (clean) clip.name = clean;
  else delete clip.name;
  if (clip.kind === "chord") {
    if (clean) clip.section = clean;
    else delete clip.section;
  }
}

export function renameTrack(p: Project, trackId: string, name: string): void {
  const clean = name.trim().slice(0, 128);
  if (!clean) throw Error("Track name cannot be empty.");
  const track = p.tracks.find((t) => t.id === trackId);
  if (!track) throw Error("Track no longer exists.");
  track.name = clean;
}

export function setTrackColor(p: Project, trackId: string, color: string): void {
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) throw Error("Choose a valid #RRGGBB hex color.");
  const track = p.tracks.find((t) => t.id === trackId);
  if (!track) throw Error("Track no longer exists.");
  track.color = color;
}

export function reorderTrack(p: Project, trackId: string, toIndex: number): void {
  const fromIndex = p.tracks.findIndex((t) => t.id === trackId);
  if (fromIndex < 0) throw Error("Track no longer exists.");
  const clamped = Math.max(0, Math.min(p.tracks.length - 1, Math.floor(toIndex)));
  if (fromIndex === clamped) return;
  const [track] = p.tracks.splice(fromIndex, 1);
  p.tracks.splice(clamped, 0, track);
}

export function addSectionMarker(
  p: Project,
  name: string,
  startTick: number,
  color?: string,
  id: string = genUid(),
): SectionMarker {
  const clean = name.trim().slice(0, 80);
  if (!clean) throw Error("Section name cannot be empty.");
  if (!Number.isInteger(startTick) || startTick < 0 || startTick > LIMITS.maxTick)
    throw Error("Section position must be a valid non-negative tick.");
  if (color !== undefined && !/^#[0-9a-fA-F]{6}$/.test(color))
    throw Error("Section color must be a #RRGGBB hex color.");
  const list = p.sections ? [...p.sections] : [];
  if (list.length >= LIMITS.sections) throw Error(`Maximum of ${LIMITS.sections} section markers reached.`);
  const marker: SectionMarker = { id, name: clean, startTick, ...(color ? { color } : {}) };
  list.push(marker);
  list.sort((a, b) => a.startTick - b.startTick || a.id.localeCompare(b.id));
  p.sections = list;
  return marker;
}

export function renameSectionMarker(p: Project, id: string, name: string): void {
  const clean = name.trim().slice(0, 80);
  if (!clean) throw Error("Section name cannot be empty.");
  const marker = p.sections?.find((s) => s.id === id);
  if (!marker) throw Error("Section marker no longer exists.");
  marker.name = clean;
}

export function moveSectionMarker(p: Project, id: string, startTick: number): void {
  if (!Number.isInteger(startTick) || startTick < 0 || startTick > LIMITS.maxTick)
    throw Error("Section position must be a valid non-negative tick.");
  if (!p.sections) throw Error("Section marker no longer exists.");
  const marker = p.sections.find((s) => s.id === id);
  if (!marker) throw Error("Section marker no longer exists.");
  marker.startTick = startTick;
  p.sections.sort((a, b) => a.startTick - b.startTick || a.id.localeCompare(b.id));
}

export function deleteSectionMarker(p: Project, id: string): void {
  if (!p.sections) return;
  p.sections = p.sections.filter((s) => s.id !== id);
  if (p.sections.length === 0) delete p.sections;
}

export function loopRange(start: number, end: number) {
  const startTick = Math.round(start * PPQ), endTick = Math.round(end * PPQ);
  if (!(startTick >= 0 && endTick <= LIMITS.maxTick && endTick - startTick >= PPQ / 8))
    throw Error("Choose a loop of at least ⅛ quarter beat, starting at beat 0 or later.");
  return { startTick, endTick };
}

const order = (a: Note, b: Note) => a.tick - b.tick || a.pitch - b.pitch;
export function editNote(c: MidiClip, index: number, changes: Partial<Note>): MidiClip {
  if (!c.notes[index]) throw Error("Choose a note first.");
  const n = { ...c.notes[index], ...changes };
  if (![n.tick, n.velocity, n.durationTicks, n.pitch].every(Number.isInteger) || n.tick < 0 ||
    n.durationTicks < 1 || n.tick + n.durationTicks > c.lengthTicks || n.velocity < 1 || n.velocity > 127 || n.pitch < 0 || n.pitch > 127)
    throw Error("Keep the note inside the clip.");
  if (c.notes.some((x, i) => i !== index && x.pitch === n.pitch && x.tick === n.tick)) throw Error("That position already has a note.");
  const notes = c.notes.slice();
  notes[index] = n;
  return { ...c, notes: notes.sort(order) };
}

// Quantize to alternating long and short sixteenths. Offsets are written to
// ordinary project events so playback, export and further editing all agree.
export function swingDrums(c: MidiClip, percent: number): MidiClip {
  if (!(percent >= 50 && percent <= 67)) throw Error("Swing should be between 50% and 67%.");
  const step = PPQ / 4, seen = new Set<string>();
  const notes = c.notes.map((n) => {
    const slot = Math.round(n.tick / step);
    const tick = slot * step + (slot % 2 ? Math.round(step * (percent / 50 - 1)) : 0);
    if (tick >= c.lengthTicks) return n;
    const key = n.pitch + ":" + tick;
    if (seen.has(key)) throw Error("Two hits would overlap. Spread the hits before applying swing.");
    seen.add(key);
    return { ...n, tick, durationTicks: Math.min(n.durationTicks, c.lengthTicks - tick) };
  });
  return { ...c, notes: notes.sort(order) };
}
