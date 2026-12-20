// Run after npm run build. Serve only local built modules inside an isolated Chrome context.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright-core");
const browser = await chromium.launch({channel: "chrome", args: ["--disable-audio-output"]});
try {
  const page = await browser.newPage();
  await page.route("**/*", route => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/") return route.fulfill({ contentType: "text/html", body: "<!doctype html>" });
    if (!/^\/assets\/[\w/-]+\.js$/.test(path)) return route.abort();
    return route.fulfill({ path: "dist" + path, contentType: "text/javascript" });
  });
  await page.goto("http://localhost/");
  const report = await page.evaluate(async () => {
    const { newProject, defaultProjectMixer } = await import("/assets/storage/project.js");
    const { renderMixdownDetailed, decodeWav } = await import("/assets/audio/wav.js");
    const p = newProject("test");
    p.tempoMap = [{tick: 0, bpm: 120}];
    p.mixer = defaultProjectMixer();
    const note = tick => ({tick, pitch: 60, velocity: 95, durationTicks: 960});
    const track = {
      id: "keys", gainDb: -6, pan: 0, mute: false, solo: false, instrument: "piano-felt", kind: "midi",
      clips: [{kind: "midi", startTick: 0, lengthTicks: 1440, notes: [note(0), note(480)]}],
    };
    p.tracks = [track];
    const render = async (opts = {}) => {
      const r = await renderMixdownDetailed(p, {tailSeconds: 0.5, bypassMasterNonlinear: true, ...opts});
      const samples = decodeWav(r.wav).channelData[0];
      return (a, b) => samples.slice(a * r.sampleRate, b * r.sampleRate).reduce((m, x) => Math.max(m, Math.abs(x)), 0);
    };
    const result = {};
    for (const id of ["piano-felt", "guitar-steel"]) {
      track.instrument = id;
      const peak = await render();
      result[id] = [peak(0.02, 0.2), peak(0.52, 0.7)];
    }
    track.instrument = "piano";
    const range = await render({rangeEndTick: 240});
    result.tail = range(0.6, 0.74);
    p.mixer.delay.solo = true;
    for (const preFader of [false, true]) {
      track.sends = [{target: "delay", level: 100, preFader}];
      const peak = await render();
      result[preFader ? "pre" : "post"] = [peak(0, 0.2), peak(0.27, 0.45)];
    }
    return result;
  });
  console.log(report);
  for (const id of ["piano-felt", "guitar-steel"]) assert.ok(report[id].every(peak => peak > 0.001));
  assert.equal(report.tail, 0);
  for (const id of ["pre", "post"]) {
    assert.equal(report[id][0], 0);
    assert.ok(report[id][1] > 0.001);
  }
} finally {
  await browser.close();
}
