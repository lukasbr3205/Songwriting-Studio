// Wave 10 — Real Chromium WAM 2.x interoperability, measurable audio proof, and UI verification.
// Uses pinned @webaudiomodules/sdk@0.0.12 + vendored WamExampleTemplate (MIT) from built dist/.
import assert from "node:assert/strict";
import http from "node:http";
import { createReadStream, existsSync } from "node:fs";
import { mkdir, mkdtemp, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join, normalize, resolve } from "node:path";
import { chromium } from "playwright-core";

const DIST_DIR = resolve("dist");
const SHOTS_DIR = process.env.SHOTS_DIR || await mkdtemp(join(tmpdir(), "wave10-"));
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
        // Support serving the exact same dist/ bundle at BOTH `/` and `/nested/studio/`
        if (pathname === "/nested/studio") {
          res.writeHead(302, { Location: "/nested/studio/" });
          res.end();
          return;
        }
        if (pathname.startsWith("/nested/studio/")) {
          pathname = pathname.slice("/nested/studio".length);
        }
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
      if (!addr || typeof addr === "string") {
        rejectServer(new Error("Failed to resolve bound port"));
        return;
      }
      resolveServer({
        server,
        rootUrl: `http://[::1]:${addr.port}/`,
        nestedUrl: `http://[::1]:${addr.port}/nested/studio/`,
      });
    });
  });
}

function findChromeExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean);
  for (const p of candidates) {
    if (existsSync(p)) return p;
  }
  return undefined;
}

const { server, rootUrl, nestedUrl } = await startStaticServer();
const execPath = findChromeExecutable();
const browser = await chromium.launch({
  ...(execPath ? { executablePath: execPath } : { channel: "chrome" }),
  args: [
    "--headless=new",
    "--disable-audio-output",
    "--disable-gpu",
    "--autoplay-policy=no-user-gesture-required",
  ],
});

const report = {
  sdk: "@webaudiomodules/sdk@0.0.12",
  api: "@webaudiomodules/api@2.0.0-alpha.6",
  fixture: "WamExampleTemplate (com.webaudiomodules.wam-examples.template 1.0.0, MIT)",
  rootAudio: null,
  nestedSubpathAudio: null,
  uiChecks: null,
  noWorkletCheck: null,
  screenshots: [],
};

try {
  // ── 1. Real WAM 2.0 AudioWorklet DSP Interoperability Proof at Root `/` ──
  const ctxRoot = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctxRoot.newPage();
  const pageErrors = [];
  const networkRequests = [];
  page.on("pageerror", (err) => pageErrors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") pageErrors.push(msg.text());
  });
  page.on("request", (req) => {
    networkRequests.push(req.url());
  });

  await page.goto(rootUrl, { waitUntil: "networkidle" });
  await page.locator(".timeline").waitFor({ timeout: 10000 });

  // Verify zero external (non-localhost) network requests on startup
  const externalAtStartup = networkRequests.filter((u) => !u.startsWith(rootUrl) && !u.startsWith("data:") && !u.startsWith("blob:"));
  assert.equal(externalAtStartup.length, 0, `Unexpected external startup requests: ${externalAtStartup.join(", ")}`);

  assert.deepEqual(networkRequests.filter(u => u.startsWith(rootUrl + "wam/")), [], "No SDK or module downloads at startup");
  const rootAudio = await page.evaluate(async () => {
    const sdk = await import(new URL("wam/sdk/index.js", document.baseURI).href);
    const mod = await import(new URL("wam/modules/wam-example-template/index.js", document.baseURI).href);
    const WamClass = mod.default;

    const rmsRange = (buf, startSec, endSec, sr) => {
      const a = Math.max(0, Math.floor(startSec * sr));
      const b = Math.min(buf.length, Math.floor(endSec * sr));
      let sum = 0;
      for (let i = a; i < b; i++) sum += buf[i] * buf[i];
      return Math.sqrt(sum / Math.max(1, b - a));
    };

    const sr = 48000;
    const renderEffect = async (gainVal, bypassVal) => {
      const off = new OfflineAudioContext(2, sr * 0.5, sr);
      const [groupId] = await sdk.initializeWamHost(off);
      const instance = await WamClass.createInstance(groupId, off);
      await instance.audioNode.setParameterValues({
        gain: { id: "gain", value: gainVal, normalized: false },
        bypass: { id: "bypass", value: bypassVal ? 1 : 0, normalized: false },
      });
      const osc = off.createOscillator();
      osc.type = "sine";
      osc.frequency.value = 440;
      const srcGain = off.createGain();
      srcGain.channelCount = 2;
      srcGain.channelCountMode = "explicit";
      srcGain.gain.value = 0.5;
      osc.connect(srcGain);
      srcGain.connect(instance.audioNode);
      instance.audioNode.connect(off.destination);
      osc.start(0);
      osc.stop(0.5);
      const rendered = await off.startRendering();
      const rms = rmsRange(rendered.getChannelData(0), 0.1, 0.45, sr);
      instance.audioNode.destroy();
      return rms;
    };

    const rmsLow = await renderEffect(0.25, false);
    const rmsHigh = await renderEffect(1.5, false);
    const rmsBypass = await renderEffect(0.25, true);

    // Real WAM instrument MIDI response
    const offSynth = new OfflineAudioContext(2, sr * 0.5, sr);
    const [synthGroup] = await sdk.initializeWamHost(offSynth);
    const synthInst = await WamClass.createInstance(synthGroup, offSynth);
    await synthInst.audioNode.setParameterValues({
      gain: { id: "gain", value: 1.0, normalized: false },
      bypass: { id: "bypass", value: 0, normalized: false },
    });
    const silentIn = offSynth.createConstantSource();
    silentIn.offset.value = 0;
    const silentStereo = offSynth.createGain();
    silentStereo.channelCount = 2;
    silentStereo.channelCountMode = "explicit";
    silentIn.connect(silentStereo);
    silentStereo.connect(synthInst.audioNode);
    silentIn.start(0);
    silentIn.stop(0.5);
    synthInst.audioNode.connect(offSynth.destination);
    synthInst.audioNode.scheduleEvents(
      { type: "wam-midi", time: 0.05, data: { bytes: [0x90, 60, 100] } },
      { type: "wam-midi", time: 0.35, data: { bytes: [0x80, 60, 0] } },
    );
    // MessagePort FIFO barrier before OfflineAudioContext.startRendering()
    await synthInst.audioNode.getParameterValues();
    const synthBuf = await offSynth.startRendering();
    const synthPreRms = rmsRange(synthBuf.getChannelData(0), 0.0, 0.04, sr);
    const synthActiveRms = rmsRange(synthBuf.getChannelData(0), 0.08, 0.32, sr);
    synthInst.audioNode.destroy();

    // Real WAM automation timing (gain 0.25 -> 1.50 at t = 0.25s)
    const offAuto = new OfflineAudioContext(2, sr * 0.5, sr);
    const [autoGroup] = await sdk.initializeWamHost(offAuto);
    const autoInst = await WamClass.createInstance(autoGroup, offAuto);
    await autoInst.audioNode.setParameterValues({
      gain: { id: "gain", value: 0.25, normalized: false },
      bypass: { id: "bypass", value: 0, normalized: false },
    });
    autoInst.audioNode.scheduleEvents({
      type: "wam-automation",
      time: 0.25,
      data: { id: "gain", value: 1.5, normalized: false },
    });
    // MessagePort FIFO barrier before OfflineAudioContext.startRendering()
    await autoInst.audioNode.getParameterValues();
    const oscAuto = offAuto.createOscillator();
    oscAuto.frequency.value = 440;
    const gAuto = offAuto.createGain();
    gAuto.channelCount = 2;
    gAuto.channelCountMode = "explicit";
    gAuto.gain.value = 0.5;
    oscAuto.connect(gAuto);
    gAuto.connect(autoInst.audioNode);
    autoInst.audioNode.connect(offAuto.destination);
    oscAuto.start(0);
    oscAuto.stop(0.5);
    const autoBuf = await offAuto.startRendering();
    const autoFirstHalfRms = rmsRange(autoBuf.getChannelData(0), 0.05, 0.20, sr);
    const autoSecondHalfRms = rmsRange(autoBuf.getChannelData(0), 0.30, 0.45, sr);
    autoInst.audioNode.destroy();

    // Two independent instances in the same AudioContext host group
    const offDual = new OfflineAudioContext(2, sr * 0.4, sr);
    const [dualGroup] = await sdk.initializeWamHost(offDual);
    const instA = await WamClass.createInstance(dualGroup, offDual);
    const instB = await WamClass.createInstance(dualGroup, offDual);
    await instA.audioNode.setParameterValues({ gain: { id: "gain", value: 0.25, normalized: false } });
    await instB.audioNode.setParameterValues({ gain: { id: "gain", value: 1.5, normalized: false } });
    const oscDual = offDual.createOscillator();
    oscDual.frequency.value = 440;
    const gDual = offDual.createGain();
    gDual.channelCount = 2;
    gDual.channelCountMode = "explicit";
    gDual.gain.value = 0.5;
    oscDual.connect(gDual);
    const merger = offDual.createChannelMerger(2);
    gDual.connect(instA.audioNode);
    gDual.connect(instB.audioNode);
    instA.audioNode.connect(merger, 0, 0);
    instB.audioNode.connect(merger, 0, 1);
    merger.connect(offDual.destination);
    oscDual.start(0);
    oscDual.stop(0.4);
    const dualBuf = await offDual.startRendering();
    const dualLeftRms = rmsRange(dualBuf.getChannelData(0), 0.08, 0.35, sr);
    const dualRightRms = rmsRange(dualBuf.getChannelData(1), 0.08, 0.35, sr);
    // Repeated disposal safety check
    instA.audioNode.destroy();
    try { instA.audioNode.destroy(); } catch {}
    instB.audioNode.destroy();

    return {
      rmsLow,
      rmsHigh,
      effectRatio: rmsHigh / Math.max(1e-9, rmsLow),
      rmsBypass,
      synthPreRms,
      synthActiveRms,
      autoFirstHalfRms,
      autoSecondHalfRms,
      autoRatio: autoSecondHalfRms / Math.max(1e-9, autoFirstHalfRms),
      dualLeftRms,
      dualRightRms,
      dualRatio: dualRightRms / Math.max(1e-9, dualLeftRms),
    };
  });

  report.rootAudio = rootAudio;
  assert.ok(rootAudio.effectRatio > 4.5 && rootAudio.effectRatio < 7.5, `Expected ~6x gain ratio, got ${rootAudio.effectRatio}`);
  assert.ok(rootAudio.rmsBypass > 0.30 && rootAudio.rmsBypass < 0.42, `Expected dry bypass RMS ~0.3535, got ${rootAudio.rmsBypass}`);
  assert.ok(rootAudio.synthPreRms < 1e-4, `Expected silence before MIDI note, got ${rootAudio.synthPreRms}`);
  assert.ok(rootAudio.synthActiveRms > 0.01, `Expected audible WAM synth output, got ${rootAudio.synthActiveRms}`);
  assert.ok(rootAudio.autoRatio > 4.0 && rootAudio.autoRatio < 7.5, `Expected ~6x automation ratio, got ${rootAudio.autoRatio}`);
  assert.ok(rootAudio.dualRatio > 4.5 && rootAudio.dualRatio < 7.5, `Expected ~6x independent instance ratio, got ${rootAudio.dualRatio}`);

  // ── 2. Full Production Studio UI Walkthrough (Dark, Light, Mobile, GUI Mount & Escape) ──
  await page.click('[data-act="dock"][data-name="FX Rack"]');
  const tabCount = await page.locator(".fx-view-switch .fx-view-tab").count();
  assert.equal(tabCount, 6, `Expected 6 FX view tabs (incl. WAM), got ${tabCount}`);
  await page.click('[data-act="fx-view-mode"][data-fx-view="wam"]');
  await page.locator("[data-wam-suite]").waitFor({ timeout: 5000 });

  // Add allowlisted WAM effect & wait for ready
  await page.click('[data-wam-action="add-effect"]');
  await page.locator('[data-wam-effect-slot] [data-wam-status="ready"]').first().waitFor({ timeout: 10000 });

  // Open native WAM GUI -> verify mount -> press Escape -> verify unmount & reopen
  await page.click('[data-wam-effect-slot] [data-wam-action="open-gui"]');
  await page.locator("[data-wam-gui-host] > *").first().waitFor({ timeout: 8000 });
  const guiTagName = await page.evaluate(() => {
    const c = document.querySelector("[data-wam-gui-host]");
    return c && c.firstElementChild ? c.firstElementChild.tagName : null;
  });
  assert.ok(guiTagName, "Expected mounted WAM native GUI element");

  // Press Escape inside GUI container -> verify GUI unmounts
  await page.locator("[data-wam-gui-host]").focus();
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.querySelector("[data-wam-gui-host]"));

  // Reopen GUI to prove clean destroyGui/createGui cycle
  await page.click('[data-wam-effect-slot] [data-wam-action="open-gui"]');
  await page.locator("[data-wam-gui-host] > *").first().waitFor({ timeout: 8000 });

  // Also attach as WAM instrument on the selected MIDI track
  await page.click('[data-wam-action="use-instrument"]');
  await page.locator('[data-wam-instrument-card] [data-wam-status="ready"]').waitFor({ timeout: 10000 });

  // Dark desktop screenshot (1440x900)
  const darkShot = join(SHOTS_DIR, "wave10-wam-dark-1440x900.png");
  await page.screenshot({ path: darkShot });
  report.screenshots.push(darkShot);

  // Scrolled screenshot showing mounted native WAM GUI + Ready instrument/effect slots
  await page.locator("[data-wam-gui-host]").scrollIntoViewIfNeeded();
  await page.waitForTimeout(150);
  const guiShot = join(SHOTS_DIR, "wave10-wam-gui-dark-1440x900.png");
  await page.screenshot({ path: guiShot });
  report.screenshots.push(guiShot);
  await page.locator("[data-wam-suite]").scrollIntoViewIfNeeded();

  // Switch to light theme & capture light desktop screenshot (1440x900)
  await page.evaluate(() => {
    document.documentElement.dataset.theme = "light";
  });
  await page.waitForTimeout(200);
  const lightShot = join(SHOTS_DIR, "wave10-wam-light-1440x900.png");
  await page.screenshot({ path: lightShot });
  report.screenshots.push(lightShot);

  // Switch back to dark & test Mobile 390x844 overflow <= 2px
  await page.evaluate(() => {
    document.documentElement.dataset.theme = "dark";
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(250);
  const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(mobileOverflow <= 2, `Mobile horizontal overflow exceeded 2px: ${mobileOverflow}px`);
  const mobileShot = join(SHOTS_DIR, "wave10-wam-mobile-390x844.png");
  await page.screenshot({ path: mobileShot });
  report.screenshots.push(mobileShot);

  // Verify zero console/page errors during full root + UI run
  assert.equal(pageErrors.length, 0, `Unexpected browser errors: ${pageErrors.join(" | ")}`);
  report.uiChecks = {
    fxTabCount: tabCount,
    guiTagName,
    guiEscapeAndReopen: true,
    mobileOverflowPx: mobileOverflow,
    pageErrors: pageErrors.length,
  };
  await ctxRoot.close();

  // ── 3. Nested Subpath Verification (`/nested/studio/`) ──
  const ctxNested = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const nestedPage = await ctxNested.newPage();
  const nestedRequests = [];
  const nestedErrors = [];
  nestedPage.on("request", (r) => nestedRequests.push(r.url()));
  nestedPage.on("pageerror", (e) => nestedErrors.push(e.message));
  await nestedPage.goto(nestedUrl, { waitUntil: "networkidle" });
  await nestedPage.locator(".timeline").waitFor({ timeout: 10000 });

  const nestedAudio = await nestedPage.evaluate(async () => {
    const sdk = await import(new URL("wam/sdk/index.js", document.baseURI).href);
    const mod = await import(new URL("wam/modules/wam-example-template/index.js", document.baseURI).href);
    const sr = 48000;
    const off = new OfflineAudioContext(2, sr * 0.3, sr);
    const [gid] = await sdk.initializeWamHost(off);
    const inst = await mod.default.createInstance(gid, off);
    await inst.audioNode.setParameterValues({ gain: { id: "gain", value: 1.25, normalized: false } });
    const osc = off.createOscillator();
    osc.frequency.value = 440;
    const g = off.createGain();
    g.channelCount = 2;
    g.channelCountMode = "explicit";
    g.gain.value = 0.5;
    osc.connect(g);
    g.connect(inst.audioNode);
    inst.audioNode.connect(off.destination);
    osc.start(0);
    osc.stop(0.3);
    const rendered = await off.startRendering();
    const ch = rendered.getChannelData(0);
    let sum = 0;
    for (let i = 4800; i < ch.length; i++) sum += ch[i] * ch[i];
    const rms = Math.sqrt(sum / (ch.length - 4800));
    inst.audioNode.destroy();
    return { rms, baseURI: document.baseURI };
  });

  assert.ok(nestedAudio.rms > 0.35, `Expected nested subpath WAM render RMS > 0.35, got ${nestedAudio.rms}`);
  assert.ok(
    nestedRequests.some((u) => u.includes("/nested/studio/wam/sdk/index.js")),
    "Expected SDK loaded under /nested/studio/wam/sdk/index.js",
  );
  assert.ok(
    nestedRequests.some((u) => u.includes("/nested/studio/wam/modules/wam-example-template/index.js")),
    "Expected WAM module loaded under /nested/studio/wam/modules/...",
  );
  assert.equal(nestedErrors.length, 0, `Nested subpath errors: ${nestedErrors.join(" | ")}`);
  report.nestedSubpathAudio = nestedAudio;
  await ctxNested.close();

  // ── 4. Clean Browser Without AudioWorklet Support ──
  const ctxNoWorklet = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const noWorkletPage = await ctxNoWorklet.newPage();
  const noWorkletErrors = [];
  noWorkletPage.on("pageerror", (e) => noWorkletErrors.push(e.message));
  await noWorkletPage.addInitScript(() => {
    try {
      delete window.AudioWorklet;
      delete window.AudioWorkletNode;
      Object.defineProperty(BaseAudioContext.prototype, "audioWorklet", {
        get() { return undefined; },
        configurable: true,
      });
    } catch {}
  });
  await noWorkletPage.goto(rootUrl, { waitUntil: "networkidle" });
  await noWorkletPage.locator(".timeline").waitFor({ timeout: 10000 });
  await noWorkletPage.click('[data-act="dock"][data-name="FX Rack"]');
  await noWorkletPage.click('[data-act="fx-view-mode"][data-fx-view="wam"]');
  await noWorkletPage.locator("[data-wam-suite]").waitFor({ timeout: 5000 });
  const unavailableBannerText = await noWorkletPage.locator("[data-wam-suite]").innerText();
  assert.match(unavailableBannerText, /AudioWorklet|unavailable|not supported/i);
  assert.equal(noWorkletErrors.length, 0, `No-worklet page errors: ${noWorkletErrors.join(" | ")}`);
  report.noWorkletCheck = {
    bootedCleanly: true,
    unavailableBannerShown: true,
    pageErrors: noWorkletErrors.length,
  };
  await ctxNoWorklet.close();

  console.log(JSON.stringify(report, null, 2));
} finally {
  await browser.close();
  server.close();
}
