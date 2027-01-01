import assert from "node:assert/strict";
import test from "node:test";
import {
  applyExtendedStudioChain,
  computeTapeAutoGain,
  type ExtendedChainOptions,
} from "../src/audio/ampRack.ts";

interface FakeNode {
  kind: "gain" | "biquad" | "waveshaper";
  targets: FakeNode[];
  disconnected: boolean;
  connect(to: FakeNode): FakeNode;
  disconnect(to?: FakeNode): void;
}

interface FakeGainNode extends FakeNode {
  kind: "gain";
  gain: { value: number };
}

interface FakeBiquadNode extends FakeNode {
  kind: "biquad";
  type: BiquadFilterType;
  frequency: { value: number };
  Q: { value: number };
  gain: { value: number };
}

interface FakeWaveShaperNode extends FakeNode {
  kind: "waveshaper";
  curve: Float32Array | null;
  oversample: OverSampleType;
}

function makeFakeNode<T extends FakeNode["kind"]>(kind: T, extra: Record<string, unknown>): FakeNode {
  const node: FakeNode = {
    kind,
    targets: [],
    disconnected: false,
    ...extra,
    connect(to: FakeNode) {
      node.targets.push(to);
      return to;
    },
    disconnect(to?: FakeNode) {
      if (to) {
        node.targets = node.targets.filter((t) => t !== to);
      } else {
        node.targets = [];
        node.disconnected = true;
      }
    },
  };
  return node;
}

function createFakeAudioContext(sampleRate = 48000) {
  const created: FakeNode[] = [];
  const ctx = {
    sampleRate,
    createGain() {
      const n = makeFakeNode("gain", { gain: { value: 1 } });
      created.push(n);
      return n;
    },
    createBiquadFilter() {
      const n = makeFakeNode("biquad", {
        type: "lowpass",
        frequency: { value: 350 },
        Q: { value: 1 },
        gain: { value: 0 },
      });
      created.push(n);
      return n;
    },
    createWaveShaper() {
      const n = makeFakeNode("waveshaper", {
        curve: null,
        oversample: "none",
      });
      created.push(n);
      return n;
    },
  };
  return {
    ctx: ctx as unknown as BaseAudioContext,
    created,
    makeIo() {
      return makeFakeNode("gain", { gain: { value: 1 } });
    },
  };
}

function buildTapeNodes(tape: number, options?: ExtendedChainOptions, sampleRate = 48000) {
  const fake = createFakeAudioContext(sampleRate);
  const input = fake.makeIo();
  const output = fake.makeIo();
  const handle = applyExtendedStudioChain(
    fake.ctx,
    input as unknown as AudioNode,
    output as unknown as AudioNode,
    { tape },
    120,
    options,
  );
  const chain: FakeNode[] = [];
  let cursor = input.targets[0];
  while (cursor && cursor !== output) {
    chain.push(cursor);
    cursor = cursor.targets[0];
  }
  return { chain, handle, created: fake.created };
}

function evalBiquad(node: FakeBiquadNode, sampleRate: number) {
  const w0 = (2 * Math.PI * Math.min(node.frequency.value, sampleRate * 0.45)) / sampleRate;
  const cosW0 = Math.cos(w0);
  const sinW0 = Math.sin(w0);
  const A = Math.pow(10, node.gain.value / 40);
  let b0 = 1, b1 = 0, b2 = 0, a0 = 1, a1 = 0, a2 = 0;

  if (node.type === "highshelf") {
    const sq = 2 * Math.sqrt(A) * (sinW0 / Math.SQRT2);
    b0 = A * ((A + 1) + (A - 1) * cosW0 + sq);
    b1 = -2 * A * ((A - 1) + (A + 1) * cosW0);
    b2 = A * ((A + 1) + (A - 1) * cosW0 - sq);
    a0 = (A + 1) - (A - 1) * cosW0 + sq;
    a1 = 2 * ((A - 1) - (A + 1) * cosW0);
    a2 = (A + 1) - (A - 1) * cosW0 - sq;
  } else if (node.type === "peaking") {
    const alpha = sinW0 / (2 * Math.max(0.1, node.Q.value));
    b0 = 1 + alpha * A;
    b1 = -2 * cosW0;
    b2 = 1 - alpha * A;
    a0 = 1 + alpha / A;
    a1 = -2 * cosW0;
    a2 = 1 - alpha / A;
  } else if (node.type === "lowpass") {
    const qLin = Math.pow(10, node.Q.value / 20);
    const alpha = sinW0 / (2 * qLin);
    b0 = (1 - cosW0) / 2;
    b1 = 1 - cosW0;
    b2 = (1 - cosW0) / 2;
    a0 = 1 + alpha;
    a1 = -2 * cosW0;
    a2 = 1 - alpha;
  }

  const nb0 = b0 / a0, nb1 = b1 / a0, nb2 = b2 / a0;
  const na1 = a1 / a0, na2 = a2 / a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x: number) => {
    const y = nb0 * x + nb1 * x1 + nb2 * x2 - na1 * y1 - na2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    return y;
  };
}

function evalWaveShaper(curve: Float32Array) {
  const lastIndex = curve.length - 1;
  return (x: number) => {
    const clamped = Math.max(-1, Math.min(1, x));
    const pos = ((clamped + 1) * 0.5) * lastIndex;
    const lo = Math.max(0, Math.min(lastIndex, Math.floor(pos)));
    const hi = Math.min(lastIndex, lo + 1);
    return curve[lo] + (curve[hi] - curve[lo]) * (pos - lo);
  };
}

function runChainSine(chain: FakeNode[], sampleRate: number, freqHz: number, levelDb: number) {
  const procs = chain.map((node) => {
    if (node.kind === "biquad") return evalBiquad(node as FakeBiquadNode, sampleRate);
    if (node.kind === "waveshaper") return evalWaveShaper((node as FakeWaveShaperNode).curve!);
    const g = (node as FakeGainNode).gain.value;
    return (x: number) => x * g;
  });

  const amp = Math.pow(10, levelDb / 20);
  const settle = Math.round(sampleRate * 0.05);
  const measure = Math.round(sampleRate * 0.05); // exact integer cycles for 440 Hz & 1 kHz
  let inSq = 0;
  let outSq = 0;
  let outPeak = 0;

  for (let i = 0; i < settle + measure; i++) {
    const x = amp * Math.sin((2 * Math.PI * freqHz * i) / sampleRate);
    let y = x;
    for (let p = 0; p < procs.length; p++) y = procs[p](y);
    if (i >= settle) {
      inSq += x * x;
      outSq += y * y;
      const ay = Math.abs(y);
      if (ay > outPeak) outPeak = ay;
    }
  }

  const inRms = Math.sqrt(inSq / measure);
  const outRms = Math.sqrt(outSq / measure);
  return {
    deltaRmsDb: 20 * Math.log10(Math.max(1e-12, outRms) / Math.max(1e-12, inRms)),
    outPeak,
  };
}

test("H7: computeTapeAutoGain is bounded, monotonic, and recovers excessive high-tape loss", () => {
  assert.equal(computeTapeAutoGain(0), 1);
  assert.equal(computeTapeAutoGain(-10), 1);
  assert.equal(computeTapeAutoGain(Number.NaN), 1);

  let prev = 1;
  for (const tape of [0, 1, 5, 15, 25, 50, 78, 100]) {
    const g = computeTapeAutoGain(tape);
    assert.ok(Number.isFinite(g) && g >= 0.1 && g <= 1.0, `Out-of-range gain ${g} at tape=${tape}`);
    assert.ok(g <= prev + 1e-12, `Non-monotonic gain at tape=${tape}: ${g} > ${prev}`);
    prev = g;

    if (tape >= 15) {
      const legacy = 1 / (1 + (tape / 100) * 0.45 * 22);
      assert.ok(g > legacy, `Expected rms-12db gain (${g}) > legacy (${legacy}) at tape=${tape}`);
    }
  }
});

test("H7: default applyExtendedStudioChain preserves legacy tapeTrim while opt-in enables rms-12db", () => {
  for (const tape of [15, 25, 50, 78, 100]) {
    const legacyDefault = buildTapeNodes(tape);
    const legacyExplicit = buildTapeNodes(tape, { tapeTrimMode: "legacy" });
    const rmsOptIn = buildTapeNodes(tape, { tapeTrimMode: "rms-12db" });

    assert.equal(legacyDefault.chain.length, 5);
    assert.deepEqual(
      legacyDefault.chain.map((n) => n.kind),
      ["biquad", "waveshaper", "biquad", "biquad", "gain"],
    );

    const expectedLegacy = 1 / (1 + (tape / 100) * 0.45 * 22);
    assert.equal((legacyDefault.chain[4] as FakeGainNode).gain.value, expectedLegacy);
    assert.equal((legacyExplicit.chain[4] as FakeGainNode).gain.value, expectedLegacy);
    assert.equal((rmsOptIn.chain[4] as FakeGainNode).gain.value, computeTapeAutoGain(tape));

    legacyDefault.handle.disconnect();
    legacyExplicit.handle.disconnect();
    rmsOptIn.handle.disconnect();
  }
});

test("H7: tape sweep at 440 Hz and 1 kHz matches -12 dBFS, avoids clipping, and caps quiet lift", () => {
  const sr = 48000;
  for (const tape of [15, 25, 50, 78, 100]) {
    const legacyNodes = buildTapeNodes(tape, { tapeTrimMode: "legacy" }, sr);
    const rmsNodes = buildTapeNodes(tape, { tapeTrimMode: "rms-12db" }, sr);

    for (const freqHz of [440, 1000]) {
      for (const levelDb of [-24, -18, -12, -6, 0]) {
        const legacy = runChainSine(legacyNodes.chain, sr, freqHz, levelDb);
        const rms = runChainSine(rmsNodes.chain, sr, freqHz, levelDb);

        assert.ok(
          rms.outPeak < 0.98,
          `Clipping risk at tape=${tape}% ${freqHz}Hz ${levelDb}dBFS: peak=${rms.outPeak}`,
        );
        assert.ok(
          rms.deltaRmsDb > legacy.deltaRmsDb,
          `Expected opt-in trim to exceed legacy at tape=${tape}% ${freqHz}Hz ${levelDb}dBFS`,
        );

        if (levelDb === -12) {
          assert.ok(
            Math.abs(rms.deltaRmsDb) <= 0.5,
            `Expected ~0 dB at -12 dBFS (tape=${tape}% ${freqHz}Hz), got ${rms.deltaRmsDb.toFixed(2)} dB`,
          );
        }
        if (levelDb === -24) {
          assert.ok(
            rms.deltaRmsDb >= -0.5 && rms.deltaRmsDb <= 6.5,
            `Quiet lift out of bounds at -24 dBFS (tape=${tape}% ${freqHz}Hz): ${rms.deltaRmsDb.toFixed(2)} dB`,
          );
        }
        if (tape === 100 && levelDb === 0) {
          assert.ok(legacy.deltaRmsDb < -16, `Expected severe legacy loss, got ${legacy.deltaRmsDb.toFixed(2)} dB`);
          assert.ok(
            rms.deltaRmsDb - legacy.deltaRmsDb >= 6.0,
            `Expected >= 6 dB recovery at 100% / 0 dBFS, got ${(rms.deltaRmsDb - legacy.deltaRmsDb).toFixed(2)} dB`,
          );
          assert.ok(rms.deltaRmsDb > -12.0, `Still too quiet at 100% / 0 dBFS: ${rms.deltaRmsDb.toFixed(2)} dB`);
        }
      }
    }

    legacyNodes.handle.disconnect();
    rmsNodes.handle.disconnect();
  }
});
