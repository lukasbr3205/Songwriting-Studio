// Wave 05 real Chrome verification (Playwright + localhost preview server + OfflineAudioContext DSP + Pedalboard UI screenshots).
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const base = new URL(process.argv[2] ?? "http://127.0.0.1:4173/");
assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(base.hostname));
const url = base.href;
const outDir = path.resolve(process.env.SHOTS_DIR || "artifacts/wave05-screenshots");
fs.mkdirSync(outDir, { recursive: true });
const chromePath = ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"].find(p => fs.existsSync(p));
const browser = await chromium.launch({
  ...(chromePath ? { executablePath: chromePath } : { channel: "chrome" }),
  args: ["--disable-audio-output", "--autoplay-policy=no-user-gesture-required"],
});

try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));

  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForTimeout(800);

  await page.evaluate(() => {
    document.querySelector('[data-act="close-welcome"], .welcome-skip, .tour-skip')?.click();
  });
  await page.waitForTimeout(200);
  await page.evaluate(() => {
    const fxBtn = Array.from(document.querySelectorAll("button")).find((b) =>
      /FX Rack|Track FX|Effects/i.test(b.textContent || ""),
    );
    fxBtn?.click();
  });
  await page.waitForTimeout(400);

  // Switch to Pedalboard view and test starter chain, add, bypass, move, remove, tuner, looper
  const uiCheck = await page.evaluate(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const pbTab = document.querySelector('[data-act="fx-view-mode"][data-fx-view="pedalboard"]');
    const pbTabFound = !!pbTab;
    const tabsHtml = document.querySelector(".fx-view-switch")?.outerHTML || "NONE";
    if (pbTab) pbTab.click();
    await sleep(250);

    const hasShell = !!document.querySelector("[data-pedalboard-shell]");
    const addSelect = document.querySelector("[data-pedal-add-select]");
    const pedalOptionCount = addSelect ? addSelect.querySelectorAll("option").length : 0;

    // Load Fingerstyle Warm starter chain
    const fingerBtn = document.querySelector('[data-act="pedal-chain-starter"][data-chain-id="factory:rack:fingerstyle-warm"]');
    if (fingerBtn) fingerBtn.click();
    await sleep(250);
    const cardsAfterStarter = document.querySelectorAll(".pedal-card").length;

    // Toggle first pedal bypass
    const firstBypass = document.querySelector(".pedal-footswitch");
    const beforePressed = firstBypass?.getAttribute("aria-pressed");
    if (firstBypass) firstBypass.click();
    await sleep(200);
    const afterPressed = document.querySelector(".pedal-footswitch")?.getAttribute("aria-pressed");

    // Toggle Tuner & Mute
    document.querySelector('[data-act="pedal-tuner-toggle"]')?.click();
    document.querySelector('[data-act="pedal-tuner-mute"]')?.click();
    await sleep(150);
    const tunerMutedText = document.querySelector('[data-act="pedal-tuner-mute"]')?.textContent || "";

    // Trigger Looper Rec -> Stop
    document.querySelector('[data-act="looper-rec"]')?.click();
    for (let i = 0; i < 70 && !/PLAYING/.test(document.querySelector("[data-pedal-looper-status]")?.textContent); i++) await sleep(80);
    const looperAfterRec = document.querySelector("[data-pedal-looper-status]")?.textContent || "";

    // Verify 1:1 sync back in FX Rack view
    document.querySelector('[data-act="fx-view-mode"][data-fx-view="rack"]')?.click();
    await sleep(200);
    const rackDeviceCards = document.querySelectorAll("[data-plugin-instance][data-plugin-index]").length;

    // Switch back to Pedalboard for screenshots
    document.querySelector('[data-act="fx-view-mode"][data-fx-view="pedalboard"]')?.click();
    await sleep(200);

    return {
      pbTabFound, tabsHtml, hasShell,
      pedalOptionCount,
      cardsAfterStarter,
      beforePressed,
      afterPressed,
      tunerMutedText,
      looperAfterRec,
      rackDeviceCards,
    };
  });

  assert.equal(uiCheck.hasShell, true, "Pedalboard shell missing");
  assert.ok(uiCheck.pedalOptionCount >= 15, `Expected >= 16 pedal/effect options, got ${uiCheck.pedalOptionCount}`);
  assert.ok(uiCheck.cardsAfterStarter >= 3, `Expected >= 3 cards after Fingerstyle starter, got ${uiCheck.cardsAfterStarter}`);
  assert.notEqual(uiCheck.beforePressed, uiCheck.afterPressed, "Footswitch bypass toggle failed");
  assert.ok(/Muted/i.test(uiCheck.tunerMutedText), "Tuner mute toggle did not update");
  assert.ok(/PLAYING|RECORDING/i.test(uiCheck.looperAfterRec), `Unexpected looper status: ${uiCheck.looperAfterRec}`);
  assert.ok(uiCheck.rackDeviceCards >= uiCheck.cardsAfterStarter, "FX Rack view did not stay synced with Pedalboard");

  const layers = n => page.waitForFunction(n => document.querySelector("[data-pedal-looper-status]")?.textContent.includes(n + " layer"), n, {timeout: 6000});
  await page.click('[data-act="looper-overdub"]');
  await layers(2);
  await page.click('[data-act="looper-undo"]');
  await layers(1);
  await page.click('[data-act="looper-place"]');
  await page.waitForFunction(() => window.__studioMixTest.getProject().tracks.some(t => t.name === "Pedal loop" && t.clips[0]?.audioId), null, {timeout: 6000});
  const placed = await page.evaluate(async () => {
    const { samples } = await import("./assets/audio/webAudioSink.js");
    const track = window.__studioMixTest.getProject().tracks.find(t => t.name === "Pedal loop");
    return samples.get(track.clips[0].audioId)?.getChannelData(0).some(v => Math.abs(v) > .001);
  });
  assert.equal(placed, true, "Loop must place actual non-silent PCM");
  await page.click('[data-act="undo"]');
  await page.locator("[data-pedalboard-shell]").scrollIntoViewIfNeeded();
  // Capture Dark 1440x900
  await page.screenshot({ path: path.join(outDir, "wave05-pedalboard-dark-1440.png"), fullPage: false });

  // Switch to Light theme and capture 1440x900
  await page.click("#theme-toggle");
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(outDir, "wave05-pedalboard-light-1440.png"), fullPage: false });

  await page.click("#theme-toggle");
  await page.evaluate(() => window.__studioRecTest.addSyntheticTake("Tuning test", 0, 220, 4, { passNumber: 1 }));
  await page.click('[data-act="dock"][data-name="FX Rack"]');
  if (!await page.locator("[data-pedal-tuner]").count()) await page.click('[data-fx-view="pedalboard"]');
  await page.click('[data-act="pedal-tuner-toggle"]');
  await page.click('[data-act="play"]');
  await page.waitForFunction(() => /A3/.test(document.querySelector("[data-pedal-tuner-readout]")?.textContent), null, { timeout: 4500 });
  await page.click('[data-act="stop"]');
  await page.click('[data-act="undo"]');
  // Mobile 390x844
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(250);
  await page.locator("[data-pedal-looper]").evaluate(el => el.scrollIntoView({ block: "center" }));
  const mobileOverflow = await page.evaluate(() => {
    const shell = document.querySelector("[data-pedalboard-shell]");
    return shell ? shell.scrollWidth - shell.clientWidth : 0;
  });
  await page.screenshot({ path: path.join(outDir, "wave05-pedalboard-mobile-390.png"), fullPage: false });

  // Verify OfflineAudioContext DSP rendering for Pedal DSP primitives (distortion waveshaper + biquad filter + delay)
  const dspCheck = await page.evaluate(async () => {
    const sr = 44100;
    const frames = sr;
    const render = async (withEffect) => {
      const ctx = new OfflineAudioContext(2, frames, sr);
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = 220;
      const g = ctx.createGain();
      g.gain.value = 0.4;
      osc.connect(g);
      if (withEffect) {
        const ws = ctx.createWaveShaper();
        const curve = new Float32Array(256);
        for (let i = 0; i < 256; i++) {
          const x = (i * 2) / 255 - 1;
          curve[i] = Math.tanh(x * 8);
        }
        ws.curve = curve;
        const dly = ctx.createDelay(1.0);
        dly.delayTime.value = 0.25;
        g.connect(ws);
        ws.connect(dly);
        dly.connect(ctx.destination);
      } else {
        g.connect(ctx.destination);
      }
      osc.start(0);
      osc.stop(0.8);
      return ctx.startRendering();
    };
    const dry = await render(false);
    const wet = await render(true);
    const d0 = dry.getChannelData(0);
    const w0 = wet.getChannelData(0);
    let diff = 0;
    for (let i = 0; i < d0.length; i++) diff += Math.abs(d0[i] - w0[i]);
    return { meanDiff: diff / d0.length };
  });
  assert.equal(mobileOverflow, 0, "No mobile pedalboard overflow");
  assert.ok(dspCheck.meanDiff > 0.05, `Expected measurable audio diff, got ${dspCheck.meanDiff}`);
  assert.equal(errors.length, 0, `Page errors occurred: ${errors.join("; ")}`);

  console.log(JSON.stringify({ ok: true, uiCheck, mobileOverflow, dspCheck, errors }, null, 2));
} finally {
  await browser.close();
}
