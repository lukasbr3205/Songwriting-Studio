import { GuitarLibrary, nameLimit, type GuitarIdea } from "./guitarLibrary.ts";
import { INSTRUMENT_CATALOG } from "../audio/instrumentBank.ts";
import { isGuitarVoice } from "../audio/guitarVoices.ts";
import {
  keyPrefersFlats,
  parseChord,
  pitchClass,
  progressionInKey,
  spellInterval,
  transpose,
  transposeChord,
} from "../theory/chords.ts";
import { identify } from "../theory/identify.ts";
import { formatPattern, parsePattern, parsePatternSteps, presets, tuning } from "../theory/pattern.ts";
import { analyzePatternOnVoicing } from "./picking.ts";
import { parseChordToken, parseProgression } from "./editing.ts";
import { LIMITS, PPQ, type ChordClip, type Clip, type Mode, type PickingStepSpec } from "../storage/project.ts";

export { tuning };

const cache = new Map<string, number[][]>();
// Prefer familiar open shapes from Pocket Rehearsal when they satisfy the requested harmony.
const familiar: Record<string, string> = {
  C: "x32010",
  D: "xx0232",
  E: "022100",
  G: "320003",
  A: "x02220",
  F: "133211",
  Am: "x02210",
  Dm: "xx0231",
  Em: "022000",
  Bm: "x24432",
  Cmaj7: "x32000",
  Dmaj7: "xx0222",
  Gmaj7: "320002",
  Amaj7: "x02120",
  Emaj7: "021100",
  Fmaj7: "xx3210",
  Am7: "x02010",
  Dm7: "xx0211",
  Em7: "020000",
  Bm7: "x20202",
  G7: "320001",
  D7: "xx0212",
  A7: "x02020",
  E7: "020100",
  B7: "x21202",
  C7: "x32310",
  Asus4: "x02230",
  Dsus4: "xx0233",
  Esus4: "022200",
  Asus2: "x02200",
  Dsus2: "xx0230",
  Cadd9: "x32033",
  "E/G#": "4x2400",
  "D/F#": "2x0232",
  "C/G": "332010",
  "G/B": "x20003",
  "A/C#": "x42220",
};

const ESC: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ESC[c]);

const STRING_NAMES = ["E", "A", "D", "G", "B", "e"] as const;
const STRING_ARIA = [
  "String 6 (Low E)",
  "String 5 (A)",
  "String 4 (D)",
  "String 3 (G)",
  "String 2 (B)",
  "String 1 (High e)",
] as const;
const STEP_OPTIONS: readonly [number, string][] = [
  [PPQ, "1/4"],
  [PPQ / 2, "1/8"],
  [PPQ / 3, "1/8T"],
  [PPQ / 4, "1/16"],
];

/** Return up to four compact grips in different positions, retaining slash bass and defining tones. */
export function guitarShapes(symbol: string, capo = 0): number[][] {
  if (!Number.isInteger(capo) || capo < 0 || capo > LIMITS.maxCapo)
    throw Error("Choose a capo fret from 0 to 12.");
  const name = transposeChord(symbol, -capo);
  const sharpName = transposeChord(symbol, -capo, false);
  const maxRelFret = Math.min(12, LIMITS.maxFret - capo);
  const cacheKey = name + "@" + maxRelFret;
  const existing = cache.get(cacheKey);
  if (existing) return existing.map((s) => [...s]);
  const c = parseChord(name);
  const bass = pitchClass(c.bass),
    fifth = (pitchClass(c.root) + 7) % 12;
  const tones = c.notes.map(pitchClass);
  const required = tones.filter((pc) => tones.length < 4 || pc !== fifth);
  const best = new Map<number, { score: number; frets: number[] }>();
  const frets: number[] = [];
  // Enumerate once per lowest fretted position. Open strings can ring over a closed grip.
  for (let position = 1; position <= Math.min(10, maxRelFret); position++) {
    const visit = (notes: number[], high: number) => {
      const i = frets.length;
      if (
        required.filter((pc) => !notes.some((p) => p % 12 === pc)).length >
        6 - i
      )
        return;
      if (i === 6) {
        if (
          notes.length < 3 ||
          (!frets.includes(position) && (position !== 1 || high !== 0))
        )
          return;
        const pressed = frets.filter((f) => f > 0);
        const first = frets.indexOf(position),
          last = frets.lastIndexOf(position);
        const barre =
          last > first && frets.slice(first, last).every((f) => f >= position);
        const fingers = barre
          ? 1 + pressed.filter((f) => f !== position).length
          : pressed.length;
        if (fingers > 4) return;
        const gaps =
          frets.lastIndexOf(-1) < 0
            ? 0
            : frets
                .slice(
                  frets.findIndex((f) => f >= 0),
                  frets.findLastIndex((f) => f >= 0) + 1,
                )
                .filter((f) => f < 0).length;
        const code = frets.map((f) => (f < 0 ? "x" : String(f))).join("");
        const score =
          code === familiar[name] || code === familiar[sharpName]
            ? -10
            : position * 0.65 +
              Math.max(0, high - position) * 1.5 +
              gaps * 3 +
              fingers +
              (6 - notes.length) * 2 +
              (tones.includes(fifth) && !notes.some((n) => n % 12 === fifth)
                ? 1
                : 0);
        if (score < (best.get(position)?.score ?? Infinity))
          best.set(position, { score, frets: [...frets] });
        return;
      }
      frets.push(-1);
      visit(notes, high);
      frets.pop();
      for (const f of [0, position, position + 1, position + 2, position + 3]) {
        if (f > maxRelFret) continue;
        const pitch = tuning[i] + f;
        if (
          notes.length
            ? pitch < notes[0] || !tones.includes(pitch % 12)
            : pitch % 12 !== bass
        )
          continue;
        frets.push(f);
        visit([...notes, pitch], Math.max(high, f));
        frets.pop();
      }
    };
    visit([], 0);
  }
  const shapes = Array.from(best.values())
    .sort((a, b) => a.score - b.score)
    .slice(0, 4)
    .map((v) => v.frets);
  if (cache.size >= 500) cache.clear();
  cache.set(
    cacheKey,
    shapes.map((s) => [...s]),
  );
  return shapes.map((s) => [...s]);
}

// The project parser accepts single accidentals. Use an enharmonic equivalent only when necessary.
const playableRoot = (root: string) =>
  root.length > 2 ? transpose(root, 0, root.includes("b")) : root;
export function harmonyColors(key: string, mode: Mode) {
  const major = mode === "major";
  const triad = (c: ReturnType<typeof progressionInKey>[number]) =>
    playableRoot(c.root) + (c.quality === "min" ? "m" : "");
  const borrowed = progressionInKey(key, major ? [4, 6, 7, 3] : [4, 5, 1, 2], {
    mode: major ? "minor" : "major",
  }).map(triad);
  const pairs = progressionInKey(
    key,
    major ? [2, 3, 4, 5, 6] : [3, 4, 5, 6, 7],
    { mode },
  ).map((target) => {
    const dominant = playableRoot(spellInterval(target.root, 4, 7)) + "7";
    return [dominant, triad(target)];
  });
  return { borrowed, pairs };
}

export interface GuitarWorkbenchSnapshot {
  selected: number;
  capo: number;
  frets: number[];
  pattern: string;
  stepTicks: number;
  instrument: string;
  adoptedSymbol: string | null;
  patternError: string | null;
  rootOverride?: string | null;
  writtenSymbol?: string | null;
  stepSpecs?: PickingStepSpec[];
}

export interface GuitarPanelContext {
  clip?: ChordClip;
  trackInstrument?: string;
}

let instrument = "guitar", lastSound = "", capo = 0,
  variation = 0,
  selected = 0,
  baseFret = 1,
  customFrets: number[] | null = null,
  patternPreset = "strum",
  patternText = presets["Travis picking"],
  patternError: string | null = null,
  stepTicks = PPQ / 2,
  adoptedSymbol: string | null = null,
  lastDraft = "",
  lastKey = "D",
  lastMode: Mode = "major",
  lastClipId = "",
  lastClipSig = "",
  lastContext: GuitarPanelContext = {};

const presetEntries = Object.entries(presets);

function activePatternString(): string {
  return patternPreset === "strum" ? "strum" : patternText.trim();
}

function validateCurrentPattern(): string | null {
  if (patternPreset === "strum") return null;
  try {
    parsePattern(patternText);
    return null;
  } catch (err) {
    return (err as Error).message;
  }
}

let rootOverride: string | null = null;
let reverseOrientation = false;
let mobileTab: "both" | "voicing" | "picking" = "both";

export function selectGuitarChordIndex(idx: number, draft?: string, target?: Clip) {
  if (!Number.isInteger(idx) || idx < 0) return;
  // Harmony can select a slot while the Guitar dock is closed.
  const clip = draft === undefined ? lastContext.clip : target?.kind === "chord" ? target : undefined;
  const currentDraft = draft ?? lastDraft;
  syncGuitarFromClip(clip);
  selected = idx;
  variation = 0;
  customFrets = null;
  adoptedSymbol = null;
  rootOverride = null;
  if (draftMatchesClip(currentDraft, clip)) {
    loadFromClipChord(clip, idx);
  } else {
    const info = currentFretsFor(currentDraft);
    if (info) fitWindow(info.frets);
  }
}
let stepSpecs: PickingStepSpec[] = [];
export interface LockedShapeSlot { frets: number[]; capo: number; label: string; }
let lockedShapeA: LockedShapeSlot | null = null;
let lockedShapeB: LockedShapeSlot | null = null;
let sungNoteMidi: number | null = null;

export function guitarCompareState() {
  return {
    slotA: lockedShapeA ? { ...lockedShapeA, frets: [...lockedShapeA.frets] } : null,
    slotB: lockedShapeB ? { ...lockedShapeB, frets: [...lockedShapeB.frets] } : null,
    sungNoteMidi,
    instrument,
    pattern: activePatternString(),
    stepTicks,
    stepSpecs: stepSpecs.map((st) => ({ ...st, tokens: [...st.tokens] })),
  };
}

function syncStepSpecsFromPatternText(saved?: readonly PickingStepSpec[]) {
  try {
    const parsed = parsePatternSteps(patternText);
    const source = saved ? (saved.length === parsed.length ? saved : []) : stepSpecs;
    stepSpecs = parsed.map((p, idx) => {
      const prev = source[idx];
      return prev
        ? { tokens: p.tokens, ...(prev.velocity !== undefined ? { velocity: prev.velocity } : {}), ...(prev.accent !== undefined ? { accent: prev.accent } : {}), ...(prev.sustainSteps !== undefined ? { sustainSteps: prev.sustainSteps } : {}) }
        : p;
    });
  } catch {
    // Keep last valid specs while user types.
  }
}

function maxRelFret() {
  return Math.max(5, LIMITS.maxFret - capo);
}

function maxBaseFret() {
  return Math.max(1, maxRelFret() - 4);
}

function fitWindow(frets: readonly number[]) {
  const pos = frets.filter((f) => f > 0);
  if (!pos.length) {
    baseFret = 1;
    return;
  }
  const min = Math.min(...pos);
  const max = Math.max(...pos);
  const cap = maxBaseFret();
  if (max <= 5) baseFret = 1;
  else if (min < baseFret || max > baseFret + 4)
    baseFret = Math.max(1, Math.min(cap, min));
  else if (baseFret > cap) baseFret = cap;
}

function matchPreset(pat: string): string {
  if (!pat || pat === "strum") return "strum";
  const norm = pat.trim().toUpperCase().replace(/\s+/g, " ");
  for (const [name, value] of presetEntries) {
    if (value.trim().toUpperCase().replace(/\s+/g, " ") === norm) return name;
  }
  return "custom";
}

function clipSignature(clip?: ChordClip): string {
  if (!clip) return "";
  return (
    clip.id +
    "|" +
    clip.chords
      .map((ch) =>
        [
          ch.symbol,
          ch.frets ? ch.frets.join(",") : "",
          ch.capo ?? "",
          ch.pattern ?? "",
          ch.stepTicks ?? "",
          ch.rootOverride ?? "",
          JSON.stringify(ch.pickingSteps ?? []),
        ].join(":"),
      )
      .join(";")
  );
}

function draftMatchesClip(draft: string, clip?: ChordClip): boolean {
  if (!clip) return false;
  try {
    const syms = parseProgression(draft).map((t) => parseChordToken(t).symbol);
    return (
      syms.length === clip.chords.length &&
      syms.every((s, i) => s === clip.chords[i].symbol)
    );
  } catch {
    return false;
  }
}

function loadFromClipChord(clip: ChordClip | undefined, index: number) {
  const ch = clip?.chords[index];
  rootOverride = ch?.rootOverride ?? null;
  stepSpecs = [];
  if (!ch) {
    capo = 0;
    customFrets = null;
    patternPreset = "strum";
    patternText = presets["Travis picking"];
    stepTicks = PPQ / 2;
    patternError = null;
    adoptedSymbol = null;
    baseFret = 1;
    return;
  }
  capo = ch.capo ?? 0;
  customFrets = ch.frets ? [...ch.frets] : null;
  const pattern = ch.pattern ?? "strum";
  patternPreset = matchPreset(pattern);
  patternText = patternPreset === "strum" ? presets["Travis picking"] : pattern;
  if (patternPreset !== "strum") {
    // Match pickNotes: step dynamics apply only to a pattern of the same length.
    syncStepSpecsFromPatternText(ch.pickingSteps ?? []);
  }
  stepTicks =
    ch.stepTicks !== undefined && ch.stepTicks >= LIMITS.minStepTicks
      ? ch.stepTicks
      : PPQ / 2;
  patternError = validateCurrentPattern();
  adoptedSymbol = null;
  fitWindow(customFrets ?? guitarShapes(ch.symbol, capo)[0] ?? []);
}

/** Reset all module-level workbench state when loading, creating, or importing a project. */
export function resetGuitarWorkbench() {
  instrument = "guitar";
  lastSound = "";
  rootOverride = null;
  stepSpecs = [];
  lockedShapeA = lockedShapeB = null;
  sungNoteMidi = null;
  mobileTab = "both";
  libraryMessage = ideaLabel = "";
  capo = 0;
  variation = 0;
  selected = 0;
  baseFret = 1;
  customFrets = null;
  patternPreset = "strum";
  patternText = presets["Travis picking"];
  patternError = null;
  stepTicks = PPQ / 2;
  adoptedSymbol = null;
  lastDraft = "";
  lastClipId = "";
  lastClipSig = "";
  lastContext = {};
}

/** Sync workbench controls when the selected chord clip changes or mutates (Undo/Redo, Transpose, Apply). */
export function syncGuitarFromClip(clip?: ChordClip) {
  const sig = clipSignature(clip);
  if (sig === lastClipSig) return;
  const sameClip = Boolean(clip && clip.id === lastClipId);
  lastClipId = clip?.id ?? "";
  lastClipSig = sig;
  variation = 0;
  if (clip && clip.chords.length) {
    selected = sameClip ? Math.min(selected, clip.chords.length - 1) : 0;
    loadFromClipChord(clip, selected);
  } else {
    selected = 0;
    loadFromClipChord(undefined, 0);
  }
}

function currentFretsFor(draft: string): {
  symbols: string[];
  symbol: string;
  shapes: number[][];
  frets: number[];
} | null {
  if (!draft.trim()) {
    selected = 0;
    return {
      symbols: [],
      symbol: "",
      shapes: [],
      frets: customFrets ? [...customFrets] : [-1, -1, -1, -1, -1, -1],
    };
  }
  let symbols: string[];
  try {
    symbols = parseProgression(draft).map(
      (token) => parseChordToken(token).symbol,
    );
  } catch {
    return null;
  }
  if (selected >= symbols.length) selected = 0;
  const symbol = symbols[selected];
  const shapes = guitarShapes(symbol, capo);
  if (variation >= shapes.length) variation = 0;
  const frets = customFrets
    ? [...customFrets]
    : shapes[variation]
      ? [...shapes[variation]]
      : [-1, -1, -1, -1, -1, -1];
  return { symbols, symbol, shapes, frets };
}

// A manual choice disambiguates the same pitches until the next fret edit.
// The chip, capo readout and saved event must always agree.
function chordMatches(frets: number[], symbol: string) {
  return identify(
    soundingPitches(frets, capo),
    adoptedSymbol ?? symbol,
    keyPrefersFlats(lastKey, lastMode),
    rootOverride ?? undefined,
  ).slice(0, 5);
}

export function guitarWorkbenchState(
  draft = lastDraft,
): GuitarWorkbenchSnapshot {
  const info = currentFretsFor(draft);
  const frets = info
    ? info.frets
    : customFrets
      ? [...customFrets]
      : [-1, 0, 2, 2, 1, 0];
  return {
    selected,
    capo,
    frets,
    pattern: activePatternString(),
    stepTicks,
    instrument,
    adoptedSymbol: info ? (chordMatches(frets, info.symbol)[0] ?? null) : null,
    patternError: validateCurrentPattern(),
    rootOverride,
    writtenSymbol: info && capo > 0 && chordMatches(frets, info.symbol)[0] ? transposeChord(chordMatches(frets, info.symbol)[0], -capo) : null,
    stepSpecs: patternPreset === "strum" ? undefined : (stepSpecs.length ? stepSpecs.map((st) => ({ ...st, tokens: [...st.tokens] })) : undefined),
  };
}

export function soundingPitches(
  frets: readonly number[],
  capoFret: number,
): number[] {
  const pitches: number[] = [];
  for (let i = 0; i < 6; i++) {
    if (frets[i] >= 0) pitches.push(tuning[i] + capoFret + frets[i]);
  }
  return pitches;
}

const options = (choices: [string, string][], current: string) =>
  choices
    .map(
      ([value, text]) =>
        '<option value="' +
        esc(value) +
        '"' +
        (current === value ? " selected" : "") +
        ">" +
        esc(text) +
        "</option>",
    )
    .join("");

function noteName(midi: number, flats: boolean): string {
  const pc = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  return transpose("C", pc, flats) + octave;
}

function lowestSoundingString(frets: readonly number[]): { str: number; pitch: number } | null {
  let best: { str: number; pitch: number } | null = null;
  for (let i = 0; i < frets.length; i++) {
    if (frets[i] < 0) continue;
    const pitch = tuning[i] + capo + frets[i];
    if (!best || pitch < best.pitch) best = { str: i, pitch };
  }
  return best;
}

function renderFretboard(
  frets: readonly number[],
  name: string,
  flats: boolean,
): string {
  const labels = frets
    .map((f) => (f < 0 ? "mute" : f === 0 ? "open" : String(f)))
    .join(", ");
  const relMax = maxRelFret();
  const startFret = Math.min(baseFret, maxBaseFret());
  baseFret = startFret;
  const visEnd = Math.min(relMax, startFret + 4);
  const strOrder = reverseOrientation ? [5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5];
  const bassInfo = lowestSoundingString(frets);
  const firstStr = strOrder[0];

  const nutRow =
    '<div class="gtr-nut-row' + (baseFret === 1 ? " is-nut" : "") + '"><span class="gtr-fret-num" aria-hidden="true">' +
    (baseFret === 1 ? "Nut" : "Pos") +
    "</span>" +
    strOrder
      .map((i) => {
        const f = frets[i];
        const offWindow = f > 0 && (f < baseFret || f > visEnd);
        const sym =
          f < 0
            ? "×"
            : f === 0
              ? "○"
              : offWindow
                ? (f < baseFret ? "▲" : "▼") + f
                : "·";
        const openPitch = noteName(tuning[i] + capo, flats);
        const stateText = f < 0 ? "mute" : f === 0 ? "open (" + openPitch + ")" : "fretted at " + f;
        const actionAttr = offWindow
          ? 'data-gtr-act="jump" data-fret="' + f + '"'
          : 'data-gtr-act="nut"';
        const ariaHint = offWindow
          ? " — jump to fret " + f
          : " — toggle open or mute";
        const isBassOpen = bassInfo !== null && bassInfo.str === i && f === 0;
        return (
          '<button type="button" class="gtr-nut-btn' +
          (f < 0 ? " muted" : f === 0 ? " open" : offWindow ? " offwin" : "") +
          (isBassOpen ? " is-bass" : "") +
          '" ' +
          actionAttr +
          ' data-str="' +
          i +
          '" data-fb-key="s' +
          i +
          '-f0"' +
          (i === firstStr ? "" : ' tabindex="-1"') +
          (offWindow ? "" : ' aria-pressed="' + (f === 0) + '"') +
          ' aria-label="' +
          esc(STRING_ARIA[i] + ", " + stateText + ariaHint) +
          '">' +
          esc(sym) +
          "</button>"
        );
      })
      .join("") +
    "</div>";

  const rows: string[] = [];
  for (let fret = baseFret; fret <= visEnd; fret++) {
    rows.push(
      '<div class="gtr-fret-row"><span class="gtr-fret-num" aria-hidden="true">' +
        fret +
        "</span>" +
        strOrder
          .map((i) => {
            const f = frets[i];
            const pressed = f === fret;
            const pitch = tuning[i] + capo + fret;
            const pcName = transpose("C", ((pitch % 12) + 12) % 12, flats);
            const fullName = noteName(pitch, flats);
            const strWidth = (2.4 - i * 0.28).toFixed(2) + "px";
            const isBass = pressed && bassInfo !== null && bassInfo.str === i;
            return (
              '<button type="button" tabindex="-1" class="gtr-cell' +
              (isBass ? " is-bass" : "") +
              '" style="--str-w:' +
              strWidth +
              '" data-gtr-act="fret" data-str="' +
              i +
              '" data-fret="' +
              fret +
              '" data-fb-key="s' +
              i +
              "-f" +
              fret +
              '" data-note="' +
              esc(pcName) +
              '" aria-pressed="' +
              pressed +
              '" aria-label="' +
              esc(STRING_ARIA[i] + ", fret " + fret + " (" + fullName + ")" + (isBass ? ", lowest bass" : "")) +
              '"></button>'
            );
          })
          .join("") +
        "</div>",
    );
  }

  const notesRow =
    '<div class="gtr-notes-row" aria-label="Sounding pitches per string"><span class="gtr-fret-num" aria-hidden="true">Note</span>' +
    strOrder
      .map((i) => {
        const isBass = bassInfo !== null && bassInfo.str === i;
        return (
          "<span" +
          (isBass ? ' class="is-bass" title="Lowest sounding bass note"' : "") +
          ">" +
          esc(frets[i] < 0 ? "×" : noteName(tuning[i] + capo + frets[i], flats)) +
          "</span>"
        );
      })
      .join("") +
    "</div>";

  const stringHeader =
    '<div class="gtr-strings-row" aria-hidden="true"><span></span>' +
    strOrder.map((i) => "<span>" + (6 - i) + "·" + STRING_NAMES[i] + "</span>").join(
      "",
    ) +
    "</div>";

  return (
    '<div class="gtr-board' + (reverseOrientation ? ' is-reversed' : '') + '" id="gtr-board" role="group" aria-label="' +
    esc(name + " shape, " + (reverseOrientation ? "high to low" : "low to high") + ", " + labels) +
    '">' +
    stringHeader +
    nutRow +
    rows.join("") +
    notesRow +
    "</div>"
  );
}

const library = new GuitarLibrary();
let savedIdea: GuitarIdea | undefined;
let ideaLabel = "";
let libraryMessage = "";

export function savedGuitarPreview(): GuitarWorkbenchSnapshot {
  if (!savedIdea) throw Error("Choose a saved guitar idea.");
  return { ...savedIdea, frets: [...savedIdea.frets], selected, patternError: null };
}

function renderLibrary() {
  let entries: readonly GuitarIdea[];
  try {
    entries = library.read();
  } catch {
    return '<p class="gtr-hint">Saved ideas are unavailable. Check browser storage. You can still apply ideas to a chord.</p>';
  }
  savedIdea = entries.find(v => v.name === savedIdea?.name) ?? entries[0];
  const item = savedIdea;
  let controls = "";
  if (item) {
    const sound = INSTRUMENT_CATALOG.find(i => i.id === item.instrument)?.label ?? "Guitar";
    const position = item.frets.map(f => f < 0 ? "×" : f).join(" ");
    const step = STEP_OPTIONS.find(([t]) => t === item.stepTicks)?.[1] ?? item.stepTicks + " ticks";
    controls =
      '<label>Saved ideas (' + entries.length + ')<select id="gtr-library-select">' +
      options(entries.map(v => [v.name, v.name]), item.name) +
      '</select></label>' +
      '<div class="gtr-idea-summary"><span>' + esc(item.adoptedSymbol ?? "Custom") +
      ' · ' + esc(sound) + (item.capo ? ' · Capo ' + item.capo : '') + '</span>' +
      '<code aria-label="Frets, low to high">' + position + '</code>' +
      '<code>' + (item.pattern === "strum" ? "Strum" : step + " · " + esc(item.pattern)) + '</code></div>' +
      '<div class="gtr-idea-tools">' +
      '<button type="button" data-act="gtr-hear-saved" title="Compare with Audition without replacing your edits">Hear saved</button>' +
      '<button type="button" data-gtr-act="load-idea" title="Load the shape, capo, sound and picking into the workbench">Load idea</button>' +
      '<button type="button" data-gtr-act="load-pattern" title="Keep your current shape, capo and guitar sound">Pattern only</button>' +
      '<button type="button" data-gtr-act="delete-idea">Remove</button></div>';
  }
  return '<section class="gtr-library" aria-labelledby="gtr-library-title">' +
    '<h3 id="gtr-library-title">My guitar ideas</h3>' +
    '<div class="gtr-save-row"><input id="gtr-library-name" type="text" aria-label="Guitar idea name" placeholder="Name this idea (optional)" autocomplete="off" maxlength="' +
    nameLimit + '" value="' + esc(ideaLabel) + '">' +
    '<button type="button" data-gtr-act="save-idea">Save idea</button></div>' +
    '<small class="gtr-hint">Shapes and patterns stay in this browser. Load to experiment, then apply to change the song.</small>' +
    (libraryMessage ? '<small class="gtr-idea-message">' + esc(libraryMessage) + '</small>' : '') +
    controls + '</section>';
}

function libraryAction(act: string) {
  let focus = '[data-gtr-act="' + act + '"]';
  try {
    if (act === "save-idea") {
      savedIdea = library.save(ideaLabel, guitarWorkbenchState());
      libraryMessage = "Saved " + savedIdea.name + ".";
      ideaLabel = "";
    } else if (savedIdea && act === "delete-idea") {
      if (!confirm("Remove “" + savedIdea.name + "” from your saved ideas? The song will stay the same.")) return;
      library.remove(savedIdea);
      libraryMessage = "Removed " + savedIdea.name + ".";
      savedIdea = undefined;
      focus = "#gtr-library-select";
    } else if (savedIdea) {
      const full = act === "load-idea";
      if (full) {
        customFrets = [...savedIdea.frets];
        capo = savedIdea.capo;
        instrument = savedIdea.instrument;
        adoptedSymbol = savedIdea.adoptedSymbol;
        rootOverride = savedIdea.rootOverride ?? null;
        variation = 0;
        fitWindow(customFrets);
      }
      patternPreset = matchPreset(savedIdea.pattern);
      patternText = patternPreset === "strum" ? presets["Travis picking"] : savedIdea.pattern;
      stepSpecs = savedIdea.stepSpecs ?? [];
      stepTicks = savedIdea.stepTicks;
      patternError = null;
      libraryMessage = (full ? "Loaded " : "Loaded the pattern from ") + savedIdea.name + ". Audition to compare.";
      focus = '[data-act="gtr-audition"]';
    }
  } catch (error) {
    libraryMessage = (error as Error).message;
    focus = "#gtr-library-name";
  }
  rerenderGrips([focus, "#gtr-library-name"], libraryMessage);
  document.querySelector<HTMLElement>("#guitar-grips :focus")?.scrollIntoView({ block: "nearest" });
}


const SUNG_NOTE_OPTIONS: ReadonlyArray<{ midi: number | null; label: string }> = [
  { midi: null, label: "No sung drone" },
  { midi: 57, label: "A3" },
  { midi: 59, label: "B3" },
  { midi: 60, label: "C4" },
  { midi: 62, label: "D4" },
  { midi: 64, label: "E4" },
  { midi: 65, label: "F4" },
  { midi: 67, label: "G4" },
  { midi: 69, label: "A4" },
  { midi: 71, label: "B4" },
  { midi: 72, label: "C5" },
];

function renderCompareStrip(_frets: number[], _flats: boolean): string {
  const sungOpts = SUNG_NOTE_OPTIONS.map(
    (o) =>
      '<option value="' +
      (o.midi === null ? "" : String(o.midi)) +
      '"' +
      (sungNoteMidi === o.midi ? " selected" : "") +
      ">" +
      esc(o.label) +
      "</option>",
  ).join("");
  const slotA = lockedShapeA
    ? '<button type="button" class="gtr-ab-play" data-act="gtr-audition-ab" data-slot="A" title="Audition locked shape A">▶ A: ' +
      esc(lockedShapeA.label) +
      " (" +
      esc(lockedShapeA.frets.map((f) => (f < 0 ? "x" : String(f))).join("")) +
      (lockedShapeA.capo ? " c" + lockedShapeA.capo : "") +
      ")</button>"
    : '<span class="gtr-ab-empty">A: empty</span>';
  const slotB = lockedShapeB
    ? '<button type="button" class="gtr-ab-play" data-act="gtr-audition-ab" data-slot="B" title="Audition locked shape B">▶ B: ' +
      esc(lockedShapeB.label) +
      " (" +
      esc(lockedShapeB.frets.map((f) => (f < 0 ? "x" : String(f))).join("")) +
      (lockedShapeB.capo ? " c" + lockedShapeB.capo : "") +
      ")</button>"
    : '<span class="gtr-ab-empty">B: empty</span>';
  return (
    '<div class="gtr-compare-strip" aria-label="A/B voicing compare against sung note">' +
    '<div class="gtr-ab-locks">' +
    '<button type="button" data-gtr-act="lock-a" title="Lock current voicing to slot A">Lock A</button>' +
    '<button type="button" data-gtr-act="lock-b" title="Lock current voicing to slot B">Lock B</button>' +
    slotA +
    slotB +
    "</div>" +
    '<label class="gtr-sung-field">Sung note <select id="gtr-sung-note" aria-label="Sustained sung note for A/B compare">' +
    sungOpts +
    "</select></label>" +
    "</div>"
  );
}

const MATRIX_ROWS: ReadonlyArray<{ token: string; label: string }> = [
  { token: "B", label: "B (Bass)" },
  { token: "A", label: "A (Alt)" },
  { token: "6", label: "6 · E" },
  { token: "5", label: "5 · A" },
  { token: "4", label: "4 · D" },
  { token: "3", label: "3 · G" },
  { token: "2", label: "2 · B" },
  { token: "1", label: "1 · e" },
];

function renderPickingMatrix(frets: number[]): string {
  syncStepSpecsFromPatternText();
  const specs = stepSpecs;
  const beatGroup = specs.length % 3 === 0 ? 3 : specs.length % 4 === 0 ? 4 : 2;
  const soundingOrder = frets
    .map((f, i) => (f < 0 ? null : { str: i, pitch: tuning[i] + capo + f }))
    .filter((x): x is { str: number; pitch: number } => x !== null)
    .sort((a, b) => a.pitch - b.pitch);
  const bassResolved = soundingOrder[0];
  const altResolved = soundingOrder[1] ?? soundingOrder[0];
  const resolveRowLabel = (row: { token: string; label: string }) => {
    if (row.token === "B") {
      return bassResolved
        ? "B · Bass (" + (6 - bassResolved.str) + STRING_NAMES[bassResolved.str] + ")"
        : "B · Bass (—)";
    }
    if (row.token === "A") {
      return altResolved
        ? "A · Alt (" + (6 - altResolved.str) + STRING_NAMES[altResolved.str] + ")"
        : "A · Alt (—)";
    }
    return row.label;
  };
  const lenBtns = [4, 6, 8, 12, 16]
    .map(
      (len) =>
        '<button type="button" class="gtr-len-btn' +
        (specs.length === len ? " on" : "") +
        '" data-gtr-act="pat-len" data-len="' +
        len +
        '" aria-pressed="' +
        (specs.length === len ? "true" : "false") +
        '">' +
        len +
        "</button>",
    )
    .join("");
  const headCells = specs
    .map((_, i) => '<th scope="col"' + (i > 0 && i % beatGroup === 0 ? ' data-beat-start="1"' : "") + ">" + (i + 1) + "</th>")
    .join("");
  const rowsHtml = MATRIX_ROWS.map((row) => {
    const displayLabel = resolveRowLabel(row);
    const cells = specs
      .map((st, si) => {
        const active = st.tokens.includes(row.token);
        const isPinch = active && st.tokens.length > 1;
        const isMutedString =
          /^[1-6]$/.test(row.token) && frets[6 - Number(row.token)] < 0;
        const beatAttr = si > 0 && si % beatGroup === 0 ? ' data-beat-start="1"' : "";
        return (
          "<td" +
          beatAttr +
          '><button type="button" class="gtr-mx-cell' +
          (active ? " on" : "") +
          (isPinch ? " is-pinch" : "") +
          (isMutedString ? " muted" : "") +
          '" data-gtr-act="mx-toggle" data-step="' +
          si +
          '" data-mx-token="' +
          row.token +
          '" aria-pressed="' +
          (active ? "true" : "false") +
          '" aria-label="Step ' + (si + 1) + ', ' + esc(displayLabel) +
          (isPinch ? ', pinch' : '') + (isMutedString ? ', muted' : '') +
          '" title="Step ' +
          (si + 1) +
          " · " +
          displayLabel +
          (isPinch ? " (pinch)" : "") +
          (isMutedString ? " (muted in current voicing)" : "") +
          '">' +
          (active ? (isPinch ? "+" : "●") : "·") +
          "</button></td>"
        );
      })
      .join("");
    return '<tr><th scope="row" title="' + esc(row.token === "B" ? "Bass: lowest sounding string" : row.token === "A" ? "Alt bass: second-lowest sounding string" : displayLabel) + '">' + esc(displayLabel) + "</th>" + cells + "</tr>";
  }).join("");
  const velCells = specs
    .map((st, si) => {
      const label = st.accent === true ? "f" : st.velocity !== undefined && st.velocity < 60 ? "p" : "m";
      const beatAttr = si > 0 && si % beatGroup === 0 ? ' data-beat-start="1"' : "";
      return (
        "<td" +
        beatAttr +
        '><button type="button" class="gtr-mx-vel ' +
        label +
        '" data-gtr-act="mx-vel" data-step="' +
        si +
        '" aria-label="Step ' + (si + 1) + ' dynamic, ' +
        (label === "f" ? "accent" : label === "p" ? "soft" : "normal") +
        '" title="Step ' +
        (si + 1) +
        ' dynamic (click to cycle m / f / p)">' +
        label +
        "</button></td>"
      );
    })
    .join("");
  const analysis = analyzePatternOnVoicing(frets, capo, activePatternString());
  const previewLine =
    '<div class="gtr-mx-summary">' +
    '<span' +
    (analysis.silentSteps.length > 0 || analysis.bassDoubled ? ' class="gtr-mx-warn"' : "") +
    ">" +
    esc(analysis.summary) +
    "</span>" +
    "</div>";
  const legendLine =
    '<div class="gtr-mx-legend" aria-label="Picking grid legend">' +
    "<span><b>B</b> lowest bass</span><span><b>A</b> alt bass</span><span><b>●</b> pluck</span><span><b>+</b> pinch</span><span><b>·</b> rest</span>" +
    "</div>";
  return (
    '<div class="gtr-matrix" aria-label="Fingerstyle string-by-time editor">' +
    '<div class="gtr-mx-bar"><span>Steps <small class="gtr-mx-group-tag">(by ' + beatGroup + ')</small></span><div class="gtr-len-group">' +
    lenBtns +
    "</div></div>" +
    '<div class="gtr-mx-scroll"><table class="gtr-mx-table"><thead><tr><th>Str</th>' +
    headCells +
    "</tr></thead><tbody>" +
    rowsHtml +
    '<tr class="gtr-mx-vel-row"><th scope="row">Dyn</th>' +
    velCells +
    "</tr></tbody></table></div>" +
    legendLine +
    previewLine +
    "</div>"
  );
}

function grips(draft: string, key: string, ctx: GuitarPanelContext): string {
  lastDraft = draft;
  lastKey = key;
  lastContext = ctx;
  const sound = ctx.trackInstrument ?? "";
  const identity = JSON.stringify([ctx.clip?.id,sound]);
  if (identity !== lastSound) {
    instrument = isGuitarVoice(sound) ? sound : "guitar";
    lastSound = identity;
  }
  const info = currentFretsFor(draft);
  if (!info) {
    return "<p>Enter a chord sequence to see and edit guitar voicings.</p>";
  }
  const { symbols, symbol, shapes, frets } = info;
  const flats = keyPrefersFlats(key, lastMode);
  const recognized = chordMatches(frets, symbol);
  const sounding = recognized[0];
  const name = sounding ? transposeChord(sounding, -capo) : "Custom";
  patternError = validateCurrentPattern();
  const isCustomVoicing = customFrets !== null;
  const maxBase = maxBaseFret();
  baseFret = Math.min(baseFret, maxBase);
  const visEnd = Math.min(maxRelFret(), baseFret + 4);
  const hasClip = !!ctx.clip && !!symbol;
  const isGuitarTrack = ctx.trackInstrument === instrument;
  const applyLabel = !symbol
    ? "Add " + (sounding || "chord")
    : sounding && sounding !== symbol
      ? "Apply " + sounding
      : "Apply to chord";

  const pitchCount = new Set(soundingPitches(frets, capo).map((p) => p % 12)).size;
  const chipsHtml = recognized.length
    ? recognized
        .map((sym) => {
          const active = sounding === sym;
          return (
            '<button type="button" class="gtr-chip" data-gtr-act="adopt" data-symbol="' +
            esc(sym) +
            '" aria-pressed="' +
            active +
            '">' +
            esc(sym) +
            "</button>"
          );
        })
        .join("")
    : frets.every((f) => f < 0)
      ? '<span class="gtr-badge">Select notes on the fretboard</span>'
      : pitchCount < 3
        ? '<span class="gtr-badge">' + (pitchCount === 1 ? 'Single pitch class' : 'Dyad (2 pitch classes)') + '</span>'
        : '<span class="gtr-badge">Custom voicing (unrecognized cluster)</span>';

  const presetChoices: [string, string][] = [
    ...presetEntries.map(([label]) => [label, label] as [string, string]),
    ["custom", "Custom pattern"],
  ];

  const disableActions = !!patternError;

  const bassInfo = lowestSoundingString(frets);
  const allMuted = frets.every((f) => f < 0);
  const lowestNoteLabel = bassInfo ? noteName(bassInfo.pitch, flats) : "Silent";
  const isSlashChord = Boolean(sounding && sounding.includes("/"));
  const slotLabel = symbol ? "Slot " + (selected + 1) + " · " + symbol : "New chord";
  const shapeSummaryHtml =
    capo > 0
      ? '<span class="gtr-capo-badge">' +
        esc(
          name +
            " shape · capo " +
            capo +
            (sounding ? " → sounds " + sounding : ""),
        ) +
        "</span>"
      : '<span class="gtr-voicing-meta">' +
        esc(
          allMuted
            ? "All strings muted · Silent"
            : sounding
              ? "Shape " + name + " · No capo"
              : "Custom voicing",
        ) +
        "</span>";
  const bassPillHtml =
    '<span class="gtr-bass-pill' +
    (allMuted ? " is-silent" : isSlashChord ? " is-slash" : "") +
    '">' +
    esc(allMuted ? "Silent" : (isSlashChord ? "Slash bass " : "Lowest ") + lowestNoteLabel) +
    "</span>";
  const rootOverrideHtml = (() => {
    const pcs = [...new Set(soundingPitches(frets, capo).map((p) => p % 12))].sort((a, b) => a - b);
    if (pcs.length < 3) return "";
    const names = pcs.map((pc) => noteName(60 + pc, flats).replace(/\d+$/, ""));
    return (
      '<label class="gtr-root-pick">Root <select id="guitar-root-override" aria-label="Choose chord root"><option value=""' +
      (!rootOverride ? " selected" : "") +
      ">Auto</option>" +
      names
        .map((rn) => '<option value="' + esc(rn) + '"' + (rootOverride === rn ? " selected" : "") + ">" + esc(rn) + "</option>")
        .join("") +
      "</select></label>"
    );
  })();

  const quickPresets: [string, string][] = [
    ["strum", "Strum"],
    ["Travis picking", "Travis"],
    ["Forward roll", "Forward"],
    ["Pinch", "Pinch"],
    ["Six-step arpeggio", "6-step"],
  ];

  return (
    '<div class="gtr-summary-bar" role="region" aria-label="Current chord and voicing summary">' +
    '<div class="gtr-summary-top">' +
    '<span class="gtr-slot-pill">' + esc(slotLabel) + "</span>" +
    shapeSummaryHtml +
    bassPillHtml +
    '<div class="gtr-mobile-switch" role="group" aria-label="Guitar panel section">' +
    '<button type="button" data-gtr-act="mob-tab" data-tab="voicing" aria-pressed="' + (mobileTab === "voicing") + '">Voicing</button>' +
    '<button type="button" data-gtr-act="mob-tab" data-tab="picking" aria-pressed="' + (mobileTab === "picking") + '">Picking</button>' +
    "</div>" +
    "</div>" +
    '<div class="gtr-recog" id="gtr-recog" role="group" aria-label="Recognized chords">' +
    '<span class="gtr-recog-label">Sounds:</span>' +
    chipsHtml +
    rootOverrideHtml +
    "</div>" +
    "</div>" +
    '<div class="gtr-workbench' + (mobileTab === "picking" ? " is-mob-picking" : mobileTab === "voicing" ? " is-mob-voicing" : "") + '" id="gtr-workbench">' +
    '<div class="gtr-top">' +
    '<div class="gtr-controls">' +
    '<label>Chord <select id="guitar-symbol"' +
    (symbol
      ? ">"
      : " disabled><option>" + esc(sounding ?? "New") + "</option>") +
    options(
      symbols.map((s, i) => [String(i), i + 1 + " · " + s]),
      String(selected),
    ) +
    "</select></label>" +
    '<label>Capo <select id="guitar-capo">' +
    options(
      Array.from({ length: LIMITS.maxCapo + 1 }, (_, i) => [
        String(i),
        i === 0 ? "Off" : String(i),
      ]),
      String(capo),
    ) +
    "</select></label>" +
    (shapes.length > 0
      ? '<label>Voicing <select id="guitar-variation">' +
        options(
          [
            ...shapes.map(
              (_, i) => [String(i), "Shape " + (i + 1)] as [string, string],
            ),
            ...(isCustomVoicing
              ? [["custom", "Custom"] as [string, string]]
              : []),
          ],
          isCustomVoicing ? "custom" : String(variation),
        ) +
        "</select></label>"
      : "") +
    "</div>" +
    '<div class="gtr-window-bar">' +
    '<div class="gtr-win-group" role="group" aria-label="Fret window">' +
    '<button type="button" class="gtr-win-btn" data-gtr-act="win" data-delta="-1" data-fb-key="win-prev" aria-label="Shift fret window down"' +
    (baseFret <= 1 ? " disabled" : "") +
    ">‹</button>" +
    '<span class="gtr-win-label">Frets ' +
    baseFret +
    "–" +
    visEnd +
    "</span>" +
    '<button type="button" class="gtr-win-btn" data-gtr-act="win" data-delta="1" data-fb-key="win-next" aria-label="Shift fret window up"' +
    (baseFret >= maxBase ? " disabled" : "") +
    ">›</button>" +
    "</div>" +
    '<div class="gtr-board-tools" role="group" aria-label="Fretboard tools">' +
    '<button type="button" class="gtr-quick-btn" data-gtr-act="mute-all" title="Mute all six strings">Mute all</button>' +
    '<button type="button" class="gtr-quick-btn" data-gtr-act="open-all" title="Set all six strings open">Open all</button>' +
    '<button type="button" class="gtr-quick-btn" data-gtr-act="flip-board" aria-pressed="' + reverseOrientation + '" title="Flip board between Low→High and Player POV">' + (reverseOrientation ? "e → E" : "E → e") + '</button>' +
    '<button type="button" class="gtr-reset-btn" data-gtr-act="reset"' +
    (isCustomVoicing ? "" : " disabled") +
    ">Reset</button>" +
    "</div>" +
    "</div>" +
    renderFretboard(frets, name, flats) +
    renderCompareStrip(frets, flats) +
    '<small class="gtr-hint">Tap a fret again to mute · Nut toggles open (○) / mute (×) · Arrows move, Space toggles.' +
    (capo ? " · Frets relative to capo " + capo : "") +
    "</small>" +
    "</div>" +
    '<div class="gtr-picking">' +
    '<div class="gtr-picking-head">' +
    '<label>Sound <select id="gtr-sound">' +
    options(INSTRUMENT_CATALOG.filter(i=>i.category==="Guitars").map(i=>[i.id,i.label]),instrument) +
    '</select></label>' +
    '<label>Style <select id="gtr-pattern-preset">' +
    options([["strum", "Strum"]], patternPreset) +
    '<optgroup label="Fingerstyle">' +
    options(presetChoices, patternPreset) +
    "</optgroup></select></label>" +
    '<label>Step <select id="gtr-step-ticks"' +
    (patternPreset === "strum" ? " disabled" : "") +
    ">" +
    options(
      STEP_OPTIONS.map(([ticks, label]) => [String(ticks), label]),
      String(stepTicks),
    ) +
    "</select></label>" +
    "</div>" +
    '<div class="gtr-quick-presets" role="group" aria-label="Quick picking patterns">' +
    quickPresets
      .map(
        ([val, lbl]) =>
          '<button type="button" class="gtr-qp-btn' +
          (patternPreset === val ? " on" : "") +
          '" data-gtr-act="quick-preset" data-preset="' +
          esc(val) +
          '" aria-pressed="' +
          (patternPreset === val) +
          '">' +
          esc(lbl) +
          "</button>",
      )
      .join("") +
    "</div>" +
    (patternPreset !== "strum"
      ? renderPickingMatrix(frets) + '<label class="gtr-pattern-field">Pattern <input id="gtr-pattern-input" type="text" spellcheck="false" autocomplete="off" maxlength="' +
        LIMITS.maxPatternLength +
        '" value="' +
        esc(patternText) +
        '" placeholder="B+2 3 A 1 B 2 A 3" aria-invalid="' +
        Boolean(patternError) +
        '" aria-describedby="gtr-pattern-help gtr-pattern-error" /></label>' +
        '<div class="gtr-pads" role="group" aria-label="Append a picking step">' +
        STRING_NAMES.map(
          (s, i) =>
            '<button type="button" data-gtr-act="step" data-token="' +
            (6 - i) +
            '" aria-label="Append ' +
            (6 - i) + s + ", " + STRING_ARIA[i] +
            '">' +
            (6 - i) +
            "<small>" +
            s +
            "</small></button>",
        ).join("") +
        '</div><div class="gtr-tools">' +
        '<button type="button" data-gtr-act="step" data-token="B">Bass</button>' +
        '<button type="button" data-gtr-act="step" data-token="A">Alt bass</button>' +
        '<button type="button" data-gtr-act="step" data-token="-">Rest</button>' +
        '<button type="button" data-gtr-act="back">Delete last</button>' +
        '<button type="button" data-gtr-act="clear">Clear</button></div>' +
        '<small class="gtr-hint" id="gtr-pattern-help">6 is low E, 1 is high e. B = lowest sounding bass, A = alternate bass. Use + for pinch (3+2) or - for rest.</small>' +
        '<p class="gtr-error" id="gtr-pattern-error" role="alert"' +
        (patternError ? "" : " hidden") +
        ">" +
        esc(patternError ?? "") +
        "</p>"
      : '<p class="gtr-hint">Strums all sounding strings low to high and rings to the chord boundary.</p>') +
    '<div class="gtr-actions">' +
    '<div class="gtr-action-group" role="group" aria-label="Preview voicing">' +
    '<span class="gtr-action-label">Preview</span>' +
    '<button type="button" data-act="gtr-audition"' +
    (disableActions ? " disabled" : "") +
    ">Audition</button>" +
    "</div>" +
    '<div class="gtr-action-group gtr-action-edit" role="group" aria-label="Edit current chord or clip">' +
    '<span class="gtr-action-label">Edit chord</span>' +
    '<button type="button" class="primary" data-act="gtr-apply-chord"' +
    (disableActions || (!symbol && !sounding) ? " disabled" : "") +
    ">" +
    esc(applyLabel) +
    "</button>" +
    '<button type="button" data-act="gtr-apply-clip"' +
    (disableActions || !hasClip ? " disabled" : "") +
    ">Pattern → clip</button>" +
    '<button type="button" data-act="gtr-apply-section"' +
    (disableActions || !hasClip ? " disabled" : "") +
    ' title="Apply picking pattern to all chords in this section">Pattern → section</button>' +
    "</div>" +
    '<div class="gtr-action-group" role="group" aria-label="Create new track">' +
    '<span class="gtr-action-label">New part</span>' +
    '<button type="button" data-act="gtr-add-track"' +
    (disableActions || !hasClip ? " disabled" : "") +
    ">Add guitar track</button>" +
    "</div>" +
    "</div>" +
    (!isGuitarTrack && hasClip
      ? '<small class="gtr-hint">Applying saves the voicing and pattern and switches this track to the selected guitar sound.</small>'
      : "") +
    renderLibrary() +
    "</div>" +
    "</div>"
  );
}

function colors(key: string, mode: Mode) {
  const insert = (token: string, label: string) =>
    '<button type="button" data-act="append-chord" data-symbol="' +
    esc(token) +
    '" title="Append ' +
    esc(token) +
    ' to the draft">' +
    esc(label) +
    "</button>";
  try {
    const { borrowed, pairs } = harmonyColors(key, mode);
    return (
      '<div class="gtr-harmony"><div><h2>Modal interchange</h2><p>Borrow from the parallel ' +
      (mode === "major" ? "minor" : "major") +
      '. Keep your sung note still as the chord changes.</p><div class="inline">' +
      borrowed.map((s) => insert(s, s)).join("") +
      '</div></div><div><h2>Secondary dominants</h2><p>Add a pair. Sing the third of the seventh chord, then rise a half step to the next root.</p><div class="inline">' +
      pairs.map(([d, t]) => insert(d + " " + t, d + " · " + t)).join("") +
      "</div></div></div>"
    );
  } catch {
    return "<p>Choose a simpler key spelling to see borrowed chords.</p>";
  }
}

export function guitarPanel(
  draft: string,
  key: string,
  mode: Mode,
  ctx: GuitarPanelContext = {},
): string {
  lastMode = mode;
  return (
    '<section class="guitar-panel" aria-label="Guitar workbench"><div id="gtr-live" class="sr-only" aria-live="polite" aria-atomic="true"></div><div id="guitar-grips">' +
    grips(draft, key, ctx) +
    "</div>" +
    colors(key, mode) +
    "</section>"
  );
}

function announceGtr(msg: string) {
  const live = document.getElementById("gtr-live");
  if (live) live.textContent = msg;
}

function rerenderGrips(
  focusSelectors?: string | string[],
  announcement?: string,
) {
  const draftEl = document.querySelector<HTMLTextAreaElement>("#chord-draft");
  const panel = document.getElementById("guitar-grips");
  if (!panel) return;
  const left = panel.querySelector(".gtr-mx-scroll")?.scrollLeft ?? 0;
  panel.innerHTML = grips(draftEl?.value ?? lastDraft, lastKey, lastContext);
  const matrix = panel.querySelector(".gtr-mx-scroll");
  if (matrix) matrix.scrollLeft = left;
  const recognized = panel.querySelector('#gtr-recog [aria-pressed="true"]');
  announceGtr(announcement ?? recognized?.textContent ?? "Custom voicing");
  const list = Array.isArray(focusSelectors)
    ? focusSelectors
    : focusSelectors
      ? [focusSelectors]
      : [];
  for (const sel of list) {
    if (!sel) continue;
    const el = panel.querySelector<HTMLElement>(sel);
    if (el && !el.hasAttribute("disabled")) {
      el.focus({ preventScroll: true });
      break;
    }
  }
}

function patchPatternValidation() {
  patternError = validateCurrentPattern();
  const input = document.getElementById("gtr-pattern-input");
  const errEl = document.getElementById("gtr-pattern-error");
  const presetEl = document.getElementById(
    "gtr-pattern-preset",
  ) as HTMLSelectElement | null;
  if (input) input.setAttribute("aria-invalid", String(Boolean(patternError)));
  if (errEl) {
    errEl.textContent = patternError ?? "";
    errEl.toggleAttribute("hidden", !patternError);
  }
  if (presetEl) {
    const matched = matchPreset(patternText);
    patternPreset = matched === "strum" ? "custom" : matched;
    presetEl.value = patternPreset;
  }
  // Repaint only the grid so typing and step buttons keep their focus and caret.
  document.querySelectorAll<HTMLButtonElement>("#guitar-grips [data-gtr-act=quick-preset]").forEach(btn => {
    const active = btn.dataset.preset === patternPreset;
    btn.classList.toggle("on", active);
    btn.setAttribute("aria-pressed", String(active));
  });
  const matrix = document.querySelector("#guitar-grips .gtr-matrix");
  const info = currentFretsFor(lastDraft);
  if (matrix && info) {
    if (!patternText.trim()) stepSpecs = [];
    const left = matrix.querySelector(".gtr-mx-scroll")?.scrollLeft ?? 0;
    matrix.outerHTML = renderPickingMatrix(info.frets);
    const scroller = document.querySelector("#guitar-grips .gtr-mx-scroll");
    if (scroller) scroller.scrollLeft = left;
  }
  const hasClip = !!lastContext.clip && !!lastDraft.trim();
  const needsSymbol =
    !lastDraft.trim() && !guitarWorkbenchState().adoptedSymbol;
  document
    .querySelectorAll<HTMLButtonElement>('#guitar-grips [data-act^="gtr-"]')
    .forEach((btn) => {
      if (btn.dataset.act === "gtr-hear-saved") return;
      const needsClip =
        btn.dataset.act === "gtr-apply-clip" ||
        btn.dataset.act === "gtr-apply-section" ||
        btn.dataset.act === "gtr-add-track";
      btn.disabled =
        Boolean(patternError) ||
        (needsClip && !hasClip) ||
        (btn.dataset.act === "gtr-apply-chord" && needsSymbol);
    });
}

if (typeof document !== "undefined") {
  document.addEventListener("keydown", e => {
    if (e.key === "Enter" && !e.isComposing && e.target instanceof HTMLInputElement && e.target.id === "gtr-library-name") {
      e.preventDefault();
      libraryAction("save-idea");
    }
  });
  // One tab stop for the whole neck. Arrow keys move between positions.
  document.addEventListener("focusin", (e) => {
    const target = e.target;
    if (!(target instanceof HTMLButtonElement) || !target.closest("#gtr-board"))
      return;
    const previous = document.querySelector<HTMLButtonElement>(
      "#gtr-board button:not([tabindex='-1'])",
    );
    if (previous) previous.tabIndex = -1;
    target.tabIndex = 0;
  });
  document.addEventListener("input", (e) => {
    if (e.target instanceof HTMLInputElement && e.target.id === "gtr-library-name") {
      ideaLabel = e.target.value;
      return;
    }
    if (
      e.target instanceof HTMLTextAreaElement &&
      e.target.id === "chord-draft"
    ) {
      customFrets = null;
      adoptedSymbol = null;
      rootOverride = null;
      const panel = document.getElementById("guitar-grips");
      if (panel) panel.innerHTML = grips(e.target.value, lastKey, lastContext);
      return;
    }
    if (
      e.target instanceof HTMLInputElement &&
      e.target.id === "gtr-pattern-input"
    ) {
      patternText = e.target.value;
      patchPatternValidation();
    }
  });

  document.addEventListener("change", (e) => {
    const x = e.target;
    if (!(x instanceof HTMLSelectElement) || !x.closest("#guitar-grips"))
      return;
    const currentDraft =
      document.querySelector<HTMLTextAreaElement>("#chord-draft")?.value ??
      lastDraft;
    libraryMessage = "";
    if (x.id === "gtr-library-select") {
      try { savedIdea = library.read().find(v => v.name === x.value); }
      catch { savedIdea = undefined; }
    } else if (x.id === "gtr-sound" && isGuitarVoice(x.value)) {
      instrument = x.value;
    } else if (x.id === "guitar-capo") {
      const nextCapo = Number(x.value);
      if (
        !Number.isInteger(nextCapo) ||
        nextCapo < 0 ||
        nextCapo > LIMITS.maxCapo
      )
        return;
      capo = nextCapo;
      variation = 0;
      customFrets = customFrets
        ? customFrets.map((f) => (f >= 0 && f + capo > LIMITS.maxFret ? -1 : f))
        : null;
      adoptedSymbol = null;
      const info = currentFretsFor(currentDraft);
      if (info) fitWindow(info.frets);
    } else if (x.id === "guitar-symbol") {
      selectGuitarChordIndex(Number(x.value), currentDraft, lastContext.clip);
    } else if (x.id === "guitar-variation") {
      if (x.value !== "custom") {
        variation = Number(x.value);
        customFrets = null;
        adoptedSymbol = null;
        const info = currentFretsFor(currentDraft);
        if (info) fitWindow(info.frets);
      }
    } else if (x.id === "gtr-pattern-preset") {
      patternPreset = x.value;
      if (
        patternPreset !== "strum" &&
        patternPreset !== "custom" &&
        Object.hasOwn(presets, patternPreset)
      ) {
        patternText = presets[patternPreset];
        stepSpecs = parsePatternSteps(patternText);
      }
      patternError = validateCurrentPattern();
    } else if (x.id === "gtr-step-ticks") {
      stepTicks = Number(x.value);
    } else if (x.id === "guitar-root-override") {
      rootOverride = x.value || null;
      adoptedSymbol = null;
    } else if (x.id === "gtr-sung-note") {
      sungNoteMidi = x.value ? Number(x.value) : null;
    }
    rerenderGrips("#" + x.id);
  });

  document.addEventListener("click", (e) => {
    const btn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>(
      "[data-gtr-act]",
    );
    if (!btn || !btn.closest("#guitar-grips")) return;
    const act = btn.dataset.gtrAct;
    if (act && ["save-idea", "load-idea", "load-pattern", "delete-idea"].includes(act)) {
      libraryAction(act);
      return;
    }
    libraryMessage = "";
    const draftEl = document.querySelector<HTMLTextAreaElement>("#chord-draft");
    const info = currentFretsFor(draftEl?.value ?? lastDraft);
    const fbKey = btn.dataset.fbKey;

    if (act === "fret" && info) {
      const str = Number(btn.dataset.str);
      const fret = Number(btn.dataset.fret);
      if (
        !Number.isInteger(str) ||
        str < 0 ||
        str > 5 ||
        !Number.isInteger(fret) ||
        fret < 1 ||
        fret > maxRelFret()
      )
        return;
      const next = [...info.frets];
      next[str] = next[str] === fret ? -1 : fret;
      customFrets = next;
      adoptedSymbol = null;
      if (next[str] >= 0) {
        document.dispatchEvent(new CustomEvent("gtr-pluck-string", { detail: { pitch: tuning[str] + capo + next[str], instrument } }));
      }
      rerenderGrips(fbKey ? '[data-fb-key="' + fbKey + '"]' : undefined);
    } else if (act === "nut" && info) {
      const str = Number(btn.dataset.str);
      if (!Number.isInteger(str) || str < 0 || str > 5) return;
      const next = [...info.frets];
      next[str] = next[str] === 0 ? -1 : 0;
      customFrets = next;
      adoptedSymbol = null;
      if (next[str] === 0) {
        document.dispatchEvent(new CustomEvent("gtr-pluck-string", { detail: { pitch: tuning[str] + capo, instrument } }));
      }
      rerenderGrips(fbKey ? '[data-fb-key="' + fbKey + '"]' : undefined);
    } else if (act === "step" || act === "back" || act === "clear") {
      const input =
        document.querySelector<HTMLInputElement>("#gtr-pattern-input");
      if (!input) return;
      const steps = patternText.trim().split(/\s+/).filter(Boolean);
      if (act === "back") steps.pop();
      else if (act === "clear") steps.length = 0;
      else if (btn.dataset.token) steps.push(btn.dataset.token);
      const next = steps.join(" ");
      if (next.length > LIMITS.maxPatternLength || steps.length > 64) {
        announceGtr("Pattern full. Delete a step before adding more.");
        return;
      }
      patternText = input.value = next;
      input.scrollLeft = input.scrollWidth;
      patchPatternValidation();
      announceGtr(steps.length ? "String order " + next : "Pattern cleared");
    } else if (act === "jump") {
      const fret = Number(btn.dataset.fret);
      const str = Number(btn.dataset.str);
      if (
        Number.isInteger(fret) &&
        fret >= 1 &&
        fret <= maxRelFret() &&
        Number.isInteger(str) &&
        str >= 0 &&
        str <= 5
      ) {
        baseFret = Math.max(1, Math.min(maxBaseFret(), fret));
        const visEnd = Math.min(maxRelFret(), baseFret + 4);
        rerenderGrips(
          [
            '[data-fb-key="s' + str + "-f" + fret + '"]',
            '[data-fb-key="s' + str + '-f0"]',
          ],
          "Frets " + baseFret + " to " + visEnd,
        );
      }
    } else if (act === "win") {
      const delta = Number(btn.dataset.delta);
      if (!Number.isInteger(delta)) return;
      baseFret = Math.max(1, Math.min(maxBaseFret(), baseFret + delta));
      const visEnd = Math.min(maxRelFret(), baseFret + 4);
      rerenderGrips(
        [
          fbKey ? '[data-fb-key="' + fbKey + '"]' : "",
          delta < 0 ? '[data-fb-key="win-next"]' : '[data-fb-key="win-prev"]',
          '#gtr-board [data-fb-key="s0-f0"]',
        ],
        "Frets " + baseFret + " to " + visEnd,
      );
    } else if (act === "mute-all") {
      rootOverride = null;
      customFrets = [-1, -1, -1, -1, -1, -1];
      adoptedSymbol = null;
      rerenderGrips('[data-gtr-act="mute-all"]', "All strings muted");
    } else if (act === "open-all") {
      customFrets = [0, 0, 0, 0, 0, 0];
      adoptedSymbol = null;
      baseFret = 1;
      rerenderGrips('[data-gtr-act="open-all"]', "All strings open");
    } else if (act === "reset") {
      customFrets = null;
      adoptedSymbol = null;
      rootOverride = null;
      if (info && info.shapes[variation]) fitWindow(info.shapes[variation]);
      rerenderGrips(
        ["#guitar-variation", "#guitar-symbol", "#guitar-capo"],
        "Reset to suggested shape",
      );
    } else if (act === "adopt") {
      const sym = btn.dataset.symbol ?? null;
      rootOverride = null;
      adoptedSymbol = adoptedSymbol === sym ? null : sym;
      rerenderGrips([
        '[data-gtr-act="adopt"][data-symbol="' + CSS.escape(sym ?? "") + '"]',
        '#gtr-recog [data-gtr-act="adopt"]',
        '[data-act="gtr-apply-chord"]',
      ]);
    } else if (act === "flip-board") {
      reverseOrientation = !reverseOrientation;
      rerenderGrips('[data-gtr-act="flip-board"]', reverseOrientation ? "Player POV: high e to low E" : "Standard view: low E to high e");
    } else if (act === "mob-tab") {
      const tab = btn.dataset.tab === "picking" ? "picking" : "voicing";
      mobileTab = mobileTab === tab ? "both" : tab;
      rerenderGrips('[data-gtr-act="mob-tab"][data-tab="' + tab + '"]');
    } else if (act === "quick-preset") {
      const preset = btn.dataset.preset ?? "strum";
      patternPreset = preset;
      if (preset !== "strum" && presets[preset]) {
        patternText = presets[preset];
        stepSpecs = parsePatternSteps(patternText);
      }
      patternError = validateCurrentPattern();
      rerenderGrips('[data-gtr-act="quick-preset"][data-preset="' + CSS.escape(preset) + '"]', "Picking style: " + preset);
    } else if ((act === "lock-a" || act === "lock-b") && info) {
      const rec = chordMatches(info.frets, info.symbol)[0] ?? "Custom";
      const slot: LockedShapeSlot = { frets: [...info.frets], capo, label: rec };
      if (act === "lock-a") lockedShapeA = slot;
      else lockedShapeB = slot;
      rerenderGrips('[data-gtr-act="' + act + '"]', "Locked " + rec + " to " + (act === "lock-a" ? "A" : "B"));
    } else if (act === "pat-len") {
      const targetLen = Number(btn.dataset.len);
      if (Number.isInteger(targetLen) && targetLen >= 1 && targetLen <= 64) {
        syncStepSpecsFromPatternText();
        const cur = [...stepSpecs];
        while (cur.length < targetLen) cur.push({ tokens: [] });
        stepSpecs = cur.slice(0, targetLen);
        patternPreset = "custom";
        patternText = formatPattern(stepSpecs);
        patternError = validateCurrentPattern();
        rerenderGrips('[data-gtr-act="pat-len"][data-len="' + targetLen + '"]');
      }
    } else if (act === "mx-toggle") {
      const si = Number(btn.dataset.step);
      const tok = btn.dataset.mxToken ?? "";
      syncStepSpecsFromPatternText();
      if (Number.isInteger(si) && si >= 0 && si < stepSpecs.length && /^[1-6BA]$/.test(tok)) {
        const cur = stepSpecs[si];
        const has = cur.tokens.includes(tok);
        if (!has && cur.tokens.length >= 6) {
          announceGtr("A pinch can contain up to six strings. Remove a string first.");
          return;
        }
        cur.tokens = has ? cur.tokens.filter((t) => t !== tok) : [...cur.tokens, tok];
        patternPreset = "custom";
        patternText = formatPattern(stepSpecs);
        patternError = validateCurrentPattern();
        rerenderGrips('[data-gtr-act="mx-toggle"][data-step="' + si + '"][data-mx-token="' + tok + '"]');
      }
    } else if (act === "mx-vel") {
      const si = Number(btn.dataset.step);
      syncStepSpecsFromPatternText();
      if (Number.isInteger(si) && si >= 0 && si < stepSpecs.length) {
        const cur = stepSpecs[si];
        if (cur.accent === true) {
          cur.accent = false;
          cur.velocity = 48;
        } else if (cur.velocity !== undefined && cur.velocity < 60) {
          delete cur.accent;
          delete cur.velocity;
        } else {
          cur.accent = true;
          delete cur.velocity;
        }
        rerenderGrips('[data-gtr-act="mx-vel"][data-step="' + si + '"]');
      }
    }
  });

  document.addEventListener("keydown", (e) => {
    const target = e.target as HTMLElement | null;
    if (!target || !target.closest("#gtr-board")) return;
    const str = Number(target.dataset.str);
    if (Number.isNaN(str)) return;
    const isNut =
      target.dataset.gtrAct === "nut" || target.dataset.gtrAct === "jump";
    const fret = isNut ? 0 : Number(target.dataset.fret);
    let nextStr = str;
    let nextFret = fret;
    if (e.key === "Escape") {
      e.preventDefault();
      document
        .querySelector<HTMLElement>(
          '#gtr-recog [data-gtr-act="adopt"], [data-act="gtr-audition"]',
        )
        ?.focus({ preventScroll: true });
      return;
    }
    if (e.key === "ArrowLeft") nextStr = reverseOrientation ? Math.min(5, str + 1) : Math.max(0, str - 1);
    else if (e.key === "ArrowRight") nextStr = reverseOrientation ? Math.max(0, str - 1) : Math.min(5, str + 1);
    else if (e.key === "Home") nextStr = reverseOrientation ? 5 : 0;
    else if (e.key === "End") nextStr = reverseOrientation ? 0 : 5;
    else if (e.key === "ArrowUp")
      nextFret = isNut ? 0 : fret === baseFret ? 0 : fret - 1;
    else if (e.key === "ArrowDown")
      nextFret = isNut
        ? baseFret
        : Math.min(Math.min(maxRelFret(), baseFret + 4), fret + 1);
    else return;
    e.preventDefault();
    const sel = '[data-fb-key="s' + nextStr + "-f" + nextFret + '"]';
    document
      .querySelector<HTMLElement>("#gtr-board " + sel)
      ?.focus({ preventScroll: true });
  });
}
