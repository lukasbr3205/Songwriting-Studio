import { takeTrack } from "../src/studio/recording.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { defaultPluginRegistry, GAIN_DEVICE_TYPE_ID, DELAY_DEVICE_TYPE_ID } from "../src/audio/plugin/index.ts";
import { makePluginAutomationParam, newProject, parsePluginAutomationParam, parseProject, validateProject, type PluginInstance } from "../src/storage/project.ts";
import { listTrackAutomationParams } from "../src/studio/automationUi.ts";

function automatedSong(plugin: PluginInstance, paramId: string, value: number) {
  const project = newProject("insert-automation");
  project.tracks.push({
    name: "Keys", id: "keys", kind: "midi", instrument: "piano", clips: [],
    gainDb: 0, pan: 0, solo: false, mute: false, plugins: [plugin],
    automation: [{ param: makePluginAutomationParam(plugin.instanceId, paramId), points: [{ tick: 0, value }] }],
  });
  return project;
}

test("Insert automation must target a supported numeric parameter on its own track", () => {
  const gain = defaultPluginRegistry.createInstance(GAIN_DEVICE_TYPE_ID, { instanceId: "take:one" });
  const echo = defaultPluginRegistry.createInstance(DELAY_DEVICE_TYPE_ID);
  const song = automatedSong(gain, "gainDb", 12);
  const lane = song.tracks[0]!.automation![0]!;
  assert.deepEqual(parsePluginAutomationParam(lane.param), { instanceId: gain.instanceId, paramId: "gainDb" });
  assert.equal(validateProject(song).ok, true);
  assert.equal(validateProject(automatedSong(gain, "gainDb", 13)).ok, false);
  assert.equal(validateProject(automatedSong(gain, "typo", 0)).ok, false);
  assert.equal(validateProject(automatedSong(echo, "timeMs", 240)).ok, false);
  song.tracks[0]!.automation!.push(lane);
  assert.equal(validateProject(song).ok, false);
  song.tracks[0]!.automation!.pop();
  song.tracks.push({ ...song.tracks[0]!, id: "other", automation: [] });
  song.tracks[0]!.plugins = [];
  assert.equal(validateProject(song).ok, false);
});

test("Missing and newer inserts retain opaque curves without exposing incompatible controls", () => {
  const gain = defaultPluginRegistry.createInstance(GAIN_DEVICE_TYPE_ID);
  for (const typeId of [gain.typeId, "other.future.device"]) {
    const device = { ...gain, typeId, stateVersion: gain.stateVersion + 1, params: { gainDb: "auto", extra: true } };
    const song = automatedSong(device, "gainDb", 77);
    const track = parseProject(JSON.stringify(song)).tracks[0]!;
    assert.deepEqual(track.plugins, [device]);
    assert.deepEqual(track.automation, song.tracks[0]!.automation);
    assert.equal(listTrackAutomationParams(track).some(m => m.isPlugin), false);
    assert.equal(validateProject(automatedSong(device, "gainDb", 1_000_001)).ok, false);
  }
});

test("All numeric automation controls in an eight-Echo rack can be saved together", () => {
  const echo = defaultPluginRegistry.createInstance(DELAY_DEVICE_TYPE_ID);
  const song = automatedSong(echo, "inputDb", 0);
  const track = song.tracks[0]!;
  track.plugins = Array.from({length: 8}, (_, i) => ({ ...echo, instanceId: "echo-" + i }));
  track.automation = listTrackAutomationParams(track).map(({ param, min }) => ({
    param, points: [{ tick: 0, value: min }],
  }));
  assert.equal(track.automation.length, 36);
  assert.deepEqual(parseProject(JSON.stringify(song)).tracks[0]!.automation, track.automation);
});

test("A full insert budget still allows a dry take without extra devices", () => {
  const song = automatedSong(defaultPluginRegistry.createInstance(GAIN_DEVICE_TYPE_ID), "gainDb", 1);
  const source = song.tracks[0]!;
  source.plugins = Array.from({ length: 8 }, () => defaultPluginRegistry.createInstance(GAIN_DEVICE_TYPE_ID));
  song.tracks = Array.from({ length: 6 }, (_, i) => ({ ...source, id: "track-" + i }));
  const take = takeTrack(song, 0, 2, "Overdub", "dry", undefined, source);
  assert.equal(take.plugins, undefined);
  assert.equal(take.clips[0]?.kind, "audio");
  song.tracks.pop();
  const copy = takeTrack(song, 0, 2, "Overdub", "dry", undefined, source);
  assert.equal(copy.plugins?.length, 8);
  assert.notEqual(copy.plugins?.[0]?.instanceId, source.plugins[0]?.instanceId);
  assert.equal(copy.automation, undefined);
});
