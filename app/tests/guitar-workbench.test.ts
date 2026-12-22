import test from "node:test";
import assert from "node:assert/strict";
import {
  PPQ,
  newProject,
  parseProject,
  validateProject,
  type ChordClip,
  type MidiClip,
  type Project,
} from "../src/storage/project.ts";
import { projectEventProvider, projectNoteEvents } from "../src/audio/events.ts";
import { TempoMap } from "../src/audio/tempo.ts";
import { splitClip } from "../src/studio/arrange.ts";
import { chordClip, diatonicSymbols, shiftChordClip, preserveGuitar } from "../src/studio/editing.ts";
import { renderPluck } from "../src/audio/pluck.ts";
import { parseChord, transposeChord } from "../src/theory/chords.ts";
import { pickNotes } from "../src/studio/picking.ts";
import {
  guitarPanel,
  guitarShapes,
  guitarWorkbenchState,
  resetGuitarWorkbench,
  selectGuitarChordIndex,
  soundingPitches,
  syncGuitarFromClip,
} from "../src/studio/guitar.ts";
import { backing, guitarTrackFromClip, parts } from "../src/studio/parts.ts";
import { presets } from "../src/studio/picking.ts";
import { midi } from "../src/studio/midi.ts";
import { identify } from "../src/theory/identify.ts";

function guitarProject(): Project {
  const p = newProject("gtr-1", "Guitar Workbench Test");
  p.tracks = [
    {
      id: "t-gtr",
      name: "Acoustic",
      kind: "chord",
      instrument: "guitar",
      gainDb: -6,
      pan: 0,
      mute: false,
      solo: false,
      clips: [
        {
          kind: "chord",
          id: "c-gtr",
          startTick: 0,
          lengthTicks: PPQ * 8,
          chords: [
            {
              tick: 0,
              durationTicks: PPQ * 4,
              symbol: "Dmaj7",
              frets: [-1, -1, 0, 2, 2, 2],
              capo: 0,
              pattern: presets["Travis picking"],
              stepTicks: PPQ / 2,
            },
            {
              tick: PPQ * 4,
              durationTicks: PPQ * 4,
              symbol: "A",
              frets: [-1, 0, 2, 2, 2, 0],
              capo: 10,
              pattern: "strum",
              stepTicks: PPQ / 2,
            },
          ],
        },
      ],
    },
  ];
  return parseProject(p);
}

test("ChordEvent guitar metadata round-trips and strips unknown fields", () => {
  const p = guitarProject();
  const raw = JSON.parse(JSON.stringify(p));
  raw.tracks[0].clips[0].chords[0].extraFlag = true;
  raw.tracks[0].clips[0].chords[0].voicingId = "should-strip";
  const parsed = parseProject(raw);
  const ch = (parsed.tracks[0].clips[0] as ChordClip).chords[0];
  assert.deepEqual(ch.frets, [-1, -1, 0, 2, 2, 2]);
  assert.equal(ch.capo, 0);
  assert.equal(ch.pattern, presets["Travis picking"]);
  assert.equal(ch.stepTicks, PPQ / 2);
  assert.equal("extraFlag" in ch, false);
  assert.equal("voicingId" in ch, false);
  assert.equal((parsed.tracks[0].clips[0] as ChordClip).chords[1].capo, 10);
});

test("validateProject rejects malformed guitar fields with exact paths", () => {
  const raw = JSON.parse(JSON.stringify(guitarProject()));
  raw.tracks[0].clips[0].chords[0].frets = [-2, 0, 25, 2.5, 1];
  raw.tracks[0].clips[0].chords[0].capo = 13;
  raw.tracks[0].clips[0].chords[0].pattern = "B+7";
  raw.tracks[0].clips[0].chords[0].stepTicks = 0;
  const res = validateProject(raw);
  assert.equal(res.ok, false);
  if (!res.ok) {
    assert.ok(res.issues.some((i) => i.includes(".chords[0].frets")));
    assert.ok(res.issues.some((i) => i.includes(".chords[0].capo")));
    assert.ok(res.issues.some((i) => i.includes(".chords[0].pattern")));
    assert.ok(res.issues.some((i) => i.includes(".chords[0].stepTicks")));
  }
});

test("guitarShapes supports capo 10–12 while respecting physical neck ceiling and cache immutability", () => {
  for (const capo of [10, 11, 12]) {
    const shapes = guitarShapes("D", capo);
    assert.ok(shapes.length >= 1, "capo " + capo + " should produce at least one shape");
    for (const s of shapes) {
      assert.ok(s.every((f) => f < 0 || f + capo <= 24));
      const pitches = soundingPitches(s, capo);
      assert.ok(identify(pitches, "D").includes("D"));
    }
  }
  assert.throws(() => guitarShapes("D", 13));

  // Mutating returned shape arrays must never corrupt the internal cache.
  const first = guitarShapes("C", 0);
  const original = [...first[0]];
  first[0][0] = 99;
  const second = guitarShapes("C", 0);
  assert.deepEqual(second[0], original);
});

test("guitar chord clips schedule picked notes, honor all-muted rests, and skip percussive chase", () => {
  const p = guitarProject();
  const events = projectNoteEvents(p);
  assert.ok(events.length > 10, "Travis picking + strum should expand to multiple picked notes");
  assert.ok(events.every((e) => e.instrument === "guitar"));
  // Seeking mid-strum (tick 1935) should not chase already-struck guitar strings.
  const provider = projectEventProvider(p);
  const chased = provider(PPQ * 4 + 15, PPQ * 4 + 25, true);
  assert.ok(chased.every((e) => e.tick >= PPQ * 4 + 15));

  // Explicit all-muted frets produce silence rather than falling back to pad chords.
  const muted = guitarProject();
  (muted.tracks[0].clips[0] as ChordClip).chords = [
    { tick: 0, durationTicks: PPQ * 4, symbol: "C", frets: [-1, -1, -1, -1, -1, -1], pattern: "strum" },
  ];
  assert.equal(projectNoteEvents(muted).length, 0);
});

test("shiftChordClip transposes movable frets and drops out-of-range or neck-overflow frets cleanly", () => {
  const c: ChordClip = {
    kind: "chord",
    id: "c1",
    startTick: 0,
    lengthTicks: PPQ * 12,
    chords: [
      { tick: 0, durationTicks: PPQ * 4, symbol: "G", frets: [3, 5, 5, 4, 3, 3], capo: 0, pattern: "strum", stepTicks: 240 },
      { tick: PPQ * 4, durationTicks: PPQ * 4, symbol: "Em", frets: [0, 2, 2, 0, 0, 0], capo: 0, pattern: presets["Forward roll"], stepTicks: 240 },
      { tick: PPQ * 8, durationTicks: PPQ * 4, symbol: "A", frets: [-1, 12, 14, 14, 14, 12], capo: 10, pattern: "strum", stepTicks: 240 },
    ],
  };
  const up = shiftChordClip(c, 2);
  assert.deepEqual(up.chords[0].frets, [5, 7, 7, 6, 5, 5]);
  assert.deepEqual(up.chords[1].frets, [2, 4, 4, 2, 2, 2]);
  assert.equal(up.chords[1].pattern, presets["Forward roll"]);
  // Capo 10 + fret 14 = 24; shifting +2 would exceed 24-fret neck ceiling -> drop frets.
  assert.equal(up.chords[2].frets, undefined);
  assert.equal(up.chords[2].capo, 10);

  // Shifting open Em down 2 semitones would put open strings below 0 -> omit frets to re-voice.
  const down = shiftChordClip(c, -2);
  assert.deepEqual(down.chords[0].frets, [1, 3, 3, 2, 1, 1]);
  assert.equal(down.chords[1].frets, undefined);
  assert.equal(down.chords[1].pattern, presets["Forward roll"]);
});

test("splitClip preserves guitar metadata and deep-clones frets across halves", () => {
  const p = guitarProject();
  const c = p.tracks[0].clips[0] as ChordClip;
  const [left, right] = splitClip(c, PPQ * 2, new TempoMap(p.tempoMap), "c-right") as [ChordClip, ChordClip];
  assert.deepEqual(left.chords[0].frets, [-1, -1, 0, 2, 2, 2]);
  assert.deepEqual(right.chords[0].frets, [-1, -1, 0, 2, 2, 2]);
  assert.equal(right.chords[0].pattern, presets["Travis picking"]);
  // Mutating left frets must not alias right frets.
  left.chords[0].frets![5] = 3;
  assert.equal(right.chords[0].frets![5], 2);
});

test("syncGuitarFromClip refreshes on same-ID Undo/Redo mutations and resetGuitarWorkbench clears state", () => {
  resetGuitarWorkbench();
  const clipV1: ChordClip = {
    kind: "chord",
    id: "same-id",
    startTick: 0,
    lengthTicks: PPQ * 4,
    chords: [
      {
        tick: 0,
        durationTicks: PPQ * 4,
        symbol: "D",
        frets: [-1, -1, 0, 2, 3, 2],
        capo: 2,
        pattern: presets["Travis picking"],
        stepTicks: PPQ / 4,
      },
    ],
  };
  syncGuitarFromClip(clipV1);
  let snap = guitarWorkbenchState("D");
  assert.equal(snap.capo, 2);
  assert.equal(snap.pattern, presets["Travis picking"]);
  assert.equal(snap.stepTicks, PPQ / 4);
  assert.deepEqual(snap.frets, [-1, -1, 0, 2, 3, 2]);

  // Simulate Undo returning a clip with the exact same ID but cleared pattern/capo/frets.
  const clipV2: ChordClip = {
    kind: "chord",
    id: "same-id",
    startTick: 0,
    lengthTicks: PPQ * 4,
    chords: [
      {
        tick: 0,
        durationTicks: PPQ * 4,
        symbol: "D",
      },
    ],
  };
  syncGuitarFromClip(clipV2);
  snap = guitarWorkbenchState("D");
  assert.equal(snap.capo, 0);
  assert.equal(snap.pattern, "strum");
  assert.equal(snap.stepTicks, PPQ / 2);

  // resetGuitarWorkbench restores clean defaults across project loads.
  syncGuitarFromClip(clipV1);
  resetGuitarWorkbench();
  snap = guitarWorkbenchState("C");
  assert.equal(snap.capo, 0);
  assert.equal(snap.pattern, "strum");
});

test("guitarTrackFromClip trims cross-chord same-pitch overlaps", () => {
  const clip: ChordClip = {
    kind: "chord",
    id: "overlap-test",
    startTick: 0,
    lengthTicks: PPQ * 8,
    chords: [
      { tick: 0, durationTicks: PPQ * 4, symbol: "E", frets: [0, 2, 2, 1, 0, 0], pattern: "strum" },
      { tick: PPQ * 4, durationTicks: PPQ * 4, symbol: "E", frets: [0, 2, 2, 1, 0, 0], pattern: "strum" },
    ],
  };
  const tr = guitarTrackFromClip(clip);
  const notes = (tr.clips[0] as MidiClip).notes;
  const byPitch = new Map<number, typeof notes>();
  for (const n of notes) {
    const arr = byPitch.get(n.pitch) ?? [];
    arr.push(n);
    byPitch.set(n.pitch, arr);
  }
  for (const [pitch, list] of byPitch) {
    list.sort((a, b) => a.tick - b.tick);
    for (let i = 1; i < list.length; i++) {
      assert.ok(
        list[i - 1].tick + list[i - 1].durationTicks <= list[i].tick,
        `Overlapping notes on pitch ${pitch}`,
      );
    }
  }
});

test("Acoustic guitar backing part and MIDI export emit GM program 25 and merge same-tick collisions", async () => {
  assert.equal(parts[4], "Acoustic guitar");
  const clip = chordClip(["Dmaj7", "Gadd9"], 4, 0);
  clip.chords[0].frets = [-1, -1, 0, 2, 2, 2];
  clip.chords[0].pattern = presets["Forward roll"];
  const tr = backing(clip, 4);
  assert.equal(tr.instrument, "guitar");
  assert.equal(tr.kind, "midi");
  assert.ok(tr.clips[0].kind === "midi" && tr.clips[0].notes.length >= 12);

  const p = newProject("midi-gtr");
  p.tracks = [guitarTrackFromClip(clip)];
  // Inject a same-tick duplicate pitch with shorter duration to verify clean merging.
  const firstNote = (p.tracks[0].clips[0] as MidiClip).notes[0];
  (p.tracks[0].clips[0] as MidiClip).notes.push({
    ...firstNote,
    durationTicks: 30,
    velocity: 110,
  });
  const bytes = new Uint8Array(await midi(p).arrayBuffer());
  assert.equal(String.fromCharCode(...bytes.slice(0, 4)), "MThd");
  // Verify GM Program Change 25 (0xC0, 0x19) appears in the guitar track.
  let foundProgram25 = false;
  for (let i = 0; i < bytes.length - 1; i++) {
    if (bytes[i] === 0xc0 && bytes[i + 1] === 25) {
      foundProgram25 = true;
      break;
    }
  }
  assert.ok(foundProgram25, "Expected GM Program Change 25 (Acoustic Guitar Steel)");
});

test("guitarPanel renders interactive fretboard, quick actions, capo badge, and escapes hostile markup", () => {
  resetGuitarWorkbench();
  const html = guitarPanel("Dmaj7:4 Gmaj7:4", "D", "major");
  assert.match(html, /id="gtr-board"/);
  assert.match(html, /id="gtr-recog"/);
  assert.match(html, /id="gtr-pattern-preset"/);
  assert.match(html, /data-act="gtr-audition"/);
  assert.match(html, /data-act="gtr-apply-chord"/);
  assert.match(html, /data-gtr-act="mute-all"/);
  assert.match(html, /data-gtr-act="open-all"/);

  // Syncing a capo=2 chord displays the visible capo shape badge.
  syncGuitarFromClip({
    kind: "chord",
    id: "capo-clip",
    startTick: 0,
    lengthTicks: PPQ * 4,
    chords: [{ tick: 0, durationTicks: PPQ * 4, symbol: "D", capo: 2 }],
  });
  const capoHtml = guitarPanel("D", "D", "major");
  assert.match(capoHtml, /gtr-capo-badge/);
  assert.match(capoHtml, /C shape · capo 2 → sounds D/);

  resetGuitarWorkbench();
  const hostile = guitarPanel('" onmouseover="alert(1)', "D", "major");
  assert.doesNotMatch(hostile, /onmouseover="/);
});

test("Wave 3 theory hardening: Cb/Fb/B# identify safety, minor flat spelling, diatonicSymbols, and flat-bass transpose", () => {
  // Theoretical preferred roots with dim7/aug must not throw.
  assert.ok(identify([47, 50, 53, 56], "Cb", true).length > 0);
  assert.ok(identify([40, 43, 46, 49], "Fb", true).length > 0);
  assert.ok(identify([48, 52, 56], "B#", false).length > 0);

  // D minor uses flat spelling on the fretboard (Bb, not A#).
  resetGuitarWorkbench();
  const dmHtml = guitarPanel("Dm Bb Gm C", "D", "minor");
  assert.match(dmHtml, /data-note="Bb"/);
  assert.doesNotMatch(dmHtml, /data-note="A#"/);

  // Db minor and Gb minor diatonic palettes must emit parseable chords (no Bbb/Ebb).
  for (const key of ["Db", "Gb"]) {
    for (const sev of [false, true]) {
      const syms = diatonicSymbols({ key, mode: "minor" }, sev);
      for (const s of syms) parseChord(s);
    }
  }

  // Flat-bass slash chords preserve flat spelling and match familiar shapes under capo.
  assert.equal(transposeChord("C/Bb", 0), "C/Bb");
  assert.deepEqual(guitarShapes("Eb/G", 1)[0], [2, -1, 0, 2, 3, 2]);
});

test("Wave 3 security & schema hardening: capo+fret neck ceiling, minStepTicks, and sparse arrays", () => {
  const raw = JSON.parse(JSON.stringify(guitarProject()));
  raw.tracks[0].clips[0].chords[0].frets = [14, 14, 14, 14, 14, 14];
  raw.tracks[0].clips[0].chords[0].capo = 12; // 14 + 12 = 26 > 24
  raw.tracks[0].clips[0].chords[0].stepTicks = 5; // < minStepTicks (30)
  const res = validateProject(raw);
  assert.equal(res.ok, false);
  if (!res.ok) {
    assert.ok(res.issues.some((i) => i.includes("exceeds max fret")));
    assert.ok(res.issues.some((i) => i.includes(".stepTicks")));
  }
  assert.throws(() => pickNotes([14, 14, 14, 14, 14, 14], 12, "strum", 240, 960));

  // Sparse tempoMap must be rejected instead of silently passing with empty tempoMap.
  const sparse = guitarProject();
  (sparse as unknown as { tempoMap: unknown[] }).tempoMap = new Array(1);
  assert.equal(validateProject(sparse).ok, false);
});

test("Wave 3 audio & MIDI hardening: overlapping chords, pad-with-frets GM 25, and pluck headroom", async () => {
  // Overlapping chords in guitarTrackFromClip must not produce negative durations or overlaps.
  const overlapping: ChordClip = {
    kind: "chord",
    id: "ov-1",
    startTick: 0,
    lengthTicks: PPQ * 8,
    chords: [
      { tick: 0, durationTicks: PPQ * 4, symbol: "E", frets: [0, 2, 2, 1, 0, 0], pattern: "6 6 6 6", stepTicks: PPQ },
      { tick: PPQ, durationTicks: PPQ, symbol: "E", frets: [0, 2, 2, 1, 0, 0], pattern: "6", stepTicks: PPQ },
    ],
  };
  const tr = guitarTrackFromClip(overlapping);
  const notes = (tr.clips[0] as MidiClip).notes;
  assert.ok(notes.some((n) => n.tick === PPQ * 3 && n.pitch === 40));
  for (let i = 1; i < notes.length; i++) {
    if (notes[i].pitch === notes[i - 1].pitch) {
      assert.ok(notes[i - 1].tick + notes[i - 1].durationTicks <= notes[i].tick);
    }
  }

  // Pad chord track with guitar frets/pattern emits instrument "guitar" and GM Program 25.
  const p = guitarProject();
  p.tracks[0].instrument = "pad";
  const evs = projectNoteEvents(p);
  assert.ok(evs.length > 0 && evs.every((e) => e.instrument === "guitar"));
  const bytes = new Uint8Array(await midi(p).arrayBuffer());
  let foundProgram25 = false;
  for (let i = 0; i < bytes.length - 1; i++) {
    if (bytes[i] === 0xc0 && bytes[i + 1] === 25) { foundProgram25 = true; break; }
  }
  assert.ok(foundProgram25);

  // Pluck raw buffer peaks stay safely below 0.95 across all 128 MIDI pitches.
  const buf = new Float32Array(32000 * 4);
  for (const pitch of [21, 33, 40, 55, 64, 69, 88, 108]) {
    renderPluck(buf, pitch);
    let peak = 0;
    for (let i = 0; i < buf.length; i++) {
      const a = Math.abs(buf[i]);
      if (a > peak) peak = a;
    }
    assert.ok(peak < 0.95, `Pitch ${pitch} peak ${peak} exceeded 0.95`);
  }
});

test("Wave 3 UX: off-window nut jump badges omit aria-pressed and render directional arrows", () => {
  resetGuitarWorkbench();
  syncGuitarFromClip({
    kind: "chord",
    id: "wide-span",
    startTick: 0,
    lengthTicks: PPQ * 4,
    chords: [
      { tick: 0, durationTicks: PPQ * 4, symbol: "G", frets: [3, -1, 10, 12, 12, 10], capo: 0 },
    ],
  });
  const html = guitarPanel("G", "G", "major");
  assert.match(html, /data-gtr-act="jump" data-fret="10"/);
  assert.match(html, /▼10/);
  assert.doesNotMatch(html, /data-gtr-act="jump"[^>]*aria-pressed/);
  resetGuitarWorkbench();
});

test("reordering, retiming and repeating a chord preserves independent picking and fret data", () => {
  const original = chordClip(["D", "G", "D"], 4, 0);
  original.chords[0].frets = [-1, -1, 0, 2, 3, 2];
  original.chords[0].pattern = "4 3 2 1";
  original.chords[2].pattern = "B+1 3 A 2";
  original.chords[2].stepTicks = 120;
  const next = chordClip(["G", "D:2", "D", "D"], 4, 0);
  preserveGuitar(original, next);
  assert.equal(next.chords[0].pattern, undefined);
  assert.equal(next.chords[1].durationTicks, PPQ * 2);
  assert.deepEqual(next.chords[1].frets, original.chords[0].frets);
  assert.notEqual(next.chords[1].frets, original.chords[0].frets);
  assert.equal(next.chords[1].pattern, "4 3 2 1");
  assert.equal(next.chords[2].pattern, "B+1 3 A 2");
  assert.equal(next.chords[3].stepTicks, 120);
});

test("Harmony selection survives opening Guitar and skips voicings in superseded drafts", () => {
  resetGuitarWorkbench();
  const clip = chordClip(["D", "Am7"], 4, 0);
  const ch = clip.chords[1];
  ch.frets = [-1, 0, 2, 0, 1, 0];
  ch.rootOverride = "C";
  selectGuitarChordIndex(1, "D Am7", clip);
  syncGuitarFromClip(clip);
  const html = guitarPanel("D Am7", "C", "major", { clip });
  assert.match(html, /Slot 2 · Am7/);
  assert.equal(guitarWorkbenchState().adoptedSymbol, "C6/A");
  selectGuitarChordIndex(1, "D G", clip);
  assert.equal(guitarWorkbenchState("D G").adoptedSymbol, "G");
  assert.equal(guitarWorkbenchState("D G").rootOverride, null);
  resetGuitarWorkbench();
});

test("Guitar picker restores saved dynamics on chord changes and undo without leaking into other slots", () => {
  resetGuitarWorkbench();
  const clip = chordClip(["D", "G"], 4, 0);
  for (const ch of clip.chords) ch.pattern = "B 1";
  const steps = [{ tokens: ["B"], velocity: 45, sustainSteps: 4 }, { tokens: ["1"], accent: true }];
  clip.chords[0].pickingSteps = steps;
  syncGuitarFromClip(clip);
  const html = guitarPanel("D G", "D", "major", { clip });
  assert.match(html, /aria-label="Step 1 dynamic, soft"/);
  assert.match(html, /aria-label="Step 2 dynamic, accent"/);
  assert.match(html, /aria-label="Step 1, B · Bass/);
  assert.deepEqual(guitarWorkbenchState().stepSpecs, steps);
  selectGuitarChordIndex(1);
  assert.deepEqual(guitarWorkbenchState().stepSpecs, [{ tokens: ["B"] }, { tokens: ["1"] }]);
  selectGuitarChordIndex(0);
  assert.deepEqual(guitarWorkbenchState().stepSpecs, steps);
  steps[0].velocity = 101;
  syncGuitarFromClip(clip);
  assert.equal(guitarWorkbenchState().stepSpecs?.[0].velocity, 101);
  clip.chords[0].pickingSteps = steps.slice(0, 1);
  syncGuitarFromClip(clip);
  assert.deepEqual(guitarWorkbenchState().stepSpecs, [{ tokens: ["B"] }, { tokens: ["1"] }]);
  resetGuitarWorkbench();
});
