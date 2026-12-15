import { LIMITS, PPQ, type Clip, type MidiClip, type Note, type Project } from "../storage/project.ts";
import type { TempoMap } from "../audio/tempo.ts";

// Intersect each event with a half-open slice. Sustains that cross the cut
// re-attack on the right so either half can be moved and played independently.
function crop<T extends {tick:number; durationTicks:number; frets?:number[]}>(events:T[], from:number, to:number):T[] {
  return events.flatMap(e=>{
    const start=Math.max(from,e.tick), end=Math.min(to,e.tick+e.durationTicks);
    if (end<=start) return [];
    const copy = {...e, tick:start-from, durationTicks:end-start};
    if (e.frets) copy.frets = [...e.frets];
    return [copy];
  });
}

export function splitClip(c:Clip, at:number, tempo:TempoMap, rightId:string):[Clip,Clip] {
  const cut=at-c.startTick;
  if(!Number.isInteger(at)||cut<=0||cut>=c.lengthTicks)
    throw Error("Click the ruler inside the selected clip to place the cut.");
  function slice(from:number,to:number,id:string):Clip {
    const placement={id,startTick:c.startTick+from,lengthTicks:to-from};
    switch(c.kind){
      case "midi": return {...c,...placement,notes:crop(c.notes,from,to)};
      case "chord": return {...c,...placement,chords:crop(c.chords,from,to)};
      case "audio": return {...c,...placement,offsetSeconds:c.offsetSeconds+tempo.secondsBetween(c.startTick,placement.startTick)};
    }
  }
  return [slice(0,cut,c.id),slice(cut,c.lengthTicks,rightId)];
}

// Called only on a draft project, which is validated before committing to history.
export function moveClip(p:Project, from:string, to:string, id:string, startTick:number) {
  const src=p.tracks.find(t=>t.id===from), dest=p.tracks.find(t=>t.id===to);
  if(!src||!dest||src.kind!==dest.kind)throw Error("Choose a track of the same type.");
  const index=src.clips.findIndex(c=>c.id===id);
  if(index<0)throw Error("Clip no longer exists.");
  const [clip]=src.clips.splice(index,1);
  dest.clips.push({...clip,startTick});
}

export function loopRange(start:number,end:number) {
  const startTick=Math.round(start*PPQ),endTick=Math.round(end*PPQ);
  if(!(startTick>=0&&endTick<=LIMITS.maxTick&&endTick-startTick>=PPQ/8))
    throw Error("Choose a loop of at least ⅛ quarter beat, starting at beat 0 or later.");
  return {startTick,endTick};
}

const order=(a:Note,b:Note)=>a.tick-b.tick||a.pitch-b.pitch;
export function editNote(c:MidiClip,index:number,changes:Partial<Note>):MidiClip {
  if(!c.notes[index]) throw Error("Choose a note first.");
  const n={...c.notes[index],...changes};
  if(![n.tick,n.velocity,n.durationTicks,n.pitch].every(Number.isInteger)||n.tick<0||
    n.durationTicks<1||n.tick+n.durationTicks>c.lengthTicks||n.velocity<1||n.velocity>127||n.pitch<0||n.pitch>127)
    throw Error("Keep the note inside the clip.");
  if(c.notes.some((x,i)=>i!==index&&x.pitch===n.pitch&&x.tick===n.tick))throw Error("That position already has a note.");
  const notes=c.notes.slice();
  notes[index]=n;
  return {...c,notes:notes.sort(order)};
}

// Quantize to alternating long and short sixteenths. Offsets are written to
// ordinary project events so playback, export and further editing all agree.
export function swingDrums(c:MidiClip,percent:number):MidiClip {
  if(!(percent>=50&&percent<=67))throw Error("Swing should be between 50% and 67%.");
  const step=PPQ/4,seen=new Set<string>();
  const notes=c.notes.map(n=>{
    const slot=Math.round(n.tick/step);
    const tick=slot*step+(slot%2 ? Math.round(step*(percent/50-1)) : 0);
    if(tick>=c.lengthTicks)return n;
    const key=n.pitch+":"+tick;
    if(seen.has(key))throw Error("Two hits would overlap. Spread the hits before applying swing.");
    seen.add(key);
    return {...n,tick,durationTicks:Math.min(n.durationTicks,c.lengthTicks-tick)};
  });
  return {...c,notes:notes.sort(order)};
}
