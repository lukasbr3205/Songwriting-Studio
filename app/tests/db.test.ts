import test from "node:test";
import assert from "node:assert/strict";
import { IDBFactory } from "fake-indexeddb";
import { IndexedDbProjectStore, MemoryProjectStore, type ProjectStore } from "../src/storage/db.ts";
import { newProject, PPQ, ProjectValidationError, type Project } from "../src/storage/project.ts";

const sample = (id = "song-1"): Project => ({
  ...newProject(id, "My Song"), key: "Eb", mode: "minor",
  tempoMap: [{ tick: 0, bpm: 92 }, { tick: 7680, bpm: 110 }],
  timeSignatures: [{ tick: 0, numerator: 4, denominator: 4 }, { tick: 3840, numerator: 3, denominator: 4 }],
  tracks: [
    { id: "t1", name: "Chords", kind: "chord", instrument: "pad", color: "#ff8855", gainDb: -4.5, pan: -0.2, mute: false, solo: false,
      clips: [{ kind: "chord", id: "c1", startTick: 0, lengthTicks: PPQ * 8, chords: [{ tick: 0, durationTicks: PPQ * 4, symbol: "Ebm7" }, { tick: PPQ * 4, durationTicks: PPQ * 4, symbol: "Cb" }] }] },
    { id: "t2", name: "Vocal take", kind: "audio", instrument: "audio", gainDb: 0, pan: 0, mute: false, solo: false,
      clips: [{ kind: "audio", id: "c2", startTick: 0, lengthTicks: PPQ * 8, audioId: "take-1", offsetSeconds: 0.25 }] },
  ],
});

test("save → close → reopen on a fresh store instance → load returns the identical project", async () => {
  const factory = new IDBFactory();
  const first = new IndexedDbProjectStore({ factory, dbName: "t1", now: () => 1000 });
  await first.save(sample());
  first.close();

  const reopened = new IndexedDbProjectStore({ factory, dbName: "t1" });   // new connection, as after a page reload
  assert.deepEqual(await reopened.load("song-1"), sample());
  assert.deepEqual(await reopened.list(), [{ id: "song-1", name: "My Song", updatedAt: 1000 }]);
  assert.equal(await reopened.load("nope"), undefined);
  reopened.close();
});
test("saving again updates in place; list is newest first; remove deletes", async () => {
  const factory = new IDBFactory();
  let clock = 1;
  const s = new IndexedDbProjectStore({ factory, dbName: "t2", now: () => clock++ });
  await s.save(sample("a")); await s.save(sample("b"));
  const edited = sample("a"); edited.name = "Renamed"; edited.tempoMap = [{ tick: 0, bpm: 140 }];
  await s.save(edited);
  assert.deepEqual((await s.list()).map((x) => x.id), ["a", "b"]);
  assert.equal((await s.load("a"))!.name, "Renamed");
  assert.equal((await s.load("a"))!.tempoMap[0].bpm, 140);
  await s.remove("b");
  assert.deepEqual((await s.list()).map((x) => x.id), ["a"]);
  s.close();
});
test("invalid projects are refused before anything is written", async () => {
  const s = new IndexedDbProjectStore({ factory: new IDBFactory(), dbName: "t3" });
  const bad = sample(); bad.tracks[0].gainDb = 99;
  await assert.rejects(s.save(bad), (e: Error) => e instanceof ProjectValidationError && /gainDb/.test(e.message));
  assert.deepEqual(await s.list(), []);
  s.close();
});
test("a stored v1 record migrates when opened", async () => {
  const factory = new IDBFactory();
  const s = new IndexedDbProjectStore({ factory, dbName: "t4" });
  await s.list();                                           // creates the schema
  const raw = await new Promise<IDBDatabase>((res, rej) => { const r = factory.open("t4"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const v1 = { version: 1, id: "old", name: "Old song", bpm: 101, key: "A", ppq: 480, tracks: [] };
  const tx = raw.transaction("projects", "readwrite");
  tx.objectStore("projects").put({ id: "old", name: "Old song", updatedAt: 5, data: v1 });
  await new Promise<void>((res, rej) => { tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); });
  raw.close();
  const p = (await s.load("old"))!;
  assert.equal(p.version, 2);
  assert.deepEqual(p.tempoMap, [{ tick: 0, bpm: 101 }]);
  s.close();
});
test("a corrupted stored record gives an actionable error instead of crashing the app", async () => {
  const factory = new IDBFactory();
  const s = new IndexedDbProjectStore({ factory, dbName: "t5" });
  await s.list();
  const raw = await new Promise<IDBDatabase>((res, rej) => { const r = factory.open("t5"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const tx = raw.transaction("projects", "readwrite");
  tx.objectStore("projects").put({ id: "broken", name: "Broken", updatedAt: 1, data: { version: 2, id: "broken" } });
  await new Promise<void>((res) => { tx.oncomplete = () => res(); });
  raw.close();
  await assert.rejects(s.load("broken"), /Stored project "broken" could not be opened\. Invalid project/);
  s.close();
});
test("recordings are stored separately by id and survive reopen byte-for-byte", async () => {
  const factory = new IDBFactory();
  const bytes = new Uint8Array([1, 2, 3, 250, 251, 252]).buffer;
  const a = new IndexedDbProjectStore({ factory, dbName: "t6" });
  await a.putAudio("take-1", bytes, "audio/webm");
  a.close();
  const b = new IndexedDbProjectStore({ factory, dbName: "t6" });
  const got = (await b.getAudio("take-1"))!;
  assert.equal(got.mime, "audio/webm");
  assert.deepEqual([...new Uint8Array(got.data)], [1, 2, 3, 250, 251, 252]);
  assert.equal(await b.getAudio("missing"), undefined);
  b.close();
});
test("two projects in separate databases do not interfere", async () => {
  const factory = new IDBFactory();
  const a = new IndexedDbProjectStore({ factory, dbName: "x" }), b = new IndexedDbProjectStore({ factory, dbName: "y" });
  await a.save(sample("one"));
  assert.deepEqual(await b.list(), []);
  a.close(); b.close();
});
test("MemoryProjectStore honours the same contract", async () => {
  const s: ProjectStore = new MemoryProjectStore(() => 7);
  await s.save(sample());
  const loaded = (await s.load("song-1"))!;
  assert.deepEqual(loaded, sample());
  loaded.name = "mutated";                                  // callers cannot corrupt the stored copy
  assert.equal((await s.load("song-1"))!.name, "My Song");
  await s.putAudio("a", new Uint8Array([9]).buffer, "audio/wav");
  assert.equal((await s.getAudio("a"))!.mime, "audio/wav");
  await s.remove("song-1");
  assert.deepEqual(await s.list(), []);
});
test("constructing without IndexedDB fails with a clear message", () => {
  assert.throws(() => new IndexedDbProjectStore({}), /IndexedDB is not available/);
});
