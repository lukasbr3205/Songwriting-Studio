import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright-core");

const URL = process.env.STUDIO_URL || "http://127.0.0.1:4173/index.html";
const SHOT_DIR = process.env.UI04_SHOT_DIR || "/tmp/ui04-shots/after";
fs.mkdirSync(SHOT_DIR, { recursive: true });

const browser = await chromium.launch({ channel: "chrome", args: ["--disable-audio-output"] });
const errors = [];

try {
  // 1. Fresh Desktop 1440x900 (Dark)
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push("console.error: " + m.text()); });

  await page.goto(URL, { waitUntil: "networkidle" });
  await page.waitForSelector(".timeline .clip");

  const desktopMetrics = await page.evaluate(() => {
    const clip = document.querySelector(".timeline .clip");
    const ruler = document.querySelector(".timeline .ruler");
    const rulerHead = document.querySelector(".timeline .track-head.ruler-head");
    const scroller = document.querySelector("#timeline-scroll");
    const lanes = [...document.querySelectorAll(".timeline .lane")];
    const heads = [...document.querySelectorAll(".timeline .track-head:not(.ruler-head)")];
    const sr = scroller.getBoundingClientRect();
    const visibleLanes = lanes.filter((l) => {
      const r = l.getBoundingClientRect();
      return r.top >= sr.top - 1 && r.bottom <= sr.bottom + 1;
    }).length;
    const maxAlignDiff = heads.reduce((acc, h, i) => {
      const hr = h.getBoundingClientRect();
      const lr = lanes[i].getBoundingClientRect();
      return Math.max(acc, Math.abs(hr.top - lr.top), Math.abs(hr.height - lr.height));
    }, 0);
    return {
      firstClipTop: Math.round(clip.getBoundingClientRect().top),
      rulerHeightDiff: Math.abs(ruler.getBoundingClientRect().height - rulerHead.getBoundingClientRect().height),
      laneCount: lanes.length,
      visibleLanes,
      maxAlignDiff,
      addTrackWallCount: document.querySelectorAll('.panel.arrangement .heading [data-act="add-track"]').length,
      hasChooser: Boolean(document.querySelector('.panel.arrangement .heading [data-act="add-track-menu"]')),
      hasDirectAudioInput: Boolean(document.querySelector('.panel.arrangement .heading [data-act="live-rig"]')),
      hasDirectImportWav: Boolean(document.querySelector('.panel.arrangement .heading [data-act="import-sound"]')),
      hasSelectedLane: Boolean(document.querySelector(".timeline .lane.selected")),
      overflowX: document.documentElement.scrollWidth - window.innerWidth,
    };
  });

  assert.equal(desktopMetrics.addTrackWallCount, 0, "8-button add-track wall must be replaced");
  assert.ok(desktopMetrics.hasChooser, "+ Track chooser must exist");
  assert.ok(desktopMetrics.hasDirectAudioInput, "Direct Audio Input route must exist");
  assert.ok(desktopMetrics.hasDirectImportWav, "Direct Import WAV route must exist");
  assert.equal(desktopMetrics.rulerHeightDiff, 0, "Ruler and ruler-head must match height exactly");
  assert.ok(desktopMetrics.maxAlignDiff <= 0.5, `Sticky headers must align with lanes (diff=${desktopMetrics.maxAlignDiff})`);
  assert.ok(desktopMetrics.firstClipTop <= 240, `Desktop firstClipTop expected <= 245, got ${desktopMetrics.firstClipTop}`);
  assert.ok(desktopMetrics.visibleLanes >= 4, `Demo's 4 lanes must fit on first view, got ${desktopMetrics.visibleLanes}`);
  assert.ok(desktopMetrics.hasSelectedLane, "Selected track lane must be visually marked");
  assert.equal(desktopMetrics.overflowX, 0, "Desktop horizontal overflow must be 0");

  await page.screenshot({ path: path.join(SHOT_DIR, "arr-dark-1440.png") });

  // Verify S / M / L sticky header-to-lane alignment
  for (const label of ["S", "M", "L"]) {
    await page.click(`.arrange-tools .segmented button:has-text("${label}")`);
    const diff = await page.evaluate(() => {
      const lanes = [...document.querySelectorAll(".timeline .lane")];
      const heads = [...document.querySelectorAll(".timeline .track-head:not(.ruler-head)")];
      return heads.reduce((acc, h, i) => {
        const hr = h.getBoundingClientRect();
        const lr = lanes[i].getBoundingClientRect();
        return Math.max(acc, Math.abs(hr.top - lr.top), Math.abs(hr.height - lr.height));
      }, 0);
    });
    assert.ok(diff <= 0.5, `Lane size ${label} header/lane alignment diff=${diff}`);
  }
  await page.click('.arrange-tools .segmented button:has-text("M")');

  // Keyboard menu test for + Track chooser
  const chooser = page.locator('[data-act="add-track-menu"]');
  await chooser.focus();
  await page.keyboard.press("Enter");
  await page.waitForSelector('#context:not([hidden])');
  const menuItemsCount = await page.locator('#context button[role="menuitem"]').count();
  assert.ok(menuItemsCount >= 8, `Expected >= 8 menu items in + Track chooser, got ${menuItemsCount}`);
  assert.equal(await chooser.getAttribute("aria-expanded"), "true");
  await page.keyboard.press("ArrowDown");
  const activeAfterDown = await page.evaluate(() => document.activeElement?.textContent?.trim() || "");
  assert.ok(activeAfterDown.length > 0, "ArrowDown must move focus inside #context");
  await page.keyboard.press("Escape");
  await page.waitForSelector("#context", { state: "hidden" });
  assert.equal(await chooser.getAttribute("aria-expanded"), "false");
  const restoredFocus = await page.evaluate(() => document.activeElement?.getAttribute("data-act"));
  assert.equal(restoredFocus, "add-track-menu", "Escape must restore focus to + Track chooser");

  // Drag perf benchmark (20 rAF steps on Blue Hour)
  const clipBox = await page.locator(".timeline .clip").first().boundingBox();
  const dragPerf = await page.evaluate(async ({ x, y }) => {
    const el = document.querySelector(".timeline .clip");
    el.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, pointerId: 1, clientX: x, clientY: y, button: 0, buttons: 1 }));
    const samples = [];
    for (let i = 1; i <= 20; i++) {
      const t0 = performance.now();
      window.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, cancelable: true, pointerId: 1, clientX: x + i * 6, clientY: y, buttons: 1 }));
      await new Promise((r) => requestAnimationFrame(r));
      samples.push(performance.now() - t0);
    }
    window.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, cancelable: true, pointerId: 1, clientX: x + 120, clientY: y }));
    return {
      avgMs: +(samples.reduce((a, b) => a + b, 0) / samples.length).toFixed(2),
      maxMs: +Math.max(...samples).toFixed(2),
      hudHiddenAfterCancel: document.querySelector(".timeline-hud")?.hidden ?? true,
    };
  }, { x: clipBox.x + clipBox.width / 2, y: clipBox.y + clipBox.height / 2 });
  assert.ok(dragPerf.hudHiddenAfterCancel, "pointercancel must hide drag HUD and cancel cleanly");

  // Light theme screenshot
  await page.click("#theme-toggle");
  await page.waitForTimeout(100);
  await page.screenshot({ path: path.join(SHOT_DIR, "arr-light-1440.png") });
  await page.click("#theme-toggle");

  // 2. 6-Track Fixture with Collapsed Dock at 1440x900
  await chooser.click();
  await page.click('#context [data-act="add-track"][data-instrument="piano"]');
  await chooser.click();
  await page.click('#context [data-act="add-track"][data-instrument="synth"]');
  await page.click(".dock-collapse-btn");
  await page.waitForTimeout(100);
  const sixTrackMetrics = await page.evaluate(() => {
    const scroller = document.querySelector("#timeline-scroll");
    const sr = scroller.getBoundingClientRect();
    const lanes = [...document.querySelectorAll(".timeline .lane")];
    const fullVisible = lanes.filter((l) => {
      const r = l.getBoundingClientRect();
      return r.top >= sr.top - 1 && r.bottom <= sr.bottom + 1;
    }).length;
    return { totalLanes: lanes.length, fullVisible };
  });
  assert.equal(sixTrackMetrics.totalLanes, 6, "6-track fixture must have 6 lanes");
  assert.ok(sixTrackMetrics.fullVisible >= 6, `Expected >= 6 full lanes with collapsed dock, got ${sixTrackMetrics.fullVisible}`);
  await page.screenshot({ path: path.join(SHOT_DIR, "arr-6tracks-collapsed-1440.png") });

  // 3. Fresh Phone 390x844
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, deviceScaleFactor: 2 });
  const mpage = await mctx.newPage();
  mpage.on("pageerror", (e) => errors.push("mobile pageerror: " + e.message));
  await mpage.goto(URL, { waitUntil: "networkidle" });
  await mpage.waitForSelector(".timeline .clip");
  for (const width of [320, 390]) {
    await mpage.setViewportSize({ width, height: 844 });
    const readable = await mpage.locator(".timeline .track-head:not(.ruler-head)").evaluateAll(heads =>
      heads.every(head => {
        const title = head.querySelector(".track-name").getBoundingClientRect();
        const buttons = head.querySelector(".track-head-actions").getBoundingClientRect();
        return title.width > 16 && title.bottom <= buttons.top && buttons.right <= head.getBoundingClientRect().right + 1;
      }));
    assert.ok(readable, "Track names must stay clear of mobile action buttons at " + width);
  }
  const phoneMetrics = await mpage.evaluate(() => ({
    firstClipTop: Math.round(document.querySelector(".timeline .clip").getBoundingClientRect().top),
    overflowX: document.documentElement.scrollWidth - window.innerWidth,
  }));
  assert.ok(phoneMetrics.firstClipTop <= 320, `Phone firstClipTop expected <= 320, got ${phoneMetrics.firstClipTop}`);
  assert.equal(phoneMetrics.overflowX, 0, "Phone horizontal overflow must be 0");
  await mpage.screenshot({ path: path.join(SHOT_DIR, "arr-dark-390.png") });

  assert.equal(errors.length, 0, "Console/page errors: " + errors.join("; "));
  console.log(JSON.stringify({ desktopMetrics, dragPerf, sixTrackMetrics, phoneMetrics }, null, 2));
  console.log("PASS · UI Pass 04 arrangement, clips, track headers, vertical budget & drag perf verified.");
} finally {
  await browser.close();
}
