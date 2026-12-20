// Repeatable browser verification for Step 01: Studio Foundation.
// Covers blank start -> verse & chorus -> Web Audio playback -> undo -> save -> reload,
// unclean-close local recovery banner (Audition, Restore copy, Discard recovery),
// dialog focus restoration, opt-in local Diagnostics privacy, and desktop + 390px layout.
//
// Usage:
//   npm run build && npm run preview
//   node scripts/browser-foundation.mjs [loopback URL]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright-core");

const url = new URL(process.argv[2] ?? "http://127.0.0.1:4173");
assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(url.hostname), "Use a local preview.");

const browser = await chromium.launch({ channel: "chrome", args: ["--disable-audio-output"] });
try {
  const errors = [];
  const context = await browser.newContext({ viewport: { width: 1440, height: 960 } });
  const attachErrorListeners = (p) => {
    p.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(`console.error: ${m.text()}`);
    });
  };
  const openPage = async () => {
    const p = await context.newPage();
    p.setDefaultTimeout(8000);
    attachErrorListeners(p);
    await p.goto(new URL("index.html", url).href);
    await p.locator(".timeline").waitFor();
    return p;
  };

  let page = await openPage();
  const click = (selector) => page.locator(selector).click();
  const action = (name) => click(`[data-act="${name}"]`);

  // 1. Start blank, build Verse + Chorus, hear audio, undo, save, reload, reopen.
  await action("new");
  const titleInput = page.locator("#project-name");
  await titleInput.fill("Step 01 Blank Test Song");
  await titleInput.dispatchEvent("change");

  // Build a Verse (G D Em C) and a Chorus (C G D Em) from the blank song.
  await page.locator('[data-name="Editor"]').click();
  await page.locator("#chord-draft").fill("G D Em C");
  await page.locator("#chord-draft").dispatchEvent("input");
  await click('.arrangement [data-act="add-clip"]');
  await page.locator("#chord-draft").fill("C G D Em");
  await page.locator("#chord-draft").dispatchEvent("input");
  await click('.arrangement [data-act="add-clip"]');
  const clipsAfterTwo = await page.locator(".clip").count();
  assert.ok(clipsAfterTwo >= 2, `Expected at least 2 clips, got ${clipsAfterTwo}`);

  // Play and confirm real Web Audio clock advances and produces meter output.
  await click("#play");
  await page.waitForFunction(() => document.querySelector("#position")?.textContent !== "001 : 01");
  await page.waitForFunction(() => Number(document.querySelector("#master-meter")?.getAttribute("value") ?? document.querySelector("#master-meter")?.value ?? 0) > 0.0005);
  await action("stop");
  assert.equal(await page.textContent("#position"), "001 : 01");

  // Undo removes the second added section cleanly, then Redo restores it.
  await action("undo");
  assert.equal(await page.locator(".clip").count(), clipsAfterTwo - 1);
  await action("redo");
  assert.equal(await page.locator(".clip").count(), clipsAfterTwo);

  // Explicit Save -> reload -> confirm exact song survives without silent Blue Hour reset.
  await action("save");
  await page.waitForFunction(() => {
    const t = document.querySelector("#status")?.textContent ?? "";
    return /saved/i.test(t);
  });

  await page.reload();
  await page.locator(".timeline").waitFor();
  assert.equal(await page.inputValue("#project-name"), "Step 01 Blank Test Song");
  assert.equal(await page.locator(".clip").count(), clipsAfterTwo);
  assert.equal(await page.locator("#recovery-banner").isVisible(), false, "Clean saved reload should not show recovery banner");

  // 2. Dialog focus restoration (#help) and opt-in Local Diagnostics (#diagnostics-dialog).
  const helpBtn = page.locator('[data-act="help"]');
  await helpBtn.focus();
  await helpBtn.click();
  await page.locator("#help[open]").waitFor();
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.querySelector("#help")?.hasAttribute("open"));
  const focusedAfterHelp = await page.evaluate(() => document.activeElement?.getAttribute("data-act"));
  assert.equal(focusedAfterHelp, "help", "Focus should return to help button after dialog closes");

  await click(".menu summary");
  await action("diagnostics");
  await page.locator("#diagnostics-dialog[open]").waitFor();
  const diagText = await page.locator("#diagnostics-body").innerText();
  assert.match(diagText, /Sample rate/i);
  assert.match(diagText, /AudioContext/i);
  assert.match(diagText, /Pending events/i);
  assert.match(diagText, /Project ID/i);
  assert.match(diagText, /Last write status/i);
  assert.ok(!diagText.includes("Step 01 Blank Test Song"), "Diagnostics must not leak song title");
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.querySelector("#diagnostics-dialog")?.hasAttribute("open"));

  // 3. Simulate unclean close with unsaved edits -> reload -> verify recovery banner (Audition + Restore copy).
  await page.locator("#project-name").fill("Step 01 Unsaved Recovery Draft");
  await page.locator("#project-name").dispatchEvent("change");
  // Wait for debounced recovery snapshot (600ms debounce + IDB write).
  await page.waitForTimeout(1000);
  // Force unclean-close marker (in case reload fires pagehide) to test crash recovery deterministically.
  await page.evaluate(() => {
    localStorage.setItem("pr-session-clean-exit", JSON.stringify("0"));
  });
  await page.reload();
  await page.locator(".timeline").waitFor();
  await page.locator("#recovery-banner:not([hidden])").waitFor();
  const bannerText = await page.locator("#recovery-banner").innerText();
  assert.match(bannerText, /Step 01 Unsaved Recovery Draft/);
  // Saved song in main editor must still be the last explicit Save until user chooses Restore copy.
  assert.equal(await page.inputValue("#project-name"), "Step 01 Blank Test Song");

  // Audition recovery copy and stop cleanly.
  await click('[data-act="recovery-audition"]');
  await page.waitForTimeout(300);
  await action("stop");

  // Restore copy -> becomes active restored copy, banner clears.
  await click('[data-act="recovery-restore"]');
  await page.waitForFunction(() => document.querySelector("#recovery-banner")?.hasAttribute("hidden"));
  assert.match(await page.inputValue("#project-name"), /Step 01 Unsaved Recovery Draft/);

  // Restoring already made the copy durable. Verify before another explicit save.
  await page.reload();
  await page.waitForFunction(() => document.querySelector("#project-name")?.value.includes("(recovered)"));
  assert.match(await page.inputValue("#project-name"), /Step 01 Unsaved Recovery Draft/);
  assert.equal(await page.locator("#recovery-banner").isVisible(), false);
  // 4. Second unsaved edit -> Discard recovery removes only recovery copy and preserves explicit Save.
  await action("save");
  await page.waitForFunction(() => /saved/i.test(document.querySelector("#status")?.textContent ?? ""));
  const savedTitle = await page.inputValue("#project-name");
  await page.locator("#project-name").fill("Temp Discardable Draft");
  await page.locator("#project-name").dispatchEvent("change");
  await page.waitForTimeout(1000);
  await page.evaluate(() => {
    localStorage.setItem("pr-session-clean-exit", JSON.stringify("0"));
  });
  await page.reload();
  await page.locator(".timeline").waitFor();
  await page.locator("#recovery-banner:not([hidden])").waitFor();
  await click('[data-act="recovery-discard"]');
  await page.waitForFunction(() => document.querySelector("#recovery-banner")?.hasAttribute("hidden"));
  assert.equal(await page.inputValue("#project-name"), savedTitle, "Explicit save must remain intact after discarding recovery");

  // 5. Desktop (1440x960) and Mobile (390x844) overflow checks.
  const desktopOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(desktopOverflow <= 1, `Desktop horizontal overflow detected: ${desktopOverflow}px`);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(200);
  const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(mobileOverflow <= 1, `Mobile 390px horizontal overflow detected: ${mobileOverflow}px`);

  assert.deepEqual(errors, [], `Unexpected browser errors: ${errors.join(" | ")}`);
  console.log("PASS · Step 01 foundation: blank song, audio clock, undo/redo, save/reopen, unclean-close recovery (audition/restore/discard), dialog focus, sanitized diagnostics, desktop & 390px layout.");
} finally {
  await browser.close();
}
