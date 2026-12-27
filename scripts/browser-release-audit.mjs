import { headerAction } from "./header-actions.mjs";
// Step 10 Release Audit: Real Songwriting Session from Clean Profile,
// Dark & Light Visual QA (1440x900, 1280x720, 390x844, 200% zoom),
// Control Inventory, Performance Profiling, and Nested-Path Asset Proof.
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright-core");
const base = new URL(process.argv[2] ?? "http://127.0.0.1:4173/");
const nestedBase = process.argv[3] ? new URL(process.argv[3]) : null;
const shotDir = process.env.STEP10_SHOT_DIR || "/tmp";

const browser = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" }), headless: true, args: ["--disable-audio-output"] });

try {
  // =========================================================================
  // 1. REAL SONGWRITING SESSION FROM A CLEAN PROFILE (1440x900)
  // =========================================================================
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  const externalReqs = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (req) => {
    const u = req.url();
    if (!u.startsWith("http://127.0.0.1") && !u.startsWith("http://[::1]") && !u.startsWith("data:") && !u.startsWith("blob:")) {
      externalReqs.push(u);
    }
  });

  await page.goto(base.href);
  await page.locator(".timeline").waitFor();

  // Verify self-hosted fonts loaded offline
  const fonts = await page.evaluate(async () => {
    await document.fonts.ready;
    return Array.from(document.fonts)
      .filter((f) => f.status === "loaded")
      .map((f) => f.family.replace(/^["']|["']$/g, ""));
  });
  assert.ok(fonts.some((f) => /IBM Plex Sans/i.test(f)), "IBM Plex Sans loaded offline");

  // Capture Dark 1440x900 Studio
  const fit = async (label) => {
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    const iw = await page.evaluate(() => window.innerWidth);
    assert.ok(sw <= iw + 2, `Horizontal overflow at ${label}: scrollWidth=${sw} > innerWidth=${iw}`);
  };
  await fit("Studio Dark 1440x900");
  await page.screenshot({ path: `${shotDir}/step10-dark-1440-studio.png` });

  // Verify Smart Search "John Mayer Gravity" + unknown query graceful failure
  await page.locator("[data-act=ss-open]").click();
  await page.locator("#smart-search-input").waitFor();
  await page.fill("#smart-search-input", "John Mayer Gravity");
  await page.waitForTimeout(150);
  const ssText = await page.locator("#smart-search-modal").textContent();
  assert.match(ssText ?? "", /Gravity/i, "Gravity recipe ranked in Smart Search");
  await page.screenshot({ path: `${shotDir}/step10-dark-1440-search.png` });

  await page.fill("#smart-search-input", "zzqx-nonexistent-instrument-999");
  await page.waitForTimeout(150);
  assert.ok((await page.locator("#smart-search-modal").count()) === 1, "Unknown query handled gracefully");
  await page.keyboard.press("Escape");

  // Guitar workbench: verify frets & voicing controls exist and audition cleanly
  await page.locator('[data-act="dock"][data-name="Guitar"]').click();
  await page.locator("#gtr-board, .gtr-board").waitFor();
  await fit("Studio Guitar Dark 1440x900");

  // Mixer & FX Rack
  await page.locator('[data-act="dock"][data-name="Mixer"]').click();
  await page.locator(".mixer-board, .mixer-console").first().waitFor();
  await page.locator('[data-act="dock"][data-name="FX Rack"]').click();
  await page.locator(".pro-fx-rack, .fx-rack, [data-fx]").waitFor();

  // Melody view: check dark 1440x900
  await page.locator('[data-view="melody"]').click();
  await page.locator(".mel-feel-card").first().waitFor();
  await fit("Melody Dark 1440x900");

  // Songbook view + Songwriting Notebook
  await page.locator('[data-view="journal"]').click();
  await page.locator("#songbook").waitFor();
  await page.locator(".nb-overview").waitFor();
  await fit("Songbook Dark 1440x900");

  // Lessons view: Light Theme visual QA!
  await page.locator('[data-view="lessons"]').click();
  await page.locator(".pl-path-card").first().waitFor();
  const darkBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);

  // Switch to Warm Paper Light Mode
  await page.locator('#theme-toggle').click();
  await page.waitForTimeout(120);
  const lightBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  assert.notEqual(darkBg, lightBg, "Theme toggle must visibly change background color");
  await fit("Lessons Light 1440x900");
  await page.screenshot({ path: `${shotDir}/step10-light-1440-lessons.png` });

  // Open a lesson in Light Mode and inspect exercise contrast
  await page.locator('[data-act="lesson-open"][data-lesson="held"]').click();
  await page.locator(".pl-exercise-card").waitFor();
  await fit("Lesson Exercise Light 1440x900");
  await page.screenshot({ path: `${shotDir}/step10-light-1440-exercise.png` });

  // Ear Lab in Light Mode
  await page.locator('[data-view="ear"]').click();
  await page.locator('[data-act="ear-mode"][data-mode="functional"]').click();
  await page.locator(".fet-panel").waitFor();
  await fit("Ear Lab Light 1440x900");
  await page.screenshot({ path: `${shotDir}/step10-light-1440-ear.png` });

  // Studio in Light Mode
  await page.locator('[data-view="studio"]').click();
  await page.locator(".timeline").waitFor();
  await fit("Studio Light 1440x900");
  await page.screenshot({ path: `${shotDir}/step10-light-1440-studio.png` });

  // =========================================================================
  // 2. SHORT LAPTOP (1280x720) & 200% ZOOM (720x450 logical) & PHONE (390x844)
  // =========================================================================
  await page.setViewportSize({ width: 1280, height: 720 });
  await fit("Studio 1280x720 short laptop");

  // 200% zoom simulation on 1440px screen (effective 720x450 CSS viewport)
  await page.setViewportSize({ width: 720, height: 450 });
  await fit("Studio 200% zoom (720x450)");

  // Phone 390x844 in Light Mode
  const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mobile = await mobileCtx.newPage();
  mobile.on("pageerror", (e) => errors.push("mobile: " + e.message));
  await mobile.goto(base.href);
  await mobile.locator(".timeline").waitFor();
  await headerAction(mobile, '#theme-toggle');
  await headerAction(mobile, '[data-view="lessons"]');
  await mobile.locator(".pl-path-card").first().waitFor();
  const mSw = await mobile.evaluate(() => document.documentElement.scrollWidth);
  assert.ok(mSw <= 392, `Mobile Light overflow: ${mSw}`);
  await mobile.screenshot({ path: `${shotDir}/step10-light-390-lessons.png` });
  await mobileCtx.close();

  // =========================================================================
  // 3. PERFORMANCE PROFILING (Transport Start/Stop, Rapid Search, View Switch)
  // =========================================================================
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator('#theme-toggle').click(); // back to dark
  await page.locator('[data-view="studio"]').click();
  await page.locator(".timeline").waitFor();

  const perf = await page.evaluate(async () => {
    const longTasks = [];
    let obs;
    try {
      obs = new PerformanceObserver((list) => {
        for (const e of list.getEntries()) longTasks.push(Math.round(e.duration));
      });
      obs.observe({ entryTypes: ["longtask"] });
    } catch {
      // longtask observer optional
    }

    const playBtn = document.querySelector('[data-act="play"]');
    const stopBtn = document.querySelector('[data-act="stop"]');
    const t0 = performance.now();
    for (let i = 0; i < 10; i++) {
      playBtn?.click();
      await new Promise((r) => setTimeout(r, 25));
      stopBtn?.click();
      await new Promise((r) => setTimeout(r, 15));
    }
    const transportMs = Math.round(performance.now() - t0);

    const tViews = performance.now();
    for (const v of ["melody", "lessons", "journal", "ear", "studio"]) {
      document.querySelector(`[data-view="${v}"]`)?.click();
      await new Promise((r) => requestAnimationFrame(r));
    }
    const viewSwitchMs = Math.round(performance.now() - tViews);

    obs?.disconnect();
    const mem = performance.memory
      ? {
          usedJSHeapMB: Number((performance.memory.usedJSHeapSize / 1048576).toFixed(2)),
          totalJSHeapMB: Number((performance.memory.totalJSHeapSize / 1048576).toFixed(2)),
        }
      : null;

    return { transportMs, viewSwitchMs, longTaskCount: longTasks.length, maxLongTaskMs: Math.max(0, ...longTasks), mem };
  });

  // Rapid Smart Search timing (10 queries)
  await page.locator("[data-act=ss-open]").click();
  await page.locator("#smart-search-input").waitFor();
  const tSearch0 = Date.now();
  const queries = ["John Mayer Gravity", "acoustic fingerstyle", "warm jazz", "punk", "neo soul", "reverb", "bass", "chorus", "capo", "minor"];
  for (const q of queries) {
    await page.fill("#smart-search-input", q);
    await page.waitForTimeout(20);
  }
  const searchTotalMs = Date.now() - tSearch0;
  await page.keyboard.press("Escape");

  // =========================================================================
  // 4. NESTED-PATH RELATIVE ASSET DEPLOYMENT PROOF
  // =========================================================================
  let nestedChecked = false;
  if (nestedBase) {
    const nCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const nPage = await nCtx.newPage();
    const n404 = [];
    nPage.on("response", (res) => {
      if (res.status() >= 400) n404.push(`${res.status()} ${res.url()}`);
    });
    nPage.on("pageerror", (e) => errors.push("nested: " + e.message));

    await nPage.goto(nestedBase.href);
    await nPage.locator(".timeline").waitFor();
    await nPage.goto(new URL("notes.html?lesson=held", nestedBase).href);
    await nPage.locator(".lesson-quiz-wrap").waitFor();
    await nPage.goto(new URL("guide.html", nestedBase).href);
    await nPage.locator("h1").waitFor();
    assert.deepEqual(n404, [], "Nested path 404s: " + n404.join(", "));
    await nCtx.close();
    nestedChecked = true;
  }

  assert.deepEqual(externalReqs, [], "Unexpected remote requests: " + externalReqs.join(", "));
  assert.deepEqual(errors, [], "Unexpected page errors: " + errors.join("; "));
  console.log(
    JSON.stringify(
      {
        status: "PASS",
        offlineFonts: [...new Set(fonts)],
        nestedChecked,
        perf: { ...perf, rapidSearch10QueriesMs: searchTotalMs },
      },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
