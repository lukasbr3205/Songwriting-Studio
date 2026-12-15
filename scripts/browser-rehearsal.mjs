import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright-core");
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--disable-audio-output"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 950 },
  });
  page.setDefaultTimeout(7500);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const click = (selector) => page.click(selector);
  await page.goto("http://127.0.0.1:4173");
  await click("[data-view=journal]");
  await page.fill("#sb-text", "Test line one\nTest line two");
  await click("[data-view=studio]");
  await click("[data-act=rehearse]");
  assert.equal(
    await page.textContent("#rh-text"),
    "Test line one\nTest line two",
  );
  assert.equal(await page.textContent("#rh-chord"), "Dmaj7");
  assert.equal(await page.textContent("#rh-next"), "Gadd9");
  await click("#rh-play");
  await page.waitForFunction(
    () => document.querySelector("#master-meter").value > 0.001,
  );
  await page.waitForFunction(
    () => document.querySelector("#rh-chord").textContent === "Gadd9",
  );
  await click("#rh-play");
  await page.selectOption("#rh-mode", "guitar");
  await page.selectOption("#rh-speed", ".5");
  await page.selectOption("#rh-section", "1");
  assert.equal(await page.textContent("#rh-chord"), "Gmaj7");
  assert.equal(await page.textContent("#rh-bpm"), "46 BPM");
  await page.locator(".rh-strip button").last().click();
  assert.equal(await page.textContent("#rh-chord"), "Bm7");
  assert.equal(await page.textContent("#rh-next"), "Gmaj7");
  await click("#rh-click");
  await click("#rh-play");
  await page.waitForFunction(
    () => document.querySelector("#rh-chord").textContent === "Gmaj7",
  );
  await page.setViewportSize({ width: 320, height: 760 });
  assert.ok(
    await page
      .locator(".rehearsal")
      .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
  );
  await page.keyboard.press("Escape");
  await page.locator(".rehearsal").waitFor({ state: "detached" });
  assert.equal(await page.inputValue("#bpm"), "92");
  assert.equal(
    await page.getAttribute("[data-act=loop]", "aria-pressed"),
    "false",
  );
  assert.equal(
    await page.getAttribute("[data-act=click]", "aria-pressed"),
    "false",
  );
  assert.equal(await page.textContent("#position"), "001 : 01");
  await click("#play");
  await page.waitForFunction(
    () => document.querySelector("#position").textContent !== "001 : 01",
  );
  await click("[data-act=stop]");
  assert.deepEqual(errors, []);
  console.log(
    "PASS · songbook lyrics, chord cues, source audio, half-speed guitar, section wrap, untouched project and transport.",
  );
} finally {
  await browser.close();
}
