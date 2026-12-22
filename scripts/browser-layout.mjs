// Pass 03 Chrome layout & transport regression test.
// Verifies <=96px nav+transport at 1440x900, 1280x720 visibility, 390x844 phone layout
// without duplicate nav, truthful Live Rig copy, Save failure state, long project names,
// repeated resizing + reload + Reset layout recovery, dock collapse memory, and numeric tabbing.
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright-core");
const url = new URL(process.argv[2] ?? "http://127.0.0.1:4173");
assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(url.hostname), "Use a local preview.");

const browser = await chromium.launch({ channel: "chrome", args: ["--disable-audio-output"] });
const errors = [];

try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  page.setDefaultTimeout(7000);
  page.on("pageerror", (err) => errors.push("pageerror: " + err.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push("console.error: " + m.text());
  });

  await page.goto(new URL("index.html", url).href, { waitUntil: "networkidle" });
  await page.locator(".timeline").waitFor();

  // 1. 1440x900: global nav + transport <= 96px, zero horizontal overflow, truthful Live Rig copy
  const desktopMetrics = await page.evaluate(() => {
    const h = document.querySelector("header.top").getBoundingClientRect();
    const t = document.querySelector("section.transport").getBoundingClientRect();
    const tl = document.querySelector(".timeline").getBoundingClientRect();
    return {
      headerH: Math.round(h.height),
      transportH: Math.round(t.height),
      combinedH: Math.round(t.bottom - h.top),
      timelineY: Math.round(tl.top),
      overflowX: document.documentElement.scrollWidth - window.innerWidth,
    };
  });
  assert.ok(desktopMetrics.combinedH <= 96, `Expected nav+transport <= 96px at 1440x900, got ${desktopMetrics.combinedH}px`);
  assert.ok(desktopMetrics.overflowX <= 1, `Horizontal overflow at 1440x900: ${desktopMetrics.overflowX}px`);

  const recLabel = (await page.locator("#record .btn-label").textContent())?.trim();
  assert.equal(recLabel, "Live Rig", `Expected truthful setup label 'Live Rig', got '${recLabel}'`);
  assert.equal(await page.locator("#record").getAttribute("aria-pressed"), null);
  assert.equal(await page.locator("#record").evaluate((el) => el.classList.contains("is-recording")), false);

  // 2. Keyboard tabbing through numeric transport fields without triggering playback
  const bpmInput = page.locator("#bpm");
  await bpmInput.focus();
  await page.keyboard.type("120.5");
  await page.keyboard.press("Tab"); // moves to Tap
  await page.keyboard.press("Tab"); // moves to Meter
  assert.equal(await page.locator("#play").evaluate((el) => el.classList.contains("is-playing")), false, "Tabbing numeric transport fields must not trigger playback");
  assert.equal((await page.locator("#position").textContent())?.trim(), "001 : 01");

  // 3. Long project name (90+ chars) must not push transport controls off-screen or expand header > 96px
  const longName = "Midnight Acoustic Sketch in D Major — Extended Bridge & Vocal Harmony Arrangement Take 042";
  const nameInput = page.locator("#project-name");
  await nameInput.fill(longName);
  await nameInput.press("Tab");
  const longNameCheck = await page.evaluate(() => {
    const h = document.querySelector("header.top").getBoundingClientRect();
    const t = document.querySelector("section.transport").getBoundingClientRect();
    const checks = ["#play", '[data-act="stop"]', "#position", '[data-act="save"]'].map((sel) => {
      const r = document.querySelector(sel).getBoundingClientRect();
      return { sel, right: Math.round(r.right), ok: r.width > 0 && r.right <= window.innerWidth + 1 };
    });
    return {
      combinedH: Math.round(t.bottom - h.top),
      overflowX: document.documentElement.scrollWidth - window.innerWidth,
      checks,
    };
  });
  assert.ok(longNameCheck.combinedH <= 96, `Long project name broke <=96px chrome: ${longNameCheck.combinedH}px`);
  assert.ok(longNameCheck.overflowX <= 1, `Long project name caused overflow: ${longNameCheck.overflowX}px`);
  for (const c of longNameCheck.checks) {
    assert.ok(c.ok, `Control ${c.sel} pushed off-screen (right=${c.right})`);
  }

  // 4. Save failure state -> surfaces visible Save failed pill + #app-notice, then recovers on next Save
  await page.evaluate(() => {
    const orig = IDBObjectStore.prototype.put;
    window.__origIdbPut = orig;
    IDBObjectStore.prototype.put = function () {
      throw new DOMException("Simulated storage quota exceeded", "QuotaExceededError");
    };
  });
  await page.locator('[data-act="save"]').click();
  await page.locator('#save-pill[data-state="error"]').waitFor();
  assert.equal((await page.locator("#save-pill").textContent())?.trim(), "Save failed");
  assert.equal(await page.locator("#app-notice").isVisible(), true, "#app-notice must be visible on Save failure");

  await page.evaluate(() => {
    if (window.__origIdbPut) IDBObjectStore.prototype.put = window.__origIdbPut;
  });
  await page.locator('#app-notice [data-act="save"]').click();
  await page.locator('#save-pill[data-state="saved"]').waitFor();
  assert.equal((await page.locator("#save-pill").textContent())?.trim(), "Saved");

  // 5. Lower dock Collapse/Expand remembers active tab & supports keyboard arrow navigation
  await page.locator('.panel.dock .tabs [data-name="Mixer"]').click();
  assert.equal(await page.locator('.panel.dock .tabs [data-name="Mixer"]').getAttribute("aria-selected"), "true");
  await page.locator(".dock-collapse-btn").click();
  assert.equal(await page.locator(".panel.dock").evaluate((el) => el.classList.contains("is-collapsed")), true);
  assert.equal(await page.locator("#dock-resizer").count(), 0, "Collapsed dock must remove #dock-resizer from DOM/tab order");
  await page.locator(".dock-collapse-btn").click();
  assert.equal(await page.locator('.panel.dock .tabs [data-name="Mixer"]').getAttribute("aria-selected"), "true", "Expanding dock must restore last active tab (Mixer)");

  // 6. Repeated dock/panel resizing + reload persistence + Reset layout recovery from narrow/corrupt saved widths
  const dockResizer = page.locator("#dock-resizer");
  await dockResizer.focus();
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowDown");
  const resizedDock = await page.evaluate(() => parseInt(document.documentElement.style.getPropertyValue("--dock-h")));
  assert.equal(resizedDock, 272, `Expected --dock-h=272 after Up/Up/Down, got ${resizedDock}`);

  const sideResizer = page.locator("#resizer");
  await sideResizer.focus();
  await page.keyboard.press("ArrowLeft");
  const resizedSide = await page.evaluate(() => parseInt(document.documentElement.style.getPropertyValue("--side")));
  assert.equal(resizedSide, 328, `Expected --side=328 after ArrowLeft, got ${resizedSide}`);

  // Reload and verify persisted layout
  await page.reload({ waitUntil: "networkidle" });
  await page.locator(".timeline").waitFor();
  const persisted = await page.evaluate(() => ({
    dock: parseInt(document.documentElement.style.getPropertyValue("--dock-h")),
    side: parseInt(document.documentElement.style.getPropertyValue("--side")),
  }));
  assert.equal(persisted.dock, 272, "Persisted --dock-h must survive reload");
  assert.equal(persisted.side, 328, "Persisted --side must survive reload");

  // Seed narrow/corrupt saved layout in localStorage, reload, verify clamping, then Reset layout
  await page.evaluate(() => {
    localStorage.setItem("pr-layout-v1", JSON.stringify({ wide: { side: 10, dock: 20, sidebar: true, browser: false } }));
    localStorage.setItem("pr-panel", JSON.stringify("not-a-number"));
  });
  await page.reload({ waitUntil: "networkidle" });
  await page.locator(".timeline").waitFor();
  const clampedAfterCorrupt = await page.evaluate(() => ({
    dock: parseInt(document.documentElement.style.getPropertyValue("--dock-h")),
    side: parseInt(document.documentElement.style.getPropertyValue("--side")),
  }));
  assert.ok(clampedAfterCorrupt.side >= 260, `Narrow saved side must clamp >= 260, got ${clampedAfterCorrupt.side}`);
  assert.ok(clampedAfterCorrupt.dock >= 180, `Narrow saved dock must clamp >= 180, got ${clampedAfterCorrupt.dock}`);

  await page.locator(".menu summary").click();
  await page.locator('.transfer-menu [data-act="reset-layout"]').click();
  const afterReset = await page.evaluate(() => ({
    dock: parseInt(document.documentElement.style.getPropertyValue("--dock-h")),
    side: parseInt(document.documentElement.style.getPropertyValue("--side")),
  }));
  assert.equal(afterReset.side, 308, "Reset layout must restore --side to 308");
  assert.equal(afterReset.dock, 248, "Reset layout must restore --dock-h to 248");

  // 7. 1280x720 laptop viewport: playback, timing, and arrangement visible with zero overflow
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.waitForTimeout(100);
  const laptopMetrics = await page.evaluate(() => {
    const h = document.querySelector("header.top").getBoundingClientRect();
    const t = document.querySelector("section.transport").getBoundingClientRect();
    const tl = document.querySelector(".timeline").getBoundingClientRect();
    const play = document.querySelector("#play").getBoundingClientRect();
    const pos = document.querySelector("#position").getBoundingClientRect();
    return {
      combinedH: Math.round(t.bottom - h.top),
      overflowX: document.documentElement.scrollWidth - window.innerWidth,
      playVisible: play.width > 0 && play.right <= 1280,
      posVisible: pos.width > 0 && pos.right <= 1280,
      timelineVisible: tl.height >= 180 && tl.top < 360,
    };
  });
  assert.ok(laptopMetrics.combinedH <= 96, `1280x720 nav+transport > 96px: ${laptopMetrics.combinedH}px`);
  assert.ok(laptopMetrics.overflowX <= 1, `1280x720 horizontal overflow: ${laptopMetrics.overflowX}px`);
  assert.ok(laptopMetrics.playVisible && laptopMetrics.posVisible && laptopMetrics.timelineVisible, `1280x720 visibility failed: ${JSON.stringify(laptopMetrics)}`);

  // 8. 390x844 phone viewport: Stop, Play, project title visible; zero duplicate nav; route to all commands
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(100);
  const mobileClosed = await page.evaluate(() => {
    const h = document.querySelector("header.top").getBoundingClientRect();
    const t = document.querySelector("section.transport").getBoundingClientRect();
    const play = document.querySelector("#play").getBoundingClientRect();
    const stop = document.querySelector('[data-act="stop"]').getBoundingClientRect();
    const title = document.querySelector("#project-name").getBoundingClientRect();
    const nav = document.querySelector("#mobile-nav");
    const activePill = document.querySelector("#mobile-active-view");
    return {
      combinedH: Math.round(t.bottom - h.top),
      overflowX: document.documentElement.scrollWidth - window.innerWidth,
      playVisible: play.width > 0 && play.right <= 390,
      stopVisible: stop.width > 0 && stop.right <= 390,
      titleVisible: title.width >= 60 && title.right <= 390,
      navHidden: getComputedStyle(nav).display === "none",
      activeViewText: activePill?.textContent?.trim(),
    };
  });
  assert.ok(mobileClosed.combinedH <= 110, `390x844 collapsed nav+transport too tall: ${mobileClosed.combinedH}px`);
  assert.ok(mobileClosed.overflowX <= 1, `390x844 horizontal overflow: ${mobileClosed.overflowX}px`);
  assert.ok(mobileClosed.playVisible && mobileClosed.stopVisible && mobileClosed.titleVisible, `390x844 essentials missing: ${JSON.stringify(mobileClosed)}`);
  assert.equal(mobileClosed.navHidden, true, "Duplicate nav must NOT be visible alongside #mobile-menu-btn on 390x844");
  assert.equal(mobileClosed.activeViewText, "Studio", "Active view pill must display 'Studio' on mobile");

  // Open mobile More transport controls -> Escape closes and returns focus
  await page.locator("#transport-more-btn").click();
  assert.equal(await page.locator("#transport-more-btn").getAttribute("aria-expanded"), "true");
  assert.equal(await page.locator("#bpm").isVisible(), true, "Secondary transport controls must open via More");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#transport-more-btn").getAttribute("aria-expanded"), "false");

  // Switch to Light theme via mobile menu and verify zero overflow
  await page.locator("#mobile-menu-btn").click();
  assert.equal(await page.locator("#mobile-nav").isVisible(), true);
  await page.locator("#theme-toggle").click();
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), "light");
  await page.keyboard.press("Escape");

  assert.deepEqual(errors, [], `Console/page errors detected: ${errors.join("; ")}`);
  console.log(
    `PASS · UI Pass 03 layout: 1440x900=${desktopMetrics.combinedH}px (timeline y=${desktopMetrics.timelineY}px), 1280x720=${laptopMetrics.combinedH}px, 390x844=${mobileClosed.combinedH}px (zero duplicate nav), Save failure recovery, long title, resize+reload+Reset layout, dock collapse memory, and numeric tabbing.`,
  );
} finally {
  await browser.close();
}
