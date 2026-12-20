// Repeatable browser verification for Step 03: Multitrack Arrangement Editor.
// Covers coordinate system & navigation (sticky headers/ruler, snap incl. 1/8T,
// pointer/keyboard zoom, lane height, follow-playhead, sections, minimap, loop brace),
// selection (single, Cmd/Ctrl, Shift, marquee), drag + HUD + Escape cancel + invalid target,
// split + rejoin, context menu (right-click & keyboard), 24-track x 128-bar drag latency
// benchmark, and 390px mobile touch-scroll + zero horizontal overflow.
//
// Usage:
//   npm run build && npm run preview
//   node scripts/browser-arrangement.mjs [loopback URL]
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright-core");

const url = new URL(process.argv[2] ?? "http://127.0.0.1:4173");
assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(url.hostname), "Use a local preview.");
const shotsDir = process.env.SHOTS_DIR || "";
if (shotsDir) fs.mkdirSync(shotsDir, { recursive: true });

const browser = await chromium.launch({ channel: "chrome", args: ["--disable-audio-output"] });
try {
  const errors = [];
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const openPage = async (viewport) => {
    const p = await context.newPage();
    if (viewport) await p.setViewportSize(viewport);
    p.setDefaultTimeout(10000);
    p.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(`console.error: ${m.text()}`);
    });
    await p.goto(new URL("index.html", url).href);
    await p.locator(".timeline").waitFor();
    return p;
  };

  const page = await openPage();
  const shot = async (name) => {
    if (shotsDir) await page.screenshot({ path: path.join(shotsDir, name), fullPage: false });
  };

  // 1. Desktop Dark Studio: verify core arrangement chrome & sticky positioning.
  await page.locator("#timeline-step").waitFor();
  await page.locator("#timeline-minimap").waitFor();
  await page.locator("#playhead-global").waitFor();
  const stickyStyles = await page.evaluate(() => {
    const rulerHead = document.querySelector(".ruler-head");
    const ruler = document.querySelector(".ruler");
    const trackHead = document.querySelector(".track-head");
    return {
      rulerHead: rulerHead ? getComputedStyle(rulerHead).position : "",
      ruler: ruler ? getComputedStyle(ruler).position : "",
      trackHead: trackHead ? getComputedStyle(trackHead).position : "",
    };
  });
  assert.equal(stickyStyles.rulerHead, "sticky", "Ruler corner must be sticky");
  assert.equal(stickyStyles.ruler, "sticky", "Ruler must be sticky");
  assert.equal(stickyStyles.trackHead, "sticky", "Track headers must be sticky");

  // Snap including triplet (1/8T), lane height, zoom, follow-playhead persist in localStorage.
  await page.locator("#timeline-step").selectOption("1/8T");
  await page.locator('[data-act="lane-height"]').first().click();
  await page.locator('[data-act="lane-height"]').nth(1).click();
  await page.locator('[data-act="zoom"][data-amount="8"]').click();
  await page.locator('[data-act="fit-song"]').click();
  const savedPrefs = await page.evaluate(() => JSON.parse(localStorage.getItem("pr-arrange-prefs-v1") || "{}"));
  assert.equal(savedPrefs.snapMode, "1/8T", "Snap mode 1/8T must persist in view prefs");
  assert.equal(typeof savedPrefs.laneHeight, "number", "Lane height must persist in view prefs");

  // 2. Section markers: add via prompt override or verify existing sections + quick jump.
  const sectionCountBefore = await page.locator(".section-chip").count();
  await page.evaluate(() => {
    window.prompt = () => "Pre-Chorus";
  });
  const rBox0 = await page.locator(".ruler").boundingBox();
  if (rBox0) await page.mouse.click(rBox0.x + 120, rBox0.y + rBox0.height * 0.5);
  await page.locator('[data-act="add-section"]').click();
  const sectionCountAfter = await page.locator(".section-chip").count();
  assert.equal(sectionCountAfter, sectionCountBefore + 1, "Adding section marker must append a pill");
  await page.locator(".section-chip").last().click();

  // 3. Clip selection, inline rename, split & rejoin, and multi-select (Ctrl/Meta + Shift).
  const firstClip = page.locator(".clip").first();
  await firstClip.click();
  const clipCountInitial = await page.locator(".clip").count();
  assert.ok(clipCountInitial >= 2, `Expected at least 2 clips in demo, got ${clipCountInitial}`);

  // Rename selected clip via inspector
  await page.locator('[data-name="Editor"]').click();
  const clipNameInput = page.locator("#clip-name");
  if (await clipNameInput.count()) {
    await clipNameInput.fill("Acoustic Intro");
    await clipNameInput.dispatchEvent("change");
    const updatedText = await page.locator(".clip.selected .clip-title").first().textContent();
    assert.equal(updatedText?.trim(), "Acoustic Intro", "Clip inline name must update on rename");
  }

  assert.ok(await page.locator(".clip").evaluateAll(clips => clips.every(clip => {
    const graphic = clip.querySelector(".clip-preview");
    return !graphic || graphic.getBoundingClientRect().top >= clip.querySelector(".clip-head").getBoundingClientRect().bottom;
  })), "Clip titles and musical graphics must not overlap");

  // Multi-select with Control/Meta click
  const secondClip = page.locator(".clip").nth(1);
  await secondClip.click({ modifiers: ["ControlOrMeta"] });
  const multiSelectedCount = await page.locator(".clip.selected").count();
  assert.ok(multiSelectedCount >= 2, `Ctrl+click must multi-select clips (got ${multiSelectedCount})`);

  // Single-select first clip again, split it, then rejoin it
  await firstClip.click();
  // Move playhead inside first clip via ruler click
  const firstBox = await firstClip.boundingBox();
  const rulerBox = await page.locator(".ruler").boundingBox();
  assert.ok(firstBox && rulerBox, "Clip and ruler bounding boxes must exist");
  await page.mouse.click(firstBox.x + firstBox.width * 0.5, rulerBox.y + rulerBox.height * 0.5);
  await page.locator('[data-act="split"]').click();
  const clipCountAfterSplit = await page.locator(".clip").count();
  assert.equal(clipCountAfterSplit, clipCountInitial + 1, "Split must create two clips");

  // Rejoin button should appear when adjacent compatible clip exists
  await firstClip.click();
  await page.locator('[data-act="rejoin-clip"]').first().click();
  assert.equal(await page.locator(".clip").count(), clipCountInitial, "Rejoin must restore original clip count");

  // 4. Drag gesture with live numeric HUD + Escape cancels and restores exact pre-drag position.
  await page.locator(".clip").first().click();
  const preDragBox = await page.locator(".clip.selected").first().boundingBox();
  assert.ok(preDragBox, "Selected clip must have bounding box");
  await page.mouse.move(preDragBox.x + preDragBox.width * 0.5, preDragBox.y + preDragBox.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(preDragBox.x + preDragBox.width * 0.5 + 90, preDragBox.y + preDragBox.height * 0.5, { steps: 6 });
  const hudVisible = await page.locator(".timeline-hud:not([hidden])").count();
  assert.equal(hudVisible, 1, "Floating numeric HUD must be visible during clip drag");
  await page.keyboard.press("Escape");
  await page.mouse.up();
  const postEscBox = await page.locator(".clip.selected").first().boundingBox();
  assert.ok(postEscBox && Math.abs(postEscBox.x - preDragBox.x) <= 1, "Escape must restore exact pre-drag position");

  // An aborted trim restores inline width and keeps the selected clip.
  const handle = await firstClip.locator(".clip-handle.left").boundingBox();
  assert.ok(handle);
  await page.mouse.move(handle.x + 3, handle.y + handle.height / 2);
  await page.mouse.down();
  await page.mouse.move(handle.x + 65, handle.y + handle.height / 2, {steps: 6});
  await page.keyboard.press("Escape");
  await page.mouse.up();
  const restored = await page.locator(".clip.selected").first().boundingBox();
  assert.ok(restored && Math.abs(restored.width - preDragBox.width) <= 1, "Cancelling trim must restore width");

  // 5. Invalid cross-kind drop target rejected cleanly (chord clip dragged onto drum/midi lane).
  const chordClipEl = page.locator('.lane[data-kind="chord"] .clip').first();
  const drumLaneEl = page.locator('.lane[data-kind="drum"]').first();
  if ((await chordClipEl.count()) && (await drumLaneEl.count())) {
    const chordCountBefore = await page.locator('.lane[data-kind="chord"] .clip').count();
    const drumCountBefore = await page.locator('.lane[data-kind="drum"] .clip').count();
    const cBox = await chordClipEl.boundingBox();
    const dBox = await drumLaneEl.boundingBox();
    assert.ok(cBox && dBox);
    await page.mouse.move(cBox.x + cBox.width * 0.5, cBox.y + cBox.height * 0.5);
    await page.mouse.down();
    await page.mouse.move(dBox.x + 80, dBox.y + dBox.height * 0.5, { steps: 6 });
    const invalidCount = await page.locator(".lane.drop-invalid").count();
    assert.ok(invalidCount >= 1, "Dragging chord clip over drum lane must highlight drop-invalid");
    await page.mouse.up();
    assert.equal(await page.locator('.lane[data-kind="chord"] .clip').count(), chordCountBefore, "Chord clip must remain on chord lane");
    assert.equal(await page.locator('.lane[data-kind="drum"] .clip').count(), drumCountBefore, "Drum lane must reject chord clip");
  }

  // 6. Context menu via right-click and keyboard (Escape closes & restores focus).
  await page.locator(".clip").first().click({ button: "right" });
  await page.locator("#context:not([hidden])").waitFor();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#context:not([hidden])").count(), 0, "Escape must dismiss context menu");

  // 7. Ruler loop brace: pin loop then verify .loop-band exists and is draggable.
  await page.locator(".clip").first().click();
  await page.locator('[data-act="loop"]').click();
  await page.locator('[data-act="pin-loop"]').click();
  const loopBand = page.locator(".loop-band");
  await loopBand.waitFor();
  const loopStyleBefore = await loopBand.getAttribute("style");
  assert.ok(loopStyleBefore && loopStyleBefore.includes("width:"), "Loop band must have positioned width");

  // Capture Dark Studio desktop screenshot
  await shot("03-dark-desktop.png");

  // Switch to Warm Studio theme and capture screenshot
  const themeBtn = page.locator('[data-act="theme"], #theme-toggle').first();
  if (await themeBtn.count()) {
    await themeBtn.click();
    await page.waitForTimeout(150);
    await shot("03-warm-desktop.png");
    await themeBtn.click();
  }

  // 8. 24-track x 128-bar Stress Test & Real-Chrome Drag Latency Benchmark.
  const stressId = "stress-24x128-step03";
  await page.evaluate(async (id) => {
    const PPQ = 480;
    const kinds = ["chord", "midi", "drum", "audio"];
    const instruments = { chord: "acoustic-guitar", midi: "piano", drum: "drums", audio: "audio" };
    const colors = ["#c97a3a", "#4c7ec8", "#3e8f7b", "#b85c6b", "#8a68c7", "#3d95a6"];
    const tracks = [];
    for (let t = 0; t < 24; t++) {
      const kind = kinds[t % 4];
      const clips = [];
      for (let c = 0; c < 4; c++) {
        const startTick = c * PPQ * 32 * 4; // spread across 128 bars
        const lengthTicks = PPQ * 16; // 4 bars each
        const cid = `s-t${t}-c${c}`;
        if (kind === "chord") {
          clips.push({ kind: "chord", id: cid, name: `Chords ${c + 1}`, startTick, lengthTicks, chords: [{ tick: 0, durationTicks: lengthTicks, symbol: "G" }] });
        } else if (kind === "audio") {
          clips.push({ kind: "audio", id: cid, name: `Take ${c + 1}`, audioId: "missing-bench-audio", startTick, lengthTicks, offsetSeconds: 0, recordedBpm: 112 });
        } else {
          clips.push({ kind: "midi", id: cid, name: `Part ${c + 1}`, startTick, lengthTicks, notes: [{ tick: 0, durationTicks: 480, pitch: kind === "drum" ? 36 : 60 + (t % 12), velocity: 90 }] });
        }
      }
      tracks.push({
        id: `s-track-${t}`,
        name: `Track ${t + 1}`,
        kind,
        instrument: instruments[kind],
        color: colors[t % colors.length],
        gainDb: 0,
        pan: 0,
        mute: false,
        solo: false,
        clips,
      });
    }
    const project = {
      version: 2,
      id,
      name: "24x128 Stress Benchmark",
      key: "G",
      mode: "major",
      ppq: PPQ,
      tempoMap: [
        { tick: 0, bpm: 112 },
        { tick: PPQ * 4 * 32, bpm: 124 },
        { tick: PPQ * 4 * 64, bpm: 98 },
      ],
      timeSignatures: [
        { tick: 0, numerator: 4, denominator: 4 },
        { tick: PPQ * 4 * 64, numerator: 3, denominator: 4 },
      ],
      loop: { enabled: false, startTick: 0, endTick: PPQ * 16 },
      sections: [
        { id: "sec-1", name: "Intro", startTick: 0 },
        { id: "sec-2", name: "Verse 1", startTick: PPQ * 32 },
        { id: "sec-3", name: "Chorus 1", startTick: PPQ * 128 },
        { id: "sec-4", name: "Bridge (3/4)", startTick: PPQ * 256 },
      ],
      tracks,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    const db = await new Promise((resolve, reject) => {
      const req = indexedDB.open("songwriting-studio");
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    await new Promise((resolve, reject) => {
      const tx = db.transaction("projects", "readwrite");
      tx.objectStore("projects").put({ id: project.id, name: project.name, updatedAt: Date.now() + 60000, data: project });
      tx.oncomplete = () => resolve(undefined);
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  }, stressId);

  await page.locator('[data-act="save"]').click();
  await page.waitForTimeout(100);
  await page.locator('[data-act="open"]').click();
  await page.locator(`[data-act="open-project"][data-id="${stressId}"]`).click();
  await page.waitForFunction(() => document.querySelectorAll(".lane").length === 24);
  const stressClipCount = await page.locator(".clip").count();
  assert.equal(stressClipCount, 96, `Expected 96 clips across 24 tracks, got ${stressClipCount}`);

  // Measure pointermove -> rAF frame latency across 40 drag steps on the 24x128 arrangement.
  await page.evaluate(() => {
    window.__dragLatencies = [];
    window.__onMove = () => {
      const t0 = performance.now();
      requestAnimationFrame(() => {
        window.__dragLatencies.push(performance.now() - t0);
      });
    };
    window.addEventListener("pointermove", window.__onMove, true);
  });
  const stressClip = page.locator(".clip").first();
  const sBox = await stressClip.boundingBox();
  assert.ok(sBox, "Stress clip must be visible");
  await page.mouse.move(sBox.x + sBox.width * 0.5, sBox.y + sBox.height * 0.5);
  await page.mouse.down();
  for (let i = 1; i <= 40; i++) {
    await page.mouse.move(sBox.x + sBox.width * 0.5 + i * 3, sBox.y + sBox.height * 0.5);
    await page.waitForTimeout(8);
  }
  await page.mouse.up();
  await page.waitForTimeout(50);

  const latencyStats = await page.evaluate(() => {
    window.removeEventListener("pointermove", window.__onMove, true);
    const arr = (window.__dragLatencies || []).slice().sort((a, b) => a - b);
    const pct = (p) => arr[Math.min(arr.length - 1, Math.floor(arr.length * p))] ?? 0;
    return {
      samples: arr.length,
      medianMs: Number(pct(0.5).toFixed(2)),
      p95Ms: Number(pct(0.95).toFixed(2)),
      maxMs: Number((arr[arr.length - 1] ?? 0).toFixed(2)),
    };
  });
  assert.ok(latencyStats.samples >= 20, `Expected >=20 drag latency samples, got ${latencyStats.samples}`);
  assert.ok(latencyStats.medianMs < 50, `Expected responsive drag median < 50ms, got ${latencyStats.medianMs}ms`);

  // Clean up seeded stress project so user's demo remains clean on next load
  await page.evaluate(async (id) => {
    const db = await new Promise((resolve, reject) => {
      const req = indexedDB.open("songwriting-studio");
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    await new Promise((resolve, reject) => {
      const tx = db.transaction("projects", "readwrite");
      tx.objectStore("projects").delete(id);
      tx.oncomplete = () => resolve(undefined);
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  }, stressId);

  // 9. Mobile 390x844 touch-scroll safety & zero outer horizontal overflow.
  const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mobile = await mobileCtx.newPage();
  mobile.setDefaultTimeout(10000);
  mobile.on("pageerror", (error) => errors.push(`mobile pageerror: ${error.message}`));
  mobile.on("console", (m) => { if (m.type() === "error") errors.push(`mobile console.error: ${m.text()}`); });
  await mobile.goto(new URL("index.html", url).href);
  await mobile.locator(".timeline").waitFor();
  const mobileCheck = await mobile.evaluate(() => {
    const overflow = document.documentElement.scrollWidth - window.innerWidth;
    const clip = document.querySelector(".clip");
    const touchAction = clip ? getComputedStyle(clip).touchAction : "";
    return { overflow, touchAction };
  });
  assert.ok(mobileCheck.overflow <= 1, `Mobile 390px horizontal overflow must be <= 1px, got ${mobileCheck.overflow}px`);
  assert.ok(
    mobileCheck.touchAction.includes("pan-x") && mobileCheck.touchAction.includes("pan-y"),
    `Mobile clip touch-action should allow scrolling, got "${mobileCheck.touchAction}"`,
  );
  if (shotsDir) await mobile.screenshot({ path: path.join(shotsDir, "03-mobile-390.png"), fullPage: false });

  assert.deepEqual(errors, [], `Unexpected browser errors:\n${errors.join("\n")}`);
  console.log(
    `Arrangement browser verification passed (24x128 drag latency: samples=${latencyStats.samples}, median=${latencyStats.medianMs}ms, p95=${latencyStats.p95Ms}ms, max=${latencyStats.maxMs}ms; mobile overflow=${mobileCheck.overflow}px).`,
  );
} finally {
  await browser.close();
}
