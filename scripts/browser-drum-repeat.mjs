// Exercise fresh projects and OfflineAudioContexts without seeding Math.random.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
const browser = await chromium.launch({ channel: "chrome", args: ["--disable-audio-output"] });
try {
  const page = await browser.newPage();
  await page.goto("http://127.0.0.1:4173/");
  const checks = await page.evaluate(async () => {
    const { newProject, parseProject, PPQ } = await import("./assets/storage/project.js");
    const { renderMixdownDetailed, decodeWav } = await import("./assets/audio/wav.js");
    const rows = [];
    for (const sampleRate of [44100, 48000]) {
      const render = async (pitch, prior) => {
        const p = newProject("noise");
        p.tempoMap = [{ tick: 0, bpm: 120 }];
        const notes = [{ tick: PPQ * 2, durationTicks: 240, pitch, velocity: 100 }];
        if (prior) notes.unshift({ tick: 0, durationTicks: 240, pitch: 42, velocity: 90 });
        p.tracks = [{ id: "d", name: "Kit", kind: "drum", instrument: "drums", gainDb: 0,
          pan: 0, mute: false, solo: false, clips: [
            { id: "c", kind: "midi", startTick: 0, lengthTicks: PPQ * 4, notes },
          ] }];
        const { wav } = await renderMixdownDetailed(parseProject(p), {
          sampleRate, tailSeconds: 0, bypassMasterNonlinear: true,
        });
        return decodeWav(wav).channelData[0];
      };
      for (const pitch of [38, 40, 51]) {
        const a = await render(pitch, false);
        const b = await render(pitch, true);
        const c = await render(pitch, false);
        const power = (data, start, end) => data.subarray(start * sampleRate, end * sampleRate)
          .reduce((acc, x) => acc + x * x, 0);
        let delta = 0;
        for (let i = sampleRate; i < a.length; i++) {
          delta = Math.max(delta, Math.abs(a[i] - b[i]), Math.abs(a[i] - c[i]));
        }
        rows.push({ pitch, sampleRate, delta, preceding: power(b, 0, 0.05),
          tail: pitch === 51 ? power(a, 1.39, 1.42) : power(a, 1.155, 1.18) });
      }
    }
    return rows;
  });
  for (const row of checks) {
    assert.ok(row.preceding > 0 && row.tail > 0 && row.delta <= 0.0001, JSON.stringify(row));
  }
  console.log("PASS drum repeats with audible tails", checks.length, "cases, max delta", Math.max(...checks.map(c => c.delta)));
} finally {
  await browser.close();
}
