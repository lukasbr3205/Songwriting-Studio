/**
 * Pure, XSS-safe HTML renderers for the Wave 10 Melody Builder:
 * - Scale-Degree Feel & Chord-Stability Strip
 * - Selected Note Inspector (In-Key Feel vs. Over-Chord Stability)
 * - Key Changes & Modulations Bar (Transpose vs. Pivot)
 *
 * Zero DOM dependencies: every function returns an escaped HTML string.
 */

export interface DegreeStripItem {
  readonly midi: number;
  readonly degree: string;
  readonly noteName: string;
  readonly diatonic: boolean;
  readonly color: string;
  readonly feelShort: string;
  readonly feelDetail: string;
  readonly inKeyStability: "home" | "stable" | "color" | "unstable" | "chromatic";
  readonly chordStability: "stable" | "borrowed-stable" | "color" | "tension" | "avoid";
  readonly chordStabilityLabel: string;
  readonly chordToneRole: string;
  readonly stabilizedByChord: boolean;
  readonly resolutionHint: string;
  readonly explanation: string;
}

export interface SelectedNoteInspectorData {
  readonly id: string;
  readonly pitch: number;
  readonly noteName: string;
  readonly octave: number;
  readonly degree: string;
  readonly color: string;
  readonly diatonic: boolean;
  readonly durationSteps: number;
  readonly startStep: number;
  readonly feelShort: string;
  readonly feelDetail: string;
  readonly chordSymbol: string | null;
  readonly chordRoman: string | null;
  readonly chordToneRole: string;
  readonly stability: "stable" | "borrowed-stable" | "color" | "tension" | "avoid";
  readonly stabilityLabel: string;
  readonly stabilizedByChord: boolean;
  readonly explanation: string;
  readonly resolutionHint: string;
  readonly chordFunctionLabel?: string;
  readonly motionTag?: string;
  readonly resolutions?: readonly {
    readonly midi: number;
    readonly noteName: string;
    readonly role: string;
    readonly direction: "up" | "down";
    readonly semitones: number;
  }[];
}

export interface ModulationPreviewData {
  readonly mode: "transpose" | "pivot";
  readonly modId: string;
  readonly label: string;
  readonly targetKey: string;
  readonly targetMode: string;
  readonly summary: string;
  readonly sampleChords: readonly { before: string; after: string }[];
}

export interface KeyChangeChip {
  readonly id: string;
  readonly label: string;
  readonly targetKey: string;
  readonly targetMode: string;
  readonly feel: string;
  readonly exampleUse: string;
  readonly category: string;
}

const HTML_ESCAPE_MAP: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

const SAFE_COLOR_RE =
  /^(?:#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})|(?:rgb|rgba|hsl|hsla)\(\s*[\d.,%\s/+-]+\)|var\(--[a-zA-Z0-9_-]+\)|[a-zA-Z]{3,20})$/;

const FALLBACK_COLOR = "#8fc6ff";

function esc(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch] ?? ch);
}

function safeColor(value: string): string {
  const trimmed = String(value ?? "").trim();
  return SAFE_COLOR_RE.test(trimmed) ? trimmed : FALLBACK_COLOR;
}

function safeInt(value: number, fallback = 0): number {
  return Number.isFinite(value) ? Math.round(value) : fallback;
}

function safeClassToken(value: string): string {
  const slug = String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "default";
}

function formatChordContext(
  chordRoman: string | null,
  chordSymbol: string | null,
  fallback: string,
): string {
  const symbol = chordSymbol?.trim() ?? "";
  const roman = chordRoman?.trim() ?? "";
  if (symbol && roman) return `${roman} (${symbol})`;
  if (symbol) return symbol;
  if (roman) return roman;
  return fallback;
}

function formatDurationSteps(steps: number): string {
  const count = Math.max(1, safeInt(steps, 1));
  return count === 1 ? "1 step" : `${count} steps`;
}

function buildDegreeTooltip(item: DegreeStripItem): string {
  const parts: string[] = [];
  const explanation = item.explanation.trim();
  const resolution = item.resolutionHint.trim();
  if (explanation) parts.push(explanation);
  if (resolution && !explanation.includes(resolution)) {
    parts.push(`Resolution: ${resolution}`);
  }
  return parts.join(" — ") || `${item.noteName} (${item.degree}): ${item.feelShort}`;
}

function renderDegreeCard(item: DegreeStripItem): string {
  const color = safeColor(item.color);
  const midi = safeInt(item.midi, 60);
  const stabilityClass = safeClassToken(item.chordStability);
  const inKeyClass = safeClassToken(item.inKeyStability);
  const tooltip = buildDegreeTooltip(item);
  const stabilizedClass = item.stabilizedByChord ? " is-stabilized" : "";
  const diatonicClass = item.diatonic ? " is-diatonic" : " is-chromatic";
  const ariaLabel = `Audition ${item.noteName}, degree ${item.degree}, ${item.feelShort}, ${item.chordStabilityLabel}`;

  const stabilizedBadge = item.stabilizedByChord
    ? `<span class="mel-stabilized-glow" aria-label="Stabilized by active chord" title="Stabilized by active chord">✦</span>`
    : "";

  const pillSpark = item.stabilizedByChord
    ? `<span class="mel-stability-pill__spark" aria-hidden="true">✦</span>`
    : "";

  const roleHtml = item.chordToneRole.trim()
    ? `<span class="mel-feel-card__role">${esc(item.chordToneRole)}</span>`
    : "";

  return (
    `<button type="button"` +
    ` class="mel-feel-card mel-feel-card--${stabilityClass} mel-feel-card--inkey-${inKeyClass}${diatonicClass}${stabilizedClass}"` +
    ` style="--deg-color:${esc(color)};"` +
    ` data-act="mel-audition-pitch"` +
    ` data-pitch="${midi}"` +
    ` data-degree="${esc(item.degree)}"` +
    ` data-in-key="${esc(item.inKeyStability)}"` +
    ` data-chord-stability="${esc(item.chordStability)}"` +
    ` data-stabilized="${item.stabilizedByChord ? "true" : "false"}"` +
    ` title="${esc(tooltip)}"` +
    ` aria-label="${esc(ariaLabel)}">` +
    `<span class="mel-feel-card__head">` +
    `<span class="mel-deg-badge" style="background:${esc(color)};">${esc(item.degree)}</span>` +
    `<span class="mel-feel-card__note">${esc(item.noteName)}</span>` +
    stabilizedBadge +
    `</span>` +
    `<span class="mel-feel-card__inkey" title="${esc(item.feelDetail)}">${esc(item.feelShort)}</span>` +
    `<span class="mel-stability-pill mel-stability-pill--${stabilityClass}${item.stabilizedByChord ? " is-stabilized-glow" : ""}">` +
    pillSpark +
    `<span class="mel-stability-pill__text">${esc(item.chordStabilityLabel)}</span>` +
    `</span>` +
    roleHtml +
    `</button>`
  );
}

/**
 * Renders the horizontal Scale-Degree Feel & Chord-Stability strip beneath the melody grid.
 */
export function renderScaleFeelStrip(
  items: readonly DegreeStripItem[],
  activeChordSymbol: string | null,
  activeChordRoman: string | null,
  keyLabel: string,
  showChromatic: boolean,
): string {
  const visibleItems = showChromatic ? items : items.filter((item) => item.diatonic);
  const contextText = activeChordSymbol
    ? formatChordContext(activeChordRoman, activeChordSymbol, keyLabel)
    : keyLabel;
  const heading = `Scale Feel & Stability over ${contextText}`;
  const hasStabilized = visibleItems.some((item) => item.stabilizedByChord);

  const legendHtml = hasStabilized
    ? `<span class="mel-feel-strip__legend" title="Degrees normally unstable or borrowed in-key that become stable chord tones over the active chord">` +
      `<span class="mel-stabilized-glow" aria-hidden="true">✦</span> Stabilized by active chord` +
      `</span>`
    : "";

  const cardsHtml =
    visibleItems.length > 0
      ? `<div class="mel-feel-strip__cards" role="list">${visibleItems
          .map((item) => `<div class="mel-feel-strip__item" role="listitem">${renderDegreeCard(item)}</div>`)
          .join("")}</div>`
      : `<p class="mel-feel-strip__empty">No scale degrees available for this key.</p>`;

  return (
    `<section class="mel-feel-strip${showChromatic ? " is-chromatic-view" : ""}" aria-label="${esc(heading)}">` +
    `<header class="mel-feel-strip__header">` +
    `<h3 class="mel-feel-strip__title">${esc(heading)}</h3>` +
    `<div class="mel-feel-strip__meta">` +
    `<span class="mel-feel-strip__count">${visibleItems.length} ${showChromatic ? "chromatic" : "diatonic"}</span>` +
    legendHtml +
    `</div>` +
    `</header>` +
    cardsHtml +
    `</section>`
  );
}

/**
 * Renders the Selected Note Inspector showing quick edit controls alongside
 * In-Key Feel and Over-Chord Stability insights.
 */
export function renderSelectedNoteInspector(
  note: SelectedNoteInspectorData | null,
  activeChordSymbol: string | null,
): string {
  if (!note) {
    const chordSuffix = activeChordSymbol?.trim()
      ? ` over ${activeChordSymbol.trim()}`
      : "";
    return (
      `<section class="mel-inspector mel-inspector--empty" aria-label="Selected note inspector">` +
      `<div class="mel-inspector__hint">` +
      `<span class="mel-inspector__hint-badge" aria-hidden="true">♪</span>` +
      `<p class="mel-inspector__hint-text">` +
      `Click any cell on the melody grid to place or select a note and inspect its in-key feel vs. chord stability${esc(chordSuffix)}.` +
      `</p>` +
      `</div>` +
      `</section>`
    );
  }

  const color = safeColor(note.color);
  const pitch = safeInt(note.pitch, 60);
  const octave = safeInt(note.octave, 4);
  const startStep = Math.max(0, safeInt(note.startStep, 0));
  const durationSteps = Math.max(1, safeInt(note.durationSteps, 1));
  const stabilityClass = safeClassToken(note.stability);
  const notePillLabel = `${note.noteName}${octave} · Degree ${note.degree}`;
  const noteIdEsc = esc(note.id);

  const chordSymbol = note.chordSymbol?.trim() || activeChordSymbol?.trim() || null;
  const chordRoman = note.chordRoman?.trim() || null;
  const chordHeading = formatChordContext(chordRoman, chordSymbol, "Current Harmony");

  const stabilizedSpark = note.stabilizedByChord
    ? `<span class="mel-stability-pill__spark" aria-hidden="true">✦</span>`
    : "";

  const stabilizedNote = note.stabilizedByChord
    ? `<span class="mel-inspector__stabilized-tag">✦ Stabilized by chord</span>`
    : "";

  const resBtns =
    note.resolutions && note.resolutions.length > 0
      ? `<span class="mel-res-btns">` +
        note.resolutions
          .map(
            (r) =>
              `<button type="button" class="mel-res-btn" data-act="mel-audition-pitch" data-pitch="${safeInt(r.midi, 60)}" title="Audition ${esc(r.noteName)} (${esc(r.role)})">${r.direction === "up" ? "↑" : "↓"} ${esc(r.noteName)} (${esc(r.role)})</button>`,
          )
          .join("") +
        `</span>`
      : "";
  const resolutionHtml =
    note.resolutionHint.trim() || resBtns
      ? `<p class="mel-inspector__resolution">` +
        `<span class="mel-inspector__resolution-label">Resolution</span> ` +
        `${esc(note.resolutionHint)}` +
        resBtns +
        `</p>`
      : "";

  return (
    `<section class="mel-inspector mel-inspector--active mel-inspector--${stabilityClass}${note.stabilizedByChord ? " is-stabilized" : ""}"` +
    ` style="--deg-color:${esc(color)};"` +
    ` data-note-id="${noteIdEsc}"` +
    ` aria-label="Selected note inspector">` +
    `<header class="mel-inspector__bar">` +
    `<div class="mel-inspector__identity">` +
    `<span class="mel-inspector__note-pill">` +
    `<span class="mel-deg-badge" style="background:${esc(color)};">${esc(note.degree)}</span>` +
    `<span class="mel-inspector__note-title">${esc(notePillLabel)}</span>` +
    `</span>` +
    `<span class="mel-inspector__meta">` +
    `${note.diatonic ? "Diatonic" : "Chromatic"} · Step ${startStep + 1} · ${esc(formatDurationSteps(durationSteps))}` +
    `</span>` +
    `</div>` +
    `<div class="mel-inspector__controls" role="toolbar" aria-label="Selected note quick edits">` +
    `<button type="button" class="mel-insp-btn mel-insp-btn--audition" data-act="mel-audition-pitch" data-pitch="${pitch}" data-note="${noteIdEsc}" title="Audition ${esc(note.noteName)}${octave}">▶ Audition</button>` +
    `<span class="mel-insp-group" role="group" aria-label="Pitch adjustment">` +
    `<button type="button" class="mel-insp-btn" data-act="mel-note-pitch" data-note="${noteIdEsc}" data-delta="-1" title="Lower pitch by 1 semitone" aria-label="Pitch minus 1 semitone">Pitch −1</button>` +
    `<button type="button" class="mel-insp-btn" data-act="mel-note-pitch" data-note="${noteIdEsc}" data-delta="1" title="Raise pitch by 1 semitone" aria-label="Pitch plus 1 semitone">Pitch +1</button>` +
    `</span>` +
    `<span class="mel-insp-group" role="group" aria-label="Move note">` +
    `<button type="button" class="mel-insp-btn" data-act="mel-note-left" data-note="${noteIdEsc}" aria-label="Move note one step earlier">← Earlier</button>` +
    `<button type="button" class="mel-insp-btn" data-act="mel-note-right" data-note="${noteIdEsc}" aria-label="Move note one step later">Later →</button>` +
    `</span>` +
    `<span class="mel-insp-group" role="group" aria-label="Duration adjustment">` +
    `<button type="button" class="mel-insp-btn" data-act="mel-note-dur" data-note="${noteIdEsc}" data-delta="-1" title="Shorten duration by 1 step" aria-label="Duration minus 1 step">Dur −1</button>` +
    `<button type="button" class="mel-insp-btn" data-act="mel-note-dur" data-note="${noteIdEsc}" data-delta="1" title="Extend duration by 1 step" aria-label="Duration plus 1 step">Dur +1</button>` +
    `</span>` +
    `<button type="button" class="mel-insp-btn mel-insp-btn--danger" data-act="mel-note-del" data-note="${noteIdEsc}" title="Delete selected note" aria-label="Delete selected note">✕ Delete</button>` +
    `</div>` +
    `</header>` +
    `<div class="mel-inspector__grid">` +
    `<article class="mel-inspector__block mel-inspector__block--inkey">` +
    `<h4 class="mel-inspector__block-title">In-Key Feel</h4>` +
    `<div class="mel-inspector__feel-short">${esc(note.feelShort)}</div>` +
    `<p class="mel-inspector__detail">${esc(note.feelDetail)}</p>` +
    `</article>` +
    `<article class="mel-inspector__block mel-inspector__block--chord">` +
    `<h4 class="mel-inspector__block-title">Over ${esc(chordHeading)}</h4>` +
    `<div class="mel-inspector__chord-tags">` +
    `<span class="mel-inspector__role-tag">${esc(note.chordToneRole)}</span>` +
    (note.chordFunctionLabel ? `<span class="mel-inspector__fn-tag">${esc(note.chordFunctionLabel)}</span>` : "") +
    (note.motionTag ? `<span class="mel-inspector__motion-tag">${esc(note.motionTag)}</span>` : "") +
    `<span class="mel-stability-pill mel-stability-pill--${stabilityClass}${note.stabilizedByChord ? " is-stabilized-glow" : ""}">` +
    stabilizedSpark +
    `<span class="mel-stability-pill__text">${esc(note.stabilityLabel)}</span>` +
    `</span>` +
    stabilizedNote +
    `</div>` +
    `<p class="mel-inspector__detail">${esc(note.explanation)}</p>` +
    resolutionHtml +
    `</article>` +
    `</div>` +
    `</section>`
  );
}

function formatModChipText(opt: KeyChangeChip): { primary: string; target: string } {
  const primary = opt.label.trim();
  const target = [opt.targetKey.trim(), opt.targetMode.trim()].filter(Boolean).join(" ");
  if (!target) return { primary, target: "" };
  if (primary.toLowerCase().includes(target.toLowerCase())) {
    return { primary, target: "" };
  }
  return { primary, target };
}

function renderKeyChangeChip(opt: KeyChangeChip): string {
  const { primary, target } = formatModChipText(opt);
  const categoryClass = safeClassToken(opt.category);
  const feel = opt.feel.trim();
  const example = opt.exampleUse.trim();
  const tooltip = example && feel ? `${feel} — ${example}` : feel || example || primary;
  const targetHtml = target
    ? `<span class="mel-mod-chip__sep" aria-hidden="true"> · </span>` +
      `<span class="mel-mod-chip__target">${esc(target)}</span>`
    : "";

  return (
    `<button type="button"` +
    ` class="mel-mod-chip mel-mod-chip--${categoryClass}"` +
    ` data-act="mel-apply-mod"` +
    ` data-mod="${esc(opt.id)}"` +
    ` data-category="${esc(opt.category)}"` +
    ` data-target-key="${esc(opt.targetKey)}"` +
    ` data-target-mode="${esc(opt.targetMode)}"` +
    ` title="${esc(tooltip)}">` +
    `<span class="mel-mod-chip__label">${esc(primary)}</span>` +
    targetHtml +
    `</button>`
  );
}

/**
 * Renders the compact collapsible Key Changes & Modulations bar with
 * Transpose vs. Pivot mode toggle and clickable modulation chips.
 */
export function renderKeyChangesBar(
  options: readonly KeyChangeChip[],
  transformMode: "transpose" | "pivot",
  preview?: ModulationPreviewData | null,
): string {
  const isTranspose = transformMode === "transpose";
  const isPivot = transformMode === "pivot";
  const modeHint = isTranspose
    ? "Shifts your draft, Studio chords and MIDI tracks. Audio and drums keep their pitch."
    : "Keeps your melody pitches and re-frames their scale-degree feel in the target key.";

  const chipsHtml =
    options.length > 0
      ? `<div class="mel-keychanges__chips" role="list">${options
          .map((opt) => `<span class="mel-keychanges__chip-wrap" role="listitem">${renderKeyChangeChip(opt)}</span>`)
          .join("")}</div>`
      : `<p class="mel-keychanges__empty">No key-change suggestions available.</p>`;

  return (
    `<details class="mel-keychanges" open data-transform-mode="${esc(transformMode)}">` +
    `<summary class="mel-keychanges__summary">` +
    `<span class="mel-keychanges__title">Key Changes &amp; Modulations</span>` +
    `<span class="mel-keychanges__badge">${options.length} options</span>` +
    `</summary>` +
    `<div class="mel-keychanges__body">` +
    `<div class="mel-keychanges__toolbar">` +
    `<div class="mel-mod-modes" role="group" aria-label="Key change transform mode">` +
    `<button type="button" class="mel-mod-mode-btn${isTranspose ? " is-active" : ""}" data-act="mel-mod-mode" data-mode="transpose" aria-pressed="${isTranspose ? "true" : "false"}">Transpose project</button>` +
    `<button type="button" class="mel-mod-mode-btn${isPivot ? " is-active" : ""}" data-act="mel-mod-mode" data-mode="pivot" aria-pressed="${isPivot ? "true" : "false"}">Pivot Key Only</button>` +
    `</div>` +
    `<span class="mel-keychanges__hint">${esc(modeHint)}</span>` +
    (options.length > 0 ? `<button type="button" class="mel-btn mel-btn-ghost" data-act="mel-preview-mod" data-preview-mod="${esc(options[0].id)}" title="Preview affected tracks and sample chord changes before applying">Preview impact</button>` : "") +
    `</div>` +
    chipsHtml +
    (preview
      ? `<div class="mel-mod-preview mel-mod-preview--${esc(preview.mode)}" role="region" aria-label="Key change preview">` +
        `<div class="mel-mod-preview__head">` +
        `<span class="mel-mod-preview__badge">${preview.mode === "transpose" ? "PROJECT TRANSPOSE" : "KEY PIVOT ONLY"}</span>` +
        `<strong>${esc(preview.label)} → ${esc(preview.targetKey)} ${esc(preview.targetMode)}</strong>` +
        `</div>` +
        `<p class="mel-mod-preview__summary">${esc(preview.summary)}</p>` +
        (preview.sampleChords.length > 0
          ? `<div class="mel-mod-preview__chords">${preview.sampleChords
              .map((c) => `<span class="mel-mod-chord-pair">${esc(c.before)} → <strong>${esc(c.after)}</strong></span>`)
              .join("")}</div>`
          : "") +
        `<div class="mel-mod-preview__actions">` +
        `<button type="button" class="mel-btn mel-btn-primary" data-act="mel-confirm-mod" data-mod="${esc(preview.modId)}">${preview.mode === "transpose" ? "Apply Project Transpose" : "Apply Key Pivot"}</button>` +
        `<button type="button" class="mel-btn mel-btn-ghost" data-act="mel-cancel-mod">Cancel</button>` +
        `</div>` +
        `</div>`
      : "") +
    `</div>` +
    `</details>`
  );
}
