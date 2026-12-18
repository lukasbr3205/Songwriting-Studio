import {openRig, type Tone} from "./rigStudio.ts";
import {GEAR} from "./gear.ts";
import {savedTones, board, output, install} from "./toneBoard.ts";
import { openBuilder } from "./builderDialog.ts";
import { initTheme } from "./theme.ts";
import type { Effects } from "../storage/project.ts";
const pitchName = (p: number) =>
  ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"][p % 12] +
  (Math.floor(p / 12) - 1);
import { rehearse } from "./rehearsal.ts";
import { showStems } from "./stemDialog.ts";
import { createBackup, restoreBackup } from "../storage/backup.ts";
import { mountPitchCoach, stopPitchCoach } from "./pitchCoach.ts";
import { seedBuilderBook, songbook, saveAssignment, songbookSnapshot, lyricPages } from "./songbook.ts";
import { icon } from "./icons.ts";
import { demo, parts, backing, guitarTrackFromClip } from "./parts.ts";
import { midi } from "./midi.ts";
import {
  setupRecording,
  prepareAudio,
  waveform,
  mixControls,
} from "./recording.ts";
import { guitarPanel, savedGuitarPreview, guitarWorkbenchState, resetGuitarWorkbench, syncGuitarFromClip } from "./guitar.ts";
import { parsePattern, pickNotes } from "./picking.ts";
import { preserveGuitar, parseChordToken } from "./editing.ts";
document
  .querySelectorAll<HTMLElement>("[data-icon]")
  .forEach((el) => el.insertAdjacentHTML("afterbegin", icon(el.dataset.icon!)));
let dock = "Harmony",
  sidebar = true,
  loopTools = false,
  guide = 69,
  chordIndex = 0;
import { loopRange, moveClip, splitClip, swingDrums } from "./arrange.ts";
import { TapTempo, quantizeMidiClip, humanizeMidiClip, transposeMidiClip } from "./dawTools.ts";
const tapTempo = new TapTempo();
let seqPreset: BeatPresetId = "indie-rock";
let seqGrid: StepGrid = cloneGrid(BEAT_PRESETS[seqPreset]);
let seqBars = 2;
let seqSwing = 50;
let arpConfig: ArpConfig = { ...DEFAULT_ARP_CONFIG };
import { bindRoll, renderRoll } from "./roll.ts";
import {
  BEAT_PRESETS,
  cloneGrid,
  updatePad,
  gridFromMidiClip,
  midiClipFromGrid,
  renderStepSequencer,
  type BeatPresetId,
  type StepGrid,
  type StepValue,
} from "./stepSequencer.ts";
import {
  DEFAULT_ARP_CONFIG,
  generateArpClip,
  renderArpPanel,
  type ArpConfig,
  type ArpInstrument,
  type ArpPattern,
} from "./arpeggiator.ts";
import {
  renderMixerConsole,
  formatGainDb,
  formatPan,
} from "./mixerConsole.ts";
import { INSTRUMENT_CATALOG, renderInstrumentOptionsHtml, getInstrumentMeta } from "../audio/instrumentBank.ts";
import { TONE_RECIPES } from "./smartSearch/toneRecipes.ts";
import { runSmartSearch, type SearchCategoryFilter, type SmartSearchResponse } from "./smartSearch/engine.ts";
import { renderResultCard, renderSmartSearchBody, renderSmartSearchModal } from "./smartSearch/ui.ts";
import { renderSoundBrowser, type SoundBrowserState } from "./soundBrowser.ts";
import { voiceChord } from "../theory/voicing.ts";
import { transposeChord, pitchClass } from "../theory/chords.ts";
import {
  createInitialMelodyState,
  extractChordBlocksFromProject,
  toggleMelodyNoteAt,
  resizeMelodyNote,
  shiftMelodyNotePitch,
  deleteMelodyNote,
  clearMelodyNotes,
  undoMelody,
  redoMelody,
  melodyNotesToMidiClip,
  midiClipToMelodyNotes,
  withMelodyDraft,
  type MelodyBuilderState,
  type MelodyMode,
} from "./melody/melodyState.ts";
import { getCommonKeyChanges, transposeMidiNotes } from "./melody/modulations.ts";
import { generateMelodyStarter, type MelodyStarterStyle } from "./melody/melodyGenerators.ts";
import { MELODY_STUDY_EXAMPLES, renderMelodyBuilderView } from "./melody/melodyView.ts";
import { PRO_FX_PRESETS, formatFxReadout, renderProFxRack, type ProFxSliderKey } from "./ampRackUi.ts";
import { takeAction, resetCompDraft, renderTakeCompPanel } from "./takeComping.ts";
import {
  createInitialEarLabState,
  nextEarQuestion,
  renderEarLabPanel,
  type PlaybackEvent,
  setIntervalDirection,
  submitEarAnswer,
  switchEarMode,
  type EarLabState,
  type EarMode,
  type IntervalDirection,
} from "./earTrainer.ts";
import { renderSongcraftReferenceSection } from "./curriculum/songcraftLibrary.ts";
import {
  LIMITS,
  PPQ,
  parseProject,
  bpmAt,
  type Project,
  type Track,
  type Clip,
  type ChordClip,
  type MidiClip,
  type Mode,
} from "../storage/project.ts";
import { IndexedDbProjectStore } from "../storage/db.ts";
import { TempoMap, MeterMap } from "../audio/tempo.ts";
import { Transport } from "../audio/transport.ts";
import { WebAudioSink } from "../audio/webAudioSink.ts";
import { projectEventProvider, projectEndTick } from "../audio/events.ts";
import { lessons } from "./lessons.ts";
import { SessionLibrary, lessonSwitcher } from "./sessionLibrary.ts";
import {
  createInitialTheoryState,
  getPlayableExample,
  renderTheoryRunthrough,
  renderTheoryLayout,
  type PersistedTheoryData,
  type TheoryInstrumentId,
  type TheoryLabTab,
  type TheoryRunthroughState,
  type TheorySubView,
} from "./theoryRunthrough/ui.ts";
import {
  applyReharmTransform,
  getSandboxPreset,
  type ReharmTransform,
  type SandboxStep,
  transposeSandboxSteps,
} from "./theoryRunthrough/labs.ts";
import { getChapterQuiz } from "./theoryRunthrough/quizzes.ts";
import type { ScaleDegreeColor, TheoryLevel, TransposerKey } from "./theoryRunthrough/index.ts";
import { getGuitarVoicingMidiPitches } from "./theoryRunthrough/visuals.ts";
import { getLessonEnrichment } from "./curriculum/enrich/index.ts";
import {
  renderSongwriterQuote,
  renderLessonCraftInsights,
  renderVideoLibrary,
  renderRecommendedArticles,
} from "./lessonEnrichUi.ts";
import { getLessonQuiz, type QuizSessionState } from "./curriculum/quizzes/index.ts";
import {
  createQuizSession,
  answerQuizQuestion,
  nextQuizQuestion,
  prevQuizQuestion,
  jumpToQuizQuestion,
  computeQuizSummary,
  retryMissedQuestions,
  loadQuizProgress,
  saveQuizProgress,
  renderLessonQuizPanel,
} from "./curriculum/quizzes/quizUi.ts";
import {
  createFetSession,
  updateFetConfig,
  applyFetPreset,
  toggleFetDegree,
  answerFetQuestion,
  nextFetQuestion,
  restartFetWithMissed,
  type FetState,
  type FetMode,
  type FetCadenceId,
} from "./functionalEarTrainer.ts";
import { renderFunctionalEarPanel } from "./functionalEarUi.ts";
import {
  starterProject,
  makeTrack,
  makeId,
  PALETTE,
  parseProgression,
  chordClip,
  diatonicSymbols,
  shiftChordClip,
  resizeClip,
  chordDraft,
  transposeDraft,
  progressionPreview,
} from "./editing.ts";

const $ = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
const esc = (v: unknown) =>
  String(v).replace(
    /[&<>"']/g,
    (c) =>
      (
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        }) as Record<string, string>
      )[c] ?? c,
  );
const opt = (v: string | number, label: string | number, selected: boolean) =>
  '<option value="' +
  esc(v) +
  '"' +
  (selected ? " selected" : "") +
  ">" +
  esc(label) +
  "</option>";
const button = (a: string, label: string, attrs = "") =>
  '<button data-act="' + a + '" ' + attrs + ">" + label + "</button>";
const dat = (name: string, value: string | number) =>
  " data-" + name + '="' + esc(value) + '"';
const clamp = (x: number, min: number, max: number) =>
  Math.max(min, Math.min(max, x));
const keys = [
  "C",
  "Db",
  "D",
  "Eb",
  "E",
  "F",
  "F#",
  "Gb",
  "G",
  "Ab",
  "A",
  "Bb",
  "B",
];
const sessionLibrary = new SessionLibrary();
let showSessions = location.hash === "#sessions";
let showTheory = location.hash === "#theory";
const legacyTheoryDone = localGet<string[]>("pr-theory-done-v1", []);
const persistedTheory = localGet<PersistedTheoryData>("pr-theory-state-v2", {
  completedChapters: legacyTheoryDone,
});
const theoryState: TheoryRunthroughState = createInitialTheoryState(persistedTheory);
let theoryStopTimer: number | null = null;
let theoryStepTimers: number[] = [];
let theoryPlayingRawKey = "";
const saveTheoryProgress = () =>
  localSet("pr-theory-state-v2", {
    completedChapters: theoryState.completedChapters,
    bookmarkedExamples: theoryState.bookmarkedExamples,
    quizAnswers: theoryState.quizAnswers,
    chapterNotes: theoryState.chapterNotes,
    activeChapterId: theoryState.activeChapterId,
    transposeKey: theoryState.transposeKey,
    instrument: theoryState.instrument,
    tempoScale: theoryState.tempoScale,
    voicingStyle: theoryState.voicingStyle,
  });
let libraryScroll = 0;
let project = demo(),
  view: "studio" | "melody" | "lessons" | "journal" | "ear" = showSessions || showTheory ? "lessons" : "studio";
let earLab: EarLabState = createInitialEarLabState();
let fetState: FetState = createFetSession();
const quizSessions: Record<string, QuizSessionState> = {};
function getQuizSession(lessonId: string): QuizSessionState {
  if (!quizSessions[lessonId]) {
    quizSessions[lessonId] = createQuizSession(lessonId, getLessonQuiz(lessonId));
  }
  return quizSessions[lessonId];
}
initTheme();
const shortcut = document.querySelector(".ss-trigger-btn kbd");
if (shortcut && /Mac|iPhone|iPad/.test(navigator.platform)) shortcut.textContent = "⌘ K";
async function playEarEvents(events: readonly PlaybackEvent[], label = "Playing Ear Lab…") {
  const token = auditionToken;
  if (transport?.state === "playing") transport.pause();
  const sink = ensureSink();
  await sink.resume();
  if (token !== auditionToken) return;
  const base = sink.ctx.currentTime + 0.04;
  for (const ev of events) {
    for (const pitch of ev.pitches) {
      auditionHandles.push(sink.schedule(
        { kind: "note", tick: 0, durationTicks: 480, pitch, velocity: 96, trackId: "__ear_lab__", instrument: "piano", drum: false, gainDb: -5, pan: 0 },
        base + ev.offsetSec,
        Math.max(0.15, ev.durationSec),
      ));
    }
  }
  status(label);
}
const starredTakes = new Set<string>();
let smartSearchOpen = false;
let smartSearchQuery = "";
let smartSearchFilter: SearchCategoryFilter = "all";
let lastSmartSearchResponse: SmartSearchResponse | null = null;
const savedStars = localGet<unknown>("pr-sound-stars", []);
let soundBrowserState: SoundBrowserState = {
  category: "All", query: "",
  favorites: Array.isArray(savedStars) ? INSTRUMENT_CATALOG.map(i=>i.id).filter(id=>savedStars.includes(id)) : [],
};
let melodyState: MelodyBuilderState = createInitialMelodyState(project);
let lastMelody = melodyState;
let melodyPlaying = false;
let melodyPlayTimer: ReturnType<typeof setTimeout> | null = null;
let trackId = project.tracks[0].id,
  clipId = project.tracks[0].clips[0]?.id ?? "";
let draft = "Dmaj7 Gadd9 Bm7 A",
  beats = 4,
  sevenths = false,
  zoom = clamp(Math.floor((innerWidth - 560) / 32), 18, 50),
  gridStep = 120,
  octave = 4,
  page = 0,
  velocity = 88,
  noteSteps = 1;
let selectedLesson = "",
  category = "All",
  query = "",
  timerEnd = 0,
  timerLesson = "";
let stored = false,
  dirty = false,
  undo: Project[] = [],
  redo: Project[] = [];
let transport: Transport | undefined,
  sink: WebAudioSink | undefined,
  auditionHandles: unknown[] = [],
  auditionToken = 0,
  loop = false,
  click = false,
  seekTick = 0,
  starting = false;
let db: IndexedDbProjectStore | undefined;
let drag:
  | { id: string; track: string; pointerX: number; offsetTicks: number }
  | undefined;
try {
  db = new IndexedDbProjectStore();
} catch {
  /* shown on save/open */
}

function localGet<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null") ?? fallback;
  } catch {
    return fallback;
  }
}
function localSet(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    status("Browser storage is unavailable. Export project backups.", true);
  }
}
const lastScore = localGet<Record<string,number> | null>("pr-ear-score",null);
if (lastScore && ["total","correct","bestStreak"].every(k=>Number.isSafeInteger(lastScore[k]) && lastScore[k]>=0) &&
    lastScore.correct <= lastScore.total && lastScore.bestStreak <= lastScore.correct) {
  earLab = {...earLab, total:lastScore.total, correct:lastScore.correct, bestStreak:lastScore.bestStreak};
}
type LessonProgress = { done: number[]; notes: string };
let progress = localGet<Record<string, LessonProgress>>("pr-lessons-v1", {});
let journals = localGet<Record<string, string>>("pr-journal-v1", {});
const lp = (id: string) =>
  progress[id] ?? (progress[id] = { done: [], notes: "" });
const saveProgress = () => localSet("pr-lessons-v1", progress);
function status(s: string, error = false) {
  $("status").textContent = s;
  $("status").classList.toggle("error", error);
}
function fail(e: unknown) {
  status(e instanceof Error ? e.message : String(e), true);
}
function track() {
  return project.tracks.find((t) => t.id === trackId);
}
function clip() {
  return track()?.clips.find((c) => c.id === clipId);
}
function meter() {
  return new MeterMap(project.timeSignatures);
}
function endTick() {
  return projectEndTick(project);
}
function tick() {
  return transport?.positionTick() ?? seekTick;
}
let customLoop: ReturnType<typeof loopRange> | undefined;
let timelineStep = 120;
function selectedRange() {
  if (customLoop) return customLoop;
  const c = clip();
  return c
    ? { startTick: c.startTick, endTick: c.startTick + c.lengthTicks }
    : { startTick: 0, endTick: Math.max(PPQ * 4, endTick()) };
}
function barStart(t: number) {
  const m = meter();
  return m.tickOfBar(m.barBeatAt(Math.max(0, t)).bar);
}
function nextBar(t: number) {
  const m = meter();
  const b = m.barBeatAt(t).bar;
  return (
    m.tickOfBar(b) +
    (m.tickOfBar(b) === t ? 0 : m.tickOfBar(b + 1) - m.tickOfBar(b))
  );
}
function snap(t: number) {
  return Math.max(0, Math.round(t / timelineStep) * timelineStep);
}
function setSelection(tid: string, cid = "") {
  trackId = tid;
  clipId = cid;
  page = 0;
  const c = clip();
  if (c?.kind === "chord") {
    beats = c.chords[0]?.durationTicks / PPQ || 4;
    draft = chordDraft(c, beats);
  }
  updateLoop();
}
function repairSelection() {
  if (!track()) {
    trackId = project.tracks[0]?.id ?? "";
    clipId = "";
  }
  if (!clip()) clipId = "";
}
function updateLoop() {
  if (!transport) return;
  const r = selectedRange();
  transport.setLoop(loop ? r : null);
  if (loop && (tick() < r.startTick || tick() >= r.endTick)) seek(r.startTick);
}
function seek(t: number) {
  seekTick = Math.max(0, t);
  transport?.seek(seekTick);
  renderTransport();
}
function sync(old?: Project) {
  if (!transport) return;
  if (!old || JSON.stringify(old.tempoMap) !== JSON.stringify(project.tempoMap))
    transport.setTempoMap(new TempoMap(project.tempoMap));
  if (
    !old ||
    JSON.stringify(old.timeSignatures) !==
      JSON.stringify(project.timeSignatures)
  )
    transport.setMeterMap(meter());
  transport.setProvider(projectEventProvider(project));
  transport.setEndTick(Math.max(1, endTick()));
  if (!loop && tick() > endTick()) seek(0);
  updateLoop();
}
function syncMelodyKey(old: Project) {
  if (old.key !== project.key) melodyState = { ...melodyState, key: project.key };
  if (old.mode !== project.mode) melodyState = { ...melodyState, mode: project.mode };
}
function replace(p: Project, message: string) {
  const checked = parseProject(p);
  const old = project;
  undo.push(structuredClone(project));
  if (undo.length > 80) undo.shift();
  redo = [];
  project = checked;
  if (view !== "melody") syncMelodyKey(old);
  dirty = true;
  repairSelection();
  sync(old);
  render();
  status(message + " · Unsaved");
}
function change(fn: (p: Project) => void, message: string) {
  const p = structuredClone(project);
  fn(p);
  replace(p, message);
}
function editTrack(tid: string, fn: (t: Track) => void, message: string) {
  change((p) => {
    const t = p.tracks.find((t) => t.id === tid);
    if (!t) throw Error("Track not found");
    fn(t);
  }, message);
}
function editClip(fn: (c: Clip) => Clip, message: string) {
  const c = clip(),
    t = track();
  if (!c || !t) throw Error("Select a clip first.");
  editTrack(
    t.id,
    (tr) => {
      tr.clips = tr.clips.map((x) => (x.id === c.id ? fn(x) : x));
    },
    message,
  );
}
function load(p: Project, existing = true) {
  stored = existing;
  transport?.stop();
  stopAudition();
  resetGuitarWorkbench();
  resetCompDraft();
  starredTakes.clear();
  const favorites = localGet<unknown>("pr-stars-"+p.id, []);
  if (Array.isArray(favorites)) for (const id of favorites)
    if (typeof id==="string") starredTakes.add(id);
  customLoop = undefined;
  project = parseProject(p);
  melodyState = createInitialMelodyState(project);
  lastMelody = melodyState;
  draft = "";
  beats = 4;
  dock = "Harmony";
  undo = [];
  redo = [];
  dirty = false;
  seekTick = 0;
  setSelection(
    project.tracks[0]?.id ?? "",
    project.tracks[0]?.clips[0]?.id ?? "",
  );
  sync();
  render();
  status("Opened " + project.name);
  if (p.tracks.some((t) => t.kind === "audio"))
    void prepareAudio(project, db)
      .then(() => {
        if (project.id === p.id) render();
      })
      .catch(fail);
}
function history(back: boolean) {
  const from = back ? undo : redo,
    to = back ? redo : undo;
  const p = from.pop();
  if (!p) return;
  to.push(structuredClone(project));
  const old = project;
  project = p;
  syncMelodyKey(old);
  dirty = true;
  repairSelection();
  const c = clip();
  if (c?.kind === "chord") {
    beats = c.chords[0]?.durationTicks / PPQ || 4;
    draft = chordDraft(c, beats);
  }
  sync(old);
  render();
  status(back ? "Undo · Unsaved" : "Redo · Unsaved");
}
function historyUrl(fragment: string) {
  window.history.replaceState(window.history.state, "", location.pathname + location.search + fragment);
}
window.addEventListener("hashchange", () => {
  if (
    location.hash === "#sessions" ||
    location.hash === "#theory" ||
    (!location.hash && ($("session-library") || document.querySelector(".tr-root")))
  ) {
    showSessions = location.hash === "#sessions";
    showTheory = location.hash === "#theory";
    selectedLesson = "";
    switchView("lessons");
  }
});
function switchView(v: typeof view) {
  stopAudition();
  if (v==="ear" && transport?.state==="playing") transport.pause();
  view = v;
  render();
  window.scrollTo(0, 0);
  if (v !== "journal" && v !== "lessons") status("Ready");
  if (v === "journal")
    status(
      "Save this project to reopen its songbook. Entries autosave locally.",
    );
}
function ensureSink(): WebAudioSink {
  if (!sink) sink = new WebAudioSink(new AudioContext());
  return sink;
}
function stopAudition() {
  stopPitchCoach();
  auditionToken++;
  if (theoryStopTimer !== null) {
    window.clearTimeout(theoryStopTimer);
    theoryStopTimer = null;
  }
  for (const tid of theoryStepTimers) window.clearTimeout(tid);
  theoryStepTimers = [];
  if (theoryState.playingExampleId || theoryState.playingStepIndex >= 0 || theoryState.playingSandbox) {
    theoryState.playingExampleId = "";
    theoryState.playingStepIndex = -1;
    theoryState.playingSandbox = false;
  }
  theoryPlayingRawKey = "";
  if (showTheory) syncTheoryButtons();
  syncSandboxPlaybackHighlight(-1);
  melodyPlaying = false;
  if (melodyPlayTimer !== null) { clearTimeout(melodyPlayTimer); melodyPlayTimer = null; }
  for (const h of auditionHandles) sink?.cancel(h);
  auditionHandles = [];
  // A paused transport keeps its channel graph. Release it before the next
  // preview so changed amp and EQ settings are audible on the same track.
  if (transport?.state !== "playing") sink?.resetTracks();
}
let searchTimer: ReturnType<typeof setTimeout> | undefined;
function scheduleSmartSearch(input: HTMLInputElement, composing: boolean) {
  clearTimeout(searchTimer);
  smartSearchQuery = input.value;
  const body = document.querySelector<HTMLElement>("#smart-search-modal .ss-body");
  if (!body) return;
  // Keep the native editor, selection, IME and virtual keyboard intact. Block
  // stale result actions while the next search is waiting to run.
  body.inert = body.dataset.query !== input.value.trim();
  body.setAttribute("aria-busy", String(body.inert));
  if (body.inert && !composing) searchTimer = setTimeout(renderSmartSearchHost, 90);
}

function renderSmartSearchHost(focusInput = false) {
  clearTimeout(searchTimer);
  const host = document.getElementById("smart-search-host");
  if (!host) return;
  if (!smartSearchOpen) {
    host.replaceChildren();
    return;
  }
  const resp = runSmartSearch(smartSearchQuery, smartSearchFilter);
  lastSmartSearchResponse = resp;
  const body = host.querySelector<HTMLElement>(".ss-body");
  if (!body) {
    host.innerHTML = renderSmartSearchModal(resp, true, track()?.name);
  } else {
    body.innerHTML = renderSmartSearchBody(resp, track()?.name);
    body.dataset.query = resp.query;
    body.inert = false;
    body.setAttribute("aria-busy", "false");
    body.scrollTop = 0;
    for (const pill of host.querySelectorAll<HTMLButtonElement>(".ss-filter-pill")) {
      const id = pill.dataset.filter as SearchCategoryFilter;
      pill.classList.toggle("is-active", id === resp.filter);
      pill.setAttribute("aria-pressed", String(id === resp.filter));
      pill.querySelector(".ss-pill-count")!.textContent = String(resp.counts[id]);
    }
  }
  if (focusInput) {
    const input = host.querySelector<HTMLInputElement>("#smart-search-input")!;
    if (input.value !== smartSearchQuery) input.value = smartSearchQuery;
    input.focus({ preventScroll: true });
  }
}
async function auditionInstrument(instrumentId: string, fxOverride?: Effects) {
  stopAudition();
  const token = auditionToken;
  if (transport?.state === "playing") transport.pause();
  const s = ensureSink();
  await s.resume();
  if (token !== auditionToken) return;
  const meta = getInstrumentMeta(instrumentId === "audio" ? "choir-aah" : instrumentId);
  const t0 = s.now() + 0.02;
  const isDrum = Boolean(meta.isDrum || instrumentId === "drums");
  const isBass = meta.category === "Bass";
  const notes = isDrum
    ? [
        { pitch: 36, offset: 0, dur: 0.25, vel: 112 },
        { pitch: 42, offset: 0.18, dur: 0.14, vel: 84 },
        { pitch: 38, offset: 0.36, dur: 0.25, vel: 108 },
        { pitch: 42, offset: 0.54, dur: 0.14, vel: 88 },
        { pitch: 36, offset: 0.72, dur: 0.28, vel: 115 },
      ]
    : isBass
      ? [
          { pitch: 36, offset: 0, dur: 0.34, vel: 104 },
          { pitch: 43, offset: 0.36, dur: 0.32, vel: 96 },
          { pitch: 45, offset: 0.7, dur: 0.32, vel: 98 },
          { pitch: 48, offset: 1.04, dur: 0.52, vel: 102 },
        ]
      : [
          { pitch: 60, offset: 0, dur: 0.72, vel: 92 },
          { pitch: 64, offset: 0.16, dur: 0.68, vel: 88 },
          { pitch: 67, offset: 0.32, dur: 0.66, vel: 90 },
          { pitch: 72, offset: 0.48, dur: 0.78, vel: 96 },
        ];
  for (const n of notes) {
    auditionHandles.push(
      s.schedule(
        {
          kind: "note",
          tick: 0,
          durationTicks: 240,
          pitch: n.pitch,
          velocity: n.vel,
          trackId: "__ss_audition__",
          instrument: meta.id,
          drum: isDrum,
          gainDb: -4,
          pan: 0,
          fx: fxOverride,
        },
        t0 + n.offset,
        n.dur,
      ),
    );
  }
  status("Auditioning " + meta.label);
}
function setTheoryKey(key: TransposerKey) {
  stopAudition();
  const from = theoryState.sandboxKey;
  const to = key === "Original" ? "C" : key;
  theoryState.transposeKey = key;
  theoryState.cofKey = theoryState.scaleKey = theoryState.sandboxKey = to;
  theoryState.sandboxSteps = transposeSandboxSteps(theoryState.sandboxSteps, from, to);
  theoryState.sandboxHistory = theoryState.sandboxHistory.map(steps => transposeSandboxSteps(steps, from, to));
  theoryState.sandboxInspectedIndex = -1;
  theoryState.sandboxTransformNote = from === to ? "" : `Transposed progression from ${from} to ${to}.`;
  saveTheoryProgress();
}

function syncTheoryButtons() {
  for (const btn of document.querySelectorAll<HTMLButtonElement>('.tr-root [data-act="tr-play-raw"]')) {
    const active = !!theoryPlayingRawKey && btn.dataset.chords?.trim() === theoryPlayingRawKey;
    btn.dataset.idleLabel ??= btn.textContent ?? "";
    btn.textContent = active ? "■ Stop" : btn.dataset.idleLabel;
    btn.classList.toggle("is-playing", active);
  }
  for (const btn of document.querySelectorAll<HTMLButtonElement>('.tr-root [data-act="tr-play"], .tr-root [data-act="tr-play-sandbox"]')) {
    const example = btn.dataset.example;
    const active = example ? example === theoryState.playingExampleId : theoryState.playingSandbox;
    btn.classList.toggle("is-playing", active);
    btn.textContent = active ? "■ Stop" : example && theoryState.loopPlayback ? "▶ Loop" : "▶ Play";
    btn.closest(".tr-example-card")?.classList.toggle("is-playing-card", active);
    if (example && (active || btn.dataset.highlighted)) {
      syncTheoryPlaybackHighlight(example, active ? theoryState.playingStepIndex : -1);
      if (active) btn.dataset.highlighted = "true";
      else delete btn.dataset.highlighted;
    }
  }
}
function syncTheoryPlaybackHighlight(exampleId: string, stepIdx: number) {
  const card = document.querySelector(`.tr-example-card[data-example-id="${CSS.escape(exampleId)}"]`);
  if (!card) return;
  card.querySelectorAll<HTMLElement>(".tr-chord-block[data-step]").forEach((el) => {
    el.classList.toggle("is-current", Number(el.dataset.step) === stepIdx);
  });
  card.querySelectorAll<SVGGElement>(".tr-tension-node[data-tension-step]").forEach((node) => {
    const active = Number(node.dataset.tensionStep) === stepIdx;
    node.classList.toggle("is-active", active);
    const dot = node.querySelector<SVGCircleElement>(".tr-tension-dot");
    if (dot) dot.setAttribute("r", active ? "4.8" : "3.6");
  });
}
function syncSandboxPlaybackHighlight(stepIdx: number) {
  document.querySelectorAll<HTMLElement>(".tr-sb-step[data-sb-step]").forEach((el) => {
    el.classList.toggle("is-current", Number(el.dataset.sbStep) === stepIdx);
  });
}
async function auditionGuitarGrip(symbol: string, voicingIndex = 0) {
  const pitches = getGuitarVoicingMidiPitches(symbol, voicingIndex);
  if (!pitches || pitches.length === 0) {
    await auditionTheoryChord(symbol);
    return;
  }
  stopAudition();
  const token = auditionToken;
  if (transport?.state === "playing") transport.pause();
  const s = ensureSink();
  await s.resume();
  if (token !== auditionToken) return;
  const t0 = s.now() + 0.02;
  const gtrInst = theoryState.instrument.startsWith("guitar") ? theoryState.instrument : "guitar";
  const stepOffset = theoryState.voicingStyle === "arp" ? 0.085 : 0.026;
  pitches.forEach((pitch, idx) => {
    auditionHandles.push(
      s.schedule(
        {
          kind: "note",
          tick: 0,
          durationTicks: PPQ * 2,
          pitch,
          velocity: idx === 0 ? 80 : 72,
          trackId: "__tr_audition__",
          instrument: gtrInst,
          drum: false,
          gainDb: -6,
          pan: 0,
        },
        t0 + idx * stepOffset,
        1.5,
      ),
    );
  });
  status(`Strummed ${symbol} guitar voicing #${voicingIndex + 1}`);
}
async function auditionTheorySandbox(forceRestart = false) {
  if (!forceRestart && theoryState.playingSandbox) {
    stopAudition();
    return;
  }
  if (theoryState.sandboxSteps.length === 0) return;
  stopAudition();
  const token = auditionToken;
  if (transport?.state === "playing") transport.pause();
  const s = ensureSink();
  await s.resume();
  if (token !== auditionToken) return;
  theoryState.playingSandbox = true;
  syncTheoryButtons();
  const effBpm = Math.max(40, 100 * theoryState.tempoScale);
  const secPerBeat = 60 / effBpm;
  const isGtr = theoryState.instrument.startsWith("guitar");
  const startNow = s.now();
  let cursor = startNow + 0.04;
  syncSandboxPlaybackHighlight(0);
  theoryState.sandboxSteps.forEach((step, idx) => {
    const beats = step.beats === 2 ? 2 : 4;
    const voiced = voiceChord(step.symbol);
    const dur = Math.max(0.25, beats * secPerBeat - 0.05);
    const delayMs = Math.max(0, Math.round((cursor - startNow) * 1000));
    if (idx > 0) {
      theoryStepTimers.push(
        window.setTimeout(() => {
          if (token === auditionToken) syncSandboxPlaybackHighlight(idx);
        }, delayMs),
      );
    }
    [voiced.bass, ...voiced.pad].forEach((pitch, pIdx) => {
      auditionHandles.push(
        s.schedule(
          {
            kind: "note",
            tick: 0,
            durationTicks: Math.round(beats * PPQ),
            pitch,
            velocity: 72,
            trackId: "__tr_audition__",
            instrument: theoryState.instrument,
            drum: false,
            gainDb: -7,
            pan: 0,
          },
          cursor + (theoryState.voicingStyle === "arp" ? pIdx * 0.065 : isGtr ? pIdx * 0.02 : 0),
          dur,
        ),
      );
    });
    cursor += beats * secPerBeat;
  });
  const totalMs = Math.max(400, Math.round((cursor - startNow) * 1000) + 60);
  theoryStopTimer = window.setTimeout(() => {
    if (token !== auditionToken) return;
    if (theoryState.loopPlayback) {
      void auditionTheorySandbox(true);
    } else {
      theoryState.playingSandbox = false;
      syncSandboxPlaybackHighlight(-1);
      theoryStopTimer = null;
      syncTheoryButtons();
    }
  }, totalMs);
}
async function auditionTheoryChord(symbol: string) {
  stopAudition();
  const token = auditionToken;
  if (transport?.state === "playing") transport.pause();
  const s = ensureSink();
  await s.resume();
  if (token !== auditionToken) return;
  const voiced = voiceChord(symbol);
  const t0 = s.now() + 0.02;
  const isGtr = theoryState.instrument.startsWith("guitar");
  const isArp = theoryState.voicingStyle === "arp";
  const pitches = [voiced.bass, ...voiced.pad];
  pitches.forEach((pitch, idx) => {
    const strumOffset = isArp ? idx * 0.075 : isGtr ? idx * 0.022 : 0;
    auditionHandles.push(
      s.schedule(
        {
          kind: "note",
          tick: 0,
          durationTicks: PPQ * 2,
          pitch,
          velocity: 74,
          trackId: "__tr_audition__",
          instrument: theoryState.instrument,
          drum: false,
          gainDb: -7,
          pan: 0,
        },
        t0 + strumOffset,
        1.25,
      ),
    );
  });
}
async function auditionTheoryRawChords(chordsStr: string, bpm = 104) {
  const normKey = chordsStr.trim();
  if (theoryPlayingRawKey && theoryPlayingRawKey === normKey) {
    stopAudition();
    return;
  }
  const tokens = normKey.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return;
  stopAudition();
  theoryPlayingRawKey = normKey;
  syncTheoryButtons();
  const token = auditionToken;
  if (transport?.state === "playing") transport.pause();
  const s = ensureSink();
  await s.resume();
  if (token !== auditionToken) return;
  const effBpm = Math.max(40, bpm * theoryState.tempoScale);
  const secPerBeat = 60 / effBpm;
  const isGtr = theoryState.instrument.startsWith("guitar");
  let cursor = s.now() + 0.04;
  for (const sym of tokens) {
    const voiced = voiceChord(sym);
    const dur = Math.max(0.28, 2 * secPerBeat - 0.05);
    [voiced.bass, ...voiced.pad].forEach((pitch, idx) => {
      auditionHandles.push(
        s.schedule(
          {
            kind: "note",
            tick: 0,
            durationTicks: PPQ * 2,
            pitch,
            velocity: 70,
            trackId: "__tr_audition__",
            instrument: theoryState.instrument,
            drum: false,
            gainDb: -7,
            pan: 0,
          },
          cursor + (theoryState.voicingStyle === "arp" ? idx * 0.065 : isGtr ? idx * 0.02 : 0),
          dur,
        ),
      );
    });
    cursor += 2 * secPerBeat;
  }
  const rawTotalMs = Math.max(300, Math.round((cursor - s.now()) * 1000) + 60);
  theoryStopTimer = window.setTimeout(() => {
    if (token === auditionToken) {
      theoryPlayingRawKey = "";
      syncTheoryButtons();
      theoryStopTimer = null;
    }
  }, rawTotalMs);
}
async function auditionTheoryScale(keyName: string, intervalsCsv: string, label?: string) {
  const intervals = intervalsCsv
    .split(",")
    .map((n) => Number(n.trim()))
    .filter((n) => Number.isFinite(n));
  if (intervals.length < 3) return;
  stopAudition();
  const token = auditionToken;
  if (transport?.state === "playing") transport.pause();
  const s = ensureSink();
  await s.resume();
  if (token !== auditionToken) return;
  let rootMidi = 60;
  try {
    rootMidi = 60 + pitchClass(keyName);
  } catch {
    rootMidi = 60;
  }
  const asc = [...intervals.map((i) => rootMidi + i), rootMidi + 12];
  const desc = asc.slice(0, -1).reverse();
  const seq = [...asc, ...desc];
  const stepSec = Math.max(0.14, 0.24 / theoryState.tempoScale);
  let cursor = s.now() + 0.03;
  seq.forEach((pitch, idx) => {
    const isEnd = idx === seq.length - 1;
    auditionHandles.push(
      s.schedule(
        {
          kind: "note",
          tick: 0,
          durationTicks: Math.round(PPQ * 0.5),
          pitch,
          velocity: idx === 0 || idx === asc.length - 1 || isEnd ? 84 : 70,
          trackId: "__tr_audition__",
          instrument: theoryState.instrument,
          drum: false,
          gainDb: -6,
          pan: 0,
        },
        cursor,
        isEnd ? stepSec * 2.2 : stepSec * 0.92,
      ),
    );
    cursor += stepSec;
  });
  if (label) status(`Playing scale: ${label}`);
}
async function auditionTheoryExample(exampleId: string, forceRestart = false) {
  if (!forceRestart && theoryState.playingExampleId === exampleId) {
    stopAudition();
    return;
  }
  const playable = getPlayableExample(exampleId, theoryState.transposeKey);
  if (!playable) return;
  stopAudition();
  const token = auditionToken;
  if (transport?.state === "playing") transport.pause();
  const s = ensureSink();
  await s.resume();
  if (token !== auditionToken) return;
  theoryState.playingExampleId = exampleId;
  theoryState.playingStepIndex = 0;
  syncTheoryButtons();
  const effBpm = Math.max(40, playable.tempoBpm * theoryState.tempoScale);
  const secPerBeat = 60 / effBpm;
  const isGtr = theoryState.instrument.startsWith("guitar");
  const startNow = s.now();
  let cursor = startNow + 0.04;
  playable.chords.forEach((step, stepIdx) => {
    const voiced = voiceChord(step.symbol);
    const dur = Math.max(0.25, step.beats * secPerBeat - 0.05);
    const delayMs = Math.max(0, Math.round((cursor - startNow) * 1000));
    if (stepIdx > 0) {
      theoryStepTimers.push(
        window.setTimeout(() => {
          if (token === auditionToken && theoryState.playingExampleId === exampleId) {
            theoryState.playingStepIndex = stepIdx;
            syncTheoryPlaybackHighlight(exampleId, stepIdx);
          }
        }, delayMs),
      );
    }
    [voiced.bass, ...voiced.pad].forEach((pitch, pIdx) => {
      auditionHandles.push(
        s.schedule(
          {
            kind: "note",
            tick: 0,
            durationTicks: Math.round(step.beats * PPQ),
            pitch,
            velocity: 70,
            trackId: "__tr_audition__",
            instrument: theoryState.instrument,
            drum: false,
            gainDb: -7,
            pan: 0,
          },
          cursor + (theoryState.voicingStyle === "arp" ? pIdx * 0.065 : isGtr ? pIdx * 0.02 : 0),
          dur,
        ),
      );
    });
    cursor += step.beats * secPerBeat;
  });
  const totalMs = Math.max(400, Math.round((cursor - startNow) * 1000) + 60);
  theoryStopTimer = window.setTimeout(() => {
    if (token !== auditionToken || theoryState.playingExampleId !== exampleId) return;
    if (theoryState.loopPlayback) {
      void auditionTheoryExample(exampleId, true);
    } else {
      theoryState.playingExampleId = "";
      theoryState.playingStepIndex = -1;
      theoryStopTimer = null;
      syncTheoryButtons();
    }
  }, totalMs);
}
async function auditionMelodyPitch(pitch: number) {
  const s = ensureSink();
  await s.resume();
  const meta = getInstrumentMeta(melodyState.instrument);
  const t0 = s.now() + 0.01;
  auditionHandles.push(
    s.schedule(
      {
        kind: "note",
        tick: 0,
        durationTicks: 240,
        pitch: clamp(Math.round(pitch), 24, 108),
        velocity: 98,
        trackId: "__mel_audition__",
        instrument: meta.id,
        drum: false,
        gainDb: -3,
        pan: 0,
      },
      t0,
      0.42,
    ),
  );
}
async function playMelodyWithChords() {
  stopAudition();
  const token = auditionToken;
  if (transport?.state === "playing") transport.pause();
  const s = ensureSink();
  await s.resume();
  if (token !== auditionToken) return;
  melodyPlaying = true;
  render();
  const bpm = project.tempoMap[0]?.bpm ?? 100;
  const secPerStep = (60 / bpm) * (melodyState.stepTicks / PPQ);
  const extracted = extractChordBlocksFromProject(project, trackId, clipId, melodyState.stepTicks);
  const totalSteps = Math.max(melodyState.totalSteps, extracted.totalSteps);
  const t0 = s.now() + 0.04;
  // Schedule synchronized Studio chord progression underneath
  for (const blk of extracted.blocks) {
    const voiced = voiceChord(blk.symbol);
    const startSec = t0 + blk.startStep * secPerStep;
    const durSec = Math.max(0.12, blk.durationSteps * secPerStep - 0.04);
    for (const p of [voiced.bass, ...voiced.pad]) {
      auditionHandles.push(
        s.schedule(
          {
            kind: "note",
            tick: 0,
            durationTicks: blk.durationTicks,
            pitch: p,
            velocity: 62,
            trackId: "__mel_chords__",
            instrument: "piano-felt",
            drum: false,
            gainDb: -9,
            pan: 0,
          },
          startSec,
          durSec,
        ),
      );
    }
  }
  // Schedule melody notes on chosen Studio instrument
  const melMeta = getInstrumentMeta(melodyState.instrument);
  for (const n of melodyState.notes) {
    const startSec = t0 + n.startStep * secPerStep;
    const durSec = Math.max(0.08, n.durationSteps * secPerStep - 0.02);
    auditionHandles.push(
      s.schedule(
        {
          kind: "note",
          tick: 0,
          durationTicks: n.durationSteps * melodyState.stepTicks,
          pitch: n.pitch,
          velocity: n.velocity,
          trackId: "__mel_lead__",
          instrument: melMeta.id,
          drum: false,
          gainDb: -2,
          pan: 0,
        },
        startSec,
        durSec,
      ),
    );
  }
  const totalMs = Math.max(400, Math.round((totalSteps * secPerStep + 0.15) * 1000));
  melodyPlayTimer = setTimeout(() => {
    if (token !== auditionToken) return;
    if (melodyState.loop && melodyPlaying && view === "melody") {
      void playMelodyWithChords();
    } else {
      melodyPlaying = false;
      render();
    }
  }, totalMs);
}
async function play() {
  if (starting || document.querySelector("#record-dialog[open]")) return;
  starting = true;
  try {
    stopAudition();
    if (!transport) {
      const s = ensureSink();
      await s.resume();
      transport = new Transport({
        clock: () => s.ctx.currentTime,
        sink: s,
        tempoMap: new TempoMap(project.tempoMap),
        meterMap: meter(),
        provider: projectEventProvider(project),
        onStateChange: () => renderTransport(),
      });
      transport.setEndTick(Math.max(1, endTick()));
      transport.setMetronome(click);
      transport.seek(seekTick);
      updateLoop();
    } else await sink?.resume();
    if (transport.state === "playing") {
      transport.pause();
      status("Paused");
      return;
    }
    await prepareAudio(project, db);
    if (document.querySelector("#record-dialog[open]")) return;
    if (endTick() === 0 && !click)
      throw Error("Add a chord or MIDI clip first, or turn on the metronome.");
    if (loop) {
      const r = selectedRange();
      if (tick() < r.startTick || tick() >= r.endTick) seek(r.startTick);
    } else if (tick() >= endTick() && endTick() > 0) seek(0);
    transport.setEndTick(endTick() > 0 ? endTick() : PPQ * 16);
    transport.play();
    status("Playing");
  } finally {
    starting = false;
  }
}
function renderTransport() {
  const t = tick(),
    b = meter().barBeatAt(t);
  const pos =
    String(b.bar).padStart(3, "0") + " : " + String(b.beat).padStart(2, "0");
  if ($("position").textContent !== pos) $("position").textContent = pos;
  const playing = transport?.state === "playing",
    label = playing ? "Pause" : "Play";
  if ($("play").getAttribute("aria-label") !== label) {
    $("play").setAttribute("aria-label", label);
    $("play").innerHTML = icon(playing ? "pause" : "play") + '<span class="btn-label">' + label + "</span>";
    $("play").classList.toggle("is-playing", playing);
  }
  const ph = document.querySelectorAll<HTMLElement>(".playhead");
  ph.forEach((x) => {
    x.style.left = (t / PPQ) * zoom + "px";
    x.hidden = (t / PPQ) * zoom > Number(x.parentElement?.dataset.width ?? 0);
  });
}
function setHeader() {
  const ts = project.timeSignatures[0],
    sig = ts.numerator + "/" + ts.denominator;
  $("meter").innerHTML = [...new Set(["4/4", "3/4", "6/8", "5/4", "7/8", sig])]
    .map((s) => opt(s, s, s === sig))
    .join("");
  const p = $<HTMLInputElement>("project-name");
  if (document.activeElement !== p) p.value = project.name;
  const b = $<HTMLInputElement>("bpm");
  if (document.activeElement !== b) b.value = String(bpmAt(project, 0));
  $("key-display").textContent =
    project.key + " " + project.mode + (dirty ? " •" : "");
  document.querySelectorAll<HTMLButtonElement>("[data-view]").forEach((x) => {
    x.classList.toggle("active", x.dataset.view === view);
    if (x.dataset.view === view) x.setAttribute("aria-current", "page");
    else x.removeAttribute("aria-current");
  });
  document
    .querySelector('[data-act="loop"]')
    ?.setAttribute("aria-pressed", String(loop));
  document
    .querySelector('[data-act="click"]')
    ?.setAttribute("aria-pressed", String(click));
  document.querySelector<HTMLButtonElement>('[data-act="undo"]')!.disabled =
    !undo.length;
  document.querySelector<HTMLButtonElement>('[data-act="redo"]')!.disabled =
    !redo.length;
  renderTransport();
}

function renderTimeline() {
  const m = meter(),
    bars = Math.min(
      128,
      Math.max(
        8,
        m.barBeatAt(Math.max(0, endTick() - 1)).bar + 2,
        m.barBeatAt(tick()).bar + 2,
      ),
    );
  const width = (m.tickOfBar(bars + 1) / PPQ) * zoom;
  const marks = Array.from(
    { length: bars },
    (_, i) =>
      '<span class="bar-label" style="left:' +
      (m.tickOfBar(i + 1) / PPQ) * zoom +
      'px">' +
      (i + 1) +
      "</span>",
  ).join("");
  const lines = Array.from(
    { length: bars },
    (_, i) =>
      '<span class="barline" style="left:' +
      (m.tickOfBar(i + 1) / PPQ) * zoom +
      'px"></span>',
  ).join("");
  const lanes = project.tracks
    .map((t, i) => {
      const selected = t.id === trackId,
        attrs = dat("track", t.id);
      const color = t.color ?? PALETTE[i % PALETTE.length];
      const clips = t.clips
        .map((c) => {
          const label = c.kind === "chord" ? c.section || "Harmony" : t.name;
          const detail =
            c.kind === "midi"
              ? c.notes.length + " notes"
              : c.kind === "chord"
                ? c.chords.length + " chords"
                : "Audio";
          const preview =
            c.kind === "midi"
              ? '<span class="clip-preview" aria-hidden="true">' +
                c.notes
                  .slice(0, 500)
                  .map(
                    (n) =>
                      '<i style="left:' +
                      (100 * n.tick) / c.lengthTicks +
                      "%;width:" +
                      Math.max(0.5, (100 * n.durationTicks) / c.lengthTicks) +
                      "%;bottom:" +
                      ((n.pitch % 24) / 23) * 80 +
                      '%"></i>',
                  )
                  .join("") +
                "</span>"
              : c.kind === "chord"
                ? '<span class="clip-preview chord-mini" aria-hidden="true">' +
                  c.chords
                    .map(
                      (n) =>
                        '<i style="left:' +
                        (100 * n.tick) / c.lengthTicks +
                        "%;width:" +
                        (100 * n.durationTicks) / c.lengthTicks +
                        '%">' +
                        esc(n.symbol) +
                        "</i>",
                    )
                    .join("") +
                  "</span>"
                : waveform(c, project);
          return (
            '<button draggable="true" class="clip ' +
            (selected && c.id === clipId ? "selected" : "") +
            '" data-act="select-clip"' +
            attrs +
            dat("clip", c.id) +
            ' style="--clip-color:' +
            color +
            ";left:" +
            (c.startTick / PPQ) * zoom +
            "px;width:" +
            Math.max(12, (c.lengthTicks / PPQ) * zoom - 2) +
            'px" title="' +
            esc(
              label +
                (c.kind === "chord"
                  ? " · " + c.chords.map((x) => x.symbol).join(" ")
                  : ""),
            ) +
            '">' +
            esc(label) +
            "<small>" +
            esc(detail) +
            "</small>" +
            preview +
            "</button>"
          );
        })
        .join("");
      return (
        '<div class="track-head ' +
        (selected ? "selected" : "") +
        '" style="--track:' +
        color +
        '">' +
        button(
          "select-track",
          icon(t.instrument) +
            "<span>" +
            esc(t.name) +
            "<small>" +
            esc(t.kind === "audio" ? "Audio" : getInstrumentMeta(t.instrument).label) +
            "</small></span>",
          attrs + ' title="Edit ' + esc(t.name) + '"',
        ) +
        button(
          "mute",
          "M",
          attrs +
            ' aria-label="Mute ' +
            esc(t.name) +
            '" aria-pressed="' +
            t.mute +
            '"',
        ) +
        button(
          "solo",
          "S",
          attrs +
            ' aria-label="Solo ' +
            esc(t.name) +
            '" aria-pressed="' +
            t.solo +
            '"',
        ) +
        '</div><div class="lane"' +
        attrs +
        ' data-width="' +
        width +
        '" style="width:' +
        width +
        "px;--beat:" +
        zoom +
        'px">' +
        lines +
        clips +
        '<div class="playhead"></div></div>'
      );
    })
    .join("");
  const range = selectedRange();
  const band = loop
    ? '<span class="loop-band" style="left:' +
      (range.startTick / PPQ) * zoom +
      "px;width:" +
      ((range.endTick - range.startTick) / PPQ) * zoom +
      'px"></span>'
    : "";
  const tools =
    '<div class="arrange-tools">' +
    button(
      "add-clip",
      "+ Clip",
      track()?.kind === "audio" || !track() ? "disabled" : "",
    ) +
    button("ranges", "Loop range", 'aria-pressed="' + loopTools + '"') +
    button("rehearse", icon("guitar") + " Rehearse", 'title="Loop a chord section with your lyrics and a slower guitar guide"') +
    '<label>Snap <select id="timeline-step">' +
    [
      [1, "Off"],
      [60, "1/32"],
      [120, "1/16"],
      [160, "1/8T"],
      [240, "1/8"],
      [480, "1/4"],
      [960, "1/2"],
    ]
      .map(([n, label]) => opt(n, label, n === timelineStep))
      .join("") +
    "</select></label>" +
    button("zoom", "−", dat("amount", -8) + ' aria-label="Zoom out"') +
    button("zoom", "+", dat("amount", 8) + ' aria-label="Zoom in"') +
    "</div>" +
    (loopTools
      ? '<div class="arrange-tools"><label>Loop from <input type="number" min="0" step="0.25" id="loop-in" value="' +
        range.startTick / PPQ +
        '"></label>' +
        '<label>to <input type="number" min="0" step="0.25" id="loop-out" value="' +
        range.endTick / PPQ +
        '"></label><span class="meter-note">quarter beats</span>' +
        button("set-loop", "Set loop") +
        button(
          "auto-loop",
          "Follow selection",
          'aria-pressed="' + !customLoop + '"',
        ) +
        "</div>"
      : "");
  return (
    tools +
    '<div class="timeline-scroll" id="timeline-scroll"><div class="timeline"><div class="track-head ruler-head">Tracks</div><div class="ruler" data-width="' +
    width +
    '" style="width:' +
    width +
    'px">' +
    band +
    marks +
    '<div class="playhead"></div></div>' +
    lanes +
    "</div></div>" +
    (bars === 128
      ? '<p class="meter-note">Timeline preview is limited to the first 128 bars. Use the clip position field for later material.</p>'
      : "")
  );
}
function renderChords() {
  let options: string[] = [];
  try {
    options = diatonicSymbols(project, sevenths);
  } catch (e) {
    /* unusual imported key */
  }
  let info = "";
  try {
    info = progressionPreview(draft);
  } catch {
    info = "Enter valid chord symbols to see their notes.";
  }
  const chord = clip(),
    editing = chord?.kind === "chord";
  let sequence: string[] = [];
  try {
    sequence = parseProgression(draft);
  } catch {}
  chordIndex = clamp(chordIndex, 0, Math.max(0, sequence.length - 1));
  const selected = sequence.length
    ? parseChordToken(sequence[chordIndex])
    : null;
  return (
    '<section class="panel harmony"><div class="heading"><h2>Harmony</h2>' +
    button("side", "×", 'aria-label="Collapse harmony"') +
    '</div><div class="fields"><div class="inline"><label>Key<select id="key">' +
    [...new Set([...keys, project.key])]
      .map((k) => opt(k, k, k === project.key))
      .join("") +
    '</select></label><label>Mode<select id="mode">' +
    ["major", "minor"].map((v) => opt(v, v, v === project.mode)).join("") +
    '</select></label><label class="check"><input type="checkbox" id="sevenths" ' +
    (sevenths ? "checked" : "") +
    '> 7ths</label></div><div class="chord-options">' +
    options
      .map((s) =>
        button(
          "append-chord",
          esc(s),
          dat("symbol", s) + ' title="Add ' + esc(s) + '"',
        ),
      )
      .join("") +
    "</div>" +
    '<label>Progression<textarea id="chord-draft" class="chord-entry" rows="2" placeholder="Am7:2 D9:2 Gmaj7:4">' +
    esc(draft) +
    "</textarea></label>" +
    '<div id="chord-preview" class="note-preview">' +
    esc(info) +
    "</div>" +
    '<div id="sequence-editor"><div class="sequence">' +
    sequence
      .map((s, i) =>
        button(
          "pick-chord",
          esc(s),
          dat("index", i) + ' aria-pressed="' + (chordIndex === i) + '"',
        ),
      )
      .join("") +
    "</div>" +
    (selected
      ? '<div class="inline"><label>' +
        esc(selected.symbol) +
        ' beats<input type="number" min="0.125" step="0.125" max="32" id="duration" value="' +
        (selected.beats ?? beats) +
        '"></label>' +
        button(
          "earlier",
          "‹",
          'aria-label="Earlier" title="Move earlier"' +
            (!chordIndex ? " disabled" : ""),
        ) +
        button(
          "later",
          "›",
          'aria-label="Later" title="Move later"' +
            (chordIndex === sequence.length - 1 ? " disabled" : ""),
        ) +
        button("copy-chord", "Copy") +
        button("remove-chord", "×", 'aria-label="Remove chord"') +
        "</div>"
      : "") +
    "</div>" +
    '<div class="inline"><label>Default beats<select id="chord-beats">' +
    [...new Set([1, 2, 3, 4, 6, 8, beats])]
      .sort((a, b) => a - b)
      .map((n) => opt(n, n, n === beats))
      .join("") +
    "</select></label><label>Transpose<span>" +
    button("transpose", "−1", dat("amount", -1)) +
    button("transpose", "+1", dat("amount", 1)) +
    "</span></label></div>" +
    button(
      "apply-chords",
      editing ? "Update chord clip" : "Add chord clip",
      'class="primary"',
    ) +
    button("append-clip", "Add as new section") +
    '<details><summary>Starting points</summary><div class="chord-options">' +
    [
      ["Soul", "Dm7 G7 Cmaj7"],
      ["Minor", "Am F Dm E7"],
      ["Open", "D A/C# Bm7 Gadd9"],
      ["Two chords", "Em7 A7"],
      ["Borrowed", "C F Fm C"],
      ["Blank", ""],
    ]
      .map(([label, s]) => button("preset", label, dat("symbol", s)))
      .join("") +
    "</div><p>Use chord:beats for uneven changes. Transpose shifts the selected clip or an uncommitted draft. Key and mode change the palette.</p></details></div></section>"
  );
}
function renderEditor() {
  const t = track(),
    c = clip();
  if (!t)
    return '<section class="panel"><h2>Clip editor</h2><p>Add a track to start arranging.</p></section>';
  let controls =
    '<div class="inline"><label>Track name <input id="track-name" maxlength="200" value="' +
    esc(t.name) +
    '"></label>';
  if (t.kind !== "audio" && t.kind !== "drum")
    controls +=
      '<label>Sound <select id="instrument">' +
      renderInstrumentOptionsHtml(t.instrument, false) +
      "</select></label>" + button("instrument-preview", icon("play") + " Hear sound",
        'title="Preview this instrument through its current effects"');
  controls +=
    button(
      "duplicate-track",
      "Copy track",
      'title="Create a muted copy for comparison"',
    ) +
    button("delete-track", "Delete track", 'class="danger"') +
    "</div>";
  if (!c)
    return (
      '<section class="panel"><div class="heading"><h2>Track inspector</h2>' +
      (t.kind === "audio" ? "" : button("add-clip", "+ New clip")) +
      "</div>" +
      controls +
      "<p>Select an existing clip or create one at the playhead.</p></section>"
    );
  controls +=
    '<div class="inline"><label>Start (quarter beats) <input id="clip-start" type="number" step="0.25" min="0" value="' +
    c.startTick / PPQ +
    '"></label><label>Length (quarter beats) <input id="clip-length" type="number" min="0.25" step="0.25" value="' +
    c.lengthTicks / PPQ +
    '"></label>' +
    button("duplicate", "Duplicate") +
    button("delete-clip", "Delete clip", 'class="danger"') +
    "</div>";
  const matching = project.tracks.filter((x) => x.kind === t.kind);
  controls +=
    '<div class="inline">' +
    button("split", "Split at playhead") +
    button(
      "trim-start",
      "Trim start",
      'title="Remove everything before the playhead in this clip"',
    ) +
    button(
      "trim-end",
      "Trim end",
      'title="Remove everything after the playhead in this clip"',
    ) +
    (matching.length > 1
      ? '<label>Move to <select id="clip-track">' +
        matching.map((x) => opt(x.id, x.name, x.id === t.id)).join("") +
        "</select></label>"
      : "") +
    "</div>";
  let body = "";
  if (c.kind === "chord")
    body =
      '<label>Section name<input id="section" maxlength="80" placeholder="Verse, chorus, bridge…" value="' +
      esc(c.section ?? "") +
      '"></label><div class="note-preview">' +
      esc(
        c.chords
          .map((ch) => ch.symbol + " (" + ch.durationTicks / PPQ + " beats)")
          .join(" · "),
      ) +
      "</div>";
  if (c.kind === "audio") {
    const takes = project.tracks.filter(
      (t) => t.kind === "audio" && t.clips.length,
    );
    body =
      '<h3>Compare takes</h3><p>Listen with the backing. Choosing a take clears solo and mutes the other audio tracks. Undo restores the previous mix.</p><div class="inline">' +
      takes
        .map((t) =>
          button(
            "listen-take",
            esc(t.name),
            dat("track", t.id) +
              ' aria-pressed="' +
              (!project.tracks.some((x) => x.solo) &&
                !t.mute &&
                takes.every((x) => x.id === t.id || x.mute)) +
              '"',
          ),
        )
        .join("") +
      "</div>" +
      button("source-audio", "Download selected clip’s original audio") +
      "<p>WAV includes audible takes. Project JSON contains local references.</p>";
  }
  if (c.kind === "midi") {
    page = clamp(page, 0, Math.ceil(c.lengthTicks / (gridStep * 16)) - 1);
    body = renderRoll({
      step: gridStep,
      snapStep: timelineStep === 1 ? 1 : gridStep,
      page,
      octave,
      velocity,
      length: noteSteps,
      clip: c,
      track: t,
      key: project.key,
      mode: project.mode,
    });
  }
  return (
    '<section class="panel"><div class="heading"><h2>' +
    (c.kind === "midi"
      ? t.kind === "drum"
        ? "Drum sequencer"
        : "Piano roll"
      : "Clip inspector") +
    '</h2><span class="tag">' +
    esc(t.name) +
    "</span></div>" +
    controls +
    body +
    "</section>"
  );
}
function renderMixer() {
  const selected = track();
  return renderMixerConsole(project, trackId) + (selected
    ? '<section class="panel"><h3>' + esc(selected.name) + '</h3>' + mixControls(selected) + '</section>'
    : '');
}
function renderBeats() {
  const hasDrumTrack = project.tracks.some((tr) => tr.kind === "drum");
  return renderStepSequencer(seqGrid, {
    bars: seqBars,
    swing: seqSwing,
    preset: seqPreset,
    hasDrumTrack,
  });
}
function renderArp() {
  const sel = clip();
  const chordTrack =
    sel?.kind === "chord"
      ? track()
      : project.tracks.find((tr) => tr.kind === "chord" && tr.clips.length > 0);
  return renderArpPanel(arpConfig, chordTrack?.name);
}
function renderStudio() {
  const selected = clip();
  const tabs = ["Editor", "Sounds", "Beats", "Arp", "Mixer", "FX Rack", "Takes", "Guitar", "Backing"];
  if (dock === "Harmony") dock = "Editor";
  const backingTools =
    '<section class="panel"><h2>Build a backing part</h2><p>Select a chord clip. Add a part, then edit its individual MIDI notes. Try keeping the same guide note while changing the chords.</p><div class="inline"><label>Guide note<select id="guide">' +
    Array.from({ length: 37 }, (_, i) =>
      opt(i + 48, pitchName(i + 48), i + 48 === guide),
    ).join("") +
    "</select></label>" +
    parts
      .map((name, i) =>
        button(
          "backing",
          "+ " + name,
          dat("style", i) + (selected?.kind === "chord" ? "" : " disabled"),
        ),
      )
      .join("") +
    "</div></section>";
  return (
    '<div class="workspace ' +
    (sidebar ? "" : "wide") +
    '"><div class="stack"><section class="panel arrangement"><div class="heading"><h1>Arrangement</h1><div class="actions">' +
    toneLaunch() +
    button("song-builder", "Song Builder", 'class="builder-launch" aria-haspopup="dialog"') +
    button("live-rig", "+ Guitar / Mic", 'class="daw-rig-launch" title="Plug in Guitar or Mic &amp; Record (R)"') +
    button("add-track", "+ Guitar", dat("kind", "midi") + dat("instrument", "guitar") + dat("label", "Acoustic Guitar")) +
    button("add-track", "+ Piano", dat("kind", "midi") + dat("instrument", "piano") + dat("label", "Piano")) +
    button("add-track", "+ Synth", dat("kind", "midi") + dat("instrument", "synth") + dat("label", "Analog Synth")) +
    button("add-track", "+ Bass", dat("kind", "midi") + dat("instrument", "bass") + dat("label", "Bass")) +
    button("add-track", "+ Drums", dat("kind", "drum") + dat("instrument", "drums") + dat("label", "Drums")) +
    button("add-track", "+ Chords", dat("kind", "chord")) +
    button("import-sound", "+ Import WAV") +
    (sidebar ? "" : button("side", "Harmony")) +
    "</div></div>" +
    renderTimeline() +
    "</section>" +
    '<section class="panel dock"><div class="tabs">' +
    tabs
      .map((x) =>
        button(
          "dock",
          x,
          dat("name", x) + ' aria-pressed="' + (dock === x) + '"',
        ),
      )
      .join("") +
    button(
      "dock",
      dock ? "Collapse" : "Expand",
      dat("name", dock ? "" : "Editor"),
    ) +
    "</div>" +
    (dock === "Editor"
      ? renderEditor()
      : dock === "Sounds"
        ? renderSoundBrowser(INSTRUMENT_CATALOG, soundBrowserState, track()?.instrument, track()?.name)
        : dock === "Beats"
        ? renderBeats()
        : dock === "Arp"
          ? renderArp()
          : dock === "Mixer"
            ? renderMixer()
            : dock === "FX Rack"
              ? toneBar() + (track() ? renderProFxRack(track()!.id, track()!.name, { ...track()!.fx }, track()!.kind !== "audio" && track()!.kind !== "drum") : '<section class="panel"><p>Select a track to open its Pro Amp &amp; FX Rack.</p></section>')
              : dock === "Takes"
                ? renderTakeCompPanel(track(), starredTakes, clipId, project)
            : dock === "Guitar"
              ? toneBar() + (syncGuitarFromClip(selected?.kind === "chord" ? selected : undefined), guitarPanel(draft, project.key, project.mode, { clip: selected?.kind === "chord" ? selected : undefined, trackInstrument: track()?.instrument }))
              : dock === "Backing"
                ? backingTools
                : "") +
    "</section></div>" +
    (sidebar
      ? '<div id="resizer" role="separator" aria-orientation="vertical" aria-valuemin="290" aria-valuemax="520" aria-valuenow="' +
        (parseInt(document.documentElement.style.getPropertyValue("--side")) ||
          336) +
        '" aria-label="Harmony panel width" tabindex="0"></div><aside>' +
        renderChords() +
        "</aside>"
      : "") +
    "</div>"
  );
}
function renderLessons() {
  if (!selectedLesson && showTheory)
    return (
      '<div class="heading"><div><h1>Lesson library</h1><p>Complete Music Theory Runthrough · Hooktheory I &amp; II + Advanced Harmony.</p></div></div>' +
      lessonSwitcher("theory") +
      renderTheoryRunthrough(theoryState)
    );
  if (!selectedLesson && showSessions)
    return '<div class="heading"><div><h1>Lesson library</h1><p>Watch songwriters build a song and musicians record it in the studio.</p></div></div>' +
      lessonSwitcher("sessions") + '<div id="session-library"></div>';
  const n = lessons.filter(
    (l) => lp(l.id).done.length === l.steps.length,
  ).length;
  if (!selectedLesson)
    return (
      '<div class="heading"><div><h1>Lesson library</h1><p>25-minute guided sessions · Choose any topic or use your own song.</p></div><span class="tag">' +
      n +
      " / " +
      lessons.length +
      ' completed</span></div><div class="progress"><div style="width:' +
      (100 * n) / lessons.length +
      '%"></div></div>' + lessonSwitcher(false) + '<div class="lesson-filter"><input type="search" id="lesson-search" placeholder="Search lessons" aria-label="Search lessons" value="' +
      esc(query) +
      '"><select id="lesson-category" aria-label="Learning path">' +
      ["All", ...new Set(lessons.map((l) => l.category))]
        .map((c) => opt(c, c, c === category))
        .join("") +
      '</select></div><div class="catalog" id="catalog">' +
      catalog() +
      "</div>" +
      renderSongcraftReferenceSection()
    );
  const l = lessons.find((x) => x.id === selectedLesson);
  if (!l) {
    selectedLesson = "";
    return renderLessons();
  }
  const p = lp(l.id);
  const enrich = getLessonEnrichment(l.id);
  return (
    '<div class="heading">' +
    button("lesson-back", showSessions ? "‹ Session videos" : "‹ All lessons") +
    '<span class="tag">' +
    esc(l.category + " · " + l.level + " · 25 min") +
    "</span></div><h1>" +
    esc(l.title) +
    "</h1><p>" +
    esc(l.goal) +
    '</p><p class="explanation">' +
    esc(l.explanation) +
    "</p>" +
    (enrich ? renderSongwriterQuote(enrich, l.id) + renderLessonCraftInsights(enrich) : "") +
    '<div class="lesson-layout"><section class="panel"><div class="heading"><h2>Practice session</h2><span id="lesson-timer" class="readout">25:00</span>' +
    button(
      "timer",
      timerLesson === l.id && timerEnd > Date.now()
        ? "Reset timer"
        : "Start 25 min",
      dat("lesson", l.id),
    ) +
    '</div><div class="progress"><div style="width:' +
    (100 * p.done.length) / l.steps.length +
    '%"></div></div>' +
    l.steps
      .map(
        (s, i) =>
          '<label class="lesson-step"><input type="checkbox" data-lesson-step="' +
          i +
          '" ' +
          (p.done.includes(i) ? "checked" : "") +
          "><div><small>Step " +
          (i + 1) +
          " · " +
          s.minutes +
          " min</small><p>" +
          esc(s.text) +
          "</p></div></label>",
      )
      .join("") +
    '<h3 style="margin-top:15px">Your deliverable</h3><p class="hint">' +
    esc(l.deliverable) +
    "</p><details><summary>Extra challenge</summary><p>" +
    esc(l.challenge) +
    '</p></details><br><label>Reflection / lyrics / what you heard<textarea id="lesson-notes" placeholder="Write what changed and why…">' +
    esc(p.notes) +
    "</textarea></label>" +
    button("assignment", "Save to Songbook") +
    " " +
    button(
      "lesson-complete",
      p.done.length === l.steps.length
        ? "Completed ✓"
        : "Mark all steps complete",
      'class="primary"',
    ) +
    '</section><aside class="stack"><section class="panel"><h2>Lesson notes</h2><p>10 pages of explanations, examples and listening tests.</p><a href="./notes.html?lesson=' +
    encodeURIComponent(l.id) +
    '" target="_blank" rel="noopener">Read or print notes</a></section><section class="panel"><h2>Practice accompaniment</h2><p>Use your own progression, or add the suggested example as a new clip at the end of the current project.</p>' +
    (l.progression
      ? '<div class="note-preview">' +
        esc(l.progression) +
        "</div>" +
        button(
          "lesson-example",
          "Add example to arrangement",
          dat("lesson", l.id),
        )
      : "") +
    " " +
    button("studio", "Open my arrangement") +
        "</section>" +
    renderVideoLibrary(l.video, enrich?.extraVideos ?? []) +
    (enrich ? renderRecommendedArticles(enrich.articles) : "") +
    "</aside></div>" +
    (getLessonQuiz(l.id).length > 0
      ? renderLessonQuizPanel(l.id, l.title, getLessonQuiz(l.id), getQuizSession(l.id), loadQuizProgress(l.id))
      : "")
  );
}
function catalog() {
  return (
    lessons
      .filter(
        (l) =>
          (category === "All" || l.category === category) &&
          [l.title, l.category, l.goal, l.level]
            .join(" ")
            .toLowerCase()
            .includes(query.trim().toLowerCase()),
      )
      .map(
        (l) =>
          '<article class="lesson-card"><div class="meta">' +
          esc(l.category + " / " + l.level) +
          "</div><h3>" +
          esc(l.title) +
          "</h3><p>" +
          esc(l.goal) +
          "</p><small>25 min · " +
          lp(l.id).done.length +
          "/" +
          l.steps.length +
          " steps</small>" +
          button(
            "lesson-open",
            lp(l.id).done.length === l.steps.length ? "Review lesson" : lp(l.id).done.length ? "Resume lesson" : "Start lesson",
            dat("lesson", l.id) + ' class="primary"',
          ) +
          "</article>",
      )
      .join("") || "<p>No lessons match your search.</p>"
  );
}
function renderJournal() {
  return songbook(project, journals[project.id] ?? "");
}
function render() {
  if (view === "melody") {
    const { totalSteps } = extractChordBlocksFromProject(project, trackId, clipId, melodyState.stepTicks);
    const end = melodyState.notes.reduce((n,note)=>Math.max(n,note.startStep + note.durationSteps),totalSteps);
    if (end !== melodyState.totalSteps) melodyState = { ...melodyState, totalSteps:end };
    if (melodyState.notes !== lastMelody.notes || melodyState.instrument !== lastMelody.instrument) dirty = true;
    lastMelody = melodyState;
  }
  stopPitchCoach();
  $("main").className = view;
  const scroll = $("timeline-scroll")?.scrollLeft ?? 0,
    top = $("timeline-scroll")?.scrollTop ?? 0;
  const sounds = document.querySelector(".sb-grid-scroll")?.scrollTop ?? 0;
  const pills = document.querySelector(".sb-pills")?.scrollLeft ?? 0;
  const grid = document.querySelector(".mel-grid-scroll");
  const gridLeft = grid?.scrollLeft ?? 0, gridTop = grid?.scrollTop ?? 0;
  const mixerLeft = document.querySelector(".mixer-console")?.scrollLeft ?? 0;
  const navLeft = document.querySelector(".dock .tabs")?.scrollLeft ?? 0;
  const prev = document.activeElement as HTMLElement;
  const nodes = Array.from(
    $("main").querySelectorAll<HTMLElement>("input,button,select,summary"),
  );
  const index = nodes.indexOf(prev);
  $("main").innerHTML =
    view === "studio"
      ? renderStudio()
      : view === "melody"
        ? renderMelodyBuilderView(project, melodyState, { isPlaying: melodyPlaying, preferredTrackId: trackId, preferredClipId: clipId })
        : view === "lessons"
        ? renderLessons()
        : view === "ear"
          ? renderEarLabPanel(earLab, renderFunctionalEarPanel(fetState))
          : renderJournal();
  const library = $("session-library");
  if (library) {
    sessionLibrary.mount(library);
    status("Videos open in a new YouTube tab.");
  } else if ($("status").textContent === "Videos open in a new YouTube tab.") {
    status(view === "lessons" ? "Lesson progress saves in this browser." : "Ready");
  }
  const theoryVisible = view === "lessons" && showTheory && !selectedLesson;
  const fragment = library ? "#sessions" : theoryVisible ? "#theory" : "";
  if (location.hash !== fragment && !(theoryVisible && location.hash.startsWith("#tr-")) &&
      (fragment || ["#theory", "#sessions"].includes(location.hash) || location.hash.startsWith("#tr-")))
    historyUrl(fragment);
  if (theoryVisible) syncTheoryButtons();
  if (view === "ear") {
    mountPitchCoach(document.querySelector<HTMLElement>(".ear-lab")!, () => {
      if (transport?.state === "playing") transport.pause();
      stopAudition();
      const context = ensureSink().ctx;
      if (!(context instanceof AudioContext)) throw Error("Live audio is unavailable.");
      return context;
    });
  }
  if ($("timeline-scroll")) {
    $("timeline-scroll").scrollLeft = scroll;
    $("timeline-scroll").scrollTop = top;
  }
  document.querySelector(".sb-pills")?.scrollTo(pills, 0);
  document.querySelector(".sb-grid-scroll")?.scrollTo(0, sounds);
  if (grid) document.querySelector(".mel-grid-scroll")?.scrollTo(gridLeft, gridTop);
  const nav = document.querySelector(".dock .tabs");
  if (nav) nav.scrollLeft = navLeft;
  const mixer = document.querySelector(".mixer-console");
  if (mixer) mixer.scrollLeft = mixerLeft;
  if (index >= 0) {
    const next = $("main").querySelectorAll<HTMLElement>(
      "input,button,select,summary",
    )[index];
    if (
      next &&
      next.outerHTML.split(">")[0].slice(0, 20) ===
        prev.outerHTML.split(">")[0].slice(0, 20) &&
      JSON.stringify(next.dataset) === JSON.stringify(prev.dataset)
    )
      next.focus({ preventScroll: true });
  }
  setHeader();
  renderTimer();
}
function renderTimer() {
  const x = $("lesson-timer");
  if (!x) return;
  const seconds =
    timerLesson === selectedLesson && timerEnd
      ? Math.max(0, Math.ceil((timerEnd - Date.now()) / 1000))
      : 1500;
  const timer = document.querySelector<HTMLButtonElement>('[data-act="timer"]');
  if (timer && seconds === 0 && timer.textContent !== "Start 25 min")
    timer.textContent = "Start 25 min";
  const remaining =
    String(Math.floor(seconds / 60)).padStart(2, "0") +
    ":" +
    String(seconds % 60).padStart(2, "0");
  if (x.textContent !== remaining) x.textContent = remaining;
}
function addChords(symbols: string[], append: boolean, section?: string) {
  const c = clip(),
    t = track();
  let target =
    t?.kind === "chord" ? t : project.tracks.find((x) => x.kind === "chord");
  if (!append && c?.kind === "chord" && t) {
    editClip(
      () => {
        const rebuilt = chordClip(symbols, beats, c.startTick, c.id);
        rebuilt.section = c.section;
        preserveGuitar(c, rebuilt);
        return rebuilt;
      },
      "Updated chord progression",
    );
    return;
  }
  const start = append ? nextBar(endTick()) : barStart(tick());
  const newC = chordClip(symbols, beats, start);
  if (section) newC.section = section;
  if (!target) {
    target = makeTrack("chord", project.tracks.length);
    const nt = target;
    change((p) => {
      p.tracks.push({ ...nt, clips: [newC] });
    }, "Added chord track and clip");
  } else
    editTrack(
      target.id,
      (tr) => {
        if (
          tr.clips.some(
            (c) =>
              newC.startTick < c.startTick + c.lengthTicks &&
              newC.startTick + newC.lengthTicks > c.startTick,
          )
        )
          newC.startTick = nextBar(
            Math.max(...tr.clips.map((c) => c.startTick + c.lengthTicks)),
          );
        tr.clips.push(newC);
      },
      "Added chord clip",
    );
  setSelection(target.id, newC.id);
  seek(newC.startTick);
  render();
  revealClip();
}
function revealClip() {
  const scroller = $("timeline-scroll"),
    el = document.querySelector<HTMLElement>(".clip.selected");
  if (!scroller || !el) return;
  scroller.scrollLeft = Math.max(0, el.offsetLeft - 24);
  if (
    el.getBoundingClientRect().bottom > scroller.getBoundingClientRect().bottom
  )
    scroller.scrollTop +=
      el.getBoundingClientRect().bottom -
      scroller.getBoundingClientRect().bottom +
      6;
}
function addClip() {
  const t = track();
  if (!t) throw Error("Select a track first.");
  if (t.kind === "audio")
    throw Error("Use Record or File › Add audio to create a take.");
  let start = barStart(tick());
  const id = makeId();
  const initialLength =
    t.kind === "chord"
      ? chordClip(parseProgression(draft), beats, 0).lengthTicks
      : meter().tickOfBar(meter().barBeatAt(start).bar + 1) - start;
  if (
    t.clips.some(
      (c) =>
        start < c.startTick + c.lengthTicks &&
        start + initialLength > c.startTick,
    )
  )
    start = nextBar(
      Math.max(...t.clips.map((c) => c.startTick + c.lengthTicks)),
    );
  if (t.kind === "chord") {
    const c = chordClip(parseProgression(draft), beats, start, id);
    editTrack(t.id, (tr) => tr.clips.push(c), "Added chord clip");
  } else {
    const c: MidiClip = {
      kind: "midi",
      id,
      startTick: start,
      lengthTicks: meter().tickOfBar(meter().barBeatAt(start).bar + 1) - start,
      notes: [],
    };
    editTrack(t.id, (tr) => tr.clips.push(c), "Added MIDI clip");
  }
  setSelection(t.id, id);
  seek(start);
  dock = "Editor";
  render();
  revealClip();
}
function download(
  name: string,
  text: string | Blob,
  type = "application/json",
) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function fileName(s: string) {
  return s.replace(/[^\w-]+/g, "-").slice(0, 80) || "song";
}
async function save() {
  if (!db)
    throw Error("IndexedDB is unavailable. Use Export JSON to save a backup.");
  const p = project;
  const melody = melodyState;
  await db.save(withMelodyDraft(p, melody));
  if (project.id !== p.id) return;
  stored = true;
  localSet("pr-last-project", p.id);
  if (p === project && melody === melodyState) dirty = false;
  setHeader();
  status("Saved locally: " + p.name);
}
// A notebook is keyed to a project. Give new notebooks a durable parent once.
document.addEventListener("songbook-saved", (e) => {
  if ((e as CustomEvent).detail !== project.id || stored) return;
  stored = true;
  const id = project.id;
  void save().catch((err) => {
    if (project.id === id) {
      stored = false;
      fail(err);
    }
  });
});
async function open() {
  if (!db) throw Error("IndexedDB is unavailable.");
  const list = await db.list();
  $("project-list").innerHTML = list.length
    ? list
        .map((p) =>
          button(
            "open-project",
            esc(p.name) +
              '<small style="display:block">' +
              esc(new Date(p.updatedAt).toLocaleString()) +
              "</small>",
            dat("id", p.id) + ' class="project-row"',
          ),
        )
        .join("")
    : "<p>No saved projects yet.</p>";
  $<HTMLDialogElement>("project-dialog").showModal();
}
$<HTMLInputElement>("restore-file").onchange = async event => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (!file || !mayReplace()) return;
  const before = project;
  try {
    if (!db) throw Error("Restoring a backup requires browser storage.");
    status("Checking backup and restoring a new copy…");
    const result = await restoreBackup(file, db);
    const p = result.project;
    let incomplete = false;
    try {
      if (result.songbook != null)
        localStorage.setItem("pr-songbook-v2:" + p.id, JSON.stringify(result.songbook));
      if (result.stars.length)
        localStorage.setItem("pr-stars-" + p.id, JSON.stringify(result.stars));
    } catch {
      incomplete = true;
    }
    // Never interrupt a subsequent edit or switch while a large file is loading.
    if (project === before && !document.querySelector("dialog[open]")) {
      view = "studio";
      load(p);
      localSet("pr-last-project", p.id);
    } else {
      status("Restored a separate copy. Choose Open to find it.");
    }
    if (incomplete) status("Project and audio restored. Browser storage was too full for all songbook or star data. Keep your backup.", true);
  } catch (error) {
    fail(error);
  }
};

function mayReplace() {
  return (
    !dirty ||
    confirm(
      "Discard unsaved project changes? Export or save first if you want to keep them.",
    )
  );
}
bindRoll(
  () => {
    const c = clip(),
      t = track();
    if (c?.kind === "midi" && t)
      return {
        step: gridStep,
        snapStep: timelineStep === 1 ? 1 : gridStep,
        page,
        octave,
        velocity,
        length: noteSteps,
        clip: c,
        track: t,
        key: project.key,
        mode: project.mode,
      };
  },
  (c, message) => editClip(() => c, message),
  fail,
);

function moveRegion(
  source: string,
  target: string,
  id: string,
  startTick: number,
) {
  change((p) => moveClip(p, source, target, id, startTick), "Moved clip");
  setSelection(target, id);
  render();
}
function toneLaunch(){return button("rig-open","Amps &amp; Pedals",'class="tone-launch" aria-haspopup="dialog"');
}
function toneBar(){
  return '<div class="tone-bar">'+toneLaunch()+'<span>Choose an amp, build a pedalboard or load a saved rig.</span></div>';
}
function selectedTone(b:HTMLElement):Tone|undefined{
  const rec=TONE_RECIPES.find(r=>r.id===b.dataset.recipe);
  if(rec)return {name:rec.title,instrument:rec.instrument,fx:rec.fx};
  const rig=lastSmartSearchResponse?.aiSuggestion;
  if((b.dataset.customRig || b.dataset.act?.endsWith("-custom"))&&rig)
    return {name:rig.title,instrument:rig.instrument,fx:rig.fx};
}
function toneTrack(tone:Tone,index:number):Track {
  const name=tone.name.trim().slice(0,80)||"Studio rig",fx={...tone.fx};
  if(tone.instrument==="audio")return {id:makeId(),name,kind:"audio",instrument:"audio",gainDb:0,pan:0,
    mute:false,solo:false,clips:[],fx};
  const meta=getInstrumentMeta(tone.instrument);
  return {...makeTrack(meta.isDrum?"drum":"midi",index,undefined,{name,instrument:meta.id}),fx};
}
function placeTone(tone:Tone, create:boolean){
  const cur=track(),vocal=tone.instrument==="audio";
  const meta=getInstrumentMeta(tone.instrument);
  const name=tone.name.trim().slice(0,80)||(vocal?"Voice":meta.label);
  const fx={...tone.fx};
  if(!create && cur && cur.kind!=="drum" && !meta.isDrum && (cur.kind==="audio" || !vocal)){
    editTrack(cur.id,t=>{
      if(t.kind!=="audio")t.instrument=meta.id;
      t.fx=fx;
    },"Applied "+name);
  }else{
    const nt=toneTrack(tone,project.tracks.length);
    change(p=>p.tracks.push(nt),"Added "+name);
    setSelection(nt.id);
  }
  dock="FX Rack";smartSearchOpen=false;
  renderSmartSearchHost();switchView("studio");
  status("Loaded "+name+" · "+track()?.name+" · Unsaved");
}
async function action(a: string, b: HTMLElement) {
  const tid = b.dataset.track ?? trackId;
  if (a.startsWith("tr-sb-") || a === "tr-scale") stopAudition();
  if (a.startsWith("ear-") || a.startsWith("fet-") || a.startsWith("gtr-")) stopAudition();
  switch (a) {
    case "play":
      await play();
      break;
    case "help":
      $<HTMLDialogElement>("help").showModal();
      break;
    case "import-sound":
      $("audio-import").click();
      break;
    case "midi":
      download(fileName(project.name) + ".mid", midi(project), "audio/midi");
      status("Exported audible instrument tracks");
      break;
    case "dock":
      stopAudition();
      dock = b.dataset.name ?? "Editor";
      render();
      break;
    case "ranges":
      loopTools = !loopTools;
      render();
      break;
    case "side":
      sidebar = !sidebar;
      render();
      break;
    case "backing": {
      const c = clip();
      if (c?.kind !== "chord") throw Error("Select a chord clip");
      const tr = backing(c, Number(b.dataset.style), guide);
      change((p) => p.tracks.push(tr), "Added " + tr.name);
      break;
    }
    case "pick-chord":
      chordIndex = Number(b.dataset.index);
      render();
      break;
    case "earlier":
    case "later":
    case "copy-chord":
    case "remove-chord": {
      const tokens = parseProgression(draft);
      const token = tokens[chordIndex];
      if (a === "copy-chord") tokens.splice(++chordIndex, 0, token);
      else if (a === "remove-chord") tokens.splice(chordIndex, 1);
      else {
        tokens.splice(chordIndex, 1);
        chordIndex += a === "earlier" ? -1 : 1;
        tokens.splice(chordIndex, 0, token);
      }
      draft = tokens.join(" ");
      render();
      break;
    }
    case "stop":
      stopAudition();
      transport?.stop();
      seekTick = 0;
      renderTransport();
      status("Stopped");
      break;
    case "set-loop": {
      customLoop = loopRange(
        $<HTMLInputElement>("loop-in").valueAsNumber,
        $<HTMLInputElement>("loop-out").valueAsNumber,
      );
      loop = true;
      updateLoop();
      render();
      status("Looping custom range");
      break;
    }
    case "auto-loop":
      customLoop = undefined;
      loop = true;
      updateLoop();
      render();
      status("Loop follows selection");
      break;
    case "loop":
      loop = !loop;
      updateLoop();
      render();
      status(loop ? "Loop enabled" : "Loop disabled");
      break;
    case "click":
      click = !click;
      transport?.setMetronome(click);
      setHeader();
      break;
    case "new":
      if (mayReplace()) {
        view = "studio";
        sidebar = true;
        load(starterProject(makeId(), false), false);
        dirty = true;
        setHeader();
        status("New blank song · Unsaved");
      }
      break;
    case "open":
      await open();
      break;
    case "open-project":
      if (mayReplace()) {
        const p = await db?.load(b.dataset.id ?? "");
        if (!p) throw Error("Project not found");
        $<HTMLDialogElement>("project-dialog").close();
        load(p);
        localSet("pr-last-project", p.id);
      }
      break;
    case "save":
      await save();
      break;
    case "rehearse": {
      if (starting) break;
      const song = project;
      if (!song.tracks.some(t => t.clips.some(c => c.kind === "chord" && c.chords.length))) {
        status("Add a chord section in Harmony to rehearse.");
        break;
      }
      transport?.pause();
      stopAudition();
      rehearse(song, clipId, lyricPages(song, journals[song.id] ?? ""), ensureSink(), () => prepareAudio(song, db));
      break;
    }
    case "stems": {
      stopAudition();
      const snapshot = structuredClone(project);
      showStems(snapshot, p => prepareAudio(p, db, true), zip => {
        download(fileName(snapshot.name) + "-tracks.zip", zip, "application/zip");
        status("Exported separate WAV tracks · Align at bar 1");
      });
      break;
    }
    case "backup": {
      const snapshot = structuredClone(withMelodyDraft(project, melodyState));
      const btn = b as HTMLButtonElement;
      btn.disabled = true;
      status("Packing project, songbook and original recordings…");
      try {
        const file = await createBackup(snapshot, db, {
          songbook: songbookSnapshot(snapshot.id),
          legacy: journals[snapshot.id],
          stars: [...starredTakes],
        });
        download(fileName(snapshot.name) + ".pocket", file, "application/octet-stream");
        status("Downloaded a portable backup of " + snapshot.name);
      } finally {
        btn.disabled = false;
      }
      break;
    }
    case "restore":
      $<HTMLInputElement>("restore-file").click();
      break;
    case "export":
      download(
        fileName(project.name) + ".json",
        JSON.stringify(withMelodyDraft(project, melodyState), null, 2),
      );
      status(
        "Exported project JSON (audio blobs and songbook notes not included)",
      );
      break;
    case "import":
      if (mayReplace()) $<HTMLInputElement>("import-file").click();
      break;
    case "undo":
      history(true);
      break;
    case "redo":
      history(false);
      break;
    case "studio":
      switchView("studio");
      break;
    case "lessons":
      switchView("lessons");
      break;
    case "add-track": {
      const k = b.dataset.kind;
      if (k !== "chord" && k !== "midi" && k !== "drum") return;
      const t = makeTrack(k, project.tracks.length, undefined, {
        name: b.dataset.label,
        instrument: b.dataset.instrument,
      });
      change((p) => p.tracks.push(t), "Added " + t.name + " track");
      setSelection(t.id);
      render();
      break;
    }
    case "select-track":
      if (!b.closest(".mixer-console") && dock !== "FX Rack" && dock !== "Takes" && dock !== "Sounds") dock = "Editor";
      setSelection(tid);
      render();
      break;
    case "select-clip":
      setSelection(tid, b.dataset.clip ?? "");
      if (dock !== "FX Rack" && !(dock==="Takes" && clip()?.kind==="audio") && !(dock==="Guitar" && clip()?.kind==="chord")) dock = "Editor";
      {
        const c = clip();
        if (c?.kind === "midi" && c.notes.length)
          octave = clamp(
            Math.floor(Math.min(...c.notes.map((n) => n.pitch)) / 12) - 1,
            -1,
            8,
          );
      }
      render();
      break;
    case "mute":
      editTrack(
        tid,
        (t) => {
          t.mute = !t.mute;
        },
        "Mute changed",
      );
      break;
    case "solo":
      editTrack(
        tid,
        (t) => {
          t.solo = !t.solo;
        },
        "Solo changed",
      );
      break;
    case "add-clip":
      addClip();
      break;
    case "duplicate-track": {
      const t = track();
      if (!t) throw Error("Select a track");
      const copy = structuredClone(t);
      copy.name = t.name.slice(0, 190) + " copy";
      copy.id = makeId();
      copy.solo = false;
      copy.mute = true;
      for (const c of copy.clips) c.id = makeId();
      change(
        (p) =>
          p.tracks.splice(p.tracks.findIndex((t) => t.id === tid) + 1, 0, copy),
        "Copied track",
      );
      setSelection(copy.id, copy.clips[0]?.id);
      render();
      status("Muted copy created. Alternate mute buttons to compare.");
      break;
    }
    case "listen-take": {
      change((p) => {
        for (const t of p.tracks) {
          t.solo = false;
          if (t.kind === "audio") t.mute = t.id !== tid;
        }
      }, "Comparing takes");
      break;
    }
    case "source-audio": {
      const c = clip();
      if (c?.kind !== "audio") return;
      const name = fileName(track()!.name);
      const audio = await db?.getAudio(c.audioId);
      if (!audio) throw Error("Original audio is unavailable in this browser");
      const ext =
        (
          {
            "audio/wav": "wav",
            "audio/x-wav": "wav",
            "audio/mp4": "m4a",
            "audio/mpeg": "mp3",
            "audio/webm": "webm",
            "audio/ogg": "ogg",
            "audio/flac": "flac",
          } as Record<string, string>
        )[audio.mime] ?? "audio";
      download(
        name + "." + ext,
        new Blob([audio.data]),
        audio.mime || "application/octet-stream",
      );
      break;
    }
    case "delete-track":
      if (confirm("Delete this track and all its clips? You can undo."))
        change((p) => {
          p.tracks = p.tracks.filter((t) => t.id !== tid);
        }, "Deleted track");
      break;
    case "delete-clip": {
      const id = clipId;
      editTrack(
        tid,
        (t) => {
          t.clips = t.clips.filter((c) => c.id !== id);
        },
        "Deleted clip",
      );
      break;
    }
    case "duplicate": {
      const c = clip();
      if (!c) throw Error("Select a clip");
      const d = {
        ...structuredClone(c),
        id: makeId(),
        startTick: Math.max(
          ...track()!.clips.map((x) => x.startTick + x.lengthTicks),
        ),
      };
      editTrack(tid, (t) => t.clips.push(d), "Duplicated clip");
      setSelection(tid, d.id);
      render();
      revealClip();
      break;
    }
    case "zoom":
      zoom = clamp(zoom + Number(b.dataset.amount), 8, 160);
      render();
      break;
    case "append-chord":
      draft = (draft.trim() + " " + (b.dataset.symbol ?? "")).trim();
      render();
      break;
    case "preset":
      draft = b.dataset.symbol ?? "";
      render();
      break;
    case "apply-chords":
      addChords(parseProgression(draft), false);
      break;
    case "gtr-hear-saved":
    case "gtr-audition": {
      const st = a === "gtr-hear-saved" ? savedGuitarPreview() : guitarWorkbenchState(draft);
      if (st.patternError) throw Error(st.patternError);
      const s = ensureSink();
      if (transport?.state === "playing") transport.pause();
      stopAudition();
      const token = auditionToken;
      await Promise.race([
        s.resume(),
        new Promise((r) => setTimeout(r, 150)),
      ]).catch(() => {});
      if (token !== auditionToken) break;
      const curClip = clip();
      const durTicks = st.pattern === "strum"
        ? PPQ * 2
        : parsePattern(st.pattern).length * st.stepTicks;
      const notes = pickNotes(st.frets, st.capo, st.pattern, st.stepTicks, durTicks);
      if (!notes.length) {
        status("Choose a pattern that picks at least one sounding string");
        break;
      }
      const bpm = bpmAt(project, curClip?.kind === "chord"
        ? curClip.startTick + (curClip.chords[st.selected]?.tick ?? 0)
        : tick());
      const secPerTick = 60 / (bpm * PPQ);
      const baseTime = s.now() + 0.02;
      for (const n of notes) {
        const handle = s.schedule(
          {
            kind: "note",
            tick: n.tick,
            durationTicks: n.durationTicks,
            pitch: n.pitch,
            velocity: n.velocity,
            trackId: "__gtr_preview__",
            instrument: st.instrument,
            fingerstyle: st.pattern !== "strum",
            fx: track()?.fx,
            drum: false,
            gainDb: -4,
            pan: 0,
          },
          baseTime + n.tick * secPerTick,
          Math.max(0.05, n.durationTicks * secPerTick),
        );
        auditionHandles.push(handle);
      }
      status(st.pattern === "strum" ? "Auditioned guitar strum" : "Auditioned guitar pattern");
      break;
    }
    case "gtr-apply-chord": {
      const st = guitarWorkbenchState(draft);
      if (st.patternError) throw Error(st.patternError);
      if (!draft.trim() && !st.adoptedSymbol) throw Error("Play a recognized chord or enter a chord name in Harmony.");
      const symbols = parseProgression(draft.trim() || st.adoptedSymbol!);
      const curClip = draft.trim() ? clip() : undefined;
      const curTrack = track();
      let selectedTrackId = curTrack?.id ?? "";
      let selectedClipId = curClip?.id ?? "";
      let createdClipStart: number | null = null;
      let updatedDraft: string | null = null;
      change((p) => {
        let tr =
          curClip?.kind === "chord" && curTrack
            ? p.tracks.find((x) => x.id === curTrack.id)
            : p.tracks.find((x) => x.id === curTrack?.id && x.kind === "chord") ??
              p.tracks.find((x) => x.kind === "chord");
        let targetClip: ChordClip | undefined =
          curClip?.kind === "chord" && tr
            ? (tr.clips.find((x) => x.id === curClip.id && x.kind === "chord") as
                | ChordClip
                | undefined)
            : undefined;
        if (!targetClip) {
          const newC = chordClip(symbols, beats, barStart(tick()));
          if (!tr) {
            tr = makeTrack("chord", p.tracks.length);
            tr.instrument = st.instrument;
            tr.clips.push(newC);
            p.tracks.push(tr);
          } else {
            if (
              tr.clips.some(
                (x) =>
                  newC.startTick < x.startTick + x.lengthTicks &&
                  newC.startTick + newC.lengthTicks > x.startTick,
              )
            ) {
              newC.startTick = nextBar(
                Math.max(...tr.clips.map((x) => x.startTick + x.lengthTicks)),
              );
            }
            tr.clips.push(newC);
          }
          targetClip = newC;
          createdClipStart = newC.startTick;
        } else if (draft !== chordDraft(targetClip, beats)) {
          const rebuilt = chordClip(symbols, beats, targetClip.startTick, targetClip.id);
          rebuilt.section = targetClip.section;
          preserveGuitar(targetClip, rebuilt);
          tr!.clips = tr!.clips.map((x) => (x.id === targetClip!.id ? rebuilt : x));
          targetClip = rebuilt;
        }
        tr!.instrument = st.instrument;
        const idx = Math.min(st.selected, targetClip.chords.length - 1);
        if (idx < 0) throw Error("Chord clip has no chords.");
        const next = {
          ...targetClip.chords[idx],
          frets: [...st.frets],
          capo: st.capo,
          pattern: st.pattern,
          stepTicks: st.stepTicks,
        };
        if (st.adoptedSymbol) next.symbol = st.adoptedSymbol;
        targetClip.chords[idx] = next;
        selectedTrackId = tr!.id;
        selectedClipId = targetClip.id;
        updatedDraft = chordDraft(targetClip, beats);
      }, "Applied guitar voicing and pattern");
      if (updatedDraft !== null) draft = updatedDraft;
      if (createdClipStart !== null) {
        setSelection(selectedTrackId, selectedClipId);
        seek(createdClipStart);
        render();
        revealClip();
      } else {
        render();
      }
      break;
    }
    case "gtr-apply-clip": {
      const st = guitarWorkbenchState(draft);
      if (st.patternError) throw Error(st.patternError);
      const c = clip(),
        t = track();
      if (c?.kind !== "chord" || !t) throw Error("Select a chord clip first.");
      editTrack(
        t.id,
        (tr) => {
          tr.instrument = st.instrument;
          const targetClip = tr.clips.find((x) => x.id === c.id);
          if (targetClip?.kind !== "chord") return;
          for (const [i, ch] of targetClip.chords.entries()) {
            ch.pattern = st.pattern;
            ch.stepTicks = st.stepTicks;
            if (i === st.selected) {
              ch.frets = [...st.frets];
              ch.capo = st.capo;
              if (st.adoptedSymbol) ch.symbol = st.adoptedSymbol;
            } else if (!ch.frets) ch.capo = st.capo;
          }
        },
        "Applied guitar pattern to clip",
      );
      const updated = clip();
      if (updated?.kind === "chord") draft = chordDraft(updated, beats);
      render();
      break;
    }
    case "gtr-add-track": {
      const st = guitarWorkbenchState(draft);
      if (st.patternError) throw Error(st.patternError);
      const c = clip();
      if (c?.kind !== "chord") throw Error("Select a chord clip first.");
      const source = structuredClone(c);
      const current = source.chords[st.selected];
      if (current) {
        current.frets = [...st.frets];
        current.capo = st.capo;
        current.pattern = st.pattern;
        current.stepTicks = st.stepTicks;
        if (st.adoptedSymbol) current.symbol = st.adoptedSymbol;
      }
      const tr = guitarTrackFromClip(source, {
        capo: st.capo,
        pattern: st.pattern,
        stepTicks: st.stepTicks,
      });
      tr.instrument = st.instrument;
      tr.name = getInstrumentMeta(st.instrument).label;
      if (!tr.clips.some(c => c.kind === "midi" && c.notes.length)) throw Error("Pick at least one sounding string.");
      change((p) => {
        p.tracks.push(tr);
      }, "Added " + tr.name);
      dock = "Editor";
      setSelection(tr.id, tr.clips[0].id);
      render();
      break;
    }
    case "append-clip":
      addChords(parseProgression(draft), true);
      break;
    case "transpose": {
      const amount = Number(b.dataset.amount),
        c = clip();
      if (c?.kind === "chord" && draft === chordDraft(c, beats)) {
        const shifted = shiftChordClip(c, amount);
        draft = chordDraft(shifted, beats);
        editClip(() => shifted, "Transposed chord clip");
      } else {
        draft = transposeDraft(draft, amount);
        render();
      }
      break;
    }
    case "split":
    case "trim-start":
    case "trim-end": {
      const c = clip();
      if (!c) throw Error("Select a clip first.");
      const [left, right] = splitClip(
        c,
        snap(tick()),
        new TempoMap(project.tempoMap),
        makeId(),
      );
      const parts =
        a === "split"
          ? [left, right]
          : a === "trim-start"
            ? [{ ...right, id: c.id }]
            : [left];
      editTrack(
        trackId,
        (t) => {
          t.clips = t.clips.flatMap((x) => (x.id === c.id ? parts : [x]));
        },
        a === "split" ? "Split clip" : "Trimmed clip",
      );
      setSelection(trackId, parts.at(-1)!.id);
      render();
      break;
    }
    case "swing": {
      const c = clip();
      if (c?.kind !== "midi" || track()?.kind !== "drum") return;
      const amount = Number($<HTMLSelectElement>("swing").value);
      editClip(
        () => swingDrums(c, amount),
        "Quantized sixteenths to " + amount + "% swing",
      );
      break;
    }
    case "quantize": {
      const c = clip();
      if (c?.kind !== "midi") return;
      editClip(
        () => quantizeMidiClip(c, gridStep, 1),
        "Quantized MIDI notes to grid",
      );
      break;
    }
    case "humanize": {
      const c = clip();
      if (c?.kind !== "midi") return;
      editClip(
        () => humanizeMidiClip(c, { timingTicks: 12, velocitySpread: 0.08 }),
        "Humanized MIDI notes",
      );
      break;
    }
    case "midi-transpose": {
      const c = clip();
      if (c?.kind !== "midi" || track()?.kind === "drum") return;
      const amount = Number(b.dataset.amount);
      if (!Number.isInteger(amount) || !amount) return;
      editClip(
        () => transposeMidiClip(c, amount),
        "Transposed MIDI notes " + (amount > 0 ? "+" : "") + amount + " st",
      );
      break;
    }
    case "tap-tempo": {
      const tapBtn = document.getElementById("tap-tempo");
      if (tapBtn) {
        tapBtn.classList.add("is-flashing");
        window.setTimeout(() => tapBtn.classList.remove("is-flashing"), 140);
      }
      const nextBpm = tapTempo.tap();
      if (nextBpm !== null && nextBpm !== project.tempoMap[0].bpm) {
        change((p) => {
          p.tempoMap[0].bpm = nextBpm;
        }, "Tapped tempo (" + nextBpm + " BPM)");
        render();
        status("Tap tempo: " + nextBpm + " BPM");
      } else if (nextBpm === null) {
        status("Keep tapping to set tempo…");
      }
      break;
    }
    case "song-builder": {
      if (starting || document.querySelector("dialog[open]")) break;
      if (transport?.state === "playing") transport.pause();
      stopAudition();
      renderTransport();
      let chords = draft.trim();
      try {
        chords = parseProgression(chords).map(token =>
          parseChordToken(token).beats ? token : token + ":" + beats).join(" ");
      } catch { /* The editor reports invalid tokens if imported. */ }
      openBuilder({
        chords, dirty, sink: ensureSink,
        exportMidi: p => download(fileName(p.name) + ".mid", midi(p), "audio/midi"),
        create: async (p, sketch) => {
          if (!db) throw Error("Enable browser storage to create a project, or use Export MIDI.");
          if (dirty) await save();
          if (dirty) throw Error("Current project changed during saving. Try again.");
          await db.save(p);
          let pages = true;
          try { seedBuilderBook(p, sketch.sections); }
          catch { pages = false; }
          sidebar = true;
          loop = false;
          load(p);
          localSet("pr-last-project", p.id);
          status(pages ? "Created " + p.name + " · Lyrics and cues are in Songbook." :
            "Song saved, but Songbook storage is full. Copy your lyrics from the builder draft.");
        },
      });
      break;
    }
    case "live-rig": {
      if (view !== "studio") switchView("studio");
      $("record").click();
      break;
    }
    case "seq-apply": {
      const existingDrum =
        (track()?.kind === "drum" ? track() : undefined) ??
        project.tracks.find((tr) => tr.kind === "drum");
      const newClipId = makeId();
      change((p) => {
        let drumTr = existingDrum
          ? p.tracks.find((tr) => tr.id === existingDrum.id)
          : undefined;
        if (!drumTr) {
          drumTr = makeTrack("drum", p.tracks.length, makeId(), { name: "Drums", instrument: "drums" });
          p.tracks.push(drumTr);
        }
        const selectedDrumClip =
          drumTr.clips.find((c) => c.id === clipId && c.kind === "midi");
        const startTick = selectedDrumClip?.startTick ??
          nextBar(Math.max(0, ...drumTr.clips.map(c => c.startTick + c.lengthTicks)));
        const built = midiClipFromGrid(seqGrid, {
          bars: seqBars,
          swing: seqSwing,
          startTick,
          clipId: selectedDrumClip ? selectedDrumClip.id : newClipId,
        });
        if (selectedDrumClip) {
          const idx = drumTr.clips.findIndex((c) => c.id === selectedDrumClip.id);
          drumTr.clips[idx] = built;
        } else {
          drumTr.clips.push(built);
        }
        trackId = drumTr.id;
        clipId = built.id;
      }, "Applied beat pattern to Drums");
      status("Beat pattern applied to Drums (" + seqBars + " bar" + (seqBars === 1 ? "" : "s") + ")");
      break;
    }
    case "seq-load-clip": {
      const drumTr =
        (track()?.kind === "drum" ? track() : undefined) ??
        project.tracks.find((tr) => tr.kind === "drum");
      const drumClip =
        drumTr?.clips.find((c) => c.id === clipId && c.kind === "midi") ??
        drumTr?.clips.find((c) => c.kind === "midi");
      if (!drumClip || drumClip.kind !== "midi") {
        status("No drum clip found to load.");
        break;
      }
      setSelection(drumTr!.id, drumClip.id);
      seqGrid = gridFromMidiClip(drumClip);
      render();
      status("Loaded pattern from drum clip.");
      break;
    }
    case "seq-clear": {
      for (const lane of Object.keys(seqGrid)) {
        seqGrid[lane] = Array(16).fill(0) as StepValue[];
      }
      render();
      status("Cleared step sequencer.");
      break;
    }
    case "arp-generate": {
      const sel = clip();
      let sourceChord = sel?.kind === "chord" ? sel : undefined;
      if (!sourceChord) {
        for (const tr of project.tracks) {
          if (tr.kind === "chord") {
            const first = tr.clips.find((c): c is ChordClip => c.kind === "chord");
            if (first) {
              sourceChord = first;
              break;
            }
          }
        }
      }
      if (!sourceChord) {
        status("Add a Chord track first so the Arpeggiator has chords to follow.");
        break;
      }
      const generated = generateArpClip(sourceChord, arpConfig, makeId());
      const label =
        (arpConfig.pattern.startsWith("bass-") ? "Bassline" : "Arp") +
        " · " +
        arpConfig.instrument;
      change((p) => {
        const newTr = makeTrack("midi", p.tracks.length, makeId(), { name: label, instrument: arpConfig.instrument });
        newTr.clips.push(generated);
        p.tracks.push(newTr);
        trackId = newTr.id;
        clipId = generated.id;
      }, "Generated " + label + " track");
      status("Created " + label + " MIDI track.");
      break;
    }
    case "page":
      page += Number(b.dataset.amount);
      render();
      break;
    case "lesson-mode":
      stopAudition();
      showSessions = b.dataset.mode === "sessions";
      showTheory = b.dataset.mode === "theory";
      selectedLesson = "";
      render();
      document.querySelector<HTMLButtonElement>('.lesson-modes [aria-pressed="true"]')?.focus({preventScroll:true});
      break;
    case "tr-chapter":
      if (b.dataset.chapter) {
        stopAudition();
        theoryState.activeChapterId = b.dataset.chapter;
        theoryState.searchQuery = "";
        saveTheoryProgress();
        render();
        document.querySelector(".tr-content")?.scrollIntoView({ block: "start" });
      }
      break;
    case "tr-level":
      if (b.dataset.level) {
        theoryState.levelFilter = b.dataset.level as "All" | TheoryLevel;
        render();
      }
      break;
    case "tr-clear-search": {
      const input = $("tr-search") as HTMLInputElement;
      input.value = "";
      filterTheory(input);
      input.focus({ preventScroll: true });
    }
      break;
    case "tr-complete":
      if (b.dataset.chapter) {
        const cid = b.dataset.chapter;
        theoryState.completedChapters = theoryState.completedChapters.includes(cid)
          ? theoryState.completedChapters.filter((x) => x !== cid)
          : [...theoryState.completedChapters, cid];
        saveTheoryProgress();
        render();
      }
      break;
    case "tr-play":
      if (b.dataset.example) void auditionTheoryExample(b.dataset.example);
      break;
    case "tr-chord":
      if (b.dataset.symbol) void auditionTheoryChord(b.dataset.symbol);
      break;
    case "tr-load":
      if (b.dataset.chords) {
        stopAudition();
        const symbols = parseProgression(b.dataset.chords);
        const durations = b.dataset.beats?.split(",").map(Number);
        const timed = durations?.length === symbols.length
          ? symbols.map((symbol, i) => `${symbol}:${durations[i]}`)
          : symbols;
        beats = 4;
        addChords(timed, true, (b.dataset.title ?? "Theory progression").slice(0, 80));
        dock = "Editor";
        sidebar = true;
        switchView("studio");
        status("Loaded progression into Studio.");
      }
      break;
    case "tr-subview":
      if (b.dataset.subview) {
        stopAudition();
        theoryState.subView = b.dataset.subview as TheorySubView;
        render();
      }
      break;
    case "tr-lab-tab":
      if (b.dataset.lab) {
        stopAudition();
        theoryState.activeLab = b.dataset.lab as TheoryLabTab;
        render();
      }
      break;
    case "tr-voicing-style":
      theoryState.voicingStyle = theoryState.voicingStyle === "arp" ? "block" : "arp";
      saveTheoryProgress();
      render();
      break;
    case "tr-loop":
      theoryState.loopPlayback = !theoryState.loopPlayback;
      render();
      break;
    case "tr-play-raw":
      if (b.dataset.chords) void auditionTheoryRawChords(b.dataset.chords);
      break;
    case "tr-play-scale":
      if (b.dataset.key && b.dataset.intervals) {
        void auditionTheoryScale(b.dataset.key, b.dataset.intervals, b.dataset.title);
      }
      break;
    case "tr-strum-grip":
      if (b.dataset.symbol) {
        void auditionGuitarGrip(b.dataset.symbol, Number(b.dataset.voicing ?? 0));
      }
      break;
    case "tr-play-sandbox":
      void auditionTheorySandbox();
      break;
    case "tr-sb-move": {
      const idx = Number(b.dataset.index ?? -1);
      const dir = Number(b.dataset.dir ?? 0);
      const target = idx + dir;
      if (idx >= 0 && target >= 0 && target < theoryState.sandboxSteps.length && dir !== 0) {
        theoryState.sandboxHistory = [...theoryState.sandboxHistory.slice(-19), theoryState.sandboxSteps];
        const next = theoryState.sandboxSteps.slice();
        const [moved] = next.splice(idx, 1);
        next.splice(target, 0, moved);
        theoryState.sandboxSteps = next;
        if (theoryState.sandboxInspectedIndex === idx) theoryState.sandboxInspectedIndex = target;
        else if (theoryState.sandboxInspectedIndex === target) theoryState.sandboxInspectedIndex = idx;
        render();
      }
      break;
    }
    case "tr-sb-beats": {
      const idx = Number(b.dataset.index ?? -1);
      if (idx >= 0 && idx < theoryState.sandboxSteps.length) {
        theoryState.sandboxHistory = [...theoryState.sandboxHistory.slice(-19), theoryState.sandboxSteps];
        theoryState.sandboxSteps = theoryState.sandboxSteps.map((st, i) =>
          i === idx ? { ...st, beats: st.beats === 2 ? 4 : 2 } : st,
        );
        render();
      }
      break;
    }
    case "tr-copy-chords":
      if (b.dataset.chords) {
        const text = b.dataset.label
          ? `${b.dataset.label}: ${b.dataset.chords.split(/\s+/).join(" — ")}`
          : b.dataset.chords;
        if (navigator.clipboard?.writeText) {
          void navigator.clipboard.writeText(text).then(
            () => status(`Copied: ${text}`),
            () => status(`Progression: ${text}`),
          );
        } else {
          status(`Progression: ${text}`);
        }
      }
      break;
    case "tr-print":
      window.print();
      break;
    case "tr-inspect-chord":
      if (b.dataset.symbol && b.dataset.example) {
        void auditionTheoryChord(b.dataset.symbol);
        const stepNum = Number(b.dataset.step ?? 0);
        const same =
          theoryState.inspectedChord &&
          theoryState.inspectedChord.exampleId === b.dataset.example &&
          theoryState.inspectedChord.stepIndex === stepNum;
        theoryState.inspectedChord = same
          ? null
          : {
              exampleId: b.dataset.example,
              stepIndex: stepNum,
              symbol: b.dataset.symbol,
              roman: b.dataset.roman ?? b.dataset.symbol,
              nextSymbol: b.dataset.nextSymbol || undefined,
              nextRoman: b.dataset.nextRoman || undefined,
              guitarVoicingIndex: 0,
            };
        render();
      }
      break;
    case "tr-voicing-prev":
    case "tr-voicing-next": {
      const delta = a === "tr-voicing-next" ? 1 : -1;
      if (theoryState.subView === "labs" && theoryState.activeLab === "sandbox" && theoryState.sandboxInspectedIndex >= 0) {
        theoryState.sandboxVoicingIndex += delta;
        render();
      } else if (theoryState.inspectedChord) {
        theoryState.inspectedChord = {
          ...theoryState.inspectedChord,
          guitarVoicingIndex: (theoryState.inspectedChord.guitarVoicingIndex ?? 0) + delta,
        };
        render();
      }
      break;
    }
    case "tr-inspect-prev":
    case "tr-inspect-next": {
      const delta = a === "tr-inspect-next" ? 1 : -1;
      if (theoryState.subView === "labs" && theoryState.activeLab === "sandbox" && theoryState.sandboxInspectedIndex >= 0) {
        const nextIdx = theoryState.sandboxInspectedIndex + delta;
        if (nextIdx >= 0 && nextIdx < theoryState.sandboxSteps.length) {
          theoryState.sandboxInspectedIndex = nextIdx;
          theoryState.sandboxVoicingIndex = 0;
          void auditionTheoryChord(theoryState.sandboxSteps[nextIdx].symbol);
          render();
        }
      } else if (theoryState.inspectedChord) {
        const playable = getPlayableExample(theoryState.inspectedChord.exampleId, theoryState.transposeKey);
        const nextIdx = theoryState.inspectedChord.stepIndex + delta;
        if (playable && nextIdx >= 0 && nextIdx < playable.chords.length) {
          const nextStep = playable.chords[nextIdx];
          void auditionTheoryChord(nextStep.symbol);
          theoryState.inspectedChord = {
            ...theoryState.inspectedChord,
            stepIndex: nextIdx,
            symbol: nextStep.symbol,
            roman: nextStep.roman,
            nextSymbol: playable.chords[nextIdx + 1]?.symbol,
            nextRoman: playable.chords[nextIdx + 1]?.roman,
            guitarVoicingIndex: 0,
          };
          render();
        }
      }
      break;
    }
    case "tr-close-inspector":
      theoryState.inspectedChord = null;
      theoryState.sandboxInspectedIndex = -1;
      render();
      break;
    case "tr-bookmark":
      if (b.dataset.example) {
        const eid = b.dataset.example;
        theoryState.bookmarkedExamples = theoryState.bookmarkedExamples.includes(eid)
          ? theoryState.bookmarkedExamples.filter((x) => x !== eid)
          : [...theoryState.bookmarkedExamples, eid];
        saveTheoryProgress();
        render();
      }
      break;
    case "tr-clear-bookmarks":
      theoryState.bookmarkedExamples = [];
      saveTheoryProgress();
      render();
      break;
    case "tr-cof-key":
      if (b.dataset.key) {
        setTheoryKey(b.dataset.key === "Gb" ? "F#" : b.dataset.key as TransposerKey);
        render();
      }
      break;
    case "tr-scale":
      if (b.dataset.scale) {
        theoryState.scaleId = b.dataset.scale;
        render();
      }
      break;
    case "tr-sb-inspect": {
      const idx = Number(b.dataset.index ?? -1);
      if (idx >= 0 && idx < theoryState.sandboxSteps.length) {
        void auditionTheoryChord(theoryState.sandboxSteps[idx].symbol);
        theoryState.sandboxInspectedIndex = theoryState.sandboxInspectedIndex === idx ? -1 : idx;
        theoryState.sandboxVoicingIndex = 0;
        render();
      }
      break;
    }
    case "tr-sb-add":
      if (b.dataset.symbol && b.dataset.roman) {
        void auditionTheoryChord(b.dataset.symbol);
        theoryState.sandboxHistory = [...theoryState.sandboxHistory.slice(-19), theoryState.sandboxSteps];
        theoryState.sandboxSteps = [
          ...theoryState.sandboxSteps,
          {
            symbol: b.dataset.symbol,
            roman: b.dataset.roman,
            degree: (b.dataset.degree as ScaleDegreeColor) || "1",
          },
        ];
        theoryState.sandboxTransformNote = "";
        render();
      }
      break;
    case "tr-sb-remove": {
      const idx = Number(b.dataset.index ?? -1);
      if (idx >= 0 && idx < theoryState.sandboxSteps.length) {
        theoryState.sandboxHistory = [...theoryState.sandboxHistory.slice(-19), theoryState.sandboxSteps];
        theoryState.sandboxSteps = theoryState.sandboxSteps.filter((_, i) => i !== idx);
        if (theoryState.sandboxInspectedIndex === idx) theoryState.sandboxInspectedIndex = -1;
        else if (theoryState.sandboxInspectedIndex > idx) theoryState.sandboxInspectedIndex -= 1;
        render();
      }
      break;
    }
    case "tr-sb-undo":
      if (theoryState.sandboxHistory.length > 0) {
        const prev = theoryState.sandboxHistory[theoryState.sandboxHistory.length - 1];
        theoryState.sandboxHistory = theoryState.sandboxHistory.slice(0, -1);
        theoryState.sandboxSteps = prev;
        theoryState.sandboxInspectedIndex = -1;
        theoryState.sandboxTransformNote = "Reverted last sandbox change.";
        render();
      }
      break;
    case "tr-sb-clear":
      if (theoryState.sandboxSteps.length > 0) {
        theoryState.sandboxHistory = [...theoryState.sandboxHistory.slice(-19), theoryState.sandboxSteps];
      }
      theoryState.sandboxSteps = [];
      theoryState.sandboxInspectedIndex = -1;
      theoryState.sandboxTransformNote = "";
      render();
      break;
    case "tr-sb-preset":
      if (b.dataset.preset) {
        theoryState.sandboxHistory = [...theoryState.sandboxHistory.slice(-19), theoryState.sandboxSteps];
        theoryState.sandboxSteps = getSandboxPreset(theoryState.sandboxKey, b.dataset.preset);
        theoryState.sandboxInspectedIndex = -1;
        theoryState.sandboxTransformNote = `Loaded "${b.dataset.preset}" starter in ${theoryState.sandboxKey}.`;
        render();
      }
      break;
    case "tr-sb-reharm":
      if (b.dataset.transform) {
        const tf = b.dataset.transform as ReharmTransform;
        theoryState.sandboxHistory = [...theoryState.sandboxHistory.slice(-19), theoryState.sandboxSteps];
        theoryState.sandboxSteps = applyReharmTransform(
          theoryState.sandboxSteps,
          theoryState.sandboxKey,
          tf,
        );
        theoryState.sandboxInspectedIndex = -1;
        theoryState.sandboxTransformNote = `Applied "${tf}" reharmonization in ${theoryState.sandboxKey}. (Click Undo to compare)`;
        render();
      }
      break;
    case "tr-quiz-answer":
      if (b.dataset.qid && b.dataset.choice !== undefined) {
        theoryState.quizAnswers = {
          ...theoryState.quizAnswers,
          [b.dataset.qid]: Number(b.dataset.choice),
        };
        saveTheoryProgress();
        render();
      }
      break;
    case "tr-quiz-reset":
      if (b.dataset.chapter) {
        const qIds = new Set(getChapterQuiz(b.dataset.chapter).map((q) => q.id));
        const nextAnswers: Record<string, number> = {};
        for (const [k, v] of Object.entries(theoryState.quizAnswers)) {
          if (!qIds.has(k)) nextAnswers[k] = v;
        }
        theoryState.quizAnswers = nextAnswers;
        saveTheoryProgress();
        render();
      }
      break;
    case "lesson-open":
      libraryScroll = window.scrollY;
      selectedLesson = b.dataset.lesson ?? "";
      render();
      window.scrollTo(0, 0);
      $("main").focus({ preventScroll: true });
      break;
    case "lesson-back": {
      const id = selectedLesson;
      selectedLesson = "";
      render();
      const source = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-act="lesson-open"]'))
        .find(button => button.dataset.lesson === id);
      window.scrollTo(0, libraryScroll);
      source?.focus({preventScroll:true});
      break;
    }
    case "lesson-example": {
      const l = lessons.find((x) => x.id === b.dataset.lesson);
      if (l?.progression) {
        draft = l.progression;
        beats = 4;
        addChords(parseProgression(draft), true, l.title.slice(0, 80));
        if (l.category === "Guitar") dock = "Guitar";
        switchView("studio");
      }
      break;
    }
    case "lesson-complete": {
      const l = lessons.find((x) => x.id === selectedLesson);
      if (l) {
        lp(l.id).done = l.steps.map((_, i) => i);
        saveProgress();
        render();
        status("Lesson completed. Great work.");
      }
      break;
    }
    case "timer":
      timerLesson = b.dataset.lesson ?? "";
      timerEnd = Date.now() + 1500000;
      render();
      break;
    case "assignment": {
      const l = lessons.find((x) => x.id === selectedLesson)!;
      saveAssignment(project, l.title, lp(l.id).notes);
      status(
        "Assignment copied to Songbook. Save the project to reopen it later.",
      );
      break;
    }
    case "memo":
      $("record").click();
      break;
    case "songbook-chords":
      parseProgression(b.dataset.symbol ?? "");
      draft = b.dataset.symbol!;
      sidebar = true;
      switchView("studio");
      break;
    case "instrument-preview": {
      const t = track();
      if (!t) break;
      if (transport?.state === "playing") transport.pause();
      stopAudition();
      const token = auditionToken;
      const s = ensureSink();
      await s.resume();
      if (token !== auditionToken) break;
      const root = getInstrumentMeta(t.instrument).category === "Bass" ? 40 : 52;
      const start = s.now() + 0.03;
      for (const [i, offset] of [0,7,12,16].entries()) {
        auditionHandles.push(s.schedule({
          kind:"note", tick:0, durationTicks:PPQ, pitch:root+offset, velocity:86,
          trackId:t.id, instrument:t.instrument, drum:false, gainDb:t.gainDb, pan:t.pan, fx:t.fx,
        }, start + i * 0.18, 0.62));
      }
      status(getInstrumentMeta(t.instrument).description);
      break;
    }
    case "ear-mode": {
      const m = b.dataset.mode as EarMode | undefined;
      if (m) {
        earLab = switchEarMode(earLab, m);
        render();
      }
      break;
    }
    case "ear-direction": {
      const dir = b.dataset.direction as IntervalDirection | undefined;
      if (dir) {
        earLab = setIntervalDirection(earLab, dir);
        render();
      }
      break;
    }
    case "ear-play": {
      const token = auditionToken;
      if (transport?.state === "playing") transport.pause();
      const s = ensureSink();
      await s.resume();
      if (token !== auditionToken) break;
      const base = s.ctx.currentTime + 0.04;
      for (const ev of earLab.current.playback) {
        for (const pitch of ev.pitches) {
          auditionHandles.push(s.schedule(
            { kind: "note", tick: 0, durationTicks: 480, pitch, velocity: 96, trackId: "__ear_lab__", instrument: "piano", drum: false, gainDb: -5, pan: 0 },
            base + ev.offsetSec,
            Math.max(0.15, ev.durationSec),
          ));
        }
      }
      status("Playing Ear Lab example…");
      break;
    }
    case "ear-answer": {
      const choice = b.dataset.choice ?? "";
      if (choice) {
        earLab = submitEarAnswer(earLab, choice);
        const {total, correct, bestStreak} = earLab;
        localSet("pr-ear-score", {total,correct,bestStreak});
        render();
      }
      break;
    }
    case "ear-next": {
      earLab = nextEarQuestion(earLab);
      render();
      break;
    }
    case "ear-send-progression": {
      const prog = b.dataset.progression ?? "";
      if (prog) {
        const parsed = parseProgression(prog);
        dock = "Editor";
        draft = prog;
        beats = 4;
        addChords(parsed, true, "Exercise Progression");
        sidebar = true;
        switchView("studio");
        status("Loaded progression into Studio: " + prog);
      }
      break;
    }
    case "quiz-answer": {
      if (!selectedLesson) break;
      const qid = b.dataset.qid ?? "";
      const choice = Number(b.dataset.choice);
      const qs = getLessonQuiz(selectedLesson);
      if (qid && Number.isInteger(choice) && qs.length > 0) {
        quizSessions[selectedLesson] = answerQuizQuestion(getQuizSession(selectedLesson), qid, choice);
        render();
      }
      break;
    }
    case "quiz-next": {
      if (!selectedLesson) break;
      const qs = getLessonQuiz(selectedLesson);
      const next = nextQuizQuestion(getQuizSession(selectedLesson));
      quizSessions[selectedLesson] = next;
      if (next.completed && qs.length > 0) {
        saveQuizProgress(selectedLesson, computeQuizSummary(next, qs));
      }
      render();
      break;
    }
    case "quiz-prev": {
      if (!selectedLesson) break;
      quizSessions[selectedLesson] = prevQuizQuestion(getQuizSession(selectedLesson));
      render();
      break;
    }
    case "quiz-jump": {
      if (!selectedLesson) break;
      const idx = Number(b.dataset.index);
      if (Number.isInteger(idx)) {
        quizSessions[selectedLesson] = jumpToQuizQuestion(getQuizSession(selectedLesson), idx);
        render();
      }
      break;
    }
    case "quiz-retry-missed": {
      if (!selectedLesson) break;
      const qs = getLessonQuiz(selectedLesson);
      quizSessions[selectedLesson] = retryMissedQuestions(getQuizSession(selectedLesson), qs);
      render();
      break;
    }
    case "quiz-restart": {
      if (!selectedLesson) break;
      const qs = getLessonQuiz(selectedLesson);
      quizSessions[selectedLesson] = createQuizSession(selectedLesson, qs);
      render();
      break;
    }
    case "fet-mode": {
      const m = b.dataset.mode as FetMode | undefined;
      if (m === "major" || m === "minor") {
        fetState = updateFetConfig(fetState, { mode: m });
        render();
      }
      break;
    }
    case "fet-key-mode": {
      const km = b.dataset.keyMode;
      if (km === "random" || km === "fixed") {
        fetState = updateFetConfig(fetState, { keyMode: km });
        render();
      }
      break;
    }
    case "fet-preset": {
      const preset = b.dataset.preset ?? "";
      if (preset) {
        fetState = applyFetPreset(fetState, preset);
        render();
      }
      break;
    }
    case "fet-toggle-degree": {
      const deg = b.dataset.degree ?? "";
      if (deg) {
        fetState = toggleFetDegree(fetState, deg, false);
        render();
      }
      break;
    }
    case "fet-toggle-common-chromatics": {
      fetState = updateFetConfig(fetState, { includeCommonChromatics: !fetState.config.includeCommonChromatics });
      render();
      break;
    }
    case "fet-toggle-chromatic": {
      const deg = b.dataset.degree ?? "";
      if (deg) {
        fetState = toggleFetDegree(fetState, deg, true);
        render();
      }
      break;
    }
    case "fet-play-full": {
      await playEarEvents(fetState.current.cadenceAndNotePlayback, `Playing ${fetState.current.cadenceLabel} + target note…`);
      break;
    }
    case "fet-play-note": {
      await playEarEvents(fetState.current.noteOnlyPlayback, "Replaying target note…");
      break;
    }
    case "fet-play-resolution": {
      await playEarEvents(fetState.current.resolutionPlayback, `Resolving ${fetState.current.targetDegree.resolutionLabel}…`);
      break;
    }
    case "fet-answer": {
      const deg = b.dataset.degree ?? "";
      if (deg) {
        fetState = answerFetQuestion(fetState, deg);
        render();
      }
      break;
    }
    case "fet-next": {
      fetState = nextFetQuestion(fetState);
      render();
      if (!fetState.completed) {
        await playEarEvents(fetState.current.cadenceAndNotePlayback, `Question ${fetState.current.index + 1} / ${fetState.current.total}…`);
      }
      break;
    }
    case "fet-retry-missed": {
      fetState = restartFetWithMissed(fetState);
      render();
      await playEarEvents(fetState.current.cadenceAndNotePlayback, "Practicing missed scale degrees…");
      break;
    }
    case "fet-restart": {
      fetState = createFetSession(fetState.config);
      render();
      await playEarEvents(fetState.current.cadenceAndNotePlayback, "Started new 15-question Functional Ear set…");
      break;
    }
    case "take-star":
    case "take-select":
    case "take-promote":
    case "take-remove":
    case "take-add":
    case "take-drop":
    case "take-create":
    case "take-clear": {
      stopAudition();
      await takeAction(b, {
        project, starredTakes, render, change, status, setSelection,
        audition: async (tr, c) => {
          const token = auditionToken;
          if (transport?.state === "playing") transport.pause();
          const s = ensureSink();
          await s.resume();
          await prepareAudio({
            ...project,
            tracks: project.tracks.map(t => ({...t, mute: false, solo: t.id === tr.id})),
          }, db);
          if (token !== auditionToken) return;
          auditionHandles.push(s.schedule({
            kind: "audio", tick: c.startTick, durationTicks: c.lengthTicks,
            trackId: tr.id, audioId: c.audioId, offsetSeconds: c.offsetSeconds,
            fx: tr.fx, gainDb: tr.gainDb, pan: tr.pan,
          }, s.now()+0.02, new TempoMap(project.tempoMap).secondsBetween(c.startTick,c.startTick+c.lengthTicks)));
          status("Auditioning " + tr.name);
        },
      });
      if(a==="take-star") localSet("pr-stars-"+project.id,[...starredTakes]);
      break;
    }
    case "ss-open": {
      smartSearchOpen = true;
      renderSmartSearchHost(true);
      break;
    }
    case "ss-close": {
      smartSearchOpen = false;
      stopAudition();
      renderSmartSearchHost();
      break;
    }
    case "ss-clear": {
      smartSearchQuery = "";
      smartSearchFilter = "all";
      renderSmartSearchHost(true);
      break;
    }
    case "ss-filter": {
      const f = (b.dataset.filter ?? "all") as SearchCategoryFilter;
      smartSearchFilter = f;
      renderSmartSearchHost(false);
      break;
    }
    case "ss-prompt": {
      smartSearchQuery = b.dataset.query ?? "";
      smartSearchFilter = "all";
      renderSmartSearchHost(true);
      break;
    }
    case "ss-more": {
      const list = b.parentElement?.querySelector(".ss-results-list");
      if (!list || !lastSmartSearchResponse) break;
      const start = list.childElementCount;
      const name = track()?.name;
      list.insertAdjacentHTML("beforeend", lastSmartSearchResponse.results.slice(start)
        .map(item => renderResultCard(item, name)).join(""));
      b.remove();
      list.children[start]?.querySelector("button")?.focus({preventScroll:true});
      break;
    }
    case "ss-audition": {
      const inst = b.dataset.instrument ?? "piano";
      const recId = b.dataset.recipe ?? "";
      const recipe = recId ? TONE_RECIPES.find((r) => r.id === recId) : undefined;
      const fx = b.dataset.customRig ? lastSmartSearchResponse?.aiSuggestion?.fx : recipe?.fx;
      await auditionInstrument(inst, fx);
      break;
    }
    case "ss-use-instrument": {
      const inst = b.dataset.instrument ?? "piano";
      const meta = getInstrumentMeta(inst);
      const cur = track();
      if (cur && cur.kind !== "audio" && (Boolean(meta.isDrum) === (cur.kind === "drum"))) {
        change((p) => {
          const t = p.tracks.find((tr) => tr.id === cur.id);
          if (t) t.instrument = meta.id;
        }, "Set instrument to " + meta.label);
      } else {
        const nt = makeTrack(meta.isDrum ? "drum" : "midi", project.tracks.length, undefined, {
          name: meta.label,
          instrument: meta.id,
        });
        change((p) => p.tracks.push(nt), "Added " + meta.label + " track");
        setSelection(nt.id);
      }
      smartSearchOpen = false;
      renderSmartSearchHost();
      switchView("studio");
      status("Loaded sound: " + meta.label);
      break;
    }
    case "ss-add-instrument": {
      const inst = b.dataset.instrument ?? "piano";
      const meta = getInstrumentMeta(inst);
      const nt = makeTrack(meta.isDrum ? "drum" : "midi", project.tracks.length, undefined, {
        name: meta.label,
        instrument: meta.id,
      });
      change((p) => p.tracks.push(nt), "Added " + meta.label + " track");
      setSelection(nt.id);
      smartSearchOpen = false;
      renderSmartSearchHost();
      switchView("studio");
      status("Created " + meta.label + " track");
      break;
    }
    case "ss-jump": {
      const card=document.querySelectorAll<HTMLElement>("#smart-search-modal .ss-card--recipe")[Number(b.dataset.index)];
      card?.scrollIntoView({block:"start"});
      card?.querySelector<HTMLButtonElement>('[data-act="ss-audition"]')?.focus({preventScroll:true});
      break;
    }
    case "ss-arrange": {
      const result=lastSmartSearchResponse;
      if(!result?.matchedSong)break;
      const parts=result.results.flatMap(r=>r.recipe?[r.recipe]:[]);
      if(parts.length<2)break;
      const tracks=parts.map((r,i)=>toneTrack({name:r.title,instrument:r.instrument,fx:r.fx},project.tracks.length+i));
      change(p=>p.tracks.push(...tracks),"Added "+tracks.length+" tones");
      setSelection(tracks[0].id);
      smartSearchOpen=false;renderSmartSearchHost();dock="FX Rack";switchView("studio");
      status(result.matchedSong+" · "+tracks.length+" empty tracks ready to play or record · Unsaved");
      break;
    }
    case "rig-open": {
      if (starting || document.querySelector("dialog[open]")) break;
      const cur=track(), fromSearch=smartSearchOpen, tone=selectedTone(b);
      const fresh=!tone && !b.dataset.saved && !b.dataset.gear && !Object.keys(cur?.fx??{}).length;
      const gear=GEAR.find(g=>g.id===(fresh?"coast-clean":b.dataset.gear));
      const saved=savedTones().find(r=>r.id===b.dataset.saved);
      if(transport?.state==="playing")transport.pause();
      stopAudition();
      smartSearchOpen=false;
      renderSmartSearchHost();
      const source=cur && getInstrumentMeta(cur.instrument).category==="Guitars" ? cur.instrument : "guitar-strat-neck";
      const initial = saved ?? tone ?? {
        fx:cur && cur.kind!=="drum"?{...cur.fx}:{},
        name:"",instrument:source,
      };
      const compatible=cur && cur.kind!=="drum";
      let applied=false;
      openRig({
        target:compatible?cur.name:undefined,targetAudio:cur?.kind==="audio",
        bpm:project.tempoMap[0].bpm,tone:initial,gear,saved:saved?.board,
        preview:auditionInstrument,stop:stopAudition,
        apply:(next,newTrack)=>{
          placeTone(next,newTrack);
          applied=true;
        },
      });
      if(fromSearch) document.querySelector("dialog.rb")?.addEventListener("close",()=>{
        if(!applied){smartSearchOpen=true;renderSmartSearchHost(true)}
      },{once:true});
      break;
    }
    case "ss-gear-preview": {
      const g=GEAR.find(g=>g.id===b.dataset.gear);
      if(g){
        const draft=board(track()?.kind==="drum"?{}:track()?.fx);
        install(draft,g);
        const source=track()?.instrument;
        await auditionInstrument(source && getInstrumentMeta(source).category==="Guitars"?source:"guitar-strat-neck",output(draft));
      }
      break;
    }
    case "ss-apply-custom":
    case "ss-new-track-custom":
    case "ss-apply-recipe":
    case "ss-new-track-recipe": {
      const tone=selectedTone(b);
      if(tone)placeTone(tone,a.includes("new-track"));
      break;
    }
    case "ss-load-chords": {
      const rec = TONE_RECIPES.find((r) => r.id === b.dataset.recipe);
      if (!rec?.progression) break;
      const parsed = parseProgression(rec.progression);
      if (rec.bpm && Number.isFinite(rec.bpm)) {
        change((p) => {
          p.tempoMap[0].bpm = clamp(Math.round(rec.bpm!), 40, 220);
        }, "Set tempo to " + rec.bpm + " BPM");
      }
      draft = rec.progression;
      beats = 4;
      addChords(parsed, true, rec.title);
      dock = "Editor";
      sidebar = true;
      smartSearchOpen = false;
      renderSmartSearchHost();
      switchView("studio");
      status("Loaded " + rec.title + " progression: " + rec.progression);
      break;
    }
    case "ss-open-lesson": {
      const lessonId = b.dataset.lesson ?? "";
      showSessions = showTheory = false;
      selectedLesson = lessonId;
      smartSearchOpen = false;
      renderSmartSearchHost();
      switchView("lessons");
      window.scrollTo(0, 0);
      break;
    }
    case "ss-open-session": {
      const sessId = b.dataset.session ?? "";
      sessionLibrary.openSession(sessId);
      showSessions = true;
      showTheory = false;
      selectedLesson = "";
      smartSearchOpen = false;
      renderSmartSearchHost();
      switchView("lessons");
      window.scrollTo(0, 0);
      break;
    }
    case "sb-star": {
      const id = b.dataset.instrument;
      if (!id || !INSTRUMENT_CATALOG.some(i=>i.id === id)) break;
      const stars = new Set(soundBrowserState.favorites);
      if (stars.has(id)) stars.delete(id); else stars.add(id);
      soundBrowserState = { ...soundBrowserState, favorites: Array.from(stars) };
      localSet("pr-sound-stars", soundBrowserState.favorites);
      render();
      break;
    }
    case "sb-reset": {
      soundBrowserState = { ...soundBrowserState, category: "All", query: "" };
      render();
      break;
    }
    case "sb-category": {
      document.querySelector(".sb-grid-scroll")?.scrollTo(0,0);
      soundBrowserState = { ...soundBrowserState, category: b.dataset.category ?? "All" };
      render();
      break;
    }
    case "mel-play": {
      if (melodyPlaying) {
        stopAudition();
        render();
      } else {
        await playMelodyWithChords();
      }
      break;
    }
    case "mel-stop": {
      stopAudition();
      melodyState = { ...melodyState, selectedStep: 0 };
      render();
      break;
    }
    case "mel-loop": {
      melodyState = { ...melodyState, loop: !melodyState.loop };
      render();
      break;
    }
    case "mel-chromatic": {
      melodyState = { ...melodyState, showChromatic: !melodyState.showChromatic };
      render();
      break;
    }
    case "mel-oct-down": {
      melodyState = { ...melodyState, octaveBase: clamp(melodyState.octaveBase - 1, 2, 5) };
      render();
      break;
    }
    case "mel-oct-up": {
      melodyState = { ...melodyState, octaveBase: clamp(melodyState.octaveBase + 1, 2, 5) };
      render();
      break;
    }
    case "mel-audition-pitch": {
      const pitch = Number(b.dataset.pitch);
      if (Number.isFinite(pitch)) await auditionMelodyPitch(pitch);
      break;
    }
    case "mel-cell": {
      const pitch = Number(b.dataset.pitch);
      const step = Number(b.dataset.step);
      if (Number.isFinite(pitch) && Number.isFinite(step)) {
        const beforeCount = melodyState.notes.length;
        melodyState = toggleMelodyNoteAt(melodyState, pitch, step, 2);
        if (melodyState.notes.length >= beforeCount) void auditionMelodyPitch(pitch);
        render();
      }
      break;
    }
    case "mel-select-note": {
      const noteId = b.dataset.note ?? b.dataset.noteId ?? "";
      const found = melodyState.notes.find((n) => n.id === noteId);
      if (found) {
        melodyState = { ...melodyState, selectedNoteId: found.id, selectedStep: found.startStep };
        void auditionMelodyPitch(found.pitch);
        render();
      }
      break;
    }
    case "mel-select-chord": {
      const step = Number(b.dataset.step);
      if (Number.isFinite(step)) {
        melodyState = { ...melodyState, selectedStep: step, selectedNoteId: null };
        render();
      }
      break;
    }
    case "mel-note-pitch": {
      const noteId = b.dataset.note ?? melodyState.selectedNoteId ?? "";
      const delta = Number(b.dataset.delta);
      if (noteId && Number.isFinite(delta)) {
        melodyState = shiftMelodyNotePitch(melodyState, noteId, delta);
        const updated = melodyState.notes.find((n) => n.id === noteId);
        if (updated) void auditionMelodyPitch(updated.pitch);
        render();
      }
      break;
    }
    case "mel-note-dur":
    case "mel-note-longer":
    case "mel-note-shorter": {
      const noteId = b.dataset.note ?? melodyState.selectedNoteId ?? "";
      const delta =
        a === "mel-note-longer" ? 1 : a === "mel-note-shorter" ? -1 : Number(b.dataset.delta);
      if (noteId && Number.isFinite(delta)) {
        melodyState = resizeMelodyNote(melodyState, noteId, delta);
        render();
      }
      break;
    }
    case "mel-note-del":
    case "mel-note-delete": {
      const noteId = b.dataset.note ?? melodyState.selectedNoteId ?? "";
      if (noteId) {
        melodyState = deleteMelodyNote(melodyState, noteId);
        render();
      }
      break;
    }
    case "mel-undo": {
      melodyState = undoMelody(melodyState);
      render();
      break;
    }
    case "mel-redo": {
      melodyState = redoMelody(melodyState);
      render();
      break;
    }
    case "mel-clear": {
      melodyState = clearMelodyNotes(melodyState);
      render();
      break;
    }
    case "mel-starter": {
      const style = (b.dataset.style ?? "pop-hook") as MelodyStarterStyle;
      const extracted = extractChordBlocksFromProject(project, trackId, clipId, melodyState.stepTicks);
      const generated = generateMelodyStarter(
        style,
        melodyState.key,
        melodyState.mode,
        extracted.blocks,
        Math.max(melodyState.totalSteps, extracted.totalSteps),
        melodyState.octaveBase,
      );
      melodyState = {
        ...melodyState,
        undoStack: [...melodyState.undoStack.slice(-50), melodyState.notes],
        redoStack: [],
        notes: generated,
        selectedNoteId: generated[0]?.id ?? null,
        selectedStep: generated[0]?.startStep ?? 0,
        showChromatic: style === "chromatic-blues" ? true : melodyState.showChromatic,
      };
      render();
      status("Generated " + style + " melody over Studio chords");
      break;
    }
    case "mel-load-example": {
      const ex = MELODY_STUDY_EXAMPLES.find((item) => item.id === b.dataset.example);
      if (!ex) break;
      const parsed = parseProgression(ex.progression);
      change((p) => {
        p.key = ex.key;
        p.mode = ex.mode === "minor" || ex.mode === "dorian" ? "minor" : "major";
        p.tempoMap[0].bpm = clamp(ex.bpm, 40, 220);
      }, "Loaded melody example: " + ex.title);
      draft = ex.progression;
      beats = 4;
      addChords(parsed, true, ex.title);
      melodyState = {
        ...melodyState,
        key: ex.key,
        mode: ex.mode,
        instrument: ex.instrument,
        showChromatic: ex.showChromatic,
        undoStack: [...melodyState.undoStack.slice(-50), melodyState.notes],
        redoStack: [],
        notes: ex.notes.map((n, idx) => ({
          id: "ex_" + ex.id + "_" + idx,
          startStep: n.startStep,
          durationSteps: n.durationSteps,
          pitch: n.pitch,
          velocity: n.velocity,
        })),
        selectedNoteId: "ex_" + ex.id + "_0",
        selectedStep: ex.notes[0]?.startStep ?? 0,
      };
      render();
      status("Loaded example: " + ex.title);
      break;
    }
    case "mel-vis-mode": {
      const m = b.dataset.mode === "guitar" ? "guitar" : "piano";
      melodyState = { ...melodyState, visualizer: m };
      render();
      break;
    }
    case "mel-vis-show": {
      const sh = b.dataset.show;
      if (sh === "melody" || sh === "chords" || sh === "both") {
        melodyState = { ...melodyState, visualizerShow: sh };
        render();
      }
      break;
    }
    case "mel-mod-mode": {
      const m = b.dataset.mode === "pivot" ? "pivot" : "transpose";
      melodyState = { ...melodyState, modulationTransform: m };
      render();
      break;
    }
    case "mel-apply-mod": {
      const options = getCommonKeyChanges(melodyState.key, melodyState.mode);
      const optItem = options.find((o) => o.id === b.dataset.mod);
      if (!optItem) break;
      const shouldTranspose = melodyState.modulationTransform === "transpose" && optItem.semitoneShift !== 0;
      const nextNotes = shouldTranspose
        ? transposeMidiNotes(melodyState.notes, optItem.semitoneShift)
        : melodyState.notes;
      change((p) => {
        p.key = optItem.targetKey;
        p.mode = optItem.targetMode === "minor" || optItem.targetMode === "dorian" || optItem.targetMode === "harmonic-minor" || optItem.targetMode === "phrygian" ? "minor" : "major";
        if (shouldTranspose) {
          for (const tr of p.tracks) {
            for (const c of tr.clips) {
              if (c.kind === "chord") {
                for (const ch of c.chords) {
                  ch.symbol = transposeChord(ch.symbol, optItem.semitoneShift);
                  delete ch.frets;
                }
              }
            }
          }
        }
      }, "Key change: " + optItem.label);
      const selectedClip = clip();
      if (shouldTranspose && selectedClip?.kind === "chord") draft = chordDraft(selectedClip, beats);
      melodyState = {
        ...melodyState,
        key: optItem.targetKey,
        mode: optItem.targetMode,
        undoStack: shouldTranspose ? [...melodyState.undoStack.slice(-50), melodyState.notes] : melodyState.undoStack,
        redoStack: shouldTranspose ? [] : melodyState.redoStack,
        notes: nextNotes,
      };
      render();
      status(
        (shouldTranspose ? "Transposed to " : "Pivoted analysis to ") +
          optItem.targetKey +
          " " +
          optItem.targetMode +
          " (" +
          optItem.label +
          ")",
      );
      break;
    }
    case "mel-commit-studio": {
      if (melodyState.notes.length === 0) {
        status("Add some notes to the Melody grid first.");
        break;
      }
      const extracted = extractChordBlocksFromProject(project, trackId, clipId, melodyState.stepTicks);
      const midiClip = melodyNotesToMidiClip(
        melodyState.notes,
        melodyState.stepTicks,
        Math.max(melodyState.totalSteps, extracted.totalSteps),
        "Melody (" + melodyState.key + " " + melodyState.mode + ")",
      );
      let targetTrackId = "";
      change((p) => {
        // Keep earlier takes and any independently edited Studio clips intact.
        const names = new Set(p.tracks.map((tr) => tr.name));
        let name = "Melody";
        for (let i = 2; names.has(name); i++) name = "Melody " + i;
        const melTrack = makeTrack("midi", p.tracks.length, undefined, {
          name, instrument: melodyState.instrument,
        });
        p.tracks.push(melTrack);
        melTrack.clips.push(midiClip);
        targetTrackId = melTrack.id;
      }, "Sent Melody to Studio track");
      setSelection(targetTrackId, midiClip.id);
      status("Sent " + melodyState.notes.length + " melody notes to Studio track!");
      break;
    }
    case "mel-pull-studio": {
      const activeTr = track();
      const midiTr =
        (activeTr?.kind === "midi" && activeTr.clips.length > 0 ? activeTr : null) ??
        project.tracks.find((tr) => tr.kind === "midi" && /^melody/i.test(tr.name) && tr.clips.length > 0) ??
        project.tracks.find((tr) => tr.kind === "midi" && tr.clips.length > 0);
      const firstClip = midiTr?.clips.find((c) => c.kind === "midi");
      if (!firstClip || firstClip.kind !== "midi") {
        status("No MIDI melody clip found in Studio to pull.");
        break;
      }
      const pulled = midiClipToMelodyNotes(firstClip, melodyState.stepTicks);
      melodyState = {
        ...melodyState,
        instrument: midiTr!.instrument,
        undoStack: [...melodyState.undoStack.slice(-50), melodyState.notes],
        redoStack: [],
        notes: pulled,
        selectedNoteId: pulled[0]?.id ?? null,
        selectedStep: pulled[0]?.startStep ?? 0,
      };
      render();
      status("Pulled " + pulled.length + " notes from " + midiTr!.name);
      break;
    }
  }
}
document.addEventListener("click", (e) => {
  const target = e.target as HTMLElement;
  if (smartSearchOpen && target.id === "smart-search-modal") {
    smartSearchOpen = false;
    stopAudition();
    renderSmartSearchHost();
    return;
  }
  const v = target.closest<HTMLElement>("[data-view]");
  if (v) {
    switchView(v.dataset.view as typeof view);
    return;
  }
  const pad = target.closest<HTMLElement>(".seq-pad");
  if (pad) {
    const lane = pad.dataset.lane ?? "";
    const step = Number(pad.dataset.step);
    const pitch = Number(pad.dataset.pitch);
    if (lane && Number.isInteger(step) && step >= 0 && step < 16) {
      const row = seqGrid[lane] ?? (Array(16).fill(0) as StepValue[]);
      const next = (((row[step] ?? 0) + 1) % 3) as StepValue;
      row[step] = next;
      seqGrid[lane] = row;
      if (next > 0 && Number.isFinite(pitch)) {
        const s = ensureSink();
        void s.resume().then(() => {
          s.schedule(
            { kind: "note", tick: 0, durationTicks: 120, pitch, velocity: next === 2 ? 122 : 96, trackId: "__seq_preview__", instrument: "drums", drum: true, gainDb: -4, pan: 0 },
            s.ctx.currentTime + 0.01,
            0.16,
          );
        }).catch(() => {});
      }
      updatePad(pad, next);
    }
    return;
  }
  const aud = target.closest<HTMLElement>(".seq-lane-label[data-audition]");
  if (aud) {
    const pitch = Number(aud.dataset.audition);
    if (Number.isFinite(pitch)) {
      const s = ensureSink();
      void s.resume().then(() => {
        s.schedule(
          { kind: "note", tick: 0, durationTicks: 120, pitch, velocity: 108, trackId: "__seq_preview__", instrument: "drums", drum: true, gainDb: -4, pan: 0 },
          s.ctx.currentTime + 0.01,
          0.16,
        );
      }).catch(() => {});
    }
    return;
  }
  const arpBtn = target.closest<HTMLButtonElement>("[data-arp-field]");
  if (arpBtn && arpBtn.tagName === "BUTTON") {
    const field = arpBtn.dataset.arpField;
    const val = Number(arpBtn.dataset.value);
    if (field === "rateTicks" && Number.isFinite(val)) {
      arpConfig = { ...arpConfig, rateTicks: val };
      render();
      return;
    }
    if (field === "octaves" && (val === 1 || val === 2)) {
      arpConfig = { ...arpConfig, octaves: val };
      render();
      return;
    }
  }
  const b = target.closest<HTMLElement>("[data-act]");
  if (b) {
    void action(b.dataset.act ?? "", b).catch(fail);
    return;
  }
  const ruler = target.closest<HTMLElement>(".ruler");
  if (ruler) {
    seek(snap(((e.clientX - ruler.getBoundingClientRect().left) / zoom) * PPQ));
    return;
  }
  const lane = target.closest<HTMLElement>(".lane");
  if (lane) {
    setSelection(lane.dataset.track ?? "");
    seek(snap(((e.clientX - lane.getBoundingClientRect().left) / zoom) * PPQ));
    render();
  }
});
let theoryQueryTimer: ReturnType<typeof setTimeout> | undefined;
function filterTheory(input: HTMLInputElement) {
  const layout = document.querySelector<HTMLElement>(".tr-layout");
  if (!layout) return;
  clearTimeout(theoryQueryTimer);
  theoryState.searchQuery = input.value;
  const clear = document.querySelector<HTMLButtonElement>(".tr-btn-clear");
  if (clear) clear.hidden = !input.value.trim();
  layout.inert = true;
  theoryQueryTimer = setTimeout(() => {
    if (!layout.isConnected) return;
    layout.outerHTML = renderTheoryLayout(theoryState);
    syncTheoryButtons();
  }, 100);
}
document.addEventListener("compositionend", (e) => {
  const input = e.target as HTMLInputElement;
  if (input.id === "smart-search-input") scheduleSmartSearch(input, false);
  if (input.id === "tr-search") filterTheory(input);
});
document.addEventListener("input", (e) => {
  const x = e.target as HTMLInputElement;
  if (x.id === "smart-search-input") {
    scheduleSmartSearch(x, (e as InputEvent).isComposing);
    return;
  }
  if (x.id === "sound-browser-search") {
    const selStart = x.selectionStart;
    const selEnd = x.selectionEnd;
    document.querySelector(".sb-grid-scroll")?.scrollTo(0,0);
    soundBrowserState = { ...soundBrowserState, query: x.value };
    render();
    const freshInp = document.getElementById("sound-browser-search") as HTMLInputElement | null;
    if (freshInp) {
      freshInp.focus({ preventScroll: true });
      if (selStart !== null && selEnd !== null) {
        try { freshInp.setSelectionRange(selStart, selEnd); } catch {}
      }
    }
    return;
  }
  if (x.id === "chord-draft") {
    draft = x.value;
    const fresh = document.createElement("div");
    fresh.innerHTML = renderChords();
    for (const id of ["sequence-editor", "chord-preview"])
      $(id).replaceWith(fresh.querySelector("#" + id)!);
  }
  if (x.id === "lesson-search") {
    query = x.value;
    $("catalog").innerHTML = catalog();
  }
  if (x.id === "tr-search") {
    if (!(e as InputEvent).isComposing) filterTheory(x);
    return;
  }
  if (x.id === "tr-chapter-notes") {
    const cid = x.dataset.chapter;
    if (cid) {
      theoryState.chapterNotes[cid] = x.value;
      saveTheoryProgress();
    }
  }
  if (x.id === "lesson-notes") {
    lp(selectedLesson).notes = x.value;
    saveProgress();
  }

  if (x.dataset.mix) {
    const out = x.parentElement?.querySelector("output");
    if (out)
      out.textContent = x.value + (x.dataset.mix === "gainDb" ? " dB" : "");
  }
  if (x.dataset.mixerGain) {
    const tid = x.dataset.mixerGain;
    const out = document.querySelector<HTMLElement>('[data-mixer-gain-out="' + CSS.escape(tid) + '"]');
    if (out) out.textContent = formatGainDb(Number(x.value));
  }
  if (x.dataset.mixerPan) {
    const tid = x.dataset.mixerPan;
    const out = document.querySelector<HTMLElement>('[data-mixer-pan-out="' + CSS.escape(tid) + '"]');
    if (out) out.textContent = formatPan(Number(x.value));
  }
  if (x.id === "seq-swing") {
    seqSwing = Number(x.value);
    const lbl = document.querySelector<HTMLElement>(".seq-swing-value");
    if (lbl) lbl.textContent = seqSwing === 50 ? "50% (Straight)" : seqSwing + "%";
  }
  if (x.dataset.arpField === "gate") {
    arpConfig = { ...arpConfig, gate: Number(x.value) / 100 };
    const out = x.parentElement?.querySelector("output, strong, .arp-gate-value");
    if (out) out.textContent = x.value + "%";
  }
  if (x.dataset.fxKey && x.type === "range") {
    const out = x.closest(".amp-control")?.querySelector("output");
    if (out) out.textContent = formatFxReadout(x.dataset.fxKey as ProFxSliderKey, Number(x.value));
  }
});
document.addEventListener("change", (e) => {
  const x = e.target as HTMLInputElement;
  try {
    if (x.id.startsWith("fet-")) stopAudition();
    if (x.id === "fet-cadence") {
      fetState = updateFetConfig(fetState, { cadenceId: x.value as FetCadenceId });
      render();
      return;
    }
    if (x.id === "fet-fixed-key") {
      fetState = updateFetConfig(fetState, { fixedKey: x.value });
      render();
      return;
    }
    if (x.id === "mel-key") {
      melodyState = { ...melodyState, key: x.value };
      change((p) => { p.key = x.value; }, "Changed key to " + x.value);
      render();
      return;
    }
    if (x.id === "mel-mode") {
      const m = x.value as MelodyMode;
      melodyState = { ...melodyState, mode: m };
      change((p) => { p.mode = (m === "minor" || m === "dorian" || m === "harmonic-minor" || m === "phrygian") ? "minor" : "major"; }, "Changed mode to " + m);
      render();
      return;
    }
    if (x.id === "mel-instrument") {
      melodyState = { ...melodyState, instrument: x.value };
      render();
      return;
    }
    if (x.id === "project-name")
      change((p) => {
        p.name = x.value.trim();
      }, "Renamed project");
    else if (x.id === "bpm")
      change((p) => {
        p.tempoMap[0].bpm = Number(x.value);
      }, "Changed initial tempo");
    else if (x.id === "section")
      editClip(
        (c) => ({ ...c, section: x.value.trim() || undefined }),
        "Named section",
      );
    else if (x.id === "guide") guide = Number(x.value);
    else if (x.id === "duration") {
      const items = parseProgression(draft);
      items[chordIndex] =
        parseChordToken(items[chordIndex]).symbol + ":" + x.value;
      draft = parseProgression(items.join(" ")).join(" ");
      render();
    } else if (x.id === "meter") {
      const [numerator, denominator] = x.value.split("/").map(Number);
      change((p) => {
        p.timeSignatures[0] = { tick: 0, numerator, denominator };
      }, "Changed meter");
    } else if (x.id === "key")
      change((p) => {
        p.key = x.value;
      }, "Changed key palette");
    else if (x.id === "mode")
      change((p) => {
        p.mode = x.value as Mode;
      }, "Changed mode palette");
    else if (x.id === "sevenths") {
      sevenths = x.checked;
      render();
    } else if (x.id === "chord-beats") {
      beats = Number(x.value);
    } else if (x.id === "track-name")
      editTrack(
        trackId,
        (t) => {
          t.name = x.value.trim();
        },
        "Renamed track",
      );
    else if (x.id === "instrument") {
      stopAudition();
      editTrack(
        trackId,
        (t) => {
          t.instrument = x.value;
        },
        "Changed instrument",
      );
    } else if (x.id === "timeline-step") timelineStep = Number(x.value);
    else if (x.id === "clip-track" && clip())
      moveRegion(trackId, x.value, clipId, clip()!.startTick);
    else if (x.id === "clip-start")
      editClip(
        (c) => ({ ...c, startTick: Math.round(Number(x.value) * PPQ) }),
        "Moved clip",
      );
    else if (x.id === "clip-length")
      editClip(
        (c) => resizeClip(c, Math.round(Number(x.value) * PPQ)),
        "Resized clip",
      );
    else if (x.id === "grid") {
      gridStep = Number(x.value);
      page = 0;
      render();
    } else if (x.id === "octave") {
      octave = Number(x.value);
      render();
    } else if (x.id === "velocity") {
      velocity = clamp(Math.round(Number(x.value)), 1, 127);
      x.value = String(velocity);
    } else if (x.id === "note-length") {
      noteSteps = Number(x.value);
    } else if (x.id === "lesson-category") {
      category = x.value;
      render();
    } else if (x.id === "tr-transpose") {
      setTheoryKey(x.value as TransposerKey);
      render();
    } else if (x.id === "tr-instrument") {
      stopAudition();
      theoryState.instrument = x.value as TheoryInstrumentId;
      saveTheoryProgress();
      render();
    } else if (x.id === "tr-speed") {
      stopAudition();
      const sp = Number(x.value);
      theoryState.tempoScale = sp === 0.75 || sp === 1.25 ? sp : 1;
      saveTheoryProgress();
      render();
    } else if (x.dataset.lessonStep !== undefined) {
      const p = lp(selectedLesson),
        i = Number(x.dataset.lessonStep);
      p.done = x.checked
        ? [...new Set([...p.done, i])]
        : p.done.filter((n) => n !== i);
      saveProgress();
      render();
    } else if (x.dataset.mix) {
      const key = x.dataset.mix;
      if (key === "gainDb" || key === "pan")
        editTrack(
          x.dataset.track ?? "",
          (t) => {
            t[key] = Number(x.value);
          },
          "Adjusted mixer",
        );
    } else if (x.dataset.mixerGain) {
      editTrack(
        x.dataset.mixerGain,
        (t) => {
          t.gainDb = Number(x.value);
        },
        "Adjusted mixer gain",
      );
    } else if (x.dataset.mixerPan) {
      editTrack(
        x.dataset.mixerPan,
        (t) => {
          t.pan = Number(x.value);
        },
        "Adjusted mixer pan",
      );
    } else if (x.id === "seq-preset") {
      const id = x.value as BeatPresetId;
      if (id in BEAT_PRESETS) {
        seqPreset = id;
        seqGrid = cloneGrid(BEAT_PRESETS[id]);
        render();
      }
    } else if (x.id === "seq-bars") {
      seqBars = Number(x.value) || 2;
      render();
    } else if (x.id === "seq-swing") {
      seqSwing = Number(x.value) || 50;
      render();
    } else if (x.dataset.arpField === "pattern") {
      arpConfig = { ...arpConfig, pattern: x.value as ArpPattern };
      render();
    } else if (x.dataset.arpField === "instrument") {
      arpConfig = { ...arpConfig, instrument: x.value as ArpInstrument };
      render();
    } else if (x.dataset.arpField === "gate") {
      arpConfig = { ...arpConfig, gate: Number(x.value) / 100 };
      render();
    } else if (x.dataset.fxPresetSelect !== undefined) {
      stopAudition();
      const preset = PRO_FX_PRESETS.find((pr) => pr.id === x.value);
      const tid = x.dataset.track ?? trackId;
      if (x.value === "flat" && tid) {
        editTrack(tid, t => { delete t.fx; }, "Reset track effects");
      } else if (preset && tid) {
        editTrack(tid, (t) => {
          t.fx = { ...preset.values };
        }, "Applied FX preset: " + preset.label);
        status("Applied " + preset.label + " · Unsaved");
      }
    } else if (x.dataset.fxKey) {
      stopAudition();
      const key = x.dataset.fxKey;
      const tid = x.dataset.track ?? trackId;
      if (tid) {
        editTrack(tid, (t) => {
          const next = { ...(t.fx ?? {}) } as Record<string, unknown>;
          if (x.type === "checkbox") next[key] = x.checked;
          else if (key === "amp" || key === "compModel") next[key] = x.value;
          else next[key] = Number(x.value);
          if (key.startsWith("comp")) {
            next.compModel ??= "vca";
            next.compression ??= 100;
          }
          t.fx = next as Track["fx"];
        }, "Adjusted " + key);
      }
    } else if (x.id === "import-file") {
      const file = x.files?.[0];
      if (file)
        void file
          .text()
          .then((s) => {
            const incoming = parseProject(s);
            incoming.id = makeId();
            incoming.name = incoming.name.slice(0, 184) + " (imported)";
            load(incoming, false);
            dirty = true;
            setHeader();
            status("Imported as a new project · Save to keep it");
          })
          .catch(fail);
      x.value = "";
    }
  } catch (err) {
    render();
    fail(err);
  }
});
document.addEventListener("dragstart", (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>(".clip");
  if (!b || !e.dataTransfer) return;
  const t = project.tracks.find((t) => t.id === b.dataset.track),
    c = t?.clips.find((c) => c.id === b.dataset.clip);
  if (!t || !c) return;
  drag = {
    id: c.id,
    track: t.id,
    pointerX: e.clientX,
    offsetTicks: ((e.clientX - b.getBoundingClientRect().left) / zoom) * PPQ,
  };
  e.dataTransfer.effectAllowed = "move";
  e.dataTransfer.setData("text/plain", c.id);
});
function dropLane(e: DragEvent) {
  const lane = (e.target as Element).closest<HTMLElement>(".lane");
  if (!lane || !drag) return;
  const src = project.tracks.find((t) => t.id === drag?.track);
  return src &&
    project.tracks.some(
      (t) => t.id === lane.dataset.track && t.kind === src.kind,
    )
    ? lane
    : undefined;
}
document.addEventListener("dragover", (e) => {
  const lane = dropLane(e);
  if (lane) {
    e.preventDefault();
    lane.classList.add("drop-ok");
    if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
  }
});
document.addEventListener("dragleave", (e) => {
  const lane = (e.target as Element).closest(".lane");
  if (!lane?.contains(e.relatedTarget as Node | null))
    lane?.classList.remove("drop-ok");
});
document.addEventListener("drop", (e) => {
  const lane = dropLane(e);
  if (!drag || !lane) return;
  e.preventDefault();
  const d = drag;
  drag = undefined;
  lane.classList.remove("drop-ok");
  try {
    const start = snap(
      ((e.clientX - lane.getBoundingClientRect().left) / zoom) * PPQ -
        d.offsetTicks,
    );
    moveRegion(d.track, lane.dataset.track!, d.id, start);
  } catch (err) {
    fail(err);
  }
});
document.addEventListener("dragend", () => {
  drag = undefined;
  document
    .querySelectorAll(".drop-ok")
    .forEach((l) => l.classList.remove("drop-ok"));
});
setupRecording({
  project: () => project,
  db,
  tick,
  click: () => click,
  seek,
  stop: () => {
    stopAudition();
    transport?.stop();
    seekTick = 0;
    renderTransport();
  },
  change,
  select: setSelection,
  selectedTrack: track,
  render,
  status,
  sink: () => sink,
});
document.addEventListener("contextmenu", (e) => {
  const el = (e.target as Element).closest<HTMLElement>(".clip");
  if (!el) return;
  e.preventDefault();
  setSelection(el.dataset.track!, el.dataset.clip!);
  render();
  const menu = $("context");
  menu.innerHTML = [
    ["duplicate", "Duplicate"],
    ["split", "Split at playhead"],
    ["trim-start", "Trim start"],
    ["trim-end", "Trim end"],
    ["delete-clip", "Delete"],
  ]
    .map(([a, label]) => button(a, label))
    .join("");
  menu.hidden = false;
  menu.style.left = Math.min(e.clientX, innerWidth - menu.offsetWidth) + "px";
  menu.style.top = Math.min(e.clientY, innerHeight - menu.offsetHeight) + "px";
  menu.querySelector("button")?.focus();
});
document.addEventListener("click", (e) => {
  $("context").hidden = true;
  if (!(e.target as Element).closest("summary"))
    document.querySelector(".menu")?.removeAttribute("open");
});
document.addEventListener("keydown", (e) => {
  if (e.isComposing) return;
  const wedge = (e.target as Element).closest<SVGElement>("g[data-act=tr-cof-key]");
  if (wedge && (e.key === "Enter" || e.key === " ")) {
    e.preventDefault();
    wedge.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    document.querySelector<SVGElement>(`g[data-act=tr-cof-key][data-key="${wedge.dataset.key}"]`)?.focus();
    return;
  }
  if (smartSearchOpen && e.key === "Enter" && (e.target as HTMLElement).id === "smart-search-input") {
    e.preventDefault();
    if (document.querySelector(".ss-body[inert]")) renderSmartSearchHost();
    return;
  }
  if (e.key === "Escape") {
    if (smartSearchOpen) {
      e.preventDefault();
      smartSearchOpen = false;
      stopAudition();
      renderSmartSearchHost();
      return;
    }
    $("context").hidden = true;
    document.querySelector(".menu")?.removeAttribute("open");
  }
  if (document.querySelector("dialog[open]") || e.defaultPrevented) return;
  const target = e.target as HTMLElement,
    mod = e.ctrlKey || e.metaKey,
    key = e.key.toLowerCase();
  if (mod && key === "k") {
    e.preventDefault();
    smartSearchOpen = !smartSearchOpen;
    if (!smartSearchOpen) stopAudition();
    renderSmartSearchHost(smartSearchOpen);
    return;
  }
  if (
    !smartSearchOpen &&
    !mod &&
    !e.altKey &&
    e.key === "/" &&
    !target.matches("input,textarea,select,[contenteditable]")
  ) {
    e.preventDefault();
    smartSearchOpen = true;
    renderSmartSearchHost(true);
    return;
  }
  if (smartSearchOpen) return;
  if (mod && key === "s") {
    e.preventDefault();
    if (target.matches("input:not([type=range]),textarea")) target.blur();
    void save().catch(fail);
    return;
  }
  if (
    target.closest("input,textarea,select,[contenteditable],[data-cell],#gtr-board") ||
    view !== "studio" ||
    e.altKey
  )
    return;
  const a = mod
    ? key === "z"
      ? e.shiftKey
        ? "redo"
        : "undo"
      : key === "d"
        ? "duplicate"
        : ""
    : key === "l"
      ? "loop"
      : key === "r"
        ? "live-rig"
        : key === "t"
          ? "tap-tempo"
          : key === "s"
            ? "split"
            : key === "delete"
              ? "delete-clip"
              : e.code === "Space" && !target.closest("button,summary,a")
                ? "play"
                : "";
  if (a) {
    e.preventDefault();
    void action(a, target).catch(fail);
  }
});
window.addEventListener("beforeunload", (e) => {
  if (dirty) {
    e.preventDefault();
    e.returnValue = "";
  }
});
const sizePanel = (width: number) => {
  document.documentElement.style.setProperty(
    "--side",
    clamp(width, 290, 520) + "px",
  );
  $("resizer")?.setAttribute("aria-valuenow", String(clamp(width, 290, 520)));
};
sizePanel(localGet("pr-panel", 336));
document.addEventListener("pointerdown", (e) => {
  const bar = e.target as HTMLElement;
  if (bar.id !== "resizer") return;
  bar.setPointerCapture(e.pointerId);
  bar.onpointermove = (ev) => sizePanel(innerWidth - ev.clientX - 16);
  bar.onlostpointercapture = () => {
    bar.onpointermove = null;
    localSet("pr-panel", bar.nextElementSibling?.clientWidth);
  };
});
document.addEventListener("keydown", (e) => {
  if (
    (e.target as HTMLElement).id === "resizer" &&
    ["ArrowRight", "ArrowLeft"].includes(e.key)
  ) {
    e.preventDefault();
    sizePanel(
      $("resizer").nextElementSibling!.clientWidth +
        (e.key === "ArrowRight" ? -20 : 20),
    );
  }
});
setInterval(renderTimer, 1000);
const frame = () => {
  if (transport?.state === "playing") renderTransport();
  requestAnimationFrame(frame);
};
render();
requestAnimationFrame(frame);
const last = localGet("pr-last-project", "");
if (last && db)
  void db
    .load(last)
    .then((p) => {
      if (p && !dirty && !stored) load(p);
    })
    .catch(fail);
