import { PPQ, bpmAt, type Project } from "../../storage/project.ts";
import { renderInstrumentOptionsHtml } from "../../audio/instrumentBank.ts";
import { pitchClass } from "../../theory/chords.ts";
import { voiceChord } from "../../theory/voicing.ts";
import {
  ALL_KEYS,
  ALL_MODES,
  buildPitchRows,
  getDegreeInfoForOffset,
  getDegreeInfoForPitch,
  spellPitchInKey,
  type MelodyMode,
} from "./scaleFeel.ts";
import {
  analyzeNoteOverChord,
  chordToRomanNumeral,
} from "./chordStability.ts";
import { buildModulationPreview, getCommonKeyChanges } from "./modulations.ts";
import { computeMelodySongStats } from "./melodyStats.ts";
import {
  extractChordBlocksFromProject,
  getChordAtStep,
  listChordSectionsFromProject,
  type MelodyBuilderState,
} from "./melodyState.ts";
import { MELODY_STARTER_PRESETS } from "./melodyGenerators.ts";
import {
  renderMelodyGridAndChords,
  renderMelodyToolbar,
  type GridChordBlock,
  type GridNoteItem,
  type MelodyGridRenderInput,
} from "./gridUi.ts";
import {
  renderKeyChangesBar,
  renderScaleFeelStrip,
  renderSelectedNoteInspector,
  type DegreeStripItem,
  type ModulationPreviewData,
  type SelectedNoteInspectorData,
} from "./feelInspectorUi.ts";
import {
  renderInstrumentVisualizer,
  renderSongStatsCard,
  type HighlightedPitch,
} from "./visualizerStatsUi.ts";

export interface MelodyStudyExample {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly key: string;
  readonly mode: MelodyMode;
  readonly bpm: number;
  readonly instrument: string;
  readonly showChromatic: boolean;
  readonly progression: string;
  readonly highlightLesson: string;
  readonly notes: readonly {
    startStep: number;
    durationSteps: number;
    pitch: number;
    velocity: number;
  }[];
}

export const MELODY_STUDY_EXAMPLES: readonly MelodyStudyExample[] = [
  {
    id: "major-ballad",
    title: "A Major Piano Ballad",
    subtitle: "I – iii6/4 – vi – IV · Degree 4 stabilizes on D",
    key: "A",
    mode: "major",
    bpm: 132,
    instrument: "piano",
    showChromatic: false,
    progression: "A:4 C#m/G#:4 F#m:4 D:4",
    highlightLesson:
      "Hear how 5 (E) floats cleanly over A and C#m/G#, while 4 (D) feels active on A yet locks in as the stable Chord Root on D (IV).",
    notes: [
      { startStep: 0, durationSteps: 2, pitch: 64, velocity: 92 },
      { startStep: 2, durationSteps: 2, pitch: 61, velocity: 88 },
      { startStep: 4, durationSteps: 2, pitch: 61, velocity: 86 },
      { startStep: 6, durationSteps: 2, pitch: 59, velocity: 84 },
      { startStep: 8, durationSteps: 2, pitch: 64, velocity: 94 },
      { startStep: 10, durationSteps: 2, pitch: 61, velocity: 88 },
      { startStep: 12, durationSteps: 2, pitch: 59, velocity: 86 },
      { startStep: 14, durationSteps: 2, pitch: 57, velocity: 90 },
      { startStep: 16, durationSteps: 2, pitch: 64, velocity: 94 },
      { startStep: 18, durationSteps: 2, pitch: 61, velocity: 88 },
      { startStep: 20, durationSteps: 2, pitch: 59, velocity: 84 },
      { startStep: 22, durationSteps: 2, pitch: 57, velocity: 88 },
      { startStep: 24, durationSteps: 4, pitch: 62, velocity: 96 },
      { startStep: 28, durationSteps: 4, pitch: 61, velocity: 90 },
    ],
  },
  {
    id: "minor-prechorus",
    title: "C Minor Moody Pre-Chorus",
    subtitle: "VI – VII – v – VI · Dark minor tension",
    key: "C",
    mode: "minor",
    bpm: 105,
    instrument: "epiano",
    showChromatic: false,
    progression: "Ab:4 Bb:4 Gm:4 Ab:4",
    highlightLesson:
      "Over VI (Ab) and VII (Bb), degree 5 (G) shifts from a lush major 7th on Ab to a 6th on Bb and stable root on Gm.",
    notes: [
      { startStep: 0, durationSteps: 2, pitch: 60, velocity: 92 },
      { startStep: 2, durationSteps: 2, pitch: 67, velocity: 96 },
      { startStep: 4, durationSteps: 2, pitch: 67, velocity: 92 },
      { startStep: 6, durationSteps: 2, pitch: 63, velocity: 88 },
      { startStep: 8, durationSteps: 2, pitch: 63, velocity: 86 },
      { startStep: 10, durationSteps: 2, pitch: 67, velocity: 94 },
      { startStep: 12, durationSteps: 2, pitch: 67, velocity: 90 },
      { startStep: 14, durationSteps: 2, pitch: 65, velocity: 88 },
      { startStep: 16, durationSteps: 2, pitch: 60, velocity: 90 },
      { startStep: 18, durationSteps: 2, pitch: 63, velocity: 92 },
      { startStep: 20, durationSteps: 2, pitch: 67, velocity: 96 },
      { startStep: 22, durationSteps: 2, pitch: 65, velocity: 88 },
      { startStep: 24, durationSteps: 4, pitch: 63, velocity: 94 },
      { startStep: 28, durationSteps: 4, pitch: 60, velocity: 96 },
    ],
  },
  {
    id: "borrowed-b6-ache",
    title: "C Major Borrowed ♭6 Ache",
    subtitle: "I – IV – iv – I · Chromatic ♭6 stabilizes on Fm",
    key: "C",
    mode: "major",
    bpm: 84,
    instrument: "guitar-strat-neck",
    showChromatic: true,
    progression: "C:4 F:4 Fm:4 C:4",
    highlightLesson:
      "Chromatic ♭6 (Ab) is outside C Major, yet over borrowed minor iv (Fm) it becomes the stable Chord 3rd before melting down to 5 (G).",
    notes: [
      { startStep: 0, durationSteps: 4, pitch: 64, velocity: 90 },
      { startStep: 4, durationSteps: 4, pitch: 67, velocity: 94 },
      { startStep: 8, durationSteps: 4, pitch: 69, velocity: 94 },
      { startStep: 12, durationSteps: 4, pitch: 65, velocity: 90 },
      { startStep: 16, durationSteps: 4, pitch: 68, velocity: 98 },
      { startStep: 20, durationSteps: 4, pitch: 65, velocity: 88 },
      { startStep: 24, durationSteps: 4, pitch: 67, velocity: 94 },
      { startStep: 28, durationSteps: 4, pitch: 60, velocity: 92 },
    ],
  },
  {
    id: "mixolydian-b7-hook",
    title: "G Major ♭VII Anthemic Hook",
    subtitle: "I – ♭VII – IV – I · Chromatic ♭7 stabilizes on F",
    key: "G",
    mode: "major",
    bpm: 112,
    instrument: "guitar-clean",
    showChromatic: true,
    progression: "G:4 F:4 C:4 G:4",
    highlightLesson:
      "Degree ♭7 (F) adds rock/soul bite in G Major and turns completely stable as the Chord Root over ♭VII (F)!",
    notes: [
      { startStep: 0, durationSteps: 2, pitch: 67, velocity: 94 },
      { startStep: 2, durationSteps: 2, pitch: 71, velocity: 92 },
      { startStep: 4, durationSteps: 4, pitch: 74, velocity: 96 },
      { startStep: 8, durationSteps: 4, pitch: 65, velocity: 98 },
      { startStep: 12, durationSteps: 4, pitch: 69, velocity: 92 },
      { startStep: 16, durationSteps: 4, pitch: 72, velocity: 94 },
      { startStep: 20, durationSteps: 4, pitch: 71, velocity: 90 },
      { startStep: 24, durationSteps: 8, pitch: 67, velocity: 96 },
    ],
  },
];

function esc(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      case "'":
        return "&#39;";
      default:
        return ch;
    }
  });
}

function extractSlashBass(symbol: string | null | undefined): string | null {
  if (!symbol) return null;
  const slashIdx = symbol.indexOf("/");
  if (slashIdx < 0) return null;
  const bass = symbol.slice(slashIdx + 1).trim();
  return bass || null;
}

export interface MelodyViewOptions {
  readonly isPlaying: boolean;
  readonly preferredTrackId?: string;
  readonly preferredClipId?: string;
}

export function renderMelodyBuilderView(
  project: Project,
  state: MelodyBuilderState,
  opts: MelodyViewOptions,
): string {
  // 1. Pull live chords from Studio project (respecting explicit section picker and A/B harmonization)
  const sections = listChordSectionsFromProject(project);
  const activeClipId =
    state.activeHarmonySlot === "B" && state.compareClipId
      ? state.compareClipId
      : (state.sectionClipId ?? opts.preferredClipId);
  const activeSectionEntry = activeClipId
    ? sections.find((sec) => sec.clipId === activeClipId)
    : undefined;
  const extracted = extractChordBlocksFromProject(
    project,
    activeSectionEntry?.trackId ?? state.sectionTrackId ?? opts.preferredTrackId,
    activeClipId,
    state.stepTicks,
  );
  const isFallbackProgression = !extracted.clipId;
  const totalSteps = Math.max(state.totalSteps, extracted.totalSteps);
  const bpm = Math.round(bpmAt(project, extracted.clipStartTick));
  const ts = [...project.timeSignatures].reverse().find((entry) => entry.tick <= extracted.clipStartTick);
  const meter = ts ? `${ts.numerator}/${ts.denominator}` : "4/4";
  const stepsPerBeat = (PPQ * 4) / (ts?.denominator ?? 4) / state.stepTicks;
  const stepsPerBar = Math.max(1, Math.round(stepsPerBeat * (ts?.numerator ?? 4)));
  const nextStudioTrackName = `Melody ${1 + project.tracks.filter((t) => t.kind === "midi" && /^melody/i.test(t.name)).length}`;

  // 2. Annotate chord blocks with Hooktheory Roman numerals + colors
  const gridChords: GridChordBlock[] = extracted.blocks.map((blk) => {
    const rm = chordToRomanNumeral(blk.symbol, state.key, state.mode);
    return {
      id: blk.id,
      symbol: blk.symbol,
      roman: rm.roman,
      startStep: blk.startStep,
      durationSteps: blk.durationSteps,
      color: rm.color,
      isBorrowed: rm.isBorrowed,
    };
  });

  // 3. Build pitch rows (approx. 1.5 - 2 octaves centered on state.octaveBase)
  const keyPc = pitchClass(state.key);
  const tonicMidi = (state.octaveBase + 1) * 12 + keyPc;
  const lowMidi = Math.max(36, tonicMidi - 5);
  const highMidi = Math.min(96, tonicMidi + 14);
  // Preserve every occupied lane across key, octave and chromatic filter changes.
  const occupied = new Set(state.notes.map((note) => note.pitch));
  const rows = buildPitchRows(
    state.key,
    state.mode,
    Math.min(lowMidi, ...occupied),
    Math.max(highMidi, ...occupied),
    true,
  ).filter(({ midi, diatonic }) =>
    occupied.has(midi) || (midi >= lowMidi && midi <= highMidi && (state.showChromatic || diatonic)),
  );

  // 4. Annotate placed melody notes with scale degree + over-chord stability
  const gridNotes: GridNoteItem[] = state.notes.map((n) => {
    const deg = getDegreeInfoForPitch(n.pitch, state.key, state.mode);
    const chordAt = getChordAtStep(extracted.blocks, n.startStep);
    const stab = analyzeNoteOverChord(
      n.pitch,
      chordAt?.symbol ?? null,
      state.key,
      state.mode,
    );
    return {
      id: n.id,
      startStep: n.startStep,
      durationSteps: n.durationSteps,
      pitch: n.pitch,
      velocity: n.velocity,
      degree: deg.degree,
      noteName: deg.noteName,
      color: deg.color,
      stability: stab.stability,
      stabilityLabel: stab.stabilityLabel,
      stabilizedByChord: stab.stabilizedByChord,
    };
  });

  // 5. Determine active chord for the Scale-Degree Feel Strip, Inspector & Visualizer
  const selectedNote = state.selectedNoteId
    ? state.notes.find((n) => n.id === state.selectedNoteId) ?? null
    : null;
  const inspectStep = selectedNote ? selectedNote.startStep : state.selectedStep;
  const activeChordBlock = getChordAtStep(extracted.blocks, inspectStep);
  const activeChordRm = activeChordBlock
    ? chordToRomanNumeral(activeChordBlock.symbol, state.key, state.mode)
    : null;

  const modeLabel =
    ALL_MODES.find((m) => m.id === state.mode)?.label ?? state.mode;
  const keyLabel = `${state.key} ${modeLabel}`;

  // 6. Build Scale-Degree Feel Strip items (7 diatonic, or all 12 when Chromatic is ON)
  const degreeStripItems: DegreeStripItem[] = [];
  for (let offset = 0; offset < 12; offset++) {
    const info = getDegreeInfoForOffset(offset, state.mode);
    if (!state.showChromatic && !info.diatonic) continue;
    const sampleMidi = tonicMidi + offset;
    const spelled = spellPitchInKey(sampleMidi, state.key, state.mode);
    const stab = analyzeNoteOverChord(
      sampleMidi,
      activeChordBlock?.symbol ?? null,
      state.key,
      state.mode,
    );
    degreeStripItems.push({
      midi: sampleMidi,
      degree: info.degree,
      noteName: spelled.noteName,
      diatonic: info.diatonic,
      color: info.color,
      feelShort: info.feelShort,
      feelDetail: info.feelDetail,
      inKeyStability: info.inKeyStability,
      chordStability: stab.stability,
      chordStabilityLabel: stab.stabilityLabel,
      chordToneRole: stab.chordToneRole,
      stabilizedByChord: stab.stabilizedByChord,
      resolutionHint: stab.resolutionHint,
      explanation: stab.explanation,
    });
  }

  // 7. Build Contextual Selected-Note Inspector payload (for selected note OR keyboard-inspected cell)
  let inspectorData: SelectedNoteInspectorData | null = null;
  if (selectedNote) {
    const deg = getDegreeInfoForPitch(selectedNote.pitch, state.key, state.mode);
    const chordAt = getChordAtStep(extracted.blocks, selectedNote.startStep);
    const rm = chordAt
      ? chordToRomanNumeral(chordAt.symbol, state.key, state.mode)
      : null;
    const sortedNotes = [...state.notes].sort((a, b) => a.startStep - b.startStep);
    const noteIdx = sortedNotes.findIndex((n) => n.id === selectedNote.id);
    const prevNote = noteIdx > 0 ? sortedNotes[noteIdx - 1] : undefined;
    const nextNote = noteIdx >= 0 && noteIdx + 1 < sortedNotes.length ? sortedNotes[noteIdx + 1] : undefined;
    const stab = analyzeNoteOverChord(
      selectedNote.pitch,
      chordAt?.symbol ?? null,
      state.key,
      state.mode,
      {
        prevPitch: prevNote?.pitch,
        nextPitch: nextNote?.pitch,
        isStrongBeat: selectedNote.startStep % Math.max(1, Math.round(stepsPerBeat)) === 0,
        durationSteps: selectedNote.durationSteps,
      },
    );
    inspectorData = {
      id: selectedNote.id,
      isPreview: false,
      pitch: selectedNote.pitch,
      noteName: deg.noteName,
      octave: deg.octave,
      degree: deg.degree,
      color: deg.color,
      diatonic: deg.diatonic,
      durationSteps: selectedNote.durationSteps,
      startStep: selectedNote.startStep,
      keyLabel,
      feelShort: deg.feelShort,
      feelDetail: deg.feelDetail,
      chordSymbol: chordAt?.symbol ?? null,
      chordRoman: rm?.roman ?? null,
      chordBass: extractSlashBass(chordAt?.symbol),
      isFallbackChord: isFallbackProgression && Boolean(chordAt),
      chordToneRole: stab.chordToneRole,
      stability: stab.stability,
      stabilityLabel: stab.stabilityLabel,
      stabilizedByChord: stab.stabilizedByChord,
      explanation: stab.explanation,
      resolutionHint: stab.resolutionHint,
      chordFunctionLabel: rm?.chordFunctionLabel,
      motionTag: stab.motionTag,
      resolutions: stab.resolutions,
    };
  } else if (typeof state.inspectedPitch === "number" && Number.isFinite(state.inspectedPitch)) {
    const deg = getDegreeInfoForPitch(state.inspectedPitch, state.key, state.mode);
    const chordAt = activeChordBlock;
    const rm = activeChordRm;
    const stab = analyzeNoteOverChord(
      state.inspectedPitch,
      chordAt?.symbol ?? null,
      state.key,
      state.mode,
    );
    inspectorData = {
      id: `inspect-${state.inspectedPitch}-${inspectStep}`,
      isPreview: true,
      pitch: state.inspectedPitch,
      noteName: deg.noteName,
      octave: deg.octave,
      degree: deg.degree,
      color: deg.color,
      diatonic: deg.diatonic,
      durationSteps: 1,
      startStep: inspectStep,
      keyLabel,
      feelShort: deg.feelShort,
      feelDetail: deg.feelDetail,
      chordSymbol: chordAt?.symbol ?? null,
      chordRoman: rm?.roman ?? null,
      chordBass: extractSlashBass(chordAt?.symbol),
      isFallbackChord: isFallbackProgression && Boolean(chordAt),
      chordToneRole: stab.chordToneRole,
      stability: stab.stability,
      stabilityLabel: stab.stabilityLabel,
      stabilizedByChord: stab.stabilizedByChord,
      explanation: stab.explanation,
      resolutionHint: stab.resolutionHint,
      chordFunctionLabel: rm?.chordFunctionLabel,
      resolutions: stab.resolutions,
    };
  }

  // 8. Build Key Changes & Modulations chooser + optional safe preview
  const keyChanges = getCommonKeyChanges(state.key, state.mode);
  const pendingOpt = state.pendingModulationId
    ? keyChanges.find((opt) => opt.id === state.pendingModulationId) ?? null
    : null;
  let modPreview: ModulationPreviewData | null = null;
  if (pendingOpt) {
    const pv = buildModulationPreview(
      project,
      state.notes,
      pendingOpt,
      state.modulationTransform,
    );
    modPreview = {
      mode: pv.mode,
      modId: pendingOpt.id,
      label: pendingOpt.label,
      sourceKeyLabel: keyLabel,
      targetKey: pendingOpt.targetKey,
      targetMode: pendingOpt.targetMode,
      summary: pv.summary,
      sampleChords: pv.sampleChords,
    };
  }

  // 9. Build Visualizer highlights (active chord tones + melody note(s) at inspectStep)
  const highlightMap = new Map<number, HighlightedPitch>();
  if (
    activeChordBlock &&
    (state.visualizerShow === "chords" || state.visualizerShow === "both")
  ) {
    const voiced = voiceChord(activeChordBlock.symbol);
    for (const midi of [voiced.bass, ...voiced.pad]) {
      const deg = getDegreeInfoForPitch(midi, state.key, state.mode);
      highlightMap.set(midi, {
        midi,
        noteName: deg.noteName,
        degree: deg.degree,
        color: deg.color,
        source: "chord",
      });
    }
  }
  if (state.visualizerShow === "melody" || state.visualizerShow === "both") {
    const activeNotes = selectedNote
      ? [selectedNote]
      : state.notes.filter(
          (n) =>
            inspectStep >= n.startStep &&
            inspectStep < n.startStep + n.durationSteps,
        );
    for (const n of activeNotes) {
      const deg = getDegreeInfoForPitch(n.pitch, state.key, state.mode);
      const existing = highlightMap.get(n.pitch);
      highlightMap.set(n.pitch, {
        midi: n.pitch,
        noteName: deg.noteName,
        degree: deg.degree,
        color: deg.color,
        source: existing ? "both" : "melody",
      });
    }
  }

  // 10. Compute Song Stats card (deferred in collapsed disclosure until requested)
  const stats = computeMelodySongStats({
    key: state.key,
    mode: state.mode,
    bpm,
    meter,
    notes: state.notes,
    chords: gridChords.map((c) => ({
      symbol: c.symbol,
      roman: c.roman,
      startStep: c.startStep,
      durationSteps: c.durationSteps,
    })),
  });

  // 11. Compose focused Melody Builder editor
  const gridInput: MelodyGridRenderInput = {
    key: state.key,
    mode: state.mode,
    bpm,
    isPlaying: opts.isPlaying,
    loop: state.loop,
    showChromatic: state.showChromatic,
    octaveBase: state.octaveBase,
    instrument: state.instrument,
    instrumentOptionsHtml: renderInstrumentOptionsHtml(state.instrument, false),
    totalSteps,
    selectedNoteId: state.selectedNoteId,
    selectedStep: inspectStep,
    inspectedPitch: selectedNote ? selectedNote.pitch : (state.inspectedPitch ?? null),
    chordSourceLabel: extracted.sourceLabel,
    isFallbackProgression,
    nextStudioTrackName,
    rows,
    stepsPerBeat,
    stepsPerBar,
    notes: gridNotes,
    chords: gridChords,
    canUndo: state.undoStack.length > 0,
    canRedo: state.redoStack.length > 0,
    allKeys: ALL_KEYS,
    allModes: ALL_MODES.map((m) => ({ id: m.id, label: m.label })),
    starterPresets: MELODY_STARTER_PRESETS.map((p) => ({
      id: p.id,
      label: p.label,
    })),
    sections: sections.map((sec) => ({ clipId: sec.clipId, trackId: sec.trackId, label: sec.label })),
    activeSectionClipId: state.sectionClipId ?? extracted.clipId ?? null,
    compareSectionClipId: state.compareClipId ?? null,
    activeHarmonySlot: state.activeHarmonySlot ?? "A",
    draftLocked: Boolean(state.draftLocked),
  };

  const examplesDisclosure = `<details class="mel-disclosure mel-examples-disclosure">
    <summary class="mel-disclosure__summary">
      <span>Study Examples</span>
      <span class="mel-disclosure__meta">${MELODY_STUDY_EXAMPLES.length} guided melodies</span>
    </summary>
    <div class="mel-examples-chips">
      ${MELODY_STUDY_EXAMPLES.map(
        (ex) =>
          `<button type="button" class="mel-example-chip" data-act="mel-load-example" data-example="${esc(ex.id)}" title="${esc(ex.highlightLesson)}"><strong>${esc(ex.title)}</strong> <span>${esc(ex.subtitle)}</span></button>`,
      ).join("")}
    </div>
  </details>`;

  const statsDisclosure = `<details class="mel-disclosure mel-stats-disclosure">
    <summary class="mel-disclosure__summary">
      <span>Song Stats &amp; Range</span>
      <span class="mel-disclosure__meta">${stats.noteCount} notes · ${esc(stats.melodyRange)}</span>
    </summary>
    <div class="mel-disclosure__body">
      ${renderSongStatsCard(stats)}
    </div>
  </details>`;

  return `<section class="mel-workspace" aria-label="Melody Builder">
    ${renderMelodyToolbar(gridInput)}
    <div class="mel-editor-split">
      <div class="mel-editor-main">
        ${renderMelodyGridAndChords(gridInput)}
      </div>
      <div class="mel-editor-inspector">
        ${renderSelectedNoteInspector(
          inspectorData,
          activeChordBlock?.symbol ?? null,
          { dismissedOnMobile: Boolean(state.inspectorDismissed) },
        )}
      </div>
    </div>
    ${renderScaleFeelStrip(
      degreeStripItems,
      activeChordBlock?.symbol ?? null,
      activeChordRm?.roman ?? null,
      keyLabel,
      state.showChromatic,
    )}
    <div class="mel-secondary-stack">
      ${renderKeyChangesBar(keyChanges, state.modulationTransform, modPreview, keyLabel)}
      ${renderInstrumentVisualizer({
        mode: state.visualizer,
        show: state.visualizerShow,
        highlights: Array.from(highlightMap.values()),
        activeChordSymbol: activeChordBlock?.symbol ?? null,
        activeChordRoman: activeChordRm?.roman ?? null,
      })}
      <div class="mel-disclosures-row">
        ${statsDisclosure}
        ${examplesDisclosure}
      </div>
    </div>
  </section>`;
}
