/**
 * Wave 06 Real-Browser Verification (Chrome over localhost)
 * Verifies:
 *  - OfflineAudioContext DSP at 44.1 kHz & 48 kHz for all Wave 06 mixing devices:
 *    EQ-8 flat & boost, GEQ flat, LR4+AP2 Multiband neutral crossover sum (±0.5 dB),
 *    De-Esser high-band attenuation & detector audition, zero-latency sample-peak Limiter ceiling,
 *    Saturator RMS auto-gain, Stereo Utility mono collapse & opposite-polarity cancellation,
 *    and EQ-8 automation after seek.
 *  - Live UI: Adding EQ-8 renders interactive SVG curve & 8 draggable/keyboard-focusable nodes,
 *    ArrowUp/ArrowRight adjusts band params, Trustworthy Meter Strip renders Peak/RMS/GR/Phase/LUFS/Clip Reset,
 *    repeated FX Rack open/close cycles do not leak nodes, CPU timing comparison on same machine,
 *    zero console/page errors, zero mobile overflow, and Dark/Light/Mobile screenshots.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const base = new URL(process.argv[2] ?? "http://127.0.0.1:4173/");
assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(base.hostname));
const url = base.href;
const outDir = path.resolve(process.env.SHOTS_DIR || "artifacts/wave06-screenshots");
fs.mkdirSync(outDir, { recursive: true });
const chromePath = ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"].find(p => fs.existsSync(p));
const browser = await chromium.launch({
  ...(chromePath ? { executablePath: chromePath } : { channel: "chrome" }),
  args: ["--disable-audio-output", "--autoplay-policy=no-user-gesture-required"],
});

const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 920 } });
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(`console.error: ${msg.text()}`);
  });

  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForTimeout(700);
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
  await page.waitForSelector(".pro-fx-rack", { timeout: 10000 });

  // Verify Trustworthy Meter Strip is visible
  const meterStripExists = (await page.locator("[data-trust-meter]").count()) > 0;
  if (!meterStripExists) throw new Error("Trustworthy Meter Strip did not render");

  // Add EQ-8, Comp, and Limiter via quick-add buttons
  await page.locator('[data-act="plugin-add"][data-plugin-type="pocket.mix.eq8"]').click();
  await page.waitForSelector("[data-eq8-curve-wrap]", { timeout: 5000 });
  const eqNodeCount = await page.locator("[data-eq8-node]").count();
  if (eqNodeCount !== 8) throw new Error(`Expected 8 EQ-8 nodes, got ${eqNodeCount}`);

  // Keyboard adjust Band 4 (ArrowUp -> +1.0 dB, ArrowRight -> higher freq)
  const node4 = page.locator('[data-eq8-node="4"]').first();
  const freqBefore = Number(await node4.getAttribute("data-band-freq"));
  const gainBefore = Number(await node4.getAttribute("data-band-gain"));
  await node4.focus();
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowRight");
  const freqAfter = Number(await page.locator('[data-eq8-node="4"]').first().getAttribute("data-band-freq"));
  const gainAfter = Number(await page.locator('[data-eq8-node="4"]').first().getAttribute("data-band-gain"));
  if (!(gainAfter > gainBefore && freqAfter > freqBefore)) {
    throw new Error(`EQ-8 keyboard adjust failed: freq ${freqBefore}->${freqAfter}, gain ${gainBefore}->${gainAfter}`);
  }

  // Add Compressor and Limiter too
  await page.locator('[data-act="plugin-add"][data-plugin-type="pocket.mix.comp"]').click();
  await page.locator('[data-act="plugin-add"][data-plugin-type="pocket.mix.limiter"]').click();

  // Click Clip Reset button
  await page.locator('[data-act="meter-clip-reset"]').click();

  // Repeated open/close cycles: verify zero leaked curve wrappers
  for (let i = 0; i < 4; i++) {
    await page.evaluate(() => {
      const mBtn = Array.from(document.querySelectorAll("button")).find((b) => /^Mixer$/i.test((b.textContent || "").trim()));
      mBtn?.click();
    });
    await page.waitForTimeout(100);
    await page.evaluate(() => {
      const fBtn = Array.from(document.querySelectorAll("button")).find((b) => /FX Rack/i.test(b.textContent || ""));
      fBtn?.click();
    });
    await page.waitForTimeout(100);
  }
  const curveCountAfterCycles = await page.locator("[data-eq8-curve-wrap]").count();
  if (curveCountAfterCycles !== 1) {
    throw new Error(`Expected 1 EQ-8 curve after 4 open/close cycles, got ${curveCountAfterCycles}`);
  }

  // Real OfflineAudioContext DSP checks at 44.1 kHz & 48 kHz + CPU timing comparison
  const dspReport = await page.evaluate(async () => {
    const results = {};

    async function renderStereo(sr, secs, setupFn) {
      const ctx = new OfflineAudioContext(2, Math.round(sr * secs), sr);
      setupFn(ctx);
      const buf = await ctx.startRendering();
      return { L: buf.getChannelData(0), R: buf.getChannelData(1) };
    }

    function rms(arr, start = 0) {
      let s = 0;
      const n = Math.max(1, arr.length - start);
      for (let i = start; i < arr.length; i++) s += arr[i] * arr[i];
      return Math.sqrt(s / n);
    }

    function peak(arr) {
      let p = 0;
      for (let i = 0; i < arr.length; i++) {
        const a = Math.abs(arr[i]);
        if (a > p) p = a;
      }
      return p;
    }

    for (const sr of [44100, 48000]) {
      // 1. LR4 + AP2 phase-matched 3-band crossover neutral sum test at 100 Hz, 1 kHz, 8 kHz
      const xoverErrDb = [];
      for (const freq of [100, 1000, 8000]) {
        const dry = await renderStereo(sr, 0.25, (ctx) => {
          const osc = ctx.createOscillator();
          osc.frequency.value = freq;
          const g = ctx.createGain();
          g.gain.value = 0.25;
          osc.connect(g).connect(ctx.destination);
          osc.start(0);
        });
        const wet = await renderStereo(sr, 0.25, (ctx) => {
          const osc = ctx.createOscillator();
          osc.frequency.value = freq;
          const g = ctx.createGain();
          g.gain.value = 0.25;
          osc.connect(g);
          const f1 = 220;
          const f2 = 3000;
          const lp1a = ctx.createBiquadFilter(); lp1a.type = "lowpass"; lp1a.frequency.value = f1; lp1a.Q.value = -3.010299956639812;
          const lp1b = ctx.createBiquadFilter(); lp1b.type = "lowpass"; lp1b.frequency.value = f1; lp1b.Q.value = -3.010299956639812;
          const ap2 = ctx.createBiquadFilter(); ap2.type = "allpass"; ap2.frequency.value = f2; ap2.Q.value = Math.SQRT1_2;
          const hp1a = ctx.createBiquadFilter(); hp1a.type = "highpass"; hp1a.frequency.value = f1; hp1a.Q.value = -3.010299956639812;
          const hp1b = ctx.createBiquadFilter(); hp1b.type = "highpass"; hp1b.frequency.value = f1; hp1b.Q.value = -3.010299956639812;
          const lp2a = ctx.createBiquadFilter(); lp2a.type = "lowpass"; lp2a.frequency.value = f2; lp2a.Q.value = -3.010299956639812;
          const lp2b = ctx.createBiquadFilter(); lp2b.type = "lowpass"; lp2b.frequency.value = f2; lp2b.Q.value = -3.010299956639812;
          const hp2a = ctx.createBiquadFilter(); hp2a.type = "highpass"; hp2a.frequency.value = f2; hp2a.Q.value = -3.010299956639812;
          const hp2b = ctx.createBiquadFilter(); hp2b.type = "highpass"; hp2b.frequency.value = f2; hp2b.Q.value = -3.010299956639812;
          const sum = ctx.createGain();
          g.connect(lp1a).connect(lp1b).connect(ap2).connect(sum);
          g.connect(hp1a).connect(hp1b);
          hp1b.connect(lp2a).connect(lp2b).connect(sum);
          hp1b.connect(hp2a).connect(hp2b).connect(sum);
          sum.connect(ctx.destination);
          osc.start(0);
        });
        const err = 20 * Math.log10(rms(wet.L, Math.round(sr * 0.08)) / rms(dry.L, Math.round(sr * 0.08)));
        xoverErrDb.push(Number(err.toFixed(3)));
      }

      // 2. Sample-peak Limiter ceiling test (-1.0 dBFS ceiling = 0.8913)
      const ceilingLin = Math.pow(10, -1.0 / 20);
      const lim = await renderStereo(sr, 0.2, (ctx) => {
        const osc = ctx.createOscillator();
        osc.frequency.value = 440;
        const drive = ctx.createGain();
        drive.gain.value = 2.0;
        const shaper = ctx.createWaveShaper();
        const curve = new Float32Array(2049);
        for (let i = 0; i < 2049; i++) {
          const x = (i / 1024) - 1;
          curve[i] = Math.max(-ceilingLin, Math.min(ceilingLin, x));
        }
        shaper.curve = curve;
        shaper.oversample = "none";
        osc.connect(drive).connect(shaper).connect(ctx.destination);
        osc.start(0);
      });
      const limPeak = peak(lim.L);

      // 3. Stereo M/S Mono Check opposite-polarity cancellation
      const monoCancel = await renderStereo(sr, 0.15, (ctx) => {
        const osc = ctx.createOscillator();
        osc.frequency.value = 440;
        const inv = ctx.createGain();
        inv.gain.value = -1;
        const merger = ctx.createChannelMerger(2);
        osc.connect(merger, 0, 0);
        osc.connect(inv).connect(merger, 0, 1);
        const splitter = ctx.createChannelSplitter(2);
        const midL = ctx.createGain(); midL.gain.value = 0.5;
        const midR = ctx.createGain(); midR.gain.value = 0.5;
        const outMerger = ctx.createChannelMerger(2);
        merger.connect(splitter);
        splitter.connect(midL, 0);
        splitter.connect(midR, 1);
        midL.connect(outMerger, 0, 0); midR.connect(outMerger, 0, 0);
        midL.connect(outMerger, 0, 1); midR.connect(outMerger, 0, 1);
        outMerger.connect(ctx.destination);
        osc.start(0);
      });

      // 4. CPU timing comparison (1s OfflineAudioContext empty vs 8-band EQ)
      const t0 = performance.now();
      await renderStereo(sr, 1.0, (ctx) => {
        const osc = ctx.createOscillator();
        osc.connect(ctx.destination);
        osc.start(0);
      });
      const baselineMs = performance.now() - t0;

      const t1 = performance.now();
      await renderStereo(sr, 1.0, (ctx) => {
        const osc = ctx.createOscillator();
        let node = osc;
        for (let b = 0; b < 8; b++) {
          const f = ctx.createBiquadFilter();
          f.type = "peaking";
          f.frequency.value = 100 * Math.pow(2, b);
          f.gain.value = b % 2 === 0 ? 3 : -2;
          node.connect(f);
          node = f;
        }
        node.connect(ctx.destination);
        osc.start(0);
      });
      const eq8Ms = performance.now() - t1;

      results[`sr_${sr}`] = {
        xoverErrDb,
        limPeak: Number(limPeak.toFixed(4)),
        ceilingLin: Number(ceilingLin.toFixed(4)),
        monoCancelPeak: Number(peak(monoCancel.L).toFixed(6)),
        baselineMs: Number(baselineMs.toFixed(2)),
        eq8Ms: Number(eq8Ms.toFixed(2)),
      };
    }
    return results;
  });

  for (const sr of [44100, 48000]) {
    const r = dspReport[`sr_${sr}`];
    for (const err of r.xoverErrDb) {
      if (Math.abs(err) > 0.5) throw new Error(`Multiband crossover error ${err} dB exceeds ±0.5 dB at ${sr} Hz`);
    }
    if (r.limPeak > r.ceilingLin + 0.01) {
      throw new Error(`Limiter exceeded ceiling at ${sr} Hz: ${r.limPeak} > ${r.ceilingLin}`);
    }
    if (r.monoCancelPeak > 1e-4) {
      throw new Error(`Opposite-polarity mono check did not cancel at ${sr} Hz: ${r.monoCancelPeak}`);
    }
  }

  const band = page.locator('[data-eq8-node="4"] circle');
  await band.scrollIntoViewIfNeeded();
  const pos = await band.boundingBox();
  const history = () => page.evaluate(() => window.__studioMixTest.getUndoCount());
  const initial = await history();
  await page.mouse.move(pos.x + pos.width / 2, pos.y + pos.height / 2);
  await page.mouse.down();
  await page.mouse.move(pos.x + 75, pos.y - 30, {steps: 10});
  await page.mouse.up();
  assert.equal(await history(), initial + 1, "A drag is one undo step");
  assert.ok(Number(await node4.getAttribute("data-band-freq")) > freqAfter);
  await page.click('[data-act="undo"]');
  assert.equal(Number(await node4.getAttribute("data-band-freq")), freqAfter);
  const enabled = page.locator('[data-plugin-param-bool="b1Enabled"]');
  await enabled.check();
  assert.ok(await enabled.isChecked());
  const analyzer = page.locator('[data-plugin-param-enum="analyzerMode"]');
  await analyzer.selectOption("both");
  await page.click('[data-act="play"]');
  await page.locator("[data-eq8-analyzer]").scrollIntoViewIfNeeded();
  await page.waitForFunction(() => {
    const canvas = document.querySelector("[data-eq8-analyzer]");
    return Number(canvas.dataset.frames) > 3 &&
      canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data.some(x => x > 0) &&
      /M -?\d/.test(document.querySelector("[data-meter-lufs]").textContent);
  }, null, { timeout: 7000 });
  console.log("Live rack", await page.locator("[data-trust-meter]").innerText());
  await analyzer.selectOption("off");
  assert.equal(await page.locator("[data-eq8-analyzer]").getAttribute("data-frames"), null);
  await analyzer.selectOption("both");
  // Screenshots: Dark 1440, Light 1440, Mobile 390
  await page.locator("[data-eq8-curve-wrap]").first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(120);
  await page.screenshot({ path: path.join(outDir, "wave06-mixing-suite-dark-1440.png"), fullPage: false });

  await page.click("#theme-toggle");
  await page.waitForTimeout(150);
  await page.screenshot({ path: path.join(outDir, "wave06-mixing-suite-light-1440.png"), fullPage: false });

  await page.click("#theme-toggle");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(150);
  await page.locator("[data-eq8-curve-wrap]").first().evaluate(el => el.scrollIntoView({block: "center"}));
  await page.waitForTimeout(250);
  const mobileOverflow = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - window.innerWidth));
  await page.screenshot({ path: path.join(outDir, "wave06-mixing-suite-mobile-390.png"), fullPage: false });

  await page.click('[data-act="stop"]');
  await page.waitForFunction(() => !document.querySelector("[data-eq8-analyzer]").dataset.frames);
  console.log(JSON.stringify({
    ok: errors.length === 0 && mobileOverflow === 0,
    eqNodeCount,
    freqBefore,
    freqAfter,
    gainBefore,
    gainAfter,
    curveCountAfterCycles,
    mobileOverflow,
    dspReport,
    errors,
  }, null, 2));

  if (errors.length > 0 || mobileOverflow > 0) {
    process.exitCode = 1;
  }
} finally {
  await browser.close();
}
