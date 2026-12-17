// Build first. Run with a local preview or STUDIO_OFFLINE=1 for isolated CI.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { useOfflineBuild } from "./offline-fixture.mjs";
import { verifyPedals } from "./verify-pedals.mjs";

const { chromium } = createRequire(import.meta.url)("playwright-core");
const browser = await chromium.launch({
  ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" }),
  args: ["--disable-audio-output"],
});

async function run(width) {
  const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 960 } });
  await useOfflineBuild(context);
  const page = await context.newPage();
  page.setDefaultTimeout(7500);
  const errors = [];
  page.on("pageerror", err => errors.push(err.message));
  page.on("console", msg => { if (msg.type() === "error") errors.push(msg.text()); });
  const rb = (action, extra = "") => page.locator('[data-rb="' + action + '"]' + extra);
  const click = (action, extra) => rb(action, extra).click();
  const open = () => page.locator('[data-act="rig-open"]:visible').first().click();
  const tracks = page.locator(".timeline .track-head [data-act=select-track]");
  const selected = page.locator(".track-head.selected [data-act=select-track]");
  const signal = () => page.waitForFunction(() => document.querySelector("#master-meter").value > 0.001);
  const dismissed = () => page.waitForSelector("dialog.rb[open]", { state: "hidden" });
  const check = async name => {
    const bad = await page.evaluate(() => [
      document.documentElement,
      ...document.querySelectorAll("dialog.rb,.rb-layout,.rb-rack,.rb-work,.rb-foot,.ss-dialog,.ss-body"),
    ].filter(el => el.scrollWidth > el.clientWidth + 1)
      .map(el => [el.className || el.tagName, el.scrollWidth, el.clientWidth]));
    if (process.env.QA_SHOTS)
      await page.screenshot({ path: process.env.QA_SHOTS + "/" + name + width + ".png", animations: "disabled" });
    assert.deepEqual(bad, [], name + " horizontal overflow");
  };
  const choose = async (query, id) => {
    await page.fill("#rb-query", query);
    await page.click('#rb-items [data-rb=model][data-id="' + id + '"]');
  };
  try {
    await page.goto("http://127.0.0.1:4173/");
    await page.waitForSelector(".timeline");
    if (width === 1440 && process.env.STUDIO_OFFLINE === "1")
      console.log("Offline Web Audio probe", await verifyPedals(page));
    if (width === 390) await page.click("#theme-toggle");
    await page.fill("#project-name", "Tone test");
    await page.locator("#project-name").blur();
    const count = await tracks.count();
    await open();
    await page.waitForSelector("dialog.rb[open]");
    if (await rb("clear").isEnabled()) await click("clear");
    await choose("Coast clean", "coast-clean");
    await check("toneAmp");
    const dial = await page.locator(".rb-dial i").first().boundingBox();
    await page.mouse.move(dial.x+20,dial.y+20);
    await page.mouse.down();
    await page.mouse.move(dial.x+44,dial.y+4);
    await page.mouse.up();
    assert.ok(Number(await page.inputValue('[data-dial="ampGain"]'))>12);
    await page.click('.rb-tabs [data-index="1"]');
    await choose("Tube Screamer", "green-drive");
    await choose("dotted eighth", "dotted-375");
    const syncButton = page.locator(".rb-sync [data-time]:enabled").first();
    const ms = Number(await syncButton.getAttribute("data-time"));
    await syncButton.click();
    assert.equal(Number(await page.inputValue('[data-dial="delayTime"]')), ms / 1000);
    await choose("Big Muff", "wall-fuzz");
    assert.equal(await page.locator(".rb-stage").count(), 4);
    const fuzz = page.locator('[data-dial="fuzz"]');
    const initial = Number(await fuzz.inputValue());
    await fuzz.press("ArrowLeft");
    assert.equal(Number(await fuzz.inputValue()), initial - 1);
    await click("bypass");
    assert.equal(await rb("power", '[data-slot="Fuzz"]').getAttribute("aria-pressed"), "false");
    await click("power", '[data-slot="Fuzz"]');
    assert.equal(Number(await fuzz.inputValue()), initial - 1);
    await click("listen");
    await signal();
    assert.equal(await rb("listen").getAttribute("aria-pressed"), "true");
    await click("dry");
    assert.equal(await rb("dry").getAttribute("aria-pressed"), "true");
    await signal();
    await click("dry");
    await check("toneChain");
    await click("listen");
    const name = 'Glassy <b>blue</b> & "warm"';
    await page.fill("#rb-name", name);
    await click("save");
    await click("clear");
    await page.click('.rb-tabs [data-index="2"]');
    assert.equal(await rb("recall").textContent(), name);
    assert.equal(await rb("recall").locator("b").count(), 0);
    await click("recall");
    assert.equal(await page.locator(".rb-stage").count(), 4);
    await click("edit", '[data-slot="Fuzz"]');
    assert.equal(Number(await fuzz.inputValue()), initial - 1);
    await click("new");
    await dismissed();
    assert.equal(await tracks.count(), count + 1);
    const trackId = await selected.getAttribute("data-track");
    assert.ok(trackId);
    await page.keyboard.press("Control+s");
    await page.waitForFunction(() => /Saved locally/.test(document.querySelector("#status").textContent));
    await page.reload();
    await page.waitForFunction(() => document.querySelector("#project-name")?.value === "Tone test");
    await page.click('.track-head [data-act="select-track"][data-track="' + trackId + '"]');
    await open();
    await click("edit", '[data-slot="Fuzz"]');
    assert.equal(Number(await fuzz.inputValue()), initial - 1);
    await page.click('.rb-tabs [data-index="2"]');
    assert.equal(await rb("recall").textContent(), name);
    await check("toneSaved");
    await page.keyboard.press("Escape");
    await dismissed();

    await page.keyboard.press("Control+k");
    for (const query of ["falling", '"Falling" by Harry Styles']) {
      await page.fill("#smart-search-input", query);
      for (const part of ["piano", "vocal", "guitar"]) {
        const recipe = '[data-act="ss-apply-recipe"][data-recipe="harry-styles-falling-' + part + '"]';
        await page.waitForSelector(recipe);
      }
    }
    await check("toneFalling");
    await page.click('[data-act="ss-apply-recipe"][data-recipe="harry-styles-falling-vocal"]');
    await page.waitForSelector("#smart-search-modal", { state: "hidden" });
    assert.equal(await tracks.count(), count + 2);
    assert.equal(await selected.locator("small").innerText(), "Audio");
    assert.match(await selected.textContent(), /Falling/i);
    assert.equal(await page.locator('[data-fx-key="compModel"]').first().inputValue(), "opto");
    await check("toneVocal");
    await page.keyboard.press("Control+k");
    await page.fill("#smart-search-input", "Falling by Harry Styles");
    await page.click('[data-act="ss-arrange"]');
    assert.equal(await tracks.count(),count+5);
    await page.click('[data-act="undo"]');
    assert.equal(await tracks.count(),count+2);
    await page.keyboard.press("Control+k");
    await page.fill("#smart-search-input","TS-808");
    await check("toneGear");
    await page.click('[data-act="rig-open"][data-gear="green-drive"]');
    assert.match(await page.innerText(".rb-rack"),/Green Drive/);
    await click("close");
    await page.waitForSelector("#smart-search-input");
    await page.fill("#smart-search-input","zzxqb112-unfamiliar");
    await page.waitForSelector('[data-act="ss-audition"][data-custom-rig]');
    await page.fill("#smart-search-input","Falling");
    await page.click('[data-act="rig-open"][data-recipe="harry-styles-falling-vocal"]');
    assert.equal(await page.inputValue('[data-dial="compAttack"]'),"0.024");
    await click("close");
    assert.deepEqual(errors, []);
    console.log(width, "amp, independent pedals, sync, bypass, audition, saved rig, project restore, Falling recipes and vocal routing passed");
  } catch (err) {
    console.error(width, errors, await page.locator("#rb-notice, #status").allTextContents());
    if (process.env.QA_SHOTS) await page.screenshot({ path: process.env.QA_SHOTS + "/toneFailure" + width + ".png" });
    throw err;
  } finally {
    await context.close();
  }
}

try { for (const width of [1440, 390]) await run(width); }
finally { await browser.close(); }
