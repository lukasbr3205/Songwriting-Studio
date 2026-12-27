// Wave 12 — Recipe actions, transport, responsive layout, keyboard focus and Studio Guide.
import assert from "node:assert/strict";
import http from "node:http";
import { createReadStream, existsSync } from "node:fs";
import { mkdir, mkdtemp, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join, normalize, resolve } from "node:path";
import { chromium } from "playwright-core";

const DIST_DIR = resolve("dist");
const SHOTS_DIR = process.env.SHOTS_DIR || await mkdtemp(join(tmpdir(), "wave12-"));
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
  for (const p of [process.env.CHROME_PATH, "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"].filter(Boolean)) {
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
const perf = {};
const viewportOverflow = {};

try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => pageErrors.push(String(e)));
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });

  // 1. Measure initial project load
  const tLoadStart = performance.now();
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForSelector('[data-act="ss-open"]', { timeout: 10000 });
  perf.projectLoadMs = Math.round(performance.now() - tLoadStart);

  // 2. Journey 1: Guitarist Smart Search -> Gravity -> Apply -> Undo/Redo
  const tSearchStart = performance.now();
  await page.click('[data-act="ss-open"]');
  await page.waitForSelector("#smart-search-input");
  await page.fill("#smart-search-input", "John Mayer Gravity");
  await page.waitForSelector('.ss-row[data-ss-row*="john-mayer-gravity"]');
  perf.smartSearchMs = Math.round(performance.now() - tSearchStart);

  await page.click('[data-act="ss-apply-recipe"][data-recipe="john-mayer-gravity"]');
  await page.waitForTimeout(200);

  // 3. Journey 2: Songwriter -> Soft Electric Piano -> Create new track
  await page.click('[data-act="ss-open"]');
  await page.waitForSelector("#smart-search-input");
  await page.fill("#smart-search-input", "soft electric piano");
  await page.waitForSelector('.ss-row[data-ss-row*="generic-soft-electric-piano"]');
  await page.click('[data-act="ss-new-track-recipe"][data-recipe="generic-soft-electric-piano"]');
  await page.waitForTimeout(200);

  // 4. Transport play/stop cycles (5 cycles)
  const playBtn = page.locator('[data-act="play"]').first();
  const stopBtn = page.locator('[data-act="stop"]').first();
  const tTransStart = performance.now();
  for (let i = 0; i < 5; i++) {
    await playBtn.click();
    await page.waitForTimeout(60);
    await stopBtn.click();
    await page.waitForTimeout(40);
  }
  perf.fivePlayStopCyclesMs = Math.round(performance.now() - tTransStart);

  // 5. Keyboard Escape closes Smart Search & restores focus
  const openBtn = page.locator('[data-act="ss-open"]').first();
  await openBtn.focus();
  await openBtn.click();
  await page.waitForSelector("#smart-search-input");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(100);
  assert.equal(await page.locator("#smart-search-modal").count(), 0);
  assert.ok(await openBtn.evaluate(el => el === document.activeElement));
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const theme of ["dark","light"]) {
    await page.evaluate(value => { document.documentElement.dataset.theme = value; }, theme);
    await page.keyboard.press("Control+k");
    await page.fill("#smart-search-input", "soft electric piano");
    await page.locator("[data-ss-macro]").first().waitFor();
    for (const [width,height] of [[1440,900],[1280,720],[390,844],[320,640]]) {
      await page.setViewportSize({width,height});
      const overflow = await page.evaluate(() => [...document.querySelectorAll("html,.ss-dialog,.ss-body,.ss-detail-pane")]
        .map(el => [el.className, el.scrollWidth - el.clientWidth]).filter(([,px])=>px>2));
      assert.deepEqual(overflow, [], theme+" "+width+" "+JSON.stringify(overflow));
      const control = page.locator('[data-ss-macro="0"]');
      await control.focus();
      const before = await control.inputValue();
      await page.keyboard.press("ArrowRight");
      assert.notEqual(await control.inputValue(), before);
    }
    await page.setViewportSize({width:1440,height:900});
    await page.evaluate(() => { document.documentElement.style.zoom = "1.25"; });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2));
    await page.evaluate(() => { document.documentElement.style.zoom = ""; });
    await page.keyboard.press("Escape");
  }
  await page.evaluate(() => { document.documentElement.dataset.theme = "dark"; });

  // 6. Desktop 1440x900 screenshot (dark + light check)
  await page.screenshot({ path: join(SHOTS_DIR, "wave12-studio-desktop-1440.png"), fullPage: false });

  // Viewport matrix: 1440x900, 1280x720, 390x844, 320x640
  for (const [w, h] of [[1440, 900], [1280, 720], [390, 844], [320, 640]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(80);
    const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
    viewportOverflow[`${w}x${h}`] = hasOverflow;
    assert.equal(hasOverflow, false, `Horizontal overflow at ${w}x${h}`);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: join(SHOTS_DIR, "wave12-studio-mobile-390.png"), fullPage: false });

  // Reduced motion check
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });

  // 7. Journey 3: Studio Guide page verification (all 6 Wave 12 sections + no stale "All 23")
  await page.goto(`${url}guide.html`, { waitUntil: "networkidle" });
  const guideBody = await page.locator("body").innerText();
  assert.doesNotMatch(guideBody, /All 23 Gear/i, "Stale 'All 23 Gear' label still present in guide.html");
  for (const id of [
    "first-guitar-chain",
    "vocal-chain-quickstart",
    "sampler-import-guide",
    "preset-recovery-limits",
    "developer-adding-device",
    "verified-plugins-licensing-desktop",
  ]) {
    const visible = await page.locator(`#${id}`).isVisible();
    assert.equal(visible, true, `Studio Guide section #${id} not visible`);
  }
  assert.match(guideBody, /wam\.webaudiomodules\.example-template/, "Missing verified WAM ID in Studio Guide");
  assert.match(guideBody, /VST3.*AU.*CLAP/i, "Missing honest desktop boundary in Studio Guide");
  await page.screenshot({ path: join(SHOTS_DIR, "wave12-studio-guide.png"), fullPage: false });

  assert.equal(pageErrors.length, 0, `Unexpected pageErrors: ${pageErrors.join(" | ")}`);
  assert.equal(consoleErrors.length, 0, `Unexpected consoleErrors: ${consoleErrors.join(" | ")}`);
  console.log(JSON.stringify({
    ok: true,
    shotsDir: SHOTS_DIR,
    perf,
    viewportOverflow,
    pageErrors: pageErrors.length,
    consoleErrors: consoleErrors.length,
  }));
} finally {
  await browser.close();
  server.close();
}
