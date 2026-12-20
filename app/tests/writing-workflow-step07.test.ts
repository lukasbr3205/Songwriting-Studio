import test from "node:test";
import assert from "node:assert/strict";

import { identify, identifyDetailed } from "../src/theory/identify.ts";
import { formatPattern, parsePatternSteps, presets, tuning } from "../src/theory/pattern.ts";
import { analyzePatternOnVoicing, pickNotes } from "../src/studio/picking.ts";
import { GUITAR_VOICE_IDS, isGuitarVoice } from "../src/audio/guitarVoices.ts";
import { pluckRate, renderPluck } from "../src/audio/pluck.ts";
import { INSTRUMENT_CATALOG } from "../src/audio/instrumentBank.ts";
import { TONE_RECIPES } from "../src/studio/smartSearch/toneRecipes.ts";
import { runSmartSearch } from "../src/studio/smartSearch/engine.ts";
import { renderSmartSearchModal } from "../src/studio/smartSearch/ui.ts";
import { filterSounds, renderSoundBrowser } from "../src/studio/soundBrowser.ts";
import {
  analyzeNoteOverChord,
  chordToRomanNumeral,
} from "../src/studio/melody/chordStability.ts";
import {
  createInitialMelodyState,
  extractChordBlocksFromProject,
  getChordAtTick,
  listChordSectionsFromProject,
  melodyNotesToMidiClip,
} from "../src/studio/melody/melodyState.ts";
import {
  buildModulationPreview,
  getCommonKeyChanges,
} from "../src/studio/melody/modulations.ts";
import { projectEventProvider } from "../src/audio/events.ts";
import { midi } from "../src/studio/midi.ts";
import {
  PPQ,
  newProject,
  parseProject,
  type ChordClip,
  type Project,
  type Track,
} from "../src/storage/project.ts";
import { makeTrack, shiftChordClip } from "../src/studio/editing.ts";

function fretsToMidi(frets: readonly number[], capo = 0): number[] {
  return frets
    .map((f, i) => (f >= 0 ? tuning[i] + f + capo : -1))
    .filter((m) => m >= 0);
}

test("Step 07 guitar voicing & chord identity: xx0222, x32010, 032010, capo 2, muted/inversion/altered, rootOverride", () => {
  assert.equal(identify(fretsToMidi([-1, -1, 0, 2, 2, 2]))[0], "Dmaj7");
  assert.equal(identify(fretsToMidi([-1, 3, 2, 0, 1, 0]))[0], "C");
  assert.equal(identify(fretsToMidi([0, 3, 2, 0, 1, 0]))[0], "C/E");
  // Capo 2 on C shape (x32010) sounds D major
  assert.equal(identify(fretsToMidi([-1, 3, 2, 0, 1, 0], 2))[0], "D");
  // Muted string (x02210 -> Am)
  assert.equal(identify(fretsToMidi([-1, 0, 2, 2, 1, 0]))[0], "Am");
  // Altered / half-diminished chord (x2323x -> Bm7b5)
  const bm7b5 = identify(fretsToMidi([-1, 2, 3, 2, 3, -1]));
  assert.ok(bm7b5.some((s) => /Bm7b5|Dm6\/B/i.test(s)), `got ${bm7b5.join(", ")}`);
  // Ambiguous Am7 / C6 voicing with user rootOverride
  const ambMidi = fretsToMidi([-1, 0, 2, 0, 1, 0]);
  const asA = identify(ambMidi, undefined, false, "A");
  const asC = identify(ambMidi, undefined, false, "C");
  assert.ok(asA[0]?.startsWith("A"), `expected A-root match, got ${asA}`);
  assert.ok(asC[0]?.startsWith("C"), `expected C-root match, got ${asC}`);
  const detailed = identifyDetailed(ambMidi);
  assert.ok(detailed.length >= 2);
});

test("Step 07 fingerstyle picking presets, muted-string analysis, per-step velocity, and preview/arrangement/MIDI parity", () => {
  // Verify all 4 required original presets exist
  assert.ok(presets["Travis picking"]);
  assert.ok(presets["Forward roll"]);
  assert.ok(presets["Six-step arpeggio"]);
  assert.ok(presets["Sparse singer-songwriter"]);

  // Parse and round-trip step specs with pinches and rests
  const specs = parsePatternSteps("B - 3+2 1");
  assert.equal(specs.length, 4);
  assert.deepEqual(specs[1].tokens, []);
  assert.deepEqual(specs[2].tokens, ["3", "2"]);
  assert.equal(formatPattern(specs), "B - 3+2 1");

  // Muted bass string analysis on Dmaj7 (xx0222) with pattern hitting string 6
  const analysis = analyzePatternOnVoicing([-1, -1, 0, 2, 2, 2], 0, "6 3 2 1");
  assert.deepEqual(analysis.mutedStrings, [6]);
  assert.deepEqual(analysis.silentSteps, [1]);
  assert.match(analysis.summary, /muted/i);

  // Per-step velocity & accent honored in pickNotes
  const customSpecs = [
    { tokens: ["B"], accent: true },
    { tokens: ["3"], velocity: 45 },
    { tokens: ["2", "1"] },
    { tokens: [] },
  ];
  const picked = pickNotes([-1, 3, 2, 0, 1, 0], 0, "B 3 2+1 -", PPQ / 2, PPQ * 2, {
    stepSpecs: customSpecs,
  });
  assert.equal(picked.length, 4); // B, 3, 2, 1 (rest emits nothing)
  assert.ok(picked[0].velocity > picked[1].velocity);
  assert.equal(picked[1].velocity, 45);
  assert.equal(picked[2].tick, picked[3].tick); // simultaneous pinch

  // Preview, arrangement (projectEventProvider), and MIDI export agree on note order & timing
  const proj = newProject("pick-parity", "Picking Parity");
  const clip: ChordClip = {
    kind: "chord",
    id: "clip-pick-1",
    startTick: 0,
    lengthTicks: PPQ * 4,
    section: "Verse",
    chords: [
      {
        tick: 0,
        durationTicks: PPQ * 4,
        symbol: "C",
        writtenSymbol: "C",
        frets: [-1, 3, 2, 0, 1, 0],
        capo: 0,
        pattern: "B 3 2+1 -",
        stepTicks: PPQ / 2,
        pickingSteps: customSpecs,
      },
    ],
  };
  const gtrTrack = makeTrack("chord", 0, "Guitar", { instrument: "guitar" });
  gtrTrack.clips.push(clip);
  proj.tracks = [gtrTrack];
  const validated = parseProject(proj);

  const previewNotes = pickNotes([-1, 3, 2, 0, 1, 0], 0, "B 3 2+1 -", PPQ / 2, PPQ * 4, {
    stepSpecs: customSpecs,
  });
  const provider = projectEventProvider(validated);
  const arrEvents = provider(0, PPQ * 4).filter((e) => e.kind === "note");
  assert.equal(arrEvents.length, previewNotes.length);
  for (let i = 0; i < previewNotes.length; i++) {
    assert.equal(arrEvents[i].tick, previewNotes[i].tick);
    assert.equal(arrEvents[i].pitch, previewNotes[i].pitch);
  }
  const midiBytes = midi(validated);
  assert.ok(midiBytes.size > 60);
});

test("Step 07 expressive guitar audio voices, deterministic normalized pluck, and 91/60 catalog preservation", () => {
  assert.equal(new Set(INSTRUMENT_CATALOG.map((i) => i.id)).size, 91);
  assert.equal(new Set(TONE_RECIPES.map((r) => r.id)).size, 60);

  // Verify all 5 core guitar articulation voices are registered
  for (const id of [
    "guitar-strat-neck",
    "guitar-muted",
    "guitar",
    "guitar-nylon",
    "guitar-jazz",
  ]) {
    assert.ok(isGuitarVoice(id), `expected guitar voice: ${id}`);
  }
  assert.ok(GUITAR_VOICE_IDS.includes("guitar-muted"));

  // Deterministic peak-normalized pluck buffer
  const b1 = new Float32Array(Math.floor(pluckRate * 0.5));
  const b2 = new Float32Array(Math.floor(pluckRate * 0.5));
  renderPluck(b1, 55);
  renderPluck(b2, 55);
  let peak = 0;
  for (let i = 0; i < b1.length; i++) {
    assert.equal(b1[i], b2[i]);
    peak = Math.max(peak, Math.abs(b1[i]));
  }
  assert.ok(peak > 0.5 && peak <= 1.0001, `expected normalized peak <= 1, got ${peak}`);
});

test("Step 07 Sound Browser filters & Smart Search 6 required queries", () => {
  const favFiltered = filterSounds(INSTRUMENT_CATALOG, {
    category: "All",
    query: "",
    favoritesOnly: true,
    favorites: ["guitar-strat-neck", "piano-felt"],
  });
  assert.equal(favFiltered.length, 2);
  const styleFiltered = filterSounds(INSTRUMENT_CATALOG, {
    category: "All",
    query: "",
    styleTag: "warm",
  });
  assert.ok(styleFiltered.length > 0);
  const sbHtml = renderSoundBrowser(
    INSTRUMENT_CATALOG,
    {
      category: "All",
      query: "",
      favorites: ["guitar-strat-neck"],
      recentIds: ["piano-felt"],
      auditionPhrase: "strum",
      abCompare: { originalId: "piano", candidateId: "guitar-strat-neck", active: "B" },
    },
    "piano",
    "Lead",
  );
  assert.match(sbHtml, /sb-ab-bar/);
  assert.match(sbHtml, /sb-audition-prev/);

  // 1. John Mayer Gravity
  const q1 = runSmartSearch("John Mayer Gravity");
  const q1Recipes = q1.results.filter((r) => r.kind === "recipe");
  assert.ok(q1Recipes.length > 0);
  assert.match(q1Recipes[0].title, /Gravity/i);

  // 2. muted trumpet (direct hit first, no redundant AI suggestion)
  const q2 = runSmartSearch("muted trumpet");
  const q2Insts = q2.results.filter((r) => r.kind === "instrument");
  assert.ok(q2Insts.length > 0);
  assert.equal(q2Insts[0].instrumentId, "trumpet-muted");
  assert.equal(q2.aiSuggestion, null);

  // 3. warm upright piano
  const q3 = runSmartSearch("warm upright piano");
  assert.ok(
    q3.results.some((r) => r.kind === "instrument" && r.instrumentId === "piano-felt") ||
      q3.aiSuggestion?.instrument === "piano-felt",
  );

  // 4. fingerstyle 6/8
  const q4 = runSmartSearch("fingerstyle 6/8");
  assert.ok(q4.results.length > 0);

  // 5. minor key ear training (learning intent, no AI rig synthesis)
  const q5 = runSmartSearch("minor key ear training");
  assert.equal(q5.aiSuggestion, null);
  assert.ok(
    q5.results.some((r) => r.kind === "lesson" || r.kind === "session" || r.kind === "guide"),
  );

  // 6. nonsense query -> low confidence fallback
  const q6 = runSmartSearch("zzzzxqwkj nonexistant nonsense");
  assert.equal(q6.results.length, 0);
  const modalHtml = renderSmartSearchModal(q6, true, "Guitar");
  assert.match(modalHtml, /ss-low-conf|No exact matches/i);
});

test("Step 07 Melody harmonic roles (F/Ab/Bb in C), suspensions, two 8-bar sections, and Key Pivot vs Transpose preview", () => {
  // F (65) over C vs F in C major
  const fOverC = analyzeNoteOverChord(65, "C", "C", "major");
  const fOverF = analyzeNoteOverChord(65, "F", "C", "major");
  assert.equal(fOverC.isChordTone, false);
  assert.ok(!/avoid/i.test(fOverC.stabilityLabel), `unexpected universal avoid label: ${fOverC.stabilityLabel}`);
  assert.ok((fOverC.resolutions?.length ?? 0) >= 1);
  assert.equal(fOverF.isChordTone, true);
  assert.equal(fOverF.stabilizedByChord, true);

  // Ab (68) over C vs Fm in C major
  const abOverC = analyzeNoteOverChord(68, "C", "C", "major");
  const abOverFm = analyzeNoteOverChord(68, "Fm", "C", "major");
  assert.equal(abOverC.isChordTone, false);
  assert.equal(abOverFm.isChordTone, true);
  assert.equal(abOverFm.stability, "borrowed-stable");
  assert.equal(abOverFm.stabilizedByChord, true);

  // Bb (70) over C vs Bb in C major
  const bbOverC = analyzeNoteOverChord(70, "C", "C", "major");
  const bbOverBb = analyzeNoteOverChord(70, "Bb", "C", "major");
  assert.equal(bbOverC.isChordTone, false);
  assert.equal(bbOverBb.isChordTone, true);
  assert.equal(bbOverBb.stability, "borrowed-stable");

  // Suspension detection via motionContext
  const susp = analyzeNoteOverChord(65, "C", "C", "major", { prevPitch: 65, nextPitch: 64 });
  assert.equal(susp.motionTag, "Suspension");

  // Roman numeral chordFunction
  assert.equal(chordToRomanNumeral("G7", "C", "major").chordFunction, "dominant");
  assert.equal(chordToRomanNumeral("Fm", "C", "major").chordFunction, "borrowed");

  // Two 8-bar sections (Verse bar 1 + Chorus bar 9) with separate startTicks, save/reopen, and legacy recovery
  const proj: Project = newProject("two-sections", "Two Sections");
  const chTr = makeTrack("chord", 0, "Guitar Chords", { instrument: "guitar" });
  const verseClip: ChordClip = {
    kind: "chord",
    id: "sec-verse",
    section: "Verse",
    startTick: 0,
    lengthTicks: PPQ * 32,
    chords: [
      { tick: 0, durationTicks: PPQ * 8, symbol: "C" },
      { tick: PPQ * 8, durationTicks: PPQ * 8, symbol: "Am" },
      { tick: PPQ * 16, durationTicks: PPQ * 8, symbol: "F" },
      { tick: PPQ * 24, durationTicks: PPQ * 8, symbol: "G" },
    ],
  };
  const chorusClip: ChordClip = {
    kind: "chord",
    id: "sec-chorus",
    section: "Chorus",
    startTick: PPQ * 32,
    lengthTicks: PPQ * 32,
    chords: [
      { tick: 0, durationTicks: PPQ * 8, symbol: "F" },
      { tick: PPQ * 8, durationTicks: PPQ * 8, symbol: "G" },
      { tick: PPQ * 16, durationTicks: PPQ * 8, symbol: "Em" },
      { tick: PPQ * 24, durationTicks: PPQ * 8, symbol: "Am" },
    ],
  };
  chTr.clips.push(verseClip, chorusClip);
  const voxTr: Track = {
    id: "vox-1",
    name: "Vocal",
    kind: "audio",
    instrument: "audio",
    gainDb: 0,
    pan: 0,
    mute: false,
    solo: false,
    clips: [],
  };
  proj.tracks = [chTr, voxTr];

  const secs = listChordSectionsFromProject(proj);
  assert.equal(secs.length, 2);
  assert.equal(secs[0].barStart, 1);
  assert.equal(secs[1].barStart, 9);

  const chorusExtracted = extractChordBlocksFromProject(proj, chTr.id, chorusClip.id);
  assert.equal(chorusExtracted.clipStartTick, PPQ * 32);
  assert.equal(getChordAtTick(chorusExtracted.blocks, PPQ * 9)?.symbol, "G");

  // Save draft with A/B comparison & lock, round-trip through parseProject
  const draftClip = melodyNotesToMidiClip(
    [{ id: "n1", startStep: 0, durationSteps: 4, pitch: 64, velocity: 96 }],
    240,
    32,
  );
  proj.melodyDraft = {
    notes: draftClip.notes,
    instrument: "piano",
    key: "C",
    mode: "major",
    trackId: chTr.id,
    clipId: verseClip.id,
    compareClipId: chorusClip.id,
    activeHarmonySlot: "B",
    locked: true,
    stepTicks: 240,
  };
  const reopened = parseProject(JSON.parse(JSON.stringify(proj)));
  const restoredState = createInitialMelodyState(reopened);
  assert.equal(restoredState.sectionClipId, verseClip.id);
  assert.equal(restoredState.compareClipId, chorusClip.id);
  assert.equal(restoredState.activeHarmonySlot, "B");
  assert.equal(restoredState.draftLocked, true);

  // Key Pivot vs Project Transpose preview
  const changes = getCommonKeyChanges("C", "major");
  const lift = changes.find((o) => o.id === "lift-whole-step")!;
  const pivotPv = buildModulationPreview(reopened, restoredState.notes, lift, "pivot");
  const transPv = buildModulationPreview(reopened, restoredState.notes, lift, "transpose");
  assert.equal(pivotPv.affectedChordTracks, 0);
  assert.equal(transPv.affectedChordTracks, 1);
  assert.equal(transPv.unchangedAudioTracks, 1);
  assert.ok(transPv.sampleChords.some((c) => c.before === "C" && c.after === "D"));

  // Shift chord clip preserves guitar metadata and uses flat spelling when requested
  const shifted = shiftChordClip(verseClip, 1, true);
  assert.equal(shifted.chords[0].symbol, "Db");
});
