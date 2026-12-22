import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright-core");

const dist = path.resolve("dist");
const shotsDir = process.env.SHOTS_DIR || "/tmp/ui11-shots/after";
fs.mkdirSync(shotsDir, { recursive: true });

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".json": "application/json",
};

const server = http.createServer((req, res) => {
  const cleanUrl = (req.url || "/").split("?")[0];
  let filePath = path.join(dist, cleanUrl === "/" ? "index.html" : cleanUrl);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(dist, "index.html");
  }
  const ext = path.extname(filePath);
  res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const port = server.address().port;
const baseUrl = `http://127.0.0.1:${port}`;

const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--disable-audio-output"] });

try {
  // 1. Desktop Light 1440x900 pass
  const desktopCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await desktopCtx.newPage();
  const consoleErrors = [];
  page.on("pageerror", (e) => consoleErrors.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });

  await page.goto(baseUrl, { waitUntil: "networkidle" });
  const currentTheme = await page.evaluate(() => document.documentElement.getAttribute("data-theme"));
  if (currentTheme !== "light") {
    await page.click("#theme-toggle");
  }
  await page.waitForFunction(() => document.documentElement.getAttribute("data-theme") === "light");

  // Open Lessons -> "One note, many harmonies" (held)
  await page.click('[data-view="lessons"]');
  await page.waitForSelector('[data-act="lesson-open"][data-lesson="held"]');
  await page.click('[data-act="lesson-open"][data-lesson="held"]');
  await page.waitForSelector(".pl-lesson-meta");

  // Verify common grid alignment: pl-lesson-meta aligns with h1 & lesson-quote
  const alignCheck = await page.evaluate(() => {
    const h1 = document.querySelector("main#main.lessons > h1")?.getBoundingClientRect();
    const meta = document.querySelector("main#main.lessons > .pl-lesson-meta")?.getBoundingClientRect();
    const quote = document.querySelector("main#main.lessons > .lesson-quote")?.getBoundingClientRect();
    const quiz = document.querySelector("main#main.lessons > .lesson-quiz-wrap")?.getBoundingClientRect();
    const overflow = document.documentElement.scrollWidth - window.innerWidth;
    return {
      h1Left: h1?.left ?? -1,
      h1Right: h1?.right ?? -1,
      metaLeft: meta?.left ?? -1,
      metaRight: meta?.right ?? -1,
      quoteLeft: quote?.left ?? -1,
      quizLeft: quiz?.left ?? -1,
      overflow,
    };
  });
  assert.ok(Math.abs(alignCheck.h1Left - alignCheck.metaLeft) <= 2, `h1 and meta left should align: ${JSON.stringify(alignCheck)}`);
  assert.ok(Math.abs(alignCheck.h1Right - alignCheck.metaRight) <= 2, `h1 and meta right should align: ${JSON.stringify(alignCheck)}`);
  assert.ok(Math.abs(alignCheck.h1Left - alignCheck.quoteLeft) <= 2, `h1 and quote left should align: ${JSON.stringify(alignCheck)}`);
  assert.ok(alignCheck.overflow <= 1, `Desktop lesson overflow: ${alignCheck.overflow}`);

  await page.screenshot({ path: path.join(shotsDir, "lesson-light-1440.png"), fullPage: false });

  // Check quiz keyboard selection after shuffle (key "1" selects first displayed option A)
  const quizWrap = page.locator(".lesson-quiz-wrap");
  await quizWrap.scrollIntoViewIfNeeded();
  const stateBefore = await page.locator(".lq-state-pill").textContent();
  assert.equal(stateBefore?.trim(), "Unanswered", "Quiz should start Unanswered with no spoiler");
  await page.keyboard.press("1");
  await page.waitForSelector(".lq-explanation");
  const stateAfter = await page.locator(".lq-state-pill").textContent();
  assert.ok(stateAfter?.includes("Answered"), `Expected Answered state pill, got ${stateAfter}`);
  await page.screenshot({ path: path.join(shotsDir, "quiz-light-1440.png"), fullPage: false });

  // Check Sessions view links
  await page.click('[data-act="lesson-back"]');
  await page.waitForSelector('[data-mode="sessions"]');
  await page.click('[data-mode="sessions"]');
  await page.waitForSelector(".session-watch");
  const sessionHref = await page.locator(".session-watch").first().getAttribute("href");
  assert.ok(sessionHref?.startsWith("https://"), "Session watch link should be https outbound link");

  // Switch to Ear Lab -> Functional Ear, verify Play visual state, miss a question, trigger resolution
  await page.click('[data-view="ear"]');
  await page.waitForSelector('[data-act="ear-mode"][data-mode="functional"]');
  await page.click('[data-act="ear-mode"][data-mode="functional"]');
  await page.waitForSelector('[data-act="fet-play-full"]');
  const phaseBefore = await page.locator(".fet-phase-pill").textContent();
  assert.equal(phaseBefore?.trim(), "Awaiting response");

  // Click Play Cadence + Note and verify is-playing / aria-busy
  await page.click('[data-act="fet-play-full"]');
  const playingNow = await page.locator('[data-act="fet-play-full"]').evaluate((el) => ({
    hasClass: el.classList.contains("is-playing"),
    busy: el.getAttribute("aria-busy"),
  }));
  assert.equal(playingNow.hasClass, true, "Play button should show active is-playing state");
  assert.equal(playingNow.busy, "true", "Play button should set aria-busy during playback");

  // Answer until we hit a wrong answer (or check feel card on wrong answer)
  let gotWrong = false;
  for (let attempt = 0; attempt < 8 && !gotWrong; attempt++) {
    const degBtns = page.locator('[data-act="fet-answer"]');
    await degBtns.first().click();
    const isWrong = await page.locator(".fet-feel-popup.is-wrong").count();
    if (isWrong > 0) {
      gotWrong = true;
      await page.click('[data-act="fet-play-resolution"]');
      const statusText = await page.locator("#status").textContent();
      assert.ok(statusText?.startsWith("Resolving"), `Expected Resolving status, got ${statusText}`);
      break;
    }
    const nextBtn = page.locator('[data-act="fet-next"]');
    if (await nextBtn.count()) await nextBtn.click();
  }
  assert.ok(gotWrong, "Should observe a wrong Functional Ear answer and resolution playback");
  await page.screenshot({ path: path.join(shotsDir, "ear-light-1440.png"), fullPage: false });

  // Switch to Songbook, type an unsaved lyric with line breaks, save version, switch view & return
  await page.click('[data-view="journal"]');
  await page.waitForSelector("#sb-text");
  const lyricText = "Rain on the porch light\nHold the fourth over home";
  await page.fill("#sb-text", lyricText);
  await page.click('[data-book="checkpoint"]');
  await page.waitForSelector(".sb-versions");
  await page.click('[data-view="studio"]');
  await page.click('[data-view="journal"]');
  await page.waitForSelector("#sb-text");
  const reopenedText = await page.locator("#sb-text").inputValue();
  assert.equal(reopenedText, lyricText, "Songbook lyric draft and line breaks should persist across view switches");
  await page.screenshot({ path: path.join(shotsDir, "songbook-light-1440.png"), fullPage: false });

  // Standalone notes.html (Light + print preview of 10-page lesson)
  await page.goto(`${baseUrl}/notes.html?lesson=held`, { waitUntil: "networkidle" });
  await page.waitForSelector("#book");
  const notesMeta = await page.evaluate(() => ({
    hasSkip: Boolean(document.querySelector("a.skip[href='#book']")),
    hasBack: Boolean(document.querySelector(".notes-back-link")),
    pages: document.querySelectorAll("#book > article").length,
    overflow: document.documentElement.scrollWidth - window.innerWidth,
  }));
  assert.equal(notesMeta.hasSkip, true, "notes.html should have skip link");
  assert.equal(notesMeta.hasBack, true, "notes.html should have Back to Studio link");
  assert.ok(notesMeta.pages >= 10, `Expected 10-page lesson in notes.html, got ${notesMeta.pages}`);
  assert.ok(notesMeta.overflow <= 1, `notes.html desktop overflow: ${notesMeta.overflow}`);
  await page.screenshot({ path: path.join(shotsDir, "notes-light-1440.png"), fullPage: false });

  // Emulate print media on notes.html and verify header is hidden & 9.5pt A5 font is preserved
  await page.emulateMedia({ media: "print" });
  const printCheck = await page.evaluate(() => {
    const hdr = document.querySelector("body > header");
    const hdrDisplay = hdr ? getComputedStyle(hdr).display : "none";
    const bodyFontPx = parseFloat(getComputedStyle(document.body).fontSize);
    return { hdrDisplay, bodyFontPx };
  });
  assert.equal(printCheck.hdrDisplay, "none", "notes.html header must be hidden in print");
  assert.ok(printCheck.bodyFontPx <= 13.5, `notes.html print font should stay near 9.5pt (~12.67px), got ${printCheck.bodyFontPx}px`);
  await page.screenshot({ path: path.join(shotsDir, "notes-print-1440.png"), fullPage: false });
  await page.emulateMedia({ media: "screen" });

  // Standalone guide.html (Light)
  await page.goto(`${baseUrl}/guide.html`, { waitUntil: "networkidle" });
  await page.waitForSelector(".guide-main");
  const guideOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(guideOverflow <= 1, `guide.html overflow: ${guideOverflow}`);
  await page.screenshot({ path: path.join(shotsDir, "guide-light-1440.png"), fullPage: false });

  assert.equal(consoleErrors.length, 0, `Desktop console errors: ${consoleErrors.join(" | ")}`);
  await desktopCtx.close();

  // 2. Mobile Dark 390x844 pass
  const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mpage = await mobileCtx.newPage();
  const mobileErrors = [];
  mpage.on("pageerror", (e) => mobileErrors.push(e.message));

  await mpage.goto(baseUrl, { waitUntil: "networkidle" });
  await mpage.evaluate(() => {
    localStorage.setItem("pr-theme", "dark");
    document.documentElement.setAttribute("data-theme", "dark");
  });
  await mpage.reload({ waitUntil: "networkidle" });

  const openMobileNav = async (viewName) => {
    const navBtn = mpage.locator(`[data-view="${viewName}"]`);
    if (!(await navBtn.isVisible())) {
      await mpage.click("#mobile-menu-btn");
    }
    await navBtn.click();
  };

  await openMobileNav("lessons");
  await mpage.waitForSelector('[data-act="lesson-open"][data-lesson="held"]');
  await mpage.click('[data-act="lesson-open"][data-lesson="held"]');
  await mpage.waitForSelector(".pl-lesson-meta");
  const mLessonOverflow = await mpage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(mLessonOverflow <= 1, `Mobile lesson overflow: ${mLessonOverflow}`);
  await mpage.screenshot({ path: path.join(shotsDir, "lesson-dark-390.png"), fullPage: false });

  await openMobileNav("ear");
  await mpage.waitForSelector('[data-act="ear-mode"][data-mode="functional"]');
  await mpage.click('[data-act="ear-mode"][data-mode="functional"]');
  await mpage.waitForSelector('[data-act="fet-play-full"]');
  const mEarOverflow = await mpage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(mEarOverflow <= 1, `Mobile ear overflow: ${mEarOverflow}`);
  await mpage.screenshot({ path: path.join(shotsDir, "ear-dark-390.png"), fullPage: false });

  await openMobileNav("journal");
  await mpage.waitForSelector("#sb-text");
  const mSbOverflow = await mpage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(mSbOverflow <= 1, `Mobile songbook overflow: ${mSbOverflow}`);
  await mpage.screenshot({ path: path.join(shotsDir, "songbook-dark-390.png"), fullPage: false });

  assert.equal(mobileErrors.length, 0, `Mobile console errors: ${mobileErrors.join(" | ")}`);
  await mobileCtx.close();

  console.log("PASS 11 browser verification passed cleanly (desktop Light 1440x900 + print + mobile Dark 390x844).");
} finally {
  await browser.close();
  server.close();
}
