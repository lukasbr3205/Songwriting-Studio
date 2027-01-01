// After npm run build, run node scripts/browser-compressor-h9.mjs.
// Real Web Audio, synthetic tones only. No listening socket or network forwarding.
import assert from "node:assert/strict";
import { realpath } from "node:fs/promises";
import { sep } from "node:path";
import { chromium } from "playwright-core";

const origin = "http://127.0.0.1";
const dist = await realpath("dist");
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--disable-audio-output", "--autoplay-policy=no-user-gesture-required", "--no-proxy-server",
    "--host-resolver-rules=MAP * ~NOTFOUND"],
});
try {
  const context = await browser.newContext({ serviceWorkers: "block" });
  const errors = [];
  await context.route("**/*", async route => {
    const url = new URL(route.request().url());
    if (url.href === origin + "/") return route.fulfill({
      contentType: "text/html", body: '<!doctype html><link rel="icon" href="data:,">',
      headers: { "Content-Security-Policy": "default-src 'none'; script-src 'self'; img-src data:" },
    });
    if (url.origin === origin && url.pathname.startsWith("/assets/") && url.pathname.endsWith(".js")) {
      const path = await realpath(dist + url.pathname).catch(() => null);
      if (path?.startsWith(dist + sep)) return route.fulfill({ path, contentType: "text/javascript" });
    }
    errors.push("Unexpected request");
    return route.abort();
  });
  const page = await context.newPage();
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(origin);
  const readings = await page.evaluate(async () => {
    const { defaultPluginRegistry: registry } = await import("/assets/audio/plugin/index.js");
    const { TrackMixChannel } = await import("/assets/audio/mixGraph.js");
    const check = (ok, message) => { if (!ok) throw Error(message); };
    const db = value => 20 * Math.log10(value);
    const settings = { threshold: -24, ratio: 4, attack: .005, release: .06, knee: 0, makeup: 0 };
    function device(typeId, params) {
      const instance = registry.createInstance(typeId);
      Object.assign(instance.params, params);
      return instance;
    }
    function tone(ctx, weights, level = -12, hz = 1000) {
      const src = ctx.createBufferSource();
      src.buffer = ctx.createBuffer(weights.length, ctx.sampleRate / 2, ctx.sampleRate);
      weights.forEach((weight, ch) => {
        const samples = src.buffer.getChannelData(ch);
        for (let i = 0; i < samples.length; i++)
          samples[i] = weight * 10 ** (level / 20) * Math.sin(2 * Math.PI * hz * i / ctx.sampleRate);
      });
      src.loop = true;
      return src;
    }
    // At -12 dBFS, a -24 dB hard knee and 4:1 ratio should yield -9 dB reduction.
    const outputs = [];
    for (const rate of [44100, 48000]) {
      for (const weights of [[1], [1, 0], [0, 1], [1, 1], [1, -1], [.25, 1]]) {
        const ctx = new OfflineAudioContext(2, rate / 2, rate);
        const src = tone(ctx, weights);
        const def = registry.get("pocket.mix.comp");
        const proc = def.createProcessor({ calibratedDSP: true, context: ctx, sampleRate: rate, bpm: 120, isOffline: true },
          device(def.typeId, settings));
        src.connect(proc.input);
        proc.output.connect(ctx.destination);
        src.start();
        const audio = await ctx.startRendering();
        for (const [ch, scale] of weights.entries()) {
          const signal = audio.getChannelData(ch).subarray(Math.floor(.4 * rate));
          const peak = Math.max(...signal.map(Math.abs));
          if (!scale) check(peak === 0, "silent channel leaked");
          else {
            const reduction = db(peak / Math.abs(scale)) + 12;
            check(Math.abs(reduction + 9) < .2, `${rate} ${weights} ch${ch} reduced ${reduction} dB`);
            outputs.push(reduction);
          }
        }
        check(proc.getGainReductionDb() === 0, "offline meter should be inactive");
        proc.dispose();
      }
    }
    check(Math.max(...outputs) - Math.min(...outputs) < .05, "stereo link mismatch");

    const ctx = new AudioContext({ sampleRate: 48000 });
    try {
      await ctx.resume();
      const sink = ctx.createGain();
      sink.gain.value = 0;
      sink.connect(ctx.destination);
      function mount(type, params, hz = 1000, level = -12) {
        const track = { fx: { calibratedDSP: true }, id: type, gainDb: 0, pan: 0, plugins: [device(type, params)] };
        const channel = new TrackMixChannel(ctx, type, sink, sink, sink, sink, track);
        const src = tone(ctx, [1, 0], level, hz);
        src.connect(channel.input);
        src.start();
        return { track, channel, read: () => channel.readMeter().gainReductionDb };
      }
      const main = mount("pocket.mix.comp", settings);
      const quiet = mount("pocket.mix.comp", settings, 1000, -36);
      const unity = mount("pocket.mix.comp", { ...settings, ratio: 1, makeup: 4 });
      const limiter = mount("pocket.mix.limiter", { ceiling: -12 }, 1000, -6);
      const multiband = mount("pocket.mix.multiband", { midRatio: 4, midThreshold: -30 });
      const deesser = mount("pocket.mix.deesser", { threshold: -30, amount: 80 }, 6500);
      const pedal = mount("pocket.dynamics.comp", { sustain: 90 });
      const dry = mount("pocket.dynamics.comp", { sustain: 90, mix: 0 });
      const until = performance.now() + 5000;
      const settle = async () => {
        const end = ctx.currentTime + .4;
        while (ctx.currentTime < end) {
          check(performance.now() < until, "live audio clock stalled");
          await new Promise(resolve => setTimeout(resolve, 20));
        }
      };
      await settle();
      const frame = main.channel.readMeter();
      const live = { comp: frame.gainReductionDb, limiter: limiter.read(), multiband: multiband.read(),
        deesser: deesser.read(), pedal: pedal.read() };
      check(Math.abs(live.comp + 9) < .2 && Math.abs(db(frame.peakL) + 12 - live.comp) < .2, JSON.stringify(frame));
      check(frame.stripGainReductionDb === 0, "insert attenuation leaked into strip reading");
      check(Object.values(live).every(value => value < -4), JSON.stringify(live));
      check(quiet.read() === 0 && unity.read() === 0 && dry.read() === 0, "false reduction");
      function sync({ track, channel }, params = {}, bypass = false, fxBypass = false) {
        const plugin = track.plugins[0];
        Object.assign(plugin.params, params);
        plugin.bypass = bypass;
        channel.syncTrack({ ...track, fxBypass }, true, 120);
      }
      sync(main, {}, true);
      check(main.read() === 0, "insert bypass");
      sync(main, {}, false, true);
      check(main.read() === 0, "track bypass");
      sync(main);
      sync(multiband, { soloBand: "low" });
      sync(deesser, { audition: true });
      await settle();
      check(main.read() < -8 && multiband.read() === 0 && deesser.read() === 0, "bypass or detector mode");
      main.channel.disconnect();
      check(main.read() === 0, "disconnected track");
      return { offlineMin: Math.min(...outputs), offlineMax: Math.max(...outputs), live };
    } finally { await ctx.close(); }
  });
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ chrome: browser.version(), ...readings }));
} finally { await browser.close(); }
