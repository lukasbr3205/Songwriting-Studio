// Interactive Theory Labs for the Complete Music Theory Runthrough 10x upgrade.
// Pure, XSS-safe HTML/SVG renderers + deterministic harmonic transform helpers.
// All chord spelling and transposition is grounded in app/src/theory/chords.ts.

import {
  keyPrefersFlats,
  parseChord,
  pitchClass,
  spellInterval,
  transposeChord,
} from "../../theory/chords.ts";
import type { ScaleDegreeColor } from "./types.ts";
import { renderChordInspectorPanel } from "./visuals.ts";

// ---------------------------------------------------------------------------
// Shared XSS-safe escaping & pitch-spelling helpers
// ---------------------------------------------------------------------------

const SHARP_NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"] as const;
const FLAT_NOTES = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"] as const;
const SIMPLE_NOTE_RE = /^[A-G][#b]?$/;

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

/** Normalize an incoming key string to a valid single-accidental major key root (fallback "C"). */
function normalizeKey(key: string): string {
  const cleaned = key.trim().replaceAll("♯", "#").replaceAll("♭", "b");
  if (!cleaned || cleaned === "Original") return "C";
  try {
    const pc = pitchClass(cleaned);
    if (SIMPLE_NOTE_RE.test(cleaned)) return cleaned;
    return (keyPrefersFlats(cleaned, "major") ? FLAT_NOTES : SHARP_NOTES)[pc];
  } catch {
    return "C";
  }
}

/**
 * Spell a note relative to `key` using `spellInterval` when it yields a clean single-accidental
 * root accepted by `parseChord`, falling back to chromatic flat/sharp spelling otherwise.
 */
function spellSafeNote(
  key: string,
  letterOffset: number,
  semitones: number,
  preferFlats: boolean,
): string {
  try {
    const spelled = spellInterval(key, letterOffset, semitones);
    if (SIMPLE_NOTE_RE.test(spelled) && !["Cb", "Fb", "B#", "E#"].includes(spelled)) {
      return spelled;
    }
  } catch {
    // Fall through to pitch-class spelling below.
  }
  const pc = mod12(pitchClass(key) + semitones);
  return (preferFlats ? FLAT_NOTES : SHARP_NOTES)[pc];
}

/** Spell a pitch class with flat/sharp preference (always single-accidental, parseChord-safe). */
function pitchClassName(pc: number, preferFlats: boolean): string {
  return (preferFlats ? FLAT_NOTES : SHARP_NOTES)[mod12(pc)];
}

/** Build a chord symbol and assert it is parseable by `parseChord` (fallback to pitch-class spelling). */
function buildChordSymbol(
  key: string,
  letterOffset: number,
  semitones: number,
  suffix: string,
  preferFlats: boolean,
): string {
  const root = spellSafeNote(key, letterOffset, semitones, preferFlats);
  const candidate = root + suffix;
  try {
    parseChord(candidate);
    return candidate;
  } catch {
    const fallback = pitchClassName(pitchClass(key) + semitones, preferFlats) + suffix;
    parseChord(fallback);
    return fallback;
  }
}

/** Transpose a C-based chord symbol into `targetKey` using `transposeChord`, guaranteed parseChord-safe. */
function transposeFromC(symbolInC: string, targetKey: string, preferFlats: boolean): string {
  const shift = pitchClass(targetKey);
  if (shift === 0) {
    parseChord(symbolInC);
    return symbolInC;
  }
  const transposed = transposeChord(symbolInC, shift, preferFlats);
  parseChord(transposed);
  return transposed;
}

// ---------------------------------------------------------------------------
// LAB 1: Interactive Circle of Fifths & Harmonic Gravity Wheel
// ---------------------------------------------------------------------------

interface CircleKeyMeta {
  readonly major: string;
  readonly relativeMinor: string;
  readonly signature: string;
  readonly accidentals: string;
}

export const CIRCLE_OF_FIFTHS_KEYS: readonly CircleKeyMeta[] = [
  { major: "C", relativeMinor: "Am", signature: "0", accidentals: "No sharps or flats" },
  { major: "G", relativeMinor: "Em", signature: "1♯", accidentals: "F♯" },
  { major: "D", relativeMinor: "Bm", signature: "2♯", accidentals: "F♯, C♯" },
  { major: "A", relativeMinor: "F#m", signature: "3♯", accidentals: "F♯, C♯, G♯" },
  { major: "E", relativeMinor: "C#m", signature: "4♯", accidentals: "F♯, C♯, G♯, D♯" },
  { major: "B", relativeMinor: "G#m", signature: "5♯", accidentals: "F♯, C♯, G♯, D♯, A♯" },
  { major: "Gb", relativeMinor: "Ebm", signature: "6♭", accidentals: "B♭, E♭, A♭, D♭, G♭, C♭" },
  { major: "Db", relativeMinor: "Bbm", signature: "5♭", accidentals: "B♭, E♭, A♭, D♭, G♭" },
  { major: "Ab", relativeMinor: "Fm", signature: "4♭", accidentals: "B♭, E♭, A♭, D♭" },
  { major: "Eb", relativeMinor: "Cm", signature: "3♭", accidentals: "B♭, E♭, A♭" },
  { major: "Bb", relativeMinor: "Gm", signature: "2♭", accidentals: "B♭, E♭" },
  { major: "F", relativeMinor: "Dm", signature: "1♭", accidentals: "B♭" },
];

interface GravityChordItem {
  readonly roman: string;
  readonly symbol: string;
  readonly degree: ScaleDegreeColor;
  readonly tag: string;
}

interface GravityCategory {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly chords: readonly GravityChordItem[];
}

function findCircleIndex(key: string): number {
  const pc = pitchClass(key);
  const exact = CIRCLE_OF_FIFTHS_KEYS.findIndex((k) => k.major === key);
  if (exact >= 0) return exact;
  const byPc = CIRCLE_OF_FIFTHS_KEYS.findIndex((k) => pitchClass(k.major) === pc);
  return byPc >= 0 ? byPc : 0;
}

function buildGravityCategories(selectedKey: string): readonly GravityCategory[] {
  const flats = keyPrefersFlats(selectedKey, "major");

  const diatonic: GravityChordItem[] = [
    { roman: "I", symbol: buildChordSymbol(selectedKey, 0, 0, "", flats), degree: "1", tag: "Tonic" },
    { roman: "ii", symbol: buildChordSymbol(selectedKey, 1, 2, "m", flats), degree: "2", tag: "Pre-Dom" },
    { roman: "iii", symbol: buildChordSymbol(selectedKey, 2, 4, "m", flats), degree: "3", tag: "Mediant" },
    { roman: "IV", symbol: buildChordSymbol(selectedKey, 3, 5, "", flats), degree: "4", tag: "Subdom" },
    { roman: "V7", symbol: buildChordSymbol(selectedKey, 4, 7, "7", flats), degree: "5", tag: "Dominant" },
    { roman: "vi", symbol: buildChordSymbol(selectedKey, 5, 9, "m", flats), degree: "6", tag: "Rel. Minor" },
    { roman: "vii°", symbol: buildChordSymbol(selectedKey, 6, 11, "dim", flats), degree: "7", tag: "Leading" },
  ];

  const secondaryDominants: GravityChordItem[] = [
    { roman: "V7/ii", symbol: buildChordSymbol(selectedKey, 5, 9, "7", flats), degree: "chromatic", tag: "→ ii" },
    { roman: "V7/iii", symbol: buildChordSymbol(selectedKey, 6, 11, "7", flats), degree: "chromatic", tag: "→ iii" },
    { roman: "V7/IV", symbol: buildChordSymbol(selectedKey, 0, 0, "7", flats), degree: "chromatic", tag: "→ IV" },
    { roman: "V7/V", symbol: buildChordSymbol(selectedKey, 1, 2, "7", flats), degree: "chromatic", tag: "→ V" },
    { roman: "V7/vi", symbol: buildChordSymbol(selectedKey, 2, 4, "7", flats), degree: "chromatic", tag: "→ vi" },
  ];

  // Borrowed chords come from the parallel minor (which prefers flats in most keys).
  const borrowedFlats = true;
  const borrowed: GravityChordItem[] = [
    { roman: "iv", symbol: buildChordSymbol(selectedKey, 3, 5, "m", flats), degree: "chromatic", tag: "Minor Plagal" },
    { roman: "bVI", symbol: buildChordSymbol(selectedKey, 5, 8, "", borrowedFlats), degree: "chromatic", tag: "Epic Lift" },
    { roman: "bVII", symbol: buildChordSymbol(selectedKey, 6, 10, "", borrowedFlats), degree: "chromatic", tag: "Rock/Modal" },
    { roman: "bIII", symbol: buildChordSymbol(selectedKey, 2, 3, "", borrowedFlats), degree: "chromatic", tag: "Chromatic Med." },
    { roman: "iiø7", symbol: buildChordSymbol(selectedKey, 1, 2, "m7b5", flats), degree: "chromatic", tag: "Minor ii" },
    { roman: "bII", symbol: buildChordSymbol(selectedKey, 1, 1, "", borrowedFlats), degree: "chromatic", tag: "Neapolitan" },
  ];

  const jazzChromatic: GravityChordItem[] = [
    { roman: "bII7", symbol: buildChordSymbol(selectedKey, 1, 1, "7", true), degree: "chromatic", tag: "Tritone Sub" },
    { roman: "iv7", symbol: buildChordSymbol(selectedKey, 3, 5, "m7", flats), degree: "chromatic", tag: "Backdoor Prep" },
    { roman: "bVII7", symbol: buildChordSymbol(selectedKey, 6, 10, "7", true), degree: "chromatic", tag: "Backdoor Dom" },
    { roman: "#iv°7", symbol: buildChordSymbol(selectedKey, 3, 6, "dim7", false), degree: "chromatic", tag: "Passing Dim" },
  ];

  return [
    {
      id: "diatonic",
      title: "Diatonic Triads & 7ths",
      subtitle: "Your home key's 7 native chords — zero accidentals outside the key signature.",
      chords: diatonic,
    },
    {
      id: "secdom",
      title: "Secondary Dominants",
      subtitle: "Borrow a V7 from any diatonic neighbor to create magnetic forward pull.",
      chords: secondaryDominants,
    },
    {
      id: "borrowed",
      title: "Parallel Modal Mixture (Borrowed)",
      subtitle: "Pull darker, cinematic chords directly from the parallel minor key.",
      chords: borrowed,
    },
    {
      id: "jazz",
      title: "Jazz & Chromatic Moves",
      subtitle: "Tritone substitution, Neo-Soul backdoor cadence (iv7 → bVII7 → I), and passing diminished.",
      chords: jazzChromatic,
    },
  ];
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number): { x: number; y: number } {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: Number((cx + r * Math.cos(rad)).toFixed(2)),
    y: Number((cy + r * Math.sin(rad)).toFixed(2)),
  };
}

function describeRingWedge(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startAngle: number,
  endAngle: number,
): string {
  const outerStart = polarToCartesian(cx, cy, outerR, startAngle);
  const outerEnd = polarToCartesian(cx, cy, outerR, endAngle);
  const innerEnd = polarToCartesian(cx, cy, innerR, endAngle);
  const innerStart = polarToCartesian(cx, cy, innerR, startAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerEnd.x} ${innerEnd.y}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${innerStart.x} ${innerStart.y}`,
    "Z",
  ].join(" ");
}

export function renderCircleOfFifthsLab(selectedKey: string): string {
  const key = normalizeKey(selectedKey);
  const activeIdx = findCircleIndex(key);
  const activeMeta = CIRCLE_OF_FIFTHS_KEYS[activeIdx];
  const ivIdx = mod12(activeIdx - 1);
  const vIdx = mod12(activeIdx + 1);
  const categories = buildGravityCategories(activeMeta.major);

  const cx = 180;
  const cy = 180;
  const outerR = 166;
  const midOuterR = 108;
  const midInnerR = 104;
  const innerR = 58;

  const outerWedges = CIRCLE_OF_FIFTHS_KEYS.map((item, idx) => {
    const startAngle = idx * 30 - 15;
    const endAngle = idx * 30 + 15;
    const midAngle = idx * 30;
    const labelPos = polarToCartesian(cx, cy, 139, midAngle);
    const sigPos = polarToCartesian(cx, cy, 120, midAngle);
    const isSelected = idx === activeIdx;
    const isNeighbor = idx === ivIdx || idx === vIdx;
    const wedgeClass = [
      "tr-cof-wedge",
      "tr-cof-major",
      isSelected ? "is-selected" : "",
      isNeighbor ? "is-neighbor" : "",
    ]
      .filter(Boolean)
      .join(" ");
    const fill = isSelected ? "#ef4444" : isNeighbor ? "var(--tr-cof-neighbor, #1e3a5f)" : "var(--tr-cof-outer, #182234)";
    const stroke = isSelected ? "#fca5a5" : isNeighbor ? "#38bdf8" : "var(--tr-svg-grid, #334155)";
    const textFill = isSelected ? "#ffffff" : isNeighbor ? "var(--tr-cof-neighbor-ink, #e0f2fe)" : "var(--tr-svg-ink, #e2e8f0)";
    const roleTag = isSelected ? "I" : idx === ivIdx ? "IV" : idx === vIdx ? "V" : "";

    return (
      `<g class="${wedgeClass}" data-act="tr-cof-key" data-key="${esc(item.major)}" ` +
      `role="button" tabindex="0" aria-label="Select key of ${esc(item.major)} major" ` +
      `style="cursor:pointer">` +
      `<path d="${describeRingWedge(cx, cy, midOuterR, outerR, startAngle, endAngle)}" ` +
      `fill="${fill}" stroke="${stroke}" stroke-width="${isSelected ? "2" : "1.2"}" />` +
      `<text x="${labelPos.x}" y="${labelPos.y}" text-anchor="middle" dominant-baseline="central" ` +
      `fill="${textFill}" font-size="14" font-weight="700">${esc(item.major)}</text>` +
      `<text x="${sigPos.x}" y="${sigPos.y}" text-anchor="middle" dominant-baseline="central" ` +
      `fill="${isSelected ? "#fee2e2" : "#94a3b8"}" font-size="9" font-weight="600">` +
      `${esc(roleTag ? `${roleTag} · ${item.signature}` : item.signature)}</text>` +
      `</g>`
    );
  }).join("");

  const innerWedges = CIRCLE_OF_FIFTHS_KEYS.map((item, idx) => {
    const startAngle = idx * 30 - 15;
    const endAngle = idx * 30 + 15;
    const midAngle = idx * 30;
    const labelPos = polarToCartesian(cx, cy, 81, midAngle);
    const isRelMinor = idx === activeIdx;
    const isDiatonicMinor = idx === ivIdx || idx === vIdx;
    const fill = isRelMinor ? "#7c3aed" : isDiatonicMinor ? "var(--tr-cof-inner-hi, #1e293b)" : "var(--tr-cof-inner, #0f172a)";
    const stroke = isRelMinor ? "#c4b5fd" : isDiatonicMinor ? "#6366f1" : "#1e293b";
    const textFill = isRelMinor ? "#ffffff" : isDiatonicMinor ? "#cbd5e1" : "#94a3b8";

    // Clicking an inner relative minor wedge auditions that minor chord directly.
    return (
      `<g class="tr-cof-wedge tr-cof-minor${isRelMinor ? " is-selected" : ""}${isDiatonicMinor ? " is-neighbor" : ""}" ` +
      `data-act="tr-chord" data-symbol="${esc(item.relativeMinor)}" ` +
      `role="button" tabindex="0" aria-label="Audition relative minor chord ${esc(item.relativeMinor)}" ` +
      `style="cursor:pointer">` +
      `<path d="${describeRingWedge(cx, cy, innerR, midInnerR, startAngle, endAngle)}" ` +
      `fill="${fill}" stroke="${stroke}" stroke-width="${isRelMinor ? "1.8" : "1"}" />` +
      `<text x="${labelPos.x}" y="${labelPos.y}" text-anchor="middle" dominant-baseline="central" ` +
      `fill="${textFill}" font-size="10.5" font-weight="600">${esc(item.relativeMinor)}</text>` +
      `</g>`
    );
  }).join("");

  const keyPills = CIRCLE_OF_FIFTHS_KEYS.map((item) => {
    const isSelected = item.major === activeMeta.major;
    return (
      `<button type="button" class="tr-cof-pill${isSelected ? " is-active" : ""}" ` +
      `data-act="tr-cof-key" data-key="${esc(item.major)}" aria-pressed="${isSelected ? "true" : "false"}">` +
      `<span>${esc(item.major)}</span>` +
      `<small>${esc(item.relativeMinor)}</small>` +
      `</button>`
    );
  }).join("");

  const categoriesHtml = categories
    .map(
      (cat) =>
        `<div class="tr-cof-cat" data-cof-cat="${esc(cat.id)}">` +
        `<div class="tr-cof-cat-head">` +
        `<h5>${esc(cat.title)}</h5>` +
        `<p>${esc(cat.subtitle)}</p>` +
        `</div>` +
        `<div class="tr-cof-chords" role="list">` +
        cat.chords
          .map(
            (c) =>
              `<button type="button" role="listitem" class="tr-chord-block tr-deg-${esc(c.degree)}" ` +
              `data-act="tr-chord" data-symbol="${esc(c.symbol)}" ` +
              `title="Audition ${esc(c.symbol)} (${esc(c.roman)})">` +
              `<span class="tr-chord-roman">${esc(c.roman)}</span>` +
              `<strong class="tr-chord-symbol">${esc(c.symbol)}</strong>` +
              `<span class="tr-chord-fn">${esc(c.tag)}</span>` +
              `</button>`,
          )
          .join("") +
        `</div>` +
        `</div>`,
    )
    .join("");

  const ivKey = CIRCLE_OF_FIFTHS_KEYS[ivIdx].major;
  const vKey = CIRCLE_OF_FIFTHS_KEYS[vIdx].major;

  return (
    `<section class="tr-lab tr-lab-cof" aria-label="Interactive Circle of Fifths and Harmonic Gravity Wheel">` +
    `<header class="tr-lab-head">` +
    `<div>` +
    `<span class="tr-badge">Interactive Lab 1</span>` +
    `<h3>Circle of Fifths &amp; Harmonic Gravity Wheel</h3>` +
    `<p>Click any outer major key (or use the key strip below) to pivot the entire harmonic universe. Click any inner minor wedge or chord tile to audition it live.</p>` +
    `</div>` +
    `</header>` +
    `<div class="tr-cof-pills" role="group" aria-label="Quick select major key">${keyPills}</div>` +
    `<div class="tr-cof-grid">` +
    `<div class="tr-cof-wheel-wrap">` +
    `<svg class="tr-cof-svg" viewBox="0 0 360 360" width="360" height="360" role="img" aria-label="Circle of Fifths centered on ${esc(activeMeta.major)} major">` +
    `<circle cx="${cx}" cy="${cy}" r="172" fill="#0b1120" stroke="#1e293b" stroke-width="1.5" />` +
    outerWedges +
    innerWedges +
    `<circle cx="${cx}" cy="${cy}" r="53" fill="#0f172a" stroke="#475569" stroke-width="1.5" />` +
    `<text x="${cx}" y="${cy - 14}" text-anchor="middle" fill="#f8fafc" font-size="18" font-weight="800">${esc(activeMeta.major)} Major</text>` +
    `<text x="${cx}" y="${cy + 5}" text-anchor="middle" fill="#c4b5fd" font-size="12" font-weight="600">Rel: ${esc(activeMeta.relativeMinor)}</text>` +
    `<text x="${cx}" y="${cy + 22}" text-anchor="middle" fill="#94a3b8" font-size="10">${esc(activeMeta.signature)} · IV=${esc(ivKey)} · V=${esc(vKey)}</text>` +
    `</svg>` +
    `<div class="tr-cof-summary">` +
    `<span><strong>Key Signature:</strong> ${esc(activeMeta.accidentals)}</span>` +
    `<span><strong>Gravity Neighbors:</strong> IV (${esc(ivKey)}) ← <strong>I (${esc(activeMeta.major)})</strong> → V (${esc(vKey)})</span>` +
    `</div>` +
    `</div>` +
    `<div class="tr-cof-palette">${categoriesHtml}</div>` +
    `</div>` +
    `</section>`
  );
}

// ---------------------------------------------------------------------------
// LAB 2: Interactive Mode & Exotic Scale Explorer
// ---------------------------------------------------------------------------

export type ScaleFamily = "Diatonic Mode" | "Melodic Minor" | "Harmonic Minor" | "Symmetric";

export interface ScaleEntry {
  readonly id: string;
  readonly name: string;
  readonly family: ScaleFamily;
  readonly intervals: readonly number[];
  readonly formula: string;
  readonly characteristicDegree: number;
  readonly characteristicLabel: string;
  readonly brightnessRank: number;
  readonly emotionalColor: string;
  readonly bestOverChords: string;
  readonly vampRoman: string;
  readonly vampChordsInC: readonly string[];
  readonly realSongs: readonly string[];
}

export const SCALE_CATALOG: readonly ScaleEntry[] = [
  {
    id: "lydian",
    name: "Lydian",
    family: "Diatonic Mode",
    intervals: [0, 2, 4, 6, 7, 9, 11],
    formula: "1 2 3 #4 5 6 7",
    characteristicDegree: 6,
    characteristicLabel: "#4 (Lydian shimmer)",
    brightnessRank: 10,
    emotionalColor: "Weightless, wondrous, cinematic levitation — brighter than major.",
    bestOverChords: "Imaj7, Imaj9, II/I, major tonic pedals",
    vampRoman: "Imaj7 – II – Imaj7 – II/I",
    vampChordsInC: ["Cmaj7", "D", "Cmaj7", "D/C"],
    realSongs: ["The Simpsons Theme", "Joe Satriani — Flying in a Blue Dream", "John Williams — E.T."],
  },
  {
    id: "ionian",
    name: "Ionian (Major)",
    family: "Diatonic Mode",
    intervals: [0, 2, 4, 5, 7, 9, 11],
    formula: "1 2 3 4 5 6 7",
    characteristicDegree: 11,
    characteristicLabel: "♮7 (Leading-tone pull)",
    brightnessRank: 9,
    emotionalColor: "Clear, triumphant, resolved, and sunlit — the Western reference center.",
    bestOverChords: "I, Imaj7, IV, V7, vi",
    vampRoman: "Imaj7 – IVmaj7 – ii7 – V7",
    vampChordsInC: ["Cmaj7", "Fmaj7", "Dm7", "G7"],
    realSongs: ["The Beatles — Let It Be", "Journey — Don't Stop Believin'", "Taylor Swift — Love Story"],
  },
  {
    id: "mixolydian",
    name: "Mixolydian",
    family: "Diatonic Mode",
    intervals: [0, 2, 4, 5, 7, 9, 10],
    formula: "1 2 3 4 5 6 b7",
    characteristicDegree: 10,
    characteristicLabel: "b7 (Rock/soul lift)",
    brightnessRank: 8,
    emotionalColor: "Anthemic, swaggering, bluesy major with a grounded flat-7 groove.",
    bestOverChords: "I, I7, bVII, IV, v",
    vampRoman: "I – bVII – IV – I",
    vampChordsInC: ["C", "Bb", "F", "C"],
    realSongs: ["The Beatles — Norwegian Wood", "Guns N' Roses — Sweet Child O' Mine", "Grateful Dead — Fire on the Mountain"],
  },
  {
    id: "dorian",
    name: "Dorian",
    family: "Diatonic Mode",
    intervals: [0, 2, 3, 5, 7, 9, 10],
    formula: "1 2 b3 4 5 6 b7",
    characteristicDegree: 9,
    characteristicLabel: "♮6 (Bittersweet groove)",
    brightnessRank: 6,
    emotionalColor: "Cool, soulful, bittersweet minor lifted by the bright major 6th.",
    bestOverChords: "im7, im9, IV7, ii7",
    vampRoman: "im7 – IV7 – im7 – IV9",
    vampChordsInC: ["Cm7", "F7", "Cm7", "F9"],
    realSongs: ["Santana — Oye Como Va", "Miles Davis — So What", "Daft Punk — Get Lucky"],
  },
  {
    id: "aeolian",
    name: "Aeolian (Natural Minor)",
    family: "Diatonic Mode",
    intervals: [0, 2, 3, 5, 7, 8, 10],
    formula: "1 2 b3 4 5 b6 b7",
    characteristicDegree: 8,
    emotionalColor: "Melancholic, dramatic, earnest minor driven by the heavy b6 gravity.",
    characteristicLabel: "b6 (Melancholy gravity)",
    brightnessRank: 4,
    bestOverChords: "i, im7, bVI, bVII, iv",
    vampRoman: "i – bVI – bVII – i",
    vampChordsInC: ["Cm", "Ab", "Bb", "Cm"],
    realSongs: ["Bob Dylan / Jimi Hendrix — All Along the Watchtower", "R.E.M. — Losing My Religion", "Adele — Rolling in the Deep"],
  },
  {
    id: "phrygian",
    name: "Phrygian",
    family: "Diatonic Mode",
    intervals: [0, 1, 3, 5, 7, 8, 10],
    formula: "1 b2 b3 4 5 b6 b7",
    characteristicDegree: 1,
    characteristicLabel: "b2 (Flamenco half-step)",
    brightnessRank: 2,
    emotionalColor: "Dark, tense, Spanish/metal intensity from the b2→1 half-step crush.",
    bestOverChords: "i, bII, bII/i, bvii",
    vampRoman: "i – bII – bvii – i",
    vampChordsInC: ["Cm", "Db", "Bbm", "Cm"],
    realSongs: ["Metallica — Wherever I May Roam", "Jefferson Airplane — White Rabbit", "Tool — Forty Six & 2"],
  },
  {
    id: "locrian",
    name: "Locrian",
    family: "Diatonic Mode",
    intervals: [0, 1, 3, 5, 6, 8, 10],
    formula: "1 b2 b3 4 b5 b6 b7",
    characteristicDegree: 6,
    characteristicLabel: "b5 (Unstable tritone)",
    brightnessRank: 1,
    emotionalColor: "Vertiginous, ominous, ungrounded — no perfect 5th to rest on.",
    bestOverChords: "iø7 (m7b5), iiø7 in minor ii–V–i",
    vampRoman: "iø7 – bIImaj7 – iø7 – bV",
    vampChordsInC: ["Cm7b5", "Dbmaj7", "Cm7b5", "Gb"],
    realSongs: ["Björk — Army of Me", "Rush — YYZ (intro riff)", "Metallica — Sad But True (bridge)"],
  },
  {
    id: "melodic-minor",
    name: "Melodic Minor (Jazz Minor)",
    family: "Melodic Minor",
    intervals: [0, 2, 3, 5, 7, 9, 11],
    formula: "1 2 b3 4 5 6 7",
    characteristicDegree: 11,
    characteristicLabel: "♮7 over b3 (Noir tension)",
    brightnessRank: 7,
    emotionalColor: "Sleek, film-noir, sophisticated minor — dark bottom half, bright major top half.",
    bestOverChords: "im6, im9, minor tonic jazz endings",
    vampRoman: "im6 – ii7 – IV7 – V7",
    vampChordsInC: ["Cm6", "Dm7", "F7", "G7"],
    realSongs: ["Miles Davis — Solar", "The Beatles — Yesterday (melodic turn)", "Bill Evans — Nardis"],
  },
  {
    id: "lydian-dominant",
    name: "Lydian Dominant",
    family: "Melodic Minor",
    intervals: [0, 2, 4, 6, 7, 9, 10],
    formula: "1 2 3 #4 5 6 b7",
    characteristicDegree: 6,
    characteristicLabel: "#4 + b7 (Acoustic spice)",
    brightnessRank: 8,
    emotionalColor: "Quirky, buoyant, hip jazz-fusion dominant — the go-to scale for tritone subs & IV7/bVII7.",
    bestOverChords: "I7, I9, bVII7 (backdoor), bII7 (tritone sub)",
    vampRoman: "I9 – II7 – I7 – #ivø7",
    vampChordsInC: ["C9", "D7", "C7", "F#m7b5"],
    realSongs: ["Billy Strayhorn — Take the 'A' Train (II7 bar)", "The Simpsons (dominant twist)", "Steely Dan — Peg"],
  },
  {
    id: "altered",
    name: "Altered (Super Locrian)",
    family: "Melodic Minor",
    intervals: [0, 1, 3, 4, 6, 8, 10],
    formula: "1 b2 #2 3 b5 #5 b7",
    characteristicDegree: 8,
    characteristicLabel: "b9/#9/#5 (Max V7 tension)",
    brightnessRank: 3,
    emotionalColor: "Electrified, outside-jazz dominant crunch where every extension resolves by half-step.",
    bestOverChords: "V7 resolving to I or i, augmented dominants",
    vampRoman: "V7(alt) – Imaj9 – V+ – im9",
    vampChordsInC: ["C7", "Fmaj9", "Caug", "Fm9"],
    realSongs: ["John Coltrane — Giant Steps (V7 bars)", "Miles Davis — Stella by Starlight", "Stevie Wonder — Too High"],
  },
  {
    id: "harmonic-minor",
    name: "Harmonic Minor",
    family: "Harmonic Minor",
    intervals: [0, 2, 3, 5, 7, 8, 11],
    formula: "1 2 b3 4 5 b6 7",
    characteristicDegree: 11,
    characteristicLabel: "b6 → ♮7 (Aug. 2nd drama)",
    brightnessRank: 4,
    emotionalColor: "Gothic, classical, operatic drama powered by the exotic 3-semitone leap from b6 to ♮7.",
    bestOverChords: "i, V7, vii°7, bVI",
    vampRoman: "i – bVI – V7 – i",
    vampChordsInC: ["Cm", "Ab", "G7", "Cm"],
    realSongs: ["Yngwie Malmsteen — Black Star", "Carlos Santana — Smooth", "Mozart — Symphony No. 40"],
  },
  {
    id: "phrygian-dominant",
    name: "Phrygian Dominant",
    family: "Harmonic Minor",
    intervals: [0, 1, 4, 5, 7, 8, 10],
    formula: "1 b2 3 4 5 b6 b7",
    characteristicDegree: 4,
    characteristicLabel: "b2 + ♮3 (Spanish/Hijaz)",
    brightnessRank: 5,
    emotionalColor: "Fiery, desert-sun, flamenco & klezmer intensity built on a major 3rd above a b2.",
    bestOverChords: "I, I7, bII, bvii, V7/vi",
    vampRoman: "I – bII – bvii – I7",
    vampChordsInC: ["C", "Db", "Bbm", "C7"],
    realSongs: ["Dick Dale — Misirlou", "Muse — Plug In Baby", "Traditional — Hava Nagila"],
  },
  {
    id: "whole-tone",
    name: "Whole-Tone",
    family: "Symmetric",
    intervals: [0, 2, 4, 6, 8, 10],
    formula: "1 2 3 #4 #5 b7",
    characteristicDegree: 8,
    characteristicLabel: "#4 + #5 (Dreamy floating)",
    brightnessRank: 7,
    emotionalColor: "Impressionist, hypnotic, zero-gravity dream sequence — every step is a whole tone.",
    bestOverChords: "Iaug, V7+ (augmented dominants)",
    vampRoman: "I+ – II+ – III+ – I+",
    vampChordsInC: ["Caug", "Daug", "Eaug", "Caug"],
    realSongs: ["Stevie Wonder — You Are the Sunshine of My Life (intro)", "Claude Debussy — Voiles", "Thelonious Monk — Brilliant Corners"],
  },
  {
    id: "half-whole-dim",
    name: "Half-Whole Diminished",
    family: "Symmetric",
    intervals: [0, 1, 3, 4, 6, 7, 9, 10],
    formula: "1 b2 #2 3 #4 5 6 b7",
    characteristicDegree: 3,
    characteristicLabel: "b9/#9 + ♮13 (Symmetrical V7)",
    brightnessRank: 5,
    emotionalColor: "Angular, kaleidoscopic, high-voltage jazz tension — repeats every minor 3rd.",
    bestOverChords: "V7(b9/13), dim7, dominant pedals",
    vampRoman: "I7 – iii°7 – I9 – IVmaj7",
    vampChordsInC: ["C7", "Edim7", "C9", "Fmaj7"],
    realSongs: ["Herbie Hancock — Maiden Voyage (solo color)", "Robben Ford — Talk to Your Daughter", "Oliver Nelson — Stolen Moments"],
  },
];

const WHITE_PCS = [0, 2, 4, 5, 7, 9, 11] as const;
const BLACK_KEYS_IN_OCTAVE: readonly { readonly pc: number; readonly afterWhiteIdx: number }[] = [
  { pc: 1, afterWhiteIdx: 0 },
  { pc: 3, afterWhiteIdx: 1 },
  { pc: 6, afterWhiteIdx: 3 },
  { pc: 8, afterWhiteIdx: 4 },
  { pc: 10, afterWhiteIdx: 5 },
];

function renderTwoOctavePianoSvg(
  rootKey: string,
  scale: ScaleEntry,
  preferFlats: boolean,
): string {
  const rootPc = pitchClass(rootKey);
  const scalePcs = new Set(scale.intervals.map((i) => mod12(rootPc + i)));
  const charPc = mod12(rootPc + scale.characteristicDegree);

  const whiteW = 36;
  const whiteH = 122;
  const blackW = 22;
  const blackH = 74;
  const totalWidth = whiteW * 14; // 2 octaves = 14 white keys = 504px

  const classifyPc = (pc: number): { fill: string; textFill: string; role: string } => {
    if (pc === rootPc) return { fill: "#ef4444", textFill: "#ffffff", role: "root" };
    if (pc === charPc) return { fill: "#f59e0b", textFill: "#111827", role: "char" };
    if (scalePcs.has(pc)) return { fill: "#0ea5e9", textFill: "#ffffff", role: "tone" };
    return { fill: "", textFill: "", role: "off" };
  };

  let whiteRects = "";
  let blackRects = "";

  for (let oct = 0; oct < 2; oct++) {
    for (let wi = 0; wi < WHITE_PCS.length; wi++) {
      const pc = WHITE_PCS[wi];
      const x = (oct * 7 + wi) * whiteW;
      const cls = classifyPc(pc);
      const fill = cls.role === "off" ? "var(--tr-piano-white, #f1f5f9)" : cls.fill;
      const label = pitchClassName(pc, preferFlats);
      whiteRects +=
        `<g class="tr-piano-key is-white is-${cls.role}">` +
        `<rect x="${x}" y="0" width="${whiteW}" height="${whiteH}" rx="3" fill="${fill}" stroke="var(--tr-svg-grid, #3f4654)" stroke-width="1" />` +
        (cls.role !== "off"
          ? `<text x="${x + whiteW / 2}" y="${whiteH - 14}" text-anchor="middle" fill="${cls.textFill}" font-size="11" font-weight="700">${esc(label)}</text>`
          : `<text x="${x + whiteW / 2}" y="${whiteH - 12}" text-anchor="middle" fill="var(--tr-svg-muted, #64748b)" font-size="9">${esc(label)}</text>`) +
        `</g>`;
    }

    for (const bk of BLACK_KEYS_IN_OCTAVE) {
      const x = (oct * 7 + bk.afterWhiteIdx + 1) * whiteW - blackW / 2;
      const cls = classifyPc(bk.pc);
      const fill = cls.role === "off" ? "var(--tr-piano-black, #0f172a)" : cls.fill;
      const label = pitchClassName(bk.pc, preferFlats);
      blackRects +=
        `<g class="tr-piano-key is-black is-${cls.role}">` +
        `<rect x="${x}" y="0" width="${blackW}" height="${blackH}" rx="3" fill="${fill}" stroke="var(--tr-svg-grid, #020617)" stroke-width="1.2" />` +
        (cls.role !== "off"
          ? `<text x="${x + blackW / 2}" y="${blackH - 10}" text-anchor="middle" fill="${cls.textFill}" font-size="9" font-weight="700">${esc(label)}</text>`
          : "") +
        `</g>`;
    }
  }

  return (
    `<svg class="tr-piano-svg" viewBox="0 0 ${totalWidth} ${whiteH}" width="${totalWidth}" height="${whiteH}" ` +
    `role="img" aria-label="Two-octave keyboard showing ${esc(rootKey)} ${esc(scale.name)}">` +
    whiteRects +
    blackRects +
    `</svg>`
  );
}

export function renderScaleExplorerLab(selectedKey: string, scaleId: string): string {
  const key = normalizeKey(selectedKey);
  const scale = SCALE_CATALOG.find((s) => s.id === scaleId) ?? SCALE_CATALOG[0];
  const minorish =
    scale.id === "dorian" ||
    scale.id === "aeolian" ||
    scale.id === "phrygian" ||
    scale.id === "locrian" ||
    scale.id === "melodic-minor" ||
    scale.id === "harmonic-minor" ||
    scale.id === "altered";
  const flats = keyPrefersFlats(key, minorish ? "minor" : "major");
  const rootPc = pitchClass(key);

  const scaleNotes = scale.intervals.map((semi) => pitchClassName(rootPc + semi, flats));
  const charNote = pitchClassName(rootPc + scale.characteristicDegree, flats);
  const vampChords = scale.vampChordsInC.map((sym) => transposeFromC(sym, key, flats));
  const vampString = vampChords.join(" ");
  const vampTitle = `${key} ${scale.name} Vamp`;

  const pillsHtml = SCALE_CATALOG.map((entry) => {
    const active = entry.id === scale.id;
    return (
      `<button type="button" class="tr-scale-pill${active ? " is-active" : ""}" ` +
      `data-act="tr-scale" data-scale="${esc(entry.id)}" aria-pressed="${active ? "true" : "false"}">` +
      `<span class="tr-scale-pill-name">${esc(entry.name)}</span>` +
      `<small class="tr-scale-pill-fam">${esc(entry.family)}</small>` +
      `</button>`
    );
  }).join("");

  const vampRomanParts = scale.vampRoman.split("–").map((s) => s.trim());
  const vampButtonsHtml = vampChords
    .map((sym, idx) => {
      const rom = vampRomanParts[idx] ?? `Chord ${idx + 1}`;
      const deg: ScaleDegreeColor = idx === 0 ? "1" : "chromatic";
      return (
        `<button type="button" class="tr-chord-block tr-deg-${deg}" ` +
        `data-act="tr-chord" data-symbol="${esc(sym)}" ` +
        `title="Audition ${esc(sym)} (${esc(rom)})">` +
        `<span class="tr-chord-roman">${esc(rom)}</span>` +
        `<strong class="tr-chord-symbol">${esc(sym)}</strong>` +
        `</button>`
      );
    })
    .join("");

  const brightnessPct = Math.max(10, Math.min(100, scale.brightnessRank * 10));

  return (
    `<section class="tr-lab tr-lab-scales" aria-label="Interactive Mode and Exotic Scale Explorer">` +
    `<header class="tr-lab-head">` +
    `<div>` +
    `<span class="tr-badge">Interactive Lab 2</span>` +
    `<h3>Mode &amp; Exotic Scale Explorer (${esc(key)} ${esc(scale.name)})</h3>` +
    `<p>Compare all 14 essential songwriting, film, and jazz scales from brightest (Lydian) to darkest (Locrian), see the signature color tone live on the keyboard, and audition a characteristic vamp.</p>` +
    `</div>` +
    `</header>` +
    `<div class="tr-scale-pills" role="group" aria-label="Select scale or mode">${pillsHtml}</div>` +
    `<div class="tr-scale-stage">` +
    `<div class="tr-scale-header-row">` +
    `<div>` +
    `<h4>${esc(key)} ${esc(scale.name)} <span class="tr-badge">${esc(scale.family)}</span></h4>` +
    `<div class="tr-scale-meta-line">` +
    `<code class="tr-formula">${esc(scale.formula)}</code>` +
    `<span class="tr-scale-notes"><strong>Notes:</strong> ${esc(scaleNotes.join(" – "))}</span>` +
    `</div>` +
    `</div>` +
    `<div class="tr-brightness-meter" aria-label="Brightness rank ${scale.brightnessRank} out of 10">` +
    `<span>Brightness ${scale.brightnessRank}/10</span>` +
    `<div class="tr-brightness-track"><div class="tr-brightness-fill" style="width:${brightnessPct}%"></div></div>` +
    `</div>` +
    `</div>` +
    `<div class="tr-piano-wrap">` +
    renderTwoOctavePianoSvg(key, scale, flats) +
    `<div class="tr-piano-legend">` +
    `<span class="tr-key-dot is-root">Root (${esc(key)})</span>` +
    `<span class="tr-key-dot is-char">Color Tone: ${esc(charNote)} · ${esc(scale.characteristicLabel)}</span>` +
    `<span class="tr-key-dot is-tone">Scale Tones</span>` +
    `</div>` +
    `</div>` +
    `<div class="tr-scale-details">` +
    `<p><strong>Emotional Color:</strong> ${esc(scale.emotionalColor)}</p>` +
    `<p><strong>Best Over Chords:</strong> ${esc(scale.bestOverChords)}</p>` +
    `<div class="tr-songs"><strong>Real-World Songs:</strong> ${scale.realSongs
      .map((s) => `<span class="tr-song-pill">${esc(s)}</span>`)
      .join("")}</div>` +
    `</div>` +
    `<div class="tr-scale-vamp">` +
    `<div class="tr-scale-vamp-head">` +
    `<div>` +
    `<h5>Characteristic Vamp <span class="tr-meta-pill">${esc(scale.vampRoman)}</span></h5>` +
    `</div>` +
    `<div class="tr-example-actions">` +
    `<button type="button" class="tr-btn tr-btn-scale" data-act="tr-play-scale" data-key="${esc(key)}" data-intervals="${scale.intervals.join(",")}" data-title="${esc(key + " " + scale.name)}">♪ Play Scale</button>` +
    `<button type="button" class="tr-btn tr-btn-play" data-act="tr-play-raw" data-chords="${esc(vampString)}" data-title="${esc(vampTitle)}">▶ Play Vamp</button>` +
    `<button type="button" class="tr-btn tr-btn-load" data-act="tr-load" data-chords="${esc(vampString)}" data-title="${esc(vampTitle)}">+ Load Vamp in Studio</button>` +
    `</div>` +
    `</div>` +
    `<div class="tr-chord-strip" role="list">${vampButtonsHtml}</div>` +
    `</div>` +
    `</div>` +
    `</section>`
  );
}

// ---------------------------------------------------------------------------
// LAB 3: "Hookpad Mini" Interactive Progression Sandbox & Auto-Reharmonizer
// ---------------------------------------------------------------------------

export type ReharmTransform =
  | "jazz7"
  | "secDom"
  | "tritone"
  | "borrowed"
  | "slashBass"
  | "backdoor";

export interface SandboxStep {
  readonly symbol: string;
  readonly roman: string;
  readonly degree: "1" | "2" | "3" | "4" | "5" | "6" | "7" | "chromatic";
  readonly beats?: 2 | 4;
}

/**
 * Transposes every chord in a Hookpad Mini Sandbox progression from `fromKey` to `toKey`
 * while preserving roman numerals, scale-degree colors, and per-step beat durations.
 */
export function transposeSandboxSteps(
  steps: readonly SandboxStep[],
  fromKey: string,
  toKey: string,
): SandboxStep[] {
  const fromNorm = normalizeKey(fromKey);
  const toNorm = normalizeKey(toKey);
  const delta = mod12(pitchClass(toNorm) - pitchClass(fromNorm));
  if (delta === 0) return steps.map((st) => ({ ...st }));
  const flats = keyPrefersFlats(toNorm, "major");
  return steps.map((st) => {
    try {
      const transposed = transposeChord(st.symbol, delta, flats);
      parseChord(transposed);
      return { ...st, symbol: transposed };
    } catch {
      return { ...st };
    }
  });
}

export function getSandboxPalette(key: string): {
  diatonic: SandboxStep[];
  chromatic: SandboxStep[];
} {
  const k = normalizeKey(key);
  const flats = keyPrefersFlats(k, "major");

  const diatonic: SandboxStep[] = [
    { roman: "I", symbol: buildChordSymbol(k, 0, 0, "", flats), degree: "1" },
    { roman: "ii", symbol: buildChordSymbol(k, 1, 2, "m", flats), degree: "2" },
    { roman: "iii", symbol: buildChordSymbol(k, 2, 4, "m", flats), degree: "3" },
    { roman: "IV", symbol: buildChordSymbol(k, 3, 5, "", flats), degree: "4" },
    { roman: "V", symbol: buildChordSymbol(k, 4, 7, "", flats), degree: "5" },
    { roman: "V7", symbol: buildChordSymbol(k, 4, 7, "7", flats), degree: "5" },
    { roman: "vi", symbol: buildChordSymbol(k, 5, 9, "m", flats), degree: "6" },
    { roman: "vii°", symbol: buildChordSymbol(k, 6, 11, "dim", flats), degree: "7" },
  ];

  const chromatic: SandboxStep[] = [
    { roman: "V7/ii", symbol: buildChordSymbol(k, 5, 9, "7", flats), degree: "chromatic" },
    { roman: "V7/V", symbol: buildChordSymbol(k, 1, 2, "7", flats), degree: "chromatic" },
    { roman: "V7/vi", symbol: buildChordSymbol(k, 2, 4, "7", flats), degree: "chromatic" },
    { roman: "iv", symbol: buildChordSymbol(k, 3, 5, "m", flats), degree: "chromatic" },
    { roman: "bVI", symbol: buildChordSymbol(k, 5, 8, "", true), degree: "chromatic" },
    { roman: "bVII", symbol: buildChordSymbol(k, 6, 10, "", true), degree: "chromatic" },
    { roman: "bIII", symbol: buildChordSymbol(k, 2, 3, "", true), degree: "chromatic" },
    { roman: "bII7", symbol: buildChordSymbol(k, 1, 1, "7", true), degree: "chromatic" },
    { roman: "#iv°7", symbol: buildChordSymbol(k, 3, 6, "dim7", false), degree: "chromatic" },
    { roman: "iiø7", symbol: buildChordSymbol(k, 1, 2, "m7b5", flats), degree: "chromatic" },
  ];

  return { diatonic, chromatic };
}

interface PresetDef {
  readonly id: string;
  readonly label: string;
  readonly build: (k: string, flats: boolean) => SandboxStep[];
}

const SANDBOX_PRESETS: readonly PresetDef[] = [
  {
    id: "axis-pop",
    label: "Axis Pop",
    build: (k, flats) => [
      { roman: "I", symbol: buildChordSymbol(k, 0, 0, "", flats), degree: "1" },
      { roman: "V", symbol: buildChordSymbol(k, 4, 7, "", flats), degree: "5" },
      { roman: "vi", symbol: buildChordSymbol(k, 5, 9, "m", flats), degree: "6" },
      { roman: "IV", symbol: buildChordSymbol(k, 3, 5, "", flats), degree: "4" },
    ],
  },
  {
    id: "royal-road",
    label: "Royal Road",
    build: (k, flats) => [
      { roman: "IVmaj7", symbol: buildChordSymbol(k, 3, 5, "maj7", flats), degree: "4" },
      { roman: "V7", symbol: buildChordSymbol(k, 4, 7, "7", flats), degree: "5" },
      { roman: "iii7", symbol: buildChordSymbol(k, 2, 4, "m7", flats), degree: "3" },
      { roman: "vi7", symbol: buildChordSymbol(k, 5, 9, "m7", flats), degree: "6" },
    ],
  },
  {
    id: "jazz-251",
    label: "Jazz ii-V-I",
    build: (k, flats) => [
      { roman: "ii7", symbol: buildChordSymbol(k, 1, 2, "m7", flats), degree: "2" },
      { roman: "V7", symbol: buildChordSymbol(k, 4, 7, "7", flats), degree: "5" },
      { roman: "Imaj7", symbol: buildChordSymbol(k, 0, 0, "maj7", flats), degree: "1" },
      { roman: "V7/ii", symbol: buildChordSymbol(k, 5, 9, "7", flats), degree: "chromatic" },
    ],
  },
  {
    id: "backdoor-soul",
    label: "Backdoor Soul",
    build: (k, flats) => [
      { roman: "Imaj7", symbol: buildChordSymbol(k, 0, 0, "maj7", flats), degree: "1" },
      { roman: "iv7", symbol: buildChordSymbol(k, 3, 5, "m7", flats), degree: "chromatic" },
      { roman: "bVII7", symbol: buildChordSymbol(k, 6, 10, "7", true), degree: "chromatic" },
      { roman: "Imaj7", symbol: buildChordSymbol(k, 0, 0, "maj7", flats), degree: "1" },
    ],
  },
];

export function getSandboxPreset(key: string, presetId: string): SandboxStep[] {
  const k = normalizeKey(key);
  const flats = keyPrefersFlats(k, "major");
  const slug = presetId.trim().toLowerCase();
  const match =
    SANDBOX_PRESETS.find((p) => p.id === slug || p.label.toLowerCase() === slug) ??
    SANDBOX_PRESETS[0];
  return match.build(k, flats);
}

/** Upgrade a single chord step to a lush jazz 7th/9th chord, preserving any slash bass. */
function upgradeToJazz7(step: SandboxStep): SandboxStep {
  const parsed = parseChord(step.symbol);
  const slash = parsed.bass !== parsed.root ? `/${parsed.bass}` : "";
  let newSuffix = "";
  let newRoman = step.roman;

  switch (parsed.quality) {
    case "maj":
      if (step.degree === "5") {
        newSuffix = "9";
        newRoman = step.roman.includes("9") ? step.roman : `${step.roman}9`;
      } else {
        newSuffix = "maj7";
        newRoman = step.roman.includes("maj") ? step.roman : `${step.roman}maj7`;
      }
      break;
    case "maj7":
      newSuffix = "maj9";
      newRoman = step.roman.replace("maj7", "maj9");
      break;
    case "min":
      newSuffix = "m7";
      newRoman = step.roman.includes("7") ? step.roman : `${step.roman}7`;
      break;
    case "min7":
      newSuffix = "m9";
      newRoman = step.roman.replace("7", "9");
      break;
    case "7":
      newSuffix = "9";
      newRoman = step.roman.replace("7", "9");
      break;
    case "dim":
      newSuffix = "m7b5";
      newRoman = step.roman.replace("°", "ø7");
      break;
    default:
      return step;
  }

  const candidate = parsed.root + newSuffix + slash;
  parseChord(candidate);
  return { ...step, symbol: candidate, roman: newRoman };
}

export function applyReharmTransform(
  steps: readonly SandboxStep[],
  key: string,
  transform: ReharmTransform,
): SandboxStep[] {
  if (steps.length === 0) return [];
  const k = normalizeKey(key);
  const flats = keyPrefersFlats(k, "major");

  switch (transform) {
    case "jazz7": {
      return steps.map(upgradeToJazz7);
    }

    case "secDom": {
      // Insert V7/x before the first qualifying non-tonic target that isn't already preceded by its dominant.
      const out: SandboxStep[] = [];
      let inserted = false;
      for (let i = 0; i < steps.length; i++) {
        const cur = steps[i];
        if (!inserted && cur.degree !== "1" && cur.degree !== "7" && cur.degree !== "chromatic") {
          const curParsed = parseChord(cur.symbol);
          const domPc = mod12(pitchClass(curParsed.root) + 7);
          const prev = out[out.length - 1];
          const prevIsAlreadyDom =
            prev !== undefined &&
            pitchClass(parseChord(prev.symbol).root) === domPc &&
            (parseChord(prev.symbol).quality === "7" || parseChord(prev.symbol).quality === "9");

          if (!prevIsAlreadyDom) {
            const domSymbol = pitchClassName(domPc, flats) + "7";
            parseChord(domSymbol);
            const baseRoman = cur.roman.replace(/(maj7|maj9|7|9|\/.*)$/, "");
            out.push({
              symbol: domSymbol,
              roman: `V7/${baseRoman || cur.roman}`,
              degree: "chromatic",
            });
            inserted = true;
          }
        }
        out.push(cur);
      }
      // If all chords were tonic or already preceded by dominants, append V7/ii as a turnaround.
      if (!inserted) {
        out.push({
          symbol: buildChordSymbol(k, 5, 9, "7", flats),
          roman: "V7/ii",
          degree: "chromatic",
        });
      }
      return out;
    }

    case "tritone": {
      let replaced = false;
      const out = steps.map((step) => {
        const parsed = parseChord(step.symbol);
        const isDom =
          step.degree === "5" || parsed.quality === "7" || parsed.quality === "9";
        if (!isDom) return step;
        replaced = true;
        const subRoot = pitchClassName(pitchClass(parsed.root) + 6, true);
        const subSymbol = `${subRoot}7`;
        parseChord(subSymbol);
        const subRoman = step.degree === "5" ? "bII7" : `sub${step.roman}`;
        return { symbol: subSymbol, roman: subRoman, degree: "chromatic" as const };
      });
      if (!replaced) {
        out.push({
          symbol: buildChordSymbol(k, 1, 1, "7", true),
          roman: "bII7",
          degree: "chromatic",
        });
      }
      return out;
    }

    case "borrowed": {
      let changed = false;
      const out = steps.map((step) => {
        if (step.degree === "4") {
          changed = true;
          return {
            symbol: buildChordSymbol(k, 3, 5, "m", flats),
            roman: "iv",
            degree: "chromatic" as const,
          };
        }
        if (step.degree === "6") {
          changed = true;
          return {
            symbol: buildChordSymbol(k, 5, 8, "", true),
            roman: "bVI",
            degree: "chromatic" as const,
          };
        }
        return step;
      });
      if (!changed) {
        // Fallback: borrow bVII in place of V or append bVI -> bVII color.
        const vIdx = out.findIndex((s) => s.degree === "5");
        if (vIdx >= 0) {
          out[vIdx] = {
            symbol: buildChordSymbol(k, 6, 10, "", true),
            roman: "bVII",
            degree: "chromatic",
          };
        } else {
          out.push({
            symbol: buildChordSymbol(k, 5, 8, "", true),
            roman: "bVI",
            degree: "chromatic",
          });
        }
      }
      return out;
    }

    case "slashBass": {
      // Smooth bass voice-leading: invert a chord onto its 3rd when it connects stepwise (1–2 semitones) to the next chord's bass.
      return steps.map((step, idx) => {
        const parsed = parseChord(step.symbol);
        if (parsed.bass !== parsed.root) return step;
        const next = steps[(idx + 1) % steps.length];
        if (!next || steps.length < 2) return step;
        const nextBassPc = pitchClass(parseChord(next.symbol).bass);
        const thirdNote = parsed.notes[1];
        if (!thirdNote) return step;
        const thirdPc = pitchClass(thirdNote);
        const dist = Math.min(mod12(thirdPc - nextBassPc), mod12(nextBassPc - thirdPc));
        if (dist === 1 || dist === 2) {
          const safeBass = SIMPLE_NOTE_RE.test(thirdNote)
            ? thirdNote
            : pitchClassName(thirdPc, flats);
          const candidate = `${step.symbol}/${safeBass}`;
          try {
            parseChord(candidate);
            return {
              ...step,
              symbol: candidate,
              roman: step.roman.includes("/") ? step.roman : `${step.roman}⁶`,
            };
          } catch {
            return step;
          }
        }
        return step;
      });
    }

    case "backdoor": {
      const iv7: SandboxStep = {
        symbol: buildChordSymbol(k, 3, 5, "m7", flats),
        roman: "iv7",
        degree: "chromatic",
      };
      const bVII7: SandboxStep = {
        symbol: buildChordSymbol(k, 6, 10, "7", true),
        roman: "bVII7",
        degree: "chromatic",
      };
      const vIdx = steps.findIndex((s) => s.degree === "5");
      if (vIdx >= 0) {
        const out = [...steps];
        out.splice(vIdx, 1, iv7, bVII7);
        return out;
      }
      return [...steps, iv7, bVII7];
    }
  }
}

const REHARM_BUTTONS: readonly {
  readonly id: ReharmTransform;
  readonly label: string;
  readonly hint: string;
}[] = [
  { id: "jazz7", label: "Jazz 7ths & 9ths", hint: "Upgrade triads to maj7, m7, 9" },
  { id: "secDom", label: "+ Secondary Dom", hint: "Insert V7/x magnetic pull" },
  { id: "tritone", label: "Tritone Sub", hint: "Swap V7 → bII7 chromatic slide" },
  { id: "borrowed", label: "Modal Mixture", hint: "Borrow iv, bVI, or bVII" },
  { id: "slashBass", label: "Slash Bass Line", hint: "Stepwise 1st-inversion bass" },
  { id: "backdoor", label: "Backdoor Cadence", hint: "Replace V with iv7 → bVII7" },
];

export function renderSandboxLab(
  key: string,
  steps: readonly SandboxStep[],
  lastTransformNote?: string,
  canUndo = false,
  inspectedIndex = -1,
  guitarVoicingIndex = 0,
  isPlaying = false,
): string {
  const k = normalizeKey(key);
  const palette = getSandboxPalette(k);
  const chordString = steps.map((s) => s.symbol).join(" ");
  const studioTitle = `Hookpad Mini Sandbox (${k})`;

  const presetsHtml = SANDBOX_PRESETS.map(
    (p) =>
      `<button type="button" class="tr-sb-preset" data-act="tr-sb-preset" data-preset="${esc(p.id)}">${esc(p.label)}</button>`,
  ).join("");

  const timelineHtml =
    steps.length === 0
      ? `<div class="tr-sb-empty">Click any chord in the palette below or pick a starter preset to build your progression.</div>`
      : steps
          .map((step, idx) => {
            const beats = step.beats === 2 ? 2 : 4;
            return (
              `<div class="tr-sb-step tr-deg-${esc(step.degree)}${inspectedIndex === idx ? " is-inspected" : ""}" data-sb-step="${idx}" style="flex:${beats} 1 116px" role="listitem">` +
              `<button type="button" class="tr-sb-step-play" data-act="tr-sb-inspect" data-index="${idx}" data-symbol="${esc(step.symbol)}" ` +
              `title="Click to hear &amp; inspect ${esc(step.symbol)} (${esc(step.roman)})">` +
              `<span class="tr-chord-roman">${esc(step.roman)}</span>` +
              `<strong class="tr-chord-symbol">${esc(step.symbol)}</strong>` +
              `</button>` +
              `<div class="tr-sb-step-controls">` +
              `<button type="button" class="tr-sb-mini-btn" data-act="tr-sb-move" data-index="${idx}" data-dir="-1" aria-label="Move ${esc(step.symbol)} left"${idx === 0 ? " disabled" : ""}>◀</button>` +
              `<button type="button" class="tr-sb-mini-btn tr-sb-beats-btn" data-act="tr-sb-beats" data-index="${idx}" title="Toggle duration (2 beats vs 4 beats)">${beats}b</button>` +
              `<button type="button" class="tr-sb-mini-btn" data-act="tr-sb-move" data-index="${idx}" data-dir="1" aria-label="Move ${esc(step.symbol)} right"${idx === steps.length - 1 ? " disabled" : ""}>▶</button>` +
              `</div>` +
              `<button type="button" class="tr-sb-step-remove" data-act="tr-sb-remove" data-index="${idx}" ` +
              `aria-label="Remove ${esc(step.symbol)} at step ${idx + 1}" title="Remove chord">×</button>` +
              `</div>`
            );
          })
          .join("");

  const reharmHtml = REHARM_BUTTONS.map(
    (btn) =>
      `<button type="button" class="tr-reharm-btn" data-act="tr-sb-reharm" data-transform="${esc(btn.id)}" ` +
      `title="${esc(btn.hint)}"${steps.length === 0 ? " disabled" : ""}>` +
      `<strong>${esc(btn.label)}</strong>` +
      `<small>${esc(btn.hint)}</small>` +
      `</button>`,
  ).join("");

  const renderPaletteRow = (items: readonly SandboxStep[]) =>
    items
      .map(
        (item) =>
          `<button type="button" class="tr-sb-add-btn tr-deg-${esc(item.degree)}" ` +
          `data-act="tr-sb-add" data-symbol="${esc(item.symbol)}" data-roman="${esc(item.roman)}" data-degree="${esc(item.degree)}" ` +
          `title="Add ${esc(item.symbol)} (${esc(item.roman)})">` +
          `<span class="tr-chord-roman">${esc(item.roman)}</span>` +
          `<strong class="tr-chord-symbol">${esc(item.symbol)}</strong>` +
          `</button>`,
      )
      .join("");

  return (
    `<section class="tr-lab tr-lab-sandbox" aria-label="Hookpad Mini Interactive Progression Sandbox">` +
    `<header class="tr-lab-head">` +
    `<div>` +
    `<span class="tr-badge">Interactive Lab 3</span>` +
    `<h3>Hookpad Mini — Progression Sandbox &amp; Auto-Reharmonizer (Key of ${esc(k)})</h3>` +
    `<p>Assemble any progression from diatonic and chromatic tiles, then apply one-click harmonic reharmonizers and send your creation straight to the Studio.</p>` +
    `</div>` +
    `</header>` +
    `<div class="tr-sb-toolbar">` +
    `<div class="tr-sb-presets" role="group" aria-label="Starter presets">` +
    `<span class="tr-sb-label">Presets:</span>` +
    presetsHtml +
    `</div>` +
    `<div class="tr-example-actions">` +
    `<button type="button" class="tr-btn tr-btn-play${isPlaying ? " is-playing" : ""}" data-act="tr-play-sandbox"${steps.length === 0 ? " disabled" : ""}>${isPlaying ? "■ Stop" : "▶ Play"}</button>` +
    `<button type="button" class="tr-btn tr-btn-load" data-act="tr-load" data-chords="${esc(chordString)}" data-beats="${steps.map((st) => (st.beats === 2 ? 2 : 4)).join(",")}" data-title="${esc(studioTitle)}"${steps.length === 0 ? " disabled" : ""}>+ Load in Studio</button>` +
    `<button type="button" class="tr-btn" data-act="tr-copy-chords" data-chords="${esc(chordString)}" data-label="${esc("Key of " + k + " Major")}"${steps.length === 0 ? " disabled" : ""}>📋 Copy</button>` +
    `<button type="button" class="tr-btn" data-act="tr-sb-undo"${!canUndo ? " disabled" : ""}>↶ Undo</button>` +
    `<button type="button" class="tr-btn" data-act="tr-sb-clear"${steps.length === 0 ? " disabled" : ""}>Clear</button>` +
    `</div>` +
    `</div>` +
    (lastTransformNote
      ? `<div class="tr-sb-note" role="status">${esc(lastTransformNote)}</div>`
      : "") +
    `<div class="tr-sb-timeline" role="list" aria-label="Current progression timeline">${timelineHtml}</div>` +
    (inspectedIndex >= 0 && inspectedIndex < steps.length
      ? `<div class="tr-inspector-slot">${renderChordInspectorPanel(
          steps[inspectedIndex].symbol,
          steps[inspectedIndex].roman,
          steps[inspectedIndex + 1]?.symbol,
          steps[inspectedIndex + 1]?.roman,
          guitarVoicingIndex,
          { canPrev: inspectedIndex > 0, canNext: inspectedIndex < steps.length - 1 },
        )}</div>`
      : "") +
    `<div class="tr-sb-reharm-panel">` +
    `<span class="tr-sb-label">One-Click Auto-Reharmonizer:</span>` +
    `<div class="tr-sb-reharm-grid">${reharmHtml}</div>` +
    `</div>` +
    `<div class="tr-sb-palettes">` +
    `<div class="tr-sb-palette-group">` +
    `<h5>Diatonic Palette (${esc(k)} Major)</h5>` +
    `<div class="tr-sb-palette-row">${renderPaletteRow(palette.diatonic)}</div>` +
    `</div>` +
    `<div class="tr-sb-palette-group">` +
    `<h5>Chromatic, Secondary Dominant &amp; Borrowed Palette</h5>` +
    `<div class="tr-sb-palette-row">${renderPaletteRow(palette.chromatic)}</div>` +
    `</div>` +
    `</div>` +
    `</section>`
  );
}
