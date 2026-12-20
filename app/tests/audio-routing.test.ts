import test from "node:test";
import assert from "node:assert/strict";
import { defaultProjectMixer } from "../src/storage/project.ts";
import { demo } from "../src/studio/parts.ts";
import { audibleTracks } from "../src/audio/events.ts";
import { resolveMixAudibility } from "../src/audio/mixGraph.ts";
import { stemPlan, renderStems } from "../src/audio/stems.ts";
import { createCancelFn } from "../src/audio/voiceLifecycle.ts";

test("a soloed return keeps unmuted sources but suppresses dry and other return outputs", () => {
  const p = demo();
  const mixer = p.mixer = defaultProjectMixer();
  mixer.room.solo = true;
  p.tracks[0].mute = true;
  p.tracks[1].outputBus = "group";
  const mix = resolveMixAudibility(p);
  assert.equal(mix.returnSoloOnly, true);
  assert.equal(mix.groupAudible, false);
  assert.equal(mix.roomAudible, true);
  assert.equal(mix.delayAudible, false);
  assert.equal(mix.trackAudible.get(p.tracks[0].id), false);
  assert.equal(mix.trackAudible.get(p.tracks[1].id), true);
  p.tracks[1].solo = true;
  assert.equal(resolveMixAudibility(p).returnSoloOnly, false);
});

test("dry stems isolate each track even with a soloed group and solo-safe tracks", async () => {
  const p = demo();
  const mixer = p.mixer = defaultProjectMixer();
  mixer.group.solo = true;
  mixer.group.fx = { drive: 50 };
  p.tracks[0].outputBus = "group";
  p.tracks[1].soloIsolate = true;
  const plan = stemPlan(p);
  assert.equal(plan.length, p.tracks.length);
  const before = structuredClone(p);
  let index = 0;
  await renderStems(p, plan, false, new AbortController().signal, () => {}, async (stem, opts) => {
    const audible = audibleTracks(stem.tracks, stem.mixer?.group);
    assert.deepEqual(audible.map(t => t.id), [plan[index++].track.id]);
    assert.equal(stem.mixer?.group?.fx, undefined);
    assert.equal(opts?.includeReturns, false);
    assert.equal(opts?.bypassMasterNonlinear, true);
    return new ArrayBuffer(8);
  });
  assert.equal(index, plan.length);
  assert.deepEqual(p, before);
});

test("a scheduled retrigger fades at the next attack and still allows an earlier stop", () => {
  const fades: number[] = [];
  const source = { stop() {} } as unknown as AudioScheduledSourceNode;
  const gain = { gain: {
    cancelAndHoldAtTime() {},
    setTargetAtTime(_value: number, at: number) { fades.push(at); },
  } } as unknown as GainNode;
  const cancel = createCancelFn({ currentTime: 0 } as BaseAudioContext, [source], [], gain, 0.5);
  cancel(2);
  cancel(2.5);
  cancel(1);
  assert.deepEqual(fades, [2, 1]);
});
