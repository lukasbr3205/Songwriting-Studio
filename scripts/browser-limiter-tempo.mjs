// Real processors from the local production preview, fed synthetic signals.
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright-core";
const browser = process.argv[2] === "webkit" ? await webkit.launch() :
  await chromium.launch({ channel: "chrome", args: ["--disable-audio-output"] });
try {
  const page = await browser.newPage();
  await page.goto("http://127.0.0.1:4173/");
  await page.locator(".timeline").first().waitFor();
  const results = await page.evaluate(async () => {
    const { newProject, defaultProjectMixer } = await import("/assets/storage/project.js");
    const { MixGraph } = await import("/assets/audio/mixGraph.js");
    const { TempoMap } = await import("/assets/audio/tempo.js");
    const { MIX_LIMITER_DEFINITION } = await import("/assets/audio/plugin/mixDevices.js");
    const plugin = (typeId, params) => ({ typeId, params, instanceId: "test", stateVersion: 1, bypass: false });
    const sr = 48000;
    async function delay(mode, split) {
      const ctx = new OfflineAudioContext(2, sr, sr);
      const p = newProject("probe");
      p.mixer = defaultProjectMixer();
      p.tempoMap = [{ tick: 0, bpm: 120 }, { tick: 240, bpm: 90 }];
      const tempo = new TempoMap(p.tempoMap);
      const strip = { delaySync: true, delayDivision: "1/4", delay: 100 };
      const tr = { id: "a", name: "a", kind: "audio", gainDb: 0, pan: 0, clips: [] };
      p.tracks = [tr];
      if (mode === "insert" || mode === "free") {
        tr.plugins = [plugin("pocket.delay.echo", { sync: mode !== "free", timeMs: 200,
          division: "1/4", mix: 100, feedback: 0, toneHz: 10000 })];
      } else if (mode === "send") {
        tr.sends = [{ target: "delay", level: 100, preFader: false }];
        p.mixer.delay.fx = { ...p.mixer.delay.fx, delayDivision: "1/4", delayFeedback: 0 };
      } else if (mode === "group") {
        tr.outputBus = "group";
        p.mixer.group.fx = strip;
      } else tr.fx = mode === "extended" ? { ...strip, delay: 0, delayMix: 100 } : strip;
      const graph = new MixGraph(ctx, { bypassMasterNonlinear: true });
      graph.syncProject(p);
      const src = ctx.createBufferSource();
      src.buffer = ctx.createBuffer(1, sr, sr);
      src.buffer.getChannelData(0)[0] = 0.5;
      src.connect(graph.ensureTrackChannel("a", tr).input);
      src.start();
      for (let from = 0; from < 800; from += split) {
        graph.scheduleAutomationWindow(p, tempo, from, Math.min(from + split, 800), 0, 0);
      }
      const x = (await ctx.startRendering()).getChannelData(0);
      graph.dispose();
      let peak = 4000;
      for (let i = peak; i < x.length; i++) if (Math.abs(x[i]) > Math.abs(x[peak])) peak = i;
      if (Math.abs(x[peak]) < 0.001) throw Error("Silent echo " + mode);
      return peak;
    }
    const echoes = {};
    for (const mode of ["strip", "extended", "group", "insert", "send", "free"]) {
      echoes[mode] = [await delay(mode, 800), await delay(mode, 37)];
    }
    async function limiter(level, move) {
      const ctx = new OfflineAudioContext(1, sr / 2, sr);
      const proc = MIX_LIMITER_DEFINITION.createProcessor({ context: ctx, bpm: 120, isOffline: !move },
        plugin("pocket.mix.limiter", { ceiling: move ? 0 : -1 }));
      const src = ctx.createBufferSource();
      src.buffer = ctx.createBuffer(1, sr / 2, sr);
      const samples = src.buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = level * Math.sin(2 * Math.PI * i / 480);
      src.connect(proc.input);
      proc.output.connect(ctx.destination);
      src.start();
      if (move) proc.updateParam("ceiling", -12, 0.1);
      const x = (await ctx.startRendering()).getChannelData(0);
      let peak = 0, power = 0, sin = 0, cos = 0;
      for (let i = 0; i < x.length; i++) {
        peak = Math.max(peak, Math.abs(x[i]));
        if (i >= sr * 0.3) {
          power += x[i] ** 2;
          sin += x[i] * Math.sin(2 * Math.PI * i / 480);
          cos += x[i] * Math.cos(2 * Math.PI * i / 480);
        }
      }
      proc.dispose();
      const fundamental = 2 * (sin * sin + cos * cos) / (sr * 0.2);
      return { peak, residual: Math.sqrt(Math.max(0, power / fundamental - 1)) };
    }
    async function master(enabled, bypassMasterNonlinear = false) {
      const ctx = new OfflineAudioContext(2, 4096, sr);
      const song = newProject("safety");
      song.mixer = defaultProjectMixer();
      song.mixer.master.limiter = enabled;
      const graph = new MixGraph(ctx, { bypassMasterNonlinear });
      graph.syncProject(song);
      const src = ctx.createBufferSource();
      src.buffer = ctx.createBuffer(1, 4096, sr);
      src.buffer.getChannelData(0)[1024] = 8;
      src.connect(graph.masterInput);
      src.start();
      const peak = Math.max(...(await ctx.startRendering()).getChannelData(0));
      graph.dispose();
      return peak;
    }
    const masterPeaks = [await master(true), await master(false), await master(true, true)];
    const { samples } = await import("/assets/audio/webAudioSink.js");
    const { renderMixdownDetailed, decodeWav } = await import("/assets/audio/wav.js");
    const song = newProject("probe");
    song.mixer = defaultProjectMixer();
    song.mixer.master.limiter = false;
    song.tracks = [{ id: "track", name: "probe", kind: "audio", gainDb: 0, pan: 0,
      clips: [{ id: "c", kind: "audio", startTick: 0, lengthTicks: 480, audioId: "tone", offsetSeconds: 0 }] }];
    const tone = new AudioBuffer({ sampleRate: sr, length: sr, numberOfChannels: 2 });
    for (let i = 0; i < sr; i++) {
      const x = 1.25 * Math.cos(i * Math.PI / 2 + Math.PI / 4) * Math.max(0, Math.min(1, i / 480, (24000-i) / 480));
      tone.getChannelData(0)[i] = x;
      tone.getChannelData(1)[i] = x / 2;
    }
    samples.set("tone", tone);
    const exports = [];
    try {
      for (const protectPeaks of [false, true]) {
        const out = await renderMixdownDetailed(song, { sampleRate: sr, tailSeconds: 0, protectPeaks });
        const { channelData, frameCount } = decodeWav(out.wav);
        // At fs/4 successive samples are in quadrature. Reconstruct the
        // amplitude independently of the exporter's interpolation filter.
        const amplitude = channelData.map(x => Math.hypot(x[3000], x[3001]));
        exports.push({ amplitude, frameCount, reduction: out.peakReductionDb });
      }
    } finally { samples.delete("tone"); }
    return { echoes, exports, masterPeaks, hot: await limiter(2, false), quiet: await limiter(0.05, true) };
  });
  console.log(JSON.stringify(results));
  for (const [mode, [one, many]] of Object.entries(results.echoes)) {
    // The return and device low-pass filters can move the impulse peak a few samples.
    assert.ok(Math.abs(one - (mode === "free" ? 9600 : 28000)) <= 5, mode + " " + one);
    assert.ok(Math.abs(many - one) <= 1, "Window drift " + mode);
  }
  assert.ok(results.hot.peak <= 10 ** (-1 / 20) + 1e-5 && results.hot.peak > 0.7);
  assert.ok(results.hot.residual < 0.02);
  const [wet, off, linear] = results.masterPeaks;
  assert.ok(wet > 0 && wet <= 1, "master ceiling");
  assert.ok(off > 1 && Math.abs(linear - off) < 1e-5, "linear stem bypass");
  const [plain, safe] = results.exports;
  assert.equal(plain.frameCount, safe.frameCount);
  assert.ok(Math.abs(plain.amplitude[0] - 1) < 0.001);
  assert.ok(Math.abs(safe.amplitude[0] - 10 ** (-1 / 20)) < 0.001);
  assert.ok(Math.abs(safe.amplitude[0] / safe.amplitude[1] - 2) < 0.001);
  assert.ok(Math.abs(safe.reduction - 1) < 0.01);
  assert.ok(Math.abs(results.quiet.peak - 0.05) < 0.0001);
  await page.click(".file-actions details.menu > summary");
  const downloading = page.waitForEvent("download", { timeout: 20000 });
  await page.click("#wav-protected");
  const download = await downloading;
  assert.match(download.suggestedFilename(), /-protected\.wav$/);
  assert.equal(await download.failure(), null);
  await download.delete();
} finally {
  await browser.close();
}
