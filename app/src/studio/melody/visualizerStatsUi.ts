/**
 * Pure, XSS-safe HTML renderers for the Wave 10 Hooktheory-style
 * Interactive Instrument Visualizer (Piano / Guitar) and Song Stats Card.
 *
 * Zero DOM dependencies — every dynamic value is escaped via `esc()` and
 * every color/number interpolated into inline styles is strictly sanitized.
 */

export interface HighlightedPitch {
  readonly midi: number;
  readonly noteName: string;
  readonly degree: string;
  readonly color: string;
  readonly source: "melody" | "chord" | "both";
}

export interface VisualizerRenderInput {
  readonly mode: "piano" | "guitar";
  readonly show: "melody" | "chords" | "both";
  readonly highlights: readonly HighlightedPitch[];
  readonly activeChordSymbol: string | null;
  readonly activeChordRoman: string | null;
}

export interface StatsCardInput {
  readonly keyLabel: string;
  readonly bpm: number;
  readonly meter: string;
  readonly melodyRange: string;
  readonly mood: string;
  readonly mostUsedChord: string;
  readonly chordComplexity: number;
  readonly melodicComplexity: number;
  readonly chordMelodyTension: number;
  readonly chordProgNovelty: number;
  readonly noteCount: number;
  readonly chromaticCount: number;
  readonly insights: readonly string[];
}

// ---------------------------------------------------------------------------
// Sanitization & Formatting Helpers
// ---------------------------------------------------------------------------

const HTML_ESC_MAP: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

function esc(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => HTML_ESC_MAP[ch] ?? ch);
}

const SAFE_HEX_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const SAFE_FUNC_COLOR_RE =
  /^(?:rgb|rgba|hsl|hsla)\(\s*[0-9.%\s,/-]+\)$/;
const SAFE_VAR_COLOR_RE = /^var\(--[a-zA-Z0-9_-]+\)$/;
const SAFE_NAMED_COLOR_RE = /^[a-zA-Z]{3,24}$/;

const FALLBACK_HIGHLIGHT_COLOR = "#5db7f4";

function safeColor(raw: unknown): string {
  const trimmed = String(raw ?? "").trim();
  if (
    SAFE_HEX_RE.test(trimmed) ||
    SAFE_FUNC_COLOR_RE.test(trimmed) ||
    SAFE_VAR_COLOR_RE.test(trimmed) ||
    SAFE_NAMED_COLOR_RE.test(trimmed)
  ) {
    return trimmed;
  }
  return FALLBACK_HIGHLIGHT_COLOR;
}

function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function safeInt(value: number, fallback = 0): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.round(value);
}

const PITCH_NAMES_SHARP = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
] as const;

function midiToDefaultNoteName(midi: number): string {
  const pc = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  return `${PITCH_NAMES_SHARP[pc]}${octave}`;
}

function formatBadgeLabel(noteName: string, midi: number): string {
  const trimmed = noteName.trim();
  if (!trimmed) {
    const pc = ((midi % 12) + 12) % 12;
    return PITCH_NAMES_SHARP[pc];
  }
  // Strip trailing octave number (e.g., "Eb4" -> "Eb", "C#3" -> "C#")
  const stripped = trimmed.replace(/-?\d+$/, "");
  return stripped || trimmed;
}

function filterAndIndexHighlights(
  highlights: readonly HighlightedPitch[],
  show: VisualizerRenderInput["show"],
): Map<number, HighlightedPitch> {
  const map = new Map<number, HighlightedPitch>();
  for (const h of highlights) {
    if (!Number.isFinite(h.midi)) continue;
    const midi = Math.round(h.midi);

    if (show === "melody" && h.source === "chord") continue;
    if (show === "chords" && h.source === "melody") continue;

    const existing = map.get(midi);
    if (!existing) {
      map.set(midi, {
        midi,
        noteName: h.noteName,
        degree: h.degree,
        color: safeColor(h.color),
        source: h.source,
      });
    } else {
      const mergedSource: HighlightedPitch["source"] =
        existing.source === h.source ? existing.source : "both";
      // Prefer melody pitch styling when both melody and chord occupy the same MIDI note
      const preferred = h.source === "melody" ? h : existing;
      map.set(midi, {
        midi,
        noteName: preferred.noteName || existing.noteName,
        degree: preferred.degree || existing.degree,
        color: safeColor(preferred.color),
        source: mergedSource,
      });
    }
  }
  return map;
}

// ---------------------------------------------------------------------------
// Inline SVG Icons (Crisp, Zero-Dependency)
// ---------------------------------------------------------------------------

const ICON_PIANO =
  `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" style="display:block;flex-shrink:0;">` +
  `<rect x="1.5" y="2.5" width="13" height="11" rx="1.75" stroke="currentColor" stroke-width="1.35"/>` +
  `<line x1="5.8" y1="2.5" x2="5.8" y2="13.5" stroke="currentColor" stroke-width="1"/>` +
  `<line x1="10.2" y1="2.5" x2="10.2" y2="13.5" stroke="currentColor" stroke-width="1"/>` +
  `<rect x="4.2" y="2.5" width="3" height="6.2" rx="0.6" fill="currentColor"/>` +
  `<rect x="8.8" y="2.5" width="3" height="6.2" rx="0.6" fill="currentColor"/>` +
  `</svg>`;

const ICON_GUITAR =
  `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" style="display:block;flex-shrink:0;">` +
  `<circle cx="6.2" cy="9.8" r="4.1" stroke="currentColor" stroke-width="1.35"/>` +
  `<circle cx="6.2" cy="9.8" r="1.2" fill="currentColor"/>` +
  `<line x1="9.2" y1="6.8" x2="13.8" y2="2.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>` +
  `<circle cx="13.8" cy="2.2" r="1.2" fill="currentColor"/>` +
  `</svg>`;

const ICON_MELODY =
  `<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true" style="display:block;flex-shrink:0;">` +
  `<circle cx="3.2" cy="11.2" r="1.7" fill="currentColor"/>` +
  `<circle cx="8" cy="5.2" r="1.7" fill="currentColor"/>` +
  `<circle cx="12.8" cy="8.4" r="1.7" fill="currentColor"/>` +
  `<path d="M4.4 9.8L6.9 6.6M9.4 6.1L11.4 7.5" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/>` +
  `</svg>`;

const ICON_CHORDS =
  `<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true" style="display:block;flex-shrink:0;">` +
  `<rect x="1.5" y="4" width="13" height="8" rx="2" stroke="currentColor" stroke-width="1.3"/>` +
  `<line x1="5.8" y1="4" x2="5.8" y2="12" stroke="currentColor" stroke-width="1.1"/>` +
  `<line x1="10.2" y1="4" x2="10.2" y2="12" stroke="currentColor" stroke-width="1.1"/>` +
  `</svg>`;

// ---------------------------------------------------------------------------
// Piano Visualizer Renderer (C2 [36] .. C6 [84])
// ---------------------------------------------------------------------------

const PIANO_START_MIDI = 36; // C2
const PIANO_END_MIDI = 84; // C6
const BLACK_KEY_PCS = new Set([1, 3, 6, 8, 10]);

interface PianoKeyLayout {
  readonly midi: number;
  readonly isBlack: boolean;
  readonly whiteIndex: number; // 0..28 for white keys; preceding white key index for black keys
  readonly octaveLabel: string | null;
}

function buildPianoLayout(): {
  readonly whiteKeys: readonly PianoKeyLayout[];
  readonly blackKeys: readonly PianoKeyLayout[];
} {
  const whiteKeys: PianoKeyLayout[] = [];
  const blackKeys: PianoKeyLayout[] = [];
  let whiteIdx = 0;

  for (let midi = PIANO_START_MIDI; midi <= PIANO_END_MIDI; midi++) {
    const pc = midi % 12;
    const isBlack = BLACK_KEY_PCS.has(pc);
    if (isBlack) {
      blackKeys.push({
        midi,
        isBlack: true,
        whiteIndex: whiteIdx - 1,
        octaveLabel: null,
      });
    } else {
      const octave = Math.floor(midi / 12) - 1;
      whiteKeys.push({
        midi,
        isBlack: false,
        whiteIndex: whiteIdx,
        octaveLabel: pc === 0 ? `C${octave}` : null,
      });
      whiteIdx += 1;
    }
  }
  return { whiteKeys, blackKeys };
}

const PIANO_LAYOUT = buildPianoLayout();

function renderPianoKeyboard(highlights: Map<number, HighlightedPitch>): string {
  const totalWhite = PIANO_LAYOUT.whiteKeys.length; // 29 white keys (C2..C6)
  const whiteWidthPct = 100 / totalWhite;
  const blackWidthPct = whiteWidthPct * 0.64;

  const whiteHtml = PIANO_LAYOUT.whiteKeys
    .map((key) => {
      const hl = highlights.get(key.midi);
      const defaultName = midiToDefaultNoteName(key.midi);
      const label = hl ? formatBadgeLabel(hl.noteName, key.midi) : "";
      const titleText = hl
        ? `${hl.noteName || defaultName}${hl.degree ? ` (deg ${hl.degree})` : ""}`
        : defaultName;

      const bgStyle = hl
        ? `background:linear-gradient(180deg, #dde1ea 0%, color-mix(in srgb, ${hl.color} 38%, #dce0e9) 46%, color-mix(in srgb, ${hl.color} 78%, #1e222b) 100%);` +
          `box-shadow:inset 0 -3px 12px color-mix(in srgb, ${hl.color} 70%, transparent), 0 0 10px color-mix(in srgb, ${hl.color} 45%, transparent);`
        : `background:linear-gradient(180deg, #e2e5ed 0%, #d5d9e3 82%, #c7ccd8 100%);`;

      const badgeHtml = hl
        ? `<span class="mel-piano-badge" style="position:absolute;left:50%;bottom:7px;transform:translateX(-50%);` +
          `width:22px;height:22px;border-radius:999px;display:flex;align-items:center;justify-content:center;` +
          `font-size:10px;font-weight:800;letter-spacing:-0.02em;color:#ffffff;` +
          `background:${hl.color};` +
          `border:${hl.source === "both" ? "2px solid #ffffff" : "1.5px solid rgba(255,255,255,0.88)"};` +
          `box-shadow:0 0 10px ${hl.color}, 0 2px 5px rgba(0,0,0,0.45);` +
          `pointer-events:none;line-height:1;">${esc(label)}</span>`
        : "";

      const octaveHtml =
        key.octaveLabel && !hl
          ? `<span class="mel-piano-oct" style="position:absolute;left:50%;bottom:6px;transform:translateX(-50%);` +
            `font-size:9px;font-weight:700;color:#626878;letter-spacing:0.01em;pointer-events:none;user-select:none;">${esc(key.octaveLabel)}</span>`
          : "";

      return (
        `<button type="button" class="mel-piano-key mel-piano-key--white${hl ? " is-active" : ""}" ` +
        `data-act="mel-audition-pitch" data-pitch="${key.midi}" ` +
        `aria-label="${esc(titleText)}" title="${esc(titleText)}" ` +
        `style="position:relative;flex:1 1 0;height:100%;margin:0;padding:0;min-width:0;` +
        `border:0;border-right:1px solid #1b1e26;border-radius:0 0 4px 4px;` +
        `cursor:pointer;transition:filter 120ms ease;${bgStyle}">` +
        `${octaveHtml}${badgeHtml}</button>`
      );
    })
    .join("");

  const blackHtml = PIANO_LAYOUT.blackKeys
    .map((key) => {
      const hl = highlights.get(key.midi);
      const defaultName = midiToDefaultNoteName(key.midi);
      const label = hl ? formatBadgeLabel(hl.noteName, key.midi) : "";
      const titleText = hl
        ? `${hl.noteName || defaultName}${hl.degree ? ` (deg ${hl.degree})` : ""}`
        : defaultName;

      // Center black key over the seam after whiteIndex
      const leftPct = (key.whiteIndex + 1) * whiteWidthPct - blackWidthPct / 2;

      const bgStyle = hl
        ? `background:linear-gradient(180deg, #1a1d24 0%, color-mix(in srgb, ${hl.color} 55%, #16181f) 52%, ${hl.color} 100%);` +
          `box-shadow:0 3px 8px rgba(0,0,0,0.65), 0 0 12px color-mix(in srgb, ${hl.color} 65%, transparent);`
        : `background:linear-gradient(180deg, #1b1e26 0%, #272b35 72%, #13151b 100%);` +
          `box-shadow:0 3px 6px rgba(0,0,0,0.55), inset 0 -2px 2px rgba(255,255,255,0.08);`;

      const badgeHtml = hl
        ? `<span class="mel-piano-badge mel-piano-badge--black" style="position:absolute;left:50%;bottom:5px;transform:translateX(-50%);` +
          `width:20px;height:20px;border-radius:999px;display:flex;align-items:center;justify-content:center;` +
          `font-size:9px;font-weight:800;letter-spacing:-0.03em;color:#ffffff;` +
          `background:${hl.color};` +
          `border:${hl.source === "both" ? "2px solid #ffffff" : "1.5px solid rgba(255,255,255,0.9)"};` +
          `box-shadow:0 0 10px ${hl.color}, 0 2px 4px rgba(0,0,0,0.55);` +
          `pointer-events:none;line-height:1;">${esc(label)}</span>`
        : "";

      return (
        `<button type="button" class="mel-piano-key mel-piano-key--black${hl ? " is-active" : ""}" ` +
        `data-act="mel-audition-pitch" data-pitch="${key.midi}" ` +
        `aria-label="${esc(titleText)}" title="${esc(titleText)}" ` +
        `style="pointer-events:auto;position:absolute;top:0;left:${leftPct.toFixed(4)}%;width:${blackWidthPct.toFixed(4)}%;height:62%;` +
        `margin:0;padding:0;min-width:0;z-index:2;border:1px solid #0e1015;border-top:0;border-radius:0 0 4px 4px;` +
        `cursor:pointer;transition:filter 120ms ease;${bgStyle}">` +
        `${badgeHtml}</button>`
      );
    })
    .join("");

  return (
    `<div class="mel-piano-wrap" role="group" aria-label="4-octave interactive piano keyboard C2 to C6" ` +
    `style="position:relative;width:100%;height:142px;background:#111318;border:1px solid #2b2f3a;` +
    `border-radius:8px;overflow:hidden;box-shadow:inset 0 2px 8px rgba(0,0,0,0.5);">` +
    `<div class="mel-piano-whites" style="display:flex;width:100%;height:100%;">${whiteHtml}</div>` +
    `<div class="mel-piano-blacks" style="position:absolute;inset:0;pointer-events:none;">` +
    `<div style="position:relative;width:100%;height:100%;pointer-events:none;">${blackHtml}</div>` +
    `</div>` +
    `</div>`
  );
}

// ---------------------------------------------------------------------------
// Guitar Fretboard Visualizer Renderer (6 strings × 12 frets, Standard Tuning)
// ---------------------------------------------------------------------------

// Standard tuning E2 A2 D3 G3 B3 E4 = [40, 45, 50, 55, 59, 64]
// Rendered high-E (top) down to low-E (bottom), matching standard fretboard view.
const GUITAR_STRINGS_TOP_DOWN = [
  { label: "E4", openMidi: 64, gaugePx: 1.2 },
  { label: "B3", openMidi: 59, gaugePx: 1.5 },
  { label: "G3", openMidi: 55, gaugePx: 1.8 },
  { label: "D3", openMidi: 50, gaugePx: 2.2 },
  { label: "A2", openMidi: 45, gaugePx: 2.6 },
  { label: "E2", openMidi: 40, gaugePx: 3.0 },
] as const;

const GUITAR_FRET_COUNT = 12;
const SINGLE_INLAY_FRETS = new Set([3, 5, 7, 9]);
const DOUBLE_INLAY_FRETS = new Set([12]);

function renderGuitarFretboard(highlights: Map<number, HighlightedPitch>): string {
  // Grid columns: fret 0 (open string / nut) + frets 1..12
  const gridCols = `44px repeat(${GUITAR_FRET_COUNT}, minmax(0, 1fr))`;

  // Inlay markers rendered behind strings
  const inlayColsHtml = Array.from({ length: GUITAR_FRET_COUNT + 1 }, (_, fret) => {
    if (SINGLE_INLAY_FRETS.has(fret)) {
      return (
        `<div style="position:relative;height:100%;">` +
        `<span style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);` +
        `width:9px;height:9px;border-radius:999px;background:rgba(240,224,195,0.22);"></span>` +
        `</div>`
      );
    }
    if (DOUBLE_INLAY_FRETS.has(fret)) {
      return (
        `<div style="position:relative;height:100%;">` +
        `<span style="position:absolute;left:50%;top:28%;transform:translate(-50%,-50%);` +
        `width:9px;height:9px;border-radius:999px;background:rgba(240,224,195,0.26);"></span>` +
        `<span style="position:absolute;left:50%;top:72%;transform:translate(-50%,-50%);` +
        `width:9px;height:9px;border-radius:999px;background:rgba(240,224,195,0.26);"></span>` +
        `</div>`
      );
    }
    return `<div></div>`;
  }).join("");

  const stringRowsHtml = GUITAR_STRINGS_TOP_DOWN.map((str) => {
    const cellsHtml = Array.from({ length: GUITAR_FRET_COUNT + 1 }, (_, fret) => {
      const midi = str.openMidi + fret;
      const hl = highlights.get(midi);
      const defaultName = midiToDefaultNoteName(midi);
      const badgeLabel = hl ? formatBadgeLabel(hl.noteName, midi) : "";
      const titleText = hl
        ? `${str.label} fret ${fret} — ${hl.noteName || defaultName}${hl.degree ? ` (deg ${hl.degree})` : ""}`
        : `${str.label} fret ${fret} (${defaultName})`;

      const isNut = fret === 0;
      const borderRight = isNut
        ? "3px solid #d7cbb8"
        : "1px solid rgba(215, 203, 184, 0.24)";

      const openLabelHtml =
        isNut && !hl
          ? `<span style="position:relative;z-index:2;font-size:10px;font-weight:700;color:#9da4b8;` +
            `background:#17181f;padding:1px 4px;border-radius:4px;line-height:1.1;">${esc(str.label)}</span>`
          : "";

      const dotHtml = hl
        ? `<span class="mel-guitar-dot" style="position:relative;z-index:3;width:20px;height:20px;border-radius:999px;` +
          `display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:800;color:#ffffff;` +
          `background:${hl.color};` +
          `border:${hl.source === "both" ? "2px solid #ffffff" : "1.5px solid rgba(255,255,255,0.9)"};` +
          `box-shadow:0 0 10px ${hl.color}, 0 1px 4px rgba(0,0,0,0.65);line-height:1;">${esc(badgeLabel)}</span>`
        : "";

      return (
        `<button type="button" class="mel-guitar-cell${isNut ? " mel-guitar-cell--open" : ""}${hl ? " is-active" : ""}" ` +
        `data-act="mel-audition-pitch" data-pitch="${midi}" ` +
        `aria-label="${esc(titleText)}" title="${esc(titleText)}" ` +
        `style="position:relative;display:flex;align-items:center;justify-content:center;height:22px;` +
        `margin:0;padding:0;min-width:0;border:0;border-right:${borderRight};border-radius:0;` +
        `background:${isNut ? "rgba(15,17,22,0.72)" : "transparent"};cursor:pointer;">` +
        `${openLabelHtml}${dotHtml}</button>`
      );
    }).join("");

    return (
      `<div class="mel-guitar-string" style="position:relative;display:grid;grid-template-columns:${gridCols};align-items:center;">` +
      `<span aria-hidden="true" style="position:absolute;left:44px;right:0;top:50%;transform:translateY(-50%);` +
      `height:${str.gaugePx}px;background:linear-gradient(180deg, #d7dce6 0%, #8f96a8 100%);` +
      `opacity:0.78;pointer-events:none;z-index:1;"></span>` +
      `${cellsHtml}` +
      `</div>`
    );
  }).join("");

  const fretNumbersHtml = Array.from({ length: GUITAR_FRET_COUNT + 1 }, (_, fret) => {
    const isMarker = SINGLE_INLAY_FRETS.has(fret) || DOUBLE_INLAY_FRETS.has(fret);
    const label = fret === 0 ? "OPEN" : String(fret);
    return (
      `<span style="text-align:center;font-size:10px;font-weight:${isMarker ? "700" : "500"};` +
      `color:${isMarker ? "#f5c26b" : "#7e8699"};letter-spacing:0.02em;user-select:none;">${label}</span>`
    );
  }).join("");

  return (
    `<div class="mel-guitar-wrap" role="group" aria-label="6-string 12-fret interactive guitar fretboard" ` +
    `style="width:100%;background:#14161c;border:1px solid #2b2f3a;border-radius:8px;padding:8px 8px 6px;">` +
    `<div class="mel-guitar-neck" style="position:relative;border-radius:6px;overflow:hidden;` +
    `border:1px solid rgba(215,203,184,0.22);` +
    `background:linear-gradient(180deg, #271d17 0%, #1e1612 55%, #17110e 100%);">` +
    `<div aria-hidden="true" style="position:absolute;inset:0;display:grid;grid-template-columns:${gridCols};pointer-events:none;z-index:0;">` +
    `${inlayColsHtml}</div>` +
    `<div style="position:relative;z-index:2;display:flex;flex-direction:column;">${stringRowsHtml}</div>` +
    `</div>` +
    `<div class="mel-guitar-frets" style="display:grid;grid-template-columns:${gridCols};margin-top:5px;">` +
    `${fretNumbersHtml}</div>` +
    `</div>`
  );
}

// ---------------------------------------------------------------------------
// Public Renderer 1: Instrument Visualizer
// ---------------------------------------------------------------------------

function segBtnStyle(active: boolean): string {
  if (active) {
    return (
      `display:inline-flex;align-items:center;gap:5px;padding:4px 11px;border:0;border-radius:999px;` +
      `background:#5db7f4;color:#0b1520;font-size:12px;font-weight:700;cursor:pointer;line-height:1.2;` +
      `box-shadow:0 0 10px rgba(93,183,244,0.35);`
    );
  }
  return (
    `display:inline-flex;align-items:center;gap:5px;padding:4px 11px;border:0;border-radius:999px;` +
    `background:transparent;color:#d0d5e2;font-size:12px;font-weight:600;cursor:pointer;line-height:1.2;`
  );
}

export function renderInstrumentVisualizer(input: VisualizerRenderInput): string {
  const mode = input.mode === "guitar" ? "guitar" : "piano";
  const show =
    input.show === "melody" || input.show === "chords" ? input.show : "both";
  const highlights = filterAndIndexHighlights(input.highlights, show);

  const chordRoman = input.activeChordRoman?.trim() || "";
  const chordSymbol = input.activeChordSymbol?.trim() || "";
  const activeChordBadge =
    chordRoman || chordSymbol
      ? `<div class="mel-vis-chord-pill" style="display:inline-flex;align-items:center;gap:6px;` +
        `padding:3px 10px;border-radius:999px;background:rgba(255,255,255,0.06);` +
        `border:1px solid rgba(255,255,255,0.12);font-size:12px;color:#e8ecf6;">` +
        (chordRoman
          ? `<span style="font-weight:800;color:#f5c26b;">${esc(chordRoman)}</span>`
          : "") +
        (chordRoman && chordSymbol
          ? `<span style="color:#6d7488;">·</span>`
          : "") +
        (chordSymbol
          ? `<span style="font-weight:600;color:#d6dbea;">${esc(chordSymbol)}</span>`
          : "") +
        `</div>`
      : "";

  const controlStrip =
    `<div class="mel-vis-bar" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:10px;">` +
    `<div class="mel-vis-mode-group" role="group" aria-label="Instrument mode" ` +
    `style="display:inline-flex;align-items:center;gap:2px;padding:2px;border-radius:999px;` +
    `background:#13151b;border:1px solid #303543;">` +
    `<button type="button" class="mel-vis-btn${mode === "piano" ? " is-active" : ""}" ` +
    `data-act="mel-vis-mode" data-mode="piano" aria-pressed="${mode === "piano" ? "true" : "false"}" ` +
    `style="${segBtnStyle(mode === "piano")}">${ICON_PIANO}<span>Piano</span></button>` +
    `<button type="button" class="mel-vis-btn${mode === "guitar" ? " is-active" : ""}" ` +
    `data-act="mel-vis-mode" data-mode="guitar" aria-pressed="${mode === "guitar" ? "true" : "false"}" ` +
    `style="${segBtnStyle(mode === "guitar")}">${ICON_GUITAR}<span>Guitar</span></button>` +
    `</div>` +
    `${activeChordBadge}` +
    `<div class="mel-vis-show-wrap" style="display:inline-flex;align-items:center;gap:8px;">` +
    `<span style="font-size:10px;font-weight:700;letter-spacing:0.08em;color:#8e96ab;text-transform:uppercase;">SHOW:</span>` +
    `<div class="mel-vis-show-group" role="group" aria-label="Highlight filter" ` +
    `style="display:inline-flex;align-items:center;gap:2px;padding:2px;border-radius:999px;` +
    `background:#13151b;border:1px solid #303543;">` +
    `<button type="button" class="mel-vis-btn${show === "melody" ? " is-active" : ""}" ` +
    `data-act="mel-vis-show" data-show="melody" aria-pressed="${show === "melody" ? "true" : "false"}" ` +
    `style="${segBtnStyle(show === "melody")}">${ICON_MELODY}<span>Melody</span></button>` +
    `<button type="button" class="mel-vis-btn${show === "chords" ? " is-active" : ""}" ` +
    `data-act="mel-vis-show" data-show="chords" aria-pressed="${show === "chords" ? "true" : "false"}" ` +
    `style="${segBtnStyle(show === "chords")}">${ICON_CHORDS}<span>Chords</span></button>` +
    `<button type="button" class="mel-vis-btn${show === "both" ? " is-active" : ""}" ` +
    `data-act="mel-vis-show" data-show="both" aria-pressed="${show === "both" ? "true" : "false"}" ` +
    `style="${segBtnStyle(show === "both")}"><span>Both</span></button>` +
    `</div>` +
    `</div>` +
    `</div>`;

  const instrumentBody =
    mode === "guitar"
      ? renderGuitarFretboard(highlights)
      : renderPianoKeyboard(highlights);

  return (
    `<section class="mel-vis-panel" aria-label="Interactive instrument visualizer" ` +
    `style="background:#16181f;border:1px solid #2b2f3a;border-radius:12px;padding:12px 14px;">` +
    `${controlStrip}${instrumentBody}</section>`
  );
}

// ---------------------------------------------------------------------------
// Public Renderer 2: Song Stats Card
// ---------------------------------------------------------------------------

function renderMetaRow(label: string, value: string): string {
  return (
    `<div class="mel-stats-row" style="display:flex;align-items:baseline;justify-content:space-between;gap:12px;padding:3px 0;">` +
    `<span style="font-size:12px;color:#b8aa95;white-space:nowrap;">${esc(label)}</span>` +
    `<span style="font-size:12.5px;font-weight:700;color:#f6efe4;text-align:right;">${esc(value)}</span>` +
    `</div>`
  );
}

function renderMetricBar(label: string, rawScore: number): string {
  const score = clampScore(rawScore);
  return (
    `<div class="mel-stats-metric" style="display:flex;flex-direction:column;gap:4px;">` +
    `<div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px;">` +
    `<span style="font-size:12px;color:#c7b8a0;">${esc(label)}</span>` +
    `<span style="font-size:12.5px;font-weight:800;color:#f8d486;font-variant-numeric:tabular-nums;">${score}</span>` +
    `</div>` +
    `<div role="progressbar" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${score}" ` +
    `style="width:100%;height:6px;border-radius:999px;background:rgba(255,220,165,0.12);overflow:hidden;">` +
    `<div style="width:${score}%;height:100%;border-radius:999px;` +
    `background:linear-gradient(90deg, #d9822b 0%, #f5b942 65%, #ffd97d 100%);` +
    `box-shadow:0 0 8px rgba(245,185,66,0.45);"></div>` +
    `</div>` +
    `</div>`
  );
}

export function renderSongStatsCard(stats: StatsCardInput): string {
  const bpm = safeInt(stats.bpm, 120);
  const noteCount = Math.max(0, safeInt(stats.noteCount, 0));
  const chromaticCount = Math.max(0, safeInt(stats.chromaticCount, 0));

  const metaRows = [
    renderMetaRow("Key", stats.keyLabel || "—"),
    renderMetaRow("Tempo", `${bpm} BPM`),
    renderMetaRow("Meter", stats.meter || "4/4"),
    renderMetaRow("Melody Range", stats.melodyRange || "—"),
    renderMetaRow("Mood", stats.mood || "—"),
    renderMetaRow("Most Used Chord", stats.mostUsedChord || "—"),
    renderMetaRow("Notes / Chromatic", `${noteCount} / ${chromaticCount}`),
  ].join("");

  const metricsHtml = [
    renderMetricBar("Chord Complexity", stats.chordComplexity),
    renderMetricBar("Melodic Complexity", stats.melodicComplexity),
    renderMetricBar("Chord-Melody Tension", stats.chordMelodyTension),
    renderMetricBar("Chord Prog. Novelty", stats.chordProgNovelty),
  ].join("");

  const insightsListHtml =
    stats.insights.length > 0
      ? `<ul class="mel-stats-insights-list" style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px;">` +
        stats.insights
          .map(
            (item) =>
              `<li style="position:relative;padding-left:13px;font-size:12px;line-height:1.45;color:#e6dccb;">` +
              `<span aria-hidden="true" style="position:absolute;left:0;top:6px;width:5px;height:5px;` +
              `border-radius:999px;background:#f5b942;"></span>${esc(item)}</li>`,
          )
          .join("") +
        `</ul>`
      : `<p style="margin:0;font-size:12px;color:#9b8e7a;">Add chords and melody notes to generate songwriting insights.</p>`;

  return (
    `<aside class="mel-stats-card" aria-label="Song stats" ` +
    `style="background:linear-gradient(165deg, #2b1d0f 0%, #1c1510 56%, #151210 100%);` +
    `border:1px solid rgba(245,185,66,0.32);border-radius:12px;padding:16px;` +
    `box-shadow:0 8px 24px rgba(0,0,0,0.42), inset 0 1px 0 rgba(255,217,125,0.12);` +
    `color:#f6efe4;display:flex;flex-direction:column;gap:14px;">` +
    `<header class="mel-stats-header" style="display:flex;align-items:center;justify-content:space-between;gap:8px;` +
    `padding-bottom:10px;border-bottom:1px solid rgba(245,185,66,0.2);">` +
    `<h3 style="margin:0;font-size:12px;font-weight:800;letter-spacing:0.09em;text-transform:uppercase;color:#f5c26b;">SONG STATS</h3>` +
    `<span class="mel-stats-key-badge" style="padding:2px 9px;border-radius:999px;` +
    `background:rgba(245,185,66,0.16);border:1px solid rgba(245,185,66,0.42);` +
    `font-size:11px;font-weight:700;color:#ffe09e;white-space:nowrap;">${esc(stats.keyLabel || "—")}</span>` +
    `</header>` +
    `<div class="mel-stats-meta" style="display:flex;flex-direction:column;gap:2px;">${metaRows}</div>` +
    `<div class="mel-stats-metrics" style="display:flex;flex-direction:column;gap:10px;` +
    `padding-top:12px;border-top:1px solid rgba(245,185,66,0.18);">${metricsHtml}</div>` +
    `<div class="mel-stats-insights" style="display:flex;flex-direction:column;gap:8px;` +
    `padding-top:12px;border-top:1px solid rgba(245,185,66,0.18);">` +
    `<h4 style="margin:0;font-size:11px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#d9a654;">Songwriting Insights</h4>` +
    `${insightsListHtml}` +
    `</div>` +
    `</aside>`
  );
}
