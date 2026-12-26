import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const url = process.argv[2] || "http://127.0.0.1:4173/";
const SHOTS_DIR = process.env.SHOTS_DIR || "";
if (SHOTS_DIR) fs.mkdirSync(SHOTS_DIR, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--disable-audio-output"] });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(`console.error: ${msg.text()}`);
  });

  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  await page.evaluate(() => { document.querySelector('[data-act="close-welcome"], .welcome-skip, .tour-skip')?.click(); });

  // Open FX Rack -> Synth sub-tab
  await page.click('[data-act="dock"][data-name="FX Rack"]');
  await page.waitForSelector('[data-act="fx-view-mode"][data-fx-view="synth"]');
  await page.click('[data-act="fx-view-mode"][data-fx-view="synth"]');

  // If current track is not MIDI/chord, create a Synth track
  const createBtn = await page.$('[data-act="synth-create-track"]');
  if (createBtn) {
    await createBtn.click();
  }
  await page.waitForSelector('[data-synth-editor]');

  // 1. Verify Macro View + visual/numeric deltas
  const macroSlider = page.locator('input[data-synth-macro="brightness"]');
  await macroSlider.fill("85");
  await page.click('[data-act="undo"]');
  assert.equal(await macroSlider.inputValue(), "50");
  await macroSlider.fill("85");
  const brightDelta = await page.locator('[data-synth-macro-delta="brightness:filterCutoff"] .synth-macro-pill-delta').textContent();
  if (!brightDelta || !brightDelta.includes("+")) {
    throw new Error(`Expected positive brightness delta, got: ${brightDelta}`);
  }

  // Capture Dark 1440 screenshot (Macro View)
  if (SHOTS_DIR) await page.screenshot({ path: path.join(SHOTS_DIR, "wave07-synth-macros-dark-1440.png"), fullPage: false });

  // 2. Switch across all 4 synth modes + inspect Additive harmonic sliders & SVG spectrum
  await page.click('[data-synth-tab-btn="osc"]');
  await page.waitForSelector('[data-synth-spectrum-svg]');
  for (const mode of ["subtractive", "wavetable", "fm", "additive"]) {
    await page.click(`[data-act="synth-set-mode"][data-synth-mode="${mode}"]`);
    const badge = await page.locator("[data-synth-mode-badge]").textContent();
    if (!badge) throw new Error(`Missing mode badge for ${mode}`);
  }
  const harmCount = await page.locator("[data-synth-harmonic]").count();
  if (harmCount !== 16) throw new Error(`Expected 16 additive harmonic sliders, got ${harmCount}`);

  // Capture Dark 1440 Additive Oscillator screenshot
  if (SHOTS_DIR) await page.screenshot({ path: path.join(SHOTS_DIR, "wave07-synth-additive-dark-1440.png"), fullPage: false });

  // 3. Verify Light theme
  const themeBtn = await page.$("#theme-toggle");
  if (themeBtn) {
    await themeBtn.click();
    if (SHOTS_DIR) await page.screenshot({ path: path.join(SHOTS_DIR, "wave07-synth-light-1440.png"), fullPage: false });
    await themeBtn.click();
  }

  // 4. Verify Filter & Env, LFO & Mod Matrix, Playability tabs
  await page.click('[data-synth-tab-btn="filter-env"]');
  await page.waitForSelector('[data-synth-env-svg="amp"]');
  await page.click('[data-synth-tab-btn="mod"]');
  await page.click('[data-act="synth-mod-add"]');
  const modRows = await page.locator("[data-synth-mod-row]").count();
  if (modRows < 1) throw new Error("Expected at least 1 mod matrix row after adding");
  await page.click('[data-synth-tab-btn="play"]');
  await page.waitForSelector('[data-synth-param="voiceMode"]');

  // 5. Save user patch, duplicate track, edit duplicate independently, verify isolation
  await page.evaluate(() => {
    window.prompt = () => "Wave 07 Verified Patch";
  });
  await page.click('[data-act="synth-save-patch"]');
  const original = await page.locator("[data-synth-editor]").getAttribute("data-track");
  await page.click('[data-act="synth-dup-to-track"]');
  const copy = await page.locator("[data-synth-editor]").getAttribute("data-track");
  assert.notEqual(copy, original);
  await page.click('[data-synth-tab-btn="macros"]');
  await page.locator('input[data-synth-macro="warmth"]').fill("90");
  const patches = () => page.evaluate(ids => ids.map(id => window.__studioMixTest.getProject().tracks
    .find(t => t.id === id)?.synthPatch?.macros.warmth), [original, copy]);
  assert.deepEqual(await patches(), [50, 90]);

  // 6. Render the production graph. A standalone oscillator cannot test the patch controls.
  const dspReport = await page.evaluate(async () => {
    const {createBaseSynthPatch, renderSynthVoice} = await import("./assets/audio/synthEngine.js");
    const {WebAudioSink} = await import("./assets/audio/webAudioSink.js");
    const {renderMixdownDetailed, decodeWav} = await import("./assets/audio/wav.js");
    const check = (ok, label) => { if (!ok) throw Error(label); };
    const result = {};
    for (const sr of [44100, 48000]) {
      const note = {pitch:69, velocity:1, when:.1, durationSec:.4, phaseTick:96};
      const patch = createBaseSynthPatch({osc1Wave:"sine", analogDrift:0, filterDrive:0, filterEnvAmount:0,
        filterCutoff:9000, osc2Level:0, subLevel:0, velToFilter:0, velToAmp:1,
        ampEnv:{attack:.01, decay:.05, sustain:1, release:.1}});
      const context = () => new OfflineAudioContext(2, sr, sr);
      const render = async (overrides={}, options={}, action) => {
        const ctx = context();
        const h = renderSynthVoice(ctx, ctx.destination, {...patch,...overrides}, {...note,...options});
        action?.(h);
        const data = (await ctx.startRendering()).getChannelData(0);
        check(data.every(Number.isFinite), "invalid PCM");
        return data;
      };
      const window = (x,a,b=1) => x.subarray(Math.round(a*sr),Math.round(b*sr));
      const peak = x => x.reduce((p,n) => Math.max(p,Math.abs(n)),0);
      const delta = (x,y) => peak(x.map((n,i) => n-y[i]));
      const sine = await render();
      const count = window(sine,.2,.45).reduce((n,x,i,arr) => n + (x>0 && arr[i-1]<=0),0);
      const max = peak(sine);
      check(Math.abs(count*4-440)<=4 && max>.05 && peak(window(sine,0,.1))===0 && peak(window(sine,.61))<1e-6,"pitch or gate");
      const soft = await render({},{velocity:.25});
      check(Math.abs(peak(soft)/max - .25)<.01,"velocity");
      const early = await render({ampEnv:{...patch.ampEnv,attack:.4}}, {durationSec:.1});
      check(Math.abs(peak(early)/max-.25)<.02 && peak(window(early,.31))===0,"early release");
      const live = await render({}, {}, h => h.release(.2));
      check(peak(window(live,.24,.26))>.3*max && peak(window(live,.31))===0,"MIDI release");
      const mod = (dest,source="lfo1") => [{id:"a",source,dest,depth:.75}];
      const wt = await render({mode:"wavetable"});
      const scan = await render({mode:"wavetable",modMatrix:mod("wtPos")});
      const fm = await render({mode:"fm"});
      const parallel = await render({mode:"fm",fmAlgorithm:"parallel"});
      const add = await render({mode:"additive"});
      for (const d of [wt, fm, add, scan, parallel]) {
        check(peak(d)>.02 && peak(window(d,.61))===0 && delta(d,sine)>.01, "missing voice or envelope");
      }
      check(delta(fm,parallel)>.01 && delta(wt,scan)>.01, "FM routing or table scan");
      check(peak(await render({mode:"additive",additivePartials:Array(16).fill(0)}))<1e-6,"zero harmonics");
      const trem = await render({modMatrix:mod("ampGain")}, {}, h => h.stop(.2));
      check(peak(window(trem,.29))===0,"tail after stop");
      const ctx = context();
      const sink = new WebAudioSink(ctx);
      for (let i=0;i<36;i++) {
        sink.noteOn({pitch:40+i,velocity:108,instrument:"synth",trackId:"s",
          synthPatch:{...patch,maxPolyphony:4,mode:["subtractive","fm","wavetable","additive"][i%4]}});
      }
      check(sink.activeVoiceCount===4,"voice stealing");
      sink.setSustain(true);
      for (let i=0;i<36;i++) sink.noteOff(40+i);
      check(sink.activeVoiceCount===4,"sustain");
      sink.setSustain(false);
      sink.panic();
      const stopped = await ctx.startRendering();
      check(peak(window(stopped.getChannelData(0),.2))===0 && sink.activeVoiceCount===0, "panic");
      sink.dispose();
      const midi = {version:2,ppq:480,id:"p",name:"Synth",key:"C",mode:"major",tempoMap:[{tick:0,bpm:120}],
        timeSignatures:[{tick:0,numerator:4,denominator:4}],
        tracks:[{id:"t",name:"Track",instrument:"synth",kind:"midi",synthPatch:patch,gainDb:0,pan:0,mute:false,solo:false,
          clips:[{kind:"midi",id:"clip",startTick:0,lengthTicks:960,notes:[{pitch:69,velocity:127,tick:96,durationTicks:384}]}]}]};
      const wav = await renderMixdownDetailed(midi, {sampleRate:sr,tailSeconds:0,includeReturns:false,bypassMasterNonlinear:true});
      const pcm = decodeWav(wav.wav).channelData[0];
      const onset = pcm.findIndex(x=>Math.abs(x)>.001)/sr;
      check(Math.abs(onset-.1)<.005 && peak(window(pcm,.65))<.0001,"WAV alignment");
      result[sr]={onset, hz:count*4, max, tableDelta:delta(wt,scan), fmDelta:delta(fm,parallel)};
    }
    return result;
  });

  // 7. Mobile 390x844 layout check (zero horizontal overflow)
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(150);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (SHOTS_DIR) await page.screenshot({ path: path.join(SHOTS_DIR, "wave07-synth-mobile-390.png"), fullPage: false });
  if (overflow > 2) {
    throw new Error(`Mobile horizontal overflow detected: ${overflow}px`);
  }

  await page.setViewportSize({width:1440,height:900});
  await page.click('[data-act="save"]');
  await page.waitForFunction(() => /saved/i.test(document.querySelector("#save-pill").textContent) &&
    !/unsaved/i.test(document.querySelector("#save-pill").textContent));
  await page.reload({waitUntil:"networkidle"});
  assert.deepEqual(await patches(), [50, 90]);
  if (errors.length > 0) {
    throw new Error(`Console/page errors:\n${errors.join("\n")}`);
  }
  console.log(JSON.stringify({ ok: true, wave: 7, overflow, dspReport, screenshots: SHOTS_DIR ? 4 : 0 }));
} finally {
  await browser.close();

}
