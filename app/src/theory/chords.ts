const NOTES = ["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"] as const;
const NATURAL: Record<string, number> = { C:0,D:2,E:4,F:5,G:7,A:9,B:11 };
const FORMULAS = {
  maj:[0,4,7], min:[0,3,7], dim:[0,3,6], aug:[0,4,8],
  "7":[0,4,7,10], maj7:[0,4,7,11], min7:[0,3,7,10],
  sus2:[0,2,7], sus4:[0,5,7], add9:[0,4,7,14],
  m7b5:[0,3,6,10], dim7:[0,3,6,9]
} as const;
export type Quality = keyof typeof FORMULAS;
const ALIASES: Record<string, Quality> = {
  "":"maj", M:"maj", maj:"maj", m:"min", min:"min", dim:"dim", aug:"aug",
  "7":"7", M7:"maj7", maj7:"maj7", m7:"min7", min7:"min7",
  sus2:"sus2", sus4:"sus4", sus:"sus4", add9:"add9", m7b5:"m7b5", dim7:"dim7"
};
const mod = (n:number) => ((n % 12) + 12) % 12;
export function pitchClass(note:string):number {
  const m = /^([A-G])([#b]?)$/.exec(note.trim().replaceAll("♯","#").replaceAll("♭","b"));
  if (!m) throw new Error("Invalid note: " + note);
  return mod(NATURAL[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0));
}
export function transpose(note:string, semitones:number):string {
  if (!Number.isInteger(semitones)) throw new Error("Expected integer semitones");
  return NOTES[mod(pitchClass(note)+semitones)];
}
export function chordNotes(root:string, quality:Quality):string[] {
  if (!Object.hasOwn(FORMULAS,quality)) throw new Error("Invalid chord quality");
  return FORMULAS[quality].map(i=>transpose(root,i));
}
export function parseChord(input:string) {
  const m = /^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/.exec(input.trim().replaceAll("♯","#").replaceAll("♭","b"));
  if (!m || !Object.hasOwn(ALIASES,m[2])) throw new Error("Unsupported chord: "+input);
  const quality = ALIASES[m[2]];
  return {root:m[1],quality,bass:m[3] ?? m[1],notes:chordNotes(m[1],quality)};
}
const DEGREES: Quality[] = ["maj","min","min","maj","maj","min","dim"];
export function progressionInKey(key:string,degrees:number[]) {
  const steps=[0,2,4,5,7,9,11];
  pitchClass(key);
  return degrees.map(d=>{
    if(!Number.isInteger(d)||d<1||d>7) throw new Error("Degree must be 1–7");
    const root=transpose(key,steps[d-1]),quality=DEGREES[d-1];
    return {root,quality,notes:chordNotes(root,quality)};
  });
}
