import assert from "node:assert/strict";
import test from "node:test";
import { INSTRUMENT_CATALOG } from "../src/audio/instrumentBank.ts";
import { SESSION_VOICES } from "../src/audio/catalog/sessionVoices.ts";
import { filterSounds } from "../src/studio/soundBrowser.ts";
import { parseProject } from "../src/storage/project.ts";
import { demo } from "../src/studio/parts.ts";
import { createInitialMelodyState, toggleMelodyNoteAt, withMelodyDraft } from "../src/studio/melody/melodyState.ts";

test("The new sound filter shows only the 17 added instruments and favorites combine with text search", () => {
  assert.equal(INSTRUMENT_CATALOG.length,108);
  assert.deepEqual(filterSounds(INSTRUMENT_CATALOG,{category:"New",query:""}),SESSION_VOICES);
  const result = filterSounds(INSTRUMENT_CATALOG,{category:"Favorites",query:"steel",favorites:["piano","guitar-pedal-steel"]});
  assert.deepEqual(result.map(i=>i.id),["guitar-pedal-steel"]);
});

test("Melody drafts survive a project round trip without adding a track or restoring editor history", () => {
  const p = demo();
  const state = toggleMelodyNoteAt({...createInitialMelodyState(p), instrument:"pluck-kalimba",showChromatic:true},63,4);
  const saved = parseProject(JSON.stringify(withMelodyDraft(p,state)));
  const restored = createInitialMelodyState(saved);
  assert.equal(restored.instrument,"pluck-kalimba");
  assert.equal(restored.showChromatic,true);
  assert.equal(restored.notes[0].pitch,63);
  assert.equal(restored.notes[0].startStep,4);
  assert.equal(restored.undoStack.length,0);
  assert.equal(p.tracks.length,saved.tracks.length);
  assert.equal(createInitialMelodyState(p).notes.length,0);
  saved.melodyDraft!.notes[0].pitch=175;
  assert.throws(()=>parseProject(saved),/melodyDraft.pitch/);
});
