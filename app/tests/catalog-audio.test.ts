import test from "node:test";
import assert from "node:assert/strict";
import { isGuitarVoice } from "../src/audio/guitarVoices.ts";
import {
  INSTRUMENT_CATALOG,
  renderBankVoice,
} from "../src/audio/instrumentBank.ts";
import { createCancelFn } from "../src/audio/voiceLifecycle.ts";

test("guitar-specific editing and articulation cover the exact catalog plus legacy steel", () => {
  for (const instrument of INSTRUMENT_CATALOG) {
    assert.equal(
      isGuitarVoice(instrument.id),
      instrument.category === "Guitars",
      instrument.id,
    );
  }
  assert.ok(isGuitarVoice("guitar-steel"));
  assert.ok(isGuitarVoice("guitar-strat-neck"));
});

test("unknown instrument names never dispatch to inherited object properties", () => {
  for (const id of ["constructor", "toString", "__proto__"]) {
    assert.equal(
      renderBankVoice(
        { sampleRate: 44100 } as BaseAudioContext,
        {} as AudioNode,
        id,
        60,
        0,
        0.2,
        1,
      ),
      null,
    );
  }
});

test("a layered voice is retired exactly once after its final audio source ends", () => {
  const a = {} as AudioScheduledSourceNode;
  const b = {} as AudioScheduledSourceNode;
  let retired = 0;
  let disconnected = 0;
  const node = {
    disconnect: () => {
      disconnected++;
    },
  } as unknown as AudioNode;
  const cancel = createCancelFn(
    {} as BaseAudioContext,
    [a, b],
    [node],
    {} as GainNode,
    0,
    () => {
      retired++;
    },
  );
  b.onended?.call(b, new Event("ended"));
  assert.deepEqual([retired, disconnected], [0, 0]);
  a.onended?.call(a, new Event("ended"));
  cancel();
  assert.deepEqual([retired, disconnected], [1, 1]);
});
