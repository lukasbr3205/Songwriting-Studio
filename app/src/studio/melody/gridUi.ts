// Hooktheory-Style Melody Grid & Chord Strip UI Renderer.
// Pure, 100% XSS-safe HTML renderer with zero DOM dependencies and zero circular imports.

export interface GridPitchRow {
  readonly midi: number;
  readonly degree: string;
  readonly noteName: string;
  readonly octave: number;
  readonly diatonic: boolean;
  readonly color: string;
  readonly laneTint: string;
  readonly feelShort: string;
}

export interface GridNoteItem {
  readonly id: string;
  readonly startStep: number;
  readonly durationSteps: number;
  readonly pitch: number;
  readonly velocity: number;
  readonly degree: string;
  readonly noteName: string;
  readonly color: string;
  readonly stability: "stable" | "borrowed-stable" | "color" | "tension" | "avoid";
  readonly stabilityLabel: string;
  readonly stabilizedByChord: boolean;
}

export interface GridChordBlock {
  readonly id: string;
  readonly symbol: string;
  readonly roman: string;
  readonly startStep: number;
  readonly durationSteps: number;
  readonly color: string;
  readonly isBorrowed: boolean;
}

export interface MelodyGridRenderInput {
  readonly key: string;
  readonly mode: string;
  readonly bpm: number;
  readonly isPlaying: boolean;
  readonly loop: boolean;
  readonly showChromatic: boolean;
  readonly octaveBase: number;
  readonly instrument: string;
  readonly instrumentOptionsHtml: string; // pre-rendered <optgroup> HTML from renderInstrumentOptionsHtml
  readonly totalSteps: number;
  readonly stepsPerBeat?: number;
  readonly stepsPerBar?: number;
  readonly selectedNoteId: string | null;
  readonly selectedStep: number;
  readonly inspectedPitch?: number | null;
  readonly chordSourceLabel: string;
  readonly isFallbackProgression?: boolean;
  readonly nextStudioTrackName?: string;
  readonly rows: readonly GridPitchRow[]; // ordered high pitch -> low pitch
  readonly notes: readonly GridNoteItem[];
  readonly chords: readonly GridChordBlock[];
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly allKeys: readonly string[];
  readonly allModes: readonly { id: string; label: string }[];
  readonly starterPresets: readonly { id: string; label: string }[];
  readonly sections?: readonly { clipId: string; trackId: string; label: string }[];
  readonly activeSectionClipId?: string | null;
  readonly compareSectionClipId?: string | null;
  readonly activeHarmonySlot?: "A" | "B";
  readonly draftLocked?: boolean;
}

const ESC_MAP: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

function esc(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ESC_MAP[ch] ?? ch);
}

const SAFE_HEX_RE = /^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const SAFE_FUNC_COLOR_RE =
  /^(?:rgba?|hsla?|oklch|oklab|lch|lab)\(\s*[0-9.%\s,/+-]+\s*\)$/i;
const SAFE_CSS_VAR_RE = /^var\(\s*--[a-zA-Z0-9_-]+(?:\s*,\s*#[0-9a-fA-F]{3,8})?\s*\)$/;
const SAFE_NAMED_COLOR_RE = /^[a-z]{3,20}$/i;

function safeCssColor(raw: string, fallback: string): string {
  const trimmed = String(raw ?? "").trim();
  if (
    SAFE_HEX_RE.test(trimmed) ||
    SAFE_FUNC_COLOR_RE.test(trimmed) ||
    SAFE_CSS_VAR_RE.test(trimmed) ||
    SAFE_NAMED_COLOR_RE.test(trimmed)
  ) {
    return esc(trimmed);
  }
  return esc(fallback);
}

function safeInt(value: number, fallback: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return fallback;
  const n = Math.trunc(value);
  if (n < min) return min;
  if (n > max) return max;
  return n;
}

const ICON_PLAY =
  `<svg class="mel-icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">` +
  `<path d="M4.2 2.7a.75.75 0 0 1 1.13-.64l8.2 5.3a.75.75 0 0 1 0 1.28l-8.2 5.3A.75.75 0 0 1 4.2 13.3V2.7Z" fill="currentColor"/>` +
  `</svg>`;

const ICON_STOP =
  `<svg class="mel-icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">` +
  `<rect x="3.5" y="3.5" width="9" height="9" rx="1.5" fill="currentColor"/>` +
  `</svg>`;

const ICON_REWIND =
  `<svg class="mel-icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">` +
  `<path d="M3 3.25a.75.75 0 0 1 1.5 0v9.5a.75.75 0 0 1-1.5 0v-9.5Zm9.62-.11a.75.75 0 0 1 .38.65v8.42a.75.75 0 0 1-1.15.63L5.6 8.63a.75.75 0 0 1 0-1.26l6.25-4.21a.75.75 0 0 1 .77-.02Z" fill="currentColor"/>` +
  `</svg>`;

const ICON_LOOP =
  `<svg class="mel-icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">` +
  `<path d="M11.5 2.5 14 5l-2.5 2.5V5.75H5.25A1.75 1.75 0 0 0 3.5 7.5v.75H2V7.5a3.25 3.25 0 0 1 3.25-3.25h6.25V2.5Zm-7 11L2 11l2.5-2.5v1.75h6.25a1.75 1.75 0 0 0 1.75-1.75v-.75H14v.75a3.25 3.25 0 0 1-3.25 3.25H4.5v1.75Z" fill="currentColor"/>` +
  `</svg>`;

const ICON_UNDO =
  `<svg class="mel-icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">` +
  `<path d="M5.75 3.25 2 7l3.75 3.75V8.25h3.5a2.75 2.75 0 0 1 0 5.5H7.5v1.5h1.75a4.25 4.25 0 0 0 0-8.5h-3.5V3.25Z" fill="currentColor"/>` +
  `</svg>`;

const ICON_REDO =
  `<svg class="mel-icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">` +
  `<path d="M10.25 3.25 14 7l-3.75 3.75V8.25h-3.5a2.75 2.75 0 0 0 0 5.5H8.5v1.5H6.75a4.25 4.25 0 0 1 0-8.5h3.5V3.25Z" fill="currentColor"/>` +
  `</svg>`;

function stabilityClassName(stability: GridNoteItem["stability"]): string {
  switch (stability) {
    case "stable":
      return "is-stable";
    case "borrowed-stable":
      return "is-borrowed-stable";
    case "color":
      return "is-color";
    case "tension":
      return "is-tension";
    case "avoid":
      return "is-avoid";
    default:
      return "is-color";
  }
}

export function renderMelodyToolbar(input: MelodyGridRenderInput): string {
  const bpm = safeInt(Math.round(input.bpm), 110, 20, 320);
  const octaveBase = safeInt(input.octaveBase, 4, 1, 7);
  const playLabel = input.isPlaying ? "Stop melody playback" : "Play melody";
  const loopPressed = input.loop ? "true" : "false";
  const chromaticPressed = input.showChromatic ? "true" : "false";
  const hasNotes = input.notes.length > 0;
  const nextTrackName = input.nextStudioTrackName?.trim() || "Melody 1";

  const keyOptionsHtml = input.allKeys
    .map((k) => {
      const selected = k === input.key ? " selected" : "";
      return `<option value="${esc(k)}"${selected}>${esc(k)}</option>`;
    })
    .join("");

  const modeOptionsHtml = input.allModes
    .map((m) => {
      const selected = m.id === input.mode ? " selected" : "";
      return `<option value="${esc(m.id)}"${selected}>${esc(m.label)}</option>`;
    })
    .join("");

  const hasSections = Boolean(input.sections && input.sections.length > 0);
  const sectionFieldHtml = hasSections
    ? `<label class="mel-pill-field mel-section-field" for="mel-section"><span class="mel-pill-kicker">SOURCE</span>` +
      `<select id="mel-section" class="mel-select" aria-label="Studio chord section">` +
      input.sections!
        .map(
          (sec) =>
            `<option value="${esc(sec.clipId)}"${sec.clipId === input.activeSectionClipId ? " selected" : ""}>${esc(sec.label)}</option>`,
        )
        .join("") +
      `</select></label>`
    : `<span class="mel-source-empty-pill" title="Add chords in Studio to sync this grid with your song"><span class="mel-pill-kicker">SOURCE</span><strong>Default progression</strong></span>`;

  const compareHtml =
    input.sections && input.sections.length > 1
      ? `<div class="mel-compare-strip" role="group" aria-label="Compare harmonizations A and B">` +
        `<label class="mel-pill-field mel-section-field" for="mel-compare-section"><span class="mel-pill-kicker">HARMONY B</span>` +
        `<select id="mel-compare-section" class="mel-select" aria-label="Compare harmonization section B">` +
        `<option value="">None</option>` +
        input.sections
          .map(
            (sec) =>
              `<option value="${esc(sec.clipId)}"${sec.clipId === input.compareSectionClipId ? " selected" : ""}>${esc(sec.label)}</option>`,
          )
          .join("") +
        `</select></label>` +
        `<div class="mel-ab-group" role="group" aria-label="Active harmony slot">` +
        `<button type="button" class="mel-btn${(input.activeHarmonySlot ?? "A") === "A" ? " is-active" : ""}" data-act="mel-harmony-slot" data-slot="A" aria-pressed="${(input.activeHarmonySlot ?? "A") === "A" ? "true" : "false"}">A</button>` +
        `<button type="button" class="mel-btn${input.activeHarmonySlot === "B" ? " is-active" : ""}" data-act="mel-harmony-slot" data-slot="B" aria-pressed="${input.activeHarmonySlot === "B" ? "true" : "false"}"${input.compareSectionClipId ? "" : " disabled"}>B</button>` +
        `</div>` +
        `</div>`
      : "";

  const starterButtonsHtml =
    input.starterPresets.length > 0
      ? `<div class="mel-starters" role="group" aria-label="Quick melody starters">` +
        `<span class="mel-group-label">Starters</span>` +
        input.starterPresets
          .map(
            (preset) =>
              `<button type="button" class="mel-btn mel-btn-starter" data-act="mel-starter" data-style="${esc(preset.id)}" title="Generate ${esc(preset.label)} starter melody">${esc(preset.label)}</button>`,
          )
          .join("") +
        `</div>`
      : "";

  const sendTitle = `Appends a new MIDI track named "${nextTrackName}" at the active section start. Never replaces existing recorded takes.`;

  return (
    `<header class="mel-toolbar" role="toolbar" aria-label="Melody builder controls">` +
    `<div class="mel-toolbar-row mel-toolbar-primary">` +
    `<div class="mel-transport" role="group" aria-label="Transport">` +
    `<button type="button" class="mel-play-btn${input.isPlaying ? " is-playing" : ""}" data-act="mel-play" aria-pressed="${input.isPlaying ? "true" : "false"}" aria-label="${esc(playLabel)}" title="${esc(playLabel)}">${input.isPlaying ? ICON_STOP : ICON_PLAY}</button>` +
    `<button type="button" class="mel-icon-btn" data-act="mel-stop" aria-label="Rewind to bar 1" title="Rewind to bar 1">${ICON_REWIND}</button>` +
    `<button type="button" class="mel-icon-btn mel-loop-btn${input.loop ? " is-active" : ""}" data-act="mel-loop" aria-pressed="${loopPressed}" aria-label="Toggle loop" title="Toggle loop">${ICON_LOOP}</button>` +
    `</div>` +
    `<div class="mel-context-group" role="group" aria-label="Studio source, key, mode, and chromatic rows">` +
    sectionFieldHtml +
    `<label class="mel-pill-field" for="mel-key"><span class="mel-pill-kicker">KEY</span>` +
    `<select id="mel-key" class="mel-select mel-select-key" aria-label="Key">${keyOptionsHtml}</select>` +
    `</label>` +
    `<label class="mel-pill-field" for="mel-mode"><span class="mel-pill-kicker">MODE</span>` +
    `<select id="mel-mode" class="mel-select mel-select-mode" aria-label="Scale mode">${modeOptionsHtml}</select>` +
    `</label>` +
    `<button type="button" class="mel-btn mel-toggle-btn${input.showChromatic ? " is-active" : ""}" data-act="mel-chromatic" aria-pressed="${chromaticPressed}" title="Show or hide non-diatonic chromatic rows">Chromatic</button>` +
    `<span class="mel-bpm-pill" aria-label="Tempo ${bpm} BPM"><span class="mel-pill-kicker">BPM</span><strong class="mel-bpm-val">${bpm}</strong></span>` +
    `</div>` +
    `<div class="mel-view-controls" role="group" aria-label="Octave and instrument">` +
    `<div class="mel-octave-stepper" role="group" aria-label="Octave range">` +
    `<button type="button" class="mel-btn mel-btn-oct" data-act="mel-oct-down" aria-label="Shift octave down" title="Octave down">&minus;</button>` +
    `<span class="mel-oct-badge" aria-label="Base octave ${octaveBase}">Oct ${octaveBase}</span>` +
    `<button type="button" class="mel-btn mel-btn-oct" data-act="mel-oct-up" aria-label="Shift octave up" title="Octave up">+</button>` +
    `</div>` +
    `<label class="mel-pill-field mel-instrument-field" for="mel-instrument"><span class="mel-pill-kicker">SOUND</span>` +
    // instrumentOptionsHtml is trusted pre-rendered <optgroup> HTML from renderInstrumentOptionsHtml
    `<select id="mel-instrument" class="mel-select mel-select-instrument" data-current-instrument="${esc(input.instrument)}" aria-label="Melody instrument">${input.instrumentOptionsHtml}</select>` +
    `</label>` +
    `</div>` +
    `<div class="mel-studio-actions" role="group" aria-label="Studio sync">` +
    `<button type="button" class="mel-btn mel-btn-secondary" data-act="mel-pull-studio" title="Copy the selected MIDI clip or latest matching take into this draft">Pull</button>` +
    `<button type="button" class="mel-btn mel-btn-primary mel-send-btn" data-act="mel-commit-studio" title="${esc(sendTitle)}">` +
    `<span>Send to Studio Track</span>` +
    `<span class="mel-send-dest" aria-label="Creates new track ${esc(nextTrackName)} without replacing takes">New "${esc(nextTrackName)}"</span>` +
    `</button>` +
    `</div>` +
    `</div>` +
    `<div class="mel-toolbar-row mel-toolbar-secondary">` +
    starterButtonsHtml +
    compareHtml +
    `<div class="mel-edit-actions" role="group" aria-label="Draft lock and edit history">` +
    `<button type="button" class="mel-btn mel-toggle-btn${input.draftLocked ? " is-active" : ""}" data-act="mel-lock-draft" aria-pressed="${input.draftLocked ? "true" : "false"}" title="Lock melody notes while auditioning different chord harmonizations">${input.draftLocked ? "🔒 Draft locked" : "🔓 Lock draft"}</button>` +
    `<button type="button" class="mel-btn mel-btn-ghost" data-act="mel-undo"${input.canUndo ? "" : " disabled"} aria-label="Undo" title="Undo">${ICON_UNDO}<span>Undo</span></button>` +
    `<button type="button" class="mel-btn mel-btn-ghost" data-act="mel-redo"${input.canRedo ? "" : " disabled"} aria-label="Redo" title="Redo">${ICON_REDO}<span>Redo</span></button>` +
    `<button type="button" class="mel-btn mel-btn-danger-ghost" data-act="mel-clear"${hasNotes ? "" : " disabled"} title="Clear all melody notes">Clear</button>` +
    `</div>` +
    `</div>` +
    `</header>`
  );
}

function renderBarRuler(totalSteps: number, selectedStep: number, stepsPerBar: number, offset: number): string {
  const barCount = Math.ceil(totalSteps / stepsPerBar);
  const barCells: string[] = [];

  for (let b = 0; b < barCount; b++) {
    const startStep = b * stepsPerBar;
    const barNumber = offset / stepsPerBar + b + 1;
    const span = Math.min(stepsPerBar, totalSteps - startStep);
    const isSelectedBar =
      selectedStep >= startStep && selectedStep < startStep + span;
    barCells.push(
      `<div class="mel-ruler-bar${isSelectedBar ? " is-active" : ""}" style="grid-column:${startStep + 1} / span ${span}" data-bar="${barNumber}">` +
        `<span class="mel-ruler-bar-num">Bar ${barNumber}</span>` +
        `</div>`,
    );
  }

  return (
    `<div class="mel-ruler" aria-hidden="true">` +
    `<div class="mel-gutter mel-ruler-gutter">Scale</div>` +
    `<div class="mel-ruler-track">${barCells.join("")}</div>` +
    `</div>`
  );
}

function renderNotePill(
  note: GridNoteItem,
  totalSteps: number,
  isSelected: boolean,
): string {
  const start = safeInt(note.startStep, 0, 0, Math.max(0, totalSteps - 1));
  const maxSpan = Math.max(1, totalSteps - start);
  const span = safeInt(note.durationSteps, 1, 1, maxSpan);
  const colStart = start + 1;
  const color = safeCssColor(note.color, "#f59e0b");
  const stabCls = stabilityClassName(note.stability);
  const canShorten = span > 1;
  const canLengthen = start + span < totalSteps;

  const classes = [
    "mel-note",
    span <= 2 ? "is-short" : "",
    stabCls,
    isSelected ? "is-selected" : "",
    note.stabilizedByChord ? "is-stabilized" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const safeId = esc(note.id);
  const safeDegree = esc(note.degree);
  const safeNoteName = esc(note.noteName);
  const safeStability = esc(note.stabilityLabel);
  const tooltip = `${note.degree} (${note.noteName}) — ${note.stabilityLabel}${
    note.stabilizedByChord ? " · stabilized by chord" : ""
  }`;

  const controlsHtml = isSelected && span >= 6
    ? `<span class="mel-note-controls" role="group" aria-label="Edit selected note">` +
      `<button type="button" class="mel-note-ctrl" data-act="mel-note-shorter" data-note="${safeId}"${canShorten ? "" : " disabled"} aria-label="Shorten note" title="Shorten note">&minus;</button>` +
      `<button type="button" class="mel-note-ctrl" data-act="mel-note-longer" data-note="${safeId}"${canLengthen ? "" : " disabled"} aria-label="Lengthen note" title="Lengthen note">+</button>` +
      `<button type="button" class="mel-note-ctrl is-delete" data-act="mel-note-delete" data-note="${safeId}" aria-label="Delete note" title="Delete note">&times;</button>` +
      `</span>`
    : "";

  const nameHtml =
    span >= 3
      ? `<span class="mel-note-name">${safeNoteName}</span>`
      : "";

  return (
    `<div class="${classes}" style="grid-column:${colStart} / span ${span};--mel-note-start:${start};--mel-note-span:${span};background:${color}" data-note-wrap="${safeId}">` +
    `<button type="button" class="mel-note-body" data-act="mel-select-note" data-note="${safeId}" aria-pressed="${isSelected ? "true" : "false"}" title="${esc(tooltip)}">` +
    `<span class="mel-stability-dot ${stabCls}" title="${safeStability}" aria-hidden="true"></span>` +
    `<span class="mel-note-degree">${safeDegree}</span>` +
    nameHtml +
    `</button>` +
    controlsHtml +
    `</div>`
  );
}

function renderPitchRow(
  row: GridPitchRow,
  rowNotes: readonly GridNoteItem[],
  totalSteps: number,
  selectedNoteId: string | null,
  selectedStep: number,
  inspectedPitch: number | null,
  stepsPerBeat: number,
  stepsPerBar: number,
  offset: number,
): string {
  const midi = safeInt(row.midi, 60, 0, 127);
  const octave = safeInt(row.octave, 4, -1, 9);
  const degreeColor = safeCssColor(row.color, "#e5e7eb");
  const laneTint = safeCssColor(row.laneTint, "transparent");
  const isTonic = row.degree === "1";

  const stepCells: string[] = [];
  for (let s = 0; s < totalSteps; s++) {
    const isBarStart = s % stepsPerBar === 0;
    const isBarEnd = (s + 1) % stepsPerBar === 0;
    const isBeatStart = s % stepsPerBeat === 0;
    const isSelectedStep = s === selectedStep;
    const isInspectedCell = isSelectedStep && inspectedPitch === midi;

    const cellClasses = [
      "mel-cell",
      isBarStart ? "is-bar-start" : "",
      isBarEnd ? "is-bar-end" : "",
      isBeatStart ? "is-beat-start" : "",
      isSelectedStep ? "is-selected-step" : "",
      isInspectedCell ? "is-inspected-cell" : "",
    ]
      .filter(Boolean)
      .join(" ");

    stepCells.push(
      `<button type="button" class="${cellClasses}" data-act="mel-cell" data-pitch="${midi}" data-step="${s + offset}" aria-label="Step ${s + offset + 1}, ${esc(row.noteName)}${octave} (degree ${esc(row.degree)})"></button>`,
    );
  }

  const notesHtml = rowNotes
    .map((note) => renderNotePill(note, totalSteps, note.id === selectedNoteId))
    .join("");

  const chromaticBadge = row.diatonic
    ? ""
    : `<span class="mel-chromatic-badge is-chromatic" title="Chromatic (non-diatonic)">chr</span>`;

  const octaveAnchor = isTonic
    ? `<span class="mel-octave-anchor" aria-hidden="true">${esc(row.noteName)}${octave}</span>`
    : "";

  return (
    `<div class="mel-row${row.diatonic ? " is-diatonic" : " is-chromatic"}${isTonic ? " is-tonic" : ""}" data-pitch="${midi}" style="--mel-row-color:${degreeColor};--mel-lane-tint:${laneTint}">` +
    `<button type="button" class="mel-gutter mel-gutter-row${row.diatonic ? "" : " is-chromatic"}" data-act="mel-audition-pitch" data-pitch="${midi}" title="${esc(row.degree)} · ${esc(row.noteName)}${octave} — ${esc(row.feelShort)}">` +
    `<span class="mel-gutter-degree" style="color:${degreeColor}">${esc(row.degree)}</span>` +
    `<span class="mel-gutter-note">${esc(row.noteName)}</span>` +
    chromaticBadge +
    `</button>` +
    `<div class="mel-lane" style="background:${laneTint}">` +
    octaveAnchor +
    `<div class="mel-step-cells">${stepCells.join("")}</div>` +
    `<div class="mel-note-layer">${notesHtml}</div>` +
    `</div>` +
    `</div>`
  );
}

function renderChordStrip(
  chords: readonly GridChordBlock[],
  chordSourceLabel: string,
  totalSteps: number,
  selectedStep: number,
  offset: number,
): string {
  const safeSource = esc(chordSourceLabel || "Chords");

  const blocksHtml =
    chords.length > 0
      ? chords
          .map((chord) => {
            const start = safeInt(chord.startStep, 0, 0, Math.max(0, totalSteps - 1));
            const maxSpan = Math.max(1, totalSteps - start);
            const span = safeInt(chord.durationSteps, 1, 1, maxSpan);
            const colStart = start + 1;
            const color = safeCssColor(chord.color, "#4b5563");
            const isSelected = selectedStep >= start && selectedStep < start + span;

            const classes = [
              "mel-chord-block",
              chord.isBorrowed ? "is-borrowed" : "",
              isSelected ? "is-selected" : "",
            ]
              .filter(Boolean)
              .join(" ");

            const safeId = esc(chord.id);
            const safeRoman = esc(chord.roman);
            const safeSymbol = esc(chord.symbol);
            const borrowedTag = chord.isBorrowed
              ? `<span class="mel-chord-borrowed-tag" title="Outside the current key">outside</span>`
              : "";

            return (
              `<button type="button" class="${classes}" style="grid-column:${colStart} / span ${span};--mel-chord-color:${color}" data-act="mel-select-chord" data-step="${start + offset}" data-chord-id="${safeId}" aria-pressed="${isSelected ? "true" : "false"}" title="Inspect scale degrees over ${safeRoman} (${safeSymbol})${chord.isBorrowed ? " — outside the current key" : ""}">` +
              `<span class="mel-chord-pill" style="background:${color}">` +
              `<span class="mel-chord-roman">${safeRoman}</span>` +
              borrowedTag +
              `</span>` +
              `<span class="mel-chord-symbol" title="${safeSymbol}">${safeSymbol}</span>` +
              `</button>`
            );
          })
          .join("")
      : `<div class="mel-chord-empty" style="grid-column:1 / span ${totalSteps}">No chords in progression yet</div>`;

  return (
    `<div class="mel-chord-strip" role="group" aria-label="Studio chord progression">` +
    `<div class="mel-gutter mel-chord-gutter" title="${safeSource}">` +
    `<span class="mel-chord-source">${safeSource}</span>` +
    `</div>` +
    `<div class="mel-chord-track">${blocksHtml}</div>` +
    `</div>`
  );
}

export function renderMelodyGridAndChords(input: MelodyGridRenderInput): string {
  const stepsPerBeat = input.stepsPerBeat ?? 2;
  const stepsPerBar = input.stepsPerBar ?? 8;
  // Page whole bars. A long section must never pile its later events into the last cell.
  const pageSize = Math.max(1, Math.floor(512 / stepsPerBar)) * stepsPerBar;
  const length = Math.max(1, input.totalSteps);
  const cursor = safeInt(input.selectedStep, 0, 0, length - 1);
  const offset = Math.floor(cursor / pageSize) * pageSize;
  const totalSteps = Math.min(length - offset, pageSize);
  const selectedStep = cursor - offset;
  function onPage<T extends { startStep: number; durationSteps: number }>(items: readonly T[]): T[] {
    return items
      .filter((item) => item.startStep < offset + totalSteps && item.startStep + item.durationSteps > offset)
      .map((item) => ({
        ...item,
        startStep: Math.max(0, item.startStep - offset),
        durationSteps: item.durationSteps - Math.max(0, offset - item.startStep),
      }));
  }

  const notesByPitch = new Map<number, GridNoteItem[]>();
  for (const note of onPage(input.notes)) {
    const pitch = safeInt(note.pitch, 60, 0, 127);
    const list = notesByPitch.get(pitch);
    if (list) {
      list.push(note);
    } else {
      notesByPitch.set(pitch, [note]);
    }
  }

  const rowsHtml = input.rows
    .map((row) =>
      renderPitchRow(
        row,
        notesByPitch.get(safeInt(row.midi, 60, 0, 127)) ?? [],
        totalSteps,
        input.selectedNoteId,
        selectedStep,
        input.inspectedPitch ?? null,
        stepsPerBeat,
        stepsPerBar,
        offset,
      ),
    )
    .join("");

  const pagination = length <= pageSize ? "" :
    `<nav class="mel-toolbar-row" aria-label="Melody pages">` +
    `<button class="mel-btn" type="button" data-act="mel-select-chord" data-step="${Math.max(0, offset - pageSize)}"${offset ? "" : " disabled"}>Previous</button>` +
    `Steps ${offset + 1}–${offset + totalSteps} of ${length}` +
    `<button class="mel-btn" type="button" data-act="mel-select-chord" data-step="${offset + pageSize}"${offset + totalSteps >= length ? " disabled" : ""}>Next</button></nav>`;

  return (
    pagination +
    `<section class="mel-grid-scroll" style="--mel-steps:${totalSteps};--mel-rows:${input.rows.length}" aria-label="Melody grid and chord progression">` +
    `<div class="mel-grid-canvas" role="group" aria-label="Melody piano roll">` +
    renderBarRuler(totalSteps, selectedStep, stepsPerBar, offset) +
    `<div class="mel-rows">${rowsHtml}</div>` +
    renderChordStrip(onPage(input.chords), input.chordSourceLabel, totalSteps, selectedStep, offset) +
    `</div>` +
    `</section>`
  );
}
