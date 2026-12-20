import test from "node:test";
import assert from "node:assert/strict";
import { IDBFactory } from "fake-indexeddb";
import { IndexedDbProjectStore, MemoryProjectStore, type RecoverySnapshot } from "../src/storage/db.ts";
import { newProject, parseProject } from "../src/storage/project.ts";
import { ProjectWriteQueue } from "../src/studio/sessionManager.ts";

function draft(revision: number, savedAt = 10, updatedAt = savedAt + revision): RecoverySnapshot {
  const project = newProject("song", "Draft " + revision);
  return {
    version: 1, project, projectId: project.id, projectName: project.name,
    savedAt, updatedAt, revision, stars: ["clip"], songbookRaw: '{"notes":"verse"}',
  };
}

test("a debounce firing behind explicit Save cannot resurrect a saved revision", async () => {
  const db = new MemoryProjectStore();
  const queue = new ProjectWriteQueue(db);
  const first = draft(8);
  queue.scheduleRecovery(first);
  const save = queue.enqueueSave(first);
  const flush = queue.flushRecovery();
  assert.ok((await save).saved);
  assert.equal(await flush, false);
  assert.deepEqual(await db.listRecoveries(), []);

  // A newly opened editor may reuse the project ID but starts at revision zero.
  queue.beginSession();
  const reopened = draft(1, 20);
  queue.scheduleRecovery(reopened);
  assert.ok(await queue.flushRecovery());
  assert.deepEqual(await db.loadRecovery("song"), reopened);
  assert.ok((await queue.enqueueSave(reopened)).saved);
  assert.deepEqual(await db.load("song"), reopened.project);
  assert.deepEqual(await db.listRecoveries(), []);
});

test("a failed Save leaves recovery available, and the next save protects newer edits", async () => {
  const db = new MemoryProjectStore();
  const queue = new ProjectWriteQueue(db);
  const first = draft(1);
  const normalSave = db.save.bind(db);
  db.save = async () => { throw Error("Quota exceeded"); };
  queue.scheduleRecovery(first);
  const rejected = assert.rejects(queue.enqueueSave(first), /Quota/);
  assert.ok(await queue.flushRecovery());
  await rejected;
  assert.deepEqual(await db.loadRecovery("song"), first);
  db.save = normalSave;
  const second = draft(2);
  queue.scheduleRecovery(second);
  const save = queue.enqueueSave(first);
  assert.ok(await queue.flushRecovery());
  await save;
  assert.deepEqual(await db.load("song"), first.project);
  assert.deepEqual(await db.loadRecovery("song"), second);
});

for (const db of [new MemoryProjectStore(), new IndexedDbProjectStore({ factory: new IDBFactory() })]) {
  test(db.constructor.name + " protects a newer draft from stale save and discard actions", async () => {
    const queue = new ProjectWriteQueue(db);
    const first = draft(7);
    queue.scheduleRecovery(first);
    await queue.flushRecovery();
    const later = draft(1, 30);
    await db.saveRecovery(later);
    await db.saveRecovery(first);
    await queue.enqueueSave(first);
    await db.removeRecovery("song", first);
    await assert.rejects(db.saveRecovery({ ...later, projectId: "other" }), /Invalid recovery/);
    assert.deepEqual(await db.listRecoveries(), [later]);
    await db.removeRecovery("song", later);
    assert.deepEqual(await db.listRecoveries(), []);
    db.close();
  });
}

test("legacy JSON records and recovery-only discarded takes retain their source audio", async () => {
  const factory = new IDBFactory();
  const db = new IndexedDbProjectStore({ factory, dbName: "legacy" });
  const rec = draft(1);
  rec.project.tracks.push({
    id: "track", name: "Vocal", kind: "audio", instrument: "audio", gainDb: 0, pan: 0,
    mute: false, solo: false, clips: [{ kind: "audio", id: "clip", audioId: "take",
      lengthTicks: 480, startTick: 0, offsetSeconds: 0, discarded: true }],
  });
  await db.putAudio("take", new Uint8Array([1, 2, 3]).buffer, "audio/wav");
  const raw = await new Promise<IDBDatabase>((resolve, reject) => {
    const req = factory.open("legacy");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  const legacy = { ...rec.project, version: 1, mode: "minor", bpm: 110 };
  const tx = raw.transaction("projects", "readwrite");
  tx.objectStore("projects").put({ id: "song", data: JSON.stringify(legacy) });
  tx.objectStore("projects").put({ id: "wrong-key", data: legacy });
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  });
  raw.close();
  await assert.rejects(db.load("wrong-key"), /storage key/);
  await db.remove("wrong-key");
  assert.equal(parseProject(legacy).mode, "minor");
  assert.equal((await db.load("song"))?.mode, "minor");
  assert.equal(await db.deleteAudioIfUnreferenced("take"), false);
  await db.saveRecovery(rec);
  await db.remove("song");
  assert.equal(await db.deleteAudioIfUnreferenced("take"), false);
  await db.removeRecovery("song", rec);
  assert.equal(await db.deleteAudioIfUnreferenced("take"), true);
  assert.equal(await db.deleteAudioIfUnreferenced("take"), false);
  db.close();
});
