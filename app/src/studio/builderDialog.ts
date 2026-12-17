import { type Project, type ChordClip } from "../storage/project.ts";
import { TempoMap, MeterMap } from "../audio/tempo.ts";
import { projectEventProvider, projectEndTick } from "../audio/events.ts";
import { Transport } from "../audio/transport.ts";
import type { WebAudioSink } from "../audio/webAudioSink.ts";
import { diatonicSymbols, parseChordToken } from "./editing.ts";
import { chordToRomanNumeral } from "./melody/chordStability.ts";
import { buildSong, changeKey, colors, keyNames, part, partTokens, readSketch, starter, styles,
  type Sketch, type Feel } from "./songBuilder.ts";

type Options = {
  sink:()=>WebAudioSink;
  chords:string;
  dirty:boolean;
  create:(project:Project, sketch:Sketch)=>Promise<void>;
  exportMidi:(project:Project)=>void;
};
const storageKey="pr-builder-draft-v1";
const esc=(s:string)=>s.replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;").replaceAll(">","&gt;");
const option=(value:string,label:string,selected:boolean)=>
  `<option value="${esc(value)}"${selected?" selected":""}>${esc(label)}</option>`;
const tint=["#77c8c0","#b4a1fa","#ffb575"];
const energy=["Stripped","Steady","Full"];
const sec=(n:number)=>Math.floor(n/60)+":"+String(n%60).padStart(2,"0");
const label=(s:Sketch["sections"][number],i:number)=>s.name.trim() || "Section "+(i+1);
const button=(action:string,title:string,more="")=>
  `<button type="button" data-build="${action}" ${more}>${title}</button>`;

export function openBuilder(opts:Options) {
  const dialog=document.createElement("dialog");
  dialog.className="builder";
  dialog.setAttribute("aria-labelledby","builder-title");
  let sketch=starter("soul"), selected=1, revision=0, busy=false;
  let preview:Transport|undefined, frame=0, focusField="", stored=true;
  const history:{data:Sketch;selected:number}[]=[], redo:typeof history=[];
  try {
    const saved=JSON.parse(localStorage.getItem(storageKey) || "null");
    const last=readSketch(saved);
    if(last) { sketch=last; selected=Number.isInteger(saved.selected) && last.sections[saved.selected]?saved.selected:0; }
  } catch { stored=false; }
  const el=(id:string)=>dialog.querySelector<HTMLElement>("#build-"+id)!;
  const remember=()=>{
    history.push({data:structuredClone(sketch),selected});
    if(history.length>60)history.shift();
    redo.length=0;
  };
  const persist=()=>{
    try { localStorage.setItem(storageKey,JSON.stringify({...sketch,selected}));stored=true; }
    catch { stored=false; }
  };
  const report=(s:string)=>{el("notice").textContent=s;};
  const updateStatus=()=>{
    el("draft").textContent=stored?"Draft kept in this browser":"Storage full or unavailable · keep this window open";
    (el("undo") as HTMLButtonElement).disabled=!history.length;
    (el("redo") as HTMLButtonElement).disabled=!redo.length;
  };
  function stop(){
    revision++;
    cancelAnimationFrame(frame);
    preview?.dispose();
    preview=undefined;
    dialog.querySelectorAll(".sounding").forEach(e=>e.classList.remove("sounding"));
    el("cursor").hidden=true;
    el("time").textContent="";
    el("play").textContent="▶︎  Play song";
    el("loop").textContent="Loop section";
    el("play").setAttribute("aria-pressed","false");
    el("loop").setAttribute("aria-pressed","false");
  }
  async function listen(loop:boolean){
    const toggle=el(loop?"loop":"play").getAttribute("aria-pressed")==="true";
    stop();
    if(toggle)return;
    const id=revision;
    const song=buildSong(sketch);
    const sections=song.tracks[0].clips as ChordClip[];
    const c=sections[selected],end=projectEndTick(song);
    const from=loop?c.startTick:0, to=loop?c.startTick+c.lengthTicks:end;
    if (!song.tracks.some(t=>!t.mute && t.clips.some(c=>c.startTick<to && c.startTick+c.lengthTicks>from)))
      throw Error("This section has no active parts. Turn on Harmony or Guitar.");
    const sink=opts.sink();
    await sink.resume();
    if(!dialog.open||id!==revision)return;
    sink.resetTracks();
    const tempo=new TempoMap(song.tempoMap);
    preview=new Transport({clock:()=>sink.ctx.currentTime, sink,tempoMap:tempo,
      meterMap:new MeterMap(song.timeSignatures),provider:projectEventProvider(song)});
    preview.setEndTick(end);
    if(loop) { preview.seek(from); preview.setLoop({startTick:from,endTick:to}); }
    preview.play();
    const key=loop?"loop":"play";
    el(key).textContent="■︎  Stop";
    el(key).setAttribute("aria-pressed","true");
    el("cursor").hidden=false;
    let current="";
    const advance=()=>{
      if(!preview || preview.state!=="playing"){stop();return;}
      const tick=preview.positionTick();
      el("cursor").style.left=Math.min(100,tick/end*100)+"%";
      const i=sections.findLastIndex(s=>s.startTick<=tick);
      const active=sections[Math.max(i,0)];
      const j=active.chords.findLastIndex(n=>n.tick<=tick-active.startTick);
      const ch=active.chords[Math.max(j,0)];
      const next=i+"-"+j;
      if(next!==current){
        current=next;
        dialog.querySelectorAll(".sounding").forEach(node=>node.classList.remove("sounding"));
        dialog.querySelector('[data-part="'+i+'"]')?.classList.add("sounding");
        if(selected===i) dialog.querySelector('[data-token="'+(j%(active.chords.length/sketch.sections[i].repeat))+'"]')?.classList.add("sounding");
        el("time").textContent=active.section+"  ·  "+ch.symbol;
      }
      frame=requestAnimationFrame(advance);
    };
    advance();
  }

  function overview(){
    const s=sketch.sections[selected],beats=styles[sketch.style].beats;
    const lengths=sketch.sections.map(x=>{
      try{return x.repeat*partTokens(x).reduce((n,t)=>n+(parseChordToken(t).beats??beats),0);}
      catch{return 0;}
    });
    const sum=lengths.reduce((a,b)=>a+b,0);
    el("total").textContent=+(sum/beats).toFixed(2)+" bars  ·  "+sec(Math.round(sum*60/sketch.bpm));
    el("map").innerHTML=sketch.sections.map((x,i)=>
      `<button data-build="select" data-index="${i}" data-part="${i}" aria-label="Jump to ${esc(label(x,i))}" aria-pressed="${i===selected}" style="--tone:${tint[x.energy]};flex:${lengths[i]||1} 0 0">
        <span>${esc(label(x,i))}</span>
        <svg viewBox="0 0 120 25" preserveAspectRatio="none" aria-hidden="true">${[0,1,2,3].map(n=>{
          if(sketch.muted[n] || (!x.energy && n>1))return "";
          const count=[4,x.energy?16:8,8,x.energy===2?16:8][n];
          return Array.from({length:count},(_,j)=>`<rect x="${j*120/count}" y="${n*6}" width="${120/count*(n===0?.94:n===1?.45:.66)}" height="3.7" rx="1"/>`).join("");
        }).join("")}</svg></button>`).join("");
    const scroll=el("parts").scrollTop;
    el("parts").innerHTML=sketch.sections.map((x,i)=>
      `<button data-build="select" data-index="${i}" aria-pressed="${selected===i}" style="--tone:${tint[x.energy]}">
        <span><strong>${esc(label(x,i))}</strong><small>${esc(x.chords||"Add chords")}</small></span><span>${+(lengths[i]/beats).toFixed(2)} bars</span></button>`).join("");
    el("parts").scrollTop=scroll;
    try {
      const tokens=partTokens(s);
      el("strip").innerHTML=tokens.map((token,i)=>{
        const {symbol}=parseChordToken(token);
        const r=chordToRomanNumeral(symbol,sketch.key,sketch.mode);
        return `<button data-build="remove" data-index="${i}" data-token="${i}" aria-label="Remove ${esc(symbol)} at position ${i+1}" title="Remove chord"><b>${esc(symbol)}</b><span>${esc(r.roman)}</span> ×</button>`;
      }).join("");
      report(sum>beats*128?"Shorten the song to 128 bars or fewer.":"");
    } catch(err) {
      el("strip").innerHTML="";
      report(s.chords.trim()?(err as Error).message:"Type chords or choose one below.");
    }
    updateStatus();
  }

  const meter=()=> (styles[sketch.style].beats===3?"6/8":"4/4")+" · "+sketch.bpm+" BPM";
  function render(){
    const s=sketch.sections[selected];
    const oldTop=dialog.querySelector(".builder-content")?.scrollTop??0;
    const oldList=dialog.querySelector("#build-parts")?.scrollTop??0;
    const styleOptions=(selected?:Feel)=>Object.entries(styles).map(([id,v])=>option(id,v.label,selected===id)).join("");
    dialog.innerHTML=`
      <div class="builder-head">
        <h2 id="builder-title">Song Builder</h2><span id="build-draft"></span>
        <div class="builder-actions">${button("undo","Undo",'id="build-undo"')}${button("redo","Redo",'id="build-redo"')}${button("close","×",'aria-label="Close Song Builder"')}</div>
      </div>
      <div class="builder-content">
        <div class="builder-config">
          <label>Song title<input data-edit="title" maxlength="80" placeholder="New arrangement" value="${esc(sketch.title)}"></label>
          <label>Groove<select data-edit="style">${styleOptions(sketch.style)}</select></label>
          <label>Transpose to<select data-edit="key">${keyNames.map(k=>option(k,k,sketch.key===k)).join("")}</select></label>
          <label>Mode<select data-edit="mode">${option("major","Major",sketch.mode==="major")}${option("minor","Minor",sketch.mode==="minor")}</select></label>
          <label>Tempo<input type="number" data-edit="bpm" min="40" max="220" value="${sketch.bpm}"></label>
          <label>New draft<select data-edit="starter" aria-label="Load a song starter"><option value="">Pick a starter…</option>${styleOptions()}<option value="blank">Blank song</option></select></label>
        </div>
        <div class="builder-transport">
          ${button("play","▶︎  Play song",'id="build-play" aria-pressed="false"')}${button("loop","Loop section",'id="build-loop" aria-pressed="false"')}
          <strong id="build-time"></strong><span id="build-total"></span>
        </div>
        <div class="builder-timeline"><div id="build-map"></div><i id="build-cursor" hidden></i></div>
        <div class="builder-layers">${["Harmony","Guitar","Bass","Drums"].map((name,i)=>button("mute",name,`data-index="${i}" aria-pressed="${!sketch.muted[i]}" title="Toggle ${name}"`)).join("")}
          <span id="build-meter">${meter()}</span></div>
        <div class="builder-body">
          <section class="builder-list">
            <div class="builder-row"><h3>Sections</h3>${button("add","+ Add section",sketch.sections.length===24?"disabled":"")}</div>
            <div id="build-parts"></div>
          </section>
          <section class="builder-editor">
            <div class="builder-row"><h3>Edit section</h3>
              ${button("up","Earlier",selected?"":"disabled")}${button("down","Later",selected===sketch.sections.length-1?"disabled":"")}
              ${button("copy","Duplicate",sketch.sections.length===24?"disabled":"")}${button("delete","Delete",sketch.sections.length===1?"disabled":"")}
            </div>
            <div class="builder-fields">
              <label>Name<input data-edit="name" maxlength="40" placeholder="Section ${selected+1}" value="${esc(s.name)}"></label>
              <label>Energy<select data-edit="energy">${energy.map((v,i)=>option(String(i),v,s.energy===i)).join("")}</select></label>
              <label>Repeats<select data-edit="repeat">${[1,2,3,4].map(i=>option(String(i),i+"×",s.repeat===i)).join("")}</select></label>
            </div>
            <div class="builder-row"><label for="build-chords">Chords</label>${button("import","Use Studio chords",opts.chords?'title="Replace this section with your Harmony progression"':"disabled")}</div>
            <input id="build-chords" data-edit="chords" value="${esc(s.chords)}" autocomplete="off" spellcheck="false" maxlength="512" placeholder="Dm7 G7 Cmaj7">
            <small>One chord per bar. Use Dm7:2 for two quarter notes. Click a chord below to remove it.</small>
            <div id="build-strip"></div>
            <div class="builder-palette"><span>In key</span>${diatonicSymbols(sketch,false).map(c=>button("append",esc(c),'data-chord="'+esc(c)+'"')).join("")}</div>
            <div class="builder-palette"><span>7ths</span>${diatonicSymbols(sketch,true).map(c=>button("append",esc(c),'data-chord="'+esc(c)+'"')).join("")}</div>
            <div class="builder-palette colors"><span>Color</span>${colors(sketch.key,sketch.mode).map(([c,hint])=>button("append",esc(c),'title="'+esc(hint)+'" data-chord="'+esc(c)+'"')).join("")}</div>
            <small id="build-hint">Try a color chord for a different way home.</small>
            <label>Lyrics or a vocal cue<textarea data-edit="lyric" maxlength="4000" rows="2" placeholder="What do you want to sing here?">${esc(s.lyric)}</textarea></label>
          </section>
        </div>
      </div>
      <div class="builder-foot"><div><span id="build-notice" role="alert"></span><small>${opts.dirty?"Saves your current project first. ":""}Creates a separate project with editable tracks and Songbook pages.</small></div>
        ${button("midi","Export MIDI")}${button("create",opts.dirty?"Save & create song":"Create song",'class="builder-primary"')}</div>`;
    overview();
    dialog.querySelector(".builder-content")!.scrollTop=oldTop;
    el("parts").scrollTop=oldList;
    const item=el("parts").children[selected] as HTMLElement;
    if(item.offsetTop<oldList || item.offsetTop+item.offsetHeight>oldList+el("parts").clientHeight)
      el("parts").scrollTop=item.offsetTop;
  }

  dialog.addEventListener("focusout",()=>{focusField="";});
  dialog.addEventListener("input",e=>{
    const x=e.target as HTMLInputElement;
    const k=x.dataset.edit;
    if(busy || (k!=="title" && k!=="name" && k!=="chords" && k!=="lyric"))return;
    if(k!=="lyric" && k!=="title")stop();
    if(focusField!==k){remember();focusField=k;}
    if(k==="title")sketch.title=x.value;
    else sketch.sections[selected][k]=x.value;
    persist();
    if(k==="title" || k==="lyric") updateStatus();
    else overview();
  });
  dialog.addEventListener("change",e=>{
    const x=e.target as HTMLInputElement|HTMLSelectElement;
    const k=x.dataset.edit, v=x.value;
    if(busy || !k || !["bpm","style","mode","key","starter","repeat","energy"].includes(k))return;
    stop();
    try {
      if(k==="bpm"){
        const bpm=Math.max(40,Math.min(220,Math.round(Number(v)||sketch.bpm)));
        if(bpm!==sketch.bpm){remember();sketch.bpm=bpm;persist();}
        x.value=String(bpm);
        el("meter").textContent=meter();
        overview();
        return;
      }
      const transposed=k==="key"?changeKey(sketch,v):undefined;
      if(transposed && !readSketch(transposed))throw Error("Shorten the progression before transposing.");
      remember();
      if(transposed)sketch=transposed;
      if(k==="starter"){
        if(v==="blank") {
          sketch={...sketch,title:"",sections:[part("Verse","")],muted:[false,false,false,false]};
        } else if(v) sketch=starter(v as Feel);
        selected=0;
      }
      if(k==="mode")sketch.mode=v==="minor"?"minor":"major";
      if(k==="style")sketch.style=v as Feel;
      if(k==="repeat" || k==="energy")sketch.sections[selected][k]=Number(v);
      persist();render();
      dialog.querySelector<HTMLElement>('[data-edit="'+k+'"]')?.focus({preventScroll:true});
    } catch(err) {render();report((err as Error).message);}
  });
  dialog.addEventListener("click",async e=>{
    const b=(e.target as Element).closest<HTMLButtonElement>("[data-build]");
    if(!b || busy)return;
    const a=b.dataset.build, i=Number(b.dataset.index);
    try {
      if(a==="play" || a==="loop"){report("");await listen(a==="loop");return;}
      const replay=a==="mute" && preview ? (el("loop").getAttribute("aria-pressed")==="true"?"loop":"play") : "";
      stop();
      if(a==="close"){dialog.close();return;}
      if(a==="select"){selected=i;persist();render();return;}
      if(a==="create" || a==="midi"){
        const song=buildSong(sketch);
        if(a==="midi"){opts.exportMidi(song);report("");return;}
        busy=true;
        dialog.querySelectorAll<HTMLInputElement|HTMLButtonElement>("input,select,textarea,button").forEach(node=>node.disabled=true);
        await opts.create(song,sketch);
        dialog.close();return;
      }
      const parts=sketch.sections, s=parts[selected];
      if(a==="undo" || a==="redo"){
        const old=(a==="undo"?history:redo).pop();
        if(!old)return;
        (a==="undo"?redo:history).push({data:sketch,selected});
        sketch=old.data;selected=old.selected;
      } else if(a==="append" || a==="import" || a==="remove"){
        let chords=opts.chords;
        if(a==="append")chords=(s.chords.trim()+" "+b.dataset.chord).trim();
        if(a==="remove"){
          const tokens=partTokens(s);tokens.splice(i,1);chords=tokens.join(" ");
        }
        if(chords.length>512)throw Error("Split this progression into shorter sections.");
        if(chords)partTokens({...s,chords});
        remember();s.chords=chords;
      } else {
        remember();
        if(a==="mute")sketch.muted[i]=!sketch.muted[i];
        if((a==="copy" || a==="add") && parts.length<24){
          parts.splice(selected+1,0,a==="copy"?{...s}:part("Verse",sketch.key+(sketch.mode==="minor"?"m":"")));
          selected++;
        }
        if(a==="delete" && parts.length>1){
          parts.splice(selected,1);
          selected=Math.min(selected,parts.length-1);
        }
        if(a==="up" || a==="down"){
          const to=selected+(a==="up"?-1:1);
          if(parts[to]){parts.splice(selected,1);parts.splice(to,0,s);selected=to;}
        }
      }
      persist();render();
      if(replay)await listen(replay==="loop");
      if(a==="append" && b.title)el("hint").textContent=b.title;
      if(a==="add")dialog.querySelector<HTMLInputElement>('[data-edit="name"]')?.select();
    } catch(err){
      busy=false;stop();render();report((err as Error).message);
    }
  });
  dialog.addEventListener("keydown",e=>{
    if(e.code==="Space" && !(e.target as HTMLElement).matches("input,textarea,select,button")){
      e.preventDefault();
      if(!e.repeat)el(preview && el("loop").getAttribute("aria-pressed")==="true"?"loop":"play").click();
    }
  });
  dialog.addEventListener("cancel",e=>{if(busy)e.preventDefault();});
  dialog.addEventListener("close",()=>{stop();dialog.remove();});
  document.body.append(dialog);
  render();dialog.showModal();el("play").focus({preventScroll:true});
}
