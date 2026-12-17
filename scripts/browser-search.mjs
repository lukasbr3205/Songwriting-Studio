// Type through the real editor. Replacing the whole value would mask lost spaces.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { useOfflineBuild } from "./offline-fixture.mjs";
import { search, waitForResults } from "./search-fixture.mjs";

const { chromium } = createRequire(import.meta.url)("playwright-core");
const browser = await chromium.launch({
  ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" }),
  args: ["--disable-audio-output"],
});

async function run(width) {
  const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 900 } });
  await useOfflineBuild(context);
  const page = await context.newPage();
  const errors = [];
  page.setDefaultTimeout(8500);
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  const input = page.locator("#smart-search-input");
  const action = name => page.locator(".ss-dialog [data-act=" + name + "]").first();
  const check = async name => {
    const bad = await page.evaluate(() => [
      document.documentElement, ...document.querySelectorAll(".ss-dialog,.ss-body,.ss-card,.ss-style-grid")
    ].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.className));
    assert.deepEqual(bad, [], name);
    if (process.env.QA_SHOTS) await page.screenshot({
      path: process.env.QA_SHOTS + "/" + name + width + ".png", animations: "disabled",
    });
  };
  try {
    await page.goto("http://127.0.0.1:4173/");
    await page.waitForSelector(".timeline");
    if (width === 390) await page.click("#theme-toggle");
    await page.click(".ss-trigger-btn");
    await check("styles");
    const original = await input.elementHandle();
    const top = (await input.boundingBox()).y;
    await page.keyboard.type("  bluesy");
    await waitForResults(page, "bluesy");
    await page.keyboard.press("Space");
    await page.keyboard.type(" guitar ");
    await waitForResults(page,"bluesy  guitar");
    assert.equal(await input.inputValue(),"  bluesy  guitar ");
    assert.ok(await original.evaluate(e => e === document.activeElement));
    assert.equal(await action("ss-apply-recipe").getAttribute("data-recipe"),"style-bluesy");
    assert.ok(Math.abs(top - (await input.boundingBox()).y) < 1);
    await input.press("Home");
    for (let i = 0; i < 7; i++) await input.press("ArrowRight");
    await input.press("Delete");
    await waitForResults(page, "blues  guitar");
    assert.equal(await input.evaluate(e => e.selectionStart), 7);
    await page.keyboard.type("y");
    await waitForResults(page, "bluesy  guitar");
    await check("typed");
    await page.locator(".ss-dials summary").first().click();
    assert.match(await page.locator(".ss-dials").first().innerText(), /Drive.*24/);
    await action("ss-audition").click();
    await page.waitForFunction(() => document.querySelector("#master-meter").value > 0.001);
    await page.click('[data-act="rig-open"][data-recipe="style-bluesy"]');
    const rack = await page.innerText(".rb-strip");
    for (const name of ["Green Drive","Velvet Clean","Near Room"]) assert.ok(rack.includes(name), rack);
    const pedal = page.locator('[data-rb=power][data-slot=Drive]');
    await pedal.click();
    assert.equal(await pedal.getAttribute("aria-pressed"), "false");
    await page.click("[data-rb=close]");
    assert.equal(await input.inputValue(),"  bluesy  guitar ");
    await input.fill("unwanted results");
    await action("ss-clear").click();
    await waitForResults(page,"");
    await page.locator(".ss-styles summary").click();
    assert.equal(await page.locator(".ss-styles button:visible").count(), 24);
    await check("allStyles");
    await page.click('[data-query="Distortion Guitar"]');
    await waitForResults(page,"Distortion Guitar");
    await action("ss-new-track-recipe").click();
    assert.equal(await page.inputValue('[data-fx-key="ampGain"]'), "57");
    await page.locator('[data-act="rig-open"]:visible').first().click();
    await page.click('[data-rb=edit][data-slot=Drive]');
    assert.equal(await page.inputValue('[data-dial="drive"]'), "58");
    await page.click("[data-rb=close]");
    await page.keyboard.press("Control+k");
    await search(page,"guitar presets");
    await action("ss-more").click();
    assert.equal(await page.locator(".ss-card--recipe").count(),24);
    await input.fill("distorted guitar");
    await input.press("Enter");
    await waitForResults(page,"distorted guitar");
    assert.equal(await action("ss-apply-recipe").getAttribute("data-recipe"),"style-distortion");
    await input.fill("blues guitar");
    await page.click('[data-act=ss-filter][data-filter=recipe]');
    await waitForResults(page,"blues guitar");
    assert.equal(await action("ss-apply-recipe").getAttribute("data-recipe"),"style-bluesy");
    await input.fill("invalidated");
    await page.keyboard.press("Escape");
    await page.waitForSelector("#smart-search-modal",{state:"detached"});
    assert.deepEqual(errors, []);
    console.log(width,"typing, caret, preview, pedal bypass, preset settings, filter, clear, close and overflow passed");
  } finally {
    await context.close();
  }
}
try { for (const w of [1440,390]) await run(w); } finally { await browser.close(); }
