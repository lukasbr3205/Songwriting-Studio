import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright-core";

const BASE = process.env.PASS09_BASE || "http://127.0.0.1:4173";
const SHOT_DIR = process.env.PASS09_SHOT_DIR || "/tmp/ui09-shots/after";

await mkdir(SHOT_DIR, { recursive: true });

const browser = await chromium.launch({
  channel: "chrome",
  args: ["--disable-audio-output", "--autoplay-policy=no-user-gesture-required"],
});

const errors = [];

try {
  // ---- Desktop 1440x900 @ 2x ----
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
    acceptDownloads: true,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push("console.error: " + m.text());
  });

  await page.goto(`${BASE}/index.html`, { waitUntil: "networkidle" });
  await page.locator(".timeline").waitFor();

  const waitAudio = () =>
    page.waitForFunction(() => {
      const m = document.querySelector("#master-meter");
      return m && m.value > 0.001;
    });

  // 1. Open Smart Search and test "John Mayer Gravity"
  await page.click(".ss-trigger-btn");
  await page.locator("#smart-search-modal.is-open").waitFor();
  await page.fill("#smart-search-input", "John Mayer Gravity");
  await page.waitForTimeout(120);

  // Verify target track is prominently shown
  const targetText = await page.locator("#smart-search-modal .ss-target-track").innerText();
  assert.match(targetText, /Target:/i);
  assert.match(targetText, /Warm pad/i);

  // Verify >= 5 scannable rows visible inside list pane at 1440x900
  const listMetrics = await page.evaluate(() => {
    const pane = document.querySelector("#smart-search-modal .ss-list-pane");
    const pr = pane.getBoundingClientRect();
    const rows = Array.from(pane.querySelectorAll(".ss-row"));
    let visibleCount = 0;
    let nestedInteractive = 0;
    for (const r of rows) {
      const rr = r.getBoundingClientRect();
      if (rr.top >= pr.top - 2 && rr.bottom <= pr.bottom + 8) visibleCount += 1;
      const selBtn = r.querySelector(".ss-row-select");
      if (selBtn) {
        nestedInteractive += selBtn.querySelectorAll("button, a, input, select").length;
      }
    }
    return { total: rows.length, visibleCount, nestedInteractive };
  });
  assert.ok(
    listMetrics.visibleCount >= 5,
    `Expected >= 5 scannable matches visible at 1440x900, got ${listMetrics.visibleCount} of ${listMetrics.total}`,
  );
  assert.equal(listMetrics.nestedInteractive, 0, "Row select buttons must have zero nested interactive descendants");

  // Verify structured signal chain and explicit action buttons in detail pane
  const detailText = await page.locator("#smart-search-modal .ss-detail-pane").innerText();
  assert.match(detailText, /Instrument/i);
  assert.match(detailText, /Amp/i);
  assert.match(detailText, /Effects/i);
  assert.match(detailText, /Apply to Warm pad/i);
  assert.match(detailText, /Create track/i);
  assert.match(detailText, /Load chords/i);

  // Verify disclosure toggle works
  const disclosure = page.locator("#smart-search-modal .ss-disclosure");
  assert.equal(await disclosure.getAttribute("open"), null);
  await page.click("#smart-search-modal .ss-disclosure-summary");
  assert.notEqual(await disclosure.getAttribute("open"), null);
  await page.click("#smart-search-modal .ss-disclosure-summary");

  // Capture Dark Desktop Smart Search screenshot
  await page.screenshot({ path: `${SHOT_DIR}/search-gravity-dark-1440.png` });

  // 2. Audition safety: sound plays AND leaves song untouched
  const beforeTimeline = await page.locator(".timeline").innerText();
  await page.click('#smart-search-modal [data-act="ss-audition"][data-recipe="john-mayer-gravity"]');
  await waitAudio();
  const afterAuditionTimeline = await page.locator(".timeline").innerText();
  assert.equal(afterAuditionTimeline, beforeTimeline, "Auditioning must not alter the arrangement or active track");

  // 3. Space in query input inserts space cleanly (no playback hijack)
  await page.focus("#smart-search-input");
  await page.keyboard.press("End");
  await page.keyboard.press("Space");
  const valAfterSpace = await page.inputValue("#smart-search-input");
  assert.ok(valAfterSpace.endsWith(" "), "Space in search input must type a space");

  // 4. ArrowDown / ArrowUp moves selection without auto-applying
  const firstSelected = await page.locator('#smart-search-modal .ss-row-select[aria-current="true"]').getAttribute("data-ss-key");
  await page.keyboard.press("ArrowDown");
  const secondSelected = await page.locator('#smart-search-modal .ss-row-select[aria-current="true"]').getAttribute("data-ss-key");
  assert.notEqual(secondSelected, firstSelected, "ArrowDown should move selection to next result");
  assert.ok(await page.locator("#smart-search-modal.is-open").isVisible(), "ArrowDown must not auto-apply or close modal");
  await page.keyboard.press("ArrowUp");
  const backSelected = await page.locator('#smart-search-modal .ss-row-select[aria-current="true"]').getAttribute("data-ss-key");
  assert.equal(backSelected, firstSelected, "ArrowUp should return selection to first result");

  // 5. Misspelling, empty string, unmatched string, rapid repeated searches
  await page.fill("#smart-search-input", "John Mayr Gravit");
  await page.waitForTimeout(80);
  assert.ok((await page.locator("#smart-search-modal .ss-row").count()) > 0, "Misspelling should still return matches");

  await page.fill("#smart-search-input", "");
  await page.waitForTimeout(80);
  assert.ok(await page.locator("#smart-search-modal .ss-prompts").isVisible(), "Empty query should show quick prompts");

  await page.fill("#smart-search-input", "zzqx-nonexistent-999");
  await page.waitForTimeout(80);
  assert.ok(await page.locator("#smart-search-modal .ss-empty").isVisible(), "Unmatched query should show empty state");

  // Rapid repeated searches + category filter sweep across all 5 result kinds
  for (const q of ["piano", "compressor", "melody", "guitar", "John Mayer Gravity"]) {
    await page.fill("#smart-search-input", q);
  }
  await page.fill("#smart-search-input", "melody");
  await page.waitForTimeout(80);
  assert.ok((await page.locator('[data-act="ss-open-lesson"]').count()) > 0, 'Query "melody" must show lesson action');

  for (const filter of ["recipe", "instrument", "lesson", "session", "guide", "all"]) {
    await page.click(`#smart-search-modal [data-act="ss-filter"][data-filter="${filter}"]`);
    const pressed = await page.locator(`#smart-search-modal [data-act="ss-filter"][data-filter="${filter}"]`).getAttribute("aria-pressed");
    assert.equal(pressed, "true", `Filter ${filter} should be active`);
  }

  // 6. Escape closes modal and restores focus to trigger
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#smart-search-modal.is-open").count(), 0);
  assert.equal(await page.locator(".ss-trigger-btn:focus").count(), 1, "Closing Smart Search must restore focus to trigger");

  // 7. Apply John Mayer Gravity to Warm pad via Ctrl+K and verify track FX/instrument updated
  await page.keyboard.press("Control+k");
  await page.locator("#smart-search-modal.is-open").waitFor();
  await page.fill("#smart-search-input", "John Mayer Gravity");
  await page.click('#smart-search-modal [data-act="ss-apply-recipe"][data-recipe="john-mayer-gravity"]');
  assert.equal(await page.locator("#smart-search-modal.is-open").count(), 0);
  const appliedTrack = await page.evaluate(() => {
    const proj = window.__studioMixTest.getProject();
    return proj.tracks.find((t) => /warm pad/i.test(t.name));
  });
  assert.ok(appliedTrack, "Warm pad track should exist");
  assert.equal(appliedTrack.instrument, "guitar-strat-neck", "Gravity rig should set instrument on Warm pad");
  assert.equal(appliedTrack.fx?.amp, "clean-twin", "Gravity rig should set Clean Twin amp on Warm pad");
  assert.equal(appliedTrack.fx?.compression, 32, "Gravity rig should set compression=32 on Warm pad");

  // 8. Sound Browser verification
  await page.click('[data-name="Sounds"]');
  await page.locator(".sound-browser .sb-grid").waitFor();
  assert.ok((await page.locator(".sb-card").count()) >= 91, "Sound Browser must list >= 91 instruments");
  const sbTarget = await page.locator(".sound-browser .sb-track-chip").innerText();
  assert.match(sbTarget, /Target:/i);
  assert.match(sbTarget, /Warm pad/i);

  // Verify title sits beside star (not shoved right)
  const titleGap = await page.evaluate(() => {
    const row = document.querySelector(".sb-card-title-row");
    const star = row.querySelector(".sb-fav-btn").getBoundingClientRect();
    const title = row.querySelector(".sb-card-title").getBoundingClientRect();
    return title.left - star.right;
  });
  assert.ok(titleGap >= 0 && titleGap < 24, `Expected title adjacent to star, got gap=${titleGap}px`);

  // Capture Dark Desktop Sound Browser screenshot
  await page.screenshot({ path: `${SHOT_DIR}/sounds-dark-1440.png` });

  // Filter "felt", audition, and clear via explicit clear button
  await page.fill("#sound-browser-search", "felt");
  assert.ok((await page.locator(".sb-card").count()) < 91);
  await page.click(".sb-card .sb-btn-audition");
  await waitAudio();
  await page.click('[data-act="sb-clear-search"]');
  assert.equal(await page.inputValue("#sound-browser-search"), "");

  // Favorites filter bug check: favorite first piano, switch category to Drums, click Favorites -> still shown!
  await page.click('[data-act="sb-category"][data-category="Pianos & Keys"]');
  const favInst = await page.locator('.sb-card [data-act="sb-favorite"]').first().getAttribute("data-instrument");
  await page.locator('.sb-card [data-act="sb-favorite"]').first().click();
  await page.click('[data-act="sb-category"][data-category="Drums"]');
  await page.click('[data-act="sb-filter-favs"]');
  assert.ok(
    (await page.locator(`.sb-card[data-instrument-card="${favInst}"]`).count()) === 1,
    "Favorites filter must show favorited item regardless of previous category",
  );
  await page.click('[data-act="sb-category"][data-category="All"]');

  // A/B compare check
  await page.locator('.sb-card [data-act="sb-ab-start"]').first().click();
  await page.locator(".sb-ab-bar").waitFor();
  const abText = await page.locator(".sb-ab-bar").innerText();
  assert.match(abText, /Apply B to Warm pad|Create track with B/i);
  await page.click('[data-act="sb-ab-cancel"]');
  assert.equal(await page.locator(".sb-ab-bar").count(), 0);

  // 9. Warm Light Theme desktop screenshots
  await page.click("#theme-toggle");
  await page.waitForTimeout(100);
  assert.equal(await page.getAttribute("html", "data-theme"), "light");
  await page.screenshot({ path: `${SHOT_DIR}/sounds-light-1440.png` });

  await page.click(".ss-trigger-btn");
  await page.locator("#smart-search-modal.is-open").waitFor();
  await page.fill("#smart-search-input", "John Mayer Gravity");
  await page.waitForTimeout(100);
  await page.screenshot({ path: `${SHOT_DIR}/search-gravity-light-1440.png` });
  await page.keyboard.press("Escape");
  await context.close();

  // ---- Mobile 390x844 @ 2x ----
  const mCtx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  });
  const mPage = await mCtx.newPage();
  mPage.setDefaultTimeout(8000);
  mPage.on("pageerror", (e) => errors.push("mobile pageerror: " + e.message));
  mPage.on("console", (m) => {
    if (m.type() === "error") errors.push("mobile console.error: " + m.text());
  });

  await mPage.goto(`${BASE}/index.html`, { waitUntil: "networkidle" });
  await mPage.locator(".timeline").waitFor();

  // Mobile Smart Search
  await mPage.click(".ss-trigger-btn");
  await mPage.locator("#smart-search-modal.is-open").waitFor();
  await mPage.fill("#smart-search-input", "John Mayer Gravity");
  await mPage.waitForTimeout(120);
  const mobileSsOverflow = await mPage.evaluate(() => ({
    docOverflow: document.documentElement.scrollWidth - window.innerWidth,
    btnHeight: document.querySelector("#smart-search-modal .ss-detail-actions .ss-btn")?.getBoundingClientRect().height ?? 0,
  }));
  assert.ok(mobileSsOverflow.docOverflow <= 0, `Mobile Smart Search horizontal overflow: ${mobileSsOverflow.docOverflow}px`);
  assert.ok(mobileSsOverflow.btnHeight >= 40, `Expected >=40px mobile touch target, got ${mobileSsOverflow.btnHeight}px`);
  await mPage.screenshot({ path: `${SHOT_DIR}/search-gravity-dark-390.png` });

  // Mobile Light Smart Search
  await mPage.keyboard.press("Escape");
  if (!(await mPage.locator("#theme-toggle").isVisible())) {
    await mPage.click("#mobile-menu-btn");
  }
  await mPage.click("#theme-toggle");
  await mPage.click(".ss-trigger-btn");
  await mPage.locator("#smart-search-modal.is-open").waitFor();
  await mPage.fill("#smart-search-input", "John Mayer Gravity");
  await mPage.waitForTimeout(100);
  await mPage.screenshot({ path: `${SHOT_DIR}/search-gravity-light-390.png` });
  await mPage.keyboard.press("Escape");

  // Mobile Sound Browser (dark)
  await mPage.click("#theme-toggle");
  await mPage.click('[data-name="Sounds"]');
  await mPage.locator(".sound-browser .sb-grid").waitFor();
  await mPage.waitForTimeout(100);
  const mobileSb = await mPage.evaluate(() => ({
    docOverflow: document.documentElement.scrollWidth - window.innerWidth,
    btnHeight: document.querySelector(".sb-card-actions .sb-btn")?.getBoundingClientRect().height ?? 0,
  }));
  assert.ok(mobileSb.docOverflow <= 0, `Mobile Sound Browser horizontal overflow: ${mobileSb.docOverflow}px`);
  assert.ok(mobileSb.btnHeight >= 40, `Expected >=40px mobile sound card button, got ${mobileSb.btnHeight}px`);
  await mPage.screenshot({ path: `${SHOT_DIR}/sounds-dark-390.png` });

  await mCtx.close();
  assert.deepEqual(errors, [], `Console/page errors encountered: ${errors.join("; ")}`);
  console.log(
    `PASS · Pass 09 browser suite (${listMetrics.visibleCount} visible matches at 1440x900, 0 nested interactive buttons, keyboard/audition/apply/focus/favorites/AB/mobile verified, 7 screenshots saved to ${SHOT_DIR}).`,
  );
} finally {
  await browser.close();
}
