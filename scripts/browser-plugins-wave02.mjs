// Real Chrome end-to-end verification for Plugin Wave 02 (Unified Device Browser).
// Exercises OfflineAudioContext dry/wet preview DSP, keyboard search, musician phrases,
// empty state + reset, favorites across reload, incompatible destination rejection,
// instrument replacement + preservation + undo, adding Utility Gain + save/reopen,
// John Mayer Gravity Smart Search contract, and Desktop (1440x900 Dark & Light) + Mobile (390x844) layouts.

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const shotDir = process.env.PLUGIN_W02_SHOTS ? path.resolve(process.env.PLUGIN_W02_SHOTS) : null;
if (shotDir) fs.mkdirSync(shotDir, { recursive: true });

function launchBrowser() {
  const chromePath = ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"].find((p) =>
    fs.existsSync(p),
  );
  return chromium.launch({
    headless: true,
    ...(chromePath ? { executablePath: chromePath } : { channel: "chrome" }),
    args: ["--disable-audio-output", "--autoplay-policy=no-user-gesture-required"],
  });
}

const base = new URL(process.argv[2] ?? "http://127.0.0.1:4173/");
assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(base.hostname));
const baseUrl = base.href;
const browser = await launchBrowser();

try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const consoleErrors = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => consoleErrors.push(String(err)));

  // Instrument getUserMedia spy to prove preview NEVER enables microphone access
  await page.addInitScript(() => {
    window.__micCalls = 0;
    if (navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === "function") {
      const orig = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      navigator.mediaDevices.getUserMedia = (...args) => {
        window.__micCalls++;
        return orig(...args);
      };
    }
  });

  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.waitForSelector('[data-act="dock"][data-name="Sounds"]');

  // 1. OfflineAudioContext DSP proof for DevicePreviewEngine (Dry vs Wet -6 dB Utility Gain)
  const dspProof = await page.evaluate(async () => {
    const previewMod = await import("/assets/audio/devicePreview.js");
    const browserMod = await import("/assets/studio/deviceBrowser.js");
    const { DevicePreviewEngine } = previewMod;
    const { buildDeviceCatalog } = browserMod;

    const { entries } = buildDeviceCatalog();
    const gainEntry = entries.find((e) => e.id === "pocket.utility.gain");
    if (!gainEntry) throw new Error("pocket.utility.gain missing from catalog");

    const sr = 44100;
    const ctx = new OfflineAudioContext(2, Math.floor(sr * 1.8), sr);
    const eng = new DevicePreviewEngine(ctx, ctx.destination);
    await eng.previewEntry(gainEntry, { effectMode: "dry-wet", effectGainDb: -6 });
    const buf = await ctx.startRendering();
    eng.dispose();

    const ch = buf.getChannelData(0);
    function measure(startSec, endSec) {
      const a = Math.floor(startSec * sr);
      const b = Math.min(ch.length, Math.floor(endSec * sr));
      let sumSq = 0;
      let peak = 0;
      let nonFinite = 0;
      for (let i = a; i < b; i++) {
        const v = ch[i];
        if (!Number.isFinite(v)) nonFinite++;
        else {
          const av = Math.abs(v);
          if (av > peak) peak = av;
          sumSq += v * v;
        }
      }
      return { rms: Math.sqrt(sumSq / Math.max(1, b - a)), peak, nonFinite };
    }

    const dry = measure(0.0, 0.65);
    const wet = measure(0.76, 1.45);
    return {
      dryRms: dry.rms,
      dryPeak: dry.peak,
      wetRms: wet.rms,
      wetPeak: wet.peak,
      ratio: dry.rms > 0 ? wet.rms / dry.rms : 0,
      nonFinite: dry.nonFinite + wet.nonFinite,
    };
  });

  assert.equal(dspProof.nonFinite, 0, "Preview output must have 0 non-finite samples");
  assert.ok(dspProof.dryPeak > 0.05 && dspProof.dryPeak < 1.0, `Dry preview peak out of bounds: ${dspProof.dryPeak}`);
  assert.ok(
    Math.abs(dspProof.ratio - 0.501187) < 0.015,
    `Expected Dry->Wet -6 dB preview ratio ~0.501, got ${dspProof.ratio}`,
  );

  // 2. Open Sounds tab & verify split view, non-inflated device count, and >= 91 cards
  await page.click('[data-act="dock"][data-name="Sounds"]');
  await page.waitForSelector(".sound-browser.sb-unified .sb-split");
  const initialCount = await page.locator(".sb-card").count();
  const catalog = await page.evaluate(async () => {
    const { buildDeviceCatalog } = await import("./assets/studio/deviceBrowser.js");
    return buildDeviceCatalog().stats;
  });
  assert.ok(catalog.instrumentCount >= 91 && catalog.effectCount >= 24 && catalog.presetCount >= 68);
  assert.equal(initialCount, catalog.instrumentCount + catalog.effectCount + catalog.presetCount);
  const badgeText = await page.locator(".sb-count-badge").textContent();
  assert.equal(badgeText, `${catalog.instrumentCount + catalog.effectCount} devices · ${catalog.presetCount} presets`);
  assert.ok((await page.locator(".sb-detail-pane").count()) === 1, "Detail pane should be visible");

  // Check 0px horizontal overflow on Desktop 1440x900
  const desktopOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(desktopOverflow <= 1, `Desktop horizontal overflow: ${desktopOverflow}px`);

  // Capture Dark Desktop screenshot
  if (shotDir) {
    await page.screenshot({ path: path.join(shotDir, "wave02-browser-dark-1440.png"), fullPage: false });
  }

  // 3. Keyboard search + musician phrases + ArrowDown navigation
  const searchInput = page.locator("#sound-browser-search");
  await searchInput.focus();
  await searchInput.fill("clean fingerstyle");
  await page.waitForTimeout(80);
  assert.ok((await page.locator(".sb-card").count()) > 0, "clean fingerstyle should match results");
  await page.keyboard.press("ArrowDown");
  await page.waitForTimeout(50);
  const selectedAfterArrow = await page.locator(".sb-card.is-selected").getAttribute("data-device-id");
  assert.ok(selectedAfterArrow, "ArrowDown should keep a selected card");

  // 4. Empty results & Reset filters
  await searchInput.fill("zzqnvvkx-nonexistent-device");
  await page.waitForTimeout(80);
  assert.equal(await page.locator(".sb-card").count(), 0);
  await page.waitForSelector('.sb-empty [data-act="db-reset-filters"]');
  await page.click('.sb-empty [data-act="db-reset-filters"]');
  await page.waitForTimeout(80);
  assert.ok((await page.locator(".sb-card").count()) >= 92, "Reset should restore full catalog");

  // 5. Star favorites (piano-felt & pocket.utility.gain) and verify after reload
  await searchInput.fill("felt");
  await page.waitForTimeout(80);
  await page.click('.sb-card[data-device-id="piano-felt"] [data-act="sb-favorite"]');
  await page.click('[data-act="db-reset-filters"]');
  await page.click('[data-act="db-kind"][data-kind="effect"]');
  await page.waitForSelector('.sb-card[data-device-id="pocket.utility.gain"]');
  await page.click('.sb-card[data-device-id="pocket.utility.gain"] [data-act="sb-favorite"]');

  // Preview Utility Gain & stop with Escape
  await page.click('.sb-detail-pane [data-act="db-preview"]');
  await page.waitForTimeout(120);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(80);

  // Add Utility Gain to selected track & verify in FX Rack
  await page.click('.sb-detail-pane [data-act="db-add-effect"]');
  await page.waitForTimeout(80);
  await page.click('[data-act="dock"][data-name="FX Rack"]');
  await page.waitForSelector('[data-plugin-instance][data-plugin-type="pocket.utility.gain"]');
  assert.ok((await page.locator('[data-plugin-instance][data-plugin-type="pocket.utility.gain"]').count()) >= 1, "Utility Gain instance should appear in FX Rack");

  // Save project
  await page.click('[data-act="save"]');
  await page.waitForTimeout(250);

  // Reload page & verify favorites + saved plugin both survived!
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForSelector('[data-act="dock"][data-name="Sounds"]');
  await page.click('[data-act="dock"][data-name="Sounds"]');
  await page.click('[data-act="sb-filter-favs"]');
  await page.waitForTimeout(80);
  assert.equal(await page.locator('.sb-card[data-device-id="piano-felt"]').count(), 1, "piano-felt favorite persisted");
  assert.equal(await page.locator('.sb-card[data-device-id="pocket.utility.gain"]').count(), 1, "Utility Gain favorite persisted");

  await page.click('[data-act="dock"][data-name="FX Rack"]');
  await page.waitForSelector('[data-plugin-instance][data-plugin-type="pocket.utility.gain"]');
  assert.ok((await page.locator('[data-plugin-instance][data-plugin-type="pocket.utility.gain"]').count()) >= 1, "Saved Utility Gain persisted across reload");

  // 6. Test rejected incompatible destination (drum track selected, trying to replace with guitar)
  await page.click('[data-act="dock"][data-name="Sounds"]');
  await page.click('[data-act="db-reset-filters"]');
  const drumTrackOpt = await page.evaluate(() => {
    const sel = document.getElementById("db-target-track");
    if (!sel) return null;
    for (const opt of sel.options) {
      if (opt.textContent?.includes("(Drums)") || opt.textContent?.includes("(Audio)")) return opt.value;
    }
    return null;
  });
  assert.ok(drumTrackOpt, "Drums destination must be available");
  {
    await page.selectOption("#db-target-track", drumTrackOpt);
    await page.waitForTimeout(60);
    await page.click('.sb-card[data-device-id="guitar"]');
    await page.waitForTimeout(60);
    const replaceDisabled = await page.locator('.sb-detail-pane [data-act="ss-use-instrument"]').isDisabled();
    assert.equal(replaceDisabled, true, "Replace must be disabled on incompatible Drum/Audio destination");
    assert.ok((await page.locator(".sb-detail-reason").count()) === 1, "Incompatible reason callout must be visible");
  }

  // A/B follows the explicit destination, even when the arrangement has another selection.
  const picked = await page.locator("#db-target-track option").filter({ hasText: "Picked piano" }).getAttribute("value");
  assert.ok(picked);
  await page.selectOption("#db-target-track", picked);
  await page.click('.sb-card[data-device-id="guitar"] [data-act="sb-ab-start"]');
  assert.match(await page.innerText('[data-act="sb-ab-commit"]'), /Apply B to Picked piano/);
  await page.click('[data-act="sb-ab-commit"]');
  await page.click('[data-act="dock"][data-name="Editor"]');
  assert.equal(await page.inputValue("#track-name"), "Picked piano");
  assert.equal(await page.inputValue("#instrument"), "guitar");
  await page.click('[data-act="undo"]');
  await page.click('[data-act="dock"][data-name="Sounds"]');

  // 7. Instrument replacement + Undo on a compatible melodic track
  const melodicTrackOpt = await page.evaluate(() => {
    const sel = document.getElementById("db-target-track");
    if (!sel) return null;
    for (const opt of sel.options) {
      if (opt.textContent?.includes("(Chords)") || opt.textContent?.includes("(Instrument)")) return opt.value;
    }
    return null;
  });
  assert.ok(melodicTrackOpt, "Expected a compatible melodic/chord track");
  await page.selectOption("#db-target-track", melodicTrackOpt);
  await page.locator("#sound-browser-search").fill("felt");
  await page.waitForTimeout(60);
  await page.click('.sb-card[data-device-id="piano-felt"] [data-act="ss-use-instrument"]');
  await page.waitForTimeout(80);
  await page.click('[data-act="dock"][data-name="Editor"]');
  await page.waitForTimeout(60);
  const instAfterReplace = await page.locator("#instrument").inputValue();
  assert.equal(instAfterReplace, "piano-felt", "Instrument should be replaced with piano-felt");

  await page.click('[data-act="undo"]');
  await page.waitForTimeout(80);
  const instAfterUndo = await page.locator("#instrument").inputValue();
  assert.notEqual(instAfterUndo, "piano-felt", "Undo should restore previous instrument");

  // 8. Verify original John Mayer Gravity Smart Search contract still works
  await page.keyboard.press("Control+k");
  await page.waitForSelector("#smart-search-input");
  await page.fill("#smart-search-input", "John Mayer Gravity");
  await page.waitForSelector('[data-act="ss-apply-recipe"][data-recipe="john-mayer-gravity"]');
  await page.click('[data-act="ss-audition"][data-recipe="john-mayer-gravity"]');
  await page.waitForTimeout(100);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(80);

  // 9. Warm Light theme Desktop screenshot (1440x900)
  await page.click('[data-act="dock"][data-name="Sounds"]');
  await page.click('[data-act="db-reset-filters"]');
  await page.click("#theme-toggle");
  await page.waitForTimeout(100);
  if (shotDir) {
    await page.screenshot({ path: path.join(shotDir, "wave02-browser-light-1440.png"), fullPage: false });
  }
  await page.click("#theme-toggle");

  // 10. Mobile viewport (390x844) single-column layout & 0px overflow
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(120);
  await page.locator(".sb-unified .sb-search-wrap").evaluate(el => el.scrollIntoView({block: "center"}));
  const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(mobileOverflow <= 1, `Mobile horizontal overflow: ${mobileOverflow}px`);
  if (shotDir) {
    await page.screenshot({ path: path.join(shotDir, "wave02-browser-dark-390.png"), fullPage: false });
  }

  // Verify microphone was NEVER enabled
  const micCalls = await page.evaluate(() => window.__micCalls || 0);
  assert.equal(micCalls, 0, "Device Browser preview must never request microphone access");
  assert.equal(consoleErrors.length, 0, `Unexpected console/page errors: ${consoleErrors.join(" | ")}`);

  console.log("PASS · Wave 02 Device Browser (real Chrome DSP + UI + reload + undo + Gravity + Dark/Light + Mobile)");
  console.log(JSON.stringify({ dspProof, initialCount, desktopOverflow, mobileOverflow, micCalls }, null, 2));
} finally {
  await browser.close();
}
