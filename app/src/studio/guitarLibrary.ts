import { isGuitarVoice } from "../audio/guitarVoices.ts";
import { LIMITS } from "../storage/project.ts";
import { isValidPattern, parsePattern, tuning } from "../theory/pattern.ts";
import { identify } from "../theory/identify.ts";
import type { GuitarWorkbenchSnapshot } from "./guitar.ts";

export const libraryKey = "pr-guitar-ideas-v1";
export const nameLimit = 48;
const maxIdeas = 100;

export interface GuitarIdea extends Omit<GuitarWorkbenchSnapshot, "selected" | "patternError"> {
  name: string;
}

function validIdea(raw: unknown): GuitarIdea | undefined {
  if (!raw || typeof raw !== "object") return;
  const { name, frets, capo, stepTicks, pattern, instrument, adoptedSymbol } = raw as GuitarIdea;
  if (
    typeof name !== "string" || !name.trim() || name.length > nameLimit ||
    !Number.isInteger(capo) || capo < 0 || capo > LIMITS.maxCapo ||
    !Array.isArray(frets) || frets.length !== 6 ||
    !tuning.every((_, i) => Number.isInteger(frets[i]) && frets[i] >= -1 && frets[i] + capo <= LIMITS.maxFret) ||
    !frets.some(f => f >= 0) ||
    typeof pattern !== "string" || !isValidPattern(pattern) ||
    !Number.isInteger(stepTicks) || stepTicks < LIMITS.minStepTicks ||
    stepTicks > Math.floor(LIMITS.maxTick / (pattern === "strum" ? 1 : parsePattern(pattern).length)) ||
    typeof instrument !== "string" || !isGuitarVoice(instrument)
  ) return;
  const pitches = tuning.flatMap((open, i) => frets[i] === -1 ? [] : [open + capo + frets[i]]);
  const hint = typeof adoptedSymbol === "string" && adoptedSymbol.length <= 24 ? adoptedSymbol : undefined;
  return { name: name.trim(), frets: [...frets], capo, stepTicks, pattern, instrument: instrument === "guitar-steel" ? "guitar" : instrument, adoptedSymbol: identify(pitches, hint)[0] ?? null };
}

// Write only after checking the latest value. A second tab may have edited the collection.
export class GuitarLibrary {
  private raw: string | null = null;
  private entries: GuitarIdea[] = [];
  private readonly storage: () => Pick<Storage, "getItem" | "setItem">;

  constructor(storage = (): Pick<Storage, "getItem" | "setItem"> => localStorage) {
    this.storage = storage;
  }

  read(): readonly GuitarIdea[] {
    const raw = this.storage().getItem(libraryKey);
    if (raw === this.raw) return this.entries;
    const values: unknown = raw === null ? [] : JSON.parse(raw);
    if (!Array.isArray(values) || values.length > maxIdeas) throw Error("Invalid guitar library.");
    const entries = values.map(validIdea).filter((v): v is GuitarIdea => !!v);
    this.entries = entries;
    this.raw = raw;
    return entries;
  }

  private write(next: GuitarIdea[]) {
    const store = this.storage();
    if (store.getItem(libraryKey) !== this.raw)
      throw Error("The guitar library changed in another tab. Review it and try again.");
    const raw = JSON.stringify(next);
    try { store.setItem(libraryKey, raw); }
    catch { throw Error("Could not save the guitar library. Check browser storage."); }
    this.raw = raw;
    this.entries = next;
  }

  save(label: string, state: GuitarWorkbenchSnapshot): GuitarIdea {
    if (this.entries.length >= maxIdeas) throw Error("Library full. Remove an idea before saving another.");
    if (state.patternError) throw Error(state.patternError);
    if (state.frets.every(f => f < 0)) throw Error("Choose at least one sounding string.");
    const taken = (name: string) => this.entries.some(v => v.name.toLowerCase() === name.toLowerCase());
    let name = label.trim();
    if (!name) {
      const base = state.adoptedSymbol || "Custom shape";
      name = base;
      for (let i = 2; taken(name); i++) name = base + " " + i;
    }
    if (taken(name)) throw Error("That name is already saved. Choose a different name.");
    const idea = validIdea({ ...state, name });
    if (!idea) throw Error("Check the voicing and picking step before saving.");
    this.write([idea, ...this.entries]);
    return idea;
  }

  remove(idea: GuitarIdea) {
    if (!this.entries.includes(idea)) throw Error("Select a saved idea first.");
    this.write(this.entries.filter(v => v !== idea));
  }
}
