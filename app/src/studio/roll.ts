// Precision Piano Roll & Velocity Editor with pinned keys/ruler, scale & chord-tone shading,
// chromatic/scale/used folding, read-only ghost track overlay, draw/select/erase/audition tools,
// marquee box select, left/right resize, velocity ramp, numeric inspector, and previewable
// non-drifting Quantize/Swing/Humanize panel.

import { LIMITS, PPQ, type MidiClip, type Note, type Project, type Track } from "../storage/project.ts";
import { MeterMap } from "../audio/tempo.ts";
import { WebAudioSink } from "../audio/webAudioSink.ts";
import {
  chordTonesAtTick,
  resolveSamePitchCollisions,
  scalePitchClasses,
  snapPitchToScale,
  spellPitchInKey,
  transformMidiClip,
  type QuantizeTransformOptions,
  type QuantizeTransformStats,
} from "./dawTools.ts";
import { SNAP_OPTIONS, type SnapMode } from "./arrangementCoord.ts";

export type RollTool = "draw" | "select" | "erase" | "audition";
export type PitchFoldMode = "chromatic" | "scale" | "used";
export type ClipEdgePolicy = "clamp" | "extend";

export interface RollQuantizeState {
  open: boolean;
  originalClip: MidiClip;
  gridTicks: number;
  strength: number; // 0..100
  quantizeOnset: boolean;
  quantizeDuration: boolean;
  scope: "all" | "selected";
  swingPercent: number; // 50..67
  humanizeTimingTicks: number; // 0..30
  humanizeVelocityPct: number; // 0..25
  seed: number;
  previewClip: MidiClip;
  stats: QuantizeTransformStats;
}

export interface Grid {
  step: number;
  snapStep?: number;
  page: number;
  octave: number;
  velocity: number;
  length: number;
  clip: MidiClip;
  track: Track;
  key?: string;
  mode?: "major" | "minor";
  project?: Project;
  playheadTick?: number;
  loop?: { enabled: boolean; startTick: number; endTick: number };
  snapMode?: SnapMode;
  tool?: RollTool;
  foldMode?: PitchFoldMode;
  highlightScale?: boolean;
  ghostTrackId?: string;
  selectedNotes?: ReadonlySet<number>;
  quantizeState?: RollQuantizeState | null;
  edgePolicy?: ClipEdgePolicy;
}

export interface RollControllerCallbacks {
  commit: (clip: MidiClip, message: string) => void;
  onStateChange?: (patch: Partial<{
    tool: RollTool;
    foldMode: PitchFoldMode;
    highlightScale: boolean;
    ghostTrackId: string;
    selectedNotes: Set<number>;
    snapMode: SnapMode;
    edgePolicy: ClipEdgePolicy;
    quantizeState: RollQuantizeState | null;
  }>) => void;
  onAudition?: (pitch: number, velocity: number, track: Track) => void;
  error?: (message: string) => void;
}

const DRUM_ROWS: readonly [number, string][] = [
  [36, "Kick"],
  [38, "Snare"],
  [37, "Rim"],
  [39, "Clap"],
  [42, "Closed Hat"],
  [46, "Open Hat"],
  [45, "Mid Tom"],
  [49, "Crash"],
  [51, "Ride"],
];

const BLACK_PCS = new Set([1, 3, 6, 8, 10]);

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function buildQuantizeState(
  clip: MidiClip,
  base: Partial<Omit<RollQuantizeState, "open" | "originalClip" | "previewClip" | "stats">>,
  selectedIndices?: ReadonlySet<number>,
): RollQuantizeState {
  const originalClip: MidiClip = { ...clip, notes: clip.notes.map((n) => ({ ...n })) };
  const gridTicks = base.gridTicks ?? 120;
  const strength = base.strength ?? 100;
  const quantizeOnset = base.quantizeOnset ?? true;
  const quantizeDuration = base.quantizeDuration ?? false;
  const scope = base.scope ?? (selectedIndices && selectedIndices.size > 0 ? "selected" : "all");
  const swingPercent = base.swingPercent ?? 50;
  const humanizeTimingTicks = base.humanizeTimingTicks ?? 0;
  const humanizeVelocityPct = base.humanizeVelocityPct ?? 0;
  const seed = base.seed ?? 1;
  const opts: QuantizeTransformOptions = {
    gridTicks,
    strength: strength / 100,
    quantizeOnset,
    quantizeDuration,
    swingPercent,
    humanizeTimingTicks,
    humanizeVelocitySpread: humanizeVelocityPct / 100,
    seed,
    selectedIndices: scope === "selected" ? selectedIndices : undefined,
  };
  const { clip: previewClip, stats } = transformMidiClip(originalClip, opts);
  return {
    open: true,
    originalClip,
    gridTicks,
    strength,
    quantizeOnset,
    quantizeDuration,
    scope,
    swingPercent,
    humanizeTimingTicks,
    humanizeVelocityPct,
    seed,
    previewClip,
    stats,
  };
}

export function recomputeQuantizeState(
  state: RollQuantizeState,
  patch: Partial<Omit<RollQuantizeState, "open" | "originalClip" | "previewClip" | "stats">>,
  selectedIndices?: ReadonlySet<number>,
): RollQuantizeState {
  const next = { ...state, ...patch };
  const { clip: previewClip, stats } = transformMidiClip(state.originalClip, {
    gridTicks: next.gridTicks,
    strength: next.strength / 100,
    quantizeOnset: next.quantizeOnset,
    quantizeDuration: next.quantizeDuration,
    swingPercent: next.swingPercent,
    humanizeTimingTicks: next.humanizeTimingTicks,
    humanizeVelocitySpread: next.humanizeVelocityPct / 100,
    seed: next.seed,
    selectedIndices: next.scope === "selected" ? selectedIndices : undefined,
  });
  return { ...next, previewClip, stats };
}

function visibleRows(g: Grid): Array<[number, string]> {
  const c = g.quantizeState?.open ? g.quantizeState.previewClip : g.clip;
  if (g.track.kind === "drum") {
    const map = new Map<number, string>(DRUM_ROWS);
    // Keep any extra/unsupported pitches visible & editable!
    for (const n of c.notes) {
      if (!map.has(n.pitch)) map.set(n.pitch, `Perc ${n.pitch}`);
    }
    return [...map.entries()];
  }
  const key = g.key ?? "C";
  const mode = g.mode ?? "major";
  const scale = scalePitchClasses(key, mode);
  const used = new Set<number>(c.notes.map((n) => n.pitch));
  const fold = g.foldMode ?? "chromatic";
  const low = Math.max(0, (g.octave + 1) * 12);
  const high = Math.min(127, low + 23);

  const pitches: number[] = [];
  if (fold === "used") {
    const sorted = [...used].sort((a, b) => b - a);
    if (sorted.length) {
      for (const p of sorted) pitches.push(p);
    } else {
      for (let p = high; p >= low; p--) pitches.push(p);
    }
  } else {
    // Include all used notes outside the octave window too if folded to scale, else standard 2-octave range
    const minP = used.size ? Math.min(low, ...used) : low;
    const maxP = used.size ? Math.max(high, ...used) : high;
    const startP = fold === "scale" ? maxP : high;
    const endP = fold === "scale" ? minP : low;
    for (let p = startP; p >= endP; p--) {
      if (fold === "chromatic" || scale.has(p % 12) || used.has(p)) {
        pitches.push(p);
      }
    }
  }
  return pitches.map((p) => [p, spellPitchInKey(p, key, mode)]);
}

function snapTicksForMode(mode: SnapMode | undefined, fallbackStep: number): number {
  switch (mode) {
    case "off": return 1;
    case "bar": return PPQ * 4;
    case "beat":
    case "1/4": return PPQ;
    case "1/8": return PPQ / 2;
    case "1/16": return PPQ / 4;
    case "1/8T": return PPQ / 3;
    case "1/16T": return PPQ / 6;
    default: return Math.max(1, fallbackStep);
  }
}

export function renderRoll(g: Grid): string {
  const c = g.quantizeState?.open ? g.quantizeState.previewClip : g.clip;
  const t = g.track;
  const step = Math.max(60, g.step);
  const pages = Math.max(1, Math.ceil(c.lengthTicks / (step * 16)));
  const page = Math.max(0, Math.min(g.page, pages - 1));
  const pageStart = page * step * 16;
  const pageTicks = step * 16;
  const pageEnd = pageStart + pageTicks;

  const key = g.key ?? "C";
  const mode = g.mode ?? "major";
  const highlightScale = g.highlightScale !== false;
  const rootPc = scalePitchClasses(key, mode).values().next().value ?? 0;
  const scalePcs = scalePitchClasses(key, mode);
  const tool: RollTool = g.tool ?? "draw";
  const foldMode: PitchFoldMode = g.foldMode ?? "chromatic";
  const edgePolicy: ClipEdgePolicy = g.edgePolicy ?? "clamp";
  const selectedNotes = g.selectedNotes ?? new Set<number>();

  // Meter-aware clip range & playhead readout
  const sigs = g.project?.timeSignatures ?? [{ tick: 0, numerator: 4, denominator: 4 }];
  const meter = new MeterMap(sigs);
  const startBB = meter.barBeatAt(c.startTick);
  const endBB = meter.barBeatAt(c.startTick + c.lengthTicks);
  const phTick = g.playheadTick ?? 0;
  const phBB = meter.barBeatAt(phTick);
  const phRel = phTick - c.startTick;
  const phPct = phRel >= pageStart && phRel <= pageEnd ? ((phRel - pageStart) / pageTicks) * 100 : -1;

  // Per-column chord tones from Studio chord tracks
  const colChords = Array.from({ length: 16 }, (_, col) =>
    g.project ? chordTonesAtTick(g.project, c.startTick + pageStart + col * step) : null,
  );

  // Ghost track overlay notes (read-only)
  const ghostTrack = g.ghostTrackId && g.project
    ? g.project.tracks.find((tr) => tr.id === g.ghostTrackId && tr.id !== t.id && tr.kind === "midi")
    : undefined;
  const ghostNotesByPitch = new Map<number, Array<{ leftPct: number; widthPct: number }>>();
  if (ghostTrack) {
    for (const gc of ghostTrack.clips) {
      if (gc.kind !== "midi") continue;
      for (const gn of gc.notes) {
        const relStart = gc.startTick + gn.tick - c.startTick;
        const relEnd = relStart + gn.durationTicks;
        if (relEnd <= pageStart || relStart >= pageEnd) continue;
        const clampedStart = Math.max(pageStart, relStart);
        const clampedEnd = Math.min(pageEnd, relEnd);
        const arr = ghostNotesByPitch.get(gn.pitch) ?? [];
        arr.push({
          leftPct: ((clampedStart - pageStart) / pageTicks) * 100,
          widthPct: Math.max(1.5, ((clampedEnd - clampedStart) / pageTicks) * 100),
        });
        ghostNotesByPitch.set(gn.pitch, arr);
      }
    }
  }

  // Note bucketing for cells (preserves existing data-note="0" test contract while rendering overlay bars for precision)
  const rows = visibleRows(g);
  const rowNotes = new Map<number, Array<{ idx: number; note: Note }>>();
  const cellNoteIdx = new Map<string, number>();
  c.notes.forEach((n, idx) => {
    const arr = rowNotes.get(n.pitch) ?? [];
    arr.push({ idx, note: n });
    rowNotes.set(n.pitch, arr);
    const col = Math.floor((n.tick - pageStart) / step);
    if (col >= 0 && col < 16) {
      const k = `${n.pitch}:${col}`;
      if (!cellNoteIdx.has(k)) cellNoteIdx.set(k, idx);
    }
  });

  // Selected note numeric inspector
  const primaryIdx = selectedNotes.size ? [...selectedNotes][0] : -1;
  const primaryNote = primaryIdx >= 0 && primaryIdx < c.notes.length ? c.notes[primaryIdx] : null;

  // Context header bar (Track, Range, Sound, Key, Loop, Playhead)
  const loopLabel = g.loop?.enabled ? "Loop On" : "Loop Off";
  const contextHeader =
    `<div class="roll-context-bar">` +
    `<span class="roll-ctx-chip"><strong>${esc(t.name)}</strong> · ${esc(t.instrument)}</span>` +
    `<span class="roll-ctx-chip">B${startBB.bar}:${startBB.beat} → B${endBB.bar}:${endBB.beat}</span>` +
    `<span class="roll-ctx-chip">${esc(key)} ${esc(mode)}</span>` +
    `<span class="roll-ctx-chip">${loopLabel}</span>` +
    `<span class="roll-ctx-chip roll-ctx-pos">Pos B${phBB.bar}:${phBB.beat}</span>` +
    (ghostTrack ? `<span class="roll-ctx-chip roll-ctx-ghost">Ghost: ${esc(ghostTrack.name)} (read-only)</span>` : "") +
    `</div>`;

  // Tool & View Controls
  const snapOptionsHtml = SNAP_OPTIONS.map(
    (o) => `<option value="${o.mode}"${o.mode === (g.snapMode ?? "1/16") ? " selected" : ""}>${esc(o.shortLabel)}</option>`,
  ).join("");

  const ghostOptionsHtml = (g.project?.tracks ?? [])
    .filter((tr) => tr.id !== t.id && tr.kind === "midi")
    .map((tr) => `<option value="${esc(tr.id)}"${tr.id === g.ghostTrackId ? " selected" : ""}>${esc(tr.name)}</option>`)
    .join("");

  const toolButtons = (["draw", "select", "erase", "audition"] as const)
    .map((tl) => {
      const labels: Record<RollTool, string> = { draw: "Draw", select: "Select", erase: "Erase", audition: "Audition" };
      return `<button type="button" data-act="roll-tool" data-tool="${tl}" aria-pressed="${tool === tl}">${labels[tl]}</button>`;
    })
    .join("");

  const gridSelectHtml =
    `<label>Grid <select id="grid">` +
    [[60, "1/32"], [80, "1/16T"], [120, "1/16"], [160, "1/8T"], [240, "1/8"], [480, "1/4"]]
      .map(([v, l]) => `<option value="${v}"${step === v ? " selected" : ""}>${l}</option>`)
      .join("") +
    `</select></label>`;

  const drumOrMelodyCtrls =
    t.kind === "drum"
      ? `<label>Swing <input id="swing" type="range" min="50" max="67" value="58"></label><button type="button" data-act="swing">Apply swing</button>`
      : `<label>Oct <select id="octave">${[1, 2, 3, 4, 5, 6]
          .map((o) => `<option value="${o}"${g.octave === o ? " selected" : ""}>C${o}</option>`)
          .join("")}</select></label>` +
        `<label>Len <select id="note-length">${[1, 2, 4, 8]
          .map((n) => `<option value="${n}"${g.length === n ? " selected" : ""}>${n}×grid</option>`)
          .join("")}</select></label>` +
        `<label>Vel <input id="velocity" type="range" min="1" max="127" value="${g.velocity}"><span>${g.velocity}</span></label>` +
        `<label>View <select id="roll-fold">` +
        `<option value="chromatic"${foldMode === "chromatic" ? " selected" : ""}>All chromatic</option>` +
        `<option value="scale"${foldMode === "scale" ? " selected" : ""}>Fold to scale</option>` +
        `<option value="used"${foldMode === "used" ? " selected" : ""}>Fold to used</option>` +
        `</select></label>` +
        `<button type="button" data-act="roll-highlight" aria-pressed="${highlightScale}" title="Toggle visual scale & chord-tone shading (does not alter pitches)">Scale Shade</button>` +
        `<button type="button" data-act="roll-snap-scale" title="Explicit pitch correction: snap selected (or all) notes to ${esc(key)} ${esc(mode)}">Snap to Scale</button>` +
        (ghostOptionsHtml
          ? `<label>Ghost <select id="roll-ghost"><option value="">None</option>${ghostOptionsHtml}</select></label>`
          : "");

  const topControls =
    `<div class="inline roll-controls-bar">` +
    `<span class="segmented" role="group" aria-label="Piano roll tools">${toolButtons}</span>` +
    gridSelectHtml +
    `<label>Snap <select id="roll-snap" title="Hold Alt while dragging to bypass snap">${snapOptionsHtml}</select></label>` +
    `<label>Edge <select id="roll-edge" title="Clip edge behavior when moving/resizing notes">` +
    `<option value="clamp"${edgePolicy === "clamp" ? " selected" : ""}>Clamp</option>` +
    `<option value="extend"${edgePolicy === "extend" ? " selected" : ""}>Extend clip</option>` +
    `</select></label>` +
    drumOrMelodyCtrls +
    (pages > 1
      ? `<button type="button" data-act="page" data-dir="-1"${page <= 0 ? " disabled" : ""}>‹</button>` +
        `<span class="roll-page-label">Pg ${page + 1}/${pages}</span>` +
        `<button type="button" data-act="page" data-dir="1"${page >= pages - 1 ? " disabled" : ""}>›</button>`
      : "") +
    `</div>`;

  // DAW Quick Toolbar (preserves data-act="quantize", "humanize", "midi-transpose")
  const dawToolbar =
    `<div class="daw-toolbar" role="toolbar" aria-label="MIDI clip tools">` +
    `<div class="daw-toolbar-group">` +
    `<button type="button" class="daw-quantize-btn" data-act="roll-q-toggle" aria-pressed="${Boolean(g.quantizeState?.open)}" title="Open previewable Quantize, Swing & Humanize panel">Quantize Panel…</button>` +
    `<button type="button" class="daw-quantize-btn" data-act="quantize" title="Quick quantize to current grid">Quantize</button>` +
    `<button type="button" class="daw-humanize-btn" data-act="humanize" title="Quick humanize timing & velocity">Humanize</button>` +
    `<button type="button" data-act="roll-dup-notes" ${selectedNotes.size ? "" : "disabled"} title="Duplicate selected notes (Cmd/Ctrl+D)">Dup Notes</button>` +
    `<button type="button" data-act="roll-del-notes" ${selectedNotes.size ? "" : "disabled"} title="Delete selected notes (Delete)">Del Notes</button>` +
    `</div>` +
    (t.kind !== "drum"
      ? `<div class="daw-toolbar-group">` +
        `<span class="daw-toolbar-label">Transpose</span>` +
        `<button type="button" class="daw-transpose-btn" data-act="midi-transpose" data-semitones="-12">−12</button>` +
        `<button type="button" class="daw-transpose-btn" data-act="midi-transpose" data-semitones="-1">−1</button>` +
        `<button type="button" class="daw-transpose-btn" data-act="midi-transpose" data-semitones="1">+1</button>` +
        `<button type="button" class="daw-transpose-btn" data-act="midi-transpose" data-semitones="12">+12</button>` +
        `</div>`
      : "") +
    `</div>`;

  // Previewable Non-Drifting Quantize Panel
  const qs = g.quantizeState?.open ? g.quantizeState : null;
  const quantizePanel = qs
    ? `<div class="roll-quantize-panel" role="region" aria-label="Previewable Quantize, Swing and Humanize">` +
      `<div class="rq-row">` +
      `<label>Grid <select id="rq-grid">` +
      [[0, "Off"], [60, "1/32"], [80, "1/16T"], [120, "1/16"], [160, "1/8T"], [240, "1/8"], [480, "1/4"]]
        .map(([v, l]) => `<option value="${v}"${qs.gridTicks === v ? " selected" : ""}>${l}</option>`)
        .join("") +
      `</select></label>` +
      `<label>Strength <input id="rq-strength" type="range" min="0" max="100" value="${qs.strength}"><span>${qs.strength}%</span></label>` +
      `<label class="rq-chk"><input id="rq-onset" type="checkbox"${qs.quantizeOnset ? " checked" : ""}> Onset</label>` +
      `<label class="rq-chk"><input id="rq-dur" type="checkbox"${qs.quantizeDuration ? " checked" : ""}> Duration</label>` +
      `<label>Scope <select id="rq-scope">` +
      `<option value="all"${qs.scope === "all" ? " selected" : ""}>Whole clip</option>` +
      `<option value="selected"${qs.scope === "selected" ? " selected" : ""}>Selected (${selectedNotes.size})</option>` +
      `</select></label>` +
      `</div>` +
      `<div class="rq-row">` +
      `<label>Swing <input id="rq-swing" type="range" min="50" max="67" value="${qs.swingPercent}"><span>${qs.swingPercent === 50 ? "Straight" : qs.swingPercent + "%"}</span></label>` +
      `<label>Humanize Time <input id="rq-htime" type="range" min="0" max="30" value="${qs.humanizeTimingTicks}"><span>±${qs.humanizeTimingTicks}t</span></label>` +
      `<label>Humanize Vel <input id="rq-hvel" type="range" min="0" max="25" value="${qs.humanizeVelocityPct}"><span>±${qs.humanizeVelocityPct}%</span></label>` +
      `<label>Seed <input id="rq-seed" type="number" min="1" max="9999" value="${qs.seed}" style="width:64px"></label>` +
      `</div>` +
      `<div class="rq-footer">` +
      `<span class="rq-hint">Preview: <strong>${qs.stats.movedCount}/${qs.stats.affectedCount}</strong> notes changed · avg <strong>±${qs.stats.avgDeltaTicks}t</strong> · max <strong>±${qs.stats.maxDeltaTicks}t</strong> (original snapshot preserved)</span>` +
      `<div class="rq-actions">` +
      `<button type="button" data-act="roll-q-cancel">Cancel</button>` +
      `<button type="button" class="primary" data-act="roll-q-apply">Apply (1 Undo)</button>` +
      `</div></div></div>`
    : "";

  // Numeric Note Inspector (accessible non-drag editing)
  const primaryBb = primaryNote ? meter.barBeatAt(c.startTick + primaryNote.tick) : null;
  const numericInspector = primaryNote
    ? `<div class="roll-num-inspector" role="region" aria-label="Selected note numeric inspector">` +
      `<span class="rni-title">Note #${primaryIdx + 1} · ${esc(spellPitchInKey(primaryNote.pitch, key, mode))} · B${primaryBb!.bar}:${primaryBb!.beat} · Len ${primaryNote.durationTicks}t · Vel ${primaryNote.velocity}</span>` +
      `<label>Pitch <input id="rni-pitch" type="number" min="0" max="127" value="${primaryNote.pitch}"></label>` +
      `<label>Tick <input id="rni-tick" type="number" min="0" max="${c.lengthTicks - 1}" step="${Math.min(step, 60)}" value="${primaryNote.tick}"></label>` +
      `<label>Length <input id="rni-dur" type="number" min="1" max="${LIMITS.maxTick}" step="${Math.min(step, 60)}" value="${primaryNote.durationTicks}"></label>` +
      `<label>Vel <input id="rni-vel" type="number" min="1" max="127" value="${primaryNote.velocity}"></label>` +
      `</div>`
    : "";

  // Ruler header row (sticky)
  const rulerCols = Array.from({ length: 16 }, (_, col) => {
    const abs = c.startTick + pageStart + col * step;
    const bb = meter.barBeatAt(abs);
    const isBeat = (pageStart + col * step) % PPQ === 0;
    const ch = colChords[col];
    const showChord = ch && (col === 0 || colChords[col - 1]?.symbol !== ch.symbol);
    return (
      `<span class="stepnum${isBeat ? " is-beat" : ""}">` +
      (bb.beat === 1 && isBeat ? `<b>B${bb.bar}</b>` : isBeat ? `${bb.beat}` : "·") +
      (showChord ? `<em class="roll-ruler-chord">${esc(ch.symbol)}</em>` : "") +
      `</span>`
    );
  }).join("");

  // Choose a single roving keyboard entry cell (tabindex="0") inside the grid
  const rovingPitch = primaryNote && rows.some(([p]) => p === primaryNote.pitch)
    ? primaryNote.pitch
    : (rows[Math.floor(rows.length / 2)]?.[0] ?? rows[0]?.[0] ?? 60);
  const rovingCol = primaryNote && primaryNote.tick >= pageStart && primaryNote.tick < pageEnd
    ? Math.max(0, Math.min(15, Math.floor((primaryNote.tick - pageStart) / step)))
    : 0;

  // Pitch rows with pinned piano key + 16 step cells + positioned note bars + ghost bars
  const rowsHtml = rows
    .map(([pitch, label]) => {
      const pc = pitch % 12;
      const isC = t.kind !== "drum" && pc === 0;
      const isRoot = t.kind !== "drum" && highlightScale && pc === rootPc;
      const inScale = t.kind !== "drum" && highlightScale && scalePcs.has(pc);
      const isBlack = t.kind !== "drum" && BLACK_PCS.has(pc);
      const scaleCls = t.kind === "drum" || !highlightScale
        ? ""
        : isRoot
          ? " scale-root"
          : inScale
            ? " in-scale"
            : " out-scale";

      const cells = Array.from({ length: 16 }, (_, col) => {
        const tick = pageStart + col * step;
        const isBeat = tick % PPQ === 0;
        const ch = colChords[col];
        const isChordTone = t.kind !== "drum" && highlightScale && ch ? ch.pitchClasses.has(pc) : false;
        const nIdx = cellNoteIdx.get(`${pitch}:${col}`);
        const nAttr = nIdx !== undefined ? ` data-note="${nIdx}"` : "";
        const isRoving = pitch === rovingPitch && col === rovingCol;
        return (
          `<button type="button" class="roll-cell${isBeat ? " beat" : ""}${isBlack ? " is-black-row" : ""}${scaleCls}${isChordTone ? " chord-tone" : ""}" ` +
          `data-cell="1" data-pitch="${pitch}" data-tick="${tick}" data-col="${col}"${nAttr} tabindex="${isRoving ? "0" : "-1"}" aria-label="${esc(label)} tick ${tick}"></button>`
        );
      }).join("");

      const ghosts = (ghostNotesByPitch.get(pitch) ?? [])
        .map(
          (gn) =>
            `<span class="roll-ghost-note" style="left:${gn.leftPct.toFixed(2)}%;width:${gn.widthPct.toFixed(2)}%" aria-hidden="true"></span>`,
        )
        .join("");

      const notesInRow = (rowNotes.get(pitch) ?? [])
        .filter(({ note }) => note.tick + note.durationTicks > pageStart && note.tick < pageEnd)
        .map(({ idx, note }) => {
          const leftPct = Math.max(0, ((note.tick - pageStart) / pageTicks) * 100);
          const rightPct = Math.min(100, ((note.tick + note.durationTicks - pageStart) / pageTicks) * 100);
          const rawWidthPct = Math.max(1.25, rightPct - leftPct);
          const isShort = rawWidthPct < 7.5 || note.durationTicks < step;
          const isSel = selectedNotes.has(idx);
          const velPct = Math.round((note.velocity / 127) * 100);
          const nbb = meter.barBeatAt(c.startTick + note.tick);
          return (
            `<div class="roll-note${isSel ? " selected" : ""}${isShort ? " is-short" : ""}" data-roll-note="${idx}" data-note="${idx}" data-pitch="${note.pitch}" data-tick="${note.tick}" data-dur="${note.durationTicks}"${isShort ? ' data-short="1"' : ""} ` +
            `aria-selected="${isSel ? "true" : "false"}" aria-label="${esc(label)}, bar ${nbb.bar} beat ${nbb.beat}, length ${note.durationTicks} ticks, velocity ${note.velocity}" ` +
            `style="left:${leftPct.toFixed(2)}%;width:${rawWidthPct.toFixed(2)}%;--vel:${velPct}%" ` +
            `title="${esc(label)} · B${nbb.bar}:${nbb.beat} · Tick ${note.tick} · Len ${note.durationTicks}t · Vel ${note.velocity}">` +
            `<span class="roll-note-handle left" data-resize="left" aria-hidden="true"></span>` +
            `<span class="roll-note-label">${esc(label)}</span>` +
            `<span class="roll-note-handle right" data-resize="right" aria-hidden="true"></span>` +
            `</div>`
          );
        })
        .join("");

      return (
        `<div class="roll-row${isC ? " is-c" : ""}${isBlack ? " is-black-row" : ""}" data-row-pitch="${pitch}">` +
        `<button type="button" class="pitch${scaleCls}${isBlack ? " is-black" : ""}${isC ? " is-c" : ""}" tabindex="-1" data-audition="${pitch}" title="Audition ${esc(label)}">${esc(label)}</button>` +
        `<div class="roll-lane" data-pitch="${pitch}" data-page-start="${pageStart}" data-page-ticks="${pageTicks}">` +
        `<div class="roll-cells">${cells}</div>` +
        `<div class="roll-notes-layer">${ghosts}${notesInRow}</div>` +
        `</div></div>`
      );
    })
    .join("");

  // Velocity stems lane (chord fan-out for notes sharing a beat + cross-link to notes)
  const visibleVelNotes = c.notes
    .map((n, idx) => ({ idx, n }))
    .filter(({ n }) => n.tick >= pageStart && n.tick < pageEnd);
  const tickGroups = new Map<number, Array<{ idx: number; n: Note }>>();
  for (const item of visibleVelNotes) {
    const arr = tickGroups.get(item.n.tick) ?? [];
    arr.push(item);
    tickGroups.set(item.n.tick, arr);
  }
  const velStems = visibleVelNotes
    .map(({ idx, n }) => {
      const grp = tickGroups.get(n.tick) ?? [];
      const orderInGrp = grp.findIndex((x) => x.idx === idx);
      const leftPct = ((n.tick - pageStart) / pageTicks) * 100;
      const rawFan = grp.length > 1 ? Math.round((orderInGrp - (grp.length - 1) / 2) * 5) : 0;
      const fanOffsetPx = leftPct < 1 ? (grp.length > 1 ? 3 + orderInGrp * 5 : 3) : rawFan;
      const heightPct = Math.max(6, Math.round((n.velocity / 127) * 100));
      const isSel = selectedNotes.has(idx);
      const pName = spellPitchInKey(n.pitch, key, mode);
      return (
        `<div class="vel-stem${isSel ? " selected" : ""}" data-vel-note="${idx}" data-vel-pitch="${n.pitch}"${grp.length > 1 ? ` data-chord-count="${grp.length}"` : ""} ` +
        `style="left:calc(${leftPct.toFixed(2)}% + ${fanOffsetPx}px);height:${heightPct}%" ` +
        `title="${esc(pName)} · Vel ${n.velocity}" aria-label="${esc(pName)} velocity ${n.velocity}">` +
        `<span class="vel-head"></span></div>`
      );
    })
    .join("");

  const playheadStyle = phPct >= 0 ? `style="left:${phPct.toFixed(2)}%"` : `hidden style="left:0%"`;
  const playheadEl = `<div class="roll-playhead" ${playheadStyle} aria-hidden="true"></div>`;

  return (
    contextHeader +
    topControls +
    dawToolbar +
    quantizePanel +
    numericInspector +
    `<div class="roll-wrap" data-tool="${tool}" data-page-start="${pageStart}" data-page-ticks="${pageTicks}">` +
    `<div class="roll-sticky-ruler">` +
    `<span class="pitch roll-corner">Keys</span>` +
    `<div class="roll-ruler-track">${rulerCols}${playheadEl}</div>` +
    `</div>` +
    `<div class="roll-body" role="grid" aria-label="Piano roll note grid">` +
    `${rowsHtml}` +
    `<div class="roll-body-playhead-rail" aria-hidden="true">${playheadEl}</div>` +
    `<div class="roll-marquee" hidden></div>` +
    `<div class="roll-drag-hud" hidden aria-live="off"></div>` +
    `</div>` +
    `<div class="roll-vel-wrap" role="region" aria-label="Velocity lane (drag across stems to ramp velocity)">` +
    `<span class="roll-vel-label">Vel<small>Ramp</small></span>` +
    `<div class="roll-vel-lane" data-page-start="${pageStart}" data-page-ticks="${pageTicks}">${velStems}${playheadEl}</div>` +
    `</div>` +
    `</div>`
  );
}

let previewSink: WebAudioSink | undefined;
function auditionFallback(pitch: number, velocity: number, t: Track) {
  const Ctor = globalThis.AudioContext;
  if (!Ctor) return;
  previewSink ??= new WebAudioSink(new Ctor());
  void previewSink.resume().then(() => {
    const now = previewSink!.now();
    previewSink!.schedule(
      {
        kind: "note",
        tick: 0,
        durationTicks: PPQ,
        pitch,
        velocity: Math.max(1, Math.min(127, Math.round(velocity))),
        trackId: t.id,
        instrument: t.instrument,
        drum: t.kind === "drum",
        gainDb: Math.min(-6, t.gainDb),
        pan: t.pan,
        fx: t.fx,
      },
      now,
      0.28,
    );
  });
}

export function bindRoll(
  getGrid: () => Grid | undefined,
  commitOrCb: ((clip: MidiClip, message: string) => void) | RollControllerCallbacks,
  legacyError?: (message: string) => void,
): void {
  const cb: RollControllerCallbacks =
    typeof commitOrCb === "function"
      ? { commit: commitOrCb, error: legacyError }
      : commitOrCb;

  const playNote = (pitch: number, vel: number, t: Track) => {
    if (cb.onAudition) cb.onAudition(pitch, vel, t);
    else auditionFallback(pitch, vel, t);
  };

  const applyNotes = (clip: MidiClip, notes: Note[], edgePolicy: ClipEdgePolicy, msg: string) => {
    let nextLen = clip.lengthTicks;
    if (edgePolicy === "extend") {
      const maxEnd = notes.reduce((m, n) => Math.max(m, n.tick + n.durationTicks), nextLen);
      if (maxEnd > nextLen) {
        nextLen = Math.min(LIMITS.maxTick - clip.startTick, Math.ceil(maxEnd / PPQ) * PPQ);
      }
    }
    const clamped: Note[] = notes.map((n) => {
      const tick = Math.max(0, Math.min(nextLen - 1, Math.round(n.tick)));
      const durationTicks = Math.max(1, Math.min(nextLen - tick, Math.round(n.durationTicks)));
      return {
        tick,
        durationTicks,
        pitch: Math.max(0, Math.min(127, Math.round(n.pitch))),
        velocity: Math.max(1, Math.min(127, Math.round(n.velocity))),
      };
    });
    const resolved = resolveSamePitchCollisions(clamped, nextLen);
    cb.commit({ ...clip, lengthTicks: nextLen, notes: resolved }, msg);
  };

  // Click handler for audition keys, tool buttons, quantize panel actions, and note deletion/duplication
  document.addEventListener("click", (e) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;
    const g = getGrid();
    if (!g) return;

    const audBtn = target.closest<HTMLElement>("[data-audition]");
    if (audBtn) {
      const p = Number(audBtn.dataset.audition);
      if (Number.isFinite(p)) playNote(p, g.velocity, g.track);
      return;
    }

    const actBtn = target.closest<HTMLElement>("[data-act]");
    if (!actBtn) return;
    const act = actBtn.dataset.act;
    if (act === "roll-tool" && actBtn.dataset.tool) {
      cb.onStateChange?.({ tool: actBtn.dataset.tool as RollTool });
    } else if (act === "roll-highlight") {
      cb.onStateChange?.({ highlightScale: g.highlightScale === false });
    } else if (act === "roll-snap-scale") {
      const sel = g.selectedNotes && g.selectedNotes.size ? g.selectedNotes : null;
      const key = g.key ?? "C";
      const mode = g.mode ?? "major";
      const next = g.clip.notes.map((n, i) =>
        !sel || sel.has(i) ? { ...n, pitch: snapPitchToScale(n.pitch, key, mode) } : { ...n },
      );
      applyNotes(g.clip, next, g.edgePolicy ?? "clamp", `Snapped notes to ${key} ${mode}`);
    } else if (act === "roll-dup-notes") {
      const sel = g.selectedNotes;
      if (!sel || !sel.size) return;
      const chosen = [...sel].map((i) => g.clip.notes[i]).filter(Boolean);
      if (!chosen.length) return;
      const minT = Math.min(...chosen.map((n) => n.tick));
      const maxEnd = Math.max(...chosen.map((n) => n.tick + n.durationTicks));
      const span = Math.max(g.step, maxEnd - minT);
      const copies = chosen.map((n) => ({ ...n, tick: n.tick + span }));
      applyNotes(g.clip, [...g.clip.notes, ...copies], g.edgePolicy ?? "clamp", `Duplicated ${copies.length} note(s)`);
    } else if (act === "roll-del-notes") {
      const sel = g.selectedNotes;
      if (!sel || !sel.size) return;
      const remaining = g.clip.notes.filter((_, i) => !sel.has(i));
      cb.onStateChange?.({ selectedNotes: new Set() });
      applyNotes(g.clip, remaining, "clamp", `Deleted ${sel.size} note(s)`);
    } else if (act === "roll-q-toggle") {
      if (g.quantizeState?.open) {
        cb.onStateChange?.({ quantizeState: null });
      } else {
        cb.onStateChange?.({
          quantizeState: buildQuantizeState(g.clip, { gridTicks: g.step }, g.selectedNotes),
        });
      }
    } else if (act === "roll-q-cancel") {
      cb.onStateChange?.({ quantizeState: null });
    } else if (act === "roll-q-apply") {
      if (!g.quantizeState?.open) return;
      const applied = g.quantizeState.previewClip;
      cb.onStateChange?.({ quantizeState: null });
      cb.commit(applied, "Applied Quantize / Swing / Humanize");
    }
  });

  // Change/input handlers for fold, snap, ghost, edge policy, numeric inspector, and previewable quantize controls
  let formUpdating = false;
  const onFormUpdate = (e: Event) => {
    if (formUpdating) return;
    const el = e.target as HTMLInputElement | HTMLSelectElement | null;
    if (!el || !el.id) return;
    const g = getGrid();
    if (!g) return;
    formUpdating = true;
    try {

    if (el.id === "roll-fold") {
      cb.onStateChange?.({ foldMode: el.value as PitchFoldMode });
    } else if (el.id === "roll-snap") {
      cb.onStateChange?.({ snapMode: el.value as SnapMode });
    } else if (el.id === "roll-ghost") {
      cb.onStateChange?.({ ghostTrackId: el.value });
    } else if (el.id === "roll-edge") {
      cb.onStateChange?.({ edgePolicy: el.value as ClipEdgePolicy });
    } else if (el.id.startsWith("rq-") && g.quantizeState?.open) {
      const qs = g.quantizeState;
      const patch: Partial<RollQuantizeState> = {};
      if (el.id === "rq-grid") patch.gridTicks = Number(el.value);
      if (el.id === "rq-strength") patch.strength = Number(el.value);
      if (el.id === "rq-onset") patch.quantizeOnset = (el as HTMLInputElement).checked;
      if (el.id === "rq-dur") patch.quantizeDuration = (el as HTMLInputElement).checked;
      if (el.id === "rq-scope") patch.scope = el.value as "all" | "selected";
      if (el.id === "rq-swing") patch.swingPercent = Number(el.value);
      if (el.id === "rq-htime") patch.humanizeTimingTicks = Number(el.value);
      if (el.id === "rq-hvel") patch.humanizeVelocityPct = Number(el.value);
      if (el.id === "rq-seed") patch.seed = Math.max(1, Number(el.value) || 1);
      cb.onStateChange?.({ quantizeState: recomputeQuantizeState(qs, patch, g.selectedNotes) });
    } else if (el.id.startsWith("rni-") && e.type === "change") {
      const sel = g.selectedNotes;
      if (!sel || !sel.size) return;
      const idx = [...sel][0];
      const cur = g.clip.notes[idx];
      if (!cur) return;
      const next = g.clip.notes.map((n, i) => {
        if (i !== idx) return { ...n };
        const copy = { ...n };
        if (el.id === "rni-pitch") copy.pitch = Math.max(0, Math.min(127, Math.round(Number(el.value) || n.pitch)));
        if (el.id === "rni-tick") copy.tick = Math.max(0, Math.round(Number(el.value) || 0));
        if (el.id === "rni-dur") copy.durationTicks = Math.max(1, Math.round(Number(el.value) || n.durationTicks));
        if (el.id === "rni-vel") copy.velocity = Math.max(1, Math.min(127, Math.round(Number(el.value) || n.velocity)));
        return copy;
      });
      applyNotes(g.clip, next, g.edgePolicy ?? "clamp", "Updated note numerically");
    }
    } finally {
      formUpdating = false;
    }
  };
  document.addEventListener("input", onFormUpdate);
  document.addEventListener("change", onFormUpdate);

  // Pointer gesture machine on `.roll-wrap` (draw single-click, move, left/right resize, erase, box select, audition)
  // AND `.roll-vel-lane` (velocity click & drag ramp gesture).
  document.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (!target) return;
    const g = getGrid();
    if (!g) return;

    // 1. Velocity lane click / drag ramp gesture
    const velLane = target.closest<HTMLElement>(".roll-vel-lane");
    if (velLane) {
      e.preventDefault();
      const pageStart = Number(velLane.dataset.pageStart ?? 0);
      const pageTicks = Number(velLane.dataset.pageTicks ?? g.step * 16);
      const rect = velLane.getBoundingClientRect();
      const startX = e.clientX;
      const startVel = Math.max(1, Math.min(127, Math.round((1 - (e.clientY - rect.top) / Math.max(1, rect.height)) * 127)));
      const baseNotes = g.clip.notes.map((n) => ({ ...n }));
      let latestNotes = baseNotes;

      const directStem = target.closest<HTMLElement>(".vel-stem");
      const directIdx = directStem ? Number(directStem.dataset.velNote) : -1;
      if (directIdx >= 0 && baseNotes[directIdx]) {
        cb.onStateChange?.({ selectedNotes: new Set([directIdx]) });
      }
      const updateRamp = (ev: PointerEvent) => {
        const curVel = Math.max(1, Math.min(127, Math.round((1 - (ev.clientY - rect.top) / Math.max(1, rect.height)) * 127)));
        const x1 = Math.min(startX, ev.clientX);
        const x2 = Math.max(startX, ev.clientX);
        const isSingle = x2 - x1 < 6;
        const t1 = pageStart + ((x1 - rect.left) / Math.max(1, rect.width)) * pageTicks;
        const t2 = pageStart + ((x2 - rect.left) / Math.max(1, rect.width)) * pageTicks;
        latestNotes = baseNotes.map((n, i) => {
          if (isSingle) {
            if (directIdx >= 0) return i === directIdx ? { ...n, velocity: curVel } : n;
            if (Math.abs(n.tick - t1) <= g.step * 0.6) return { ...n, velocity: curVel };
            return n;
          }
          if (n.tick >= t1 && n.tick <= t2) {
            const frac = (n.tick - t1) / Math.max(1, t2 - t1);
            const vA = ev.clientX >= startX ? startVel : curVel;
            const vB = ev.clientX >= startX ? curVel : startVel;
            const v = Math.max(1, Math.min(127, Math.round(vA + (vB - vA) * frac)));
            return { ...n, velocity: v };
          }
          return n;
        });
        // Live stem visual update
        velLane.querySelectorAll<HTMLElement>(".vel-stem").forEach((stem) => {
          const i = Number(stem.dataset.velNote);
          if (latestNotes[i]) stem.style.height = `${Math.max(6, Math.round((latestNotes[i].velocity / 127) * 100))}%`;
        });
      };
      updateRamp(e);
      let cancelled = false;
      const cleanup = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onCancel);
        window.removeEventListener("keydown", onKey);
      };
      const onMove = (ev: PointerEvent) => updateRamp(ev);
      const onCancel = () => {
        cancelled = true;
        cleanup();
        cb.onStateChange?.({});
      };
      const onKey = (ev: KeyboardEvent) => {
        if (ev.key === "Escape") { ev.preventDefault(); onCancel(); }
      };
      const onUp = () => {
        cleanup();
        if (cancelled) return;
        applyNotes(g.clip, latestNotes, "clamp", "Adjusted note velocities");
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onCancel);
      window.addEventListener("keydown", onKey);
      return;
    }

    // 2. Piano roll grid interactions
    const wrap = target.closest<HTMLElement>(".roll-wrap");
    if (!wrap) return;
    if (target.closest(".pitch, .roll-sticky-ruler")) return;

    const tool: RollTool = g.tool ?? "draw";
    const snapUnit = (ev: PointerEvent) => (ev.altKey ? 1 : snapTicksForMode(g.snapMode, g.step));
    const noteEl = target.closest<HTMLElement>(".roll-note");
    const laneEl = target.closest<HTMLElement>(".roll-lane");
    if (!laneEl) return;

    const pageStart = Number(laneEl.dataset.pageStart ?? 0);
    const pageTicks = Number(laneEl.dataset.pageTicks ?? g.step * 16);
    const laneRect = laneEl.getBoundingClientRect();
    const pxToTick = (clientX: number) => pageStart + ((clientX - laneRect.left) / Math.max(1, laneRect.width)) * pageTicks;

    // Audition tool: just sound the pitch under pointer
    if (tool === "audition") {
      const p = Number(laneEl.dataset.pitch);
      if (Number.isFinite(p)) playNote(p, g.velocity, g.track);
      return;
    }

    // Erase tool: click removes note
    if (tool === "erase") {
      if (noteEl) {
        const idx = Number(noteEl.dataset.rollNote);
        const remaining = g.clip.notes.filter((_, i) => i !== idx);
        cb.onStateChange?.({ selectedNotes: new Set() });
        applyNotes(g.clip, remaining, "clamp", "Erased note");
      }
      return;
    }

    // Clicking an existing note bar (in Draw or Select mode): select, move, or left/right resize
    if (noteEl) {
      e.preventDefault();
      const idx = Number(noteEl.dataset.rollNote);
      const note = g.clip.notes[idx];
      if (!note) return;

      const resizeSide = (target.closest<HTMLElement>("[data-resize]")?.dataset.resize as "left" | "right" | undefined) ?? null;
      let nextSel = new Set(g.selectedNotes ?? []);
      if (e.metaKey || e.ctrlKey) {
        if (nextSel.has(idx)) nextSel.delete(idx);
        else nextSel.add(idx);
      } else if (!nextSel.has(idx)) {
        nextSel = new Set([idx]);
      }
      cb.onStateChange?.({ selectedNotes: nextSel });
      playNote(note.pitch, note.velocity, g.track);

      const startX = e.clientX;
      const startY = e.clientY;
      const startTickPtr = pxToTick(startX);
      const rowHeight = laneRect.height || 24;
      let dragged = false;
      let deltaTicks = 0;
      let deltaPitch = 0;

      const hud = wrap.querySelector<HTMLElement>(".roll-drag-hud");
      const origLeft = noteEl.style.left;
      const origWidth = noteEl.style.width;
      const meter = new MeterMap(g.project?.timeSignatures ?? [{ tick: 0, numerator: 4, denominator: 4 }]);
      const showHud = (p: number, tk: number, dur: number) => {
        if (!hud) return;
        const bb = meter.barBeatAt(g.clip.startTick + Math.max(0, tk));
        hud.textContent = `${spellPitchInKey(p, g.key ?? "C", g.mode ?? "major")} · B${bb.bar}:${bb.beat} · ${Math.max(0, tk)}t · Len ${dur}t`;
        hud.hidden = false;
      };
      let cancelled = false;

      const onMove = (ev: PointerEvent) => {
        if (!dragged && Math.hypot(ev.clientX - startX, ev.clientY - startY) < 4) return;
        dragged = true;
        const unit = snapUnit(ev);
        const rawDt = pxToTick(ev.clientX) - startTickPtr;
        deltaTicks = unit > 1 ? Math.round(rawDt / unit) * unit : Math.round(rawDt);
        deltaPitch = resizeSide ? 0 : -Math.round((ev.clientY - startY) / rowHeight);

        if (resizeSide === "right") {
          const newDur = Math.max(unit, note.durationTicks + deltaTicks);
          noteEl.style.width = `${Math.max(1.25, (newDur / pageTicks) * 100)}%`;
          showHud(note.pitch, note.tick, newDur);
        } else if (resizeSide === "left") {
          const newTick = Math.max(0, Math.min(note.tick + note.durationTicks - Math.max(1, unit), note.tick + deltaTicks));
          const newDur = note.tick + note.durationTicks - newTick;
          noteEl.style.left = `${((newTick - pageStart) / pageTicks) * 100}%`;
          noteEl.style.width = `${Math.max(1.25, (newDur / pageTicks) * 100)}%`;
          showHud(note.pitch, newTick, newDur);
        } else {
          const dxPx = (deltaTicks / pageTicks) * laneRect.width;
          const dyPx = -deltaPitch * rowHeight;
          wrap.querySelectorAll<HTMLElement>(".roll-note.selected").forEach((el) => {
            el.style.transform = `translate3d(${dxPx}px, ${dyPx}px, 0)`;
          });
          showHud(Math.max(0, Math.min(127, note.pitch + deltaPitch)), Math.max(0, note.tick + deltaTicks), note.durationTicks);
        }
      };

      const cleanup = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onCancel);
        window.removeEventListener("keydown", onKey);
        if (hud) hud.hidden = true;
        wrap.querySelectorAll<HTMLElement>(".roll-note.selected").forEach((el) => {
          el.style.transform = "";
        });
      };
      const onCancel = () => {
        cancelled = true;
        noteEl.style.left = origLeft;
        noteEl.style.width = origWidth;
        cleanup();
      };
      const onKey = (ev: KeyboardEvent) => {
        if (ev.key === "Escape") { ev.preventDefault(); onCancel(); }
      };
      const onUp = () => {
        cleanup();
        if (cancelled || !dragged) return; // Short click only selected/auditioned; never inserts duplicate!
        const nextNotes = g.clip.notes.map((n, i) => {
          if (resizeSide === "right" && i === idx) {
            return { ...n, durationTicks: Math.max(1, n.durationTicks + deltaTicks) };
          }
          if (resizeSide === "left" && i === idx) {
            const end = n.tick + n.durationTicks;
            const nextTick = Math.max(0, Math.min(end - 1, n.tick + deltaTicks));
            return { ...n, tick: nextTick, durationTicks: Math.max(1, end - nextTick) };
          }
          if (!resizeSide && nextSel.has(i)) {
            return {
              ...n,
              tick: Math.max(0, n.tick + deltaTicks),
              pitch: Math.max(0, Math.min(127, n.pitch + deltaPitch)),
            };
          }
          return { ...n };
        });
        applyNotes(
          g.clip,
          nextNotes,
          g.edgePolicy ?? "clamp",
          resizeSide ? "Resized note" : `Moved ${nextSel.size} note(s)`,
        );
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onCancel);
      window.addEventListener("keydown", onKey);
      return;
    }

    // Empty grid area in Select mode: Marquee Box Selection
    if (tool === "select") {
      e.preventDefault();
      const body = wrap.querySelector<HTMLElement>(".roll-body");
      const marquee = wrap.querySelector<HTMLElement>(".roll-marquee");
      if (!body || !marquee) return;
      const bRect = body.getBoundingClientRect();
      const x0 = e.clientX;
      const y0 = e.clientY;
      marquee.hidden = false;

      const onMove = (ev: PointerEvent) => {
        const left = Math.min(x0, ev.clientX) - bRect.left;
        const top = Math.min(y0, ev.clientY) - bRect.top;
        const width = Math.abs(ev.clientX - x0);
        const height = Math.abs(ev.clientY - y0);
        marquee.style.left = `${left}px`;
        marquee.style.top = `${top}px`;
        marquee.style.width = `${width}px`;
        marquee.style.height = `${height}px`;
      };
      const cleanup = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onCancel);
        window.removeEventListener("keydown", onKey);
        marquee.hidden = true;
      };
      const onCancel = () => cleanup();
      const onKey = (ev: KeyboardEvent) => {
        if (ev.key === "Escape") { ev.preventDefault(); onCancel(); }
      };
      const onUp = (ev: PointerEvent) => {
        cleanup();
        const rx1 = Math.min(x0, ev.clientX);
        const rx2 = Math.max(x0, ev.clientX);
        const ry1 = Math.min(y0, ev.clientY);
        const ry2 = Math.max(y0, ev.clientY);
        const picked = new Set<number>(ev.metaKey || ev.ctrlKey ? g.selectedNotes ?? [] : []);
        body.querySelectorAll<HTMLElement>(".roll-note").forEach((el) => {
          const r = el.getBoundingClientRect();
          if (r.right >= rx1 && r.left <= rx2 && r.bottom >= ry1 && r.top <= ry2) {
            picked.add(Number(el.dataset.rollNote));
          }
        });
        cb.onStateChange?.({ selectedNotes: picked });
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onCancel);
      window.addEventListener("keydown", onKey);
      return;
    }

    // Empty grid area in Draw mode: single click inserts ONE note; drag stretches its length (never inserts a 2nd note!)
    if (tool === "draw") {
      e.preventDefault();
      const pitch = Number(laneEl.dataset.pitch);
      if (!Number.isFinite(pitch)) return;
      const unit = snapUnit(e);
      const rawStart = pxToTick(e.clientX);
      const startTick = unit > 1 ? Math.max(0, Math.floor(rawStart / unit) * unit) : Math.max(0, Math.round(rawStart));
      const defaultDur = Math.max(unit, g.step * Math.max(1, g.length));
      let curDur = defaultDur;
      let dragged = false;
      const startX = e.clientX;
      playNote(pitch, g.velocity, g.track);

      const hud = wrap.querySelector<HTMLElement>(".roll-drag-hud");
      const notesLayer = laneEl.querySelector<HTMLElement>(".roll-notes-layer");
      const meter = new MeterMap(g.project?.timeSignatures ?? [{ tick: 0, numerator: 4, denominator: 4 }]);
      let previewEl: HTMLElement | null = null;
      let cancelled = false;
      const updatePreview = () => {
        if (notesLayer) {
          if (!previewEl) {
            previewEl = document.createElement("div");
            previewEl.className = "roll-note is-preview";
            notesLayer.appendChild(previewEl);
          }
          previewEl.style.left = `${((startTick - pageStart) / pageTicks) * 100}%`;
          previewEl.style.width = `${Math.max(1.25, (curDur / pageTicks) * 100)}%`;
        }
        if (hud) {
          const bb = meter.barBeatAt(g.clip.startTick + startTick);
          hud.textContent = `Draw ${spellPitchInKey(pitch, g.key ?? "C", g.mode ?? "major")} · B${bb.bar}:${bb.beat} · Len ${curDur}t`;
          hud.hidden = false;
        }
      };
      const onMove = (ev: PointerEvent) => {
        if (!dragged && Math.abs(ev.clientX - startX) < 6) return;
        dragged = true;
        const u = snapUnit(ev);
        const endTick = pxToTick(ev.clientX);
        const snappedEnd = u > 1 ? Math.ceil(endTick / u) * u : Math.round(endTick);
        curDur = Math.max(Math.max(60, u), snappedEnd - startTick);
        updatePreview();
      };
      const cleanup = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onCancel);
        window.removeEventListener("keydown", onKey);
        previewEl?.remove();
        previewEl = null;
        if (hud) hud.hidden = true;
      };
      const onCancel = () => { cancelled = true; cleanup(); };
      const onKey = (ev: KeyboardEvent) => {
        if (ev.key === "Escape") { ev.preventDefault(); onCancel(); }
      };
      const onUp = () => {
        cleanup();
        if (cancelled) return;
        const newNote: Note = {
          tick: startTick,
          durationTicks: curDur,
          pitch,
          velocity: Math.max(1, Math.min(127, Math.round(g.velocity))),
        };
        applyNotes(g.clip, [...g.clip.notes, newNote], g.edgePolicy ?? "clamp", "Inserted note");
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onCancel);
      window.addEventListener("keydown", onKey);
    }
  });

  // Cross-highlight velocity stems <-> note bars on hover
  const setLinkedNote = (idxStr: string | undefined, on: boolean) => {
    if (!idxStr) return;
    document.querySelectorAll<HTMLElement>(`.roll-note[data-roll-note="${idxStr}"], .vel-stem[data-vel-note="${idxStr}"]`).forEach((el) => {
      el.classList.toggle("is-linked", on);
    });
  };
  document.addEventListener("pointerover", (e) => {
    const t = e.target as HTMLElement | null;
    const el = t?.closest<HTMLElement>(".roll-note[data-roll-note], .vel-stem[data-vel-note]");
    if (el) setLinkedNote(el.dataset.rollNote ?? el.dataset.velNote, true);
  });
  document.addEventListener("pointerout", (e) => {
    const t = e.target as HTMLElement | null;
    const el = t?.closest<HTMLElement>(".roll-note[data-roll-note], .vel-stem[data-vel-note]");
    if (el) setLinkedNote(el.dataset.rollNote ?? el.dataset.velNote, false);
  });

  // Keyboard cell toggle (Enter/Space), roving Arrow navigation, Alt+Arrow move, Alt+Shift+Arrow resize, nudges & deletion
  document.addEventListener("keydown", (e) => {
    const target = e.target as HTMLElement | null;
    if (!target || !target.closest(".roll-wrap")) return;
    const g = getGrid();
    if (!g) return;

    const cellEl = target.closest<HTMLElement>("[data-cell]");
    if (cellEl && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      const pitch = Number(cellEl.dataset.pitch);
      const tick = Number(cellEl.dataset.tick);
      if (!Number.isFinite(pitch) || !Number.isFinite(tick)) return;
      const existingIdx = g.clip.notes.findIndex(
        (n) => n.pitch === pitch && n.tick <= tick && n.tick + n.durationTicks > tick,
      );
      if (existingIdx >= 0) {
        const next = g.clip.notes.filter((_, i) => i !== existingIdx);
        cb.onStateChange?.({ selectedNotes: new Set() });
        applyNotes(g.clip, next, "clamp", "Deleted note");
      } else {
        const dur = Math.max(60, g.step * Math.max(1, g.length));
        const newNote: Note = {
          tick,
          durationTicks: dur,
          pitch,
          velocity: Math.max(1, Math.min(127, Math.round(g.velocity))),
        };
        playNote(pitch, g.velocity, g.track);
        const nextNotes = resolveSamePitchCollisions([...g.clip.notes, newNote], g.clip.lengthTicks);
        const selIdx = nextNotes.findIndex((n) => n.pitch === pitch && n.tick === tick);
        cb.onStateChange?.({ selectedNotes: selIdx >= 0 ? new Set([selIdx]) : new Set() });
        applyNotes(g.clip, nextNotes, g.edgePolicy ?? "clamp", "Inserted note");
      }
      const restored = document.querySelector<HTMLElement>(`.roll-wrap [data-cell][data-pitch="${pitch}"][data-tick="${tick}"]`);
      restored?.focus();
      return;
    }

    // Resolve active selection (selected notes, or note under focused cell)
    let activeSel = new Set<number>(g.selectedNotes ?? []);
    if (!activeSel.size && cellEl) {
      const pitch = Number(cellEl.dataset.pitch);
      const tick = Number(cellEl.dataset.tick);
      const idx = g.clip.notes.findIndex(
        (n) => n.pitch === pitch && n.tick <= tick && n.tick + n.durationTicks > tick,
      );
      if (idx >= 0) activeSel.add(idx);
    }
    // Plain Arrow keys when no note is selected move roving keyboard focus across cells (native Tab exits grid)
    if (!activeSel.size && cellEl && !e.altKey && !e.shiftKey && !e.metaKey && !e.ctrlKey && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
      e.preventDefault();
      const wrap = cellEl.closest<HTMLElement>(".roll-wrap");
      if (!wrap) return;
      const rowsEls = [...wrap.querySelectorAll<HTMLElement>(".roll-row")];
      const curRow = cellEl.closest<HTMLElement>(".roll-row");
      const rIdx = curRow ? rowsEls.indexOf(curRow) : -1;
      const cIdx = Number(cellEl.dataset.col ?? 0);
      let nr = rIdx;
      let nc = cIdx;
      if (e.key === "ArrowLeft") nc = Math.max(0, cIdx - 1);
      else if (e.key === "ArrowRight") nc = Math.min(15, cIdx + 1);
      else if (e.key === "ArrowUp") nr = Math.max(0, rIdx - 1);
      else if (e.key === "ArrowDown") nr = Math.min(rowsEls.length - 1, rIdx + 1);
      const nextCell = rowsEls[nr]?.querySelector<HTMLElement>(`[data-cell][data-col="${nc}"]`);
      if (nextCell) {
        wrap.querySelectorAll<HTMLElement>('[data-cell][tabindex="0"]').forEach((el) => { el.tabIndex = -1; });
        nextCell.tabIndex = 0;
        nextCell.focus();
      }
      return;
    }
    if (!activeSel.size) return;

    // Alt+Shift+ArrowLeft/Right: resize selected note duration by ±step
    if (e.altKey && e.shiftKey && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
      e.preventDefault();
      const delta = (e.key === "ArrowRight" ? 1 : -1) * g.step;
      const next = g.clip.notes.map((n, i) =>
        activeSel.has(i) ? { ...n, durationTicks: Math.max(60, n.durationTicks + delta) } : { ...n },
      );
      const first = next[[...activeSel][0]];
      applyNotes(g.clip, next, g.edgePolicy ?? "clamp", "Resized note");
      if (first) {
        const restored = document.querySelector<HTMLElement>(`.roll-wrap [data-cell][data-pitch="${first.pitch}"][data-tick="${first.tick}"]`);
        restored?.focus();
      }
      return;
    }

    // Alt+ArrowLeft/Right/Up/Down: nudge selected note by ±step or ±1 semitone
    if (e.altKey && !e.shiftKey && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
      e.preventDefault();
      const dTick = e.key === "ArrowRight" ? g.step : e.key === "ArrowLeft" ? -g.step : 0;
      const dPitch = e.key === "ArrowUp" ? 1 : e.key === "ArrowDown" ? -1 : 0;
      const next = g.clip.notes.map((n, i) =>
        activeSel.has(i)
          ? { ...n, pitch: Math.max(0, Math.min(127, n.pitch + dPitch)), tick: Math.max(0, n.tick + dTick) }
          : { ...n },
      );
      const first = next[[...activeSel][0]];
      applyNotes(g.clip, next, g.edgePolicy ?? "clamp", "Moved note");
      if (first) {
        const restored = document.querySelector<HTMLElement>(`.roll-wrap [data-cell][data-pitch="${first.pitch}"][data-tick="${first.tick}"]`);
        restored?.focus();
      }
      return;
    }

    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      const sel = activeSel;
      const remaining = g.clip.notes.filter((_, i) => !sel.has(i));
      cb.onStateChange?.({ selectedNotes: new Set() });
      applyNotes(g.clip, remaining, "clamp", `Deleted ${sel.size} note(s)`);
      return;
    }

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "d") {
      e.preventDefault();
      const chosen = [...activeSel].map((i) => g.clip.notes[i]).filter(Boolean);
      if (!chosen.length) return;
      const minT = Math.min(...chosen.map((n) => n.tick));
      const maxEnd = Math.max(...chosen.map((n) => n.tick + n.durationTicks));
      const span = Math.max(g.step, maxEnd - minT);
      applyNotes(
        g.clip,
        [...g.clip.notes, ...chosen.map((n) => ({ ...n, tick: n.tick + span }))],
        g.edgePolicy ?? "clamp",
        `Duplicated ${chosen.length} note(s)`,
      );
      return;
    }

    let dPitch = 0;
    let dTick = 0;
    const stepTick = snapTicksForMode(g.snapMode, g.step);
    if (e.key === "ArrowUp") dPitch = e.shiftKey ? 12 : 1;
    else if (e.key === "ArrowDown") dPitch = e.shiftKey ? -12 : -1;
    else if (e.key === "ArrowRight") dTick = e.shiftKey ? PPQ : stepTick;
    else if (e.key === "ArrowLeft") dTick = -(e.shiftKey ? PPQ : stepTick);
    else return;

    e.preventDefault();
    const sel = activeSel;
    const next = g.clip.notes.map((n, i) =>
      sel.has(i)
        ? { ...n, pitch: Math.max(0, Math.min(127, n.pitch + dPitch)), tick: Math.max(0, n.tick + dTick) }
        : { ...n },
    );
    applyNotes(g.clip, next, g.edgePolicy ?? "clamp", "Nudged selected note(s)");
  });
}
