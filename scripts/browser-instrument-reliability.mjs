// Run against a built local preview. No media permissions or hardware needed.
import assert from "node:assert/strict";
import { chromium, firefox, webkit } from "playwright-core";

const engine = process.argv[2] ?? "chrome";
const browser = await ({ chrome: chromium, webkit, firefox })[engine].launch(
  engine === "chrome" ? { channel: "chrome", args: ["--disable-audio-output"] } : {},
);
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on("pageerror", error => errors.push(String(error)));
  page.setDefaultTimeout(10000);
  await page.goto("http://127.0.0.1:4173/");
  await page.locator(".timeline").first().waitFor();
  await page.click('[data-act="dock"][data-name="FX Rack"]');
  await page.click('[data-act="fx-view-mode"][data-fx-view="pedalboard"]');
  await page.click('[data-act="pedal-tuner-toggle"]');
  const mute = page.locator('[data-act="pedal-tuner-mute"]');
  await mute.click();
  assert.match(await mute.innerText(), /Muted/i);
  await mute.click();
  assert.doesNotMatch(await mute.innerText(), /Muted/i);

  const result = await page.evaluate(async () => {
    const audio = name => import("/assets/audio/" + name + ".js");
    const { createEmptySamplerPatch, renderSamplerVoice } = await audio("samplerEngine");
    const { TrackTools } = await audio("trackTools");
    const { TransportLooper } = await audio("looper");
    const { TempoMap, MeterMap } = await audio("tempo");
    const { createTunerMuteTap, detectPitch } = await audio("tuner");
    const { resampleChannel } = await audio("cabinetIr");
    const tone = (hz, n) => Float32Array.from({ length: n }, (_, i) => Math.sin(2 * Math.PI * hz * i / 96000));
    const rms = x => Math.sqrt(x.reduce((sum, v) => sum + v * v, 0) / x.length);

    // Two identical, correlated layers should reconstruct a single full-level hit.
    async function hit(velocityFade) {
      const ctx = new OfflineAudioContext(1, 4800, 48000);
      const buf = ctx.createBuffer(1, 12000, ctx.sampleRate);
      buf.getChannelData(0).fill(0.25);
      const patch = createEmptySamplerPatch("test");
      patch.velocityFade = velocityFade;
      patch.zones = [0, 1].map(i => ({
        id: String(i), assetId: "a", enabled: true, lowKey: 36, highKey: 84, rootKey: 60,
        velMin: i ? 65 : 1, velMax: i ? 127 : 64, rrGroup: 0, startFrac: 0, endFrac: 1,
        loopEnabled: false, triggerMode: "note", reverse: false, tuneCents: 0, gainDb: 0,
        pan: 0, chokeGroup: 1,
      }));
      renderSamplerVoice(ctx, ctx.destination, patch, new Map([["a", buf]]),
        { pitch: 60, when: 0, durationSec: 0.2, velocity: 64 / 127, chokeRegistry: new Map() });
      return rms((await ctx.startRendering()).getChannelData(0).subarray(1200));
    }
    const layerRatio = await hit(10) / await hit(0);

    const frames = 72000;
    const ctx = new OfflineAudioContext(1, frames + 256, 48000);
    const tools = new TrackTools();
    const loop = tools.looper = new TransportLooper({ sampleRate: 48000, channels: 1, bars: 1 });
    loop.setSource("track-bus");
    loop.startRecording(new TempoMap([{ tick: 0, bpm: 120 }]),
      new MeterMap([{ tick: 0, numerator: 3, denominator: 4 }]), 0);
    loop.captureBlock([new Float32Array(frames).fill(0.4)]);
    loop.startOverdub();
    loop.captureBlock([new Float32Array(frames).fill(0.2)]);
    await tools.action("looper-play", { ctx, graph: { masterInput: ctx.destination }, resume: async () => {} });
    const data = (await ctx.startRendering()).getChannelData(0);
    const edge = Math.max(...[0, frames - 1, frames].map(i => Math.abs(data[i])));
    const plateau = data[frames + 200];

    // Isolate the actual track gate from downstream effects. A step input
    // should decay smoothly while the independent pre-trim tap stays live.
    const { TrackMixChannel } = await audio("mixGraph");
    const gateCtx = new OfflineAudioContext(2, 4800, 48000);
    const bus = gateCtx.createGain();
    const strip = new TrackMixChannel(gateCtx, "test", bus, bus, bus, bus);
    const stereo = gateCtx.createChannelMerger(2);
    strip.input.connect(stereo, 0, 0);
    strip.inputTrim.connect(stereo, 0, 1);
    stereo.connect(gateCtx.destination);
    const step = gateCtx.createConstantSource();
    step.connect(strip.input);
    step.start();
    strip.setTunerMuted(true);
    const gated = await gateCtx.startRendering();
    const pre = gated.getChannelData(0), post = gated.getChannelData(1);
    const mute = [pre[4700], post[0], post[384], post[4700]];
    strip.disconnect();

    const high = new OfflineAudioContext(1, 128, 96000);
    const tap = createTunerMuteTap(high, high.createGain(), high.destination);
    const n = tap.analyser.fftSize;
    const pitch = detectPitch(tone(82.4069, n), high.sampleRate);
    tap.dispose();

    function level(hz, target) {
      const samples = resampleChannel(tone(hz, 9600), 96000, target);
      return 20 * Math.log10(rms(samples.subarray(100, -100)) * Math.SQRT2);
    }
    return { layerRatio, edge, plateau, mute, n, hz: pitch?.frequency ?? null,
      rates: [44100, 48000].map(rate => ({ rate, signal: level(1000, rate), fold: level(30000, rate) })) };
  });
  console.log(engine, browser.version(), result);
  assert.deepEqual(errors, []);
  assert.ok(Math.abs(result.layerRatio - 1) < 0.001);
  assert.ok(result.edge < 1e-5 && Math.abs(result.plateau - 0.6) < 1e-5);
  const [tap, start, decay, end] = result.mute;
  assert.ok(tap > 0.99 && start > 0.99 && Math.abs(decay - Math.exp(-1)) < 0.01 && end < 0.001);
  assert.ok(Math.abs(result.hz - 82.4069) < 0.14);
  for (const { signal, fold } of result.rates) assert.ok(Math.abs(signal) < 0.1 && fold < -60);
} finally {
  await browser.close();
}
