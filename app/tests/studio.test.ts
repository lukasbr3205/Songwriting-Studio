import test from "node:test";
import assert from "node:assert/strict";
import { parseProgression, chordClip, toggleNote, resizeClip, diatonicSymbols, shiftChordClip, starterProject, chordDraft, transposeDraft } from "../src/studio/editing.ts";
import { parseProject } from "../src/storage/project.ts";
import { lessons } from "../src/studio/lessons.ts";
test("custom progressions accept variable counts and slash chords",()=>{
  assert.deepEqual(parseProgression("Bbmaj7, E/G# | Am7"),["Bbmaj7","E/G#","Am7"]);
  assert.deepEqual(parseProgression("C"),["C"]);assert.throws(()=>parseProgression(""));assert.throws(()=>parseProgression("H"));
});
test("chord events honor chosen duration and placement",()=>{
  const c=chordClip(["Am7","D7","Gmaj7"],2,960,"c");
  assert.equal(c.lengthTicks,2880);assert.deepEqual(c.chords.map(n=>n.tick),[0,960,1920]);
  assert.equal(c.startTick,960);assert.throws(()=>chordClip(["C"],0,0,"c"));
  assert.deepEqual(shiftChordClip(c,2).chords.map(n=>n.symbol),["Bm7","E7","Amaj7"]);
});
test("diatonic palette supports major and minor sevenths",()=>{
  assert.deepEqual(diatonicSymbols({key:"C",mode:"major"},true),["Cmaj7","Dm7","Em7","Fmaj7","G7","Am7","Bm7b5"]);
  assert.deepEqual(diatonicSymbols({key:"A",mode:"minor"},false),["Am","Bdim","C","Dm","Em","F","G"]);
});
test("note toggling and clip trimming preserve validity",()=>{
  const c={kind:"midi" as const,id:"c",startTick:0,lengthTicks:1920,notes:[]};
  const added=toggleNote(c,60,0,480,90);
  assert.equal(added.notes.length,1);assert.equal(c.notes.length,0);assert.equal(toggleNote(added,60,0,480,90).notes.length,0);
  assert.throws(()=>toggleNote(c,60,1900,120,90));assert.throws(()=>resizeClip(added,240));assert.equal(resizeClip(added,960).lengthTicks,960);
});
test("blank project and starter demo validate",()=>{
  const p=starterProject("p",false);assert.equal(p.tracks.length,3);assert.equal(p.tracks[0].clips.length,0);
  assert.deepEqual(parseProject(starterProject("demo")).tracks[0].clips[0].kind,"chord");
});
test("lesson curriculum has unique IDs, 25-minute sessions and valid examples",()=>{
  assert.equal(new Set(lessons.map(l=>l.id)).size,lessons.length);assert.ok(lessons.length>=20);
  for(const l of lessons){assert.equal(l.steps.reduce((s,x)=>s+x.minutes,0),25);assert.match(l.video.url,/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/);if(l.progression)assert.ok(parseProgression(l.progression).length);}
});
test("uneven harmonic rhythm round trips and transposes without losing duration",()=>{
 const c=chordClip(parseProgression("Am7:2 D9:2 Gmaj7:4"),4,0,"mixed");
 assert.deepEqual(c.chords.map(ch=>[ch.tick,ch.durationTicks]),[[0,960],[960,960],[1920,1920]]);
 assert.equal(c.lengthTicks,3840);assert.equal(chordDraft(c,4),"Am7:2 D9:2 Gmaj7");
 assert.equal(transposeDraft("Am7:2 D9:2 Gmaj7:4",2),"Bm7:2 E9:2 Amaj7:4");
 assert.throws(()=>parseProgression("Am7:0"));assert.throws(()=>parseProgression("C:abc"));
});
