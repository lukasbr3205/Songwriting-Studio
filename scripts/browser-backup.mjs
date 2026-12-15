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

const browser = await chromium.launch({
  channel: "chrome",
  args: ["--disable-audio-output"],
});
const errors = [];

async function open(ctx) {
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto(url);
  await page.locator(".timeline").waitFor();
  return page;
}

async function download(page, selector) {
  await page.click(".menu summary");
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.click(selector),
  ]);
  if (selector === "[data-act=backup]") {
    assert.match(file.suggestedFilename(), /\.pocket$/i);
  }
  const bytes = await readFile(await file.path());
  await file.delete();
  return bytes;
}

async function readProject(page) {
  return JSON.parse(await download(page, "[data-act=export]"));
}

function restore(page, buffer) {
  return page.setInputFiles("#restore-file", {
    name: "test.pocket",
    mimeType: "application/octet-stream",
    buffer,
  });
}

async function checkTake(page) {
  await page.locator(".waveform").first().waitFor({ state: "attached" });
  await page.click("[data-name=Takes]");
  assert.equal(await page.getAttribute("[data-act=take-star]", "aria-pressed"), "true");
}

async function checkBook(page) {
  await page.click("[data-view=journal]");
  assert.equal(await page.inputValue("#sb-text"), "A later draft ♫");
  await page.click(".sb-versions > summary");
  await page.locator(".sb-versions details > summary").first().click();
  assert.equal(await page.locator(".sb-versions details pre").first().innerText(), "A first idea");
  await page.click("[data-view=studio]");
}

async function checkMix(page) {
  const wav = await download(page, "#wav-export");
  assert.equal(wav.toString("ascii", 0, 4), "RIFF");
  assert.ok(Math.abs(detect(wav, 0.25) - 330) <= 5, "Restored tone missing from mix");
}

try {
  const source = await browser.newContext();
  const editor = await open(source);
  await editor.click("[data-act=new]");
  await editor.fill("#project-name", "Backup test");
  await editor.keyboard.press("Tab");
  const [chooser] = await Promise.all([
    editor.waitForEvent("filechooser"),
    editor.click(".arrangement [data-act=import-sound]"),
  ]);
  await chooser.setFiles(tone(330));
  await editor.locator(".waveform").first().waitFor({ state: "attached" });
  await editor.click("[data-name=Takes]");
  await editor.click("[data-act=take-star]");
  await editor.click("[data-act=save]");
  await editor.locator("#status").filter({ hasText: "Saved locally" }).waitFor();
  await editor.click("[data-view=journal]");
  await editor.fill("#sb-text", "A first idea");
  await editor.click("[data-book=checkpoint]");
  await editor.fill("#sb-text", "A later draft ♫");
  await editor.click("[data-view=studio]");
  const original = await readProject(editor);
  const backup = await download(editor, "[data-act=backup]");
  await source.close();

  // No original IndexedDB or localStorage data is accessible to this profile.
  const destination = await browser.newContext();
  const imported = await open(destination);
  await restore(imported, backup);
  await checkTake(imported);
  const restored = await readProject(imported);
  assert.equal(restored.name, "Backup test (restored)");
  assert.notEqual(restored.id, original.id);
  const recordingId = (p) => p.tracks.find((t) => t.kind === "audio").clips[0].audioId;
  assert.notEqual(recordingId(restored), recordingId(original));
  await checkBook(imported);
  await imported.close();

  // Reopen through the saved-project picker instead of relying on autosave.
  const page = await open(destination);
  await page.click("[data-act=open]");
  const row = page.locator("#project-list [data-act=open-project]");
  await row.first().waitFor();
  assert.equal(await row.count(), 1);
  assert.equal(await row.getAttribute("data-id"), restored.id);
  await row.click();
  await checkTake(page);
  await checkBook(page);
  await checkMix(page);

  const damaged = Buffer.from(backup);
  damaged[damaged.length - 1] ^= 1;
  await restore(page, damaged);
  await page.locator("#status").filter({ hasText: /damaged recording/i }).waitFor();
  assert.deepEqual(await readProject(page), restored);
  await checkMix(page);
  await page.click("[data-act=open]");
  await row.first().waitFor();
  assert.equal(await row.count(), 1, "Failed restore created another project");
  assert.deepEqual(errors, []);
  console.log("PASS · portable audio backup, fresh IDs, songbook history, stars, reopen, WAV and corruption recovery.");
} finally {
  await browser.close();
}
