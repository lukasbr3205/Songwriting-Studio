// Wave 11 — Real Chromium Smart Search editable tone recipes & browser proof.
import assert from "node:assert/strict";
import http from "node:http";
import { createReadStream, existsSync } from "node:fs";
import { mkdir, mkdtemp, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join, normalize, resolve } from "node:path";
import { chromium } from "playwright-core";

const DIST_DIR = resolve("dist");
const SHOTS_DIR = process.env.SHOTS_DIR || await mkdtemp(join(tmpdir(), "wave11-"));
await mkdir(SHOTS_DIR, { recursive: true });

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".wav": "audio/wav",
  ".wasm": "application/wasm",
  ".txt": "text/plain; charset=utf-8",
};

function startStaticServer() {
  return new Promise((resolveServer, rejectServer) => {
    const server = http.createServer(async (req, res) => {
      try {
        const reqUrl = new URL(req.url || "/", "http://localhost");
        let pathname = decodeURIComponent(reqUrl.pathname);
        if (pathname === "/") pathname = "/index.html";
        const safeRel = normalize(pathname).replace(/^(\.\.[/\\])+/, "").replace(/^[/\\]+/, "");
        const fullPath = resolve(DIST_DIR, safeRel);
        if (!fullPath.startsWith(DIST_DIR)) {
          res.writeHead(403);
          res.end("Forbidden");
          return;
        }
        const info = await stat(fullPath).catch(() => null);
        if (!info || !info.isFile()) {
          res.writeHead(404);
          res.end("Not Found");
          return;
        }
        const ext = extname(fullPath).toLowerCase();
        res.writeHead(200, {
          "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
          "Cache-Control": "no-store",
        });
        createReadStream(fullPath).pipe(res);
      } catch (err) {
        res.writeHead(500);
        res.end(String(err));
      }
    });
    server.on("error", rejectServer);
    server.listen(0, "::1", () => {
      const addr = server.address();
      resolveServer({ server, url: `http://[::1]:${addr.port}/` });
    });
  });
}

function findChrome() {
  for (const p of ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"]) {
    if (existsSync(p)) return p;
  }
  return undefined;
}

const { server, url } = await startStaticServer();
const executablePath = process.env.CHROME_PATH || findChrome();
const browser = await chromium.launch({
  ...(executablePath ? { executablePath } : { channel: "chrome" }),
  headless: true,
  args: ["--headless=new", "--disable-audio-output", "--disable-gpu", "--autoplay-policy=no-user-gesture-required"],
});

const pageErrors = [];
const consoleErrors = [];

try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => pageErrors.push(String(e)));
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });

  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForSelector('[data-act="ss-open"]', { timeout: 10000 });

  // Open Smart Search
  await page.click('[data-act="ss-open"]');
  await page.waitForSelector("#smart-search-input", { timeout: 5000 });

  // 1. John Mayer Gravity flow
  await page.fill("#smart-search-input", "John Mayer Gravity");
  await page.waitForSelector('.ss-row[data-ss-row*="john-mayer-gravity"]', { timeout: 5000 });

  const initialParams = await page.locator(".ss-w11-params").allTextContents();
  const detailText = await page.locator(".ss-detail-card").innerText();
  assert.match(detailText, /Original Pocket Rehearsal interpretation/i, "Missing interpretation label");
  assert.match(detailText, /Change preview:/i, "Missing change preview diff");

  // Edit both macro sliders
  await page.locator('[data-ss-macro="0"]').evaluate((el) => {
    el.value = "75";
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await page.locator('[data-ss-macro="1"]').evaluate((el) => {
    el.value = "62";
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });

  assert.notDeepEqual(await page.locator(".ss-w11-params").allTextContents(), initialParams);
  // Preview, Compare dry, Stop
  await page.locator('.ss-detail-card [data-act="ss-audition"][data-recipe="john-mayer-gravity"]').first().click();
  await page.waitForFunction(() => document.querySelector("#master-meter").value > .001);
  assert.equal(await page.locator('[data-act="ss-preview-stop"]').isEnabled(), true);
  await page.click('[data-act="ss-compare-dry"]');
  await page.waitForTimeout(150);
  await page.click('[data-act="ss-preview-stop"]');

  assert.equal(await page.locator('[data-act="ss-preview-stop"]').isDisabled(), true);
  // Toggle Append then back to Replace
  await page.click('[data-act="ss-apply-mode"][data-mode="append"]');
  const appendDiff = await page.locator(".ss-detail-card").innerText();
  assert.match(appendDiff, /Append|keep/i, "Append mode diff not shown");
  await page.click('[data-act="ss-apply-mode"][data-mode="replace"]');

  assert.deepEqual(await page.locator("[data-ss-macro]").evaluateAll(els => els.map(el => el.valueAsNumber)), [75,62]);
  await page.locator(".ss-detail-pane").evaluate(el => el.scrollTop = 0);
  // Capture Wave 11 Smart Search desktop screenshot
  await page.screenshot({ path: join(SHOTS_DIR, "wave11-smart-search-desktop.png"), fullPage: false, animations: "disabled" });

  // Save as preset twice (collision-safe)
  await page.click('[data-act="ss-save-preset"]');
  await page.waitForTimeout(120);
  await page.click('[data-act="ss-save-preset"]');
  await page.waitForTimeout(120);
  const savedCount = await page.evaluate(() => {
    const raw = localStorage.getItem("ss-plugin-presets-v1");
    if (!raw) return 0;
    const parsed = JSON.parse(raw);
    const list = Array.isArray(parsed) ? parsed : (parsed.rackPresets || parsed.presets || []);
    return list.filter((p) => String(p.name || "").includes("Gravity")).length;
  });
  assert.ok(savedCount >= 2, `Expected >= 2 collision-safe saved presets, got ${savedCount}`);

  // Apply to current track (Replace)
  await page.click('[data-act="ss-apply-recipe"][data-recipe="john-mayer-gravity"]');
  await page.waitForTimeout(250);

  const saveTrack = async () => {
    await page.click('[data-act="save"]');
    await page.waitForFunction(() => document.querySelector("#save-pill").dataset.state === "saved");
    return page.evaluate(async () => {
      const { IndexedDbProjectStore } = await import("./assets/storage/db.js");
      const db = new IndexedDbProjectStore();
      return (await db.load((await db.list())[0].id)).tracks[0];
    });
  };
  const applied = await saveTrack();
  const expected = await page.evaluate(async () => {
    const { ALL_SMART_RECIPES } = await import("./assets/studio/smartSearch/toneRecipes.js");
    const { resolveRecipeChain, instantiateResolvedDevices } = await import("./assets/studio/smartSearch/recipeChain.js");
    const rig = ALL_SMART_RECIPES.find(r => r.id === "john-mayer-gravity");
    return instantiateResolvedDevices(resolveRecipeChain(rig, { macroValues: [75,62] })).map(d => d.params);
  });
  assert.deepEqual(applied.plugins.map(d => d.params), expected);
  assert.equal(applied.instrument, "guitar-strat-neck");
  // Undo + Redo via toolbar buttons
  await page.click('[data-act="undo"]');
  await page.waitForTimeout(150);
  assert.notEqual((await saveTrack()).instrument, applied.instrument);
  await page.click('[data-act="redo"]');
  assert.deepEqual((await saveTrack()).plugins, applied.plugins);
  await page.waitForTimeout(150);

  // Reload and verify app stays clean & persisted
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForSelector('[data-act="ss-open"]', { timeout: 10000 });

  assert.deepEqual((await saveTrack()).plugins, applied.plugins);
  // 2. Non-guitar recipe: soft electric piano -> Create new track
  await page.click('[data-act="ss-open"]');
  await page.waitForSelector("#smart-search-input");
  await page.fill("#smart-search-input", "soft electric piano");
  await page.waitForSelector('.ss-row[data-ss-row*="generic-soft-electric-piano"]', { timeout: 5000 });
  await page.screenshot({path:join(SHOTS_DIR, "wave11-electric-piano.png"), animations:"disabled"});
  await page.click('[data-act="ss-new-track-recipe"][data-recipe="generic-soft-electric-piano"]');
  await page.waitForTimeout(250);

  // 3. Separated Effects filter
  await page.click('[data-act="ss-open"]');
  await page.waitForSelector("#smart-search-input");
  await page.click('[data-act="ss-filter"][data-filter="effect"]');
  await page.fill("#smart-search-input", "De-Esser");
  await page.waitForSelector('.ss-row[data-ss-row*="pocket.mix.deesser"]', { timeout: 5000 });

  // 4. Lesson on inversions
  await page.click('[data-act="ss-filter"][data-filter="lesson"]');
  await page.fill("#smart-search-input", "lesson on inversions");
  await page.waitForSelector('.ss-row--lesson', { timeout: 5000 });

  // 5. Nonsense query -> honest fallback guidance
  await page.click('[data-act="ss-filter"][data-filter="all"]');
  await page.fill("#smart-search-input", "zzqx-nonexistent-sound-999");
  await page.waitForSelector(".ss-empty", { timeout: 5000 });
  const emptyText = await page.locator(".ss-empty").innerText();
  assert.match(emptyText, /Try describing/i, "Missing helpful fallback guidance on nonsense query");

  // Mobile 390x844 check with Smart Search open on John Mayer Gravity
  await page.setViewportSize({ width: 390, height: 844 });
  await page.fill("#smart-search-input", "John Mayer Gravity");
  await page.waitForSelector('.ss-row[data-ss-row*="john-mayer-gravity"]', { timeout: 5000 });
  const overflowX = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  assert.equal(overflowX, false, "Horizontal overflow detected on 390x844 mobile with Smart Search open");
  await page.screenshot({ path: join(SHOTS_DIR, "wave11-smart-search-mobile.png"), fullPage: false, animations: "disabled" });

  assert.equal(pageErrors.length, 0, `Unexpected pageErrors: ${pageErrors.join(" | ")}`);
  assert.equal(consoleErrors.length, 0, `Unexpected consoleErrors: ${consoleErrors.join(" | ")}`);
  console.log(JSON.stringify({
    ok: true,
    shotsDir: SHOTS_DIR,
    savedPresetCount: savedCount,
    mobileOverflowX: overflowX,
    pageErrors: pageErrors.length,
    consoleErrors: consoleErrors.length,
  }));
} finally {
  await browser.close();
  server.close();
}
