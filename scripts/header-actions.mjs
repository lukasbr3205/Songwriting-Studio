import assert from "node:assert/strict";

// Follow the real touch path. Standalone guide and workbook pages have no drawer.
export async function headerAction(page, selector) {
  const drawer = page.locator("#mobile-menu-btn");
  const target = page.locator(selector);
  if (await drawer.isVisible() && await drawer.getAttribute("aria-expanded") === "false") {
    assert.equal(await page.locator("#mobile-nav").isVisible(), false);
    await drawer.click();
    assert.equal(await drawer.getAttribute("aria-expanded"), "true");
    await page.locator("#mobile-nav").waitFor({ state: "visible" });
  }
  await target.click();
  if (selector.startsWith("[data-view") && await drawer.isVisible()) {
    assert.equal(await drawer.getAttribute("aria-expanded"), "false");
    assert.equal(await page.locator("#mobile-nav").isVisible(), false);
  }
}
