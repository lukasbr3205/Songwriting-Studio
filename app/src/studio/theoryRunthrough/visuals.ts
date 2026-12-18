// Pure, XSS-safe SVG & HTML visualizers for the Complete Music Theory Runthrough.
// Renders piano keyboard voicings, guitar chord diagrams, tension curves,
// voice-leading analysis, and the interactive chord inspector panel.

import { parseChord, pitchClass, type Quality } from "../../theory/chords.ts";
import { guitarShapes } from "../guitar.ts";
import type { ChordStep } from "./types.ts";

export interface VoiceLeadingStep {
  readonly from: string;
  readonly to: string;
  readonly commonTones: readonly string[];
  readonly halfStepMoves: readonly string[];
  readonly bassMotion: string;
}

type HarmonicRole = "root" | "third" | "fifth" | "seventh" | "ext" | "bass";

const ROLE_COLORS: Record<HarmonicRole, string> = {
  root: "#dc2626",
  third: "#ea580c",
  fifth: "#2563eb",
  seventh: "#7c3aed",
  ext: "#0d9488",
  bass: "#4f46e5",
};

const SLASH_BASS_COLOR = "#4f46e5";

const WHITE_PCS = new Set([0, 2, 4, 5, 7, 9, 11]);
const WHITE_INDEX_IN_OCTAVE: Record<number, number> = {
  0: 0,
  2: 1,
  4: 2,
  5: 3,
  7: 4,
  9: 5,
  11: 6,
};
// Black key x-position in white-key units (left edge of the black key relative to octave start)
const BLACK_OFFSET_IN_OCTAVE: Record<number, number> = {
  1: 0.68,
  3: 1.72,
  6: 3.66,
  8: 4.7,
  10: 5.74,
};

const GUITAR_STRING_LABELS = ["E", "A", "D", "G", "B", "e"] as const;
const GUITAR_OPEN_PCS = [4, 9, 2, 7, 11, 4] as const;

const INTERVAL_NAMES: Record<number, string> = {
  1: "½",
  2: "M2",
  3: "m3",
  4: "M3",
  5: "P4",
  6: "TT",
};

function esc(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function mod12(n: number): number {
  return ((n % 12) + 12) % 12;
}

function noteRoleForQuality(quality: Quality, index: number): HarmonicRole {
  if (index === 0) return "root";
  if (quality === "sus2" || quality === "sus4") {
    return index === 1 ? "ext" : "fifth";
  }
  if (quality === "6" || quality === "m6" || quality === "add9") {
    if (index === 1) return "third";
    if (index === 2) return "fifth";
    return "ext";
  }
  if (index === 1) return "third";
  if (index === 2) return "fifth";
  if (index === 3) return "seventh";
  return "ext";
}

interface PianoKeyHighlight {
  readonly label: string;
  readonly role: HarmonicRole;
  readonly isSlashBass: boolean;
}

function buildPianoHighlights(chordSymbol: string): Map<number, PianoKeyHighlight> | null {
  let parsed: ReturnType<typeof parseChord>;
  try {
    parsed = parseChord(chordSymbol);
  } catch {
    return null;
  }

  const rootPc = pitchClass(parsed.root);
  const bassPc = pitchClass(parsed.bass);
  const hasSlashBass = bassPc !== rootPc;
  const highlights = new Map<number, PianoKeyHighlight>();

  if (hasSlashBass) {
    // Place slash bass in lower octave (C3..B3, semitones 0..11)
    let bassRole: HarmonicRole = "bass";
    let bassLabel = parsed.bass;

    for (let i = 0; i < parsed.notes.length; i++) {
      const note = parsed.notes[i];
      const pc = pitchClass(note);
      const role = noteRoleForQuality(parsed.quality, i);
      if (pc === bassPc) {
        bassRole = role;
        bassLabel = note;
        continue;
      }
      // Every chord tone sits strictly above bassPc and within 0..23
      const semi = pc > bassPc ? pc : pc + 12;
      if (!highlights.has(semi)) {
        highlights.set(semi, { label: note, role, isSlashBass: false });
      }
    }

    highlights.set(bassPc, {
      label: bassLabel,
      role: bassRole,
      isSlashBass: true,
    });
  } else {
    // Root position ascending from root in octave 3 (0..11)
    for (let i = 0; i < parsed.notes.length; i++) {
      const note = parsed.notes[i];
      const pc = pitchClass(note);
      const role = noteRoleForQuality(parsed.quality, i);
      let semi: number;
      if (i === 0) {
        semi = rootPc;
      } else if (role === "ext" && (parsed.quality === "add9" || parsed.quality === "9" || parsed.quality === "maj9" || parsed.quality === "min9")) {
        // Prefer 9th in the upper octave when it fits inside C3..B4
        const upper9 = rootPc + 14;
        semi = upper9 <= 23 ? upper9 : (pc > rootPc ? pc : pc + 12);
      } else {
        semi = pc > rootPc ? pc : pc + 12;
      }
      if (!highlights.has(semi)) {
        highlights.set(semi, { label: note, role, isSlashBass: false });
      }
    }
  }

  return highlights;
}

/**
 * Renders a crisp 2-octave inline SVG piano keyboard (C3..B4, 14 white + 10 black keys)
 * highlighting chord tones color-coded by harmonic role. Returns "" on invalid input.
 */
export function renderPianoKeyboardSvg(chordSymbol: string): string {
  const highlights = buildPianoHighlights(chordSymbol);
  if (!highlights) return "";

  const padX = 4;
  const padY = 4;
  const whiteW = 22;
  const whiteH = 84;
  const blackW = 14;
  const blackH = 52;
  const totalW = padX * 2 + 14 * whiteW;
  const totalH = padY * 2 + whiteH;

  const whiteKeys: string[] = [];
  const blackKeys: string[] = [];

  for (let semi = 0; semi < 24; semi++) {
    const octave = Math.floor(semi / 12);
    const pc = semi % 12;
    const hl = highlights.get(semi);

    if (WHITE_PCS.has(pc)) {
      const idx = octave * 7 + WHITE_INDEX_IN_OCTAVE[pc];
      const x = padX + idx * whiteW;
      const y = padY;
      const fill = hl ? ROLE_COLORS[hl.role] : "#ffffff";
      const stroke = hl?.isSlashBass ? SLASH_BASS_COLOR : "#cbd5e1";
      const strokeW = hl?.isSlashBass ? "2.4" : "1";

      whiteKeys.push(
        `<rect x="${x}" y="${y}" width="${whiteW}" height="${whiteH}" rx="2.5" ` +
          `fill="${fill}" stroke="${stroke}" stroke-width="${strokeW}"/>`,
      );

      if (hl?.isSlashBass) {
        whiteKeys.push(
          `<rect x="${x + 2}" y="${y + 2}" width="${whiteW - 4}" height="${whiteH - 4}" rx="1.5" ` +
            `fill="none" stroke="#ffffff" stroke-width="1.2" stroke-dasharray="2.5 2"/>`,
        );
      }

      if (hl) {
        const fontSize = hl.label.length > 2 ? "7.5" : "9";
        whiteKeys.push(
          `<text x="${x + whiteW / 2}" y="${y + whiteH - 8}" text-anchor="middle" ` +
            `fill="#ffffff" font-size="${fontSize}" font-weight="700" font-family="system-ui, -apple-system, sans-serif">` +
            `${esc(hl.label)}</text>`,
        );
      }
    } else {
      const offset = octave * 7 + BLACK_OFFSET_IN_OCTAVE[pc];
      const x = Number((padX + offset * whiteW).toFixed(2));
      const y = padY;
      const fill = hl ? ROLE_COLORS[hl.role] : "#1e293b";
      const stroke = hl?.isSlashBass ? SLASH_BASS_COLOR : "#0f172a";
      const strokeW = hl?.isSlashBass ? "2.2" : "1";

      blackKeys.push(
        `<rect x="${x}" y="${y}" width="${blackW}" height="${blackH}" rx="2" ` +
          `fill="${fill}" stroke="${stroke}" stroke-width="${strokeW}"/>`,
      );

      if (hl?.isSlashBass) {
        blackKeys.push(
          `<rect x="${x + 1.5}" y="${y + 1.5}" width="${blackW - 3}" height="${blackH - 3}" rx="1.2" ` +
            `fill="none" stroke="#ffffff" stroke-width="1"/>`,
        );
      }

      if (hl) {
        const fontSize = hl.label.length > 2 ? "6.2" : "7.2";
        blackKeys.push(
          `<text x="${(x + blackW / 2).toFixed(2)}" y="${y + blackH - 6}" text-anchor="middle" ` +
            `fill="#ffffff" font-size="${fontSize}" font-weight="700" font-family="system-ui, -apple-system, sans-serif">` +
            `${esc(hl.label)}</text>`,
        );
      }
    }
  }

  return (
    `<svg class="tr-piano-svg" viewBox="0 0 ${totalW} ${totalH}" role="img" ` +
    `aria-label="Piano keyboard voicing for ${esc(chordSymbol)}">` +
    `<rect x="0" y="0" width="${totalW}" height="${totalH}" rx="6" fill="#f1f5f9"/>` +
    whiteKeys.join("") +
    blackKeys.join("") +
    `</svg>`
  );
}

function renderGuitarFallbackSvg(chordSymbol: string): string {
  return (
    `<svg class="tr-guitar-svg tr-guitar-fallback" viewBox="0 0 132 146" role="img" ` +
    `aria-label="No compact guitar diagram for ${esc(chordSymbol)} — voicing shown on piano">` +
    `<rect x="4" y="4" width="124" height="138" rx="8" fill="var(--tr-svg-bg, #232730)" stroke="var(--tr-svg-grid, #3f4654)" stroke-width="1.2" stroke-dasharray="4 3"/>` +
    `<text x="66" y="66" text-anchor="middle" fill="#64748b" font-size="10.5" font-weight="600" font-family="system-ui, -apple-system, sans-serif">Voicing shown</text>` +
    `<text x="66" y="82" text-anchor="middle" fill="#64748b" font-size="10.5" font-weight="600" font-family="system-ui, -apple-system, sans-serif">on piano</text>` +
    `</svg>`
  );
}

function sortedGuitarShapes(chordSymbol: string): readonly number[][] {
  let shapes: number[][];
  try {
    shapes = guitarShapes(chordSymbol, 0);
  } catch {
    return [];
  }
  return shapes
    .filter((sh) => sh.length === 6)
    .slice()
    .sort((a, b) => {
      const aFrets = a.filter((f) => f > 0);
      const bFrets = b.filter((f) => f > 0);
      const aMin = aFrets.length > 0 ? Math.min(...aFrets) : 0;
      const bMin = bFrets.length > 0 ? Math.min(...bFrets) : 0;
      return aMin - bMin;
    });
}

const GUITAR_OPEN_MIDI = [40, 45, 50, 55, 59, 64] as const;

export function getGuitarVoicingCount(chordSymbol: string): number {
  return sortedGuitarShapes(chordSymbol).length;
}

/**
 * Returns the exact sounding MIDI pitches (low E to high e) for the chosen guitar voicing index.
 * Muted strings (-1) are omitted. Returns null if no playable guitar shape exists.
 */
export function getGuitarVoicingMidiPitches(
  chordSymbol: string,
  voicingIndex = 0,
): number[] | null {
  const shapes = sortedGuitarShapes(chordSymbol);
  if (shapes.length === 0) return null;
  const safeIdx = ((voicingIndex % shapes.length) + shapes.length) % shapes.length;
  const shape = shapes[safeIdx];
  const pitches: number[] = [];
  for (let i = 0; i < 6; i++) {
    const fret = shape[i];
    if (fret >= 0) pitches.push(GUITAR_OPEN_MIDI[i] + fret);
  }
  return pitches.length > 0 ? pitches : null;
}

/**
 * Renders a crisp 6-string × 5-fret inline SVG guitar chord diagram using guitarShapes(chordSymbol, 0).
 * Supports cycling through alternate voicings up the neck via voicingIndex.
 */
export function renderGuitarFretboardSvg(chordSymbol: string, voicingIndex = 0): string {
  const shapes = sortedGuitarShapes(chordSymbol);
  if (shapes.length === 0) {
    return renderGuitarFallbackSvg(chordSymbol);
  }
  const safeIdx = ((voicingIndex % shapes.length) + shapes.length) % shapes.length;
  const shape = shapes[safeIdx];

  let rootPc = -1;
  try {
    rootPc = pitchClass(parseChord(chordSymbol).root);
  } catch {
    rootPc = -1;
  }

  const fretted = shape.filter((f) => f > 0);
  const minFret = fretted.length > 0 ? Math.min(...fretted) : 1;
  const maxFret = fretted.length > 0 ? Math.max(...fretted) : 1;
  const baseFret = maxFret <= 5 ? 1 : minFret;

  const width = 132;
  const height = 146;
  const gridLeft = 28;
  const gridTop = 26;
  const stringSpacing = 17;
  const fretSpacing = 20;
  const numStrings = 6;
  const numFrets = 5;
  const gridW = (numStrings - 1) * stringSpacing;
  const gridH = numFrets * fretSpacing;

  const parts: string[] = [];

  // Background
  parts.push(`<rect x="0" y="0" width="${width}" height="${height}" rx="8" fill="var(--tr-svg-bg, #232730)" stroke="var(--tr-svg-grid, #3f4654)" stroke-width="1"/>`);

  // Horizontal fret lines
  for (let f = 0; f <= numFrets; f++) {
    const y = gridTop + f * fretSpacing;
    if (f === 0 && baseFret === 1) {
      parts.push(
        `<line x1="${gridLeft - 1}" y1="${y}" x2="${gridLeft + gridW + 1}" y2="${y}" stroke="var(--tr-svg-ink, #f1f5f9)" stroke-width="3.6" stroke-linecap="round"/>`,
      );
    } else {
      parts.push(
        `<line x1="${gridLeft}" y1="${y}" x2="${gridLeft + gridW}" y2="${y}" stroke="var(--tr-svg-grid, #3f4654)" stroke-width="1.2"/>`,
      );
    }
  }

  // Vertical string lines
  for (let s = 0; s < numStrings; s++) {
    const x = gridLeft + s * stringSpacing;
    const strokeW = (1.8 - s * 0.16).toFixed(2);
    parts.push(
      `<line x1="${x}" y1="${gridTop}" x2="${x}" y2="${gridTop + gridH}" stroke="#64748b" stroke-width="${strokeW}"/>`,
    );
  }

  // Base fret label when above nut
  if (baseFret > 1) {
    parts.push(
      `<text x="${gridLeft - 7}" y="${gridTop + fretSpacing * 0.5 + 3.5}" text-anchor="end" ` +
        `fill="var(--tr-svg-muted, #94a3b8)" font-size="10" font-weight="700" font-family="system-ui, -apple-system, sans-serif">${baseFret}fr</text>`,
    );
  }

  // Open / muted indicators and fretted dots
  for (let s = 0; s < numStrings; s++) {
    const fret = shape[s];
    const x = gridLeft + s * stringSpacing;

    if (fret < 0) {
      parts.push(
        `<text x="${x}" y="${gridTop - 8}" text-anchor="middle" fill="#94a3b8" font-size="11" font-weight="700" ` +
          `font-family="system-ui, -apple-system, sans-serif">X</text>`,
      );
    } else if (fret === 0) {
      const isRoot = rootPc >= 0 && GUITAR_OPEN_PCS[s] === rootPc;
      parts.push(
        `<circle cx="${x}" cy="${gridTop - 11}" r="4.2" fill="none" stroke="${isRoot ? ROLE_COLORS.root : "var(--tr-svg-ink, #e2e8f0)"}" stroke-width="1.7"/>`,
      );
    } else {
      const rel = fret - baseFret;
      if (rel >= 0 && rel < numFrets) {
        const cy = gridTop + (rel + 0.5) * fretSpacing;
        const pc = mod12(GUITAR_OPEN_PCS[s] + fret);
        const isRoot = rootPc >= 0 && pc === rootPc;
        parts.push(
          `<circle cx="${x}" cy="${cy}" r="6.2" fill="${isRoot ? ROLE_COLORS.root : "var(--tr-svg-dot, #e2e8f0)"}"/>`,
        );
      }
    }

    // Bottom string labels
    parts.push(
      `<text x="${x}" y="${gridTop + gridH + 14}" text-anchor="middle" fill="#64748b" font-size="9" font-weight="600" ` +
        `font-family="system-ui, -apple-system, sans-serif">${GUITAR_STRING_LABELS[s]}</text>`,
    );
  }

  const shapeDesc = shape.map((f) => (f < 0 ? "X" : String(f))).join(" ");
  return (
    `<svg class="tr-guitar-svg" viewBox="0 0 ${width} ${height}" role="img" ` +
    `aria-label="Guitar diagram for ${esc(chordSymbol)}, frets ${esc(shapeDesc)}">` +
    parts.join("") +
    `</svg>`
  );
}

/**
 * Analyzes voice leading between two chord symbols: common tones, half-step moves, and bass motion.
 * Returns null if either chord symbol cannot be parsed.
 */
export function analyzeVoiceLeading(
  fromSymbol: string,
  toSymbol: string,
): VoiceLeadingStep | null {
  let fromChord: ReturnType<typeof parseChord>;
  let toChord: ReturnType<typeof parseChord>;
  try {
    fromChord = parseChord(fromSymbol);
    toChord = parseChord(toSymbol);
  } catch {
    return null;
  }

  const fromByPc = new Map<number, string>();
  for (const n of fromChord.notes) {
    const pc = pitchClass(n);
    if (!fromByPc.has(pc)) fromByPc.set(pc, n);
  }
  const fromBassPc = pitchClass(fromChord.bass);
  if (!fromByPc.has(fromBassPc)) fromByPc.set(fromBassPc, fromChord.bass);

  const toByPc = new Map<number, string>();
  for (const n of toChord.notes) {
    const pc = pitchClass(n);
    if (!toByPc.has(pc)) toByPc.set(pc, n);
  }
  const toBassPc = pitchClass(toChord.bass);
  if (!toByPc.has(toBassPc)) toByPc.set(toBassPc, toChord.bass);

  const commonPcs = new Set<number>();
  const commonTones: string[] = [];
  for (const [pc, fromName] of fromByPc) {
    const toName = toByPc.get(pc);
    if (toName !== undefined) {
      commonPcs.add(pc);
      commonTones.push(fromName === toName ? fromName : `${fromName}/${toName}`);
    }
  }

  const halfStepMoves: string[] = [];
  const seenMoves = new Set<string>();
  for (const [fPc, fName] of fromByPc) {
    if (commonPcs.has(fPc)) continue;
    const upPc = mod12(fPc + 1);
    const downPc = mod12(fPc - 1);

    if (!commonPcs.has(upPc) && toByPc.has(upPc)) {
      const move = `${fName} → ${toByPc.get(upPc)} (↑½)`;
      if (!seenMoves.has(move)) {
        seenMoves.add(move);
        halfStepMoves.push(move);
      }
    }
    if (!commonPcs.has(downPc) && toByPc.has(downPc)) {
      const move = `${fName} → ${toByPc.get(downPc)} (↓½)`;
      if (!seenMoves.has(move)) {
        seenMoves.add(move);
        halfStepMoves.push(move);
      }
    }
  }

  const rawDiff = mod12(toBassPc - fromBassPc);
  let bassMotion: string;
  if (rawDiff === 0) {
    bassMotion = `Bass pedal (${fromChord.bass})`;
  } else {
    const signed = rawDiff <= 6 ? rawDiff : rawDiff - 12;
    const arrow = signed > 0 ? "↑" : "↓";
    const intervalLabel = INTERVAL_NAMES[Math.abs(signed)] ?? `${Math.abs(signed)}st`;
    bassMotion = `Bass ${arrow}${intervalLabel} (${fromChord.bass} → ${toChord.bass})`;
  }

  return {
    from: fromSymbol,
    to: toSymbol,
    commonTones,
    halfStepMoves,
    bassMotion,
  };
}

/**
 * Computes a Hooktheory-inspired harmonic tension score in the range 10..95
 * based on roman numeral, scale degree, and functional tag.
 */
export function chordTensionScore(step: ChordStep): number {
  const roman = step.roman.trim();
  const fn = (step.functionTag ?? "").toLowerCase();
  const symbol = step.symbol.trim();

  const isSecondary =
    /\/(?:[b#]?[ivIV]+)/.test(roman) ||
    fn.includes("sec.") ||
    fn.includes("secondary") ||
    fn.includes("applied");
  const isTritoneSub = fn.includes("tritone") || /^bII(?:7|9|13)/i.test(roman);
  const isDim =
    roman.includes("°") ||
    roman.includes("ø") ||
    /dim/i.test(roman) ||
    /dim/i.test(symbol) ||
    /m7b5/i.test(symbol) ||
    fn.includes("dim") ||
    fn.includes("passing");
  const isAlteredOrAug =
    roman.includes("+") ||
    /alt|aug|b9|#9|#11|b13/i.test(roman) ||
    /aug/i.test(symbol);
  const isBorrowedOrChromatic =
    step.degree === "chromatic" ||
    fn.includes("borrow") ||
    fn.includes("modal") ||
    fn.includes("mixture") ||
    fn.includes("chromatic") ||
    fn.includes("neapolitan") ||
    fn.includes("picardy") ||
    /^[b#]/.test(roman);
  const isDominantV =
    (/^V(?:7|9|13|sus|add|\b)/.test(roman) || (step.degree === "5" && !/^v(?:[^a-zA-Z]|$)/.test(roman))) &&
    !isSecondary;

  let score: number;

  if (isTritoneSub) {
    score = 90;
  } else if (isSecondary) {
    score = isDim ? 90 : /7|9/.test(roman) || /7|9/.test(symbol) ? 86 : 82;
  } else if (isAlteredOrAug) {
    score = 88;
  } else if (isDim) {
    score = 86;
  } else if (isDominantV) {
    if (/7|9|13/.test(roman) || /7|9/.test(symbol)) {
      score = 82;
    } else if (/sus/i.test(roman) || /sus/i.test(symbol)) {
      score = 66;
    } else {
      score = 72;
    }
  } else if (isBorrowedOrChromatic) {
    score = 66;
    if (/7|9/.test(roman) || /7|9/.test(symbol)) score += 6;
  } else if (step.degree === "7") {
    score = 76;
  } else if (step.degree === "2") {
    score = 50;
  } else if (step.degree === "4") {
    score = /^iv/i.test(roman) && roman.startsWith("iv") ? 58 : 46;
  } else if (step.degree === "3") {
    score = 35;
  } else if (step.degree === "6") {
    score = 30;
  } else if (step.degree === "1") {
    score = 18;
  } else {
    score = 45;
  }

  // Inversion lift (+8)
  const isInversion =
    symbol.includes("/") ||
    /(?:6\/4|6\/5|4\/3|4\/2)$/.test(roman) ||
    fn.includes("inversion") ||
    fn.includes("1st inv") ||
    fn.includes("2nd inv");
  if (isInversion) {
    score += 8;
  }

  // Color extension lift on non-dominant chords
  if (score < 70) {
    if (/(?:maj7|m7|min7|7|9|add9|6)/i.test(symbol)) {
      score += 4;
    }
    if (/sus[24]?/i.test(symbol) || /sus/i.test(roman)) {
      score += 6;
    }
  }

  return Math.max(10, Math.min(95, Math.round(score)));
}

function hashKey(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

function tensionNodeColor(score: number): string {
  if (score >= 72) return "#dc2626";
  if (score >= 44) return "#d97706";
  return "#2563eb";
}

/**
 * Renders a sleek responsive inline SVG (viewBox="0 0 600 68") showing a smooth tension
 * curve with node dots aligned to the chord blocks. Highlights activeStepIndex when >= 0.
 */
export function renderTensionCurveSvg(
  chords: readonly ChordStep[],
  activeStepIndex = -1,
): string {
  if (chords.length === 0) return "";

  const width = 600;
  const height = 68;
  const topY = 12;
  const bottomY = 56;
  const gradId = `tr-tc-${hashKey(chords.map((c) => `${c.roman}:${c.symbol}`).join("|"))}`;

  const points = chords.map((step, i) => {
    const score = chordTensionScore(step);
    const x = Number((((i + 0.5) / chords.length) * width).toFixed(2));
    const norm = (score - 10) / 85;
    const y = Number((bottomY - norm * (bottomY - topY)).toFixed(2));
    return { x, y, score, step };
  });

  // Build smooth cubic Bezier curve path through points
  let linePath = `M ${points[0].x} ${points[0].y}`;
  if (points.length === 1) {
    linePath = `M ${Math.max(0, points[0].x - 30)} ${points[0].y} L ${Math.min(width, points[0].x + 30)} ${points[0].y}`;
  } else {
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const midX = Number(((p0.x + p1.x) / 2).toFixed(2));
      linePath += ` C ${midX} ${p0.y}, ${midX} ${p1.y}, ${p1.x} ${p1.y}`;
    }
  }

  const firstX = points.length === 1 ? Math.max(0, points[0].x - 30) : points[0].x;
  const lastX = points.length === 1 ? Math.min(width, points[0].x + 30) : points[points.length - 1].x;
  const areaPath = `${linePath} L ${lastX} ${height} L ${firstX} ${height} Z`;

  const nodes = points
    .map((pt, i) => {
      const isActive = i === activeStepIndex;
      const color = tensionNodeColor(pt.score);
      const title = esc(`${pt.step.roman} (${pt.step.symbol}) — Tension ${pt.score}/100`);
      return (
        `<g class="tr-tension-node${isActive ? " is-active" : ""}" data-tension-step="${i}">` +
        `<title>${title}</title>` +
        `<circle class="tr-tension-glow" cx="${pt.x}" cy="${pt.y}" r="11" fill="${color}" fill-opacity="0.24"/>` +
        `<circle class="tr-tension-ring" cx="${pt.x}" cy="${pt.y}" r="7.5" fill="none" stroke="${color}" stroke-width="2"/>` +
        `<circle class="tr-tension-dot" cx="${pt.x}" cy="${pt.y}" r="${isActive ? "4.8" : "3.6"}" fill="${color}" stroke="var(--tr-svg-bg, #232730)" stroke-width="1.5"/>` +
        `</g>`
      );
    })
    .join("");

  return (
    `<svg class="tr-tension-svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" ` +
    `role="img" aria-label="Harmonic tension curve across ${chords.length} chords">` +
    `<defs>` +
    `<linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0%" stop-color="#dc2626" stop-opacity="0.22"/>` +
    `<stop offset="55%" stop-color="#f59e0b" stop-opacity="0.10"/>` +
    `<stop offset="100%" stop-color="#2563eb" stop-opacity="0.02"/>` +
    `</linearGradient>` +
    `</defs>` +
    `<line x1="0" y1="${topY}" x2="${width}" y2="${topY}" stroke="var(--tr-svg-grid, rgba(148,163,184,0.28))" stroke-width="1" stroke-dasharray="3 4"/>` +
    `<line x1="0" y1="${(topY + bottomY) / 2}" x2="${width}" y2="${(topY + bottomY) / 2}" stroke="var(--tr-svg-grid, rgba(148,163,184,0.28))" stroke-width="1" stroke-dasharray="3 4"/>` +
    `<line x1="0" y1="${bottomY}" x2="${width}" y2="${bottomY}" stroke="var(--tr-svg-grid, rgba(148,163,184,0.28))" stroke-width="1"/>` +
    `<path d="${areaPath}" fill="url(#${gradId})"/>` +
    `<path d="${linePath}" fill="none" stroke="var(--tr-svg-curve, #94a3b8)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>` +
    nodes +
    `</svg>`
  );
}

/**
 * Renders a rich chord inspector panel with note spelling, Play/Close actions,
 * side-by-side piano & guitar diagrams, and optional voice-leading breakdown to the next chord.
 */
export function renderChordInspectorPanel(
  symbol: string,
  roman: string,
  nextSymbol?: string,
  nextRoman?: string,
  guitarVoicingIndex = 0,
  stepNav?: { readonly canPrev: boolean; readonly canNext: boolean },
): string {
  let noteSpelling = "";
  let bassSuffix = "";
  try {
    const parsed = parseChord(symbol);
    noteSpelling = parsed.notes.join(" – ");
    if (pitchClass(parsed.bass) !== pitchClass(parsed.root)) {
      bassSuffix = ` (Bass: ${parsed.bass})`;
    }
  } catch {
    noteSpelling = "";
  }

  const pianoSvg = renderPianoKeyboardSvg(symbol);
  const voicingCount = getGuitarVoicingCount(symbol);
  const safeVoicingIdx =
    voicingCount > 0 ? ((guitarVoicingIndex % voicingCount) + voicingCount) % voicingCount : 0;
  const guitarSvg = renderGuitarFretboardSvg(symbol, safeVoicingIdx);
  const vl = nextSymbol ? analyzeVoiceLeading(symbol, nextSymbol) : null;

  const legendHtml =
    `<div class="tr-inspector-legend" aria-label="Piano harmonic role colors">` +
    `<span class="tr-role-dot"><i style="background:${ROLE_COLORS.root}"></i>Root</span>` +
    `<span class="tr-role-dot"><i style="background:${ROLE_COLORS.third}"></i>3rd</span>` +
    `<span class="tr-role-dot"><i style="background:${ROLE_COLORS.fifth}"></i>5th</span>` +
    `<span class="tr-role-dot"><i style="background:${ROLE_COLORS.seventh}"></i>7th</span>` +
    `<span class="tr-role-dot"><i style="background:${ROLE_COLORS.ext}"></i>Ext</span>` +
    `<span class="tr-role-dot"><i style="background:${SLASH_BASS_COLOR}"></i>Bass</span>` +
    `</div>`;

  const voiceLeadingHtml = vl
    ? `<div class="tr-inspector-vl">` +
      `<div class="tr-inspector-vl-head">` +
      `<strong>Voice Leading:</strong> ` +
      `<span>${esc(vl.from)}${roman ? ` (${esc(roman)})` : ""} → ${esc(vl.to)}${nextRoman ? ` (${esc(nextRoman)})` : ""}</span>` +
      `</div>` +
      `<div class="tr-inspector-vl-grid">` +
      `<div class="tr-vl-item">` +
      `<span class="tr-vl-label">Common Tones</span>` +
      `<span class="tr-vl-val">${
        vl.commonTones.length > 0
          ? vl.commonTones.map((t) => `<span class="tr-vl-pill">${esc(t)}</span>`).join(" ")
          : `<span class="tr-vl-muted">None (fresh harmony)</span>`
      }</span>` +
      `</div>` +
      `<div class="tr-vl-item">` +
      `<span class="tr-vl-label">Half-Step Moves</span>` +
      `<span class="tr-vl-val">${
        vl.halfStepMoves.length > 0
          ? vl.halfStepMoves.map((m) => `<span class="tr-vl-pill tr-vl-pill-half">${esc(m)}</span>`).join(" ")
          : `<span class="tr-vl-muted">No half-step resolutions</span>`
      }</span>` +
      `</div>` +
      `<div class="tr-vl-item">` +
      `<span class="tr-vl-label">Bass Motion</span>` +
      `<span class="tr-vl-val"><span class="tr-vl-pill tr-vl-pill-bass">${esc(vl.bassMotion)}</span></span>` +
      `</div>` +
      `</div>` +
      `</div>`
    : "";

  return (
    `<div class="tr-inspector" role="region" aria-label="Chord inspector for ${esc(symbol)}">` +
    `<div class="tr-inspector-head">` +
    `<div class="tr-inspector-title-group">` +
    `<div class="tr-inspector-heading">` +
    `<strong class="tr-inspector-symbol">${esc(symbol)}</strong>` +
    (roman ? `<span class="tr-inspector-roman">${esc(roman)}</span>` : "") +
    `</div>` +
    (noteSpelling
      ? `<div class="tr-inspector-notes">${esc(noteSpelling + bassSuffix)}</div>`
      : "") +
    `</div>` +
    `<div class="tr-inspector-actions">` +
    (stepNav
      ? `<button type="button" class="tr-btn tr-btn-step" data-act="tr-inspect-prev" aria-label="Previous chord"${stepNav.canPrev ? "" : " disabled"}>◀ Prev</button>` +
        `<button type="button" class="tr-btn tr-btn-step" data-act="tr-inspect-next" aria-label="Next chord"${stepNav.canNext ? "" : " disabled"}>Next ▶</button>`
      : "") +
    `<button type="button" class="tr-btn tr-btn-play" data-act="tr-chord" data-symbol="${esc(symbol)}">▶ Play</button>` +
    `<button type="button" class="tr-btn tr-btn-close" data-act="tr-close-inspector" aria-label="Close chord inspector">✕</button>` +
    `</div>` +
    `</div>` +
    `<div class="tr-inspector-visuals">` +
    `<div class="tr-inspector-pane tr-inspector-piano">` +
    `<div class="tr-inspector-pane-label">Piano Voicing (C3–B4)</div>` +
    (pianoSvg || `<div class="tr-inspector-empty">Unavailable</div>`) +
    legendHtml +
    `</div>` +
    `<div class="tr-inspector-pane tr-inspector-guitar">` +
    `<div class="tr-inspector-pane-head">` +
    `<div class="tr-inspector-pane-label">Guitar Voicing${voicingCount > 1 ? ` (${safeVoicingIdx + 1}/${voicingCount})` : ""}</div>` +
    (voicingCount > 0
      ? `<div class="tr-voicing-switcher">` +
        `<button type="button" class="tr-btn tr-btn-mini tr-btn-strum" data-act="tr-strum-grip" data-symbol="${esc(symbol)}" data-voicing="${safeVoicingIdx}" title="Strum this exact guitar fretboard grip">🎸 Strum</button>` +
        (voicingCount > 1
          ? `<button type="button" class="tr-btn tr-btn-mini" data-act="tr-voicing-prev" aria-label="Previous guitar voicing">◀</button>` +
            `<button type="button" class="tr-btn tr-btn-mini" data-act="tr-voicing-next" aria-label="Next guitar voicing">▶</button>`
          : "") +
        `</div>`
      : "") +
    `</div>` +
    guitarSvg +
    `</div>` +
    `</div>` +
    voiceLeadingHtml +
    `</div>`
  );
}
