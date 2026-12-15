// Vocal & Guitar Take Management and Comping Utilities + Panel Renderer.
// Pure, immutable, schema-v2-safe helpers operating on Project AudioClip and Track models.
import {
  LIMITS,
  PPQ,
  type AudioClip,
  type Clip,
  type Effects,
  type Project,
  type Track,
} from "../storage/project.ts";

import { TempoMap, MeterMap } from "../audio/tempo.ts";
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
export function buildCompTrack(
  sourceTracks: readonly Track[],
  regions: readonly CompRegion[],
  compTrackId: string,
  compName?: string,
  bpm: number | TempoMap = DEFAULT_COMP_BPM,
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

    compClips.push({
      kind: "audio",
      id: clipId,
      audioId: candidate.sourceClip.audioId,
      offsetSeconds,
      startTick: effectiveStart,
      lengthTicks,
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

  return {
    id: safeTrackId,
    name: safeName,
    kind: "audio",
    instrument: "audio",
    color: inheritedColor,
    ...(inheritedFx !== undefined ? { fx: inheritedFx } : {}),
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

/** A draft is ephemeral. The finished track and every source remain editable project clips. */
let draft: CompRegion[] = [];
const fields = new Map<string, [string, string]>();
let muteSources = true;
export function resetCompDraft() {
  draft = [];
  fields.clear();
  muteSources = true;
}

function selection(clip: AudioClip, full = false): CompRegion {
  const [from, to] = (!full && fields.get(clip.id)) || [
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
}

export async function takeAction(button: HTMLElement, host: TakeHost) {
  const action = button.dataset.act;
  const panel = button.closest(".take-comp-panel");
  if (!panel) return;
  for (const lane of panel.querySelectorAll<HTMLElement>(".take-lane")) {
    const from = lane.querySelector<HTMLInputElement>("[data-in]")!;
    const to = lane.querySelector<HTMLInputElement>("[data-out]")!;
    fields.set(lane.dataset.clipId!, [from.value, to.value]);
  }
  muteSources =
    !!panel.querySelector<HTMLInputElement>("[data-comp-mute]")?.checked;
  const { project, starredTakes } = host;
  if (action === "take-clear") {
    resetCompDraft();
  } else if (action === "take-drop") {
    draft.splice(Number(button.dataset.region), 1);
  } else if (action === "take-create") {
    if (!draft.length) throw Error("Choose a take or a range first.");
    const id = makeId();
    const comp = buildCompTrack(
      project.tracks,
      draft,
      id,
      "Take comp",
      new TempoMap(project.tempoMap),
    );
    if (
      comp.clips.length !== draft.length ||
      comp.clips.some(
        (c, i) =>
          c.startTick !== draft[i].startTick ||
          c.startTick + c.lengthTicks !== draft[i].endTick,
      )
    )
      throw Error(
        "A source clip changed. Clear the draft and select its ranges again.",
      );
    const used = new Set(draft.map((r) => r.sourceClipId));
    host.change((p) => {
      if (muteSources) {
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
    resetCompDraft();
    host.setSelection(id, comp.clips[0].id);
  } else {
    const source = sourceAt(project.tracks, button.dataset.clip ?? "");
    if (!source) throw Error("Select an existing audio clip.");
    const { track, clip } = source;
    if (action === "take-star") {
      if (starredTakes.has(clip.id)) starredTakes.delete(clip.id);
      else starredTakes.add(clip.id);
    } else if (action === "take-remove") {
      if (
        !confirm(
          "Remove this clip from the arrangement and comp draft? The original recording stays local.",
        )
      )
        return;
      host.change((p) => {
        const target = p.tracks.find((t) => t.id === track.id)!;
        target.clips = target.clips.filter((c) => c.id !== clip.id);
      }, "Removed take");
      draft = draft.filter((r) => r.sourceClipId !== clip.id);
      fields.delete(clip.id);
    } else {
      const region = selection(clip, action === "take-promote");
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
      draft = placeRegion(draft, region);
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

export function renderTakeCompPanel(
  track: Track | undefined,
  starredIds: ReadonlySet<string>,
  activeTakeId?: string,
  project?: Project,
): string {
  const tracks = project?.tracks ?? (track ? [track] : []);
  const sources = tracks.flatMap((t) =>
    t.kind !== "audio"
      ? []
      : t.clips.flatMap((c) =>
          c.kind === "audio" ? [{ track: t, clip: c }] : [],
        ),
  );
  if (!sources.length) {
    return `<section class="take-comp-panel is-empty"><h2 class="take-comp-title">Vocal &amp; guitar takes</h2>
      <p>Record a pass in Live Rig or import audio. Record again from the same bar to compare performances.</p>
      <div class="take-lane-actions"><button data-act="live-rig">Live Rig</button><button data-act="import-sound">Import audio</button></div></section>`;
  }
  const meter = new MeterMap(
    project?.timeSignatures ?? [{ tick: 0, numerator: 4, denominator: 4 }],
  );
  const span = (start: number, end: number) =>
    `${position(meter, start)} – ${position(meter, end)}`;
  const start = sources.reduce(
    (n, { clip: c }) => Math.min(n, c.startTick),
    Infinity,
  );
  const end = sources.reduce(
    (n, { clip: c }) => Math.max(n, c.startTick + c.lengthTicks),
    0,
  );
  const numbers = new Map(sources.map(({ clip }, i) => [clip.id, i + 1]));
  const lanes = sources
    .map(({ track: t, clip: c }, i) => {
      const starred = starredIds.has(c.id);
      const number = i + 1;
      const label = escapeHtml(t.name);
      const id = escapeHtml(c.id);
      const attrs = `data-track="${escapeHtml(t.id)}" data-clip="${id}"`;
      const length = Number((c.lengthTicks / PPQ).toFixed(5));
      const [from, to] = fields.get(c.id) ?? ["0", String(length)];
      const used = draft.some((r) => r.sourceClipId === c.id);
      const left = (100 * (c.startTick - start)) / (end - start);
      const width = (100 * c.lengthTicks) / (end - start);
      return `<li class="take-lane${used ? " is-active" : ""}${starred ? " is-starred" : ""}" data-clip-id="${id}">
      <div class="take-lane-top">
        <div class="take-lane-identity">
          <span class="take-number">T${number}</span>
          <div class="take-lane-meta">
            <span class="take-lane-label">${label}</span>
            <span class="take-lane-range">Bar ${span(c.startTick, c.startTick + c.lengthTicks)} · ${length} quarter notes</span>
          </div>
        </div>
        <span class="take-status">${used ? "In draft" : activeTakeId === c.id ? "Selected" : t.mute ? "Track muted" : "Ready"}</span>
      </div>
      <div class="take-lane-timeline" aria-hidden="true"><span class="take-lane-bar" style="left:${left.toFixed(3)}%;width:${width.toFixed(3)}%"></span></div>
      <div class="take-range">
        <label>In<input data-in type="number" min="0" max="${length}" step="any" value="${escapeHtml(from)}" aria-label="In for take ${number}"></label>
        <label>Out<input data-out type="number" min="0" max="${length}" step="any" value="${escapeHtml(to)}" aria-label="Out for take ${number}"></label>
        <button type="button" class="take-btn take-btn--select" data-act="take-select" ${attrs}>Audition</button>
        <button type="button" class="take-btn take-btn--promote" data-act="take-add" ${attrs}>Use range</button>
      </div>
      <div class="take-lane-actions" role="group" aria-label="Take ${number} actions">
        <button type="button" class="take-btn take-btn--star" data-act="take-star" ${attrs} aria-pressed="${starred}">${starred ? "★ Starred" : "☆ Star"}</button>
        <button type="button" class="take-btn" data-act="take-promote" ${attrs}>Promote full take</button>
        <button type="button" class="take-btn take-btn--remove" data-act="take-remove" ${attrs}>Remove</button>
      </div>
    </li>`;
    })
    .join("");
  return `<section class="take-comp-panel" aria-label="Take comping">
    <div class="take-comp-header">
      <div class="take-comp-heading"><h2 class="take-comp-title">Vocal &amp; guitar takes</h2>
        <span class="take-comp-badge">${sources.length} clips</span>
      </div>
      <p class="take-comp-subtitle">Promote a full take, then replace phrases from other tracks. In and Out count quarter notes from each clip’s start. Audition plays only that range. Stop ends playback.</p>
    </div>
    <div class="take-draft">
      <div class="take-actions"><strong>Comp draft</strong>
        ${draft.map((r, i) => `<button data-act="take-drop" data-region="${i}" title="Remove phrase">T${numbers.get(r.sourceClipId) ?? "?"} · ${span(r.startTick, r.endTick)} ×</button>`).join("")}
      </div>
      <div class="take-actions">
        <button class="primary" data-act="take-create" ${draft.length ? "" : "disabled"}>Create comp</button>
        <button data-act="take-clear" ${draft.length ? "" : "disabled"}>Clear</button>
        <label><input type="checkbox" data-comp-mute ${muteSources ? "checked" : ""}> Mute contributing tracks</label>
      </div>
      <p class="take-comp-subtitle">Create a separate editable track before saving. Original clips stay in place. Overlapping phrases use the latest selection.</p>
    </div>
    <ul class="take-lanes">${lanes}</ul>
  </section>`;
}
