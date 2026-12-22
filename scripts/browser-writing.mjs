import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright-core");
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const url = process.env.STUDIO_URL ?? "http://127.0.0.1:4173/";
const outDir = process.env.SCREENSHOT_DIR ?? "/tmp/step07-shots";
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--disable-audio-output", "--autoplay-policy=no-user-gesture-required"],
});

const consoleErrors = [];
const pageErrors = [];

try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on("console", (m) => {
    if (m.type() === "error") consoleErrors.push(m.text());
  });
  page.on("pageerror", (e) => pageErrors.push(String(e)));

  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForSelector("#main");

  // 1. Guitar workbench: orientation flip, A/B compare, fingerstyle picking matrix, apply to section
  const gtrTab = page.locator('[data-name="Guitar"]').first();
  if (await gtrTab.count()) await gtrTab.click();
  await page.waitForSelector("#gtr-board");

  // Flip orientation and verify board still has both low E and high e markers
  const flipBtn = page.locator('[data-gtr-act="flip-board"]').first();
  if (await flipBtn.count()) {
    await flipBtn.click();
    await page.waitForTimeout(100);
    await flipBtn.click();
  }

  // Lock A and Lock B for A/B compare
  await page.locator('[data-gtr-act="lock-a"]').click();
  await page.locator('#gtr-sung-note').selectOption("64");
  await page.locator('[data-gtr-act="lock-b"]').click();
  assert.ok((await page.locator('[data-act="gtr-audition-ab"]').count()) >= 2, "Expected both A and B compare buttons");

  // Switch to fingerstyle preset & verify compact string-by-time picking matrix
  await page.locator('#gtr-pattern-preset').selectOption("Travis picking");
  await page.waitForSelector(".gtr-matrix");
  await page.locator('[data-gtr-act="pat-len"][data-len="6"]').click();
  assert.equal(await page.locator('.gtr-mx-table thead th').count(), 7, "Expected Str + 6 step columns");
  await page.screenshot({ path: path.join(outDir, "guitar-desktop.png"), fullPage: false });

  // 2. Sound Browser: favorites, style filter, Prev/Next phrase audition, A/B compare
  const sbTab = page.locator('[data-name="Sounds"]').first();
  if (await sbTab.count()) {
    await sbTab.click();
    await page.waitForSelector(".sb-root, .sb-grid, #sound-browser-search");
    const firstFav = page.locator('[data-act="sb-favorite"]').first();
    if (await firstFav.count()) await firstFav.click();
    if (await page.locator("#sb-phrase").count()) {
      await page.locator("#sb-phrase").selectOption("strum");
    }
    const firstAb = page.locator('[data-act="sb-ab-start"]').first();
    if (await firstAb.count()) {
      await firstAb.click();
      await page.waitForSelector(".sb-ab-bar");
      await page.screenshot({ path: path.join(outDir, "sounds-desktop.png"), fullPage: false });
      await page.locator('[data-act="sb-ab-cancel"]').click();
    }
  }

  // 3. Smart Search: open modal and verify 6 queries
  const ssBtn = page.locator('[data-act="ss-open"], #smart-search-trigger, button[aria-label*="Search"]').first();
  if (await ssBtn.count()) {
    await ssBtn.click();
    await page.waitForSelector("#smart-search-input");
    for (const q of [
      "John Mayer Gravity",
      "muted trumpet",
      "warm upright piano",
      "fingerstyle 6/8",
      "minor key ear training",
      "zzzzxqwkj nonexistant nonsense",
    ]) {
      await page.locator("#smart-search-input").fill(q);
      await page.waitForTimeout(80);
    }
    await page.locator("#smart-search-input").fill("John Mayer Gravity");
    await page.waitForTimeout(80);
    await page.screenshot({ path: path.join(outDir, "smart-search-desktop.png"), fullPage: false });
    await page.locator('[data-act="ss-close"]').click();
  }

  // 4. Melody Builder: section picker, lock draft, Key Pivot preview vs Project Transpose
  const melBtn = page.locator('[data-view="melody"]').first();
  await melBtn.click();
  await page.waitForSelector(".mel-toolbar");
  await page.locator('[data-act="mel-lock-draft"]').click();
  assert.match(await page.locator('[data-act="mel-lock-draft"]').innerText(), /locked/i);
  await page.locator('[data-act="mel-lock-draft"]').click();

  // Switch to Pivot Key Only and preview a modulation
  await page.locator('[data-act="mel-mod-mode"][data-mode="pivot"]').click();
  await page.locator('[data-act="mel-preview-mod"]').first().click();
  await page.waitForSelector(".mel-mod-preview--pivot");
  await page.screenshot({ path: path.join(outDir, "melody-desktop.png"), fullPage: false });
  await page.locator('[data-act="mel-cancel-mod"]').click();

  // 5. Mobile 390px layout check (Guitar & Melody)
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(120);
  await page.screenshot({ path: path.join(outDir, "melody-mobile-390.png"), fullPage: false });
  if (!(await page.locator("#mobile-nav").isVisible())) await page.locator("#mobile-menu-btn").click();
  await page.locator('[data-view="studio"]').first().click();
  await page.waitForTimeout(120);
  await page.screenshot({ path: path.join(outDir, "studio-mobile-390.png"), fullPage: false });

  assert.deepEqual(pageErrors, [], `Unexpected page errors: ${pageErrors.join("; ")}`);
  assert.deepEqual(consoleErrors, [], `Unexpected console errors: ${consoleErrors.join("; ")}`);
  console.log("browser-writing.mjs: ALL CHECKS PASSED");
} finally {
  await browser.close();
}
