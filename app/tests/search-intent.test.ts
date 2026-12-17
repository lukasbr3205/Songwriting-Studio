import test from "node:test";
import assert from "node:assert/strict";
import { smartSearch, synthesizeCustomRig } from "../src/studio/smartSearch/engine.ts";
import { TONE_RECIPES, type ToneRecipe } from "../src/studio/smartSearch/toneRecipes.ts";
import { effectRanges } from "../src/storage/project.ts";

// Small fixture to test recognition independently of catalog growth and ordering.
const recipes:ToneRecipe[]=(["Keys & Piano","Vocal","Guitar"] as const).map((domain,i)=>({
  ...TONE_RECIPES[0],artist:"Harry Styles",songOrStyle:"Falling",title:"Falling · "+domain,
  id:"falling-"+i,domain,instrument:["piano","audio","guitar-clean"][i],
}));
const fixtures=[...recipes,{...recipes[0],artist:"Alicia Keys",songOrStyle:"Fallin'",title:"Fallin'",id:"near"}];

test("Title, artist, punctuation and common slips resolve to the same set of parts",()=>{
  for(const q of ["falling","“Falling” by Harry Styles","Harry Styles - Falling","Hary Stlyes fallign","faling by harry styles"]){
    const r=smartSearch(q,{recipes:fixtures});
    assert.equal(r.matchedSong,"Harry Styles · Falling",q);
    assert.equal(r.aiSuggestion,null);
    assert.deepEqual(r.results.map(i=>i.domain),["Keys & Piano","Vocal","Guitar"]);
    assert.equal(r.counts.recipe,3);
  }
  assert.equal(smartSearch("fallin’",{recipes:fixtures}).matchedSong,"Alicia Keys · Fallin'");
  assert.equal(smartSearch("falling slowly",{recipes:fixtures}).matchedSong,undefined);
  assert.equal(smartSearch("falling by someone else",{recipes:fixtures}).matchedSong,undefined);
});

test("A requested part takes precedence and missing parts get their own suggestion",()=>{
  for (const [part,domain] of [["vocal compressor","Vocal"],["guitar pedals","Guitar"],["piano","Keys & Piano"]]) {
    const r=smartSearch("Falling by Harry Styles "+part,{recipes:fixtures});
    assert.equal(r.results[0].domain,domain);
    assert.equal(r.aiSuggestion,null);
  }
  const r=smartSearch("Falling bass",{recipes:fixtures});
  assert.match(r.aiSuggestion!.instrument,/^bass/);
  assert.ok(smartSearch("Falling",{recipes:fixtures,filter:"lesson"}).results.every(i=>i.kind==="lesson"));
});

test("Unknown song names and unsupported scripts offer an honest guitar starting point",()=>{
  for(const query of ["Zzqx 439","constructor","🪐","星の夜"]){
    const r=smartSearch(query);
    assert.equal(r.matchedSong,undefined);
    assert.equal(r.aiSuggestion?.instrument,"guitar-clean");
    assert.match(r.aiSuggestion?.reasoning??"",/no specific tone/i);
  }
  assert.equal(smartSearch("   ").aiSuggestion,null);
  assert.equal(smartSearch("Zzqx",{includeAiSuggestion:false}).aiSuggestion,null);
});

test("Part selection distinguishes voice, keys, guitar and explicit settings",()=>{
  assert.equal(synthesizeCustomRig("electric piano")?.instrument,"epiano");
  assert.equal(synthesizeCustomRig("upright piano")?.instrument,"piano-felt");
  assert.equal(synthesizeCustomRig("dreamy telecaster pedalboard")?.instrument,"guitar-tele-twang");
  assert.equal(synthesizeCustomRig("warm vocal compressor")?.instrument,"audio");
  assert.equal(synthesizeCustomRig("fet vocal compressor")?.fx.compModel,"fet");
  const fx=synthesizeCustomRig("Telecaster amp gain 22 fuzz 47 chorus 36 delay 320ms no reverb")!.fx;
  assert.equal(fx.ampGain,22);
  assert.equal(fx.chorus,36);
  assert.equal(fx.delayTime,.32);
  assert.equal(fx.delayMix,24);
  assert.equal(fx.reverb,0);
  if(Object.hasOwn(effectRanges,"fuzz")) assert.equal(Reflect.get(fx,"fuzz"),47);
});

test("Explicit amp controls, negation and delay times override the style defaults",()=>{
  const rig=synthesizeCustomRig("guitar amp gain 5 bass 4 mids 6 treble 7")!;
  assert.equal(rig.amp,"clean-twin");
  assert.deepEqual([rig.fx.ampGain,rig.fx.low,rig.fx.mid,rig.fx.high],[50,-2.4,2.4,4.8]);
  const dry=synthesizeCustomRig("clean guitar no fuzz no delay")!.fx;
  assert.equal(dry.fuzz??0,0);
  assert.equal(dry.delayMix,0);
  assert.equal(dry.drive,0);
  const delay=synthesizeCustomRig("guitar delay 350ms")!.fx;
  assert.equal(delay.delay,0);
  assert.equal(delay.delayTime,.35);
  assert.ok(delay.delayMix!>0);
  assert.equal(synthesizeCustomRig("acoustic piano")!.instrument,"piano");
});
