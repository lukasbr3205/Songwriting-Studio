import test from "node:test";
import assert from "node:assert/strict";
import { IDBFactory } from "fake-indexeddb";
import { createBackup, restoreBackup } from "../src/storage/backup.ts";
import { IndexedDbProjectStore, MemoryProjectStore } from "../src/storage/db.ts";
import { MAX_TRACK_PLUGINS, newProject, parseProject, validateProject, type PluginInstance } from "../src/storage/project.ts";
import { defaultPluginRegistry, GAIN_DEVICE_DEFINITION, GAIN_DEVICE_TYPE_ID } from "../src/audio/plugin/index.ts";

function song(...plugins: PluginInstance[]) {
  const project = newProject("device-state");
  project.tracks.push({
    name: "Keys", id: "keys", kind: "midi", instrument: "piano", clips: [],
    gainDb: 0, pan: 0, solo: false, mute: false, plugins,
  });
  return project;
}

function device(instanceId: string, typeId = "example.future.processor"): PluginInstance {
  return {
    instanceId, typeId, stateVersion: 2, bypass: false, label: "Future device",
    params: JSON.parse('{"gainDb":"auto","constructor":42,"__proto__":"data","sync":true}'),
    assets: [{ role: "audio", id: "impulse" }, { role: "preset", id: "mono" }],
  };
}

test("unknown and newer device state survives JSON, IndexedDB, recovery and portable restoration", async () => {
  const db = new IndexedDbProjectStore({ factory: new IDBFactory() });
  const project = song(device("unknown"), device("future", GAIN_DEVICE_TYPE_ID));
  const original = project.tracks[0].plugins!;
  assert.deepEqual(parseProject(JSON.stringify(project)).tracks[0].plugins, original);
  await db.save(project);
  await db.saveRecovery({
    version: 1, revision: 1, savedAt: 1, updatedAt: 2, projectId: project.id, projectName: project.name, project,
  });
  assert.deepEqual((await db.load(project.id))?.tracks[0].plugins, original);
  assert.deepEqual((await db.loadRecovery(project.id))?.project.tracks[0].plugins, original);
  await assert.rejects(createBackup(project, db), /recording is missing/);
  await db.putAudio("impulse", new Uint8Array([3, 1, 4]).buffer, "audio/wav");
  const archive = await createBackup(project, db);
  await db.remove(project.id);
  assert.equal(await db.deleteAudioIfUnreferenced("impulse"), false, "recovery retains device audio");
  await db.removeRecovery(project.id);
  assert.equal(await db.deleteAudioIfUnreferenced("impulse"), true);
  db.close();

  const destination = new MemoryProjectStore();
  const restored = await restoreBackup(archive, destination);
  const plugins = (await destination.load(restored.project.id))!.tracks[0].plugins!;
  const newId = plugins[0].assets![0].id;
  assert.notEqual(newId, "impulse");
  assert.deepEqual(plugins, original.map(p => ({ ...p, assets: [{ role: "audio", id: newId }, p.assets![1]] })));
  assert.deepEqual(new Uint8Array((await destination.getAudio(newId))!.data), new Uint8Array([3, 1, 4]));
});

test("unmigratable older device state is preserved and declared migrations are applied once", () => {
  const older = device("a", "example.previous.gain");
  const migratable = device("b", "example.migrated.gain");
  defaultPluginRegistry.register({ ...GAIN_DEVICE_DEFINITION, typeId: older.typeId, version: 3 });
  let count = 0;
  defaultPluginRegistry.register({
    ...GAIN_DEVICE_DEFINITION, typeId: migratable.typeId, version: 3,
    migrateState: () => { count++; return { gainDb: -6 }; },
  });
  const result = parseProject(parseProject(song(older, migratable))).tracks[0].plugins!;
  assert.deepEqual(result[0], older);
  assert.deepEqual(result[1], { ...migratable, stateVersion: 3, params: { gainDb: -6 } });
  assert.equal(count, 1);
  const broken = device("c", "example.broken.gain");
  defaultPluginRegistry.register({
    ...GAIN_DEVICE_DEFINITION, typeId: broken.typeId, version: 3,
    migrateState: () => { throw Error("Unsupported state"); },
  });
  assert.equal(validateProject(song(broken)).ok, false);
  assert.throws(() => parseProject(song(broken)), /device state cannot be migrated/);
});

test("opaque parameters are bounded by UTF-8 JSON bytes as well as key count, type and length", () => {
  const p = device("bounded");
  const accepts = (params: unknown) => validateProject(song({ ...p, params: params as PluginInstance["params"] })).ok;
  const fill = (count: number, value: string) => Object.fromEntries(Array.from({length: count}, (_, i) => [i, value]));
  assert.equal(accepts(fill(7, "x".repeat(4096))), true);
  assert.equal(accepts(fill(8, "x".repeat(4096))), false, "include keys and JSON overhead");
  assert.equal(accepts(fill(3, "音".repeat(4096))), false);
  assert.equal(accepts(fill(2, "\0".repeat(4096))), false);
  assert.equal(accepts(fill(129, "x")), false);
  for (const bad of [new Date(), new Map(), {nested: []}, {x: Infinity}, {x: null}, {["x".repeat(65)]: true}, {x: "a".repeat(4097)}]) {
    assert.equal(accepts(bad), false);
  }
  const full = Array.from({length: MAX_TRACK_PLUGINS}, (_, i) => device(String(i)));
  assert.equal(validateProject(song(...full)).ok, true);
  assert.equal(validateProject(song(...full, p)).ok, false);
});
