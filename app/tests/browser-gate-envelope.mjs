// Run after npm run build. Only the locally built modules and synthetic test tones are used.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const browser = await chromium.launch({ channel: "chrome", args: ["--disable-audio-output"] });
try {
  const page = await browser.newPage();
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin !== "http://localhost") return route.abort();
    if (url.pathname === "/") return route.fulfill({ contentType: "text/html", body: "<!doctype html>" });
    if (!/^\/assets\/[\w/-]+\.js$/.test(url.pathname)) return route.abort();
    return route.fulfill({ path: "dist" + url.pathname, contentType: "text/javascript" });
  });
  await page.goto("http://localhost/");
  const { report, transition } = await page.evaluate(async () => {
    const { GATE_DEVICE_DEFINITION: gate } = await import("/assets/audio/plugin/index.js");
    const results = [];
    async function render(rate, frequency, thresholdDb, delta, levels, bypass = false, outputDb = 0) {
      const ctx = new OfflineAudioContext(levels.length, rate, rate);
      const proc = gate.createProcessor({ calibratedDSP: true, context: ctx, sampleRate: rate, bpm: 120, isOffline: true }, {
        instanceId: "offline-gate", typeId: gate.typeId, stateVersion: gate.version, bypass, params: { thresholdDb, outputDb },
      });
      const src = ctx.createBufferSource();
      const buf = ctx.createBuffer(levels.length, rate, rate);
      const omega = 2 * Math.PI * frequency / rate;
      const amp = 10 ** ((thresholdDb + delta) / 20);
      levels.forEach((level, ch) => {
        const data = buf.getChannelData(ch);
        for (let i = 0; i < rate; i++) data[i] = level * amp * Math.sin(omega * i);
      });
      src.buffer = buf;
      src.connect(proc.input);
      proc.output.connect(ctx.destination);
      src.start();
      const out = await ctx.startRendering();
      proc.dispose();
      // The final half second contains an integral number of cycles of each tone.
      levels.forEach((level, ch) => {
        const data = out.getChannelData(ch);
        let power = 0, harmonics = 0, maxErr = 0;
        for (let h = 1; h <= 10; h++) {
          let c = 0, s = 0;
          for (let i = rate / 2; i < rate; i++) {
            c += data[i] * Math.cos(omega * h * i);
            s += data[i] * Math.sin(omega * h * i);
          }
          if (h === 1) power = c * c + s * s;
          else harmonics += c * c + s * s;
        }
        const gain = 4 * Math.sqrt(power) / (rate * amp * Math.abs(level));
        for (let i = rate / 2; i < rate; i++) {
          maxErr = Math.max(maxErr, Math.abs(data[i] - gain * buf.getChannelData(ch)[i]));
        }
        results.push({ rate, frequency, thresholdDb, delta, levels: levels.join(","), ch, outputDb, bypass,
          gainDb: 20 * Math.log10(gain), thd: Math.sqrt(harmonics / power), error: maxErr / (amp * Math.abs(level) * gain) });
      });
    }
    for (const delta of [3, -12, -3]) {
      for (const frequency of [40, 80, 440]) await render(48000, frequency, -45, delta, [1]);
      await render(44100, 440, -80, delta, [1, -1]);
      await render(48000, 80, -6, delta, [0.01, 1]);
    }
    await render(48000, 440, -45, -12, [1], true, 6);
    await render(48000, 440, -45, 12, [1], false, -6);
    // A quiet DC probe on the right records the actual linked control gain
    // through a tone burst on the left, even during the silent release.
    const rate = 48000;
    const ctx = new OfflineAudioContext(2, rate, rate);
    const proc = gate.createProcessor({ calibratedDSP: true, context: ctx, sampleRate: rate, bpm: 120, isOffline: true }, {
      instanceId: "burst", typeId: gate.typeId, stateVersion: gate.version,
      bypass: false, params: { thresholdDb: -30, outputDb: 0 },
    });
    const burst = ctx.createBufferSource();
    const buf = ctx.createBuffer(2, rate, rate);
    const left = buf.getChannelData(0);
    for (let i = rate / 10; i < rate / 2; i++) left[i] = 0.3 * Math.sin(2 * Math.PI * 220 * i / rate);
    buf.getChannelData(1).fill(0.001);
    burst.buffer = buf;
    burst.connect(proc.input);
    proc.output.connect(ctx.destination);
    burst.start();
    const gain = (await ctx.startRendering()).getChannelData(1).map(v => v * 1000);
    proc.dispose();
    let maxStep = 0;
    for (let i = 1; i < gain.length; i++) maxStep = Math.max(maxStep, Math.abs(gain[i] - gain[i - 1]));
    const transition = {
      maxStep, before: gain[rate / 10 - 1], open: gain[rate / 10 + 480],
      hold: gain[rate / 2 + 480], closed: gain[rate - 1],
    };
    return { report: results, transition };
  });
  for (const r of report) {
    const details = JSON.stringify(r);
    if (r.delta === -3) {
      assert.ok(r.gainDb > -10 && r.gainDb < -7, details);
      assert.ok(r.thd < 0.005 && r.error < 0.01, details);
    } else {
      const expected = r.bypass ? 0 : r.outputDb + (r.delta < 0 ? -60 : 0);
      assert.ok(Math.abs(r.gainDb - expected) < 0.01, details);
      assert.ok(r.thd < 1e-5 && r.error < 1e-5, details);
    }
  }
  console.log("Gate steady-state channels", report.length,
    "max THD (%) outside knee", Math.max(...report.filter(r => r.delta !== -3).map(r => 100 * r.thd)),
    "max THD (%) in knee", Math.max(...report.filter(r => r.delta === -3).map(r => 100 * r.thd)), transition);
  assert.ok(transition.maxStep < 0.02 && transition.before < 0.002);
  assert.ok(transition.open > 0.99 && transition.hold > 0.99 && transition.closed < 0.002);
} finally {
  await browser.close();
}
