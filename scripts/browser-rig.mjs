import { readFile } from "node:fs/promises";
import { useOfflineBuild } from "./offline-fixture.mjs";
// Only use the synthetic Chrome input with a local preview.
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright-core");
import assert from "node:assert/strict";
const b = await chromium.launch({
  ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" }),
  args: [
    "--disable-audio-output",
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
  ],
});
try {
  const ctx = await b.newContext({ viewport: { width: 1366, height: 860 } }),
    p = await ctx.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  p.setDefaultTimeout(6000);
  await ctx.addInitScript(() => {
    const get = navigator.mediaDevices.getUserMedia.bind(
      navigator.mediaDevices,
    );
    const tracks = (window.testTracks = []);
    navigator.mediaDevices.getUserMedia = async (req) => {
      const stream = await get(req);
      tracks.push(...stream.getAudioTracks());
      if (window.testPending) await new Promise((r) => setTimeout(r, 450));
      return stream;
    };
  });
  await useOfflineBuild(ctx);
  // Chromium worklets bypass Playwright routing. In isolated runs, load
  // the same compiled capture module via a local blob instead.
  if (process.env.STUDIO_OFFLINE === "1") {
    const source = await readFile(new URL("../dist/assets/audio/capture.js", import.meta.url), "utf8");
    await ctx.addInitScript(code => {
      const load = Worklet.prototype.addModule;
      Worklet.prototype.addModule = async function(url, options) {
        if (new URL(url, location.href).pathname !== "/assets/audio/capture.js")
          return load.call(this, url, options);
        const local = URL.createObjectURL(new Blob([code], { type: "text/javascript" }));
        try { return await load.call(this, local, options); }
        finally { URL.revokeObjectURL(local); }
      };
    }, source);
  }
  await p.goto("http://127.0.0.1:4173");
  const wait = async (query) => p.waitForSelector(query, { state: "attached" });
  const live = async (n) =>
    p.waitForFunction(
      (n) =>
        window.testTracks.filter((x) => x.readyState === "live").length === n,
      n,
    );
  const state = async () =>
    p.evaluate(() => ({
      tracks: window.testTracks.map((t) => [t.label, t.readyState]),
      status: document.querySelector("#status")?.textContent,
      rig: document.querySelector("#record-state")?.textContent,
      overflow: [
        document.querySelector("#record-dialog")?.scrollWidth,
        document.querySelector("#record-dialog")?.clientWidth,
      ],
    }));
  try {
    await p.click("#record");
    await wait("#start-take:enabled");
    await live(1);
    console.log("connected", await state());
    await p.waitForFunction(
      () => document.querySelector("#input-level").value > 0,
    );
    assert.equal(
      await p.getAttribute('[data-rig-mon="off"]', "aria-pressed"),
      "true",
    );
    const mode = await p.getAttribute(
      "[data-rig-mode][aria-pressed=false]",
      "data-rig-mode",
    );
    await p.click("[data-rig-mode][aria-pressed=false]");
    await wait("#start-take:enabled");
    await live(1);
    console.log("changed mode", mode, await state());
    await p.click('[data-rig-mon="fx"]');
    await p.selectOption("#rig-preset", "rack:clean-twin-studio");
    await p.selectOption("#rig-count-in", "0");
    await p.click("#start-take");
    await wait("#end-take:enabled");
    await p.click("#retake-take");
    await p.click("#start-take");
    await wait("#end-take:enabled");
    await p.waitForTimeout(650);
    await p.click("#end-take");
    await wait(".waveform");
    await live(0);
    console.log("retake then kept", await state());
    await p.click("[data-act=save]");
    await p.waitForFunction(() =>
      document.querySelector("#status").textContent.includes("Saved locally"),
    );
    await p.reload();
    await wait(".waveform");
    await p.setViewportSize({ width: 390, height: 844 });
    await p.click("#record");
    await wait("#start-take:enabled");
    await live(1);
    console.log("mobile", await state());
    assert.equal(
      await p.getAttribute('[data-rig-mon="off"]', "aria-pressed"),
      "true",
    );
    await p.click("#rig-close-x");
    await live(0);
    await p.evaluate(() => (window.testPending = true));
    await p.click("#record");
    await live(1);
    await p.click("#rig-close-x");
    await p.waitForTimeout(600);
    await live(0);
    console.log("closed during delayed access", await state());
    assert.deepEqual(errors, []);
    console.log("PASS");
  } catch (e) {
    console.log("failure", await state(), errors);
    throw e;
  }
} finally {
  await b.close();
}
