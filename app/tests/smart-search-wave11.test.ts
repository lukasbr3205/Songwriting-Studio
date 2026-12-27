import test from "node:test";
import assert from "node:assert/strict";

import { runSmartSearch, smartSearch } from "../src/studio/smartSearch/engine.ts";
import { ALL_SMART_RECIPES, type ToneRecipe } from "../src/studio/smartSearch/toneRecipes.ts";
import {
  applyPlanToTrack,
  buildTrackApplyPlan,
  instantiateResolvedDevices,
  resolveRecipeChain,
  saveResolvedChainAsPreset,
  type RecipeDeviceSpec,
} from "../src/studio/smartSearch/recipeChain.ts";
import { renderSmartSearchModal } from "../src/studio/smartSearch/ui.ts";
import { PluginRegistry, defaultPluginRegistry } from "../src/audio/plugin/registry.ts";
import { newProject, parseProject, type Project, type Track } from "../src/storage/project.ts";
import { createDemoMultisamplePatch } from "../src/audio/samplerEngine.ts";
import { MAX_PRESETS, PLUGIN_PRESETS_STORAGE_KEY, listRackPresets } from "../src/studio/pluginPresets.ts";

interface RelevanceFixtureCase {
  query: string;
  filter?: "all" | "recipe" | "instrument" | "effect" | "lesson";
  expectedTopIds?: readonly string[];
  disallowedTopIds?: readonly string[];
  expectNoResults?: boolean;
}

function makeTestProject(): Project {
  const proj = newProject("test-wave11", "Wave 11 Test");
  const guitarTrack: Track = {
    id: "trk-guitar",
    name: "Lead Guitar",
    kind: "midi",
    instrument: "guitar-electric",
    color: "#38bdf8",
    gainDb: 0,
    pan: 0,
    mute: false,
    solo: false,
    clips: [
      {
        id: "clip-1",
        name: "Verse Riff",
        kind: "midi",
        startTick: 0,
        lengthTicks: 1920,
        notes: [{ tick: 0, durationTicks: 480, pitch: 64, velocity: 96 }],
      },
    ],
    fx: { reverb: 15 },
    plugins: [],
  };
  proj.tracks.push(guitarTrack);
  return proj;
}

const WAVE11_RELEVANCE_FIXTURE: readonly RelevanceFixtureCase[] = [
  // 7 Artist / Song interpretations
  { query: "John Mayer Gravity", expectedTopIds: ["recipe:john-mayer-gravity"], disallowedTopIds: ["recipe:audioslave-like-a-stone"] },
  { query: "Jeff Buckley Grace", expectedTopIds: ["recipe:jeff-buckley-grace"], disallowedTopIds: ["recipe:generic-dry-indie-drums"] },
  { query: "Daniel Caesar Japanese Denim", expectedTopIds: ["recipe:daniel-caesar-japanese-denim"] },
  { query: "Audioslave Like a Stone", expectedTopIds: ["recipe:audioslave-like-a-stone"] },
  { query: "The Beatles Abbey Road", expectedTopIds: ["recipe:beatles-abbey-road-medley", "recipe:beatles-let-it-be-piano", "recipe:beatles-blackbird-acoustic"] },
  { query: "Bruno Mars Silk Sonic", expectedTopIds: ["recipe:bruno-mars-silk-sonic-vibe"] },
  { query: "Two Door Cinema Club What You Know", expectedTopIds: ["recipe:two-door-cinema-club-what-you-know"] },
  // Fuzzy misspellings
  { query: "Jef Buckly Grac", expectedTopIds: ["recipe:jeff-buckley-grace"] },
  { query: "Audioslav Like a Ston", expectedTopIds: ["recipe:audioslave-like-a-stone"] },
  // Generic songwriter cases
  { query: "clean fingerstyle guitar with space for vocals", expectedTopIds: ["recipe:generic-clean-fingerstyle-vocal-space"] },
  { query: "soft electric piano", expectedTopIds: ["recipe:generic-soft-electric-piano"] },
  { query: "dry indie drums", expectedTopIds: ["recipe:generic-dry-indie-drums"] },
  { query: "intimate male vocal", expectedTopIds: ["recipe:generic-intimate-male-vocal"] },
  { query: "warm picked bass", expectedTopIds: ["recipe:generic-warm-picked-bass"] },
  { query: "airy chorus pad", expectedTopIds: ["recipe:generic-airy-chorus-pad"] },
  { query: "lesson on inversions", filter: "lesson", expectedTopIds: ["lesson:bass", "lesson:ear"] },
  // Separated effect search
  { query: "De-Esser", filter: "effect", expectedTopIds: ["effect:pocket.mix.deesser"] },
  // Ambiguous / nonsense query
  { query: "zzqx-nonexistent-sound-999", expectNoResults: true },
];

class MemoryStorage implements Storage {
  private map = new Map<string, string>();
  get length() { return this.map.size; }
  clear() { this.map.clear(); }
  getItem(k: string) { return this.map.has(k) ? this.map.get(k)! : null; }
  key(i: number) { return Array.from(this.map.keys())[i] ?? null; }
  removeItem(k: string) { this.map.delete(k); }
  setItem(k: string, v: string) { this.map.set(k, String(v)); }
}

test("Wave 11: relevance fixture passes all 7 artist/song, fuzzy, generic, effect, lesson, and nonsense queries", () => {
  for (const fx of WAVE11_RELEVANCE_FIXTURE) {
    const resp = smartSearch(fx.query, { filter: fx.filter ?? "all", limit: 10 });
    if (fx.expectNoResults) {
      assert.equal(resp.results.length, 0, `Expected 0 results for "${fx.query}"`);
      assert.equal(resp.aiSuggestion, null, `Expected null aiSuggestion for "${fx.query}"`);
      assert.ok(resp.fallbackGuidance && resp.fallbackGuidance.length > 20, "Expected helpful fallbackGuidance");
      continue;
    }
    assert.ok(resp.results.length > 0, `Expected results for "${fx.query}"`);
    const topId = resp.results[0].id;
    assert.ok(
      (fx.expectedTopIds ?? []).includes(topId),
      `Query "${fx.query}" returned "${topId}", expected one of [${(fx.expectedTopIds ?? []).join(", ")}]`,
    );
    if (fx.disallowedTopIds) {
      assert.ok(!fx.disallowedTopIds.includes(topId), `Disallowed top result "${topId}" for "${fx.query}"`);
    }
    assert.ok(
      resp.results[0].reasons && resp.results[0].reasons.length > 0,
      `Expected plain-language reasons on top result for "${fx.query}"`,
    );
  }
});

test("Wave 11: every Wave 11 recipe resolves with verified devices, numeric units, listening note, compensation, and 2 editable macros", () => {
  const wave11Ids = [
    "john-mayer-gravity",
    "bruno-mars-silk-sonic-vibe",
    "jeff-buckley-grace",
    "daniel-caesar-japanese-denim",
    "audioslave-like-a-stone",
    "beatles-abbey-road-medley",
    "two-door-cinema-club-what-you-know",
    "generic-clean-fingerstyle-vocal-space",
    "generic-soft-electric-piano",
    "generic-dry-indie-drums",
    "generic-intimate-male-vocal",
    "generic-warm-picked-bass",
    "generic-airy-chorus-pad",
  ];
  for (const id of wave11Ids) {
    const rec = ALL_SMART_RECIPES.find((r) => r.id === id);
    assert.ok(rec, `Missing Wave 11 recipe ${id}`);
    const resolved = resolveRecipeChain(rec);
    assert.equal(resolved.hasUnavailable, false, `Unexpected unavailable device in ${id}`);
    assert.ok(resolved.devices.length >= 2, `Expected >=2 ordered devices in ${id}`);
    assert.ok(resolved.listeningNote.length > 15, `Missing listeningNote in ${id}`);
    assert.ok(Number.isFinite(resolved.outputCompensationDb), `Invalid outputCompensationDb in ${id}`);
    assert.equal(resolved.macros.length, 2, `Expected 2 macros in ${id}`);
    for (const slot of resolved.devices) {
      assert.ok(slot.resolvedTypeId && defaultPluginRegistry.get(slot.resolvedTypeId), `Unregistered device ${slot.resolvedTypeId}`);
      assert.ok(slot.formattedParams.length > 0, `Expected formatted numeric params for ${slot.name}`);
    }

    // Verify editing both macros changes resolved parameters cleanly within bounds
    const lo = resolveRecipeChain(rec, { macroValues: [resolved.macros[0].min, resolved.macros[1].min] });
    const hi = resolveRecipeChain(rec, { macroValues: [resolved.macros[0].max, resolved.macros[1].max] });
    assert.notDeepEqual(lo.devices.map((d) => d.params), hi.devices.map((d) => d.params), `Macros had no effect on ${id}`);
  }
});

test("Wave 11: runtime capability resolution substitutes explicitly or marks unavailable without inventing plugins", () => {
  const rec = ALL_SMART_RECIPES.find((r) => r.id === "john-mayer-gravity")!;
  const partial = new PluginRegistry();
  partial.register(defaultPluginRegistry.get("pocket.utility.gain")!);
  partial.register(defaultPluginRegistry.get("pocket.space.reverb")!);

  const devices: readonly RecipeDeviceSpec[] = [
    {
      typeId: "pocket.drive.overdrive",
      label: "Primary Overdrive",
      params: { drive: 30 },
      fallbackTypeId: "pocket.utility.gain",
      fallbackParams: { gainDb: 1.5 },
      fallbackReason: "Warm Overdrive absent; substituted Utility Gain.",
    },
    {
      typeId: "vendor.missing.plugin",
      label: "Missing Third-Party Device",
      params: { amount: 50 },
    },
  ];
  const customRec: ToneRecipe = {
    ...rec,
    chain: {
      ...rec.chain!,
      devices,
    },
  };

  const resolved = resolveRecipeChain(customRec, { registry: partial });
  assert.equal(resolved.hasSubstitutions, true);
  assert.equal(resolved.hasUnavailable, true);
  assert.equal(resolved.devices[0].status, "substituted");
  assert.equal(resolved.devices[0].resolvedTypeId, "pocket.utility.gain");
  assert.match(resolved.devices[0].substitutionReason ?? "", /substituted/i);
  assert.equal(resolved.devices[1].status, "unavailable");
  assert.equal(resolved.devices[1].resolvedTypeId, null);

  assert.throws(() => instantiateResolvedDevices(resolved, partial), /unavailable/);
  const storage = new MemoryStorage();
  assert.throws(() => saveResolvedChainAsPreset("Incomplete", resolved, storage, partial), /unavailable/);
  assert.equal(storage.length, 0);
  const fallbackOnly = resolveRecipeChain({
    ...rec, chain: { ...rec.chain!, devices: [devices[0]] },
  }, { registry: partial });
  const instances = instantiateResolvedDevices(fallbackOnly, partial);
  assert.ok(instances.every((i) => Boolean(partial.get(i.typeId))));
  assert.equal(instances[0].params.gainDb, 1.5);
  assert.equal(fallbackOnly.devices[0].name, "Utility Gain");
});

test("Wave 11: atomic apply (Replace vs Append), incompatible rejection, automation preservation, JSON round-trip, and non-overwriting preset save", () => {
  const proj = makeTestProject();
  const guitarTrack: Track = proj.tracks.find((t: Track) => t.kind === "midi" || t.kind === "chord")!;
  const existingClipCount = guitarTrack.clips.length;
  const existingPlugin = defaultPluginRegistry.createInstance("pocket.utility.gain", { params: { gainDb: 1 } });
  guitarTrack.plugins = [existingPlugin];
  guitarTrack.automation = [
    { param: "gainDb", enabled: true, points: [{ tick: 0, value: -1 }] },
    { param: `plugin:${existingPlugin.instanceId}:gainDb`, enabled: false, points: [{ tick: 0, value: 1 }] },
  ];

  // Incompatible track rejection: vocal audio chain on MIDI track must fail without mutating track
  const vocalRec = ALL_SMART_RECIPES.find((r) => r.id === "generic-intimate-male-vocal")!;
  const vocalResolved = resolveRecipeChain(vocalRec);
  const badPlan = buildTrackApplyPlan(guitarTrack, vocalResolved, "replace", { allTracks: proj.tracks });
  assert.equal(badPlan.compatible, false);
  const snapshotBefore = JSON.stringify(guitarTrack);
  assert.throws(() => applyPlanToTrack(guitarTrack, badPlan));
  assert.equal(JSON.stringify(guitarTrack), snapshotBefore, "Failed apply must leave track untouched");

  // Append mode preserves existing plugin, existing plugin automation, and clips
  const gravRec = ALL_SMART_RECIPES.find((r) => r.id === "john-mayer-gravity")!;
  const gravResolved = resolveRecipeChain(gravRec, { macroValues: [65, 50] });
  const appendPlan = buildTrackApplyPlan(guitarTrack, gravResolved, "append", { allTracks: proj.tracks });
  assert.equal(appendPlan.compatible, true);
  assert.equal(appendPlan.budgetOk, true);
  const trackForAppend = structuredClone(guitarTrack);
  applyPlanToTrack(trackForAppend, appendPlan);
  assert.equal(trackForAppend.clips.length, existingClipCount);
  assert.equal(trackForAppend.plugins?.[0].instanceId, existingPlugin.instanceId);
  assert.ok((trackForAppend.plugins?.length ?? 0) > 1);
  assert.equal(trackForAppend.automation?.length, 2, "Append must preserve existing plugin automation");

  // Replacement cannot remove an automation target, even a disabled lane.
  const blocked = buildTrackApplyPlan(guitarTrack, gravResolved, "replace", { allTracks: proj.tracks });
  assert.equal(blocked.compatible, false);
  assert.throws(() => applyPlanToTrack(guitarTrack, blocked), /automated inserts/);
  assert.equal(JSON.stringify(guitarTrack), snapshotBefore);
  proj.tracks[proj.tracks.indexOf(guitarTrack)] = trackForAppend;
  assert.deepEqual(parseProject(JSON.stringify(proj)).tracks.find((t) => t.id === guitarTrack.id)?.automation, guitarTrack.automation);
  proj.tracks[proj.tracks.indexOf(trackForAppend)] = guitarTrack;

  // On a track with only channel automation, replace preserves all lanes.
  guitarTrack.automation = guitarTrack.automation.slice(0, 1);
  const replacePlan = buildTrackApplyPlan(guitarTrack, gravResolved, "replace", { allTracks: proj.tracks });
  applyPlanToTrack(guitarTrack, replacePlan);
  assert.equal(guitarTrack.instrument, "guitar-strat-neck");
  assert.equal(guitarTrack.clips.length, existingClipCount);
  assert.equal(guitarTrack.automation?.length, 1);
  assert.equal(guitarTrack.fx?.compression, 32);
  assert.equal(guitarTrack.fx?.bypassComp, true);
  assert.equal(guitarTrack.fx?.amp, "clean-twin");
  assert.equal(guitarTrack.automation?.[0].param, "gainDb");

  // Round-trip through full project serializer & validator
  const roundTripped = parseProject(JSON.stringify(proj));
  const rtTrack = roundTripped.tracks.find((t) => t.id === guitarTrack.id)!;
  assert.equal(rtTrack.instrument, "guitar-strat-neck");
  assert.equal(rtTrack.plugins?.length, guitarTrack.plugins?.length);

  // Collision-safe preset save never overwrites existing user presets
  const storage = new MemoryStorage();
  const p1 = saveResolvedChainAsPreset("Gravity Custom", gravResolved, storage);
  const p2 = saveResolvedChainAsPreset("Gravity Custom", gravResolved, storage);
  assert.equal(p1.name, "Gravity Custom");
  assert.equal(p2.name, "Gravity Custom (2)");
  const saved = listRackPresets(storage).filter((p) => p.name.startsWith("Gravity Custom"));
  assert.equal(saved.length, 2);
});

test("Wave 11: Smart Search modal renders macros, Stop/Compare dry, Replace/Append, Save preset, and separated Effects tab safely", () => {
  const proj = makeTestProject();
  const cur = proj.tracks[0];
  const resp = runSmartSearch("John Mayer Gravity");
  const html = renderSmartSearchModal(resp, true, cur.name, null, cur.kind, {
    activeTrack: cur,
    allTracks: proj.tracks,
    applyMode: "replace",
    previewPhase: "wet",
  });
  assert.match(html, /data-filter="effect"/);
  assert.match(html, /data-ss-macro="0"/);
  assert.match(html, /data-ss-macro="1"/);
  assert.match(html, /data-act="ss-preview-stop"/);
  assert.match(html, /data-act="ss-compare-dry"/);
  assert.match(html, /data-act="ss-apply-mode" data-mode="append"/);
  assert.match(html, /data-act="ss-save-preset"/);
  assert.match(html, /Original Pocket Rehearsal interpretation/i);
  assert.match(html, /Change preview:/);
});

test("Wave 11: exact timing and authored macro defaults survive rack creation and each macro independently changes inserts", () => {
  for (const recipe of ALL_SMART_RECIPES) {
    const chain = resolveRecipeChain(recipe);
    const rack = instantiateResolvedDevices(chain);
    assert.equal(chain.hasUnavailable, false, recipe.id);
    for (const [index, device] of chain.devices.entries()) {
      assert.deepEqual(rack[index].params, device.params);
      for (const [key, value] of Object.entries(recipe.chain?.devices[index].params ?? {})) {
        assert.equal(device.params[key], value, `${recipe.id} · ${device.name} · ${key}`);
      }
      for (const param of device.formattedParams) {
        if (typeof param.value === "number") {
          assert.ok(Number.isFinite(param.value) && param.unit, `${recipe.id} · ${param.id}`);
        }
      }
    }
    for (const [i, macro] of chain.macros.entries()) {
      const at = (value: number) => resolveRecipeChain(recipe, {
        macroValues: i ? [chain.macroValues[0], value] : [value, chain.macroValues[1]],
      }).devices.map((d) => d.params);
      assert.notDeepEqual(at(macro.min), at(macro.max), `${recipe.id} · ${macro.label}`);
    }
  }
});

test("Wave 11: family-aware substitutions and runtime-incompatible devices fail safely", () => {
  const bass = ALL_SMART_RECIPES.find((r) => r.id === "generic-warm-picked-bass")!;
  const fallback = resolveRecipeChain(bass, { availableInstruments: new Set(["guitar", "bass"]) });
  assert.equal(fallback.instrumentSubstitutedFrom, "bass-picked");
  assert.equal(fallback.instrument, "bass");
  const absent = resolveRecipeChain(bass, { availableInstruments: new Set(["piano"]) });
  assert.equal(absent.instrumentResolved, false);
  assert.equal(absent.hasSubstitutions, false);
  assert.throws(() => instantiateResolvedDevices(absent));
  const gravity = ALL_SMART_RECIPES.find((r) => r.id === "john-mayer-gravity")!;
  for (const disabled of ["offlineCapable", "syncFastPath", "liveInputSafe"]) {
    const registry = new PluginRegistry();
    for (const def of defaultPluginRegistry.list()) {
      registry.register(def.typeId === "pocket.drive.overdrive"
        ? { ...def, capabilities: { ...def.capabilities, [disabled]: false } } : def);
    }
    const resolved = resolveRecipeChain(gravity, { registry, liveInput: true });
    assert.equal(resolved.devices[1].status, "unavailable");
    assert.throws(() => instantiateResolvedDevices(resolved, registry), /unavailable/);
  }
});

test("Wave 11: protected patches, registry changes, and over-budget tracks fail without partial writes", () => {
  const track = makeTestProject().tracks.at(-1)!;
  const resolved = resolveRecipeChain(ALL_SMART_RECIPES.find((r) => r.id === "john-mayer-gravity")!);
  const stale = buildTrackApplyPlan(track, resolved, "replace");
  const before = structuredClone(track);
  assert.throws(() => applyPlanToTrack(track, stale, new PluginRegistry()), /unavailable/);
  assert.deepEqual(track, before);
  track.samplerPatch = createDemoMultisamplePatch();
  const protectedTrack = structuredClone(track);
  assert.throws(() => applyPlanToTrack(track, stale), /patch/);
  assert.deepEqual(track, protectedTrack);
  applyPlanToTrack(track, buildTrackApplyPlan(track, resolved, "append"));
  assert.deepEqual(track.samplerPatch, protectedTrack.samplerPatch);
  const appended = structuredClone(track);
  const blocked = buildTrackApplyPlan(track, resolved, "append");
  assert.equal(blocked.budgetOk, false);
  assert.throws(() => applyPlanToTrack(track, blocked), /limit/);
  assert.deepEqual(track, appended);
  const allTracks = Array.from({ length: 9 }, (_, i) => ({ ...track, id: String(i) }));
  const newTrack = { ...before, id: "new" };
  const createPlan = buildTrackApplyPlan(newTrack, resolved, "replace", { allTracks });
  assert.equal(createPlan.budgetOk, false);
  assert.throws(() => applyPlanToTrack(newTrack, createPlan), /Project FX budget/);
});

test("Wave 11: vocal insert replacement preserves recordings, input levels, arm state and neighboring channels", () => {
  const project = makeTestProject();
  const untouched = structuredClone(project.tracks);
  const vocal: Track = {
    ...project.tracks.at(-1)!, kind: "audio", instrument: "audio", id: "singer", armed: false, inputTrimDb: -7,
    clips: [{ id: "line", kind: "audio", startTick: 0, lengthTicks: 960, offsetSeconds: 0.5, audioId: "take-source" }],
  };
  project.tracks.push(vocal);
  const recipe = ALL_SMART_RECIPES.find((r) => r.id === "generic-intimate-male-vocal")!;
  applyPlanToTrack(vocal, buildTrackApplyPlan(vocal, resolveRecipeChain(recipe), "replace", { allTracks: project.tracks }));
  assert.deepEqual(project.tracks.slice(0, -1), untouched);
  const reopened = parseProject(JSON.stringify(project)).tracks.at(-1)!;
  assert.deepEqual(reopened.clips, vocal.clips);
  assert.equal(reopened.inputTrimDb, -7);
  assert.equal(reopened.armed, false);
});

test("Wave 11: truncation collisions and a full preset library never overwrite earlier racks", () => {
  const storage = new MemoryStorage();
  const chain = resolveRecipeChain(ALL_SMART_RECIPES[0], { macroValues: [88, 72] });
  const first = saveResolvedChainAsPreset("X".repeat(80), chain, storage);
  const second = saveResolvedChainAsPreset("x".repeat(80), chain, storage);
  assert.match(second.name, / \(2\)$/);
  assert.deepEqual(listRackPresets(storage).find((p) => p.id === first.id), first);
  assert.equal(first.slots[1].params.drive, chain.devices[1].params.drive);
  const rackPresets = Array.from({ length: MAX_PRESETS }, (_, i) => ({ ...first, id: String(i), name: String(i) }));
  const full = JSON.stringify({ version: 1, devicePresets: [], rackPresets });
  storage.setItem(PLUGIN_PRESETS_STORAGE_KEY, full);
  assert.throws(() => saveResolvedChainAsPreset("Extra", chain, storage), /full/);
  assert.equal(storage.getItem(PLUGIN_PRESETS_STORAGE_KEY), full);
});
