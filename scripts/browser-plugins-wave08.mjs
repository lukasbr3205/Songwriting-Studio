import assert from "node:assert/strict";
import os from "node:os";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { chromium } from "playwright-core";

const distDir = path.resolve("dist");
const outDir = process.env.SHOTS_DIR || fs.mkdtempSync(path.join(os.tmpdir(), "sampler-screens-"));
fs.mkdirSync(outDir, { recursive: true });

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".ico": "image/x-icon",
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || "/").split("?")[0];
      let filePath = path.join(distDir, cleanUrl === "/" ? "index.html" : cleanUrl);
      if (!filePath.startsWith(distDir + path.sep)) { res.writeHead(404).end(); return; }
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(distDir, "index.html");
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, "::1", () => {
      const addr = server.address();
      resolve({ server, url: `http://[::1]:${addr.port}/` });
    });
  });
}

function makeTestWavBytes(sampleRate = 44100, durationSec = 0.25) {
  const frames = Math.round(sampleRate * durationSec);
  const dataSize = frames * 2;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(dataSize, 40);
  for (let i = 0; i < frames; i++) {
    const s = Math.sin((2 * Math.PI * 523.25 * i) / sampleRate) * 0.7 * Math.exp(-3 * i / frames);
    buf.writeInt16LE(Math.round(s * 32767), 44 + i * 2);
  }
  return buf;
}

const { server, url } = await startServer();
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--disable-audio-output"],
});

const consoleErrors = [];
const pageErrors = [];

try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  page.setDefaultTimeout(6000);
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => pageErrors.push(String(err)));

  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForTimeout(300);

  await page.evaluate(() => { document.querySelector('[data-act="close-welcome"], .welcome-skip, .tour-skip')?.click(); });
  // Open FX Rack dock and switch to Sampler tab
  await page.click('[data-act="dock"][data-name="FX Rack"]');
  await page.waitForTimeout(200);

  // Select a MIDI/Chord track if current is audio/drum, or click Sampler tab first
  const samplerTab = page.locator('[data-act="fx-view-mode"][data-fx-view="sampler"]');
  await samplerTab.waitFor({ state: "visible", timeout: 8000 });
  await samplerTab.click();
  await page.waitForTimeout(200);

  // If on an audio/drum track, click "+ New Sampler Track", else click "Load Demo Bank"
  const createBtn = page.locator('[data-act="sampler-create-track"]');
  if (await createBtn.count()) {
    await createBtn.click();
  } else {
    await page.locator('[data-act="sampler-load-demo"]').click();
  }
  await page.waitForTimeout(250);

  const zoneCountAfterDemo = await page.locator("[data-sampler-editor]").getAttribute("data-sampler-zone-count");
  if (Number(zoneCountAfterDemo) !== 12) {
    throw new Error(`Expected 12 demo zones, got ${zoneCountAfterDemo}`);
  }

  // Test WAV import via file input
  const wavBuf = makeTestWavBytes();
  await page.locator("[data-sampler-import-input]").setInputFiles({
    name: "custom-bell.wav",
    mimeType: "audio/wav",
    buffer: wavBuf,
  });
  await page.waitForTimeout(350);

  const zoneCountAfterImport = await page.locator("[data-sampler-editor]").getAttribute("data-sampler-zone-count");
  if (Number(zoneCountAfterImport) !== 13) {
    throw new Error(`Expected 13 zones after WAV import, got ${zoneCountAfterImport}`);
  }

  // Adjust waveform zoom to 4x and verify SVG updates
  await page.locator("[data-sampler-zoom]").evaluate((el) => {
    el.value = "4";
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await page.waitForTimeout(150);
  const zoomAttr = await page.locator("[data-sampler-waveform-svg]").getAttribute("data-zoom");
  if (zoomAttr !== "4") throw new Error(`Expected zoom=4, got ${zoomAttr}`);

  await page.locator('[data-act="sampler-audition"]').click();
  await page.locator('[data-sampler-zone-param="pan"]').fill("0.65");
  await page.keyboard.press("Tab");
  await page.locator('[data-sampler-zone-param="pan"][value="0.65"]').waitFor();
  await page.locator('[data-act="undo"]').first().evaluate(el => el.click());
  await page.locator('[data-sampler-zone-param="pan"][value="0"]').waitFor();
  await page.locator('[data-act="redo"]').first().evaluate(el => el.click());
  await page.locator('[data-sampler-zone-param="pan"][value="0.65"]').waitFor();
  // Cancel while reading a dropped file. No project or IndexedDB change.
  await page.evaluate(bytes => {
    const drop = new DataTransfer();
    drop.items.add(new File([Uint8Array.from(bytes)], "cancel.wav", { type: "audio/wav" }));
    document.querySelector("[data-sampler-editor]").dispatchEvent(
      new DragEvent("drop", { dataTransfer: drop, bubbles: true, cancelable: true }));
    document.querySelector('[data-act="sampler-abort"]').click();
  }, [...wavBuf]);
  await page.waitForFunction(() => document.querySelector("#status").textContent.includes("cancelled"));
  assert.equal(await page.locator("[data-sampler-editor]").getAttribute("data-sampler-zone-count"), "13");
  // Audition key on mapping keyboard
  await page.locator('[data-act="sampler-key-audition"][data-midi="60"]').click();
  await page.waitForTimeout(150);

  await page.locator("[data-sampler-editor]").scrollIntoViewIfNeeded();
  await page.waitForTimeout(150);
  // Desktop Dark screenshot
  await page.screenshot({ path: path.join(outDir, "wave08-sampler-dark-1440.png"), fullPage: false });

  // Switch to Light theme and screenshot
  await page.evaluate(() => document.documentElement.setAttribute("data-theme", "light"));
  await page.waitForTimeout(150);
  await page.screenshot({ path: path.join(outDir, "wave08-sampler-light-1440.png"), fullPage: false });

  // Mobile 390x844 Dark layout & overflow check
  await page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(250);
  await page.locator("[data-sampler-editor]").scrollIntoViewIfNeeded();
  await page.waitForTimeout(150);
  const overflow = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - window.innerWidth));
  await page.screenshot({ path: path.join(outDir, "wave08-sampler-mobile-390.png"), fullPage: false });

  const audio = await page.evaluate(async () => {
    const engine = await import("./assets/audio/samplerEngine.js");
    const { mixdown, decodeWav } = await import("./assets/audio/wav.js");
    const { renderStems, stemPlan } = await import("./assets/audio/stems.js");
    const { samples } = await import("./assets/audio/webAudioSink.js");
    const { prepareAudio } = await import("./assets/studio/recording.js");
    const { IndexedDbProjectStore } = await import("./assets/storage/db.js");
    const { createBackup, restoreBackup } = await import("./assets/storage/backup.js");
    const patch = engine.createDemoMultisamplePatch();
    const zone = { ...patch.zones[0], assetId: "fixture", lowKey: 0, highKey: 127, rootKey: 69,
      velMin: 1, velMax: 127, loopStartFrac: 0.2, loopEndFrac: 0.8, loopCrossfadeMs: 10 };
    patch.zones = [zone];
    patch.filter.enabled = false;
    patch.ampEnv = { attack: .005, decay: .1, sustain: 1, release: .03 };
    const source = new IndexedDbProjectStore({ dbName: "source" });
    const pcm = Float32Array.from({ length: 11025 }, (_, i) => 0.5 * Math.sin(2 * Math.PI * 440 * i / 44100));
    const bytes = engine.encodeMonoPcm16Wav(pcm, 44100);
    await source.putAudio(zone.assetId, bytes.buffer, "audio/wav");
    const p = { version: 2, id: crypto.randomUUID(), name: "Test", key: "C", mode: "major", ppq: 480,
      tempoMap: [{ tick: 0, bpm: 120 }], timeSignatures: [{ tick: 0, numerator: 4, denominator: 4 }],
      tracks: [{ id: "t", kind: "midi", name: "Sampler", gainDb: -6, pan: 0, mute: false, solo: false,
        instrument: "piano", samplerPatch: patch, clips: [{ id: "c", kind: "midi", startTick: 0, lengthTicks: 960,
          notes: [{ tick: 0, durationTicks: 480, pitch: 69, velocity: 100 }, { tick: 480, durationTicks: 480, pitch: 81, velocity: 100 }] }] }] };
    const bundle = await createBackup(p, source);
    const fresh = new IndexedDbProjectStore({ dbName: "empty" });
    const project = (await restoreBackup(bundle, fresh)).project;
    samples.clear();
    await prepareAudio(project, fresh);
    const asset = project.tracks[0].samplerPatch.zones[0].assetId;
    if (asset === zone.assetId || samples.get(asset)?.sampleRate !== 44100) throw Error("Invalid restored sample");
    const report = [];
    for (const sampleRate of [44100, 48000]) {
      const options = { sampleRate, bypassMasterNonlinear: true, includeReturns: false, tailSeconds: .2 };
      const mix = decodeWav(await mixdown(project, options));
      let stem;
      await renderStems(project, stemPlan(project), false, new AbortController().signal, () => {},
        async (proj, opts) => {
          const wav = await mixdown(proj, opts);
          stem = decodeWav(wav);
          return wav;
        }, options);
      const frequency = (audio, start) => {
        const data = audio.channelData[0];
        const first = Math.round(start * sampleRate);
        let crossings = 0;
        for (let i = first; i < first + sampleRate * 0.15; i++) {
          if (data[i - 1] < 0 && data[i] >= 0) crossings++;
        }
        return Math.round(crossings / 0.15);
      };
      // Measure after several loop restarts, well past the end of the source WAV.
      for (const out of [mix, stem]) {
        const root = frequency(out, .32), octave = frequency(out, .82);
        if (Math.abs(root - 440) > 7 || Math.abs(octave - 880) > 7) throw Error(`Wrong pitch: ${root} / ${octave}`);
        if (out.channelData[0].slice(sampleRate * 1.15).some(x => Math.abs(x) > .0002)) throw Error("Unexpected tail");
        report.push({ sampleRate, output: out === mix ? "mix" : "stem", root, octave });
      }
      const renderNote = async (triggerMode, fade = 0) => {
        const ctx = new OfflineAudioContext(2, sampleRate * 0.4, sampleRate);
        const z = { ...zone, assetId: asset, triggerMode, loopEnabled: true, velMax: 79, pan: -1 };
        const second = { ...z, id: "second", velMin: 80, velMax: 127, pan: 1 };
        const handle = engine.renderSamplerVoice(ctx, ctx.destination, { ...patch, velocityFade: fade, zones: [z, second] },
          samples, { pitch: 69, when: 0, durationSec: 1, velocity: 79 / 127 });
        handle.release(.04);
        const rendered = await ctx.startRendering();
        return [0, 1].map(i => Math.max(...rendered.getChannelData(i).slice(sampleRate * .1, sampleRate * .15)));
      };
      const gate = await renderNote("note"), shot = await renderNote("one-shot"), blend = await renderNote("one-shot", 8);
      if (gate[0] !== 0 || shot[0] < .05 || shot[1] > .001 || blend[0] < .02 || blend[1] < .02)
        throw Error("Gate, one-shot or velocity fade failed");
    }
    return report;
  });

  if (overflow > 2) throw new Error(`Mobile horizontal overflow ${overflow}px > 2px`);
  if (pageErrors.length > 0) throw new Error(`Page errors: ${pageErrors.join("; ")}`);
  if (consoleErrors.length > 0) throw new Error(`Console errors: ${consoleErrors.join("; ")}`);

  console.log(JSON.stringify({
    ok: true, audio,
    zoneCountAfterDemo: Number(zoneCountAfterDemo),
    zoneCountAfterImport: Number(zoneCountAfterImport),
    zoomAttr,
    mobileOverflowPx: overflow,
    screenshots: [
      "wave08-sampler-dark-1440.png",
      "wave08-sampler-light-1440.png",
      "wave08-sampler-mobile-390.png",
    ],
  }, null, 2));
} finally {
  await browser.close();
  server.close();
}
