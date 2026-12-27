import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const browser = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" }), args: ["--disable-audio-output"] });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on("pageerror", err => errors.push(err.message));
  page.setDefaultTimeout(8000);
  const action = id => page.locator(`[data-wam-action="${id}"]`).first();
  const gain = page.locator('[data-wam-effect-slot] [data-wam-param="gain"]').first();
  const ready = () => page.locator('[data-wam-effect-slot] [data-wam-status="ready"]').first().waitFor();
  const rack = async () => {
    await page.click('[data-act="dock"][data-name="FX Rack"]');
    await page.click('[data-fx-view="wam"]');
  };
  const load = async () => {
    await page.goto(process.argv[2] ?? "http://127.0.0.1:4173/", { waitUntil: "networkidle" });
    await rack();
  };
  const expectGain = value => page.waitForFunction(v =>
    Number(document.querySelector('[data-wam-effect-slot] [data-wam-param="gain"]')?.value) === v, value);
  const edit = async (control, value) => control.evaluate((el, v) => {
    el.value = String(v);
    for (const name of ["input", "change"]) el.dispatchEvent(new Event(name, { bubbles: true }));
  }, value);
  await load();
  // Remove while the actual module response is in flight, then reuse the same context.
  let release, started;
  const pending = new Promise(resolve => { release = resolve; });
  const loading = new Promise(resolve => { started = resolve; });
  await page.route("**/wam/modules/wam-example-template/index.js", async route => {
    started();
    await pending;
    await route.continue();
  });
  await action("add-effect").click();
  await Promise.race([loading, page.waitForTimeout(4000).then(() => { throw Error("Module load did not start"); })]);
  await action("remove-effect").click();
  release();
  await page.locator("[data-wam-effect-slot]").waitFor({ state: "detached" });
  await page.route("**/wam/modules/wam-example-template/descriptor.json", route => route.abort(), { times: 1 });
  await action("add-effect").click();
  await action("retry-effect").click();
  await ready();
  await action("open-gui").click();
  const native = page.locator("#gain-control");
  await edit(native, .42);
  await expectGain(.42);
  await native.focus();
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => document.activeElement?.dataset.wamAction === "open-gui");
  await page.click('[data-act="undo"]');
  await expectGain(1);
  await page.click('[data-act="redo"]');
  await expectGain(.42);
  await action("toggle-bypass").click();
  assert.equal(await action("toggle-bypass").getAttribute("aria-pressed"), "true");
  await action("toggle-bypass").click();
  await page.click('[data-act="save"]');
  await page.waitForFunction(() => /^saved/i.test(document.querySelector("#save-pill").textContent.trim()));
  await page.reload({ waitUntil: "networkidle" });
  await rack();
  await ready();
  await expectGain(.42);
  // Force the optional GUI import to fail. The DSP and generic editor must stay usable.
  await page.route("**/Gui/index.js", route => route.abort());
  await action("open-gui").click();
  await page.getByText(/Generic parameter controls remain available/).waitFor();
  await edit(gain, 1.25);
  await expectGain(1.25);
  await ready();
  assert.deepEqual(errors, []);
  console.log("WAM editor passed loading cancellation, descriptor retry, native editing, Escape, undo/redo, bypass, reload and generic fallback.");
} finally {
  await browser.close();
}
