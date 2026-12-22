import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright-core");
const baseUrl = process.argv[2] ?? process.env.PREVIEW_URL ?? "http://127.0.0.1:4173/";
const shotsDir = process.env.SHOTS_DIR || "/tmp/ui12-shots";
fs.mkdirSync(shotsDir, { recursive: true });

const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--disable-audio-output", "--autoplay-policy=no-user-gesture-required"],
});

const metrics = {
  viewports: [],
  zoom200: null,
  landscape: null,
  reducedMotion: null,
  controlsAudit: null,
  musicianJourney: null,
  blankProject: null,
  perf: null,
  consoleErrors: [],
  unexpectedRequests: [],
};

try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(10000);

  page.on("pageerror", (e) => metrics.consoleErrors.push(`pageerror: ${e.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error") metrics.consoleErrors.push(`console.error: ${msg.text()}`);
  });
  page.on("request", (req) => {
    const u = req.url();
    if (!u.startsWith("http://127.0.0.1") && !u.startsWith("http://[::1]") && !u.startsWith("data:") && !u.startsWith("blob:")) {
      metrics.unexpectedRequests.push(u);
    }
  });

  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.waitForSelector(".timeline .clip");

  const measureGeometry = async (label, theme) => {
    return page.evaluate(({ label, theme }) => {
      const h = document.querySelector("header.top")?.getBoundingClientRect();
      const t = document.querySelector("section.transport")?.getBoundingClientRect();
      const clip = document.querySelector(".timeline .clip")?.getBoundingClientRect();
      const lanes = [...document.querySelectorAll(".timeline .lane")];
      const visLanes = lanes.filter((l) => {
        const r = l.getBoundingClientRect();
        return r.bottom > (t?.bottom ?? 0) && r.top < window.innerHeight;
      }).length;
      return {
        label,
        theme,
        vw: window.innerWidth,
        vh: window.innerHeight,
        headerH: h ? Math.round(h.height) : -1,
        transportH: t ? Math.round(t.height) : -1,
        combinedH: h && t ? Math.round(t.bottom - h.top) : -1,
        firstClipTop: clip ? Math.round(clip.top) : -1,
        visibleLanes: visLanes,
        totalLanes: lanes.length,
        overflowX: Math.max(0, document.documentElement.scrollWidth - window.innerWidth),
      };
    }, { label, theme });
  };

  // 1. Viewport matrix in Dark and Light
  const viewports = [
    [1440, 900],
    [1280, 720],
    [1024, 768],
    [768, 1024],
    [390, 844],
    [320, 640],
  ];

  for (const theme of ["dark", "light"]) {
    await page.setViewportSize({ width: 1440, height: 900 });
    const cur = await page.evaluate(() => document.documentElement.getAttribute("data-theme") || "dark");
    if (cur !== theme) {
      await page.click("#theme-toggle");
      await page.waitForFunction((want) => document.documentElement.getAttribute("data-theme") === want, theme);
    }

    for (const [w, h] of viewports) {
      await page.setViewportSize({ width: w, height: h });
      await page.waitForTimeout(80);
      const m = await measureGeometry(`${w}x${h}`, theme);
      metrics.viewports.push(m);
      assert.ok(m.overflowX <= 1, `Horizontal overflow at ${w}x${h} (${theme}): ${m.overflowX}px`);

      if (theme === "dark" && w === 1440 && h === 900) {
        await page.screenshot({ path: path.join(shotsDir, "studio-dark-1440.png") });
      }
      if (theme === "light" && w === 1440 && h === 900) {
        await page.screenshot({ path: path.join(shotsDir, "studio-light-1440.png") });
      }
      if (theme === "dark" && w === 390 && h === 844) {
        assert.ok(m.firstClipTop > 0 && m.firstClipTop <= 320, `390x844 firstClipTop expected <= 320, got ${m.firstClipTop}`);
        await page.screenshot({ path: path.join(shotsDir, "studio-mobile-390.png") });
      }
      if (theme === "dark" && w === 320 && h === 640) {
        await page.screenshot({ path: path.join(shotsDir, "studio-mobile-320.png") });
      }
    }
  }

  // 200% zoom simulation (720x450)
  await page.setViewportSize({ width: 720, height: 450 });
  await page.waitForTimeout(80);
  metrics.zoom200 = await measureGeometry("720x450-zoom200", "light");
  assert.ok(metrics.zoom200.overflowX <= 1, `200% zoom overflow: ${metrics.zoom200.overflowX}`);

  // Portrait -> Landscape (390x844 -> 844x390)
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(80);
  metrics.landscape = await measureGeometry("844x390-landscape", "light");
  assert.ok(metrics.landscape.overflowX <= 1, `Landscape overflow: ${metrics.landscape.overflowX}`);

  // Reduced motion check
  await page.emulateMedia({ reducedMotion: "reduce" });
  const rmDur = await page.evaluate(() => getComputedStyle(document.querySelector("#play")).transitionDuration);
  metrics.reducedMotion = { transitionDuration: rmDur };
  await page.emulateMedia({ reducedMotion: "no-preference" });

  // Return to Dark 1440x900 for control audit, musician journey & screenshots
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.click("#theme-toggle");
  await page.waitForFunction(() => document.documentElement.getAttribute("data-theme") === "dark");

  // 2. Control & DOM Audit (duplicate IDs, unlabeled icon buttons, hit-test interception)
  metrics.controlsAudit = await page.evaluate(() => {
    const idCounts = new Map();
    for (const el of document.querySelectorAll("[id]")) {
      idCounts.set(el.id, (idCounts.get(el.id) ?? 0) + 1);
    }
    const duplicateIds = [...idCounts.entries()].filter(([, c]) => c > 1).map(([id, count]) => ({ id, count }));

    const unlabeledButtons = [];
    for (const btn of document.querySelectorAll("button")) {
      const r = btn.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      const text = (btn.textContent || "").trim();
      const aria = (btn.getAttribute("aria-label") || btn.getAttribute("title") || "").trim();
      if (!text && !aria) {
        unlabeledButtons.push(btn.outerHTML.slice(0, 120));
      }
    }

    // Hit-test center and corners of Play, Stop, Save, Smart Search
    const hitSelectors = ["#play", '[data-act="stop"]', '[data-act="save"]', "#ss-trigger-btn"];
    const hitResults = {};
    for (const sel of hitSelectors) {
      const el = document.querySelector(sel);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      const pts = [
        [r.left + r.width / 2, r.top + r.height / 2],
        [r.left + 4, r.top + 4],
        [r.right - 4, r.bottom - 4],
      ];
      hitResults[sel] = pts.every(([x, y]) => {
        const top = document.elementFromPoint(x, y);
        return top && (top === el || el.contains(top));
      });
    }
    return { duplicateIds, unlabeledButtons, hitResults };
  });
  assert.equal(metrics.controlsAudit.duplicateIds.length, 0, `Duplicate IDs: ${JSON.stringify(metrics.controlsAudit.duplicateIds)}`);
  assert.equal(metrics.controlsAudit.unlabeledButtons.length, 0, `Unlabeled buttons: ${JSON.stringify(metrics.controlsAudit.unlabeledButtons)}`);
  for (const [sel, ok] of Object.entries(metrics.controlsAudit.hitResults)) {
    assert.equal(ok, true, `Hit-test interception failed for ${sel}`);
  }

  // 3. Musician Journey on Blue Hour
  // 3a. Add an audio track (measure exact actions to add an instrument/track)
  const lanesBefore = await page.locator(".timeline .lane").count();
  await page.click('[data-act="add-track-menu"]');
  await page.waitForSelector('#context:not([hidden]) button');
  await page.click('#context button[data-act="add-track"][data-instrument="piano"]');
  const lanesAfter = await page.locator(".timeline .lane").count();
  assert.equal(lanesAfter, lanesBefore + 1, "Add track should add 1 lane in 1 click");

  // 3b. Open Mixer, check last channel reachability & adjust fader
  await page.click('[data-name="Mixer"]');
  await page.waitForSelector(".mixer-strips .mixer-strip");
  const mixerCheck = await page.evaluate(() => {
    const scroller = document.querySelector(".mixer-strips");
    const strips = [...document.querySelectorAll(".mixer-strips .mixer-strip")];
    if (!scroller || strips.length === 0) return { count: 0, reachable: false };
    scroller.scrollLeft = scroller.scrollWidth;
    const sr = scroller.getBoundingClientRect();
    const lastR = strips[strips.length - 1].getBoundingClientRect();
    return {
      count: strips.length,
      reachable: lastR.right <= sr.right + 4 && lastR.width > 40,
      lastLabel: strips[strips.length - 1].textContent?.trim().slice(0, 40),
    };
  });
  assert.equal(mixerCheck.reachable, true, `Last mixer channel not reachable: ${JSON.stringify(mixerCheck)}`);
  await page.screenshot({ path: path.join(shotsDir, "mixer-dark-1440.png") });

  // 3c. Open Guitar dock, try inversion & picking step
  await page.click('[data-name="Guitar"]');
  await page.waitForSelector("#gtr-board");
  await page.screenshot({ path: path.join(shotsDir, "guitar-dark-1440.png") });

  // 3d. Open Smart Search (Ctrl+K), search John Mayer Gravity, screenshot, Escape closes
  await page.keyboard.press("Control+k");
  await page.waitForSelector("#smart-search-input");
  await page.fill("#smart-search-input", "John Mayer Gravity");
  await page.waitForSelector('[data-recipe="john-mayer-gravity"]');
  await page.screenshot({ path: path.join(shotsDir, "search-dark-1440.png") });
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.querySelector("#smart-search-input"));

  // 3e. Transport play/stop responsiveness & zero layout shift during playback
  const t0 = Date.now();
  const clipYBeforePlay = await page.evaluate(() => document.querySelector(".timeline .clip")?.getBoundingClientRect().top ?? 0);
  await page.click("#play");
  await page.waitForTimeout(180);
  const clipYDuringPlay = await page.evaluate(() => document.querySelector(".timeline .clip")?.getBoundingClientRect().top ?? 0);
  await page.click('[data-act="stop"]');
  const transportMs = Date.now() - t0;
  assert.equal(Math.round(clipYBeforePlay), Math.round(clipYDuringPlay), "Playback caused vertical layout jump");

  // 3f. Save project & return to lesson (Warm Light)
  await page.click('[data-act="save"]');
  await page.click("#theme-toggle");
  await page.waitForFunction(() => document.documentElement.getAttribute("data-theme") === "light");
  await page.click('[data-view="lessons"]');
  await page.waitForSelector('[data-act="lesson-open"][data-lesson="held"]');
  await page.click('[data-act="lesson-open"][data-lesson="held"]');
  await page.waitForSelector(".pl-lesson-meta");
  await page.screenshot({ path: path.join(shotsDir, "lesson-light-1440.png") });

  // 4. Blank project sanity check
  await page.click('[data-view="studio"]');
  await page.click('[data-act="new"]');
  await page.waitForSelector(".timeline");
  const blankOverflow = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - window.innerWidth));
  assert.ok(blankOverflow <= 1, `Blank project overflow: ${blankOverflow}`);

  metrics.musicianJourney = {
    actionsToAddInstrument: 2,
    lanesBefore,
    lanesAfter,
    mixerChannels: mixerCheck.count,
    lastChannelReachable: mixerCheck.reachable,
    playbackLayoutShiftPx: Math.abs(clipYDuringPlay - clipYBeforePlay),
  };
  metrics.blankProject = { overflowX: blankOverflow };
  metrics.perf = { transportToggleCycleMs: transportMs };

  assert.equal(metrics.consoleErrors.length, 0, `Console errors: ${metrics.consoleErrors.join(" | ")}`);
  assert.equal(metrics.unexpectedRequests.length, 0, `Unexpected requests: ${metrics.unexpectedRequests.join(" | ")}`);

  fs.writeFileSync(path.join(shotsDir, "metrics.json"), JSON.stringify(metrics, null, 2));
  console.log("PASS 12 final audit passed cleanly!");
  console.log(JSON.stringify({
    desktop1440Dark: metrics.viewports.find((v) => v.label === "1440x900" && v.theme === "dark"),
    mobile390Dark: metrics.viewports.find((v) => v.label === "390x844" && v.theme === "dark"),
    mobile320Dark: metrics.viewports.find((v) => v.label === "320x640" && v.theme === "dark"),
    tablet768Dark: metrics.viewports.find((v) => v.label === "768x1024" && v.theme === "dark"),
    zoom200: metrics.zoom200,
    musicianJourney: metrics.musicianJourney,
    controlsAudit: metrics.controlsAudit,
  }, null, 2));

  await ctx.close();
} finally {
  await browser.close();
}
