import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { applyExtendedStudioChain } from "../src/audio/ampRack.ts";
import { buildPluginChain, computeEqResponseCurve } from "../src/audio/plugins.ts";

// Half power at cutoff, independent of the production conversion formula.
const EXPECTED_BUTTERWORTH_Q_DB = -3.0103;

interface RecordedFilter {
  type: BiquadFilterType;
  frequency: { value: number };
  Q: { value: number };
  gain: { value: number };
  connect: () => RecordedFilter;
  disconnect: () => void;
}

function createMockAudioContext(sampleRate = 48000): {
  ctx: BaseAudioContext;
  filters: RecordedFilter[];
} {
  const filters: RecordedFilter[] = [];
  const makeNode = () => ({
    connect(target: unknown) {
      return target;
    },
    disconnect() {},
    start() {},
    stop() {},
  });
  const makeParam = (value = 0) => ({ value });

  const ctx = {
    sampleRate,
    currentTime: 0,
    createGain: () => ({ ...makeNode(), gain: makeParam(1) }),
    createBiquadFilter: () => {
      const filter: RecordedFilter = {
        type: "lowpass",
        frequency: makeParam(350),
        Q: makeParam(1),
        gain: makeParam(0),
        connect() {
          return filter;
        },
        disconnect() {},
      };
      filters.push(filter);
      return filter;
    },
    createWaveShaper: () => ({ ...makeNode(), curve: null, oversample: "none" }),
    createDynamicsCompressor: () => ({
      ...makeNode(),
      threshold: makeParam(-24),
      knee: makeParam(30),
      ratio: makeParam(12),
      attack: makeParam(0.003),
      release: makeParam(0.25),
      reduction: 0,
    }),
    createDelay: () => ({ ...makeNode(), delayTime: makeParam(0) }),
    createOscillator: () => ({ ...makeNode(), type: "sine", frequency: makeParam(440) }),
    createConvolver: () => ({ ...makeNode(), buffer: null, normalize: true }),
  };

  return {
    ctx: ctx as unknown as BaseAudioContext,
    filters,
  };
}

function approxEqual(actual: number, expected: number, eps = 1e-6, label?: string): void {
  assert.ok(
    Math.abs(actual - expected) <= eps,
    `${label ? `${label}: ` : ""}expected ${expected}, got ${actual}`,
  );
}

describe("LP/HP Web Audio Q units (ampRack.ts & plugins.ts)", () => {
  it("converts channel-strip HPF, drive cab LPF, and extended LPF Q to dB while keeping non-LP/HP linear", () => {
    const { ctx, filters } = createMockAudioContext();
    const handle = buildPluginChain(
      ctx,
      ctx.createGain(),
      ctx.createGain(),
      {
        calibratedDSP: true,
        hpf: 100,
        low: 2,
        mid: 3,
        midFreq: 1000,
        midQ: 2.5,
        high: 2,
        presence: 1,
        presenceHz: 3600,
        drive: 50,
        lpf: 4000,
      },
      () => ({} as AudioBuffer),
    );
    try {
      const hpf = filters.find((f) => f.type === "highpass" && f.frequency.value === 100);
      const driveCab = filters.find((f) => f.type === "lowpass" && f.frequency.value === 4500);
      const extLpf = filters.find((f) => f.type === "lowpass" && f.frequency.value === 4000);
      const mid = filters.find((f) => f.type === "peaking" && f.frequency.value === 1000);
      const presence = filters.find((f) => f.type === "peaking" && f.frequency.value === 3600);

      assert.ok(hpf, "expected channel-strip HPF");
      assert.ok(driveCab, "expected drive cabinet LPF");
      assert.ok(extLpf, "expected extended LPF");
      assert.ok(mid, "expected peaking mid EQ");
      assert.ok(presence, "expected peaking presence EQ");

      approxEqual(hpf.Q.value, EXPECTED_BUTTERWORTH_Q_DB, 1e-6, "hpf.Q");
      approxEqual(driveCab.Q.value, EXPECTED_BUTTERWORTH_Q_DB, 1e-6, "driveCab.Q");
      approxEqual(extLpf.Q.value, EXPECTED_BUTTERWORTH_Q_DB, 1e-6, "extLpf.Q");
      approxEqual(mid.Q.value, 2.5, 1e-6, "mid.Q (linear)");
      approxEqual(presence.Q.value, 1.2, 1e-6, "presence.Q (linear)");

      for (const rate of [44100, 48000, 96000]) {
        const [hpfDb] = computeEqResponseCurve({ calibratedDSP: true, hpf: 100 }, [100], rate);
        const [lpfDb] = computeEqResponseCurve({ calibratedDSP: true, lpf: 4000 }, [4000], rate);
        approxEqual(hpfDb, hpf.Q.value, 1e-5, `HPF cutoff at ${rate} Hz`);
        approxEqual(lpfDb, extLpf.Q.value, 1e-5, `LPF cutoff at ${rate} Hz`);
      }
    } finally {
      handle.disconnect();
    }
  });

  it("leaves the signal unfiltered when EQ, amp and space are bypassed", () => {
    const { ctx, filters } = createMockAudioContext();
    const fx = {
      hpf: 100, lpf: 4000, drive: 50, amp: "brit-stack", tape: 50, delayMix: 50,
      bypassEq: true, bypassAmp: true, bypassSpace: true,
    };
    const handle = buildPluginChain(ctx, ctx.createGain(), ctx.createGain(), fx, () => {
      throw new Error("Unexpected reverb on a bypassed chain");
    });
    try {
      assert.equal(filters.length, 0);
      assert.deepEqual(computeEqResponseCurve(fx, [100, 4000]), [0, 0]);
    } finally {
      handle.disconnect();
    }
  });

  it("converts preHpf, tapeRollOff, and feedbackDamp Q to dB without double-converting explicit cab/mic or changing legacy auto-cab", () => {
    const legacy = createMockAudioContext();
    const legacyHandle = applyExtendedStudioChain(legacy.ctx, legacy.ctx.createGain(), legacy.ctx.createGain(), {
      calibratedDSP: true,
      amp: "brit-stack",
      cabModel: "auto",
      cabMicPos: 80,
      tape: 50,
      phaser: 50,
      delayMix: 50,
    });
    try {
      const preHpf = legacy.filters.find((f) => f.type === "highpass" && f.frequency.value === 110);
      const autoCabLpf = legacy.filters.find((f) => f.type === "lowpass" && f.frequency.value === 3800);
      const micRoll = legacy.filters.find(
        (f) => f.type === "lowpass" && f.frequency.value > 6900 && f.frequency.value < 7050,
      );
      const tapeRollOff = legacy.filters.find((f) => f.type === "lowpass" && f.frequency.value === 13750);
      const feedbackDamp = legacy.filters.find((f) => f.type === "lowpass" && f.frequency.value === 4200);
      const preEqMid = legacy.filters.find((f) => f.type === "peaking" && f.frequency.value === 1400);
      const headBump = legacy.filters.find((f) => f.type === "peaking" && f.frequency.value === 100);
      const allpassStages = legacy.filters.filter((f) => f.type === "allpass");

      assert.ok(preHpf, "expected amp preHpf");
      assert.ok(autoCabLpf, "expected auto-matched cab LPF");
      assert.ok(micRoll, "expected mic roll-off LPF");
      assert.ok(tapeRollOff, "expected tape roll-off LPF");
      assert.ok(feedbackDamp, "expected delay feedback damping LPF");
      assert.ok(preEqMid, "expected peaking pre-EQ");
      assert.ok(headBump, "expected peaking tape head bump");
      assert.equal(allpassStages.length, 4, "expected 4 phaser allpass stages");

      approxEqual(preHpf.Q.value, EXPECTED_BUTTERWORTH_Q_DB, 1e-6, "preHpf.Q");
      approxEqual(tapeRollOff.Q.value, EXPECTED_BUTTERWORTH_Q_DB, 1e-6, "tapeRollOff.Q");
      approxEqual(feedbackDamp.Q.value, EXPECTED_BUTTERWORTH_Q_DB, 1e-6, "feedbackDamp.Q");
      approxEqual(micRoll.Q.value, EXPECTED_BUTTERWORTH_Q_DB, 1e-6, "micRoll.Q (not double-converted)");
      approxEqual(autoCabLpf.Q.value, 1.5, 1e-6, "autoCabLpf.Q (legacy preserved)");
      approxEqual(preEqMid.Q.value, 1.1, 1e-6, "preEqMid.Q (linear)");
      approxEqual(headBump.Q.value, 1.1, 1e-6, "headBump.Q (linear)");
      for (const stage of allpassStages) {
        approxEqual(stage.Q.value, 1.2, 1e-6, "phaser allpass.Q (linear)");
      }
    } finally {
      legacyHandle.disconnect();
    }

    const explicit = createMockAudioContext();
    const explicitHandle = applyExtendedStudioChain(explicit.ctx, explicit.ctx.createGain(), explicit.ctx.createGain(), {
      calibratedDSP: true,
      amp: "brit-stack",
      cabModel: "4x12-closed",
    });
    try {
      const cabLpf = explicit.filters.find((f) => f.type === "lowpass" && f.frequency.value === 4300);
      assert.ok(cabLpf, "expected explicit 4x12-closed cab LPF");
      approxEqual(cabLpf.Q.value, 20 * Math.log10(1.35), 1e-6, "explicit cabLpf.Q (not double-converted)");
    } finally {
      explicitHandle.disconnect();
    }
  });
});
