import test from "node:test";
import assert from "node:assert/strict";
import { smartSearch, synthesizeCustomRig } from "../src/studio/smartSearch/engine.ts";
import { TONE_RECIPES } from "../src/studio/smartSearch/toneRecipes.ts";

test("Known titles and partial artist requests keep the curated chain above generated alternatives", () => {
  for (const query of ["John Mayer Gravity", "Gravity", "John Mayr Gravit", "gravi maye"]) {
    const response = smartSearch(query);
    assert.equal(response.results[0]?.id, "recipe:john-mayer-gravity", query);
    assert.equal(response.results[0]?.fx?.amp, "clean-twin");
    assert.equal(response.aiSuggestion, null);
  }
  assert.equal(smartSearch("mayer john slow").results[0]?.id, "recipe:john-mayer-slow-dancing");
  assert.equal(smartSearch("Scar Tissue").results[0]?.artist, "Red Hot Chili Peppers");
});

test("Recipe similarity adapts to the supplied catalogue, downweighting frequent descriptors", () => {
  const rig = (id: string, terms: string) => ({
    ...TONE_RECIPES[0], id, title: id, artist: "", songOrStyle: "",
    tags: [], whyItSoundsLikeIt: terms, playingTip: "", progression: undefined,
  });
  const candidates = [rig("Alpha", "soft rounded"), rig("Bravo", "soft shimmering")];
  const first = (common: string) => smartSearch("soft rounded shimmering", {
    recipes: [...candidates, rig("Charlie", common), rig("Delta", common)],
    filter: "recipe", limit: 1,
  }).results[0]?.title;
  assert.equal(first("rounded"), "Bravo");
  assert.equal(first("shimmering"), "Alpha");
  assert.equal(first("rounded"), "Bravo");
  assert.equal(smartSearch("Gravity", { recipes: [], filter: "recipe" }).results.length, 0);
});

test("Natural-language searches recognize playing details and preserve explicit instruments", () => {
  assert.equal(smartSearch("a warm midrange and a slow blues feel").results[0]?.id, "recipe:john-mayer-gravity");
  assert.equal(smartSearch("woody plucked walking line with upright bass").results[0]?.id, "recipe:ray-brown-upright-jazz-bass");
  assert.equal(smartSearch("a muted trumpet with a smoky room").aiSuggestion?.instrument, "trumpet-muted");
  assert.equal(synthesizeCustomRig("a lyrical warm solo violin")?.instrument, "violin");
  assert.equal(synthesizeCustomRig("a smooth tenor saxophone")?.instrument, "sax-tenor");
  assert.match(synthesizeCustomRig("an intimate upright piano")?.instrument ?? "", /^piano/);
  assert.equal(synthesizeCustomRig("upright bass")?.instrument, "bass-upright");
  assert.equal(synthesizeCustomRig("guitar", []), null);
});

test("Search ignores prototype names, unknown tokens, and generated chains for learning questions", () => {
  for (const query of ["constructor", "zzqnvvkx", "__proto__"]) {
    const response = smartSearch(query);
    assert.equal(response.counts.recipe, 0);
    assert.equal(response.aiSuggestion, null);
  }
  const lesson = smartSearch("How do I practice fingerstyle guitar?");
  assert.equal(lesson.aiSuggestion, null);
  assert.ok(lesson.counts.lesson > 0);
});
