import test from "node:test";
import assert from "node:assert/strict";
import {
  PPQ, parseProject, type AudioClip, type ChordClip, type MidiClip, type Project, type Track,
} from "../src/storage/project.ts";
import { MeterMap, TempoMap } from "../src/audio/tempo.ts";
import { projectEventProvider } from "../src/audio/events.ts";
import {
  ArrangementCoord, SNAP_OPTIONS, anchoredZoomScrollLeft, computeRulerBars, fitRangeZoom,
} from "../src/studio/arrangementCoord.ts";
import {
  addSectionMarker, deleteSectionMarker, duplicateClips, moveClips, moveSectionMarker,
  rejoinClips, renameClip, renameSectionMarker, renameTrack, reorderTrack, setTrackColor,
  splitClip, trimClipLeft, trimClipRight,
} from "../src/studio/arrange.ts";
import { getWaveformMipmap, pickPeakLevel, samplePeakRange } from "../src/studio/recording.ts";

/** Build the Step 03 adversarial seeded project:
 * - Two tempo changes: 80 BPM (bar 1), 120 BPM (bar 3 / tick 3840), 96 BPM (bar 6 / tick 9120)
 * - 4/4 for bars 1–4 (ticks 0..7680), then 3/4 starting at bar 5 (tick 7680)
 * - Inserted rests (gap between bar 2 end and bar 3 start)
 * - Held MIDI note crossing a split point (bar 2 beat 1 -> bar 2 beat 4)
 * - Capo fingerstyle chord clip with slash chords, frets, capo 2, pattern, stepTicks, uneven durations
 * - Stereo audio clip crossing the 80 -> 120 BPM tempo boundary
 * - Muted lane with clips preserved across edits
 */
function buildAdversarialProject(): Project {
  const chordClip: ChordClip = {
    kind: "chord",
    id: "clip-capo-gtr",
    name: "Verse Guitar",
    section: "Verse",
    startTick: 0,
    lengthTicks: PPQ * 6, // 1.5 bars of 4/4 (bar 1 + 2 beats of bar 2, then rest until bar 3)
    chords: [
      {
        tick: 0,
        durationTicks: PPQ * 3,
        symbol: "D/F#",
        frets: [2, 0, 0, 2, 3, 2],
        capo: 2,
        pattern: "B 3 2 1 A 3 2 1",
        stepTicks: 120,
      },
      {
        tick: PPQ * 3,
        durationTicks: PPQ * 3,
        symbol: "A/E",
        frets: [0, 0, 2, 2, 2, 0],
        capo: 2,
        pattern: "B+2 3 A 1 B 2 A 3",
        stepTicks: 120,
      },
    ],
  };

  const midiClip: MidiClip = {
    kind: "midi",
    id: "clip-melody",
    name: "Held Melody",
    startTick: PPQ * 4, // bar 2
    lengthTicks: PPQ * 4,
    notes: [
      // Held note crossing the midpoint cut at tick 960 (bar 2 beat 3)
      { tick: 480, durationTicks: 960, pitch: 64, velocity: 92 },
      // Note starting strictly after the cut
      { tick: 1440, durationTicks: 480, pitch: 67, velocity: 88 },
    ],
  };

  const drumClip: MidiClip = {
    kind: "midi",
    id: "clip-drums",
    name: "Verse Beat",
    startTick: PPQ * 8, // bar 3 (after rest)
    lengthTicks: PPQ * 8, // bars 3–4 (4/4)
    notes: [
      { tick: 0, durationTicks: 120, pitch: 36, velocity: 100 },
      { tick: 480, durationTicks: 120, pitch: 38, velocity: 95 },
    ],
  };

  const audioClip: AudioClip = {
    kind: "audio",
    id: "clip-stereo-vox",
    name: "Scratch Vocal",
    audioId: "stereo-pulse-take",
    startTick: PPQ * 6, // bar 2 beat 3 (2880 ticks, in 80 BPM) -> crosses 3840 (120 BPM)
    lengthTicks: PPQ * 6, // ends at tick 5760 (in 120 BPM)
    offsetSeconds: 0.25,
    recordedBpm: 80,
    sourceDurationSeconds: 4.0,
  };

  const mutedMidiClip: MidiClip = {
    kind: "midi",
    id: "clip-muted-pad",
    name: "Muted Scratch",
    startTick: PPQ * 16, // bar 5 (3/4 starts here!)
    lengthTicks: PPQ * 3, // 1 full bar of 3/4
    notes: [{ tick: 0, durationTicks: PPQ * 3, pitch: 60, velocity: 70 }],
  };

  const tracks: Track[] = [
    { id: "t-chord", name: "Capo Guitar", kind: "chord", instrument: "acoustic-guitar", color: "#c97a3a", gainDb: 0, pan: 0, mute: false, solo: false, clips: [chordClip] },
    { id: "t-midi", name: "Lead Keys", kind: "midi", instrument: "piano", color: "#4c7ec8", gainDb: 0, pan: 0, mute: false, solo: false, clips: [midiClip] },
    { id: "t-midi-2", name: "Harmony Keys", kind: "midi", instrument: "epiano", color: "#8a68c7", gainDb: 0, pan: 0.2, mute: false, solo: false, clips: [] },
    { id: "t-drum", name: "Drums", kind: "drum", instrument: "drums", color: "#3e8f7b", gainDb: 0, pan: 0, mute: false, solo: false, clips: [drumClip] },
    { id: "t-audio", name: "Vocal Scratch", kind: "audio", instrument: "audio", color: "#b85c6b", gainDb: 0, pan: 0, mute: false, solo: false, clips: [audioClip] },
    { id: "t-muted", name: "Muted Idea", kind: "midi", instrument: "pad", color: "#3d95a6", gainDb: -3, pan: 0, mute: true, solo: false, clips: [mutedMidiClip] },
  ];

  return parseProject({
    version: 2,
    id: "adv-step03-song",
    name: "Adversarial Arrangement Proof",
    key: "D",
    mode: "major",
    ppq: PPQ,
    tempoMap: [
      { tick: 0, bpm: 80 },
      { tick: PPQ * 8, bpm: 120 },  // bar 3
      { tick: PPQ * 19, bpm: 96 },  // bar 6 (bar 5 is 3/4 = 3 beats -> bar 6 starts at 16+3 = 19 beats)
    ],
    timeSignatures: [
      { tick: 0, numerator: 4, denominator: 4 },
      { tick: PPQ * 16, numerator: 3, denominator: 4 }, // bar 5 = tick 7680
    ],
    sections: [
      { id: "sec-verse", name: "Verse", startTick: 0, color: "#c97a3a" },
      { id: "sec-chorus", name: "Chorus", startTick: PPQ * 16, color: "#3e8f7b" },
    ],
    tracks,
  });
}

function makeStereoPulseAudioBuffer(): AudioBuffer {
  const sampleRate = 44100;
  const length = sampleRate * 4;
  const left = new Float32Array(length);
  const right = new Float32Array(length);
  // Left pulses at 0.5s, 1.5s, 2.5s (10ms burst)
  for (const sec of [0.5, 1.5, 2.5]) {
    const start = Math.round(sec * sampleRate);
    for (let i = 0; i < 441 && start + i < length; i++) left[start + i] = 0.9;
  }
  // Right pulses at 1.0s, 2.0s, 3.0s (10ms burst)
  for (const sec of [1.0, 2.0, 3.0]) {
    const start = Math.round(sec * sampleRate);
    for (let i = 0; i < 441 && start + i < length; i++) right[start + i] = 0.8;
  }
  return {
    sampleRate,
    length,
    duration: 4.0,
    numberOfChannels: 2,
    getChannelData: (ch: number) => (ch === 0 ? left : right),
  } as unknown as AudioBuffer;
}

test("Step 03 coordinate system: meter-aware ruler, all snap modes including triplets, fractional zoom, and scroll extremes", () => {
  const p = buildAdversarialProject();
  // Fractional zoom (37.3 px/beat)
  const coord = new ArrangementCoord(p, 37.3);

  // Bar 5 starts at 4 * 4 * 480 = 7680 (4/4), Bar 6 starts at 7680 + 3 * 480 = 9120 (3/4)
  assert.equal(coord.barBeatToTick(5, 1), 7680);
  assert.equal(coord.barBeatToTick(6, 1), 9120);
  assert.equal(coord.formatBarBeat(7680), "5:1");
  assert.equal(coord.formatBarBeat(9120), "6:1");

  // All 8 snap modes snap cleanly with zero cumulative rounding drift
  assert.equal(SNAP_OPTIONS.length, 8);
  assert.equal(coord.snapTick(7680 + 1300, "bar"), 9120); // 3/4 bar = 1440 ticks
  assert.equal(coord.snapTick(7680 + 500, "beat"), 7680 + 480);
  assert.equal(coord.snapTick(7680 + 155, "1/8T"), 7680 + 160);
  assert.equal(coord.snapTick(7680 + 75, "1/16T"), 7680 + 80);

  // Repeated snapMoveDelta never accumulates rounding drift
  let tick = 7680;
  for (let i = 0; i < 12; i++) {
    const d = coord.snapMoveDelta(tick, 162, "1/8T");
    tick += d;
  }
  assert.equal(tick, 7680 + 12 * 160);

  // Ruler marks reflect actual meter change at Bar 5
  const bars = computeRulerBars(coord, PPQ * 25);
  assert.equal(bars[0].meterChange, "4/4");
  assert.equal(bars[4].bar, 5);
  assert.equal(bars[4].meterChange, "3/4");
  assert.equal(bars[4].beats.length, 2); // beats 2 and 3 in 3/4

  // Pointer-anchored zoom at both scroll extremes (0 and maxScrollLeft) stays finite & clamped
  const atZero = anchoredZoomScrollLeft(44, 88, 250, 0, 0, 208, 4000);
  assert.ok(atZero >= 0 && Number.isFinite(atZero));
  const atMax = anchoredZoomScrollLeft(44, 88, 900, 0, 4000, 208, 8000);
  assert.ok(atMax >= 0 && atMax <= 8000);
  const fit = fitRangeZoom(PPQ * 64, 1200, 208);
  assert.ok(fit >= 8 && fit <= 240);
});

test("Step 03 MIDI split without duplicate onsets + rejoin + capo fingerstyle trim invariants", () => {
  const p = buildAdversarialProject();
  const tempo = new TempoMap(p.tempoMap);

  // 1. MIDI held note across split: no duplicate onset on right!
  const midi = p.tracks[1].clips[0] as MidiClip;
  const cutTick = midi.startTick + 960; // crosses pitch 64 [480, 1440)
  const [leftM, rightM] = splitClip(midi, cutTick, tempo, "clip-melody-right", { splitCrossingNotes: false });
  assert.equal(leftM.kind, "midi");
  assert.equal(rightM.kind, "midi");
  // Left retains pitch 64 truncated to cut (480..960 = 480 duration)
  assert.deepEqual(leftM.notes, [{ tick: 480, durationTicks: 480, pitch: 64, velocity: 92 }]);
  // Right does NOT re-attack pitch 64; only pitch 67 starting at 1440-960=480
  assert.deepEqual(rightM.notes, [{ tick: 480, durationTicks: 480, pitch: 67, velocity: 88 }]);
  // Rejoin merges cleanly back to full length
  const rejoined = rejoinClips(leftM, rightM, tempo) as MidiClip;
  assert.equal(rejoined.lengthTicks, midi.lengthTicks);
  assert.equal(rejoined.notes.length, 2);

  // 2. Capo fingerstyle chord clip left & right trim preserves slash chords, frets, capo, pattern, stepTicks
  const gtr = p.tracks[0].clips[0] as ChordClip;
  const trimmedLeft = trimClipLeft(gtr, PPQ * 2, tempo) as ChordClip;
  assert.equal(trimmedLeft.startTick, PPQ * 2);
  assert.equal(trimmedLeft.lengthTicks, PPQ * 4);
  assert.equal(trimmedLeft.chords[0].symbol, "D/F#");
  assert.deepEqual(trimmedLeft.chords[0].frets, [2, 0, 0, 2, 3, 2]);
  assert.equal(trimmedLeft.chords[0].capo, 2);
  assert.equal(trimmedLeft.chords[0].pattern, "B 3 2 1 A 3 2 1");
  assert.equal(trimmedLeft.chords[0].stepTicks, 120);
  assert.equal(trimmedLeft.chords[1].symbol, "A/E");
  assert.equal(trimmedLeft.chords[1].tick, PPQ);

  const trimmedRight = trimClipRight(trimmedLeft, PPQ * 2, tempo) as ChordClip;
  assert.equal(trimmedRight.lengthTicks, PPQ * 2);
  assert.equal(trimmedRight.chords.length, 2);
  assert.equal(trimmedRight.chords[1].durationTicks, PPQ);
  assert.deepEqual(trimmedRight.chords[1].frets, [0, 0, 2, 2, 2, 0]);
});

test("Step 03 audio left-trim integrates TempoMap across tempo change, recovers to 0s, and caches stereo peaks", () => {
  const p = buildAdversarialProject();
  const tempo = new TempoMap(p.tempoMap);
  const vox = p.tracks[4].clips[0] as AudioClip;

  // Original clip starts at tick 2880 (80 BPM), offsetSeconds = 0.25.
  // Tempo changes to 120 BPM at tick 3840.
  // Left-trim to tick 4320 (2 beats @ 80 BPM = 1.5s + 1 beat @ 120 BPM = 0.5s => +2.0s elapsed!)
  const trimmed = trimClipLeft(vox, 4320, tempo) as AudioClip;
  assert.equal(trimmed.startTick, 4320);
  assert.equal(trimmed.lengthTicks, vox.startTick + vox.lengthTicks - 4320);
  assert.ok(Math.abs(trimmed.offsetSeconds - 2.25) < 1e-6, `Expected 2.25s, got ${trimmed.offsetSeconds}`);

  // Recover trimmed audio back toward start (tick 2880 -> offsetSeconds back to 0.25)
  const recovered = trimClipLeft(trimmed, 2880, tempo) as AudioClip;
  assert.ok(Math.abs(recovered.offsetSeconds - 0.25) < 1e-6);

  // Refuses trimming earlier than 0.00s source start
  assert.throws(() => trimClipLeft(recovered, 0, tempo), /0\.00s/);

  // Stereo waveform mipmap cache: built once, preserves distinct L/R pulses
  const buf = makeStereoPulseAudioBuffer();
  const mip1 = getWaveformMipmap(buf);
  const mip2 = getWaveformMipmap(buf);
  assert.equal(mip1, mip2, "WaveformMipmap must be cached by reference without rescanning");
  assert.equal(mip1.channels, 2);

  const lvlL = pickPeakLevel(mip1.channelLevels[0], 64);
  const lvlR = pickPeakLevel(mip1.channelLevels[1], 64);
  // At 0.5s: L has pulse (0.9), R is silent (0)
  const at05L = samplePeakRange(lvlL, 0.49 * 44100, 0.52 * 44100);
  const at05R = samplePeakRange(lvlR, 0.49 * 44100, 0.52 * 44100);
  assert.ok(at05L.absPeak > 0.85, "Left pulse at 0.5s detected");
  assert.equal(at05R.absPeak, 0, "Right channel silent at 0.5s");
  // At 1.0s: R has pulse (0.8), L is silent (0)
  const at10L = samplePeakRange(lvlL, 0.99 * 44100, 1.02 * 44100);
  const at10R = samplePeakRange(lvlR, 0.99 * 44100, 1.02 * 44100);
  assert.equal(at10L.absPeak, 0, "Left channel silent at 1.0s");
  assert.ok(at10R.absPeak > 0.75, "Right pulse at 1.0s detected");
});

test("Step 03 multi-clip drag, legal targets, non-destructive overlap policy, sections, reorder, and muted lane", () => {
  const p = buildAdversarialProject();

  // Invalid cross-kind drop (midi -> audio) is rejected without mutating project
  assert.throws(
    () => moveClips(p, [{ trackId: "t-midi", clipId: "clip-melody" }], PPQ * 4, 0, { targetTrackId: "t-audio" }),
    /Cannot move a midi clip onto a audio track/,
  );
  assert.equal(p.tracks[1].clips[0].startTick, PPQ * 4);

  // Move midi clip onto compatible midi-2 track across bar boundary
  const moved = moveClips(p, [{ trackId: "t-midi", clipId: "clip-melody" }], PPQ * 12, 1, { overlapPolicy: "reject" });
  assert.equal(moved.moved[0].toTrackId, "t-midi-2");
  assert.equal(moved.moved[0].startTick, PPQ * 16);

  // Duplicate with fresh IDs and overlap -> creates new compatible lane non-destructively!
  const dup = duplicateClips(p, ["clip-melody"], { deltaTicks: 0, overlapPolicy: "new-lane" });
  assert.equal(dup.created.length, 1);
  assert.notEqual(dup.created[0].clipId, "clip-melody");
  assert.equal(dup.createdTrackIds.length, 1);

  // Default overlap policy "reject" protects existing clip on same track
  assert.throws(
    () => moveClips(p, [{ trackId: dup.created[0].trackId, clipId: dup.created[0].clipId }], 0, 0, { targetTrackId: "t-midi-2", overlapPolicy: "reject" }),
    /Cannot overlap/,
  );

  // Section markers CRUD, track rename/color/reorder, clip rename, and full schema round-trip
  const sec = addSectionMarker(p, "Bridge", PPQ * 22, "#8a68c7", "sec-bridge");
  assert.equal(sec.name, "Bridge");
  renameSectionMarker(p, "sec-bridge", "Outro");
  moveSectionMarker(p, "sec-bridge", PPQ * 25);
  renameTrack(p, "t-chord", "Acoustic Capo 2");
  setTrackColor(p, "t-chord", "#3e8f7b");
  renameClip(p, "t-chord", "clip-capo-gtr", "Verse Pick");
  reorderTrack(p, "t-drum", 0);
  assert.equal(p.tracks[0].id, "t-drum");

  // Muted lane never emits playback events
  const prov = projectEventProvider(p);
  const events = prov(0, PPQ * 30);
  assert.ok(!events.some((e) => e.kind !== "click" && e.trackId === "t-muted"), "Muted lane must stay silent");

  // Full schema validation & JSON round-trip succeeds cleanly
  const roundTripped = parseProject(JSON.stringify(p));
  assert.equal(roundTripped.sections?.length, 3);
  assert.equal(roundTripped.sections?.[2].name, "Outro");
  assert.equal(roundTripped.tracks[0].id, "t-drum");
  deleteSectionMarker(roundTripped, "sec-bridge");
  assert.equal(roundTripped.sections?.length, 2);
});

test("Step 03 stress proof: 24-track x 128-bar arrangement validates and moves multi-selection quickly", () => {
  const tracks: Track[] = [];
  const refs: { trackId: string; clipId: string }[] = [];
  for (let i = 0; i < 24; i++) {
    const kind = i % 4 === 0 ? "chord" : i % 4 === 1 ? "midi" : i % 4 === 2 ? "drum" : "audio";
    const clips: (MidiClip | ChordClip | AudioClip)[] = [];
    for (let b = 0; b < 128; b += 8) {
      const id = `c-${i}-${b}`;
      if (kind === "chord") {
        clips.push({ kind: "chord", id, startTick: b * PPQ * 4, lengthTicks: PPQ * 16, chords: [{ tick: 0, durationTicks: PPQ * 16, symbol: "Dm7" }] });
      } else if (kind === "audio") {
        clips.push({ kind: "audio", id, audioId: "take-stress", startTick: b * PPQ * 4, lengthTicks: PPQ * 16, offsetSeconds: 0 });
      } else {
        clips.push({ kind: "midi", id, startTick: b * PPQ * 4, lengthTicks: PPQ * 16, notes: [{ tick: 0, durationTicks: 480, pitch: 60, velocity: 90 }] });
      }
      if (b === 0 && i < 6) refs.push({ trackId: `tr-${i}`, clipId: id });
    }
    tracks.push({
      id: `tr-${i}`,
      name: `Track ${i + 1}`,
      kind,
      instrument: kind === "drum" ? "drums" : kind === "audio" ? "audio" : "piano",
      color: "#c97a3a",
      gainDb: 0,
      pan: 0,
      mute: false,
      solo: false,
      clips,
    });
  }
  const t0 = performance.now();
  const stress = parseProject({
    version: 2,
    id: "stress-24x128",
    name: "24x128 Stress",
    key: "C",
    mode: "major",
    ppq: PPQ,
    tempoMap: [{ tick: 0, bpm: 120 }],
    timeSignatures: [{ tick: 0, numerator: 4, denominator: 4 }],
    tracks,
  });
  const coord = new ArrangementCoord(stress, 24);
  const bars = computeRulerBars(coord, PPQ * 4 * 128);
  assert.equal(bars.length, 128);
  moveClips(stress, refs, PPQ * 16, 0, { overlapPolicy: "new-lane" });
  const elapsed = performance.now() - t0;
  assert.ok(elapsed < 500, `24x128 validation + ruler + multi-move took ${elapsed.toFixed(1)}ms`);
});
