// A portable project must restore without sharing any browser storage.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
const browser = await chromium.launch({ channel: "chrome", args: ["--disable-audio-output"] });
try {
  const source = await browser.newPage();
  const target = await browser.newPage();
  const requests = [];
  await target.route("https://example.invalid/**", route => {
    requests.push(route.request().url());
    return route.abort();
  });
  for (const page of [source, target]) await page.goto("http://127.0.0.1:4173/");
  const fixture = await source.evaluate(async () => {
    const { demo } = await import("./assets/studio/parts.js");
    const { IndexedDbProjectStore } = await import("./assets/storage/db.js");
    const { createBackup } = await import("./assets/storage/backup.js");
    const { createDemoMultisamplePatch } = await import("./assets/audio/samplerEngine.js");
    const { encodeWav } = await import("./assets/audio/wav.js");
    const db = new IndexedDbProjectStore();
    const p = demo();
    const track = p.tracks.find(t => t.kind === "midi");
    const ids = [crypto.randomUUID(), crypto.randomUUID()];
    const sounds = [256, 512].map(n => {
      const pcm = new Float32Array(n);
      pcm[1] = 0.25;
      return encodeWav([pcm], 44100);
    });
    for (const [i, id] of ids.entries()) await db.putAudio(id, sounds[i], "audio/wav");
    track.samplerPatch = createDemoMultisamplePatch();
    track.samplerPatch.zones[0].assetId = ids[0];
    delete track.samplerPatch.zones[0].sha256;
    track.fx = {...track.fx, cabModel: "custom-ir", cabIrAssetId: ids[1]};
    track.plugins = [{ instanceId: "external", typeId: "wam.webaudiomodules.example-template",
      stateVersion: 1, bypass: false, params: { gain: 0.75 } }];
    track.automation = [{ param: "plugin:external:gain", points: [{ tick: 0, value: 0.75 }] }];
    const songbook = {entries: [{kind: "Assignment", title: "Practice", body: "Try dry monitoring", history: []}], cursor: 0};
    const file = await createBackup(p, db, {songbook});
    return {ids, projectId: p.id, bytes: Array.from(new Uint8Array(await file.arrayBuffer())),
      sounds: sounds.map(sound => Array.from(new Uint8Array(sound)))};
  });
  const result = await target.evaluate(async ({ids, projectId, bytes, sounds}) => {
    const { restoreBackup } = await import("./assets/storage/backup.js");
    const { IndexedDbProjectStore } = await import("./assets/storage/db.js");
    const { parseProject } = await import("./assets/storage/project.js");
    const { renderMixdownDetailed } = await import("./assets/audio/wav.js");
    const db = new IndexedDbProjectStore();
    for (const id of ids) if (await db.getAudio(id)) throw Error("Shared storage");
    const {project, songbook} = await restoreBackup(new Blob([Uint8Array.from(bytes)]), db);
    const p = await db.load(project.id);
    const track = p.tracks.find(t => t.samplerPatch);
    const restored = [track.samplerPatch.zones[0].assetId, track.fx.cabIrAssetId];
    for (const [i, id] of restored.entries()) {
      const pcm = new Uint8Array((await db.getAudio(id)).data);
      if (ids.includes(id) || pcm.length !== sounds[i].length ||
          pcm.some((b, j) => b !== sounds[i][j])) throw Error("Asset restore mismatch");
    }
    const gain = track.plugins[0].params.gain;
    track.plugins[0].typeId = "wam.offline.example";
    track.plugins[0].params.address = "https://example.invalid/untrusted.js";
    const recovered = parseProject(p);
    let failure = "";
    try { await renderMixdownDetailed(recovered); } catch (error) { failure = error.message; }
    const others = q => JSON.stringify(q.tracks.filter(t => t.id !== track.id));
    return {newId: p.id !== projectId, assignment: songbook.entries[0].body, gain,
      lane: recovered.tracks.find(t => t.id === track.id).automation[0],
      preserved: others(recovered) === others(p), failure};
  }, fixture);
  assert.ok(result.newId && result.preserved);
  assert.equal(result.assignment, "Try dry monitoring");
  assert.equal(result.gain, 0.75);
  assert.deepEqual(result.lane, {param: "plugin:external:gain", points: [{tick: 0, value: 0.75}]});
  assert.match(result.failure, /Offline export blocked/);
  assert.deepEqual(requests, []);
  console.log("Cross-profile assets, assignment, WAM recovery and offline policy passed");
} finally {
  await browser.close();
}
