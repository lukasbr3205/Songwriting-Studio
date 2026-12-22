import { headerAction } from "./header-actions.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright-core");

const base = new URL(process.argv[2] ?? "http://127.0.0.1:4173/");
assert.ok(["127.0.0.1", "localhost", "[::1]"].includes(base.hostname), "Use a local preview.");

const screenshotDir = process.env.STEP09_SHOT_DIR || "/tmp";
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--disable-audio-output"] });

try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));

  const fits = async (label) => {
    const ok = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 2,
    );
    assert.ok(ok, `Horizontal overflow at ${label}`);
  };

  await page.goto(base.href);
  await page.locator(".timeline").waitFor();

  // 1. Lessons navigation, path cards, filters, jump-ahead & return, quiet pauseable timer
  await page.locator("[data-view=lessons]").click();
  await page.locator(".pl-path-card").first().waitFor();
  assert.equal(await page.locator(".pl-path-card").count(), 6, "All 6 paths shown");
  assert.equal(await page.locator(".lesson-card").count(), 60, "All 60 lessons listed");
  await fits("desktop lessons library");
  await page.screenshot({ path: `${screenshotDir}/step09-desktop-lessons.png`, fullPage: false });

  // Filter by difficulty + instrument
  await page.selectOption("#lesson-difficulty", "Foundation");
  await page.selectOption("#lesson-instrument", "Guitar");
  const filteredCount = await page.locator(".lesson-card").count();
  assert.ok(filteredCount > 0 && filteredCount < 60, "Filters narrow lessons");
  await page.selectOption("#lesson-difficulty", "All");
  await page.selectOption("#lesson-instrument", "All");
  assert.equal(await page.locator(".lesson-card").count(), 60);

  // Jump ahead and return
  await page.locator("[data-act=pl-jump-ahead]").click();
  assert.equal(await page.locator("main h1").textContent(), "Finish a small demo");
  await page.locator("[data-act=pl-return-jump]").click();
  assert.notEqual(await page.locator("main h1").textContent(), "Finish a small demo");
  await page.locator("[data-act=lesson-back]").click();

  // 2. Complete 1 interactive exercise in EACH of the 6 paths
  // (a) Melody: motif
  await page.locator('[data-act="lesson-open"][data-lesson="motif"]').click();
  await page.selectOption('[data-pl-melody-step="2"]', "67");
  await page.locator('[data-act="pl-ex-check"]').click();
  assert.match(await page.locator(".pl-ex-feedback.is-pass").textContent(), /Opening kept intact/);

  // Quiet pauseable timer check
  await page.locator('[data-act="timer"]').click();
  assert.equal(await page.locator('[data-act="timer"]').textContent(), "Reset timer");
  await page.locator('[data-act="timer-pause"]').click();
  assert.equal(await page.locator('[data-act="timer-pause"]').textContent(), "Resume");
  await page.locator('[data-act="lesson-back"]').click();

  // (b) Harmony: held
  await page.locator('[data-act="lesson-open"][data-lesson="major"]').click();
  await page.locator('[data-act="pl-harmony-bass"][data-bass="A"]').click();
  await page.locator('[data-act="pl-ex-check"]').click();
  assert.match(await page.locator(".pl-ex-feedback.is-pass").textContent(), /Am7/);

  // 3. Isolated practice import preview: Cancel leaves project untouched, Append + 1 Undo reverses, Scratch isolates
  await page.locator('[data-act="lesson-example"]').click();
  await page.locator(".pl-preview-modal").waitFor();
  await page.locator('[data-act="pl-import-cancel"]').click();
  assert.equal(await page.locator(".pl-preview-modal").count(), 0);
  await page.locator("[data-view=studio]").click();
  const initialClips = await page.locator(".clip").count();

  // Append and reverse with 1 Undo
  await page.locator("[data-view=lessons]").click();
  await page.locator('[data-act="lesson-example"]').click();
  await page.locator('[data-act="pl-import-append"]').click();
  await page.locator(".timeline").waitFor();
  const afterAppendClips = await page.locator(".clip").count();
  assert.equal(afterAppendClips, initialClips + 1, "Appended 1 practice clip");
  await page.locator(".pl-studio-return").waitFor();
  await page.locator("[data-act=undo]").click();
  assert.equal(await page.locator(".clip").count(), initialClips, "1 Undo reversed practice insertion");

  // Back to lesson & Scratch project
  await page.locator('[data-act="pl-back-to-lesson"]').click();
  assert.equal(await page.locator("main h1").textContent(), "Build your own progression");
  await page.locator('[data-act="lesson-example"]').click();
  await page.locator('[data-act="pl-import-scratch"]').click();
  await page.locator(".timeline").waitFor();
  await page.locator('[data-act="pl-back-to-lesson"]').click();

  // 4. Keyboard-only quiz on Lessons view + verify quiz alone does NOT mark assignment complete
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press("1");
    await page.locator(".lq-explanation").waitFor();
    assert.match(await page.locator(".lq-option").first().getAttribute("class"), /is-(?:correct|wrong)/, "Key 1 selects displayed A");
    assert.equal(await page.locator(".lq-option.is-wrong").evaluateAll(els => els.some(el => el.previousElementSibling?.matches(".lq-option"))), false);
    await page.keyboard.press("Enter");
  }
  await page.locator(".lq-summary__headline").waitFor();
  const quizBadgeDone = await page.locator('.pl-state-pill[data-state="quiz"].is-done').count();
  const assignBadgeDone = await page.locator('.pl-state-pill[data-state="assignment"].is-done').count();
  assert.equal(quizBadgeDone, 1, "Quiz state marked done");
  assert.equal(assignBadgeDone, 0, "Perfect/completed quiz must NOT mark original assignment complete");

  // Save durable project link & reflection + verify reload persistence
  await page.fill("#lesson-notes", "Am7 under E-G-A-G opened up my chorus.");
  await page.locator('[data-act="assignment"]').click();
  assert.equal(await page.locator('.pl-state-pill[data-state="assignment"].is-done').count(), 1);
  assert.ok((await page.locator(".pl-link-item").count()) >= 1);

  // Verify Songwriting Notebook view in Songbook
  await page.locator("[data-view=journal]").click();
  await page.locator(".nb-overview").waitFor();
  assert.match(await page.locator(".nb-overview").textContent(), /Build your own progression/);
  await page.locator('[data-act="nb-group"][data-group="lesson"]').click();

  // Reload persistence check
  await page.reload();
  await page.locator(".timeline").waitFor();
  await page.locator("[data-view=lessons]").click();
  await page.locator(".pl-resume-card").waitFor();
  await page.locator('[data-act="pl-resume-exercise"]').click();
  assert.equal(await page.locator('.pl-state-pill[data-state="assignment"].is-done').count(), 1);
  assert.ok((await page.locator(".pl-link-item").count()) >= 1);

  // Keyboard-only quiz on notes.html surface
  const notesHref = await page.locator("a[href*='notes.html']").getAttribute("href");
  const notesPage = await ctx.newPage();
  notesPage.on("pageerror", (e) => errors.push("notes.html: " + e.message));
  await notesPage.goto(new URL(notesHref, base).href);
  await notesPage.locator(".lesson-quiz-wrap .lq-option").first().focus();
  for (let i = 0; i < 12; i++) {
    await notesPage.keyboard.press("1");
    await notesPage.locator(".lq-explanation").waitFor();
    assert.match(await notesPage.locator(".lq-option").first().getAttribute("class"), /is-(?:correct|wrong)/, "Key 1 selects displayed A");
    assert.equal(await notesPage.locator(".lq-option.is-wrong").evaluateAll(els => els.some(el => el.previousElementSibling?.matches(".lq-option"))), false);
    await notesPage.keyboard.press("Enter");
  }
  await notesPage.locator(".lq-summary__headline").waitFor();
  await notesPage.close();

  await page.locator('[data-act="lesson-back"]').click();

  // (c) Guitar: voicing
  await page.locator('[data-act="lesson-open"][data-lesson="voicelead"]').click();
  await page.locator('[data-act="pl-guitar-pick"][data-voicing="Am7-open"]').click();
  await page.locator('[data-act="pl-ex-check"]').click();
  assert.match(await page.locator(".pl-ex-feedback.is-pass").textContent(), /moves only 1 finger/);
  await page.locator('[data-act="lesson-back"]').click();

  // (d) Voice & ear: pitch (simulate missing mic permission -> graceful fallback without penalty)
  await page.locator('[data-act="lesson-open"][data-lesson="pitch"]').click();
  await page.evaluate(() => {
    if (navigator.mediaDevices) {
      navigator.mediaDevices.getUserMedia = async () => {
        throw new DOMException("Denied", "NotAllowedError");
      };
    }
  });
  await page.locator('[data-act="pl-voice-mic"]').click();
  assert.match(await page.locator(".pl-ex-feedback").textContent(), /declined|unavailable/i);
  await page.locator('[data-act="pl-voice-octave"][data-octave="-12"]').click();
  await page.locator('[data-act="pl-voice-verify"][data-role="third"]').click();
  assert.match(await page.locator(".pl-ex-feedback.is-pass").textContent(), /Matched Major 3rd/);
  await page.locator('[data-act="lesson-back"]').click();

  // (e) Lyrics: prosody
  await page.locator('[data-act="lesson-open"][data-lesson="prosody"]').click();
  for (const idx of [0, 4, 8, 9]) {
    await page.locator(`[data-act="pl-lyric-syl"][data-index="${idx}"]`).click();
  }
  await page.locator('[data-act="pl-ex-check"]').click();
  assert.match(await page.locator(".pl-ex-feedback.is-pass").textContent(), /Strong natural prosody/);
  await page.locator('[data-act="lesson-back"]').click();

  // (f) Production: mix
  await page.locator('[data-act="lesson-open"][data-lesson="mix"]').click();
  await page.locator('[data-act="pl-prod-pick"][data-change="bass-cut"]').click();
  await page.locator('[data-act="pl-ex-check"]').click();
  assert.match(await page.locator(".pl-ex-feedback.is-pass").textContent(), /Bass register dropped out/);
  await page.locator('[data-act="lesson-back"]').click();

  // 5. Functional Ear Trainer: non-leak check, cadence preview, context/target replay, minor+chromatics, targeted review, missing mic
  await page.locator("[data-view=ear]").click();
  await page.locator("[data-act=ear-mode][data-mode=functional]").click();
  await page.locator(".fet-panel").waitFor();

  // Screen-reader / DOM non-leak check BEFORE answering
  const preText = await page.locator(".fet-panel").textContent();
  assert.equal(await page.locator(".fet-feel-popup").count(), 0, "No feel popup before guess");
  assert.ok(!/You picked|Correct —/.test(preText ?? ""), "No verdict leaked before guess");

  // Preview cadence, replay context, replay note, missing mic sing-back
  await page.locator('[data-act="fet-preview-cadence"]').click();
  await page.locator('[data-act="fet-play-context"]').click();
  await page.locator('[data-act="fet-play-note"]').click();
  await page.locator('[data-act="fet-sing-back"]').click();
  assert.match(await page.locator(".fet-sing-status").textContent(), /declined|unavailable/i);

  // Switch to Minor + custom chromatics and answer a question
  await page.locator('[data-act="fet-mode"][data-mode="minor"]').click();
  await page.locator('[data-act="fet-toggle-common-chromatics"]').click();
  await page.keyboard.press("1");
  await page.locator(".fet-feel-popup").waitFor();
  await page.screenshot({ path: `${screenshotDir}/step09-desktop-ear.png`, fullPage: false });

  // Start 6-question targeted review and reset history
  await page.locator('[data-act="fet-targeted-review"]').click();
  assert.match(await page.locator(".fet-question-count").textContent(), /1 \/ 6/);
  await page.locator('[data-act="fet-reset-history"]').click();

  // 6. Simulated localStorage failure resilience (zero uncaught errors)
  await page.evaluate(() => {
    Storage.prototype.setItem = () => { throw new Error("QuotaExceededError"); };
  });
  await page.locator("[data-view=lessons]").click();
  await page.locator('[data-act="lesson-open"][data-lesson="motif"]').click();
  await page.locator('[data-act="pl-toggle-reading"]').click();
  await page.locator('[data-act="lesson-back"]').click();
  await page.locator(".pl-storage-warning").waitFor();

  // 7. Mobile 390px visual & overflow audit
  const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mobile = await mobileCtx.newPage();
  mobile.on("pageerror", (e) => errors.push("mobile: " + e.message));
  await mobile.goto(base.href);
  await headerAction(mobile, "[data-view=lessons]");
  await mobile.locator(".pl-path-card").first().waitFor();
  const mobileLessonsOk = await mobile.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth + 2,
  );
  assert.ok(mobileLessonsOk, "No horizontal overflow on 390px lessons");
  await mobile.screenshot({ path: `${screenshotDir}/step09-mobile-lessons.png`, fullPage: false });

  await mobile.locator('[data-act="lesson-open"][data-lesson="held"]').click();
  await mobile.locator(".pl-exercise-card").waitFor();
  const mobileExOk = await mobile.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth + 2,
  );
  assert.ok(mobileExOk, "No horizontal overflow on 390px exercise view");
  await mobile.screenshot({ path: `${screenshotDir}/step09-mobile-exercise.png`, fullPage: false });

  await headerAction(mobile, "[data-view=ear]");
  await mobile.locator("[data-act=ear-mode][data-mode=functional]").click();
  await mobile.locator(".fet-panel").waitFor();
  const mobileEarOk = await mobile.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth + 2,
  );
  assert.ok(mobileEarOk, "No horizontal overflow on 390px functional ear");
  await mobile.screenshot({ path: `${screenshotDir}/step09-mobile-ear.png`, fullPage: false });
  await mobileCtx.close();

  assert.deepEqual(errors, [], "Unexpected browser page errors: " + errors.join("; "));
  console.log("browser-learning-flow.mjs: PASS (all 6 paths, keyboard quizzes, isolated preview/undo/scratch, reload persistence, ear non-leak/coaching/review, missing mic, localStorage failure, desktop+390px screenshots)");
} finally {
  await browser.close();
}
