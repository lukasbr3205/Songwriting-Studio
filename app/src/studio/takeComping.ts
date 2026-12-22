// Vocal & Guitar Take Management and Comping Utilities + Panel Renderer.
// Pure, immutable, schema-v2-safe helpers operating on Project AudioClip and Track models.
import {
  LIMITS,
  PPQ,
  type AudioClip,
  type Clip,
  type Effects,
  type FadeCurve,
  type Project,
  type Track,
} from "../storage/project.ts";

import { TempoMap, MeterMap } from "../audio/tempo.ts";
import { resolveMixAudibility } from "../audio/mixGraph.ts";
import { samples } from "../audio/webAudioSink.ts";
import { makeId } from "./editing.ts";

export interface TakeLaneItem {
  clipId: string;
  trackId: string;
  takeNumber: number;
  label: string;
  startTick: number;
  lengthTicks: number;
  starred: boolean;
  active: boolean;
  muted: boolean;
}

export interface CompRegion {
  startTick: number;
  endTick: number;
  sourceClipId: string;
  takeNumber: number;
}

const DEFAULT_COMP_BPM = 120;
const MAX_OFFSET_SECONDS = 86400;
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function toSafeTick(value: number, min = 0): number {
  if (!Number.isFinite(value)) return min;
  return clamp(Math.round(value), min, LIMITS.maxTick);
}

function toSafeOffsetSeconds(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const clamped = clamp(value, 0, MAX_OFFSET_SECONDS);
  return Math.round(clamped * 1_000_000) / 1_000_000;
}

function clipsOverlap(
  aStart: number,
  aLength: number,
  bStart: number,
  bLength: number,
): boolean {
  const aEnd = aStart + aLength;
  const bEnd = bStart + bLength;
  return aStart < bEnd && bStart < aEnd;
}

function cloneClip(clip: Clip): Clip {
  if (clip.kind === "audio") {
    return {
      kind: "audio",
      id: clip.id,
      startTick: clip.startTick,
      lengthTicks: clip.lengthTicks,
      audioId: clip.audioId,
      offsetSeconds: clip.offsetSeconds,
    };
  }
  if (clip.kind === "midi") {
    return {
      kind: "midi",
      id: clip.id,
      startTick: clip.startTick,
      lengthTicks: clip.lengthTicks,
      notes: clip.notes.map((n) => ({ ...n })),
    };
  }
  return {
    kind: "chord",
    ...(clip.section !== undefined ? { section: clip.section } : {}),
    id: clip.id,
    startTick: clip.startTick,
    lengthTicks: clip.lengthTicks,
    chords: clip.chords.map((ch) => ({
      ...ch,
      ...(ch.frets !== undefined ? { frets: [...ch.frets] } : {}),
    })),
  };
}

function cloneFx(fx: Effects | undefined): Effects | undefined {
  // Wave 7 effects include string models and a boolean limiter.
  return fx && { ...fx };
}

/**
 * Collects audio takes on a track sorted cleanly by startTick and original take order.
 * Within overlapping take groups, the earliest clip in `track.clips` (or `activeTakeId`
 * when explicitly supplied) is marked active while competing overlapping takes are marked muted.
 */
export function collectTakesForTrack(
  track: Track,
  starredIds?: ReadonlySet<string>,
  activeTakeId?: string,
): TakeLaneItem[] {
  const indexedAudio: { clip: AudioClip; order: number }[] = [];
  for (let i = 0; i < track.clips.length; i++) {
    const clip = track.clips[i];
    if (clip.kind === "audio") {
      indexedAudio.push({ clip, order: i });
    }
  }
  if (!indexedAudio.length) return [];

  const explicitActive = activeTakeId
    ? indexedAudio.find((entry) => entry.clip.id === activeTakeId)?.clip
    : undefined;

  // Determine which takes are shadowed by a higher-priority overlapping take.
  // Priority order: explicit activeTakeId first, then earlier index in track.clips.
  const priorityOrdered = explicitActive
    ? [
        ...indexedAudio.filter((e) => e.clip.id === explicitActive.id),
        ...indexedAudio.filter((e) => e.clip.id !== explicitActive.id),
      ]
    : indexedAudio;

  const activeIds = new Set<string>();
  const mutedIds = new Set<string>();
  const claimedRanges: { start: number; length: number }[] = [];

  for (const { clip } of priorityOrdered) {
    const start = toSafeTick(clip.startTick, 0);
    const length = toSafeTick(clip.lengthTicks, 1);
    const shadowed = claimedRanges.some((range) =>
      clipsOverlap(start, length, range.start, range.length),
    );
    if (shadowed) {
      mutedIds.add(clip.id);
    } else {
      claimedRanges.push({ start, length });
      if (explicitActive) {
        if (clip.id === explicitActive.id) activeIds.add(clip.id);
      } else {
        activeIds.add(clip.id);
      }
    }
  }

  const sorted = [...indexedAudio].sort(
    (a, b) => a.clip.startTick - b.clip.startTick || a.order - b.order,
  );

  return sorted.map(({ clip }, index) => {
    const takeNumber = index + 1;
    const startTick = toSafeTick(clip.startTick, 0);
    const lengthTicks = toSafeTick(clip.lengthTicks, 1);
    const isMuted = track.mute || mutedIds.has(clip.id);
    const isActive = activeIds.has(clip.id);
    return {
      clipId: clip.id,
      trackId: track.id,
      takeNumber,
      label: `Take ${takeNumber}`,
      startTick,
      lengthTicks,
      starred: Boolean(starredIds?.has(clip.id)),
      active: isActive,
      muted: isMuted,
    };
  });
}

/**
 * Immutably activates the chosen take and orders it as the primary comp clip ahead of
 * competing overlapping takes without mutating the input track or its clips.
 */
export function promoteTake(track: Track, winningClipId: string): Track {
  const clonedClips = track.clips.map(cloneClip);
  const winnerIndex = clonedClips.findIndex(
    (clip) => clip.kind === "audio" && clip.id === winningClipId,
  );

  const fx = cloneFx(track.fx);
  const baseTrack: Track = {
    id: track.id,
    name: track.name,
    kind: track.kind,
    instrument: track.instrument,
    ...(track.color !== undefined ? { color: track.color } : {}),
    ...(fx !== undefined ? { fx } : {}),
    gainDb: track.gainDb,
    pan: track.pan,
    mute: track.mute,
    solo: track.solo,
    clips: clonedClips,
  };

  if (winnerIndex === -1) return baseTrack;

  const winner = clonedClips[winnerIndex] as AudioClip;
  const nonOverlapping: Clip[] = [];
  const competingOverlaps: Clip[] = [];

  for (let i = 0; i < clonedClips.length; i++) {
    if (i === winnerIndex) continue;
    const clip = clonedClips[i];
    if (
      clip.kind === "audio" &&
      clipsOverlap(
        winner.startTick,
        winner.lengthTicks,
        clip.startTick,
        clip.lengthTicks,
      )
    ) {
      competingOverlaps.push(clip);
    } else {
      nonOverlapping.push(clip);
    }
  }

  return {
    ...baseTrack,
    mute: false,
    clips: [winner, ...nonOverlapping, ...competingOverlaps],
  };
}

/**
 * Immutably slices & stitches selected CompRegion time ranges from multiple source takes
 * into a single schema-v2-valid, strictly non-overlapping composite audio Track.
 * Preserves each source clip's `audioId`, shifts `offsetSeconds` accurately for mid-clip
 * slices, and enforces integer tick invariants.
 */
export interface BuildCompOptions {
  crossfadeMs?: number;
  fadeCurve?: "auto" | FadeCurve;
  compGroupId?: string;
}

export function buildCompTrack(
  sourceTracks: readonly Track[],
  regions: readonly CompRegion[],
  compTrackId: string,
  compName?: string,
  bpm: number | TempoMap = DEFAULT_COMP_BPM,
  options?: BuildCompOptions,
): Track {
  const safeTrackId = compTrackId.trim().slice(0, 128) || "comp-track";
  const safeName = (compName?.trim() || "Vocal Comp").slice(0, 200);
  const safeBpm =
    typeof bpm === "number" &&
    Number.isFinite(bpm) &&
    bpm >= LIMITS.bpm[0] &&
    bpm <= LIMITS.bpm[1]
      ? bpm
      : DEFAULT_COMP_BPM;
  const tempo =
    typeof bpm === "number" ? new TempoMap([{ tick: 0, bpm: safeBpm }]) : bpm;

  const clipLookup = new Map<string, { clip: AudioClip; track: Track }>();
  for (const track of sourceTracks) {
    for (const clip of track.clips) {
      if (clip.kind === "audio" && !clipLookup.has(clip.id)) {
        clipLookup.set(clip.id, { clip, track });
      }
    }
  }

  interface CandidateSlice {
    startTick: number;
    endTick: number;
    sourceClip: AudioClip;
    sourceTrack: Track;
    order: number;
  }

  const candidates: CandidateSlice[] = [];
  for (let i = 0; i < regions.length; i++) {
    const region = regions[i];
    const match = clipLookup.get(region.sourceClipId);
    if (!match) continue;
    if (
      !Number.isFinite(region.startTick) ||
      !Number.isFinite(region.endTick)
    ) {
      continue;
    }

    const srcStart = toSafeTick(match.clip.startTick, 0);
    const srcLen = toSafeTick(match.clip.lengthTicks, 1);
    const srcEnd = Math.min(LIMITS.maxTick, srcStart + srcLen);

    const reqStart = toSafeTick(region.startTick, 0);
    const reqEnd = toSafeTick(region.endTick, 0);
    if (reqEnd <= reqStart) continue;

    const sliceStart = Math.max(srcStart, reqStart);
    const sliceEnd = Math.min(srcEnd, reqEnd);
    if (sliceEnd <= sliceStart) continue;

    candidates.push({
      startTick: sliceStart,
      endTick: sliceEnd,
      sourceClip: match.clip,
      sourceTrack: match.track,
      order: i,
    });
  }

  candidates.sort((a, b) => a.startTick - b.startTick || a.order - b.order);

  const compClips: AudioClip[] = [];
  let cursorTick = 0;
  let primarySourceTrack: Track | undefined;

  for (const candidate of candidates) {
    if (compClips.length >= LIMITS.clipsPerTrack)
      throw Error("Too many regions in one comp.");

    const effectiveStart = Math.max(candidate.startTick, cursorTick);
    const effectiveEnd = candidate.endTick;
    if (effectiveEnd <= effectiveStart) continue;

    const lengthTicks = effectiveEnd - effectiveStart;
    if (lengthTicks < 1) continue;

    const srcStart = toSafeTick(candidate.sourceClip.startTick, 0);
    const deltaTicks = Math.max(0, effectiveStart - srcStart);
    const baseOffset = toSafeOffsetSeconds(candidate.sourceClip.offsetSeconds);
    const offsetSeconds =
      deltaTicks === 0
        ? baseOffset
        : toSafeOffsetSeconds(
            baseOffset + tempo.secondsBetween(srcStart, effectiveStart),
          );

    const suffix = `-comp-${compClips.length + 1}`;
    const idPrefix = safeTrackId.slice(0, Math.max(1, 128 - suffix.length));
    const clipId = `${idPrefix}${suffix}`;

    const clipDurSec = Math.max(0.001, tempo.secondsBetween(effectiveStart, effectiveEnd));
    const maxSafeFadeMs = Math.floor(clipDurSec * 400);
    const reqFadeMs = options?.crossfadeMs !== undefined
      ? clamp(Math.round(options.crossfadeMs), 0, Math.min(500, maxSafeFadeMs))
      : undefined;
    compClips.push({
      kind: "audio",
      id: clipId,
      audioId: candidate.sourceClip.audioId,
      offsetSeconds,
      startTick: effectiveStart,
      lengthTicks,
      ...(candidate.sourceClip.sourceDurationSeconds !== undefined
        ? { sourceDurationSeconds: candidate.sourceClip.sourceDurationSeconds }
        : {}),
      ...(candidate.sourceClip.parentTrackId
        ? { parentTrackId: candidate.sourceClip.parentTrackId }
        : {}),
      ...(options?.compGroupId ? { compGroupId: options.compGroupId } : {}),
      ...(reqFadeMs !== undefined && reqFadeMs > 0 ? { fadeInMs: reqFadeMs, fadeOutMs: reqFadeMs } : {}),
    });

    cursorTick = effectiveEnd;
    if (!primarySourceTrack) primarySourceTrack = candidate.sourceTrack;
  }

  const inheritedColor =
    primarySourceTrack?.color && HEX_COLOR_RE.test(primarySourceTrack.color)
      ? primarySourceTrack.color
      : "#c0a9ff";
  const inheritedFx = cloneFx(primarySourceTrack?.fx);
  const gainDb =
    primarySourceTrack && Number.isFinite(primarySourceTrack.gainDb)
      ? clamp(primarySourceTrack.gainDb, LIMITS.gainDb[0], LIMITS.gainDb[1])
      : 0;
  const pan =
    primarySourceTrack && Number.isFinite(primarySourceTrack.pan)
      ? clamp(primarySourceTrack.pan, LIMITS.pan[0], LIMITS.pan[1])
      : 0;

  // Assign per-seam fadeCurve when options are provided (equal-power for uncorrelated sources, linear for same source).
  if (options?.crossfadeMs !== undefined && options.crossfadeMs > 0 && compClips.length > 1) {
    for (let i = 0; i < compClips.length - 1; i++) {
      const a = compClips[i];
      const b = compClips[i + 1];
      if (a.startTick + a.lengthTicks !== b.startTick) continue;
      const curve: FadeCurve =
        options.fadeCurve && options.fadeCurve !== "auto"
          ? options.fadeCurve
          : a.audioId === b.audioId
            ? "linear"
            : "equal-power";
      a.fadeCurve = curve;
      b.fadeCurve = curve;
    }
  }

  return {
    id: safeTrackId,
    name: safeName,
    kind: "audio",
    instrument: "audio",
    color: inheritedColor,
    ...(inheritedFx !== undefined ? { fx: inheritedFx } : {}),
    ...(options?.compGroupId ? { compGroupId: options.compGroupId } : {}),
    ...(options ? { isComp: true } : {}),
    gainDb,
    pan,
    mute: false,
    solo: false,
    clips: compClips,
  };
}

/** Punch a new phrase into the comp, retaining both sides of the older selection. */
export function placeRegion(
  previous: readonly CompRegion[],
  next: CompRegion,
): CompRegion[] {
  if (
    !Number.isInteger(next.startTick) ||
    !Number.isInteger(next.endTick) ||
    next.startTick < 0 ||
    next.endTick <= next.startTick
  )
    throw Error("Choose an end point after the start.");
  const result = [next];
  for (const region of previous) {
    if (region.endTick <= next.startTick || region.startTick >= next.endTick) {
      result.push(region);
      continue;
    }
    if (region.startTick < next.startTick)
      result.push({ ...region, endTick: next.startTick });
    if (region.endTick > next.endTick)
      result.push({ ...region, startTick: next.endTick });
  }
  if (result.length > LIMITS.clipsPerTrack)
    throw Error("Too many regions in one comp.");
  return result.sort((a, b) => a.startTick - b.startTick);
}

function sourceAt(tracks: readonly Track[], clipId: string) {
  for (const track of tracks) {
    if (track.kind !== "audio") continue;
    const clip = track.clips.find((c) => c.id === clipId);
    if (clip?.kind === "audio") return { track, clip };
  }
}

/** A draft is ephemeral and strictly scoped by project ID so switching songs never leaks comp state. */
interface CompDraftState {
  draft: CompRegion[];
  undo: CompRegion[][];
  redo: CompRegion[][];
  fields: Map<string, [string, string]>;
  muteSources: boolean;
  crossfadeMs: number;
  fadeCurve: "auto" | FadeCurve;
  showHidden: boolean;
  abIds: [string | null, string | null];
}

const draftsByProject = new Map<string, CompDraftState>();
let activeProjectKey = "__default__";

function getDraftState(projectId?: string): CompDraftState {
  const key = projectId || activeProjectKey || "__default__";
  activeProjectKey = key;
  let st = draftsByProject.get(key);
  if (!st) {
    st = {
      draft: [],
      undo: [],
      redo: [],
      fields: new Map(),
      muteSources: true,
      crossfadeMs: 12,
      fadeCurve: "auto",
      showHidden: false,
      abIds: [null, null],
    };
    draftsByProject.set(key, st);
  }
  return st;
}

function pushDraftUndo(st: CompDraftState) {
  st.undo.push(st.draft.map((r) => ({ ...r })));
  if (st.undo.length > 40) st.undo.shift();
  st.redo = [];
}

export function resetCompDraft(projectId?: string) {
  if (projectId) {
    draftsByProject.delete(projectId);
  } else {
    draftsByProject.clear();
  }
}

function selection(st: CompDraftState, clip: AudioClip, full = false): CompRegion {
  const [from, to] = (!full && st.fields.get(clip.id)) || [
    "0",
    String(clip.lengthTicks / PPQ),
  ];
  const a = Math.round(Number(from) * PPQ);
  const b = Math.round(Number(to) * PPQ);
  if (
    !from.trim() ||
    !to.trim() ||
    !Number.isInteger(a) ||
    !Number.isInteger(b) ||
    a < 0 ||
    b > clip.lengthTicks ||
    a >= b
  )
    throw Error(
      "Choose a positive range within this take. Enter the start and end in quarter notes.",
    );
  return {
    sourceClipId: clip.id,
    startTick: clip.startTick + a,
    endTick: clip.startTick + b,
    takeNumber: 0,
  };
}

interface TakeHost {
  project: Project;
  starredTakes: Set<string>;
  change(fn: (p: Project) => void, message: string): void;
  status(message: string): void;
  render(): void;
  setSelection(trackId: string, clipId?: string): void;
  audition(track: Track, clip: AudioClip): Promise<void>;
  auditionRange?: (startTick: number, endTick: number) => Promise<void>;
  bounceComp?: (compTrack: Track) => Promise<void>;
}

export async function takeAction(button: HTMLElement, host: TakeHost) {
  const action = button.dataset.act;
  const panel = button.closest(".take-comp-panel");
  if (!panel) return;
  const { project, starredTakes } = host;
  const st = getDraftState(project.id);

  for (const lane of panel.querySelectorAll<HTMLElement>(".take-lane")) {
    const from = lane.querySelector<HTMLInputElement>("[data-in]");
    const to = lane.querySelector<HTMLInputElement>("[data-out]");
    if (from && to && lane.dataset.clipId) {
      st.fields.set(lane.dataset.clipId, [from.value, to.value]);
    }
  }
  const muteEl = panel.querySelector<HTMLInputElement>("[data-comp-mute]");
  if (muteEl) st.muteSources = muteEl.checked;
  const xfadeEl = panel.querySelector<HTMLSelectElement>("[data-comp-xfade]");
  if (xfadeEl) st.crossfadeMs = clamp(Number(xfadeEl.value) || 0, 0, 50);
  const curveEl = panel.querySelector<HTMLSelectElement>("[data-comp-curve]");
  if (curveEl) {
    const v = curveEl.value;
    st.fadeCurve = v === "equal-power" || v === "linear" ? v : "auto";
  }

  if (action === "take-clear") {
    if (st.draft.length) pushDraftUndo(st);
    st.draft = [];
    st.fields.clear();
  } else if (action === "take-undo") {
    const prev = st.undo.pop();
    if (prev) {
      st.redo.push(st.draft.map((r) => ({ ...r })));
      st.draft = prev;
    }
  } else if (action === "take-redo") {
    const next = st.redo.pop();
    if (next) {
      st.undo.push(st.draft.map((r) => ({ ...r })));
      st.draft = next;
    }
  } else if (action === "take-toggle-hidden") {
    st.showHidden = !st.showHidden;
  } else if (action === "take-drop") {
    const idx = Number(button.dataset.region);
    if (idx >= 0 && idx < st.draft.length) {
      pushDraftUndo(st);
      st.draft.splice(idx, 1);
    }
  } else if (action === "take-swap-source") {
    const idx = Number(button.dataset.region);
    const select = button as HTMLSelectElement;
    const nextClipId = select.value;
    if (idx >= 0 && idx < st.draft.length && nextClipId) {
      const targetSrc = sourceAt(project.tracks, nextClipId);
      if (targetSrc) {
        const reg = st.draft[idx];
        const clampedStart = Math.max(reg.startTick, targetSrc.clip.startTick);
        const clampedEnd = Math.min(reg.endTick, targetSrc.clip.startTick + targetSrc.clip.lengthTicks);
        if (clampedEnd > clampedStart) {
          pushDraftUndo(st);
          st.draft[idx] = { ...reg, sourceClipId: nextClipId, startTick: clampedStart, endTick: clampedEnd };
          host.status(`Switched phrase ${idx + 1} to ${targetSrc.clip.name || targetSrc.track.name}.`);
        }
      }
    }
  } else if (action === "take-nudge-seam") {
    const idx = Number(button.dataset.region);
    const delta = Number(button.dataset.delta) || 0;
    if (idx >= 0 && idx < st.draft.length - 1 && delta !== 0) {
      const left = st.draft[idx];
      const right = st.draft[idx + 1];
      const newBoundary = left.endTick + delta;
      const rightSrc = sourceAt(project.tracks, right.sourceClipId);
      const leftSrc = sourceAt(project.tracks, left.sourceClipId);
      if (
        leftSrc &&
        rightSrc &&
        newBoundary > left.startTick + 60 &&
        newBoundary < right.endTick - 60 &&
        newBoundary <= leftSrc.clip.startTick + leftSrc.clip.lengthTicks &&
        newBoundary >= rightSrc.clip.startTick
      ) {
        pushDraftUndo(st);
        st.draft[idx] = { ...left, endTick: newBoundary };
        st.draft[idx + 1] = { ...right, startTick: newBoundary };
      }
    }
  } else if (action === "take-audition-seam") {
    const seamTick = Number(button.dataset.tick);
    if (Number.isFinite(seamTick) && host.auditionRange) {
      const pre = Math.max(0, seamTick - PPQ);
      const post = seamTick + PPQ;
      await host.auditionRange(pre, post);
      return;
    }
  } else if (action === "take-create") {
    if (!st.draft.length) throw Error("Choose a take or a range first.");
    const id = makeId();
    const comp = buildCompTrack(
      project.tracks,
      st.draft,
      id,
      "Take comp",
      new TempoMap(project.tempoMap),
      { crossfadeMs: st.crossfadeMs, fadeCurve: st.fadeCurve, compGroupId: "comp-" + id.slice(0, 8) },
    );
    if (
      comp.clips.length !== st.draft.length ||
      comp.clips.some(
        (c, i) =>
          c.startTick !== st.draft[i].startTick ||
          c.startTick + c.lengthTicks !== st.draft[i].endTick,
      )
    )
      throw Error(
        "A source clip changed. Clear the draft and select its ranges again.",
      );
    const used = new Set(st.draft.map((r) => r.sourceClipId));
    host.change((p) => {
      if (st.muteSources) {
        for (const t of p.tracks) {
          if (t.clips.some((c) => used.has(c.id))) {
            t.mute = true;
            t.solo = false;
          }
        }
      }
      comp.solo = p.tracks.some((t) => t.solo);
      p.tracks.push(comp);
    }, "Created editable comp track");
    st.draft = [];
    st.undo = [];
    st.redo = [];
    st.fields.clear();
    host.setSelection(id, comp.clips[0].id);
  } else if (action === "take-bounce") {
    const existingComp = project.tracks.find((t) => t.isComp && t.kind === "audio" && t.clips.length);
    const compToBounce = existingComp
      ?? (st.draft.length
        ? buildCompTrack(project.tracks, st.draft, makeId(), "Take comp", new TempoMap(project.tempoMap), {
            crossfadeMs: st.crossfadeMs,
            fadeCurve: st.fadeCurve,
          })
        : undefined);
    if (!compToBounce) throw Error("Create a comp track or select phrases first.");
    if (!host.bounceComp) throw Error("Bounce to WAV is unavailable in this environment.");
    await host.bounceComp(compToBounce);
    return;
  } else if (action === "take-ab-play") {
    const slot = button.dataset.slot === "B" ? 1 : 0;
    const clipId = st.abIds[slot];
    if (!clipId) throw Error(`Assign Take ${slot === 0 ? "A" : "B"} first.`);
    const src = sourceAt(project.tracks, clipId);
    if (!src) throw Error("Assigned A/B take no longer exists.");
    await host.audition(src.track, src.clip);
    return;
  } else {
    const source = sourceAt(project.tracks, button.dataset.clip ?? "");
    if (!source) throw Error("Select an existing audio clip.");
    const { track, clip } = source;
    if (action === "take-star") {
      if (starredTakes.has(clip.id)) starredTakes.delete(clip.id);
      else starredTakes.add(clip.id);
    } else if (action === "take-ab") {
      if (st.abIds[0] === clip.id) st.abIds[0] = null;
      else if (st.abIds[1] === clip.id) st.abIds[1] = null;
      else if (!st.abIds[0]) st.abIds[0] = clip.id;
      else st.abIds[1] = clip.id;
    } else if (action === "take-rename") {
      const currentName = clip.name || track.name;
      const nextName = typeof prompt === "function" ? prompt("Rename take:", currentName) : null;
      if (nextName && nextName.trim()) {
        const clean = nextName.trim().slice(0, 80);
        host.change((p) => {
          const t = p.tracks.find((x) => x.id === track.id);
          const c = t?.clips.find((x) => x.id === clip.id);
          if (c) c.name = clean;
        }, "Renamed take");
      }
    } else if (action === "take-hide") {
      host.change((p) => {
        const t = p.tracks.find((x) => x.id === track.id);
        const c = t?.clips.find((x) => x.id === clip.id);
        if (c && c.kind === "audio") c.hidden = !c.hidden;
      }, clip.hidden ? "Unhid take" : "Hid take");
    } else if (action === "take-discard") {
      const takeLabel = clip.name || track.name;
      host.change((p) => {
        const t = p.tracks.find((x) => x.id === track.id);
        const c = t?.clips.find((x) => x.id === clip.id);
        if (c && c.kind === "audio") c.discarded = true;
      }, "Discarded take (recoverable)");
      st.draft = st.draft.filter((r) => r.sourceClipId !== clip.id);
      host.status(`Moved "${takeLabel}" to Discarded (expand Discarded to restore).`);
    } else if (action === "take-restore") {
      host.change((p) => {
        const t = p.tracks.find((x) => x.id === track.id);
        const c = t?.clips.find((x) => x.id === clip.id);
        if (c && c.kind === "audio") delete c.discarded;
      }, "Restored take");
      host.status("Take restored.");
    } else if (action === "take-remove") {
      const takeLabel = clip.name || track.name;
      if (
        !confirm(
          `Remove "${takeLabel}" from the arrangement and comp draft? The original recording stays local.`,
        )
      )
        return;
      host.change((p) => {
        const target = p.tracks.find((t) => t.id === track.id)!;
        target.clips = target.clips.filter((c) => c.id !== clip.id);
      }, "Removed take");
      st.draft = st.draft.filter((r) => r.sourceClipId !== clip.id);
      st.fields.delete(clip.id);
    } else {
      const region = selection(st, clip, action === "take-promote");
      if (action === "take-select") {
        const tempo = new TempoMap(project.tempoMap);
        await host.audition(track, {
          ...clip,
          startTick: region.startTick,
          lengthTicks: region.endTick - region.startTick,
          offsetSeconds:
            clip.offsetSeconds +
            tempo.secondsBetween(clip.startTick, region.startTick),
        });
        return;
      }
      pushDraftUndo(st);
      st.draft = placeRegion(st.draft, region);
      host.status(
        "Phrase added to the draft. Create comp to keep your choices.",
      );
    }
  }
  host.render();
}

function position(meter: MeterMap, tick: number) {
  const { bar, beat, tickInBeat } = meter.barBeatAt(tick);
  return `${bar}.${beat}${tickInBeat ? "+" + tickInBeat : ""}`;
}

/** Builds a lightweight synchronized peak-envelope SVG path for a take lane waveform. */
function renderMiniPeakSvg(clip: AudioClip, tempo: TempoMap): string {
  const buf = samples.get(clip.audioId);
  if (!buf || !buf.length) {
    return '<span class="take-wave-empty" aria-label="Audio peaks loading or unavailable">Peaks unavailable</span>';
  }
  const ch = buf.getChannelData(0);
  const durSec = tempo.secondsBetween(clip.startTick, clip.startTick + clip.lengthTicks);
  const startSample = Math.max(0, Math.floor(clip.offsetSeconds * buf.sampleRate));
  const endSample = Math.min(ch.length, Math.floor((clip.offsetSeconds + durSec) * buf.sampleRate));
  const span = Math.max(1, endSample - startSample);
  const buckets = 96;
  const ptsTop: string[] = [];
  const ptsBot: string[] = [];
  for (let b = 0; b < buckets; b++) {
    const s0 = startSample + Math.floor((b / buckets) * span);
    const s1 = Math.max(s0 + 1, startSample + Math.floor(((b + 1) / buckets) * span));
    let peak = 0;
    const step = Math.max(1, Math.floor((s1 - s0) / 32));
    for (let i = s0; i < s1 && i < ch.length; i += step) {
      const a = Math.abs(ch[i]);
      if (a > peak) peak = a;
    }
    const x = ((b / (buckets - 1)) * 100).toFixed(2);
    const h = Math.max(1.5, peak * 14);
    ptsTop.push(`${x},${(16 - h).toFixed(2)}`);
    ptsBot.unshift(`${x},${(16 + h).toFixed(2)}`);
  }
  return `<svg class="take-wave-svg" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true"><polygon points="${ptsTop.join(" ")} ${ptsBot.join(" ")}" fill="currentColor" opacity="0.55"/></svg>`;
}

/** Wires pointer swipe selection on .take-lane-timeline so users can drag phrases directly on waveforms. */
export function wireTakeCompSwipe(root: HTMLElement): void {
  for (const timeline of root.querySelectorAll<HTMLElement>(".take-lane-timeline[data-clip-len]")) {
    timeline.onpointerdown = (ev) => {
      const lane = timeline.closest<HTMLElement>(".take-lane");
      if (!lane) return;
      const inEl = lane.querySelector<HTMLInputElement>("[data-in]");
      const outEl = lane.querySelector<HTMLInputElement>("[data-out]");
      const selEl = timeline.querySelector<HTMLElement>(".take-swipe-sel");
      const clipLenBeats = Number(timeline.dataset.clipLen) || 0;
      const barLeftPct = Number(timeline.dataset.barLeft) || 0;
      const barWidthPct = Number(timeline.dataset.barWidth) || 100;
      if (!inEl || !outEl || clipLenBeats <= 0 || barWidthPct <= 0) return;

      const rect = timeline.getBoundingClientRect();
      const beatAtClientX = (clientX: number) => {
        const pct = clamp(((clientX - rect.left) / Math.max(1, rect.width)) * 100, barLeftPct, barLeftPct + barWidthPct);
        const rel = (pct - barLeftPct) / barWidthPct;
        return Math.round(rel * clipLenBeats * 4) / 4; // quarter-beat snap
      };
      const anchor = beatAtClientX(ev.clientX);
      timeline.setPointerCapture?.(ev.pointerId);

      const update = (clientX: number) => {
        const cur = beatAtClientX(clientX);
        const lo = Math.min(anchor, cur);
        const hi = Math.max(anchor, cur);
        if (hi - lo >= 0.25) {
          inEl.value = String(lo);
          outEl.value = String(hi);
          if (selEl) {
            const left = barLeftPct + (lo / clipLenBeats) * barWidthPct;
            const width = ((hi - lo) / clipLenBeats) * barWidthPct;
            selEl.style.left = `${left.toFixed(3)}%`;
            selEl.style.width = `${width.toFixed(3)}%`;
            selEl.hidden = false;
          }
        }
      };

      const onMove = (m: PointerEvent) => update(m.clientX);
      const onUp = (u: PointerEvent) => {
        update(u.clientX);
        timeline.releasePointerCapture?.(u.pointerId);
        timeline.removeEventListener("pointermove", onMove);
        timeline.removeEventListener("pointerup", onUp);
        timeline.removeEventListener("pointercancel", onUp);
      };
      timeline.addEventListener("pointermove", onMove);
      timeline.addEventListener("pointerup", onUp);
      timeline.addEventListener("pointercancel", onUp);
    };
  }
}

export function renderTakeCompPanel(
  track: Track | undefined,
  starredIds: ReadonlySet<string>,
  activeTakeId?: string,
  project?: Project,
): string {
  const st = getDraftState(project?.id);
  const tracks = project?.tracks ?? (track ? [track] : []);
  const allSources = tracks.flatMap((t) =>
    t.kind !== "audio"
      ? []
      : t.clips.flatMap((c) =>
          c.kind === "audio" ? [{ track: t, clip: c }] : [],
        ),
  );
  const discardedSources = allSources.filter(({ clip }) => clip.discarded);
  const activeSources = allSources.filter(({ clip }) => !clip.discarded);
  const hiddenCount = activeSources.filter(({ clip }) => clip.hidden).length;
  const sources = st.showHidden ? activeSources : activeSources.filter(({ clip }) => !clip.hidden);

  if (!activeSources.length && !discardedSources.length) {
    return `<section class="take-comp-panel is-empty"><h2 class="take-comp-title">Vocal &amp; guitar takes</h2>
      <p>Record a pass in Live Rig or import audio. Record again from the same bar to compare performances.</p>
      <div class="take-lane-actions"><button data-act="live-rig">Live Rig</button><button data-act="import-sound">Import audio</button></div></section>`;
  }

  const meter = new MeterMap(
    project?.timeSignatures ?? [{ tick: 0, numerator: 4, denominator: 4 }],
  );
  const tempo = new TempoMap(project?.tempoMap ?? [{ tick: 0, bpm: DEFAULT_COMP_BPM }]);
  const span = (s: number, e: number) => `${position(meter, s)} – ${position(meter, e)}`;
  const start = activeSources.reduce((n, { clip: c }) => Math.min(n, c.startTick), Infinity);
  const end = activeSources.reduce((n, { clip: c }) => Math.max(n, c.startTick + c.lengthTicks), 0);
  const totalSpan = Math.max(1, end - start);
  const numbers = new Map(activeSources.map(({ clip }, i) => [clip.id, i + 1]));
  const mix = project ? resolveMixAudibility(project) : undefined;

  // Shared time-axis ruler ticks aligned with Composite + Take rows
  const rulerTicks: string[] = [];
  if (Number.isFinite(start) && end > start) {
    const stops = [0, 0.25, 0.5, 0.75, 1];
    for (const frac of stops) {
      const tick = Math.round(start + frac * totalSpan);
      const pct = (frac * 100).toFixed(2);
      const alignClass = frac === 0 ? " is-start" : frac === 1 ? " is-end" : "";
      rulerTicks.push(`<span class="take-ruler-mark${alignClass}" style="left:${pct}%">Bar ${position(meter, tick)}</span>`);
    }
  }
  const rulerHtml = rulerTicks.length
    ? `<div class="take-time-ruler" aria-hidden="true"><span class="comp-lane-label take-ruler-label">Time axis</span><div class="take-ruler-track">${rulerTicks.join("")}</div></div>`
    : "";

  // Composite lane preview bar
  const compLaneSegments = st.draft.map((r, i) => {
    const left = (100 * (r.startTick - start)) / totalSpan;
    const width = (100 * (r.endTick - r.startTick)) / totalSpan;
    const takeNum = numbers.get(r.sourceClipId) ?? "?";
    const seamMarker = i > 0 ? `<span class="comp-seam-marker" aria-hidden="true" title="Crossfade ${st.crossfadeMs} ms"></span>` : "";
    return `<span class="comp-lane-seg" style="left:${left.toFixed(3)}%;width:${width.toFixed(3)}%" title="Take ${takeNum}: Bar ${span(r.startTick, r.endTick)} · ${st.crossfadeMs}ms fade">${seamMarker}T${takeNum}</span>`;
  }).join("");

  const compRegionChips = st.draft.map((r, i) => {
    const takeNum = numbers.get(r.sourceClipId) ?? "?";
    const covering = activeSources.filter(
      ({ clip }) => clip.startTick <= r.startTick && clip.startTick + clip.lengthTicks >= r.endTick,
    );
    const swapSelect = covering.length > 1
      ? `<select class="comp-swap-select" data-act="take-swap-source" data-region="${i}" aria-label="Switch take for phrase ${i + 1}">` +
        covering.map(({ clip, track: tr }) =>
          `<option value="${escapeHtml(clip.id)}"${clip.id === r.sourceClipId ? " selected" : ""}>T${numbers.get(clip.id)} · ${escapeHtml(clip.name || tr.name)}</option>`,
        ).join("") + `</select>`
      : "";
    const seamControls = i < st.draft.length - 1
      ? `<button type="button" class="take-mini-btn" data-act="take-nudge-seam" data-region="${i}" data-delta="-120" title="Move seam earlier by 1/4 beat" aria-label="Move seam ${i + 1} earlier by 1/4 beat">◀</button>` +
        `<button type="button" class="take-mini-btn" data-act="take-nudge-seam" data-region="${i}" data-delta="120" title="Move seam later by 1/4 beat" aria-label="Move seam ${i + 1} later by 1/4 beat">▶</button>` +
        `<button type="button" class="take-mini-btn" data-act="take-audition-seam" data-tick="${r.endTick}" title="Audition seam with pre/post-roll" aria-label="Audition seam ${i + 1}">Seam ▶</button>`
      : "";
    return `<span class="comp-region-chip">
      <button type="button" data-act="take-drop" data-region="${i}" title="Remove phrase from comp draft" aria-label="Remove phrase ${i + 1} (Take ${takeNum}) from comp draft">T${takeNum} · ${span(r.startTick, r.endTick)} ×</button>
      ${swapSelect}${seamControls}
    </span>`;
  }).join("");

  const abBar = st.abIds[0] || st.abIds[1]
    ? `<div class="take-ab-bar">
        <span>A/B Compare:</span>
        <button type="button" class="take-mini-btn" data-act="take-ab-play" data-slot="A" ${st.abIds[0] ? "" : "disabled"}>Play A ${st.abIds[0] ? `(T${numbers.get(st.abIds[0]) ?? "?"})` : ""}</button>
        <button type="button" class="take-mini-btn" data-act="take-ab-play" data-slot="B" ${st.abIds[1] ? "" : "disabled"}>Play B ${st.abIds[1] ? `(T${numbers.get(st.abIds[1]) ?? "?"})` : ""}</button>
      </div>`
    : "";

  const lanes = sources
    .map(({ track: t, clip: c }) => {
      const starred = starredIds.has(c.id);
      const number = numbers.get(c.id) ?? 1;
      const displayName = c.name || t.name;
      const label = escapeHtml(displayName);
      const id = escapeHtml(c.id);
      const attrs = `data-track="${escapeHtml(t.id)}" data-clip="${id}"`;
      const length = Number((c.lengthTicks / PPQ).toFixed(5));
      const [from, to] = st.fields.get(c.id) ?? ["0", String(length)];
      const used = st.draft.some((r) => r.sourceClipId === c.id);
      const isSelected = activeTakeId === c.id;
      const isAudible = mix?.trackAudible.get(t.id) ?? (t.solo || !t.mute);
      const left = (100 * (c.startTick - start)) / totalSpan;
      const width = (100 * c.lengthTicks) / totalSpan;
      const passBadge = c.passNumber ? ` · Pass ${c.passNumber}` : "";
      const offsetBadge = c.offsetCompensationMs ? ` · ${c.offsetCompensationMs > 0 ? "+" : ""}${c.offsetCompensationMs}ms` : "";
      const abTag = st.abIds[0] === c.id ? "A" : st.abIds[1] === c.id ? "B" : "";
      const waveSvg = renderMiniPeakSvg(c, tempo);
      const audibleLabel = !isAudible
        ? t.mute ? "Track muted" : t.outputBus === "group" && project?.mixer?.group?.mute ? "Group muted" : "Not soloed"
        : mix?.returnSoloOnly ? "Returns only" : t.solo ? "Solo audible" : "Audible";
      const audibleClass = isAudible ? "take-status--ready" : "take-status--muted";
      return `<li class="take-lane${used ? " is-active" : ""}${isSelected ? " is-selected" : ""}${!isAudible ? " is-muted" : ""}${starred ? " is-starred" : ""}${c.hidden ? " is-hidden-take" : ""}" data-clip-id="${id}">
      <div class="take-lane-top">
        <div class="take-lane-identity">
          <span class="take-number">T${number}</span>
          <div class="take-lane-meta">
            <span class="take-lane-label">${label}${passBadge}${offsetBadge}</span>
            <span class="take-lane-range">Bar ${span(c.startTick, c.startTick + c.lengthTicks)} · ${length} quarter notes</span>
          </div>
        </div>
        <div class="take-lane-statuses">
          ${used ? '<span class="take-status take-status--active">In comp</span>' : ""}
          ${isSelected ? '<span class="take-status take-status--selected">Selected</span>' : ""}
          <span class="take-status ${audibleClass}">${audibleLabel}</span>
        </div>
      </div>
      <div class="take-lane-timeline-row">
        <span class="comp-lane-label take-lane-axis-label">Take ${number}</span>
        <div class="take-lane-timeline" data-clip-len="${length}" data-bar-left="${left.toFixed(3)}" data-bar-width="${width.toFixed(3)}" title="Drag across waveform to select phrase In/Out">
          <span class="take-lane-bar" style="left:${left.toFixed(3)}%;width:${width.toFixed(3)}%">${waveSvg}</span>
          <span class="take-swipe-sel" hidden></span>
        </div>
      </div>
      <div class="take-range">
        <label>In<input data-in type="number" min="0" max="${length}" step="any" value="${escapeHtml(from)}" aria-label="In for take ${number}"></label>
        <label>Out<input data-out type="number" min="0" max="${length}" step="any" value="${escapeHtml(to)}" aria-label="Out for take ${number}"></label>
        <button type="button" class="take-btn take-btn--select" data-act="take-select" ${attrs} aria-label="Audition Take ${number} (${label})">Audition</button>
        <button type="button" class="take-btn take-btn--promote" data-act="take-add" ${attrs} aria-label="Use selected range from Take ${number}">Use range</button>
      </div>
      <div class="take-lane-actions" role="group" aria-label="Take ${number} actions">
        <button type="button" class="take-btn take-btn--star" data-act="take-star" ${attrs} aria-pressed="${starred}">${starred ? "★ Starred" : "☆ Star"}</button>
        <button type="button" class="take-btn" data-act="take-promote" ${attrs}>Promote full take</button>
        <button type="button" class="take-btn" data-act="take-ab" ${attrs} aria-pressed="${Boolean(abTag)}">${abTag ? `A/B: ${abTag}` : "A/B"}</button>
        <button type="button" class="take-btn" data-act="take-rename" ${attrs}>Rename</button>
        <button type="button" class="take-btn" data-act="take-hide" ${attrs}>${c.hidden ? "Unhide" : "Hide"}</button>
        <span class="take-lane-danger-group">
          <button type="button" class="take-btn take-btn--discard" data-act="take-discard" ${attrs} aria-label="Discard Take ${number} (${label}) — recoverable">Discard T${number}</button>
          <button type="button" class="take-btn take-btn--remove" data-act="take-remove" ${attrs} aria-label="Remove Take ${number} (${label})">Remove T${number}</button>
        </span>
      </div>
    </li>`;
    })
    .join("");

  const discardedHtml = discardedSources.length
    ? `<details class="take-discarded-tray"><summary>Discarded takes (${discardedSources.length}) — recoverable</summary><ul>${discardedSources
        .map(
          ({ track: t, clip: c }) =>
            `<li><span>${escapeHtml(c.name || t.name)} · Bar ${span(c.startTick, c.startTick + c.lengthTicks)}</span><button type="button" class="take-mini-btn" data-act="take-restore" data-track="${escapeHtml(t.id)}" data-clip="${escapeHtml(c.id)}">Restore</button></li>`,
        )
        .join("")}</ul></details>`
    : "";

  const hasCompTrack = Boolean(project?.tracks.some((t) => t.isComp && t.clips.length));

  return `<section class="take-comp-panel" aria-label="Take comping">
    <div class="take-comp-header">
      <div class="take-comp-heading"><h2 class="take-comp-title">Vocal &amp; guitar takes</h2>
        <span class="take-comp-badge">${activeSources.length} clips</span>
        ${hiddenCount ? `<button type="button" class="take-mini-btn" data-act="take-toggle-hidden">${st.showHidden ? "Hide" : `Show ${hiddenCount} hidden`}</button>` : ""}
      </div>
      <p class="take-comp-subtitle">Promote a full take, then swipe or enter In/Out quarter notes to punch in phrases. Crossfades apply cleanly in playback and export; originals stay intact.</p>
      ${abBar}
    </div>
    <div class="take-draft">
      ${rulerHtml}
      <div class="comp-lane-bar-wrap" aria-label="Composite lane preview">
        <span class="comp-lane-label">Composite</span>
        <div class="comp-lane-track">${compLaneSegments || '<span class="comp-lane-empty">Select a take or drag a phrase below</span>'}</div>
      </div>
      <div class="take-actions"><strong>Comp draft</strong>
        ${compRegionChips}
      </div>
      <div class="take-actions">
        <button type="button" class="primary" data-act="take-create" ${st.draft.length ? "" : "disabled"}>Create comp</button>
        <button type="button" data-act="take-undo" ${st.undo.length ? "" : "disabled"}>Undo</button>
        <button type="button" data-act="take-redo" ${st.redo.length ? "" : "disabled"}>Redo</button>
        <button type="button" data-act="take-clear" ${st.draft.length ? "" : "disabled"}>Clear</button>
        <button type="button" data-act="take-bounce" ${st.draft.length || hasCompTrack ? "" : "disabled"} title="Render comp to a separate WAV track without replacing the editable comp">Bounce WAV</button>
        <label class="take-xfade-label">Fade
          <select data-comp-xfade aria-label="Comp crossfade milliseconds">
            <option value="0" ${st.crossfadeMs === 0 ? "selected" : ""}>0 ms</option>
            <option value="5" ${st.crossfadeMs === 5 ? "selected" : ""}>5 ms</option>
            <option value="12" ${st.crossfadeMs === 12 ? "selected" : ""}>12 ms</option>
            <option value="25" ${st.crossfadeMs === 25 ? "selected" : ""}>25 ms</option>
            <option value="50" ${st.crossfadeMs === 50 ? "selected" : ""}>50 ms</option>
          </select>
        </label>
        <label class="take-xfade-label">Curve
          <select data-comp-curve aria-label="Comp crossfade curve">
            <option value="auto" ${st.fadeCurve === "auto" ? "selected" : ""}>Auto</option>
            <option value="equal-power" ${st.fadeCurve === "equal-power" ? "selected" : ""}>Equal-power</option>
            <option value="linear" ${st.fadeCurve === "linear" ? "selected" : ""}>Linear</option>
          </select>
        </label>
        <label><input type="checkbox" data-comp-mute ${st.muteSources ? "checked" : ""}> Mute contributing tracks</label>
      </div>
      <p class="take-comp-subtitle">Create a separate editable track before saving. Original clips stay in place. Overlapping phrases use the latest selection.</p>
    </div>
    <ul class="take-lanes">${lanes}</ul>
    ${discardedHtml}
  </section>`;
}
