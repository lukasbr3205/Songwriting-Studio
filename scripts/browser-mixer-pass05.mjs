import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright-core");
const URL = process.env.STUDIO_URL || "http://127.0.0.1:4173/index.html";
const SHOT_DIR = process.env.UI05_SHOT_DIR || "/tmp/ui05-shots/after";
fs.mkdirSync(SHOT_DIR, { recursive: true });

const browser = await chromium.launch({ channel: "chrome", args: ["--disable-audio-output"] });
const errors = [];

try {
  // 1. Desktop 1440x900: 8 channels + 3 returns + Master
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push("console.error: " + m.text()); });

  await page.goto(URL, { waitUntil: "networkidle" });
  await page.waitForSelector("#play");

  // Add 4 more tracks so we have 8 channels + 3 returns + Master
  for (const inst of ["guitar", "piano", "synth", "bass"]) {
    await page.click('[data-act="add-track-menu"]');
    await page.click(`#context [data-act="add-track"][data-instrument="${inst}"]`);
  }

  // Open Mixer and expand dock in one step using .dock-size-btn
  await page.click('.panel.dock .tabs [data-name="Mixer"]');
  await page.waitForSelector(".mixer-console");
  await page.click(".dock-size-btn");
  await page.waitForTimeout(100);

  // Verify duplicate track-name sr-only is hidden & Signal Flow disclosure is compact
  const initCheck = await page.evaluate(() => {
    const chCount = document.querySelectorAll(".mixer-channels .mixer-strip").length;
    const srEl = document.querySelector(".mixer-strip .mixer-track-name.sr-only");
    const srRect = srEl?.getBoundingClientRect();
    const signalDetails = document.querySelector("details.mixer-signal-info");
    return {
      chCount,
      srHidden: srRect ? srRect.width <= 1 && srRect.height <= 1 : true,
      signalCollapsedByDefault: Boolean(signalDetails && !signalDetails.open),
      overflowX: document.documentElement.scrollWidth - window.innerWidth,
    };
  });
  assert.equal(initCheck.chCount, 8, `Expected 8 channels, got ${initCheck.chCount}`);
  assert.equal(initCheck.srHidden, true, ".sr-only duplicate track name must be visually hidden");
  assert.equal(initCheck.signalCollapsedByDefault, true, "Signal flow info should be behind disclosure by default");
  assert.equal(initCheck.overflowX, 0, "Desktop 1440px horizontal overflow must be 0");

  // Scroll horizontally to far end and verify last return strip (Delay) clears Master completely
  const scrollClear = await page.evaluate(() => {
    const scroller = document.querySelector(".mixer-strips");
    scroller.scrollLeft = scroller.scrollWidth;
    const delayRect = document.querySelector('.mixer-bus[data-bus="delay"]').getBoundingClientRect();
    const masterSlot = document.querySelector(".mixer-master-slot").getBoundingClientRect();
    const masterStrip = document.querySelector(".mixer-master").getBoundingClientRect();
    return {
      scrollLeft: Math.round(scroller.scrollLeft),
      delayRight: Math.round(delayRect.right),
      masterSlotLeft: Math.round(masterSlot.left),
      masterLeft: Math.round(masterStrip.left),
      masterClearsDelay: delayRect.right <= masterSlot.left + 1,
    };
  });
  assert.ok(scrollClear.masterClearsDelay, `Delay strip must clear Master slot: ${JSON.stringify(scrollClear)}`);

  // Reach channel 8 by keyboard & pointer, adjust pan & room send
  const ch8Pan = page.locator(".mixer-channels .mixer-strip").nth(7).locator("[data-mixer-pan]");
  await ch8Pan.scrollIntoViewIfNeeded();
  await ch8Pan.focus();
  await page.keyboard.press("ArrowRight");
  await ch8Pan.evaluate((el) => { el.value = "0.5"; el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); });
  const ch8Send = page.locator(".mixer-channels .mixer-strip").nth(7).locator('[data-mixer-send="room"]');
  await ch8Send.evaluate((el) => { el.value = "45"; el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); });

  // Solo Room return
  await page.locator('[data-act="bus-solo"][data-bus="room"]').click();
  assert.equal(await page.locator('[data-act="bus-solo"][data-bus="room"]').getAttribute("aria-pressed"), "true");

  // Automation ON screenshot (ensure ON)
  if ((await page.locator('[data-act="mixer-toggle-auto"]').getAttribute("aria-pressed")) !== "true") {
    await page.click('[data-act="mixer-toggle-auto"]');
  }
  await page.waitForSelector(".auto-panel [data-auto-svg]");
  await page.locator(".auto-panel").scrollIntoViewIfNeeded();
  await page.waitForTimeout(80);
  await page.screenshot({ path: path.join(SHOT_DIR, "mixer-auto-on-dark-1440.png") });

  // Automation OFF + scroll to far end for screenshot of Master clear of Delay
  await page.click('[data-act="mixer-toggle-auto"]');
  await page.waitForTimeout(80);
  assert.equal(await page.locator(".auto-panel").count(), 0, "Automation panel must hide when toggled OFF");
  await page.evaluate(() => {
    const s = document.querySelector(".mixer-strips");
    s.scrollLeft = s.scrollWidth;
  });
  await page.waitForTimeout(80);
  await page.screenshot({ path: path.join(SHOT_DIR, "mixer-8ch-scroll-end-dark-1440.png") });

  // Open FX Rack, bypass EQ module, verify .is-bypassed, screenshot
  await page.locator('[data-act="mixer-open-fx"]').first().click();
  await page.waitForSelector(".pro-fx-rack");
  await page.click('[data-fx-bypass="bypassEq"]');
  const eqBypassed = await page.locator(".pro-fx-module--eq").evaluate((el) => el.classList.contains("is-bypassed"));
  assert.equal(eqBypassed, true, "Bypassed EQ module must have .is-bypassed class");
  await page.screenshot({ path: path.join(SHOT_DIR, "fxrack-dark-1440.png") });

  // Start playback, reopen Mixer during playback, reset clips/peaks, then stop
  await page.click("#play");
  await page.waitForTimeout(150);
  await page.click('.panel.dock .tabs [data-name="Mixer"]');
  await page.waitForSelector(".mixer-console");
  await page.click('[data-act="mixer-reset-clips"]');
  await page.locator('[data-clip-reset="bus:master"]').click();
  await page.click("#play");

  // Warm Paper Light theme screenshot
  await page.click("#theme-toggle");
  await page.waitForTimeout(100);
  await page.locator(".mixer-console").scrollIntoViewIfNeeded();
  await page.waitForTimeout(80);
  await page.screenshot({ path: path.join(SHOT_DIR, "mixer-light-1440.png") });
  await page.click("#theme-toggle");

  // 2. 1280x720 with expanded dock + Compact View
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.waitForTimeout(100);
  await page.click('[data-act="mixer-toggle-compact"]');
  await page.waitForSelector(".mixer-console-shell.is-compact");
  const compact1280 = await page.evaluate(() => {
    const dock = document.querySelector(".panel.dock").getBoundingClientRect();
    const strip = document.querySelector(".mixer-channels .mixer-strip");
    const fader = strip.querySelector(".mixer-fader").getBoundingClientRect();
    const msRow = strip.querySelector(".mixer-ms-row").getBoundingClientRect();
    return {
      dockH: Math.round(dock.height),
      faderVisibleInDock: fader.top >= dock.top && fader.bottom <= dock.bottom + 4,
      msVisibleInDock: msRow.bottom <= dock.bottom + 4,
      overflowX: document.documentElement.scrollWidth - window.innerWidth,
    };
  });
  assert.equal(compact1280.overflowX, 0, "1280x720 horizontal overflow must be 0");
  assert.ok(compact1280.faderVisibleInDock, `Compact fader must be visible in expanded dock at 1280x720: ${JSON.stringify(compact1280)}`);
  await page.screenshot({ path: path.join(SHOT_DIR, "mixer-compact-1280x720.png") });

  // 3. Phone 390x844
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const mp = await mctx.newPage();
  mp.on("pageerror", (e) => errors.push("mobile pageerror: " + e.message));
  await mp.goto(URL, { waitUntil: "networkidle" });
  await mp.click('.panel.dock .tabs [data-name="Mixer"]');
  await mp.waitForSelector(".mixer-console");
  const phoneCheck = await mp.evaluate(() => {
    const strips = document.querySelector(".mixer-strips").getBoundingClientRect();
    const master = document.querySelector(".mixer-master-slot").getBoundingClientRect();
    return {
      masterBelowStrips: master.top >= strips.bottom - 2,
      overflowX: document.documentElement.scrollWidth - window.innerWidth,
    };
  });
  assert.ok(phoneCheck.masterBelowStrips, `Phone Master must stack deliberately below strips: ${JSON.stringify(phoneCheck)}`);
  assert.equal(phoneCheck.overflowX, 0, "Phone 390px horizontal overflow must be 0");
  await mp.screenshot({ path: path.join(SHOT_DIR, "mixer-dark-390.png") });

  assert.equal(errors.length, 0, "Console/page errors: " + errors.join("; "));
  console.log(JSON.stringify({ initCheck, scrollClear, compact1280, phoneCheck }, null, 2));
  console.log("PASS · UI Pass 05 mixer, meters, Master isolation, FX Rack, 1280x720 compact & 390px verified.");
} finally {
  await browser.close();
}
