import test from "node:test";
import assert from "node:assert/strict";
import { TempoMap } from "../src/audio/tempo.ts";
import { parseProject, type MidiClip } from "../src/storage/project.ts";
import { chordClip, makeTrack, starterProject } from "../src/studio/editing.ts";
import { editNote, loopRange, moveClip, splitClip, swingDrums } from "../src/studio/arrange.ts";
import { renderRoll } from "../src/studio/roll.ts";

const tempo=new TempoMap([{tick:0,bpm:60},{tick:960,bpm:120}]);
const midi:MidiClip={kind:"midi",startTick:480,lengthTicks:960,id:"m",notes:[
  {tick:0,durationTicks:480,pitch:50,velocity:70},
  {tick:120,durationTicks:480,pitch:51,velocity:90},
  {tick:480,durationTicks:120,pitch:52,velocity:111},
]};

test("split intersects sustained notes, preserving exact boundary events once",()=>{
  const [a,b]=splitClip(midi,960,tempo,"new");
  assert.ok(a.kind==="midi"&&b.kind==="midi");
  assert.deepEqual(a.notes.map(n=>[n.pitch,n.tick,n.durationTicks]),[[50,0,480],[51,120,360]]);
  assert.deepEqual(b.notes.map(n=>[n.pitch,n.tick,n.durationTicks]),[[51,0,120],[52,0,120]]);
  assert.equal(b.id,"new");assert.equal(b.startTick,960);
  assert.throws(()=>splitClip(midi,480,tempo,"new"));
  assert.throws(()=>splitClip(midi,1440,tempo,"new"));
  assert.equal(midi.notes[1].durationTicks,480);
});
test("split retains slash symbols and variable harmonic rhythm",()=>{
  const c=chordClip(["A/E:1","Dm7:3"],4,480,"harm");
  const [a,b]=splitClip(c,720,tempo,"right");
  assert.ok(a.kind==="chord"&&b.kind==="chord");
  assert.equal(a.lengthTicks,240);assert.equal(a.chords[0].durationTicks,240);
  assert.deepEqual(b.chords,[{symbol:"A/E",tick:0,durationTicks:240},{symbol:"Dm7",tick:240,durationTicks:1440}]);
});
test("split keeps audio reference and measures offset across tempo change",()=>{
  const [a,b]=splitClip({id:"a",kind:"audio",startTick:480,lengthTicks:1920,offsetSeconds:.25,audioId:"take"},1440,tempo,"b");
  assert.ok(a.kind==="audio"&&b.kind==="audio");
  assert.equal(b.audioId,a.audioId);assert.equal(b.offsetSeconds,1.75);
});
test("move transfers ownership once and refuses incompatible tracks",()=>{
  const p=starterProject("test",false);
  p.tracks[1].clips.push(midi);
  p.tracks.push(makeTrack("midi",3,"dest"));
  const src=p.tracks[1].id;
  assert.throws(()=>moveClip(p,src,p.tracks[2].id,"m",100));
  moveClip(p,src,"dest","m",960);
  assert.deepEqual(p.tracks[1].clips,[]);
  assert.equal(parseProject(p).tracks[3].clips[0].startTick,960);
});
test("manual loops convert beats to ticks and reject degenerate spans",()=>{
  assert.deepEqual(loopRange(.5,3),{startTick:240,endTick:1440});
  for(const n of [0,.001,-1,NaN,Infinity])assert.throws(()=>loopRange(0,n));
});
test("note move, resize and velocity are immutable and reject collisions and invalid bounds",()=>{
  const n=editNote(midi,1,{pitch:57,tick:600,durationTicks:360,velocity:67});
  assert.equal(n.notes.at(-1)?.pitch,57);assert.equal(n.notes.at(-1)?.velocity,67);
  assert.equal(midi.notes[1].pitch,51);
  assert.throws(()=>editNote(midi,1,{pitch:50,tick:0}));
  assert.throws(()=>editNote(midi,1,{durationTicks:900}));
  assert.throws(()=>editNote(midi,1,{velocity:128}));
});
test("swing is editable in the grid, clips at boundaries and never compounds",()=>{
  const c=swingDrums(midi,60);
  assert.deepEqual(c.notes.map(n=>n.tick),[0,144,480]);
  assert.deepEqual(swingDrums(c,60),c);
  assert.deepEqual(swingDrums(c,50),midi);
  const text=renderRoll({clip:{...c,notes:c.notes.map(n=>({...n,pitch:36}))},track:makeTrack("drum",2),step:120,page:0,octave:3,length:2,velocity:90});
  assert.match(text,/data-note="0"/);assert.match(text,/data-act="swing"/);
  const tail=swingDrums({...midi,notes:[{...midi.notes[0],tick:840,durationTicks:120}]},60);
  assert.equal(tail.notes[0].durationTicks,96);
});
