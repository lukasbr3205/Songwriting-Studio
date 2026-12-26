// Check the user-visible edit, stored media and export in a fresh browser profile.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { readFile } from "node:fs/promises";
const browser = await chromium.launch({channel:"chrome",args:["--disable-audio-output"]});
const errors = [];
try {
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  page.setDefaultTimeout(8000);
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(process.argv[2] ?? "http://127.0.0.1:4173/");
  await page.locator(".timeline").waitFor();
  const digest = await page.evaluate(async () => {
    const { IndexedDbProjectStore } = await import("./assets/storage/db.js");
    const { encodeWav } = await import("./assets/audio/wav.js");
    const { newProject } = await import("./assets/storage/project.js");
    const db = new IndexedDbProjectStore();
    const song = newProject("clip-placement", "Local take test");
    song.tempoMap = [{tick:0,bpm:120}];
    const rate = 44100;
    const tone = Float32Array.from({length:rate*3}, (_,i) => .25*Math.sin(2*Math.PI*i*(i<rate?330:448)/rate));
    const media = encodeWav([tone], rate);
    await db.putAudio("fixture",media,"audio/wav");
    const strip = {pan:0, gainDb:0, solo:false, mute:false};
    const dry = {kind:"audio", audioId:"fixture", lengthTicks:960};
    song.tracks = [
      {...strip,kind:"audio",id:"voice",instrument:"vocal",name:"Lead",clips:[
        {...dry,id:"first",name:"Earlier",startTick:0,offsetSeconds:0},
        {...dry,id:"second",name:"Later",startTick:2880,offsetSeconds:1.25, lengthTicks:1440},
      ]},
      {...strip,kind:"chord",id:"chords",instrument:"pad",mute:true,name:"Chords",clips:[
        {kind:"chord",id:"section",startTick:2880,lengthTicks:1440,chords:[{tick:0,durationTicks:1440,symbol:"D/A"}]},
      ]},
    ];
    await db.save(song);
    return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",media)));
  });
  await page.click("[data-act=open]");
  await page.click('[data-act=open-project][data-id="clip-placement"]');
  await page.locator(".waveform").first().waitFor({state:"attached"});
  await page.click('[data-name="FX Rack"]');
  await page.click('[data-fx-view="vocal"]');
  await page.click("[data-act=vocal-analyze]");
  await page.waitForFunction(() => document.querySelector("[data-vocal-note-out]")?.textContent === "E4");
  await page.selectOption("[data-vocal-clip]", "second");
  assert.equal(await page.locator("[data-vocal-pitch-svg] [data-kind]").count(),0);
  await page.click(".vocal-regions summary");
  await page.selectOption("[data-vocal-region]", "F major");
  await page.selectOption("[data-vocal-target-mode]", "chromatic");
  await page.check('[data-vocal-corr="enabled"]');
  await page.fill('[data-vocal-corr="amount"]',"100");
  await page.fill('[data-vocal-corr="toleranceCents"]',"0");
  await page.click("[data-act=vocal-render-corrected]");
  await page.locator("[data-vocal-render-summary]").waitFor();
  await page.click("[data-act=save]");
  await page.locator("#status").filter({hasText:"Saved locally"}).waitFor();
  await page.click(".menu summary");
  const [download] = await Promise.all([page.waitForEvent("download"),page.click("[data-act=backup]")]);
  const backup = await readFile(await download.path());
  const target = await browser.newPage();
  target.on("pageerror", e => errors.push(e.message));
  await target.goto(page.url());
  await target.locator(".timeline").waitFor();
  await target.setInputFiles("#restore-file",{name:"clip.pocket",mimeType:"application/octet-stream",buffer:backup});
  await target.locator(".waveform").nth(2).waitFor({state:"attached",timeout:8000});
  const result = await target.evaluate(async () => {
    const { IndexedDbProjectStore } = await import("./assets/storage/db.js");
    const { mixdown,decodeWav } = await import("./assets/audio/wav.js");
    const { prepareAudio } = await import("./assets/studio/recording.js");
    const db = new IndexedDbProjectStore();
    const [row] = await db.list();
    const project = await db.load(row.id);
    const [voice,chords,lead] = project.tracks;
    const source = voice.clips[1], clip = lead.clips[0];
    const orig = await db.getAudio(source.audioId);
    const digest = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",orig.data)));
    const raw = decodeWav((await db.getAudio(clip.audioId)).data);
    const startsMuted = lead.mute;
    voice.mute = true;
    lead.mute = false;
    await prepareAudio(project,db);
    const frequencies = [];
    for (const sampleRate of [44100,48000]) {
      const data = decodeWav(await mixdown(project,{sampleRate,tailSeconds:0})).channelData[0];
      if (data.subarray(0,sampleRate*3-1).some(x=>Math.abs(x)>.0001)) throw Error("Printed audio arrived early");
      let crossings = 0;
      for (let i=sampleRate*3.25; i<sampleRate*4.25;i++) if(data[i-1]<=0 && data[i]>0) crossings++;
      frequencies.push(crossings);
    }
    return {digest,clip,source,frequencies,startsMuted,seconds:raw.frameCount/raw.sampleRate,key:chords.clips[0].vocalKey};
  });
  assert.deepEqual(result.digest,digest);
  assert.equal(result.source.offsetSeconds,1.25);
  assert.notEqual(result.source.audioId,result.clip.audioId);
  assert.equal(result.clip.startTick,2880);
  assert.equal(result.clip.lengthTicks,1440);
  assert.equal(result.clip.offsetSeconds,0);
  assert.equal(result.seconds,1.5);
  assert.equal(result.startsMuted,true);
  assert.deepEqual(result.key,{root:"F",mode:"major"});
  for(const hz of result.frequencies) assert.ok(Math.abs(hz-440)<=2, String(hz));
  assert.deepEqual(errors,[]);
  console.log({rawIntact:true,startTick:result.clip.startTick,seconds:result.seconds,frequencies:result.frequencies});
} finally { await browser.close(); }
