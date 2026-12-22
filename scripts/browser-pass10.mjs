import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright-core");

const BASE_URL = process.env.STUDIO_URL || "http://127.0.0.1:4173/";
const SHOT_DIR = process.env.PASS10_SHOT_DIR || "/tmp/ui10-shots/after";
fs.mkdirSync(SHOT_DIR, { recursive: true });

async function main() {
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--disable-audio-output", "--autoplay-policy=no-user-gesture-required"] });
  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();
    page.on("dialog", (d) => d.accept());
    const errors = [];
    page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(`console.error: ${msg.text()}`);
    });

    await page.goto(BASE_URL, { waitUntil: "networkidle" });
    await page.waitForSelector('[data-view="melody"]');

    // Switch to Melody Builder
    await page.locator('[data-view="melody"]').first().click();
    await page.waitForSelector(".mel-workspace");
    await page.waitForSelector(".mel-editor-split");

    // 1. Load C Major Borrowed b6 example (C:4 F:4 Fm:4 C:4)
    await page.locator(".mel-examples-disclosure summary").click();
    await page.locator('[data-act="mel-load-example"][data-example="borrowed-b6-ache"]').click();
    await page.waitForSelector(".mel-note-body");

    // Collapse examples disclosure again so the hero view is clean
    await page.locator(".mel-examples-disclosure summary").click();

    // 2. Acceptance example: Compare F4 (MIDI 65) over C (step 0) vs F4 over F (step 8) in C Major
    // Clear existing notes and place F4 at step 0 (over C) and F4 at step 8 (over F) and Ab4 (68) at step 16 (over Fm)
    await page.locator('[data-act="mel-clear"]').click();
    await page.locator('.mel-cell[data-pitch="65"][data-step="0"]').click();
    await page.locator('.mel-cell[data-pitch="65"][data-step="8"]').click();
    await page.locator('.mel-cell[data-pitch="68"][data-step="16"]').click();

    // Inspect F4 over C (first note in pitch row 65)
    const notes = page.locator(".mel-note-body");
    const f4Notes = page.locator('.mel-row[data-pitch="65"] .mel-note-body');
    const ab4Notes = page.locator('.mel-row[data-pitch="68"] .mel-note-body');
    assert.equal(await notes.count(), 3, "Expected 3 placed notes (F4@0, F4@8, Ab4@16)");
    await f4Notes.nth(0).click();

    const inspC = await page.locator(".mel-inspector").innerText();
    assert.match(inspC, /F4\s*·\s*Degree 4/i, "Inspector must show F4 · Degree 4 over C");
    assert.match(inspC, /In-Key Feel/i, "Inspector must answer In-Key Feel");
    assert.match(inspC, /Over\s+I\s*\(C\)/i, "Inspector must show Over I (C)");
    assert.match(inspC, /What is this note doing in the key\?/i);
    assert.match(inspC, /What is it doing over this chord\?/i);

    // Verify hero visibility: selected note, chord lane, and BOTH inspector questions visible simultaneously in 1440x900
    const heroCheck = await page.evaluate(() => {
      const vpH = window.innerHeight;
      const vpW = window.innerWidth;
      const noteEl = document.querySelector(".mel-note.is-selected");
      const chordEl = document.querySelector(".mel-chord-block.is-selected");
      const inKeyEl = document.querySelector(".mel-inspector__block--inkey");
      const overChordEl = document.querySelector(".mel-inspector__block--chord");
      const inView = (el) => {
        if (!el) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && r.top >= 0 && r.bottom <= vpH && r.left >= 0 && r.right <= vpW;
      };
      return {
        noteInView: inView(noteEl),
        chordInView: inView(chordEl),
        inKeyInView: inView(inKeyEl),
        overChordInView: inView(overChordEl),
        overflowX: document.documentElement.scrollWidth > window.innerWidth,
      };
    });
    assert.equal(heroCheck.noteInView, true, "Selected note must be visible in 1440x900 hero viewport");
    assert.equal(heroCheck.chordInView, true, "Active chord block must be visible in 1440x900 hero viewport");
    assert.equal(heroCheck.inKeyInView, true, "In-Key Feel block must be visible in 1440x900 hero viewport");
    assert.equal(heroCheck.overChordInView, true, "Over-Chord block must be visible in 1440x900 hero viewport");
    assert.equal(heroCheck.overflowX, false, "No horizontal overflow on 1440x900 desktop");

    await page.screenshot({ path: path.join(SHOT_DIR, "melody-hero-dark-1440.png"), fullPage: false });

    // Now select F4 over F (second note) — pitch & degree stay the same, chord role changes!
    await f4Notes.nth(1).click();
    const inspF = await page.locator(".mel-inspector").innerText();
    assert.match(inspF, /F4\s*·\s*Degree 4/i, "Pitch and degree must stay F4 · Degree 4 over F");
    assert.match(inspF, /Over\s+IV\s*\(F\)/i, "Inspector must show Over IV (F)");
    assert.match(inspF, /Chord Root/i, "F over F must be Chord Root");
    assert.match(inspF, /Stabilized by chord/i, "F over F must show stabilized by chord");
    await page.screenshot({ path: path.join(SHOT_DIR, "melody-f-over-f-dark-1440.png"), fullPage: false });

    // 3. Chromatic / out-of-key pitch: Ab4 (MIDI 68) over Fm (step 16)
    await ab4Notes.nth(0).click();
    const inspAb = await page.locator(".mel-inspector").innerText();
    assert.match(inspAb, /Outside key|Chromatic/i, "Ab4 in C major must be marked Outside key / Chromatic");
    assert.match(inspAb, /Over\s+iv\s*\(Fm\)/i, "Ab4 at step 16 must show Over iv (Fm)");
    assert.match(inspAb, /Stabilized by chord/i, "Ab4 over Fm must be stabilized by chord");

    // 4. Keyboard inspection of ANY note/cell without placing a note
    const cellBefore = await page.locator(".mel-note-body").count();
    const focusCell = page.locator('.mel-cell[tabindex="0"]');
    assert.equal(await focusCell.count(), 1, "Roving tabindex must have exactly 1 tabbable .mel-cell");
    await focusCell.focus();
    await page.keyboard.press("ArrowRight");
    assert.equal(await page.locator('.mel-cell[tabindex="0"]').count(), 1, "Still exactly 1 tabbable .mel-cell after ArrowRight");
    assert.equal(await page.locator(".mel-note-body").count(), cellBefore, "Arrow navigation must not place notes");
    const inspKb = await page.locator(".mel-inspector").innerText();
    assert.match(inspKb, /In-Key Feel/i, "Keyboard arrow focus must populate inspector live");

    // 5. Focused Key Changes Chooser: grouped destinations, Pivot vs Transpose, Preview + Cancel (button & Escape)
    const groupsCount = await page.locator(".mel-keychanges__group").count();
    assert.equal(groupsCount, 3, "Key changes must be grouped into 3 families (Related, Parallel & modal, Distant & lifts)");
    await page.locator('[data-act="mel-mod-mode"][data-mode="pivot"]').click();
    await page.locator('[data-act="mel-preview-mod"]').first().click();
    await page.waitForSelector(".mel-mod-preview--pivot");
    const pvText = await page.locator(".mel-mod-preview").innerText();
    assert.match(pvText, /→/, "Preview must show Source → Destination");
    assert.match(pvText, /Stays put/i, "Preview must state plainly what stays put");

    // Cancel via Escape — verify key unchanged
    await page.keyboard.press("Escape");
    assert.equal(await page.locator(".mel-mod-preview").count(), 0, "Escape must cancel modulation preview");
    assert.equal(await page.inputValue("#mel-key"), "C", "Key must remain C after canceled modulation");

    // Switch to Transpose project preview & cancel via Cancel button
    await page.locator('[data-act="mel-mod-mode"][data-mode="transpose"]').click();
    await page.locator('[data-act="mel-preview-mod"][data-preview-mod="lift-whole-step"]').click();
    await page.waitForSelector(".mel-mod-preview--transpose");
    await page.locator('[data-act="mel-cancel-mod"]').click();
    assert.equal(await page.locator(".mel-mod-preview").count(), 0, "Cancel button must dismiss modulation preview");
    assert.equal(await page.inputValue("#mel-key"), "C", "Key must remain C after Cancel button");

    // 6. Explicit Send to Studio Track (append-only, never replacing takes)
    const sendText = await page.locator('[data-act="mel-commit-studio"]').innerText();
    assert.match(sendText, /Melody \d+/i, "Send button must explicitly name the new track destination");
    await page.locator('[data-act="mel-commit-studio"]').click();
    const afterCommitSendText = await page.locator('[data-act="mel-commit-studio"]').innerText();
    assert.notEqual(afterCommitSendText, sendText, "Next destination track name should increment after commit");

    // 7. Save, reload & verify melody draft persistence
    await page.keyboard.press("Control+s");
    await page.waitForTimeout(400);
    await page.reload({ waitUntil: "networkidle" });
    await page.locator('[data-view="melody"]').first().click();
    await page.waitForSelector(".mel-note-body");
    assert.equal(await page.locator(".mel-note-body").count(), 3, "Melody draft notes must survive reload");

    // 8. Minor mode check
    await page.selectOption("#mel-mode", "minor");
    await page.waitForSelector(".mel-feel-card");
    const minorStrip = await page.locator(".mel-feel-strip").innerText();
    assert.match(minorStrip, /E♭|Eb|A♭|Ab|B♭|Bb/, "Minor mode must show flat degree spellings");

    // 9. Studio harmony edit round-trip + Long chord symbols check
    const activeSecClipId = await page.inputValue("#mel-section");
    await page.locator('[data-view="studio"]').first().click();
    await page.locator(`.clip[data-clip="${activeSecClipId}"]`).click();
    await page.waitForSelector("#chord-draft");
    await page.fill("#chord-draft", "Cmaj9/G:4 F#m7b5/C:4 Dm9/A:4 Gsus4/D:4");
    await page.locator('[data-act="apply-chords"]').click();
    await page.locator('[data-view="melody"]').first().click();
    await page.waitForSelector(".mel-chord-symbol");
    const longChordText = await page.locator(".mel-chord-strip").innerText();
    assert.match(longChordText, /Cmaj9\/G/, "Studio harmony edit must sync into Melody Builder chord lane");
    const longChordOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    assert.equal(longChordOverflow, false, "Long chord symbols must not cause horizontal page overflow");

    // 10. Warm Light theme check + screenshots (Hero + Key Changes preview)
    await page.locator("#theme-toggle").click();
    await page.waitForFunction(() => document.documentElement.dataset.theme === "light");
    await page.locator(".mel-note-body").first().click();
    await page.screenshot({ path: path.join(SHOT_DIR, "melody-light-1440.png"), fullPage: false });

    await page.locator('[data-act="mel-preview-mod"]').first().click();
    await page.waitForSelector(".mel-mod-preview");
    await page.locator(".mel-keychanges").scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(SHOT_DIR, "melody-keychanges-light-1440.png"), fullPage: false });
    await page.locator('[data-act="mel-cancel-mod"]').click();

    // 11. Empty song (no Studio chord clips) check
    await page.locator("#theme-toggle").click(); // back to dark
    await page.locator('[data-view="studio"]').first().click();
    await page.locator('[data-act="new"]').first().click();
    await page.locator('[data-view="melody"]').first().click();
    await page.waitForSelector(".mel-workspace");
    // Ensure a blank song with default/empty chords renders cleanly without errors
    const emptyHeader = await page.locator(".mel-toolbar").innerText();
    assert.ok(emptyHeader.length > 0, "Empty song renders Melody toolbar cleanly");

    // 12. Mobile 390x844 check: sticky pitch/chord gutter, non-overlapping dismissible inspector, focus & scroll restore
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(150);
    await page.locator('.mel-cell[data-step="0"]').first().click();
    await page.waitForSelector(".mel-inspector--active");

    const mobileMetrics = await page.evaluate(() => {
      const main = document.querySelector("main");
      const scrollEl = document.querySelector(".mel-grid-scroll");
      if (scrollEl) scrollEl.scrollLeft = 140;
      const gutterRect = document.querySelector(".mel-gutter-row")?.getBoundingClientRect();
      const scrollRect = scrollEl?.getBoundingClientRect();
      const noteRect = document.querySelector(".mel-note.is-selected")?.getBoundingClientRect();
      const inspRect = document.querySelector(".mel-inspector")?.getBoundingClientRect();
      const overlaps =
        noteRect && inspRect
          ? !(inspRect.top >= noteRect.bottom - 1 || inspRect.bottom <= noteRect.top + 1)
          : false;
      return {
        docOverflow: document.documentElement.scrollWidth > window.innerWidth,
        mainOverflow: main ? main.scrollWidth > main.clientWidth : false,
        gutterPinned: gutterRect && scrollRect ? Math.abs(gutterRect.left - scrollRect.left) <= 3 : false,
        inspectorCoversNote: overlaps,
      };
    });
    assert.equal(mobileMetrics.docOverflow, false, "Mobile 390px must have zero document horizontal overflow");
    assert.equal(mobileMetrics.mainOverflow, false, "Mobile 390px must have zero main horizontal overflow");
    assert.equal(mobileMetrics.gutterPinned, true, "Mobile 390px pitch gutter must stay sticky while scrolling grid");
    assert.equal(mobileMetrics.inspectorCoversNote, false, "Mobile inspector must not cover the selected note cell");

    await page.screenshot({ path: path.join(SHOT_DIR, "melody-mobile-dark-390.png"), fullPage: false });

    // Dismiss mobile inspector and verify focus & scroll restore
    const dismissBtn = page.locator('[data-act="mel-dismiss-inspector"]');
    await dismissBtn.scrollIntoViewIfNeeded();
    const preDismissY = await page.evaluate(() => window.scrollY);
    await dismissBtn.click();
    const postDismiss = await page.evaluate(() => ({
      hidden: getComputedStyle(document.querySelector(".mel-inspector")).display === "none",
      scrollY: window.scrollY,
      activeTag: document.activeElement?.className || "",
    }));
    assert.equal(postDismiss.hidden, true, "Mobile dismiss button must hide inspector");
    assert.ok(Math.abs(postDismiss.scrollY - preDismissY) <= 4, "Dismissing mobile inspector must preserve scroll position");
    assert.match(postDismiss.activeTag, /mel-note-body|mel-cell/, "Dismissing mobile inspector must restore focus to note or cell");

    // Re-open inspector in Warm Light on mobile and capture screenshot
    await page.evaluate(() => document.getElementById("theme-toggle")?.click());
    await page.waitForFunction(() => document.documentElement.dataset.theme === "light");
    await page.locator(".mel-note-body").first().click();
    await page.screenshot({ path: path.join(SHOT_DIR, "melody-mobile-light-390.png"), fullPage: false });

    assert.deepEqual(errors, [], `Expected zero console/page errors, got: ${errors.join("; ")}`);
    console.log("PASS 10 browser verification PASSED (all assertions + 6 screenshots)");
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
