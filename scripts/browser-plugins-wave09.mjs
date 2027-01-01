// Offline generated source and Chrome's virtual microphone only.
import assert from "node:assert/strict";
import { mkdir, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright-core";
import { encodeWav } from "../app/src/audio/wav.ts";

const url = process.env.PREVIEW_URL || "http://127.0.0.1:4173";
const outDir = process.env.SHOTS_DIR || await mkdtemp(join(tmpdir(), "wave09-"));
await mkdir(outDir, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--disable-audio-output", "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
});
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", msg => { if (msg.type() === "error") errors.push(msg.text()); });
  page.setDefaultTimeout(8000);
  await page.addInitScript(() => {
    window.testMic = { deny: true, tracks: [] };
    // Observe only the disposable fixture passed to a real-time preview.
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.context instanceof AudioContext && this.buffer?.duration >= 1.9) {
        const data = this.buffer.getChannelData(0);
        const rate = this.buffer.sampleRate;
        let rising = 0;
        // Exclude the rack start transient and measure a full steady second.
        for (let i = Math.floor(rate / 4); i < Math.floor(rate / 4) + rate; i++) if (data[i] <= 0 && data[i + 1] > 0) rising++;
        window.previewHz = rising;
      }
      return start.apply(this, args);
    };
    const capture = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async options => {
      if (window.testMic.deny) throw new DOMException("Permission denied in test", "NotAllowedError");
      const stream = await capture(options);
      window.testMic.tracks.push(...stream.getAudioTracks());
      return stream;
    };
  });
  const act = name => page.click('[data-act="' + name + '"]');
  const vocal = name => act("vocal-" + name);
  const shot = name => page.screenshot({ path: join(outDir, "wave09-vocal-" + name + ".png") });
  await page.goto(url);
  await page.locator(".timeline").waitFor();
  await act("new");
  const rate = 44100;
  const tone = Float32Array.from({ length: 2 * rate }, (_, i) => 0.33 * Math.sin(i * 2 * Math.PI * 448 / rate));
  const [picker] = await Promise.all([page.waitForEvent("filechooser"), page.click(".arrangement [data-act=import-sound]")]);
  await picker.setFiles({ name: "sharp-test.wav", mimeType: "audio/wav", buffer: Buffer.from(encodeWav([tone], rate)) });
  const waves = page.locator(".waveform");
  await waves.first().waitFor({ state: "attached" });
  await page.click('[data-act="dock"][data-name="FX Rack"]');
  await page.click('[data-act="fx-view-mode"][data-fx-view="vocal"]');
  const modes = await page.locator(".fx-view-switch .fx-view-tab").evaluateAll(tabs => tabs.map(t => t.dataset.fxView));
  for (const mode of ["rack", "pedalboard", "synth", "sampler", "vocal"]) {
    assert.equal(modes.filter(m => m === mode).length, 1, "Expected one tab for " + mode);
  }
  assert.equal(await page.getAttribute("[data-vocal-suite]", "data-monitor-enabled"), "false");
  assert.ok(await page.isDisabled('[data-act="vocal-monitor-toggle"]'));
  await page.check("[data-vocal-mic-consent]");
  await vocal("monitor-toggle");
  await page.locator('[data-vocal-mic-error="denied"]').waitFor();
  assert.equal(await page.evaluate(() => window.testMic.tracks.length), 0);
  await vocal("stop");
  await page.evaluate(() => { window.testMic.deny = false; });
  await page.check("[data-vocal-mic-consent]");
  await vocal("monitor-toggle");
  await page.locator('[data-monitor-enabled="true"]').waitFor();
  await page.waitForFunction(() => window.testMic.tracks.some(t => t.readyState === "live"));
  await vocal("stop");
  await page.waitForFunction(() => window.testMic.tracks.every(t => t.readyState === "ended"));
  await page.locator('[data-monitor-enabled="false"]').waitFor();
  await page.selectOption("[data-vocal-target-mode]", "manual-scale");
  await page.selectOption("[data-vocal-scale-root]", "F");
  await page.selectOption("[data-vocal-scale-mode]", "minor");
  await page.selectOption("[data-vocal-target-mode]", "chromatic");
  // Cancel in the same browser task, before the worker can return results.
  await page.evaluate(() => {
    document.querySelector('[data-act="vocal-analyze"]').click();
    document.querySelector('[data-act="vocal-stop"]').click();
  });
  await page.selectOption("[data-vocal-target-mode]", "song-key");
  await page.selectOption("[data-vocal-target-mode]", "chromatic");
  assert.equal(await page.locator("[data-vocal-pitch-svg] [data-kind]").count(), 0);
  await vocal("analyze");
  const markers = page.locator("[data-vocal-pitch-svg] [data-kind]");
  await markers.first().waitFor();
  assert.ok(await markers.count() >= 10);
  assert.equal(await page.textContent("[data-vocal-note-out]"), "A4");
  const cents = parseFloat(await page.textContent("[data-vocal-cents-out]"));
  assert.ok(cents > 29 && cents < 34, "448 Hz should be 31.2 cents sharp");
  await vocal("mark-intentional");
  await page.locator(".vocal-m-override-ring").first().waitFor();
  await vocal("mark-intentional");
  await page.check('[data-vocal-harmony="enabled"]');
  await page.selectOption('[data-vocal-harmony="interval"]', "octave-above");
  await vocal("harmony-audition");
  await page.waitForFunction(() => window.previewHz > 0);
  const harmonyHz = await page.evaluate(() => window.previewHz);
  assert.ok(Math.abs(harmonyHz - 896) <= 3, "Audition should use the singer’s voice an octave up, got " + harmonyHz);
  await vocal("stop");
  await vocal("render-harmony");
  await waves.nth(1).waitFor({ state: "attached" });
  await act("undo");
  await waves.nth(1).waitFor({ state: "detached" });
  await page.click('[data-vocal-preset="upfront"]');
  assert.equal(await page.getAttribute('[data-vocal-preset="upfront"]', "aria-pressed"), "true");
  await page.check('[data-vocal-corr="enabled"]');
  const expression = page.locator('[data-vocal-corr="preserveExpression"]');
  assert.equal(await expression.isChecked(), true);
  await expression.uncheck();
  assert.equal(await expression.isChecked(), false);
  await act("undo");
  await page.waitForFunction(() => document.querySelector('[data-vocal-corr="preserveExpression"]')?.checked);
  await page.check('[data-vocal-doubler="enabled"]');
  await page.evaluate(() => { window.previewHz = 0; });
  await vocal("audition-processed");
  await page.waitForFunction(() => window.previewHz > 0);
  await vocal("stop");
  await vocal("render-corrected");
  await waves.nth(1).waitFor({ state: "attached" });
  await act("undo");
  await waves.nth(1).waitFor({ state: "detached" });
  assert.equal(await waves.count(), 1, "Original recording survives undo");
  await page.locator("[data-vocal-trace-card]").scrollIntoViewIfNeeded();
  await shot("dark-1440");
  await page.click("#theme-toggle");
  await shot("light-1440");
  await page.click("#theme-toggle");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator("[data-vocal-suite]").scrollIntoViewIfNeeded();
  await shot("mobile-390");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(overflow <= 2, "Mobile page overflow: " + overflow);
  assert.deepEqual(errors, []);
  console.log({ cents, harmonyHz, overflow, outDir });
} finally {
  await browser.close();
}
