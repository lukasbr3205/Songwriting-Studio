import assert from "node:assert/strict";
import test from "node:test";
import { INSTRUMENT_CATALOG } from "../src/audio/instrumentBank.ts";
import { PluginRegistry, defaultPluginRegistry } from "../src/audio/plugin/index.ts";
import { smartSearch, synthesizeCustomRig } from "../src/studio/smartSearch/engine.ts";
import { resolveRecipeChain } from "../src/studio/smartSearch/recipeChain.ts";
import { ALL_SMART_RECIPES, TONE_RECIPES } from "../src/studio/smartSearch/toneRecipes.ts";

const relevance = [
  { query: "Abbey Road", top: "recipe:beatles-abbey-road-medley", disallowed: "recipe:paul-mccartney-hofner-bass" },
  { query: "Beatles/Abbey Road", top: "recipe:beatles-abbey-road-medley", disallowed: "recipe:beatles-let-it-be-piano" },
  { query: "Anderson .Paak", top: "recipe:bruno-mars-silk-sonic-vibe" },
  { query: "What You Know", top: "recipe:two-door-cinema-club-what-you-know" },
  { query: "John Mayre Gravtiy", top: "recipe:john-mayer-gravity" },
  { query: "soft electric paino", top: "recipe:generic-soft-electric-piano" },
  { query: "soft e-piano", top: "recipe:generic-soft-electric-piano" },
  { query: "dreamy airy chorus pad", top: "recipe:generic-airy-chorus-pad" },
  { query: "warm sad male voice", top: "recipe:generic-intimate-male-vocal" },
  { query: "clean fingerpicking guitar", top: "recipe:generic-clean-fingerstyle-vocal-space" },
  { query: "How do I practice fingerstyle guitar?", top: "lesson:finger", disallowed: "recipe:generic-clean-fingerstyle-vocal-space" },
  { query: "a lesson on inversions", top: "lesson:bass" },
];

test("The first visible match follows the reference, playing technique or lesson request", () => {
  for (const { query, top, disallowed } of relevance) {
    const result = smartSearch(query);
    assert.equal(result.aiSuggestion, null, query);
    if (disallowed) assert.notEqual(result.results[0]?.id, disallowed, query);
    assert.equal(result.results[0]?.id, top, query);
    assert.ok(result.results[0].reasons?.length, query);
  }
});

test("Ambiguous words and unrelated available instruments cannot produce a fabricated match", () => {
  for (const query of ["the", "I want a good sound", "something nice please", "zzqx-999"]) {
    const result = smartSearch(query);
    assert.equal(result.counts.all, 0, query);
    assert.equal(result.aiSuggestion, null);
    assert.ok(result.fallbackGuidance);
  }
  const onlyDrums = INSTRUMENT_CATALOG.filter((item) => item.id === "drums");
  assert.equal(synthesizeCustomRig("warm electric guitar", onlyDrums), null);
  assert.equal(synthesizeCustomRig("solo violin", onlyDrums), null);
});

test("The full search catalog can reach every editable chain and preserves the legacy strip catalog", () => {
  assert.equal(TONE_RECIPES.length, 60);
  const result = smartSearch("", { filter: "recipe", limit: 200 });
  assert.deepEqual(result.results.map((item) => item.recipe), ALL_SMART_RECIPES);
  assert.equal(new Set(result.results.map((item) => item.id)).size, ALL_SMART_RECIPES.length);
  for (const recipe of ALL_SMART_RECIPES.filter((item) => item.chain)) {
    assert.equal(smartSearch(recipe.title).results[0]?.recipe?.id, recipe.id);
  }
});

test("Effect searches use only available inserts and exclude metadata and instrument definitions", () => {
  const reverb = defaultPluginRegistry.get("pocket.space.reverb")!;
  const effects = [
    reverb,
    defaultPluginRegistry.get("pocket.legacy.channel-strip")!,
    { ...reverb, kind: "instrument" as const, typeId: "test.keys" },
    { ...reverb, typeId: "test.online", capabilities: { ...reverb.capabilities, offlineCapable: false } },
  ];
  const result = smartSearch("", { filter: "effect", effects });
  assert.deepEqual(result.results.map((item) => item.effectTypeId), [reverb.typeId]);
  assert.equal(smartSearch("reverb", { filter: "effect", effects: [] }).results.length, 0);
});

test("Gravity retains its rank and offers only the declared available compressor substitute", () => {
  const fixture = {
    query: "Gravity",
    top: "recipe:john-mayer-gravity",
    primary: "pocket.mix.comp",
    acceptableSubstitute: "pocket.dynamics.comp",
  };
  for (const missing of [[], [fixture.primary], [fixture.primary, fixture.acceptableSubstitute]]) {
    const registry = new PluginRegistry();
    for (const def of defaultPluginRegistry.list()) if (!missing.includes(def.typeId)) registry.register(def);
    const match = smartSearch(fixture.query, { effects: registry.list() }).results[0];
    assert.equal(match.id, fixture.top);
    const chain = resolveRecipeChain(match.recipe!, { registry });
    const compressor = chain.devices.find((slot) => slot.requestedTypeId === fixture.primary)!;
    assert.equal(compressor.status, ["available", "substituted", "unavailable"][missing.length]);
    assert.equal(compressor.resolvedTypeId, [fixture.primary, fixture.acceptableSubstitute, null][missing.length]);
    assert.equal(chain.hasUnavailable, missing.length === 2);
    if (compressor.status === "substituted") {
      assert.match(compressor.substitutionReason ?? "", /Pedal Compressor/i);
      assert.equal(compressor.params.attackMs, 18);
      assert.equal(compressor.params.releaseMs, 220);
    }
  }
});
