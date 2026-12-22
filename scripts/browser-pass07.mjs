import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const URL = "http://127.0.0.1:4173/index.html";
const SHOT_DIR = process.env.SHOTS_DIR || "/tmp/ui07-shots/after";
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

// Open Guitar tab & expand dock to Tall
await page.click('.panel.dock .tabs [data-name="Guitar"]');
await page.waitForSelector("#gtr-board");
const sizeBtn = page.locator('[data-act="dock-size"]');
if (await sizeBtn.count()) await sizeBtn.click();
await page.waitForTimeout(100);

// 1. Verify persistent summary bar + #gtr-recog are ABOVE #gtr-board and above the fold
const layoutCheck = await page.evaluate(() => {
  const sum = document.querySelector(".gtr-summary-bar")?.getBoundingClientRect();
  const recog = document.querySelector("#gtr-recog")?.getBoundingClientRect();
  const board = document.querySelector("#gtr-board")?.getBoundingClientRect();
  return {
    summaryTop: sum ? Math.round(sum.top) : -1,
    recogBottom: recog ? Math.round(recog.bottom) : -1,
    boardTop: board ? Math.round(board.top) : -1,
    boardVisible: board ? board.top < window.innerHeight && board.bottom <= window.innerHeight + 60 : false,
  };
});
assert.ok(layoutCheck.summaryTop > 0 && layoutCheck.recogBottom <= layoutCheck.boardTop + 2, `Summary & #gtr-recog must sit above #gtr-board: ${JSON.stringify(layoutCheck)}`);
assert.ok(layoutCheck.boardVisible, `Fretboard should be visible above the fold: ${JSON.stringify(layoutCheck)}`);

// 2. Harmony chord pills: selected outline, duration badge, and Harmony -> Guitar slot sync
const harmonyCheck = await page.evaluate(() => {
  const pills = [...document.querySelectorAll('.panel.harmony .sequence button[data-act="pick-chord"]')];
  const active = pills.find((b) => b.getAttribute("aria-pressed") === "true");
  return {
    count: pills.length,
    hasBeatsBadge: Boolean(active?.querySelector(".chord-pill-beats")?.textContent?.includes("b")),
    activeText: active?.textContent?.trim() ?? "",
  };
});
assert.ok(harmonyCheck.count >= 4 && harmonyCheck.hasBeatsBadge, `Harmony pills must show duration badges: ${JSON.stringify(harmonyCheck)}`);
await page.locator('.panel.harmony .sequence button[data-act="pick-chord"]').nth(1).click();
await page.waitForTimeout(80);
const syncedSlot = await page.locator(".gtr-slot-pill").innerText();
assert.ok(syncedSlot.includes("Slot 2") && syncedSlot.includes("Gadd9"), `Clicking Harmony slot 2 must sync Guitar slot pill (got: ${syncedSlot})`);
await page.locator('.panel.harmony .sequence button[data-act="pick-chord"]').nth(0).click();
await page.waitForTimeout(80);

// 3. Open C (x32010)
await page.click('[data-gtr-act="mute-all"]');
await page.click('[data-fb-key="s1-f3"]');
await page.click('[data-fb-key="s2-f2"]');
await page.click('[data-fb-key="s3-f0"]');
await page.click('[data-fb-key="s4-f1"]');
await page.click('[data-fb-key="s5-f0"]');
const openC = await page.evaluate(() => ({
  chord: document.querySelector('.gtr-chip[aria-pressed="true"]')?.textContent?.trim(),
  bass: document.querySelector(".gtr-bass-pill")?.textContent?.trim(),
  notes: [...document.querySelectorAll(".gtr-notes-row span")].slice(1).map((s) => s.textContent?.trim()),
}));
assert.equal(openC.chord, "C", `Open C shape must recognize as C (got ${JSON.stringify(openC)})`);
assert.deepEqual(openC.notes, ["×", "C3", "E3", "G3", "C4", "E4"], `Open C underlying notes mismatch: ${JSON.stringify(openC.notes)}`);
assert.ok(openC.bass?.includes("C3"), `Open C lowest bass should show C3 (got ${openC.bass})`);

// 4. C/E using low open E (032010)
await page.click('[data-fb-key="s0-f0"]');
const cOverE = await page.evaluate(() => ({
  chord: document.querySelector('.gtr-chip[aria-pressed="true"]')?.textContent?.trim(),
  bass: document.querySelector(".gtr-bass-pill")?.textContent?.trim(),
  isSlash: document.querySelector(".gtr-bass-pill")?.classList.contains("is-slash"),
}));
assert.equal(cOverE.chord, "C/E", `Low open E on C shape must recognize as C/E (got ${JSON.stringify(cOverE)})`);
assert.ok(cOverE.isSlash && cOverE.bass?.includes("E2"), `C/E must highlight slash bass E2 (got ${JSON.stringify(cOverE)})`);

// 5. D shape with capo 2 (xx0232 + capo 2 -> Shape D · capo 2 -> sounds E)
await page.click('[data-gtr-act="mute-all"]');
await page.selectOption("#guitar-capo", "2");
await page.click('[data-fb-key="s2-f0"]');
await page.click('[data-fb-key="s3-f2"]');
await page.click('[data-fb-key="s4-f3"]');
await page.click('[data-fb-key="s5-f2"]');
const dCapo2 = await page.evaluate(() => ({
  chord: document.querySelector('.gtr-chip[aria-pressed="true"]')?.textContent?.trim(),
  badge: document.querySelector(".gtr-capo-badge")?.textContent?.trim(),
  notes: [...document.querySelectorAll(".gtr-notes-row span")].slice(1).map((s) => s.textContent?.trim()),
}));
assert.equal(dCapo2.chord, "E", `D shape at capo 2 must sound E (got ${JSON.stringify(dCapo2)})`);
assert.equal(dCapo2.badge, "D shape · capo 2 → sounds E", `Capo badge must state truthful engine mapping (got ${dCapo2.badge})`);
assert.deepEqual(dCapo2.notes, ["×", "×", "E3", "B3", "E4", "G#4"], `D shape + capo 2 notes mismatch: ${JSON.stringify(dCapo2.notes)}`);

// 6. Muted string toggle, all-muted silence (no guessed chord), and reset
await page.click('[data-fb-key="s5-f2"]'); // re-click selected fret -> mute string 1
const afterMuteOne = await page.locator(".gtr-notes-row span").last().innerText();
assert.equal(afterMuteOne.trim(), "×", "Re-clicking pressed fret must mute that string");

await page.click('[data-gtr-act="mute-all"]');
const allMutedCheck = await page.evaluate(() => ({
  chipCount: document.querySelectorAll(".gtr-chip").length,
  bass: document.querySelector(".gtr-bass-pill")?.textContent?.trim(),
}));
assert.equal(allMutedCheck.chipCount, 0, "All-muted fretboard must not guess a chord");
assert.equal(allMutedCheck.bass, "Silent", "All-muted fretboard must show Silent bass pill");

await page.selectOption("#guitar-capo", "0");
await page.click('[data-gtr-act="reset"]');
await page.waitForTimeout(60);
assert.equal(await page.locator('.gtr-chip[aria-pressed="true"]').innerText(), "Dmaj7", "Reset must restore slot 1 Dmaj7 shape");

// 7. Flip board orientation fix + keyboard string navigation
await page.click('[data-gtr-act="flip-board"]');
const flippedFirstStr = await page.locator("#gtr-board .gtr-nut-btn").first().getAttribute("data-str");
assert.equal(flippedFirstStr, "5", "Flipping board must actually reverse nut & fret columns (s5 first)");
await page.click('[data-gtr-act="flip-board"]');

await page.locator('[data-fb-key="s0-f0"]').focus();
await page.keyboard.press("ArrowRight"); // -> s1-f0
await page.keyboard.press("ArrowDown");  // -> s1-f1
const kbFocused = await page.evaluate(() => document.activeElement?.getAttribute("data-fb-key"));
assert.equal(kbFocused, "s1-f1", `Keyboard navigation should move focus to s1-f1 (got ${kbFocused})`);
await page.keyboard.press("Space");
assert.equal(await page.locator('[data-fb-key="s1-f1"]').getAttribute("aria-pressed"), "true", "Space must toggle focused fret on");
await page.keyboard.press("Space");
assert.equal(await page.locator('[data-fb-key="s1-f1"]').getAttribute("aria-pressed"), "false", "Space again must toggle focused fret off");

// 8. Picking grid: Travis quick-preset -> 6-step custom pattern -> preset switch + close-up screenshots
await page.click('[data-gtr-act="quick-preset"][data-preset="Travis picking"]');
await page.waitForSelector(".gtr-matrix");
const travisCheck = await page.evaluate(() => ({
  beatDividers: document.querySelectorAll('.gtr-mx-table thead th[data-beat-start="1"]').length,
  pinchCells: document.querySelectorAll(".gtr-mx-cell.is-pinch").length,
  bassRowLabel: document.querySelector(".gtr-mx-table tbody tr th")?.textContent?.trim(),
}));
assert.ok(travisCheck.beatDividers >= 1 && travisCheck.pinchCells >= 1, `Travis matrix must show beat dividers & pinch distinction: ${JSON.stringify(travisCheck)}`);
assert.ok(travisCheck.bassRowLabel?.includes("4D"), `B row must show resolved bass string for Dmaj7 (got ${travisCheck.bassRowLabel})`);

// Full desktop dark screenshot + close-up of board & picking grid together
await page.screenshot({ path: path.join(SHOT_DIR, "guitar-harmony-dark-1440.png") });
await page.locator("#guitar-grips").screenshot({ path: path.join(SHOT_DIR, "board-picking-closeup-dark.png") });

// Light theme desktop screenshot + close-up
await page.click("#theme-toggle");
await page.waitForTimeout(100);
await page.screenshot({ path: path.join(SHOT_DIR, "guitar-harmony-light-1440.png") });
await page.locator("#guitar-grips").screenshot({ path: path.join(SHOT_DIR, "board-picking-closeup-light.png") });
await page.click("#theme-toggle");
await page.waitForTimeout(80);

// 6-step custom pattern + preset switch
await page.click('[data-gtr-act="pat-len"][data-len="6"]');
assert.equal(await page.locator(".gtr-mx-table thead th").count(), 7, "6-step matrix must have 7 header columns (Str + 6 steps)");
await page.locator('.gtr-mx-cell[data-step="0"][data-mx-token="3"]').click();
const customPat6 = await page.inputValue("#gtr-pattern-input");
await page.selectOption("#gtr-pattern-preset", "Forward roll");
assert.equal(await page.inputValue("#gtr-pattern-preset"), "Forward roll");
await page.selectOption("#gtr-pattern-preset", "custom");
assert.ok((await page.inputValue("#gtr-pattern-input")).length > 0, "Switching back to custom retains editable pattern");

// 9. Draft preservation, audition, save/reopen
await page.selectOption("#gtr-sound", "guitar-nylon");
await page.fill("#gtr-pattern-input", customPat6);
await page.click('[data-act="gtr-apply-clip"]');
await page.selectOption("#guitar-symbol", "1");
assert.equal(await page.inputValue("#gtr-sound"), "guitar-nylon", "Draft sound must persist across chord slot switch");
assert.equal(await page.inputValue("#gtr-pattern-input"), customPat6, "Applied clip pattern must persist across chord slot switch");

await page.click('[data-act="gtr-audition"]');
await page.waitForTimeout(150);
const meterVal = await page.evaluate(() => Number(document.querySelector("#master-meter")?.value ?? 0));
assert.ok(meterVal > 0.001, `Audition must drive master meter > 0.001 (got ${meterVal})`);

await page.fill("#gtr-library-name", "Pass07 Test Idea");
await page.locator("#gtr-library-name").press("Enter");
await page.waitForSelector("#gtr-library-select");
await page.reload({ waitUntil: "networkidle" });
await page.click('.panel.dock .tabs [data-name="Guitar"]');
await page.waitForSelector("#gtr-library-select");
assert.equal(await page.inputValue("#gtr-library-select"), "Pass07 Test Idea", "Saved idea must persist across reload");
page.once("dialog", (d) => d.accept());
await page.click('[data-gtr-act="delete-idea"]');
await page.waitForTimeout(80);

// 10. Mobile 390x844 — Dark & Light, sticky summary, Voicing <-> Picking switch, 0px overflow
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(120);
await page.locator(".gtr-summary-bar").scrollIntoViewIfNeeded();
const mobVoicing = await page.evaluate(() => ({
  overflowX: document.documentElement.scrollWidth - window.innerWidth,
  switchVisible: getComputedStyle(document.querySelector(".gtr-mobile-switch")).display !== "none",
  summaryPos: getComputedStyle(document.querySelector(".gtr-summary-bar")).position,
}));
assert.ok(mobVoicing.overflowX <= 1, `Mobile 390px must have <=1px overflow (got ${mobVoicing.overflowX})`);
assert.ok(mobVoicing.switchVisible, "Mobile Voicing/Picking switch must be visible at 390px");
assert.equal(mobVoicing.summaryPos, "sticky", "Mobile summary bar must be sticky");
await page.click('[data-gtr-act="mob-tab"][data-tab="voicing"]');
await page.waitForTimeout(60);
await page.screenshot({ path: path.join(SHOT_DIR, "guitar-mobile-voicing-dark-390.png") });
await page.click('[data-gtr-act="mob-tab"][data-tab="picking"]');
await page.waitForTimeout(60);
assert.equal(await page.locator(".gtr-picking").isVisible(), true, "Picking tab must show picking panel on mobile");
assert.equal(await page.locator(".gtr-top").isVisible(), false, "Picking tab must hide fretboard on mobile");
await page.screenshot({ path: path.join(SHOT_DIR, "guitar-mobile-picking-dark-390.png") });

await page.click("#mobile-menu-btn");
await page.waitForTimeout(50);
await page.click("#theme-toggle");
await page.click("#mobile-menu-btn");
await page.waitForTimeout(80);
await page.screenshot({ path: path.join(SHOT_DIR, "guitar-mobile-picking-light-390.png") });

assert.equal(errors.length, 0, `Unexpected browser errors: ${errors.join("; ")}`);
await browser.close();
console.log(JSON.stringify({ layoutCheck, harmonyCheck, openC, cOverE, dCapo2, travisCheck, meterVal, mobVoicing }, null, 2));
console.log("PASS · UI Pass 07 Guitar, Harmony, Picking, Close-ups & Mobile 390px verified.");
