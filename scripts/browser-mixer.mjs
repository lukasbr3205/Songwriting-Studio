// Step 06 real-Chrome E2E + OfflineAudioContext DSP parity test:
// Verifies unified MixGraph DSP (gain ratio, equal-power pan, HPF attenuation,
// dry linear stem sum vs dry mix, shared Room Return tail, automation ramp,
// 44.1 kHz & 48 kHz WAV headers), Mixer Console UI, FX Rack EQ/GR/AB,
// Automation drawing, Stem Export dialog, and desktop + 390px mobile layout.
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import fs from "node:fs";

const { chromium } = createRequire(import.meta.url)("playwright-core");
const BASE = process.env.PREVIEW_URL || "http://127.0.0.1:4173";
const SHOT_DIR = process.env.STEP06_SHOT_DIR || "/tmp/step06-shots";
fs.mkdirSync(SHOT_DIR, { recursive: true });

const b = await chromium.launch({
  channel: "chrome",
  args: ["--disable-audio-output"],
});

try {
  const ctx = await b.newContext({ viewport: { width: 1366, height: 860 } });
  const p = await ctx.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  p.on("console", (msg) => {
    if (msg.type() === "error") errors.push("console: " + msg.text());
  });
  p.setDefaultTimeout(10000);

  await p.goto(BASE);
  await p.waitForSelector("#play");

  // 1. Real Chrome OfflineAudioContext DSP parity tests
  const dspReport = await p.evaluate(async () => {
    const api = window.__studioMixTest;
    const recApi = window.__studioRecTest;
    if (!api || !recApi) throw new Error("Missing test hooks");

    // Inject two synthetic sine audio clips (440 Hz and 60 Hz) into the project via addSyntheticTake
    await recApi.addSyntheticTake("Sine 440", 0, 1.0, 440, { forceNewTrack: true });
    await recApi.addSyntheticTake("Sine 60", 0, 1.0, 60, { forceNewTrack: true });

    const proj = structuredClone(api.getProject());
    const t440 = proj.tracks.find((t) => t.name === "Sine 440");
    const t60 = proj.tracks.find((t) => t.name === "Sine 60");
    if (!t440 || !t60) throw new Error("Synthetic tracks missing");

    const rms = (arr, start = 0, end = arr.length) => {
      let sum = 0;
      const hi = Math.min(arr.length, end); const lo = Math.min(hi, start); const n = Math.max(1, hi - lo);
      for (let i = lo; i < hi; i++) sum += arr[i] * arr[i];
      return Math.sqrt(sum / n);
    };

    const mkSingle = (track, overrides = {}, mixerOverrides = {}) => {
      const clone = structuredClone(proj);
      clone.tempoMap = [{ tick: 0, bpm: 120 }];
      clone.mixer = {
        group: { id: "group", name: "Group Bus", gainDb: 0, pan: 0, mute: false, solo: false },
        room: { id: "room", name: "Room Return", gainDb: 0, pan: 0, mute: false, solo: false },
        delay: { id: "delay", name: "Delay Return", gainDb: 0, pan: 0, mute: false, solo: false },
        master: { gainDb: 0, limiter: false },
        ...mixerOverrides,
      };
      clone.tracks = [{ ...structuredClone(track), gainDb: 0, pan: 0, mute: false, solo: false, ...overrides }];
      return clone;
    };

    // A. Gain ratio (0 dB vs -6 dB)
    const r0 = await api.renderMixdownDetailed(mkSingle(t440, { gainDb: 0 }), {
      sampleRate: 44100, tailSeconds: 0.1, bypassMasterNonlinear: true, includeReturns: false,
    });
    const r6 = await api.renderMixdownDetailed(mkSingle(t440, { gainDb: -6 }), {
      sampleRate: 44100, tailSeconds: 0.1, bypassMasterNonlinear: true, includeReturns: false,
    });
    const d0 = api.decodeWav(r0.wav);
    const d6 = api.decodeWav(r6.wav);
    const gainRatio = rms(d6.channelData[0], 4410, 35000) / rms(d0.channelData[0], 4410, 35000);

    // B. Equal-power pan law (hard Left vs Center)
    const rPanL = await api.renderMixdownDetailed(mkSingle(t440, { pan: -1 }), {
      sampleRate: 44100, tailSeconds: 0.1, bypassMasterNonlinear: true, includeReturns: false,
    });
    const dPanL = api.decodeWav(rPanL.wav);
    const panLeftL = rms(dPanL.channelData[0], 4410, 35000);
    const panLeftR = rms(dPanL.channelData[1], 4410, 35000);
    const centerDiff = Math.abs(rms(d0.channelData[0], 4410, 35000) - rms(d0.channelData[1], 4410, 35000));

    // C. HPF attenuation on 60 Hz sine (hpf=200 Hz vs hpf=0)
    const r60Dry = await api.renderMixdownDetailed(mkSingle(t60, { fx: {} }), {
      sampleRate: 44100, tailSeconds: 0.1, bypassMasterNonlinear: true, includeReturns: false,
    });
    const r60Hpf = await api.renderMixdownDetailed(mkSingle(t60, { fx: { hpf: 200 } }), {
      sampleRate: 44100, tailSeconds: 0.1, bypassMasterNonlinear: true, includeReturns: false,
    });
    const hpfAttenDb = 20 * Math.log10(
      rms(api.decodeWav(r60Hpf.wav).channelData[0], 4410, 35000) /
      rms(api.decodeWav(r60Dry.wav).channelData[0], 4410, 35000),
    );

    // D. Dry linear stem sum vs combined dry mix (2 tracks panned L/R)
    const twoTrackProj = mkSingle(t440, { gainDb: -6, pan: -0.5 });
    twoTrackProj.tracks.push({ ...structuredClone(t60), gainDb: -6, pan: 0.5, mute: false, solo: false });
    const mixDry = api.decodeWav((await api.renderMixdownDetailed(twoTrackProj, {
      sampleRate: 44100, tailSeconds: 0.1, bypassMasterNonlinear: true, includeReturns: false,
    })).wav);
    const stem1 = api.decodeWav((await api.renderMixdownDetailed(mkSingle(t440, { gainDb: -6, pan: -0.5 }), {
      sampleRate: 44100, tailSeconds: 0.1, bypassMasterNonlinear: true, includeReturns: false,
    })).wav);
    const stem2 = api.decodeWav((await api.renderMixdownDetailed(mkSingle(t60, { gainDb: -6, pan: 0.5 }), {
      sampleRate: 44100, tailSeconds: 0.1, bypassMasterNonlinear: true, includeReturns: false,
    })).wav);
    let maxStemErr = 0;
    const nCmp = Math.min(mixDry.frameCount, stem1.frameCount, stem2.frameCount);
    for (let i = 0; i < nCmp; i++) {
      const errL = Math.abs(mixDry.channelData[0][i] - (stem1.channelData[0][i] + stem2.channelData[0][i]));
      const errR = Math.abs(mixDry.channelData[1][i] - (stem1.channelData[1][i] + stem2.channelData[1][i]));
      if (errL > maxStemErr) maxStemErr = errL;
      if (errR > maxStemErr) maxStemErr = errR;
    }

    // E. Shared Room Return tail energy after clip ends (1.1s..1.6s)
    const rNoRoom = api.decodeWav((await api.renderMixdownDetailed(mkSingle(t440, { sends: [] }), {
      sampleRate: 44100, tailSeconds: 1.0, bypassMasterNonlinear: true, includeReturns: true,
    })).wav);
    const rWithRoom = api.decodeWav((await api.renderMixdownDetailed(mkSingle(t440, { sends: [{ target: "room", level: 60, preFader: false }] }), {
      sampleRate: 44100, tailSeconds: 1.0, bypassMasterNonlinear: true, includeReturns: true,
    })).wav);
    const tailStart = Math.max(0, rNoRoom.frameCount - 35000);
    const tailEnd = rNoRoom.frameCount - 4000;
    const tailDryRms = rms(rNoRoom.channelData[0], tailStart, tailEnd);
    const tailWetRms = rms(rWithRoom.channelData[0], tailStart, tailEnd);

    // F. Automation ramp in offline render (-18 dB at tick 0 -> 0 dB at tick 960 = 1.0s at 120 BPM)
    const rAuto = api.decodeWav((await api.renderMixdownDetailed(mkSingle(t440, {
      gainDb: 0,
      automation: [{
        param: "gainDb",
        enabled: true,
        points: [
          { tick: 0, value: -18, curve: "linear" },
          { tick: 960, value: 0, curve: "linear" },
        ],
      }],
    }), {
      sampleRate: 44100, tailSeconds: 0.1, bypassMasterNonlinear: true, includeReturns: false,
    })).wav);
    const autoEarlyRms = rms(rAuto.channelData[0], 2205, 8820);
    const autoLateRms = rms(rAuto.channelData[0], 35280, 42000);

    // G. 48 kHz sample rate header parity
    const r48 = api.decodeWav((await api.renderMixdownDetailed(mkSingle(t440), {
      sampleRate: 48000, tailSeconds: 0.1, bypassMasterNonlinear: true, includeReturns: false,
    })).wav);

    return {
      gainRatio,
      panLeftL,
      panLeftR,
      centerDiff,
      hpfAttenDb,
      maxStemErr,
      tailDryRms,
      tailWetRms,
      autoRatio: autoLateRms / Math.max(1e-6, autoEarlyRms),
      rate44: d0.sampleRate,
      rate48: r48.sampleRate,
      ch48: r48.channels,
    };
  });

  console.log("DSP Report:", JSON.stringify(dspReport, null, 2));
  assert.ok(Math.abs(dspReport.gainRatio - 0.5012) < 0.03, `gainRatio=${dspReport.gainRatio}`);
  assert.ok(dspReport.panLeftL > 0.1 && dspReport.panLeftR < 0.002, `panL=${dspReport.panLeftL}, panR=${dspReport.panLeftR}`);
  assert.ok(dspReport.centerDiff < 0.002, `centerDiff=${dspReport.centerDiff}`);
  assert.ok(dspReport.hpfAttenDb < -12, `hpfAttenDb=${dspReport.hpfAttenDb}`);
  assert.ok(dspReport.maxStemErr < 0.003, `maxStemErr=${dspReport.maxStemErr}`);
  assert.ok(dspReport.tailWetRms > 0.0002 && dspReport.tailDryRms < 1e-6, `tailWet=${dspReport.tailWetRms}, tailDry=${dspReport.tailDryRms}`);
  assert.ok(dspReport.autoRatio > 3.0, `autoRatio=${dspReport.autoRatio}`);
  assert.equal(dspReport.rate44, 44100);
  assert.equal(dspReport.rate48, 48000);
  assert.equal(dspReport.ch48, 2);

  // 2. Desktop Mixer Console & Automation UI verification
  await p.evaluate(() => window.__studioMixTest.setView("mixer"));
  await p.waitForSelector(".mixer-console");
  await p.waitForSelector('[data-bus="group"]');
  await p.waitForSelector('[data-bus="room"]');
  await p.waitForSelector('[data-bus="delay"]');
  await p.waitForSelector('[data-bus="master"]');
  await p.waitForSelector("[data-auto-svg]");

  // Test Compact toggle
  await p.click('[data-act="mixer-toggle-compact"]');
  await p.waitForSelector(".mixer-console-shell.is-compact");
  await p.click('[data-act="mixer-toggle-compact"]');
  await p.waitForSelector(".mixer-console-shell:not(.is-compact)");

  // Test Solo Isolate + Output Bus routing + Typed dB + Double-click reset
  await p.click('[data-act="solo-isolate"]');
  await p.waitForSelector('[data-act="solo-isolate"][aria-pressed="true"]');

  const firstOutSel = p.locator("[data-mixer-output]").first();
  await firstOutSel.selectOption("group");
  assert.equal(await firstOutSel.inputValue(), "group");

  const firstGainNum = p.locator("[data-mixer-gain-num]").first();
  await firstGainNum.fill("-9.5");
  await firstGainNum.dispatchEvent("change");
  assert.equal(await p.locator("[data-mixer-gain-num]").first().inputValue(), "-9.5");

  await p.locator("[data-mixer-gain]").first().dblclick();
  assert.equal(await p.locator("[data-mixer-gain]").first().inputValue(), "0");

  // Draw an automation point on the SVG lane
  const autoSvg = p.locator("[data-auto-svg]");
  await autoSvg.scrollIntoViewIfNeeded();
  await autoSvg.click({ position: { x: 140, y: 40 } });
  await p.waitForSelector("[data-auto-pt]");

  // Check desktop horizontal overflow
  const deskOverflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.equal(deskOverflow, 0, `desktop horizontal overflow=${deskOverflow}`);
  await p.screenshot({ path: `${SHOT_DIR}/mixer-desktop.png`, fullPage: false });

  // 3. FX Rack verification (EQ curve, GR meter, per-module bypass, Level-Matched A/B)
  await p.locator('[data-act="mixer-open-fx"]').first().click();
  await p.waitForSelector(".pro-fx-rack");
  await p.waitForSelector("[data-eq-curve]");
  await p.waitForSelector("[data-gr-meter]", { state: "attached" });
  await p.waitForSelector('[data-act="fx-ab"]');
  await p.click('[data-fx-bypass="bypassEq"]');
  await p.waitForSelector('[data-fx-bypass="bypassEq"][aria-pressed="true"]');
  await p.click('[data-act="fx-ab"]');
  await p.waitForSelector('[data-act="fx-ab"][aria-pressed="true"]');
  await p.screenshot({ path: `${SHOT_DIR}/fx-desktop.png`, fullPage: false });

  // 4. Stem Export dialog verification
  await p.click('details.menu > summary');
  await p.click('button[data-act="stems"]');
  await p.waitForSelector(".stem-dialog[open]");
  const stemText = await p.locator(".stem-dialog").textContent();
  assert.ok(stemText && stemText.includes("44.1 kHz") && stemText.includes("48 kHz"));
  assert.ok(stemText.includes("GarageBand") || stemText.includes("Logic") || stemText.includes("Reaper"));
  await p.click("#stem-close");

  // 5. Mobile 390x844 layout & 0px overflow verification
  await p.setViewportSize({ width: 390, height: 844 });
  await p.evaluate(() => window.__studioMixTest.setView("mixer"));
  await p.waitForSelector(".mixer-console");
  const mobOverflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.equal(mobOverflow, 0, `mobile 390px horizontal overflow=${mobOverflow}`);
  await p.screenshot({ path: `${SHOT_DIR}/mixer-mobile.png`, fullPage: false });

  assert.deepEqual(errors, [], "Zero console/page errors expected");
  console.log("PASS: browser-mixer.mjs (real Chrome DSP parity + Mixer/FX/Automation/Stem UI + 0px overflow desktop & 390px)");
} finally {
  await b.close();
}
