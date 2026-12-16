import { useOfflineBuild } from "./offline-fixture.mjs";
// Run on the local build with Chrome and playwright-core. No third-party media requests.
import { createRequire } from "node:module";
import assert from "node:assert/strict";
const { chromium } = createRequire(import.meta.url)("playwright-core");
const browser = await chromium.launch({
  ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" }),
  args: ["--disable-audio-output"],
});
const base = "http://127.0.0.1:4173/";
try {
  const page = await browser.newPage({
    viewport: { width: 1360, height: 900 },
  });
  await useOfflineBuild(page.context());
  page.setDefaultTimeout(5000);
  const errors = [],
    external = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("request", (r) => {
    if (!r.url().startsWith(base)) external.push(r.url());
  });
  const click = (s) => page.click(s);
  const select = (s) => page.locator(s);
  await page.goto(base);
  await click("[data-view=lessons]");
  assert.equal(await select(".lesson-card").count(), 60);
  await click("[data-mode=sessions]");
  assert.equal(page.url(), base + "#sessions");
  const choices = select(".session-choice");
  assert.equal(await choices.count(), 14);
  for (const button of await choices.all()) {
    const id = await button.getAttribute("data-video");
    await button.click();
    assert.equal(
      await page.getAttribute(".session-watch", "href"),
      "https://www.youtube.com/watch?v=" + id,
    );
    assert.equal(await page.getAttribute(".session-watch", "target"), "_blank");
  }
  await page
    .getByRole("button", { name: "Studio recording", exact: true })
    .click();
  assert.equal(await choices.count(), 8);
  await page.fill(".session-tools input", "  Krell   MIC  ");
  assert.equal(await choices.count(), 1);
  assert.match(await page.getAttribute(".session-chapter", "href"), /t=332s$/);
  await page.fill("#session-notes", "Compare the position <and> the level.");
  await click(".session-watched");
  await click(".session-lesson");
  assert.equal(await page.textContent("main h1"), "Record a fair comparison");
  await click("[data-act=lesson-back]");
  assert.equal(await choices.count(), 1);
  assert.equal(await select(".session-lesson:focus").count(), 1);
  await page.fill(".session-tools input", "xyznothing");
  await click(".session-detail button");
  assert.equal(await choices.count(), 14);
  await page.reload();
  await page.setViewportSize({ width: 320, height: 780 });
  await page.selectOption(".session-picker select", "bQowdSgroY4");
  assert.equal(
    await page.inputValue("#session-notes"),
    "Compare the position <and> the level.",
  );
  assert.equal(
    await page.getAttribute(".session-watched", "aria-pressed"),
    "true",
  );
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await click("[data-mode=guided]");
  await page.fill("#lesson-search", "  motif  ");
  assert.ok((await select(".lesson-card").count()) > 0);
  await page.fill("#lesson-search", "");
  await select("[data-act=lesson-open]").last().click();
  const scroll = await page.evaluate(() => window.scrollY);
  assert.equal(scroll, 0);
  await click("[data-act=timer]");
  assert.equal(await page.textContent("[data-act=timer]"), "Reset timer");
  await page.evaluate(() => {
    const now = Date.now();
    Date.now = () => now + 1501000;
  });
  await page.waitForFunction(
    () => document.querySelector("#lesson-timer").textContent === "00:00",
  );
  assert.equal(await page.textContent("[data-act=timer]"), "Start 25 min");
  await click("[data-act=lesson-back]");
  assert.ok(
    await select("[data-act=lesson-open]")
      .last()
      .evaluate(
        (el) =>
          el === document.activeElement &&
          el.getBoundingClientRect().top < innerHeight,
      ),
  );
  assert.deepEqual(external, []);
  assert.deepEqual(errors, []);
  console.log(
    "PASS · session links, filters, chapter, local notes, watched state, return focus, timer and mobile layout",
  );
} finally {
  await browser.close();
}
