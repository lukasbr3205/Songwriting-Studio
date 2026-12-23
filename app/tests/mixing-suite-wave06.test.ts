import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  defaultPluginRegistry,
  EQ8_DEVICE_TYPE_ID,
  GEQ_DEVICE_TYPE_ID,
  MIX_COMP_TYPE_ID,
  MIX_MULTIBAND_TYPE_ID,
  MIX_DEESSER_TYPE_ID,
  MIX_TRANSIENT_TYPE_ID,
  MIX_LIMITER_TYPE_ID,
  MIX_SATURATOR_TYPE_ID,
  MIX_STEREO_TYPE_ID,
  biquadMagDb,
  computeBandsResponseCurve,
  extractEq8Bands,
  logSpacedFrequencies,
  computeSaturatorAutoGain,
} from "../src/audio/plugin/index.ts";
import {
  ClipMemory,
  computePhaseCorrelation,
  computeStereoMeterFrame,
  measureIntegratedLufsStereo,
} from "../src/audio/metering.ts";
import {
  HiddenSafeAnalyzerController,
  pointerToEq8FreqGain,
  renderEq8InteractiveCurve,
  renderTrustworthyMeterStrip,
} from "../src/studio/mixingSuiteUi.ts";
import { GUIDE_SECTIONS } from "../src/studio/guide.ts";

describe("Wave 06: Mixing Suite & Mastering Registry", () => {
  const WAVE06_IDS = [
    EQ8_DEVICE_TYPE_ID,
    GEQ_DEVICE_TYPE_ID,
    MIX_COMP_TYPE_ID,
    MIX_MULTIBAND_TYPE_ID,
    MIX_DEESSER_TYPE_ID,
    MIX_TRANSIENT_TYPE_ID,
    MIX_LIMITER_TYPE_ID,
    MIX_SATURATOR_TYPE_ID,
    MIX_STEREO_TYPE_ID,
  ];

  it("registers all 9 Wave 06 devices as zero-latency, live-input-safe, offline-capable effects", () => {
    for (const id of WAVE06_IDS) {
      const def = defaultPluginRegistry.get(id);
      assert.ok(def, `Missing Wave 06 device ${id}`);
      assert.equal(def.capabilities.liveInputSafe, true, `${id} must be liveInputSafe`);
      assert.equal(def.capabilities.offlineCapable, true, `${id} must be offlineCapable`);
      assert.equal(def.metadataOnly, undefined, `${id} must be executable`);
      const inst = defaultPluginRegistry.createInstance(id);
      assert.equal(inst.typeId, id);
    }
  });

  it("includes all 4 Wave 06 Studio Guide sections with listening exercises", () => {
    const ids = new Set(GUIDE_SECTIONS.map((s) => s.id));
    for (const req of ["eq-analyzer", "dynamics-suite", "saturation-stereo-width", "meters-lufs"]) {
      assert.ok(ids.has(req), `Missing guide section ${req}`);
      const sec = GUIDE_SECTIONS.find((s) => s.id === req)!;
      assert.ok(
        sec.controls.some((c) => /exercise/i.test(c.name)),
        `Guide section ${req} should include a hands-on listening exercise`,
      );
    }
  });
});

describe("Wave 06: Parametric EQ-8 Exact RBJ Math & Curve", () => {
  it("evaluates flat EQ to 0.00 dB and peaking boost/cut accurately at 44.1 kHz and 48 kHz", () => {
    const inst = defaultPluginRegistry.createInstance(EQ8_DEVICE_TYPE_ID);
    const freqs = logSpacedFrequencies(64, 20, 20000);

    for (const sr of [44100, 48000]) {
      const flat = computeBandsResponseCurve(extractEq8Bands(inst.params), freqs, sr, 0);
      for (const db of flat.totalDb) {
        assert.ok(Math.abs(db) < 1e-6, `Flat EQ at ${sr} Hz should be 0 dB, got ${db}`);
      }

      const boostAt1k = biquadMagDb("peaking", 1000, 1.0, 6.0, 1000, sr);
      assert.ok(Math.abs(boostAt1k - 6.0) < 0.05, `Expected +6 dB at 1 kHz (${sr} Hz), got ${boostAt1k}`);

      const cutAt500 = biquadMagDb("peaking", 500, 2.0, -4.5, 500, sr);
      assert.ok(Math.abs(cutAt500 - -4.5) < 0.05, `Expected -4.5 dB at 500 Hz (${sr} Hz), got ${cutAt500}`);

      const hpfAtten = biquadMagDb("highpass", 200, 0.7071, 0, 50, sr);
      assert.ok(hpfAtten < -20, `HPF at 200 Hz should strongly attenuate 50 Hz, got ${hpfAtten}`);
    }
  });

  it("maps pointer coordinates to bounded EQ-8 frequency and gain", () => {
    const center = pointerToEq8FreqGain(280, 95, 504, 158, 28, 16);
    assert.ok(center.freq >= 500 && center.freq <= 800, `Unexpected center log freq: ${center.freq}`);
    assert.ok(Math.abs(center.gain) <= 0.2, `Unexpected center gain: ${center.gain}`);
  });
});

describe("Wave 06: Trustworthy Metering, Phase Correlation, Clip Memory & BS.1770-4 LUFS", () => {
  it("computes stereo phase correlation accurately (+1 mono, -1 inverted, 0 silence)", () => {
    const n = 2048;
    const a = new Float32Array(n);
    const inv = new Float32Array(n);
    const zero = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const s = Math.sin((2 * Math.PI * 440 * i) / 48000) * 0.5;
      a[i] = s;
      inv[i] = -s;
    }
    assert.ok(Math.abs(computePhaseCorrelation(a, a) - 1) < 1e-4);
    assert.ok(Math.abs(computePhaseCorrelation(a, inv) - -1) < 1e-4);
    assert.equal(computePhaseCorrelation(zero, zero), 0);
  });

  it("latches clipping in ClipMemory and clears only on explicit reset", () => {
    const mem = new ClipMemory();
    const hot = new Float32Array([0.1, 1.0, 0.2, -0.1]);
    const quiet = new Float32Array([0.05, -0.05, 0.02, -0.02]);

    const hotFrame = computeStereoMeterFrame(hot, quiet);
    assert.equal(hotFrame.clippedL, true);
    assert.equal(hotFrame.clippedR, false);

    mem.record("trk-1", hotFrame);
    assert.equal(mem.get("trk-1").clippedL, true);

    const quietFrame = computeStereoMeterFrame(quiet, quiet);
    mem.record("trk-1", quietFrame);
    assert.equal(mem.get("trk-1").clippedL, true, "Clip latch must persist after signal drops");

    mem.reset("trk-1");
    assert.equal(mem.get("trk-1").clippedL, false, "Explicit reset must clear clip latch");
  });

  it("measures ITU-R BS.1770-4 Integrated LUFS within ±0.05 LUFS at both 48 kHz and 44.1 kHz", () => {
    // Stereo 1 kHz sine at -20 dBFS peak (A = 0.1) on both L and R yields -20.00 LUFS
    for (const sr of [48000, 44100]) {
      const len = sr * 2;
      const L = new Float32Array(len);
      const R = new Float32Array(len);
      for (let i = 0; i < len; i++) {
        const s = 0.1 * Math.sin((2 * Math.PI * 1000 * i) / sr);
        L[i] = s;
        R[i] = s;
      }
      const res = measureIntegratedLufsStereo(L, R, sr);
      assert.ok(res.blockCount >= 15, `Expected >=15 400ms blocks at ${sr} Hz`);
      assert.ok(
        Math.abs(res.integratedLufs - -20.0) <= 0.05,
        `BS.1770-4 LUFS at ${sr} Hz expected -20.0 ± 0.05, got ${res.integratedLufs}`,
      );
    }

    // Silence must be gated by -70 LKFS absolute threshold
    const silence = new Float32Array(48000);
    const silentRes = measureIntegratedLufsStereo(silence, silence, 48000);
    assert.equal(silentRes.gatedBlockCount, 0);
    assert.ok(silentRes.integratedLufs <= -119.5);
  });

  it("computes monotonically decreasing RMS auto-gain compensation as saturator drive rises", () => {
    const g0 = computeSaturatorAutoGain(0);
    const g50 = computeSaturatorAutoGain(0.4);
    const g100 = computeSaturatorAutoGain(1.0);
    assert.ok(g0 >= g50 && g50 >= g100 && g100 > 0, `Unexpected auto-gain curve: ${g0}, ${g50}, ${g100}`);
  });
});

describe("Wave 06: Visibility-Gated Analyzer & XSS-Safe UI", () => {
  it("stops drawing completely when hidden or turned off", () => {
    let hidden = false;
    let nextId = 1;
    const queued = new Map<number, () => void>();
    const ctrl = new HiddenSafeAnalyzerController({
      onFrame: () => {},
      isHiddenCheck: () => hidden,
      scheduleFrame: (cb) => {
        const id = nextId++;
        queued.set(id, cb);
        return id;
      },
      cancelFrame: (id) => {
        queued.delete(id);
      },
    });

    ctrl.setMode("post");
    assert.equal(ctrl.isDrawing(), true);
    const firstCb = [...queued.values()][0];
    queued.clear();
    firstCb?.();
    assert.equal(ctrl.getDrawCount(), 1);

    hidden = true;
    ctrl.syncState();
    assert.equal(ctrl.isDrawing(), false);
    assert.equal(queued.size, 0);

    hidden = false;
    ctrl.setMode("off");
    assert.equal(ctrl.isDrawing(), false);
  });

  it("escapes hostile track/instance IDs in EQ-8 curve and Trustworthy Meter Strip HTML", () => {
    const inst = defaultPluginRegistry.createInstance(EQ8_DEVICE_TYPE_ID);
    inst.instanceId = '"><script>alert(1)</script>';
    const eqHtml = renderEq8InteractiveCurve('trk"><img src=x>', inst, 48000);
    assert.ok(!eqHtml.includes("<script>"));
    assert.ok(!eqHtml.includes("<img "));
    assert.ok(eqHtml.includes('data-eq8-node="1"'));

    const meterHtml = renderTrustworthyMeterStrip({
      stripId: '"><svg onload=alert(1)>',
      frame: {
        peakL: 0.5, peakR: 0.5, peakDbL: -6, peakDbR: -6,
        rmsL: 0.25, rmsR: 0.25, rmsDbL: -12, rmsDbR: -12,
        clippedL: false, clippedR: false, gainReductionDb: -2.4, correlation: 0.85,
      },
      clipMemory: { clippedL: true, clippedR: false, maxPeakDbL: 0.1, maxPeakDbR: -2 },
      loudness: { momentaryLufs: -14.2, shortTermLufs: -14.5, integratedLufs: -14.8, blockCount: 12, gatedBlockCount: 12 },
    });
    assert.ok(!meterHtml.includes("<svg onload"));
    assert.ok(meterHtml.includes("CLIP · Reset"));
    assert.ok(meterHtml.includes("-14.8 LUFS"));
  });
});
