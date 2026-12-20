// Run from the root with the Studio preview active. No user profile or external URLs are opened.
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
import { lessons } from "../app/src/studio/lessons.ts";
import assert from "node:assert/strict";
const { chromium } = createRequire(import.meta.url)("playwright-core");
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  await page.emulateMedia({ media: "print" });
  await mkdir("workbooks", { recursive: true });
  const sections = [];
  for (const [i, l] of lessons.entries()) {
    await page.goto(
      "http://127.0.0.1:4173/notes.html?lesson=" + encodeURIComponent(l.id),
    );
    const pages = page.locator("#book > article:not(.enrichment-sheet)");
    assert.equal(await pages.count(), 10, l.title);
    assert.ok(
      await pages.evaluateAll((nodes) =>
        nodes.every(
          (n) =>
            n.scrollHeight <= n.clientHeight + 1 &&
            n.scrollWidth <= n.clientWidth + 1,
        ),
      ),
      l.id + " has overflow",
    );
    sections.push(await page.locator("#book").innerHTML());
    await page.pdf({
      path: "workbooks/" + String(i + 1).padStart(2, "0") + "-" + l.id + ".pdf",
      preferCSSPageSize: true,
      printBackground: true,
    });
  }
  await page
    .locator("#book")
    .evaluate((book, html) => (book.innerHTML = html), sections.join(""));
  await page.evaluate(
    () => (document.title = "Pocket Rehearsal | Course notes"),
  );
  await page.pdf({
    path: "workbooks/course.pdf",
    preferCSSPageSize: true,
    printBackground: true,
  });
  console.log("Printed " + lessons.length + " workbooks plus course.pdf");
} finally {
  await browser.close();
}
