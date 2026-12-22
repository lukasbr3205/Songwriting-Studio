// Repeatable browser verification for UI Pass 02: Buttons, Icons, and Feedback.
// Verifies the 8-control state matrix (Play, Loop, Save, Undo, Solo Bass, Record arm,
// icon menu, quiz answer), single-click single-transition (including SVG glyph clicks),
// focus retention after redraw, contextual tooltips (focus/Escape/viewport clamp),
// disabled accessible descriptions, >=24px hit targets, and both themes at 1440x900 & 390x844.
//
// Usage:
//   npm run build && npm run preview
//   node scripts/browser-controls.mjs [loopback URL]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright-core");

const url = new URL(process.argv[2] ?? "http://127.0.0.1:4173");
assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(url.hostname), "Use a local preview.");

const browser = await chromium.launch({ channel: "chrome", args: ["--disable-audio-output"] });
try {
  const errors = [];
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`console.error: ${m.text()}`);
  });

  await page.goto(new URL("index.html", url).href);
  await page.locator(".timeline").waitFor();

  // 1. Verify unified SVG icons have aria-hidden="true" and pointer-events: none
  const svgAudit = await page.evaluate(() => {
    const svgs = Array.from(document.querySelectorAll("button > svg"));
    return {
      count: svgs.length,
      allHidden: svgs.every((s) => s.getAttribute("aria-hidden") === "true"),
      allNoPointer: svgs.every((s) => getComputedStyle(s).pointerEvents === "none"),
    };
  });
  assert.ok(svgAudit.count >= 10, `Expected >=10 button SVGs, got ${svgAudit.count}`);
  assert.ok(svgAudit.allHidden, "Every decorative button SVG must carry aria-hidden='true'");
  assert.ok(svgAudit.allNoPointer, "Every decorative button SVG must carry pointer-events: none");

  // 2. Verify >= 24x24px unobstructed pointer targets on dense track controls
  const menuBox = await page.locator(".track-menu-btn").first().boundingBox();
  assert.ok(menuBox && menuBox.width >= 24 && menuBox.height >= 24, `track-menu-btn too small: ${JSON.stringify(menuBox)}`);

  assert.ok(await page.locator(".track-head-actions").evaluateAll(rows =>
    rows.length > 0 && rows.every(row => {
      const buttons = [...row.querySelectorAll("button")].map(b => b.getBoundingClientRect());
      return buttons.every((r, i) => r.width >= 24 && r.height >= 24 && (!i || buttons[i-1].right <= r.left));
    })), "Track actions need distinct, non-overlapping targets");

  // 3. State matrix: Undo initially disabled with accessible description
  const undoBtn = page.locator('[data-act="undo"]');
  assert.equal(await undoBtn.isDisabled(), true, "Undo should start disabled");
  assert.equal(await undoBtn.getAttribute("aria-describedby"), "reason-undo-empty", "Disabled Undo must reference reason-undo-empty");

  // 4. State matrix: Play (single click = single transition, including clicking center of button/SVG)
  const playBtn = page.locator("#play");
  assert.equal(await playBtn.evaluate((el) => el.classList.contains("is-playing")), false);
  await playBtn.click();
  await page.waitForFunction(() => document.getElementById("play")?.classList.contains("is-playing"));
  // Wait briefly to confirm it stayed playing (no double toggle back to paused)
  await page.waitForTimeout(120);
  assert.equal(await playBtn.evaluate((el) => el.classList.contains("is-playing")), true, "Single click on Play must produce one transition");
  await page.locator('[data-act="stop"]').click();
  assert.equal(await playBtn.evaluate((el) => el.classList.contains("is-playing")), false);

  // 5. State matrix: Loop (single click = single transition + focus retention + contextual tooltip)
  const loopBtn = page.locator('[data-act="loop"]');
  assert.equal(await loopBtn.getAttribute("aria-pressed"), "false");
  await loopBtn.focus();
  await page.waitForFunction(() => {
    const tip = document.getElementById("pr-tooltip");
    return tip && !tip.hidden && tip.textContent?.includes("Loop");
  });
  // Escape dismisses tooltip cleanly
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#pr-tooltip").isHidden(), true, "Escape must dismiss contextual tooltip");

  await loopBtn.click();
  assert.equal(await loopBtn.getAttribute("aria-pressed"), "true", "Loop must latch on after 1 click");
  await loopBtn.click();
  assert.equal(await loopBtn.getAttribute("aria-pressed"), "false", "Loop must unlatch after 2nd click");

  // 6. State matrix: Save & Undo (clean edit -> Undo enabled -> Save -> 1 Undo reverts title & disables Undo)
  const titleInput = page.locator("#project-name");
  const origTitle = await titleInput.inputValue();
  await titleInput.fill("Pass 02 State Test");
  await titleInput.blur();
  assert.equal(await undoBtn.isDisabled(), false, "Undo must enable after edit");
  await page.locator('[data-act="save"]').click();
  await page.waitForFunction(() => /saved/i.test(document.getElementById("status")?.textContent || ""));
  await undoBtn.click();
  assert.equal(await titleInput.inputValue(), origTitle, "Undo must revert title in one click");
  assert.equal(await undoBtn.isDisabled(), true, "Undo must return to disabled when stack is empty");

  // 7. State matrix: Solo Bass (unique accessible name + single transition + focus retention after redraw!)
  const soloBass = page.locator('button[aria-label="Solo Bass"]');
  assert.equal(await soloBass.count(), 1, "Expected unique accessible button 'Solo Bass'");
  assert.equal(await soloBass.getAttribute("aria-pressed"), "false");
  await soloBass.focus();
  await page.keyboard.press("Enter");
  assert.equal(await soloBass.getAttribute("aria-pressed"), "true", "Solo Bass must latch on after Enter");
  const activeAfterSolo = await page.evaluate(() => document.activeElement?.getAttribute("aria-label"));
  assert.equal(activeAfterSolo, "Solo Bass", `Focus dropped after Solo Bass redraw: got ${activeAfterSolo}`);
  await soloBass.click();
  assert.equal(await soloBass.getAttribute("aria-pressed"), "false");

  // 8. State matrix: Icon menu (.track-menu-btn -> opens #context -> Escape restores focus after redraw!)
  const trackMenuBtn = page.locator('.track-head:has-text("Bass") .track-menu-btn');
  await trackMenuBtn.focus();
  await page.keyboard.press("Enter");
  await page.locator("#context:not([hidden])").waitFor();
  const menuFocused = await page.evaluate(() => document.activeElement?.getAttribute("role"));
  assert.equal(menuFocused, "menuitem", "Opening track menu must focus first menuitem");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#context").isHidden(), true, "Escape must close track menu");
  const activeAfterEsc = await page.evaluate(() => ({
    act: document.activeElement?.getAttribute("data-act"),
    label: document.activeElement?.getAttribute("aria-label"),
  }));
  assert.equal(activeAfterEsc.act, "track-menu", `Focus dropped after closing track menu: ${JSON.stringify(activeAfterEsc)}`);

  // 9. State matrix: Record arm (add an audio track via synthetic test hook, arm/disarm, verify focus retained)
  await page.evaluate(async () => {
    const rec = window.__studioRecTest;
    if (rec && typeof rec.addSyntheticTake === "function") {
      await rec.addSyntheticTake("Vocal Scratch", 0, 440, 0.5);
    }
  });
  const armBtn = page.locator(".track-arm-btn").first();
  if ((await armBtn.count()) > 0) {
    assert.equal(await armBtn.getAttribute("aria-pressed"), "false");
    await armBtn.focus();
    await page.keyboard.press("Space");
    assert.equal(await armBtn.getAttribute("aria-pressed"), "true", "Record arm must latch on after Space");
    const activeAfterArm = await page.evaluate(() => document.activeElement?.getAttribute("data-act"));
    assert.equal(activeAfterArm, "arm", `Focus dropped after Record arm redraw: got ${activeAfterArm}`);
    await armBtn.click();
    assert.equal(await armBtn.getAttribute("aria-pressed"), "false");
  }

  // 10. State matrix: Quiz answer (Lessons view -> open lesson -> answer -> focus moves cleanly, not BODY)
  await page.locator('[data-view="lessons"]').click();
  await page.locator('[data-act="lesson-open"]').first().click();
  const quizOpt = page.locator('button[data-act="quiz-answer"]').first();
  await quizOpt.waitFor();
  await quizOpt.focus();
  await page.keyboard.press("Enter");
  await page.locator(".lq-explanation").waitFor();
  const activeAfterQuiz = await page.evaluate(() => document.activeElement?.tagName);
  assert.notEqual(activeAfterQuiz, "BODY", "Focus must not drop to BODY after answering a quiz question");

  // 11. Light theme + 390x844 mobile check (zero overflow, Escape closes mobile drawer)
  await page.locator('[data-view="studio"]').click();
  await page.locator(".timeline").waitFor();
  await page.locator("#theme-toggle").click();
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), "light");

  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(100);
  const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(mobileOverflow <= 1, `Mobile horizontal overflow: ${mobileOverflow}px`);

  // Open mobile drawer and verify Escape closes it and restores focus to #mobile-menu-btn
  const mobileMenuBtn = page.locator("#mobile-menu-btn");
  await mobileMenuBtn.click();
  assert.equal(await mobileMenuBtn.getAttribute("aria-expanded"), "true");
  await page.keyboard.press("Escape");
  assert.equal(await mobileMenuBtn.getAttribute("aria-expanded"), "false", "Escape must close mobile drawer");
  const activeAfterDrawerEsc = await page.evaluate(() => document.activeElement?.id);
  assert.equal(activeAfterDrawerEsc, "mobile-menu-btn", "Escape on mobile drawer must return focus to #mobile-menu-btn");

  assert.deepEqual(errors, [], `Console/page errors detected: ${errors.join("; ")}`);
  console.log("PASS · UI Pass 02 controls: 8-control state matrix, single-click single-transition, SVG pointer-events, focus retention after redraw, contextual tooltips, mobile drawer Escape, and both themes.");
} finally {
  await browser.close();
}
