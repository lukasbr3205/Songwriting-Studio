import {
  parseChord,
  pitchClass,
  progressionInKey,
  spellInterval,
  transpose,
  transposeChord,
} from "../theory/chords.ts";
import { parseChordToken, parseProgression } from "./editing.ts";
import type { Mode } from "../storage/project.ts";

// Low E through high E. Frets are relative to the capo, with -1 for a muted string.
export const tuning = [40, 45, 50, 55, 59, 64] as const;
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

/** Return up to four compact grips in different positions, retaining slash bass and defining tones. */
export function guitarShapes(symbol: string, capo = 0): number[][] {
  if (!Number.isInteger(capo) || capo < 0 || capo > 9)
    throw Error("Choose a capo fret from 0 to 9.");
  const name = transposeChord(symbol, -capo);
  const existing = cache.get(name);
  if (existing) return existing;
  const c = parseChord(name);
  const bass = pitchClass(c.bass),
    fifth = (pitchClass(c.root) + 7) % 12;
  const tones = c.notes.map(pitchClass);
  const required = tones.filter((pc) => tones.length < 4 || pc !== fifth);
  const best = new Map<number, { score: number; frets: number[] }>();
  const frets: number[] = [];
  // Enumerate once per lowest fretted position. Open strings can ring over a closed grip.
  for (let position = 1; position <= 10; position++) {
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
          code === familiar[name]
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
        if (f > 12) continue;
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
  cache.set(name, shapes);
  return shapes;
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

function diagram(frets: number[], name: string) {
  const low =
    Math.max(...frets) <= 4 ? 1 : Math.min(...frets.filter((f) => f > 0));
  const labels = frets
    .map((f) => (f < 0 ? "mute" : f === 0 ? "open" : String(f)))
    .join(", ");
  const grid = [0, 1, 2, 3, 4]
    .map(
      (i) =>
        '<path d="M23 ' +
        (24 + i * 19) +
        'h95" stroke-width="' +
        (i === 0 && low === 1 ? 3 : 1) +
        '"/>',
    )
    .join("");
  const strings = frets
    .map((_, i) => '<path d="M' + (23 + 19 * i) + ' 24v76"/>')
    .join("");
  const dots = frets
    .map((f, i) => {
      const x = 23 + 19 * i;
      return (
        '<text x="' +
        x +
        '" y="15">' +
        (f < 0 ? "×" : f === 0 ? "○" : f) +
        "</text>" +
        (f > 0
          ? '<circle cx="' +
            x +
            '" cy="' +
            (33.5 + (f - low) * 19) +
            '" r="6.5"/>'
          : "") +
        '<text x="' +
        x +
        '" y="116">' +
        ["E", "A", "D", "G", "B", "e"][i] +
        "</text>"
      );
    })
    .join("");
  return (
    '<svg class="guitar-neck" viewBox="0 0 134 120" role="img" aria-label="' +
    name +
    " shape, low to high, " +
    labels +
    '"><g stroke="currentColor">' +
    grid +
    strings +
    '</g><text x="8" y="38">' +
    low +
    "</text>" +
    dots +
    "</svg>"
  );
}

let capo = 0,
  variation = 0,
  selected = 0,
  lastDraft = "";
const options = (choices: string[], index: number) =>
  choices
    .map(
      (text, i) =>
        '<option value="' +
        i +
        '" ' +
        (index === i ? "selected" : "") +
        ">" +
        text +
        "</option>",
    )
    .join("");
function grips(draft: string) {
  lastDraft = draft;
  let symbols: string[];
  try {
    symbols = parseProgression(draft).map(
      (token) => parseChordToken(token).symbol,
    );
  } catch {
    return "<p>Enter a chord sequence to see guitar shapes.</p>";
  }
  if (selected >= symbols.length) selected = 0;
  const symbol = symbols[selected];
  const name = capo ? transposeChord(symbol, -capo) : symbol;
  const shapes = guitarShapes(symbol, capo);
  if (variation >= shapes.length) variation = 0;
  const frets = shapes[variation];
  const noteMap = new Map(
    parseChord(symbol).notes.map((n) => [pitchClass(n), n]),
  );
  const bass = parseChord(symbol).bass;
  noteMap.set(pitchClass(bass), bass);
  const sounding = frets
    ?.flatMap((f, i) =>
      f < 0 ? [] : [noteMap.get((tuning[i] + f + capo) % 12)],
    )
    .join(" · ");
  return (
    '<div class="guitar-grip">' +
    (frets ? diagram(frets, name) : "") +
    '<div><div class="inline">' +
    '<label>Chord <select id="guitar-symbol">' +
    options(
      symbols.map((s, i) => i + 1 + " · " + s),
      selected,
    ) +
    "</select></label>" +
    '<label>Capo <select id="guitar-capo">' +
    options(["Off", "1", "2", "3", "4", "5", "6", "7", "8", "9"], capo) +
    "</select></label>" +
    (shapes.length > 1
      ? '<label>Voicing <select id="guitar-variation">' +
        options(
          shapes.map((_, i) => String(i + 1)),
          variation,
        ) +
        "</select></label>"
      : "") +
    "</div>" +
    (frets
      ? "<p><strong>" +
        name +
        " shape</strong> · Sounds " +
        symbol +
        "</p><small>" +
        sounding +
        "<br>Low E to high e · × mute · ○ open" +
        (capo ? " · Count frets from the capo" : "") +
        "</small>"
      : "<p>No compact shape found. Try a different capo position.</p>") +
    "</div></div>"
  );
}

function colors(key: string, mode: Mode) {
  const insert = (token: string, label: string) =>
    '<button data-act="append-chord" data-symbol="' +
    token +
    '" title="Append ' +
    token +
    ' to the draft">' +
    label +
    "</button>";
  try {
    const { borrowed, pairs } = harmonyColors(key, mode);
    return (
      "<div><h3>Modal interchange</h3><p>Borrow from the parallel " +
      (mode === "major" ? "minor" : "major") +
      '. Keep your sung note still as the chord changes.</p><div class="inline">' +
      borrowed.map((s) => insert(s, s)).join("") +
      '</div></div><div><h3>Secondary dominants</h3><p>Add a pair. Sing the third of the seventh chord, then rise a half step to the next root.</p><div class="inline">' +
      pairs.map(([d, t]) => insert(d + " " + t, d + " · " + t)).join("") +
      "</div></div>"
    );
  } catch {
    return "<p>Choose a simpler key spelling to see borrowed chords.</p>";
  }
}
export function guitarPanel(draft: string, key: string, mode: Mode): string {
  return (
    '<section class="guitar-panel"><div id="guitar-grips">' +
    grips(draft) +
    "</div>" +
    colors(key, mode) +
    "</section>"
  );
}
if (typeof document !== "undefined") {
  document.addEventListener("input", (e) => {
    if (
      !(e.target instanceof HTMLTextAreaElement) ||
      e.target.id !== "chord-draft"
    )
      return;
    const panel = document.getElementById("guitar-grips");
    if (panel) panel.innerHTML = grips(e.target.value);
  });
  document.addEventListener("change", (e) => {
    const x = e.target;
    if (!(x instanceof HTMLSelectElement) || !x.closest("#guitar-grips"))
      return;
    if (x.id === "guitar-capo") {
      capo = Number(x.value);
      variation = 0;
    }
    if (x.id === "guitar-symbol") {
      selected = Number(x.value);
      variation = 0;
    }
    if (x.id === "guitar-variation") variation = Number(x.value);
    const draft = document.querySelector<HTMLTextAreaElement>("#chord-draft");
    const panel = document.getElementById("guitar-grips");
    if (!panel) return;
    panel.innerHTML = grips(draft?.value ?? lastDraft);
    document.getElementById(x.id)?.focus({ preventScroll: true });
  });
}
