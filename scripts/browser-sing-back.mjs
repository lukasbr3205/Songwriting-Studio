// Drive actual pitch detection through a synthetic local MediaStream.
// No permission request, physical microphone, recording or outbound request.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
const base = new URL(process.argv[2] ?? "http://127.0.0.1:4173/");
assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(base.hostname));
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--disable-audio-output"],
});
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(base.href);
  const click = (a) =>
    page
      .locator('[data-act="' + a + '"]')
      .first()
      .click();
  await page.click("[data-view=lessons]");
  await page.click('[data-act="lesson-open"][data-lesson="pitch"]');
  await page.evaluate(() => {
    const ctx = new AudioContext();
    const tone = ctx.createOscillator();
    const level = ctx.createGain();
    tone.frequency.value = 220;
    level.gain.value = 0;
    tone.connect(level);
    tone.start();
    window.playFrequency = (hz) => {
      tone.frequency.value = hz;
      level.gain.value = 0.2;
    };
    navigator.mediaDevices.getUserMedia = async () => {
      await ctx.resume();
      const dest = ctx.createMediaStreamDestination();
      level.connect(dest);
      window.track = dest.stream.getAudioTracks()[0];
      if (window.delayed)
        await new Promise((resolve) => {
          window.resolveRequest = resolve;
        });
      return dest.stream;
    };
  });
  const passed = () => page.locator(".pl-ex-feedback.is-pass").count();
  await click("pl-voice-mic");
  await page.waitForFunction(() => window.track?.readyState === "live");
  await page.waitForTimeout(1000);
  assert.equal(
    await passed(),
    0,
    "Silence or permission alone must never earn a pass",
  );
  await page.evaluate(() => window.playFrequency(220));
  await page.waitForTimeout(1100);
  assert.equal(await passed(), 0, "A3 is not the requested E");
  await page.evaluate(() => window.playFrequency(329.62756));
  await page.locator(".pl-ex-feedback.is-pass").waitFor();
  assert.equal(await page.evaluate(() => window.track.readyState), "ended");
  await page.evaluate(() => (window.delayed = true));
  await click("pl-voice-mic");
  await page.waitForFunction(() => !!window.resolveRequest);
  await page.click("[data-view=studio]");
  await page.evaluate(() => window.resolveRequest());
  await page.waitForFunction(() => window.track.readyState === "ended");
  await page.click("[data-view=ear]");
  await page.click("[data-mode=functional]");
  await page.evaluate(() => (window.delayed = false));
  await click("fet-sing-back");
  await page.waitForFunction(() => window.track.readyState === "live");
  await click("fet-sing-back");
  await page.waitForFunction(() => window.track.readyState === "ended");
  assert.deepEqual(errors, []);
  console.log(
    "PASS • silent input and wrong pitch rejected, sustained E matched, delayed and active input released",
  );
} finally {
  await browser.close();
}
