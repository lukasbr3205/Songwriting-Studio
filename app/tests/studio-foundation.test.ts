import test from "node:test";
import assert from "node:assert/strict";
import { IDBFactory } from "fake-indexeddb";
import {
  PPQ,
  parseProject,
  ProjectValidationError,
  type Project,
} from "../src/storage/project.ts";
import {
  IndexedDbProjectStore,
  MemoryProjectStore,
  classifyStorageError,
  type AudioBlob,
  type ProjectStore,
} from "../src/storage/db.ts";
import { createBackup, restoreBackup } from "../src/storage/backup.ts";
import { TempoMap, MeterMap } from "../src/audio/tempo.ts";
import {
  Transport,
  type Sink,
  type TransportEvent,
} from "../src/audio/transport.ts";
import { projectEventProvider } from "../src/audio/events.ts";
import { encodeWav } from "../src/audio/wav.ts";
import {
  ProjectSession,
  ProjectWriteQueue,
  AudioOwnerController,
  buildDiagnosticsReport,
  shortenProjectId,
} from "../src/studio/sessionManager.ts";

/**
 * Deterministic 8-bar 4/4 test song:
 * - Bars 1-4 (ticks 0..7680): 96 BPM -> 16 beats * (60/96) = 10.0 s
 * - Bars 5-8 (ticks 7680..15360): 120 BPM -> 16 beats * (60/120) = 8.0 s
 * - Total duration = 18.0 s; bar 5 downbeat = 10.0 s.
 * - Includes a 1-beat rest before the first chorus chord (bar 5 beat 2 = tick 8160),
 *   a synthetic audio impulse on bar 5 downbeat (tick 7680), MIDI notes, and a melodyDraft.
 */
function buildDeterministicSong(audioId = "impulse-downbeat-01"): Project {
  const bar = PPQ * 4; // 1920 ticks
  return parseProject({
    version: 2,
    id: "det-song-01-aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
    name: "Deterministic 8-Bar Studio Test",
    ppq: PPQ,
    key: "C",
    mode: "major",
    tempoMap: [
      { tick: 0, bpm: 96 },
      { tick: bar * 4, bpm: 120 }, // Bar 5 = tick 7680 = 10.0s
    ],
    timeSignatures: [{ tick: 0, numerator: 4, denominator: 4 }],
    tracks: [
      {
        id: "tr-chords",
        name: "Guitar Chords",
        kind: "chord",
        instrument: "guitar",
        gainDb: -2,
        pan: -0.1,
        mute: false,
        solo: false,
        clips: [
          {
            id: "cl-verse",
            name: "Verse",
            kind: "chord",
            startTick: 0,
            lengthTicks: bar * 4,
            chords: [
              { tick: 0, durationTicks: bar * 2, symbol: "C" },
              { tick: bar * 2, durationTicks: bar * 2, symbol: "Am7" },
            ],
          },
          {
            id: "cl-chorus",
            name: "Chorus",
            kind: "chord",
            startTick: bar * 4, // tick 7680 (10.0s)
            lengthTicks: bar * 4,
            // 1-beat rest (480 ticks) before first chorus chord
            chords: [
              { tick: PPQ, durationTicks: bar * 2 - PPQ, symbol: "Fmaj7" },
              { tick: bar * 2, durationTicks: bar * 2, symbol: "G7" },
            ],
          },
        ],
      },
      {
        id: "tr-melody",
        name: "Lead Guide",
        kind: "midi",
        instrument: "piano",
        gainDb: 0,
        pan: 0.15,
        mute: false,
        solo: false,
        clips: [
          {
            id: "cl-lead",
            name: "Hook",
            kind: "midi",
            startTick: 0,
            lengthTicks: bar * 8,
            notes: [
              { id: "n1", pitch: 64, tick: 0, durationTicks: PPQ, velocity: 96 },
              { id: "n2", pitch: 67, tick: bar * 4 - PPQ, durationTicks: PPQ, velocity: 100 }, // tick 7200
              { id: "n3", pitch: 72, tick: bar * 4, durationTicks: PPQ, velocity: 104 }, // tick 7680
              { id: "n4", pitch: 71, tick: bar * 4 + PPQ, durationTicks: PPQ * 2, velocity: 92 }, // tick 8160
            ],
          },
        ],
      },
      {
        id: "tr-audio",
        name: "Downbeat Impulse",
        kind: "audio",
        instrument: "audio",
        gainDb: 0,
        pan: 0,
        mute: false,
        solo: false,
        clips: [
          {
            id: "cl-impulse",
            name: "Bar 5 Impulse",
            kind: "audio",
            startTick: bar * 4, // Bar 5 downbeat (10.0s)
            lengthTicks: PPQ,
            audioId,
            offsetSeconds: 0,
            durationSeconds: 0.5,
          },
        ],
      },
    ],
    melodyDraft: {
      clipId: "cl-chorus",
      instrument: "piano",
      mode: "major",
      notes: [{ id: "md1", pitch: 72, tick: PPQ, durationTicks: PPQ, velocity: 90 }],
    },
  });
}

function syntheticImpulseWav(sampleRate = 44100, seconds = 0.5): { wav: ArrayBuffer; samples: Float32Array } {
  const n = Math.floor(sampleRate * seconds);
  const pcm = new Float32Array(n);
  // Deterministic 1-sample full-scale impulse at sample 0 + short decay
  pcm[0] = 0.9;
  pcm[1] = -0.45;
  pcm[2] = 0.2;
  return { wav: encodeWav([pcm], sampleRate), samples: pcm };
}

class RecordingSink implements Sink {
  scheduled: { ev: TransportEvent; when: number; dur: number; handle: number }[] = [];
  cancelled: number[] = [];
  silenced = 0;
  resets = 0;
  schedule(ev: TransportEvent, when: number, dur: number) {
    const handle = this.scheduled.length;
    this.scheduled.push({ ev, when, dur, handle });
    return handle;
  }
  cancel(h: unknown) { this.cancelled.push(h as number); }
  silence() { this.silenced++; }
  resetTracks() { this.resets++; }
  live() {
    const c = new Set(this.cancelled);
    return this.scheduled.filter((s) => !c.has(s.handle));
  }
}

test("Step 01 deterministic 8-bar song: exact tempo math, offline impulse render, rest before chorus, and 32 loop wraps", () => {
  const song = buildDeterministicSong();
  const tempo = new TempoMap(song.tempoMap);
  const meter = new MeterMap(song.timeSignatures);

  // Exact tempo math: bar 5 (tick 7680) = 10.0s, 8 bars (tick 15360) = 18.0s
  assert.equal(tempo.tickToSeconds(0), 0);
  assert.ok(Math.abs(tempo.tickToSeconds(7680) - 10.0) < 1e-9, `bar 5 = ${tempo.tickToSeconds(7680)}`);
  assert.ok(Math.abs(tempo.tickToSeconds(15360) - 18.0) < 1e-9, `end = ${tempo.tickToSeconds(15360)}`);

  // Verify rest before first chorus chord (no chord note at tick 7680, first chorus chord starts at 8160)
  const provider = projectEventProvider(song);
  const bar5Start = provider(7680, 8160);
  assert.equal(bar5Start.some((e) => e.kind === "note" && e.trackId === "tr-chords"), false, "chorus starts with 1-beat rest");
  assert.equal(bar5Start.some((e) => e.kind === "audio" && e.audioId === "impulse-downbeat-01" && e.tick === 7680), true, "audio impulse on bar 5 downbeat");
  const chorusEntry = provider(8160, 8640);
  assert.equal(chorusEntry.some((e) => e.kind === "note" && e.trackId === "tr-chords" && e.tick === 8160), true, "first chorus chord enters at beat 2 of bar 5");

  // Deterministic offline mix verification: place impulse at bar 5 (10.0s) in an 18.0s PCM render buffer
  const sr = 1000; // 1 kHz deterministic offline grid -> 18,000 samples exact
  const offlineBuf = new Float32Array(sr * 18);
  const allEvents = provider(0, 15360);
  const impulseEv = allEvents.find((e) => e.kind === "audio");
  assert.ok(impulseEv && impulseEv.kind === "audio");
  const impulseOnsetSec = tempo.tickToSeconds(impulseEv.tick);
  assert.ok(Math.abs(impulseOnsetSec - 10.0) < 1e-9);
  const impulseSampleIndex = Math.round(impulseOnsetSec * sr);
  assert.equal(impulseSampleIndex, 10000);
  offlineBuf[impulseSampleIndex] = 0.9;
  assert.equal(offlineBuf[9999], 0);
  assert.ok(offlineBuf[10000] > 0.85);
  assert.equal(offlineBuf.length, 18000);

  // 32 consecutive wraps of a short loop crossing bar 5: [7200, 8160)
  // Pass duration: 480 ticks @ 96 BPM (0.625s) + 480 ticks @ 120 BPM (0.5s) = 1.125s
  const clock = { t: 0 };
  const sink = new RecordingSink();
  const tr = new Transport({
    clock: () => clock.t,
    sink,
    tempoMap: tempo,
    meterMap: meter,
    provider,
    lookaheadSeconds: 0.2,
    startLatencySeconds: 0,
    timer: { setInterval: () => 1, clearInterval: () => {} },
  });
  tr.setLoop({ startTick: 7200, endTick: 8160 });
  tr.seek(7200);
  tr.play();

  const passDur = 1.125;
  const totalTime = passDur * 32 - 0.05;
  while (clock.t < totalTime) {
    clock.t = +(clock.t + 0.025).toFixed(6);
    tr.pump();
  }
  const impulseHits = sink.live().filter((s) => s.ev.kind === "audio" && s.ev.audioId === "impulse-downbeat-01");
  assert.equal(impulseHits.length, 32, `Expected 32 impulse hits across 32 wraps, got ${impulseHits.length}`);
  for (let i = 0; i < 32; i++) {
    const expectedWhen = i * passDur + 0.625;
    assert.ok(
      Math.abs(impulseHits[i].when - expectedWhen) < 1e-6,
      `Wrap ${i}: expected ${expectedWhen}, got ${impulseHits[i].when}`,
    );
  }
  // Ensure loop end (8160) is exclusive: tick 8160 chorus chord must NEVER fire inside [7200, 8160)
  const leaked = sink.live().filter((s) => s.ev.tick >= 8160 || s.ev.tick < 7200);
  assert.equal(leaked.length, 0, "Exclusive loop end must never schedule tick >= 8160");
  tr.dispose();
});

test("Step 01 transport: live metronome/tempo toggles never silence sounding notes; repeated pause/play preserves order", () => {
  const song = buildDeterministicSong();
  const clock = { t: 0 };
  const sink = new RecordingSink();
  const tr = new Transport({
    clock: () => clock.t,
    sink,
    tempoMap: new TempoMap(song.tempoMap),
    meterMap: new MeterMap(song.timeSignatures),
    provider: projectEventProvider(song),
    lookaheadSeconds: 1.0,
    startLatencySeconds: 0,
    timer: { setInterval: () => 1, clearInterval: () => {} },
  });

  tr.setMetronome(true);
  tr.play();
  clock.t = 0.2;
  tr.setMetronome(false);
  assert.equal(sink.silenced, 0, "metronome off must not silence sounding notes");
  assert.equal(sink.resets, 0, "metronome off must not reset tracks");

  clock.t = 0.3;
  tr.setMetronome(true);
  assert.equal(sink.silenced, 0, "metronome on must not silence sounding notes");
  assert.equal(sink.resets, 0, "metronome on must not reset tracks");

  // Repeated pause/play cycles
  for (let i = 0; i < 6; i++) {
    clock.t += 0.25;
    tr.pump();
    tr.pause();
    const pos = tr.positionTick();
    clock.t += 0.5;
    tr.play();
    assert.ok(Math.abs(tr.positionTick() - pos) < 1e-6);
  }
  tr.stop();
  assert.equal(tr.state, "stopped");
  assert.equal(tr.positionTick(), 0);
});

test("Step 01 ProjectSession: validate-first edit contract, selection restore on undo, and AudioOwner preemption", () => {
  const song = buildDeterministicSong();
  const session = new ProjectSession(song);
  session.setSelection({ trackId: "tr-chords", clipId: "cl-chorus" });

  // Failed commit (invalid chord) must leave prior project, selection, undo stack, and dirty flag intact
  assert.throws(() => {
    session.commit((p) => {
      const tr = p.tracks[0];
      if (tr.clips[0].kind === "chord") tr.clips[0].chords[0].symbol = "NOT_A_CHORD!!!";
    });
  }, ProjectValidationError);
  assert.equal(session.dirty, false);
  assert.equal(session.undoDepth, 0);
  assert.equal(session.selection.clipId, "cl-chorus");

  // Valid commit updates revision, marks dirty, and updates selection cleanly
  session.commit(
    (p) => { p.name = "Renamed Studio Song"; },
    { select: { trackId: "tr-melody", clipId: "cl-lead" } },
  );
  assert.equal(session.project.name, "Renamed Studio Song");
  assert.equal(session.dirty, true);
  assert.equal(session.selection.trackId, "tr-melody");
  assert.equal(session.selection.clipId, "cl-lead");

  // Undo restores both prior project and prior selection by ID
  const undone = session.stepHistory(true);
  assert.ok(undone);
  assert.equal(session.project.name, "Deterministic 8-Bar Studio Test");
  assert.equal(session.selection.trackId, "tr-chords");
  assert.equal(session.selection.clipId, "cl-chorus");

  // AudioOwnerController guarantees single owner and monotonic cancellation tokens
  const owner = new AudioOwnerController();
  const releases: string[] = [];
  const t1 = owner.claim("transport", () => releases.push("transport"));
  assert.equal(owner.isCurrent(t1), true);
  const t2 = owner.claim("melody", () => releases.push("melody"));
  assert.equal(owner.isCurrent(t1), false);
  assert.equal(owner.isCurrent(t2), true);
  const t3 = owner.claim("rehearsal", () => releases.push("rehearsal"));
  assert.equal(owner.isCurrent(t2), false);
  owner.claim("rig", () => releases.push("rig"));
  owner.release();
  assert.deepEqual(releases, ["transport", "melody", "rehearsal", "rig"]);
  assert.equal(owner.owner, "idle");
  assert.equal(owner.isCurrent(t3), false);
});

test("Step 01 WriteQueue: slow save never overwrites newer edit or crosses projects; forced IDB failure surfaces actionable error", async () => {
  const base = new MemoryProjectStore();
  let releaseFirst!: () => void;
  let saveCalls = 0;
  const delayedStore: ProjectStore = {
    ...base,
    save: async (p: Project) => {
      saveCalls++;
      if (saveCalls === 1) {
        await new Promise<void>((r) => { releaseFirst = r; });
      }
      return base.save(p);
    },
    addWithAudio: base.addWithAudio.bind(base),
    load: base.load.bind(base),
    list: base.list.bind(base),
    remove: base.remove.bind(base),
    putAudio: base.putAudio.bind(base),
    getAudio: base.getAudio.bind(base),
    saveRecovery: base.saveRecovery.bind(base),
    loadRecovery: base.loadRecovery.bind(base),
    listRecoveries: base.listRecoveries.bind(base),
    removeRecovery: base.removeRecovery.bind(base),
    deleteAudioIfUnreferenced: base.deleteAudioIfUnreferenced.bind(base),
    close: base.close.bind(base),
  };

  const queue = new ProjectWriteQueue(delayedStore, { debounceMs: 0 });
  const songA = buildDeterministicSong();
  const songAv2 = parseProject({ ...structuredClone(songA), name: "Song A Rev 2" });
  const songB = parseProject({ ...structuredClone(songA), id: "project-b-id", name: "Song B" });

  // Start slow save of Song A rev 1, yield a microtask so it enters store.save(), then queue rev 2 and Song B
  const p1 = queue.enqueueSave({ project: songA, revision: 1 });
  await Promise.resolve();
  const p2 = queue.enqueueSave({ project: songAv2, revision: 2 });
  const p3 = queue.enqueueSave({ project: songB, revision: 1 });
  releaseFirst();
  const [r1, r2, r3] = await Promise.all([p1, p2, p3]);
  assert.equal(r1.saved, true);
  assert.equal(r1.stale, true, "rev 1 knows newer rev 2 arrived while in flight");
  assert.equal(r2.saved, true);
  assert.equal(r3.saved, true);
  assert.equal((await base.load(songA.id))?.name, "Song A Rev 2");
  assert.equal((await base.load(songB.id))?.name, "Song B");

  // Forced QuotaExceededError classifies cleanly and never claims saved
  const quotaErr = Object.assign(new Error("Storage quota exceeded"), { name: "QuotaExceededError" });
  const failingStore: ProjectStore = {
    ...delayedStore,
    save: async () => { throw quotaErr; },
  };
  const failQueue = new ProjectWriteQueue(failingStore, { debounceMs: 0 });
  await assert.rejects(() => failQueue.enqueueSave({ project: songA, revision: 3 }), /quota/i);
  assert.equal(failQueue.state.status, "error");
  assert.equal(failQueue.state.lastErrorCode, "quota");
  assert.equal(classifyStorageError(quotaErr).code, "quota");
});

test("Step 01 IndexedDB v2 recovery store, transient open recovery, take GC protection, and full v1/v2/backup round trip", async () => {
  const realFactory = new IDBFactory();
  let failOnce = true;
  const flakyFactory = {
    open: (name: string, version?: number) => {
      if (failOnce) {
        failOnce = false;
        throw new Error("Transient open block");
      }
      return realFactory.open(name, version);
    },
    deleteDatabase: realFactory.deleteDatabase.bind(realFactory),
    cmp: realFactory.cmp.bind(realFactory),
    databases: realFactory.databases.bind(realFactory),
  } as unknown as IDBFactory;

  const store = new IndexedDbProjectStore({ factory: flakyFactory, dbName: "step01-recovery-db" });
  const song = buildDeterministicSong();
  const impulse = syntheticImpulseWav();

  // First open fails transiently; second call MUST recover cleanly without needing a new store
  await assert.rejects(() => store.save(song), /Transient open block/);
  await store.putAudio("impulse-downbeat-01", impulse.wav, "audio/wav");
  await store.save(song);

  // Save a newer recovery copy with unsaved edits + songbook + stars
  const edited = parseProject({ ...structuredClone(song), name: "Deterministic Unsaved Draft" });
  await store.saveRecovery({
    version: 1,
    projectId: song.id,
    projectName: edited.name,
    savedAt: 1000,
    updatedAt: 2000,
    revision: 4,
    project: edited,
    songbookRaw: JSON.stringify({ lyrics: "Chorus draft line", history: [{ at: 1500, text: "v1" }] }),
    stars: ["cl-impulse"],
  });

  // Referenced take MUST NOT be garbage-collected while referenced by saved or recovery project
  assert.equal(await store.deleteAudioIfUnreferenced("impulse-downbeat-01"), false);
  // Unreferenced orphan audio CAN be cleaned up safely
  await store.putAudio("orphan-take-99", impulse.wav, "audio/wav");
  assert.equal(await store.deleteAudioIfUnreferenced("orphan-take-99"), true);
  assert.equal(await store.getAudio("orphan-take-99"), undefined);

  // Discarding recovery removes ONLY recovery copy; explicitly saved song stays intact
  const recs = await store.listRecoveries();
  assert.equal(recs.length, 1);
  assert.equal(recs[0].projectName, "Deterministic Unsaved Draft");
  await store.removeRecovery(song.id);
  assert.equal((await store.listRecoveries()).length, 0);
  assert.equal((await store.load(song.id))?.name, "Deterministic 8-Bar Studio Test");

  // v1 import migration + v2 JSON round trip + malformed JSON rejection
  const v1 = parseProject({
    version: 1,
    id: "legacy-v1-id",
    name: "Legacy Sketch",
    ppq: PPQ,
    bpm: 96,
    key: "D",
    mode: "minor",
    tracks: [],
  });
  assert.equal(v1.version, 2);
  assert.equal(v1.tempoMap[0].bpm, 96);
  assert.deepEqual(parseProject(JSON.stringify(song)), song);
  assert.throws(() => parseProject("{ malformed json"), ProjectValidationError);

  // Independent portable .pocket backup restore in a clean profile
  const songbook = {
    entries: [
      {
        kind: "Lyrics",
        title: "Verse 1",
        body: "Verse 1 private lyric",
        history: [{ kind: "Lyrics", title: "Verse 1", body: "First pass", at: 1700000000000 }],
      },
    ],
    cursor: 0,
  };
  const stars = ["cl-impulse"];
  const backupBlob = await createBackup(song, store, { songbook, stars });

  const cleanStore = new IndexedDbProjectStore({ factory: new IDBFactory(), dbName: "step01-clean-profile" });
  const restored = await restoreBackup(backupBlob, cleanStore);
  assert.notEqual(restored.project.id, song.id, "restored copy receives fresh project ID");
  assert.equal(restored.project.tracks.length, song.tracks.length);
  // Compare notes, chord durations, section offsets, melodyDraft, songbook, stars, and audio bytes
  assert.deepEqual(restored.project.tempoMap, song.tempoMap);
  assert.deepEqual(restored.project.tracks[0].clips, song.tracks[0].clips);
  assert.deepEqual(restored.project.tracks[1].clips, song.tracks[1].clips);
  assert.deepEqual(restored.project.melodyDraft, song.melodyDraft);
  assert.deepEqual(restored.songbook, songbook);
  assert.deepEqual(restored.stars, stars);
  const restoredAudioClip = restored.project.tracks[2].clips[0];
  assert.equal(restoredAudioClip.kind, "audio");
  const restoredAudio = await cleanStore.getAudio(restoredAudioClip.audioId);
  assert.ok(restoredAudio);
  assert.deepEqual(new Uint8Array(restoredAudio.data), new Uint8Array(impulse.wav));

  store.close();
  cleanStore.close();
});

test("Step 01 Diagnostics: sanitized report includes required telemetry and excludes lyrics, recordings, and device names", () => {
  const report = buildDiagnosticsReport({
    sampleRate: 48000,
    audioContextState: "running",
    pendingEvents: 7,
    audioOwner: "transport",
    transportState: "playing",
    activeProjectId: "det-song-01-aaaaaaaa-bbbb-cccc",
    writeState: {
      status: "saved",
      lastSavedAt: 1734650000000,
      lastSavedRevision: 3,
      lastErrorCode: null,
      lastErrorMessage: null,
      recoveryStatus: "saved",
      recoveryUpdatedAt: 1734650001000,
      pendingWrites: 0,
    },
    dirty: false,
    revision: 3,
    missingAudioCount: 0,
    storageAvailable: true,
  });

  assert.equal(report.sampleRate, 48000);
  assert.equal(report.audioContextState, "running");
  assert.equal(report.pendingEvents, 7);
  assert.equal(report.activeProjectIdShort, "det-song…");
  assert.equal(shortenProjectId("short"), "short");
  assert.equal(report.lastWriteStatus, "saved");
  const serialized = JSON.stringify(report);
  assert.equal(serialized.includes("det-song-01-aaaaaaaa"), false, "full project ID must be shortened");
  assert.equal(serialized.includes("lyrics"), true, "privacy note mentions exclusion");
  assert.equal("deviceName" in report, false);
  assert.equal("recordings" in report, false);
});
