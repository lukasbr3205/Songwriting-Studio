import test from "node:test";
import assert from "node:assert/strict";
import { newProject, parseProject, validateProject, migrateProject, ProjectValidationError, PPQ, bpmAt, type Project } from "../src/storage/project.ts";

const good = (): Project => ({
  ...newProject("p1", "Demo"),
  tracks: [
    { id: "t-chords", name: "Chords", kind: "chord", instrument: "pad", gainDb: -6, pan: 0, mute: false, solo: false,
      clips: [{ kind: "chord", id: "c1", startTick: 0, lengthTicks: PPQ * 8, chords: [
        { tick: 0, durationTicks: PPQ * 4, symbol: "Dmaj7" }, { tick: PPQ * 4, durationTicks: PPQ * 4, symbol: "Bm7" }] }] },
    { id: "t-lead", name: "Lead", kind: "midi", instrument: "piano", color: "#4f8cff", gainDb: 0, pan: 0.25, mute: false, solo: false,
      clips: [{ kind: "midi", id: "c2", startTick: PPQ * 8, lengthTicks: PPQ * 4, notes: [{ tick: 0, durationTicks: PPQ, pitch: 62, velocity: 90 }] }] },
    { id: "t-rec", name: "Vocal", kind: "audio", instrument: "audio", gainDb: 0, pan: 0, mute: false, solo: false,
      clips: [{ kind: "audio", id: "c3", startTick: 0, lengthTicks: PPQ * 4, audioId: "take-1", offsetSeconds: 0 }] },
  ],
});
const issuesOf = (v: unknown) => { const r = validateProject(v); assert.equal(r.ok, false); return (r as { issues: string[] }).issues; };
const clone = () => JSON.parse(JSON.stringify(good()));

test("valid project round-trips through JSON unchanged", () => {
  const p = good();
  assert.deepEqual(parseProject(JSON.stringify(p)), p);
  assert.deepEqual(parseProject(p), p);
});
test("v1 projects migrate: bpm becomes tempo map, 4/4 added, instruments filled", () => {
  const v1 = { version: 1, id: "old", name: "Old", bpm: 96, key: "G", ppq: 480,
    tracks: [{ id: "t", name: "Keys", kind: "midi", gainDb: 0, pan: 0, mute: false, solo: false,
      clips: [{ kind: "midi", id: "c", startTick: 0, lengthTicks: 1920, notes: [] }] }] };
  const p = parseProject(v1);
  assert.equal(p.version, 2);
  assert.deepEqual(p.tempoMap, [{ tick: 0, bpm: 96 }]);
  assert.deepEqual(p.timeSignatures, [{ tick: 0, numerator: 4, denominator: 4 }]);
  assert.equal(p.mode, "major");
  assert.equal(p.tracks[0].instrument, "piano");
  assert.equal("bpm" in p, false);
  assert.deepEqual(migrateProject(migrateProject(v1)), migrateProject(v1), "migration is idempotent");
});
test("migration does not mutate its input", () => {
  const v1 = { version: 1, id: "o", name: "O", bpm: 100, key: "C", ppq: 480, tracks: [] };
  const copy = JSON.parse(JSON.stringify(v1));
  parseProject(v1);
  assert.deepEqual(v1, copy);
});
test("bad JSON, non-objects and future versions are rejected with clear messages", () => {
  assert.throws(() => parseProject("{nope"), (e: Error) => e instanceof ProjectValidationError && /not valid JSON/.test(e.message));
  assert.deepEqual(issuesOf(42), ["project: expected a JSON object"]);
  assert.match(issuesOf({ ...clone(), version: 3 })[0], /version: 3 is newer than this app supports \(2\)/);
  assert.match(issuesOf({ ...clone(), version: undefined })[0], /^version:/);
});
test("tempo map: ranges, first tick 0, strictly increasing", () => {
  const p = clone();
  p.tempoMap = [{ tick: 0, bpm: 500 }];
  assert.match(issuesOf(p)[0], /tempoMap\[0\]\.bpm: expected number 20–400, got 500/);
  p.tempoMap = [{ tick: 480, bpm: 100 }];
  assert.match(issuesOf(p)[0], /first tempo entry must start at tick 0/);
  p.tempoMap = [{ tick: 0, bpm: 100 }, { tick: 960, bpm: 120 }, { tick: 960, bpm: 90 }];
  assert.match(issuesOf(p)[0], /tempoMap\[2\]\.tick: tempo changes must be in strictly increasing/);
  p.tempoMap = [];
  assert.match(issuesOf(p)[0], /tempoMap: expected at least one entry/);
  p.tempoMap = [{ tick: 0, bpm: 100 }, { tick: 1920, bpm: 140 }];
  assert.equal(bpmAt(parseProject(p), 1919), 100);
  assert.equal(bpmAt(parseProject(p), 1920), 140);
});
test("time signatures: allowed denominators and bar-line alignment", () => {
  const p = clone();
  p.timeSignatures = [{ tick: 0, numerator: 4, denominator: 3 }];
  assert.match(issuesOf(p)[0], /denominator: expected one of 1, 2, 4, 8, 16, 32, got 3/);
  p.timeSignatures = [{ tick: 0, numerator: 4, denominator: 4 }, { tick: 1000, numerator: 3, denominator: 4 }];
  assert.match(issuesOf(p)[0], /must fall on a bar line of the previous 4\/4 section/);
  p.timeSignatures = [{ tick: 0, numerator: 4, denominator: 4 }, { tick: 3840, numerator: 3, denominator: 4 }, { tick: 3840 + 1440 * 2, numerator: 6, denominator: 8 }];
  assert.equal(parseProject(p).timeSignatures.length, 3);
});
test("track fields are range-checked", () => {
  const p = clone();
  p.tracks[0].gainDb = 40; p.tracks[1].pan = -2; p.tracks[1].color = "blue"; p.tracks[2].mute = "yes";
  const issues = issuesOf(p);
  assert.ok(issues.some((i) => /tracks\[0\]\.gainDb: expected number -60–12, got 40/.test(i)));
  assert.ok(issues.some((i) => /tracks\[1\]\.pan: expected number -1–1, got -2/.test(i)));
  assert.ok(issues.some((i) => /tracks\[1\]\.color: expected a hex colour/.test(i)));
  assert.ok(issues.some((i) => /tracks\[2\]\.mute: expected true or false, got "yes"/.test(i)));
});
test("track ids and clip ids must be unique (clip ids across the whole project)", () => {
  const p = clone();
  p.tracks[1].id = "t-chords";
  assert.match(issuesOf(p)[0], /tracks\[1\]\.id: duplicate track id "t-chords" \(also used by tracks\[0\]\)/);
  const q = clone();
  q.tracks[2].clips[0].id = "c1";
  assert.match(issuesOf(q)[0], /tracks\[2\]\.clips\[0\]\.id: duplicate clip id "c1" \(also used at tracks\[0\]\.clips\[0\]\)/);
});
test("note timing: bounds, duration, pitch, velocity, and staying inside the clip", () => {
  const p = clone();
  const n = p.tracks[1].clips[0].notes;
  n.push({ tick: -1, durationTicks: 10, pitch: 60, velocity: 80 });
  n.push({ tick: 0, durationTicks: 0, pitch: 60, velocity: 80 });
  n.push({ tick: 0, durationTicks: 10, pitch: 128, velocity: 80 });
  n.push({ tick: 0, durationTicks: 10, pitch: 60, velocity: 0 });
  n.push({ tick: PPQ * 3, durationTicks: PPQ * 2, pitch: 60, velocity: 80 });
  n.push({ tick: 0.5, durationTicks: 10, pitch: 60, velocity: 80 });
  const issues = issuesOf(p);
  assert.ok(issues.some((i) => /notes\[1\]\.tick: expected integer 0–/.test(i)));
  assert.ok(issues.some((i) => /notes\[2\]\.durationTicks: expected integer 1–/.test(i)));
  assert.ok(issues.some((i) => /notes\[3\]\.pitch: expected integer 0–127, got 128/.test(i)));
  assert.ok(issues.some((i) => /notes\[4\]\.velocity: expected integer 1–127, got 0/.test(i)));
  assert.ok(issues.some((i) => /notes\[5\]: ends at tick 2400, past the clip length of 1920/.test(i)));
  assert.ok(issues.some((i) => /notes\[6\]\.tick/.test(i)));
});
test("clips: kind must match the track, lengths positive, chord symbols valid", () => {
  const p = clone();
  p.tracks[0].clips[0].chords[0].symbol = "Hmaj";
  p.tracks[1].clips[0].lengthTicks = 0;
  p.tracks[2].clips[0].kind = "midi";
  const issues = issuesOf(p);
  assert.ok(issues.some((i) => /chords\[0\]\.symbol: unsupported chord symbol "Hmaj"/.test(i)));
  assert.ok(issues.some((i) => /tracks\[1\]\.clips\[0\]\.lengthTicks: expected integer 1–/.test(i)));
  assert.ok(issues.some((i) => /tracks\[2\]\.clips\[0\]\.kind: a "audio" track can only hold "audio" clips, got "midi"/.test(i)));
  const q = clone();
  q.tracks[0].clips[0].chords[1].durationTicks = PPQ * 8;
  assert.match(issuesOf(q)[0], /chords\[1\]: ends at tick 5760, past the clip length of 3840/);
});
test("all problems are reported together, not just the first", () => {
  const p = clone(); p.name = ""; p.key = "H"; p.mode = "dorian";
  assert.equal(issuesOf(p).length >= 3, true);
});
test("error message lists problems and is an instance of ProjectValidationError", () => {
  try { parseProject({ ...clone(), key: "Z" }); assert.fail("should throw"); }
  catch (e) {
    assert.ok(e instanceof ProjectValidationError);
    assert.match((e as Error).message, /Invalid project \(1 problem\):\n  - key:/);
    assert.equal((e as ProjectValidationError).issues.length, 1);
  }
});
test("unknown extra fields are dropped from the parsed project", () => {
  const p = clone(); p.evil = { x: 1 }; p.tracks[0].extra = true;
  const out = parseProject(p) as unknown as Record<string, unknown>;
  assert.equal("evil" in out, false);
  assert.equal("extra" in (out.tracks as object[])[0], false);
});
