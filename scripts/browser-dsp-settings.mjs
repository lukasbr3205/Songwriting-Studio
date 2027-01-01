// Requires the local build preview on 4173. No microphone or files.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
const browser = await chromium.launch({channel: "chrome", args: ["--disable-audio-output"]});
try {
  const page = await browser.newPage({ viewport: {width: 1440, height: 900} });
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto("http://127.0.0.1:4173/");
  await page.click('[data-act="dock"][data-name="FX Rack"]');
  const calibrated = page.locator('[data-fx-key="calibratedDSP"]');
  const match = page.locator('[data-fx-key="tapeAutoGain"]');
  const read = async () => [await calibrated.isChecked(), await match.isChecked()];
  assert.deepEqual(await read(), [false, false]);
  await calibrated.check();
  assert.deepEqual(await read(), [true, false]);
  const preset = page.locator("[data-fx-preset-select]");
  await preset.selectOption("lofi-tape-cassette");
  assert.deepEqual(await read(), [true, false]);
  const desc = await match.getAttribute("aria-describedby");
  assert.match(await page.locator("#" + desc).innerText(), /raise volume/i);
  await match.locator("..").click();
  assert.deepEqual(await read(), [true, true]);
  await page.click('[data-act="undo"]');
  assert.deepEqual(await read(), [true, false]);
  await page.click('[data-act="redo"]');
  assert.deepEqual(await read(), [true, true]);
  assert.equal(await preset.inputValue(), "lofi-tape-cassette");
  await preset.selectOption("warm-fingerstyle");
  assert.equal(await preset.inputValue(), "warm-fingerstyle");
  assert.deepEqual(await read(), [true, true]);
  await preset.selectOption("flat");
  assert.deepEqual(await read(), [true, false]);
  await page.click('[data-act="undo"]');
  assert.deepEqual(await read(), [true, true]);
  const trackId = await calibrated.getAttribute("data-track");
  await page.click('[data-act="save"]');
  await page.waitForFunction(() => document.querySelector("#save-pill")?.dataset.state === "saved");
  const stored = await page.evaluate(async id => {
    const { IndexedDbProjectStore } = await import("./assets/storage/db.js");
    const db = new IndexedDbProjectStore();
    const { tracks } = await db.load((await db.list())[0].id);
    const fx = tracks.find(track => track.id === id).fx;
    return [fx.calibratedDSP, fx.tapeAutoGain, tracks.filter(t => t.fx?.calibratedDSP).length];
  }, trackId);
  assert.deepEqual(stored, [true, true, 1]);
  for (const width of [1152, 390, 320]) {
    await page.setViewportSize({width, height: 720});
    await calibrated.scrollIntoViewIfNeeded();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "overflow " + width);
  }
  await page.setViewportSize({width: 1440, height: 900});
  await page.click('[data-act="fx-view-mode"][data-fx-view="pedalboard"]');
  for (const type of ["pocket.drive.distortion", "pocket.drive.fuzz"]) {
    await page.selectOption("[data-pedal-add-select]", type);
    await page.click('[data-act="pedal-add"]');
    const option = page.locator('[data-plugin-param-bool="reduceAliasing"][data-plugin-type="' + type + '"]').first();
    assert.equal(await option.isChecked(), false);
    await option.check();
    assert.equal(await option.isChecked(), true);
    await page.click('[data-act="undo"]');
    assert.equal(await option.isChecked(), false);
    await page.click('[data-act="redo"]');
    assert.equal(await option.isChecked(), true);
  }
  await page.click('[data-act="fx-view-mode"][data-fx-view="rack"]');
  assert.equal(await page.locator('[data-plugin-param-bool="reduceAliasing"]:checked').count(), 2);
  assert.deepEqual(errors, []);
  console.log("PASS DSP opt-in, preset, disclosure, undo/redo, save and viewport checks");
} finally {
  await browser.close();
}
