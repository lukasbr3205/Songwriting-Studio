import { test } from "node:test";
import assert from "node:assert/strict";
import { listTrackAutomationParams, trackFallbackValue } from "../src/studio/automationUi.ts";
import type { Track } from "../src/storage/project.ts";

test("WAM insert gain lanes use separate IDs and leave unsupported versions opaque", () => {
  const track: Track = {
    id: "t", name: "Keys", kind: "midi", clips: [], mute: false, solo: false,
    gainDb: 0, pan: 0, instrument: "synth",
    plugins: [1, 2, 3].map(n => ({
      typeId: "wam.webaudiomodules.example-template", instanceId: "fx" + n,
      params: { gain: n / 4 }, bypass: false, stateVersion: n === 3 ? 2 : 1,
    })),
  };
  const lanes = listTrackAutomationParams(track).filter(l => l.isPlugin);
  assert.deepEqual(lanes.map(l => l.param), ["plugin:fx1:gain", "plugin:fx2:gain"]);
  assert.deepEqual(lanes.map(l => trackFallbackValue(track, l.param)), [.25, .5]);
  assert.notEqual(lanes[0].label, lanes[1].label);
});
