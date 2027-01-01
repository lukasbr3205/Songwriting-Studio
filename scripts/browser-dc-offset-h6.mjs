// H6 — Offline Chrome regression for post-shaper DC blocking (110/220/440 Hz mean & bypass).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium } from "playwright-core";

// Fulfil every module from the local build without opening a listening socket.
const url = "http://127.0.0.1/";
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" }),
  headless: true,
  args: ["--disable-background-networking", "--host-resolver-rules=MAP * ~NOTFOUND"],
});
const pageErrors = [];
try {
  const page = await browser.newPage({ offline: true });
  await page.route("**/*", (route) => {
    const address = route.request().url();
    if (address === url) return route.fulfill({ contentType: "text/html", body: "<body></body>" });
    if (!address.startsWith(url)) return route.abort();
    const path = new URL(address).pathname;
    if (!/^\/assets\/[a-zA-Z0-9_\/-]+\.js$/.test(path)) return route.abort();
    return route.fulfill({ contentType: "text/javascript", body: readFileSync("dist" + path) });
  });
  page.on("pageerror", (e) => pageErrors.push(String(e)));

  await page.goto(url, { waitUntil: "domcontentloaded" });

  const results = await page.evaluate(async () => {
    await import("/assets/storage/project.js");
    const { createDcBlocker } = await import("/assets/audio/dcBlocker.js");
    const { buildPluginChain } = await import("/assets/audio/plugins.js");
    const { applyExtendedStudioChain } = await import("/assets/audio/ampRack.js");
    const { DRIVE_DEVICE_DEFINITION } = await import("/assets/audio/plugin/driveDevice.js");
    const { MIX_SATURATOR_DEFINITION } = await import("/assets/audio/plugin/mixDevices.js");
    const { FUZZ_PEDAL_DEFINITION, OCTAVE_PEDAL_DEFINITION } = await import("/assets/audio/plugin/pedalDevices.js");

    const SR = 48000;
    const DURATION_SEC = 0.75;
    const SETTLE_START = Math.round(0.25 * SR);
    const TOTAL_SAMPLES = Math.round(DURATION_SEC * SR);
    const FREQS = [110, 220, 440];
    const AMP = 0.5;
    const emptyImpulse = (c) => c.createBuffer(2, 16, c.sampleRate);

    const makeSine = (freq) => {
      const data = new Float32Array(TOTAL_SAMPLES);
      for (let i = 0; i < TOTAL_SAMPLES; i++) {
        data[i] = AMP * Math.sin((2 * Math.PI * freq * i) / SR);
      }
      return data;
    };

    const render = async (freq, wireFn) => {
      const offline = new OfflineAudioContext(1, TOTAL_SAMPLES, SR);
      const buf = offline.createBuffer(1, TOTAL_SAMPLES, SR);
      const inputData = makeSine(freq);
      buf.copyToChannel(inputData, 0);
      const src = offline.createBufferSource();
      src.buffer = buf;
      const input = offline.createGain();
      const output = offline.createGain();
      src.connect(input);
      let blockers = 0;
      const createIir = offline.createIIRFilter.bind(offline);
      offline.createIIRFilter = (...coefficients) => {
        blockers++;
        return createIir(...coefficients);
      };
      const handle = wireFn(offline, input, output);
      output.connect(offline.destination);
      src.start(0);
      const rendered = await offline.startRendering();
      const out = rendered.getChannelData(0);
      let sum = 0;
      let peak = 0;
      let maxDiff = 0;
      let sumSq = 0;
      let sine = 0, cosine = 0;
      const count = TOTAL_SAMPLES - SETTLE_START;
      for (let i = SETTLE_START; i < TOTAL_SAMPLES; i++) {
        const y = out[i];
        if (!Number.isFinite(y)) throw Error("Non-finite audio");
        sum += y;
        sumSq += y * y;
        const angle = 2 * Math.PI * freq * i / SR;
        sine += y * Math.sin(angle);
        cosine += y * Math.cos(angle);
        const a = Math.abs(y);
        if (a > peak) peak = a;
        const d = Math.abs(y - inputData[i]);
        if (d > maxDiff) maxDiff = d;
      }
      handle?.disconnect?.();
      handle?.dispose?.();
      return {
        phase: Math.atan2(cosine, sine) * 180 / Math.PI,
        fundamental: Math.hypot(sine, cosine) * 2 / count,
        blockers,
        mean: sum / count,
        rms: Math.sqrt(sumSq / count),
        peak,
        maxDiff,
        nodeCount: handle?.nodeCount ?? null,
      };
    };

    const makeDeviceWire = (def, params, bypass = false) => (offline, input, output) => {
      const proc = def.createProcessor(
        { calibratedDSP: true, context: offline, bpm: 120, isOffline: true, sampleRate: offline.sampleRate },
        { instanceId: "h6-test", typeId: def.typeId, stateVersion: 1, bypass, params },
      );
      input.connect(proc.input);
      proc.output.connect(output);
      return proc;
    };

    const meanCases = [
      {
        name: "legacy-inline-drive",
        wire: (c, i, o) => buildPluginChain(c, i, o, { calibratedDSP: true, drive: 85 }, emptyImpulse),
      },
      {
        name: "plugin-drive-overdrive",
        wire: makeDeviceWire(DRIVE_DEVICE_DEFINITION, { inputDb: 0, drive: 85, toneHz: 4500, mix: 100, outputDb: 0 }),
      },
      {
        name: "mix-saturator",
        wire: makeDeviceWire(MIX_SATURATOR_DEFINITION, { drive: 85, tone: 0, mix: 100 }),
      },
      {
        name: "pedal-fuzz",
        wire: makeDeviceWire(FUZZ_PEDAL_DEFINITION, { fuzz: 85, toneHz: 2600, gateBias: 10, outputDb: 0 }),
      },
      {
        name: "pedal-octave-sub",
        wire: makeDeviceWire(OCTAVE_PEDAL_DEFINITION, { dryLevel: 0, octUp: 0, subOctave: 100, toneHz: 2200, outputDb: 0 }),
      },
      {
        name: "amp-tweed-crunch-master90",
        wire: (c, i, o) => applyExtendedStudioChain(c, i, o, { calibratedDSP: true, amp: "tweed-crunch", ampGain: 85, ampMaster: 90 }),
      },
      {
        name: "amp-bass-svt",
        wire: (c, i, o) => applyExtendedStudioChain(c, i, o, { calibratedDSP: true, amp: "bass-svt", ampGain: 85, ampMaster: 75 }),
      },
      {
        name: "amp-brit-stack-symmetric",
        blockers: 0,
        wire: (c, i, o) => applyExtendedStudioChain(c, i, o, { calibratedDSP: true, amp: "brit-stack", ampGain: 85, ampMaster: 75 }),
      },
    ];

    const bass = [];
    for (const freq of [40, 80]) {
      const result = await render(freq, (ctx, input, output) => {
        const filter = createDcBlocker(ctx);
        input.connect(filter);
        filter.connect(output);
        return filter;
      });
      bass.push({ freq, db: 20 * Math.log10(result.rms * Math.SQRT2 / AMP) });
    }
    // Compare only the change from inserting the blocker, retaining the pedal voicing.
    const pedals = [];
    for (const { name, wire } of meanCases.filter(c => c.name.startsWith("pedal-"))) {
      const wet = await render(40, wire);
      const reference = await render(40, (ctx, input, output) => {
        ctx.createIIRFilter = () => ctx.createGain();
        return wire(ctx, input, output);
      });
      pedals.push({
        name, phaseDegrees: wet.phase - reference.phase,
        db: 20 * Math.log10(wet.fundamental / reference.fundamental),
      });
    }
    const dcReport = [];
    for (const testCase of meanCases) {
      for (const freq of FREQS) {
        const res = await render(freq, testCase.wire);
        dcReport.push({ name: testCase.name, expectedBlockers: testCase.blockers ?? 1, freq, ...res });
      }
    }

    const bypassChecks = [
      {
        name: "legacy-drive-bypass",
        wire: (c, i, o) => buildPluginChain(c, i, o, { calibratedDSP: true, drive: 85, bypassAmp: true }, emptyImpulse),
        tol: 1e-5,
        expectNodeCount: 0,
      },
      {
        name: "legacy-drive-clean-zero",
        wire: (c, i, o) => buildPluginChain(c, i, o, { calibratedDSP: true, drive: 0 }, emptyImpulse),
        tol: 1e-5,
        expectNodeCount: 0,
      },
      {
        name: "plugin-drive-bypass",
        wire: makeDeviceWire(DRIVE_DEVICE_DEFINITION, { drive: 85, mix: 100 }, true),
        tol: 1e-5,
      },
      {
        name: "plugin-drive-dry-mix0",
        wire: makeDeviceWire(DRIVE_DEVICE_DEFINITION, { drive: 85, mix: 0 }, false),
        tol: 1e-5,
      },
      {
        name: "mix-saturator-bypass",
        wire: makeDeviceWire(MIX_SATURATOR_DEFINITION, { drive: 85, mix: 100 }, true),
        tol: 1e-5,
      },
      {
        name: "mix-saturator-clean-drive0",
        wire: makeDeviceWire(MIX_SATURATOR_DEFINITION, { drive: 0, tone: 0, mix: 100 }, false),
        tol: 1e-3,
      },
      {
        name: "pedal-fuzz-bypass",
        wire: makeDeviceWire(FUZZ_PEDAL_DEFINITION, { fuzz: 85, outputDb: 0 }, true),
        tol: 1e-5,
      },
      {
        name: "pedal-octave-dry-only",
        wire: makeDeviceWire(OCTAVE_PEDAL_DEFINITION, { dryLevel: 100, octUp: 0, subOctave: 0, outputDb: 0 }),
        tol: 1e-5,
      },
      {
        name: "pedal-octave-bypass",
        wire: makeDeviceWire(OCTAVE_PEDAL_DEFINITION, { dryLevel: 0, octUp: 0, subOctave: 100, outputDb: 0 }, true),
        tol: 1e-5,
      },
      {
        name: "amp-tweed-bypass",
        wire: (c, i, o) => applyExtendedStudioChain(c, i, o, { calibratedDSP: true, amp: "tweed-crunch", ampGain: 85, bypassAmp: true }),
        tol: 1e-5,
        expectNodeCount: 0,
      },
    ];

    const bypassReport = [];
    for (const check of bypassChecks) {
      const res = await render(110, check.wire);
      bypassReport.push({ name: check.name, tol: check.tol, expectNodeCount: check.expectNodeCount ?? null, ...res });
    }

    // Verify plugin-drive clean path (drive=0, mix=100) matches bare 4.5 kHz lowpass (no DC blocker phase shift).
    const driveClean = await (async () => {
      const renderRaw = async (wireFn) => {
        const offline = new OfflineAudioContext(1, TOTAL_SAMPLES, SR);
        const buf = offline.createBuffer(1, TOTAL_SAMPLES, SR);
        buf.copyToChannel(makeSine(110), 0);
        const src = offline.createBufferSource();
        src.buffer = buf;
        const input = offline.createGain();
        const output = offline.createGain();
        src.connect(input);
        const handle = wireFn(offline, input, output);
        output.connect(offline.destination);
        src.start(0);
        const rendered = await offline.startRendering();
        handle?.dispose?.();
        return rendered.getChannelData(0);
      };
      const got = await renderRaw(
        makeDeviceWire(DRIVE_DEVICE_DEFINITION, { inputDb: 0, drive: 0, toneHz: 4500, mix: 100, outputDb: 0 }),
      );
      const ref = await renderRaw((c, i, o) => {
        const lpf = c.createBiquadFilter();
        lpf.type = "lowpass";
        lpf.frequency.value = 4500;
        lpf.Q.value = 20 * Math.log10(Math.SQRT1_2);
        i.connect(lpf);
        lpf.connect(o);
        return { dispose() { lpf.disconnect(); } };
      });
      let maxDiff = 0;
      for (let i = SETTLE_START; i < TOTAL_SAMPLES; i++) {
        const d = Math.abs(got[i] - ref[i]);
        if (d > maxDiff) maxDiff = d;
      }
      return { maxDiff };
    })();

    return { dcReport, bypassReport, driveClean, bass, pedals };
  });

  for (const { name, phaseDegrees, db } of results.pedals) {
    assert.ok(Math.abs(phaseDegrees) < 15 && db > -0.28 && db <= 0, `${name} changed 40 Hz by ${phaseDegrees} degrees, ${db} dB`);
  }
  for (const { freq, db } of results.bass) {
    assert.ok(db >= (freq === 40 ? -0.28 : -0.08) && db <= 0, `Unexpected bass response at ${freq} Hz: ${db} dB`);
  }
  for (const row of results.dcReport) {
    assert.equal(row.blockers, row.expectedBlockers, row.name);
    assert.ok(Number.isFinite(row.mean) && Number.isFinite(row.rms), `${row.name} @ ${row.freq} Hz produced non-finite output`);
    assert.ok(row.rms > 0.005, `${row.name} @ ${row.freq} Hz produced unexpectedly silent output (rms=${row.rms})`);
    assert.ok(
      Math.abs(row.mean) < 0.002,
      `${row.name} @ ${row.freq} Hz DC mean=${row.mean.toFixed(6)} exceeds 0.002`,
    );
  }

  for (const row of results.bypassReport) {
    assert.ok(
      row.maxDiff <= row.tol,
      `${row.name} maxDiff=${row.maxDiff.toExponential(3)} exceeds tol=${row.tol}`,
    );
    if (row.expectNodeCount !== null) {
      assert.equal(row.nodeCount, row.expectNodeCount, `${row.name} nodeCount mismatch`);
    }
  }

  assert.ok(
    results.driveClean.maxDiff < 1e-3,
    `plugin-drive clean path (drive=0) diverged from bare LPF: maxDiff=${results.driveClean.maxDiff.toExponential(3)}`,
  );

  assert.equal(pageErrors.length, 0, `Unexpected pageErrors: ${pageErrors.join(" | ")}`);
  console.log(JSON.stringify({
    ok: true,
    bass: results.bass,
    pedals: results.pedals,
    dcCases: results.dcReport.map(({ name, freq, mean, rms }) => ({
      name,
      freq,
      absMean: Number(Math.abs(mean).toFixed(6)),
      rms: Number(rms.toFixed(4)),
    })),
    bypassChecks: results.bypassReport.map(({ name, maxDiff, nodeCount }) => ({
      name,
      maxDiff: Number(maxDiff.toExponential(2)),
      nodeCount,
    })),
    driveCleanDiff: Number(results.driveClean.maxDiff.toExponential(2)),
  }));
} finally {
  await browser.close();
}
