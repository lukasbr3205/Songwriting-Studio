import test from "node:test";
import assert from "node:assert/strict";
import { IDBFactory } from "fake-indexeddb";
import { createBackup, restoreBackup } from "../src/storage/backup.ts";
import { IndexedDbProjectStore, MemoryProjectStore } from "../src/storage/db.ts";
import { newProject, type AudioClip } from "../src/storage/project.ts";

const song = () => {
  const p = newProject("original", "Demo ♫");
  p.tracks.push({
    id: "comp", kind: "audio", name: "Comp", instrument: "audio", mute: false,
    solo: false, gainDb: 0, pan: 0, fx: { reverb: 12 },
    clips: ["a", "b", "a"].map((audioId, i) => ({
      kind: "audio", id: "c" + i, audioId, offsetSeconds: i / 2, startTick: 480 * i, lengthTicks: 480,
    })),
  });
  return p;
};

const book = {
  cursor: 0,
  entries: [{
    kind: "Verse", title: "Verse 1", body: "地平線",
    history: [{ kind: "Verse", title: "Verse 1", body: "Earlier draft", at: 12345678 }],
  }],
};
const first = new Uint8Array([0, 1, 2, 3, 250, 255]).buffer;
const second = new Uint8Array([5, 4, 3]).buffer;
async function sample() {
  const source = new MemoryProjectStore();
  await source.putAudio("a", first, "audio/wav");
  await source.putAudio("b", second, "audio/mpeg");
  return createBackup(song(), source, { songbook: book, stars: ["c0", "c2", "absent", "c2"] });
}

test("portable backup restores an independent comp with a single copy per source, notebook and take stars", async () => {
  const file = await sample();
  const factory = new IDBFactory();
  const destination = new IndexedDbProjectStore({ factory });
  const original = song();
  await destination.save(original);
  await destination.putAudio("a", second, "audio/wav");
  const { project, songbook, stars } = await restoreBackup(file, destination);
  assert.notEqual(project.id, original.id);
  assert.equal(project.name, "Demo ♫ (restored)");
  assert.deepEqual(songbook, book);
  assert.deepEqual(stars, ["c0", "c2"]);
  const [a, b, repeat] = project.tracks[0].clips as AudioClip[];
  assert.equal(a.audioId, repeat.audioId);
  assert.notEqual(a.audioId, b.audioId);
  assert.notEqual(a.audioId, "a");
  assert.equal(repeat.offsetSeconds, 1);
  assert.equal(project.tracks[0].fx?.reverb, 12);
  destination.close();
  const db = new IndexedDbProjectStore({ factory });
  assert.deepEqual(await db.load(project.id), project);
  assert.deepEqual(await db.load(original.id), original);
  assert.deepEqual(await db.getAudio("a"), { data: second, mime: "audio/wav" });
  assert.deepEqual(await db.getAudio(a.audioId), { data: first, mime: "audio/wav" });
  assert.deepEqual(await db.getAudio(b.audioId), { data: second, mime: "audio/mpeg" });
  const again = await restoreBackup(file, db);
  assert.notEqual(again.project.id, project.id);
  assert.notEqual((again.project.tracks[0].clips[0] as AudioClip).audioId, a.audioId);
  db.close();
});

test("a text-only project needs no audio store and preserves legacy notes and long project names", async () => {
  const p = newProject("text", "x".repeat(200));
  const backup = await createBackup(p, undefined, { legacy: "Original notes" });
  const db = new MemoryProjectStore();
  const { project, songbook } = await restoreBackup(backup, db);
  assert.equal(songbook?.entries[0].body, "Original notes");
  assert.equal(project.name.length, 200);
  assert.deepEqual(await db.load(project.id), project);
  assert.equal((await restoreBackup(await createBackup(p), db)).songbook, null);
});

test("backups omit unknown notebook fields and reject broken revisions or missing audio", async () => {
  const p = newProject("text");
  const entry = book.entries[0];
  const good = await createBackup(p, undefined, {
    songbook: { ...book, settings: "ignore", entries: [{ ...entry, unrelated: "ignore" }] },
  });
  assert.deepEqual((await restoreBackup(good, new MemoryProjectStore())).songbook, book);
  await assert.rejects(createBackup(p, undefined, {
    songbook: { ...book, entries: [{ ...entry, history: [{}] }] },
  }), /revision/);
  await assert.rejects(createBackup(song(), new MemoryProjectStore()), /missing/);
});

test("corrupt manifests and missing, modified or trailing payload bytes never create a partial project", async () => {
  const file = await sample();
  const db = new MemoryProjectStore();
  const bytes = new Uint8Array(await file.arrayBuffer());
  bytes[46] ^= 1;
  await assert.rejects(restoreBackup(new Blob([bytes]), db), /manifest/);
  bytes[46] ^= 1;
  bytes[bytes.length - 1] ^= 1;
  await assert.rejects(restoreBackup(new Blob([bytes]), db), /Damaged recording/);
  await assert.rejects(restoreBackup(file.slice(0, -2), db), /Incomplete recording/);
  await assert.rejects(restoreBackup(new Blob([file, "extra"]), db), /Unexpected/);
  await assert.rejects(restoreBackup(new Blob(["{}"]), db), /size/);
  assert.deepEqual(await db.list(), []);
  assert.equal(await db.getAudio("a"), undefined);
});

test("a colliding recording key rolls back the project and earlier audio writes together", async () => {
  for (const db of [new MemoryProjectStore(), new IndexedDbProjectStore({ factory: new IDBFactory() })]) {
    await db.putAudio("b", first, "audio/wav");
    await assert.rejects(db.addWithAudio(song(), new Map([
      ["a", { data: first, mime: "audio/wav" }],
      ["b", { data: second, mime: "audio/wav" }],
    ])));
    assert.equal(await db.getAudio("a"), undefined);
    assert.deepEqual(await db.getAudio("b"), { data: first, mime: "audio/wav" });
    assert.deepEqual(await db.list(), []);
    db.close();
  }
});
