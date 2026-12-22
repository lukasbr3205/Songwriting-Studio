// Pass 08 browser verification: Live Rig state machine, sticky Stop bar, error/denied UX,
// focus restoration, repeated Stop, pending-permission cancel, aligned two-take comping,
// reload audibility, and 2x screenshots (1440x900 + 390x844, Dark + Warm Light).
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright-core");

const URL = process.env.PASS08_URL || "http://127.0.0.1:4173/";
const SHOTS_DIR = process.env.PASS08_SHOTS || "/tmp/ui08-shots/after";
fs.mkdirSync(SHOTS_DIR, { recursive: true });

function makeWavBuffer(freqHz = 220, durationSec = 1.0, sampleRate = 44100) {
  const numSamples = Math.floor(sampleRate * durationSec);
  const buf = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buf);
  const str = (off, s) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
  };
  str(0, "RIFF");
  view.setUint32(4, 36 + numSamples * 2, true);
  str(8, "WAVE");
  str(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  str(36, "data");
  view.setUint32(40, numSamples * 2, true);
  for (let i = 0; i < numSamples; i++) {
    const env = Math.sin((Math.PI * i) / numSamples);
    const val = Math.sin((2 * Math.PI * freqHz * i) / sampleRate) * 0.45 * env;
    view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, val)) * 32767, true);
  }
  return Buffer.from(buf);
}

const tmpDir = "/tmp/ui08-audio";
fs.mkdirSync(tmpDir, { recursive: true });
const wav1 = path.join(tmpDir, "take-1-220hz.wav");
const wav2 = path.join(tmpDir, "take-2-330hz.wav");
fs.writeFileSync(wav1, makeWavBuffer(220, 1.5));
fs.writeFileSync(wav2, makeWavBuffer(330, 1.5));

const errors = [];
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: [
    "--disable-audio-output",
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
    "--autoplay-policy=no-user-gesture-required",
  ],
});

try {
  // ==========================================================================
  // PART A: Live Rig states (ready, armed, count-in, capturing, repeated Stop,
  // saving, focus restore, denied, pending cancel) + Active Recording screenshots
  // ==========================================================================
  const ctxA = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
    permissions: ["microphone"],
  });
  await ctxA.addInitScript(() => {
    window.__gumCalls = 0;
    window.__liveTracks = [];
    window.__gumMode = "normal"; // normal | deny | slow
    const orig = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async (constraints) => {
      window.__gumCalls++;
      if (window.__gumMode === "deny") {
        throw new DOMException("Permission denied", "NotAllowedError");
      }
      if (window.__gumMode === "slow") {
        await new Promise((r) => setTimeout(r, 450));
      }
      const stream = await orig(constraints);
      for (const t of stream.getTracks()) window.__liveTracks.push(t);
      return stream;
    };
  });

  const page = await ctxA.newPage();
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  await page.goto(URL, { waitUntil: "networkidle" });
  await page.waitForSelector("#record");

  // 1. Zero getUserMedia on load
  assert.equal(await page.evaluate(() => window.__gumCalls), 0, "0 getUserMedia calls on load");

  // 2. Open Live Rig -> input ready, sticky take bar visible inside viewport
  await page.click("#record");
  await page.waitForSelector("#record-dialog[open]");
  await page.waitForFunction(() =>
    document.getElementById("record-state")?.dataset.rigState === "live"
  );
  const readyState = await page.evaluate(() => {
    const dlg = document.getElementById("record-dialog");
    const st = document.getElementById("record-state");
    const startBtn = document.getElementById("start-take").getBoundingClientRect();
    const endBtn = document.getElementById("end-take").getBoundingClientRect();
    const monOff = document.querySelector('[data-rig-mon="off"]')?.getAttribute("aria-pressed");
    const sigPath = document.getElementById("rig-signal-path")?.textContent?.trim();
    return {
      rigState: st?.dataset.rigState,
      text: st?.textContent?.trim(),
      startBottom: startBtn.bottom,
      endBottom: endBtn.bottom,
      innerHeight: window.innerHeight,
      monOff,
      sigPath,
      dlgOverflow: dlg.scrollWidth <= dlg.clientWidth + 2,
    };
  });
  assert.equal(readyState.rigState, "live", "Ready state is live");
  assert.equal(readyState.monOff, "true", "Monitor defaults to Off");
  assert.ok(readyState.endBottom <= readyState.innerHeight, `Stop/Keep button must be visible inside viewport (${readyState.endBottom} <= ${readyState.innerHeight})`);
  assert.ok(readyState.startBottom <= readyState.innerHeight, `Record button must be visible inside viewport (${readyState.startBottom} <= ${readyState.innerHeight})`);
  assert.ok(readyState.sigPath.includes("Monitor: Off"), "Signal path reflects Monitor: Off");

  // 3. Start recording with 1-bar count-in -> verify countin -> capturing -> active-recording screenshots
  await page.selectOption("#rig-count-in", "1");
  await page.click("#start-take");
  await page.waitForFunction(() => {
    const s = document.getElementById("record-state")?.dataset.rigState;
    return s === "countin" || s === "recording";
  });
  const sawCountInOrRec = await page.evaluate(() => ({
    state: document.getElementById("record-state")?.dataset.rigState,
    text: document.getElementById("record-state")?.textContent?.trim(),
  }));

  await page.waitForFunction(() =>
    document.getElementById("record-state")?.dataset.rigState === "recording" &&
    !document.getElementById("end-take")?.disabled
  , { timeout: 10000 });

  const recCheck = await page.evaluate(() => {
    const st = document.getElementById("record-state");
    const endBtn = document.getElementById("end-take");
    const r = endBtn.getBoundingClientRect();
    return {
      rigState: st?.dataset.rigState,
      text: st?.textContent?.trim(),
      endText: endBtn.textContent?.trim(),
      endVisible: r.top >= 0 && r.bottom <= window.innerHeight,
    };
  });
  assert.equal(recCheck.rigState, "recording", "Active recording state reached");
  assert.ok(recCheck.text.includes("REC"), `Recording pill shows REC (${recCheck.text})`);
  assert.ok(recCheck.endVisible, "Stop & Keep take visible during active recording");

  // Capture Active Recording 1440x900 Dark & Light
  await page.screenshot({ path: path.join(SHOTS_DIR, "active-rec-dark-1440.png") });
  await page.evaluate(() => {
    document.documentElement.dataset.theme = "light";
  });
  await page.waitForTimeout(100);
  await page.screenshot({ path: path.join(SHOTS_DIR, "active-rec-light-1440.png") });

  // Capture Active Recording 390x844 Dark & Light
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => {
    document.documentElement.dataset.theme = "dark";
  });
  await page.waitForTimeout(120);
  const mobileRecCheck = await page.evaluate(() => {
    const r = document.getElementById("end-take").getBoundingClientRect();
    return {
      overflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
      endVisible: r.bottom <= window.innerHeight + 1,
    };
  });
  assert.ok(mobileRecCheck.overflow, "Zero horizontal overflow at 390x844 while recording");
  assert.ok(mobileRecCheck.endVisible, "Stop & Keep take visible at 390x844 while recording");
  await page.screenshot({ path: path.join(SHOTS_DIR, "active-rec-dark-390.png") });
  await page.evaluate(() => {
    document.documentElement.dataset.theme = "light";
  });
  await page.waitForTimeout(100);
  await page.screenshot({ path: path.join(SHOTS_DIR, "active-rec-light-390.png") });

  // Restore desktop dark
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => {
    document.documentElement.dataset.theme = "dark";
  });

  // 4. Repeated Stop clicks -> safe idempotent save, closes dialog, restores focus to #record
  const tracksBefore = await page.evaluate(() => window.__studioRecTest.getProjectSummary().tracks.filter((t) => t.kind === "audio").length);
  await page.evaluate(() => {
    const btn = document.getElementById("end-take");
    btn.click();
    btn.click();
    btn.click();
  });
  await page.waitForFunction(() => !document.getElementById("record-dialog"), { timeout: 10000 });
  const afterSave = await page.evaluate(() => ({
    activeId: document.activeElement?.id,
    trackCount: window.__studioRecTest.getProjectSummary().tracks.filter((t) => t.kind === "audio").length,
    liveTracks: window.__liveTracks.filter((t) => t.readyState === "live").length,
  }));
  assert.equal(afterSave.activeId, "record", "Focus restored to #record after closing Live Rig");
  assert.equal(afterSave.trackCount, tracksBefore + 1, "Repeated Stop saved exactly 1 take");
  assert.equal(afterSave.liveTracks, 0, "All input media tracks stopped after save");

  // 5. Armed state -> zero getUserMedia calls, setup strip names armed track, rig routes to armed track
  const gumBeforeArm = await page.evaluate(() => window.__gumCalls);
  const armBtn = page.locator('[data-act="arm"]').first();
  await armBtn.click();
  await page.waitForSelector("#rec-setup-strip");
  const armedCheck = await page.evaluate(() => ({
    gumCalls: window.__gumCalls,
    stripText: document.getElementById("rec-setup-strip")?.textContent?.trim(),
  }));
  assert.equal(armedCheck.gumCalls, gumBeforeArm, "Arming a track never calls getUserMedia");
  assert.ok(armedCheck.stripText?.includes("ARMED"), "Setup strip displays ARMED badge");

  // 6. Denied permission state -> error callout + Retry Input + Connect Input label
  await page.evaluate(() => {
    window.__gumMode = "deny";
  });
  await page.click('[data-act="open-rig"]');
  await page.waitForSelector("#record-dialog[open]");
  await page.waitForFunction(() =>
    document.getElementById("record-state")?.dataset.rigState === "denied"
  );
  const deniedCheck = await page.evaluate(() => ({
    stateText: document.getElementById("record-state")?.textContent?.trim(),
    calloutHidden: document.getElementById("rig-error-callout")?.hidden,
    calloutText: document.getElementById("rig-error-callout")?.textContent?.trim(),
    startLabel: document.getElementById("start-take")?.textContent?.trim(),
    sigDest: document.getElementById("rig-path-dest")?.textContent?.trim(),
  }));
  assert.ok(/denied/i.test(deniedCheck.stateText || ""), "Denied status includes 'denied'");
  assert.equal(deniedCheck.calloutHidden, false, "Error callout visible when denied");
  assert.equal(deniedCheck.startLabel, "Connect Input", "Start button switches to Connect Input on error");
  assert.ok(deniedCheck.sigDest?.includes("Armed:"), `Signal path shows Armed track (${deniedCheck.sigDest})`);
  await page.screenshot({ path: path.join(SHOTS_DIR, "liverig-denied-dark-1440.png") });
  // Permission recovery is not permission to begin a take.
  await page.evaluate(() => { window.__gumMode = "normal"; });
  await page.click("#start-take");
  await page.waitForSelector('#record-state[data-rig-state="live"]');
  assert.equal(await page.locator("#start-take").isEnabled(), true);
  await page.click("#discard-take");
  await page.waitForFunction(() => !document.getElementById("record-dialog"));

  // 7. Cancellation while permission is pending -> 0 live tracks + focus restored
  await page.evaluate(() => {
    window.__gumMode = "slow";
  });
  await page.click("#record");
  await page.waitForSelector("#record-dialog[open]");
  await page.waitForTimeout(80);
  await page.click("#discard-take");
  await page.waitForFunction(() => !document.getElementById("record-dialog"));
  await page.waitForTimeout(550);
  const afterCancel = await page.evaluate(() => ({
    liveTracks: window.__liveTracks.filter((t) => t.readyState === "live").length,
    activeId: document.activeElement?.id,
  }));
  assert.equal(afterCancel.liveTracks, 0, "Canceling mid-permission leaves 0 live tracks");
  assert.equal(afterCancel.activeId, "record", "Focus restored after pending-permission cancel");

  await ctxA.close();

  // ==========================================================================
  // PART B: Two-take comparison, aligned time axis, finished comp, reload
  // audibility, and Finished Comp screenshots (1440x900 + 390x844, Dark + Light)
  // ==========================================================================
  const ctxB = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });
  const pageB = await ctxB.newPage();
  pageB.on("pageerror", (e) => errors.push(`pageB error: ${e.message}`));
  await pageB.goto(URL, { waitUntil: "networkidle" });
  await pageB.waitForSelector(".arrangement [data-act=import-sound]");

  // Import two WAV takes so we have a clean two-take comparison
  const importWav = async (filePath) => {
    const [chooser] = await Promise.all([
      pageB.waitForEvent("filechooser"),
      pageB.click(".arrangement [data-act=import-sound]"),
    ]);
    await chooser.setFiles(filePath);
    await pageB.waitForTimeout(350);
  };
  await importWav(wav1);
  await importWav(wav2);

  // Switch to Takes tab
  await pageB.click('[data-name="Takes"]');
  await pageB.waitForSelector(".take-lane");
  const laneCount = await pageB.locator(".take-lane").count();
  assert.ok(laneCount >= 2, `Expected >=2 take lanes, got ${laneCount}`);

  // Verify shared time-axis horizontal alignment between Composite track and Take lanes
  const axisAlign = await pageB.evaluate(() => {
    const compRect = document.querySelector(".comp-lane-track").getBoundingClientRect();
    const rulerRect = document.querySelector(".take-ruler-track").getBoundingClientRect();
    const takeRects = [...document.querySelectorAll(".take-lane-timeline")].map((el) =>
      el.getBoundingClientRect()
    );
    return {
      compLeft: compRect.left,
      compWidth: compRect.width,
      rulerDelta: Math.abs(rulerRect.left - compRect.left),
      maxLeftDelta: Math.max(...takeRects.map((r) => Math.abs(r.left - compRect.left))),
      maxWidthDelta: Math.max(...takeRects.map((r) => Math.abs(r.width - compRect.width))),
    };
  });
  assert.ok(axisAlign.rulerDelta <= 2, `Ruler aligned with Composite (${axisAlign.rulerDelta}px)`);
  assert.ok(axisAlign.maxLeftDelta <= 16, `Take lanes aligned with Composite left (${axisAlign.maxLeftDelta}px)`);

  // Promote Take 1 full, then punch in second half from Take 2 -> visible two-take comp with seam
  await pageB.locator('.take-lane').nth(0).locator('[data-act="take-promote"]').click();
  const take2 = pageB.locator(".take-lane").nth(1);
  await take2.locator("[data-in]").fill("1");
  await take2.locator("[data-out]").fill("2");
  await take2.locator('[data-act="take-add"]').click();
  await pageB.waitForSelector(".comp-lane-seg");

  const compCheck = await pageB.evaluate(() => {
    const segs = document.querySelectorAll(".comp-lane-seg").length;
    const statuses = [...document.querySelectorAll(".take-lane-statuses")].map((el) =>
      el.textContent.trim().replace(/\s+/g, " ")
    );
    const discardAria = document.querySelector('[data-act="take-discard"]')?.getAttribute("aria-label") || "";
    const removeAria = document.querySelector('[data-act="take-remove"]')?.getAttribute("aria-label") || "";
    const hasWave = document.querySelectorAll(".take-lane .take-wave-svg").length;
    return { segs, statuses, discardAria, removeAria, hasWave };
  });
  assert.ok(compCheck.segs >= 2, `Expected >=2 comp segments, got ${compCheck.segs}`);
  assert.ok(compCheck.hasWave >= 2, `Expected real audio peaks SVG on takes, got ${compCheck.hasWave}`);
  assert.ok(compCheck.statuses.some((s) => s.includes("In comp")), "Take lane shows 'In comp' badge");
  assert.ok(compCheck.discardAria.includes("Take 1"), `Discard aria-label names take (${compCheck.discardAria})`);
  assert.ok(compCheck.removeAria.includes("Take 1"), `Remove aria-label names take (${compCheck.removeAria})`);

  // Capture Finished Comp 1440x900 Dark & Light (while comp draft + seam controls are visible)
  await pageB.screenshot({ path: path.join(SHOTS_DIR, "comp-dark-1440.png") });
  await pageB.evaluate(() => {
    document.documentElement.dataset.theme = "light";
  });
  await pageB.waitForTimeout(100);
  await pageB.screenshot({ path: path.join(SHOTS_DIR, "comp-light-1440.png") });

  // Capture Finished Comp 390x844 Dark & Light + verify zero horizontal overflow
  await pageB.setViewportSize({ width: 390, height: 844 });
  await pageB.evaluate(() => {
    document.documentElement.dataset.theme = "dark";
  });
  await pageB.waitForTimeout(120);
  const mobileCompCheck = await pageB.evaluate(() => {
    const overflow = document.documentElement.scrollWidth <= window.innerWidth + 1;
    const maxBtnRight = Math.max(
      ...[...document.querySelectorAll(".take-lane button")].map((b) => b.getBoundingClientRect().right)
    );
    return { overflow, maxBtnRight, innerWidth: window.innerWidth };
  });
  assert.ok(mobileCompCheck.overflow, "Zero horizontal overflow in Takes at 390x844");
  assert.ok(mobileCompCheck.maxBtnRight <= mobileCompCheck.innerWidth + 1, "All take buttons fit inside 390px");
  await pageB.screenshot({ path: path.join(SHOTS_DIR, "comp-dark-390.png") });
  await pageB.evaluate(() => {
    document.documentElement.dataset.theme = "light";
  });
  await pageB.waitForTimeout(100);
  await pageB.screenshot({ path: path.join(SHOTS_DIR, "comp-light-390.png") });

  // Create comp track (mutes contributing takes) -> Save project -> Reload -> verify audible take/comp
  await pageB.setViewportSize({ width: 1440, height: 900 });
  await pageB.evaluate(() => {
    document.documentElement.dataset.theme = "dark";
  });
  await pageB.click('[data-act="take-create"]');
  await pageB.waitForTimeout(250);
  await pageB.click('[data-act="save"]');
  await pageB.waitForTimeout(450);

  await pageB.reload({ waitUntil: "networkidle" });
  await pageB.waitForSelector('[data-name="Takes"]');
  await pageB.click('[data-name="Takes"]');
  await pageB.waitForSelector(".take-lane");
  const afterReload = await pageB.evaluate(() => {
    const lanes = [...document.querySelectorAll(".take-lane")].map((el) => ({
      name: el.querySelector(".take-lane-label")?.textContent?.trim(),
      status: el.querySelector(".take-lane-statuses")?.textContent?.trim().replace(/\s+/g, " "),
    }));
    return lanes;
  });
  const audibleAfterReload = afterReload.filter((l) => l.status?.includes("Audible") && !l.status?.includes("muted"));
  const mutedAfterReload = afterReload.filter((l) => l.status?.includes("Track muted"));
  assert.ok(audibleAfterReload.length >= 1, `Comp track audible after reload: ${JSON.stringify(afterReload)}`);
  assert.ok(mutedAfterReload.length >= 2, `Contributing takes stay muted after reload: ${JSON.stringify(afterReload)}`);

  await ctxB.close();
  assert.equal(errors.length, 0, `Uncaught errors: ${errors.join("; ")}`);

  console.log("PASS browser-pass08:", JSON.stringify({
    readyState: readyState.text,
    sawCountInOrRec,
    recText: recCheck.text,
    axisAlign,
    audibleAfterReload: audibleAfterReload.map((l) => l.name),
    mutedAfterReload: mutedAfterReload.map((l) => l.name),
  }));
} finally {
  await browser.close();
}
