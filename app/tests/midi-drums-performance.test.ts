import assert from "node:assert/strict";
import test from "node:test";
import { perfMsToAudioTime } from "../src/audio/midiClock.ts";
import { MeterMap, TempoMap } from "../src/audio/tempo.ts";
import { Transport, type Sink, type TransportEvent } from "../src/audio/transport.ts";
import { PPQ, newProject, validateProject, type MidiClip, type Project } from "../src/storage/project.ts";
import {
  chordTonesAtTick,
  snapPitchToScale,
  spellPitchInKey,
  transformMidiClip,
} from "../src/studio/dawTools.ts";
import {
  MidiRecorder,
  QWERTY_LAYOUT,
  parseRawMidiMessage,
  qwertyPitch,
  type TickClockBridge,
} from "../src/studio/livePerformance.ts";
import { midi } from "../src/studio/midi.ts";
import {
  MIDI_IMPORT_LIMITS,
  MidiImportError,
  importMidiToProject,
  parseMidiFile,
} from "../src/studio/midiImport.ts";
import { buildQuantizeState, renderRoll } from "../src/studio/roll.ts";
import {
  EXTENDED_DRUM_LANES,
  GROOVE_EXAMPLES,
  applyDrumSwingInClip,
  buildGrooveExampleClip,
  clearDrumBarInClip,
  computeClipBarSpecs,
  copyDrumBarInClip,
  readDrumBarVelocities,
  renderMeterAwareSequencer,
  rotateDrumLaneInClip,
  setDrumClipBars,
  setDrumStepVelocityInClip,
  toggleDrumStepInClip,
  varyDrumBarInClip,
} from "../src/studio/stepSequencer.ts";

// ── Helpers for synthetic Standard MIDI File construction ────────────────────
function vlq(n: number): number[] {
  let v = Math.max(0, Math.round(n));
  const out = [v & 0x7f];
  v >>= 7;
  while (v > 0) {
    out.unshift((v & 0x7f) | 0x80);
    v >>= 7;
  }
  return out;
}

function u16(n: number): number[] {
  return [(n >> 8) & 0xff, n & 0xff];
}

function u32(n: number): number[] {
  return [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];
}

function buildTrackChunk(events: Array<{ tick: number; bytes: number[] }>): number[] {
  const sorted = [...events].sort((a, b) => a.tick - b.tick);
  const body: number[] = [];
  let lastTick = 0;
  for (const ev of sorted) {
    body.push(...vlq(ev.tick - lastTick), ...ev.bytes);
    lastTick = ev.tick;
  }
  body.push(0, 0xff, 0x2f, 0x00); // End of Track
  return [0x4d, 0x54, 0x72, 0x6b, ...u32(body.length), ...body];
}

function buildSmf(format: number, division: number, tracks: number[][]): Uint8Array {
  const header = [
    0x4d, 0x54, 0x68, 0x64,
    ...u32(6),
    ...u16(format),
    ...u16(tracks.length),
    ...u16(division),
  ];
  const out: number[] = [...header];
  for (const t of tracks) out.push(...t);
  return new Uint8Array(out);
}

function makeFakeSink(): Sink & { now: number } {
  const sink = {
    now: 10.0,
    schedule: (_event: TransportEvent, _at: number, _dur: number) => ({}),
    cancel: () => {},
    silence: () => {},
  };
  return sink;
}

function makeBaseProject(name = "Test"): Project {
  const p = newProject("test-proj", name);
  p.tracks = [
    {
      id: "chords-1",
      name: "Chords",
      kind: "chord",
      instrument: "piano",
      gainDb: -3,
      pan: 0,
      mute: false,
      solo: false,
      clips: [],
    },
    {
      id: "midi-1",
      name: "Lead",
      kind: "midi",
      instrument: "piano",
      gainDb: -3,
      pan: 0,
      mute: false,
      solo: false,
      clips: [],
    },
  ];
  return p;
}

// ── 1. Audio-clock calibration (44.1 kHz & 48 kHz) & Transport.tickAtAudioTime ──
test("Step 04 clock calibration works at 44.1 kHz and 48 kHz and Transport maps tempo + loop + count-in", () => {
  for (const sampleRate of [44100, 48000]) {
    const fakeCtx = {
      currentTime: 12.5,
      sampleRate,
      getOutputTimestamp: () => ({ contextTime: 12.48, performanceTime: 5000 }),
    };

    const cal = perfMsToAudioTime(fakeCtx, 5025, 5030);
    assert.equal(cal.usedOutputTimestamp, true);
    assert.equal(cal.sampleRate, sampleRate);
    assert.ok(Math.abs(cal.audioTime - 12.505) < 1e-6, `Expected 12.505 at ${sampleRate} Hz, got ${cal.audioTime}`);

    // Fallback when getOutputTimestamp returns 0
    const fallbackCtx = {
      currentTime: 12.5,
      sampleRate,
      getOutputTimestamp: () => ({ contextTime: 0, performanceTime: 0 }),
    };
    const fb = perfMsToAudioTime(fallbackCtx, 5020, 5030);
    assert.equal(fb.usedOutputTimestamp, false);
    assert.ok(Math.abs(fb.audioTime - (12.5 - 0.01)) < 1e-6, `Fallback failed at ${sampleRate} Hz`);
  }

  // Transport.tickAtAudioTime across tempo change (92 -> 126 BPM) and loop wrap
  const sink = makeFakeSink();
  const tempo = new TempoMap([
    { tick: 0, bpm: 92 },
    { tick: PPQ * 4, bpm: 126 },
  ]);
  const meter = new MeterMap([{ tick: 0, numerator: 4, denominator: 4 }]);
  const transport = new Transport({
    clock: () => sink.now,
    sink,
    tempoMap: tempo,
    meterMap: meter,
    provider: () => [],
    timer: { setInterval: () => 1, clearInterval: () => {} },
    startLatencySeconds: (4 * 60) / 92, // 4-beat count-in at 92 BPM
  });
  transport.setEndTick(PPQ * 16);

  transport.play();
  const countInSec = (4 * 60) / 92;
  // During count-in, tickAtAudioTime returns null
  assert.equal(transport.tickAtAudioTime(sink.now + 0.2), null);

  // Exactly 1 bar after count-in ends -> tick PPQ * 4
  const afterBar1 = sink.now + countInSec + tempo.tickToSeconds(PPQ * 4);
  const t1 = transport.tickAtAudioTime(afterBar1);
  assert.ok(t1 !== null && Math.abs(t1 - PPQ * 4) < 0.5, `Expected ${PPQ * 4}, got ${t1}`);

  // 2 beats into bar 2 (now at 126 BPM) -> tick PPQ * 6
  const afterBar1Beat2 = sink.now + countInSec + tempo.tickToSeconds(PPQ * 6);
  const t2 = transport.tickAtAudioTime(afterBar1Beat2);
  assert.ok(t2 !== null && Math.abs(t2 - PPQ * 6) < 0.5, `Expected ${PPQ * 6}, got ${t2}`);

  // Loop wrap: loop [0, PPQ*4], query at 1.5 bars after count-in -> wraps to PPQ*2
  transport.stop();
  transport.setLoop({ startTick: 0, endTick: PPQ * 4 });
  transport.play();
  const loopDur = tempo.tickToSeconds(PPQ * 4);
  const wrappedTick = transport.tickAtAudioTime(sink.now + countInSec + loopDur * 1.5);
  assert.ok(wrappedTick !== null && Math.abs(wrappedTick - PPQ * 2) < 0.5, `Expected ${PPQ * 2}, got ${wrappedTick}`);
  transport.dispose();
});

// ── 2. Live performance: QWERTY, raw MIDI parsing, MidiRecorder (sustain, punch, loop wrap, New Take vs Overdub) ──
test("Step 04 live performance: QWERTY, note-on vel=0, CC64 sustain, punch, loop wrap, New Take vs Overdub", () => {
  // QWERTY layout & octave shifting
  assert.ok(QWERTY_LAYOUT.length >= 18);
  assert.equal(qwertyPitch("KeyZ", 4), 60); // C4
  assert.equal(qwertyPitch("KeyZ", 3), 48); // C3
  assert.equal(qwertyPitch("KeyQ", 4), 72); // C5
  assert.equal(qwertyPitch("UnknownKey", 4), null);

  // Raw MIDI message parsing
  assert.deepEqual(parseRawMidiMessage(new Uint8Array([0x90, 60, 100])), {
    kind: "note-on", channel: 0, pitch: 60, velocity: 100,
  });
  // Note-on with velocity 0 MUST be interpreted as note-off
  assert.deepEqual(parseRawMidiMessage(new Uint8Array([0x90, 60, 0])), {
    kind: "note-off", channel: 0, pitch: 60, velocity: 0,
  });
  assert.deepEqual(parseRawMidiMessage(new Uint8Array([0x80, 60, 64])), {
    kind: "note-off", channel: 0, pitch: 60, velocity: 64,
  });
  assert.deepEqual(parseRawMidiMessage(new Uint8Array([0xb0, 64, 127])), {
    kind: "sustain", channel: 0, sustainDown: true,
  });
  assert.deepEqual(parseRawMidiMessage(new Uint8Array([0xb0, 64, 0])), {
    kind: "sustain", channel: 0, sustainDown: false,
  });

  // MidiRecorder with simulated audio clock, sustain, punch region, and loop wrap
  let fakeTick: number | null = 0;
  let fakeAudioTime = 0;
  const bridge: TickClockBridge = {
    ctx: {
      get currentTime() { return fakeAudioTime; },
      sampleRate: 48000,
    },
    tickAtAudioTime: (t) => (t < 0 ? null : fakeTick),
    positionTick: () => fakeTick ?? 0,
  };
  const recorder = new MidiRecorder();

  const baseProject = makeBaseProject("Capture Test");
  const midiTrack = baseProject.tracks.find((t) => t.kind === "midi")!;
  midiTrack.clips = [
    {
      id: "existing-clip",
      kind: "midi",
      name: "Existing",
      startTick: 0,
      lengthTicks: PPQ * 4,
      notes: [{ tick: 0, durationTicks: PPQ, pitch: 48, velocity: 90 }],
    },
  ];

  // Start recording with punch [PPQ, PPQ * 4]
  recorder.start(0, { startTick: PPQ, endTick: PPQ * 4 });

  // Count-in event (tickAtAudioTime returns null) is ignored
  fakeAudioTime = -0.5;
  recorder.noteOn(60, 100, bridge);
  // Pre-punch event at tick 100 is ignored
  fakeAudioTime = 1.0;
  fakeTick = 100;
  recorder.noteOn(62, 100, bridge);

  // Inside punch: note with CC64 sustain held past note-off
  fakeAudioTime = 2.0;
  fakeTick = PPQ + 23; // unquantized raw timing!
  recorder.noteOn(64, 96, bridge);
  fakeAudioTime = 2.5;
  fakeTick = PPQ * 2;
  recorder.setSustain(true, bridge);
  fakeAudioTime = 2.7;
  fakeTick = PPQ * 2 + 100;
  recorder.noteOff(64, bridge); // sustained by pedal
  fakeAudioTime = 3.2;
  fakeTick = PPQ * 3 + 15;
  recorder.setSustain(false, bridge); // releases pitch 64 here

  // Loop wrap flush: hold a note across loop wrap -> closes cleanly at loop end without negative duration
  fakeAudioTime = 3.5;
  fakeTick = PPQ * 3 + 240;
  recorder.noteOn(67, 105, bridge);
  recorder.flushAtBoundary(PPQ * 4);

  const captured = recorder.stop(PPQ * 4);
  assert.equal(captured.length, 2);
  // Raw unquantized onset preserved
  assert.equal(captured[0].pitch, 64);
  assert.equal(captured[0].absStartTick, PPQ + 23);
  assert.equal(captured[0].durationTicks, PPQ * 3 + 15 - (PPQ + 23));
  // Loop-wrapped note closed cleanly with positive duration
  assert.equal(captured[1].pitch, 67);
  assert.equal(captured[1].absStartTick, PPQ * 3 + 240);
  assert.equal(captured[1].durationTicks, 240);

  // Overdub merges with existing clip notes
  const odRes = recorder.commitToProject(baseProject, midiTrack.id, "overdub", captured, "existing-clip");
  assert.ok(odRes);
  assert.equal(validateProject(odRes.project).ok, true);
  const odTrack = odRes.project.tracks.find((t) => t.id === midiTrack.id)!;
  assert.equal(odTrack.clips.length, 1);
  assert.equal((odTrack.clips[0] as MidiClip).notes.length, 3); // 1 existing + 2 recorded

  // New Take creates a clean validated clip
  const ntRes = recorder.commitToProject(baseProject, midiTrack.id, "new-take", captured);
  assert.ok(ntRes);
  assert.equal(validateProject(ntRes.project).ok, true);
  const ntTrack = ntRes.project.tracks.find((t) => t.id === midiTrack.id)!;
  assert.ok(ntTrack.clips.some((c) => c.kind === "midi" && c.notes.some((n) => n.pitch === 64)));
});

// ── 3. Piano Roll: enharmonic spelling, chord tones, fold modes, ghost overlay, non-drifting quantize/swing/humanize ──
test("Step 04 Piano Roll: enharmonics, chord tones, fold modes, ghost track, and non-drifting transformMidiClip", () => {
  // Enharmonic spelling in flat vs sharp keys
  assert.equal(spellPitchInKey(58, "F", "major"), "Bb3");
  assert.equal(spellPitchInKey(58, "Bb", "major"), "Bb3");
  assert.equal(spellPitchInKey(66, "D", "major"), "F#4");
  assert.equal(spellPitchInKey(66, "G", "major"), "F#4");
  assert.ok([60, 62].includes(snapPitchToScale(61, "C", "major"))); // C# -> C or D in C major

  // Chord tones at tick from Studio chord track
  const proj = makeBaseProject("Roll Test");
  const chordTrack = proj.tracks.find((t) => t.kind === "chord")!;
  chordTrack.clips = [
    {
      id: "ch1",
      kind: "chord",
      name: "Verse",
      startTick: 0,
      lengthTicks: PPQ * 8,
      chords: [
        { tick: 0, durationTicks: PPQ * 4, symbol: "Dm7" },
        { tick: PPQ * 4, durationTicks: PPQ * 4, symbol: "G7" },
      ],
    },
  ];
  const dm7 = chordTonesAtTick(proj, PPQ);
  assert.ok(dm7 && dm7.symbol === "Dm7" && dm7.pitchClasses.has(2) && dm7.pitchClasses.has(5) && dm7.pitchClasses.has(9) && dm7.pitchClasses.has(0));
  const g7 = chordTonesAtTick(proj, PPQ * 5);
  assert.ok(g7 && g7.symbol === "G7" && g7.pitchClasses.has(7) && g7.pitchClasses.has(11));

  // Non-drifting transformMidiClip from original snapshot
  const original: MidiClip = {
    id: "m1",
    kind: "midi",
    name: "Lead",
    startTick: 0,
    lengthTicks: PPQ * 4,
    notes: [
      { tick: 18, durationTicks: 210, pitch: 60, velocity: 90 },
      { tick: 255, durationTicks: 220, pitch: 64, velocity: 84 },
      { tick: 492, durationTicks: 230, pitch: 67, velocity: 96 },
      { tick: 735, durationTicks: 215, pitch: 72, velocity: 88 },
    ],
  };

  // Repeatedly evaluating from original snapshot with different sliders and returning to same params
  // yields bit-for-bit identical output (zero cumulative drift, swing applied once)
  const opts = {
    gridTicks: PPQ / 2,
    strength: 0.75,
    quantizeOnset: true,
    quantizeDuration: true,
    swingPercent: 60,
    humanizeTimingTicks: 8,
    humanizeVelocitySpread: 0.1,
    seed: 42,
  };
  const run1 = transformMidiClip(original, opts);
  const intermediate = transformMidiClip(original, { ...opts, swingPercent: 66, strength: 1 });
  const run2 = transformMidiClip(original, opts);
  assert.deepEqual(run1.clip, run2.clip);
  assert.ok(run1.stats.movedCount > 0);
  assert.ok(intermediate.clip.notes.every((n) => n.tick >= 0 && n.tick < original.lengthTicks && n.velocity >= 1 && n.velocity <= 127));

  // Subset selection only modifies selected indices
  const subsetRun = transformMidiClip(original, {
    gridTicks: PPQ / 2,
    strength: 1,
    quantizeOnset: true,
    selectedIndices: new Set([1]),
  });
  assert.equal(subsetRun.clip.notes[0].tick, original.notes[0].tick);
  assert.equal(subsetRun.clip.notes[1].tick, PPQ / 2);
  assert.equal(subsetRun.stats.affectedCount, 1);

  // Render Piano Roll in fold-to-scale mode with an off-scale note (C#4 = 61 in C major) and ghost track
  const midiTrack = proj.tracks.find((t) => t.kind === "midi")!;
  midiTrack.clips = [
    {
      id: "lead-clip",
      kind: "midi",
      name: "Lead",
      startTick: 0,
      lengthTicks: PPQ * 4,
      notes: [
        { tick: 0, durationTicks: PPQ, pitch: 60, velocity: 96 },
        { tick: PPQ, durationTicks: PPQ, pitch: 61, velocity: 90 }, // off-scale C#4!
      ],
    },
  ];
  const ghostTrackId = "ghost-bass";
  proj.tracks.push({
    id: ghostTrackId,
    name: "Ghost Bass",
    kind: "midi",
    instrument: "bass",
    gainDb: -3,
    pan: 0,
    mute: false,
    solo: false,
    clips: [
      {
        id: "gb1",
        kind: "midi",
        name: "Bass Line",
        startTick: 0,
        lengthTicks: PPQ * 4,
        notes: [{ tick: 0, durationTicks: PPQ * 2, pitch: 62, velocity: 95 }],
      },
    ],
  });

  const leadClip = midiTrack.clips[0] as MidiClip;
  const html = renderRoll({
    step: PPQ / 4,
    page: 0,
    octave: 4,
    velocity: 96,
    length: 1,
    track: midiTrack,
    clip: leadClip,
    project: proj,
    key: "C",
    mode: "major",
    foldMode: "scale",
    ghostTrackId,
    quantizeState: buildQuantizeState(leadClip, { gridTicks: PPQ / 2 }),
  });
  // Off-scale note C#4 (pitch 61) MUST remain visible and editable even when folded to scale!
  assert.match(html, /data-pitch="61"/);
  assert.match(html, /data-note="1"/);
  // Ghost note rendered with read-only class
  assert.match(html, /roll-ghost-note/);
  // Chord tones highlighted & quantize panel rendered
  assert.match(html, /chord-tone/);
  assert.match(html, /roll-quantize-panel/);
});

// ── 4. Meter-aware 1/2/4/8-bar Drum Sequencer editing MidiClip.notes directly ──
test("Step 04 Drum Sequencer: meter-aware 4/4, 3/4, 6/8, direct MidiClip edits, unsupported pitch preservation, examples", () => {
  // 4/4, 3/4, 6/8 bar specs
  const specs44 = computeClipBarSpecs(0, PPQ * 4 * 2, [{ tick: 0, numerator: 4, denominator: 4 }]);
  assert.equal(specs44.length, 2);
  assert.equal(specs44[0].stepsPerBar, 16);
  assert.equal(specs44[0].beatGroupSize, 4);

  const specs34 = computeClipBarSpecs(0, PPQ * 3 * 2, [{ tick: 0, numerator: 3, denominator: 4 }]);
  assert.equal(specs34.length, 2);
  assert.equal(specs34[0].stepsPerBar, 12);

  const specs68 = computeClipBarSpecs(0, PPQ * 3 * 2, [{ tick: 0, numerator: 6, denominator: 8 }]);
  assert.equal(specs68.length, 2);
  assert.equal(specs68[0].stepsPerBar, 12);
  assert.equal(specs68[0].beatGroupSize, 6);

  // Direct MidiClip.notes editing + unsupported pitch (56 cowbell) preservation
  const sigs = [{ tick: 0, numerator: 4, denominator: 4 }];
  let clip: MidiClip = {
    id: "drums-1",
    kind: "midi",
    name: "Kit",
    startTick: 0,
    lengthTicks: PPQ * 4,
    notes: [
      { tick: 0, durationTicks: 120, pitch: 56, velocity: 99 }, // unsupported cowbell
    ],
  };
  const spec = computeClipBarSpecs(0, clip.lengthTicks, sigs)[0];
  clip = toggleDrumStepInClip(clip, spec, 36, 0, 50, false);
  clip = setDrumStepVelocityInClip(clip, spec, 38, 4, 120, 50);
  assert.ok(clip.notes.some((n) => n.pitch === 56 && n.tick === 0));
  assert.ok(clip.notes.some((n) => n.pitch === 36 && n.tick === 0));
  assert.ok(clip.notes.some((n) => n.pitch === 38 && n.tick === 480 && n.velocity === 120));

  // Non-compounding swing: applying 60% twice produces exact same ticks
  const swung1 = applyDrumSwingInClip(clip, sigs, 60);
  const swung2 = applyDrumSwingInClip(swung1, sigs, 60);
  assert.deepEqual(swung1.notes, swung2.notes);

  // Expand to 4 bars, copy bar 1 -> bar 2, rotate lane, vary bar 4, clear bar 3 (preserves cowbell in bar 1)
  clip = setDrumClipBars(clip, 4, sigs);
  assert.equal(clip.lengthTicks, PPQ * 4 * 4);
  const specs4 = computeClipBarSpecs(0, clip.lengthTicks, sigs);
  clip = copyDrumBarInClip(clip, specs4[0], specs4[1]);
  clip = rotateDrumLaneInClip(clip, specs4[1], 36, 1, 50);
  const rotatedGrid = readDrumBarVelocities(clip, specs4[1]);
  assert.ok(rotatedGrid.kick[1] > 0);
  clip = varyDrumBarInClip(clip, specs4[3], 50);
  clip = clearDrumBarInClip(clip, specs4[2]);
  assert.ok(clip.notes.some((n) => n.pitch === 56)); // unsupported pitch still intact

  // Both original 4-bar example grooves validate and have a distinct bar-4 fill
  assert.equal(GROOVE_EXAMPLES.length, 2);
  for (const ex of GROOVE_EXAMPLES) {
    const exClip = buildGrooveExampleClip(ex.id, { id: `ex-${ex.id}`, kind: "midi", name: ex.name, startTick: 0, lengthTicks: PPQ * 4, notes: [] }, sigs);
    assert.equal(exClip.lengthTicks, PPQ * 4 * 4);
    const bar1Notes = exClip.notes.filter((n) => n.tick < PPQ * 4);
    const bar4Notes = exClip.notes.filter((n) => n.tick >= PPQ * 4 * 3);
    assert.ok(bar1Notes.length > 0 && bar4Notes.length > 0);
    assert.notDeepEqual(
      bar1Notes.map((n) => `${n.tick}:${n.pitch}`),
      bar4Notes.map((n) => `${n.tick - PPQ * 12}:${n.pitch}`),
      `Expected bar 4 fill to differ from bar 1 in ${ex.id}`,
    );
  }

  // Render meter-aware sequencer HTML
  const seqHtml = renderMeterAwareSequencer({
    clip,
    timeSignatures: sigs,
    activeBar: 0,
    swing: 58,
    mutedPitches: new Set([42]),
    trackName: "Drums",
  });
  assert.match(seqHtml, /4\/4/);
  assert.ok(EXTENDED_DRUM_LANES.every((l) => seqHtml.includes(l.family)));
  assert.match(seqHtml, /data-act="seq-mute-lane"/);
});

// ── 5. SMF Type 0 & Type 1 PPQ Importer + Round-Trip Verification of Exporter + Corrupt Rejection ──
test("Step 04 MIDI interchange: tuplets, overlaps, CC64 sustain, pickup, tempo/meter change, ch10 drums, round-trip, and corrupt rejection", async () => {
  // Tempo track: 92 BPM at tick 0 -> 126 BPM at bar 2 (tick 1920); 4/4 at tick 0 -> 3/4 at bar 2 (tick 1920)
  const us92 = Math.round(60_000_000 / 92);
  const us126 = Math.round(60_000_000 / 126);
  const metaTrack = buildTrackChunk([
    { tick: 0, bytes: [0xff, 0x51, 0x03, (us92 >> 16) & 0xff, (us92 >> 8) & 0xff, us92 & 0xff] },
    { tick: 0, bytes: [0xff, 0x58, 0x04, 4, 2, 24, 8] }, // 4/4
    { tick: 1920, bytes: [0xff, 0x51, 0x03, (us126 >> 16) & 0xff, (us126 >> 8) & 0xff, us126 & 0xff] },
    { tick: 1920, bytes: [0xff, 0x58, 0x04, 3, 2, 24, 8] }, // 3/4
  ]);

  // Melodic track (channel 0): pickup at tick 240, tuplets (160-tick eighth triplets), overlapping equal-pitch C4, CC64 sustain
  const melodyTrack = buildTrackChunk([
    { tick: 0, bytes: [0xff, 0x03, 4, 0x4c, 0x65, 0x61, 0x64] }, // Track name "Lead"
    { tick: 0, bytes: [0xc0, 25] }, // GM 25 Steel Guitar
    // Pickup note at tick 240..480
    { tick: 240, bytes: [0x90, 62, 88] },
    { tick: 480, bytes: [0x90, 62, 0] }, // Note-on vel=0 as note-off
    // Eighth-note triplets: 480, 640, 800
    { tick: 480, bytes: [0x90, 64, 92] },
    { tick: 630, bytes: [0x80, 64, 0] },
    { tick: 640, bytes: [0x90, 65, 92] },
    { tick: 790, bytes: [0x80, 65, 0] },
    { tick: 800, bytes: [0x90, 67, 96] },
    { tick: 950, bytes: [0x80, 67, 0] },
    // Overlapping equal-pitch C4 (60): first starts 960, second starts 1120 before first ends at 1440
    { tick: 960, bytes: [0x90, 60, 90] },
    { tick: 1120, bytes: [0x90, 60, 100] },
    { tick: 1440, bytes: [0x80, 60, 0] },
    { tick: 1440, bytes: [0x80, 60, 0] },
    // CC64 sustain: note at 1920..2040 sustained until CC64 off at 2400
    { tick: 1920, bytes: [0xb0, 64, 127] },
    { tick: 1920, bytes: [0x90, 69, 94] },
    { tick: 2040, bytes: [0x80, 69, 0] },
    { tick: 2400, bytes: [0xb0, 64, 0] },
  ]);

  // Percussion track (channel 10 -> index 9)
  const drumTrack = buildTrackChunk([
    { tick: 0, bytes: [0x99, 36, 112] },
    { tick: 120, bytes: [0x89, 36, 0] },
    { tick: 480, bytes: [0x99, 38, 104] },
    { tick: 600, bytes: [0x89, 38, 0] },
  ]);

  const smfBytes = buildSmf(1, 480, [metaTrack, melodyTrack, drumTrack]);
  const parsed = parseMidiFile(smfBytes);
  assert.equal(parsed.format, 1);
  assert.equal(parsed.tempoMap.length, 2);
  assert.equal(parsed.tempoMap[0].bpm, 92);
  assert.equal(parsed.tempoMap[1].tick, 1920);
  assert.equal(parsed.tempoMap[1].bpm, 126);
  assert.equal(parsed.timeSignatures.length, 2);
  assert.equal(parsed.timeSignatures[1].numerator, 3);

  const lead = parsed.tracks.find((t) => t.name === "Lead")!;
  assert.ok(lead && !lead.isDrum);
  // Tuplets preserved at 480, 640, 800
  assert.ok(lead.notes.some((n) => n.pitch === 64 && n.tick === 480));
  assert.ok(lead.notes.some((n) => n.pitch === 65 && n.tick === 640));
  assert.ok(lead.notes.some((n) => n.pitch === 67 && n.tick === 800));
  // Overlapping C4 trimmed cleanly to 160 ticks (960..1120)
  const c4s = lead.notes.filter((n) => n.pitch === 60);
  assert.equal(c4s.length, 2);
  assert.equal(c4s[0].tick, 960);
  assert.equal(c4s[0].durationTicks, 160);
  // CC64 sustained note A4 (69) extends from 1920 to 2400 (duration 480)
  const a4 = lead.notes.find((n) => n.pitch === 69)!;
  assert.equal(a4.tick, 1920);
  assert.equal(a4.durationTicks, 480);

  // Channel 10 percussion detected as drums
  const drums = parsed.tracks.find((t) => t.isDrum)!;
  assert.ok(drums && drums.channel === 9 && drums.notes.length === 2);

  // Import as new project & align to current project
  const baseProj = makeBaseProject("Base");
  const importedNew = importMidiToProject(parsed, { mode: "new-project", projectName: "Imported Song" });
  assert.equal(validateProject(importedNew).ok, true);
  assert.equal(importedNew.tempoMap[0].bpm, 92);
  assert.equal(importedNew.timeSignatures[1].numerator, 3);

  const importedAligned = importMidiToProject(parsed, { mode: "align-current", currentProject: baseProj });
  assert.equal(validateProject(importedAligned).ok, true);
  assert.equal(importedAligned.tempoMap[0].bpm, baseProj.tempoMap[0].bpm);

  // Independent verification of existing SMF exporter (midi()) via parseMidiFile()
  const exportedBlob = midi(importedNew);
  const exportedBytes = new Uint8Array(await exportedBlob.arrayBuffer());
  const reparsed = parseMidiFile(exportedBytes);
  assert.equal(reparsed.tempoMap[0].bpm, 92);
  assert.equal(reparsed.tempoMap[1].bpm, 126);
  const reparsedLead = reparsed.tracks.find((t) => !t.isDrum)!;
  assert.ok(reparsedLead.notes.some((n) => n.pitch === 65 && n.tick === 640));
  assert.ok(reparsedLead.notes.some((n) => n.pitch === 69 && n.tick === 1920 && n.durationTicks === 480));
  const reparsedDrums = reparsed.tracks.find((t) => t.isDrum)!;
  assert.ok(reparsedDrums.notes.some((n) => n.pitch === 36 && n.tick === 0));

  // Error safety: SMPTE time-division, truncated chunk, Type 2, corrupt header, oversize
  const smpte = buildSmf(1, 0xe728, [drumTrack]);
  assert.throws(() => parseMidiFile(smpte), (e: unknown) => e instanceof MidiImportError && /SMPTE/i.test(e.message));

  const truncated = smfBytes.slice(0, smfBytes.length - 12);
  assert.throws(() => parseMidiFile(truncated), (e: unknown) => e instanceof MidiImportError && /truncat/i.test(e.message));

  const type2 = buildSmf(2, 480, [drumTrack]);
  assert.throws(() => parseMidiFile(type2), (e: unknown) => e instanceof MidiImportError && /format|type/i.test(e.message));

  assert.throws(() => parseMidiFile(new Uint8Array([1, 2, 3, 4])), (e: unknown) => e instanceof MidiImportError);
  assert.ok(MIDI_IMPORT_LIMITS.maxBytes === 5 * 1024 * 1024);
});
