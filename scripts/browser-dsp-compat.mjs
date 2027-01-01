// Real OfflineAudioContext A/B regression for strip buildPluginChain.
// Usage: node scripts/browser-dsp-compat.mjs [prior-pr23-dist-dir]
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";
import { chromium } from "playwright-core";

const ORIGIN = "http://dsp-compat.local";
const ENTRY = "assets/audio/plugins.js";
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
  args: ["--headless=new", "--disable-audio-output", "--disable-gpu", "--autoplay-policy=no-user-gesture-required"],
});

const errors = [];
try {
  const page = await (await browser.newContext()).newPage();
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
    const SR = 48000, FRAMES = 24000, START = 9600, END = 21600;
    await import("/new/assets/storage/project.js");
    if (hasOld) await import("/old/assets/storage/project.js");
    const newMod = await import(`/new/${entry}`);
    const oldMod = hasOld ? await import(`/old/${entry}`) : null;
    const irCache = new WeakMap();
    const makeImpulse = (ac) => {
      if (irCache.has(ac)) return irCache.get(ac);
      const buf = ac.createBuffer(2, Math.round(ac.sampleRate * 0.25), ac.sampleRate);
      let s = 0x6d2b79f5;
      const rand = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      for (let ch = 0; ch < 2; ch++) {
        const d = buf.getChannelData(ch);
        for (let i = 0; i < d.length; i++) d[i] = (rand() * 2 - 1) * (1 - i / d.length) ** 3;
      }
      irCache.set(ac, buf);
      return buf;
    };
    const makeSig = (hz, amp) => {
      const data = new Float32Array(FRAMES);
      for (let i = 0; i < FRAMES; i++) {
        const t = i / SR;
        data[i] = hz ? amp * Math.sin(2 * Math.PI * hz * t)
          : 0.15 * Math.sin(2 * Math.PI * 120 * t) + 0.14 * Math.sin(2 * Math.PI * 440 * t)
            + 0.11 * Math.sin(2 * Math.PI * 1800 * t) + 0.08 * Math.sin(2 * Math.PI * 5000 * t);
      }
      return data;
    };
    const render = async (mod, fx, sig) => {
      const ac = new OfflineAudioContext(2, FRAMES, SR);
      const buf = ac.createBuffer(2, FRAMES, SR);
      buf.getChannelData(0).set(sig);
      buf.getChannelData(1).set(sig);
      const src = ac.createBufferSource();
      src.buffer = buf;
      const input = ac.createGain(), output = ac.createGain();
      src.connect(input);
      output.connect(ac.destination);
      const handle = mod.buildPluginChain(ac, input, output, fx, makeImpulse, 120);
      src.start(0);
      const rendered = await ac.startRendering();
      handle.disconnect();
      return rendered.getChannelData(0);
    };
    const maxDiff = (a, b) => { let m = 0; for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i] - b[i])); return m; };
    const stats = (a) => {
      let sq = 0, peak = 0;
      for (let i = START; i < END; i++) { sq += a[i] * a[i]; peak = Math.max(peak, Math.abs(a[i])); }
      return { rms: Math.sqrt(sq / (END - START)), peak };
    };
    const gainDb = (out, inp) => 20 * Math.log10(Math.max(1e-12, stats(out).rms / Math.max(1e-12, stats(inp).rms)));

    const multi = makeSig(0, 0), hpfSig = makeSig(100, 0.5), lpfSig = makeSig(4000, 0.5);
    const tapeSig = makeSig(1000, Math.pow(10, -12 / 20));
    const parityCases = [
      ["empty", {}],
      ["hpf100", { hpf: 100 }],
      ["lpf4000", { lpf: 4000 }],
      ["strip", { hpf: 100, low: 2, mid: -1.5, high: 3, drive: 35, compression: 30, reverb: 20 }],
      ["extended", { drive: 40, tape: 50, lpf: 8000, amp: "tweed-crunch", ampGain: 45 }],
      ["tape60", { tape: 60 }],
    ];
    const parity = {};
    if (oldMod) for (const [k, fx] of parityCases) parity[k] = maxDiff(await render(oldMod, fx, multi), await render(newMod, fx, multi));

    const filterDb = {
      ...(oldMod ? { oldHpf100: gainDb(await render(oldMod, { hpf: 100 }, hpfSig), hpfSig), oldLpf4000: gainDb(await render(oldMod, { lpf: 4000 }, lpfSig), lpfSig) } : {}),
      newHpfUnmarked: gainDb(await render(newMod, { hpf: 100 }, hpfSig), hpfSig),
      newHpfCalibrated: gainDb(await render(newMod, { hpf: 100, calibratedDSP: true }, hpfSig), hpfSig),
      newLpfUnmarked: gainDb(await render(newMod, { lpf: 4000 }, lpfSig), lpfSig),
      newLpfCalibrated: gainDb(await render(newMod, { lpf: 4000, calibratedDSP: true }, lpfSig), lpfSig),
    };
    const dry = await render(newMod, {}, multi);
    const bypass = {
      zeroDriveTape: maxDiff(dry, await render(newMod, { drive: 0, tape: 0 }, multi)),
      driveBypass: maxDiff(dry, await render(newMod, { drive: 65, bypassAmp: true }, multi)),
      tapeBypass: maxDiff(dry, await render(newMod, { tape: 70, bypassAmp: true }, multi)),
      flaggedBypass: maxDiff(dry, await render(newMod, { drive: 65, tape: 70, bypassAmp: true, calibratedDSP: true, tapeAutoGain: true }, multi)),
    };
    const tapeRaw = await render(newMod, { tape: 60 }, tapeSig);
    const tapeAuto = await render(newMod, { tape: 60, tapeAutoGain: true }, tapeSig);
    const autoStats = stats(tapeAuto);
    const tape = { rawGainDb: gainDb(tapeRaw, tapeSig), autoGainDb: gainDb(tapeAuto, tapeSig), autoPeak: autoStats.peak, autoRms: autoStats.rms, diffFromDry: maxDiff(tapeAuto, tapeSig) };
    return { parity, filterDb, bypass, tape };
  }, { hasOld: Boolean(oldDist), entry: ENTRY });

  assert.equal(errors.length, 0, errors.join(" | "));
  for (const [k, d] of Object.entries(result.parity)) assert.ok(d <= 1e-6, `Unmarked parity ${k}: ${d}`);
  const near = (v, target, label) => assert.ok(Math.abs(v - target) <= 0.05, `${label}: ${v.toFixed(4)} dB vs ${target} dB`);
  if (oldDist) { near(result.filterDb.oldHpf100, 0.707, "old HPF 100 Hz"); near(result.filterDb.oldLpf4000, 0.707, "old LPF 4 kHz"); }
  near(result.filterDb.newHpfUnmarked, 0.707, "new unmarked HPF 100 Hz");
  near(result.filterDb.newLpfUnmarked, 0.707, "new unmarked LPF 4 kHz");
  near(result.filterDb.newHpfCalibrated, -3.01, "new calibrated HPF 100 Hz");
  near(result.filterDb.newLpfCalibrated, -3.01, "new calibrated LPF 4 kHz");
  for (const [k, d] of Object.entries(result.bypass)) assert.ok(d <= 1e-6, `Dry bypass ${k}: ${d}`);
  assert.ok(result.tape.autoRms > 0 && result.tape.autoPeak < 1, `Invalid tape output: ${JSON.stringify(result.tape)}`);
  assert.ok(result.tape.diffFromDry > 1e-3, `Active tape had no effect: ${result.tape.diffFromDry}`);
  assert.ok(result.tape.autoGainDb > result.tape.rawGainDb + 1.5, `tapeAutoGain did not restore gain: ${JSON.stringify(result.tape)}`);
  assert.ok(Math.abs(result.tape.autoGainDb) <= 2.0, `tapeAutoGain off unity: ${result.tape.autoGainDb.toFixed(3)} dB`);
  console.log(JSON.stringify({ ok: true, comparedPriorDist: Boolean(oldDist), ...result }));
} finally {
  await browser.close();
}
