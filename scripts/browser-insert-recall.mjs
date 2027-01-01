// Real stereo OfflineAudioContext A/B regression for insert DeviceChainHost recall.
// Usage: node scripts/browser-insert-recall.mjs [prior-pr23-dist-dir]
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";
import { chromium } from "playwright-core";

const ORIGIN = "http://insert-recall.local";
const ENTRY = "assets/audio/plugin/index.js";
const newDist = resolve("dist");
const oldDist = process.argv[2] ? resolve(process.argv[2]) : null;
assert.ok(existsSync(join(newDist, ENTRY)), `Missing built module: ${join(newDist, ENTRY)}`);
if (oldDist) assert.ok(existsSync(join(oldDist, ENTRY)), `Missing prior module: ${join(oldDist, ENTRY)}`);

const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8", ".wasm": "application/wasm" };
const chromePaths = [process.env.CHROME_PATH, "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"].filter(Boolean);
const executablePath = chromePaths.find((p) => existsSync(p));
const browser = await chromium.launch({
  ...(executablePath ? { executablePath } : { channel: "chrome" }),
  headless: true,
  args: ["--headless=new", "--disable-audio-output", "--disable-gpu", "--autoplay-policy=no-user-gesture-required", "--no-proxy-server", "--host-resolver-rules=MAP * ~NOTFOUND"],
});

const errors = [];
try {
  const page = await (await browser.newContext({ serviceWorkers: "block" })).newPage();
  page.on("pageerror", (e) => errors.push(`pageerror: ${e}`));
  page.on("console", (m) => { if (m.type() === "error") errors.push(`console: ${m.text()}`); });

  const roots = { new: newDist, ...(oldDist ? { old: oldDist } : {}) };
  await page.route("**/*", async (route) => {
    const u = new URL(route.request().url());
    if (u.origin !== ORIGIN) return route.abort();
    if (u.pathname === "/" || u.pathname === "/index.html") {
      return route.fulfill({ status: 200, contentType: MIME[".html"], body: "<!doctype html><meta charset='utf-8'><link rel='icon' href='data:,'>" });
    }
    const m = /^\/(old|new)\/(.+)$/.exec(decodeURIComponent(u.pathname));
    const root = m ? roots[m[1]] : null;
    if (!root) return route.abort();
    const file = resolve(root, normalize(m[2]).replace(/^(\.\.[/\\])+/, "").replace(/^[/\\]+/, ""));
    if (!file.startsWith(root + sep)) return route.fulfill({ status: 403, body: "Forbidden" });
    try {
      return route.fulfill({ status: 200, contentType: MIME[extname(file).toLowerCase()] || "application/octet-stream", body: await readFile(file) });
    } catch {
      return route.fulfill({ status: 404, body: "Not Found" });
    }
  });

  await page.goto(`${ORIGIN}/`, { waitUntil: "domcontentloaded" });
  const result = await page.evaluate(async ({ hasOld, entry }) => {
    const SR = 48000, FRAMES = 24000, START = 16800, END = 24000;
    await import("/new/assets/storage/project.js");
    if (hasOld) await import("/old/assets/storage/project.js");
    const newMod = await import(`/new/${entry}`);
    const oldMod = hasOld ? await import(`/old/${entry}`) : null;

    const makeSine = (hz, db) => {
      const amp = 10 ** (db / 20), d = new Float32Array(FRAMES);
      for (let i = 0; i < FRAMES; i++) d[i] = amp * Math.sin(2 * Math.PI * hz * i / SR);
      return d;
    };
    const multiL = new Float32Array(FRAMES), multiR = new Float32Array(FRAMES), zeros = new Float32Array(FRAMES);
    for (let i = 0; i < FRAMES; i++) {
      const t = i / SR;
      multiL[i] = 0.18 * Math.sin(2 * Math.PI * 120 * t) + 0.14 * Math.sin(2 * Math.PI * 440 * t) + 0.09 * Math.sin(2 * Math.PI * 2100 * t) + 0.05 * Math.sin(2 * Math.PI * 5200 * t);
      multiR[i] = 0.12 * Math.sin(2 * Math.PI * 220 * t) + 0.09 * Math.sin(2 * Math.PI * 330 * t) + 0.11 * Math.sin(2 * Math.PI * 1300 * t);
    }

    const render = async (mod, typeId, params, left, right, calibratedDSP) => {
      const ac = new OfflineAudioContext(2, FRAMES, SR);
      const buf = ac.createBuffer(2, FRAMES, SR);
      buf.getChannelData(0).set(left);
      buf.getChannelData(1).set(right);
      const src = ac.createBufferSource();
      src.buffer = buf;
      const input = ac.createGain(), output = ac.createGain();
      src.connect(input);
      output.connect(ac.destination);
      const inst = mod.defaultPluginRegistry.createInstance(typeId, { instanceId: "t1", params });
      const host = new mod.DeviceChainHost(ac, input, output, { initial: [inst], bpm: 120 });
      if (calibratedDSP !== undefined) {
        host.syncInstances([inst], 120, true);
        if (!calibratedDSP) host.syncInstances([inst], 120, false);
      }
      src.start(0);
      const rendered = await ac.startRendering();
      host.dispose();
      return [rendered.getChannelData(0), rendered.getChannelData(1)];
    };

    const maxDiff = (a, b, from = 0, to = a.length) => {
      let m = 0;
      for (let i = from; i < to; i++) m = Math.max(m, Math.abs(a[i] - b[i]));
      return m;
    };
    const stats = (a) => {
      let sq = 0, peak = 0, finite = true;
      for (let i = START; i < END; i++) {
        const v = a[i];
        if (!Number.isFinite(v)) finite = false;
        sq += v * v;
        peak = Math.max(peak, Math.abs(v));
      }
      return { rms: Math.sqrt(sq / (END - START)), peak, finite };
    };
    const db = (v) => 20 * Math.log10(Math.max(1e-12, v));

    const parityCases = [
      ["gate", "pocket.dynamics.gate", { thresholdDb: -24, outputDb: 0 }],
      ["distortion", "pocket.drive.distortion", { gain: 60, toneHz: 3400, mix: 100, outputDb: 0 }],
      ["drive", "pocket.drive.overdrive", { inputDb: 0, drive: 55, toneHz: 4500, mix: 100, outputDb: 0 }],
      ["fuzz", "pocket.drive.fuzz", { fuzz: 70, toneHz: 2600, gateBias: 15, outputDb: 0 }],
      ["saturator", "pocket.mix.saturator", { drive: 55, tone: 0, mix: 100 }],
      ["mixComp", "pocket.mix.comp", { model: "vca", threshold: -24, ratio: 4, attack: 0.005, release: 0.06, knee: 0, makeup: 0 }],
    ];
    const parity = {}, unmarked = {};
    for (const [key, typeId, params] of parityCases) {
      const next = await render(newMod, typeId, params, multiL, multiR);
      const sL = stats(next[0]), sR = stats(next[1]);
      unmarked[key] = { finite: sL.finite && sR.finite, rmsL: sL.rms, rmsR: sR.rms };
      if (oldMod) {
        const prev = await render(oldMod, typeId, params, multiL, multiR);
        parity[key] = Math.max(maxDiff(prev[0], next[0]), maxDiff(prev[1], next[1]));
      }
    }

    const compParams = { model: "vca", threshold: -24, ratio: 4, attack: 0.005, release: 0.06, knee: 0, makeup: 0 };
    const compL = makeSine(1000, -12);
    const compUn = await render(newMod, "pocket.mix.comp", compParams, compL, zeros, false);
    const compCal = await render(newMod, "pocket.mix.comp", compParams, compL, zeros, true);
    const comp = {
      unmarkedGrDb: db(stats(compUn[0]).peak) + 12,
      calibratedGrDb: db(stats(compCal[0]).peak) + 12,
      unmarkedRPeak: stats(compUn[1]).peak,
      calibratedRPeak: stats(compCal[1]).peak,
    };

    const gateParams = { thresholdDb: -24, outputDb: 0 };
    const gateSig = makeSine(1000, -20);
    const gateDryRms = stats(gateSig).rms;
    const gateUn = await render(newMod, "pocket.dynamics.gate", gateParams, gateSig, gateSig, false);
    const gateCal = await render(newMod, "pocket.dynamics.gate", gateParams, gateSig, gateSig, true);
    const gate = {
      unmarkedGainDb: db(stats(gateUn[0]).rms / gateDryRms),
      calibratedGainDb: db(stats(gateCal[0]).rms / gateDryRms),
      unmarkedDiff: Math.max(maxDiff(gateUn[0], gateSig, START, END), maxDiff(gateUn[1], gateSig, START, END)),
      calibratedDiff: Math.max(maxDiff(gateCal[0], gateSig, START, END), maxDiff(gateCal[1], gateSig, START, END)),
    };

    return { parity, unmarked, comp, gate };
  }, { hasOld: Boolean(oldDist), entry: ENTRY });

  assert.equal(errors.length, 0, errors.join(" | "));
  for (const [k, s] of Object.entries(result.unmarked)) {
    assert.ok(s.finite && s.rmsL > 1e-4 && s.rmsR > 1e-4, `Invalid unmarked output ${k}: ${JSON.stringify(s)}`);
  }
  for (const [k, d] of Object.entries(result.parity)) {
    assert.ok(d <= 1e-6, `Unmarked parity ${k}: ${d}`);
  }
  assert.ok(Math.abs(result.comp.unmarkedGrDb + 4.5) <= 0.3, `Unmarked L-only comp GR: ${result.comp.unmarkedGrDb}`);
  assert.ok(Math.abs(result.comp.calibratedGrDb + 9.0) <= 0.3, `Calibrated L-only comp GR: ${result.comp.calibratedGrDb}`);
  assert.ok(result.comp.calibratedGrDb < result.comp.unmarkedGrDb - 3.5, `Expected linked comp GR delta: ${JSON.stringify(result.comp)}`);
  assert.ok(result.comp.unmarkedRPeak === 0 && result.comp.calibratedRPeak === 0, `Silent R channel leaked: ${JSON.stringify(result.comp)}`);
  assert.ok(Math.abs(result.gate.calibratedGainDb) <= 0.1 && result.gate.calibratedDiff <= 1e-3, `Calibrated gate not unity: ${JSON.stringify(result.gate)}`);
  assert.ok(result.gate.unmarkedGainDb < -3.0 && result.gate.unmarkedDiff > 0.03, `Unmarked gate unexpected: ${JSON.stringify(result.gate)}`);
  assert.ok(result.gate.calibratedGainDb - result.gate.unmarkedGainDb > 3.0, `Expected gate delta: ${JSON.stringify(result.gate)}`);
  console.log(JSON.stringify({ ok: true, comparedPriorDist: Boolean(oldDist), ...result }));
} finally {
  await browser.close();
}
