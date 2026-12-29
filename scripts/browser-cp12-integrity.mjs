// Run after build with the studio loopback preview on port 4173.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const browser = await chromium.launch({ channel: "chrome", args: ["--disable-audio-output"] });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.setDefaultTimeout(6000);
  await page.goto("http://127.0.0.1:4173/");
  await page.waitForSelector(".timeline");
  const audio = await page.evaluate(async () => {
    const { newProject, defaultProjectMixer, PPQ } = await import("./assets/storage/project.js");
    const { renderMixdownDetailed, decodeWav } = await import("./assets/audio/wav.js");
    const { samples } = await import("./assets/audio/webAudioSink.js");
    const { cabinetIrBuffers } = await import("./assets/audio/cabinetIr.js");
    const p = newProject("Impulse probe");
    p.mixer = defaultProjectMixer();
    const fx = { cabModel: "custom-ir", cabIrAssetId: "ir_check", cabIrNormalize: false };
    const track = { id: "check", name: "Check", kind: "audio", instrument: "vocal",
      gainDb: -6, mute: false, solo: false, pan: 0, fx,
      clips: [{ id: "c", kind: "audio", startTick: 0, lengthTicks: PPQ, audioId: "probe", offsetSeconds: 0 }] };
    p.tracks = [track];
    const pulse = (index) => {
      const buffer = new AudioBuffer({ sampleRate: 48000, length: 24000, numberOfChannels: 1 });
      buffer.getChannelData(0)[index] = 0.5;
      return buffer;
    };
    const ir = pulse(960);
    const explicit = new Map([["ir_check", ir]]);
    const render = async (irBuffers) => {
      const { wav } = await renderMixdownDetailed(p, { sampleRate: 48000, tailSeconds: 0,
        bypassMasterNonlinear: true, includeReturns: false, irBuffers });
      return decodeWav(wav).channelData[0];
    };
    const peak = a => a.reduce((m, v, i) => Math.abs(v) > Math.abs(a[m]) ? i : m, 0);
    samples.set("probe", pulse(480));
    try {
      const mapped = await render(explicit);
      const missing = await render().then(() => "", e => e.message);
      cabinetIrBuffers.set("ir_check", ir);
      const cached = await render();
      cabinetIrBuffers.delete("ir_check");
      track.fxBypass = true;
      const dry = await render();
      delete track.fx;
      track.outputBus = "group";
      p.mixer.group.fx = fx;
      const group = await render(explicit);
      const groupMissing = await render().then(() => "", e => e.message);
      return { mapped: peak(mapped), cached: cached.length === mapped.length && cached.every((v,i) => v === mapped[i]),
        missing, dry: peak(dry), group: peak(group), groupMissing };
    } finally {
      samples.delete("probe");
      cabinetIrBuffers.delete("ir_check");
    }
  });
  console.log(audio);
  assert.equal(audio.mapped, 1440);
  assert.ok(audio.cached);
  assert.match(audio.missing, /custom cabinet IR on "Check"/);
  assert.equal(audio.dry, 480);
  assert.equal(audio.group, 1440);
  assert.match(audio.groupMissing, /custom cabinet IR on the group bus/);

  const save = async () => {
    await page.click('[data-act="save"]');
    await page.waitForFunction(() => document.querySelector("#save-pill").dataset.state === "saved");
    return page.evaluate(async () => {
      const { IndexedDbProjectStore } = await import("./assets/storage/db.js");
      const db = new IndexedDbProjectStore();
      return (await db.load((await db.list())[0].id)).tracks;
    });
  };
  const before = await save();
  await page.click('[data-act="dock"][data-name="Sounds"]');
  const picked = await page.locator("#db-target-track option").filter({ hasText: "Picked piano" }).getAttribute("value");
  assert.notEqual(picked, before[0].id);
  await page.selectOption("#db-target-track", picked);
  await page.fill("#sound-browser-search", "gravity");
  await page.click('.sb-card [data-act="ss-apply-recipe"][data-recipe="john-mayer-gravity"]');
  const after = await save();
  const target = after.find(t => t.id === picked);
  assert.deepEqual(after.filter(t => t.id !== picked), before.filter(t => t.id !== picked));
  assert.equal(target.instrument, "guitar-strat-neck");
  assert.ok(target.plugins?.length > 0);
  await page.click('[data-act="undo"]');
  assert.deepEqual(await save(), before);
  console.log("PASS Device Browser target, inserts, save and undo");
} finally {
  await browser.close();
}
