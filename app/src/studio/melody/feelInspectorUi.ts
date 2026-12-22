/**
 * Pure, XSS-safe HTML renderers for the Melody Builder:
 * - Scale-Degree Feel & Chord-Stability Strip (compact discoverable reference)
 * - Contextual Selected-Note Inspector (separately answering In-Key Feel vs. Over-Chord role)
 * - Focused Key Changes & Modulations Chooser (Related / Parallel & Modal / Distant & Lifts, Pivot vs. Transpose)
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
  readonly isPreview?: boolean;
  readonly pitch: number;
  readonly noteName: string;
  readonly octave: number;
  readonly degree: string;
  readonly color: string;
  readonly diatonic: boolean;
  readonly durationSteps: number;
  readonly startStep: number;
  readonly keyLabel?: string;
  readonly feelShort: string;
  readonly feelDetail: string;
  readonly chordSymbol: string | null;
  readonly chordRoman: string | null;
  readonly chordBass?: string | null;
  readonly isFallbackChord?: boolean;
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
  readonly sourceKeyLabel?: string;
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
 * Renders the compact horizontal Scale-Degree Feel & Chord-Stability strip beneath the melody editor.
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
  const heading = `All Scale Degrees over ${contextText}`;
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
 * Renders the Contextual Selected-Note Inspector answering two separate questions:
 * 1. "What is this note doing in the key?" (In-Key Feel)
 * 2. "What is it doing over this chord?" (Over <Chord>)
 */
export function renderSelectedNoteInspector(
  note: SelectedNoteInspectorData | null,
  activeChordSymbol: string | null,
  opts?: { readonly dismissedOnMobile?: boolean },
): string {
  const dismissedClass = opts?.dismissedOnMobile ? " is-mobile-dismissed" : "";

  if (!note) {
    const chordSuffix = activeChordSymbol?.trim()
      ? ` over ${activeChordSymbol.trim()}`
      : "";
    return (
      `<aside class="mel-inspector mel-inspector--empty${dismissedClass}" aria-label="Selected note inspector">` +
      `<div class="mel-inspector__hint">` +
      `<span class="mel-inspector__hint-badge" aria-hidden="true">♪</span>` +
      `<div class="mel-inspector__hint-copy">` +
      `<strong class="mel-inspector__hint-title">Selected Note Inspector</strong>` +
      `<p class="mel-inspector__hint-text">` +
      `Click or arrow-focus any grid cell to inspect its in-key feel and role${esc(chordSuffix)}.` +
      `</p>` +
      `</div>` +
      `</div>` +
      `</aside>`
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
  const isPreview = Boolean(note.isPreview);

  const chordSymbol = note.chordSymbol?.trim() || activeChordSymbol?.trim() || null;
  const chordRoman = note.chordRoman?.trim() || null;
  const hasChord = Boolean(chordSymbol);
  const chordHeading = hasChord
    ? formatChordContext(chordRoman, chordSymbol, "Current Harmony")
    : "No Chord Yet";

  const bassPill = note.chordBass?.trim()
    ? `<span class="mel-inspector__bass-tag">Bass ${esc(note.chordBass.trim())}</span>`
    : "";

  const stabilizedSpark = hasChord && note.stabilizedByChord
    ? `<span class="mel-stability-pill__spark" aria-hidden="true">✦</span>`
    : "";

  const stabilizedNote = hasChord && note.stabilizedByChord
    ? `<span class="mel-inspector__stabilized-tag">✦ Stabilized by chord</span>`
    : "";

  const resBtns =
    hasChord && note.resolutions && note.resolutions.length > 0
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
    hasChord && (note.resolutionHint.trim() || resBtns)
      ? `<p class="mel-inspector__resolution">` +
        `<span class="mel-inspector__resolution-label">Resolution</span> ` +
        `${esc(note.resolutionHint)}` +
        resBtns +
        `</p>`
      : "";

  const controlsHtml = isPreview
    ? `<div class="mel-inspector__controls" role="toolbar" aria-label="Inspected cell actions">` +
      `<button type="button" class="mel-insp-btn mel-insp-btn--audition" data-act="mel-audition-pitch" data-pitch="${pitch}" title="Audition ${esc(note.noteName)}${octave}">▶ Audition</button>` +
      `<span class="mel-inspector__preview-hint">Press Enter or click cell to place note</span>` +
      `</div>`
    : `<div class="mel-inspector__controls" role="toolbar" aria-label="Selected note quick edits">` +
      `<button type="button" class="mel-insp-btn mel-insp-btn--audition" data-act="mel-audition-pitch" data-pitch="${pitch}" data-note="${noteIdEsc}" title="Audition ${esc(note.noteName)}${octave}">▶ Audition</button>` +
      `<span class="mel-insp-group" role="group" aria-label="Pitch adjustment">` +
      `<button type="button" class="mel-insp-btn" data-act="mel-note-pitch" data-note="${noteIdEsc}" data-delta="-1" title="Lower pitch by 1 semitone" aria-label="Pitch minus 1 semitone">−1 st</button>` +
      `<button type="button" class="mel-insp-btn" data-act="mel-note-pitch" data-note="${noteIdEsc}" data-delta="1" title="Raise pitch by 1 semitone" aria-label="Pitch plus 1 semitone">+1 st</button>` +
      `</span>` +
      `<span class="mel-insp-group" role="group" aria-label="Move note">` +
      `<button type="button" class="mel-insp-btn" data-act="mel-note-left" data-note="${noteIdEsc}" aria-label="Move note one step earlier">←</button>` +
      `<button type="button" class="mel-insp-btn" data-act="mel-note-right" data-note="${noteIdEsc}" aria-label="Move note one step later">→</button>` +
      `</span>` +
      `<span class="mel-insp-group" role="group" aria-label="Duration adjustment">` +
      `<button type="button" class="mel-insp-btn" data-act="mel-note-dur" data-note="${noteIdEsc}" data-delta="-1" title="Shorten duration by 1 step" aria-label="Duration minus 1 step">Dur −</button>` +
      `<button type="button" class="mel-insp-btn" data-act="mel-note-dur" data-note="${noteIdEsc}" data-delta="1" title="Extend duration by 1 step" aria-label="Duration plus 1 step">Dur +</button>` +
      `</span>` +
      `<button type="button" class="mel-insp-btn mel-insp-btn--danger" data-act="mel-note-del" data-note="${noteIdEsc}" title="Delete selected note" aria-label="Delete selected note">✕</button>` +
      `</div>`;

  const overChordBodyHtml = hasChord
    ? `<div class="mel-inspector__chord-tags">` +
      `<span class="mel-inspector__role-tag">${esc(note.chordToneRole)}</span>` +
      bassPill +
      (note.chordFunctionLabel ? `<span class="mel-inspector__fn-tag">${esc(note.chordFunctionLabel)}</span>` : "") +
      (note.motionTag ? `<span class="mel-inspector__motion-tag">${esc(note.motionTag)}</span>` : "") +
      `<span class="mel-stability-pill mel-stability-pill--${stabilityClass}${note.stabilizedByChord ? " is-stabilized-glow" : ""}">` +
      stabilizedSpark +
      `<span class="mel-stability-pill__text">${esc(note.stabilityLabel)}</span>` +
      `</span>` +
      stabilizedNote +
      `</div>` +
      `<p class="mel-inspector__detail">${esc(note.explanation)}</p>` +
      (note.isFallbackChord
        ? `<p class="mel-inspector__fallback-note">Using default progression — add chords in Studio to sync.</p>`
        : "") +
      resolutionHtml
    : `<div class="mel-inspector__chord-tags">` +
      `<span class="mel-inspector__role-tag">No chord at Step ${startStep + 1}</span>` +
      `</div>` +
      `<p class="mel-inspector__detail">No chord sounds at this step yet, so only in-key scale feel applies here. Add chords in Studio to compare chord-tone stability.</p>`;

  return (
    `<aside class="mel-inspector mel-inspector--active mel-inspector--${hasChord ? stabilityClass : "no-chord"}${note.stabilizedByChord ? " is-stabilized" : ""}${isPreview ? " is-preview" : ""}${dismissedClass}"` +
    ` style="--deg-color:${esc(color)};"` +
    ` data-note-id="${noteIdEsc}"` +
    ` aria-label="Selected note inspector">` +
    `<header class="mel-inspector__bar">` +
    `<div class="mel-inspector__head-row">` +
    `<div class="mel-inspector__identity">` +
    `<span class="mel-inspector__note-pill">` +
    `<span class="mel-deg-badge" style="background:${esc(color)};">${esc(note.degree)}</span>` +
    `<span class="mel-inspector__note-title">${esc(notePillLabel)}</span>` +
    `</span>` +
    `<span class="mel-inspector__meta">` +
    `${note.diatonic ? "In key" : "Outside key"} · Step ${startStep + 1}${isPreview ? " · Inspecting" : ` · ${esc(formatDurationSteps(durationSteps))}`}` +
    `</span>` +
    `</div>` +
    `<button type="button" class="mel-insp-dismiss" data-act="mel-dismiss-inspector" aria-label="Hide note inspector" title="Hide note inspector">✕</button>` +
    `</div>` +
    controlsHtml +
    `</header>` +
    `<div class="mel-inspector__grid">` +
    `<article class="mel-inspector__block mel-inspector__block--inkey">` +
    `<span class="mel-inspector__question">What is this note doing in the key?</span>` +
    `<div class="mel-inspector__block-head">` +
    `<h4 class="mel-inspector__block-title">In-Key Feel</h4>` +
    (note.keyLabel ? `<span class="mel-inspector__key-pill">${esc(note.keyLabel)}</span>` : "") +
    (!note.diatonic ? `<span class="mel-inspector__outside-pill">Chromatic</span>` : "") +
    `</div>` +
    `<div class="mel-inspector__feel-short">${esc(note.feelShort)}</div>` +
    `<p class="mel-inspector__detail">${esc(note.feelDetail)}</p>` +
    `</article>` +
    `<article class="mel-inspector__block mel-inspector__block--chord">` +
    `<span class="mel-inspector__question">What is it doing over this chord?</span>` +
    `<div class="mel-inspector__block-head">` +
    `<h4 class="mel-inspector__block-title">Over ${esc(chordHeading)}</h4>` +
    `</div>` +
    overChordBodyHtml +
    `</article>` +
    `</div>` +
    `</aside>`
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

function renderKeyChangeOptionRow(opt: KeyChangeChip, isPending: boolean): string {
  const { primary, target } = formatModChipText(opt);
  const categoryClass = safeClassToken(opt.category);
  const feel = opt.feel.trim();
  const example = opt.exampleUse.trim();
  const tooltip = example && feel ? `${feel} — ${example}` : feel || example || primary;
  const targetHtml = target
    ? `<span class="mel-mod-chip__target">${esc(target)}</span>`
    : "";

  return (
    `<div class="mel-mod-option${isPending ? " is-pending" : ""}" role="listitem">` +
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
    `</button>` +
    `<button type="button" class="mel-mod-preview-btn" data-act="mel-preview-mod" data-preview-mod="${esc(opt.id)}" aria-label="Preview ${esc(primary)}" title="Preview ${esc(primary)} before applying">Preview</button>` +
    `</div>`
  );
}

interface KeyChangeGroup {
  readonly id: string;
  readonly label: string;
  readonly items: readonly KeyChangeChip[];
}

function groupKeyChangeOptions(options: readonly KeyChangeChip[]): KeyChangeGroup[] {
  const related: KeyChangeChip[] = [];
  const parallel: KeyChangeChip[] = [];
  const distant: KeyChangeChip[] = [];

  for (const opt of options) {
    if (opt.category === "relative" || opt.category === "circle") {
      related.push(opt);
    } else if (opt.category === "parallel" || opt.category === "modal") {
      parallel.push(opt);
    } else {
      distant.push(opt);
    }
  }

  return [
    { id: "related", label: "Related keys", items: related },
    { id: "parallel", label: "Parallel & modal", items: parallel },
    { id: "distant", label: "Distant & lifts", items: distant },
  ].filter((g) => g.items.length > 0);
}

/**
 * Renders the focused Key Changes & Modulations chooser with grouped destinations,
 * unmistakable Pivot Key Only vs. Transpose Project distinction, and explicit preview/confirm/cancel.
 */
export function renderKeyChangesBar(
  options: readonly KeyChangeChip[],
  transformMode: "transpose" | "pivot",
  preview?: ModulationPreviewData | null,
  currentKeyLabel?: string,
): string {
  const isTranspose = transformMode === "transpose";
  const isPivot = transformMode === "pivot";
  const groups = groupKeyChangeOptions(options);
  const pendingId = preview?.modId ?? null;

  const groupsHtml =
    groups.length > 0
      ? `<div class="mel-keychanges__groups">${groups
          .map(
            (grp) =>
              `<div class="mel-keychanges__group" data-group="${esc(grp.id)}">` +
              `<h4 class="mel-keychanges__group-title">${esc(grp.label)}</h4>` +
              `<div class="mel-keychanges__chips" role="list">${grp.items
                .map((opt) => renderKeyChangeOptionRow(opt, opt.id === pendingId))
                .join("")}</div>` +
              `</div>`,
          )
          .join("")}</div>`
      : `<p class="mel-keychanges__empty">No key-change suggestions available.</p>`;

  const sourcePrefix = preview?.sourceKeyLabel || currentKeyLabel || "";
  const routeHeading = sourcePrefix
    ? `${sourcePrefix} → ${preview?.targetKey ?? ""} ${preview?.targetMode ?? ""}`
    : `${preview?.label ?? ""} → ${preview?.targetKey ?? ""} ${preview?.targetMode ?? ""}`;

  const previewImpactNote =
    preview?.mode === "pivot"
      ? "Changes: Melody Builder key & scale-degree labels only. Stays put: all melody pitches, Studio chords, MIDI tracks, audio, and drums."
      : "Changes: Project key, Melody draft pitches, Studio chord clips & MIDI tracks. Stays put: recorded audio takes and drum tracks.";

  return (
    `<details class="mel-keychanges" open data-transform-mode="${esc(transformMode)}">` +
    `<summary class="mel-keychanges__summary">` +
    `<span class="mel-keychanges__title">Key Changes &amp; Modulations</span>` +
    (currentKeyLabel ? `<span class="mel-keychanges__current">${esc(currentKeyLabel)}</span>` : "") +
    `<span class="mel-keychanges__badge">${options.length} destinations</span>` +
    `</summary>` +
    `<div class="mel-keychanges__body">` +
    `<div class="mel-keychanges__toolbar">` +
    `<div class="mel-mod-modes" role="group" aria-label="Key change transform mode">` +
    `<button type="button" class="mel-mod-mode-btn${isPivot ? " is-active" : ""}" data-act="mel-mod-mode" data-mode="pivot" aria-pressed="${isPivot ? "true" : "false"}">` +
    `<span class="mel-mod-mode-btn__title">Pivot Key Only</span>` +
    `<span class="mel-mod-mode-btn__desc">Re-frame degrees only · notes &amp; tracks stay put</span>` +
    `</button>` +
    `<button type="button" class="mel-mod-mode-btn mel-mod-mode-btn--transpose${isTranspose ? " is-active" : ""}" data-act="mel-mod-mode" data-mode="transpose" aria-pressed="${isTranspose ? "true" : "false"}">` +
    `<span class="mel-mod-mode-btn__title">Transpose project</span>` +
    `<span class="mel-mod-mode-btn__desc">Shifts melody, chords &amp; MIDI · audio &amp; drums stay put</span>` +
    `</button>` +
    `</div>` +
    (options.length > 0
      ? `<button type="button" class="mel-btn mel-btn-ghost" data-act="mel-preview-mod" data-preview-mod="${esc(options[0].id)}" title="Preview affected tracks and sample chord changes before applying">Preview impact</button>`
      : "") +
    `</div>` +
    (preview
      ? `<div class="mel-mod-preview mel-mod-preview--${esc(preview.mode)}" role="region" aria-label="Key change preview">` +
        `<div class="mel-mod-preview__head">` +
        `<span class="mel-mod-preview__badge">${preview.mode === "transpose" ? "PROJECT TRANSPOSE" : "KEY PIVOT ONLY"}</span>` +
        `<strong class="mel-mod-preview__route">${esc(routeHeading)}</strong>` +
        `<span class="mel-mod-preview__label">${esc(preview.label)}</span>` +
        `</div>` +
        `<p class="mel-mod-preview__impact">${esc(previewImpactNote)}</p>` +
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
    groupsHtml +
    `</div>` +
    `</details>`
  );
}
