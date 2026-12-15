// Optional Chrome regression. All audio is synthesized in this isolated context.
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright-core");
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const url = "http://127.0.0.1:4173";
function tone(hz) {
  const rate = 44100,
    n = 2 * rate;
  const b = Buffer.alloc(44 + n * 2);
  b.write("RIFF");
  b.writeUInt32LE(b.length - 8, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24);
  b.writeUInt32LE(2 * rate, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++)
    b.writeInt16LE(
      Math.round(7000 * Math.sin((i * 2 * Math.PI * hz) / rate)),
      44 + i * 2,
    );
  return { name: hz + "-test.wav", mimeType: "audio/wav", buffer: b };
}
function detect(data, sec) {
  const rate = data.readUInt32LE(24),
    stride = data.readUInt16LE(32);
  const i = Math.round(sec * rate);
  let p = 0,
    c = 0;
  for (let j = i; j < i + rate / 5; j++) {
    const value = data.readInt16LE(44 + stride * j);
    if (p <= 0 && value > 0) c++;
    p = value;
  }
  return c * 5;
}
const b = await chromium.launch({
  channel: "chrome",
  args: ["--disable-audio-output"],
});
let page;
const errors = [];
try {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 960 } });
  async function open() {
    page = await ctx.newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.setDefaultTimeout(5000);
    await page.goto(url);
    await page.locator(".timeline").waitFor();
  }
  const act = (name) => page.click('[data-act="' + name + '"]');
  const lanes = () => page.locator(".take-lane");
  const editor = (i) => lanes().nth(i);
  const take = (i, name) =>
    editor(i)
      .locator('[data-act="take-' + name + '"]')
      .click();
  async function exportFile(selector) {
    await page.click(".menu summary");
    const [f] = await Promise.all([
      page.waitForEvent("download"),
      page.click(selector),
    ]);
    const data = await readFile(await f.path());
    await f.delete();
    return data;
  }
  async function audioTracks() {
    return JSON.parse(await exportFile("[data-act=export]")).tracks.filter(
      (t) => t.kind === "audio",
    );
  }
  async function file(hz, i) {
    const [fc] = await Promise.all([
      page.waitForEvent("filechooser"),
      page.click(".arrangement [data-act=import-sound]"),
    ]);
    await fc.setFiles(tone(hz));
    await page.locator(".waveform").nth(i).waitFor({ state: "attached" });
  }
  await open();
  await act("new");
  await page.fill("#project-name", "Comping regression");
  await page.keyboard.press("Tab");
  await page.fill("#bpm", "120");
  await page.keyboard.press("Tab");
  await file(220, 0);
  await file(440, 1);
  const original = await audioTracks();
  console.log(
    "source",
    original.map((t) => [t.name, t.clips[0].lengthTicks]),
  );
  assert.ok(original.every((t) => t.clips[0].lengthTicks === 1920));
  await page.click("[data-name=Takes]");
  assert.equal(await lanes().count(), 2);
  await take(1, "star");
  assert.equal(
    await editor(1)
      .locator("[data-act=take-star]")
      .getAttribute("aria-pressed"),
    "true",
  );
  await take(0, "promote");
  await editor(1).locator("[data-in]").fill("1");
  await editor(1).locator("[data-out]").fill("3");
  await take(1, "select");
  await page.waitForFunction(() =>
    document.querySelector("#status").textContent.includes("Auditioning"),
  );
  await page.waitForFunction(
    () => document.querySelector("#master-meter").value > 0.001,
  );
  await act("stop");
  await take(1, "add");
  assert.equal(await page.locator("[data-act=take-drop]").count(), 3);
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  assert.ok(
    await page.evaluate(() =>
      [...document.querySelectorAll(".take-lane button")].every(
        (b) => b.getBoundingClientRect().right <= innerWidth,
      ),
    ),
  );
  await page.setViewportSize({ width: 1440, height: 960 });
  await act("take-create");
  const tracks = await audioTracks();
  assert.equal(tracks.length, 3);
  assert.deepEqual(
    tracks.slice(0, 2),
    original.map((t) => ({ ...t, mute: true })),
  );
  const clips = tracks[2].clips;
  assert.deepEqual(
    clips.map((c) => [c.startTick, c.lengthTicks, c.offsetSeconds]),
    [
      [0, 480, 0],
      [480, 960, 0.5],
      [1440, 480, 1.5],
    ],
  );
  assert.deepEqual(
    clips.map((c) => c.audioId),
    [0, 1, 0].map((i) => original[i].clips[0].audioId),
  );
  await act("undo");
  assert.deepEqual(await audioTracks(), original);
  await act("redo");
  assert.deepEqual(await audioTracks(), tracks);
  await act("save");
  await page.waitForFunction(() =>
    document.querySelector("#status").textContent.includes("Saved locally"),
  );
  await page.close();
  await open();
  await page.waitForFunction(
    () =>
      document.querySelector("#project-name").value === "Comping regression",
  );
  await page.locator(".waveform").nth(4).waitFor({ state: "attached" });
  assert.deepEqual(await audioTracks(), tracks);
  await page.click("[data-name=Takes]");
  assert.equal(
    await editor(1)
      .locator("[data-act=take-star]")
      .getAttribute("aria-pressed"),
    "true",
  );
  const wav = await exportFile("#wav-export");
  const freqs = [0.15, 0.8, 1.65].map((s) => detect(wav, s));
  console.log("reopened mix frequencies", freqs);
  for (let i = 0; i < 3; i++)
    assert.ok(Math.abs(freqs[i] - [220, 440, 220][i]) <= 5);
  assert.deepEqual(errors, []);
  console.log(
    "PASS · audition, phrase comp, undo/redo, source preservation, mobile layout, IndexedDB, WAV.",
  );
} catch (e) {
  console.error(
    errors,
    await page
      ?.locator("#status")
      .textContent()
      .catch(() => ""),
  );
  throw e;
} finally {
  await b.close();
}
