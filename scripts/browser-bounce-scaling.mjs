// node scripts/browser-bounce-scaling.mjs [prior-dist] [--stress]
// With no prior build use a second copy of dist with eager scheduling and independent reverbs.
import assert from "node:assert/strict";
import { readFile, realpath } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { chromium } from "playwright-core";

const prior = process.argv.slice(2).find(arg => !arg.startsWith("--"));
const stress = process.argv.includes("--stress");
const roots = { ref: await realpath(prior || "dist"), current: await realpath("dist") };
const browser = await chromium.launch({ channel: "chrome", args: ["--disable-audio-output"] });
const errors = [];
try {
  const page = await browser.newPage({ serviceWorkers: "block" });
  page.on("pageerror", e => errors.push(e.message));
  const origin = "http://127.0.0.1";
  await page.route("**/*", async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname === "/") return route.fulfill({ contentType: "text/html", body: "<!doctype html><title>Audio tests</title>" });
    const match = /^\/(ref|current)\/(assets\/[\w./-]+\.js)$/.exec(url.pathname);
    if (!match) return route.abort();
    const root = roots[match[1]];
    const file = await realpath(resolve(root, match[2])).catch(() => null);
    if (!file?.startsWith(root + sep)) return route.abort();
    await route.fulfill({ contentType: "text/javascript", body: await readFile(file) });
  });
  await page.goto(origin);
  const results = await page.evaluate(async ({ stress, prior }) => {
    const proto = OfflineAudioContext.prototype;
    const suspend = proto.suspend, convolver = proto.createConvolver;
    let pauses, rooms;
    proto.createConvolver = function () { rooms++; return convolver.call(this); };
    async function setup(side) {
      const root = "/" + side + "/assets/";
      const project = await import(root + "storage/project.js");
      const { createBaseSynthPatch } = await import(root + "audio/synthEngine.js");
      const { createDemoMultisamplePatch } = await import(root + "audio/samplerEngine.js");
      const audio = await import(root + "audio/wav.js");
      const { WebAudioSink, samples } = await import(root + "audio/webAudioSink.js");
      if (side === "ref" && !prior) {
        const sync = WebAudioSink.prototype.syncProject;
        WebAudioSink.prototype.syncProject = function (p, bpm) { sync.call(this, p, bpm); };
      }
      return async (mode, tracks, bars, sampleRate = 48000, cancel) => {
        const p = project.newProject("test");
        const step = project.PPQ, lengthTicks = bars * step * 4;
        p.tempoMap = [{ tick: 0, bpm: 120 }];
        if (mode === "tempo") p.tempoMap.push({ tick: lengthTicks / 2, bpm: 144 });
        const patches = mode === "patches";
        const crossfade = mode === "crossfade";
        const mono = crossfade || mode.startsWith("mono");
        if (mono) {
          const sample = new AudioBuffer({ numberOfChannels: 1, length: sampleRate, sampleRate });
          const data = sample.getChannelData(0);
          for (let i = 0; i < data.length; i++) data[i] = 0.06 * Math.sin(i * 0.07);
          samples.set("tone", sample);
        }
        p.tracks = Array.from({ length: tracks }, (_, i) => {
          const drum = !patches && !mono && i % 4 === 0;
          const pedal = mode.endsWith("pedal");
          const spacing = step / (patches ? 4 : 1);
          const notes = Array.from({ length: (patches ? 16 : 4) * bars }, (_, j) => ({
            tick: j * spacing, durationTicks: Math.min(0.75 * step, lengthTicks - j * spacing), pitch: drum ? 36 : 48 + (i + j % 4 + Math.floor(j / 4)) % 24, velocity: 90,
          }));
          return {
            id: "t" + i, name: "Test", kind: mono ? "audio" : drum ? "drum" : "midi",
            instrument: mono ? "audio" : drum ? "drums" : "piano",
            ...(patches ? i % 2 ? { samplerPatch: createDemoMultisamplePatch() }
              : { synthPatch: createBaseSynthPatch({ voiceMode: i ? "mono" : "poly", maxPolyphony: 2 }) } : {}),
            gainDb: mode === "stress" ? -4 : -8 - i, pan: mode === "stress" ? 0 : i % 2 ? -0.45 : 0.6,
            outputBus: mode !== "stress" && i % 2 ? "group" : "master", mute: false, solo: false,
            fx: mode.endsWith("strip") || mode === "tempo" ? { reverb: 20 + i } : {},
            plugins: pedal ? [{ typeId: "pocket.space.reverb", stateVersion: 1, instanceId: "rev" + i, bypass: false, params: {} }] : [],
            automation: mode === "tempo" ? [{ param: "gainDb", points: [{ tick: 0, value: -10 }, { tick: lengthTicks, value: -6 }] }] : [],
            clips: crossfade ? Array.from({ length: 256 }, (_, j) => ({
              id: "take-" + i + "-" + j, kind: "audio", audioId: "tone", startTick: 48 * j,
              lengthTicks: 48, offsetSeconds: 0.1, fadeInMs: 12, fadeOutMs: 12,
            })) : [mono ? { id: "a" + i, kind: "audio", audioId: "tone", startTick: 0, lengthTicks: 2 * step, offsetSeconds: 0 }
              : { id: "c" + i, kind: "midi", startTick: 0, lengthTicks, notes }],
          };
        });
        pauses = rooms = 0;
        proto.suspend = side === "ref" && !prior ? undefined : function (at) {
          pauses++;
          const pending = suspend.call(this, at);
          if (cancel) void pending.then(() => cancel.abort());
          return pending;
        };
        const opts = { sampleRate, tailSeconds: 0.5, signal: cancel?.signal };
        if (mode === "tempo") opts.rangeStartTick = step / 2;
        const start = performance.now();
        const result = await audio.renderMixdownDetailed(project.parseProject(p), opts);
        const ms = Math.round(performance.now() - start);
        return { pcm: new Int16Array(result.wav, 44), ms, pauses, rooms, peak: result.peak };
      };
    }
    const ref = await setup("ref"), current = await setup("current");
    const rows = [];
    for (const spec of [["dry", 8, 16], ["tempo", 8, 17, 44100], ["patches", 4, 8], ["strip", 6, 2], ["pedal", 6, 2],
                        ["crossfade", 2, 1], ["mono-strip", 6, 1], ["mono-pedal", 6, 1]]) {
      const before = await ref(...spec);
      const { pcm, ...after } = await current(...spec);
      if (pcm.length !== before.pcm.length) throw Error("Changed duration " + spec[0]);
      let max = 0, energy = 0, tail = 0;
      for (let i = 0; i < pcm.length; i++) {
        const delta = Math.abs(pcm[i] - before.pcm[i]);
        max = Math.max(max, delta);
        energy += delta * delta;
        if (i >= pcm.length - (spec[3] ?? 48000)) tail += pcm[i] ** 2;
      }
      rows.push({ mode: spec[0], before: before.ms, ...after, max, rms: Math.sqrt(energy / pcm.length), tail });
    }
    const cancel = new AbortController();
    try {
      await current("dry", 8, 16, 48000, cancel);
      throw Error("Expected cancellation at the first suspended render window");
    } catch (err) {
      if (err.name !== "AbortError" || pauses !== 1) throw err;
    }
    // A fresh export must still work after a suspended export was cancelled.
    if (!(await current("dry", 1, 1)).peak) throw Error("Silent export after cancellation");
    if (stress) {
      const { pcm, ...stats } = await current("stress", 24, 64);
      rows.push({ mode: "stress", frames: pcm.length / 2, ...stats });
    }
    return rows;
  }, { stress, prior: !!prior });
  console.table(results);
  for (const r of results) {
    assert.ok(Number.isFinite(r.peak) && r.peak > 0.001, r.mode);
    if (r.mode === "stress") {
      assert.equal(r.frames, 128.5 * 48000);
      assert.ok(r.pauses > 40);
      continue;
    }
    assert.ok(r.max <= 3 && r.rms < 0.1, "PCM difference in " + r.mode);
    assert.equal(r.rooms, r.mode === "tempo" ? 8 : ["dry", "patches", "crossfade"].includes(r.mode) ? 0 : 2);
    if (r.mode === "crossfade") assert.equal(r.pauses, 0);
    else if (r.mode !== "dry") assert.ok(r.tail > 0, r.mode);
    if (["dry", "tempo", "patches"].includes(r.mode)) assert.ok(r.pauses > 1);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
