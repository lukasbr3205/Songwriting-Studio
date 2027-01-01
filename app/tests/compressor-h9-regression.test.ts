import test from "node:test";
import assert from "node:assert/strict";
import { applyExtendedStudioChain, type CompModel } from "../src/audio/ampRack.ts";

// Connection and parameter checks only. scripts/browser-compressor-h9.mjs
// measures actual stereo attenuation and live meters in Chrome.
function legacyStrip(compModel: CompModel, compMakeup?: number) {
  const port = { connect() {}, disconnect() {} };
  const comp = {
    ...port, threshold: { value: 0 }, knee: { value: 0 }, ratio: { value: 0 },
    attack: { value: 0 }, release: { value: 0 }, reduction: 0,
  };
  const makeup = { ...port, gain: { value: 1 } };
  const ctx = {
    createDynamicsCompressor: () => comp,
    createGain: () => makeup,
  } as unknown as BaseAudioContext;
  const endpoint = port as unknown as AudioNode;
  const chain = applyExtendedStudioChain(ctx, endpoint, endpoint, {
    compression: 50, compModel, compMakeup,
  });
  return { chain, comp, makeup };
}

test("old strip projects retain model defaults, explicit zero and scaled manual makeup", () => {
  for (const [model, dB] of [["vca", 1.5], ["opto", 2], ["fet", 3]] as const) {
    for (const saved of [undefined, 0, 4]) {
      const { chain, makeup } = legacyStrip(model, saved);
      assert.equal(makeup.gain.value, 10 ** ((saved ?? dB) * 0.5 / 20));
      chain.disconnect();
    }
  }
});

test("the native strip reads only finite nonpositive gain reduction while connected", () => {
  const { chain, comp } = legacyStrip("vca");
  for (const invalid of [NaN, Infinity, -Infinity, 2]) {
    comp.reduction = invalid;
    assert.equal(chain.getGainReductionDb(), 0);
  }
  comp.reduction = -4.25;
  assert.equal(chain.getGainReductionDb(), -4.25);
  chain.disconnect();
  assert.equal(chain.getGainReductionDb(), 0);
});
