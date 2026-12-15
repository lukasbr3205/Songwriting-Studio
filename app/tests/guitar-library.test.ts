import test from "node:test";
import assert from "node:assert/strict";
import {
  type GuitarWorkbenchSnapshot, guitarWorkbenchState, guitarPanel,
  savedGuitarPreview, resetGuitarWorkbench
} from "../src/studio/guitar.ts";
import { GuitarLibrary, libraryKey } from "../src/studio/guitarLibrary.ts";
import { pickNotes } from "../src/studio/picking.ts";

const state = (): GuitarWorkbenchSnapshot => ({
  selected: 2,
  frets: [2, -1, 0, 2, 2, 2],
  capo: 2,
  instrument: "guitar-nylon",
  pattern: "6+1 3 - 2",
  stepTicks: 160,
  patternError: null,
  adoptedSymbol: "Emaj7/G#",
});

function memory(value: string | null = null) {
  return {
    getItem: (key: string) => key === libraryKey ? value : null,
    setItem: (key: string, next: string) => {
      assert.equal(key, libraryKey);
      value = next;
    },
  };
}

test("saved ideas retain capo-relative frets, bass inversion, sound and custom picking across projects", () => {
  const store = memory();
  const lib = new GuitarLibrary(() => store);
  const before = state();
  lib.save("Verse", before);
  before.frets.fill(-1);
  const next = new GuitarLibrary(() => store);
  const [idea] = next.read();
  assert.equal(idea.adoptedSymbol, "Emaj7/G#");
  assert.equal(idea.instrument, "guitar-nylon");
  assert.equal(idea.pattern, state().pattern);
  assert.equal(idea.stepTicks, 160);
  assert.equal("selected" in idea, false);
  assert.deepEqual(pickNotes(idea.frets, idea.capo, idea.pattern, idea.stepTicks, 640)
    .map(n => [n.tick, n.pitch]), [[0,44],[0,68],[160,59],[480,63]]);
  next.remove(idea);
  assert.equal(lib.read().length, 0);
});

test("automatic labels stay unique, invalid ideas and stale writes never replace another save", () => {
  const store = memory();
  const first = new GuitarLibrary(() => store);
  const second = new GuitarLibrary(() => store);
  assert.equal(first.save("", state()).name, "Emaj7/G#");
  assert.throws(() => second.save("Other", state()), /another tab/);
  assert.equal(first.save("", state()).name, "Emaj7/G# 2");
  assert.throws(() => first.save(" emaj7/g# ", state()), /already saved/);
  assert.throws(() => first.save("", {...state(), pattern:"1+7"}));
  assert.throws(() => first.save("", {...state(), frets:Array(6).fill(-1)}));
  assert.throws(() => first.save("", {...state(), capo:12, frets:[13,2,0,1,2,0]}));
  assert.equal(second.read().length, 2);
});

test("library handles malformed data, quota errors and unsupported guitar models", () => {
  const bad = {...state(), name:"bad", instrument:"drums"};
  const store = memory(JSON.stringify([null, bad, {...bad, instrument: "guitar", frets: "xx0222"}]));
  const lib = new GuitarLibrary(() => store);
  assert.deepEqual(lib.read(), []);
  store.setItem = () => { throw Error("Quota"); };
  assert.throws(() => lib.save("Verse", state()), /storage/);
  assert.equal(lib.read().length, 0);
  assert.throws(() => new GuitarLibrary(() => memory("{bad")).read());
});

test("saved previews preserve the working voicing and user labels render as text", () => {
  const store = memory();
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {value:store, configurable:true});
  try {
    new GuitarLibrary(() => store).save('"<script>', state());
    resetGuitarWorkbench();
    const html = guitarPanel("C", "C", "major");
    assert.match(html, /&quot;&lt;script&gt;/);
    assert.doesNotMatch(html, /<script>/);
    const before = guitarWorkbenchState();
    const preview = savedGuitarPreview();
    assert.equal(preview.selected, before.selected);
    assert.equal(preview.capo, 2);
    preview.frets.fill(0);
    assert.deepEqual(savedGuitarPreview().frets, state().frets);
    assert.deepEqual(guitarWorkbenchState(), before);
  } finally {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else Reflect.deleteProperty(globalThis, "localStorage");
  }
});
