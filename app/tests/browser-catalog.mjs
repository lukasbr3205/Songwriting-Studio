// npm run build, then node app/tests/browser-catalog.mjs with Chrome and playwright-core.
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright-core");
const assets = fileURLToPath(new URL("../../dist/assets/", import.meta.url));
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--disable-audio-output"],
});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", (route) => {
    const { pathname } = new URL(route.request().url());
    if (pathname === "/")
      return route.fulfill({
        contentType: "text/html",
        body: "<!doctype html>",
      });
    if (!/^\/(audio|studio|storage|theory)\/[\w/-]+\.js$/.test(pathname))
      return route.abort();
    return route.fulfill({
      path: assets + pathname.slice(1),
      contentType: "text/javascript",
    });
  });
  await page.goto("http://127.0.0.1/");
  const renders = await page.evaluate(async () => {
    const { INSTRUMENT_CATALOG } = await import("/audio/instrumentBank.js");
    const { WebAudioSink } = await import("/audio/webAudioSink.js");
    const reports = [];
    for (const instrument of INSTRUMENT_CATALOG) {
      const { id, category } = instrument;
      const rate = 44100;
      const context = new OfflineAudioContext(2, rate * 3, rate);
      const sink = new WebAudioSink(context);
      const note = {
        kind: "note",
        instrument: id,
        tick: 0,
        durationTicks: 480,
        pitch: instrument.isDrum ? 39 : category === "Bass" ? 40 : 60,
        velocity: 88,
        trackId: id,
        drum: !!instrument.isDrum,
        gainDb: 0,
        pan: 0,
      };
      const cancelled = sink.schedule(note, 0.04, 0.5);
      sink.cancel(cancelled);
      sink.schedule(note, 0.2, 0.6);
      const buffer = await context.startRendering();
      let peak = 0,
        sum = 0,
        before = 0;
      for (let ch = 0; ch < 2; ch++) {
        const data = buffer.getChannelData(ch);
        for (let i = 0; i < data.length; i++) {
          const sample = Math.abs(data[i]);
          if (i < rate * 0.19) before = Math.max(before, sample);
          if (i < rate * 0.8) sum += sample * sample;
          peak = Math.max(peak, sample);
        }
      }
      reports.push({
        id,
        before,
        peak,
        rms: Math.sqrt(sum / (2 * rate * 0.6)),
        pending: sink.voices.size,
      });
    }
    return reports;
  });
  const failures = renders.filter(
    (r) =>
      r.before !== 0 ||
      !(r.peak > 0.0001 && r.peak < 1) ||
      !(r.rms > 0.00001) ||
      r.pending !== 0,
  );
  assert.ok(renders.length >= 91);
  assert.equal(
    new Set(renders.map((r) => r.rms)).size,
    renders.length,
    "Two instruments rendered matching signal levels, check for fallback dispatch",
  );
  assert.deepEqual(errors, []);
  assert.deepEqual(failures, []);
  console.log(
    "PASS: offline Chrome rendered " +
      renders.length +
      " catalog voices, including cancellation and cleanup.",
  );
} finally {
  await browser.close();
}
