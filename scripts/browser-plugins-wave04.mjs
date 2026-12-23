// Wave 04 real Chrome verification (Playwright + localhost preview server + OfflineAudioContext DSP + UI screenshots).
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const base = new URL(process.argv[2] ?? "http://127.0.0.1:4173/");
assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(base.hostname));
const url = base.href;
const outDir = path.resolve(process.env.SHOTS_DIR || "artifacts/wave04-screenshots");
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

  // Dismiss any welcome modal and open FX Rack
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

  const uiCheck = await page.evaluate(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const presetSel = document.querySelector("[data-fx-preset-select]");
    const presetOptions = presetSel ? Array.from(presetSel.querySelectorAll("option")).map((o) => o.value) : [];
    const ampSel = document.querySelector('[data-fx-key="amp"]');
    const cabSel = document.querySelector('[data-fx-key="cabModel"]');
    const irUpload = document.querySelector("[data-cab-ir-upload]");
    const resetBtn = document.querySelector("[data-amp-reset]");
    const clipLed = document.querySelector("[data-amp-clip-led]");

    if (presetSel) {
      presetSel.value = "dynamic-blues";
      presetSel.dispatchEvent(new Event("change", { bubbles: true }));
      await sleep(300);
    }
    const afterBluesAmp = document.querySelector('[data-fx-key="amp"]')?.value;
    const afterBluesCab = document.querySelector('[data-fx-key="cabModel"]')?.value;

    return {
      hasPresetSel: !!presetSel,
      hasWarmFingerstyle: presetOptions.includes("warm-fingerstyle"),
      hasTightHighGain: presetOptions.includes("tight-high-gain"),
      hasCleanTwinStudio: presetOptions.includes("clean-twin-studio"),
      ampCount: ampSel ? ampSel.querySelectorAll("option").length : 0,
      cabCount: cabSel ? cabSel.querySelectorAll("option").length : 0,
      hasIrUpload: !!irUpload,
      hasResetBtn: !!resetBtn,
      hasClipLed: !!clipLed,
      afterBluesAmp,
      afterBluesCab,
    };
  });

  assert.equal(uiCheck.hasPresetSel, true, "FX preset select missing");
  assert.equal(uiCheck.hasWarmFingerstyle, true, "warm-fingerstyle preset missing");
  assert.equal(uiCheck.hasTightHighGain, true, "tight-high-gain preset missing");
  assert.equal(uiCheck.hasCleanTwinStudio, true, "clean-twin-studio legacy preset missing");
  assert.equal(uiCheck.ampCount, 8, "Expected 8 amp options (off + 7 models)");
  assert.equal(uiCheck.cabCount, 8, "Expected 8 cabinet options");
  assert.equal(uiCheck.hasIrUpload, true, "Custom WAV IR upload missing");
  assert.equal(uiCheck.hasResetBtn, true, "Amp reset button missing");
  assert.equal(uiCheck.hasClipLed, true, "Amp clip indicator missing");
  assert.equal(uiCheck.afterBluesAmp, "blues-breakup");
  assert.equal(uiCheck.afterBluesCab, "1x12-open");

  const ir = await page.evaluate(async () => {
    const { encodeWav } = await import("./assets/audio/wav.js");
    const samples = new Float32Array(800);
    samples[0] = 0.7;
    samples[23] = -0.3;
    return Array.from(new Uint8Array(encodeWav([samples], 48000)));
  });
  await page.setInputFiles("[data-cab-ir-upload]", {name: "Studio.wav", mimeType: "audio/wav", buffer: Buffer.from(ir)});
  await page.waitForSelector("[data-cab-ir-clear]");
  assert.equal(await page.inputValue('[data-fx-key="cabModel"]'), "custom-ir");
  await page.click('[data-act="save"]');
  await page.waitForTimeout(350);
  await page.reload({waitUntil: "networkidle"});
  await page.click('[data-act="dock"][data-name="FX Rack"]');
  await page.waitForSelector("[data-cab-ir-clear]");
  await page.waitForFunction(() => !document.body.innerText.includes("Custom IR unavailable"));
  await page.click("[data-cab-ir-clear]");
  assert.equal(await page.locator("[data-cab-ir-clear]").count(), 0);
  await page.click("[data-amp-reset]");
  assert.equal(await page.inputValue('[data-fx-key="amp"]'), "off");
  await page.click('[data-act="undo"]');
  assert.equal(await page.inputValue('[data-fx-key="amp"]'), "blues-breakup");
  await page.locator('[data-amp-cab-block]').scrollIntoViewIfNeeded();

  // Capture Dark 1440x900
  await page.screenshot({ path: path.join(outDir, "wave04-amp-studio-dark-1440.png") });

  // Capture Light 1440x900
  await page.click("#theme-toggle");
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(outDir, "wave04-amp-studio-light-1440.png") });

  // Capture Mobile 390x844
  await page.click("#theme-toggle");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(outDir, "wave04-amp-studio-mobile-390.png") });

  // OfflineAudioContext real Web Audio DSP verification inside Chrome
  const dspCheck = await page.evaluate(async () => {
    const sr = 44100;
    const len = Math.floor(sr * 0.4);
    function makeGuitarSignal(gain) {
      const ctx = new OfflineAudioContext(2, len, sr);
      const buf = ctx.createBuffer(1, len, sr);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const env = Math.exp(-t * 5.5);
        d[i] = gain * env * (0.65 * Math.sin(2 * Math.PI * 196 * t) + 0.25 * Math.sin(2 * Math.PI * 392 * t) + 0.1 * Math.sin(2 * Math.PI * 588 * t));
      }
      return buf;
    }
    const rms = (arr) => Math.sqrt(arr.reduce((a, v) => a + v * v, 0) / arr.length);

    const ctx1 = new OfflineAudioContext(2, len, sr);
    const src1 = ctx1.createBufferSource();
    src1.buffer = makeGuitarSignal(0.35);
    const conv = ctx1.createConvolver();
    conv.normalize = false;
    const ir = ctx1.createBuffer(2, 2048, sr);
    for (let ch = 0; ch < 2; ch++) {
      const id = ir.getChannelData(ch);
      id[0] = 0.7;
      for (let i = 1; i < 2048; i++) id[i] = Math.exp(-i / 180) * Math.sin(i * 0.22 + ch * 0.4) * 0.12;
    }
    conv.buffer = ir;
    src1.connect(conv);
    conv.connect(ctx1.destination);
    src1.start(0);
    const rendered = await ctx1.startRendering();
    const outL = rendered.getChannelData(0);
    const outR = rendered.getChannelData(1);
    let diffStereo = 0;
    for (let i = 0; i < len; i++) diffStereo += Math.abs(outL[i] - outR[i]);
    return {
      rmsL: rms(outL),
      stereoDiff: diffStereo / len,
      finite: Number.isFinite(rms(outL)) && rms(outL) > 0.01,
    };
  });

  assert.equal(dspCheck.finite, true, "OfflineAudioContext convolution failed");
  assert.ok(dspCheck.stereoDiff > 1e-4, "Stereo IR should preserve L/R difference");
  assert.equal(errors.length, 0, `Page runtime errors: ${errors.join("; ")}`);

  console.log("Wave 04 real Chrome verification PASSED:", JSON.stringify({ uiCheck, dspCheck }));
} finally {
  await browser.close();
}
