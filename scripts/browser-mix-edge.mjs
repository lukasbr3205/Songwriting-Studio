// Render the registered production processors and exercise their actual automation.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import fs from "node:fs";
const base = new URL(process.argv[2] ?? "http://127.0.0.1:4173/");
assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(base.hostname));
const executablePath = ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"].find(p => fs.existsSync(p));
const browser = await chromium.launch({
  headless: true,
  ...(executablePath ? { executablePath } : { channel: "chrome" }),
  args: ["--disable-audio-output"],
});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(base.href);
  const results = await page.evaluate(async () => {
    const { defaultPluginRegistry: registry, biquadMagDb } = await import("./assets/audio/plugin/index.js");
    const db = x => 20 * Math.log10(Math.max(1e-10, x));
    const report = [];
    const check = (ok, name, v) => { if (!ok) throw Error(name + ": " + v); };
    for (const sampleRate of [44100, 48000]) {
      async function render(device, params, freq = 1000, amplitude = .3, setup = () => {}) {
        const n = Math.floor(sampleRate * .4);
        const context = new OfflineAudioContext(2, n, sampleRate);
        const proc = registry.createProcessor({ context, sampleRate, isOffline: true, bpm: 100 },
          registry.createInstance(device.startsWith("pocket.") ? device : "pocket.mix." + device, { params }));
        check(!proc.isPlaceholder, "Expected device", device);
        const buffer = context.createBuffer(2, n, sampleRate);
        const input = buffer.getChannelData(0);
        for (let i = 0; i < n; i++) input[i] = freq ? amplitude * Math.cos(2 * Math.PI * freq * i / sampleRate) : i === 0 ? amplitude : 0;
        buffer.copyToChannel(Float32Array.from(input, x => -x), 1);
        const src = context.createBufferSource();
        src.buffer = buffer;
        src.connect(proc.input);
        proc.output.connect(context.destination);
        setup(proc);
        src.start();
        const out = await context.startRendering();
        proc.dispose();
        const y = out.getChannelData(0), right = out.getChannelData(1);
        let peak = 0, dry2 = 0, wet2 = 0, error = 0;
        for (let i = 0; i < n; i++) {
          check(Number.isFinite(y[i]) && Number.isFinite(right[i]), device + " nonfinite at", i);
          if (i >= n / 2) {
            dry2 += input[i] ** 2;
            wet2 += y[i] ** 2;
          }
          error = Math.max(error, Math.abs(y[i] - input[i]));
          peak = Math.max(peak, Math.abs(y[i]), Math.abs(right[i]));
        }
        return { y, error, peak, gain: db(Math.sqrt(wet2 / dry2)) };
      }
      let maxEqError = 0, maxSplitError = 0;
      for (const type of ["highpass", "lowpass", "peaking", "lowshelf", "highshelf"]) {
        for (const [q, freq] of [[.1, 200], [Math.SQRT1_2, 1000], [18, 16000]]) {
          const eq = await render("eq8", { b4Type: type, b4Freq: freq, b4Q: q, b4Gain: 12 }, freq, .01);
          const delta = Math.abs(eq.gain - biquadMagDb(type, freq, q, 12, freq, sampleRate));
          check(delta < .05, type + " response mismatch at " + freq, delta);
          maxEqError = Math.max(maxEqError, delta);
        }
      }
      for (const [lowXover, highXover] of [[60, 10000], [800, 1000], [200, 2500]]) {
        for (const f of [lowXover, 1000, highXover, 16000]) {
          const split = await render("multiband", { lowXover, highXover }, f);
          check(Math.abs(split.gain) < .025, "Neutral crossover at " + f, split.gain);
          maxSplitError = Math.max(maxSplitError, Math.abs(split.gain));
        }
      }
      const compressed = await render("multiband", { lowRatio: 20, lowThreshold: -48 }, 100);
      check(compressed.gain < -10, "Low band compression", compressed.gain);
      for (const f of [2000, 12000]) {
        const off = await render("deesser", { freq: f, amount: 0 }, f);
        check(off.error < 1e-5, "De-esser zero amount must null", off.error);
        const on = await render("deesser", { freq: f, amount: 100, threshold: -36 }, f);
        check(on.gain < -12, "Sibilance reduction", on.gain);
        const listen = await render("deesser", { freq: f, audition: true }, 200);
        check(listen.gain < -15, "Detector isolation", listen.gain);
      }
      for (const device of ["comp", "limiter", "transient", "deesser", "multiband", "pocket.dynamics.comp"]) {
        const impulse = await render(device, {}, 0);
        check(Math.abs(impulse.y[0]) > .001, "Unexpected processor lookahead", device);
      }
      for (const [threshold, ratio] of [[-30, 1], [-30, 4], [-20, 20], [0, 20]]) {
        const response = await render("comp", { threshold, ratio, knee: 0, makeup: 0 });
        const expected = -Math.max(0, db(.3) - threshold) * (1 - 1 / ratio);
        check(Math.abs(response.gain - expected) < .05, "Compressor transfer", response.gain - expected);
      }
      const pedal = "pocket.dynamics.comp";
      const sustained = await render(pedal, { sustain: 100 });
      check(sustained.gain < -20, "Pedal sustain reduction", sustained.gain);
      const parallel = await render(pedal, { sustain: 100, mix: 50 });
      const expectedMix = (1.45 + Math.pow(10, sustained.gain / 20)) / 2;
      check(Math.abs(parallel.gain - db(expectedMix)) < .01, "Phase aligned pedal mix", parallel.gain);
      const auto = await render(pedal, { sustain: 100 }, 1000, .3, p =>
        p.scheduleAutomation("mix", [{ time: 0, value: 100 }, { time: .18, value: 0, ramp: true }], 0));
      check(Math.abs(auto.gain - db(1.45)) < .01, "Pedal dry and wet automation", auto.gain);
      for (const ceiling of [-12, -1, 0]) {
        const limiter = await render("limiter", { ceiling, drive: 18, release: .5 }, 997, 2);
        check(Math.abs(db(limiter.peak) - ceiling) < .002, "Limiter peak", db(limiter.peak));
      }
      const ramp = await render("limiter", { ceiling: 0, drive: 18 }, 1000, 2, p =>
        p.scheduleAutomation("ceiling", [{ time: 0, value: 0, ramp: false }, { time: .18, value: -12, ramp: true }], 0));
      check(db(ramp.y[0]) > -.01 && ramp.gain <= -14, "Limiter ceiling automation", ramp.gain);
      const rampOff = id => p => p.scheduleAutomation(id, [
        {time: 0, value: 100, ramp: false}, {time: .15, value: 0, ramp: true}
      ], 0);
      const width = await render("stereo", {}, 1000, .3, rampOff("width"));
      check(Math.abs(width.y[0]) > .29 && width.gain < -80, "Stereo width automation", width.gain);
      const sat = await render("saturator", {drive: 90}, 1000, .3, rampOff("mix"));
      check(Math.abs(sat.y[0] - .3) > .04 && Math.abs(sat.gain) < .001, "Saturation blend automation", sat.gain);
      const mono = await render("stereo", { monoCheck: true });
      check(mono.peak < 1e-6, "Mono cancellation", mono.peak);
      report.push({ sampleRate, maxEqError, maxSplitError, compressedDb: compressed.gain, limiterDb: ramp.gain });
    }
    return report;
  });
  assert.deepEqual(errors, []);
  console.log(results);
} finally {
  await browser.close();
}
