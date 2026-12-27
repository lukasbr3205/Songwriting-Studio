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
const browser = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" }), args: ["--disable-audio-output"] });
try {
  const errors = [];
  const context = await browser.newContext({ viewport: { width: 1440, height: 960 } });
  const open = async () => {
    const p = await context.newPage();
    p.setDefaultTimeout(7000);
    p.on("pageerror", error => errors.push(error.message));
    p.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
    await p.goto(new URL("index.html", url).href);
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

  // The sound picker, FX rack and their previews share track state and the audio clock.
  await click('[data-name="Editor"]');
  const ids = await page.locator("#instrument option").evaluateAll(options => options.map(o => o.value));
  assert.ok(ids.length >= 90);
  assert.equal(new Set(ids).size, ids.length);
  await page.selectOption("#instrument", "piano-felt");
  const signal = () => page.waitForFunction(() => document.querySelector("#master-meter").value > 0.001);
  await action("instrument-preview");
  await signal();
  await action("stop");
  await action("undo");
  await click('[data-name="FX Rack"]');
  await page.selectOption("[data-fx-preset-select]", "clean-twin-studio");
  assert.equal(await page.inputValue('[data-fx-key="delayTime"]'), "0.32");
  assert.equal(await page.textContent('[data-fx-output="delayTime"]'), "320 ms");
  assert.equal(await page.inputValue('[data-fx-key="compression"]'), "25");
  await action("instrument-preview");
  await signal();
  await action("stop");
  await page.selectOption("[data-fx-preset-select]", "flat");
  assert.equal(await page.inputValue('[data-fx-key="compression"]'), "0");

  // Inversions, keyboard removal, manual string order and clip-wide application.
  await click('[data-name="Guitar"]');
  const sounding = () => page.textContent('.gtr-chip[aria-pressed="true"]');
  assert.equal(await sounding(), "Dmaj7");
  await click('[data-fb-key="s0-f2"]');
  assert.equal(await sounding(), "Dmaj7/F#");
  await page.keyboard.press("Space");
  assert.equal(await sounding(), "Dmaj7");
  await click('[data-fb-key="s0-f2"]');
  await page.selectOption("#gtr-pattern-preset", "custom");
  await click('[data-gtr-act="clear"]');
  for (const n of [6, 3, 2, 1]) await click('[data-token="' + n + '"]');
  assert.equal(await page.inputValue("#gtr-pattern-input"), "6 3 2 1");
  await page.selectOption("#gtr-sound", "guitar-nylon");
  await action("gtr-apply-clip");
  assert.match(await page.inputValue("#chord-draft"), /^Dmaj7\/F# /);
  await page.selectOption("#guitar-symbol", "1");
  assert.equal(await page.inputValue("#gtr-sound"), "guitar-nylon");
  assert.equal(await page.inputValue("#gtr-pattern-input"), "6 3 2 1");
  await action("undo");
  page.once("dialog", dialog => dialog.accept());
  // Build a project without relying on starter data.
  await action("new");
  assert.equal(await page.locator(".clip").count(), 0);
  await click('[data-name="Guitar"]');
  for (const key of ["s2-f0", "s3-f2", "s4-f2", "s5-f2"]) await click('[data-fb-key="' + key + '"]');
  assert.equal(await sounding(), "Dmaj7");
  await action("gtr-apply-chord");
  assert.equal(await page.inputValue("#chord-draft"), "Dmaj7");
  await action("undo");
  await click('[data-name="Editor"]');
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

  // Exercise the interactive Guitar Workbench (fretboard edit, recognition, picking preset, persistence).
  await page.locator('[data-act="select-track"]').nth(0).click();
  await page.locator(".clip").first().click();
  await click('[data-name="Guitar"]');
  await page.locator("#gtr-board").waitFor();
  await click('[data-fb-key="s5-f3"]');
  await page.selectOption("#gtr-pattern-preset", "Travis picking");
  await page.fill("#gtr-pattern-input", "B+7");
  assert.equal(await page.isDisabled('[data-act="gtr-apply-chord"]'), true);
  await page.selectOption("#gtr-pattern-preset", "Travis picking");
  assert.equal(await page.isDisabled('[data-act="gtr-apply-chord"]'), false);
  await action("gtr-audition");
  await action("gtr-apply-chord");

  const data = JSON.parse(await download('[data-act="export"]'));
  const harmony = data.tracks[0].clips[0];
  assert.equal(harmony.section, "Verse");
  assert.deepEqual(harmony.chords.map(c => [c.symbol,c.durationTicks]), [["Dm7",960],["G7",960],["Cmaj7/E",1920]]);
  assert.deepEqual(data.tracks[1].clips[0].notes.map(n => [n.pitch,n.tick,n.durationTicks]), [[60,120,240]]);
  assert.equal(data.tracks[0].instrument, "guitar");
  assert.equal(harmony.chords[0].pattern, "B+2 3 A 1 B 2 A 3");
  assert.equal(harmony.chords[0].frets.length, 6);
  assert.equal(harmony.chords[0].frets[5], 3);
  assert.equal(data.tracks.at(-1).instrument, "bass");
  const midi = await download('[data-act="midi"]');
  assert.equal(midi.toString("ascii",0,4), "MThd");
  assert.equal(midi.readUInt16BE(10), 4);
  assert.ok(midi.includes(Buffer.from([0xc0, 25])), "MIDI should include GM program 25 for steel-string guitar");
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
  assert.equal(await reader.locator("article:not(.enrichment-sheet)").count(), 10);
  assert.equal(await reader.locator("article.enrichment-sheet").count(), 1);
  await reader.close();
  await page.keyboard.press("Control+s");
  await page.waitForFunction(() => /Saved locally/.test(document.querySelector("#status").textContent));
  await page.close();

  // A new tab, same isolated browser context, exercises IndexedDB and localStorage restore.
  page = await open();
  await page.waitForFunction(() => document.querySelector("#project-name").value === "Regression sketch");
  assert.equal(await page.locator(".clip").count(), 3);
  assert.equal(await page.inputValue("#section"), "Verse");
  await click('[data-name="Guitar"]');
  assert.equal(await page.inputValue("#gtr-pattern-input"), "B+2 3 A 1 B 2 A 3");
  assert.equal(await page.getAttribute('[data-fb-key="s5-f3"]', "aria-pressed"), "true");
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
  const mobileView = async name => {
    const navVisible = await page.locator("#mobile-nav").isVisible();
    if (!navVisible) {
      await click("#mobile-menu-btn");
      assert.equal(await page.locator("#mobile-menu-btn").getAttribute("aria-expanded"), "true");
    }
    await view(name);
    assert.equal(await page.locator("#mobile-menu-btn").getAttribute("aria-expanded"), "false");
  };
  assert.equal(await page.locator("#mobile-nav").isVisible(), false, "mobile nav must stay collapsed behind Menu until opened");
  await mobileView("studio");
  await click('[data-name="Guitar"]');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "guitar tab overflows on mobile");
  for (const name of ["studio","journal","lessons"]) {
    await mobileView(name);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + " overflows");
  }
  await mobileView("ear");
  await action("ear-play");
  await signal();
  await page.locator(".ear-choice").first().click();
  await page.locator(".ear-feedback").waitFor();
  await click('[data-mode="sparks"]');
  await action("ear-send-progression");
  assert.equal(await page.locator(".clip").count(), 4);
  for (const name of ["FX Rack", "Takes"]) {
    await click('[data-name="' + name + '"]');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + " overflows");
  }
  if (!(await page.locator(".nav-guide-link").isVisible())) await click("#mobile-menu-btn");
  assert.ok(await page.locator(".nav-guide-link").evaluate(a => a.getBoundingClientRect().right <= innerWidth));
  const [guide] = await Promise.all([context.waitForEvent("page"), click(".nav-guide-link")]);
  guide.setDefaultTimeout(7000);
  guide.on("pageerror", error => errors.push(error.message));
  guide.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  await guide.waitForURL(new URL("guide.html", url).href);
  await guide.locator("#compressor").waitFor();
  const cards = guide.locator(".guide-card:visible");
  const count = await cards.count();
  assert.ok(count >= 23);
  await guide.fill("#guide-search", "threshold");
  assert.ok(await guide.isVisible("#compressor"));
  assert.ok(await cards.count() < count);
  await guide.fill("#guide-search", "missingxyz");
  await guide.locator("#guide-empty").waitFor();
  await guide.click("#guide-reset");
  assert.equal(await cards.count(), count);
  await guide.locator(".filter-pill").filter({hasText:"Dynamics"}).click();
  assert.ok(await guide.isVisible("#compressor"));
  assert.ok(!await guide.isVisible("#eq"));
  await guide.setViewportSize({width:390,height:844});
  await guide.goto(new URL("guide.html#eq",url).href);
  await guide.locator("#eq.is-highlighted").waitFor();
  assert.ok(await guide.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "guide overflows");
  await guide.close();
  assert.deepEqual(errors, []);
  console.log("Chrome smoke passed · index.html, guide.html, Ear Lab, FX, Web Audio, editing, MIDI, WAV, lessons, songbook, storage and mobile layout");
} finally {
  await browser.close();
}
