// Use the studio's exported WAV bytes, including the real chain, worklets and
// event scheduler. The preview has no cross-origin isolation headers.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
const browser = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" }), args: ["--disable-audio-output"] });
try {
  const page = await browser.newPage();
  const errors = [], loads = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("request", r => { if (r.url().includes("/wam/") && !r.url().includes("/audio/wam/")) loads.push(r.url()); });
  await page.goto(process.argv[2] ?? "http://127.0.0.1:4181/studio-app/", { waitUntil: "networkidle" });
  assert.deepEqual(loads, []);
  const result = await page.evaluate(async () => {
    const { newProject, validateProject } = await import("./assets/storage/project.js");
    const { renderMixdownDetailed, decodeWav } = await import("./assets/audio/wav.js");
    const p = newProject("render-test");
    p.tempoMap = [{tick: 0, bpm: 120}];
    const device = { typeId: "wam.webaudiomodules.example-template", stateVersion: 1, params: { gain: 1 } };
    const instrument = { ...device, instanceId: "instrument", enabled: true };
    const effect = { ...device, instanceId: "fx", bypass: false };
    const note = tick => ({tick, pitch: 69, velocity: 90, durationTicks: 120});
    const clip = {id: "c", kind: "midi", startTick: 0, lengthTicks: 1920, notes: [note(0), note(1440)]};
    const track = {id: "t", name: "Test", gainDb: -12, pan: 0, mute: false, solo: false, instrument: "synth",
      kind: "midi", clips: [clip], wamInstrument: instrument, plugins: [effect]};
    p.tracks = [track];
    let pcm, right;
    const render = async (sampleRate = 48000, rangeStartTick = 0) => {
      const saved = validateProject(JSON.parse(JSON.stringify(p)));
      if (!saved.ok) throw new Error(JSON.stringify(saved));
      const { wav } = await renderMixdownDetailed(saved.project, { sampleRate, rangeStartTick, tailSeconds: 0, bypassMasterNonlinear: true });
      const [data, r] = decodeWav(wav).channelData;
      right = r;
      pcm = data;
      return (start, end) => {
        const samples = data.slice(Math.round(start * sampleRate), Math.round(end * sampleRate));
        if (!samples.length) throw Error("Empty audio window");
        return Math.sqrt(samples.reduce((s, x) => s + x*x, 0) / samples.length);
      };
    };
    const blocked = [];
    for (const [key, value] of [["typeId","wam.unlisted.test"], ["stateVersion",9]]) {
      track.wamInstrument = {...instrument, [key]:value};
      try { await render(); } catch (err) { blocked.push(String(err)); }
    }
    if (performance.getEntriesByType("resource").some(e => e.name.includes("/studio-app/wam/")))
      throw Error("Unapproved project triggered a module load");
    track.wamInstrument = instrument;
    const results = [];
    for (const rate of [44100, 48000]) {
      effect.params = {gain: 0.25};
      effect.bypass = true;
      const dry = await render(rate);
      effect.bypass = false;
      const quiet = await render(rate);
      // Force the last events through the same port before rendering sample zero.
      track.automation = [{param: "plugin:fx:gain", points: Array.from({length: 1920}, (_,tick) =>
        ({tick, value: tick < 960 ? 0.25 : 1.5, curve: "hold"}))}];
      const automated = await render(rate);
      const seek = await render(rate, 1440);
      results.push({ rate, dry: dry(.025,.11), quiet: quiet(.025,.11), first: automated(.025,.11),
        gap: automated(.9,1.2), last: automated(1.525,1.61), seek: seek(.025,.11) });
      delete track.automation;
    }
    // The companion fixture also acts as a synth without an insert.
    track.plugins = [];
    // Audibility alone cannot distinguish tuned synthesis from a noise generator.
    clip.notes = [note(0), { ...note(960), pitch: 57 }];
    await render();
    const frequency = start => {
      const crossings = [];
      for (let i = start + 600; i < start + 5600; i++)
        if (pcm[i - 1] <= 0 && pcm[i] > 0) crossings.push(i);
      return 48000 * (crossings.length - 1) / (crossings.at(-1) - crossings[0]);
    };
    const tuning = [frequency(0), frequency(48000)];
    clip.lengthTicks = 48 * 320;
    clip.notes = Array.from({length: 320}, (_,i) => ({...note(i*48), durationTicks: 36}));
    const dense = await render();
    const windows = clip.notes.map((_,i) => dense(i*.05 + .01, i*.05 + .035));
    // Exceed the native rolling threshold in a mixed project. MIDI and audio
    // must be queued together before quantum zero, even without shared memory.
    track.pan = -1;
    p.tracks.push({
      id: "native", name: "Native", gainDb: -12, pan: 1, mute: false, solo: false,
      instrument: "piano", kind: "midi", clips: [{ ...clip, id: "native-clip" }],
    });
    const suspend = OfflineAudioContext.prototype.suspend;
    let pauses = 0;
    OfflineAudioContext.prototype.suspend = function (at) { pauses++; return suspend.call(this, at); };
    try {
      const mixed = await render();
      const native = [right.subarray(0, 2400), right.subarray(-2400)].map(chunk =>
        Math.sqrt(chunk.reduce((s, x) => s + x * x, 0) / chunk.length));
      const wam = clip.notes.map((_, i) => mixed(i * .05 + .01, i * .05 + .035));
      return { isolated: crossOriginIsolated, blocked, results, tuning, minNote: Math.min(...windows),
        pauses, minMixed: Math.min(...wam, ...native) };
    } finally {
      OfflineAudioContext.prototype.suspend = suspend;
    }
  });
  console.log(JSON.stringify(result));
  assert.equal(result.isolated, false);
  assert.equal(result.pauses, 0);
  assert.ok(result.minMixed > 0.0001);
  assert.equal(result.blocked.length, 2);
  for (const error of result.blocked) assert.match(error, /export blocked|unavailable|unsupported/i);
  for (const r of result.results) {
    assert.ok(r.dry > .001 && r.gap < .0001);
    assert.ok(Math.abs(r.quiet / r.dry - .25) < .04);
    assert.ok(Math.abs(r.first / r.dry - .25) < .04);
    assert.ok(Math.abs(r.last / r.dry - 1.5) < .15);
    assert.ok(Math.abs(r.seek / r.dry - 1.5) < .15);
  }
  assert.ok(Math.abs(result.tuning[0] - 440) < 1 && Math.abs(result.tuning[1] - 220) < 1);
  assert.ok(result.minNote > .0001);
  // Observe actual worklet output while the studio clock is running. No physical input needed.
  const live = await page.evaluate(async () => {
    const { newProject } = await import("./assets/storage/project.js");
    const { TempoMap, MeterMap } = await import("./assets/audio/tempo.js");
    const { projectEventProvider } = await import("./assets/audio/events.js");
    const { WebAudioSink } = await import("./assets/audio/webAudioSink.js");
    const { Transport } = await import("./assets/audio/transport.js");
    const project = newProject("live");
    project.tempoMap = [{ tick: 0, bpm: 120 }];
    project.tracks = [{
      id: "live", name: "Live", kind: "midi", instrument: "synth", gainDb: -12, pan: 0, solo: false, mute: false,
      wamInstrument: { instanceId: "i", typeId: "wam.webaudiomodules.example-template", enabled: true,
        params: { gain: 1 }, stateVersion: 1 },
      clips: [{ kind: "midi", startTick: 0, lengthTicks: 3840,
        notes: [{ tick: 0, pitch: 64, velocity: 90, durationTicks: 1920 }] }],
    }];
    const ctx = new AudioContext();
    const sink = new WebAudioSink(ctx);
    const player = new Transport({ clock: () => ctx.currentTime, sink, tempoMap: new TempoMap(project.tempoMap),
      meterMap: new MeterMap(project.timeSignatures), provider: projectEventProvider(project) });
    try {
      await ctx.resume();
      sink.syncProject(project);
      await sink.preparePlugins();
      const analyser = ctx.createAnalyser();
      sink.getWamInstrumentProcessor("live").output.connect(analyser);
      const samples = new Float32Array(analyser.fftSize);
      const measure = async seconds => {
        const until = ctx.currentTime + seconds;
        const deadline = performance.now() + 4000;
        while (ctx.currentTime < until) {
          if (performance.now() > deadline) throw Error("The real-time audio clock stalled");
          await new Promise(resolve => setTimeout(resolve, 10));
        }
        analyser.getFloatTimeDomainData(samples);
        return Math.max(...samples.map(Math.abs));
      };
      player.play();
      const playing = await measure(.2);
      player.pause();
      const paused = await measure(.5);
      player.seek(0);
      player.play();
      const restarted = await measure(.2);
      player.seek(2400);
      const gap = await measure(.5);
      player.seek(0);
      player.setLoop({ startTick: 0, endTick: 480 });
      const looped = await measure(.75);
      player.stop();
      const stopped = await measure(.5);
      return { playing, paused, restarted, gap, looped, stopped };
    } finally {
      player.dispose();
      sink.dispose();
      await ctx.close();
    }
  });
  console.log(JSON.stringify(live));
  for (const key of ["playing", "restarted", "looped"]) assert.ok(live[key] > .001, key);
  for (const key of ["paused", "gap", "stopped"]) assert.ok(live[key] < .0001, key);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
