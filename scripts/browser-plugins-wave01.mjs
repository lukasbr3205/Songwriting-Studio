/**
 * Wave 01 Browser Verification Suite (Real Chrome DSP + End-to-End Studio UI).
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { chromium } from "playwright-core";

// Use the same local preview as the other browser checks.
const base = new URL(process.argv[2] ?? "http://127.0.0.1:4173/");
assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(base.hostname));
const baseUrl = base.href;
const shotDir = process.env.PLUGIN_W01_SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), "plugin-w01-"));
fs.mkdirSync(shotDir, { recursive: true });

const launchOpts = {
  headless: true,
  args: ["--disable-audio-output"],
};
if (process.env.CHROME_PATH) {
  launchOpts.executablePath = process.env.CHROME_PATH;
} else if (fs.existsSync("/usr/bin/google-chrome")) {
  launchOpts.executablePath = "/usr/bin/google-chrome";
} else {
  launchOpts.channel = "chrome";
}

const browser = await chromium.launch(launchOpts);

try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const consoleErrors = [];
  page.on("pageerror", (err) => consoleErrors.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });

  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.waitForSelector(".clip", { timeout: 10000 });

  // PART 1: Real OfflineAudioContext DSP Proofs in Chrome
  const dsp = await page.evaluate(async () => {
    const { MixGraph } = await import("./assets/audio/mixGraph.js");
    const { defaultPluginRegistry, GAIN_DEVICE_TYPE_ID } = await import("./assets/audio/plugin/index.js");
    const { newProject } = await import("./assets/storage/project.js");

    const sr = 44100;
    const durSec = 0.25;
    const frames = Math.floor(sr * durSec);
    const settleStart = Math.floor(sr * 0.05);

    async function renderSineThroughTrack(plugins, { silent = false, trackIndex = 0, neighborPlugins = undefined } = {}) {
      const octx = new OfflineAudioContext(2, frames, sr);
      const proj = newProject("p-dsp", "DSP Fixture");
      proj.tracks = [
        { id: "t-main", name: "Main", kind: "midi", instrument: "pad", gainDb: 0, pan: 0, mute: false, solo: false, clips: [] },
        { id: "t-neighbor", name: "Neighbor", kind: "midi", instrument: "pad", gainDb: 0, pan: 0, mute: false, solo: false, clips: [] },
      ];
      if (plugins !== undefined) proj.tracks[0].plugins = plugins;
      if (neighborPlugins !== undefined) proj.tracks[1].plugins = neighborPlugins;

      const graph = new MixGraph(octx, { bypassMasterNonlinear: true, includeReturns: false, bpm: 120 });
      graph.syncProject(proj, 120);

      const targetId = proj.tracks[trackIndex].id;
      const ch = graph.ensureTrackChannel(targetId, { gainDb: 0, pan: 0 });

      const buf = octx.createBuffer(1, frames, sr);
      const data = buf.getChannelData(0);
      if (!silent) {
        for (let i = 0; i < frames; i++) {
          data[i] = 0.5 * Math.sin((2 * Math.PI * 440 * i) / sr);
        }
      }
      const src = octx.createBufferSource();
      src.buffer = buf;
      src.connect(ch.input);
      src.start(0);

      const rendered = await octx.startRendering();
      const chL = rendered.getChannelData(0);
      let peak = 0;
      let sumSq = 0;
      let nonFinite = 0;
      let count = 0;
      for (let i = settleStart; i < frames; i++) {
        const v = chL[i];
        if (!Number.isFinite(v)) nonFinite++;
        const a = Math.abs(v);
        if (a > peak) peak = a;
        sumSq += v * v;
        count++;
      }
      const rms = Math.sqrt(sumSq / count);
      graph.dispose();
      return { peak, rms, nonFinite };
    }

    const g1 = defaultPluginRegistry.createInstance(GAIN_DEVICE_TYPE_ID, { params: { gainDb: -6 } });
    const g2 = defaultPluginRegistry.createInstance(GAIN_DEVICE_TYPE_ID, { params: { gainDb: -6 } });

    const dryUndef = await renderSineThroughTrack(undefined);
    const dryEmpty = await renderSineThroughTrack([]);
    const minus6 = await renderSineThroughTrack([g1]);
    const bypassed = await renderSineThroughTrack([{ ...g1, bypass: true }]);
    const twoCopies = await renderSineThroughTrack([g1, g2]);
    const oneBypassed = await renderSineThroughTrack([{ ...g1, bypass: true }, g2]);
    const silentOut = await renderSineThroughTrack([g1], { silent: true });

    const gMinus12 = defaultPluginRegistry.createInstance(GAIN_DEVICE_TYPE_ID, { params: { gainDb: -12 } });
    const neighborClean = await renderSineThroughTrack(undefined, { trackIndex: 1 });
    const neighborWithTrack0Plugin = await renderSineThroughTrack([gMinus12], { trackIndex: 1 });

    const unknownOut = await renderSineThroughTrack([
      { instanceId: "dev_u1", typeId: "acme.future.reverb", stateVersion: 1, bypass: false, params: { size: 80 } },
    ]);

    const liveCtx = new OfflineAudioContext(2, 1024, sr);
    const liveProj = newProject("p-live", "Live Fixture");
    liveProj.tracks = [
      { id: "t-1", name: "Track 1", kind: "midi", instrument: "pad", gainDb: 0, pan: 0, mute: false, solo: false, clips: [] },
      { id: "t-2", name: "Track 2", kind: "midi", instrument: "pad", gainDb: 0, pan: 0, mute: false, solo: false, clips: [] },
    ];
    liveProj.tracks[0].plugins = [g1];
    const liveGraph = new MixGraph(liveCtx, { bypassMasterNonlinear: true, includeReturns: false });
    liveGraph.syncProject(liveProj, 120);
    const hostA = liveGraph.getTrackPluginChainHost("t-1");
    const hostB = liveGraph.getTrackPluginChainHost("t-2");
    const rebuildBeforeA = hostA.getRebuildCount();
    const rebuildBeforeB = hostB.getRebuildCount();
    liveProj.tracks[0].plugins = [{ ...g1, params: { gainDb: -12 } }];
    liveGraph.syncProject(liveProj, 120);
    const rebuildAfterA = hostA.getRebuildCount();
    const rebuildAfterB = hostB.getRebuildCount();
    liveGraph.dispose();

    return {
      ratioMinus6: minus6.rms / dryUndef.rms,
      peakRatioMinus6: minus6.peak / dryUndef.peak,
      ratioBypass: bypassed.rms / dryUndef.rms,
      ratioTwoCopies: twoCopies.rms / dryUndef.rms,
      ratioOneBypassed: oneBypassed.rms / dryUndef.rms,
      silentPeak: silentOut.peak,
      silentNonFinite: silentOut.nonFinite,
      neighborRatio: neighborWithTrack0Plugin.rms / neighborClean.rms,
      oldProjectDelta: Math.abs(dryUndef.rms - dryEmpty.rms),
      unknownRatio: unknownOut.rms / dryUndef.rms,
      rebuildDeltaA: rebuildAfterA - rebuildBeforeA,
      rebuildDeltaB: rebuildAfterB - rebuildBeforeB,
    };
  });

  const expectedMinus6 = Math.pow(10, -6 / 20);
  const expectedMinus12 = Math.pow(10, -12 / 20);

  assert.ok(Math.abs(dsp.ratioMinus6 - expectedMinus6) < 0.002, `-6 dB RMS ratio ${dsp.ratioMinus6}`);
  assert.ok(Math.abs(dsp.peakRatioMinus6 - expectedMinus6) < 0.002, `-6 dB peak ratio ${dsp.peakRatioMinus6}`);
  assert.ok(Math.abs(dsp.ratioBypass - 1) < 0.001, `Bypass ratio ${dsp.ratioBypass}`);
  assert.ok(Math.abs(dsp.ratioTwoCopies - expectedMinus12) < 0.002, `Two copies ratio ${dsp.ratioTwoCopies}`);
  assert.ok(Math.abs(dsp.ratioOneBypassed - expectedMinus6) < 0.002, `One bypassed ratio ${dsp.ratioOneBypassed}`);
  assert.equal(dsp.silentPeak, 0, "Silent input must stay strictly silent");
  assert.equal(dsp.silentNonFinite, 0, "No NaN/Infinity samples");
  assert.ok(Math.abs(dsp.neighborRatio - 1) < 0.001, `Neighbor track ratio ${dsp.neighborRatio}`);
  assert.ok(dsp.oldProjectDelta < 1e-6, `Old project parity delta ${dsp.oldProjectDelta}`);
  assert.ok(Math.abs(dsp.unknownRatio - 1) < 0.001, `Unknown device passthrough ratio ${dsp.unknownRatio}`);
  assert.equal(dsp.rebuildDeltaA, 0, "Param edit must update Track A in place with 0 rebuilds");
  assert.equal(dsp.rebuildDeltaB, 0, "Param edit on Track A must cause 0 rebuilds on Track B");

  // Compare actual PCM from each output with the same low-level dry source.
  const proof = await page.evaluate(async () => {
    const { buildRigMonitorChain } = await import("./assets/studio/recording.js");
    const { samples } = await import("./assets/audio/webAudioSink.js");
    const { decodeWav, mixdown } = await import("./assets/audio/wav.js");
    const { stemPlan, renderStems } = await import("./assets/audio/stems.js");
    const { newProject, PPQ } = await import("./assets/storage/project.js");
    const { defaultPluginRegistry, GAIN_DEVICE_TYPE_ID } = await import("./assets/audio/plugin/index.js");
    const sr = 48000;
    const signal = new AudioBuffer({numberOfChannels:1, sampleRate:sr, length:sr});
    const data = signal.getChannelData(0);
    for (let i=0; i<data.length; i++) data[i] = .08 * Math.sin(2*Math.PI*330*i/sr);
    const rms = data => {
      const chunk = data.slice(2400,9600);
      return Math.sqrt(chunk.reduce((a,x)=>a+x*x,0) / chunk.length);
    };
    const gain = defaultPluginRegistry.createInstance(GAIN_DEVICE_TYPE_ID,{params:{gainDb:-6}});
    const p = newProject("test", "Insert paths");
    const track = {id:"take", name:"Take", kind:"audio", instrument:"audio", gainDb:0, pan:0,
      mute:false, solo:false, clips:[{kind:"audio",id:"clip",audioId:"test-sine",startTick:0,
      lengthTicks:PPQ,offsetSeconds:0}]};
    p.tracks = [track];
    const renderMonitor = async (target) => {
      const ctx = new OfflineAudioContext(2, sr/4, sr);
      const split = ctx.createChannelMerger(2);
      const source = ctx.createBufferSource();
      source.buffer = signal;
      const rig = buildRigMonitorChain(ctx, {}, target, 120);
      source.connect(split,0,0);
      source.connect(rig.input);
      rig.output.connect(split,0,1);
      split.connect(ctx.destination);
      source.start();
      const out = await ctx.startRendering();
      rig.dispose();
      return { dry:rms(out.getChannelData(0)), wet:rms(out.getChannelData(1)), missing:rig.unavailable };
    };
    const plain = await renderMonitor(track);
    const withGain = await renderMonitor({...track,plugins:[gain]});
    const off = await renderMonitor({...track,plugins:[gain],fxBypass:true});
    const future = await renderMonitor({...track,plugins:[{...gain,stateVersion:gain.stateVersion+1}]});
    const opts = {sampleRate:sr,tailSeconds:0,includeReturns:false,bypassMasterNonlinear:true};
    const measure = wav => rms(decodeWav(wav).channelData[0]);
    const stem = async wet => {
      let level;
      await renderStems(p,stemPlan(p),wet,new AbortController().signal,()=>{},async (song,options)=>{
        const wav = await mixdown(song,options);
        level = measure(wav);
        return wav;
      },opts);
      return level;
    };
    samples.set("test-sine",signal);
    try {
      const reference = measure(await mixdown(p,opts));
      track.plugins = [gain];
      const processed = measure(await mixdown(p,opts));
      return {monitor:withGain.wet/plain.wet, dryCapture:withGain.dry/plain.dry,
        rackBypass:off.wet/plain.wet, future:future.wet/plain.wet, missing:future.missing,
        mixdown:processed/reference, wetStem:(await stem(true))/reference,
        dryStem:(await stem(false))/reference};
    } finally { samples.delete("test-sine"); }
  });
  for (const [pathName, ratio] of Object.entries(proof)) {
    const expected = ["monitor","mixdown","wetStem"].includes(pathName) ? expectedMinus6 : 1;
    assert.ok(Math.abs(ratio - expected) < .002, `${pathName} ratio was ${ratio}, expected ${expected}`);
  }
  console.log("48 kHz monitor, WAV and stem checks", proof);

  // PART 2: Real Studio UI Journey
  await page.click('[data-act="dock"][data-name="FX Rack"]');
  await page.waitForSelector(".pro-fx-rack");
  await page.waitForSelector("[data-device-chain]");
  assert.equal(await page.locator(".pro-fx-module").count(), 4);
  await page.screenshot({ path: path.join(shotDir, "before-fx-rack-dark-1440.png") });

  await page.click('[data-act="plugin-add"][data-plugin-type="pocket.utility.gain"]');
  await page.click('[data-act="plugin-add"][data-plugin-type="pocket.utility.gain"]');
  await page.waitForSelector("[data-plugin-instance]");
  assert.equal(await page.locator(".device-card").count(), 2);

  const instIds = await page.locator(".device-card").evaluateAll((els) =>
    els.map((el) => el.getAttribute("data-plugin-instance")),
  );
  assert.notEqual(instIds[0], instIds[1]);

  const num1 = page.locator(`[data-plugin-param-num="gainDb"][data-plugin-instance="${instIds[0]}"]`);
  await num1.fill("-6");
  await num1.blur();
  assert.equal(
    (await page.locator(`[data-plugin-output="gainDb"][data-plugin-instance="${instIds[0]}"]`).textContent())?.trim(),
    "-6.0 dB",
  );

  const bypass2 = page.locator(`[data-plugin-bypass="${instIds[1]}"]`);
  await bypass2.click();
  assert.equal(await bypass2.getAttribute("aria-pressed"), "true");

  await page.screenshot({ path: path.join(shotDir, "after-fx-rack-dark-1440.png") });

  await page.click("#theme-toggle");
  await page.waitForTimeout(150);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), 0);
  await page.screenshot({ path: path.join(shotDir, "after-fx-rack-light-1440.png") });
  await page.click("#theme-toggle");
  await page.waitForTimeout(100);

  await page.click('[data-act="save"]');
  await page.waitForTimeout(400);
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForSelector(".clip", { timeout: 10000 });
  await page.click('[data-act="dock"][data-name="FX Rack"]');
  await page.waitForSelector("[data-device-chain]");
  await page.waitForSelector(".device-card");
  assert.equal(await page.locator(".device-card").count(), 2);
  assert.equal(
    (await page.locator(`[data-plugin-output="gainDb"][data-plugin-instance="${instIds[0]}"]`).textContent())?.trim(),
    "-6.0 dB",
  );
  assert.equal(
    await page.locator(`[data-plugin-bypass="${instIds[1]}"]`).getAttribute("aria-pressed"),
    "true",
  );

  const num1Reload = page.locator(`[data-plugin-param-num="gainDb"][data-plugin-instance="${instIds[0]}"]`);
  await num1Reload.fill("-12");
  await num1Reload.blur();
  assert.equal(
    (await page.locator(`[data-plugin-output="gainDb"][data-plugin-instance="${instIds[0]}"]`).textContent())?.trim(),
    "-12.0 dB",
  );
  await page.click('[data-act="undo"]');
  assert.equal(
    (await page.locator(`[data-plugin-output="gainDb"][data-plugin-instance="${instIds[0]}"]`).textContent())?.trim(),
    "-6.0 dB",
  );

  const exportMenu = page.locator("details.menu").filter({ has: page.locator("#wav-export") });
  await exportMenu.locator("summary").click();
  const downloadPromise = page.waitForEvent("download", { timeout: 30000 });
  await page.click("#wav-export");
  const dl = await downloadPromise;
  const wavBuf = fs.readFileSync(await dl.path());
  assert.equal(wavBuf.subarray(0, 4).toString("ascii"), "RIFF");
  assert.equal(wavBuf.subarray(8, 12).toString("ascii"), "WAVE");
  assert.ok(wavBuf.byteLength > 44100);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), 0);
  await page.locator(".device-chain-section").scrollIntoViewIfNeeded();
  assert.ok(await page.locator(".pro-fx-preset-select").evaluate(el => el.offsetHeight < 60));
  for (const width of [320,390]) {
    await page.setViewportSize({width,height:844});
    assert.ok(await page.locator(".device-card").evaluateAll(cards =>
      cards.length===2 && cards.every(el => el.scrollWidth <= el.clientWidth + 1)));
  }
  await page.locator(".device-chain-section").evaluate(el=>el.scrollIntoView({block:"center"}));
  await page.screenshot({ path: path.join(shotDir, "after-fx-rack-mobile-390.png") });
  await page.locator("[data-plugin-reset]").first().click();
  assert.equal(await num1Reload.inputValue(), "0");
  await page.locator("[data-plugin-remove]").last().click();
  assert.equal(await page.locator(".device-card").count(), 1);

  assert.deepEqual(consoleErrors, [], `Console errors: ${consoleErrors.join("; ")}`);
  console.log("PASS · Wave 01 Plugin Architecture (real Chrome DSP + UI + save/reload + undo + WAV export)");
  console.log(JSON.stringify(dsp, null, 2));
} finally {
  await browser.close();

}
