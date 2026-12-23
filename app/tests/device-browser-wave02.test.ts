import test from "node:test";
import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";

import {
  buildDeviceCatalog,
  countInstalledIds,
  createInitialDeviceBrowserState,
  DEVICE_BROWSER_PREFS_KEY,
  evaluateDeviceCompatibility,
  filterDeviceEntries,
  hasActiveDeviceFilters,
  LEGACY_SOUND_PREFS_KEY,
  loadDeviceBrowserPrefs,
  recordRecentDeviceId,
  resetDeviceBrowserFilters,
  saveDeviceBrowserPrefs,
  toggleFavoriteDeviceId,
  type DeviceBrowserEntry,
} from "../src/studio/deviceBrowser.ts";
import { renderDeviceBrowser } from "../src/studio/deviceBrowserUi.ts";
import { buildInstrumentPreviewPhrase } from "../src/audio/devicePreview.ts";
import { defaultPluginRegistry, LEGACY_CHANNEL_STRIP_TYPE_ID, GAIN_DEVICE_TYPE_ID, DRIVE_DEVICE_TYPE_ID, DELAY_DEVICE_TYPE_ID } from "../src/audio/plugin/index.ts";
import { runSmartSearch } from "../src/studio/smartSearch/engine.ts";

test("Wave 02: Unified catalog exposes real devices without inflating counts with aliases or presets", () => {
  const { entries, stats } = buildDeviceCatalog();

  assert.equal(stats.instrumentCount, 91, "All 91 built-in instruments present");
  const registeredEffects = defaultPluginRegistry.list().filter((d) => !d.metadataOnly && d.kind !== "instrument").length;
  assert.equal(stats.effectCount, registeredEffects, "Every real registered insert effect appears exactly once");
  assert.equal(stats.totalDevices, 91 + registeredEffects, "Base device count is instruments + effects only (no aliases/presets)");
  assert.equal(stats.presetCount, 68, "60 tone recipes + 8 channel FX presets");
  assert.equal(entries.length, 91 + registeredEffects + 68);

  const ids = new Set(entries.map((e) => e.id));
  assert.equal(ids.size, entries.length, "All device & preset IDs are unique");
  assert.ok(ids.has(GAIN_DEVICE_TYPE_ID), "Utility Gain plugin is registered in Device Browser");
  assert.ok(!ids.has(LEGACY_CHANNEL_STRIP_TYPE_ID), "Legacy metadata bridge is excluded from addable effects");
  assert.ok(!ids.has("guitar-steel"), "Alias guitar-steel is not duplicated as a separate device");

  const gainEntry = entries.find((e) => e.id === GAIN_DEVICE_TYPE_ID)!;
  assert.equal(gainEntry.kind, "effect");
  assert.equal(gainEntry.family, "Utility");
  assert.equal(gainEntry.manufacturer, "Pocket Rehearsal");
  assert.equal(gainEntry.availability, "installed");
});

test("Wave 02: Musician phrases, filters, empty state, and John Mayer Gravity contract all work", () => {
  const { entries } = buildDeviceCatalog();
  const base = createInitialDeviceBrowserState();

  const fingerstyle = filterDeviceEntries(entries, { ...base, query: "clean fingerstyle" });
  assert.ok(fingerstyle.some((e) => e.id === "guitar" || e.id === "guitar-nylon" || e.id === "guitar-clean"));

  const softEp = filterDeviceEntries(entries, { ...base, query: "soft electric piano" });
  assert.ok(softEp.some((e) => e.id === "epiano" || e.id === "epiano-suitcase" || e.id === "wurlitzer"));

  const roomRev = filterDeviceEntries(entries, { ...base, query: "room reverb" });
  assert.ok(roomRev.some((e) => e.id === "fx-preset:ambient-wash" || e.id === "fx-preset:clean-guitar"));

  const warmBass = filterDeviceEntries(entries, { ...base, query: "warm bass" });
  assert.ok(warmBass.some((e) => e.id === "bass" || e.id === "bass-pbass" || e.id === "bass-upright"));

  const gainHits = filterDeviceEntries(entries, { ...base, query: "utility gain" });
  assert.equal(gainHits[0]?.id, GAIN_DEVICE_TYPE_ID);

  const feltHits = filterDeviceEntries(entries, { ...base, query: "felt" });
  assert.equal(feltHits[0]?.id, "piano-felt", "Exact instrument match ranks first for legacy felt query");

  const effectsOnly = filterDeviceEntries(entries, { ...base, kind: "effect" });
  const expectedFx = defaultPluginRegistry.list().filter((d) => !d.metadataOnly && d.kind !== "instrument").length;
  assert.equal(effectsOnly.length, expectedFx);
  const effectIds = new Set(effectsOnly.map((e) => e.id));
  assert.ok(effectIds.has(GAIN_DEVICE_TYPE_ID));
  assert.ok(effectIds.has(DRIVE_DEVICE_TYPE_ID));
  assert.ok(effectIds.has(DELAY_DEVICE_TYPE_ID));

  const empty = filterDeviceEntries(entries, { ...base, query: "zzqnvvkx-no-such-device" });
  assert.equal(empty.length, 0);

  const dirty = { ...base, kind: "effect" as const, query: "gain", favoritesOnly: true };
  assert.equal(hasActiveDeviceFilters(dirty), true);
  const reset = resetDeviceBrowserFilters(dirty);
  assert.equal(hasActiveDeviceFilters(reset), false);

  // Verify original Smart Search John Mayer Gravity contract remains intact
  const gravity = runSmartSearch("John Mayer Gravity");
  assert.equal(gravity.results[0]?.id, "recipe:john-mayer-gravity");
  assert.equal(gravity.aiSuggestion, null);
});

test("Wave 02: Versioned local persistence migrates v1, handles removed devices and corrupt storage", () => {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, v); },
  };

  // Legacy v1 migration
  store.set(LEGACY_SOUND_PREFS_KEY, JSON.stringify({
    favorites: ["piano-felt", "removed-synth-99"],
    recentIds: ["guitar-strat-neck", "removed-fx-42"],
  }));
  const migrated = loadDeviceBrowserPrefs(mockStorage);
  assert.equal(migrated.version, 2);
  assert.deepEqual(migrated.favorites, ["piano-felt", "removed-synth-99"]);
  assert.deepEqual(migrated.recentIds, ["guitar-strat-neck", "removed-fx-42"]);

  // Installed count ignores removed IDs without crashing
  const { entries } = buildDeviceCatalog();
  assert.equal(countInstalledIds(migrated.favorites, entries), 1);
  assert.equal(countInstalledIds(migrated.recentIds, entries), 1);

  // Save v2 & reload
  const nextFavs = toggleFavoriteDeviceId(migrated.favorites, GAIN_DEVICE_TYPE_ID);
  const nextRecents = recordRecentDeviceId(migrated.recentIds, GAIN_DEVICE_TYPE_ID);
  assert.equal(saveDeviceBrowserPrefs({ favorites: nextFavs, recentIds: nextRecents }, mockStorage), true);
  assert.ok(store.has(DEVICE_BROWSER_PREFS_KEY));

  const reloaded = loadDeviceBrowserPrefs(mockStorage);
  assert.ok(reloaded.favorites.includes(GAIN_DEVICE_TYPE_ID));
  assert.equal(reloaded.recentIds[0], GAIN_DEVICE_TYPE_ID);

  // Corrupt JSON does not throw
  store.set(DEVICE_BROWSER_PREFS_KEY, "{broken-json");
  const safe = loadDeviceBrowserPrefs(mockStorage);
  assert.deepEqual(safe.favorites, []);
  assert.deepEqual(safe.recentIds, []);
});

test("Wave 02: Compatibility rules reject wrong-kind destinations and allow effects on all tracks", () => {
  const { entries } = buildDeviceCatalog();
  const guitar = entries.find((e) => e.id === "guitar")!;
  const drums = entries.find((e) => e.id === "drums")!;
  const gain = entries.find((e) => e.id === GAIN_DEVICE_TYPE_ID)!;

  // Instrument on audio track -> rejected with clear reason
  const guitarOnAudio = evaluateDeviceCompatibility(guitar, "audio", "Vocal Mic");
  assert.equal(guitarOnAudio.compatible, false);
  assert.equal(guitarOnAudio.canAddNewTrack, true);
  assert.match(guitarOnAudio.reason ?? "", /Audio track/i);

  // Melodic instrument on drum track -> rejected
  const guitarOnDrum = evaluateDeviceCompatibility(guitar, "drum", "Kit");
  assert.equal(guitarOnDrum.compatible, false);
  assert.match(guitarOnDrum.reason ?? "", /Drum track/i);

  // Drum kit on midi track -> rejected
  const drumsOnMidi = evaluateDeviceCompatibility(drums, "midi", "Keys");
  assert.equal(drumsOnMidi.compatible, false);
  assert.match(drumsOnMidi.reason ?? "", /Drum track/i);

  // Melodic instrument on midi/chord track -> compatible Replace
  assert.equal(evaluateDeviceCompatibility(guitar, "midi", "Lead").compatible, true);
  assert.equal(evaluateDeviceCompatibility(guitar, "chord", "Chords").compatible, true);

  // Audio effect (Utility Gain) -> compatible Add FX on every track kind, never standalone new track
  for (const kind of ["midi", "chord", "drum", "audio"] as const) {
    const res = evaluateDeviceCompatibility(gain, kind, "Track 1");
    assert.equal(res.compatible, true, `Gain should be compatible with ${kind}`);
    assert.equal(res.primaryAction, "add-effect");
    assert.equal(res.canAddNewTrack, false);
  }
});

test("Wave 02: Split-view UI renders non-color state indicators, escapes XSS, and exposes register-aware preview phrases", () => {
  const { entries, stats } = buildDeviceCatalog();
  const state = {
    ...createInitialDeviceBrowserState({ favorites: ["piano-felt"] }),
    selectedId: GAIN_DEVICE_TYPE_ID,
    playingId: GAIN_DEVICE_TYPE_ID,
    playingPhase: "wet" as const,
  };
  const { html } = renderDeviceBrowser(
    entries,
    stats,
    state,
    [{ id: "t1", name: "<script>alert(1)</script> Audio", kind: "audio", instrument: "audio" }],
    "t1",
  );

  assert.ok(!html.includes("<script>alert(1)</script>"), "Hostile track name must be escaped");
  assert.match(html, /class="sb-split"/);
  assert.match(html, /class="sb-detail-pane"/);
  const expectedTotal = 91 + defaultPluginRegistry.list().filter((d) => !d.metadataOnly && d.kind !== "instrument").length;
  assert.match(html, new RegExp(`${expectedTotal} devices · 68 presets`));
  assert.match(html, /Playing · Wet/);
  assert.match(html, /data-act="db-stop-preview"/);
  assert.match(html, /draggable="true"/);

  // Preview phrases use sensible registers
  const bassPhrase = buildInstrumentPreviewPhrase("bass-upright");
  assert.ok(bassPhrase.notes.every((n) => n.pitch >= 36 && n.pitch <= 52), "Bass preview stays in bass register");
  const drumPhrase = buildInstrumentPreviewPhrase("drums");
  assert.equal(drumPhrase.isDrum, true);
});

test("Wave 02: Search profiling stays fast on real catalog and 5,000-entry synthetic list", () => {
  const { entries } = buildDeviceCatalog();
  const base = createInitialDeviceBrowserState();
  const queries = ["clean fingerstyle", "soft electric piano", "room reverb", "warm bass", "utility gain", "felt"];

  const tReal0 = performance.now();
  for (let r = 0; r < 20; r++) {
    for (const q of queries) {
      filterDeviceEntries(entries, { ...base, query: q });
    }
  }
  const realAvgMs = (performance.now() - tReal0) / (20 * queries.length);
  assert.ok(realAvgMs < 5, `Real catalog avg search should be < 5ms, got ${realAvgMs.toFixed(3)}ms`);

  // Build 5,000 synthetic entries
  const large: DeviceBrowserEntry[] = [];
  for (let i = 0; i < 5000; i++) {
    const src = entries[i % entries.length];
    large.push({
      ...src,
      id: `${src.id}-syn-${i}`,
      label: `${src.label} ${i}`,
      normalizedLabel: `${src.normalizedLabel} ${i}`,
      searchHaystack: `${src.searchHaystack} syn-${i}`,
    });
  }

  const tLarge0 = performance.now();
  for (const q of queries) {
    const hits = filterDeviceEntries(large, { ...base, query: q });
    assert.ok(hits.length > 0);
  }
  const largeAvgMs = (performance.now() - tLarge0) / queries.length;
  assert.ok(largeAvgMs < 25, `5,000-entry avg search should be < 25ms, got ${largeAvgMs.toFixed(3)}ms`);
});
