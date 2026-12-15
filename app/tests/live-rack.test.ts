import test from "node:test";
import assert from "node:assert/strict";
import { PRO_FX_PRESETS, PRO_FX_SLIDERS, detectProFxPreset, formatFxReadout } from "../src/studio/ampRackUi.ts";
import { monitorEffects, takeTrack } from "../src/studio/recording.ts";
import { effectRanges, newProject, parseProject } from "../src/storage/project.ts";
import { FX_PRESETS } from "../src/audio/plugins.ts";

test("Live FX copies every rack preset onto editable new tracks without changing sample identity", () => {
  const project = newProject("test");
  const keys = PRO_FX_PRESETS.map((p) => "rack:" + p.id);
  assert.equal(new Set(keys).size, PRO_FX_PRESETS.length);
  for (const { id, values } of PRO_FX_PRESETS) {
    const fx = monitorEffects("fx", "rack:" + id);
    assert.deepEqual(fx, values);
    assert.notEqual(fx, values);
    const take = takeTrack(project, 0, 1, "test", "dry", fx);
    const saved = parseProject({ ...project, tracks: [take] }).tracks[0];
    assert.deepEqual(saved.fx, values);
    assert.equal(detectProFxPreset({ ...saved.fx }), id);
    const clip = saved.clips[0];
    assert.ok(clip.kind === "audio");
    assert.equal(clip.audioId, "dry");
  }
});

test("monitoring off or dry leaves FX unset and legacy tone IDs stay independent", () => {
  for (const [id, values] of Object.entries(FX_PRESETS)) {
    assert.deepEqual(monitorEffects("fx", id), values);
    for (const mode of ["off", "dry"] as const) {
      assert.equal(monitorEffects(mode, id), undefined);
      assert.equal(monitorEffects(mode, "rack:" + id), undefined);
    }
  }
  assert.equal(monitorEffects("fx", "unknown"), undefined);
});

test("studio sliders share project limits and convert time and feedback for display only", () => {
  for (const {key, min, max, defaultValue} of Object.values(PRO_FX_SLIDERS)) {
    assert.deepEqual([min,max], effectRanges[key], key);
    assert.ok(defaultValue >= min && defaultValue <= max, key);
  }
  assert.equal(formatFxReadout("delayTime", 0.32), "320 ms");
  assert.equal(formatFxReadout("compAttack", 0.004), "4 ms");
  assert.equal(formatFxReadout("delayFeedback", 0.42), "42%");
});
