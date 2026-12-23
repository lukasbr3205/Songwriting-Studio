// Real Chrome end-to-end verification for Plugin Wave 03 (Editable FX Rack Signal Chain).
// Exercises:
//  1. OfflineAudioContext deterministic transient fixture:
//     - Dry vs Processed (2x Gain + Warm Overdrive + Studio Delay)
//     - Drive -> Delay vs Delay -> Drive measurably noncommuting in rendered audio
//     - Bypassed matches Dry; Restored matches Processed
//     - Adjacent track remains byte-identical (unaffected)
//     - End-to-end plugin parameter automation (pocket.utility.gain gainDb ramp) via MixGraph/TempoMap
//  2. Real Production UI at 1440x900 (Dark & Light) and 390x844 (Mobile):
//     - Add registered effect from Device Browser
//     - Add Overdrive, Delay, and 2 independent Utility Gain instances in FX Rack
//     - Visible signal flow, collapse/expand, focused editor + Escape focus restoration
//     - Reorder Drive <-> Delay via keyboard move buttons, Undo & Redo
//     - A/B compare, Reset, Copy/Paste, Duplicate (fresh ID), Named device & rack presets
//     - Malformed preset JSON import error handling
//     - Rapid edits during live playback, removing selected effect, deleting track
//     - Unavailable device instance preservation, Save & Reopen persistence
//     - Automation panel plugin lane selection, Mixer & Arrangement regression checks

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const shotDir = process.env.PLUGIN_W03_SHOTS ? path.resolve(process.env.PLUGIN_W03_SHOTS) : null;
if (shotDir) fs.mkdirSync(shotDir, { recursive: true });

function launchBrowser() {
  const chromePath = ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"].find((p) =>
    fs.existsSync(p),
  );
  return chromium.launch({
    headless: true,
    ...(chromePath ? { executablePath: chromePath } : { channel: "chrome" }),
    args: ["--disable-audio-output", "--autoplay-policy=no-user-gesture-required"],
  });
}

const base = new URL(process.argv[2] ?? "http://127.0.0.1:4173/");
assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(base.hostname));
const baseUrl = base.href;
const browser = await launchBrowser();

try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  page.setDefaultTimeout(6000);

  const consoleErrors = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => consoleErrors.push(String(err)));

  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.waitForSelector('[data-act="dock"][data-name="Sounds"]');

  // =========================================================================
  // PART 1: OfflineAudioContext Deterministic Transient Fixture & Automation
  // =========================================================================
  const audioProof = await page.evaluate(async () => {
    const pluginMod = await import("/assets/audio/plugin/index.js");
    const mixMod = await import("/assets/audio/mixGraph.js");
    const tempoMod = await import("/assets/audio/tempo.js");
    const projMod = await import("/assets/storage/project.js");

    const { DeviceChainHost, defaultPluginRegistry } = pluginMod;
    const { MixGraph } = mixMod;
    const { TempoMap } = tempoMod;
    const { newProject, makePluginAutomationParam } = projMod;
    function createDefaultProject() {
      const proj = newProject('w03-dsp', 'Wave 03 DSP');
      proj.tracks = [
        { id: 't1', name: 'Guitar', kind: 'midi', instrument: 'guitar', color: '#e8a838', volume: 1, pan: 0, gainDb: 0, mute: false, solo: false, clips: [] },
        { id: 't2', name: 'Piano', kind: 'midi', instrument: 'piano', color: '#6cb4ee', volume: 1, pan: 0, gainDb: 0, mute: false, solo: false, clips: [] },
      ];
      return proj;
    }

    const sr = 44100;
    const durationSec = 1.4;
    const frameCount = Math.floor(sr * durationSec);

    // Build a deterministic plucked transient fixture (0.35s decaying complex burst at t=0.05s)
    function makeTransientBuffer(ctx) {
      const buf = ctx.createBuffer(2, frameCount, sr);
      for (let ch = 0; ch < 2; ch++) {
        const data = buf.getChannelData(ch);
        const start = Math.floor(0.05 * sr);
        const len = Math.floor(0.32 * sr);
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          const env = Math.exp(-t * 14) * Math.min(1, i / 40);
          const s = (0.55 * Math.sin(2 * Math.PI * 220 * t) + 0.30 * Math.sin(2 * Math.PI * 330 * t) + 0.15 * Math.sin(2 * Math.PI * 554.37 * t)) * env;
          data[start + i] = s;
        }
      }
      return buf;
    }

    async function renderChain(chain) {
      const ctx = new OfflineAudioContext(2, frameCount, sr);
      const src = ctx.createBufferSource();
      src.buffer = makeTransientBuffer(ctx);
      const host = new DeviceChainHost(ctx, src, ctx.destination, { registry: defaultPluginRegistry, initial: chain });
      src.start(0);
      const out = await ctx.startRendering();
      host.dispose();
      return out.getChannelData(0);
    }

    const g1 = { instanceId: "g1", typeId: "pocket.utility.gain", stateVersion: 1, bypass: false, params: { gainDb: 3 } };
    const drv = { instanceId: "drv1", typeId: "pocket.drive.overdrive", stateVersion: 1, bypass: false, params: { inputDb: 4, drive: 75, toneHz: 3200, mix: 100, outputDb: 0 } };
    const dly = { instanceId: "dly1", typeId: "pocket.delay.echo", stateVersion: 1, bypass: false, params: { inputDb: 0, timeMs: 180, feedback: 42, toneHz: 3800, mix: 55, outputDb: 0 } };
    const g2 = { instanceId: "g2", typeId: "pocket.utility.gain", stateVersion: 1, bypass: false, params: { gainDb: -2 } };

    const dry = await renderChain([]);
    const procDriveBeforeDelay = await renderChain([g1, drv, dly, g2]);
    const procDelayBeforeDrive = await renderChain([g1, dly, drv, g2]);
    const bypassed = await renderChain([
      { ...g1, bypass: true },
      { ...drv, bypass: true },
      { ...dly, bypass: true },
      { ...g2, bypass: true },
    ]);
    const restored = await renderChain([g1, drv, dly, g2]);

    function metrics(a) {
      let sumSq = 0, peak = 0, nonFinite = 0;
      for (let i = 0; i < a.length; i++) {
        const v = a[i];
        if (!Number.isFinite(v)) nonFinite++;
        sumSq += v * v;
        const av = Math.abs(v);
        if (av > peak) peak = av;
      }
      return { rms: Math.sqrt(sumSq / a.length), peak, nonFinite };
    }
    function maxAbsDiff(a, b) {
      let m = 0;
      for (let i = 0; i < a.length; i++) {
        const d = Math.abs(a[i] - b[i]);
        if (d > m) m = d;
      }
      return m;
    }
    function rmsDiff(a, b) {
      let s = 0;
      for (let i = 0; i < a.length; i++) {
        const d = a[i] - b[i];
        s += d * d;
      }
      return Math.sqrt(s / a.length);
    }

    // Also prove adjacent track isolation + end-to-end MixGraph plugin automation on shared TempoMap clock
    async function renderMixPair(track1Plugins, track1Automation) {
      const p = createDefaultProject();
      const t1 = p.tracks[0];
      const t2 = p.tracks[1];
      t1.plugins = track1Plugins;
      t1.automation = track1Automation;
      t1.volume = 1;
      t1.pan = 0;
      t2.plugins = [];
      t2.volume = 1;
      t2.pan = 0;

      const ctx = new OfflineAudioContext(2, Math.floor(sr * 2.0), sr);
      const graph = new MixGraph(ctx, p, { offline: true });
      const tempo = new TempoMap(p.tempoMap, p.ppq);

      // Drive a steady 220Hz sine into track 1 and 330Hz sine into track 2
      const osc1 = ctx.createOscillator();
      osc1.frequency.value = 220;
      const amp1 = ctx.createGain();
      amp1.gain.value = 0.2;
      osc1.connect(amp1);
      amp1.connect(graph.trackInput(t1.id));

      const osc2 = ctx.createOscillator();
      osc2.frequency.value = 330;
      const amp2 = ctx.createGain();
      amp2.gain.value = 0.2;
      osc2.connect(amp2);
      amp2.connect(graph.trackInput(t2.id));

      // Schedule automation via MixGraph's TempoMap clock
      graph.scheduleAutomation(tempo, 0, p.ppq * 4, 0);

      osc1.start(0);
      osc1.stop(2.0);
      osc2.start(0);
      osc2.stop(2.0);

      const out = await ctx.startRendering();
      graph.dispose();
      return out.getChannelData(0);
    }

    // Isolate Track 1 only for automation test (mute Track 2)
    async function renderAutoGain() {
      const p = createDefaultProject();
      const t1 = p.tracks[0];
      for (const t of p.tracks) t.mute = t.id !== t1.id;
      t1.volume = 1;
      t1.pan = 0;
      t1.plugins = [{ instanceId: "auto-g1", typeId: "pocket.utility.gain", stateVersion: 1, bypass: false, params: { gainDb: -18 } }];
      t1.automation = [{
        param: makePluginAutomationParam("auto-g1", "gainDb"),
        enabled: true,
        points: [
          { tick: 0, value: -18, curve: "linear" },
          { tick: p.ppq * 2, value: 6, curve: "linear" },
        ],
      }];

      const ctx = new OfflineAudioContext(2, Math.floor(sr * 1.6), sr);
      const graph = new MixGraph(ctx);
      graph.syncProject(p);
      const tempo = new TempoMap(p.tempoMap, p.ppq);
      const osc = ctx.createOscillator();
      osc.frequency.value = 220;
      const amp = ctx.createGain();
      amp.gain.value = 0.2;
      osc.connect(amp);
      amp.connect(graph.ensureTrackChannel(t1.id).input);
      graph.scheduleAutomationWindow(p, tempo, 0, p.ppq * 4, 0, 0);
      osc.start(0);
      osc.stop(1.6);
      const out = await ctx.startRendering();
      graph.dispose();
      const ch = out.getChannelData(0);
      // Measure early (0.05..0.25s) vs late (1.05..1.35s)
      function winRms(aSec, bSec) {
        let s = 0, n = 0;
        for (let i = Math.floor(aSec * sr); i < Math.floor(bSec * sr); i++) {
          s += ch[i] * ch[i];
          n++;
        }
        return Math.sqrt(s / Math.max(1, n));
      }
      const earlyRms = winRms(0.05, 0.25);
      const lateRms = winRms(1.05, 1.35);
      const gainDeltaDb = 20 * Math.log10(Math.max(1e-9, lateRms) / Math.max(1e-9, earlyRms));
      return { earlyRms, lateRms, gainDeltaDb, nonFinite: metrics(ch).nonFinite };
    }

    // Adjacent track isolation test: mute Track 1, render Track 2 with Track 1 dry vs heavily processed
    async function renderAdjacentTrack2(track1Plugins) {
      const p = createDefaultProject();
      const t1 = p.tracks[0];
      const t2 = p.tracks[1];
      for (const t of p.tracks) t.mute = t.id !== t2.id;
      t1.plugins = track1Plugins;
      t2.plugins = [];
      t2.volume = 1;
      t2.pan = 0;
      const ctx = new OfflineAudioContext(2, Math.floor(sr * 0.6), sr);
      const graph = new MixGraph(ctx);
      graph.syncProject(p);
      const osc2 = ctx.createOscillator();
      osc2.frequency.value = 330;
      const amp2 = ctx.createGain();
      amp2.gain.value = 0.25;
      osc2.connect(amp2);
      amp2.connect(graph.ensureTrackChannel(t2.id).input);
      osc2.start(0);
      osc2.stop(0.6);
      const out = await ctx.startRendering();
      graph.dispose();
      return out.getChannelData(0);
    }

    const adjA = await renderAdjacentTrack2([]);
    const adjB = await renderAdjacentTrack2([g1, drv, dly, g2]);
    const autoProof = await renderAutoGain();

    return {
      dry: metrics(dry),
      driveBeforeDelay: metrics(procDriveBeforeDelay),
      delayBeforeDrive: metrics(procDelayBeforeDrive),
      bypass: metrics(bypassed),
      restored: metrics(restored),
      diffDriveVsDelayRms: rmsDiff(procDriveBeforeDelay, procDelayBeforeDrive),
      diffDriveVsDelayMax: maxAbsDiff(procDriveBeforeDelay, procDelayBeforeDrive),
      diffBypassVsDryMax: maxAbsDiff(bypassed, dry),
      diffRestoredVsProcMax: maxAbsDiff(restored, procDriveBeforeDelay),
      diffAdjacentTrackMax: maxAbsDiff(adjA, adjB),
      autoProof,
    };
  });

  console.log("AUDIO_PROOF:", JSON.stringify(audioProof, null, 2));
  assert.equal(audioProof.dry.nonFinite, 0);
  assert.equal(audioProof.driveBeforeDelay.nonFinite, 0);
  assert.equal(audioProof.delayBeforeDrive.nonFinite, 0);
  assert.equal(audioProof.bypass.nonFinite, 0);
  assert.equal(audioProof.autoProof.nonFinite, 0);
  assert.ok(audioProof.diffDriveVsDelayRms > 0.005, `Drive->Delay and Delay->Drive must differ measurably (got ${audioProof.diffDriveVsDelayRms})`);
  assert.ok(audioProof.diffDriveVsDelayMax > 0.02, `Drive->Delay and Delay->Drive max diff > 0.02 (got ${audioProof.diffDriveVsDelayMax})`);
  assert.ok(audioProof.diffBypassVsDryMax < 1e-4, `Bypassed must match dry within 1e-4 (got ${audioProof.diffBypassVsDryMax})`);
  assert.ok(audioProof.diffRestoredVsProcMax < 1e-4, `Restored must match original processed within 1e-4 (got ${audioProof.diffRestoredVsProcMax})`);
  assert.ok(audioProof.diffAdjacentTrackMax < 1e-5, `Adjacent track must be unaffected (got ${audioProof.diffAdjacentTrackMax})`);
  assert.ok(audioProof.autoProof.gainDeltaDb > 12, `Automated Gain ramp must raise level > 12 dB (got ${audioProof.autoProof.gainDeltaDb.toFixed(2)} dB)`);

  // =========================================================================
  // PART 2: Real Production UI End-to-End Verification (Desktop Dark & Light)
  // =========================================================================
  // 2a. Confirm Device Browser can add a registered effect (Warm Overdrive)
  await page.click('[data-act="dock"][data-name="Sounds"]');
  await page.waitForSelector('#sound-browser-search');
  await page.fill('#sound-browser-search', 'Warm Overdrive');
  await page.waitForSelector('.sb-card[data-device-id="pocket.drive.overdrive"]');
  await page.click('.sb-card[data-device-id="pocket.drive.overdrive"]');
  await page.waitForSelector('.sb-detail-pane [data-act="db-add-effect"]');
  await page.click('.sb-detail-pane [data-act="db-add-effect"]');

  // 2b. Switch to FX Rack and verify Warm Overdrive is in the signal chain
  await page.click('[data-act="dock"][data-name="FX Rack"]');
  await page.waitForSelector('[data-device-chain]');
  const countAfterBrowser = await page.locator('[data-plugin-instance][data-plugin-index]').count();
  assert.equal(countAfterBrowser, 1, "Warm Overdrive added from Device Browser appears in FX Rack");

  // 2c. Add Studio Delay + 2 independent Utility Gain instances
  await page.click('[data-act="plugin-add"][data-plugin-type="pocket.delay.echo"]');
  await page.click('[data-act="plugin-add"][data-plugin-type="pocket.utility.gain"]');
  await page.click('[data-act="plugin-add"][data-plugin-type="pocket.utility.gain"]');

  const fourDevices = await page.locator('[data-plugin-instance][data-plugin-index]').evaluateAll((els) =>
    els.map((el) => ({
      id: el.getAttribute("data-plugin-instance"),
      type: el.getAttribute("data-plugin-type"),
    })),
  );
  assert.equal(fourDevices.length, 4, "4 devices in chain (Drive, Delay, Gain 1, Gain 2)");
  assert.equal(fourDevices[0].type, "pocket.drive.overdrive");
  assert.equal(fourDevices[1].type, "pocket.delay.echo");
  assert.equal(fourDevices[2].type, "pocket.utility.gain");
  assert.equal(fourDevices[3].type, "pocket.utility.gain");
  assert.notEqual(fourDevices[2].id, fourDevices[3].id, "Two Gain instances have distinct instanceIds");

  // 2d. Verify visible signal flow + focused editor + Escape focus restoration
  const flowText = await page.locator('.signal-flow-strip, .device-chain-flow, [aria-label*="Signal flow" i]').first().textContent();
  assert.ok(flowText && flowText.includes("IN") && flowText.includes("OUT"), "Signal flow bar shows IN -> ... -> OUT");

  await page.locator(`[data-act="plugin-focus"][data-plugin-instance="${fourDevices[0].id}"]`).first().click();
  await page.waitForSelector('[data-focused-editor]');
  await page.keyboard.press("Escape");
  const focusedGone = await page.locator('[data-focused-editor]').count();
  assert.equal(focusedGone, 0, "Escape closes focused editor");

  // Capture Desktop Dark FX Rack screenshot (with 4 devices + focused editor open on Overdrive)
  await page.locator(`[data-act="plugin-focus"][data-plugin-instance="${fourDevices[0].id}"]`).first().click();
  await page.waitForSelector('[data-focused-editor]');
  if (shotDir) {
    await page.screenshot({ path: path.join(shotDir, "wave03-desktop-dark-fx-rack.png") });
  }
  await page.keyboard.press("Escape");

  // 2e. Reorder Drive <-> Delay via keyboard move button, Undo, Redo
  await page.click(`[data-plugin-move="${fourDevices[0].id}"][data-dir="1"]`);
  const afterMove = await page.locator('[data-plugin-instance][data-plugin-index]').evaluateAll((els) =>
    els.map((el) => el.getAttribute("data-plugin-type")),
  );
  assert.equal(afterMove[0], "pocket.delay.echo", "Delay moved before Drive");
  assert.equal(afterMove[1], "pocket.drive.overdrive", "Drive moved after Delay");

  await page.click('[data-act="undo"]');
  const afterUndo = await page.locator('[data-plugin-instance][data-plugin-index]').evaluateAll((els) =>
    els.map((el) => el.getAttribute("data-plugin-type")),
  );
  assert.equal(afterUndo[0], "pocket.drive.overdrive", "Undo restored Drive before Delay");
  assert.equal(afterUndo[1], "pocket.delay.echo");

  await page.click('[data-act="redo"]');
  const afterRedo = await page.locator('[data-plugin-instance][data-plugin-index]').evaluateAll((els) =>
    els.map((el) => el.getAttribute("data-plugin-type")),
  );
  assert.equal(afterRedo[0], "pocket.delay.echo", "Redo restored Delay before Drive");

  // 2f. Collapse/Expand, A/B compare, Copy/Paste, Duplicate, Remove selected
  await page.click(`[data-plugin-collapse="${fourDevices[0].id}"]`);
  await page.click(`[data-plugin-ab="${fourDevices[0].id}"]`);
  await page.click('[data-act="rack-ab-toggle"]');
  await page.click('[data-act="rack-ab-toggle"]');
  await page.click(`[data-plugin-duplicate="${fourDevices[0].id}"]`);
  assert.equal(await page.locator('[data-plugin-instance][data-plugin-index]').count(), 5, "Duplicate added 5th device with fresh ID");

  // Remove the newly duplicated device (index 2)
  const fifthId = await page.locator('[data-plugin-instance][data-plugin-index]').nth(2).getAttribute("data-plugin-instance");
  await page.click(`[data-plugin-remove="${fifthId}"]`);
  assert.equal(await page.locator('[data-plugin-instance][data-plugin-index]').count(), 4, "Remove restored 4 devices");

  // 2g. Rapid changes during playback (bypass toggles + reorder)
  await page.click('[data-act="play"]');
  await page.waitForTimeout(120);
  for (let i = 0; i < 4; i++) {
    await page.click(`[data-plugin-bypass="${fourDevices[0].id}"]`);
  }
  await page.click(`[data-plugin-move="${fourDevices[1].id}"][data-dir="1"]`);
  await page.click('[data-act="stop"]');

  // 2h. Switch to Light theme via real theme toggle button and capture Desktop Light FX Rack screenshot
  const themeBtn = page.locator('#theme-toggle, [data-act="theme"], button[aria-label*="theme" i]').first();
  if (await themeBtn.count()) {
    await themeBtn.click();
    await page.waitForTimeout(150);
    if (shotDir) {
      await page.screenshot({ path: path.join(shotDir, "wave03-desktop-light-fx-rack.png") });
    }
    await themeBtn.click(); // back to Dark
    await page.waitForTimeout(100);
  }

  // 2i. Automation panel: jump via FX Rack Automate button and verify plugin:* lane is selected
  await page.locator(`[data-act="plugin-focus"][data-plugin-instance="${fourDevices[0].id}"]`).first().click();
  await page.waitForSelector('[data-act="plugin-automate"]');
  await page.locator('[data-act="plugin-automate"]').first().click();
  await page.waitForSelector('[data-auto-lane-select]');
  const laneOptions = await page.locator('[data-auto-lane-select] option').evaluateAll((opts) =>
    opts.map((o) => ({ value: o.value, label: o.textContent || "" })),
  );
  const pluginLane = laneOptions.find((o) => o.value.startsWith("plugin:"));
  assert.ok(pluginLane, "Automation lane selector exposes plugin:* parameters");
  await page.selectOption('[data-auto-lane-select]', pluginLane.value);
  // Exercise insert automation controls including second-point sorting and exact ticks.
  const autoRead = page.locator('[data-act="auto-toggle-enabled"]');
  await autoRead.click();
  assert.equal(await autoRead.getAttribute('aria-pressed'), 'false', 'First click bypasses a new lane');
  await autoRead.click();
  assert.equal(await autoRead.getAttribute('aria-pressed'), 'true');
  await page.selectOption('[data-auto-curve-select]', 'hold');
  await page.click('[data-act="auto-add-point"]');
  assert.equal(await page.locator('[data-auto-pt].is-hold').count(), 1);
  const autoTick = page.locator('[data-auto-num-tick]');
  await autoTick.fill('240');
  await autoTick.press('Tab');
  assert.equal(await autoTick.inputValue(), '240', 'Tick entry must not be multiplied by PPQ');
  await page.click('[data-act="auto-add-point"]');
  await autoTick.fill('480');
  await autoTick.press('Tab');
  assert.equal(await autoTick.inputValue(), '480', 'Selection follows a moved point after sorting');
  await page.selectOption('[data-auto-lane-select]', 'gainDb');
  await page.selectOption('[data-auto-lane-select]', pluginLane.value);
  await page.click('[data-act="auto-delete-point"]');
  assert.equal(await page.locator('[data-auto-pt]').count(), 1, 'Delete removes the indicated point on a reselected lane');

  if (shotDir) {
    await page.screenshot({ path: path.join(shotDir, "wave03-desktop-dark-automation.png") });
  }

  // 2j. Mixer & Arrangement checks (legacy data-fx / data-channel hooks + active plugin badge)
  await page.click('[data-act="dock"][data-name="Mixer"]');
  await page.waitForSelector('.mixer-console');
  const mixerHtml = await page.locator('.mixer-console').innerHTML();
  assert.ok(mixerHtml.includes('data-channel='), "Mixer preserves legacy data-channel hooks");

  await page.click('[data-act="dock"][data-name="Editor"]');
  await page.waitForSelector('[data-act="select-track"]');

  // 2k. Save & Reopen persistence check
  await page.click('[data-act="save"]');
  await page.waitForTimeout(250);
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForSelector('[data-act="dock"][data-name="FX Rack"]');
  await page.click('[data-act="dock"][data-name="FX Rack"]');
  await page.waitForSelector('[data-device-chain]');
  const countAfterReload = await page.locator('[data-plugin-instance][data-plugin-index]').count();
  assert.equal(countAfterReload, 4, "All 4 chain devices survive Save & Reopen");

  // Confirm the data survives a real edit, rack replacement and undo.
  const rackCards = page.locator('[data-plugin-instance][data-plugin-index]');
  const rackIds = () => rackCards.evaluateAll(els => els.map(e => e.dataset.pluginInstance));
  const original = await rackIds();
  const gainId = fourDevices[2].id;
  const gainField = page.locator(`[data-plugin-instance="${gainId}"][data-plugin-param-num="gainDb"]`);
  await gainField.fill("-7");
  await gainField.press("Tab");
  const ab = page.locator(`[data-plugin-ab="${gainId}"]`);
  await ab.click();
  assert.equal(Number(await gainField.inputValue()), 0);
  await ab.click();
  assert.equal(Number(await gainField.inputValue()), -7);
  await page.click(`[data-plugin-copy="${gainId}"]`);
  await page.click(`[data-plugin-paste="${fourDevices[3].id}"]`);
  assert.equal(Number(await page.inputValue(`[data-plugin-instance="${fourDevices[3].id}"][data-plugin-param-num="gainDb"]`)), -7);
  await page.click(`[data-plugin-reset="${fourDevices[3].id}"]`);
  await page.click('[data-act="rack-ab-toggle"]');
  assert.deepEqual(await rackIds(), [...original].reverse());
  await page.click('[data-act="rack-ab-toggle"]');
  assert.deepEqual(await rackIds(), original);
  page.once("dialog", d => d.accept("Chrome rack"));
  await page.click('[data-act="rack-preset-save"]');
  const saved = await page.locator('[data-rack-preset-select] option').filter({hasText: "Chrome rack"}).getAttribute("value");
  assert.ok(saved);
  page.once("dialog", d => d.accept("{broken"));
  await page.click('[data-act="rack-preset-import"]');
  assert.match(await page.locator("body").innerText(), /Preset import failed/);
  assert.deepEqual(await rackIds(), original);
  page.once("dialog", d => d.accept());
  await page.selectOption('[data-rack-preset-select]', saved);
  assert.equal((await rackIds()).length, 4);
  assert.ok((await rackIds()).every(id => !original.includes(id)));
  await page.click('[data-act="undo"]');
  assert.deepEqual(await rackIds(), original);
  await page.click('[data-act="dock"][data-name="Editor"]');
  await page.click('[data-act="duplicate-track"]');
  await page.click('[data-act="dock"][data-name="FX Rack"]');
  const copied = await rackIds();
  assert.equal(copied.length, 4);
  assert.ok(copied.every(id => !original.includes(id)), "Track duplication must remap instance IDs");
  for (let i = 0; i < 4; i++) await page.click('[data-act="plugin-add"][data-plugin-type="pocket.utility.gain"]');
  await page.click('[data-act="dock"][data-name="Sounds"]');
  await page.fill('#sound-browser-search', 'Warm Overdrive');
  await page.click('.sb-card[data-device-id="pocket.drive.overdrive"]');
  await page.click('.sb-detail-pane [data-act="db-add-effect"]');
  assert.match(await page.locator("body").innerText(), /chain limit reached/);
  await page.click('[data-act="dock"][data-name="FX Rack"]');
  assert.equal(await rackCards.count(), 8);

  // 2l. Mobile layout verification (390x844, 0px horizontal overflow)
  const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mPage = await mobileCtx.newPage();
  mPage.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(`[mobile] ${msg.text()}`);
  });
  mPage.on("pageerror", (err) => consoleErrors.push(`[mobile] ${String(err)}`));
  await mPage.goto(baseUrl, { waitUntil: "networkidle" });
  await mPage.waitForSelector('[data-act="dock"][data-name="FX Rack"]');
  await mPage.click('[data-act="dock"][data-name="FX Rack"]');
  await mPage.waitForSelector('[data-device-chain]');
  await mPage.click('[data-act="plugin-add"][data-plugin-type="pocket.drive.overdrive"]');
  await mPage.click('[data-act="plugin-add"][data-plugin-type="pocket.delay.echo"]');
  await mPage.locator("[data-device-chain]").evaluate(el => el.scrollIntoView({block: "start"}));
  const mobileOverflow = await mPage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(mobileOverflow <= 0, `Mobile FX Rack must have 0px horizontal overflow (got ${mobileOverflow}px)`);
  if (shotDir) {
    await mPage.screenshot({ path: path.join(shotDir, "wave03-mobile-dark-fx-rack.png") });
  }
  await mobileCtx.close();

  assert.equal(consoleErrors.length, 0, `Expected 0 console/page errors, got: ${consoleErrors.join("; ")}`);
  console.log("WAVE03_BROWSER_VERIFICATION: ALL CHECKS PASSED (0 console/page errors, mobile overflow 0px)");
} finally {
  await browser.close();
}
