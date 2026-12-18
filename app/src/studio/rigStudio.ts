import {effectRanges, type Effects} from "../storage/project.ts";
import {INSTRUMENT_CATALOG} from "../audio/instrumentBank.ts";
import {AMP_MODELS,CAB_MODELS} from "../audio/ampRack.ts";
import {GEAR,type Gear} from "./gear.ts";
import {board,output,hasSlot,order,slotOf,install,remove,dials,dialValue,dialTitle,valueText,
  gearMatches,saveTone,savedTones,forgetTone,type Board,type Dial,type Slot} from "./toneBoard.ts";

export type Tone={instrument:string;fx:Effects;name:string};
type Options={
  target?:string; targetAudio:boolean; bpm:number; tone:Tone; gear?:Gear; saved?:Board;
  preview:(source:string,fx:Effects)=>Promise<void>;
  stop:()=>void;
  apply:(tone:Tone,create:boolean)=>void;
};
const esc=(s:string)=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const btn=(id:string,title:string,attrs="")=>`<button type="button" data-rb="${id}" ${attrs}>${title}</button>`;
const paint:Partial<Record<Slot,string>>={
 Amp:"#efb568",Boost:"#ffa469",Drive:"#8cd4a0",Fuzz:"#ff9781",Chorus:"#78cbef",
 Delay:"#96b9ff",Reverb:"#c6a6ff",Compressor:"#ff8f99",Wah:"#f4cb74",Tremolo:"#76cbca",Flanger:"#9babea"
};
const CIRCUIT_OPTIONS:Partial<Record<Slot,{key:"cabModel"|"driveModel"|"fuzzModel"|"delayModel"|"reverbModel";label:string;choices:[string,string][]}>>={
  Amp:{key:"cabModel",label:"Cabinet",choices:CAB_MODELS.map(c=>[c.id,c.shortLabel])},
  Drive:{key:"driveModel",label:"Circuit",choices:[["","Studio Drive"],["tube-od","Tube OD (TS)"],["klon-clean","Klon Blend"],["rat-hard","RAT Hard Clip"],["metal-high","Metal High-Gain"]]},
  Fuzz:{key:"fuzzModel",label:"Circuit",choices:[["silicon","Silicon Fuzz"],["germanium","Germanium Warm"],["muff","Big Muff Scoop"],["octave","Octave Scream"]]},
  Delay:{key:"delayModel",label:"Voicing",choices:[["analog","Analog BBD"],["tape","Tape Echo"],["digital","Crisp Digital"]]},
  Reverb:{key:"reverbModel",label:"Space",choices:[["room","Studio Room"],["spring","Spring Tank"],["plate","Gold Plate"],["hall","Grand Hall"],["shimmer","Cloud Shimmer"]]},
};
function chassisOf(s:Slot,f:Effects):string{
  if(s==="Amp"){
    const a=f.amp;
    if(a==="tweed-crunch")return "tweed";
    if(a==="brit-stack")return "british";
    if(a==="vox-chime")return "vox";
    if(a==="recto-modern")return "recto";
    if(a==="dumble-smooth")return "boutique";
    if(a==="jazz-chorus")return "jc";
    if(a==="acoustic-preamp")return "acoustic";
    if(a==="bass-svt")return "bass";
    return "blackface";
  }
  return "stomp";
}
const tint=(s:Slot)=>paint[s]??"#9ed5c6";
const groupNames=["Amps","Pedals","Saved"];
const options=(value:string,label:string,on:boolean)=>`<option value="${esc(value)}"${on?" selected":""}>${esc(label)}</option>`;
function dial(k:Dial,f:Effects){
  const [min,max]=effectRanges[k],v=dialValue(f,k);
  const step=k==="delayTime"||k==="compAttack"||k==="compRelease"?.001:k==="flangerRate"||k==="delayFeedback"?.01:k==="tremoloRate"||k==="compRatio"?.1:min<0?.5:1;
  return `<label class="rb-dial"><span>${dialTitle(k)}</span>
    <i aria-hidden="true" style="--angle:${(v-min)/(max-min)*270-135}deg"></i>
    <input type="range" min="${min}" max="${max}" step="${step}" data-dial="${k}" value="${v}" aria-label="${dialTitle(k)}" aria-valuetext="${valueText(k,v)}">
    <output>${valueText(k,v)}</output></label>`;
}
export function openRig(opts:Options){
  const dlg=document.createElement("dialog");
  dlg.className="rb";
  dlg.setAttribute("aria-labelledby","rb-heading");
  let b=structuredClone(opts.saved??board(opts.tone.fx)), source=opts.tone.instrument, name=opts.tone.name;
  const firstStage=()=>source==="audio" && hasSlot(b,"Compressor")?"Compressor":hasSlot(b,"Amp")?"Amp":order.find(s=>hasSlot(b,s))??"Amp";
  let selected:Slot=opts.gear?install(b,opts.gear):firstStage();
  let group=selected==="Amp"?0:1,category="",query="",dry=false,playing=false,timer=0,debounce=0,chosen="";
  let abAlt:Board|null=null,abSlot:"A"|"B"="A";
  const history:{b:Board;source:string;name:string;selected:Slot}[]=[];
  const remember=()=>{history.push({b:structuredClone(b),source,name,selected});if(history.length>50)history.shift()};
  const el=(id:string)=>dlg.querySelector<HTMLElement>("#rb-"+id)!;
  const say=(msg:string)=>{el("notice").textContent=msg};
  const preview=async()=>{
    clearTimeout(timer);clearTimeout(debounce);
    if(!playing)return;
    try {
      await opts.preview(source,dry?{}:output(b));
      if(playing && dlg.open)timer=window.setTimeout(preview,2200);
    } catch(err){stop();render();say((err as Error).message)}
  };
  function stop(){playing=false;clearTimeout(timer);clearTimeout(debounce);opts.stop()}
  function refresh(){
    clearTimeout(timer);clearTimeout(debounce);
    if(playing)debounce=window.setTimeout(preview,110);
  }
  function library(){
    const items=gearMatches(query).filter(g=>query.trim()?true:group===0?g.group==="Amp":g.group!=="Amp"&&(!category||category===slotOf(g)));
    const saved=savedTones();
    if(group===2){
      el("items").innerHTML=saved.map(r=>`<div class="rb-saved">
        ${btn("recall",esc(r.name),'data-id="'+esc(r.id)+'" aria-pressed="'+(chosen===r.id)+'"')}
        ${btn("forget","Delete",'data-id="'+esc(r.id)+'" aria-label="Delete '+esc(r.name)+'"')}</div>`).join("")||"<p>Name your rig and save it here. It will also appear under Live Tone Preset when recording.</p>";
      return;
    }
    el("items").innerHTML=items.map(g=>{
      const s=slotOf(g);
      return btn("model",`<span>${esc(g.name)}</span><small>${s==="Amp"?esc(AMP_MODELS.find(a=>a.id===g.fx.amp)?.shortLabel??"Amp"):s}</small>`,
        `data-id="${g.id}" style="--t:${tint(s)}" aria-pressed="${b.models[s]===g.id}" title="${esc(g.about)}"`);
    }).join("")||"<p>No matching gear. Try a pedal type or clear your filter.</p>";
  }
  function render(){
    const top=dlg.querySelector(".rb-layout")?.scrollTop??0;
    const scroll=dlg.querySelector("#rb-items")?.scrollTop??0;
    const active=order.filter(s=>hasSlot(b,s));
    const gear=GEAR.find(g=>g.id===b.models[selected]);
    const on=!b.off.includes(selected);
    const amp=AMP_MODELS.find(m=>m.id===b.fx.amp && m.id!=="off");
    const label=(s:Slot)=>GEAR.find(g=>g.id===b.models[s])?.name??(s==="Amp"?amp?.label??"Tone EQ":s);
    const target=source==="audio" && !opts.targetAudio?undefined:opts.target;
    const sourceChoices=INSTRUMENT_CATALOG.filter(x=>x.category==="Guitars" || x.category==="Pianos & Keys" || x.id===source || x.id===opts.tone.instrument);
    const isSelected=active.includes(selected);
    const delay=selected==="Delay" && isSelected && (b.fx.delayMix||!b.fx.delay);
    dlg.innerHTML=`
      <div class="rb-head"><h2 id="rb-heading">Amps &amp; Pedals</h2>
        <div class="rb-row">
        ${btn("undo","Undo",history.length?"":"disabled")}
        ${btn("clear","Clear rig",active.length?"":"disabled")}
        ${btn("close","×",'aria-label="Close Amps and Pedals"')}</div>
      </div>
      <div class="rb-audition">
        <select aria-label="Preview instrument" id="rb-source">${sourceChoices.map(x=>options(x.id,x.label,x.id===source)).join("")}
          ${options("audio","Vocal · choir preview",source==="audio")}</select>
        ${btn("listen",playing?"Stop loop":"Play loop",'aria-pressed="'+playing+'" class="rb-hot"')}
        ${btn("dry",dry?"Dry · FX off":"Compare dry",'aria-pressed="'+dry+'"')}
        ${btn("ab",abAlt?"Rig "+abSlot+" (flip "+(abSlot==="A"?"B":"A")+")":"A / B Compare",'aria-pressed="'+(abSlot==="B")+'" title="Snapshot rig A and tweak rig B to compare live"')}
        <span>${dry?"Dry preview only. Apply uses the rig.":source==="audio"?"The choir stands in for your mic.":"Hear each change on the same phrase."}</span>
      </div>
      <div class="rb-layout">
        <section class="rb-library" aria-label="Gear library">
          <div class="rb-tabs">${groupNames.map((x,i)=>btn("tab",x,'data-index="'+i+'" aria-pressed="'+(group===i)+'"')).join("")}</div>
          ${group!==2?`<input id="rb-query" type="search" placeholder="Find an amp or pedal" aria-label="Find an amp or pedal" value="${esc(query)}">
          ${group===1?`<select id="rb-category" aria-label="Pedal type"><option value="">All pedals</option>${order.filter(s=>s!=="Amp"&&s!=="Limiter").map(s=>options(s,s,s===category)).join("")}</select>`:""}`:""}
          <div id="rb-items"></div>
        </section>
        <div class="rb-work">
          <section class="rb-rack" data-chassis="${chassisOf(selected,b.fx)}" style="--t:${tint(selected)}">
          ${isSelected?`
            <div class="rb-racktop">
            <div><small><i class="rb-led${on?" is-on":""}" aria-hidden="true"></i>${esc(selected==="Amp"?amp?.label??"Equalizer":selected==="Compressor"?(b.fx.compModel??"Studio").toUpperCase()+" compressor":selected)}</small>
              <h3>${esc(label(selected))}</h3></div>
            ${(()=>{
              const c=CIRCUIT_OPTIONS[selected];
              if(!c || (selected==="Amp" && (!b.fx.amp || b.fx.amp==="off")) || (selected==="Delay" && !delay))return "";
              const cur=String(b.fx[c.key]??c.choices[0][0]);
              return `<label class="rb-circuit"><span>${c.label}</span><select id="rb-circuit" data-circuit="${c.key}" aria-label="${c.label}">${c.choices.map(([val,txt])=>options(val,txt,cur===val)).join("")}</select></label>`;
            })()}
            ${btn("bypass",on?"Bypass":"Enable",'aria-pressed="'+(!on)+'"')}
            ${btn("remove","Remove")}</div>
            <p>${esc(gear?.about??(selected==="Limiter"?"Controls the output peaks of the processed signal.":"Choose a model to replace just this stage. The other settings stay in place."))}</p>
            <div class="rb-knobs">${dials(b.fx,selected).map(k=>dial(k,b.fx)).join("")}</div>
            ${delay?`<div class="rb-sync">${opts.bpm} BPM ${[["⅛",.5],["Dotted ⅛",.75],["¼",1]].map(([text,m])=>{
              const v=Math.round(60000/opts.bpm*Number(m));
              return btn("sync",text+" · "+v+" ms",'data-time="'+v+'" '+(v>800||v<50?'disabled title="Outside pedal range"':""))
            }).join("")}</div>`:""}
            ${!on?"<strong>Bypassed · your settings are kept</strong>":""}`:
            `<h3>Build your sound</h3><p>Pick an amp or a pedal. Try a gentle drive into a clean amp, then add a short delay. You can switch each part on and off.</p>${btn("model","Start with Coast Clean",'data-id="coast-clean"')}`}
          </section>
          <div class="rb-strip-title"><h3>Your rig</h3><span>${active.filter(s=>!b.off.includes(s)).length} on · fixed routing</span></div>
          <div class="rb-strip">${active.map(s=>`<div class="rb-stage" style="--t:${tint(s)}">
            ${btn("edit",`<small>${s}</small><strong>${esc(label(s))}</strong>`,'aria-pressed="'+(s===selected)+'" data-slot="'+s+'"')}
            ${btn("power",b.off.includes(s)?"Off":"On",'data-slot="'+s+'" aria-label="Toggle '+s+'" aria-pressed="'+(!b.off.includes(s))+'"')}</div>`).join("")}
            ${btn("tab","+ Pedal",'data-index="1" class="rb-add"')}
          </div>
          <small>One model per stage. Reverb and echo sends run in parallel.</small>
        </div>
      </div>
      <div class="rb-foot"><div class="rb-save">
        <input id="rb-name" value="${esc(name)}" aria-label="Rig name" placeholder="Name this rig" maxlength="80">
        ${btn("save","Save rig")}</div>
        <div class="rb-row">${btn("new","+ New track")}
          ${target?btn("apply","Apply to track",'class="rb-hot"'):""}</div>
        <small id="rb-notice" role="status">${target?"Target · "+esc(target)+(opts.targetAudio?" · Applies effects to recorded audio.":" · Replaces the instrument and FX. Undo is available."):"Create a track or save your rig for recording."}</small>
      </div>`;
    library();
    el("items").scrollTop=scroll;
    dlg.querySelector(".rb-layout")!.scrollTop=top;
  }

  // The same range receives keyboard, touch, slider and rotary drag input.
  dlg.addEventListener("pointerdown",e=>{
    const dial=(e.target as Element).closest<HTMLElement>(".rb-dial i");
    if(!dial || e.button!==0)return;
    e.preventDefault();
    const input=dial.parentElement!.querySelector("input")!;
    const start=input.valueAsNumber;
    input.focus({preventScroll:true});
    focused="";
    dial.setPointerCapture(e.pointerId);
    const drag=(move:PointerEvent)=>{
      if(move.pointerId!==e.pointerId)return;
      input.value=String(start+((e.clientY-move.clientY)+(move.clientX-e.clientX))*(Number(input.max)-Number(input.min))/150);
      input.dispatchEvent(new Event("input",{bubbles:true}));
    };
    dial.addEventListener("pointermove",drag);
    dial.addEventListener("lostpointercapture",()=>dial.removeEventListener("pointermove",drag),{once:true});
  });
  let focused="";
  dlg.addEventListener("focusout",()=>{focused=""});
  dlg.addEventListener("input",e=>{
    const x=e.target as HTMLInputElement;
    if(x.id==="rb-name"){name=x.value;return}
    if(x.id==="rb-query"){query=x.value;library();el("items").scrollTop=0;return}
    const k=x.dataset.dial as Dial;
    if(!k)return;
    if(focused!==k){remember();focused=k}
    const v=x.valueAsNumber;
    b.fx[k]=v;
    const text=valueText(k,v);
    x.setAttribute("aria-valuetext",text);
    x.parentElement!.querySelector("output")!.textContent=text;
    x.parentElement!.querySelector("i")!.style.setProperty("--angle",((v-Number(x.min))/(Number(x.max)-Number(x.min))*270-135)+"deg");
    dlg.querySelector<HTMLButtonElement>('[data-rb="undo"]')!.disabled=false;
    refresh();
  });
  dlg.addEventListener("change",e=>{
    const x=e.target as HTMLSelectElement;
    if(x.id==="rb-category"){
      category=x.value;query="";(el("query") as HTMLInputElement).value="";
      library();el("items").scrollTop=0;
    }
    if(x.id==="rb-source"){remember();source=x.value;render();refresh()}
    if(x.id==="rb-circuit" && x.dataset.circuit){
      remember();
      const circuit = CIRCUIT_OPTIONS[selected];
      if (!circuit || circuit.key !== x.dataset.circuit) return;
      if (x.value) (b.fx as Record<string,unknown>)[circuit.key] = x.value;
      else delete b.fx[circuit.key];
      delete b.models[selected];
      render();refresh();
    }
  });
  dlg.addEventListener("click",e=>{
    const x=(e.target as Element).closest<HTMLElement>("[data-rb]");
    if(!x)return;
    const {rb:a,slot,id,index,time}=x.dataset;
    const prevGroup=group;
    let msg="",sound=true;
    try {
      if(a==="close"){dlg.close();return}
      if(a==="apply"||a==="new"){
        stop();
        opts.apply({instrument:source,fx:output(b),name:name.trim()||"Studio rig"},a==="new");
        dlg.close();return;
      }
      if(a==="undo"){
        const old=history.pop();
        if(!old)return;
        ({b,source,name,selected}=old);
      }else if(a==="listen"){
        if(playing)stop();else playing=true;
      }else if(a==="dry"){dry=!dry; if(!playing)playing=true}
      else if(a==="ab"){
        if(!abAlt){abAlt=structuredClone(b);abSlot="B";msg="Saved Rig A. Tweak dials in Rig B, then click again to compare.";}
        else{const swap=structuredClone(b);b=abAlt;abAlt=swap;abSlot=abSlot==="A"?"B":"A";if(!hasSlot(b,selected))selected=firstStage();msg="Switched to Rig "+abSlot+".";}
      }
      else if(a==="tab"){
        group=Number(index);query="";category="";sound=false;
      }else if(a==="save"){
        chosen=saveTone(name,source,b);
        group=2;query="";msg="Saved in this browser. Choose this rig in Live Tone Preset to record.";sound=false;
      }else if(a==="recall"||a==="forget"){
        const r=savedTones().find(r=>r.id===id);
        if(!r)throw Error("This rig is no longer available.");
        if(a==="forget"){
          if(!confirm("Delete “"+r.name+"” from saved rigs? Existing tracks will keep their sound."))return;
          forgetTone(r.id);sound=false;
        }else {
          remember();b=r.board;source=r.instrument;name=r.name;chosen=r.id;
          selected=firstStage();
        }
      }else if(a==="edit"){
        selected=slot as Slot;group=selected==="Amp"?0:1;query="";category=group===1&&selected!=="Limiter"?selected:"";sound=false;
      }else{
        remember();
        if(a==="model"){
          const g=GEAR.find(g=>g.id===id)!;
          selected=install(b,g);
          group=selected==="Amp"?0:1;
          if(query){query="";category=""}
        }else if(a==="power"||a==="bypass"){
          const s=(slot as Slot)??selected;
          b.off=b.off.includes(s)?b.off.filter(v=>v!==s):[...b.off,s];
        }else if(a==="remove"){
          remove(b,selected);selected=order.find(k=>hasSlot(b,k))??"Amp";
        }else if(a==="clear"){
          b=board();selected="Amp";group=0;category=query=name=chosen="";
        }else if(a==="sync")b.fx.delayTime=Number(time)/1000;
      }
      render();
      if(msg)say(msg);
      if(prevGroup!==group||a==="tab"||a==="edit")el("items").scrollTop=0;
      if(sound)refresh();
      if(a==="model" || a==="edit"){
        const item=el("items").querySelector<HTMLElement>('button[data-id="'+b.models[selected]+'"]');
        if(item)el("items").scrollTop=item.offsetTop-el("items").offsetTop-6;
      }
      if(a==="model" || a==="edit" || a==="recall")dlg.querySelector(".rb-rack")?.scrollIntoView({block:"nearest"});
      if(a==="tab")dlg.querySelector(".rb-layout")!.scrollTop=0;
    }catch(error){render();say((error as Error).message)}
  });
  dlg.addEventListener("close",()=>{stop();dlg.remove()});
  document.body.append(dlg);
  render();dlg.showModal();
  dlg.querySelector<HTMLButtonElement>('[data-rb="listen"]')?.focus({preventScroll:true});
}
