import test from "node:test";
import assert from "node:assert/strict";
import { GUITAR_PRESETS } from "../src/studio/smartSearch/guitarPresets.ts";
import { runSmartSearch } from "../src/studio/smartSearch/engine.ts";
import { board, output } from "../src/studio/toneBoard.ts";
import { GEAR } from "../src/studio/gear.ts";

test("Every guitar style ranks first by name and opens a distinct, editable board", () => {
  const settings = new Set();
  for (const preset of GUITAR_PRESETS) {
    const response = runSmartSearch(preset.title);
    assert.equal(response.results[0]?.recipe?.id, preset.id, preset.title);
    assert.equal(response.aiSuggestion, null);
    const rig = board(preset.fx);
    assert.ok(rig.models.Amp);
    assert.ok(Object.keys(rig.models).length >= 3);
    assert.deepEqual(output(rig), preset.fx);
    for (const id of Object.values(rig.models)) {
      assert.ok(preset.whyItSoundsLikeIt.includes(GEAR.find(g => g.id === id)!.name));
    }
    settings.add(JSON.stringify(preset.fx));
  }
  assert.equal(settings.size, 24);
  assert.deepEqual(runSmartSearch("guitar presets").results.map(r => r.recipe?.id), GUITAR_PRESETS.map(p => p.id));
});

test("Guitar style synonyms work with word order, punctuation, spaces and spelling slips", () => {
  for (const [query, id] of [
    [" bluesy  guitar ", "style-bluesy"], ["guitar blues", "style-bluesy"],
    ["DISTORTED electric Guitar", "style-distortion"], ["distortoin guitar", "style-distortion"],
    ["give me a crunchy guitar tone", "style-crunch"], ["r&b guitar", "style-neo-soul"],
    ["high gain guitar", "style-metal"], ["guitar solo", "style-lead"],
  ]) {
    for (const filter of ["all", "recipe"] as const) {
      assert.equal(runSmartSearch(query, filter).results[0]?.recipe?.id, id, query);
    }
  }
  assert.ok(runSmartSearch("bluesy guitar", "instrument").results.every(r => r.kind === "instrument"));
  assert.equal(runSmartSearch("bluesy guitar delay 350ms").aiSuggestion?.fx.delayTime, 0.35);
  assert.ok(runSmartSearch("distortion guitar without delay").aiSuggestion);
  assert.match(runSmartSearch("Gravity John Mayer").results[0].title, /Gravity/);
});
