// Run against local, built checkouts. The first URL is the original Midnight project.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
const browser = await chromium.launch({channel: "chrome", args: ["--disable-audio-output", "--enable-precise-memory-info"]});
let reference;
try {
  for (const url of [process.argv[2] || "http://127.0.0.1:4192/", process.argv[3] || "http://127.0.0.1:4173/"]) {
    assert.ok(["127.0.0.1", "localhost", "[::1]"].includes(new URL(url).hostname));
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    const session = await page.context().newCDPSession(page);
    await page.goto(url);
    await page.waitForSelector(".timeline");
    if (!reference) reference = await page.evaluate(async () => (await import("./assets/studio/parts.js")).demo());
    const metrics = await page.evaluate(async raw => {
      const { parseProject } = await import("./assets/storage/project.js");
      const { projectEventProvider } = await import("./assets/audio/events.js");
      const { renderMixdownDetailed } = await import("./assets/audio/wav.js");
      const { runSmartSearch } = await import("./assets/studio/smartSearch/engine.js");
      const { reorderTrack } = await import("./assets/studio/arrange.js");
      const p = parseProject(raw);
      const subset = q => q.tracks.map(t => [t.id, t.fx, t.clips.map(c => [c.id, c.chords?.map(x => x.symbol)])]);
      if (JSON.stringify(subset(p)) !== JSON.stringify(subset(raw))) throw Error("Midnight project changed");
      const mean = (n, fn) => {
        const start = performance.now();
        for (let i=0;i<n;i++) fn(i);
        return (performance.now()-start)/n;
      };
      const json = JSON.stringify(raw);
      const load = mean(100, () => parseProject(JSON.parse(json)));
      const reorder = mean(500, () => reorderTrack(p, p.tracks[0].id, p.tracks.length-1));
      const queries = ["warm jazz guitar","soft electric piano","lesson on inversions","gravity","dry indie drums"];
      const search = mean(50, i => runSmartSearch(queries[i % queries.length], "all"));
      const end = 3840;
      const voices = projectEventProvider(p)(0, end).length;
      const start = performance.now();
      const mix = await renderMixdownDetailed(p, {rangeEndTick: end, tailSeconds: .25, sampleRate: 48000});
      return {tracks:p.tracks.length, voices, load, reorder, search, mix:performance.now()-start, peak:mix.peak};
    }, reference);
    assert.ok(metrics.peak > .001);
    await page.evaluate(() => {
      window.tasks = [];
      new PerformanceObserver(list => window.tasks.push(...list.getEntries().map(e => e.duration))).observe({entryTypes:["longtask"]});
    });
    await page.click('[data-act="play"]');
    await page.waitForFunction(() => document.querySelector("#master-meter").value > .001);
    await page.click('[data-act="stop"]');
    const heap = async () => {
      await session.send("HeapProfiler.collectGarbage");
      return (await session.send("Runtime.getHeapUsage")).usedSize / 1048576;
    };
    const before = await heap();
    const timings = await page.evaluate(async raw => {
      const { parseProject } = await import("./assets/storage/project.js");
      const { WebAudioSink } = await import("./assets/audio/webAudioSink.js");
      const ctx = new AudioContext();
      await ctx.resume();
      const sink = new WebAudioSink(ctx);
      const times = [];
      for (let i=0;i<5;i++) {
        const p = parseProject(structuredClone(raw));
        sink.syncProject(p);
        const start = performance.now();
        document.querySelector('[data-act="play"]').click();
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        times.push(performance.now()-start);
        document.querySelector('[data-act="stop"]').click();
        sink.silence();
        sink.syncProject({...p, tracks:[]});
        await new Promise(resolve => setTimeout(resolve, 180));
      }
      sink.dispose();
      await ctx.close();
      return {playToFrame:times.sort((a,b)=>a-b)[2],longTasks:window.tasks.length,maxTask:Math.max(0,...window.tasks)};
    }, reference);
    const after = await heap();
    assert.deepEqual(errors, []);
    console.log(url, JSON.stringify({...metrics,...timings,before,after}));
    await page.close();
  }
} finally { await browser.close(); }
