// Each section compiles into aligned, independently editable clips.
// Playback, MIDI export, and Studio all use the same validated project.
import { PPQ, newProject, parseProject, type Mode, type MidiClip, type Project } from "../storage/project.ts";
import { keyPrefersFlats, pitchClass, transpose, transposeChord } from "../theory/chords.ts";
import { voiceChord } from "../theory/voicing.ts";
import { chordClip, makeId, makeTrack, parseProgression } from "./editing.ts";

export const styles = {
  soul: { label:"Late-night soul", keys:"epiano", guitar:"guitar-jazz", bass:"bass-mute", beats:4,
    rhythm:[0,2,3,5,7], pick:[0,1,3,2,1], kick:[0,3,5], snare:[2,6], swing:32 },
  folk: { label:"Fingerstyle 6/8", keys:"piano-felt", guitar:"guitar-silk", bass:"bass-upright", beats:3,
    rhythm:[0,1,2,3,4,5], pick:[0,2,1,3,1,2], kick:[0,4], snare:[3], swing:0 },
  indie: { label:"Indie pop", keys:"pad", guitar:"guitar-clean", bass:"bass-picked", beats:4,
    rhythm:[0,1,3,4,6,7], pick:[0,2,1,3,2,1], kick:[0,4,5], snare:[2,6], swing:0 },
  funk: { label:"Muted funk", keys:"clavinet", guitar:"guitar-muted", bass:"bass", beats:4,
    rhythm:[1,2,4,5,7], pick:[2,1,0,2,3], kick:[0,3,4,7], snare:[2,6], swing:12 },
} as const;
export type Feel = keyof typeof styles;
export type Part = {name:string; chords:string; repeat:number; energy:number; lyric:string};
export type Sketch = {
  title:string; key:string; mode:Mode; bpm:number; style:Feel; sections:Part[];
  muted:boolean[];
};
export const part = (name:string, chords:string, energy=1, repeat=1): Part =>
  ({name, chords, energy, repeat, lyric:""});

export function starter(style:Feel): Sketch {
  const base = { style, title:"", muted:[false,false,false,false], mode:"major" as Mode };
  switch (style) {
    case "soul": return {...base,key:"A",bpm:78,sections:[
      part("Intro","Dmaj7 A/C#",0),
      part("Verse","Bm7 E7 Amaj7 E/G# F#m7 Dmaj7 Bm7 E7",1),
      part("Chorus","Dmaj7 E Amaj7 F#m7",2,2),
      part("Bridge","Bm7 Dm6 A/E E7",0),
      part("Final chorus","Dmaj7 E Amaj7 F#m7 Dmaj7 Dm6 A/E Amaj7",2)]};
    case "folk": return {...base,key:"G",bpm:84,sections:[
      part("Verse","G D/F# Em7 Cadd9 G/B Am7 Dsus4 D",0),
      part("Chorus","Cadd9 G/B Am7 D G Em7 Cadd9 G",1),
      part("Verse 2","G D/F# Em7 Cadd9",1,2),
      part("Final chorus","Cadd9 G/B Am7 D G Em7 Cadd9 G",2)]};
    case "indie": return {...base,key:"D",bpm:124,sections:[
      part("Verse","D A/C# Bm7 Gadd9",1,2),
      part("Pre-chorus","Em7 G Bm7 A",1),
      part("Chorus","G D A Bm7 G D A D",2),
      part("Outro","G Gm D",0)]};
    case "funk": return {...base,key:"E",mode:"minor",bpm:104,sections:[
      part("Intro","Em7 A7",0),
      part("Verse","Em7 A7 Em7 B7",1,2),
      part("Chorus","Cmaj7 D Em7 G/B",2,2),
      part("Break","Am7 B7",0),
      part("Final chorus","Cmaj7 D Em7 B7 Cmaj7 D Em7 Em7",2)]};
  }
}

export const keyNames = ["C","Db","D","Eb","E","F","F#","G","Ab","A","Bb","B"];
export function changeKey(sketch:Sketch,key:string):Sketch {
  const shift = pitchClass(key) - pitchClass(sketch.key);
  const flats = keyPrefersFlats(key, sketch.mode);
  return {...sketch,key,sections:sketch.sections.map(s=>({...s,
    chords:!s.chords.trim() ? "" : partTokens(s).map(token=>{
      const [symbol,time] = token.split(":");
      return transposeChord(symbol,shift,flats) + (time ? ":"+time : "");
    }).join(" ")}))};
}

export function colors(key:string,mode:Mode):[string,string][] {
  const root=(n:number)=>transpose(key,n,keyPrefersFlats(key,mode));
  return mode==="major" ? [
    [root(5)+"m","Minor iv · try resolving it to "+key+" for a bittersweet ending."],
    [root(10),"Flat VII · follow it with "+root(5)+" and "+key+" for a double plagal cadence."],
    [root(4)+"7","V of vi · pull toward "+root(9)+"m with a new leading tone."],
  ] : [
    [root(7)+"7","Major V7 · lean into the leading tone, then resolve to "+key+"m."],
    [root(5),"Major IV · bring out the raised sixth for a Dorian color."],
    [root(1),"Flat II · move down a half step to "+key+"m."],
  ];
}

export function readSketch(value:unknown):Sketch | undefined {
  const d=value as Sketch;
  if (!d || typeof d.title!=="string" || d.title.length>80 || !keyNames.includes(d.key)
    || !["major","minor"].includes(d.mode) || typeof d.style!=="string" || !Object.hasOwn(styles,d.style)
    || !Number.isInteger(d.bpm) || d.bpm<40 || d.bpm>220
    || !Array.isArray(d.muted) || d.muted.length!==4 || d.muted.some(x=>typeof x!=="boolean")
    || !Array.isArray(d.sections) || d.sections.length<1 || d.sections.length>24
    || d.sections.some(s=>!s || typeof s.name!=="string" || s.name.length>40 ||
      typeof s.chords!=="string" || s.chords.length>512 || typeof s.lyric!=="string" || s.lyric.length>4000
      || ![1,2,3,4].includes(s.repeat) || ![0,1,2].includes(s.energy))) return;
  return d;
}

export function partTokens(s:Part) {
  const tokens=parseProgression(s.chords);
  if (tokens.length>32) throw Error("Use up to 32 chords per section. Split longer ideas into two sections.");
  return tokens;
}

export function buildSong(sketch:Sketch):Project {
  if (!readSketch(sketch)) throw Error("Check the tempo and section settings.");
  if (sketch.muted.every(Boolean)) throw Error("Turn on at least one track to hear the arrangement.");
  const song = newProject(makeId(), sketch.title.trim() || "New arrangement");
  const feel=styles[sketch.style];
  song.key=sketch.key;
  song.mode=sketch.mode;
  song.tempoMap[0].bpm=sketch.bpm;
  if (feel.beats===3) song.timeSignatures=[{tick:0,numerator:6,denominator:8}];
  const bar=feel.beats*PPQ, eighth=PPQ/2;
  const layers=[
    makeTrack("chord",0,undefined,{name:"Harmony",instrument:feel.keys}),
    makeTrack("midi",1,undefined,{name:"Picked guitar",instrument:feel.guitar}),
    makeTrack("midi",2,undefined,{name:"Bass",instrument:feel.bass}),
    makeTrack("drum",3,undefined,{name:"Drums",instrument:"drums"}),
  ];
  layers.forEach((t,i)=>{t.gainDb=[-11,-6,-7,-8][i];t.mute=sketch.muted[i]});
  layers[1].pan=.18;
  layers[0].pan=-.12;
  song.tracks=layers;
  let start=0;
  for (const [index,s] of sketch.sections.entries()) {
    const title=s.name.trim() || "Section "+(index+1);
    let tokens:string[];
    try { tokens=partTokens(s); }
    catch(e) { throw Error(title+" · "+(e as Error).message); }
    const harmony=chordClip(Array.from({length:s.repeat},()=>tokens).flat(), feel.beats, start);
    harmony.section=title;
    const len=harmony.lengthTicks;
    if (start+len>128*bar) throw Error("The arrangement exceeds 128 bars. Reduce a repeat or shorten a section.");
    layers[0].clips.push(harmony);
    const midiPart=(i:number)=>{
      const c:MidiClip={kind:"midi",id:makeId(),startTick:start,lengthTicks:len,notes:[]};
      const track=layers[i];
      return {add(tick:number,pitch:number,duration:number,velocity:number) {
        if (tick>=len || duration<1) return;
        c.notes.push({tick,pitch,durationTicks:Math.min(Math.round(duration),len-tick),velocity});
      },finish() { if(c.notes.length) track.clips.push(c); }};
    };
    const pick=midiPart(1),bass=midiPart(2),drums=midiPart(3);
    const {energy}=s;
    for (const ch of harmony.chords) {
      const {pad,bass:root}=voiceChord(ch.symbol);
      const end=ch.tick+ch.durationTicks;
      for (let cycle=ch.tick;cycle<end;cycle+=bar) {
        feel.rhythm.forEach((offset,k)=>{
          if (!energy && k%2) return;
          const t=cycle+offset*eighth+(offset%2?feel.swing:0);
          const pitch=pad[feel.pick[k]%pad.length];
          pick.add(t,pitch,Math.min(end-t,sketch.style==="funk"?124:344), (k?53:68)+energy*9);
        });
        if (energy) {
          bass.add(cycle,root,Math.min(end-cycle,energy===2?PPQ*1.35:bar*.7),82+energy*6);
          if(energy===2){
            const off=cycle+(feel.beats===3?3:4)*eighth;
            bass.add(off,root+12,Math.min(end-off,PPQ*.75),74);
            const last=cycle+bar-eighth+feel.swing;
            bass.add(last,root,Math.min(end-last,150),65);
          }
        }
      }
    }
    if(energy) for(let t=0,i=0;t<len;t+=eighth,i++){
      const step=i%(feel.beats*2);
      const when=t+(step%2?feel.swing:0);
      const on=(seq:readonly number[])=>seq.includes(step);
      if (energy===2 || step%2===0) drums.add(when,energy===2 && step===feel.beats*2-1?46:42,90,step%2?44:60);
      if(on(feel.kick) && (energy===2 || step%2===0)) drums.add(when,36,130,step===0?103:80);
      if(on(feel.snare)) drums.add(when,energy===1?37:38,122,energy===1?66:93);
      if(energy===2 && i===0) drums.add(when,49,200,70);
    }
    pick.finish(); bass.finish(); drums.finish();
    start+=len;
  }
  if(!layers.some(t=>!t.mute && t.clips.length)) throw Error("Turn on Harmony or Guitar for stripped sections.");
  return parseProject(song);
}
