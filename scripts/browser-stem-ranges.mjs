// Exercise the real stem dialog and inspect ZIP payloads from both preview layouts.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const urls = process.argv.slice(2);
if (!urls.length) urls.push("http://127.0.0.1:4173/", "http://127.0.0.1:4181/studio-app/");
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" }),
  args: ["--disable-audio-output"],
});
try {
  for (const [index, url] of urls.entries()) {
    const sampleRate = index % 2 ? 48000 : 44100;
    const viewport = index % 2 ? { width: 390, height: 844 } : { width: 1440, height: 900 };
    const page = await browser.newPage({ viewport });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("console", msg => { if (msg.type() === "error") errors.push(msg.text()); });
    await page.goto(url, { waitUntil: "networkidle" });
    await page.evaluate(async () => {
      const { newProject, defaultProjectMixer, PPQ } = await import("./assets/storage/project.js");
      const { showStems } = await import("./assets/studio/stemDialog.js");
      const { prepareAudio } = await import("./assets/studio/recording.js");
      const { createDemoMultisamplePatch } = await import("./assets/audio/samplerEngine.js");
      const p = newProject("stem-loop");
      p.mixer = defaultProjectMixer();
      p.mixer.group.mute = true;
      p.tempoMap = [{ tick: 0, bpm: 120 }, { tick: PPQ, bpm: 60 }, { tick: 2 * PPQ, bpm: 120 }];
      const common = { gainDb: -6, pan: 0, mute: false, solo: false };
      const midi = (id, startTick) => ({
        ...common, id, name: id, kind: "midi", instrument: "synth",
        clips: [{ id: "clip-" + id, kind: "midi", startTick, lengthTicks: 2 * PPQ,
          notes: [{ tick: 0, durationTicks: 2 * PPQ, velocity: 100, pitch: 60 }] }],
      });
      p.tracks = [
        { ...common, id: "take", name: "Take", outputBus: "group", kind: "audio", instrument: "vocal",
          clips: [{ id: "clip", kind: "audio", startTick: 0, lengthTicks: 4 * PPQ, audioId: "fixture", offsetSeconds: 0 }] },
        { ...midi("Keys", 2 * PPQ), samplerPatch: createDemoMultisamplePatch(), soloIsolate: true },
        midi("Later", 3 * PPQ),
      ];
      showStems(p, project => prepareAudio(project, undefined, true), zip => { window.stemZip = zip; },
        { loopRange: { startTick: PPQ, endTick: 3 * PPQ } });
    });
    await page.click('.stem-picks [value="all"]');
    await page.selectOption("#stem-range", "loop");
    await page.selectOption("#stem-rate", String(sampleRate));
    await page.uncheck("#stem-fx");
    const submit = page.locator('.stem-dialog [type="submit"]');
    await submit.click();
    await page.locator(".stem-message").filter({ hasText: "Missing local recordings" }).waitFor();
    assert.equal(await page.evaluate(() => Boolean(window.stemZip)), false);

    // Supply a synthetic local take. Its first half-second is silent so a failed
    // seek to the loop start is distinguishable from a successful chase.
    await page.evaluate(async rate => {
      const { samples } = await import("./assets/audio/webAudioSink.js");
      const take = new AudioBuffer({ numberOfChannels: 1, length: rate * 3, sampleRate: rate });
      const pcm = take.getChannelData(0);
      for (let i = rate / 2; i < pcm.length; i++) pcm[i] = 0.15 * Math.sin(i * 880 * Math.PI / rate);
      samples.set("fixture", take);
    }, sampleRate);
    await submit.click();
    await page.waitForFunction(() => window.stemZip);
    const results = await page.evaluate(async () => {
      const { decodeWav } = await import("./assets/audio/wav.js");
      const data = await window.stemZip.arrayBuffer();
      const view = new DataView(data);
      let pos = 0;
      const result = [];
      while (view.getUint32(pos, true) === 0x04034b50) {
        const size = view.getUint32(pos + 18, true);
        const start = pos + 30 + view.getUint16(pos + 26, true) + view.getUint16(pos + 28, true);
        const wav = decodeWav(data.slice(start, start + size));
        const peak = (from, to) => {
          let peak = 0;
          for (const channel of wav.channelData)
            for (let i = Math.round(from * wav.sampleRate); i < Math.round(to * wav.sampleRate); i++)
              peak = Math.max(peak, Math.abs(channel[i]));
          return peak;
        };
        result.push({ rate: wav.sampleRate, channels: wav.channels, frames: wav.frameCount,
          early: peak(0, 1), late: peak(1, 1.5), tail: peak(1.51, 1.7), end: peak(2.5, 3.5), all: peak(0, 3.5) });
        pos = start + size;
      }
      return result;
    });
    assert.equal(results.length, 3);
    for (const r of results) {
      assert.equal(r.rate, sampleRate);
      assert.equal(r.channels, 2);
      assert.equal(r.frames, sampleRate * 3.5);
      assert.equal(r.end, 0);
    }
    const [take, keys, later] = results;
    assert.ok(take.early > .01 && take.late > .01 && take.tail === 0);
    assert.ok(keys.early === 0 && keys.late > .001 && keys.tail > .0001);
    assert.equal(later.all, 0);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ url, viewport, results }));
    await page.close();
  }
} finally {
  await browser.close();
}
