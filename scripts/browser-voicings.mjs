// Optional local Chrome regression, using the setup in scripts/browser-smoke.mjs.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
const { chromium } = createRequire(import.meta.url)("playwright-core");

const url = new URL(process.argv[2] ?? "http://127.0.0.1:4173");
assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(url.hostname), "Use a local preview.");
const browser = await chromium.launch({ channel: "chrome", args: ["--disable-audio-output"] });

try {
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  page.setDefaultTimeout(7000);
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", msg => { if (msg.type() === "error") errors.push(msg.text()); });
  const guitar = () => page.click('[data-name="Guitar"]');
  const act = name => page.click('[data-gtr-act="' + name + '"]');
  const sounding = () => page.textContent('.gtr-chip[aria-pressed="true"]');
  const exportTracks = async () => {
    await page.click(".menu summary");
    const [file] = await Promise.all([
      page.waitForEvent("download"),
      page.click('[data-act="export"]'),
    ]);
    const project = JSON.parse(await readFile(await file.path(), "utf8"));
    await file.delete();
    return project.tracks;
  };
  await page.goto(new URL("index.html", url).href);
  await guitar();
  assert.equal(await sounding(), "Dmaj7");

  // Open Cmaj7/E at capo two sounds Dmaj7/F#. Make the inversion by hand.
  const frets = [0, 3, 2, 0, 0, 0];
  const pattern = "6+1 3 - 2";
  const label = "Verse <A> & B";
  await page.selectOption("#guitar-capo", "2");
  await act("mute-all");
  for (const [i, fret] of frets.entries()) {
    await page.click('[data-fb-key="s' + i + '-f' + fret + '"]');
  }
  assert.equal(await sounding(), "Dmaj7/F#");
  await page.selectOption("#gtr-sound", "guitar-nylon");
  await page.selectOption("#gtr-pattern-preset", "custom");
  await page.selectOption("#gtr-step-ticks", "160");
  await page.fill("#gtr-pattern-input", pattern);
  await page.fill("#gtr-library-name", label);
  await page.press("#gtr-library-name", "Enter");
  assert.equal(await page.inputValue("#gtr-library-select"), label);

  await page.reload();
  await guitar();
  assert.equal(await page.inputValue("#gtr-library-select"), label);
  assert.equal(await sounding(), "Dmaj7");
  const before = await exportTracks();
  await page.selectOption("#gtr-sound", "guitar-jazz");
  await page.click('[data-act="gtr-hear-saved"]');
  await page.waitForFunction(() => document.querySelector("#master-meter").value > 0.001);
  assert.equal(await page.inputValue("#gtr-pattern-preset"), "strum");
  await act("load-pattern");
  assert.equal(await page.inputValue("#gtr-pattern-input"), pattern);
  assert.equal(await page.inputValue("#gtr-step-ticks"), "160");
  assert.equal(await page.inputValue("#gtr-sound"), "guitar-jazz");
  assert.equal(await page.inputValue("#guitar-capo"), "0");
  assert.equal(await sounding(), "Dmaj7");

  await act("load-idea");
  assert.equal(await page.inputValue("#gtr-sound"), "guitar-nylon");
  assert.equal(await page.inputValue("#guitar-capo"), "2");
  assert.equal(await sounding(), "Dmaj7/F#");
  assert.deepEqual(await exportTracks(), before, "Preview and recall must leave the song untouched");
  await page.click('[data-act="gtr-apply-chord"]');
  const [track] = await exportTracks();
  assert.equal(track.instrument, "guitar-nylon");
  const chord = track.clips[0].chords[0];
  assert.equal(chord.symbol, "Dmaj7/F#");
  assert.equal(chord.capo, 2);
  assert.deepEqual(chord.frets, frets);
  assert.equal(chord.pattern, pattern);
  assert.equal(chord.stepTicks, 160);

  await page.setViewportSize({ width: 320, height: 740 });
  assert.ok(await page.locator(".gtr-library").evaluate(el =>
    el.scrollWidth <= el.clientWidth && document.documentElement.scrollWidth <= innerWidth));
  page.once("dialog", dialog => dialog.dismiss());
  await act("delete-idea");
  assert.equal(await page.inputValue("#gtr-library-select"), label);
  page.once("dialog", dialog => dialog.accept());
  await act("delete-idea");
  assert.equal(await page.locator("#gtr-library-select").count(), 0);
  assert.equal(await sounding(), "Dmaj7/F#");
  assert.deepEqual(errors, []);
  console.log("Chrome guitar library passed · preview, custom picking, capo, recall, apply, mobile and removal");
} finally {
  await browser.close();
}
