import { headerAction } from "./header-actions.mjs";
// Local integration checks. Requires Chrome and playwright-core. Never opens a physical microphone.
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { crc32 } from "node:zlib";
import assert from "node:assert/strict";
const { chromium } = createRequire(import.meta.url)("playwright-core");
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--disable-audio-output", "--use-fake-device-for-media-stream"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1360, height: 900 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.setDefaultTimeout(10000);
  await page.addInitScript(() => {
    window.sources = [];
    navigator.mediaDevices.getUserMedia = async () => {
      const ctx = new AudioContext(),
        osc = ctx.createOscillator(),
        dest = ctx.createMediaStreamDestination();
      osc.frequency.value = 220;
      osc.connect(dest);
      osc.start();
      await ctx.resume();
      window.sources.push(dest.stream.getAudioTracks()[0]);
      await new Promise((resolve) => setTimeout(resolve, 125));
      return dest.stream;
    };
  });
  await page.goto("http://127.0.0.1:4173/");
  const click = (selector) => page.click(selector);
  const fits = (selector) =>
    page
      .locator(selector)
      .evaluate(
        (el) =>
          el.scrollWidth <= el.clientWidth + 1 &&
          el.getBoundingClientRect().left >= 0 &&
          el.getBoundingClientRect().right <= innerWidth + 1,
      );
  await headerAction(page, "[data-view=ear]");
  await click("#pitch-coach > summary");
  await click("#pitch-hear");
  await page.waitForSelector("#pitch-listen:enabled");
  await click("#pitch-listen");
  await page.waitForSelector("#pitch-coach[data-match]");
  assert.match(await page.textContent("#pitch-status"), /Matched A3/);
  assert.equal(
    await page.evaluate(() => window.sources[0].readyState),
    "ended",
  );
  await click("#pitch-next");
  assert.notEqual(await page.inputValue("#pitch-target"), "57");
  await page.selectOption("#pitch-target", "69");
  await click("#pitch-listen");
  await page.waitForFunction(() =>
    document.querySelector("#pitch-cents").textContent.includes("-1200"),
  );
  await page.setViewportSize({ width: 320, height: 780 });
  assert.ok(await fits("#pitch-coach"));
  await headerAction(page, "[data-view=studio]");
  assert.equal(
    await page.evaluate(() => window.sources[1].readyState),
    "ended",
  );
  await headerAction(page, "[data-view=ear]");
  await click("#pitch-listen");
  await page.waitForFunction(() => window.sources.length === 3);
  await headerAction(page, "[data-view=studio]");
  await page.waitForFunction(() => window.sources[2].readyState === "ended");
  await headerAction(page, ".menu summary");
  assert.ok(await fits(".transfer-menu"));
  await click("[data-act=stems]");
  assert.ok(await fits(".stem-dialog"));
  assert.equal(await page.locator(".stem-list input:checked").count(), 4);
  await click(".stem-picks button[value=none]");
  assert.ok(await page.isDisabled(".stem-dialog button[type=submit]"));
  await page.locator(".stem-list input").first().check();
  await page.locator(".stem-list input").last().check();
  await page.uncheck("#stem-fx");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    click(".stem-dialog button[type=submit]"),
  ]);
  const zip = await readFile(await download.path());
  const end = zip.length - 22;
  assert.equal(zip.readUInt32LE(end), 0x06054b50);
  assert.equal(zip.readUInt16LE(end + 10), 2);
  let entry = zip.readUInt32LE(end + 16);
  const names = [],
    sizes = [];
  for (let i = 0; i < 2; i++) {
    assert.equal(zip.readUInt32LE(entry), 0x02014b50);
    const pos = zip.readUInt32LE(entry + 42),
      len = zip.readUInt16LE(entry + 28);
    assert.equal(zip.readUInt32LE(pos), 0x04034b50);
    const start = pos + 30 + len;
    names.push(zip.toString("utf8", pos + 30, start));
    const wav = zip.subarray(start, start + zip.readUInt32LE(entry + 20));
    assert.equal(crc32(wav), zip.readUInt32LE(entry + 16));
    assert.equal(wav.toString("ascii", 0, 4), "RIFF");
    assert.equal(wav.readUInt32LE(24), 44100);
    assert.equal(wav.readUInt16LE(22), 2);
    assert.ok(wav.subarray(44).some((n) => n !== 0));
    sizes.push(wav.length);
    entry += 46 + len;
  }
  assert.equal(entry, end);
  assert.deepEqual(names, ["01 Warm pad.wav", "04 Drums.wav"]);
  assert.equal(sizes[0], sizes[1]);
  assert.deepEqual(errors, []);
  console.log(
    "PASS · 220 Hz matching, octave rejection, mic release, mobile, stem ZIP, equal-length PCM and CRC checks.",
  );
} finally {
  await browser.close();
}
