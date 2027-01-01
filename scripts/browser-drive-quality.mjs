// After npm run build, run: node scripts/browser-drive-quality.mjs
// Headless Chrome OfflineAudioContext probe for pocket.drive.distortion and pocket.drive.fuzz.
// Compare the same pedals with and without quarter-step smoothing. Only built assets are served.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { realpath } from "node:fs/promises";
import { sep } from "node:path";
import { chromium } from "playwright-core";

const origin = "http://127.0.0.1";
const dist = await realpath("dist");
const chromePaths = [process.env.CHROME_PATH, "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"].filter(Boolean);
const executablePath = chromePaths.find(p => existsSync(p));
const browser = await chromium.launch({
  ...(executablePath ? { executablePath } : { channel: "chrome" }),
  headless: true,
  args: ["--disable-audio-output", "--autoplay-policy=no-user-gesture-required", "--no-proxy-server", "--host-resolver-rules=MAP * ~NOTFOUND"],
});

try {
  const context = await browser.newContext({ serviceWorkers: "block" });
  const errors = [];
  await context.route("**/*", async route => {
    const url = new URL(route.request().url());
    if (url.href === origin + "/") {
      return route.fulfill({
        contentType: "text/html",
        body: '<!doctype html><link rel="icon" href="data:,">',
        headers: { "Content-Security-Policy": "default-src 'none'; script-src 'self'; img-src data:" },
      });
    }
    if (url.origin === origin && url.pathname.startsWith("/assets/") && url.pathname.endsWith(".js")) {
      const path = await realpath(dist + url.pathname).catch(() => null);
      if (path?.startsWith(dist + sep)) return route.fulfill({ path, contentType: "text/javascript" });
    }
    errors.push(`Unexpected request: ${url.href}`);
    return route.abort();
  });

  const page = await context.newPage();
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(origin);

  const report = await page.evaluate(async () => {
    await import("/assets/storage/project.js");
    const { defaultPluginRegistry: registry } = await import("/assets/audio/plugin/index.js");
    const N = 8192;
    let calibratedDSP = false;
    const round = (v, d = 3) => Number.isFinite(v) ? Number(v.toFixed(d)) : v;
    const db = p => 10 * Math.log10(Math.max(1e-24, p));
    const wrapDeg = rad => {
      const deg = ((rad * 180) / Math.PI + 540) % 360 - 180;
      return deg;
    };
    const pickOddBin = (hz, sr) => {
      let k = Math.max(1, Math.round((hz * N) / sr));
      if (k % 2 === 0) k += (k * sr) / N < hz ? 1 : -1;
      return Math.max(1, Math.min(N / 2 - 1, k));
    };

    function fft(samples) {
      const re = new Float64Array(N);
      const im = new Float64Array(N);
      re.set(samples);
      for (let i = 1, j = 0; i < N; i++) {
        let bit = N >> 1;
        for (; j & bit; bit >>= 1) j ^= bit;
        j ^= bit;
        if (i < j) { const tr = re[i]; re[i] = re[j]; re[j] = tr; }
      }
      for (let len = 2; len <= N; len <<= 1) {
        const half = len >> 1;
        const ang = (-2 * Math.PI) / len;
        const wRe = Math.cos(ang), wIm = Math.sin(ang);
        for (let i = 0; i < N; i += len) {
          let cRe = 1, cIm = 0;
          for (let j = 0; j < half; j++) {
            const uRe = re[i + j], uIm = im[i + j];
            const vRe = re[i + j + half] * cRe - im[i + j + half] * cIm;
            const vIm = re[i + j + half] * cIm + im[i + j + half] * cRe;
            re[i + j] = uRe + vRe;
            im[i + j] = uIm + vIm;
            re[i + j + half] = uRe - vRe;
            im[i + j + half] = uIm - vIm;
            const nRe = cRe * wRe - cIm * wIm;
            cIm = cRe * wIm + cIm * wRe;
            cRe = nRe;
          }
        }
      }
      return { re, im };
    }

    function analyzeTone(seg, k, sr) {
      const { re, im } = fft(seg);
      const binPower = b => (b === 0 || b === N / 2 ? 1 : 2) * (re[b] * re[b] + im[b] * im[b]) / (N * N);
      const fundP = binPower(k);
      let harmP = 0, aliasP = 0, topAliasP = 0, topAliasBin = 0;
      for (let b = 1; b <= N / 2; b++) {
        if (b === k) continue;
        const p = binPower(b);
        if (b % k === 0) {
          harmP += p;
        } else {
          aliasP += p;
          if (p > topAliasP) { topAliasP = p; topAliasBin = b; }
        }
      }
      let sq = 0, sum = 0, peak = 0;
      for (let i = 0; i < N; i++) { const v = seg[i]; sq += v * v; sum += v; peak = Math.max(peak, Math.abs(v)); }
      return {
        hz: round((k * sr) / N, 2),
        bin: k,
        dc: round(sum / N, 6),
        rmsDb: round(db(sq / N)),
        peakAbs: round(peak, 5),
        fundDb: round(db(fundP)),
        thdDb: round(db(harmP / Math.max(1e-24, fundP))),
        aliasNormDb: round(db(aliasP / Math.max(1e-24, fundP))),
        topAliasHz: round((topAliasBin * sr) / N, 1),
        topAliasDb: round(db(topAliasP / Math.max(1e-24, fundP))),
        phaseDeg: round(wrapDeg(Math.atan2(re[k], -im[k])), 2),
      };
    }

    function diffStats(a, b, start = 0) {
      let maxAbs = 0, sq = 0;
      const len = a.length - start;
      for (let i = start; i < a.length; i++) {
        const d = a[i] - b[i];
        const ad = Math.abs(d);
        if (ad > maxAbs) maxAbs = ad;
        sq += d * d;
      }
      return { maxAbs: round(maxAbs, 7), rmsDb: round(db(sq / Math.max(1, len))) };
    }

    async function renderDevice(typeId, sr, reduced, input, params = {}, bypass = false) {
      const ctx = new OfflineAudioContext(2, input.length, sr);
      const buf = ctx.createBuffer(2, input.length, sr);
      buf.getChannelData(0).set(input);
      // Leave the other channel silent to catch crossfeed.
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const def = registry.get(typeId);
      const inst = registry.createInstance(typeId);
      Object.assign(inst.params, params, { reduceAliasing: reduced });
      inst.bypass = bypass;
      const proc = def.createProcessor({ calibratedDSP, context: ctx, sampleRate: sr, bpm: 120, isOffline: true }, inst);
      if (proc.getLatencySamples() !== 0) throw Error("Added latency");
      src.connect(proc.input);
      proc.output.connect(ctx.destination);
      src.start(0);
      try {
        const rendered = await ctx.startRendering();
        if (rendered.getChannelData(1).some(x => x !== 0)) throw Error("Silent channel changed");
        const out = rendered.getChannelData(0);
        if (out.some(x => !Number.isFinite(x))) throw Error("Nonfinite output");
        return out;
      } finally {
        proc.dispose();
      }
    }

    const specs = [
      { typeId: "pocket.drive.distortion", defaults: { gain: 60, toneHz: 3400, mix: 100, outputDb: 0 }, dryMix: { gain: 80, toneHz: 3400, mix: 0, outputDb: 0 }, bypassParams: { gain: 80, toneHz: 3400, mix: 100, outputDb: 6 } },
      { typeId: "pocket.drive.fuzz", defaults: { fuzz: 70, toneHz: 2600, gateBias: 15, outputDb: 0 }, dryMix: null, bypassParams: { fuzz: 85, toneHz: 2600, gateBias: 30, outputDb: 6 } },
    ];

    const results = [];
    for (const sr of [44100, 48000]) {
      const total = Math.max(N + Math.round(0.3 * sr), Math.round(0.5 * sr));
      const start = total - N;
      const makeCoherent = (hz, amp = 0.5) => {
        const k = pickOddBin(hz, sr);
        const sig = new Float32Array(total);
        for (let i = 0; i < total; i++) sig[i] = amp * Math.sin((2 * Math.PI * k * (i - start)) / N);
        return { k, sig };
      };
      const multi = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        const t = i / sr;
        multi[i] = 0.18 * Math.sin(2 * Math.PI * 110 * t) + 0.16 * Math.sin(2 * Math.PI * 440 * t) + 0.12 * Math.sin(2 * Math.PI * 2200 * t);
      }
      const impLen = 4096, impAt = 256;
      const impulse = new Float32Array(impLen);
      impulse[impAt] = 0.8;

      const analyzeImpulse = out => {
        let onset = -1, peakAt = 0, peakAbs = 0, preRing = 0, tailSq = 0;
        for (let i = 0; i < out.length; i++) {
          const av = Math.abs(out[i]);
          if (i < impAt && av > preRing) preRing = av;
          if (i >= impAt && onset < 0 && av > 1e-6) onset = i - impAt;
          if (av > peakAbs) { peakAbs = av; peakAt = i - impAt; }
          if (i >= impAt + 256) tailSq += out[i] * out[i];
        }
        return {
          onsetOffset: onset,
          peakOffset: peakAt,
          peakAbs: round(peakAbs, 5),
          preRingPeak: round(preRing, 7),
          tailRmsDb: round(db(tailSq / Math.max(1, out.length - (impAt + 256)))),
        };
      };

      const smallImpulse = new Float32Array(impLen);
      smallImpulse[impAt] = 0.025;
      for (calibratedDSP of [false, true]) for (const spec of specs) {
        const tones = {
          hf5k: makeCoherent(5003), hf3k: makeCoherent(3713), hf7k: makeCoherent(7000), hf1k: makeCoherent(997),
          cutoff: makeCoherent(spec.defaults.toneHz),
          lf30: makeCoherent(30),
          lf100: makeCoherent(100),
        };
        const byMode = {};
        const impRaw = {};
        for (const enabled of [false, true]) {
          const key = enabled ? "reduced" : "classic";
          const toneMetrics = {};
          for (const [name, { k, sig }] of Object.entries(tones)) {
            const out = await renderDevice(spec.typeId, sr, enabled, sig, spec.defaults);
            toneMetrics[name] = analyzeTone(out.subarray(start, start + N), k, sr);
          }
          const impOut = await renderDevice(spec.typeId, sr, enabled, impulse, spec.defaults);
          impRaw[key] = impOut;
          const small = await renderDevice(spec.typeId, sr, enabled, smallImpulse, spec.defaults);
          const hot = makeCoherent(5003, 0.92);
          const highDrive = await renderDevice(spec.typeId, sr, enabled, hot.sig, {
            ...spec.defaults, [spec.dryMix ? "gain" : "fuzz"]: 100,
          });
          toneMetrics.hot = analyzeTone(highDrive.subarray(start), hot.k, sr);
          const dryOut = spec.dryMix ? await renderDevice(spec.typeId, sr, enabled, multi, spec.dryMix) : null;
          const bypOut = await renderDevice(spec.typeId, sr, enabled, multi, spec.bypassParams, true);
          byMode[key] = {
            tones: toneMetrics,
            impulse: analyzeImpulse(impOut), small: analyzeImpulse(small),
            dryMix: dryOut ? { supported: true, ...diffStats(dryOut, multi) } : { supported: false },
            bypass: diffStats(bypOut, multi),
          };
        }
        const f = byMode.classic.tones;
        const t = byMode.reduced.tones;
        const delta = {};
        for (const name of Object.keys(f)) {
          delta[name] = {
            fundDb: round(t[name].fundDb - f[name].fundDb),
            aliasNormDb: round(t[name].aliasNormDb - f[name].aliasNormDb),
            thdDb: round(t[name].thdDb - f[name].thdDb),
            dc: round(t[name].dc - f[name].dc, 6),
            phaseDeg: round(wrapDeg(((t[name].phaseDeg - f[name].phaseDeg) * Math.PI) / 180), 2),
          };
        }
        results.push({
          sampleRate: sr, calibratedDSP,
          device: spec.typeId,
          ...byMode,
          deltaTrueMinusFalse: {
            tones: delta,
            impulseDiff: diffStats(impRaw.reduced, impRaw.classic),
          },
        });
      }
    }
    return results;
  });

  assert.deepEqual(errors, []);
  for (const row of report) {
    const { classic, reduced, deltaTrueMinusFalse: { tones } } = row;
    const label = [row.device, row.sampleRate, row.calibratedDSP].join(" ");
    console.log(label, "5 kHz alias delta (dB)", tones.hf5k.aliasNormDb, "max drive", tones.hot.aliasNormDb);
    for (const key of ["small", "impulse"]) {
      assert.equal(reduced[key].onsetOffset, 0, label);
      assert.equal(reduced[key].peakOffset, classic[key].peakOffset, label);
      assert.equal(reduced[key].preRingPeak, 0, label);
    }
    assert.ok(reduced.bypass.maxAbs < 1e-6, label);
    if (reduced.dryMix.supported) assert.ok(reduced.dryMix.maxAbs < 1e-6, label);
    for (const tone of [tones.hf3k, tones.hf5k, tones.hf7k, tones.hot]) {
      assert.ok(tone.aliasNormDb < -2 && Math.abs(tone.fundDb) < 0.5, label + JSON.stringify(tone));
    }
    for (const tone of [tones.lf100, tones.hf1k]) {
      assert.ok(Math.abs(tone.phaseDeg) < 0.1 && Math.abs(tone.thdDb) < 0.2, label + JSON.stringify(tone));
    }
  }
} finally {
  await browser.close();
}
