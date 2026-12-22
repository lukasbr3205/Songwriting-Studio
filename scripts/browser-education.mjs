import { headerAction } from "./header-actions.mjs";
// Run after npm run build && npm run preview, with Chrome and playwright-core installed.
// node scripts/browser-education.mjs [loopback URL] or set PREVIEW_URL.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { getLessonQuiz } from "../dist/assets/studio/curriculum/quizzes/index.js";

const { chromium } = createRequire(import.meta.url)("playwright-core");
const base = new URL(process.argv[2] ?? process.env.PREVIEW_URL ?? "http://127.0.0.1:4173/");
assert.ok(["127.0.0.1", "localhost", "[::1]"].includes(base.hostname), "Use a local preview.");
const browser = await chromium.launch({ channel: "chrome", args: ["--disable-audio-output"] });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });

  const click = selector => page.locator(selector).click();
  const action = name => click('[data-act="' + name + '"]');
  const text = selector => page.locator(selector).textContent();
  const fits = async label => assert.ok(await page.evaluate(
    () => document.documentElement.scrollWidth <= innerWidth,
  ), label + " overflows horizontally");

  // Locate actual answer text. Display positions change on every attempt.
  const inspectQuiz = async lesson => {
    const questions = getLessonQuiz(lesson);
    assert.equal(questions.length, 12);
    const answer = async (question, miss) => {
      assert.equal(await text(".lq-question"), question.question);
      const choices = page.locator(".lq-option");
      const displayed = await choices.locator(".lq-option__text").allTextContents();
      const correct = displayed.indexOf(question.options[question.correctIndex]);
      assert.equal(displayed.length, 4);
      assert.ok(correct >= 0);
      const choice = miss ? (correct + 1) % 4 : correct;
      await choices.nth(choice).click();
      assert.equal(await text(".lq-explanation__body"), question.explanation);
      assert.equal(await text(".lq-explanation__verdict"),
        miss ? "Not quite — Answer " + "ABCD"[correct] : "Correct!");
      assert.equal(await page.locator(".lq-option:disabled").count(), 4);
      assert.equal(await text(".lq-option.is-correct .lq-option__text"), displayed[correct]);
      await action("quiz-next");
    };
    for (const [index, question] of questions.entries()) {
      assert.equal(await text(".lq-progress-label"), "Question " + (index + 1) + " of 12");
      await answer(question, index === 0);
    }
    assert.equal(await text(".lq-summary__headline"), "11 / 12 · 92%");
    assert.equal(await text(".lq-review-item__q"), questions[0].question);
    assert.equal(await text(".lq-best-pill"), "Best: 92% (11/12)");
    await action("quiz-retry-missed");
    assert.equal(await text(".lq-progress-label"), "Question 1 of 1");
    await answer(questions[0], false);
    assert.equal(await text(".lq-summary__headline"), "1 / 1 · 100%");
    await action("quiz-restart");
    assert.equal(await text(".lq-progress-label"), "Question 1 of 12");
    assert.equal(await text(".lq-best-pill"), "Best: 92% (11/12)", "A retry must not replace a full score");
  };

  await page.goto(new URL("index.html", base).href);
  await page.locator(".timeline").waitFor();
  await headerAction(page, "[data-view=lessons]");
  await click("[data-act=lesson-open][data-lesson=held]");
  const notes = await page.locator("a[href*='notes.html']").getAttribute("href");
  await inspectQuiz("held");
  await page.goto(new URL(notes, page.url()).href);
  assert.equal(await text(".lq-best-pill"), "Best: 92% (11/12)");
  await page.setViewportSize({ width: 390, height: 844 });
  await inspectQuiz("held");
  await page.reload();
  assert.equal(await text(".lq-best-pill"), "Best: 92% (11/12)");
  await fits("Lesson reader");
  console.log("PASS · 12 answers on each quiz surface, shuffled letters, explanations, retry and shared score");

  await page.goto(new URL("index.html", base).href);
  await page.locator(".timeline").waitFor();
  await headerAction(page, "[data-view=ear]");
  await click("[data-act=ear-mode][data-mode=functional]");
  const answers = page.locator("[data-act=fet-answer]");
  const degrees = () => answers.evaluateAll(buttons => buttons.map(b => b.dataset.degree));
  const signal = () => page.waitForFunction(() => document.querySelector("#master-meter").value > 0.001);
  const preset = name => click('[data-act=fet-preset][data-preset="' + name + '"]');
  await click("[data-act=fet-key-mode][data-key-mode=fixed]");
  await page.selectOption("#fet-fixed-key", "D");
  await page.selectOption("#fet-cadence", "maj-I-ii-V-I");
  await preset("1-3");
  assert.deepEqual(await degrees(), ["1", "2", "3"]);
  await preset("1-4");
  assert.deepEqual(await degrees(), ["1", "2", "3", "4"]);
  await preset("4-7");
  assert.deepEqual(await degrees(), ["4", "5", "6", "7"]);
  await click("[data-act=fet-toggle-degree][data-degree='6']");
  await action("fet-toggle-common-chromatics");
  assert.deepEqual(await degrees(), ["4", "5", "7", "b3", "b6", "b7"]);
  await fits("Functional Ear setup");

  // Repeating one guess guarantees at least one miss in a complete round.
  // The displayed answer key is only consulted after submitting the guess.
  const round = async mode => {
    const pool = await degrees();
    const tested = new Set();
    let successes = 0, resolved = false;
    await action("fet-play-full");
    await signal();
    await action("fet-play-note");
    for (let n = 1; n <= 15; n++) {
      assert.equal(await text(".fet-question-count"), "Question " + n + " / 15");
      assert.equal(await text(".fet-key-badge"), "Key of D " + mode);
      await answers.first().click();
      assert.equal(await page.getAttribute(".fet-progress__track", "aria-valuenow"), String(n));
      const target = await page.getAttribute(".fet-deg-btn.is-correct", "data-degree");
      tested.add(target);
      if (target === pool[0]) successes++;
      else if (!resolved) {
        assert.match(await text(".fet-feel-card__kicker"), /How This Note Feels in Key/);
        assert.ok((await text(".fet-feel-card__body")).length > 25);
        await fits("Ear feedback");
        await action("fet-play-resolution");
        await page.waitForFunction(() => document.querySelector("#status").textContent.startsWith("Resolving"));
        await signal();
        resolved = true;
      }
      await action("fet-next");
    }
    assert.ok(resolved, "No resolution played");
    assert.deepEqual(tested, new Set(pool));
    assert.equal(await text(".fet-summary__score"), successes + " / 15 · " + Math.round(successes * 100 / 15) + "%");
    assert.equal(await page.locator(".fet-bar-row").count(), pool.length);
    await fits("Ear results");
  };
  await round("Major");
  await action("fet-retry-missed");
  assert.equal(await text(".fet-question-count"), "Question 1 / 15");
  assert.deepEqual(await degrees(), ["5", "7", "b3", "b6", "b7"]);
  await page.setViewportSize({ width: 1440, height: 960 });
  await click("[data-act=fet-mode][data-mode=minor]");
  await page.selectOption("#fet-cadence", "min-i-iv-i");
  await preset("1-4");
  assert.deepEqual(await degrees(), ["1", "2", "b3", "4", "7", "3", "6"]);
  await action("fet-toggle-common-chromatics");
  assert.deepEqual(await degrees(), ["1", "2", "b3", "4"]);
  await round("Minor");
  assert.deepEqual(errors, []);
  console.log("PASS · two 15-question ear rounds, custom degrees, chromatics, retry, playback, feedback and mobile layout");
} finally {
  await browser.close();
}
