// Run after npm run build. STUDIO_OFFLINE=1 uses only compiled local files.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { useOfflineBuild } from "./offline-fixture.mjs";
import { search } from "./search-fixture.mjs";

const { chromium } = createRequire(import.meta.url)("playwright-core");
const browser = await chromium.launch({
  ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" }),
  args: ["--disable-audio-output"],
});

async function run(width) {
  const context = await browser.newContext({ viewport: {width, height: 900} });
  await useOfflineBuild(context);
  const p = await context.newPage();
  p.setDefaultTimeout(8500);
  const errors = [];
  p.on("pageerror", e => errors.push(e.message));
  p.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  const act = (name, extra = "") => p.locator('[data-act="tr-' + name + '"]' + extra).first();
  const click = (name, extra) => act(name, extra).click();
  const signal = () => p.waitForFunction(() => document.querySelector("#master-meter").value > 0.001);
  const fit = async () => {
    const over = await p.evaluate(() => [document.documentElement, ...document.querySelectorAll(".tr-root, .tr-layout, .tr-cs-grid, .tr-labs-wrap")]
      .filter(e => e.scrollWidth > e.clientWidth + 1).map(e => [e.className, e.scrollWidth, e.clientWidth]));
    assert.deepEqual(over, []);
  };
  try {
    await p.goto("http://127.0.0.1:4173/");
    await p.waitForSelector(".timeline");
    if (width === 1440 && process.env.STUDIO_OFFLINE === "1") {
      const peaks = await p.evaluate(async () => {
        const { ICONIC_SONG_PRESETS } = await import("/assets/studio/smartSearch/iconicSongPresets.js");
        const { buildPluginChain } = await import("/assets/audio/plugins.js");
        const { impulse } = await import("/assets/audio/mix.js");
        const results = {};
        for (const { id, fx } of ICONIC_SONG_PRESETS) {
          const ctx = new OfflineAudioContext(2, 24000, 24000);
          const src = ctx.createOscillator();
          src.frequency.value = 220;
          const gain = ctx.createGain();
          gain.gain.value = 0.12;
          src.connect(gain);
          const chain = buildPluginChain(ctx, gain, ctx.destination, fx, impulse);
          src.start();
          src.stop(0.4);
          const audio = await ctx.startRendering();
          chain.disconnect();
          results[id] = audio.getChannelData(0).reduce((peak, v) => Math.max(peak, Math.abs(v)), 0);
        }
        return results;
      });
      assert.equal(Object.keys(peaks).length, 25);
      for (const [id, peak] of Object.entries(peaks)) assert.ok(peak > 0.001 && peak < 1, id + " peak " + peak);
      console.log("All 25 song presets produced finite, non-silent and unclipped test signals");
    }
    if (width === 390) await p.click("#theme-toggle");
    await p.click(".ss-trigger-btn");
    await search(p,"Foo Fighters Everlong");
    await p.click('[data-act=rig-open][data-recipe=iconic-foo-fighters-everlong]');
    assert.equal(await p.inputValue("#rb-circuit"), "4x12-v30");
    await p.click("[data-rb=ab]");
    await p.selectOption("#rb-circuit","2x12-open");
    await p.click("[data-rb=ab]");
    assert.equal(await p.inputValue("#rb-circuit"), "4x12-v30");
    await p.click("[data-rb=ab]");
    assert.equal(await p.inputValue("#rb-circuit"), "2x12-open");
    await p.click("[data-rb=listen]");
    await signal();
    await p.click("[data-rb=close]");
    await p.waitForSelector("#smart-search-input");
    await p.keyboard.press("Escape");
    await p.click('[data-view=lessons]');
    await p.click('[data-mode=theory]');
    assert.equal(new URL(p.url()).hash, "#theory");
    await fit();
    assert.equal(await p.locator(".tr-toc-item").count(), 12);
    const input = await p.locator("#tr-search").elementHandle();
    await input.click();
    await p.keyboard.type("secondary dominant");
    await p.waitForSelector(".tr-search-header");
    assert.ok(await input.evaluate(e => document.activeElement === e && e.value === "secondary dominant"));
    await click("clear-search");
    await p.waitForSelector(".tr-chapter");
    await click("bookmark");
    await p.fill("#tr-chapter-notes", "Try two beats on IV.");
    await click("quiz-answer");
    await p.waitForSelector(".tr-quiz-feedback");
    await p.reload();
    assert.equal(await p.inputValue("#tr-chapter-notes"), "Try two beats on IV.");
    await p.waitForSelector(".tr-quiz-feedback");
    await click("subview","[data-subview=bookmarks]");
    assert.equal(await p.locator(".tr-example-card").count(),1);
    await p.selectOption("#tr-transpose","D");
    await click("play");
    await signal();
    await p.waitForSelector(".tr-chord-block.is-current");
    await click("play");
    assert.equal(await p.locator(".tr-chord-block.is-current").count(),0);
    await click("inspect-chord");
    await click("voicing-next");
    await click("strum-grip");
    await signal();
    await click("inspect-next");
    await fit();
    await click("subview","[data-subview=labs]");
    await p.click("button[data-act=tr-cof-key][data-key=G]");
    assert.equal(await p.inputValue("#tr-transpose"),"G");
    await click("lab-tab","[data-lab=scales]");
    assert.equal(await p.locator("[data-act=tr-scale]").count(),14);
    await click("scale");
    await click("play-scale");
    await signal();
    await click("play-raw");
    assert.match(await act("play-raw").innerText(), /Stop/);
    await click("play-raw");
    assert.doesNotMatch(await act("play-raw").innerText(), /Stop/);
    await fit();
    await click("subview","[data-subview=cheatsheet]");
    assert.equal(await p.locator(".tr-cs-panel").count(),6);
    await fit();
    await click("subview","[data-subview=labs]");
    await click("lab-tab","[data-lab=sandbox]");
    await click("sb-beats");
    await click("sb-move","[data-dir='1']");
    await click("sb-clear");
    await p.selectOption("#tr-transpose","D");
    await click("sb-undo");
    await click("sb-undo");
    assert.equal(await act("sb-inspect").getAttribute("data-symbol"),"D");
    assert.equal(await act("load").getAttribute("data-beats"),"2,4,4,4");
    await click("play-sandbox");
    await signal();
    await click("play-sandbox");
    await fit();
    await click("load");
    await p.waitForSelector(".timeline");
    await p.click(".menu summary");
    const [dl] = await Promise.all([p.waitForEvent("download"),p.click("[data-act=export]")]);
    const proj = JSON.parse(await readFile(await dl.path(),"utf8"));
    const clip = proj.tracks.find(t => t.kind === "chord").clips.at(-1);
    assert.deepEqual(clip.chords.map(c => [c.symbol,c.tick/proj.ppq,c.durationTicks/proj.ppq]),
      [["D",0,2],["A",2,4],["Bm",6,4],["G",10,4]]);
    assert.equal(clip.lengthTicks,14*proj.ppq);
    assert.deepEqual(errors, []);
    console.log(width, "cabinet A/B, audio, search, notes, quizzes, inspector, labs, transpose, undo, Studio timing and layout passed");
  } catch (e) {
    console.error(width,errors,await p.locator("#status").textContent());
    if (process.env.QA_SHOTS) await p.screenshot({ path: process.env.QA_SHOTS+"/theory-error"+width+".png" });
    throw e;
  } finally { await context.close(); }
}
try { for (const width of [1440,390]) await run(width); } finally { await browser.close(); }
