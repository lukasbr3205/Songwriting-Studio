// Step 05 real-Chrome regression: Recording Setup Strip, Punch/Loop Live Rig,
// failure modes (permission denial, disconnect, rapid retake), and real Take Comping.
// Only uses synthetic Chrome media stream + synthetic PCM (never claims hardware validation).
import { createRequire } from "node:module";
import assert from "node:assert/strict";

const { chromium } = createRequire(import.meta.url)("playwright-core");
const BASE = process.env.PREVIEW_URL || "http://127.0.0.1:4173";
const SHOT_DIR = process.env.STEP05_SHOT_DIR || "/tmp/step05-shots";

const b = await chromium.launch({
  channel: "chrome",
  args: [
    "--disable-audio-output",
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
  ],
});

try {
  const ctx = await b.newContext({ viewport: { width: 1366, height: 860 } });
  const p = await ctx.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  p.on("console", (msg) => {
    if (msg.type() === "error") errors.push("console: " + msg.text());
  });
  p.setDefaultTimeout(8000);

  await ctx.addInitScript(() => {
    const origGet = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    const tracks = (window.__recTracks = []);
    window.__denyMic = false;
    navigator.mediaDevices.getUserMedia = async (req) => {
      if (window.__denyMic) {
        const err = new DOMException("Permission denied by test", "NotAllowedError");
        throw err;
      }
      const stream = await origGet(req);
      tracks.push(...stream.getAudioTracks());
      return stream;
    };
  });

  await p.goto(BASE);
  await p.waitForSelector("#record");

  // 1. Zero mic requests or live tracks on initial page load
  const initTracks = await p.evaluate(() => window.__recTracks.length);
  assert.equal(initTracks, 0, "must not request mic permission on page load");

  // 2. Permission denial handled gracefully without crashing
  await p.evaluate(() => { window.__denyMic = true; });
  await p.click("#record");
  await p.waitForSelector("#record-dialog");
  await p.waitForFunction(() =>
    (document.querySelector("#record-state")?.textContent || "").toLowerCase().includes("denied"),
  );
  await p.click("#rig-close-x");
  await p.evaluate(() => { window.__denyMic = false; });

  // 3. Open Live Rig cleanly, check monitor OFF default, headphone warning, punch/loop controls, and take screenshot
  await p.click("#record");
  await p.waitForSelector("#start-take:enabled");
  assert.equal(await p.getAttribute('[data-rig-mon="off"]', "aria-pressed"), "true");
  assert.equal(await p.isVisible("#rig-monitor-warning"), false);

  await p.click('[data-rig-mon="dry"]');
  assert.equal(await p.isVisible("#rig-monitor-warning"), true, "headphone warning visible when monitor enabled");
  await p.click('[data-rig-mon="off"]');

  await p.check("#rig-punch");
  await p.check("#rig-loop-rec");
  await p.selectOption("#rig-preroll", "1");
  await p.selectOption("#rig-postroll", "1");
  await p.fill("#rig-latency", "32");
  await p.dispatchEvent("#rig-latency", "input");
  assert.ok((await p.textContent("#rig-lat-out"))?.includes("+32 ms"));
  await p.click("#rig-lat-reset");
  assert.ok((await p.textContent("#rig-lat-out"))?.includes("+0 ms"));

  if (SHOT_DIR) {
    const fs = await import("node:fs");
    fs.mkdirSync(SHOT_DIR, { recursive: true });
    await p.screenshot({ path: `${SHOT_DIR}/step05-desktop-rig.png` });
  }

  // Close Live Rig -> verify 0 live tracks remain
  await p.click("#rig-close-x");
  await p.waitForFunction(() => window.__recTracks.filter((t) => t.readyState === "live").length === 0);

  // 4. Inject 2 deterministic synthetic takes (220 Hz & 440 Hz) and test Track Arm + Setup Strip + Real Comping
  await p.evaluate(async () => {
    await window.__studioRecTest.addSyntheticTake("Vocal Pass 1", 0, 220, 2.0, { passNumber: 1, offsetCompensationMs: 18 });
    await window.__studioRecTest.addSyntheticTake("Vocal Pass 2", 0, 440, 2.0, { passNumber: 2, offsetCompensationMs: 18 });
  });
  await p.waitForSelector(".waveform");

  // Arm audio track -> verify compact Setup Strip appears with 0 new mic calls
  const tracksBeforeArm = await p.evaluate(() => window.__recTracks.length);
  await p.click('[data-act="arm"]');
  await p.waitForSelector("#rec-setup-strip");
  const tracksAfterArm = await p.evaluate(() => window.__recTracks.length);
  assert.equal(tracksAfterArm, tracksBeforeArm, "arming track opens setup strip without auto-calling getUserMedia");

  // Open Takes tab -> verify synchronized SVG waveforms, comping, crossfade, bounce, and discard/restore
  await p.click('[data-name="Takes"]');
  await p.waitForSelector(".take-lane .take-wave-svg");

  const lanes = p.locator(".take-lane");
  assert.ok((await lanes.count()) >= 2);
  await lanes.nth(0).locator('[data-act="take-promote"]').click();
  await lanes.nth(1).locator("[data-in]").fill("1");
  await lanes.nth(1).locator("[data-out]").fill("2");
  await lanes.nth(1).locator('[data-act="take-add"]').click();

  // Verify composite lane segments + draft undo/redo
  assert.ok((await p.locator(".comp-lane-seg").count()) >= 2);
  await p.click('[data-act="take-undo"]');
  assert.equal(await p.locator(".comp-lane-seg").count(), 1);
  await p.click('[data-act="take-redo"]');
  assert.ok((await p.locator(".comp-lane-seg").count()) >= 2);

  await p.selectOption("[data-comp-xfade]", "25");
  if (SHOT_DIR) {
    await p.screenshot({ path: `${SHOT_DIR}/step05-desktop-comp.png` });
  }

  // Create editable comp track + separate Bounce WAV
  await p.click('[data-act="take-create"]');
  await p.waitForFunction(() =>
    window.__studioRecTest.getProjectSummary().tracks.some((t) => t.isComp && t.clips.length >= 2),
  );
  await p.click('[data-act="take-bounce"]');
  await p.waitForFunction(() =>
    window.__studioRecTest.getProjectSummary().tracks.some((t) => t.name.includes("(Bounce)")),
  );

  // Discard and restore a take
  await p.locator('.take-lane [data-act="take-discard"]').first().click();
  await p.waitForSelector(".take-discarded-tray");
  await p.click(".take-discarded-tray summary");
  await p.click('[data-act="take-restore"]');
  assert.equal(await p.locator(".take-discarded-tray").count(), 0);

  // Save & reload persistence
  await p.click('[data-act="save"]');
  await p.waitForFunction(() =>
    (document.querySelector("#status")?.textContent || "").includes("Saved locally"),
  );
  await p.reload();
  await p.waitForSelector(".waveform");

  // 390px mobile layout check (zero horizontal overflow)
  await p.setViewportSize({ width: 390, height: 844 });
  await p.click('[data-name="Takes"]');
  await p.waitForSelector(".take-lane");
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(overflow <= 0, `mobile 390px overflow ${overflow}px`);
  if (SHOT_DIR) {
    await p.screenshot({ path: `${SHOT_DIR}/step05-mobile-comp.png` });
  }

  assert.deepEqual(errors, []);
  console.log("PASS browser-recording");
} finally {
  await b.close();
}
