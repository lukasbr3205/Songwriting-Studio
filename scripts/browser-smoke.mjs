// Optional local integration test. Requires installed Chrome.
// npm install --no-save --package-lock=false playwright-core
// npm run build && npm run preview
// In a second terminal: node scripts/browser-smoke.mjs [loopback URL]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
const { chromium } = createRequire(import.meta.url)("playwright-core");

const url = new URL(process.argv[2] ?? "http://127.0.0.1:4173");
assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(url.hostname), "Use a local preview.");
const browser = await chromium.launch({ channel: "chrome", args: ["--disable-audio-output"] });
try {
  const errors = [];
  const context = await browser.newContext({ viewport: { width: 1440, height: 960 } });
  const open = async () => {
    const p = await context.newPage();
    p.setDefaultTimeout(7000);
    p.on("pageerror", error => errors.push(error.message));
    p.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
    await p.goto(url.href);
    await p.locator(".timeline").waitFor();
    return p;
  };
  let page = await open();
  const click = selector => page.locator(selector).click();
  const action = name => click('[data-act="' + name + '"]');
  const view = name => click('[data-view="' + name + '"]');
  const download = async selector => {
    await click(".menu summary");
    const [file] = await Promise.all([page.waitForEvent("download"), click(selector)]);
    const data = await readFile(await file.path());
    await file.delete();
    return data;
  };

  // Keyboard navigation from the skip link and actual Web Audio signal.
  await page.keyboard.press("Tab");
  assert.equal(await page.locator(".skip:focus").count(), 1);
  await page.keyboard.press("Enter");
  assert.equal(await page.locator("main:focus").count(), 1);
  await click('[data-name="Mixer"]');
  await click("#play");
  await page.waitForFunction(() => [...document.querySelectorAll(".track-meter")].some(m => m.value > 0.001));
  await page.waitForFunction(() => document.querySelector("#position").textContent !== "001 : 01");
  await action("stop");
  assert.equal(await page.textContent("#position"), "001 : 01");

  // Build a project without relying on starter data.
  await action("new");
  assert.equal(await page.locator(".clip").count(), 0);
  await page.fill("#project-name", "Regression sketch");
  await page.keyboard.press("Tab");
  await page.fill("#chord-draft", "Dm7:2 G7:2 Cmaj7/E:4");
  await action("apply-chords");
  await page.fill("#section", "Verse");
  await page.keyboard.press("Tab");
  // Seek exactly to the second bar, split the region and undo the operation.
  const labels = page.locator(".bar-label");
  const bar = await labels.nth(1).boundingBox();
  await page.mouse.click(bar.x + 1, bar.y + 8);
  await action("split");
  assert.equal(await page.locator(".clip").count(), 2);
  await action("undo");
  assert.equal(await page.locator(".clip").count(), 1);
  await page.locator(".clip").first().click();
  await action("stop");
  await action("ranges");
  await page.fill("#loop-in", "1");
  await page.fill("#loop-out", "3");
  await action("set-loop");
  assert.equal(await page.locator(".loop-band").count(), 1);
  assert.equal(await page.getAttribute('[data-act="loop"]', "aria-pressed"), "true");
  await action("loop");
  await action("stop");
  await click('[data-name="Backing"]');
  await click('[data-act="backing"][data-style="1"]');
  assert.equal(await page.locator(".clip").count(), 2);
  await page.locator('[data-act="select-track"]').nth(1).click();
  await click('.arrangement [data-act="add-clip"]');
  const cell = '[data-cell][data-pitch="60"][data-tick="0"]';
  await page.locator(cell).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Alt+ArrowRight");
  await page.keyboard.press("Alt+Shift+ArrowRight");
  // Piano roll may handle its own keyboard commands. Use the explicit history controls.
  await action("undo");
  await action("redo");

  const data = JSON.parse(await download('[data-act="export"]'));
  const harmony = data.tracks[0].clips[0];
  assert.equal(harmony.section, "Verse");
  assert.deepEqual(harmony.chords.map(c => [c.symbol,c.durationTicks]), [["Dm7",960],["G7",960],["Cmaj7/E",1920]]);
  assert.deepEqual(data.tracks[1].clips[0].notes.map(n => [n.pitch,n.tick,n.durationTicks]), [[60,120,240]]);
  assert.equal(data.tracks.at(-1).instrument, "bass");
  const midi = await download('[data-act="midi"]');
  assert.equal(midi.toString("ascii",0,4), "MThd");
  assert.equal(midi.readUInt16BE(10), 4);
  const wav = await download("#wav-export");
  assert.equal(wav.toString("ascii",0,4), "RIFF");
  assert.equal(wav.readUInt32LE(24), 44100);
  assert.ok(wav.subarray(44).some(byte => byte !== 0), "Mix should contain a signal");

  await view("journal");
  await page.fill("#sb-text", "A first idea");
  await click('[data-book="checkpoint"]');
  await page.fill("#sb-text", "A second idea");
  await view("lessons");
  await page.locator('[data-act="lesson-open"]').first().click();
  await click('[data-lesson-step="0"]');
  await page.fill("#lesson-notes", "Kept the beat, changed the bass.");
  const workbook = await page.locator("a[href*='notes.html']").getAttribute("href");
  const reader = await context.newPage();
  await reader.goto(new URL(workbook, page.url()).href);
  assert.equal(await reader.locator("article").count(), 10);
  await reader.close();
  await page.keyboard.press("Control+s");
  await page.waitForFunction(() => /Saved locally/.test(document.querySelector("#status").textContent));
  await page.close();

  // A new tab, same isolated browser context, exercises IndexedDB and localStorage restore.
  page = await open();
  await page.waitForFunction(() => document.querySelector("#project-name").value === "Regression sketch");
  assert.equal(await page.locator(".clip").count(), 3);
  assert.equal(await page.inputValue("#section"), "Verse");
  await view("lessons");
  await page.locator('[data-act="lesson-open"]').first().click();
  assert.ok(await page.isChecked('[data-lesson-step="0"]'));
  assert.equal(await page.inputValue("#lesson-notes"), "Kept the beat, changed the bass.");
  await view("journal");
  assert.equal(await page.inputValue("#sb-text"), "A second idea");
  await click(".sb-versions > summary");
  await click(".sb-versions details > summary");
  await click('[data-book="restore"]');
  assert.equal(await page.inputValue("#sb-text"), "A first idea");
  await page.setViewportSize({width:390,height:844});
  for (const name of ["studio","journal","lessons"]) {
    await view(name);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + " overflows");
  }
  assert.deepEqual(errors, []);
  console.log("Chrome smoke passed · Web Audio, editing, MIDI, WAV, lessons, songbook, storage and mobile layout");
} finally {
  await browser.close();
}
