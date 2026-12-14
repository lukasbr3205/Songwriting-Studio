import { PPQ, parseProject, bpmAt, type Project, type Track, type Clip, type ChordClip, type MidiClip, type Mode } from "../storage/project.ts";
import { IndexedDbProjectStore } from "../storage/db.ts";
import { TempoMap, MeterMap } from "../audio/tempo.ts";
import { Transport } from "../audio/transport.ts";
import { WebAudioSink } from "../audio/webAudioSink.ts";
import { projectEventProvider, projectEndTick } from "../audio/events.ts";
import { lessons } from "./lessons.ts";
import { starterProject, makeTrack, makeId, PALETTE, parseProgression, chordClip, diatonicSymbols, shiftChordClip, resizeClip, toggleNote, chordDraft, transposeDraft, progressionPreview } from "./editing.ts";

const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const esc=(v:unknown)=>String(v).replace(/[&<>"']/g,c=>(({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" } as Record<string,string>)[c]??c));
const opt=(v:string|number,label:string|number,selected:boolean)=>'<option value="'+esc(v)+'"'+(selected?' selected':'')+'>'+esc(label)+'</option>';
const button=(a:string,label:string,attrs="")=>'<button data-act="'+a+'" '+attrs+'>'+label+'</button>';
const dat=(name:string,value:string|number)=>' data-'+name+'="'+esc(value)+'"';
const clamp=(x:number,min:number,max:number)=>Math.max(min,Math.min(max,x));
const pitchName=(p:number)=>["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"][p%12]+(Math.floor(p/12)-1);
const keys=["C","Db","D","Eb","E","F","F#","Gb","G","Ab","A","Bb","B"];
let project=starterProject(), view:"studio"|"lessons"|"journal"="studio";
let trackId=project.tracks[0].id, clipId=project.tracks[0].clips[0]?.id??"";
let draft="D G Bm7 A", beats=4, sevenths=false, zoom=80, gridStep=120, octave=4, page=0, velocity=88, noteSteps=1;
let selectedLesson="", category="All", query="", timerEnd=0, timerLesson="";
let dirty=false, undo:Project[]=[],redo:Project[]=[];
let transport:Transport|undefined,sink:WebAudioSink|undefined,loop=false,click=false,seekTick=0,starting=false;
let db:IndexedDbProjectStore|undefined;
let drag:{id:string;track:string;pointerX:number;offsetTicks:number}|undefined;
try{db=new IndexedDbProjectStore()}catch{ /* shown on save/open */ }

function localGet<T>(key:string,fallback:T):T {try{return JSON.parse(localStorage.getItem(key)??"null")??fallback}catch{return fallback}}
function localSet(key:string,value:unknown){try{localStorage.setItem(key,JSON.stringify(value))}catch{status("Browser storage is unavailable. Export project backups.",true)}}
type LessonProgress={done:number[];notes:string};
let progress=localGet<Record<string,LessonProgress>>("pr-lessons-v1",{});
let journals=localGet<Record<string,string>>("pr-journal-v1",{});
const lp=(id:string)=>progress[id]??(progress[id]={done:[],notes:""});
const saveProgress=()=>localSet("pr-lessons-v1",progress);
function status(s:string,error=false){$("status").textContent=s;$("status").classList.toggle("error",error)}
function fail(e:unknown){status(e instanceof Error?e.message:String(e),true)}
function track(){return project.tracks.find(t=>t.id===trackId)}
function clip(){return track()?.clips.find(c=>c.id===clipId)}
function meter(){return new MeterMap(project.timeSignatures)}
function endTick(){return projectEndTick(project)}
function tick(){return transport?.positionTick()??seekTick}
function selectedRange(){const c=clip();return c?{startTick:c.startTick,endTick:c.startTick+c.lengthTicks}:{startTick:0,endTick:Math.max(PPQ*4,endTick())}}
function barStart(t:number){const m=meter();return m.tickOfBar(m.barBeatAt(Math.max(0,t)).bar)}
function nextBar(t:number){const m=meter();const b=m.barBeatAt(t).bar;return m.tickOfBar(b)+(m.tickOfBar(b)===t?0:m.tickOfBar(b+1)-m.tickOfBar(b))}
function snap(t:number){return Math.max(0,Math.round(t/gridStep)*gridStep)}
function setSelection(tid:string,cid=""){trackId=tid;clipId=cid;page=0;const c=clip();if(c?.kind==="chord"){beats=c.chords[0]?.durationTicks/PPQ||4;draft=chordDraft(c,beats)}updateLoop()}
function repairSelection(){if(!track()){trackId=project.tracks[0]?.id??"";clipId=""}if(!clip())clipId=""}
function updateLoop(){if(!transport)return;const r=selectedRange();transport.setLoop(loop?r:null);if(loop&&(tick()<r.startTick||tick()>=r.endTick))seek(r.startTick)}
function seek(t:number){seekTick=Math.max(0,t);transport?.seek(seekTick);renderTransport()}
function sync(old?:Project){
  if(!transport)return;
  if(!old||JSON.stringify(old.tempoMap)!==JSON.stringify(project.tempoMap))transport.setTempoMap(new TempoMap(project.tempoMap));
  if(!old||JSON.stringify(old.timeSignatures)!==JSON.stringify(project.timeSignatures))transport.setMeterMap(meter());
  transport.setProvider(projectEventProvider(project));
  transport.setEndTick(Math.max(1,endTick()));
  if(!loop&&tick()>endTick())seek(0);
  updateLoop();
}
function replace(p:Project,message:string){
  const checked=parseProject(p);const old=project;
  undo.push(structuredClone(project));if(undo.length>80)undo.shift();redo=[];project=checked;dirty=true;
  repairSelection();sync(old);render();status(message+" · Unsaved");
}
function change(fn:(p:Project)=>void,message:string){const p=structuredClone(project);fn(p);replace(p,message)}
function editTrack(tid:string,fn:(t:Track)=>void,message:string){change(p=>{const t=p.tracks.find(t=>t.id===tid);if(!t)throw Error("Track not found");fn(t)},message)}
function editClip(fn:(c:Clip)=>Clip,message:string){const c=clip(),t=track();if(!c||!t)throw Error("Select a clip first.");editTrack(t.id,tr=>{tr.clips=tr.clips.map(x=>x.id===c.id?fn(x):x)},message)}
function load(p:Project){transport?.stop();project=parseProject(p);undo=[];redo=[];dirty=false;seekTick=0;setSelection(project.tracks[0]?.id??"",project.tracks[0]?.clips[0]?.id??"");sync();render();status("Opened "+project.name)}
function history(back:boolean){const from=back?undo:redo,to=back?redo:undo;const p=from.pop();if(!p)return;to.push(structuredClone(project));const old=project;project=p;dirty=true;repairSelection();const c=clip();if(c?.kind==="chord"){beats=c.chords[0]?.durationTicks/PPQ||4;draft=chordDraft(c,beats)}sync(old);render();status(back?"Undo · Unsaved":"Redo · Unsaved")}
function switchView(v:typeof view){view=v;render()}
async function play(){
  if(starting)return;
  starting=true;
  try {
  if(!transport){
    const ctx=new AudioContext();sink=new WebAudioSink(ctx);await sink.resume();
    transport=new Transport({clock:()=>ctx.currentTime,sink,tempoMap:new TempoMap(project.tempoMap),meterMap:meter(),provider:projectEventProvider(project),onStateChange:()=>renderTransport()});
    transport.setEndTick(Math.max(1,endTick()));transport.setMetronome(click);transport.seek(seekTick);updateLoop();
  }else await sink?.resume();
  if(transport.state==="playing"){transport.pause();status("Paused");return}
  if(endTick()===0&&!click)throw Error("Add a chord or MIDI clip first, or turn on the metronome.");
  if(loop){const r=selectedRange();if(tick()<r.startTick||tick()>=r.endTick)seek(r.startTick)}
  else if(tick()>=endTick()&&endTick()>0)seek(0);
  transport.setEndTick(endTick()>0?endTick():PPQ*16);transport.play();status("Playing");
  } finally { starting=false; }
}
function renderTransport(){
  const t=tick(),b=meter().barBeatAt(t);
  $("position").textContent=String(b.bar).padStart(3,"0")+" : "+String(b.beat).padStart(2,"0");
  $("play").textContent=transport?.state==="playing"?"Ⅱ Pause":"▶ Play";
  const ph=document.querySelectorAll<HTMLElement>(".playhead");ph.forEach(x=>{x.style.left=(t/PPQ*zoom)+"px";x.hidden=t/PPQ*zoom>Number(x.parentElement?.dataset.width??0)});
}
function setHeader(){
  const p=$<HTMLInputElement>("project-name");if(document.activeElement!==p)p.value=project.name;
  const b=$<HTMLInputElement>("bpm");if(document.activeElement!==b)b.value=String(bpmAt(project,0));
  $("key-display").textContent=project.key+" "+project.mode+(dirty?" •":"");
  document.querySelectorAll<HTMLButtonElement>("[data-view]").forEach(x=>{x.classList.toggle("active",x.dataset.view===view);if(x.dataset.view===view)x.setAttribute("aria-current","page");else x.removeAttribute("aria-current")});
  document.querySelector('[data-act="loop"]')?.setAttribute("aria-pressed",String(loop));
  document.querySelector('[data-act="click"]')?.setAttribute("aria-pressed",String(click));
  document.querySelector<HTMLButtonElement>('[data-act="undo"]')!.disabled=!undo.length;
  document.querySelector<HTMLButtonElement>('[data-act="redo"]')!.disabled=!redo.length;
  renderTransport();
}
function trackLabel(t:Track){return t.kind==="chord"?"Chord instrument":t.kind==="drum"?"Drum instrument":t.kind==="audio"?"Audio reference · playback pending":"MIDI instrument"}
function renderTimeline(){
  const m=meter(),bars=Math.min(128,Math.max(8,m.barBeatAt(Math.max(0,endTick()-1)).bar+2,m.barBeatAt(tick()).bar+2));
  const width=m.tickOfBar(bars+1)/PPQ*zoom;
  const marks=Array.from({length:bars},(_,i)=>'<span class="bar-label" style="left:'+m.tickOfBar(i+1)/PPQ*zoom+'px">'+(i+1)+'</span>').join("");
  const lines=Array.from({length:bars},(_,i)=>'<span class="barline" style="left:'+m.tickOfBar(i+1)/PPQ*zoom+'px"></span>').join("");
  const lanes=project.tracks.map((t,i)=>{
    const selected=t.id===trackId,attrs=dat("track",t.id);
    const color=t.color??PALETTE[i%PALETTE.length];
    const clips=t.clips.map(c=>{
      const label=c.kind==="chord"?c.chords.map(ch=>ch.symbol).join(" · "):c.kind==="midi"? (t.kind==="drum"?"Drum pattern":"MIDI region"):"Audio reference";
      const detail=c.kind==="midi"?c.notes.length+" notes":c.kind==="chord"?c.chords.length+" chords":"Playback pending";
      const preview=c.kind==="midi"?'<span class="clip-preview" aria-hidden="true">'+c.notes.slice(0,500).map(n=>'<i style="left:'+100*n.tick/c.lengthTicks+'%;width:'+Math.max(.5,100*n.durationTicks/c.lengthTicks)+'%;bottom:'+(n.pitch%24)/23*80+'%"></i>').join("")+'</span>':c.kind==="chord"?'<span class="clip-preview chord-mini" aria-hidden="true">'+c.chords.map(n=>'<i style="left:'+100*n.tick/c.lengthTicks+'%;width:'+100*n.durationTicks/c.lengthTicks+'%"></i>').join("")+'</span>':"";
      return '<button draggable="true" class="clip '+(selected&&c.id===clipId?"selected":"")+'" data-act="select-clip"'+attrs+dat("clip",c.id)+' style="--clip-color:'+color+';left:'+c.startTick/PPQ*zoom+'px;width:'+Math.max(12,c.lengthTicks/PPQ*zoom-2)+'px" title="'+esc(label)+'">'+esc(label)+'<small>'+esc(detail)+'</small>'+preview+'</button>';
    }).join("");
    return '<div class="track-head '+(selected?"selected":"")+'"><strong>'+esc(t.name)+'</strong><small>'+esc(trackLabel(t))+'</small><div class="inline">'+button("select-track","Select",attrs)+button("mute","M",attrs+' aria-label="Mute '+esc(t.name)+'" aria-pressed="'+t.mute+'"')+button("solo","S",attrs+' aria-label="Solo '+esc(t.name)+'" aria-pressed="'+t.solo+'"')+'</div></div><div class="lane"'+attrs+' data-width="'+width+'" style="width:'+width+'px">'+lines+clips+'<div class="playhead"></div></div>';
  }).join("");
  return '<div class="timeline-scroll" id="timeline-scroll"><div class="timeline"><div class="track-head ruler-head">Tracks / bars</div><div class="ruler" data-width="'+width+'" style="width:'+width+'px">'+marks+'<div class="playhead"></div></div>'+lanes+'</div></div>'+(bars===128?'<p class="meter-note">Timeline preview is limited to the first 128 bars. Use the clip position field for later material.</p>':"");
}
function renderChords(){
  let options:string[]=[];try{options=diatonicSymbols(project,sevenths)}catch(e){/* unusual imported key */}
  let info="";try{info=progressionPreview(draft)}catch{info="Enter valid chord symbols to see their notes."}
  return '<section class="panel"><div class="heading"><h2>Harmony lab</h2><span class="tag">Your chords</span></div><p>Choose any progression, or start from a suggestion. One chord is enough.</p><div class="fields"><div class="inline"><label>Key <select id="key">'+[...new Set([...keys,project.key])].map(k=>opt(k,k,k===project.key)).join("")+'</select></label><label>Mode <select id="mode">'+["major","minor"].map(v=>opt(v,v,v===project.mode)).join("")+'</select></label></div><label><span><input type="checkbox" id="sevenths" '+(sevenths?"checked":"")+'> Show diatonic sevenths</span></label><div class="chord-options">'+options.map(s=>button("append-chord",esc(s),dat("symbol",s))).join("")+'</div><label>Chord sequence <textarea id="chord-draft" class="chord-entry" rows="2" placeholder="Am7:2 D9:2 Gmaj7:4">'+esc(draft)+'</textarea></label><div id="chord-preview" class="note-preview">'+esc(info)+'</div><label>Default beats per chord <select id="chord-beats">'+[...new Set([1,2,3,4,6,8,beats])].sort((a,b)=>a-b).map(n=>opt(n,n,n===beats)).join("")+'</select></label><div class="chord-options">'+[["Soul","Dm7 G7 Cmaj7"],["Minor","Am F Dm E7"],["Open","D A/C# Bm7 Gadd9"],["Two chords","Em7 A7"],["Borrowed","C F Fm C"],["Blank",""]].map(([label,s])=>button("preset",label,dat("symbol",s))).join("")+'</div>'+button("apply-chords",clip()?.kind==="chord"?"Update selected chord clip":"Add chord clip",'class="primary"')+button("append-clip","Add as new clip at end")+'<div class="inline">'+button("transpose","−1 semitone",dat("amount",-1))+button("transpose","+1 semitone",dat("amount",1))+'</div><small>Use chord:beats for uneven changes (Am7:2 D9:2 Gmaj7:4). Key/mode changes the palette. Transpose applies to the selected chord clip, or the draft when no chord clip is selected. Other tracks stay unchanged.</small></div></section>';
}
function renderEditor(){
  const t=track(),c=clip();if(!t)return '<section class="panel"><h2>Clip editor</h2><p>Add a track to start arranging.</p></section>';
  let controls='<div class="inline"><label>Track name <input id="track-name" maxlength="200" value="'+esc(t.name)+'"></label>';
  if(t.kind!=="audio"&&t.kind!=="drum")controls+='<label>Sound <select id="instrument">'+[...new Set(["piano","pad","bass",t.instrument])].map(v=>opt(v,v,v===t.instrument)).join("")+'</select></label>';
  controls+=button("delete-track","Delete track",'class="danger"')+'</div>';
  if(!c)return '<section class="panel"><div class="heading"><h2>Track inspector</h2>'+button("add-clip","+ New clip")+'</div>'+controls+'<p>Select an existing clip or create one at the playhead.</p></section>';
  controls+='<div class="inline"><label>Start (quarter beats) <input id="clip-start" type="number" step="0.25" min="0" value="'+c.startTick/PPQ+'"></label><label>Length (quarter beats) <input id="clip-length" type="number" min="0.25" step="0.25" value="'+c.lengthTicks/PPQ+'"></label>'+button("duplicate","Duplicate")+button("delete-clip","Delete clip",'class="danger"')+'</div>';
  let body="";
  if(c.kind==="chord")body='<p>Edit the chord sequence in Harmony lab, or drag this clip in the timeline. Chords are stored as editable symbols.</p><div class="note-preview">'+esc(c.chords.map(ch=>ch.symbol+" ("+ch.durationTicks/PPQ+" beats)").join(" · "))+'</div>';
  if(c.kind==="audio")body='<p>Audio metadata is retained, but recording and audio-clip playback are not implemented in this preview.</p>';
  if(c.kind==="midi"){
    const isDrum=t.kind==="drum";
    const rows=isDrum?[[36,"Kick"],[38,"Snare"],[42,"Closed hat"],[46,"Open hat"],[49,"Crash"],[45,"Tom"]] as [number,string][]:Array.from({length:24},(_,i)=>{const p=(octave+1)*12+23-i;return [p,pitchName(p)] as [number,string]});
    const count=Math.ceil(c.lengthTicks/gridStep),pages=Math.max(1,Math.ceil(count/16));page=clamp(page,0,pages-1);
    let cells='<span class="pitch">Note</span>'+Array.from({length:16},(_,s)=>'<span class="stepnum">'+(page*16+s+1)+'</span>').join("");
    for(const [p,label] of rows){cells+='<span class="pitch">'+esc(label)+'</span>';
      for(let s=0;s<16;s++){
        const tick=(page*16+s)*gridStep,on=c.notes.some(n=>n.pitch===p&&n.tick===tick);
        const held=c.notes.some(n=>n.pitch===p&&n.tick<tick&&n.tick+n.durationTicks>tick);
        cells+='<button data-act="note"'+dat("pitch",p)+dat("tick",tick)+' class="'+(on||held?"on ":"")+(s%(PPQ/gridStep)===0?"beat":"")+'" aria-label="'+esc(label+" step "+(page*16+s+1)+(on?" on":held?" held":" off"))+'" aria-pressed="'+on+'" '+(tick>=c.lengthTicks?"disabled":"")+'>'+(on?"●":held?"━":"")+'</button>';
      }
    }
    body='<div class="inline"><label>Grid <select id="grid">'+[[120,"1/16"],[240,"1/8"],[480,"1/4"]].map(([n,l])=>opt(n,l,gridStep===n)).join("")+'</select></label>'+(!isDrum?'<label>Octave <select id="octave">'+[0,1,2,3,4,5,6,7].map(n=>opt(n,n,octave===n)).join("")+'</select></label>':"")+'<label>Note length <select id="note-length">'+[1,2,4,8].map(n=>opt(n,n+" steps",n===noteSteps)).join("")+'</select></label><label>Velocity <input id="velocity" type="number" min="1" max="127" value="'+velocity+'"></label>'+button("page","‹",dat("amount",-1)+(page===0?" disabled":""))+'<span class="tag">'+(page+1)+' / '+pages+'</span>'+button("page","›",dat("amount",1)+(page===pages-1?" disabled":""))+'</div><p class="meter-note">Click to toggle notes at grid positions. Existing off-grid notes are preserved. '+c.notes.length+' notes total.</p><div class="roll-wrap"><div class="roll" style="grid-template-columns:92px repeat(16,minmax(24px,1fr))">'+cells+'</div></div>';
  }
  return '<section class="panel"><div class="heading"><h2>'+(c.kind==="midi"?(t.kind==="drum"?"Drum sequencer":"Piano roll"):"Clip inspector")+'</h2><span class="tag">'+esc(t.name)+'</span></div>'+controls+body+'</section>';
}
function renderMixer(){
  return '<section class="panel"><div class="heading"><h2>Mixer</h2><small>Gain / pan · mute / solo</small></div><div class="mixer">'+project.tracks.map((t,i)=>'<div class="channel" style="--clip-color:'+(t.color??PALETTE[i%PALETTE.length])+'"><strong>'+esc(t.name)+'</strong><small>'+esc(t.instrument)+'</small><label>Gain <output>'+t.gainDb+' dB</output><input type="range" min="-60" max="12" step="1" value="'+t.gainDb+'" data-mix="gainDb"'+dat("track",t.id)+' aria-label="'+esc(t.name+" gain")+'"></label><label>Pan <output>'+t.pan.toFixed(1)+'</output><input type="range" min="-1" max="1" step=".1" value="'+t.pan+'" data-mix="pan"'+dat("track",t.id)+' aria-label="'+esc(t.name+" pan")+'"></label><div class="inline">'+button("mute","Mute",dat("track",t.id)+' aria-pressed="'+t.mute+'"')+button("solo","Solo",dat("track",t.id)+' aria-pressed="'+t.solo+'"')+'</div></div>').join("")+'</div></section>';
}
function renderStudio(){
  return '<div class="heading"><div><h1>Arrangement</h1><p>Build sections, edit clips, and listen to your song in context.</p></div><span class="tag">Space · Play / pause</span></div><div class="workspace"><div class="stack"><section class="panel"><div class="heading"><h2>Timeline</h2><div class="actions">'+button("add-track","+ Chords",dat("kind","chord"))+button("add-track","+ MIDI",dat("kind","midi"))+button("add-track","+ Drums",dat("kind","drum"))+'</div></div><div class="inline">'+button("add-clip","+ Clip at playhead")+button("zoom","− Zoom",dat("amount",-20))+button("zoom","+ Zoom",dat("amount",20))+'<span class="meter-note">Click ruler to seek · drag clips on their track · loop selected clip or song</span></div>'+renderTimeline()+'</section>'+renderEditor()+renderMixer()+'</div><aside class="stack">'+renderChords()+'<section class="panel"><h2>Practice mode</h2><p>Load a lesson or use your own chords. The transport stays available when you switch views.</p>'+button("lessons","Browse 22 lessons",'class="primary"')+'</section></aside></div>';
}
function renderLessons(){
  const n=lessons.filter(l=>lp(l.id).done.length===l.steps.length).length;
  if(!selectedLesson)return '<div class="heading"><div><h1>Lesson library</h1><p>25-minute guided sessions · Choose any topic or use your own song.</p></div><span class="tag">'+n+' / '+lessons.length+' completed</span></div><div class="progress"><div style="width:'+100*n/lessons.length+'%"></div></div><div class="lesson-filter"><input id="lesson-search" placeholder="Search lessons" aria-label="Search lessons" value="'+esc(query)+'"><select id="lesson-category">'+["All",...new Set(lessons.map(l=>l.category))].map(c=>opt(c,c,c===category)).join("")+'</select></div><div class="catalog" id="catalog">'+catalog()+'</div>';
  const l=lessons.find(x=>x.id===selectedLesson);if(!l){selectedLesson="";return renderLessons()}const p=lp(l.id);
  return '<div class="heading">'+button("lesson-back","‹ All lessons")+'<span class="tag">'+esc(l.category+" · "+l.level+" · 25 min")+'</span></div><h1>'+esc(l.title)+'</h1><p>'+esc(l.goal)+'</p><div class="lesson-layout"><section class="panel"><div class="heading"><h2>Practice session</h2><span id="lesson-timer" class="readout">25:00</span>'+button("timer",timerLesson===l.id&&timerEnd>Date.now()?"Reset timer":"Start 25 min",dat("lesson",l.id))+'</div><div class="progress"><div style="width:'+100*p.done.length/l.steps.length+'%"></div></div>'+l.steps.map((s,i)=>'<label class="lesson-step"><input type="checkbox" data-lesson-step="'+i+'" '+(p.done.includes(i)?"checked":"")+'><div><small>Step '+(i+1)+' · '+s.minutes+' min</small><p>'+esc(s.text)+'</p></div></label>').join("")+'<h3 style="margin-top:15px">Your deliverable</h3><p class="hint">'+esc(l.deliverable)+'</p><label>Reflection / lyrics / what you heard<textarea id="lesson-notes" placeholder="Write what changed and why…">'+esc(p.notes)+'</textarea></label>'+button("lesson-complete",p.done.length===l.steps.length?"Completed ✓":"Mark all steps complete",'class="primary"')+'</section><aside class="stack"><section class="panel"><h2>Practice accompaniment</h2><p>Use your own progression, or add the suggested example as a new clip at the end of the current project.</p>'+(l.progression?'<div class="note-preview">'+esc(l.progression)+'</div>'+button("lesson-example","Add example to arrangement",dat("lesson",l.id)):"")+' '+button("studio","Open my arrangement")+'</section><section class="panel"><h2>Video reference</h2><h3>'+esc(l.video.title)+'</h3><p>'+esc(l.video.teacher)+'</p><p>'+esc(l.video.watch)+'</p><a href="'+esc(l.video.url)+'" target="_blank" rel="noopener noreferrer">Watch on YouTube ↗</a><p class="meter-note">Use the suggested excerpt within the first step or watch the full video separately. The 25 minutes are practice time, not the full video's runtime.</p></section></aside></div>';
}
function catalog(){return lessons.filter(l=>(category==="All"||l.category===category)&&[l.title,l.category,l.goal,l.level].join(" ").toLowerCase().includes(query.toLowerCase())).map(l=>'<article class="lesson-card"><div class="meta">'+esc(l.category+" / "+l.level)+'</div><h3>'+esc(l.title)+'</h3><p>'+esc(l.goal)+'</p><small>25 min · '+lp(l.id).done.length+'/'+l.steps.length+' steps</small>'+button("lesson-open",lp(l.id).done.length?"Resume lesson":"Start lesson",dat("lesson",l.id)+' class="primary"')+'</article>').join("")||'<p>No lessons match your search.</p>'}
function renderJournal(){return '<section class="panel"><h1>Songbook</h1><p>Lyrics, ideas, arrangement notes and reflections for '+esc(project.name)+'. Saved in this browser.</p><textarea id="journal" rows="18" placeholder="Title / verse / chorus / next steps…">'+esc(journals[project.id]??"")+'</textarea><div class="actions">'+button("export-journal","Export notes")+'</div><p class="meter-note">Songbook notes are separate from the project JSON. Export them for backup.</p></section>'}
function render(){
  const scroll=$("timeline-scroll")?.scrollLeft??0;
  $("main").innerHTML=view==="studio"?renderStudio():view==="lessons"?renderLessons():renderJournal();
  if($("timeline-scroll"))$("timeline-scroll").scrollLeft=scroll;setHeader();renderTimer();
}
function renderTimer(){const x=$("lesson-timer");if(!x)return;const seconds=timerLesson===selectedLesson&&timerEnd?Math.max(0,Math.ceil((timerEnd-Date.now())/1000)):1500;x.textContent=String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0")}
function addChords(symbols:string[],append:boolean){
  const c=clip(),t=track();let target=t?.kind==="chord"?t:project.tracks.find(x=>x.kind==="chord");
  if(!append&&c?.kind==="chord"&&t){editClip(()=>chordClip(symbols,beats,c.startTick,c.id),"Updated chord progression");return}
  const start=append?nextBar(endTick()):barStart(tick());const newC=chordClip(symbols,beats,start);
  if(!target){target=makeTrack("chord",project.tracks.length);const nt=target;change(p=>{p.tracks.push({...nt,clips:[newC]})},"Added chord track and clip")}
  else editTrack(target.id,tr=>tr.clips.push(newC),"Added chord clip");
  setSelection(target.id,newC.id);seek(newC.startTick);render();
}
function addClip(){
  const t=track();if(!t)throw Error("Select a track first.");
  if(t.kind==="audio")throw Error("Audio recording and playback are not implemented yet.");
  const start=barStart(tick()),id=makeId();
  if(t.kind==="chord"){const c=chordClip(parseProgression(draft),beats,start,id);editTrack(t.id,tr=>tr.clips.push(c),"Added chord clip")}
  else{const c:MidiClip={kind:"midi",id,startTick:start,lengthTicks:meter().tickOfBar(meter().barBeatAt(start).bar+1)-start,notes:[]};editTrack(t.id,tr=>tr.clips.push(c),"Added MIDI clip")}
  setSelection(t.id,id);render();
}
function download(name:string,text:string,type="application/json"){const url=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function fileName(s:string){return s.replace(/[^\w-]+/g,"-").slice(0,80)||"song"}
async function save(){if(!db)throw Error("IndexedDB is unavailable. Use Export JSON to save a backup.");const p=project;await db.save(p);localSet("pr-last-project",p.id);if(p===project)dirty=false;setHeader();status("Saved locally: "+p.name)}
async function open(){if(!db)throw Error("IndexedDB is unavailable.");const list=await db.list();$("project-list").innerHTML=list.length?list.map(p=>button("open-project",esc(p.name)+'<small style="display:block">'+esc(new Date(p.updatedAt).toLocaleString())+'</small>',dat("id",p.id)+' class="project-row"')).join(""):'<p>No saved projects yet.</p>';$<HTMLDialogElement>("project-dialog").showModal()}
function mayReplace(){return !dirty||confirm("Discard unsaved project changes? Export or save first if you want to keep them.")}
async function action(a:string,b:HTMLElement){
  const tid=b.dataset.track??trackId;
  switch(a){
    case "play":await play();break;
    case "stop":transport?.stop();seekTick=0;renderTransport();status("Stopped");break;
    case "loop":loop=!loop;updateLoop();setHeader();status(loop?"Loop enabled":"Loop disabled");break;
    case "click":click=!click;transport?.setMetronome(click);setHeader();break;
    case "new":if(mayReplace()){load(starterProject(makeId(),false));draft="";dirty=true;setHeader();status("New blank song · Unsaved")}break;
    case "open":await open();break;
    case "open-project":if(mayReplace()){const p=await db?.load(b.dataset.id??"");if(!p)throw Error("Project not found");$<HTMLDialogElement>("project-dialog").close();load(p)}break;
    case "save":await save();break;
    case "export":download(fileName(project.name)+".json",JSON.stringify(project,null,2));status("Exported project JSON (audio blobs and songbook notes not included)");break;
    case "import":if(mayReplace())$<HTMLInputElement>("import-file").click();break;
    case "undo":history(true);break;case "redo":history(false);break;
    case "studio":switchView("studio");break;case "lessons":switchView("lessons");break;
    case "add-track":{const k=b.dataset.kind;if(k!=="chord"&&k!=="midi"&&k!=="drum")return;const t=makeTrack(k,project.tracks.length);change(p=>p.tracks.push(t),"Added "+t.name+" track");setSelection(t.id);render();break}
    case "select-track":setSelection(tid);render();break;
    case "select-clip":setSelection(tid,b.dataset.clip??"");render();break;
    case "mute":editTrack(tid,t=>{t.mute=!t.mute},"Mute changed");break;
    case "solo":editTrack(tid,t=>{t.solo=!t.solo},"Solo changed");break;
    case "add-clip":addClip();break;
    case "delete-track":if(confirm("Delete this track and all its clips? You can undo."))change(p=>{p.tracks=p.tracks.filter(t=>t.id!==tid)},"Deleted track");break;
    case "delete-clip":{const id=clipId;editTrack(tid,t=>{t.clips=t.clips.filter(c=>c.id!==id)},"Deleted clip");break}
    case "duplicate":{const c=clip();if(!c)throw Error("Select a clip");const d={...structuredClone(c),id:makeId(),startTick:c.startTick+c.lengthTicks};editTrack(tid,t=>t.clips.push(d),"Duplicated clip");setSelection(tid,d.id);render();break}
    case "zoom":zoom=clamp(zoom+Number(b.dataset.amount),20,160);render();break;
    case "append-chord":draft=(draft.trim()+" "+(b.dataset.symbol??"")).trim();render();break;
    case "preset":draft=b.dataset.symbol??"";render();break;
    case "apply-chords":addChords(parseProgression(draft),false);break;
    case "append-clip":addChords(parseProgression(draft),true);break;
    case "transpose":{const amount=Number(b.dataset.amount),c=clip();if(c?.kind==="chord"){const shifted=shiftChordClip(c,amount);draft=chordDraft(shifted,beats);editClip(()=>shifted,"Transposed chord clip")}else{draft=transposeDraft(draft,amount);render()}break}
    case "note":{const c=clip();if(c?.kind!=="midi")return;const t=Number(b.dataset.tick);editClip(()=>toggleNote(c,Number(b.dataset.pitch),t,Math.min(gridStep*noteSteps,c.lengthTicks-t),velocity),"Edited notes");break}
    case "page":page+=Number(b.dataset.amount);render();break;
    case "lesson-open":selectedLesson=b.dataset.lesson??"";render();break;
    case "lesson-back":selectedLesson="";render();break;
    case "lesson-example":{const l=lessons.find(x=>x.id===b.dataset.lesson);if(l?.progression){draft=l.progression;beats=4;addChords(parseProgression(draft),true);switchView("studio")}break}
    case "lesson-complete":{const l=lessons.find(x=>x.id===selectedLesson);if(l){lp(l.id).done=l.steps.map((_,i)=>i);saveProgress();render();status("Lesson completed. Great work.")}break}
    case "timer":timerLesson=b.dataset.lesson??"";timerEnd=Date.now()+1500000;render();break;
    case "export-journal":download(fileName(project.name)+"-notes.txt",journals[project.id]??"","text/plain");break;
  }
}
document.addEventListener("click",e=>{
  const target=e.target as HTMLElement;
  const v=target.closest<HTMLElement>("[data-view]");if(v){switchView(v.dataset.view as typeof view);return}
  const b=target.closest<HTMLElement>("[data-act]");if(b){void action(b.dataset.act??"",b).catch(fail);return}
  const ruler=target.closest<HTMLElement>(".ruler");if(ruler){seek(snap((e.clientX-ruler.getBoundingClientRect().left)/zoom*PPQ));return}
  const lane=target.closest<HTMLElement>(".lane");if(lane){setSelection(lane.dataset.track??"");seek(snap((e.clientX-lane.getBoundingClientRect().left)/zoom*PPQ));render()}
});
document.addEventListener("input",e=>{
  const x=e.target as HTMLInputElement;
  if(x.id==="chord-draft"){draft=x.value;try{$("chord-preview").textContent=progressionPreview(draft)}catch{$("chord-preview").textContent="Check chord spelling."}}
  if(x.id==="lesson-search"){query=x.value;$("catalog").innerHTML=catalog()}
  if(x.id==="lesson-notes"){lp(selectedLesson).notes=x.value;saveProgress()}
  if(x.id==="journal"){journals[project.id]=x.value;localSet("pr-journal-v1",journals)}
  if(x.dataset.mix){const out=x.parentElement?.querySelector("output");if(out)out.textContent=x.value+(x.dataset.mix==="gainDb"?" dB":"")}
});
document.addEventListener("change",e=>{const x=e.target as HTMLInputElement;try{
  if(x.id==="project-name")change(p=>{p.name=x.value.trim()},"Renamed project");
  else if(x.id==="bpm")change(p=>{p.tempoMap[0].bpm=Number(x.value)},"Changed initial tempo");
  else if(x.id==="key")change(p=>{p.key=x.value},"Changed key palette");
  else if(x.id==="mode")change(p=>{p.mode=x.value as Mode},"Changed mode palette");
  else if(x.id==="sevenths"){sevenths=x.checked;render()}
  else if(x.id==="chord-beats"){beats=Number(x.value)}
  else if(x.id==="track-name")editTrack(trackId,t=>{t.name=x.value.trim()},"Renamed track");
  else if(x.id==="instrument")editTrack(trackId,t=>{t.instrument=x.value},"Changed instrument");
  else if(x.id==="clip-start")editClip(c=>({...c,startTick:Math.round(Number(x.value)*PPQ)}),"Moved clip");
  else if(x.id==="clip-length")editClip(c=>resizeClip(c,Math.round(Number(x.value)*PPQ)),"Resized clip");
  else if(x.id==="grid"){gridStep=Number(x.value);page=0;render()}
  else if(x.id==="octave"){octave=Number(x.value);render()}
  else if(x.id==="velocity"){velocity=clamp(Math.round(Number(x.value)),1,127);x.value=String(velocity)}
  else if(x.id==="note-length"){noteSteps=Number(x.value)}
  else if(x.id==="lesson-category"){category=x.value;render()}
  else if(x.dataset.lessonStep!==undefined){const p=lp(selectedLesson),i=Number(x.dataset.lessonStep);p.done=x.checked?[...new Set([...p.done,i])]:p.done.filter(n=>n!==i);saveProgress();render()}
  else if(x.dataset.mix){const key=x.dataset.mix;if(key==="gainDb"||key==="pan")editTrack(x.dataset.track??"",t=>{t[key]=Number(x.value)},"Adjusted mixer")}
  else if(x.id==="import-file"){const file=x.files?.[0];if(file)void file.text().then(s=>{load(parseProject(s));dirty=true;setHeader();status("Imported project · Save to keep it")}).catch(fail);x.value=""}
}catch(err){render();fail(err)}});
document.addEventListener("dragstart",e=>{
  const b=(e.target as HTMLElement).closest<HTMLElement>(".clip");if(!b||!e.dataTransfer)return;
  const t=project.tracks.find(t=>t.id===b.dataset.track),c=t?.clips.find(c=>c.id===b.dataset.clip);if(!t||!c)return;
  drag={id:c.id,track:t.id,pointerX:e.clientX,offsetTicks:(e.clientX-b.getBoundingClientRect().left)/zoom*PPQ};e.dataTransfer.effectAllowed="move";e.dataTransfer.setData("text/plain",c.id);
});
document.addEventListener("dragover",e=>{const l=(e.target as HTMLElement).closest<HTMLElement>(".lane");if(drag&&l?.dataset.track===drag.track){e.preventDefault();if(e.dataTransfer)e.dataTransfer.dropEffect="move"}});
document.addEventListener("drop",e=>{const l=(e.target as HTMLElement).closest<HTMLElement>(".lane");if(!drag||l?.dataset.track!==drag.track)return;e.preventDefault();const d=drag;drag=undefined;try{const start=snap((e.clientX-l.getBoundingClientRect().left)/zoom*PPQ-d.offsetTicks);editTrack(d.track,t=>{t.clips=t.clips.map(c=>c.id===d.id?{...c,startTick:start}:c)},"Moved clip");setSelection(d.track,d.id);render()}catch(err){fail(err)}});
document.addEventListener("dragend",()=>{drag=undefined});
document.addEventListener("keydown",e=>{const target=e.target as HTMLElement;if(target.closest("input,textarea,select,button,a,[contenteditable]")||$<HTMLDialogElement>("project-dialog").open)return;if(e.code==="Space"){e.preventDefault();void play().catch(fail)}});
window.addEventListener("beforeunload",e=>{if(dirty){e.preventDefault();e.returnValue=""}});
setInterval(renderTimer,1000);const frame=()=>{renderTransport();requestAnimationFrame(frame)};render();requestAnimationFrame(frame);
const last=localGet("pr-last-project","");if(last&&db)void db.load(last).then(p=>{if(p&&!dirty)load(p)}).catch(fail);
