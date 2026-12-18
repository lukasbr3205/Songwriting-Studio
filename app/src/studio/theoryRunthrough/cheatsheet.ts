// Songwriter's Master Theory Wall Chart — 1-page interactive, live-transposing reference.
// Every chord button auditions on click (`tr-chord`) and every progression strip has
// ▶ Play (`tr-play-raw`) and + Load (`tr-load`) into Studio.
import { keyPrefersFlats, pitchClass, transpose, transposeChord } from "../../theory/chords.ts";
import type { ScaleDegreeColor, TransposerKey } from "./index.ts";

interface ChordPillSpec {
  readonly roman: string;
  readonly symbol: string; // In C major / C parallel reference; must parse with parseChord()
  readonly degree: ScaleDegreeColor;
  readonly accidentalBias?: "flat" | "sharp";
}

interface CadenceSpec {
  readonly name: string;
  readonly tag: string;
  readonly feel: string;
  readonly chords: readonly ChordPillSpec[];
}

interface SecondaryMatrixRow {
  readonly kind: "Secondary Dominant" | "Passing Diminished";
  readonly roman: string;
  readonly chord: ChordPillSpec;
  readonly target: ChordPillSpec;
  readonly leadingToneFrom: string; // Note in C
  readonly leadingToneTo: string; // Target note in C
  readonly leadingToneNote: string;
  readonly resolution: readonly ChordPillSpec[];
}

interface BorrowedChordSpec {
  readonly roman: string;
  readonly chord: ChordPillSpec;
  readonly sourceMode: string;
  readonly emotion: string;
  readonly contextTitle: string;
  readonly context: readonly ChordPillSpec[];
}

interface ModeLadderRow {
  readonly name: string;
  readonly brightness: string;
  readonly formula: string;
  readonly colorTone: string;
  readonly vampRoman: string;
  readonly vamp: readonly ChordPillSpec[];
}

interface AdvancedShortcutSpec {
  readonly title: string;
  readonly formula: string;
  readonly summary: string;
  readonly progressionTitle: string;
  readonly chords: readonly ChordPillSpec[];
}

interface GenreLauncherSpec {
  readonly name: string;
  readonly genre: string;
  readonly romans: string;
  readonly chords: readonly ChordPillSpec[];
}

interface TransposeCtx {
  readonly activeKey: string;
  readonly semitones: number;
  readonly flats: boolean;
}

function esc(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function makeTransposeCtx(transposeKey: TransposerKey): TransposeCtx {
  const activeKey = transposeKey === "Original" ? "C" : transposeKey;
  const semitones = (pitchClass(activeKey) - pitchClass("C") + 12) % 12;
  const flats = keyPrefersFlats(activeKey, "major");
  return { activeKey, semitones, flats };
}

function txChord(symbol: string, ctx: TransposeCtx, bias?: "flat" | "sharp"): string {
  if (ctx.semitones === 0) return symbol;
  const useFlats = bias === "flat" ? true : bias === "sharp" ? false : ctx.flats;
  return transposeChord(symbol, ctx.semitones, useFlats);
}

function txNote(note: string, ctx: TransposeCtx, bias?: "flat" | "sharp"): string {
  if (ctx.semitones === 0) return note;
  const useFlats = bias === "flat" ? true : bias === "sharp" ? false : ctx.flats;
  return transpose(note, ctx.semitones, useFlats);
}

function renderChordBtn(
  spec: ChordPillSpec,
  ctx: TransposeCtx,
  compact = false,
): string {
  const sym = txChord(spec.symbol, ctx, spec.accidentalBias);
  return (
    `<button type="button" class="tr-cs-chord-btn${compact ? " is-compact" : ""} tr-deg-${esc(spec.degree)}" ` +
    `data-act="tr-chord" data-symbol="${esc(sym)}" ` +
    `title="Audition ${esc(sym)} (${esc(spec.roman)})">` +
    `<span class="tr-cs-roman">${esc(spec.roman)}</span>` +
    `<strong class="tr-cs-sym">${esc(sym)}</strong>` +
    `</button>`
  );
}

function renderActionPair(
  chords: readonly ChordPillSpec[],
  title: string,
  ctx: TransposeCtx,
): string {
  const raw = chords.map((c) => txChord(c.symbol, ctx, c.accidentalBias)).join(" ");
  const fullTitle = `${title} (${ctx.activeKey})`;
  return (
    `<div class="tr-cs-actions">` +
    `<button type="button" class="tr-btn tr-btn-play tr-cs-btn" data-act="tr-play-raw" ` +
    `data-chords="${esc(raw)}" data-title="${esc(fullTitle)}" title="Play ${esc(raw)}">▶ Play</button>` +
    `<button type="button" class="tr-btn tr-btn-load tr-cs-btn" data-act="tr-load" ` +
    `data-chords="${esc(raw)}" data-title="${esc(fullTitle)}" title="Load ${esc(raw)} into Studio">+ Load</button>` +
    `</div>`
  );
}

// ---------------------------------------------------------------------------
// Panel 1: Functional Gravity & Cadence Map
// ---------------------------------------------------------------------------
const FUNCTION_FAMILIES: readonly {
  readonly name: string;
  readonly role: string;
  readonly cssClass: string;
  readonly chords: readonly ChordPillSpec[];
}[] = [
  {
    name: "Tonic",
    role: "Home · Rest · Stability",
    cssClass: "is-tonic",
    chords: [
      { roman: "I", symbol: "C", degree: "1" },
      { roman: "Imaj7", symbol: "Cmaj7", degree: "1" },
      { roman: "vi", symbol: "Am", degree: "6" },
      { roman: "vi7", symbol: "Am7", degree: "6" },
      { roman: "iii", symbol: "Em", degree: "3" },
    ],
  },
  {
    name: "Predominant",
    role: "Departure · Lift · Prep",
    cssClass: "is-predom",
    chords: [
      { roman: "IV", symbol: "F", degree: "4" },
      { roman: "IVmaj7", symbol: "Fmaj7", degree: "4" },
      { roman: "ii", symbol: "Dm", degree: "2" },
      { roman: "ii7", symbol: "Dm7", degree: "2" },
    ],
  },
  {
    name: "Dominant",
    role: "Tension · Tritone Pull",
    cssClass: "is-dom",
    chords: [
      { roman: "V", symbol: "G", degree: "5" },
      { roman: "V7", symbol: "G7", degree: "5" },
      { roman: "vii°", symbol: "Bdim", degree: "7" },
      { roman: "viiø7", symbol: "Bm7b5", degree: "7" },
    ],
  },
];

const CADENCES: readonly CadenceSpec[] = [
  {
    name: "PAC (Authentic)",
    tag: "Final",
    feel: "Decisive full stop",
    chords: [
      { roman: "IV", symbol: "F", degree: "4" },
      { roman: "V7", symbol: "G7", degree: "5" },
      { roman: "I", symbol: "C", degree: "1" },
    ],
  },
  {
    name: "Half Cadence",
    tag: "Open",
    feel: "Cliffhanger pause on V",
    chords: [
      { roman: "I", symbol: "C", degree: "1" },
      { roman: "ii", symbol: "Dm", degree: "2" },
      { roman: "V", symbol: "G", degree: "5" },
    ],
  },
  {
    name: "Deceptive",
    tag: "Twist",
    feel: "Bittersweet surprise to vi",
    chords: [
      { roman: "IV", symbol: "F", degree: "4" },
      { roman: "V7", symbol: "G7", degree: "5" },
      { roman: "vi", symbol: "Am", degree: "6" },
    ],
  },
  {
    name: "Plagal (Amen)",
    tag: "Warm",
    feel: "Hymnal, grounded resolve",
    chords: [
      { roman: "I", symbol: "C", degree: "1" },
      { roman: "IV", symbol: "F", degree: "4" },
      { roman: "I", symbol: "C", degree: "1" },
    ],
  },
  {
    name: "Backdoor",
    tag: "Velvet",
    feel: "Neo-soul / jazz side-door",
    chords: [
      { roman: "iv7", symbol: "Fm7", degree: "chromatic", accidentalBias: "flat" },
      { roman: "bVII7", symbol: "Bb7", degree: "chromatic", accidentalBias: "flat" },
      { roman: "I", symbol: "C", degree: "1" },
    ],
  },
  {
    name: "Mario Cadence",
    tag: "Heroic",
    feel: "Triumphant stepwise fanfare",
    chords: [
      { roman: "bVI", symbol: "Ab", degree: "chromatic", accidentalBias: "flat" },
      { roman: "bVII", symbol: "Bb", degree: "chromatic", accidentalBias: "flat" },
      { roman: "I", symbol: "C", degree: "1" },
    ],
  },
  {
    name: "Andalusian",
    tag: "Dramatic",
    feel: "Flamenco Phrygian descent",
    chords: [
      { roman: "vi", symbol: "Am", degree: "6" },
      { roman: "V", symbol: "G", degree: "5" },
      { roman: "IV", symbol: "F", degree: "4" },
      { roman: "V7/vi", symbol: "E7", degree: "chromatic" },
    ],
  },
];

// ---------------------------------------------------------------------------
// Panel 2: Secondary Dominants & Passing Diminished Matrix
// ---------------------------------------------------------------------------
const SECONDARY_MATRIX: readonly SecondaryMatrixRow[] = [
  {
    kind: "Secondary Dominant",
    roman: "V7/ii",
    chord: { roman: "V7/ii", symbol: "A7", degree: "chromatic" },
    target: { roman: "ii", symbol: "Dm", degree: "2" },
    leadingToneFrom: "C#",
    leadingToneTo: "D",
    leadingToneNote: "Raised 1 pulls into 2",
    resolution: [
      { roman: "V7/ii", symbol: "A7", degree: "chromatic" },
      { roman: "ii", symbol: "Dm", degree: "2" },
    ],
  },
  {
    kind: "Secondary Dominant",
    roman: "V7/iii",
    chord: { roman: "V7/iii", symbol: "B7", degree: "chromatic" },
    target: { roman: "iii", symbol: "Em", degree: "3" },
    leadingToneFrom: "D#",
    leadingToneTo: "E",
    leadingToneNote: "Raised 2 pulls into 3",
    resolution: [
      { roman: "V7/iii", symbol: "B7", degree: "chromatic" },
      { roman: "iii", symbol: "Em", degree: "3" },
    ],
  },
  {
    kind: "Secondary Dominant",
    roman: "V7/IV",
    chord: { roman: "V7/IV", symbol: "C7", degree: "chromatic" },
    target: { roman: "IV", symbol: "F", degree: "4" },
    leadingToneFrom: "Bb",
    leadingToneTo: "A",
    leadingToneNote: "Lowered 7 falls to 3rd of IV",
    resolution: [
      { roman: "V7/IV", symbol: "C7", degree: "chromatic" },
      { roman: "IV", symbol: "F", degree: "4" },
    ],
  },
  {
    kind: "Secondary Dominant",
    roman: "V7/V",
    chord: { roman: "V7/V", symbol: "D7", degree: "chromatic" },
    target: { roman: "V", symbol: "G", degree: "5" },
    leadingToneFrom: "F#",
    leadingToneTo: "G",
    leadingToneNote: "Raised 4 lifts into V",
    resolution: [
      { roman: "V7/V", symbol: "D7", degree: "chromatic" },
      { roman: "V", symbol: "G", degree: "5" },
    ],
  },
  {
    kind: "Secondary Dominant",
    roman: "V7/vi",
    chord: { roman: "V7/vi", symbol: "E7", degree: "chromatic" },
    target: { roman: "vi", symbol: "Am", degree: "6" },
    leadingToneFrom: "G#",
    leadingToneTo: "A",
    leadingToneNote: "Raised 5 pulls into vi",
    resolution: [
      { roman: "V7/vi", symbol: "E7", degree: "chromatic" },
      { roman: "vi", symbol: "Am", degree: "6" },
    ],
  },
  {
    kind: "Passing Diminished",
    roman: "#i°7",
    chord: { roman: "#i°7", symbol: "C#dim7", degree: "chromatic", accidentalBias: "sharp" },
    target: { roman: "ii", symbol: "Dm", degree: "2" },
    leadingToneFrom: "C#",
    leadingToneTo: "D",
    leadingToneNote: "Chromatic walk 1 → #1 → 2",
    resolution: [
      { roman: "I", symbol: "C", degree: "1" },
      { roman: "#i°7", symbol: "C#dim7", degree: "chromatic", accidentalBias: "sharp" },
      { roman: "ii", symbol: "Dm", degree: "2" },
    ],
  },
  {
    kind: "Passing Diminished",
    roman: "#ii°7",
    chord: { roman: "#ii°7", symbol: "D#dim7", degree: "chromatic", accidentalBias: "sharp" },
    target: { roman: "iii", symbol: "Em", degree: "3" },
    leadingToneFrom: "D#",
    leadingToneTo: "E",
    leadingToneNote: "Chromatic walk 2 → #2 → 3",
    resolution: [
      { roman: "ii", symbol: "Dm", degree: "2" },
      { roman: "#ii°7", symbol: "D#dim7", degree: "chromatic", accidentalBias: "sharp" },
      { roman: "iii", symbol: "Em", degree: "3" },
    ],
  },
  {
    kind: "Passing Diminished",
    roman: "#iv°7",
    chord: { roman: "#iv°7", symbol: "F#dim7", degree: "chromatic", accidentalBias: "sharp" },
    target: { roman: "V", symbol: "G", degree: "5" },
    leadingToneFrom: "F#",
    leadingToneTo: "G",
    leadingToneNote: "Gospel walk 4 → #4 → 5",
    resolution: [
      { roman: "IV", symbol: "F", degree: "4" },
      { roman: "#iv°7", symbol: "F#dim7", degree: "chromatic", accidentalBias: "sharp" },
      { roman: "V", symbol: "G", degree: "5" },
    ],
  },
  {
    kind: "Passing Diminished",
    roman: "#v°7",
    chord: { roman: "#v°7", symbol: "G#dim7", degree: "chromatic", accidentalBias: "sharp" },
    target: { roman: "vi", symbol: "Am", degree: "6" },
    leadingToneFrom: "G#",
    leadingToneTo: "A",
    leadingToneNote: "Chromatic walk 5 → #5 → 6",
    resolution: [
      { roman: "V", symbol: "G", degree: "5" },
      { roman: "#v°7", symbol: "G#dim7", degree: "chromatic", accidentalBias: "sharp" },
      { roman: "vi", symbol: "Am", degree: "6" },
    ],
  },
];

// ---------------------------------------------------------------------------
// Panel 3: Modal Mixture / Borrowed Chord Emotion Palette
// ---------------------------------------------------------------------------
const BORROWED_PALETTE: readonly BorrowedChordSpec[] = [
  {
    roman: "iv",
    chord: { roman: "iv", symbol: "Fm", degree: "chromatic", accidentalBias: "flat" },
    sourceMode: "Aeolian (Parallel Minor)",
    emotion: "Nostalgic ache, bittersweet sigh",
    contextTitle: "Minor Plagal Sigh (IV → iv → I)",
    context: [
      { roman: "I", symbol: "C", degree: "1" },
      { roman: "IV", symbol: "F", degree: "4" },
      { roman: "iv", symbol: "Fm", degree: "chromatic", accidentalBias: "flat" },
      { roman: "I", symbol: "C", degree: "1" },
    ],
  },
  {
    roman: "iv7",
    chord: { roman: "iv7", symbol: "Fm7", degree: "chromatic", accidentalBias: "flat" },
    sourceMode: "Aeolian / Dorian",
    emotion: "Misty velvet R&B melancholy",
    contextTitle: "Velvet iv7 Resolution",
    context: [
      { roman: "Imaj7", symbol: "Cmaj7", degree: "1" },
      { roman: "iv7", symbol: "Fm7", degree: "chromatic", accidentalBias: "flat" },
      { roman: "Imaj7", symbol: "Cmaj7", degree: "1" },
    ],
  },
  {
    roman: "bVI",
    chord: { roman: "bVI", symbol: "Ab", degree: "chromatic", accidentalBias: "flat" },
    sourceMode: "Aeolian",
    emotion: "Epic cinematic wonder & swell",
    contextTitle: "Cinematic bVI Lift",
    context: [
      { roman: "I", symbol: "C", degree: "1" },
      { roman: "bVI", symbol: "Ab", degree: "chromatic", accidentalBias: "flat" },
      { roman: "bVII", symbol: "Bb", degree: "chromatic", accidentalBias: "flat" },
      { roman: "I", symbol: "C", degree: "1" },
    ],
  },
  {
    roman: "bVII",
    chord: { roman: "bVII", symbol: "Bb", degree: "chromatic", accidentalBias: "flat" },
    sourceMode: "Mixolydian / Aeolian",
    emotion: "Anthemic rock swagger, open road",
    contextTitle: "Mixolydian bVII Loop",
    context: [
      { roman: "I", symbol: "C", degree: "1" },
      { roman: "bVII", symbol: "Bb", degree: "chromatic", accidentalBias: "flat" },
      { roman: "IV", symbol: "F", degree: "4" },
      { roman: "I", symbol: "C", degree: "1" },
    ],
  },
  {
    roman: "bIII",
    chord: { roman: "bIII", symbol: "Eb", degree: "chromatic", accidentalBias: "flat" },
    sourceMode: "Aeolian / Dorian",
    emotion: "Gritty chromatic jolt, defiant grit",
    contextTitle: "Chromatic bIII Surge",
    context: [
      { roman: "I", symbol: "C", degree: "1" },
      { roman: "bIII", symbol: "Eb", degree: "chromatic", accidentalBias: "flat" },
      { roman: "IV", symbol: "F", degree: "4" },
      { roman: "V", symbol: "G", degree: "5" },
    ],
  },
  {
    roman: "iiø7",
    chord: { roman: "iiø7", symbol: "Dm7b5", degree: "chromatic", accidentalBias: "flat" },
    sourceMode: "Aeolian / Harmonic Minor",
    emotion: "Noir longing, shadowed pull to V",
    contextTitle: "Noir iiø7 → V7 → I",
    context: [
      { roman: "iiø7", symbol: "Dm7b5", degree: "chromatic", accidentalBias: "flat" },
      { roman: "V7", symbol: "G7", degree: "5" },
      { roman: "Imaj7", symbol: "Cmaj7", degree: "1" },
    ],
  },
  {
    roman: "bII",
    chord: { roman: "bII", symbol: "Db", degree: "chromatic", accidentalBias: "flat" },
    sourceMode: "Phrygian (Neapolitan)",
    emotion: "Dark operatic gravity before V",
    contextTitle: "Neapolitan bII → V7 → I",
    context: [
      { roman: "I", symbol: "C", degree: "1" },
      { roman: "bII", symbol: "Db", degree: "chromatic", accidentalBias: "flat" },
      { roman: "V7", symbol: "G7", degree: "5" },
      { roman: "I", symbol: "C", degree: "1" },
    ],
  },
  {
    roman: "II",
    chord: { roman: "II", symbol: "D", degree: "chromatic" },
    sourceMode: "Lydian",
    emotion: "Radiant, floating Spielberg wonder",
    contextTitle: "Lydian II Float",
    context: [
      { roman: "I", symbol: "C", degree: "1" },
      { roman: "II", symbol: "D", degree: "chromatic" },
      { roman: "IV", symbol: "F", degree: "4" },
      { roman: "I", symbol: "C", degree: "1" },
    ],
  },
];

// ---------------------------------------------------------------------------
// Panel 4: 7 Diatonic Modes Brightness Ladder (Brightest -> Darkest)
// ---------------------------------------------------------------------------
const MODE_LADDER: readonly ModeLadderRow[] = [
  {
    name: "Lydian",
    brightness: "Brightest (+1 ♯)",
    formula: "1 2 3 #4 5 6 7",
    colorTone: "#4 · Dreamy lift",
    vampRoman: "I ↔ II",
    vamp: [
      { roman: "I", symbol: "C", degree: "1" },
      { roman: "II", symbol: "D", degree: "chromatic" },
      { roman: "I", symbol: "C", degree: "1" },
      { roman: "II", symbol: "D", degree: "chromatic" },
    ],
  },
  {
    name: "Ionian",
    brightness: "Bright (0)",
    formula: "1 2 3 4 5 6 7",
    colorTone: "♮4 & ♮7 · Pure major",
    vampRoman: "I ↔ IV",
    vamp: [
      { roman: "I", symbol: "C", degree: "1" },
      { roman: "IV", symbol: "F", degree: "4" },
      { roman: "I", symbol: "C", degree: "1" },
      { roman: "IV", symbol: "F", degree: "4" },
    ],
  },
  {
    name: "Mixolydian",
    brightness: "Warm (-1 ♭)",
    formula: "1 2 3 4 5 6 b7",
    colorTone: "b7 · Blues-rock swagger",
    vampRoman: "I ↔ bVII",
    vamp: [
      { roman: "I", symbol: "C", degree: "1" },
      { roman: "bVII", symbol: "Bb", degree: "chromatic", accidentalBias: "flat" },
      { roman: "I", symbol: "C", degree: "1" },
      { roman: "bVII", symbol: "Bb", degree: "chromatic", accidentalBias: "flat" },
    ],
  },
  {
    name: "Dorian",
    brightness: "Cool (-2 ♭)",
    formula: "1 2 b3 4 5 6 b7",
    colorTone: "♮6 · Soulful funk minor",
    vampRoman: "i7 ↔ IV",
    vamp: [
      { roman: "i7", symbol: "Cm7", degree: "1", accidentalBias: "flat" },
      { roman: "IV", symbol: "F", degree: "4" },
      { roman: "i7", symbol: "Cm7", degree: "1", accidentalBias: "flat" },
      { roman: "IV", symbol: "F", degree: "4" },
    ],
  },
  {
    name: "Aeolian",
    brightness: "Dusk (-3 ♭)",
    formula: "1 2 b3 4 5 b6 b7",
    colorTone: "b6 · Natural minor",
    vampRoman: "i ↔ bVI",
    vamp: [
      { roman: "i", symbol: "Cm", degree: "1", accidentalBias: "flat" },
      { roman: "bVI", symbol: "Ab", degree: "chromatic", accidentalBias: "flat" },
      { roman: "i", symbol: "Cm", degree: "1", accidentalBias: "flat" },
      { roman: "bVI", symbol: "Ab", degree: "chromatic", accidentalBias: "flat" },
    ],
  },
  {
    name: "Phrygian",
    brightness: "Dark (-4 ♭)",
    formula: "1 b2 b3 4 5 b6 b7",
    colorTone: "b2 · Flamenco tension",
    vampRoman: "i ↔ bII",
    vamp: [
      { roman: "i", symbol: "Cm", degree: "1", accidentalBias: "flat" },
      { roman: "bII", symbol: "Db", degree: "chromatic", accidentalBias: "flat" },
      { roman: "i", symbol: "Cm", degree: "1", accidentalBias: "flat" },
      { roman: "bII", symbol: "Db", degree: "chromatic", accidentalBias: "flat" },
    ],
  },
  {
    name: "Locrian",
    brightness: "Darkest (-5 ♭)",
    formula: "1 b2 b3 4 b5 b6 b7",
    colorTone: "b2 & b5 · Unstable void",
    vampRoman: "iø7 ↔ bII",
    vamp: [
      { roman: "iø7", symbol: "Cm7b5", degree: "7", accidentalBias: "flat" },
      { roman: "bII", symbol: "Db", degree: "chromatic", accidentalBias: "flat" },
      { roman: "iø7", symbol: "Cm7b5", degree: "7", accidentalBias: "flat" },
      { roman: "bII", symbol: "Db", degree: "chromatic", accidentalBias: "flat" },
    ],
  },
];

// ---------------------------------------------------------------------------
// Panel 5: Advanced Chromatic & Jazz Shortcuts
// ---------------------------------------------------------------------------
const ADVANCED_SHORTCUTS: readonly AdvancedShortcutSpec[] = [
  {
    title: "Tritone Substitution",
    formula: "ii7 → bII7 → Imaj7",
    summary: "Swap V7 for bII7 — both share the exact same tritone guide tones, creating a silky chromatic bass descent.",
    progressionTitle: "Tritone Sub Turnaround",
    chords: [
      { roman: "ii7", symbol: "Dm7", degree: "2" },
      { roman: "bII7", symbol: "Db7", degree: "chromatic", accidentalBias: "flat" },
      { roman: "Imaj7", symbol: "Cmaj7", degree: "1" },
    ],
  },
  {
    title: "Augmented 6th Cadence",
    formula: "Ger+6 (bVI7) → I6/4 → V7 → I",
    summary: "Enharmonic to bVI7, the b6 and #4 wedge outward by half-step onto the dominant octave.",
    progressionTitle: "German Augmented 6th Cadence",
    chords: [
      { roman: "Ger+6", symbol: "Ab7", degree: "chromatic", accidentalBias: "flat" },
      { roman: "I6/4", symbol: "C/G", degree: "1" },
      { roman: "V7", symbol: "G7", degree: "5" },
      { roman: "I", symbol: "C", degree: "1" },
    ],
  },
  {
    title: "Barry Harris 6th-Diminished",
    formula: "I6 ↔ vii°7 passing inversions",
    summary: "Alternate I6 and vii°7 up the 8-note major-6th diminished scale for effortless gospel & jazz block chords.",
    progressionTitle: "Barry Harris 6th-Diminished",
    chords: [
      { roman: "I6", symbol: "C6", degree: "1" },
      { roman: "vii°7", symbol: "Bdim7", degree: "7" },
      { roman: "I6/3", symbol: "C6/E", degree: "1" },
      { roman: "ii°7", symbol: "Ddim7", degree: "chromatic" },
    ],
  },
  {
    title: "Negative Harmony Mirror",
    formula: "V7 ↔ iv6 (Axis between 3 & b3)",
    summary: "Reflect dominant V7 across the tonic–dominant axis to get dark plagal iv6 with inverse voice-leading pull.",
    progressionTitle: "Negative Harmony Mirror Pair",
    chords: [
      { roman: "I", symbol: "C", degree: "1" },
      { roman: "V7", symbol: "G7", degree: "5" },
      { roman: "iv6", symbol: "Fm6", degree: "chromatic", accidentalBias: "flat" },
      { roman: "I", symbol: "C", degree: "1" },
    ],
  },
  {
    title: "Neo-Riemannian P / L / R",
    formula: "P (I→i) · L (I→iii) · R (I→vi)",
    summary: "Move just one note by 1–2 semitones to glide seamlessly into distant film-score keys.",
    progressionTitle: "Neo-Riemannian P / L / R Chain",
    chords: [
      { roman: "I", symbol: "C", degree: "1" },
      { roman: "P: i", symbol: "Cm", degree: "chromatic", accidentalBias: "flat" },
      { roman: "PL: bVI", symbol: "Ab", degree: "chromatic", accidentalBias: "flat" },
      { roman: "L: iii", symbol: "Em", degree: "3" },
    ],
  },
];

// ---------------------------------------------------------------------------
// Panel 6: 10 Iconic Genre Progression Quick-Launchers
// ---------------------------------------------------------------------------
const GENRE_LAUNCHERS: readonly GenreLauncherSpec[] = [
  {
    name: "Axis Pop",
    genre: "Pop Anthem",
    romans: "I – V – vi – IV",
    chords: [
      { roman: "I", symbol: "C", degree: "1" },
      { roman: "V", symbol: "G", degree: "5" },
      { roman: "vi", symbol: "Am", degree: "6" },
      { roman: "IV", symbol: "F", degree: "4" },
    ],
  },
  {
    name: "Royal Road J-Pop",
    genre: "J-Pop / Anime",
    romans: "IVmaj7 – V7 – iii7 – vi7",
    chords: [
      { roman: "IVmaj7", symbol: "Fmaj7", degree: "4" },
      { roman: "V7", symbol: "G7", degree: "5" },
      { roman: "iii7", symbol: "Em7", degree: "3" },
      { roman: "vi7", symbol: "Am7", degree: "6" },
    ],
  },
  {
    name: "Marunouchi Sadistic",
    genre: "City Pop / Shibuya",
    romans: "IVmaj7 – V7/vi – vi7 – V7/IV",
    chords: [
      { roman: "IVmaj7", symbol: "Fmaj7", degree: "4" },
      { roman: "V7/vi", symbol: "E7", degree: "chromatic" },
      { roman: "vi7", symbol: "Am7", degree: "6" },
      { roman: "V7/IV", symbol: "C7", degree: "chromatic" },
    ],
  },
  {
    name: "Neo-Soul Backdoor",
    genre: "Neo-Soul / R&B",
    romans: "Imaj9 – iv7 – bVII9 – Imaj9",
    chords: [
      { roman: "Imaj9", symbol: "Cmaj9", degree: "1" },
      { roman: "iv7", symbol: "Fm7", degree: "chromatic", accidentalBias: "flat" },
      { roman: "bVII9", symbol: "Bb9", degree: "chromatic", accidentalBias: "flat" },
      { roman: "Imaj9", symbol: "Cmaj9", degree: "1" },
    ],
  },
  {
    name: "Gospel Walkup",
    genre: "Gospel / Soul",
    romans: "I – I/3 – IV – #iv°7 – I/5 – V7/ii – ii7 – V7",
    chords: [
      { roman: "I", symbol: "C", degree: "1" },
      { roman: "I/3", symbol: "C/E", degree: "1" },
      { roman: "IV", symbol: "F", degree: "4" },
      { roman: "#iv°7", symbol: "F#dim7", degree: "chromatic", accidentalBias: "sharp" },
      { roman: "I/5", symbol: "C/G", degree: "1" },
      { roman: "V7/ii", symbol: "A7", degree: "chromatic" },
      { roman: "ii7", symbol: "Dm7", degree: "2" },
      { roman: "V7", symbol: "G7", degree: "5" },
    ],
  },
  {
    name: "Britpop Borrowed",
    genre: "90s Britpop",
    romans: "I – bVII – IV – iv",
    chords: [
      { roman: "I", symbol: "C", degree: "1" },
      { roman: "bVII", symbol: "Bb", degree: "chromatic", accidentalBias: "flat" },
      { roman: "IV", symbol: "F", degree: "4" },
      { roman: "iv", symbol: "Fm", degree: "chromatic", accidentalBias: "flat" },
    ],
  },
  {
    name: "Andalusian Minor",
    genre: "Flamenco / Rock",
    romans: "vi – V – IV – V7/vi",
    chords: [
      { roman: "vi", symbol: "Am", degree: "6" },
      { roman: "V", symbol: "G", degree: "5" },
      { roman: "IV", symbol: "F", degree: "4" },
      { roman: "V7/vi", symbol: "E7", degree: "chromatic" },
    ],
  },
  {
    name: "Radiohead Creep Deceptive",
    genre: "Alt-Rock",
    romans: "I – V/vi – IV – iv",
    chords: [
      { roman: "I", symbol: "C", degree: "1" },
      { roman: "V/vi", symbol: "E", degree: "chromatic" },
      { roman: "IV", symbol: "F", degree: "4" },
      { roman: "iv", symbol: "Fm", degree: "chromatic", accidentalBias: "flat" },
    ],
  },
  {
    name: "Cinematic Chromatic Mediant",
    genre: "Film Score",
    romans: "I – bVI – bIII – bVII",
    chords: [
      { roman: "I", symbol: "C", degree: "1" },
      { roman: "bVI", symbol: "Ab", degree: "chromatic", accidentalBias: "flat" },
      { roman: "bIII", symbol: "Eb", degree: "chromatic", accidentalBias: "flat" },
      { roman: "bVII", symbol: "Bb", degree: "chromatic", accidentalBias: "flat" },
    ],
  },
  {
    name: "Jazz Rhythm-Changes Chain",
    genre: "Bebop / Jazz",
    romans: "Imaj7 – V7/ii – ii7 – V7 – iii7 – V7/ii – ii7 – V7",
    chords: [
      { roman: "Imaj7", symbol: "Cmaj7", degree: "1" },
      { roman: "V7/ii", symbol: "A7", degree: "chromatic" },
      { roman: "ii7", symbol: "Dm7", degree: "2" },
      { roman: "V7", symbol: "G7", degree: "5" },
      { roman: "iii7", symbol: "Em7", degree: "3" },
      { roman: "V7/ii", symbol: "A7", degree: "chromatic" },
      { roman: "ii7", symbol: "Dm7", degree: "2" },
      { roman: "V7", symbol: "G7", degree: "5" },
    ],
  },
];

// ---------------------------------------------------------------------------
// Panel Renderers
// ---------------------------------------------------------------------------
function renderPanel1Gravity(ctx: TransposeCtx): string {
  const familiesHtml = FUNCTION_FAMILIES.map(
    (fam) =>
      `<div class="tr-cs-family ${esc(fam.cssClass)}">` +
      `<div class="tr-cs-family-head">` +
      `<strong>${esc(fam.name)}</strong>` +
      `<span>${esc(fam.role)}</span>` +
      `</div>` +
      `<div class="tr-cs-pill-row">` +
      fam.chords.map((c) => renderChordBtn(c, ctx, true)).join("") +
      `</div>` +
      `</div>`,
  ).join("");

  const cadencesHtml = CADENCES.map(
    (cad) =>
      `<div class="tr-cs-prog-row">` +
      `<div class="tr-cs-prog-meta">` +
      `<span class="tr-cs-prog-name">${esc(cad.name)}</span>` +
      `<span class="tr-cs-tag">${esc(cad.tag)}</span>` +
      `<span class="tr-cs-prog-feel">${esc(cad.feel)}</span>` +
      `</div>` +
      `<div class="tr-cs-prog-strip">` +
      `<div class="tr-cs-pill-row">` +
      cad.chords.map((c) => renderChordBtn(c, ctx, true)).join("") +
      `</div>` +
      renderActionPair(cad.chords, cad.name, ctx) +
      `</div>` +
      `</div>`,
  ).join("");

  return (
    `<section class="tr-cs-panel tr-cs-panel-gravity" aria-labelledby="tr-cs-p1">` +
    `<header class="tr-cs-panel-head">` +
    `<span class="tr-cs-panel-num">01</span>` +
    `<div>` +
    `<h3 id="tr-cs-p1">Functional Gravity &amp; Cadence Map</h3>` +
    `<p>Tonic → Predominant → Dominant → Tonic harmonic pull, plus 7 core cadences.</p>` +
    `</div>` +
    `</header>` +
    `<div class="tr-cs-gravity-flow" aria-label="Functional gravity flow">` +
    `<span class="tr-cs-flow-node is-tonic">Tonic (Home)</span>` +
    `<span class="tr-cs-flow-arrow">→</span>` +
    `<span class="tr-cs-flow-node is-predom">Predominant (Motion)</span>` +
    `<span class="tr-cs-flow-arrow">→</span>` +
    `<span class="tr-cs-flow-node is-dom">Dominant (Tension)</span>` +
    `<span class="tr-cs-flow-arrow">→</span>` +
    `<span class="tr-cs-flow-node is-tonic">Tonic (Resolve)</span>` +
    `</div>` +
    `<div class="tr-cs-families-grid">${familiesHtml}</div>` +
    `<div class="tr-cs-subhead">7 Essential Cadences</div>` +
    `<div class="tr-cs-prog-list">${cadencesHtml}</div>` +
    `</section>`
  );
}

function renderPanel2SecondaryMatrix(ctx: TransposeCtx): string {
  const rowsHtml = SECONDARY_MATRIX.map((row) => {
    const ltBias = row.leadingToneFrom.includes("b")
      ? "flat"
      : row.leadingToneFrom.includes("#")
        ? "sharp"
        : undefined;
    const ltFrom = txNote(row.leadingToneFrom, ctx, ltBias);
    const ltTo = txNote(row.leadingToneTo, ctx);
    const title = `${row.roman} → ${row.target.roman} Resolution`;
    return (
      `<tr>` +
      `<td class="tr-cs-cell-chord">${renderChordBtn(row.chord, ctx, true)}</td>` +
      `<td class="tr-cs-cell-arrow">→</td>` +
      `<td class="tr-cs-cell-target">${renderChordBtn(row.target, ctx, true)}</td>` +
      `<td class="tr-cs-cell-lt">` +
      `<code class="tr-cs-lt-badge">${esc(ltFrom)} → ${esc(ltTo)}</code>` +
      `<span class="tr-cs-lt-desc">${esc(row.leadingToneNote)}</span>` +
      `</td>` +
      `<td class="tr-cs-cell-act">${renderActionPair(row.resolution, title, ctx)}</td>` +
      `</tr>`
    );
  }).join("");

  return (
    `<section class="tr-cs-panel tr-cs-panel-secondary" aria-labelledby="tr-cs-p2">` +
    `<header class="tr-cs-panel-head">` +
    `<span class="tr-cs-panel-num">02</span>` +
    `<div>` +
    `<h3 id="tr-cs-p2">Secondary Dominants &amp; Passing Diminished Matrix</h3>` +
    `<p>Tonicize any diatonic target with an artificial leading tone or chromatic bass walkup.</p>` +
    `</div>` +
    `</header>` +
    `<div class="tr-cs-table-wrap">` +
    `<table class="tr-cs-table">` +
    `<thead><tr>` +
    `<th>Chromatic</th>` +
    `<th></th>` +
    `<th>Target</th>` +
    `<th>Artificial Leading Tone</th>` +
    `<th>Resolution</th>` +
    `</tr></thead>` +
    `<tbody>${rowsHtml}</tbody>` +
    `</table>` +
    `</div>` +
    `</section>`
  );
}

function renderPanel3Borrowed(ctx: TransposeCtx): string {
  const cardsHtml = BORROWED_PALETTE.map(
    (item) =>
      `<div class="tr-cs-borrow-card">` +
      `<div class="tr-cs-borrow-top">` +
      renderChordBtn(item.chord, ctx, false) +
      `<div class="tr-cs-borrow-info">` +
      `<span class="tr-cs-borrow-source">${esc(item.sourceMode)}</span>` +
      `<p class="tr-cs-borrow-emotion">${esc(item.emotion)}</p>` +
      `</div>` +
      `</div>` +
      `<div class="tr-cs-borrow-foot">` +
      `<div class="tr-cs-pill-row">` +
      item.context.map((c) => renderChordBtn(c, ctx, true)).join("") +
      `</div>` +
      renderActionPair(item.context, item.contextTitle, ctx) +
      `</div>` +
      `</div>`,
  ).join("");

  return (
    `<section class="tr-cs-panel tr-cs-panel-borrowed" aria-labelledby="tr-cs-p3">` +
    `<header class="tr-cs-panel-head">` +
    `<span class="tr-cs-panel-num">03</span>` +
    `<div>` +
    `<h3 id="tr-cs-p3">Modal Mixture / Borrowed Chord Emotion Palette</h3>` +
    `<p>Borrow color from parallel modes without leaving your home key of ${esc(ctx.activeKey)}.</p>` +
    `</div>` +
    `</header>` +
    `<div class="tr-cs-borrow-grid">${cardsHtml}</div>` +
    `</section>`
  );
}

function renderPanel4Modes(ctx: TransposeCtx): string {
  const rowsHtml = MODE_LADDER.map((mode, idx) => {
    const vampPair = mode.vamp.slice(0, 2);
    return (
      `<div class="tr-cs-mode-row" data-brightness="${idx}">` +
      `<div class="tr-cs-mode-id">` +
      `<strong>${esc(mode.name)}</strong>` +
      `<span class="tr-cs-tag">${esc(mode.brightness)}</span>` +
      `</div>` +
      `<div class="tr-cs-mode-spec">` +
      `<code class="tr-cs-formula">${esc(mode.formula)}</code>` +
      `<span class="tr-cs-mode-color">${esc(mode.colorTone)}</span>` +
      `</div>` +
      `<div class="tr-cs-mode-vamp">` +
      `<span class="tr-cs-vamp-label">${esc(mode.vampRoman)}</span>` +
      `<div class="tr-cs-pill-row">` +
      vampPair.map((c) => renderChordBtn(c, ctx, true)).join("") +
      `</div>` +
      renderActionPair(mode.vamp, `${mode.name} Vamp`, ctx) +
      `</div>` +
      `</div>`
    );
  }).join("");

  return (
    `<section class="tr-cs-panel tr-cs-panel-modes" aria-labelledby="tr-cs-p4">` +
    `<header class="tr-cs-panel-head">` +
    `<span class="tr-cs-panel-num">04</span>` +
    `<div>` +
    `<h3 id="tr-cs-p4">7 Diatonic Modes Brightness Ladder</h3>` +
    `<p>Ordered brightest to darkest on tonic ${esc(ctx.activeKey)} — one altered degree per rung.</p>` +
    `</div>` +
    `</header>` +
    `<div class="tr-cs-mode-ladder">${rowsHtml}</div>` +
    `</section>`
  );
}

function renderPanel5Advanced(ctx: TransposeCtx): string {
  const cardsHtml = ADVANCED_SHORTCUTS.map(
    (sc) =>
      `<div class="tr-cs-adv-card">` +
      `<div class="tr-cs-adv-head">` +
      `<strong>${esc(sc.title)}</strong>` +
      `<code class="tr-cs-formula">${esc(sc.formula)}</code>` +
      `</div>` +
      `<p class="tr-cs-adv-summary">${esc(sc.summary)}</p>` +
      `<div class="tr-cs-prog-strip">` +
      `<div class="tr-cs-pill-row">` +
      sc.chords.map((c) => renderChordBtn(c, ctx, true)).join("") +
      `</div>` +
      renderActionPair(sc.chords, sc.progressionTitle, ctx) +
      `</div>` +
      `</div>`,
  ).join("");

  return (
    `<section class="tr-cs-panel tr-cs-panel-advanced" aria-labelledby="tr-cs-p5">` +
    `<header class="tr-cs-panel-head">` +
    `<span class="tr-cs-panel-num">05</span>` +
    `<div>` +
    `<h3 id="tr-cs-p5">Advanced Chromatic &amp; Jazz Shortcuts</h3>` +
    `<p>High-leverage voice-leading transforms for jazz, gospel, neo-soul, and cinema.</p>` +
    `</div>` +
    `</header>` +
    `<div class="tr-cs-adv-list">${cardsHtml}</div>` +
    `</section>`
  );
}

function renderPanel6Launchers(ctx: TransposeCtx): string {
  const itemsHtml = GENRE_LAUNCHERS.map(
    (prog, idx) =>
      `<div class="tr-cs-launcher-card">` +
      `<div class="tr-cs-launcher-head">` +
      `<span class="tr-cs-launcher-idx">${String(idx + 1).padStart(2, "0")}</span>` +
      `<div class="tr-cs-launcher-title">` +
      `<strong>${esc(prog.name)}</strong>` +
      `<span class="tr-cs-tag">${esc(prog.genre)}</span>` +
      `</div>` +
      `<code class="tr-cs-launcher-romans">${esc(prog.romans)}</code>` +
      `</div>` +
      `<div class="tr-cs-prog-strip">` +
      `<div class="tr-cs-pill-row">` +
      prog.chords.map((c) => renderChordBtn(c, ctx, true)).join("") +
      `</div>` +
      renderActionPair(prog.chords, prog.name, ctx) +
      `</div>` +
      `</div>`,
  ).join("");

  return (
    `<section class="tr-cs-panel tr-cs-panel-launchers" aria-labelledby="tr-cs-p6">` +
    `<header class="tr-cs-panel-head">` +
    `<span class="tr-cs-panel-num">06</span>` +
    `<div>` +
    `<h3 id="tr-cs-p6">10 Iconic Genre Progression Quick-Launchers</h3>` +
    `<p>Audition any progression in ${esc(ctx.activeKey)} or drop it straight into Studio to start writing.</p>` +
    `</div>` +
    `</header>` +
    `<div class="tr-cs-launcher-grid">${itemsHtml}</div>` +
    `</section>`
  );
}

/**
 * Renders the Songwriter's Master Theory Wall Chart.
 * All chord symbols, leading tones, and progressions transpose live to `transposeKey`
 * (defaulting to `"C"` when `transposeKey === "Original"`).
 */
export function renderMasterCheatSheet(transposeKey: TransposerKey): string {
  const ctx = makeTransposeCtx(transposeKey);
  const keyBadge =
    transposeKey === "Original"
      ? `Key of C Major (Default)`
      : `Live Transposed · Key of ${ctx.activeKey} Major`;

  return (
    `<section class="tr-cs-sheet" aria-label="Songwriter's Master Theory Wall Chart">` +
    `<header class="tr-cs-hero">` +
    `<div class="tr-cs-hero-copy">` +
    `<span class="tr-eyebrow">Interactive reference · 6 panels</span>` +
    `<h2>Songwriter's Master Theory Cheat Sheet</h2>` +
    `<p>Click any chord pill to audition instantly, hit <strong>▶ Play</strong> on any progression strip, or <strong>+ Load</strong> directly into Studio.</p>` +
    `</div>` +
    `<div class="tr-cs-hero-badges">` +
    `<span class="tr-meta-pill tr-cs-key-pill">${esc(keyBadge)}</span>` +
    `<span class="tr-meta-pill">6 Panels · All Chords Playable</span>` +
    `<button type="button" class="tr-btn tr-btn-print" data-act="tr-print" title="Print or save this wall chart as PDF">🖨 Print Wall Chart</button>` +
    `</div>` +
    `</header>` +
    `<div class="tr-cs-grid">` +
    renderPanel1Gravity(ctx) +
    renderPanel2SecondaryMatrix(ctx) +
    renderPanel3Borrowed(ctx) +
    renderPanel4Modes(ctx) +
    renderPanel5Advanced(ctx) +
    renderPanel6Launchers(ctx) +
    `</div>` +
    `</section>`
  );
}
