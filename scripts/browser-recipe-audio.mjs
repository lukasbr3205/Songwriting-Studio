// Probe actual audio samples from the isolated preview and the saved song graph.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
const browser = await chromium.launch({channel:"chrome", args:["--disable-audio-output"]});
try {
  const page = await browser.newPage();
  await page.goto("http://127.0.0.1:4173/");
  const results = await page.evaluate(async () => {
    const { ALL_SMART_RECIPES } = await import("./assets/studio/smartSearch/toneRecipes.js");
    const { resolveRecipeChain, instantiateResolvedDevices, buildTrackApplyPlan, applyPlanToTrack } = await import("./assets/studio/smartSearch/recipeChain.js");
    const { DevicePreviewEngine } = await import("./assets/audio/devicePreview.js");
    const { renderMixdownDetailed } = await import("./assets/audio/wav.js");
    const { demo } = await import("./assets/studio/parts.js");
    const { parseProject } = await import("./assets/storage/project.js");
    const recipe = ALL_SMART_RECIPES.find(r=>r.id==="generic-soft-electric-piano");
    const resolved = resolveRecipeChain(recipe);
    const render = async (wet, cancel=false) => {
      const ctx = new OfflineAudioContext(2,48000,48000);
      const preview = new DevicePreviewEngine(ctx);
      const play = () => preview.previewInstrumentId(resolved.instrument, resolved.fx, "sustained", false,
        wet ? instantiateResolvedDevices(resolved) : []);
      await play();
      if (cancel) {
        await play();
        preview.stop();
      }
      const out = await ctx.startRendering();
      preview.dispose();
      return out.getChannelData(0);
    };
    const strip = await render(false);
    const full = await render(true);
    const stopped = await render(true,true);
    const rms = data => Math.sqrt(data.reduce((s,x) => s+x*x,0)/data.length);
    const song = demo();
    const tr = song.tracks[0];
    applyPlanToTrack(tr,buildTrackApplyPlan(tr,resolved,"replace"));
    tr.solo = true;
    const mix = await renderMixdownDetailed(parseProject(JSON.parse(JSON.stringify(song))),{rangeEndTick:960,tailSeconds:.1});
    return {wet:rms(full),change:rms(full.map((v,i)=>v-strip[i])),stopped:rms(stopped),peak:mix.peak};
  });
  console.log(results);
  assert.ok(results.wet>.0001 && results.change>.0001 && results.peak>.0001);
  assert.equal(results.stopped,0);
} finally { await browser.close(); }
