import {
  effectRanges, AMP_MODEL_IDS, CAB_MODEL_IDS, DRIVE_MODEL_IDS, FUZZ_MODEL_IDS,
  DELAY_MODEL_IDS, REVERB_MODEL_IDS, COMP_MODEL_IDS, type Effects,
} from "../storage/project.ts";
import {AMP_MODELS,CAB_MODELS,COMP_MODELS,hasExtendedCompressor} from "../audio/ampRack.ts";
import {GEAR,type Gear} from "./gear.ts";

export const slots = {
  EQ:["hpf"], Gate:["gate"], Wah:["wah"], Boost:["boost"], Fuzz:["fuzz","fuzzModel"], Drive:["drive","driveModel"],
  Chorus:["chorus"], Amp:["amp","cabModel","ampGain","low","mid","high","presence","presenceHz","lpf"],
  Tape:["tape"], Compressor:["compression","compModel","compThreshold","compRatio","compAttack","compRelease","compMakeup"],
  Flanger:["flanger","flangerRate"], Tremolo:["tremolo","tremoloRate"], Phaser:["phaser"],
  Delay:["delay","delayModel","delayTime","delayFeedback","delayMix"], Reverb:["reverb","reverbModel"], Limiter:["limiter"],
} as const satisfies Record<string,readonly (keyof Effects)[]>;
export type Slot=keyof typeof slots;
export type Dial=keyof typeof effectRanges;
export const order=Object.keys(slots) as Slot[];
export type Board={fx:Effects;off:Slot[];models:Partial<Record<Slot,string>>};
export function board(fx:Effects={}):Board {
  const b:Board={fx:{...fx},off:[],models:{}};
  // Tracks store the audio settings, so recover an unchanged voicing by its values.
  for(const g of GEAR){
    const s=slotOf(g);
    if(s && slots[s].every(k=>(fx[k]??0)===(g.fx[k]??0)))b.models[s]=g.id;
  }
  return b;
}
export function slotOf(g:Gear):Slot {
  if(g.group==="Modulation")return order.find(k=>slots[k].some(n=>n in g.fx))!;
  return g.group as Slot;
}
export function hasSlot(b:Board,s:Slot){
  if(b.models[s])return true;
  const f=b.fx;
  if(s==="Amp")return Boolean((f.amp && f.amp!=="off")||f.low||f.mid||f.high||f.presence||(f.lpf??20000)<20000);
  if(s==="Compressor")return f.compression!==0 && (hasExtendedCompressor(f)||Boolean(f.compression));
  if(s==="Delay")return Boolean(f.delay||f.delayMix);
  return Boolean(f[slots[s][0]]);
}
export function remove(b:Board,s:Slot){
  delete b.models[s];
  b.off=b.off.filter(x=>x!==s);
  for(const k of slots[s])delete b.fx[k];
}
export function install(b:Board,g:Gear){
  const s=slotOf(g);
  remove(b,s);
  b.models[s]=g.id;
  Object.assign(b.fx,g.fx);
  return s;
}
export function output(b:Board):Effects {
  const fx={...b.fx};
  for(const s of b.off)for(const k of slots[s])delete fx[k];
  return fx;
}
export function dialValue(f:Effects,k:Dial) {
  const comp=COMP_MODELS.find(c=>c.id===f.compModel)??COMP_MODELS[0];
  const defaults:Partial<Record<Dial,number>>={
    ampGain:(AMP_MODELS.find(a=>a.id===f.amp)?.defaultGain??0)*100, presenceHz:3600,lpf:20000,
    compression:hasExtendedCompressor(f)?100:0,compThreshold:comp.defaultThreshold,
    compRatio:comp.defaultRatio,compAttack:comp.defaultAttack,compRelease:comp.defaultRelease,
    compMakeup:comp.defaultMakeup,delayTime:.32,delayFeedback:.3,tremoloRate:4,flangerRate:.32
  };
  return f[k]??defaults[k]??0;
}
export function dials(f:Effects,s:Slot):Dial[]{
  if(s==="Delay" && f.delay && !f.delayMix)return ["delay"];
  if(s==="Compressor" && !hasExtendedCompressor(f))return ["compression"];
  const list:Dial[]=[];
  for(const n of slots[s]){
    if(n==="amp" || n==="cabModel" || n==="driveModel" || n==="fuzzModel" || n==="delayModel" || n==="reverbModel" || n==="compModel" || n==="limiter" || (n==="delay"&&!f.delay))continue;
    if(n==="ampGain" && (!f.amp||f.amp==="off"))continue;
    list.push(n);
  }
  return list;
}
export const labels:Partial<Record<Dial,string>>={
  ampGain:"Gain",low:"Bass",mid:"Middle",high:"Treble",presenceHz:"Focus",hpf:"Low cut",lpf:"High cut",
  compression:"Amount",compThreshold:"Threshold",compRatio:"Ratio",compAttack:"Attack",compRelease:"Release",
  compMakeup:"Makeup",delay:"Echo send",delayTime:"Time",delayMix:"Mix",delayFeedback:"Feedback",
  flangerRate:"Speed",tremoloRate:"Speed",tremolo:"Depth",flanger:"Mix",wah:"Amount",gate:"Threshold"
};
export const dialTitle=(k:Dial)=>labels[k]??k[0].toUpperCase()+k.slice(1);
export function valueText(k:Dial,n:number){
  const v=+n.toFixed(2);
  if(["hpf","lpf","presenceHz","flangerRate","tremoloRate"].includes(k))return v+" Hz";
  if(["low","mid","high","presence","compMakeup","compThreshold"].includes(k))return (v>0?"+":"")+v+" dB";
  if(["delayTime","compAttack","compRelease"].includes(k))return Math.round(n*1000)+" ms";
  if(k==="compRatio")return v+"∶1";
  return (k==="delayFeedback"?Math.round(n*100):v)+"%";
}
export function fxDetails(f:Effects) {
  const b=board(f);
  return order.filter(s=>hasSlot(b,s)).map(s=>{
    const cabLabel=s==="Amp"&&f.cabModel&&f.cabModel!=="auto"?CAB_MODELS.find(c=>c.id===f.cabModel)?.shortLabel:undefined;
    const circuitLabel=
      s==="Amp"?[AMP_MODELS.find(a=>a.id===f.amp)?.label,cabLabel].filter(Boolean).join(" / "):
      s==="Compressor"?f.compModel?.toUpperCase():
      s==="Drive"&&f.driveModel?f.driveModel:
      s==="Fuzz"&&f.fuzzModel?f.fuzzModel:
      s==="Delay"&&f.delayModel?f.delayModel:
      s==="Reverb"&&f.reverbModel?f.reverbModel:undefined;
    const model=circuitLabel||undefined;
    const keys=dials(f,s);
    const controls=keys.map(k=>(keys.length>1?dialTitle(k)+" ":"")+valueText(k,dialValue(f,k)));
    return [model?model+" · "+s:s,controls.join(" · ")||"On"];
  });
}
const clean=(v:string)=>v.normalize("NFKD").toLowerCase().replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim();
// Tokenize the fixed model catalog only once, outside the search path.
const normalizeGear=(v:string)=>clean(v)
  .replace(/\b(ts|ds|sd|bd|ce|dd|dm|hm|od|tr|mt|cs|ns|ac|jc|jcm|jtm|la|re|rat|v) (\d+[a-z]?)\b/g,"$1$2")
  .replace(/\b(amps|pedals|compressors|delays|reverbs|effects|boosters|fuzzes|drives|overdrives|gates|flangers|phasers|tremolos|vocals|wahs)\b/g,m=>m==="fuzzes"?"fuzz":m.slice(0,-1))
  .replace(/\bamplifiers?\b/g,"amp").replace(/\bstomp ?box(?:es)?\b/g,"pedal")
  .replace(/\b(?:comp|compression)\b/g,"compressor").replace(/\bover drive\b/g,"overdrive")
  .replace(/\bac dc\b/g,"acdc");
const gearIndex=GEAR.map(g=>{
  const title=normalizeGear(g.name),group=clean(g.group),slot=clean(slotOf(g));
  const tags=normalizeGear(g.tags), tokens=(title+" "+group+" "+slot+" "+tags).split(" ");
  return {g,title,group,slot,tags,tokens};
});
const vocabulary=[...new Set(gearIndex.flatMap(r=>r.tokens))];

export function gearMatches(query:string) {
  // Treat compact, spaced and hyphenated part numbers as one cue, e.g. DS-1 / DS1.
  if(!query.trim())return GEAR;
  const q=normalizeGear(query.slice(0,240));
  // Separate instruments from descriptive words so "warm piano" doesn't select an amp.
  const guitar=/\b(guitar|amp|pedal|electric|strat|telecaster|overdrive|distortion|fuzz)\b/.test(q);
  const source=!guitar && q.match(/\b(piano|vocal|singing|voice|keyboard)\b/)?.[1];
  const terms=[...new Set(q.split(" ").filter(t=>t.length>1 && !/^(?:and|the|with|for|like|amp|guitar|pedal|effect|how|to|of|tone|sound|give|settings|an|some|me|by|on|my|in|is|what|best|want|make|can|that|this|from|it|do|use|electric|rig|into|song|model(?:s|l?ing)?|sim(?:s|ulator)?|fx|gear|please|find|preset|need|show|add|or|style|using|chords?|playing|play|learn|only|recommend|good)$/.test(t)))];
  const amps=/\bamp\b/.test(q), pedals=/\b(pedal|effect|fx)\b/.test(q);
  const matchesKind=(g:Gear)=>amps===pedals || (g.group==="Amp")===amps;
  if(!terms.length)return amps||pedals||/\bgear\b/.test(q)?GEAR.filter(matchesKind):[];
  // Correct a single missed, extra, substituted or swapped letter on an unknown word.
  // Don't fuzzy-match numbers, short model identifiers or valid partial input.
  const near=(a:string,b:string)=>{
    if(Math.abs(a.length-b.length)>1||b.length<4)return false;
    let i=0;
    while(i<a.length && a[i]===b[i])i++;
    if(a.length!==b.length)return a.length>b.length?a.slice(i+1)===b.slice(i):a.slice(i)===b.slice(i+1);
    return a.slice(i+1)===b.slice(i+1) ||
      (a[i]===b[i+1] && b[i]===a[i+1] && a.slice(i+2)===b.slice(i+2));
  };
  const words=terms.map(t=>/^[a-z]{4,16}$/.test(t)&&!vocabulary.some(w=>w.startsWith(t))
    ? vocabulary.find(w=>near(t,w))??t : t);
  const scored=gearIndex.map(({g,title,group,slot,tags,tokens})=>{
    let score=(" "+q+" ").includes(" "+title+" ")?100:0;
    for(const [i,t] of words.entries()){
      if(group===t||slot===t)score+=12;
      if(group==="drive" && /^(overdrive|distortion|od)$/.test(t) && tokens.includes(t))score+=12;
      if(title.split(" ").includes(t))score+=5;
      if(tokens.includes(t))score+=/\d/.test(t)?36:6;
      else if(t.length>=3 && tokens.some(n=>n.startsWith(t)))score+=2;
      // A product phrase such as Twin Reverb or Jazz Chorus outranks the effect alone.
      if(i && (" "+tags+" ").includes(" "+words[i-1]+" "+t+" "))score+=32;
    }
    if(score && amps!==pedals && matchesKind(g))score+=11;
    if(source && !tokens.includes(source) && !words.includes(group) && !words.includes(slot))score=0;
    return {g,score};
  }).sort((a,b)=>b.score-a.score);
  // Keep complementary choices for multi-piece rigs but prune stray word matches.
  const fraction=/\b(with|plus|and|also)\b/.test(q) ? 0.34 : 0.45;
  const min=Math.max(1,scored[0].score*fraction);
  return scored.filter(x=>x.score>=min).map(x=>x.g);
}

const bankKey="pr-tone-bank-v1";
export type NamedTone={id:string;name:string;instrument:string;board:Board;fx:Effects};
function restore(raw:Board):Board{
  const b=board();
  if(!raw || !raw.fx || !Array.isArray(raw.off))throw Error("Invalid pedalboard.");
  for(const k of Object.keys(effectRanges) as Dial[]){
    const v=raw.fx[k];
    if(v===undefined)continue;
    const [min,max]=effectRanges[k];
    if(!Number.isFinite(v)||v<min||v>max)throw Error("Invalid setting.");
    b.fx[k]=v;
  }
  if(raw.fx.amp && AMP_MODEL_IDS.includes(raw.fx.amp))b.fx.amp=raw.fx.amp;
  if(raw.fx.cabModel && CAB_MODEL_IDS.includes(raw.fx.cabModel))b.fx.cabModel=raw.fx.cabModel;
  if(raw.fx.driveModel && DRIVE_MODEL_IDS.includes(raw.fx.driveModel))b.fx.driveModel=raw.fx.driveModel;
  if(raw.fx.fuzzModel && FUZZ_MODEL_IDS.includes(raw.fx.fuzzModel))b.fx.fuzzModel=raw.fx.fuzzModel;
  if(raw.fx.delayModel && DELAY_MODEL_IDS.includes(raw.fx.delayModel))b.fx.delayModel=raw.fx.delayModel;
  if(raw.fx.reverbModel && REVERB_MODEL_IDS.includes(raw.fx.reverbModel))b.fx.reverbModel=raw.fx.reverbModel;
  if(raw.fx.compModel && COMP_MODEL_IDS.includes(raw.fx.compModel))b.fx.compModel=raw.fx.compModel;
  if(typeof raw.fx.limiter==="boolean")b.fx.limiter=raw.fx.limiter;
  for(const s of order){
    if(raw.off.includes(s))b.off.push(s);
    const g=GEAR.find(g=>g.id===raw.models?.[s] && slotOf(g)===s);
    if(g)b.models[s]=g.id;
  }
  return b;
}
function readBank():NamedTone[]{
  const list=JSON.parse(localStorage.getItem(bankKey)??"[]");
  if(!Array.isArray(list))throw Error("Could not open saved rigs.");
  return list.map(r=>{
    if(!r || typeof r.id!=="string"||typeof r.name!=="string"||typeof r.instrument!=="string")throw Error("Invalid rig.");
    const b=restore(r.board);
    return {id:r.id,name:r.name,instrument:r.instrument,board:b,fx:output(b)};
  });
}
export function savedTones():NamedTone[]{
  try{return readBank()}catch{return []}
}
export function saveTone(name:string,instrument:string,b:Board){
  const current=readBank(),id=crypto.randomUUID();
  if(!name.trim())throw Error("Give your rig a name first.");
  if(current.some(r=>r.name.toLowerCase()===name.trim().toLowerCase()))throw Error("That name is taken. Give this version a different name.");
  localStorage.setItem(bankKey,JSON.stringify([{id,name:name.trim(),instrument,board:b},...current]));
  return id;
}
export function forgetTone(id:string){
  localStorage.setItem(bankKey,JSON.stringify(readBank().filter(r=>r.id!==id)));
}
