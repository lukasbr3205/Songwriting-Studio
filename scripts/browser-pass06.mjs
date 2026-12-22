import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const URL = "http://127.0.0.1:4173/index.html";
const SHOT_DIR = process.env.SHOTS_DIR || "/tmp/ui06-shots/after";
fs.mkdirSync(SHOT_DIR, { recursive: true });

const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--disable-audio-output"] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();

const errors = [];
page.on("pageerror", (e) => errors.push(e.stack || String(e)));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});

await page.goto(URL, { waitUntil: "networkidle" });

// Expand dock to Tall for comfortable inspection
const sizeBtn = page.locator('[data-act="dock-size"]');
if (await sizeBtn.count()) await sizeBtn.click();
await page.waitForTimeout(80);

// 1. PIANO ROLL (Editor) — Select melodic MIDI clip & verify roll is immediately visible above the fold
await page.locator(".clip").filter({ hasText: /\d+n\b/ }).first().click();
await page.click('.panel.dock .tabs [data-name="Editor"]');
await page.waitForSelector(".roll-wrap");

const rollAboveFold = await page.evaluate(() => {
  const r = document.querySelector(".roll-wrap").getBoundingClientRect();
  return { top: Math.round(r.top), height: Math.round(r.height), inViewport: r.top < window.innerHeight - 80 };
});
assert.equal(rollAboveFold.inViewport, true, `Piano Roll must be visible above the fold: ${JSON.stringify(rollAboveFold)}`);

// Verify shared scrollport (vel-wrap inside roll-wrap) and roving tabindex === 1
const rollStructure = await page.evaluate(() => {
  const wrap = document.querySelector(".roll-wrap");
  const velInside = !!wrap.querySelector(".roll-vel-wrap");
  const rovingCount = wrap.querySelectorAll('[data-cell][tabindex="0"]').length;
  const cAnchors = wrap.querySelectorAll(".roll-row.is-c").length;
  const blackRows = wrap.querySelectorAll(".roll-row.is-black-row").length;
  return { velInside, rovingCount, cAnchors, blackRows };
});
assert.equal(rollStructure.velInside, true, "Velocity lane must live inside .roll-wrap for shared horizontal scroll");
assert.equal(rollStructure.rovingCount, 1, "Piano Roll must expose exactly 1 roving tabindex=0 cell");
assert.ok(rollStructure.cAnchors >= 1, "Octave C anchors must be marked");
assert.ok(rollStructure.blackRows >= 1, "Accidental rows must be marked");

// Test roving keyboard navigation + native Tab exit in Piano Roll
const firstRoving = page.locator('.roll-wrap [data-cell][tabindex="0"]');
await firstRoving.focus();
await page.keyboard.press("ArrowRight");
const movedCol = await page.evaluate(() => Number(document.activeElement?.getAttribute("data-col")));
assert.equal(movedCol, 1, "ArrowRight should move roving focus to col 1");
await page.keyboard.press("Tab");
const exitedRollGrid = await page.evaluate(() => !document.activeElement?.closest(".roll-body"));
assert.equal(exitedRollGrid, true, "Native Tab must exit .roll-body cleanly");

// Test adjacent very short notes, chord notes sharing a beat, boundary note, resize, velocity, scroll preservation, audition & undo
// Draw two notes sharing beat 1 (chord: C4 & E4 at tick 0) and a boundary note near end of page, plus shorten a note to 60 ticks
await page.locator('.roll-cell[data-pitch="60"][data-tick="0"]').click();
await page.waitForTimeout(40);
await page.locator('.roll-cell[data-pitch="64"][data-tick="0"]').click();
await page.waitForTimeout(40);
// Click a note near right edge (col 15)
await page.locator('.roll-row[data-row-pitch="67"] .roll-cell[data-col="15"]').click();
await page.waitForTimeout(40);

// Select note at pitch 60, shorten to 60t via #rni-dur (adjacent very short note test), then add adjacent note at tick 120
await page.click('[data-act="roll-tool"][data-tool="select"]');
await page.locator('.roll-note[data-pitch="60"][data-tick="0"]').first().click();
await page.waitForSelector("#rni-dur");
await page.fill("#rni-dur", "60");
await page.locator("#rni-dur").dispatchEvent("change");
await page.waitForTimeout(60);

const shortAndChordCheck = await page.evaluate(() => {
  const shortNote = document.querySelector('.roll-note[data-pitch="60"][data-tick="0"]');
  const chordStems = [...document.querySelectorAll('.vel-stem[data-chord-count]')];
  const lefts = chordStems.map((el) => Math.round(el.getBoundingClientRect().left));
  const distinctX = new Set(lefts).size;
  const inspectorText = document.querySelector(".rni-title")?.textContent ?? "";
  return {
    isShort: shortNote?.getAttribute("data-short") === "1",
    chordStemCount: chordStems.length,
    distinctX,
    inspectorHasBarBeat: /B\d+:\d+/.test(inspectorText),
  };
});
assert.equal(shortAndChordCheck.isShort, true, "60-tick note must be flagged data-short=1");
assert.ok(shortAndChordCheck.chordStemCount >= 2 && shortAndChordCheck.distinctX >= 2, `Chord velocity stems must fan out horizontally: ${JSON.stringify(shortAndChordCheck)}`);
assert.equal(shortAndChordCheck.inspectorHasBarBeat, true, "Numeric inspector must display Bar:Beat readout");

// Test scroll preservation across edit (audition + transpose + undo)
await page.locator(".roll-row .pitch[data-audition]").first().click();
await page.evaluate(() => {
  const w = document.querySelector(".roll-wrap");
  if (w) w.scrollTop = 90;
});
await page.locator('[data-act="midi-transpose"][data-semitones="1"]').click();
await page.waitForTimeout(60);
const scrollAfterEdit = await page.evaluate(() => document.querySelector(".roll-wrap")?.scrollTop ?? 0);
assert.ok(scrollAfterEdit >= 70, `Piano Roll scrollTop must be preserved across edits (got ${scrollAfterEdit})`);

// Adjust velocity via velocity stem click, then Undo
const stem = page.locator(".vel-stem").first();
await stem.click();
await page.waitForTimeout(60);
await page.click('[data-act="undo"]');
await page.waitForTimeout(60);

// Capture Piano Roll Dark & Light 1440x900
await page.screenshot({ path: path.join(SHOT_DIR, "roll-dark-1440.png") });
await page.click("#theme-toggle");
await page.waitForTimeout(80);
await page.screenshot({ path: path.join(SHOT_DIR, "roll-light-1440.png") });
await page.click("#theme-toggle");
await page.waitForTimeout(80);

// 2. DRUM SEQUENCER (Beats) — Build kick/snare pattern, cycle accent, swing, preview, roving keyboard, active vs stopped grid
await page.click('.panel.dock .tabs [data-name="Beats"]');
await page.waitForSelector(".seq-direct .seq-grid");

// Verify roving tabindex === 1 on drum pads
const seqInit = await page.evaluate(() => ({
  rovingCount: document.querySelectorAll('.seq-pad[tabindex="0"]').length,
  stickyPos: getComputedStyle(document.querySelector(".seq-direct .seq-lane-head")).position,
  beatStarts: document.querySelectorAll('.seq-ruler-steps .seq-step-num[data-beat-start="true"]').length,
}));
assert.equal(seqInit.rovingCount, 1, "Drum sequencer must expose exactly 1 roving tabindex=0 pad");
assert.equal(seqInit.stickyPos, "sticky", "Drum voice label column must be sticky");
assert.equal(seqInit.beatStarts, 4, "4/4 16-step pattern must mark 4 beat-group starts");

// Clear bar 1, build Kick on 0 & 8, cycle Kick 0 to Accented, Snare on 4 & 12
await page.click('[data-act="seq-clear-bar"]');
await page.waitForTimeout(60);
const kick0 = page.locator('.seq-pad[data-lane="kick"][data-step="0"]');
await kick0.click(); // Off -> Struck
await page.waitForTimeout(40);
await kick0.click(); // Struck -> Accented
await page.waitForTimeout(40);
assert.equal(await kick0.getAttribute("data-step-state"), "accent", "Second click on kick step 0 must reach Accented state");
const statusAfterPad = await page.locator("#status").textContent();
assert.match(statusAfterPad ?? "", /Kick.*Step 1.*Accented/i, `Status must politely announce lane/step/state: ${statusAfterPad}`);

await page.locator('.seq-pad[data-lane="kick"][data-step="8"]').click();
await page.locator('.seq-pad[data-lane="snare"][data-step="4"]').click();
await page.locator('.seq-pad[data-lane="snare"][data-step="12"]').click();

// Test roving arrow keys + Tab exit on drum pads
await kick0.focus();
await page.keyboard.press("ArrowRight");
await page.keyboard.press("ArrowDown");
const movedPad = await page.evaluate(() => ({
  lane: document.activeElement?.getAttribute("data-lane"),
  step: document.activeElement?.getAttribute("data-step"),
}));
assert.deepEqual(movedPad, { lane: "snare", step: "1" }, "ArrowRight + ArrowDown must move focus to snare step 1");
await page.keyboard.press("Tab");
const exitedSeqGrid = await page.evaluate(() => !document.activeElement?.classList.contains("seq-pad"));
assert.equal(exitedSeqGrid, true, "Native Tab must exit .seq-grid cleanly");

// Adjust swing + Preview Bar (project unchanged)
const swingInput = page.locator("#seq-direct-swing");
await swingInput.evaluate((el) => { el.value = "58"; el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); });
await page.click('[data-act="seq-preview-bar"]');
await page.waitForTimeout(60);
const previewStatus = await page.locator("#status").textContent();
assert.match(previewStatus ?? "", /Previewing Bar 1/i, "Preview Bar must announce preview cleanly");

// Capture STOPPED grid
await page.screenshot({ path: path.join(SHOT_DIR, "beats-stopped-dark-1440.png") });

// Start playback and capture ACTIVE grid with independent .is-playhead cue
await page.click("#play");
await page.waitForTimeout(260);
const activePlayheadCount = await page.locator(".seq-direct .seq-pad.is-playhead").count();
assert.ok(activePlayheadCount > 0, "Playing Beats grid must highlight active playback column with .is-playhead");
await page.screenshot({ path: path.join(SHOT_DIR, "beats-active-dark-1440.png") });

// Stop playback and verify .is-playhead clears
await page.click('[data-act="stop"]');
await page.waitForTimeout(100);
assert.equal(await page.locator(".seq-direct .seq-pad.is-playhead").count(), 0, "Stopped Beats grid must clear .is-playhead");

// Verify drum clip reopens in Piano Roll with our kick/snare hits intact
await page.locator('.lane[data-kind="drum"] .clip').first().click();
await page.click('.panel.dock .tabs [data-name="Editor"]');
await page.waitForSelector(".roll-wrap");
const drumRollNotes = await page.locator(".roll-note").count();
assert.ok(drumRollNotes >= 4, `Drum clip reopened in Editor must show edited hits (found ${drumRollNotes})`);

// 3. ARPEGGIATOR (Arp) — Routing strip + Preview vs Generate
await page.click('.panel.dock .tabs [data-name="Arp"]');
await page.waitForSelector(".arp-routing-strip");
const tracksBeforePreview = await page.locator(".track-head").count();
await page.click('[data-act="arp-preview"]');
await page.waitForTimeout(80);
assert.equal(await page.locator(".track-head").count(), tracksBeforePreview, "Arp Preview must not add a track");
await page.screenshot({ path: path.join(SHOT_DIR, "arp-dark-1440.png") });
await page.click('[data-act="arp-generate"]');
await page.waitForTimeout(80);
assert.equal(await page.locator(".track-head").count(), tracksBeforePreview + 1, "Arp Generate must create a new MIDI track");

// 4. MOBILE 390x844 — Dark & Light Beats + Sticky Voice Labels + 0px Overflow
await page.setViewportSize({ width: 390, height: 844 });
await page.click('.panel.dock .tabs [data-name="Beats"]');
await page.waitForTimeout(120);
await page.locator(".seq-direct .seq-grid").scrollIntoViewIfNeeded();
await page.waitForTimeout(80);
const mobileCheck = await page.evaluate(() => {
  const grid = document.querySelector(".seq-direct .seq-grid");
  const headBefore = document.querySelector(".seq-direct .seq-lane-head").getBoundingClientRect().left;
  grid.scrollLeft = 180;
  const headAfter = document.querySelector(".seq-direct .seq-lane-head").getBoundingClientRect().left;
  return {
    overflowX: document.documentElement.scrollWidth - window.innerWidth,
    headStickyDelta: Math.abs(headAfter - headBefore),
    headWidth: Math.round(document.querySelector(".seq-direct .seq-lane-head").getBoundingClientRect().width),
  };
});
assert.ok(mobileCheck.overflowX <= 1, `Mobile 390px must have <=1px overflow (got ${mobileCheck.overflowX})`);
assert.ok(mobileCheck.headStickyDelta <= 1, `Mobile sticky voice head must stay anchored while scrolling (delta=${mobileCheck.headStickyDelta})`);
assert.ok(mobileCheck.headWidth <= 124, `Mobile voice head should be compact (got ${mobileCheck.headWidth}px)`);
await page.screenshot({ path: path.join(SHOT_DIR, "beats-dark-390.png") });

await page.click("#mobile-menu-btn");
await page.waitForTimeout(60);
await page.click("#theme-toggle");
await page.click("#mobile-menu-btn");
await page.waitForTimeout(80);
await page.locator(".seq-direct .seq-grid").scrollIntoViewIfNeeded();
await page.waitForTimeout(60);
await page.screenshot({ path: path.join(SHOT_DIR, "beats-light-390.png") });

assert.equal(errors.length, 0, `Unexpected browser errors: ${errors.join("; ")}`);
await browser.close();
console.log(JSON.stringify({ rollAboveFold, rollStructure, shortAndChordCheck, scrollAfterEdit, seqInit, activePlayheadCount, drumRollNotes, mobileCheck }, null, 2));
console.log("PASS · UI Pass 06 Piano Roll, Velocity, Drum Sequencer, Arp & Mobile 390px verified.");
