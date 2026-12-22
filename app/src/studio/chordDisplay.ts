import { parseChord, pitchClass, transpose } from "../theory/chords.ts";
import { icon } from "./icons.ts";

const escape = (s: string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");

// A compact pitch-class audition, independent from track voicing and capo.
export function chordDisplay(symbol: string, flats: boolean) {
  const { root, bass, notes } = parseChord(symbol);
  const names = Array.from({ length: 12 }, (_, i) => transpose("C", i, flats));
  for (const note of [...notes, bass]) names[pitchClass(note)] = note;
  const low = 48 + pitchClass(bass);
  const pitches = Array.from(new Set([bass, ...notes].map(note =>
    low + (12 + pitchClass(note) - pitchClass(bass)) % 12))).sort((a,b) => a-b);
  return { symbol, names, pitches, root: pitchClass(root) };
}
type Shape = ReturnType<typeof chordDisplay>;
const black = new Set([1, 3, 6, 8, 10]);
const label = (n: string) => n.replaceAll("#", "♯").replaceAll("b", "♭");

export function chordWheel(shape: Shape | null) {
  if (!shape) return '<div id="chord-wheel" class="empty-wheel">Enter a chord to see and play its notes.</div>';
  const {symbol, names, pitches, root} = shape;
  const segments = [], buttons = [];
  for (let i = 0; i < 12; i++) {
    const pc = (root + i) % 12;
    const pitch = pitches.find(p => p % 12 === pc);
    const rad = Math.PI * i / 6;
    const state = i === 0 ? "root" : pitch ? "member" : "outside";
    const note = label(names[pc]);
    segments.push(`<circle class="${state}" cx="100" cy="100" r="71" pathLength="360" stroke-dasharray="25 335" transform="rotate(${i*30-102.5} 100 100)"/>`);
    buttons.push(`<button type="button" class="orbit-note ${state}" data-act="hear-pitch" tabindex="${i===0 ? 0 : -1}" data-pitch="${pitch ?? 60+pc}" style="left:${(50+44*Math.sin(rad)).toFixed(2)}%;top:${(50-44*Math.cos(rad)).toFixed(2)}%" aria-label="Play ${note}${pitch ? ', chord tone' : ''}">${note}</button>`);
  }
  return `<div id="chord-wheel" role="group" aria-label="Chord tones for ${escape(symbol)}, in semitone order. Use arrow keys to move and Enter to play.">
    <svg viewBox="0 0 200 200" aria-hidden="true" fill="none">
      <circle cx="100" cy="100" r="60" pathLength="120" stroke-dasharray="0.35 1.65" class="orbit-ticks"/>
      ${segments.join("")}
    </svg>
    <button type="button" class="orbit-play" data-act="hear-chord" aria-label="Play ${escape(symbol)} chord">
      <strong class="${symbol.length > 6 ? "small" : ""}">${escape(symbol)}</strong>
      <span>${icon("play",13)} Listen</span>
    </button>${buttons.join("")}</div>`;
}

export function chordKeyboard(shape: Shape | null) {
  let whites = 0;
  const keys = Array.from({length: 24}, (_, i) => {
    const pc = i%12, pitch = 48+i, accidental = black.has(pc);
    const left = whites - (accidental ? 0.31 : 0);
    if (!accidental) whites++;
    const name = label(shape?.names[pc] ?? transpose("C", pc));
    const active = shape?.pitches.includes(pitch);
    const text = active ? name : pc === 0 ? "C" + (i < 12 ? 3 : 4) : "";
    return `<button type="button" data-act="hear-pitch" tabindex="${i===0 ? 0 : -1}" data-pitch="${pitch}" aria-label="Play ${name}, MIDI ${pitch}${active ? ', chord tone' : ''}" style="left:${100*left/14}%" class="ivory${accidental ? " black" : ""}${active ? " voiced" : ""}${active && pc===shape?.root ? " root" : ""}">${text}</button>`;
  });
  return `<div id="chord-keyboard">
    <div class="keybed-heading"><strong>${shape ? escape(shape.symbol) : "Keys"}</strong><span>${shape ? shape.pitches.map(p=>label(shape.names[p%12])).join(" · ") : "Choose a chord"}</span>
    ${shape ? `<button type="button" data-act="hear-chord" aria-label="Listen to selected chord">${icon("play",14)} Play chord</button>` : ""}</div>
    <div class="keybed" role="group" aria-label="Audition notes on a two octave keyboard. Use arrow keys to move and Enter to play.">${keys.join("")}</div></div>`;
}
