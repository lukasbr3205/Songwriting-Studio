import test from "node:test";
import assert from "node:assert/strict";
import { PPQ, parseProject } from "../src/storage/project.ts";
import { buildSong, changeKey, colors, keyNames, part, readSketch, starter, styles, type Feel } from "../src/studio/songBuilder.ts";
import { diatonicSymbols, parseProgression } from "../src/studio/editing.ts";
import { projectEndTick } from "../src/audio/events.ts";
import { midi } from "../src/studio/midi.ts";

test("Every starter builds aligned, editable clips in all twelve keys",async()=>{
  for(const style of Object.keys(styles) as Feel[]){
    const source=starter(style);
    const bars=source.sections.reduce((n,s)=>n+parseProgression(s.chords).length*s.repeat,0);
    for(const key of keyNames){
      const sketch=changeKey(source,key);
      const p=buildSong(sketch);
      assert.deepEqual(p,parseProject(p));
      assert.equal(p.key,key);
      assert.equal(p.timeSignatures[0].denominator,style==="folk"?8:4);
      assert.equal(projectEndTick(p),bars*styles[style].beats*PPQ);
      assert.equal(p.tracks[0].clips.length,source.sections.length);
      for(const t of p.tracks){
        assert.ok(t.clips.length);
        for(const clip of t.clips){
          const h=p.tracks[0].clips.find(c=>c.startTick===clip.startTick);
          assert.equal(h?.lengthTicks,clip.lengthTicks);
          if(clip.kind==="midi") for(const n of clip.notes)assert.ok(n.tick+n.durationTicks<=clip.lengthTicks);
        }
      }
      const choices=[...diatonicSymbols(sketch,true),...diatonicSymbols(sketch,false),...colors(key,p.mode).map(([c])=>c)];
      assert.doesNotThrow(()=>buildSong({...sketch,sections:[part("All",choices.join(" "))]}));
    }
    assert.equal(await midi(buildSong(source)).slice(0,4).text(),"MThd");
  }
});
test("Transposing preserves inversion, timing, repeats and lyrics without changing the input",()=>{
  const s=starter("soul");
  s.sections=[{...part("Verse","Bm7:1.5 E7:2.5 A/C#",0,2),lyric:"a line"},part("Hook","Amaj7",2)];
  const shifted=changeKey(s,"G");
  assert.equal(s.sections[0].chords,"Bm7:1.5 E7:2.5 A/C#");
  assert.equal(shifted.sections[0].chords,"Am7:1.5 D7:2.5 G/B");
  assert.equal(shifted.sections[0].lyric,"a line");
  const p=buildSong(shifted);
  assert.deepEqual(p.tracks.map(t=>t.clips.length),[2,2,1,1]);
  assert.equal(p.tracks[3].clips[0].startTick,16*PPQ);
  assert.equal(projectEndTick(p),20*PPQ);
  assert.notEqual(buildSong(s).id,buildSong(s).id);
});
test("Incomplete drafts can be recovered and corrected before export",()=>{
  const s=starter("folk");
  s.sections=[part("Verse","")];
  assert.equal(changeKey(s,"C").key,"C");
  assert.ok(readSketch(s));
  assert.throws(()=>buildSong(s),/Verse/);
  assert.equal(readSketch({...s,bpm:0}),undefined);
  assert.equal(readSketch({...s,style:"constructor"}),undefined);
  assert.equal(readSketch({...s,sections:[null]}),undefined);
  assert.equal(readSketch({...s,muted:[1,0,1,0]}),undefined);
  s.sections=[part("Verse","G ".repeat(33))];
  assert.throws(()=>buildSong(s),/32 chords/);
  s.sections=[part("Verse","G:32 ".repeat(13))];
  assert.throws(()=>buildSong(s),/128 bars/);
  s.sections=[part("Verse","G",0)];
  s.muted=[true,true,false,false];
  assert.throws(()=>buildSong(s),/Harmony/);
});
