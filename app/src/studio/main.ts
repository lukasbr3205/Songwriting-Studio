import { MAX_IR_BYTES, parseWavIr, cabinetIrRawBytes, bumpCabinetIrCacheVersion } from "../audio/cabinetIr.ts";
import { chordDisplay, chordKeyboard, chordWheel } from "./chordDisplay.ts";
import { keyPrefersFlats } from "../theory/chords.ts";
import { encodeWav, mixdown, renderMixdownDetailed, decodeWav } from "../audio/wav.ts";
import { defaultProjectMixer, type AutomationCurve, type AutomationParam, type Effects } from "../storage/project.ts";
import { clampAutomationValue, upsertAutomationPoint } from "../audio/automation.ts";
import { automationEditLimit, trackFallbackValue, AutomationUiState } from "./automationUi.ts";
const pitchName = (p: number) =>
  ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"][p % 12] +
  (Math.floor(p / 12) - 1);
import { rehearse } from "./rehearsal.ts";
import { showStems } from "./stemDialog.ts";
import { createBackup, restoreBackup } from "../storage/backup.ts";
import { mountPitchCoach, stopPitchCoach } from "./pitchCoach.ts";
import { songbook, saveAssignment, songbookSnapshot, lyricPages, renderSongwritingNotebook } from "./songbook.ts";
import { listenForPitch } from "./singBack.ts";
import {
  DEFAULT_LESSON_FILTER,
  HARMONY_BASS_OPTIONS,
  GUITAR_START_VOICING,
  GUITAR_CANDIDATE_VOICINGS,
  PRODUCTION_AB_SCENARIOS,
  loadPracticeLabStore,
  getLessonStates,
  updateLessonState,
  setResumePoint,
  setJumpReturnLesson,
  filterLessons,
  estimateLessonMinutes,
  getLessonPrerequisite,
  getLessonFollowUp,
  getExerciseForLesson,
  createInitialExerciseStates,
  checkMelodyEndingVariation,
  buildMelodyEndingPlayback,
  checkHarmonyBassChange,
  buildHarmonyBassPlayback,
  checkGuitarVoicingChoice,
  buildGuitarStrumPlayback,
  getVoiceTargetMidi,
  buildVoiceChordPlayback,
  checkVoiceChordToneMatch,
  checkLyricsStress,
  buildLyricsBeatPlayback,
  createProductionAbState,
  checkProductionAbChoice,
  buildImportPreview,
  addSavedProjectLink,
  relinkSavedProject,
  renderPathGuide,
  renderLessonStateBadges,
  renderInteractiveExerciseCard,
  renderImportPreviewModal,
  renderSavedLinksSection,
  type LessonFilterState,
  type PracticeImportPreview,
} from "./practiceLab.ts";
import { icon } from "./icons.ts";
import { initTooltips, dismissTooltip } from "./tooltips.ts";
import { demo, parts, backing, guitarTrackFromClip } from "./parts.ts";
import { midi } from "./midi.ts";
import {
  setupRecording, buildRigMonitorChain,
  addTake,
  renderRecordingSetupStrip,
  prepareAudio,
  waveform,
  mixControls,
  isAudioRecordingActive,
} from "./recording.ts";
import { guitarCompareState, guitarPanel, savedGuitarPreview, guitarWorkbenchState, resetGuitarWorkbench, selectGuitarChordIndex, syncGuitarFromClip } from "./guitar.ts";
import { parsePattern, pickNotes } from "./picking.ts";
import { preserveGuitar, parseChordToken } from "./editing.ts";
initTooltips();
document
  .querySelectorAll<HTMLElement>("[data-icon]")
  .forEach((el) => el.insertAdjacentHTML("afterbegin", icon(el.dataset.icon!)));
let dock = "Harmony",
  sidebar = true,
  browserOpen = false,
  loopTools = false,
  guide = 69,
  chordIndex = 0,
  mixerCompact = false,
  mixerShowAutomation = true;
let autoUi: AutomationUiState = { param: "gainDb", selectedIndex: -1, curveMode: "linear" };
function setTrackSend(t: Track, target: "room" | "delay", patch: { level?: number; preFader?: boolean }) {
  const list = [...(t.sends ?? [])];
  const idx = list.findIndex((s) => s.target === target);
  if (idx >= 0) list[idx] = { ...list[idx], ...patch };
  else list.push({ target, level: patch.level ?? 0, preFader: patch.preFader ?? false });
  t.sends = list;
}
function getTrackSendLevel(t: Track, target: "room" | "delay"): number {
  return t.sends?.find((s) => s.target === target)?.level ?? 0;
}
function ensureMixer(p: Project) {
  const def = defaultProjectMixer();
  p.mixer ??= def;
  p.mixer.group ??= def.group;
  p.mixer.room ??= def.room;
  p.mixer.delay ??= def.delay;
  p.mixer.master ??= def.master;
  return p.mixer as Required<NonNullable<Project["mixer"]>>;
}
const fxAbState = new Map<string, { activeB: boolean; savedGainDb: number; savedBypass: boolean }>();
const collapsedPluginIds = new Set<string>();
let focusedPluginId: string | null = null;
let fxViewMode: "rack" | "pedalboard" | "synth" | "sampler" | "vocal" | "wam" = "rack";
const wamGuiController = new WamGuiMountController();
type WamProcessor = NonNullable<ReturnType<WebAudioSink["getWamEffectProcessor"]>>;
interface WamEditor {
  trackId: string;
  instrument: boolean;
  processor: WamProcessor;
  events: AbortController;
  error?: string;
}
let wamEditor: WamEditor | undefined;
let wamSubscriptions: (() => void)[] = [];
let wamRenderQueued = false;
const vocalTraceByTrack = new Map<string, VocalPitchTrace>();

const vocalLastRenderByTrack = new Map<string, string>();
let vocalAnalysisSignal: AbortController | null = null;
let vocalInput: LiveInputSession | undefined;
let vocalOwner = "";
let vocalConsent = "";
let vocalTraceKey = "";
let vocalSelectedFrame: number | null = null;
let vocalPreview: AudioBufferSourceNode | undefined;
let liveModWheel = 0, livePressure = 0;
let vocalMonitorActive = false;
let vocalMicError: { code: "denied" | "input-lost" | "unavailable"; message: string } | null = null;
let samplerSelectedZoneId: string | null = null;
let samplerZoom = 1;
let sampleImport: AbortController | undefined;
let samplerVelocity = 100;
let samplerPreview: { sink: WebAudioSink; handle: unknown } | undefined;
let previewRevision = 0;
const samplerPeaksCache = new Map<string, number[]>();
const samplerClippedAssets = new Set<string>();
const samplerMissingAssets = new Set<string>();
let synthEditorSection: SynthEditorSection = "macros";
let arpPreviewHandles: unknown[] = [];
let synthAuditionHandles: unknown[] = [];
let pedalTunerOpen = false;
let pedalTunerMuted = false;
const pedalTools = new TrackTools();
const trackClipMemory = new ClipMemory();
const liveRackMeters = new LiveRackMeters(trackClipMemory);
let focusedPluginOpenerSelector: string | null = null;
type DeviceCompare = { activeB: boolean; slotA: Record<string, PluginParamValue>; slotB: Record<string, PluginParamValue> };
const deviceComparisons = new Map<string, Map<string, DeviceCompare>>();
function comparisonsFor(tid: string) {
  let slots = deviceComparisons.get(tid);
  if (!slots) deviceComparisons.set(tid, slots = new Map());
  return slots;
}
const rackAbMap = new Map<string, { activeB: boolean; slotA: PluginInstance[]; slotB: PluginInstance[] }>();
let deviceClipboard: DeviceClipboard | null = null;
let dragPluginContext: { trackId: string; fromIndex: number } | null = null;

function restoreFocusAfterRender(selector: string | null): void {
  if (!selector) return;
  queueMicrotask(() => {
    const el = document.querySelector<HTMLElement>(selector);
    if (el && typeof el.focus === "function") el.focus();
  });
}
import {
  addSectionMarker, deleteSectionMarker, duplicateClips,
  loopRange, moveClip, moveClips, rejoinClips, renameClip, renameSectionMarker,
  renameTrack, reorderTrack, setTrackColor, splitClip, swingDrums,
  trimClipLeft, trimClipRight,
} from "./arrange.ts";
import {
  ArrangementCoord, SNAP_OPTIONS, ZOOM_MAX, ZOOM_MIN,
  anchoredZoomScrollLeft, computeRulerBars, fitRangeZoom, isSnapMode,
  snapModeFromLegacy, type SnapMode,
} from "./arrangementCoord.ts";
import {
  LANE_HEIGHTS, TRACK_COLORS, loadArrangePrefs, saveArrangePrefs,
} from "./arrangementPrefs.ts";
import {
  attachTimelineGestures, drawMinimap, paintVisibleWaveforms,
} from "./arrangementView.ts";
import { TapTempo, quantizeMidiClip, humanizeMidiClip, transposeMidiClip } from "./dawTools.ts";
const tapTempo = new TapTempo();
let seqPreset: BeatPresetId = "indie-rock";
let seqGrid: StepGrid = cloneGrid(BEAT_PRESETS[seqPreset]);
let seqBars = 2;
let seqSwing = 50;
let arpConfig: ArpConfig = { ...DEFAULT_ARP_CONFIG };
// Step 04: Piano Roll, Direct-Clip Drum Sequencer, Live Performance & MIDI Capture state
let rollTool: RollTool = "draw";
let rollFoldMode: PitchFoldMode = "chromatic";
let rollHighlightScale = true;
let rollGhostTrackId = "";
let rollSelectedNotes = new Set<number>();
let rollQuantizeState: RollQuantizeState | null = null;
let rollEdgePolicy: ClipEdgePolicy = "clamp";
let rollSnapMode: SnapMode = "1/16";
let seqActiveBar = 0;
let seqFocusLane = "kick";
let seqFocusStep = 0;
const seqMutedPitches = new Set<number>();
let liveOctave = 4;
let liveVelocity = 100;
let liveQwertyEnabled = false;
let liveSustainDown = false;
const liveActivePitches = new Set<number>();
const liveQwertyCodeToPitch = new Map<string, number>();
let midiRecordMode: MidiRecordMode = "new-take";
let midiPunchEnabled = false;
let midiRecordTrackId = "";
let midiRecordTargetClipId = "";
const midiRecorder = new MidiRecorder();
let midiDevices: MidiDeviceInfo[] = [];
let selectedMidiId: string | null = null;
let pendingMidiImport: ParsedMidiFile | null = null;
let lastTransportTickForWrap = 0;
import {
  bindRoll, renderRoll,
  type ClipEdgePolicy, type PitchFoldMode, type RollQuantizeState, type RollTool,
} from "./roll.ts";
import {
  MidiRecorder, WebMidiManager, qwertyPitch, renderLiveKeyboardPanel,
  type MidiDeviceInfo, type MidiRecordMode, type TickClockBridge,
} from "./livePerformance.ts";
import {
  importMidiToProject, parseMidiFile, type ParsedMidiFile,
} from "./midi.ts";
import {
  BEAT_PRESETS,
  cloneGrid,
  updatePad,
  gridFromMidiClip,
  midiClipFromGrid,
  renderStepSequencer,
  applyDrumSwingInClip,
  buildGrooveExampleClip,
  clearDrumBarInClip,
  computeClipBarSpecs,
  copyDrumBarInClip,
  renderMeterAwareSequencer,
  rotateDrumLaneInClip,
  setDrumClipBars,
  toggleDrumStepInClip,
  varyDrumBarInClip,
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
import { isGuitarVoice } from "../audio/guitarVoices.ts";
import { INSTRUMENT_CATALOG, renderInstrumentOptionsHtml, getInstrumentMeta } from "../audio/instrumentBank.ts";
import { ALL_SMART_RECIPES } from "./smartSearch/toneRecipes.ts";
import {
  applyPlanToTrack,
  buildTrackApplyPlan,
  instantiateResolvedDevices,
  resolveRecipeChain,
  saveResolvedChainAsPreset,
  type ApplyMode,
} from "./smartSearch/recipeChain.ts";
import { runSmartSearch, type SearchCategoryFilter, type SmartSearchResponse } from "./smartSearch/engine.ts";
import { formatRecipeParam, renderSmartSearchModal, smartSearchItemKey } from "./smartSearch/ui.ts";
import { type AuditionPhrase } from "./soundBrowser.ts";
import {
  buildDeviceCatalog,
  createInitialDeviceBrowserState,
  evaluateDeviceCompatibility,
  filterDeviceEntries,
  loadDeviceBrowserPrefs,
  recordRecentDeviceId,
  resetDeviceBrowserFilters,
  saveDeviceBrowserPrefs,
  toggleFavoriteDeviceId,
  type DeviceBrowserEntry,
  type DeviceBrowserState,
  type DeviceEffectPreviewMode,
} from "./deviceBrowser.ts";
import { renderDeviceBrowser, type DeviceTrackTarget } from "./deviceBrowserUi.ts";
import { DevicePreviewEngine } from "../audio/devicePreview.ts";
import { defaultPluginRegistry } from "../audio/plugin/index.ts";
import { TrackTools } from "../audio/trackTools.ts";
import { LiveRackMeters } from "./liveRackMeters.ts";
import { ClipMemory } from "../audio/metering.ts";
import { pointerToEq8FreqGain } from "./mixingSuiteUi.ts";
import {
  createInitialMelodyState,
  extractChordBlocksFromProject,
  listChordSectionsFromProject,
  toggleMelodyNoteAt,
  resizeMelodyNote,
  moveMelodyNoteStep,
  shiftMelodyNotePitch,
  deleteMelodyNote,
  clearMelodyNotes,
  undoMelody,
  redoMelody,
  melodyNotesToMidiClip,
  midiClipToMelodyNotes,
  type MelodyBuilderState,
  type MelodyMode,
} from "./melody/melodyState.ts";
import { getCommonKeyChanges, transposeMidiNotes } from "./melody/modulations.ts";
import { generateMelodyStarter, type MelodyStarterStyle } from "./melody/melodyGenerators.ts";
import { MELODY_STUDY_EXAMPLES, renderMelodyBuilderView } from "./melody/melodyView.ts";
import { PRO_FX_PRESETS, formatFxReadout, renderEqResponseSvg, renderProFxRack, type ProFxSliderKey } from "./ampRackUi.ts";
import {
  cloneSynthPatch,
  createDefaultMacros,
  explainSynthMacros,
  MAX_MOD_ROUTES,
  type ModDestination,
  type ModSource,
  type SynthEngineMode,
  type SynthMacroId,
  type SynthPatch,
} from "../audio/synthEngine.ts";
import {
  findSynthPresetById,
  getDefaultSynthPatch,
  harmonicShapePartials,
  loadUserSynthPatches,
  saveUserSynthPatch,
} from "./synthPresets.ts";
import {
  renderSynthPatchEditor,
  renderSynthSpectrumSvg,
  type SynthEditorSection,
} from "./synthPatchUi.ts";
import {
  cloneSamplerPatch,
  computeWaveformPeaks,
  createDemoMultisamplePatch,
  createEmptySamplerPatch,
  decodeAndValidateSampleWav,
  isDemoSampleAssetId,
  synthesizeDemoSamplePcm,
  type SamplerPatch,
} from "../audio/samplerEngine.ts";
import { midiNoteLabel, renderSamplerEditor } from "./samplerUi.ts";
import {
  type VocalPitchTargetMode,
  type VocalPitchTrace,
} from "../audio/vocalPitchEngine.ts";
import {
  createDefaultVocalSuiteSettings,
  generateVocalHarmonyPlan,
  instantiateVocalChainPlugins,
  renderVocalHarmonyOffline,
  VOCAL_CHAIN_PRESETS,
  type HarmonyChordSpan,
  type VocalChainPresetId,
  type VocalHarmonyInterval,
  type VocalSuiteSettings,
} from "../audio/vocalEffectsEngine.ts";
import { LiveInputSession, classifyInputError } from "../audio/liveInput.ts";
import { cropVocal, vocalSource, vocalSends, runVocalJob } from "./vocalTake.ts";
import { updateVocalPlayhead } from "./vocalSuiteUi.ts";
import { renderVocalSuitePanel, type VocalMicOwner } from "./vocalSuiteUi.ts";
import { WAM_ALLOWLIST, WAM_STATE_VERSION, isWamTypeId, resolveAllowlistedWam } from "../audio/wam/wamAllowlist.ts";
import { isWamRuntimeSupported } from "../audio/wam/wamHost.ts";
import { evaluateWamExportPolicy } from "../audio/wam/wamAdapter.ts";
import { renderWamSuiteHtml, WamGuiMountController, type WamParameterView, type WamSlotView, type WamInstrumentView } from "./wamUi.ts";
import {
  addTrackDevice,
  applyDeviceParamsToTrack,
  disableConflictingLegacyFx,
  insertDefinition,
  duplicateTrackDevice,
  formatPluginParamReadout,
  moveTrackDeviceById,
  remapTrackPluginIdsForDuplicate,
  removeTrackDevice,
  reorderTrackDevices,
  resetTrackDevice,
  setTrackDeviceParam,
  toggleTrackDeviceBypass,
  type DeviceClipboard,
} from "./deviceChainUi.ts";
import {
  importPresetJson,
  instantiateRackPreset,
  listDevicePresets,
  listRackPresets,
  saveDevicePreset,
  saveRackPreset,
} from "./pluginPresets.ts";
import {
  checkPluginBudget,
  DRIVE_DEVICE_TYPE_ID,
  DELAY_DEVICE_TYPE_ID,
  clonePluginInstance,
  type PluginInstance,
  type PluginParamValue,
} from "../audio/plugin/index.ts";
import {
  makePluginAutomationParam,
} from "../storage/project.ts";
import { takeAction, resetCompDraft, renderTakeCompPanel, wireTakeCompSwipe } from "./takeComping.ts";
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
import {
  IndexedDbProjectStore,
  classifyStorageError,
  type RecoverySnapshot,
} from "../storage/db.ts";
import {
  AudioOwnerController,
  ProjectWriteQueue,
  buildDiagnosticsReport,
  type SanitizedDiagnosticsReport,
} from "./sessionManager.ts";
import { TempoMap } from "../audio/tempo.ts";
import { Transport } from "../audio/transport.ts";
import { WebAudioSink, samples } from "../audio/webAudioSink.ts";
import { projectEventProvider, projectEndTick } from "../audio/events.ts";
import { lessons } from "./lessons.ts";
import { SessionLibrary, lessonSwitcher } from "./sessionLibrary.ts";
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
  buildMistakenComparisonPlayback,
  buildDegree4ComparisonPlayback,
  loadFetLocalHistory,
  recordFetLocalAttempt,
  resetFetLocalHistory,
  startTargetedReviewSession,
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
  '<button type="button" data-act="' + a + '" ' + attrs + ">" + label + "</button>";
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
let libraryScroll = 0;
let project = demo(),
  view: "studio" | "melody" | "lessons" | "journal" | "ear" = showSessions ? "lessons" : "studio";
let earLab: EarLabState = createInitialEarLabState();
let fetState: FetState = createFetSession();
const quizSessions: Record<string, QuizSessionState> = {};
function getQuizSession(lessonId: string): QuizSessionState {
  if (!quizSessions[lessonId]) {
    quizSessions[lessonId] = createQuizSession(lessonId, getLessonQuiz(lessonId));
  }
  return quizSessions[lessonId];
}
let earPlayingTimer: number | null = null;
function clearEarPlayingVisual() {
  if (earPlayingTimer !== null) {
    window.clearTimeout(earPlayingTimer);
    earPlayingTimer = null;
  }
  document.querySelectorAll<HTMLElement>(".is-playing[data-act]").forEach((el) => {
    el.classList.remove("is-playing");
    el.removeAttribute("aria-busy");
  });
}
function markEarPlaying(triggerEl: HTMLElement | null | undefined, events: readonly PlaybackEvent[]) {
  clearEarPlayingVisual();
  if (!triggerEl || !triggerEl.isConnected) return;
  const totalSec = events.reduce((max, ev) => Math.max(max, ev.offsetSec + Math.max(0.15, ev.durationSec)), 0.45);
  triggerEl.classList.add("is-playing");
  triggerEl.setAttribute("aria-busy", "true");
  earPlayingTimer = window.setTimeout(() => {
    triggerEl.classList.remove("is-playing");
    triggerEl.removeAttribute("aria-busy");
    earPlayingTimer = null;
  }, Math.min(8000, Math.round(totalSec * 1000) + 120));
}
async function playEarEvents(events: readonly PlaybackEvent[], label = "Playing Ear Lab…", triggerEl?: HTMLElement | null) {
  if (transport?.state === "playing") transport.pause();
  stopAudition();
  const ownerToken = audioOwner.claim("audition", () => stopAudition(false));
  const token = auditionToken;
  const sink = ensureSink();
  await sink.resume();
  if (token !== auditionToken || !audioOwner.isCurrent(ownerToken)) return;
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
  markEarPlaying(triggerEl, events);
  status(label);
}
const starredTakes = new Set<string>();
let smartSearchOpen = false;
let searchReturnFocus: HTMLElement | null = null;
let smartSearchQuery = "";
let smartSearchFilter: SearchCategoryFilter = "all";
let smartSearchSelectedKey: string | null = null;
let lastSmartSearchResponse: SmartSearchResponse | null = null;
let smartSearchApplyMode: ApplyMode = "replace";
let smartSearchPreviewPhase: "idle" | "playing" | "dry" | "wet" = "idle";
const smartSearchMacros = new Map<string, [number, number]>();
const deviceCatalog = buildDeviceCatalog();
let devicePreview: DevicePreviewEngine | null = null;
function ensureDevicePreview(): DevicePreviewEngine {
  const mainSink = ensureSink();
  if (!devicePreview) {
    devicePreview = new DevicePreviewEngine(
      mainSink.ctx,
      mainSink.graph.masterInput,
      defaultPluginRegistry,
      {
        onStateChange: (playingId, playingPhase) => {
          if (playingPhase === "idle" && smartSearchPreviewPhase !== "idle") setSearchPreviewPhase("idle");
          if (soundBrowserState.playingId === playingId && soundBrowserState.playingPhase === playingPhase) return;
          soundBrowserState = { ...soundBrowserState, playingId, playingPhase };
          if (view === "studio" && dock === "Sounds") render();
        },
      },
    );
  }
  return devicePreview;
}
function saveSoundPrefs(favorites: readonly string[], recents: readonly string[]) {
  saveDeviceBrowserPrefs({ favorites, recentIds: recents });
}
function recordRecentSound(deviceId: string) {
  const next = recordRecentDeviceId(soundBrowserState.recentIds, deviceId);
  soundBrowserState = { ...soundBrowserState, recentIds: next, selectedId: deviceId };
  saveSoundPrefs(soundBrowserState.favorites, next);
}
function getDeviceBrowserTargetTrack(): Track | undefined {
  if (soundBrowserState.targetTrackId) {
    const explicit = project.tracks.find((t) => t.id === soundBrowserState.targetTrackId);
    if (explicit) return explicit;
  }
  return track();
}
function getDeviceTrackTargets(): DeviceTrackTarget[] {
  return project.tracks.map((t) => ({
    id: t.id,
    name: t.name,
    kind: t.kind,
    instrument: t.instrument,
  }));
}
function applyRackPreset(tid: string, preset: Parameters<typeof instantiateRackPreset>[0]): boolean {
  const current = project.tracks.find(t => t.id === tid);
  if (!current) return false;
  const budget = checkPluginBudget(project.tracks, tid, preset.slots.length - (current.plugins?.length ?? 0));
  if (!budget.ok || preset.slots.length > budget.trackMax) {
    status(!budget.ok ? budget.message : "Preset exceeds the track insert limit.");
    return false;
  }
  if ((current.plugins?.some(d => !insertDefinition(d)) ||
       current.automation?.some(l => l.param.startsWith("plugin:"))) &&
      !confirm("Replace the current rack, including any unavailable devices and insert automation? You can undo this change.")) return false;
  const next = instantiateRackPreset(preset);
  editTrack(tid, t => {
    for (const d of next) if (insertDefinition(d)) disableConflictingLegacyFx(t, d.typeId);
    if (t.automation) t.automation = t.automation.filter(l => !l.param.startsWith("plugin:"));
    t.plugins = next;
  }, `Loaded rack preset ${preset.name}`);
  return true;
}

function confirmInstrumentReplacement(t: Track): boolean {
  const patch = t.wamInstrument ? "WAM instrument" : t.samplerPatch ? "sampler patch" : t.synthPatch ? "synth patch" : null;
  return !patch || confirm(`Replace the ${patch} on “${t.name}”? Cancel to keep it and create a new track instead.`);
}

function selectCatalogInstrument(t: Track, id: string) {
  delete t.wamInstrument;
  t.instrument = id;
  delete t.synthPatch;
  delete t.samplerPatch;
}

function applyDeviceEntryToTrack(entry: DeviceBrowserEntry, targetId?: string | null): boolean {
  const target = (targetId ? project.tracks.find((t) => t.id === targetId) : getDeviceBrowserTargetTrack()) ?? null;
  const compat = evaluateDeviceCompatibility(entry, target?.kind ?? null, target?.name);
  if (!compat.compatible || !target) {
    status(compat.reason ?? "Incompatible destination track.");
    return false;
  }
  if (entry.kind === "effect" && entry.pluginTypeId) {
    const typeId = entry.pluginTypeId;
    const budget = checkPluginBudget(project.tracks, target.id, 1);
    if (!budget.ok) { status(budget.message); return false; }
    recordRecentSound(entry.id);
    editTrack(target.id, (t) => {
      addTrackDevice(t, typeId);
    }, `Added ${entry.label} to ${target.name}`);
    setSelection(target.id);
    status(`Added ${entry.label} to ${target.name} FX chain`);
    return true;
  }
  if (entry.kind === "preset" && entry.presetKind === "fx-preset" && entry.fx) {
    recordRecentSound(entry.id);
    editTrack(target.id, (t) => {
      t.fx = { ...t.fx, ...entry.fx };
    }, `Applied ${entry.label} FX preset`);
    setSelection(target.id);
    status(`Applied ${entry.label} FX preset to ${target.name}`);
    return true;
  }
  if (entry.kind === "preset" && entry.presetKind === "tone-recipe") {
    // Browser buttons, Enter and drop all use the same target and factory settings.
    const recipe = ALL_SMART_RECIPES.find(r => r.id === entry.recipeId);
    if (!recipe) { status("Recipe unavailable.", true); return false; }
    const plan = buildTrackApplyPlan(target, resolveRecipeChain(recipe), "replace", { allTracks: project.tracks });
    if (!plan.compatible || !plan.budgetOk) {
      status(plan.incompatibilityReason ?? plan.budgetReason ?? "Create a new track for this recipe.", true);
      return false;
    }
    if (plan.insertDelta.beforeCount && !confirm(
      `Replace the sound and ${plan.insertDelta.beforeCount} existing inserts on “${target.name}” with “${entry.label}” (${plan.insertDelta.afterCount} inserts)? Cancel to keep this track unchanged.`
    )) return false;
    editTrack(target.id, t => applyPlanToTrack(t, plan), `Applied ${entry.label}`);
    recordRecentSound(entry.id);
    setSelection(target.id);
    status(`Applied ${entry.label} to ${target.name}`);
    return true;
  }
  if (entry.kind === "instrument") {
    if (!confirmInstrumentReplacement(target)) return false;
    recordRecentSound(entry.id);
    const meta = getInstrumentMeta(entry.id);
    change((p) => {
      const t = p.tracks.find((tr) => tr.id === target.id);
      if (t) selectCatalogInstrument(t, meta.id);
    }, `Replaced instrument with ${meta.label}`);
    setSelection(target.id);
    status(`Replaced instrument on ${target.name} with ${meta.label}`);
    return true;
  }
  return false;
}
const _initSbPrefs = loadDeviceBrowserPrefs();
let soundBrowserState: DeviceBrowserState = createInitialDeviceBrowserState(_initSbPrefs);
let melodyState: MelodyBuilderState = createInitialMelodyState(project);
let lastDraftNotes = melodyState.notes;
let melodyPlaying = false;
let melodyTransport: Transport | undefined;
let melodyLoop: {startTick: number; endTick: number} | null = null;
const arrangePrefs = loadArrangePrefs();
let trackId = project.tracks[0].id,
  clipId = project.tracks[0].clips[0]?.id ?? "";
let selectedClipIds = new Set<string>(clipId ? [clipId] : []);
let anchorClipId = clipId;
let laneHeight = arrangePrefs.laneHeight;
let followPlayhead = arrangePrefs.followPlayhead;
let loopPinned = arrangePrefs.loopPinned;
let showMinimap = arrangePrefs.showMinimap;
let snapMode: SnapMode = arrangePrefs.snapMode;
let isAutoScrolling = false;
let contextReturnFocus: HTMLElement | null = null;
let cachedCoordRev = -1;
let cachedCoordZoom = -1;
let cachedCoord: ArrangementCoord | null = null;
let draft = "Dmaj7 Gadd9 Bm7 A",
  beats = 4,
  sevenths = false,
  zoom = arrangePrefs.zoom || clamp(Math.floor((innerWidth - 560) / 32), 18, 50),
  gridStep = 120,
  octave = 4,
  page = 0,
  velocity = 88,
  noteSteps = 1;
let selectedLesson = "",
  category = "All",
  query = "",
  timerEnd = 0,
  timerLesson = "",
  timerPausedRemaining = 0;
let practiceStore = loadPracticeLabStore();
let lessonFilter: LessonFilterState = { ...DEFAULT_LESSON_FILTER };
let exStates = createInitialExerciseStates();
let exShowHint = false;
let pendingImportPreview: PracticeImportPreview | null = null;
let studioReturnLessonId = "";
let fetHistory = loadFetLocalHistory();
let fetSingBackActive = false;
let fetSingBackStatus = "";
let pitchRequest: AbortController | undefined;
let pitchSurface: "lesson" | "ear" | undefined;
let sessionEpoch = 0;
let recoveryBusy = false;
let exerciseLesson = "";
function cancelPitchRequest() {
  if (!pitchRequest) return;
  pitchRequest.abort();
  pitchRequest = undefined;
  pitchSurface = undefined;
  fetSingBackActive = false;
  fetSingBackStatus = "";
}
async function singBack(surface: "lesson" | "ear") {
  const toggleOff = pitchSurface === surface;
  stopAudition();
  if (toggleOff) { render(); return; }
  if (isAudioRecordingActive() || vocalInput || document.querySelector("#record-dialog[open]")) {
    status("Microphone is currently in use by Recording or Vocal Monitor. Stop it first to use Sing-Back.");
    render();
    return;
  }
  if (transport?.state === "playing") transport.pause();
  const request = pitchRequest = new AbortController();
  pitchSurface = surface;
  const lesson = selectedLesson;
  const voice = exStates.voice;
  const target = surface === "lesson" ? getVoiceTargetMidi(voice) : fetState.current.targetMidi;
  if (surface === "ear") {
    fetSingBackActive = true;
    fetSingBackStatus = "Listening for the target pitch…";
  } else {
    exStates.voice = { ...voice, checked: undefined };
  }
  render();
  let matched = false;
  let message = "No sustained match yet. Try again in any comfortable octave.";
  try {
    matched = await listenForPitch(ensureSink().ctx as AudioContext, target, request.signal, text => {
      if (surface === "ear") {
        fetSingBackStatus = text;
        const field = document.querySelector(".fet-sing-status");
        if (field && field.textContent !== text) field.textContent = text;
      } else status(text);
    });
  } catch {
    message = "Microphone unavailable or permission declined. Use the answer buttons instead.";
  }
  if (request.signal.aborted || pitchRequest !== request) return;
  cancelPitchRequest();
  if (surface === "ear") {
    fetSingBackStatus = matched ? "Matched the target in a comfortable octave." : message;
  } else if (lesson === selectedLesson) {
    const checked = matched
      ? checkVoiceChordToneMatch(voice, voice.targetRole, "mic")
      : { passed: false, summary: message, detail: "No penalty. You can also verify by ear." };
    exStates.voice = { ...voice, matchedVia: matched ? "mic" : "", checked };
    if (matched && lesson) practiceStore = updateLessonState(practiceStore, lesson, { practice: true });
    status(checked.summary);
  }
  render();
}
let notebookGroupBy: "project" | "lesson" = "project";
interface UndoFrame { project: Project; trackId: string; clipId: string }
let stored = false,
  dirty = false,
  projectRevision = 0,
  lastSavedRevision = 0,
  lastSavedAt = 0,
  missingAudioCount = 0,
  storageInitError: string | null = null,
  activeRecovery: RecoverySnapshot | null = null,
  undo: UndoFrame[] = [],
  redo: UndoFrame[] = [];
let transport: Transport | undefined,
  sink: WebAudioSink | undefined,
  chordHandles: unknown[] = [],
  auditionHandles: unknown[] = [],
  auditionToken = 0,
  loop = false,
  click = false,
  seekTick = 0,
  starting = false;
const audioOwner = new AudioOwnerController();
let db: IndexedDbProjectStore | undefined;
let writeQueue: ProjectWriteQueue | undefined;
let saveError = false;
let lastDockTab = "Editor";
let drag:
  | { id: string; track: string; projectId: string; pointerX: number; offsetTicks: number }
  | undefined;
const dialogReturnFocus = new WeakMap<HTMLDialogElement, HTMLElement | null>();
function openModal(dlg: HTMLDialogElement) {
  dialogReturnFocus.set(dlg, document.activeElement as HTMLElement | null);
  if (!dlg.dataset.focusBound) {
    dlg.dataset.focusBound = "1";
    dlg.addEventListener("close", () => {
      const prev = dialogReturnFocus.get(dlg);
      dialogReturnFocus.delete(dlg);
      if (prev && prev.isConnected) prev.focus({ preventScroll: true });
    });
  }
  dlg.showModal();
}
function showAppNotice(title: string, detail: string, actionsHtml = "") {
  const el = document.getElementById("app-notice");
  if (!el) return;
  el.innerHTML =
    '<div class="notice-copy"><strong>' + esc(title) + "</strong><span>" + esc(detail) + "</span></div>" +
    '<div class="notice-actions">' + actionsHtml + '<button type="button" data-act="dismiss-notice">Dismiss</button></div>';
  el.hidden = false;
}
function clearAppNotice() {
  const el = document.getElementById("app-notice");
  if (el) { el.hidden = true; el.innerHTML = ""; }
}
function renderRecoveryBanner() {
  const el = document.getElementById("recovery-banner");
  if (!el) return;
  if (!activeRecovery) {
    el.hidden = true;
    el.innerHTML = "";
    return;
  }
  const when = activeRecovery.updatedAt ? new Date(activeRecovery.updatedAt).toLocaleString() : "earlier session";
  el.innerHTML =
    '<div class="notice-copy"><strong>Unsaved edits found from an interrupted session</strong>' +
    "<span>" + esc(activeRecovery.projectName) + " · last local snapshot " + esc(when) + "</span></div>" +
    '<div class="notice-actions">' +
    '<button type="button" data-act="recovery-audition">Audition</button>' +
    '<button type="button" class="primary" data-act="recovery-restore">Restore copy</button>' +
    '<button type="button" data-act="recovery-discard">Discard recovery</button>' +
    "</div>";
  el.hidden = false;
}
function collectDiagnostics(): SanitizedDiagnosticsReport {
  return buildDiagnosticsReport({
    sampleRate: sink ? sink.sampleRate : null,
    audioContextState: sink ? sink.contextState : "uninitialized",
    pendingEvents: (transport?.pendingCount ?? 0) + (melodyTransport?.pendingCount ?? 0),
    audioOwner: audioOwner.owner,
    transportState: transport?.state ?? "stopped",
    activeProjectId: project.id,
    writeState: writeQueue?.state ?? {
      status: storageInitError ? "error" : "idle",
      lastSavedAt,
      lastSavedRevision,
      lastErrorCode: storageInitError ? "unavailable" : null,
      lastErrorMessage: storageInitError,
      recoveryStatus: "idle",
      recoveryUpdatedAt: 0,
      pendingWrites: 0,
    },
    dirty,
    revision: projectRevision,
    missingAudioCount,
    storageAvailable: Boolean(db),
  });
}
function renderDiagnosticsDialog() {
  const body = document.getElementById("diagnostics-body");
  if (!body) return;
  const r = collectDiagnostics();
  const rows: [string, string][] = [
    ["Sample rate", r.sampleRate ? `${r.sampleRate} Hz` : "Not started"],
    ["AudioContext", r.audioContextState],
    ["Audio owner", r.audioOwner],
    ["Transport", r.transportState],
    ["Pending events", String(r.pendingEvents)],
    ["Project ID (short)", r.activeProjectIdShort],
    ["Last write status", r.lastWriteStatus],
    ["Recovery status", r.recoveryStatus],
    ["Revision / Dirty", `r${r.revision} · ${r.dirty ? "unsaved" : "clean"}`],
    ["Missing audio takes", String(r.missingAudioCount)],
  ];
  body.innerHTML =
    '<div class="diag-grid">' +
    rows.map(([k, v]) => `<div class="diag-item"><small>${esc(k)}</small><code>${esc(v)}</code></div>`).join("") +
    "</div>";
}
function scheduleLocalRecovery() {
  if (!writeQueue) return;
  localSet("pr-session-clean-exit", "0");
  localSet("pr-session-active-id", project.id);
  let songbookRaw: string | null = null;
  try { songbookRaw = localStorage.getItem("pr-songbook-v2:" + project.id); } catch { /* ignore */ }
  writeQueue.scheduleRecovery({
    version: 1,
    projectId: project.id,
    projectName: project.name,
    savedAt: lastSavedAt,
    updatedAt: Date.now(),
    revision: projectRevision,
    project: structuredClone(project),
    songbookRaw,
    stars: [...starredTakes],
  });
}
function checkMissingAudio(p: Project) {
  let missing = 0;
  for (const t of p.tracks) {
    if (t.kind !== "audio") continue;
    for (const c of t.clips) {
      if (c.kind === "audio" && !samples.has(c.audioId)) missing++;
    }
  }
  missingAudioCount = missing;
  if (missing > 0) {
    showAppNotice(
      "Missing recorded audio",
      `${missing} audio ${missing === 1 ? "take is" : "takes are"} referenced by this project but missing from browser storage. Arrangement and MIDI still play.`,
      '<button type="button" data-act="restore">Restore .pocket backup</button><button type="button" data-act="export">Export JSON</button>',
    );
  }
}
try {
  db = new IndexedDbProjectStore();
  writeQueue = new ProjectWriteQueue(db, {
    debounceMs: 600,
    onStatus: () => {
      const dlg = document.getElementById("diagnostics-dialog") as HTMLDialogElement | null;
      if (dlg?.open) renderDiagnosticsDialog();
    },
  });
} catch (err) {
  storageInitError = classifyStorageError(err).message;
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
function persistArrangePrefs() {
  saveArrangePrefs({ zoom, snapMode, laneHeight, followPlayhead, loopPinned, showMinimap });
}
function coord(): ArrangementCoord {
  if (cachedCoord && cachedCoordRev === projectRevision && cachedCoordZoom === zoom) return cachedCoord;
  cachedCoord = new ArrangementCoord(project, zoom);
  cachedCoordRev = projectRevision;
  cachedCoordZoom = zoom;
  return cachedCoord;
}
function meter() {
  return coord().meter;
}
function endTick() {
  return projectEndTick(project);
}
function tick() {
  return transport?.positionTick() ?? seekTick;
}
let customLoop: ReturnType<typeof loopRange> | undefined;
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
  return coord().snapTick(t, snapMode);
}
function orderedClips(): { trackId: string; clipId: string }[] {
  const list: { trackId: string; clipId: string }[] = [];
  for (const t of project.tracks) {
    const sorted = [...t.clips].sort((a, b) => a.startTick - b.startTick || a.id.localeCompare(b.id));
    for (const c of sorted) list.push({ trackId: t.id, clipId: c.id });
  }
  return list;
}
function setSelection(tid: string, cid = "", mode: "replace" | "toggle" | "range" = "replace") {
  if (mode === "toggle" && cid) {
    if (selectedClipIds.has(cid)) {
      selectedClipIds.delete(cid);
      if (clipId === cid) {
        const nextId = [...selectedClipIds][0] ?? "";
        clipId = nextId;
        const owner = project.tracks.find((t) => t.clips.some((c) => c.id === nextId));
        if (owner) trackId = owner.id;
      }
    } else {
      selectedClipIds.add(cid);
      trackId = tid;
      clipId = cid;
      anchorClipId = cid;
    }
  } else if (mode === "range" && cid) {
    const all = orderedClips();
    const aIdx = all.findIndex((x) => x.clipId === anchorClipId);
    const bIdx = all.findIndex((x) => x.clipId === cid);
    if (aIdx >= 0 && bIdx >= 0) {
      const [lo, hi] = aIdx <= bIdx ? [aIdx, bIdx] : [bIdx, aIdx];
      selectedClipIds = new Set(all.slice(lo, hi + 1).map((x) => x.clipId));
    } else {
      selectedClipIds = new Set([cid]);
      anchorClipId = cid;
    }
    trackId = tid;
    clipId = cid;
  } else {
    trackId = tid;
    clipId = cid;
    selectedClipIds = cid ? new Set([cid]) : new Set();
    if (cid) anchorClipId = cid;
  }
  page = 0;
  const c = clip();
  if (c?.kind === "chord") {
    beats = c.chords[0]?.durationTicks / PPQ || 4;
    draft = chordDraft(c, beats);
  }
  if (!loopPinned) updateLoop();
  if (fxViewMode === "sampler") void hydrateSamplerTrackAssets(track()).catch(fail);
}
function repairSelection() {
  const existing = new Set(project.tracks.flatMap((t) => t.clips.map((c) => c.id)));
  selectedClipIds = new Set([...selectedClipIds].filter((id) => existing.has(id)));
  if (!track()) {
    trackId = project.tracks[0]?.id ?? "";
    clipId = "";
  }
  if (!clip()) clipId = [...selectedClipIds][0] ?? "";
  if (clipId && !selectedClipIds.has(clipId)) selectedClipIds.add(clipId);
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
  // A running seek immediately schedules the first window. A static reset
  // here would cancel its ramps and tempo changes.
  if (transport?.state !== "playing") sink?.applyAutomationAtTick(project, seekTick);
  renderTransport();
}
function sync(old?: Project) {
  sink?.syncProject(project);
  if (!transport) return;
  if (!old || JSON.stringify(old.tempoMap) !== JSON.stringify(project.tempoMap))
    transport.setTempoMap(new TempoMap(project.tempoMap));
  if (
    !old ||
    JSON.stringify(old.timeSignatures) !==
      JSON.stringify(project.timeSignatures)
  )
    transport.setMeterMap(meter());
  transport.setProvider(((from: number, to: number, chase?: boolean) => projectEventProvider(project)(from, to, chase).filter((ev) => !(ev.kind === "note" && ev.drum && seqMutedPitches.has(ev.pitch)))));
  transport.setEndTick(Math.max(1, endTick()));
  if (!loop && tick() > endTick()) seek(0);
  updateLoop();
}
function clearRackSession() {
  closeWamEditor();
  stopVocalSession();
  vocalConsent = vocalTraceKey = "";
  vocalTraceByTrack.clear();
  vocalLastRenderByTrack.clear();
  vocalMicError = null;
  vocalSelectedFrame = null;
  samplerMissingAssets.clear();
  samplerPeaksCache.clear();
  samplerClippedAssets.clear();
  deviceComparisons.clear();
  rackAbMap.clear();
  collapsedPluginIds.clear();
  fxAbState.clear();
  focusedPluginId = focusedPluginOpenerSelector = null;
  dragPluginContext = null;
}

function replace(
  p: Project,
  message: string,
  opts?: { select?: { trackId?: string; clipId?: string } },
) {
  const checked = parseProject(p);
  const old = project;
  // Compare slots belong to a specific set of inserts. Reordering retains them.
  for (const t of old.tracks) {
    if (!t.plugins?.length && !rackAbMap.has(t.id)) continue;
    const next = checked.tracks.find(other => other.id === t.id);
    if (!next) deviceComparisons.delete(t.id);
    const ids = new Set(next?.plugins?.map(d => d.instanceId));
    if (ids.size !== (t.plugins?.length ?? 0)) rackAbMap.delete(t.id);
    for (const d of t.plugins ?? []) {
      if (ids.has(d.instanceId)) continue;
      rackAbMap.delete(t.id);
      deviceComparisons.get(t.id)?.delete(d.instanceId);
      collapsedPluginIds.delete(d.instanceId);
      if (focusedPluginId === d.instanceId) focusedPluginId = null;
    }
  }
  // Preserve imported chains until an overlapping strip control actually changes.
  for (const t of checked.tracks) {
    if (!t.plugins?.length || !t.fx) continue;
    const before = old.tracks.find(other => other.id === t.id);
    if (!before) continue;
    for (const d of t.plugins) {
      if (!insertDefinition(d)) continue;
      if ((d.typeId === DRIVE_DEVICE_TYPE_ID && t.fx.drive !== before.fx?.drive) ||
          (d.typeId === DELAY_DEVICE_TYPE_ID &&
            (t.fx.delay !== before.fx?.delay || t.fx.delayMix !== before.fx?.delayMix))) {
        disableConflictingLegacyFx(t, d.typeId);
      }
    }
  }
  undo.push({ project: structuredClone(project), trackId, clipId });
  if (undo.length > 80) undo.shift();
  redo = [];
  project = checked;
  projectRevision++;
  dirty = true;
  if (opts?.select) {
    if (opts.select.trackId !== undefined) trackId = opts.select.trackId;
    if (opts.select.clipId !== undefined) clipId = opts.select.clipId;
  }
  repairSelection();
  sync(old);
  scheduleLocalRecovery();
  render();
  status(message + " · Unsaved");
}
function change(
  fn: (p: Project) => void,
  message: string,
  opts?: { select?: { trackId?: string; clipId?: string } },
) {
  const p = structuredClone(project);
  fn(p);
  replace(p, message, opts);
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
  const checked = parseProject(p);
  clearRackSession();
  samplerSelectedZoneId = null;
  sampleImport?.abort();
  releaseAllLiveVoices();
  liveRackMeters.stop();
  trackClipMemory.resetAll();
  pedalTools.reset();
  pedalTunerOpen = pedalTunerMuted = false;
  deviceClipboard = null;
  soundBrowserState = { ...soundBrowserState, targetTrackId: null, abCompare: null };
  sessionEpoch++;
  cachedCoord = null;
  writeQueue?.beginSession();
  drag = undefined;
  audioOwner.release();
  transport?.stop();
  stopAudition(false);
  stored = existing;
  projectRevision = 0;
  lastSavedRevision = 0;
  lastSavedAt = existing ? Date.now() : 0;
  missingAudioCount = 0;
  clearAppNotice();
  resetGuitarWorkbench();
  resetCompDraft();
  starredTakes.clear();
  const favorites = localGet<unknown>("pr-stars-"+checked.id, []);
  if (Array.isArray(favorites)) for (const id of favorites)
    if (typeof id==="string") starredTakes.add(id);
  customLoop = undefined;
  project = checked;
  melodyState = createInitialMelodyState(project);
  lastDraftNotes = melodyState.notes;
  draft = "";
  beats = 4;
  dock = "Harmony";
  undo = [];
  redo = [];
  dirty = false;
  seekTick = 0;
  const restored = project.tracks.find(t => t.clips.some(c => c.kind === "chord" && c.id === project.melodyDraft?.clipId));
  setSelection(restored?.id ?? project.tracks[0]?.id ?? "",
    (restored ? project.melodyDraft?.clipId : project.tracks[0]?.clips[0]?.id) ?? "");
  sync();
  render();
  status("Opened " + project.name);
  if (samples.size || checked.tracks.some(t => t.samplerPatch || t.kind === "audio" || t.fx?.cabIrAssetId) ||
      [checked.mixer?.group, checked.mixer?.room, checked.mixer?.delay, checked.mixer?.master].some(bus => bus?.fx?.cabIrAssetId))
    void prepareAudio(project, db)
      .then(() => {
        if (project.id === checked.id) {
          sink?.syncProject(project);
          checkMissingAudio(project);
          render();
        }
      })
      .catch(fail);
}
function history(back: boolean) {
  const from = back ? undo : redo,
    to = back ? redo : undo;
  const frame = from.pop();
  if (!frame) return;
  to.push({ project: structuredClone(project), trackId, clipId });
  const old = project;
  clearRackSession();
  project = frame.project;
  if (samples.size || project.tracks.some(t => t.samplerPatch || t.kind === "audio")) void prepareAudio(project, db).catch(fail);
  trackId = frame.trackId;
  clipId = frame.clipId;
  projectRevision++;
  if (JSON.stringify(old.melodyDraft) !== JSON.stringify(project.melodyDraft)) {
    melodyState = createInitialMelodyState(project);
    lastDraftNotes = melodyState.notes;
  }
  dirty = true;
  repairSelection();
  const c = clip();
  if (c?.kind === "chord") {
    beats = c.chords[0]?.durationTicks / PPQ || 4;
    draft = chordDraft(c, beats);
  } else {
    draft = "";
  }
  sync(old);
  scheduleLocalRecovery();
  render();
  if (fxViewMode === "sampler") void hydrateSamplerTrackAssets(track()).catch(fail);
  status(back ? "Undo · Unsaved" : "Redo · Unsaved");
}
function historyUrl(fragment: string) {
  window.history.replaceState(window.history.state, "", location.pathname + location.search + fragment);
}
window.addEventListener("hashchange", () => {
  if (location.hash === "#sessions" || (!location.hash && $("session-library"))) {
    showSessions = location.hash === "#sessions";
    selectedLesson = "";
    switchView("lessons");
  }
});
function switchView(v: typeof view) {
  document.querySelector("header.top")?.classList.remove("mobile-nav-open");
  document.getElementById("mobile-menu-btn")?.setAttribute("aria-expanded", "false");
  stopAudition();
  releaseAllLiveVoices();
  if (v==="ear" && transport?.state==="playing") transport.pause();
  view = v;
  render();
  window.scrollTo(0, 0);
  if (v === "journal")
    status(
      "Save this project to reopen its songbook. Entries autosave locally.",
    );
}
function ensureSink(): WebAudioSink {
  if (!sink) sink = new WebAudioSink(new AudioContext());
  return sink;
}
function stopAudition(releaseOwner = true) {
  setSearchPreviewPhase("idle");
  stopVocalPreview();
  previewRevision++;
  samplerPreview?.sink.cancel(samplerPreview.handle);
  samplerPreview = undefined;
  for (const h of [...arpPreviewHandles, ...synthAuditionHandles]) sink?.cancel(h);
  arpPreviewHandles = [];
  synthAuditionHandles = [];
  cancelPitchRequest();
  stopPitchCoach();
  auditionToken++;
  clearEarPlayingVisual();
  melodyPlaying = false;
  const preview = melodyTransport;
  melodyTransport = undefined;
  melodyLoop = null;
  preview?.dispose();
  for (const h of chordHandles) sink?.cancel(h);
  chordHandles = [];
  for (const h of auditionHandles) sink?.cancel(h);
  auditionHandles = [];
  devicePreview?.stop();
  if (soundBrowserState.playingId !== null || soundBrowserState.playingPhase !== "idle") {
    soundBrowserState = { ...soundBrowserState, playingId: null, playingPhase: "idle" };
  }
  if (releaseOwner && (audioOwner.owner === "audition" || audioOwner.owner === "melody")) {
    audioOwner.release();
  }
  // A paused transport keeps its channel graph. Release it before the next
  // preview so changed amp and EQ settings are audible on the same track.
  if (transport?.state !== "playing") sink?.resetTracks();
}
function setSearchPreviewPhase(phase: typeof smartSearchPreviewPhase) {
  smartSearchPreviewPhase = phase;
  const root = document.getElementById("smart-search-host");
  const stop = root?.querySelector<HTMLButtonElement>('[data-act="ss-preview-stop"]');
  if (stop) stop.disabled = phase === "idle";
  for (const [action, state] of [["ss-compare-dry", "dry"], ["ss-audition", "wet"]]) {
    const button = root?.querySelector<HTMLElement>(`.ss-detail-card [data-act="${action}"]`);
    button?.classList.toggle("is-active", phase === state);
    button?.setAttribute("aria-pressed", String(phase === state));
  }
}

function getSmartSearchEntryKeys(resp: SmartSearchResponse): string[] {
  const activeFilter = resp.filter ?? "all";
  const keys: string[] = [];
  if (resp.aiSuggestion && (activeFilter === "all" || activeFilter === "recipe")) {
    keys.push(smartSearchItemKey("ai", "suggested"));
  }
  const visible = activeFilter === "all" ? resp.results : resp.results.filter((item) => item.kind === activeFilter);
  for (const item of visible) {
    keys.push(smartSearchItemKey(item.kind, item.id));
  }
  return keys;
}
function renderSmartSearchHost(focusInput = false, focusSelector?: string) {
  const host = document.getElementById("smart-search-host");
  if (!host) return;
  const activeEl = document.activeElement as HTMLInputElement | null;
  const hadFocus = activeEl?.id === "smart-search-input";
  const selStart = hadFocus ? activeEl.selectionStart : null;
  const selEnd = hadFocus ? activeEl.selectionEnd : null;
  const prevListScroll = smartSearchSelectedKey === null ? 0 : host.querySelector<HTMLElement>(".ss-list-pane")?.scrollTop ?? 0;
  if (!smartSearchOpen) {
    host.innerHTML = "";
    if (searchReturnFocus) {
      (searchReturnFocus.isConnected ? searchReturnFocus : document.querySelector<HTMLElement>(".ss-trigger-btn"))?.focus({preventScroll: true});
      searchReturnFocus = null;
    }
    return;
  }
  const opening = !host.firstElementChild;
  if (opening) searchReturnFocus = activeEl;
  const resp = runSmartSearch(smartSearchQuery, smartSearchFilter);
  lastSmartSearchResponse = resp;
  const entryKeys = getSmartSearchEntryKeys(resp);
  if (!smartSearchSelectedKey || !entryKeys.includes(smartSearchSelectedKey)) {
    smartSearchSelectedKey = entryKeys[0] ?? null;
  }
  const curTrack = track();
  const selectedRecipeId = resp.results.find(item =>
    item.kind === "recipe" && smartSearchItemKey(item.kind, item.id) === smartSearchSelectedKey
  )?.recipe?.id;
  host.innerHTML = renderSmartSearchModal(
    { ...resp, query: smartSearchQuery },
    true,
    curTrack?.name,
    smartSearchSelectedKey,
    curTrack?.kind ?? null,
    {
      activeTrack: curTrack,
      allTracks: project.tracks,
      applyMode: smartSearchApplyMode,
      macroValues: selectedRecipeId ? smartSearchMacros.get(selectedRecipeId) : undefined,
      previewPhase: smartSearchPreviewPhase,
    },
  );
  if (!opening) host.querySelector<HTMLElement>(".ss-dialog")?.style.setProperty("animation", "none");
  const nextList = host.querySelector<HTMLElement>(".ss-list-pane");
  if (nextList && prevListScroll > 0) nextList.scrollTop = prevListScroll;
  if (focusSelector) {
    const el = host.querySelector<HTMLElement>(focusSelector);
    if (el) {
      el.focus({ preventScroll: true });
      el.closest<HTMLElement>(".ss-row")?.scrollIntoView({ block: "nearest" });
      return;
    }
  }
  if (focusInput || hadFocus) {
    const inp = document.getElementById("smart-search-input") as HTMLInputElement | null;
    if (inp) {
      inp.focus({ preventScroll: true });
      if (hadFocus && selStart !== null && selEnd !== null) {
        try { inp.setSelectionRange(selStart, selEnd); } catch {}
      }
    }
  }
}
async function auditionInstrument(
  instrumentId: string,
  fxOverride?: Effects,
  phrase: AuditionPhrase = soundBrowserState.auditionPhrase ?? "arpeggio",
  inserts?: Parameters<DevicePreviewEngine["previewInstrumentId"]>[4],
  phase?: "wet" | "dry",
) {
  stopAudition();
  const token = auditionToken;
  const meta = getInstrumentMeta(instrumentId === "audio" ? "pad-choir" : instrumentId);
  recordRecentSound(meta.id);
  const preview = ensureDevicePreview();
  if (token !== auditionToken) return;
  try {
    const pending = preview.previewInstrumentId(meta.id, fxOverride, phrase, transport?.state === "playing", inserts);
    if (phase) setSearchPreviewPhase(phase);
    await pending;
    if (token === auditionToken) status((phase === "dry" ? "Dry · " : "Auditioning ") + meta.label);
  } catch (err) {
    if (token === auditionToken) {
      stopAudition();
      throw err;
    }
  }
}
async function auditionDeviceEntry(entry: DeviceBrowserEntry) {
  stopAudition();
  const token = auditionToken;
  recordRecentSound(entry.id);
  const preview = ensureDevicePreview();
  if (token !== auditionToken) return;
  await preview.previewEntry(entry, {
    phrase: soundBrowserState.auditionPhrase,
    effectMode: soundBrowserState.effectPreviewMode,
    quietAlongsideTransport: transport?.state === "playing",
  });
  status("Auditioning " + entry.label);
}
async function auditionMelodyPitch(pitch: number) {
  const token = auditionToken;
  const s = ensureSink();
  await s.resume();
  if (token !== auditionToken) return;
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
  const activeClip =
    melodyState.activeHarmonySlot === "B" && melodyState.compareClipId
      ? melodyState.compareClipId
      : (melodyState.sectionClipId ?? clipId);
  const section = extractChordBlocksFromProject(project, melodyState.sectionTrackId ?? trackId, activeClip, melodyState.stepTicks);
  const startTick = section.clipStartTick;
  const source = project.tracks.find(t => t.id === section.trackId);
  const chords = source?.clips.find(c => c.id === section.clipId);
  const melody = makeTrack("midi", 1, undefined, { instrument: melodyState.instrument });
  const notes = melodyNotesToMidiClip(melodyState.notes, melodyState.stepTicks, melodyState.totalSteps);
  notes.startTick = startTick;
  melody.clips.push(notes);
  const harmony = source && chords
    ? { ...source, clips: [chords], solo: false }
    : makeTrack("chord", 0, undefined, { instrument: "piano-felt" });
  if (!chords) harmony.clips.push({
    kind: "chord", id: makeId(), startTick, lengthTicks: notes.lengthTicks,
    chords: section.blocks.map(({symbol, startTick: tick, durationTicks}) => ({symbol, tick, durationTicks})),
  });
  const endTick = startTick + Math.max(chords?.lengthTicks ?? notes.lengthTicks,
    notes.notes.reduce((end, n) => Math.max(end, n.tick + n.durationTicks), 1));
  const player: Transport = new Transport({
    clock: () => s.now(), sink: s, tempoMap: new TempoMap(project.tempoMap),
    meterMap: meter(), provider: projectEventProvider({ ...project, tracks: [harmony, melody] }),
    onStateChange: state => {
      if (state === "stopped" && melodyTransport === player) {
        melodyTransport = undefined;
        melodyPlaying = false;
        render();
      }
    },
  });
  melodyTransport = player;
  melodyLoop = { startTick, endTick };
  player.seek(startTick);
  player.setEndTick(endTick);
  if (melodyState.loop) player.setLoop(melodyLoop);
  player.play();
  melodyPlaying = true;
  render();
}
async function play() {
  if (starting || document.querySelector("#record-dialog[open]")) return;
  if (transport?.state === "playing") {
    transport.pause();
    audioOwner.release("transport");
    status("Paused");
    return;
  }
  starting = true;
  const playProjectId = project.id;
  stopAudition();
  const token = audioOwner.claim("transport", () => {
    if (transport?.state === "playing") transport.pause();
  });
  try {
    if (!transport) {
      const s = ensureSink();
      await s.resume();
      if (!audioOwner.isCurrent(token) || project.id !== playProjectId) return;
      transport = new Transport({
        clock: () => s.ctx.currentTime,
        sink: s,
        tempoMap: new TempoMap(project.tempoMap),
        meterMap: meter(),
        provider: ((from: number, to: number, chase?: boolean) => projectEventProvider(project)(from, to, chase).filter((ev) => !(ev.kind === "note" && ev.drum && seqMutedPitches.has(ev.pitch)))),
        onStateChange: () => renderTransport(),
        onWindowScheduled: (fromTick, toTick, anchorTick, anchorTime) => {
          s.scheduleAutomationWindow(project, new TempoMap(project.tempoMap), fromTick, toTick, anchorTick, anchorTime);
        },
      });
      transport.setEndTick(Math.max(1, endTick()));
      transport.setMetronome(click);
      transport.seek(seekTick);
      updateLoop();
    } else {
      await sink?.resume();
      if (!audioOwner.isCurrent(token) || project.id !== playProjectId) return;
    }
    await prepareAudio(project, db);
    if (!audioOwner.isCurrent(token) || project.id !== playProjectId) return;
    if (document.querySelector("#record-dialog[open]")) return;
    checkMissingAudio(project);
    if (endTick() === 0 && !click)
      throw Error("Add a chord or MIDI clip first, or turn on the metronome.");
    if (loop) {
      const r = selectedRange();
      if (tick() < r.startTick || tick() >= r.endTick) seek(r.startTick);
    } else if (tick() >= endTick() && endTick() > 0) seek(0);
    transport.setEndTick(endTick() > 0 ? endTick() : PPQ * 16);
    const session = project;
    sink?.syncProject(session);
    await sink?.preparePlugins();
    if (!audioOwner.isCurrent(token) || session !== project || document.querySelector("#record-dialog[open]")) return;
    sink?.applyAutomationAtTick(project, tick());
    transport.play();
    status("Playing");
  } finally {
    starting = false;
  }
}
function renderTransport() {
  const trace = fxViewMode === "vocal" && vocalTraceByTrack.get(trackId);
  if (trace) updateVocalPlayhead(document, trace, new TempoMap(project.tempoMap).tickToSeconds(tick()));
  const co = coord();
  const t = tick(),
    b = co.meter.barBeatAt(t);
  const pos =
    String(b.bar).padStart(3, "0") + " : " + String(b.beat).padStart(2, "0");
  if ($("position").textContent !== pos) $("position").textContent = pos;
  const elEl = document.getElementById("elapsed");
  if (elEl) {
    const formatted = co.formatElapsed(t);
    if (elEl.textContent !== formatted) elEl.textContent = formatted;
  }
  const playing = transport?.state === "playing",
    label = playing ? "Pause" : "Play";
  if ($("play").getAttribute("aria-label") !== label) {
    $("play").setAttribute("aria-label", label);
    $("play").innerHTML = icon(playing ? "pause" : "play") + '<span class="btn-label">' + label + "</span>";
    $("play").classList.toggle("is-playing", playing);
  }
  const px = co.tickToPx(t);
  const globalPh = document.getElementById("playhead-global");
  if (globalPh) {
    const maxW = Number(globalPh.dataset.width ?? 0);
    globalPh.hidden = maxW > 0 && px > maxW;
    globalPh.style.transform = `translate3d(${px}px, 0, 0)`;
  }
  if (playing && followPlayhead) {
    const scroller = document.getElementById("timeline-scroll");
    if (scroller) {
      const headW = scroller.querySelector<HTMLElement>(".track-head")?.getBoundingClientRect().width ?? 208;
      const viewW = Math.max(120, scroller.clientWidth - headW);
      if (px > scroller.scrollLeft + viewW * 0.85 || px < scroller.scrollLeft + viewW * 0.05) {
        isAutoScrolling = true;
        scroller.scrollLeft = Math.max(0, px - viewW * 0.2);
        requestAnimationFrame(() => { isAutoScrolling = false; });
      }
    }
  }
  if (showMinimap) {
    const mm = document.getElementById("timeline-minimap") as HTMLCanvasElement | null;
    const scroller = document.getElementById("timeline-scroll");
    if (mm && scroller) {
      const totalTicks = Number(mm.dataset.totalTicks ?? PPQ * 32);
      const r = selectedRange();
      drawMinimap(mm, scroller, project, co, totalTicks, t, { enabled: loop, startTick: r.startTick, endTick: r.endTick });
    }
  }
  // Sync Piano Roll playhead + position chip without re-rendering
  const rollWrap = document.querySelector<HTMLElement>(".roll-wrap");
  if (rollWrap) {
    const c = clip();
    if (c && c.kind === "midi") {
      const pStart = Number(rollWrap.dataset.pageStart ?? 0);
      const pTicks = Number(rollWrap.dataset.pageTicks ?? 1);
      const rel = t - c.startTick;
      const inPage = rel >= pStart && rel <= pStart + pTicks;
      const pct = inPage ? ((rel - pStart) / Math.max(1, pTicks)) * 100 : -1;
      rollWrap.querySelectorAll<HTMLElement>(".roll-playhead").forEach((ph) => {
        ph.hidden = !inPage;
        if (inPage) ph.style.left = `${pct.toFixed(2)}%`;
      });
    }
    const ctxPos = document.querySelector<HTMLElement>(".roll-ctx-pos");
    if (ctxPos) ctxPos.textContent = `${pos} · ${Math.round(new TempoMap(project.tempoMap).bpmAt(t))} BPM`;
  }
  // Lightweight O(1) playback column cue on Drum Sequencer (never rebuilds grid, never announces)
  const seqGrid = document.querySelector<HTMLElement>(".seq-direct .seq-grid");
  if (seqGrid) {
    const dt = activeDrumTarget();
    let activeStep = -1;
    if (playing && dt) {
      const specs = computeClipBarSpecs(dt.clip.startTick, dt.clip.lengthTicks, project.timeSignatures);
      const barIdx = Number(seqGrid.dataset.activeBar ?? seqActiveBar);
      const spec = specs[Math.max(0, Math.min(specs.length - 1, barIdx))];
      if (spec) {
        const rel = t - dt.clip.startTick;
        if (rel >= spec.barStartRelTick && rel < spec.barStartRelTick + spec.barLengthTicks) {
          activeStep = Math.max(0, Math.min(spec.stepsPerBar - 1, Math.floor((rel - spec.barStartRelTick) / spec.stepTicks)));
        }
      }
    }
    const prevStep = Number(seqGrid.dataset.playheadStep ?? -1);
    if (prevStep !== activeStep) {
      if (prevStep >= 0) {
        seqGrid.querySelectorAll<HTMLElement>(`[data-step="${prevStep}"].is-playhead`).forEach((el) => el.classList.remove("is-playhead"));
      }
      if (activeStep >= 0) {
        seqGrid.querySelectorAll<HTMLElement>(`[data-step="${activeStep}"]`).forEach((el) => el.classList.add("is-playhead"));
      }
      seqGrid.dataset.playheadStep = String(activeStep);
    }
  }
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
    project.key + " " + project.mode;
  const savePill = document.getElementById("save-pill");
  if (savePill) {
    const saving = writeQueue?.state.status === "saving";
    const failed = saveError || writeQueue?.state.status === "error";
    savePill.textContent = saving ? "Saving…" : failed ? "Save failed" : dirty ? "Unsaved" : "Saved";
    savePill.dataset.state = saving ? "saving" : failed ? "error" : dirty ? "dirty" : "saved";
  }
  const viewNames: Record<string, string> = {
    studio: "Studio",
    melody: "Melody",
    lessons: "Lessons",
    journal: "Songbook",
    ear: "Ear Lab",
  };
  const mobileActive = document.getElementById("mobile-active-view");
  if (mobileActive) mobileActive.textContent = viewNames[view] ?? "Studio";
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
  const undoBtn = document.querySelector<HTMLButtonElement>('[data-act="undo"]')!;
  const redoBtn = document.querySelector<HTMLButtonElement>('[data-act="redo"]')!;
  undoBtn.disabled = !undo.length;
  redoBtn.disabled = !redo.length;
  if (undoBtn.disabled) undoBtn.setAttribute("aria-describedby", "reason-undo-empty");
  else if (undoBtn.getAttribute("aria-describedby") === "reason-undo-empty") undoBtn.removeAttribute("aria-describedby");
  if (redoBtn.disabled) redoBtn.setAttribute("aria-describedby", "reason-redo-empty");
  else if (redoBtn.getAttribute("aria-describedby") === "reason-redo-empty") redoBtn.removeAttribute("aria-describedby");
  renderTransport();
}

function timelineTotalTicks(): number {
  const m = meter();
  const maxBar = Math.max(
    8,
    m.barBeatAt(Math.max(0, endTick() - 1)).bar + 4,
    m.barBeatAt(tick()).bar + 4,
    ...(project.sections ?? []).map((s) => m.barBeatAt(s.startTick).bar + 4),
  );
  return m.tickOfBar(maxBar + 1);
}

function renderTimeline() {
  const co = coord();
  const totalTicks = timelineTotalTicks();
  const width = Math.max(320, Math.round(co.tickToPx(totalTicks)));
  const rulerBars = computeRulerBars(co, totalTicks);

  const marks = rulerBars
    .map((b) => {
      let html =
        b.showLabel !== false
          ? '<span class="bar-label" style="left:' +
            b.px +
            'px">' +
            b.bar +
            "</span>"
          : '<span class="bar-tick" style="left:' + b.px + 'px"></span>';
      if (b.meterChange) {
        html +=
          '<span class="meter-badge" style="left:' +
          (b.px + 2) +
          'px">' +
          esc(b.meterChange) +
          "</span>";
      }
      for (const bt of b.beats) {
        html += '<span class="beat-tick" style="left:' + bt.px + 'px"></span>';
      }
      if (b.subdivisions) {
        for (const subPx of b.subdivisions) {
          html += '<span class="sub-tick" style="left:' + subPx + 'px"></span>';
        }
      }
      return html;
    })
    .join("");

  const tempoBadges = project.tempoMap
    .filter((tc) => tc.tick < totalTicks)
    .map(
      (tc) =>
        '<span class="tempo-badge" style="left:' +
        co.tickToPx(tc.tick) +
        'px">' +
        Math.round(tc.bpm) +
        " BPM</span>",
    )
    .join("");

  const explicitSections = (project.sections ?? []).map((s) => ({
    id: s.id, name: s.name, startTick: s.startTick, color: s.color, explicit: true,
  }));
  const explicitTicks = new Set(explicitSections.map((s) => s.startTick));
  const derivedSections = project.tracks.flatMap((t) =>
    t.clips
      .filter((c): c is import("../storage/project.ts").ChordClip => c.kind === "chord" && Boolean(c.section) && !explicitTicks.has(c.startTick))
      .map((c) => ({ id: "clip-sec-" + c.id, name: c.section!, startTick: c.startTick, color: t.color, explicit: false })),
  );
  const sectionList = [...explicitSections, ...derivedSections].sort((a, b) => a.startTick - b.startTick);

  const sectionFlags = sectionList
    .filter((s) => s.startTick < totalTicks)
    .map(
      (s) =>
        '<button type="button" class="section-flag" data-act="jump-section"' +
        dat("tick", String(s.startTick)) +
        (s.explicit ? dat("sectionId", s.id) : "") +
        ' style="left:' +
        co.tickToPx(s.startTick) +
        "px" +
        (s.color ? ";--sec-color:" + s.color : "") +
        '" title="Jump to ' +
        esc(s.name) +
        " (Bar " +
        co.meter.barBeatAt(s.startTick).bar +
        ')">' +
        esc(s.name) +
        "</button>",
    )
    .join("");

  const lines = rulerBars
    .map((b) => '<span class="barline" style="left:' + b.px + 'px"></span>')
    .join("");

  const lanes = project.tracks
    .map((t, i) => {
      const selected = t.id === trackId,
        attrs = dat("track", t.id);
      const color = t.color ?? PALETTE[i % PALETTE.length];
      const clips = t.clips
        .map((c) => {
          const isSel = selectedClipIds.has(c.id);
          const label =
            c.name ||
            (c.kind === "chord" ? c.section || "Harmony" : t.name);
          const detail =
            c.kind === "midi"
              ? c.notes.length + "n"
              : c.kind === "chord"
                ? c.chords.length + " ch"
                : c.offsetSeconds > 0
                  ? "+" + c.offsetSeconds.toFixed(1) + "s"
                  : "Audio";
          const visibleNotes = c.kind === "midi" ? c.notes.slice(0, 240) : [];
          const pitches = visibleNotes.map(n => n.pitch);
          const low = pitches.length ? Math.min(...pitches) : 0;
          const pitchRange = Math.max(1, Math.max(low, ...pitches) - low);
          const preview =
            c.kind === "midi"
              ? '<span class="clip-preview" aria-hidden="true">' +
                visibleNotes
                  .map(
                    (n) =>
                      '<i style="left:' +
                      (100 * n.tick) / c.lengthTicks +
                      "%;width:" +
                      Math.max(0.5, (100 * n.durationTicks) / c.lengthTicks) +
                      "%;bottom:" +
                      ((n.pitch - low) / pitchRange) * 80 +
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
                : '<canvas class="clip-wave-canvas waveform"' + dat("clip", c.id) + ' aria-hidden="true"></canvas>';
          const clipLeft = co.tickToPx(c.startTick);
          const clipWidth = Math.max(14, co.tickToPx(c.lengthTicks) - 2);
          const clipKindClass = t.kind === "drum" ? "drum" : c.kind;
          const clipSizeClass = clipWidth < 38 ? " clip--tiny" : clipWidth < 76 ? " clip--narrow" : "";
          return (
            '<div role="button" tabindex="0" class="clip ' +
            clipKindClass +
            clipSizeClass +
            (isSel ? " selected" : "") +
            '" data-act="select-clip"' +
            attrs +
            dat("clip", c.id) +
            ' aria-pressed="' +
            isSel +
            '" style="--clip-color:' +
            color +
            ";left:" +
            clipLeft +
            "px;width:" +
            clipWidth +
            'px" title="' +
            esc(
              label +
                " · " +
                co.formatBarBeat(c.startTick) +
                " (" +
                co.formatLength(c.startTick, c.lengthTicks) +
                ")" +
                (c.kind === "chord"
                  ? " · " + c.chords.map((x) => x.symbol).join(" ")
                  : ""),
            ) +
            '">' +
            '<span class="clip-handle left" aria-hidden="true" title="Drag to trim clip start"></span>' +
            '<span class="clip-head"><span class="clip-title">' +
            esc(label) +
            '</span><small class="clip-meta">' +
            esc(detail) +
            "</small></span>" +
            preview +
            '<span class="clip-handle right" aria-hidden="true" title="Drag to trim clip end"></span>' +
            "</div>"
          );
        })
        .join("");
      const sourceLabel = isGuitarVoice(t.instrument) ? getInstrumentMeta(t.instrument).label : t.instrument;
      return (
        '<div class="track-head ' +
        (selected ? "selected" : "") +
        '"' +
        attrs +
        dat("kind", t.kind) +
        ' style="--track:' +
        color +
        '">' +
        button(
          "select-track",
          '<span class="track-glyph" aria-hidden="true">' +
            icon(t.instrument) +
            '</span><span class="track-id"><span class="track-name">' +
            esc(t.name) +
            '</span><small class="track-source">' +
            esc(sourceLabel) +
            "</small></span>",
          attrs +
            ' aria-label="' +
            esc(t.name + " · " + sourceLabel) +
            '" data-tooltip="' +
            esc(t.name + " (" + sourceLabel + ")") +
            '" title="' +
            esc(t.name + " — " + sourceLabel) +
            '"',
        ) +
        '<div class="track-head-actions">' +
        button(
          "mute",
          "M",
          attrs +
            ' aria-label="Mute ' +
            esc(t.name) +
            '" data-tooltip="Mute ' +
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
            '" data-tooltip="Solo ' +
            esc(t.name) +
            '" aria-pressed="' +
            t.solo +
            '"',
        ) +
        (t.kind === "audio"
          ? button(
              "arm",
              "R",
              attrs +
                ' class="track-arm-btn" aria-label="Arm ' +
                esc(t.name) +
                ' for recording" data-tooltip="Arm ' +
                esc(t.name) +
                ' for recording" aria-pressed="' +
                Boolean(t.armed) +
                '"',
            )
          : '<span class="track-arm-spacer" aria-hidden="true"></span>') +
        button(
          "track-menu",
          icon("more", 16),
          attrs + ' class="track-menu-btn pr-icon-btn" aria-haspopup="menu" aria-expanded="false" aria-controls="context" aria-label="Track options for ' + esc(t.name) + '" data-tooltip="Track options for ' + esc(t.name) + '" data-shortcut="Shift+F10"',
        ) +
        '</div></div><div class="lane' +
        (selected ? " selected" : "") +
        '"' +
        attrs +
        dat("kind", t.kind) +
        ' data-width="' +
        width +
        '" style="--track:' +
        color +
        ";width:" +
        width +
        "px;--beat:" +
        zoom +
        'px">' +
        lines +
        clips +
        "</div>"
      );
    })
    .join("");

  const range = selectedRange();
  const band = loop
    ? '<span class="loop-band" style="left:' +
      co.tickToPx(range.startTick) +
      "px;width:" +
      Math.max(8, co.tickToPx(range.endTick - range.startTick)) +
      'px" title="Drag loop brace or edges to adjust">' +
      '<span class="loop-handle left" aria-hidden="true"></span>' +
      '<span class="loop-handle right" aria-hidden="true"></span>' +
      "</span>"
    : "";

  const tools =
    '<div class="arrange-tools">' +
    button(
      "add-clip",
      "+ Clip",
      track()?.kind === "audio" || !track()
        ? 'disabled aria-describedby="reason-add-clip-audio" data-tooltip="Select a chord, instrument, or drum track to add a clip"'
        : 'data-tooltip="Add a new clip to the selected track"',
    ) +
    '<label>Snap <select id="timeline-step">' +
    SNAP_OPTIONS.map((o) => opt(o.mode, o.shortLabel, o.mode === snapMode)).join("") +
    "</select></label>" +
    '<span class="tool-sep" aria-hidden="true"></span>' +
    button("ranges", icon("loop",15) + " Range", 'aria-pressed="' + loopTools + '"') +
    button("pin-loop", icon("pin",15), 'aria-label="Pin loop" aria-pressed="' + loopPinned + '" title="Keep playback loop fixed when selecting other clips"') +
    button("rehearse", icon("guitar") + " Rehearse", 'title="Loop a chord section with your lyrics and a slower guitar guide"') +
    '<span class="tool-sep" aria-hidden="true"></span>' +
    button("zoom", icon("zoom-out", 16), dat("amount", -8) + ' class="pr-icon-btn" aria-label="Zoom out timeline" data-tooltip="Zoom out" data-shortcut="-"') +
    button("zoom", icon("zoom-in", 16), dat("amount", 8) + ' class="pr-icon-btn" aria-label="Zoom in timeline" data-tooltip="Zoom in" data-shortcut="+"') +
    button("fit-song", icon("fit", 16) + " Fit", 'data-tooltip="Fit entire song" data-shortcut="0"') +
    button("fit-selection", "Sel", (selectedClipIds.size ? 'aria-label="Zoom to selected clips" data-tooltip="Fit selected clip(s)"' : 'disabled aria-label="Zoom to selected clips" aria-describedby="reason-fit-sel-empty" data-tooltip="Select at least one clip to zoom to selection"')) +
    '<span class="segmented" role="group" aria-label="Lane height">' +
    LANE_HEIGHTS.map((lh) =>
      button("lane-height", lh.label, dat("height", String(lh.px)) + ' aria-pressed="' + (Math.abs(laneHeight - lh.px) <= 6) + '" title="' + lh.title + '"'),
    ).join("") +
    "</span>" +
    button("follow-playhead", "Follow", 'aria-pressed="' + followPlayhead + '" title="Follow playhead during playback (yields to manual scroll)"') +
    button("toggle-minimap", "Map", 'aria-pressed="' + showMinimap + '" title="Toggle song overview minimap"') +
    button("add-section", "+ Section", 'title="Add named section marker at playhead"') +
    "</div>" +
    (loopTools
      ? '<div class="arrange-tools"><label>Loop from <input type="number" min="0" step="0.25" id="loop-in" value="' +
        range.startTick / PPQ +
        '"></label>' +
        '<label>to <input type="number" min="0" step="0.25" id="loop-out" value="' +
        range.endTick / PPQ +
        '"></label><span class="meter-note">quarter beats (' +
        co.formatBarBeat(range.startTick) +
        " → " +
        co.formatBarBeat(range.endTick) +
        ")</span>" +
        button("set-loop", "Set loop") +
        button(
          "auto-loop",
          "Follow selection",
          'aria-pressed="' + (!customLoop && !loopPinned) + '"',
        ) +
        "</div>"
      : "");

  const sectionBar = sectionList.length
    ? '<div class="section-bar" role="navigation" aria-label="Song sections">' +
      sectionList
        .map(
          (s) =>
            '<button type="button" class="section-chip" data-act="jump-section"' +
            dat("tick", String(s.startTick)) +
            (s.explicit ? dat("sectionId", s.id) : "") +
            (s.color ? ' style="--sec-color:' + s.color + '"' : "") +
            '><span class="dot"></span>' +
            esc(s.name) +
            '<span class="sec-bar">B' +
            co.meter.barBeatAt(s.startTick).bar +
            "</span></button>",
        )
        .join("") +
      "</div>"
    : "";

  const minimapHtml = showMinimap
    ? '<div class="timeline-minimap-wrap" title="Click or drag to navigate song"><canvas id="timeline-minimap" class="timeline-minimap" data-total-ticks="' +
      totalTicks +
      '"></canvas></div>'
    : "";

  const phX = co.tickToPx(tick());
  const recStripHtml = renderRecordingSetupStrip(project);
  const overviewRow =
    sectionBar || minimapHtml
      ? '<div class="timeline-overview-row">' + sectionBar + minimapHtml + "</div>"
      : "";
  return (
    tools +
    recStripHtml +
    overviewRow +
    '<div class="timeline-scroll" id="timeline-scroll"><div class="timeline" style="--lane-h:' +
    laneHeight +
    'px"><div class="track-head ruler-head"><span>Tracks (' +
    project.tracks.length +
    ')</span></div><div class="ruler" data-width="' +
    width +
    '" style="width:' +
    width +
    'px">' +
    band +
    sectionFlags +
    marks +
    tempoBadges +
    "</div>" +
    lanes +
    '<div class="playhead-global" id="playhead-global" data-width="' +
    width +
    '" style="transform:translate3d(' +
    phX +
    'px,0,0)"></div>' +
    "</div></div>"
  );
}
function selectedHarmony() {
  try {
    const sequence = parseProgression(draft);
    const token = sequence[clamp(chordIndex, 0, sequence.length - 1)];
    return chordDisplay(parseChordToken(token).symbol, keyPrefersFlats(project.key, project.mode));
  } catch {
    return null; // A blank or unfinished draft has no inferred pitches.
  }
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
    button("side", icon("close",16), 'aria-label="Collapse harmony"') +
    '</div><div class="fields">' +
    chordWheel(selectedHarmony()) +
    '<div class="inline key-fields"><label>Key<select id="key">' +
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
    '<div id="chord-preview" class="note-preview" aria-live="polite">' +
    esc(info) +
    "</div>" +
    '<div id="sequence-editor"><div class="sequence" role="group" aria-label="Chord progression slots">' +
    sequence
      .map((tok, i) => {
        const parsed = parseChordToken(tok);
        const sym = parsed.symbol || tok;
        const slashIdx = sym.indexOf("/");
        const symHtml =
          slashIdx > 0
            ? '<span class="chord-pill-root">' + esc(sym.slice(0, slashIdx)) + '</span><span class="chord-pill-bass">' + esc(sym.slice(slashIdx)) + "</span>"
            : '<span class="chord-pill-root">' + esc(sym) + "</span>";
        const pillBeats = parsed.beats ?? beats;
        const labelHtml =
          '<span class="chord-pill-sym">' + symHtml + '</span>' +
          '<span class="chord-pill-beats">' + esc(String(pillBeats)) + "b</span>";
        return button(
          "pick-chord",
          labelHtml,
          dat("index", i) +
            ' aria-pressed="' +
            (chordIndex === i) +
            '" aria-label="Slot ' +
            (i + 1) +
            ": " +
            esc(sym) +
            ", " +
            pillBeats +
            ' beats"',
        );
      })
      .join("") +
    "</div>" +
    (selected
      ? '<div class="inline harmony-slot-bar"><label><span class="harmony-slot-name">' +
        esc(selected.symbol) +
        '</span> Beats<input type="number" min="0.125" step="0.125" max="32" id="duration" value="' +
        (selected.beats ?? beats) +
        '"></label>' +
        button(
          "earlier",
          "‹ Prev",
          'aria-label="Move chord earlier" title="Move chord earlier"' +
            (!chordIndex ? " disabled" : ""),
        ) +
        button(
          "later",
          "Next ›",
          'aria-label="Move chord later" title="Move chord later"' +
            (chordIndex === sequence.length - 1 ? " disabled" : ""),
        ) +
        button("copy-chord", "Dup", 'aria-label="Duplicate chord" title="Duplicate chord"') +
        button("remove-chord", "×", 'aria-label="Remove chord" title="Remove chord"') +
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
  const tIdx = project.tracks.findIndex((x) => x.id === t.id);
  const tColor = t.color ?? PALETTE[Math.max(0, tIdx) % PALETTE.length];
  controls +=
    '<span class="color-swatches" role="group" aria-label="Track color">' +
    TRACK_COLORS.map((hex) =>
      '<button type="button" class="color-swatch" data-act="track-color"' +
      dat("color", hex) +
      ' style="--swatch-color:' + hex + '" aria-label="Track color ' + hex + '" aria-pressed="' + (tColor.toLowerCase() === hex.toLowerCase()) + '"></button>',
    ).join("") +
    "</span>" +
    button("move-track-up", "↑", (tIdx <= 0 ? "disabled " : "") + 'aria-label="Move track up" title="Move track up"') +
    button("move-track-down", "↓", (tIdx >= project.tracks.length - 1 ? "disabled " : "") + 'aria-label="Move track down" title="Move track down"') +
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
  const trackControls = controls;
  const coEd = coord();
  const adjacentRight = t.clips.find((x) => x.id !== c.id && x.startTick === c.startTick + c.lengthTicks && x.kind === c.kind);
  const matching = project.tracks.filter((x) => x.kind === t.kind);
  if (c.kind === "midi") {
    controls =
      '<div class="inline editor-compact-meta">' +
      '<label class="editor-meta-field">Track <input id="track-name" maxlength="200" value="' + esc(t.name) + '"></label>' +
      (t.kind !== "drum"
        ? '<label class="editor-meta-field">Sound <select id="instrument">' +
          renderInstrumentOptionsHtml(t.instrument, false) +
          "</select></label>" +
          button("instrument-preview", icon("play") + " Hear sound", 'title="Preview this instrument through its current effects"')
        : "") +
      '<label class="editor-meta-field">Clip <input id="clip-name" maxlength="80" placeholder="' + esc(t.name) + '" value="' + esc(c.name ?? "") + '"></label>' +
      '<span class="meter-note">' + esc(coEd.formatBarBeat(c.startTick) + " → " + coEd.formatBarBeat(c.startTick + c.lengthTicks)) + "</span>" +
      '<details class="editor-more-actions"><summary>Track &amp; clip tools</summary><div class="editor-more-body">' +
      '<div class="inline">' +
      '<span class="color-swatches" role="group" aria-label="Track color">' +
      TRACK_COLORS.map((hex) =>
        '<button type="button" class="color-swatch" data-act="track-color"' +
        dat("color", hex) +
        ' style="--swatch-color:' + hex + '" aria-label="Track color ' + hex + '" aria-pressed="' + (tColor.toLowerCase() === hex.toLowerCase()) + '"></button>',
      ).join("") +
      "</span>" +
      button("move-track-up", "↑", (tIdx <= 0 ? "disabled " : "") + 'aria-label="Move track up" title="Move track up"') +
      button("move-track-down", "↓", (tIdx >= project.tracks.length - 1 ? "disabled " : "") + 'aria-label="Move track down" title="Move track down"') +
      button("duplicate-track", "Copy track", 'title="Create a muted copy for comparison"') +
      button("delete-track", "Delete track", 'class="danger"') +
      "</div>" +
      '<div class="inline">' +
      '<label>Start (beats) <input title="Offset in quarter-note beats" id="clip-start" type="number" step="0.25" min="0" value="' + c.startTick / PPQ + '"></label>' +
      '<label>Length (beats) <input title="Duration in quarter-note beats" id="clip-length" type="number" min="0.25" step="0.25" value="' + c.lengthTicks / PPQ + '"></label>' +
      button("duplicate", "Duplicate") +
      button("duplicate-new-lane", "Dup → Lane", 'title="Duplicate selection onto a new compatible lane"') +
      (adjacentRight ? button("rejoin-clip", "Rejoin", 'title="Rejoin with the adjacent clip right after this one"') : "") +
      button("delete-clip", "Delete clip", 'class="danger"') +
      button("split", "Split at playhead") +
      button("trim-start", "Trim start", 'title="Remove everything before the playhead in this clip"') +
      button("trim-end", "Trim end", 'title="Remove everything after the playhead in this clip"') +
      (matching.length > 1
        ? '<label>Move to <select id="clip-track">' + matching.map((x) => opt(x.id, x.name, x.id === t.id)).join("") + "</select></label>"
        : "") +
      "</div></div></details>" +
      "</div>";
  } else {
    controls = (c.kind === "chord" ? "" : trackControls) +
      '<div class="inline">' +
      '<label>Clip name <input id="clip-name" maxlength="80" placeholder="' + esc(t.name) + '" value="' + esc(c.name ?? (c.kind === "chord" ? c.section ?? "" : "")) + '"></label>' +
      '<label>Start (beats) <input title="Offset in quarter-note beats" id="clip-start" type="number" step="0.25" min="0" value="' +
      c.startTick / PPQ +
      '"></label><label>Length (beats) <input title="Duration in quarter-note beats" id="clip-length" type="number" min="0.25" step="0.25" value="' +
      c.lengthTicks / PPQ +
      '"></label>' +
      '<span class="meter-note">' + esc(coEd.formatBarBeat(c.startTick) + " → " + coEd.formatBarBeat(c.startTick + c.lengthTicks)) + "</span>" +
      button("duplicate", "Duplicate") +
      button("duplicate-new-lane", "Dup → Lane", 'title="Duplicate selection onto a new compatible lane"') +
      (adjacentRight ? button("rejoin-clip", "Rejoin", 'title="Rejoin with the adjacent clip right after this one"') : "") +
      button("delete-clip", "Delete clip", 'class="danger"') +
      "</div>" +
      '<div class="inline">' +
      button("split", "Split at playhead") +
      button("trim-start", "Trim start", 'title="Remove everything before the playhead in this clip"') +
      button("trim-end", "Trim end", 'title="Remove everything after the playhead in this clip"') +
      (matching.length > 1
        ? '<label>Move to <select id="clip-track">' +
          matching.map((x) => opt(x.id, x.name, x.id === t.id)).join("") +
          "</select></label>"
        : "") +
      "</div>";
  }
  let body = "";
  if (c.kind === "chord") {
    return '<section class="panel chord-editor"><div class="chord-sound">' +
      chordKeyboard(selectedHarmony()) + trackControls + "</div>" +
      '<div class="clip-edit-fields"><div class="heading"><h2>Clip inspector</h2>' +
      '<span class="tag">' + esc(t.name) + '</span></div>' +
      '<label>Section<input id="section" maxlength="80" placeholder="Verse, chorus, bridge…" value="' +
      esc(c.section ?? "") + '"></label>' + controls +
      '<p class="note-preview">' + esc(c.chords.map(ch => ch.symbol + " (" + ch.durationTicks / PPQ + " beats)").join(" · ")) +
      "</p></div></section>";
  }
  if (c.kind === "audio") {
    const takes = project.tracks.filter(
      (t) => t.kind === "audio" && t.clips.length,
    );
    const audioAnchor =
      '<div class="audio-anchor-info">' +
      '<span>Source offset: <strong>' + c.offsetSeconds.toFixed(2) + "s</strong></span>" +
      (c.recordedBpm ? '<span>Recorded @ <strong>' + Math.round(c.recordedBpm) + " BPM</strong> (no stretch)</span>" : "<span>Unstretched audio</span>") +
      (c.sourceDurationSeconds ? '<span>Source len: <strong>' + c.sourceDurationSeconds.toFixed(2) + "s</strong></span>" : "") +
      (c.offsetSeconds > 0 ? button("recover-audio-start", "Recover trimmed start", 'title="Restore trimmed audio back to 0.00s"') : "") +
      "</div>";
    body =
      audioAnchor +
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
    page = clamp(page, 0, Math.max(0, Math.ceil(c.lengthTicks / (gridStep * 16)) - 1));
    const rng = selectedRange();
    body =
      renderRoll({
        step: gridStep,
        snapStep: coord().effectiveSnapTicks(tick(), snapMode) === 1 ? 1 : gridStep,
        page,
        octave,
        velocity,
        length: noteSteps,
        clip: c,
        track: t,
        key: project.key,
        mode: project.mode,
        project,
        playheadTick: tick(),
        loop: { enabled: loop, startTick: rng.startTick, endTick: rng.endTick },
        snapMode: rollSnapMode,
        tool: rollTool,
        foldMode: rollFoldMode,
        highlightScale: rollHighlightScale,
        ghostTrackId: rollGhostTrackId,
        selectedNotes: rollSelectedNotes,
        quantizeState: rollQuantizeState,
        edgePolicy: rollEdgePolicy,
      }) +
      renderLiveKeyboardPanel({
        octave: liveOctave,
        velocity: liveVelocity,
        qwertyEnabled: liveQwertyEnabled,
        sustainDown: liveSustainDown,
        recording: midiRecorder.isRecording,
        recordMode: midiRecordMode,
        punchEnabled: midiPunchEnabled,
        trackName: t.name,
        instrumentName: t.instrument,
        keyName: project.key,
        mode: project.mode,
        midiSupported: WebMidiManager.isSupported(),
        midiConnected: webMidi.connected,
        midiDevices,
        selectedMidiId,
        activePitches: liveActivePitches,
        canRecord: t.kind === "midi" || t.kind === "drum",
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
  return renderMixerConsole(project, trackId, {
    compact: mixerCompact,
    showAutomation: mixerShowAutomation,
    automationState: autoUi,
  }) + (selected
    ? '<details class="mixer-selected-details"><summary>Quick strip controls · ' + esc(selected.name) + '</summary>' + mixControls(selected) + '</details>'
    : '');
}
function activeDrumTarget(): { track: Track; clip: MidiClip } | null {
  const tr = (track()?.kind === "drum" ? track() : undefined) ?? project.tracks.find((x) => x.kind === "drum");
  if (!tr) return null;
  const c =
    tr.clips.find((x): x is MidiClip => x.id === clipId && x.kind === "midi") ??
    tr.clips.find((x): x is MidiClip => x.kind === "midi");
  if (!c) return null;
  return { track: tr, clip: c };
}
function renderBeats() {
  const target = activeDrumTarget();
  return renderMeterAwareSequencer({
    clip: target?.clip ?? null,
    trackName: target?.track.name ?? "Drums",
    timeSignatures: project.timeSignatures,
    activeBar: seqActiveBar,
    swing: seqSwing,
    mutedPitches: seqMutedPitches,
    focusLane: seqFocusLane,
    focusStep: seqFocusStep,
  });
}
function renderArp() {
  const sel = clip();
  const curTr = track();
  const chordTrack =
    sel?.kind === "chord"
      ? curTr
      : project.tracks.find((tr) => tr.kind === "chord" && tr.clips.length > 0);
  const canReplace = !!curTr && curTr.kind === "midi";
  return renderArpPanel(arpConfig, chordTrack?.name, {
    targetTrackName: canReplace ? curTr.name : undefined,
    canReplace,
  });
}
function renderStudio() {
  const selected = clip();
  const tabGroups = [
    ["Editor", "Beats", "Arp", "Guitar", "Backing"],
    ["Sounds", "FX Rack", "Mixer"],
    ["Takes"],
  ];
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
  const browserRail = browserOpen
    ? '<aside id="studio-browser" class="studio-browser" aria-label="Studio browser">' +
      '<div class="browser-head"><h2>Browser</h2>' +
      button("toggle-browser", "×", 'class="icon-btn" aria-label="Close browser"') +
      "</div>" +
      '<div class="browser-group"><small>Tools</small>' +
      ["Sounds", "Guitar", "FX Rack", "Mixer", "Takes", "Beats", "Arp", "Backing"]
        .map((x) =>
          button(
            "dock",
            x,
            dat("name", x) + ' class="browser-item' + (dock === x ? " active" : "") + '"',
          ),
        )
        .join("") +
      "</div>" +
      '<div class="browser-group"><small>Quick actions</small>' +
      button("ss-open", "Search (⌘K)", 'class="browser-item"') +
      button("reset-layout", "Reset layout", 'class="browser-item"') +
      "</div></aside>"
    : "";
  const dockH = parseInt(document.documentElement.style.getPropertyValue("--dock-h")) || 248;
  return (
    '<div class="workspace ' +
    (sidebar ? "" : "wide ") +
    (browserOpen ? "has-browser" : "") +
    '">' +
    browserRail +
    '<div class="stack"><section class="panel arrangement"><div class="heading">' +
    '<div class="heading-left">' +
    button("toggle-browser", icon("browser",16), 'aria-label="Browser" data-tooltip="Browser" class="browser-toggle" aria-expanded="' + String(browserOpen) + '" aria-controls="studio-browser"') +
    '<h1>Arrangement</h1>' +
    (sidebar ? button("jump-harmony", "Harmony " + icon("chevron-down",14), 'class="jump-harmony"') : "") +
    '</div><div class="actions">' +
    button("add-track-menu", "+ Track " + icon("chevron-down",14), 'class="add-track-chooser primary" aria-haspopup="menu" aria-expanded="false" aria-controls="context" title="Add an instrument, drum, or chord track"') +
    button("live-rig", icon("audio",15) + " Audio Input", 'class="daw-rig-launch" title="Plug in Guitar or Mic &amp; Record (R)"') +
    button("import-sound", icon("import",15) + " Import WAV", 'title="Import a local WAV or audio file onto a new track"') +
    (sidebar ? "" : button("side", "Harmony")) +
    "</div></div>" +
    (studioReturnLessonId
      ? (() => {
          const rl = lessons.find((x) => x.id === studioReturnLessonId);
          return rl
            ? '<div class="pl-studio-return" role="region" aria-label="Lesson return bar"><span>Practicing lesson: <strong>' +
                esc(rl.title) +
                '</strong></span><div>' +
                button("pl-back-to-lesson", "← Back to lesson", dat("lesson", rl.id) + ' class="primary"') +
                " " +
                button("pl-dismiss-return", "Dismiss") +
                "</div></div>"
            : "";
        })()
      : "") +
    renderTimeline() +
    "</section>" +
    (dock
      ? '<div id="dock-resizer" role="separator" aria-orientation="horizontal" aria-valuemin="180" aria-valuemax="520" aria-valuenow="' +
        dockH +
        '" aria-label="Bottom editor height" tabindex="0"></div>'
      : "") +
    '<section class="panel dock' +
    (dock ? "" : " is-collapsed") +
    '"><div class="tabs" role="tablist" aria-label="Studio lower dock">' +
    tabGroups
      .map((grp) =>
        grp
          .map((x) =>
            button(
              "dock",
              x,
              dat("name", x) +
                ' role="tab" aria-selected="' +
                String(dock === x) +
                '" aria-pressed="' +
                String(dock === x) +
                '"',
            ),
          )
          .join(""),
      )
      .join('<span class="dock-tab-sep" aria-hidden="true"></span>') +
    (dock
      ? button(
          "dock-size",
          dockH >= 400 ? "Normal" : "Tall",
          ' class="dock-size-btn" aria-pressed="' +
            String(dockH >= 400) +
            '" title="Toggle taller dock height for Mixer and FX Rack" aria-label="' +
            (dockH >= 400 ? "Restore normal dock height" : "Expand dock height") +
            '"',
        )
      : "") +
    button(
      "dock",
      dock ? "Collapse" : "Expand",
      dat("name", dock ? "" : lastDockTab || "Editor") +
        ' class="dock-collapse-btn" aria-expanded="' +
        String(Boolean(dock)) +
        '" aria-label="' +
        (dock ? "Collapse bottom dock" : "Expand bottom dock") +
        '"',
    ) +
    "</div>" +
    (dock === "Editor"
      ? renderEditor()
      : dock === "Sounds"
        ? renderDeviceBrowser(deviceCatalog.entries, deviceCatalog.stats, soundBrowserState, getDeviceTrackTargets(), track()?.id ?? null).html
        : dock === "Beats"
        ? renderBeats()
        : dock === "Arp"
          ? renderArp()
          : dock === "Mixer"
            ? renderMixer()
            : dock === "FX Rack"
              ? (track() ? renderProFxRack(track()!.id, track()!.name, { ...track()!.fx }, track()!.kind !== "audio" && track()!.kind !== "drum", Boolean(fxAbState.get(track()!.id)?.activeB), track()!.plugins, {
                  stripBypassed: track()!.fxBypass,
                  collapsedIds: collapsedPluginIds,
                  focusedInstanceId: focusedPluginId,
                  deviceAbActive: new Set([...comparisonsFor(track()!.id).entries()].filter(([, v]) => v.activeB).map(([k]) => k)),
                  rackAbActive: Boolean(rackAbMap.get(track()!.id)?.activeB),
                  clipboard: deviceClipboard,
                  budget: checkPluginBudget(project.tracks, track()!.id, 0),
                  viewMode: fxViewMode,
                  synthHtml: fxViewMode === "synth" && track() ? (() => {
                    const tr = track()!;
                    if (tr.kind === "audio" || tr.kind === "drum") {
                      return `<section class="synth-editor synth-empty-state" data-synth-editor data-track="${esc(tr.id)}"><p>The Synth Patch Editor works on MIDI and Chord tracks.</p><div class="synth-toolbar-actions"><button type="button" class="synth-btn synth-btn-primary" data-act="synth-create-track">+ New Synth Track</button></div></section>`;
                    }
                    const patch = tr.synthPatch ?? getDefaultSynthPatch();
                    return renderSynthPatchEditor({
                      trackId: tr.id,
                      trackName: tr.name,
                      patch,
                      section: synthEditorSection,
                      attached: Boolean(tr.synthPatch),
                      userPatches: loadUserSynthPatches(),
                      otherMidiTracks: project.tracks.filter((x) => x.id !== tr.id && (x.kind === "midi" || x.kind === "chord")).map((x) => ({ id: x.id, name: x.name })),
                    });
                  })() : undefined,
                  samplerHtml: fxViewMode === "sampler" && track() ? (() => {
                    const tr = track()!;
                    if (tr.kind === "audio" || tr.kind === "drum") {
                      return `<section class="sampler-editor" data-sampler-editor data-track="${esc(tr.id)}"><p>The Local Sampler works on MIDI and Chord tracks.</p><div class="synth-toolbar-actions"><button type="button" class="synth-btn synth-btn-primary" data-act="sampler-create-track">+ New Sampler Track</button></div></section>`;
                    }
                    const patch = tr.samplerPatch ?? createEmptySamplerPatch();
                    const activeZ = patch.zones.find((z) => z.id === samplerSelectedZoneId) ?? patch.zones[0] ?? null;
                    let activePeaks: number[] = [];
                    if (activeZ) {
                      const cached = samplerPeaksCache.get(activeZ.assetId);
                      if (cached) {
                        activePeaks = cached;
                      } else if (isDemoSampleAssetId(activeZ.assetId)) {
                        const pcm = synthesizeDemoSamplePcm(activeZ.assetId);
                        activePeaks = computeWaveformPeaks(pcm, 2048);
                        samplerPeaksCache.set(activeZ.assetId, activePeaks);
                      }
                    }
                    const missingIds = new Set<string>();
                    for (const z of patch.zones) {
                      if (!isDemoSampleAssetId(z.assetId) && samplerMissingAssets.has(z.assetId)) {
                        missingIds.add(z.assetId);
                      }
                    }
                    const peaksByAssetId: Record<string, readonly number[]> = {};
                    if (activeZ && activePeaks.length > 0) peaksByAssetId[activeZ.assetId] = activePeaks;
                    return renderSamplerEditor({
                      trackId: tr.id,
                      trackName: tr.name,
                      patch,
                      selectedZoneId: activeZ?.id ?? null,
                      peaksByAssetId,
                      zoom: samplerZoom,
                      velocity: samplerVelocity,
                      missingAssetIds: missingIds,
                      clippedAssetIds: samplerClippedAssets,
                    });
                  })() : undefined,
                  vocalHtml: fxViewMode === "vocal" && track() ? (() => {
                    const tr = track()!;
                    const rawClip = vocalSource(tr, clipId);
                    const vs = vocalSettings(tr);
                    const trace = vocalTraceKey === traceKey(tr) ? vocalTraceByTrack.get(tr.id) : undefined;
                    const micOwner: VocalMicOwner = isAudioRecordingActive()
                      ? "recording"
                      : pitchRequest
                        ? "sing-back"
                        : vocalInput
                          ? "vocal-monitor"
                          : "none";
                    return renderVocalSuitePanel({
                      trackId: tr.id,
                      trackName: tr.name,
                      keyRegions: project.tracks.flatMap(t => t.clips.filter(c => c.kind === "chord").map(c => ({
                        id: c.id, label: (c.section || c.name || t.name) + " · bar " + meter().barBeatAt(c.startTick).bar,
                        key: c.vocalKey && c.vocalKey.root + " " + c.vocalKey.mode,
                      }))),
                      rawTakeId: rawClip?.kind === "audio" ? rawClip.audioId : null,
                      clipOptions: tr.clips.filter(c => c.kind === "audio" && !c.discarded).map((c, i) =>
                        ({ id: c.id, label: (c.name || "Clip " + (i+1)) + " · " + new TempoMap(project.tempoMap).tickToSeconds(c.startTick).toFixed(2) + " s", selected: c.id === rawClip?.id })),
                      settings: { ...vs, micConsentGranted: vocalConsent === tr.id, monitoringEnabled: vocalMonitorActive },
                      trace: trace ?? null,
                      harmonyPlan: trace ? generateVocalHarmonyPlan(trace, project.key, project.mode, collectProjectChordSpans(), vs.harmony) : null,
                      playheadSec: new TempoMap(project.tempoMap).tickToSeconds(transport?.positionTick() ?? 0),
                      projectKey: project.key,
                      projectMode: project.mode,
                      micOwner,
                      micError: vocalMicError,
                      selectedFrameIndex: vocalSelectedFrame,
                      lastRenderSummary: vocalLastRenderByTrack.get(tr.id) ?? null,
                    });
                  })() : undefined,
                  wamHtml: fxViewMode === "wam" && track() ? (() => {
                    const tr = track()!;
                    const activeCtx = sink?.ctx ?? null;
                    const runtimeCheck = isWamRuntimeSupported(activeCtx);
                    const wamRuntimeOk = activeCtx ? runtimeCheck.supported : (typeof AudioWorkletNode !== "undefined" && typeof AudioContext !== "undefined" && "audioWorklet" in AudioContext.prototype);
                    const wamRuntimeReason = activeCtx ? runtimeCheck.reason : (!wamRuntimeOk ? "AudioWorklet is not supported in this browser." : undefined);
                    const catalog = WAM_ALLOWLIST.map((entry) => ({
                      typeId: entry.typeId,
                      name: entry.name,
                      vendor: entry.vendor,
                      description: "Insert a gain effect or play a velocity-sensitive synth. Edit gain in the WAM panel or draw an insert gain lane in Mixer.",
                      version: entry.version,
                      license: entry.license,
                      capabilities: [
                        ...(entry.supportsEffect ? ["effect" as const] : []),
                        ...(entry.supportsInstrument ? ["instrument" as const] : []),
                        ...(entry.supportsMidi ? ["midi" as const] : []),
                        ...(entry.supportsGui ? ["gui" as const] : []),
                        ...(entry.offlineCapable ? ["offline" as const] : []),
                      ],
                      supportsEffect: entry.supportsEffect,
                      supportsInstrument: entry.supportsInstrument,
                      supportsMidi: entry.supportsMidi,
                      hasGui: entry.supportsGui,
                      offlineCapable: entry.offlineCapable,
                    }));
                    const mapWamParams = (
                      savedParams: Record<string, number | boolean | string>,
                      proc: ReturnType<WebAudioSink["getWamEffectProcessor"]>,
                    ): WamParameterView[] => {
                      if (proc) wamSubscriptions.push(proc.onStatusChange(queueWamRender));
                      const live = proc?.getStatus().parameters ?? [];
                      if (live.length > 0) {
                        return live.map((lp) => ({
                          id: lp.id,
                          label: lp.label,
                          type: lp.type === "boolean" ? "boolean" : lp.type === "choice" ? "enum" : "number",
                          value: savedParams[lp.id] ?? lp.value,
                          defaultValue: lp.defaultValue,
                          min: lp.minValue,
                          max: lp.maxValue,
                          step: lp.type === "int" ? 1 : 0.01,
                          unit: lp.units,
                          enumValues: lp.choices?.map((c, i) => ({ value: String(i), label: c })),
                        }));
                      }
                      return [];
                    };
                    const wi = tr.wamInstrument;
                    let wamInstrumentView: WamInstrumentView | null = null;
                    if (wi && wi.enabled) {
                      const allow = resolveAllowlistedWam(wi.typeId, wi.stateVersion);
                      const proc = sink?.getWamInstrumentProcessor(tr.id) ?? null;
                      const st = proc?.getStatus();
                      const missing = !allow;
                      wamInstrumentView = {
                        instanceId: wi.instanceId,
                        typeId: wi.typeId,
                        name: allow?.name ?? wi.label ?? wi.typeId,
                        vendor: allow?.vendor,
                        version: allow?.version,
                        status: missing ? "unavailable" : !wamRuntimeOk ? "unavailable" : (st?.status ?? "idle"),
                        guiOpen: wamEditor?.processor === proc,
                        missing,
                        unallowlisted: missing,
                        errorMessage: missing ? `No approved module for saved state version ${wi.stateVersion}.` : st?.error ?? wamRuntimeReason,
                        offlineCapable: allow?.offlineCapable ?? false,
                        hasGui: allow?.supportsGui ?? false,
                        parameters: missing ? [] : mapWamParams(wi.params, proc),
                        savedParamsJson: missing ? JSON.stringify(wi.params, null, 2) : undefined,
                      };
                    }
                    const effectSlots: WamSlotView[] = (tr.plugins ?? [])
                      .filter((pl) => isWamTypeId(pl.typeId))
                      .map((pl) => {
                        const allow = resolveAllowlistedWam(pl.typeId, pl.stateVersion);
                        const proc = sink?.getWamEffectProcessor(tr.id, pl.instanceId) ?? null;
                        const st = proc?.getStatus();
                        const missing = !allow;
                        return {
                          instanceId: pl.instanceId,
                          typeId: pl.typeId,
                          name: allow?.name ?? pl.label ?? pl.typeId,
                          vendor: allow?.vendor,
                          version: allow?.version,
                          label: pl.label,
                          status: missing ? "unavailable" : !wamRuntimeOk ? "unavailable" : (st?.status ?? "idle"),
                          bypass: pl.bypass,
                          guiOpen: wamEditor?.processor === proc,
                          missing,
                          unallowlisted: missing,
                          errorMessage: missing ? `No approved module for saved state version ${pl.stateVersion}.` : st?.error ?? wamRuntimeReason,
                          offlineCapable: allow?.offlineCapable ?? false,
                          hasGui: allow?.supportsGui ?? false,
                          parameters: missing ? [] : mapWamParams(pl.params, proc).filter(param => param.id !== "bypass"),
                          savedParamsJson: missing ? JSON.stringify(pl.params, null, 2) : undefined,
                        };
                      });
                    const expEval = evaluateWamExportPolicy(tr.plugins ?? [], tr.wamInstrument ?? null);
                    return renderWamSuiteHtml({
                      trackId: tr.id,
                      trackName: tr.name,
                      catalog,
                      wamInstrument: wamInstrumentView,
                      effectSlots,
                      activeGuiInstanceId: wamEditor?.processor.instanceId,
                      activeGuiName: wamEditor?.processor.getStatus().entry?.name,
                      guiError: wamEditor?.error,
                      audioTrack: tr.kind === "audio",
                      stripBypassed: tr.fxBypass,
                      runtimeSupported: wamRuntimeOk,
                      runtimeUnsupportedReason: wamRuntimeReason ?? null,
                      offlineSupported: expEval.allowed,
                      blockOfflineExport: !expEval.allowed || (!wamRuntimeOk && (!!wamInstrumentView || effectSlots.some(slot => !slot.bypass))),
                    });
                  })() : undefined,
                  tunerOpen: pedalTunerOpen,
                  tunerMuted: pedalTunerMuted,
                  looper: pedalTools.looper.getMetrics(new TempoMap(project.tempoMap).bpmAt(0)),
                  sampleRate: sink?.sampleRate ?? 48000,
                  meterStrip: (() => {
                    const tid = track()!.id;
                    const frame = {
                      peakL: 0, peakR: 0, peakDbL: -120, peakDbR: -120,
                      rmsL: 0, rmsR: 0, rmsDbL: -120, rmsDbR: -120,
                      clippedL: false, clippedR: false, gainReductionDb: 0, correlation: 0,
                    };
                    return { frame, clipMemory: trackClipMemory.get(tid), loudness: null };
                  })(),
                }) : '<section class="panel"><p>Select a track to open its Pro Amp &amp; FX Rack.</p></section>')
              : dock === "Takes"
                ? renderTakeCompPanel(track(), starredTakes, clipId, project)
            : dock === "Guitar"
              ? (syncGuitarFromClip(selected?.kind === "chord" ? selected : undefined), guitarPanel(draft, project.key, project.mode, { clip: selected?.kind === "chord" ? selected : undefined, trackInstrument: track()?.instrument }))
              : dock === "Backing"
                ? backingTools
                : "") +
    "</section></div>" +
    (sidebar
      ? '<div id="resizer" role="separator" aria-orientation="vertical" aria-valuemin="260" aria-valuemax="480" aria-valuenow="' +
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
  if (exerciseLesson !== selectedLesson) {
    exerciseLesson = selectedLesson;
    exShowHint = false;
    exStates = createInitialExerciseStates();
    cancelPitchRequest();
  }
  if (!selectedLesson && showSessions)
    return '<div class="heading"><div><h1>Lesson library</h1><p>Watch songwriters build a song and musicians record it in the studio.</p></div></div>' +
      lessonSwitcher(true) + '<div id="session-library"></div>';
  const n = lessons.filter(
    (l) => lp(l.id).done.length === l.steps.length || getLessonStates(practiceStore, l.id).assignment,
  ).length;
  if (!selectedLesson) {
    lessonFilter.category = category;
    lessonFilter.query = query;
    return (
      '<div class="heading"><div><h1>Lesson library</h1><p>25-minute guided sessions · Choose any topic or use your own song.</p></div><span class="tag">' +
      n +
      " / " +
      lessons.length +
      ' completed</span></div><div class="progress"><div style="width:' +
      (100 * n) / lessons.length +
      '%"></div></div>' +
      lessonSwitcher(false) +
      renderPathGuide(category, practiceStore, lessons) +
      '<div class="lesson-filter"><input type="search" id="lesson-search" placeholder="Search lessons" aria-label="Search lessons" value="' +
      esc(query) +
      '"><select id="lesson-category" aria-label="Learning path">' +
      ["All", ...new Set(lessons.map((l) => l.category))]
        .map((c) => opt(c, c, c === category))
        .join("") +
      '</select><select id="lesson-difficulty" aria-label="Difficulty">' +
      ["All", "Foundation", "Intermediate", "Advanced"]
        .map((d) => opt(d, d === "All" ? "All levels" : d, d === lessonFilter.difficulty))
        .join("") +
      '</select><select id="lesson-time" aria-label="Session time">' +
      [
        ["All", "Any length"],
        ["20", "≤ 20 min"],
        ["25", "25 min"],
        ["30", "30+ min"],
      ]
        .map(([v, label]) => opt(v, label, v === lessonFilter.time))
        .join("") +
      '</select><select id="lesson-instrument" aria-label="Instrument">' +
      ["All", "Guitar", "Voice", "Keys / MIDI", "No instrument"]
        .map((i) => opt(i, i === "All" ? "Any instrument" : i, i === lessonFilter.instrument))
        .join("") +
      '</select><select id="lesson-goal" aria-label="Learning goal">' +
      ["All", "Writing", "Ear & singing", "Arranging & mix", "Unfinished"]
        .map((g) => opt(g, g === "All" ? "Any goal" : g, g === lessonFilter.goal))
        .join("") +
      '</select></div><div class="catalog" id="catalog">' +
      catalog() +
      "</div>" +
      renderSongcraftReferenceSection()
    );
  }
  const l = lessons.find((x) => x.id === selectedLesson);
  if (!l) {
    selectedLesson = "";
    return renderLessons();
  }
  const p = lp(l.id);
  const enrich = getLessonEnrichment(l.id);
  const states = getLessonStates(practiceStore, l.id);
  const prereq = getLessonPrerequisite(l.id);
  const followUp = getLessonFollowUp(l.id);
  const timerRunning = timerLesson === l.id && timerEnd > Date.now();
  const timerPaused = timerLesson === l.id && timerPausedRemaining > 0 && !timerEnd;
  const jumpBackHtml =
    practiceStore.jumpReturnLessonId && practiceStore.jumpReturnLessonId !== l.id
      ? (() => {
          const prev = lessons.find((x) => x.id === practiceStore.jumpReturnLessonId);
          return prev
            ? '<div class="pl-jump-banner"><span>Jumped ahead from <strong>' +
                esc(prev.title) +
                '</strong>.</span>' +
                button("pl-return-jump", "Return to " + prev.title, dat("lesson", prev.id)) +
                "</div>"
            : "";
        })()
      : "";
  return (
    '<div class="heading">' +
    button("lesson-back", showSessions ? "‹ Session videos" : "‹ All lessons") +
    '<span class="tag">' +
    esc(l.category + " · " + l.level + " · " + estimateLessonMinutes(l) + " min") +
    "</span></div>" +
    jumpBackHtml +
    "<h1>" +
    esc(l.title) +
    "</h1><p>" +
    esc(l.goal) +
    '</p><p class="explanation">' +
    esc(l.explanation) +
    "</p>" +
    '<div class="pl-lesson-meta"><div><strong>Prerequisite:</strong> ' +
    esc(prereq) +
    "</div>" +
    (followUp
      ? '<div><strong>Next step:</strong> ' +
        button("lesson-open", followUp.title + " →", dat("lesson", followUp.id)) +
        "</div>"
      : "") +
    "</div>" +
    renderLessonStateBadges(states) +
    '<p class="pl-state-note">Reading, practice, original assignment, and quiz are tracked separately — a perfect quiz alone does not mark your original song assignment complete.</p>' +
    (enrich ? renderSongwriterQuote(enrich, l.id) + renderLessonCraftInsights(enrich) : "") +
    renderInteractiveExerciseCard(l, exStates, exShowHint) +
    '<div class="lesson-layout"><section class="panel"><div class="heading"><h2>Practice session</h2><span id="lesson-timer" class="readout">25:00</span>' +
    button(
      "timer",
      timerRunning || timerPaused ? "Reset timer" : "Start 25 min",
      dat("lesson", l.id),
    ) +
    (timerRunning || timerPaused
      ? " " + button("timer-pause", timerPaused ? "Resume" : "Pause", dat("lesson", l.id))
      : "") +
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
    '<h3 style="margin-top:15px">Your original deliverable</h3><p class="hint">' +
    esc(l.deliverable) +
    "</p><details><summary>Extra challenge</summary><p>" +
    esc(l.challenge) +
    '</p></details><br><label>Reflection / lyrics / what you heard<textarea id="lesson-notes" placeholder="Write what changed and why…">' +
    esc(p.notes) +
    "</textarea></label>" +
    '<div class="pl-action-row">' +
    button("assignment", "Save to Songbook & Link Project") +
    " " +
    button(
      "pl-toggle-assignment",
      states.assignment ? "Assignment saved ✓" : "Mark assignment complete",
      dat("lesson", l.id),
    ) +
    " " +
    button(
      "lesson-complete",
      p.done.length === l.steps.length
        ? "Practice steps completed ✓"
        : "Mark all steps complete",
      'class="primary"',
    ) +
    "</div>" +
    '<h3 style="margin-top:16px">Saved links to your projects</h3>' +
    renderSavedLinksSection(l.id, practiceStore, [project], project) +
    '</section><aside class="stack"><section class="panel"><h2>Lesson notes</h2><p>10 pages of explanations, examples and listening tests.</p><a href="./notes.html?lesson=' +
    encodeURIComponent(l.id) +
    '" target="_blank" rel="noopener" data-act="pl-mark-reading" data-lesson="' +
    esc(l.id) +
    '">Read or print notes</a> ' +
    button(
      "pl-toggle-reading",
      states.reading ? "Reading done ✓" : "Mark reading done",
      dat("lesson", l.id),
    ) +
    '</section><section class="panel"><h2>Practice accompaniment</h2><p>Preview tempo, key, track, and bar range before touching your arrangement—or open an isolated scratch project.</p>' +
    (l.progression
      ? '<div class="note-preview">' +
        esc(l.progression) +
        "</div>" +
        button(
          "lesson-example",
          "Preview & try in Studio",
          dat("lesson", l.id),
        )
      : "") +
    " " +
    button("pl-open-studio-from-lesson", "Open my arrangement", dat("lesson", l.id)) +
    "</section>" +
    renderVideoLibrary(l.video, enrich?.extraVideos ?? []) +
    (enrich ? renderRecommendedArticles(enrich.articles) : "") +
    "</aside></div>" +
    (getLessonQuiz(l.id).length > 0
      ? renderLessonQuizPanel(l.id, l.title, getLessonQuiz(l.id), getQuizSession(l.id), loadQuizProgress(l.id))
      : "") +
    (pendingImportPreview ? renderImportPreviewModal(pendingImportPreview) : "")
  );
}
function catalog() {
  lessonFilter.category = category;
  lessonFilter.query = query;
  return (
    filterLessons(lessons, lessonFilter, practiceStore)
      .map((l) => {
        const st = getLessonStates(practiceStore, l.id);
        return (
          '<article class="lesson-card"><div class="meta">' +
          esc(l.category + " / " + l.level) +
          "</div><h3>" +
          esc(l.title) +
          "</h3><p>" +
          esc(l.goal) +
          "</p><small>" +
          estimateLessonMinutes(l) +
          " min · " +
          lp(l.id).done.length +
          "/" +
          l.steps.length +
          " steps</small>" +
          renderLessonStateBadges(st) +
          button(
            "lesson-open",
            st.assignment ? "Review lesson" : lp(l.id).done.length ? "Resume lesson" : "Start lesson",
            dat("lesson", l.id) + ' class="primary"',
          ) +
          "</article>"
        );
      })
      .join("") || "<p>No lessons match your filters.</p>"
  );
}
function renderJournal() {
  return songbook(project, journals[project.id] ?? "") + renderSongwritingNotebook(project, practiceStore.links, notebookGroupBy);
}
function render() {
  for (const unsubscribe of wamSubscriptions) unsubscribe();
  wamSubscriptions = [];
  const visible = view === "studio" && dock === "FX Rack" && fxViewMode === "wam";
  const selected = visible ? track() : undefined;
  if (wamEditor && (selected?.id !== wamEditor.trackId || currentWamProcessor(wamEditor) !== wamEditor.processor)) closeWamEditor();
  // Reopening a song in a fresh window has no audio graph until a user action.
  if (selected && typeof AudioContext !== "undefined" && (
    (selected.wamInstrument?.enabled && resolveAllowlistedWam(selected.wamInstrument.typeId, selected.wamInstrument.stateVersion) && !sink?.getWamInstrumentProcessor(selected.id)) ||
    selected.plugins?.some(p => resolveAllowlistedWam(p.typeId, p.stateVersion) && !sink?.getWamEffectProcessor(selected.id, p.instanceId))
  )) {
    try {
      const s = ensureSink();
      void s.resume().catch(fail);
      s.syncProject(project);
    } catch (err) { fail(err); }
  }
  const guiFocus = document.querySelector("[data-wam-gui-host]")?.firstElementChild?.shadowRoot?.activeElement as HTMLElement | null;
  const hostFocused = document.activeElement?.matches("[data-wam-gui-host]");
  if (view !== "studio" || dock !== "FX Rack" || fxViewMode !== "vocal" || (vocalOwner && trackId !== vocalOwner)) {
    stopVocalSession();
    vocalConsent = "";
  }
  stopPitchCoach();
  const grid = document.querySelector(".mel-grid-scroll");
  const gridPosition = grid && [grid.scrollLeft, grid.scrollTop];
  const sbScroll = document.querySelector<HTMLElement>(".sb-grid-scroll")?.scrollTop ?? 0;
  if (view === "melody") {
    const activeClip =
      melodyState.activeHarmonySlot === "B" && melodyState.compareClipId
        ? melodyState.compareClipId
        : (melodyState.sectionClipId ?? clipId);
    const section = extractChordBlocksFromProject(project, melodyState.sectionTrackId ?? trackId, activeClip, melodyState.stepTicks);
    const totalSteps = melodyState.notes.reduce((n, note) => Math.max(n, note.startStep + note.durationSteps), section.totalSteps);
    melodyState = {
      ...melodyState,
      totalSteps,
      selectedStep: Math.min(melodyState.selectedStep, Math.max(0, totalSteps - 1)),
    };
    const saved = project.melodyDraft;
    if (
      lastDraftNotes !== melodyState.notes ||
      (saved &&
        (saved.instrument !== melodyState.instrument ||
          saved.mode !== melodyState.mode ||
          saved.key !== melodyState.key ||
          saved.clipId !== (melodyState.sectionClipId ?? section.clipId) ||
          saved.compareClipId !== (melodyState.compareClipId ?? undefined) ||
          saved.activeHarmonySlot !== (melodyState.activeHarmonySlot ?? "A") ||
          saved.locked !== Boolean(melodyState.draftLocked)))
    ) {
      lastDraftNotes = melodyState.notes;
      const draftCopy = structuredClone(project);
      if (!melodyState.notes.length) delete draftCopy.melodyDraft;
      else {
        const {notes} = melodyNotesToMidiClip(melodyState.notes, melodyState.stepTicks, totalSteps);
        draftCopy.melodyDraft = {
          notes,
          instrument: melodyState.instrument,
          key: melodyState.key,
          mode: melodyState.mode,
          trackId: melodyState.sectionTrackId ?? section.trackId,
          clipId: melodyState.sectionClipId ?? section.clipId,
          ...(melodyState.compareClipId ? { compareClipId: melodyState.compareClipId } : {}),
          activeHarmonySlot: melodyState.activeHarmonySlot ?? "A",
          locked: Boolean(melodyState.draftLocked),
          stepTicks: melodyState.stepTicks,
        };
      }
      const checkedDraft = parseProject(draftCopy);
      undo.push({ project: structuredClone(project), trackId, clipId });
      if (undo.length > 80) undo.shift();
      redo = [];
      project = checkedDraft;
      projectRevision++;
      dirty = true;
      scheduleLocalRecovery();
    }
  }
  $("main").className = view;
  const scroll = $("timeline-scroll")?.scrollLeft ?? 0,
    top = $("timeline-scroll")?.scrollTop ?? 0;
  const mixerLeft = (document.querySelector(".mixer-strips") ?? document.querySelector(".mixer-console"))?.scrollLeft ?? 0;
  const prevRoll = document.querySelector<HTMLElement>(".roll-wrap");
  const rollLeft = prevRoll?.scrollLeft ?? 0;
  const rollTop = prevRoll?.scrollTop ?? 0;
  const navLeft = document.querySelector(".dock .tabs")?.scrollLeft ?? 0;
  dismissTooltip();
  const prev = document.activeElement as HTMLElement | null;
  const prevInMain = Boolean(prev && $("main").contains(prev));
  const prevId = prevInMain ? (prev?.id || "") : "";
  const prevAct = prevInMain ? (prev?.dataset?.act || "") : "";
  const prevTrack = prevInMain ? (prev?.dataset?.track || "") : "";
  const prevBus = prevInMain ? (prev?.dataset?.bus || "") : "";
  const prevClip = prevInMain ? (prev?.dataset?.clip || "") : "";
  const prevName = prevInMain ? (prev?.dataset?.name || "") : "";
  const prevAmount = prevInMain ? (prev?.dataset?.amount || "") : "";
  const prevHeight = prevInMain ? (prev?.dataset?.height || "") : "";
  const prevMode = prevInMain ? (prev?.dataset?.mode || "") : "";
  const prevShow = prevInMain ? (prev?.dataset?.show || "") : "";
  const prevMod = prevInMain ? (prev?.dataset?.mod || "") : "";
  const prevSlot = prevInMain ? (prev?.dataset?.slot || "") : "";
  const prevDelta = prevInMain ? (prev?.dataset?.delta || "") : "";
  const prevNote = prevInMain ? (prev?.dataset?.note || "") : "";
  const nodes = Array.from(
    $("main").querySelectorAll<HTMLElement>("input,button,select,summary"),
  );
  const index = prev ? nodes.indexOf(prev) : -1;
  $("main").innerHTML =
    view === "studio"
      ? renderStudio()
      : view === "melody"
        ? renderMelodyBuilderView(project, melodyState, { isPlaying: melodyPlaying, preferredTrackId: trackId, preferredClipId: clipId })
        : view === "lessons"
        ? renderLessons()
        : view === "ear"
          ? renderEarLabPanel(earLab, renderFunctionalEarPanel(fetState, { history: fetHistory, singBackActive: fetSingBackActive, singBackStatus: fetSingBackStatus }))
          : renderJournal();
  if (wamEditor) {
    const host = document.querySelector<HTMLElement>("[data-wam-gui-host]");
    if (host) {
      wamGuiController.reattach(wamEditor.processor.instanceId, host);
      const bypass = host.firstElementChild?.shadowRoot?.querySelector<HTMLInputElement>("#bypass-control");
      if (bypass && !wamEditor.instrument) bypass.checked = wamEditor.processor.getState().bypass;
      if (guiFocus?.isConnected) guiFocus.focus({ preventScroll: true });
      else if (hostFocused) host.focus({ preventScroll: true });
    } else closeWamEditor();
  }
  const tunerVisible = Boolean(document.querySelector("[data-pedal-tuner-readout]"));
  if (!tunerVisible) pedalTunerOpen = pedalTunerMuted = false;
  pedalTools.tuner(pedalTunerOpen && tunerVisible ? ensureSink() : undefined, track(), pedalTunerMuted);
  for (const input of $("main").querySelectorAll<HTMLInputElement>("[data-fx-key], [data-fx]")) {
    const key = input.dataset.fxKey ?? input.dataset.fx;
    const type = key === "drive" ? DRIVE_DEVICE_TYPE_ID :
      key === "delay" || key === "delayMix" ? DELAY_DEVICE_TYPE_ID : null;
    if (!type) continue;
    const target = project.tracks.find(t => t.id === (input.dataset.track ?? input.dataset.channel));
    if (!target?.plugins?.some(d => d.typeId === type && insertDefinition(d))) continue;
    input.disabled = true;
    input.title = "Controlled by the insert in FX Rack. Remove it to use this strip control.";
    input.setAttribute("aria-description", input.title);
  }
  if (view === "melody") {
    const cells = Array.from(document.querySelectorAll<HTMLButtonElement>(".mel-cell"));
    const current = cells.find(c => c.dataset.pitch === prev?.dataset?.pitch && c.dataset.step === prev?.dataset?.step)
      ?? cells.find(c => c.dataset.step === String(melodyState.selectedStep)) ?? cells[0];
    for (const cell of cells) cell.tabIndex = cell === current ? 0 : -1;
    if (prev?.matches(".mel-cell")) current?.focus({preventScroll:true});
  }
  if (sbScroll > 0) {
    const freshSb = document.querySelector<HTMLElement>(".sb-grid-scroll");
    if (freshSb) freshSb.scrollTop = sbScroll;
  }
  if (pitchSurface === "lesson") {
    const mic = document.querySelector<HTMLButtonElement>('[data-act="pl-voice-mic"]');
    if (mic) { mic.textContent = "Stop listening"; mic.setAttribute("aria-pressed", "true"); }
  }
  if (gridPosition) document.querySelector(".mel-grid-scroll")?.scrollTo(gridPosition[0], gridPosition[1]);
  const library = $("session-library");
  if (library) {
    sessionLibrary.mount(library);
    status("Videos open in a new YouTube tab.");
  } else if ($("status").textContent === "Videos open in a new YouTube tab.") {
    status(view === "lessons" ? "Lesson progress saves in this browser." : "Ready");
  }
  if (library && location.hash !== "#sessions")
    historyUrl("#sessions");
  else if (!library && location.hash === "#sessions")
    historyUrl("");
  if (view === "ear") {
    mountPitchCoach(document.querySelector<HTMLElement>(".ear-lab")!, () => {
      if (transport?.state === "playing") transport.pause();
      stopAudition();
      const context = ensureSink().ctx;
      if (!(context instanceof AudioContext)) throw Error("Live audio is unavailable.");
      return context;
    });
  }
  wireTakeCompSwipe($("main"));
  if ($("timeline-scroll")) {
    $("timeline-scroll").scrollLeft = scroll;
    $("timeline-scroll").scrollTop = top;
  }
  const nav = document.querySelector(".dock .tabs");
  if (nav) nav.scrollLeft = navLeft;
  const mixer = document.querySelector(".mixer-strips") ?? document.querySelector(".mixer-console");
  if (mixer) mixer.scrollLeft = mixerLeft;
  const nextRoll = document.querySelector<HTMLElement>(".roll-wrap");
  if (nextRoll) { nextRoll.scrollLeft = rollLeft; nextRoll.scrollTop = rollTop; }
  // The melody grid already restored the exact roving cell above. Generic action
  // matching otherwise focuses the first pitch in the first column after every arrow.
  if (prevInMain && prev && !prev.matches(".mel-cell")) {
    const isFocusable = (el: HTMLElement | null): el is HTMLElement =>
      Boolean(el && !(el as HTMLButtonElement).disabled && !el.hidden);
    let restored: HTMLElement | null = null;
    if (prevId) {
      const byId = document.getElementById(prevId);
      if (byId && $("main").contains(byId) && isFocusable(byId)) restored = byId;
    }
    if (!restored && prevAct) {
      const candidates = Array.from(
        $("main").querySelectorAll<HTMLElement>(`[data-act="${CSS.escape(prevAct)}"]`),
      );
      const exact = candidates.find(
        (el) =>
          (el.dataset.track || "") === prevTrack &&
          (el.dataset.bus || "") === prevBus &&
          (el.dataset.clip || "") === prevClip &&
          (el.dataset.name || "") === prevName &&
          (el.dataset.amount || "") === prevAmount &&
          (el.dataset.height || "") === prevHeight &&
          (el.dataset.mode || "") === prevMode &&
          (el.dataset.show || "") === prevShow &&
          (el.dataset.mod || "") === prevMod &&
          (el.dataset.slot || "") === prevSlot &&
          (el.dataset.delta || "") === prevDelta &&
          (el.dataset.note || "") === prevNote,
      );
      if (isFocusable(exact ?? null)) restored = exact!;
    }
    if (!restored && index >= 0) {
      const next = $("main").querySelectorAll<HTMLElement>(
        "input,button,select,summary",
      )[index];
      if (
        isFocusable(next ?? null) &&
        next.outerHTML.split(">")[0].slice(0, 20) ===
          prev.outerHTML.split(">")[0].slice(0, 20) &&
        JSON.stringify(next.dataset) === JSON.stringify(prev.dataset)
      ) {
        restored = next;
      }
    }
    if (restored) restored.focus({ preventScroll: true });
  }
  setHeader();
  renderTimer();
  if (view === "studio") {
    const scroller = $("timeline-scroll");
    if (scroller) {
      paintVisibleWaveforms(scroller, project, coord());
      if (showMinimap) {
        const mm = document.getElementById("timeline-minimap") as HTMLCanvasElement | null;
        if (mm) {
          const r = selectedRange();
          drawMinimap(mm, scroller, project, coord(), Number(mm.dataset.totalTicks ?? PPQ * 32), tick(), {
            enabled: loop,
            startTick: r.startTick,
            endTick: r.endTick,
          });
        }
      }
    }
  }
}
function renderTimer() {
  const x = $("lesson-timer");
  if (!x) return;
  const seconds =
    timerLesson === selectedLesson && timerEnd
      ? Math.max(0, Math.ceil((timerEnd - Date.now()) / 1000))
      : timerLesson === selectedLesson && timerPausedRemaining > 0
        ? Math.ceil(timerPausedRemaining / 1000)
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
let songbookSaveInFlight = false;
async function save() {
  if (!db || !writeQueue) {
    saveError = true;
    setHeader();
    const info = classifyStorageError(new Error("IndexedDB is unavailable"));
    showAppNotice(
      "Could not save to browser storage",
      `${info.message} ${info.action}`,
      '<button type="button" data-act="export">Export JSON</button><button type="button" data-act="backup">Back up .pocket</button>',
    );
    throw Error(info.message);
  }
  const p = project;
  const rev = projectRevision;
  const epoch = sessionEpoch;
  try {
    const res = await writeQueue.enqueueSave({ project: p, revision: rev });
    if (sessionEpoch !== epoch || project.id !== p.id || !res.saved) return;
    stored = true;
    saveError = false;
    lastSavedRevision = Math.max(lastSavedRevision, rev);
    lastSavedAt = res.savedAt;
    localSet("pr-last-project", p.id);
    if (projectRevision <= lastSavedRevision) {
      dirty = false;
      clearAppNotice();
      setHeader();
      status("Saved locally: " + p.name);
    } else {
      setHeader();
      status("Saved earlier version · Newer unsaved changes");
    }
  } catch (err) {
    if (sessionEpoch !== epoch) return;
    saveError = true;
    setHeader();
    const info = classifyStorageError(err);
    showAppNotice(
      "Save failed",
      `${info.message} ${info.action}`,
      '<button type="button" data-act="save">Retry Save</button><button type="button" data-act="export">Export JSON</button><button type="button" data-act="backup">Back up .pocket</button>',
    );
    throw Error(info.message);
  }
}
// A notebook is keyed to a project. Give new notebooks a durable parent once.
document.addEventListener("songbook-saved", (e) => {
  if ((e as CustomEvent).detail !== project.id || stored || songbookSaveInFlight) return;
  songbookSaveInFlight = true;
  const id = project.id;
  void save()
    .catch((err) => {
      if (project.id === id) fail(err);
    })
    .finally(() => {
      songbookSaveInFlight = false;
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
  openModal($<HTMLDialogElement>("project-dialog"));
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
    if (c?.kind === "midi" && t) {
      const rng = selectedRange();
      return {
        step: gridStep,
        snapStep: coord().effectiveSnapTicks(tick(), snapMode) === 1 ? 1 : gridStep,
        page,
        octave,
        velocity,
        length: noteSteps,
        clip: c,
        track: t,
        key: project.key,
        mode: project.mode,
        project,
        playheadTick: tick(),
        loop: { enabled: loop, startTick: rng.startTick, endTick: rng.endTick },
        snapMode: rollSnapMode,
        tool: rollTool,
        foldMode: rollFoldMode,
        highlightScale: rollHighlightScale,
        ghostTrackId: rollGhostTrackId,
        selectedNotes: rollSelectedNotes,
        quantizeState: rollQuantizeState,
        edgePolicy: rollEdgePolicy,
      };
    }
  },
  {
    commit: (c, message) => {
      rollQuantizeState = null;
      editClip(() => c, message);
    },
    onStateChange: (patch) => {
      if (patch.tool !== undefined) rollTool = patch.tool;
      if (patch.foldMode !== undefined) rollFoldMode = patch.foldMode;
      if (patch.highlightScale !== undefined) rollHighlightScale = patch.highlightScale;
      if (patch.ghostTrackId !== undefined) rollGhostTrackId = patch.ghostTrackId;
      if (patch.selectedNotes !== undefined) rollSelectedNotes = patch.selectedNotes;
      if (patch.snapMode !== undefined) rollSnapMode = patch.snapMode;
      if (patch.edgePolicy !== undefined) rollEdgePolicy = patch.edgePolicy;
      if (patch.quantizeState !== undefined) rollQuantizeState = patch.quantizeState;
      render();
    },
    onAudition: (pitch, vel, t) => {
      const s = ensureSink();
      void s.resume().then(() => {
        s.schedule(
          {
            kind: "note",
            tick: 0,
            durationTicks: PPQ,
            pitch,
            velocity: Math.max(1, Math.min(127, Math.round(vel))),
            trackId: t.id,
            instrument: t.instrument,
            drum: t.kind === "drum",
            gainDb: Math.min(-5, t.gainDb),
            pan: t.pan,
            fx: t.fx,
          },
          s.ctx.currentTime + 0.005,
          0.26,
        );
      }).catch(() => {});
    },
    error: fail,
  },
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
async function action(a: string, b: HTMLElement) {
  const tid = b.dataset.track ?? trackId;
  if (a.startsWith("mel-") && !["mel-play", "mel-stop", "mel-loop", "mel-chromatic", "mel-vis-mode", "mel-vis-show", "mel-select-chord"].includes(a)) stopAudition();
  if (a !== "fet-sing-back" && a !== "pl-voice-mic" &&
    (pitchRequest || a.startsWith("ear-") || a.startsWith("fet-") || a.startsWith("gtr-"))) stopAudition();
  switch (a) {
    case "play":
      await play();
      break;
    case "help":
      openModal($<HTMLDialogElement>("help"));
      break;
    case "diagnostics":
      renderDiagnosticsDialog();
      openModal($<HTMLDialogElement>("diagnostics-dialog"));
      break;
    case "diag-refresh":
      renderDiagnosticsDialog();
      break;
    case "diag-copy": {
      const json = JSON.stringify(collectDiagnostics(), null, 2);
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(json);
        status("Copied sanitized local diagnostics JSON");
      } else {
        status("Clipboard unavailable; inspect diagnostics in the dialog");
      }
      break;
    }
    case "dismiss-notice":
      clearAppNotice();
      break;
    case "load-demo":
      if (mayReplace()) {
        load(demo(), false);
        status("Loaded Blue Hour demo");
      }
      break;
    case "recovery-audition": {
      if (!activeRecovery) break;
      const recProj = activeRecovery.project;
      const chords = recProj.tracks.flatMap((t) =>
        t.kind === "chord" ? t.clips.flatMap((c) => (c.kind === "chord" ? c.chords : [])) : [],
      );
      if (chords.length) {
        const s = ensureSink();
        stopAudition();
        const ownerTok = audioOwner.claim("audition", () => stopAudition(false));
        const tok = auditionToken;
        await s.resume();
        if (tok !== auditionToken || !audioOwner.isCurrent(ownerTok)) break;
        const base = s.ctx.currentTime + 0.04;
        const evs = projectEventProvider(recProj)(0, PPQ * 16, true);
        const tm = new TempoMap(recProj.tempoMap);
        for (const ev of evs.slice(0, 64)) {
          const when = base + tm.tickToSeconds(ev.tick);
          const dur = ev.kind === "click" ? 0.05 : Math.max(0.08, tm.tickToSeconds(ev.tick + ev.durationTicks) - tm.tickToSeconds(ev.tick));
          auditionHandles.push(s.schedule(ev, when, dur));
        }
        status("Auditioning recovery copy: " + activeRecovery.projectName);
      } else {
        status("Recovery copy has no chords/notes to audition yet — choose Restore copy to inspect it.");
      }
      break;
    }
    case "recovery-restore":
    case "recovery-discard": {
      if (!activeRecovery || recoveryBusy || !db) break;
      const rec = activeRecovery;
      const current = project;
      const epoch = sessionEpoch;
      const revision = projectRevision;
      const restore = a === "recovery-restore";
      if (restore && !mayReplace()) break;
      recoveryBusy = true;
      try {
        let copy: Project | undefined;
        if (restore) {
          copy = parseProject(structuredClone(rec.project));
          copy.id = makeId();
          copy.name = copy.name.replace(/\s*\(recovered\)$/, "").slice(0, 180) + " (recovered)";
          await db.save(copy);
          if (rec.songbookRaw) localStorage.setItem("pr-songbook-v2:" + copy.id, rec.songbookRaw);
          if (rec.stars?.length) localStorage.setItem("pr-stars-" + copy.id, JSON.stringify(rec.stars));
        }
        await db.removeRecovery(rec.projectId, rec);
        if (activeRecovery === rec) activeRecovery = null;
        renderRecoveryBanner();
        if (copy && epoch === sessionEpoch && current === project && revision === projectRevision) {
          load(copy, true);
          localSet("pr-last-project", copy.id);
          status("Recovered and saved a separate copy.");
        } else if (copy) {
          status("Recovered copy saved. Choose Open to view it.");
        } else {
          status("Recovery discarded. Your saved song is untouched.");
        }
      } catch (err) {
        status("Could not finish recovery. The snapshot is still available. " + classifyStorageError(err).action, true);
      } finally { recoveryBusy = false; }
      break;
    }
    case "import-sound":
      $("audio-import").click();
      break;
    case "midi":
      download(fileName(project.name) + ".mid", midi(project), "audio/midi");
      status("Exported audible instrument tracks");
      break;
    case "dock-size": {
      const [, maxDock] = dockBounds();
      const curDock = parseInt(document.documentElement.style.getPropertyValue("--dock-h")) || defaultLayout().dock;
      const nextDock = curDock >= 400 ? defaultLayout().dock : maxDock;
      sizeDock(nextDock);
      saveLayout();
      render();
      break;
    }
    case "dock":
      stopAudition();
      dock = b.dataset.name ?? "Editor";
      if (dock) lastDockTab = dock;
      render();
      break;
    case "mobile-transport": {
      const bar = document.querySelector("section.transport");
      const btn = document.getElementById("transport-more-btn");
      if (bar && btn) {
        const open = bar.classList.toggle("mobile-transport-open");
        btn.setAttribute("aria-expanded", String(open));
        btn.textContent = open ? "Less" : "More";
      }
      break;
    }
    case "ranges":
      loopTools = !loopTools;
      render();
      break;
    case "jump-harmony":
      document.querySelector<HTMLElement>(".panel.harmony")?.scrollIntoView({block:"start"});
      document.querySelector<HTMLElement>(".orbit-play, #chord-draft")?.focus({preventScroll:true});
      break;
    case "side": {
      const wasOpen = sidebar;
      sidebar = !sidebar;
      saveLayout();
      render();
      if (wasOpen && !sidebar) {
        const target =
          document.querySelector<HTMLElement>(`[data-act="select-track"][data-id="${tid}"]`) ??
          document.querySelector<HTMLElement>('[data-act="select-track"]');
        target?.focus();
      }
      break;
    }
    case "toggle-browser":
      browserOpen = !browserOpen;
      saveLayout();
      render();
      break;
    case "reset-layout":
      resetLayout();
      break;
    case "mobile-drawer": {
      const top = document.querySelector("header.top");
      const btn = document.getElementById("mobile-menu-btn");
      if (top && btn) {
        const open = top.classList.toggle("mobile-nav-open");
        btn.setAttribute("aria-expanded", String(open));
      }
      break;
    }
    case "backing": {
      const c = clip();
      if (c?.kind !== "chord") throw Error("Select a chord clip");
      const tr = backing(c, Number(b.dataset.style), guide);
      change((p) => p.tracks.push(tr), "Added " + tr.name);
      break;
    }
    case "pick-chord":
      chordIndex = Number(b.dataset.index);
      selectGuitarChordIndex(chordIndex, draft, clip());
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
      audioOwner.release("transport");
      stopVocalSession();
      if (fxViewMode === "vocal") render();
      pedalTools.stop();
      if (document.querySelector("[data-pedal-looper]")) render();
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
      loopPinned = false;
      persistArrangePrefs();
      loop = true;
      updateLoop();
      render();
      status("Loop follows selection");
      break;
    case "pin-loop":
      loopPinned = !loopPinned;
      if (loopPinned && !customLoop) {
        const r = selectedRange();
        customLoop = { startTick: r.startTick, endTick: r.endTick };
      }
      persistArrangePrefs();
      render();
      status(loopPinned ? "Playback loop pinned" : "Playback loop unpinned");
      break;
    case "fit-song": {
      const scroller = $("timeline-scroll");
      const headW = scroller?.querySelector<HTMLElement>(".track-head")?.getBoundingClientRect().width ?? 208;
      zoom = fitRangeZoom(Math.max(PPQ * 16, endTick() + PPQ * 4), scroller?.clientWidth ?? 900, headW);
      persistArrangePrefs();
      render();
      if ($("timeline-scroll")) $("timeline-scroll").scrollLeft = 0;
      status("Fit entire song");
      break;
    }
    case "fit-selection": {
      const ids = selectedClipIds.size ? selectedClipIds : (clipId ? new Set([clipId]) : new Set<string>());
      const selClips = project.tracks.flatMap((t) => t.clips.filter((c) => ids.has(c.id)));
      if (!selClips.length) break;
      const minS = Math.min(...selClips.map((c) => c.startTick));
      const maxE = Math.max(...selClips.map((c) => c.startTick + c.lengthTicks));
      const scroller = $("timeline-scroll");
      const headW = scroller?.querySelector<HTMLElement>(".track-head")?.getBoundingClientRect().width ?? 208;
      zoom = fitRangeZoom(Math.max(PPQ * 4, maxE - minS), scroller?.clientWidth ?? 900, headW);
      persistArrangePrefs();
      render();
      if ($("timeline-scroll")) $("timeline-scroll").scrollLeft = Math.max(0, coord().tickToPx(minS) - 24);
      status("Fit selection");
      break;
    }
    case "lane-height": {
      const h = Number(b.dataset.height);
      if (Number.isFinite(h)) {
        laneHeight = clamp(Math.round(h), 50, 112);
        persistArrangePrefs();
        render();
      }
      break;
    }
    case "follow-playhead":
      followPlayhead = !followPlayhead;
      persistArrangePrefs();
      render();
      status(followPlayhead ? "Follow playhead on" : "Follow playhead off");
      break;
    case "toggle-minimap":
      showMinimap = !showMinimap;
      persistArrangePrefs();
      render();
      break;
    case "add-section": {
      const pos = snap(tick());
      const barNum = meter().barBeatAt(pos).bar;
      const defaultName = (project.sections?.length ?? 0) === 0 ? "Verse" : (project.sections?.length ?? 0) === 1 ? "Chorus" : "Section " + barNum;
      const name = prompt("Section name at bar " + barNum + ":", defaultName);
      if (!name || !name.trim()) break;
      const color = TRACK_COLORS[(project.sections?.length ?? 0) % TRACK_COLORS.length];
      change((p) => { addSectionMarker(p, name.trim(), pos, color, makeId()); }, "Added section " + name.trim());
      break;
    }
    case "jump-section": {
      const targetTick = Number(b.dataset.tick);
      if (Number.isFinite(targetTick)) {
        seek(targetTick);
        const scroller = $("timeline-scroll");
        if (scroller) scroller.scrollLeft = Math.max(0, coord().tickToPx(targetTick) - 32);
        status("Jumped to bar " + meter().barBeatAt(targetTick).bar);
      }
      break;
    }
    case "track-color": {
      const hex = b.dataset.color ?? "";
      if (trackId && hex) change((p) => { setTrackColor(p, trackId, hex); }, "Changed track color");
      break;
    }
    case "move-track-up": {
      const idx = project.tracks.findIndex((t) => t.id === (b.dataset.track || trackId));
      if (idx > 0) change((p) => { reorderTrack(p, p.tracks[idx].id, idx - 1); }, "Reordered track up");
      break;
    }
    case "move-track-down": {
      const idx = project.tracks.findIndex((t) => t.id === (b.dataset.track || trackId));
      if (idx >= 0 && idx < project.tracks.length - 1) change((p) => { reorderTrack(p, p.tracks[idx].id, idx + 1); }, "Reordered track down");
      break;
    }
    case "duplicate-new-lane": {
      const ids = selectedClipIds.size ? [...selectedClipIds] : (clipId ? [clipId] : []);
      if (!ids.length) throw Error("Select at least one clip first.");
      let res: ReturnType<typeof duplicateClips> | undefined;
      change((p) => {
        res = duplicateClips(p, ids, { deltaTicks: 0, overlapPolicy: "new-lane", makeId });
      }, "Duplicated to new lane");
      if (res && res.created.length) {
        selectedClipIds = new Set(res.created.map((x) => x.clipId));
        trackId = res.created[0].trackId;
        clipId = res.created[0].clipId;
        render();
      }
      break;
    }
    case "rejoin-clip": {
      const t = track(), c = clip();
      if (!t || !c) throw Error("Select a clip first.");
      const right = t.clips.find((x) => x.id !== c.id && x.startTick === c.startTick + c.lengthTicks && x.kind === c.kind);
      if (!right) throw Error("No adjacent clip directly after this clip to rejoin.");
      const merged = rejoinClips(c, right, coord().tempo);
      editTrack(t.id, (tr) => {
        tr.clips = tr.clips.flatMap((x) => (x.id === c.id ? [merged] : x.id === right.id ? [] : [x]));
      }, "Rejoined clips");
      setSelection(t.id, merged.id);
      render();
      break;
    }
    case "recover-audio-start": {
      const c = clip();
      if (!c || c.kind !== "audio" || c.offsetSeconds <= 0) break;
      const co = coord();
      const targetSec = Math.max(0, co.tempo.tickToSeconds(c.startTick) - c.offsetSeconds);
      const targetTick = Math.max(0, Math.round(co.tempo.secondsToTick(targetSec)));
      const recovered = trimClipLeft(c, targetTick, co.tempo);
      editClip(() => recovered, "Recovered trimmed audio start");
      break;
    }
    case "add-track-menu": {
      const menu = $("context");
      if (!menu.hidden && contextReturnFocus === b) {
        closeContextMenu(true);
        break;
      }
      const rect = b.getBoundingClientRect();
      openAddTrackMenu(rect.left, rect.bottom + 4, b);
      break;
    }
    case "track-menu": {
      const tId = b.dataset.track || trackId;
      if (tId) {
        const rect = b.getBoundingClientRect();
        openTrackContextMenu(tId, rect.left, rect.bottom + 4, b);
      }
      break;
    }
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
        status("Exported separate WAV tracks · Align at the start of the exported range");
      }, { loopRange: loop ? selectedRange() : null });
      break;
    }
    case "backup": {
      const snapshot = structuredClone(project);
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
        JSON.stringify(project, null, 2),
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
    case "solo-isolate":
      editTrack(
        tid,
        (t) => {
          t.soloIsolate = !t.soloIsolate;
        },
        "Toggled solo isolate",
      );
      break;
    case "mixer-fx-bypass":
      editTrack(
        tid,
        (t) => {
          t.fxBypass = !t.fxBypass;
        },
        "Toggled track FX bypass",
      );
      break;
    case "mixer-open-fx":
      if (tid) {
        trackId = tid;
        dock = "FX Rack";
        sidebar = true;
        render();
      }
      break;
    case "mixer-rename": {
      const target = project.tracks.find((t) => t.id === tid);
      if (!target) break;
      const next = window.prompt("Rename track:", target.name);
      if (next !== null && next.trim()) {
        editTrack(tid, (t) => { t.name = next.trim().slice(0, 60); }, "Renamed track");
      }
      break;
    }
    case "mixer-send-pre": {
      const sendKind = b.dataset.send === "delay" ? "delay" : "room";
      editTrack(
        tid,
        (t) => {
          const prevPre = t.sends?.find((s) => s.target === sendKind)?.preFader === true;
          setTrackSend(t, sendKind, { preFader: !prevPre });
        },
        `Toggled ${sendKind} send pre/post`,
      );
      break;
    }
    case "bus-mute": {
      const busId = b.dataset.bus as "group" | "room" | "delay";
      if (!busId) break;
      change((p) => {
        const mx = ensureMixer(p);
        mx[busId].mute = !mx[busId].mute;
      }, `Toggled ${busId} bus mute`);
      break;
    }
    case "bus-solo": {
      const busId = b.dataset.bus as "group" | "room" | "delay";
      if (!busId) break;
      change((p) => {
        const mx = ensureMixer(p);
        mx[busId].solo = !mx[busId].solo;
      }, `Toggled ${busId} bus solo`);
      break;
    }
    case "master-limiter":
      change((p) => {
        const mx = ensureMixer(p);
        mx.master.limiter = !mx.master.limiter;
      }, "Toggled master limiter");
      break;
    case "mixer-toggle-compact":
      mixerCompact = !mixerCompact;
      render();
      break;
    case "mixer-toggle-auto":
      mixerShowAutomation = !mixerShowAutomation;
      render();
      break;
    case "fx-ab": {
      const target = project.tracks.find((t) => t.id === (tid || trackId));
      if (!target) break;
      const prev = fxAbState.get(target.id);
      if (!prev || !prev.activeB) {
        // Switch to B (dry, level-matched by compensating compressor makeup gain)
        const makeup = typeof target.fx?.compMakeup === "number" && (target.fx.compression ?? 0) > 0 && !target.fx.bypassComp ? target.fx.compMakeup : 0;
        fxAbState.set(target.id, { activeB: true, savedGainDb: target.gainDb, savedBypass: Boolean(target.fxBypass) });
        editTrack(target.id, (t) => {
          t.fxBypass = true;
          t.gainDb = clamp(Number((t.gainDb + makeup).toFixed(1)), -36, 12);
        }, "FX A/B compare: Dry (B)");
      } else {
        fxAbState.delete(target.id);
        editTrack(target.id, (t) => {
          t.fxBypass = prev.savedBypass;
          t.gainDb = prev.savedGainDb;
        }, "FX A/B compare: Processed (A)");
      }
      break;
    }
    case "auto-toggle-enabled": {
      const targetTid = b.dataset.autoTrack || trackId;
      const param = (b.dataset.autoParam as AutomationParam) || autoUi.param;
      const reason = automationEditLimit(project.tracks.find(t => t.id === targetTid), param, "toggle");
      if (reason) { status(reason, true); break; }
      editTrack(targetTid, (t) => {
        t.automation ??= [];
        let lane = t.automation.find((l) => l.param === param);
        if (!lane) {
          lane = { param, enabled: false, points: [] };
          t.automation.push(lane);
        } else {
          lane.enabled = lane.enabled === false;
        }
      }, "Toggled automation lane");
      break;
    }
    case "auto-add-point": {
      const targetTid = b.dataset.autoTrack || trackId;
      const param = (b.dataset.autoParam as AutomationParam) || autoUi.param;
      const atTick = Math.max(0, Math.round(tick()));
      const reason = automationEditLimit(project.tracks.find(t => t.id === targetTid), param, "add");
      if (reason) { status(reason, true); break; }
      editTrack(targetTid, (t) => {
        t.automation ??= [];
        let lane = t.automation.find((l) => l.param === param);
        if (!lane) {
          lane = { param, enabled: true, points: [] };
          t.automation.push(lane);
        }
        const val = trackFallbackValue(t, param);
        lane.points = upsertAutomationPoint(lane.points, { tick: atTick, value: clampAutomationValue(param, val, t), curve: autoUi.curveMode });
        autoUi = { ...autoUi, param, selectedIndex: lane.points.findLastIndex((pt) => pt.tick === atTick) };
      }, "Added automation point");
      break;
    }
    case "auto-delete-point": {
      const targetTid = b.dataset.autoTrack || trackId;
      const param = (b.dataset.autoParam as AutomationParam) || autoUi.param;
      const idx = Number(b.dataset.autoIndex ?? autoUi.selectedIndex);
      if (idx < 0) break;
      editTrack(targetTid, (t) => {
        const lane = t.automation?.find((l) => l.param === param);
        if (lane && idx >= 0 && idx < lane.points.length) {
          lane.points.splice(idx, 1);
        }
      }, "Deleted automation point");
      autoUi = { ...autoUi, param, selectedIndex: -1 };
      break;
    }
    case "auto-clear-lane": {
      const targetTid = b.dataset.autoTrack || trackId;
      const param = (b.dataset.autoParam as AutomationParam) || autoUi.param;
      editTrack(targetTid, (t) => {
        if (!t.automation) return;
        t.automation = t.automation.filter(l => l.param !== param);
        if (!t.automation.length) delete t.automation;
      }, "Cleared automation lane");
      autoUi = { ...autoUi, param, selectedIndex: -1 };
      break;
    }
    case "add-clip":
      addClip();
      break;
    case "duplicate-track": {
      const t = track();
      if (!t) throw Error("Select a track");
      const copy = structuredClone(t);
      copy.name = t.name.slice(0, 190) + " copy";
      copy.id = makeId();
      const budget = checkPluginBudget(project.tracks, copy.id, copy.plugins?.length ?? 0);
      if (!budget.ok) { status(budget.message); break; }
      copy.solo = false;
      copy.mute = true;
      for (const c of copy.clips) c.id = makeId();
      remapTrackPluginIdsForDuplicate(copy);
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
      if (confirm("Delete this track and all its clips? You can undo.")) {
        fxAbState.delete(tid);
        rackAbMap.delete(tid);
        focusedPluginId = null;
        change((p) => {
          p.tracks = p.tracks.filter((t) => t.id !== tid);
        }, "Deleted track");
      }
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
      const ids = selectedClipIds.size ? [...selectedClipIds] : (clipId ? [clipId] : []);
      if (!ids.length) throw Error("Select a clip");
      let res: ReturnType<typeof duplicateClips> | undefined;
      change((p) => {
        res = duplicateClips(p, ids, { overlapPolicy: "new-lane", makeId });
      }, ids.length > 1 ? `Duplicated ${ids.length} clips` : "Duplicated clip");
      if (res && res.created.length) {
        selectedClipIds = new Set(res.created.map((x) => x.clipId));
        trackId = res.created[0].trackId;
        clipId = res.created[0].clipId;
        render();
        revealClip();
      }
      break;
    }
    case "zoom": {
      const scroller = $("timeline-scroll");
      const oldZ = zoom;
      zoom = clamp(zoom + Number(b.dataset.amount), ZOOM_MIN, ZOOM_MAX);
      persistArrangePrefs();
      if (scroller) {
        const rect = scroller.getBoundingClientRect();
        const headW = scroller.querySelector<HTMLElement>(".track-head")?.getBoundingClientRect().width ?? 208;
        const nextLeft = anchoredZoomScrollLeft(oldZ, zoom, rect.left + headW + (rect.width - headW) / 2, rect.left, scroller.scrollLeft, headW);
        render();
        if ($("timeline-scroll")) $("timeline-scroll").scrollLeft = nextLeft;
      } else {
        render();
      }
      break;
    }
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
      const tsNow = [...project.timeSignatures].reverse().find((t) => t.tick <= tick());
      const notes = pickNotes(st.frets, st.capo, st.pattern, st.stepTicks, durTicks, {
        stepSpecs: st.stepSpecs,
        meter: tsNow ? { numerator: tsNow.numerator, denominator: tsNow.denominator } : undefined,
      });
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
            selectCatalogInstrument(tr, st.instrument);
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
        selectCatalogInstrument(tr!, st.instrument);
        const idx = Math.min(st.selected, targetClip.chords.length - 1);
        if (idx < 0) throw Error("Chord clip has no chords.");
        const next = {
          ...targetClip.chords[idx],
          frets: [...st.frets],
          capo: st.capo,
          pattern: st.pattern,
          stepTicks: st.stepTicks,
          pickingSteps: st.stepSpecs,
          writtenSymbol: st.writtenSymbol ?? undefined,
          rootOverride: st.rootOverride ?? undefined,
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
          selectCatalogInstrument(tr, st.instrument);
          const targetClip = tr.clips.find((x) => x.id === c.id);
          if (targetClip?.kind !== "chord") return;
          for (const [i, ch] of targetClip.chords.entries()) {
            ch.pattern = st.pattern;
            ch.stepTicks = st.stepTicks;
            ch.pickingSteps = st.stepSpecs;
            if (i === st.selected) {
              ch.frets = [...st.frets];
              ch.capo = st.capo;
              ch.writtenSymbol = st.writtenSymbol ?? undefined;
              ch.rootOverride = st.rootOverride ?? undefined;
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
    case "gtr-pluck-string": {
      const pitch = Number(b.dataset.pitch);
      if (!Number.isFinite(pitch)) break;
      const st = guitarWorkbenchState(draft);
      const s = ensureSink();
      await Promise.race([s.resume(), new Promise((r) => setTimeout(r, 150))]).catch(() => {});
      const t0 = s.now() + 0.01;
      auditionHandles.push(
        s.schedule(
          {
            kind: "note",
            tick: 0,
            durationTicks: PPQ,
            pitch: clamp(Math.round(pitch), 28, 96),
            velocity: 96,
            trackId: "__gtr_preview__",
            instrument: st.instrument,
            fingerstyle: true,
            fx: track()?.fx,
            drum: false,
            gainDb: -3,
            pan: 0,
          },
          t0,
          0.95,
        ),
      );
      break;
    }
    case "gtr-audition-ab": {
      const slot = b.dataset.slot === "B" ? "B" : "A";
      const cmp = guitarCompareState();
      const targetSlot = slot === "B" ? cmp.slotB : cmp.slotA;
      if (!targetSlot) break;
      const s = ensureSink();
      if (transport?.state === "playing") transport.pause();
      stopAudition();
      const token = auditionToken;
      await Promise.race([s.resume(), new Promise((r) => setTimeout(r, 150))]).catch(() => {});
      if (token !== auditionToken) break;
      const durTicks = cmp.pattern === "strum" ? PPQ * 2 : parsePattern(cmp.pattern).length * cmp.stepTicks;
      const notes = pickNotes(targetSlot.frets, targetSlot.capo, cmp.pattern, cmp.stepTicks, durTicks, {
        stepSpecs: cmp.stepSpecs,
      });
      const bpm = bpmAt(project, tick());
      const secPerTick = 60 / (bpm * PPQ);
      const baseTime = s.now() + 0.02;
      for (const n of notes) {
        auditionHandles.push(
          s.schedule(
            {
              kind: "note",
              tick: n.tick,
              durationTicks: n.durationTicks,
              pitch: n.pitch,
              velocity: n.velocity,
              trackId: "__gtr_preview__",
              instrument: cmp.instrument,
              fingerstyle: cmp.pattern !== "strum",
              fx: track()?.fx,
              drum: false,
              gainDb: -4,
              pan: 0,
            },
            baseTime + n.tick * secPerTick,
            Math.max(0.05, n.durationTicks * secPerTick),
          ),
        );
      }
      if (cmp.sungNoteMidi !== null) {
        auditionHandles.push(
          s.schedule(
            {
              kind: "note",
              tick: 0,
              durationTicks: durTicks,
              pitch: cmp.sungNoteMidi,
              velocity: 82,
              trackId: "__gtr_sung_drone__",
              instrument: "choir-aah",
              drum: false,
              gainDb: -8,
              pan: 0,
            },
            baseTime,
            Math.max(0.8, durTicks * secPerTick),
          ),
        );
      }
      status(`Auditioned voicing ${slot}: ${targetSlot.label}` + (cmp.sungNoteMidi !== null ? " against sustained sung note" : ""));
      break;
    }
    case "gtr-apply-section": {
      const st = guitarWorkbenchState(draft);
      if (st.patternError) throw Error(st.patternError);
      const c = clip(), t = track();
      if (c?.kind !== "chord" || !t) throw Error("Select a chord clip first.");
      const targetSection = c.section?.trim().toLowerCase() ?? "";
      const updatedClips = t.clips.filter(cl => cl.kind === "chord" && (targetSection
        ? cl.section?.trim().toLowerCase() === targetSection : cl.id === c.id)).length;
      editTrack(
        t.id,
        (tr) => {
          selectCatalogInstrument(tr, st.instrument);
          for (const cl of tr.clips) {
            if (cl.kind !== "chord") continue;
            const matches = targetSection
              ? (cl.section?.trim().toLowerCase() ?? "") === targetSection
              : cl.id === c.id;
            if (!matches) continue;
            for (const [i, ch] of cl.chords.entries()) {
              ch.pattern = st.pattern;
              ch.stepTicks = st.stepTicks;
              ch.pickingSteps = st.stepSpecs;
              if (cl.id === c.id && i === st.selected) {
                ch.frets = [...st.frets];
                ch.capo = st.capo;
                ch.writtenSymbol = st.writtenSymbol ?? undefined;
                ch.rootOverride = st.rootOverride ?? undefined;
                if (st.adoptedSymbol) ch.symbol = st.adoptedSymbol;
              }
            }
          }
        },
        `Applied guitar pattern to section (${updatedClips} clip${updatedClips === 1 ? "" : "s"})`,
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
        current.pickingSteps = st.stepSpecs;
        if (st.adoptedSymbol) current.symbol = st.adoptedSymbol;
      }
      const tr = guitarTrackFromClip(source, {
        capo: st.capo,
        pattern: st.pattern,
        stepTicks: st.stepTicks,
      });
      selectCatalogInstrument(tr, st.instrument);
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
      const cutTick = snap(tick());
      const tm = coord().tempo;
      if (a === "split") {
        const [left, right] = splitClip(c, cutTick, tm, makeId(), { splitCrossingNotes: false });
        editTrack(trackId, (t) => {
          t.clips = t.clips.flatMap((x) => (x.id === c.id ? [left, right] : [x]));
        }, "Split clip");
        setSelection(trackId, right.id);
        render();
      } else if (a === "trim-start") {
        const trimmed = trimClipLeft(c, cutTick, tm);
        editClip(() => trimmed, "Trimmed clip start");
      } else {
        const newLen = cutTick - c.startTick;
        const trimmed = trimClipRight(c, newLen, tm);
        editClip(() => trimmed, "Trimmed clip end");
      }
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
      const amount = Number(b.dataset.semitones ?? b.dataset.amount);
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
    case "live-rig": {
      if (view !== "studio") switchView("studio");
      $("record").click();
      break;
    }
    case "seq-bar": {
      seqActiveBar = Math.max(0, Number(b.dataset.bar) || 0);
      render();
      break;
    }
    case "seq-audition": {
      const pitch = Number(b.dataset.pitch);
      if (Number.isFinite(pitch)) {
        const s = ensureSink();
        void s.resume().then(() => {
          s.schedule(
            { kind: "note", tick: 0, durationTicks: 120, pitch, velocity: 110, trackId: "__seq_aud__", instrument: "drums", drum: true, gainDb: -4, pan: 0 },
            s.ctx.currentTime + 0.005,
            0.22,
          );
        }).catch(() => {});
      }
      break;
    }
    case "seq-mute-lane": {
      const pitch = Number(b.dataset.pitch);
      if (Number.isFinite(pitch)) {
        if (seqMutedPitches.has(pitch)) seqMutedPitches.delete(pitch);
        else seqMutedPitches.add(pitch);
        sync();
        render();
      }
      break;
    }
    case "seq-rotate": {
      const dt = activeDrumTarget();
      const pitch = Number(b.dataset.pitch);
      const dir = Number(b.dataset.dir) || 1;
      if (dt && Number.isFinite(pitch)) {
        const specs = computeClipBarSpecs(dt.clip.startTick, dt.clip.lengthTicks, project.timeSignatures);
        const spec = specs[Math.max(0, Math.min(specs.length - 1, seqActiveBar))];
        const nextClip = rotateDrumLaneInClip(dt.clip, spec, pitch, dir, seqSwing);
        change((p) => {
          const tr = p.tracks.find((x) => x.id === dt.track.id);
          const idx = tr?.clips.findIndex((x) => x.id === dt.clip.id) ?? -1;
          if (tr && idx >= 0) tr.clips[idx] = nextClip;
        }, "Rotated drum lane");
      }
      break;
    }
    case "seq-clear-lane": {
      const dt = activeDrumTarget();
      const pitch = Number(b.dataset.pitch);
      if (dt && Number.isFinite(pitch)) {
        const specs = computeClipBarSpecs(dt.clip.startTick, dt.clip.lengthTicks, project.timeSignatures);
        const spec = specs[Math.max(0, Math.min(specs.length - 1, seqActiveBar))];
        const nextClip = clearDrumBarInClip(dt.clip, spec, pitch);
        change((p) => {
          const tr = p.tracks.find((x) => x.id === dt.track.id);
          const idx = tr?.clips.findIndex((x) => x.id === dt.clip.id) ?? -1;
          if (tr && idx >= 0) tr.clips[idx] = nextClip;
        }, "Cleared drum lane");
      }
      break;
    }
    case "seq-copy-bar": {
      const dt = activeDrumTarget();
      if (dt) {
        const specs = computeClipBarSpecs(dt.clip.startTick, dt.clip.lengthTicks, project.timeSignatures);
        if (specs.length > 1) {
          const srcIdx = Math.max(0, Math.min(specs.length - 1, seqActiveBar));
          const dstIdx = (srcIdx + 1) % specs.length;
          const nextClip = copyDrumBarInClip(dt.clip, specs[srcIdx], specs[dstIdx], seqSwing);
          seqActiveBar = dstIdx;
          change((p) => {
            const tr = p.tracks.find((x) => x.id === dt.track.id);
            const idx = tr?.clips.findIndex((x) => x.id === dt.clip.id) ?? -1;
            if (tr && idx >= 0) tr.clips[idx] = nextClip;
          }, `Copied Bar ${srcIdx + 1} to Bar ${dstIdx + 1}`);
        }
      }
      break;
    }
    case "seq-vary": {
      const dt = activeDrumTarget();
      if (dt) {
        const specs = computeClipBarSpecs(dt.clip.startTick, dt.clip.lengthTicks, project.timeSignatures);
        const spec = specs[Math.max(0, Math.min(specs.length - 1, seqActiveBar))];
        const nextClip = varyDrumBarInClip(dt.clip, spec, seqSwing);
        change((p) => {
          const tr = p.tracks.find((x) => x.id === dt.track.id);
          const idx = tr?.clips.findIndex((x) => x.id === dt.clip.id) ?? -1;
          if (tr && idx >= 0) tr.clips[idx] = nextClip;
        }, `Added variation & fill to Bar ${spec.barIndex + 1}`);
      }
      break;
    }
    case "seq-clear-bar": {
      const dt = activeDrumTarget();
      if (dt) {
        const specs = computeClipBarSpecs(dt.clip.startTick, dt.clip.lengthTicks, project.timeSignatures);
        const spec = specs[Math.max(0, Math.min(specs.length - 1, seqActiveBar))];
        const nextClip = clearDrumBarInClip(dt.clip, spec);
        change((p) => {
          const tr = p.tracks.find((x) => x.id === dt.track.id);
          const idx = tr?.clips.findIndex((x) => x.id === dt.clip.id) ?? -1;
          if (tr && idx >= 0) tr.clips[idx] = nextClip;
        }, `Cleared Bar ${spec.barIndex + 1}`);
      }
      break;
    }
    case "live-qwerty": {
      liveQwertyEnabled = !liveQwertyEnabled;
      if (!liveQwertyEnabled) releaseAllLiveVoices();
      status(liveQwertyEnabled ? "QWERTY piano keys ON (Z–M, Q–U)." : "QWERTY piano keys OFF.");
      render();
      break;
    }
    case "live-oct": {
      const dir = Number(b.dataset.dir) || 0;
      liveOctave = clamp(liveOctave + dir, 1, 6);
      render();
      break;
    }
    case "live-sustain": {
      setLiveSustain(!liveSustainDown);
      render();
      break;
    }
    case "midi-connect": {
      await webMidi.connect();
      render();
      break;
    }
    case "midi-punch": {
      midiPunchEnabled = !midiPunchEnabled;
      status(midiPunchEnabled ? "MIDI punch-in enabled (records inside loop range)." : "MIDI punch-in disabled.");
      render();
      break;
    }
    case "midi-record": {
      if (midiRecorder.isRecording) {
        stopMidiRecording();
      } else {
        await startMidiRecording();
      }
      break;
    }
    case "midi-panic": {
      panicAllVoices();
      status("All notes off (Panic).");
      render();
      break;
    }
    case "midi-import": {
      document.querySelector(".menu")?.removeAttribute("open");
      const inp = document.getElementById("midi-file-input") as HTMLInputElement | null;
      if (inp) { inp.value = ""; inp.click(); }
      break;
    }
    case "close-midi-import": {
      pendingMidiImport = null;
      (document.getElementById("midi-import-dialog") as HTMLDialogElement | null)?.close();
      break;
    }
    case "confirm-midi-import": {
      if (!pendingMidiImport) break;
      const dlg = document.getElementById("midi-import-dialog") as HTMLDialogElement | null;
      const checked = [...(dlg?.querySelectorAll<HTMLInputElement>('input[name="midi-tr"]:checked') ?? [])].map((el) => el.value);
      const modeEl = dlg?.querySelector<HTMLInputElement>('input[name="midi-mode"]:checked');
      const importMode = (modeEl?.value === "align-current" ? "align-current" : "new-project") as "new-project" | "align-current";
      try {
        const imported = importMidiToProject(pendingMidiImport, {
          mode: importMode,
          selectedTrackIds: checked,
          projectName: "Imported MIDI",
          currentProject: project,
        });
        if (importMode === "new-project") {
          project = imported;
          const firstTr = project.tracks[0];
          setSelection(firstTr?.id ?? "", firstTr?.clips[0]?.id ?? "");
          dirty = true;
          sync();
          render();
          status(`Imported MIDI as new project (${project.tracks.length} track(s)).`);
        } else {
          change(() => {
            project = imported;
          }, `Imported ${checked.length} MIDI track(s)`);
          const lastTr = project.tracks[project.tracks.length - 1];
          if (lastTr) setSelection(lastTr.id, lastTr.clips[0]?.id ?? "");
          status(`Added ${checked.length} MIDI track(s) aligned to current tempo.`);
        }
        pendingMidiImport = null;
        dlg?.close();
      } catch (err) {
        fail(err);
      }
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
        const src = p.tracks.find(t => t.id === trackId);
        if (src?.synthPatch && arpConfig.instrument === "synth") newTr.synthPatch = cloneSynthPatch(src.synthPatch);
        if (src?.samplerPatch && arpConfig.instrument === src.instrument) newTr.samplerPatch = cloneSamplerPatch(src.samplerPatch);
        newTr.clips.push(generated);
        p.tracks.push(newTr);
        trackId = newTr.id;
        clipId = generated.id;
      }, "Generated " + label + " track");
      status("Created " + label + " MIDI track.");
      break;
    }
    case "arp-preview": {
      const sel = clip();
      let sourceChord = sel?.kind === "chord" ? sel : undefined;
      if (!sourceChord) {
        for (const tr of project.tracks) {
          if (tr.kind === "chord") {
            const first = tr.clips.find((c): c is ChordClip => c.kind === "chord");
            if (first) { sourceChord = first; break; }
          }
        }
      }
      if (!sourceChord) {
        status("Add a Chord track first to preview the arpeggiator.");
        break;
      }
      const previewClip = generateArpClip(sourceChord, arpConfig, "__arp_preview__");
      const previewNotes = previewClip.notes.slice(0, 16);
      const s = ensureSink();
      const tempo = new TempoMap(project.tempoMap);
      for (const h of arpPreviewHandles) { try { s.cancel(h); } catch { /* ignore */ } }
      arpPreviewHandles = [];
      const activeSynthPatch = arpConfig.instrument === "synth" ? track()?.synthPatch : undefined;
      const activeSamplerPatch = arpConfig.instrument === track()?.instrument ? track()?.samplerPatch : undefined;
      const handles = arpPreviewHandles;
      void s.resume().then(() => {
        const now = s.ctx.currentTime + 0.02;
        if (handles !== arpPreviewHandles) return;
        const baseSec = tempo.tickToSeconds(previewClip.startTick);
        for (const n of previewNotes) {
          const t0 = now + Math.max(0, tempo.tickToSeconds(previewClip.startTick + n.tick) - baseSec);
          const dur = Math.max(0.06, tempo.secondsBetween(previewClip.startTick + n.tick, previewClip.startTick + n.tick + n.durationTicks));
          const handle = s.schedule(
            { kind: "note", tick: n.tick, durationTicks: n.durationTicks, pitch: n.pitch, velocity: n.velocity, trackId: "__arp_preview__", instrument: arpConfig.instrument, samplerPatch: activeSamplerPatch, ...(activeSynthPatch ? { synthPatch: activeSynthPatch, bpm: tempo.bpmAt(previewClip.startTick + n.tick) } : {}), drum: false, gainDb: -5, pan: 0 },
            t0,
            dur,
          );
          arpPreviewHandles.push(handle);
        }
      }).catch(() => {});
      status("Previewing " + previewNotes.length + " notes (" + arpConfig.instrument + ") — project unchanged.");
      break;
    }
    case "arp-replace": {
      const targetTr = track();
      if (!targetTr || targetTr.kind !== "midi") {
        status("Select a MIDI track first to replace its clips.");
        break;
      }
      const sel = clip();
      let sourceChord = sel?.kind === "chord" ? sel : undefined;
      if (!sourceChord) {
        for (const tr of project.tracks) {
          if (tr.kind === "chord") {
            const first = tr.clips.find((c): c is ChordClip => c.kind === "chord");
            if (first) { sourceChord = first; break; }
          }
        }
      }
      if (!sourceChord) {
        status("Add a Chord track first so the Arpeggiator has chords to follow.");
        break;
      }
      const generated = generateArpClip(sourceChord, arpConfig, makeId());
      change((p) => {
        const tr = p.tracks.find((x) => x.id === targetTr.id);
        if (!tr) return;
        if (tr.instrument !== arpConfig.instrument) selectCatalogInstrument(tr, arpConfig.instrument);
        tr.clips = [generated];
        clipId = generated.id;
      }, "Replaced " + targetTr.name + " with Arp");
      status("Replaced " + targetTr.name + " with generated pattern.");
      break;
    }
    case "seq-preview-bar": {
      const dt = activeDrumTarget();
      if (!dt) break;
      const specs = computeClipBarSpecs(dt.clip.startTick, dt.clip.lengthTicks, project.timeSignatures);
      const spec = specs[Math.max(0, Math.min(specs.length - 1, seqActiveBar))];
      if (!spec) break;
      const barNotes = dt.clip.notes.filter(
        (n) => !seqMutedPitches.has(n.pitch) && n.tick >= spec.barStartRelTick && n.tick < spec.barStartRelTick + spec.barLengthTicks,
      );
      const s = ensureSink();
      const tempo = new TempoMap(project.tempoMap);
      void s.resume().then(() => {
        const now = s.ctx.currentTime + 0.02;
        const barStartAbs = dt.clip.startTick + spec.barStartRelTick;
        const baseSec = tempo.tickToSeconds(barStartAbs);
        for (const n of barNotes) {
          const abs = dt.clip.startTick + n.tick;
          const t0 = now + Math.max(0, tempo.tickToSeconds(abs) - baseSec);
          s.schedule(
            { kind: "note", tick: n.tick, durationTicks: n.durationTicks, pitch: n.pitch, velocity: n.velocity, trackId: "__seq_preview__", instrument: "drums", drum: true, gainDb: -4, pan: 0 },
            t0,
            0.16,
          );
        }
      }).catch(() => {});
      status("Previewing Bar " + (seqActiveBar + 1) + " (" + barNotes.length + " hits) — project unchanged.");
      break;
    }
    case "page":
      page = Math.max(0, page + (Number(b.dataset.dir ?? b.dataset.amount) || 0));
      render();
      break;
    case "lesson-mode":
      showSessions = b.dataset.mode === "sessions";
      selectedLesson = "";
      render();
      document.querySelector<HTMLButtonElement>('.lesson-modes [aria-pressed="true"]')?.focus({preventScroll:true});
      break;
    case "pl-open-suggested":
    case "lesson-open": {
      libraryScroll = window.scrollY;
      selectedLesson = b.dataset.lesson ?? "";
      pendingImportPreview = null;
      if (selectedLesson) {
        const spec = getExerciseForLesson(selectedLesson);
        practiceStore = setResumePoint(practiceStore, selectedLesson, spec.id);
        if (view !== "lessons") switchView("lessons");
      }
      render();
      window.scrollTo(0, 0);
      $("main").focus({ preventScroll: true });
      break;
    }
    case "pl-pick-path": {
      const pName = b.dataset.path ?? "All";
      category = category === pName ? "All" : pName;
      lessonFilter.category = category;
      render();
      break;
    }
    case "pl-resume-exercise": {
      selectedLesson = b.dataset.lesson ?? "";
      if (selectedLesson) {
        render();
        document.querySelector<HTMLElement>(".pl-exercise-card")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      break;
    }
    case "pl-jump-ahead": {
      const targetId = b.dataset.lesson ?? "finish";
      const fromId = practiceStore.resume?.lessonId ?? lessons[0].id;
      practiceStore = setJumpReturnLesson(practiceStore, fromId);
      selectedLesson = targetId;
      render();
      window.scrollTo(0, 0);
      break;
    }
    case "pl-return-jump": {
      const retId = b.dataset.lesson ?? practiceStore.jumpReturnLessonId ?? "";
      practiceStore = setJumpReturnLesson(practiceStore, undefined);
      selectedLesson = retId;
      render();
      window.scrollTo(0, 0);
      break;
    }
    case "pl-toggle-hint": {
      exShowHint = !exShowHint;
      render();
      break;
    }
    case "pl-toggle-reading": {
      const lid = b.dataset.lesson ?? selectedLesson;
      if (lid) {
        const cur = getLessonStates(practiceStore, lid);
        practiceStore = updateLessonState(practiceStore, lid, { reading: !cur.reading });
        render();
      }
      break;
    }
    case "pl-mark-reading": {
      const lid = b.dataset.lesson ?? selectedLesson;
      if (lid) {
        practiceStore = updateLessonState(practiceStore, lid, { reading: true });
      }
      break;
    }
    case "pl-toggle-assignment": {
      const lid = b.dataset.lesson ?? selectedLesson;
      if (lid) {
        const cur = getLessonStates(practiceStore, lid);
        practiceStore = updateLessonState(practiceStore, lid, { assignment: !cur.assignment });
        render();
      }
      break;
    }
    case "pl-open-studio-from-lesson": {
      studioReturnLessonId = b.dataset.lesson ?? selectedLesson;
      switchView("studio");
      break;
    }
    case "pl-back-to-lesson": {
      const lid = b.dataset.lesson ?? studioReturnLessonId;
      if (lid) {
        selectedLesson = lid;
        switchView("lessons");
      }
      break;
    }
    case "pl-dismiss-return": {
      studioReturnLessonId = "";
      render();
      break;
    }
    case "pl-import-cancel": {
      pendingImportPreview = null;
      render();
      status("Practice import cancelled. Your project and Songbook were not changed.");
      break;
    }
    case "pl-import-scratch": {
      const lid = b.dataset.lesson ?? pendingImportPreview?.lessonId ?? selectedLesson;
      const l = lessons.find((x) => x.id === lid);
      pendingImportPreview = null;
      if (l?.progression) {
        const scratch = starterProject(makeId(), false);
        scratch.name = "Practice: " + l.title.slice(0, 48);
        load(scratch, false);
        draft = l.progression;
        beats = 4;
        addChords(parseProgression(draft), true, l.title.slice(0, 80));
        if (l.category === "Guitar") dock = "Guitar";
        studioReturnLessonId = l.id;
        switchView("studio");
        status("Opened isolated scratch project for " + l.title + ".");
      }
      break;
    }
    case "pl-import-append": {
      const lid = b.dataset.lesson ?? pendingImportPreview?.lessonId ?? selectedLesson;
      const l = lessons.find((x) => x.id === lid);
      pendingImportPreview = null;
      if (l?.progression) {
        draft = l.progression;
        beats = 4;
        addChords(parseProgression(draft), true, l.title.slice(0, 80));
        if (l.category === "Guitar") dock = "Guitar";
        studioReturnLessonId = l.id;
        switchView("studio");
        status("Appended practice progression. Press Undo once to reverse.");
      }
      break;
    }
    case "pl-open-linked": {
      const linkId = b.dataset.linkId ?? "";
      const found = practiceStore.links.find((x) => x.id === linkId);
      if (found) {
        studioReturnLessonId = found.lessonId;
        switchView("studio");
        status("Opened Studio for linked assignment: " + found.lessonTitle);
      }
      break;
    }
    case "pl-relink": {
      const linkId = b.dataset.linkId ?? "";
      if (linkId) {
        practiceStore = relinkSavedProject(practiceStore, linkId, project);
        render();
        status("Re-linked saved assignment to " + project.name + ".");
      }
      break;
    }
    case "nb-group": {
      const g = b.dataset.group;
      if (g === "project" || g === "lesson") {
        notebookGroupBy = g;
        render();
      }
      break;
    }
    case "pl-harmony-bass": {
      const bassId = b.dataset.bass ?? "C";
      exStates.harmony = { ...exStates.harmony, selectedBassId: bassId, checked: undefined };
      render();
      break;
    }
    case "pl-guitar-pick": {
      const vid = b.dataset.voicing ?? "";
      exStates.guitar = { ...exStates.guitar, selectedId: vid, checked: undefined };
      render();
      break;
    }
    case "pl-voice-octave": {
      const oct = Number(b.dataset.octave);
      if (oct === -12 || oct === 0 || oct === 12) {
        exStates.voice = { ...exStates.voice, octaveShift: oct, checked: undefined };
        render();
      }
      break;
    }
    case "pl-voice-verify": {
      const role = b.dataset.role as "root" | "third" | "fifth" | undefined;
      if (role) {
        const res = checkVoiceChordToneMatch(exStates.voice, role, "ear-button");
        exStates.voice = { ...exStates.voice, matchedVia: "ear-button", checked: res };
        if (res.passed && selectedLesson) {
          practiceStore = updateLessonState(practiceStore, selectedLesson, { practice: true });
        }
        render();
      }
      break;
    }
    case "pl-voice-mic":
      await singBack("lesson");
      break;
    case "pl-lyric-syl": {
      const idx = Number(b.dataset.index);
      if (Number.isInteger(idx)) {
        const exists = exStates.lyrics.marked.includes(idx);
        exStates.lyrics = {
          ...exStates.lyrics,
          marked: exists
            ? exStates.lyrics.marked.filter((n) => n !== idx)
            : [...exStates.lyrics.marked, idx].sort((a, c) => a - c),
          checked: undefined,
        };
        render();
      }
      break;
    }
    case "pl-lyric-pickup": {
      exStates.lyrics = { ...exStates.lyrics, pickup: !exStates.lyrics.pickup, checked: undefined };
      render();
      break;
    }
    case "pl-prod-pick": {
      const cid = b.dataset.change ?? "";
      exStates.production = { ...exStates.production, selectedId: cid, checked: undefined };
      render();
      break;
    }
    case "pl-prod-next": {
      exStates.production = createProductionAbState(exStates.production.scenarioIndex + 1);
      render();
      break;
    }
    case "pl-ex-play": {
      const kind = b.dataset.kind ?? "";
      if (kind === "melody-a") {
        await playEarEvents(buildMelodyEndingPlayback(exStates.melody.original), "Playing original motif (A)…");
      } else if (kind === "melody-b") {
        await playEarEvents(
          buildMelodyEndingPlayback([...exStates.melody.original.slice(0, 5), ...exStates.melody.ending]),
          "Playing your motif ending variation (B)…",
        );
      } else if (kind === "harmony-a") {
        await playEarEvents(buildHarmonyBassPlayback(48), "Playing held melody over original C bass…");
      } else if (kind === "harmony-b") {
        const optBass = HARMONY_BASS_OPTIONS.find((o) => o.id === exStates.harmony.selectedBassId) ?? HARMONY_BASS_OPTIONS[0];
        await playEarEvents(buildHarmonyBassPlayback(optBass.bassMidi), "Playing held melody over " + optBass.label + "…");
      } else if (kind === "guitar-start") {
        await playEarEvents(buildGuitarStrumPlayback(GUITAR_START_VOICING.midi), "Strumming starting C major (x32010)…");
      } else if (kind === "guitar-voicing") {
        const v = GUITAR_CANDIDATE_VOICINGS.find((x) => x.id === b.dataset.voicing);
        if (v) await playEarEvents(buildGuitarStrumPlayback(v.midi), "Strumming " + v.label + "…");
      } else if (kind === "voice-chord") {
        await playEarEvents(buildVoiceChordPlayback(exStates.voice), "Playing C major chord + target chord tone…");
      } else if (kind === "lyrics-beat") {
        await playEarEvents(buildLyricsBeatPlayback(exStates.lyrics.marked, exStates.lyrics.pickup), "Playing 4-beat stress pulse…");
      } else if (kind === "prod-a") {
        exStates.production.listenedA = true;
        render();
        await playEarEvents(PRODUCTION_AB_SCENARIOS[exStates.production.scenarioIndex].mixA, "Playing Mix A…");
      } else if (kind === "prod-b") {
        exStates.production.listenedB = true;
        render();
        await playEarEvents(PRODUCTION_AB_SCENARIOS[exStates.production.scenarioIndex].mixB, "Playing Mix B…");
      }
      break;
    }
    case "pl-ex-check": {
      const kind = b.dataset.kind ?? "";
      let passed = false;
      if (kind === "melody-ending") {
        exStates.melody.checked = checkMelodyEndingVariation(exStates.melody);
        passed = exStates.melody.checked.passed;
      } else if (kind === "harmony-bass") {
        exStates.harmony.checked = checkHarmonyBassChange(exStates.harmony);
        passed = exStates.harmony.checked.passed;
      } else if (kind === "guitar-voicing") {
        exStates.guitar.checked = checkGuitarVoicingChoice(exStates.guitar);
        passed = exStates.guitar.checked.passed;
      } else if (kind === "lyrics-stress") {
        exStates.lyrics.checked = checkLyricsStress(exStates.lyrics);
        passed = exStates.lyrics.checked.passed;
      } else if (kind === "production-ab") {
        exStates.production.checked = checkProductionAbChoice(exStates.production);
        passed = exStates.production.checked.passed;
      }
      if (passed && selectedLesson) {
        practiceStore = updateLessonState(practiceStore, selectedLesson, { practice: true });
      }
      render();
      break;
    }
    case "lesson-back": {
      const id = selectedLesson;
      selectedLesson = "";
      render();
      const source = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-act="lesson-open"]'))
        .find(button => button.dataset.lesson === id);
      window.scrollTo(0, libraryScroll);
      source?.scrollIntoView({ block: "nearest" });
      source?.focus({ preventScroll: true });
      break;
    }
    case "lesson-example": {
      const l = lessons.find((x) => x.id === b.dataset.lesson);
      if (l?.progression) {
        const parsed = parseProgression(l.progression);
        const nextBarNum = Math.floor(nextBar(endTick()) / (PPQ * 4)) + 1;
        pendingImportPreview = buildImportPreview(l, project, parsed.length, nextBarNum);
        render();
      }
      break;
    }
    case "lesson-complete": {
      const l = lessons.find((x) => x.id === selectedLesson);
      if (l) {
        lp(l.id).done = l.steps.map((_, i) => i);
        practiceStore = updateLessonState(practiceStore, l.id, { practice: true });
        saveProgress();
        render();
        status("Lesson completed. Great work.");
      }
      break;
    }
    case "timer":
      timerLesson = b.dataset.lesson ?? "";
      timerPausedRemaining = 0;
      timerEnd = Date.now() + 1500000;
      render();
      break;
    case "timer-pause": {
      const lid = b.dataset.lesson ?? selectedLesson;
      if (timerLesson === lid && timerEnd > Date.now()) {
        timerPausedRemaining = Math.max(0, timerEnd - Date.now());
        timerEnd = 0;
      } else if (timerLesson === lid && timerPausedRemaining > 0) {
        timerEnd = Date.now() + timerPausedRemaining;
        timerPausedRemaining = 0;
      }
      render();
      break;
    }
    case "assignment": {
      const l = lessons.find((x) => x.id === selectedLesson)!;
      const notesText = lp(l.id).notes;
      saveAssignment(project, l.title, notesText);
      const selectedClip = clip();
      const added = addSavedProjectLink(practiceStore, {
        lessonId: l.id,
        lessonTitle: l.title,
        projectId: project.id,
        projectName: project.name,
        sectionLabel: (selectedClip && "section" in selectedClip && selectedClip.section) || selectedClip?.name || "Current arrangement",
        clipId: selectedClip?.id,
        lyricExcerpt: notesText.slice(0, 120),
        reflection: notesText,
      });
      practiceStore = added.store;
      render();
      status("Saved assignment to Songbook and linked to " + project.name + ".");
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
    case "hear-chord":
    case "hear-pitch": {
      const notes = a === "hear-chord" ? selectedHarmony()?.pitches : [Number(b.dataset.pitch)];
      if (!notes?.length || !notes.every(n => Number.isInteger(n) && n >= 48 && n <= 71)) break;
      const t = track();
      const token = auditionToken;
      const s = ensureSink();
      await s.resume();
      if (token !== auditionToken) break;
      const start = s.now() + 0.01;
      const instrument = t && (t.kind === "chord" || t.kind === "midi") ? t.instrument : "piano";
      for (const pitch of notes) {
        if (chordHandles.length >= 32) s.cancel(chordHandles.shift());
        chordHandles.push(s.schedule({
          kind: "note", pitch, velocity: 88, tick: 0, durationTicks: PPQ,
          trackId: "__chord_preview__", instrument, drum: false,
          gainDb: notes.length > 1 ? -9 : -4, pan: 0,
        }, start, notes.length > 1 ? 1.1 : 0.68));
      }
      b.classList.remove("sounding");
      void b.offsetWidth;
      b.classList.add("sounding");
      break;
    }
    case "instrument-preview": {
      const t = track();
      if (!t) break;
      if (transport?.state === "playing") transport.pause();
      stopAudition();
      const token = auditionToken;
      const s = ensureSink();
      await s.resume();
      if (token !== auditionToken) break;
      // stopAudition retires the graph. Initialize this preview with the saved inserts.
      s.graph.ensureTrackChannel(t.id, t);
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
      markEarPlaying(b, earLab.current.playback);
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
        const fb = document.querySelector<HTMLElement>(".lq-explanation, .lq-btn--next, [data-act='quiz-next']");
        if (fb) {
          if (!fb.hasAttribute("tabindex") && fb.tagName !== "BUTTON") fb.tabIndex = -1;
          fb.focus({ preventScroll: true });
        }
      }
      break;
    }
    case "quiz-next": {
      if (!selectedLesson) break;
      const qs = getLessonQuiz(selectedLesson);
      const next = nextQuizQuestion(getQuizSession(selectedLesson));
      quizSessions[selectedLesson] = next;
      if (next.completed && next.reviewMode === "all" && qs.length > 0) {
        const summary = computeQuizSummary(next, qs);
        if (summary.answered > 0) {
          saveQuizProgress(selectedLesson, summary);
          practiceStore = updateLessonState(practiceStore, selectedLesson, { quiz: true });
        }
      }
      render();
      const targetEl = document.querySelector<HTMLElement>(
        next.completed ? ".lq-summary__headline, .lq-summary" : ".lq-question, .lq-option"
      );
      if (targetEl) {
        if (!targetEl.hasAttribute("tabindex") && targetEl.tagName !== "BUTTON") targetEl.tabIndex = -1;
        targetEl.focus({ preventScroll: true });
      }
      break;
    }
    case "quiz-prev": {
      if (!selectedLesson) break;
      quizSessions[selectedLesson] = prevQuizQuestion(getQuizSession(selectedLesson));
      render();
      const qEl = document.querySelector<HTMLElement>(".lq-question, .lq-option");
      if (qEl) {
        if (!qEl.hasAttribute("tabindex") && qEl.tagName !== "BUTTON") qEl.tabIndex = -1;
        qEl.focus({ preventScroll: true });
      }
      break;
    }
    case "quiz-jump": {
      if (!selectedLesson) break;
      const idx = Number(b.dataset.index);
      if (Number.isInteger(idx)) {
        quizSessions[selectedLesson] = jumpToQuizQuestion(getQuizSession(selectedLesson), idx);
        render();
        const qEl = document.querySelector<HTMLElement>(".lq-question, .lq-option");
        if (qEl) {
          if (!qEl.hasAttribute("tabindex") && qEl.tagName !== "BUTTON") qEl.tabIndex = -1;
          qEl.focus({ preventScroll: true });
        }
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
    case "quiz-top": {
      window.scrollTo({ top: 0, behavior: "smooth" });
      const headingEl = document.querySelector<HTMLElement>("main#main.lessons h1");
      if (headingEl) {
        headingEl.tabIndex = -1;
        headingEl.focus({ preventScroll: true });
      }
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
      await playEarEvents(fetState.current.cadenceAndNotePlayback, `Playing ${fetState.current.cadenceLabel} + target note…`, b);
      break;
    }
    case "fet-play-note": {
      await playEarEvents(fetState.current.noteOnlyPlayback, "Replaying target note…", b);
      break;
    }
    case "fet-play-resolution": {
      await playEarEvents(fetState.current.resolutionPlayback, `Resolving ${fetState.current.targetDegree.resolutionLabel}…`, b);
      break;
    }
    case "fet-preview-cadence":
    case "fet-play-context": {
      await playEarEvents(fetState.current.cadenceOnlyPlayback, "Playing cadence context only…", b);
      break;
    }
    case "fet-play-mistake": {
      const cmp = buildMistakenComparisonPlayback(fetState.current, fetState.lastChoiceId ?? "");
      await playEarEvents(cmp.mistakenPlayback, "Playing your picked degree against the same cadence…", b);
      break;
    }
    case "fet-play-correct": {
      const cmp = buildMistakenComparisonPlayback(fetState.current, fetState.lastChoiceId ?? "");
      await playEarEvents(cmp.correctPlayback, "Playing the actual degree against the same cadence…", b);
      break;
    }
    case "fet-play-deg4-i": {
      const d4 = buildDegree4ComparisonPlayback(fetState.current.key, fetState.current.mode);
      await playEarEvents(d4.overI, "Playing scale degree 4 over I (unsettled, pulls down to 3)…");
      break;
    }
    case "fet-play-deg4-iv": {
      const d4 = buildDegree4ComparisonPlayback(fetState.current.key, fetState.current.mode);
      await playEarEvents(d4.overIV, "Playing scale degree 4 over IV (stable root)…");
      break;
    }
    case "fet-targeted-review": {
      const started = startTargetedReviewSession(fetState, fetHistory);
      fetState = started.state;
      render();
      await playEarEvents(fetState.current.cadenceAndNotePlayback, started.plan.reason);
      break;
    }
    case "fet-reset-history": {
      fetHistory = resetFetLocalHistory();
      render();
      status("Local browser ear-training history cleared.");
      break;
    }
    case "fet-sing-back":
      await singBack("ear");
      break;
    case "fet-answer": {
      const deg = b.dataset.degree ?? "";
      if (deg && !fetState.answered) {
        const prevLen = fetState.history.length;
        fetState = answerFetQuestion(fetState, deg);
        if (fetState.history.length > prevLen) {
          const item = fetState.history[fetState.history.length - 1];
          const isRep = fetState.history.slice(0, -1).some((h) => h.targetId === item.targetId);
          fetHistory = recordFetLocalAttempt(fetHistory, item, isRep);
        }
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
      await playEarEvents(fetState.current.cadenceAndNotePlayback, "Started new " + fetState.config.sessionLength + "-question Functional Ear set…");
      break;
    }
    case "arm": {
      const targetId = b.dataset.track ?? trackId;
      change((p) => {
        for (const t of p.tracks) {
          if (t.id === targetId && t.kind === "audio") {
            t.armed = !t.armed;
            if (!t.armed) delete t.armed;
          } else if (t.armed) {
            delete t.armed;
          }
        }
      }, "Toggled track record arm");
      const armedTr = project.tracks.find((t) => t.id === targetId && t.armed);
      if (armedTr) setSelection(armedTr.id);
      render();
      break;
    }
    case "disarm-all": {
      change((p) => {
        for (const t of p.tracks) delete t.armed;
      }, "Disarmed tracks");
      render();
      break;
    }
    case "open-rig": {
      document.getElementById("record")?.click();
      break;
    }
    case "take-star":
    case "take-select":
    case "take-promote":
    case "take-remove":
    case "take-add":
    case "take-drop":
    case "take-create":
    case "take-clear":
    case "take-undo":
    case "take-redo":
    case "take-toggle-hidden":
    case "take-nudge-seam":
    case "take-audition-seam":
    case "take-bounce":
    case "take-ab":
    case "take-ab-play":
    case "take-rename":
    case "take-hide":
    case "take-discard":
    case "take-restore": {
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
          status("Auditioning " + (c.name || tr.name));
        },
        auditionRange: async (startTick, endTick) => {
          if (endTick <= startTick) return;
          const s = ensureSink();
          await s.resume();
          const session = project;
          const token = auditionToken;
          await prepareAudio(session, db);
          if (token !== auditionToken || session !== project) return;
          s.syncProject(session);
          await s.preparePlugins();
          if (token !== auditionToken || session !== project) return;
          seek(startTick);
          if (transport) {
            transport.setEndTick(endTick);
            transport.play();
          }
          status("Auditioning seam with context…");
        },
        bounceComp: async (compTrack) => {
          status("Bouncing comp to WAV…");
          const soloProj: Project = {
            ...project,
            tracks: [
              { ...compTrack, mute: false, solo: false },
            ],
          };
          await prepareAudio(soloProj, db, true);
          const wav = await mixdown(soloProj);
          const minTick = compTrack.clips.reduce((m, c) => Math.min(m, c.startTick), Infinity);
          await addTake(
            {
              project: () => project,
              db,
              tick,
              click: () => click,
              seek,
              stop: () => { stopAudition(); transport?.stop(); seekTick = 0; renderTransport(); },
              change,
              select: setSelection,
              selectedTrack: track,
              render,
              status,
              sink: () => sink,
            },
            project,
            Number.isFinite(minTick) ? minTick : 0,
            wav,
            "audio/wav",
            `${compTrack.name} (Bounce)`,
            { forceNewTrack: true },
          );
        },
      });
      if (a === "take-star") localSet("pr-stars-" + project.id, [...starredTakes]);
      break;
    }
    case "ss-open": {
      smartSearchOpen = true;
      stopAudition();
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
      smartSearchSelectedKey = null;
      stopAudition();
      renderSmartSearchHost(true);
      break;
    }
    case "ss-filter": {
      const f = (b.dataset.filter ?? "all") as SearchCategoryFilter;
      smartSearchFilter = f;
      smartSearchSelectedKey = null;
      stopAudition();
      renderSmartSearchHost(false, `.ss-filter-pill[data-filter="${f}"]`);
      break;
    }
    case "ss-prompt": {
      smartSearchQuery = b.dataset.query ?? "";
      smartSearchFilter = "all";
      smartSearchSelectedKey = null;
      stopAudition();
      renderSmartSearchHost(true);
      break;
    }
    case "ss-select-result": {
      const key = b.dataset.ssKey ?? null;
      if (key) {
        if (smartSearchSelectedKey !== key) stopAudition();
        smartSearchSelectedKey = key;
        renderSmartSearchHost(false, `.ss-row-select[data-ss-key="${CSS.escape(key)}"]`);
      }
      break;
    }
    case "ss-compare-dry":
    case "ss-audition": {
      const recipe = ALL_SMART_RECIPES.find(r => r.id === b.dataset.recipe);
      if (b.dataset.recipe && !recipe) throw Error("This recipe is unavailable.");
      if (recipe) {
        const row = b.closest<HTMLElement>("[data-ss-row]");
        if (row?.dataset.ssRow && row.dataset.ssRow !== smartSearchSelectedKey) {
          smartSearchSelectedKey = row.dataset.ssRow;
          renderSmartSearchHost(false, `[data-ss-row="${CSS.escape(smartSearchSelectedKey)}"] .ss-row-audition`);
        }
        const dry = a === "ss-compare-dry";
        const chain = resolveRecipeChain(recipe, { macroValues: smartSearchMacros.get(recipe.id) });
        await auditionInstrument(chain.instrument, dry ? undefined : chain.fx, undefined,
          dry ? undefined : instantiateResolvedDevices(chain), dry ? "dry" : "wet");
      } else {
        await auditionInstrument(b.dataset.instrument ?? "piano", b.dataset.custom ? lastSmartSearchResponse?.aiSuggestion?.fx : undefined);
      }
      break;
    }
    case "ss-use-instrument": {
      stopAudition();
      const inst = b.dataset.instrument ?? "piano";
      const meta = getInstrumentMeta(inst);
      const fromBrowser = Boolean(b.closest(".sound-browser"));
      const cur = fromBrowser ? getDeviceBrowserTargetTrack() : track();
      const isCompat = Boolean(cur && cur.kind !== "audio" && (Boolean(meta.isDrum) === (cur.kind === "drum")));
      if (isCompat && cur) {
        if (!confirmInstrumentReplacement(cur)) break;
        recordRecentSound(meta.id);
        change((p) => {
          const t = p.tracks.find((tr) => tr.id === cur.id);
          if (t) selectCatalogInstrument(t, meta.id);
        }, "Set instrument to " + meta.label);
        setSelection(cur.id);
        smartSearchOpen = false;
        renderSmartSearchHost();
        switchView("studio");
        status("Applied " + meta.label + " to " + cur.name);
      } else if (fromBrowser) {
        const entry = deviceCatalog.entries.find((e) => e.id === meta.id);
        const compat = entry ? evaluateDeviceCompatibility(entry, cur?.kind ?? null, cur?.name) : null;
        status(compat?.reason ?? "Selected track is incompatible — use + New track.");
      } else {
        const nt = makeTrack(meta.isDrum ? "drum" : "midi", project.tracks.length, undefined, {
          name: meta.label,
          instrument: meta.id,
        });
        change((p) => p.tracks.push(nt), "Added " + meta.label + " track");
        setSelection(nt.id);
        smartSearchOpen = false;
        renderSmartSearchHost();
        switchView("studio");
        status("Applied " + meta.label + " to " + (track()?.name ?? "track"));
      }
      break;
    }
    case "ss-add-instrument": {
      stopAudition();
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
    case "ss-apply-mode": {
      smartSearchApplyMode = b.dataset.mode === "append" ? "append" : "replace";
      const pane = document.querySelector(".ss-detail-pane");
      const top = pane?.scrollTop ?? 0;
      renderSmartSearchHost(false, `[data-act="ss-apply-mode"][data-mode="${smartSearchApplyMode}"]`);
      const nextPane = document.querySelector(".ss-detail-pane");
      if (nextPane) nextPane.scrollTop = top;
      break;
    }
    case "ss-preview-stop": {
      stopAudition();
      document.querySelector<HTMLElement>('.ss-detail-card [data-act="ss-audition"]')?.focus({preventScroll: true});
      status("Preview stopped");
      break;
    }
    case "ss-save-preset": {
      const rec = ALL_SMART_RECIPES.find((r) => r.id === b.dataset.recipe);
      if (!rec) break;
      const notice = document.getElementById("ss-preset-notice");
      try {
        const resolved = resolveRecipeChain(rec, { macroValues: smartSearchMacros.get(rec.id) });
        const saved = saveResolvedChainAsPreset(rec.title, resolved);
        if (notice) notice.textContent = "Saved insert preset · " + saved.name;
        status("Saved preset: " + saved.name);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Could not save preset";
        if (notice) notice.textContent = message;
        status(message);
      }
      break;
    }
    case "ss-add-effect": {
      stopAudition();
      const typeId = b.dataset.pluginType;
      const current = track();
      if (!typeId || !current) break;
      const budget = checkPluginBudget(project.tracks, current.id, 1);
      if (!budget.ok) { status(budget.message); break; }
      const def = defaultPluginRegistry.get(typeId);
      if (!def || def.metadataOnly) break;
      editTrack(current.id, t => { addTrackDevice(t, typeId); }, "Inserted " + def.name);
      dock = "FX Rack";
      smartSearchOpen = false;
      renderSmartSearchHost();
      switchView("studio");
      status("Inserted " + def.name + " on " + current.name);
      break;
    }
    case "ss-new-track-custom":
    case "ss-apply-custom":
    case "ss-new-track-recipe":
    case "ss-apply-recipe": {
      stopAudition();
      if (a === "ss-apply-recipe" && b.dataset.deviceId) {
        const entry = deviceCatalog.entries.find(e => e.id === b.dataset.deviceId);
        if (entry && applyDeviceEntryToTrack(entry)) dock = "FX Rack";
        render();
        break;
      }
      const isCustom = a.endsWith("custom");
      const rec = isCustom ? undefined : ALL_SMART_RECIPES.find(r => r.id === b.dataset.recipe);
      const rig = isCustom ? lastSmartSearchResponse?.aiSuggestion : rec;
      if (!rig) break;
      const resolved = rec ? resolveRecipeChain(rec, b.dataset.deviceId ? {} : { macroValues: smartSearchMacros.get(rec.id) }) : null;
      const current = track();
      const voice = resolved?.instrument ?? rig.instrument;
      const audio = voice === "audio";
      const kind = audio ? "audio" : getInstrumentMeta(voice).isDrum ? "drum" : "midi";
      const compatible = current && (current.kind === kind || (kind === "midi" && current.kind === "chord"));
      if (a.startsWith("ss-apply") && !compatible) {
        status("Select a compatible track or create a new one.");
        break;
      }
      if (current && compatible && a.startsWith("ss-apply")) {
        if (resolved) {
          const mode: ApplyMode = b.dataset.mode === "append" ? "append" : smartSearchApplyMode;
          const plan = buildTrackApplyPlan(current, resolved, mode, { allTracks: project.tracks });
          if (!plan.compatible || !plan.budgetOk) {
            status(plan.incompatibilityReason ?? plan.budgetReason ?? "Cannot apply chain to this track.");
            break;
          }
          editTrack(current.id, t => {
            applyPlanToTrack(t, plan);
          }, (mode === "append" ? "Appended " : "Applied ") + rig.title);
        } else {
          if (current.wamInstrument || current.samplerPatch || current.synthPatch || current.fx?.cabIrAssetId) {
            status("Keep this custom sound by creating a new track.");
            break;
          }
          editTrack(current.id, t => {
            selectCatalogInstrument(t, rig.instrument);
            t.fx = { ...rig.fx };
          }, "Applied " + rig.title);
        }
      } else {
        const name = rig.title.slice(0, 32);
        const next: Track = kind === "audio" ? {
          id: makeId(), name, kind, instrument: "audio", gainDb: 0, pan: 0, mute: false, solo: false, clips: [],
        } : makeTrack(kind, project.tracks.length, undefined, { name, instrument: rig.instrument });
        if (resolved) {
          const plan = buildTrackApplyPlan(next, resolved, "replace", { allTracks: project.tracks });
          applyPlanToTrack(next, plan);
        } else next.fx = { ...rig.fx };
        change(p => p.tracks.push(next), "Added " + name);
        setSelection(next.id);
      }
      dock = "FX Rack";
      smartSearchOpen = false;
      renderSmartSearchHost();
      switchView("studio");
      status(rig.title + " · " + track()?.name + " · Unsaved");
      break;
    }
    case "ss-load-chords": {
      stopAudition();
      const rec = ALL_SMART_RECIPES.find((r) => r.id === b.dataset.recipe);
      if (!rec?.progression) break;
      const parsed = parseProgression(rec.progression);
      draft = rec.progression;
      beats = 4;
      const start = nextBar(endTick());
      const newC = chordClip(parsed, beats, start);
      newC.section = rec.title;
      change((p) => {
        if (rec.bpm && Number.isFinite(rec.bpm)) {
          p.tempoMap[0].bpm = clamp(Math.round(rec.bpm), 40, 220);
        }
        let target = p.tracks.find((x) => x.id === trackId && x.kind === "chord") ?? p.tracks.find((x) => x.kind === "chord");
        if (!target) {
          target = {
            id: makeId(),
            name: "Chords",
            kind: "chord",
            instrument: "piano",
            gainDb: -3,
            pan: 0,
            mute: false,
            solo: false,
            clips: [],
          };
          p.tracks.push(target);
        }
        target.clips.push(newC);
        trackId = target.id;
        clipId = newC.id;
      }, "Loaded " + rec.title + " progression");
      dock = "Editor";
      sidebar = true;
      smartSearchOpen = false;
      renderSmartSearchHost();
      switchView("studio");
      status("Loaded " + rec.title + " progression: " + rec.progression);
      break;
    }
    case "ss-open-lesson": {
      stopAudition();
      const lessonId = b.dataset.lesson ?? "";
      showSessions = false;
      selectedLesson = lessonId;
      smartSearchOpen = false;
      renderSmartSearchHost();
      switchView("lessons");
      window.scrollTo(0, 0);
      break;
    }
    case "ss-open-session": {
      stopAudition();
      const sessId = b.dataset.session ?? "";
      sessionLibrary.openSession(sessId);
      showSessions = true;
      selectedLesson = "";
      smartSearchOpen = false;
      renderSmartSearchHost();
      switchView("lessons");
      window.scrollTo(0, 0);
      break;
    }
    case "db-select": {
      const id = b.dataset.deviceId ?? "";
      if (!id) break;
      if (soundBrowserState.selectedId !== id) {
        soundBrowserState = { ...soundBrowserState, selectedId: id };
        render();
      }
      break;
    }
    case "db-kind": {
      stopAudition();
      const nextKind = (b.dataset.kind ?? "all") as DeviceBrowserState["kind"];
      soundBrowserState = {
        ...soundBrowserState,
        kind: nextKind,
        category: "All",
        favoritesOnly: false,
        recentsOnly: false,
      };
      render();
      break;
    }
    case "db-filter-compat": {
      stopAudition();
      soundBrowserState = {
        ...soundBrowserState,
        availability: soundBrowserState.availability === "compatible" ? "all" : "compatible",
      };
      render();
      break;
    }
    case "db-reset-filters": {
      stopAudition();
      soundBrowserState = resetDeviceBrowserFilters(soundBrowserState);
      render();
      document.getElementById("sound-browser-search")?.focus({ preventScroll: true });
      break;
    }
    case "db-preview": {
      const id = b.dataset.deviceId ?? "";
      const entry = deviceCatalog.entries.find((e) => e.id === id);
      if (!entry) break;
      await auditionDeviceEntry(entry);
      render();
      break;
    }
    case "db-stop-preview": {
      stopAudition();
      render();
      break;
    }
    case "db-effect-mode": {
      const mode = (b.dataset.mode ?? "dry-wet") as DeviceEffectPreviewMode;
      soundBrowserState = { ...soundBrowserState, effectPreviewMode: mode };
      render();
      break;
    }
    case "db-add-effect":
    case "db-apply-fx-preset": {
      stopAudition();
      const id = b.dataset.deviceId ?? "";
      const entry = deviceCatalog.entries.find((e) => e.id === id);
      if (!entry) break;
      applyDeviceEntryToTrack(entry);
      render();
      break;
    }
    case "sb-category": {
      stopAudition();
      soundBrowserState = {
        ...soundBrowserState,
        category: b.dataset.category ?? "All",
        favoritesOnly: false,
        recentsOnly: false,
        styleTag: b.classList.contains("sb-btn-reset") ? "all" : soundBrowserState.styleTag,
        query: b.classList.contains("sb-btn-reset") ? "" : soundBrowserState.query,
      };
      render();
      break;
    }
    case "sb-style": {
      stopAudition();
      soundBrowserState = { ...soundBrowserState, styleTag: b.dataset.style ?? "all" };
      render();
      break;
    }
    case "sb-filter-favs": {
      stopAudition();
      soundBrowserState = {
        ...soundBrowserState,
        favoritesOnly: !soundBrowserState.favoritesOnly,
        recentsOnly: false,
      };
      render();
      break;
    }
    case "sb-filter-recents": {
      stopAudition();
      soundBrowserState = {
        ...soundBrowserState,
        recentsOnly: !soundBrowserState.recentsOnly,
        favoritesOnly: false,
      };
      render();
      break;
    }
    case "sb-favorite": {
      const id = b.dataset.deviceId ?? b.dataset.instrument ?? "";
      if (!id) break;
      const next = toggleFavoriteDeviceId(soundBrowserState.favorites, id);
      soundBrowserState = { ...soundBrowserState, favorites: next };
      saveSoundPrefs(next, soundBrowserState.recentIds);
      render();
      break;
    }
    case "sb-audition-prev":
    case "sb-audition-next": {
      const tgt = getDeviceBrowserTargetTrack();
      const items = filterDeviceEntries(deviceCatalog.entries, soundBrowserState, tgt?.kind ?? null);
      if (!items.length) break;
      const curIdx = items.findIndex((i) => i.id === (soundBrowserState.selectedId ?? tgt?.instrument));
      const delta = a === "sb-audition-next" ? 1 : -1;
      const nextIdx = curIdx < 0 ? 0 : (curIdx + delta + items.length) % items.length;
      const chosen = items[nextIdx];
      await auditionDeviceEntry(chosen);
      render();
      break;
    }
    case "sb-ab-start": {
      const cand = b.dataset.instrument ?? "";
      if (!cand) break;
      const orig = getDeviceBrowserTargetTrack()?.instrument ?? "piano";
      soundBrowserState = {
        ...soundBrowserState,
        abCompare: { originalId: orig, candidateId: cand, active: "B" },
      };
      await auditionInstrument(cand, undefined, soundBrowserState.auditionPhrase ?? "arpeggio");
      render();
      break;
    }
    case "sb-ab-slot": {
      const ab = soundBrowserState.abCompare;
      if (!ab) break;
      const slot = b.dataset.slot === "A" ? "A" : "B";
      soundBrowserState = { ...soundBrowserState, abCompare: { ...ab, active: slot } };
      await auditionInstrument(slot === "A" ? ab.originalId : ab.candidateId, undefined, soundBrowserState.auditionPhrase ?? "arpeggio");
      render();
      break;
    }
    case "sb-clear-search": {
      stopAudition();
      soundBrowserState = { ...soundBrowserState, query: "" };
      render();
      document.getElementById("sound-browser-search")?.focus({ preventScroll: true });
      break;
    }
    case "sb-ab-commit": {
      stopAudition();
      const ab = soundBrowserState.abCompare;
      if (!ab) break;
      const meta = getInstrumentMeta(ab.candidateId);
      const cur = getDeviceBrowserTargetTrack();
      let msg = "";
      if (cur && cur.kind !== "audio" && Boolean(meta.isDrum) === (cur.kind === "drum")) {
        if (!confirmInstrumentReplacement(cur)) break;
        change((p) => {
          const t = p.tracks.find((tr) => tr.id === cur.id);
          if (t) selectCatalogInstrument(t, meta.id);
        }, "Set instrument to " + meta.label);
        setSelection(cur.id);
        msg = "Applied " + meta.label + " to " + cur.name + " after A/B compare";
      } else {
        const nt = makeTrack(meta.isDrum ? "drum" : "midi", project.tracks.length, undefined, {
          name: meta.label,
          instrument: meta.id,
        });
        change((p) => p.tracks.push(nt), "Added " + meta.label + " track");
        setSelection(nt.id);
        soundBrowserState.targetTrackId = nt.id;
        msg = "Created " + meta.label + " track after A/B compare";
      }
      soundBrowserState = { ...soundBrowserState, abCompare: null };
      render();
      status(msg);
      break;
    }
    case "sb-ab-cancel": {
      stopAudition();
      soundBrowserState = { ...soundBrowserState, abCompare: null };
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
      melodyTransport?.setLoop(melodyState.loop ? melodyLoop : null);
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
    case "mel-harmony-slot": {
      const slot = b.dataset.slot === "B" ? "B" : "A";
      melodyState = { ...melodyState, activeHarmonySlot: slot };
      render();
      status(`Comparing Harmonization ${slot}`);
      break;
    }
    case "mel-lock-draft": {
      const nextLocked = !melodyState.draftLocked;
      melodyState = { ...melodyState, draftLocked: nextLocked };
      render();
      status(nextLocked ? "Melody draft locked — switch harmonizations safely" : "Melody draft unlocked");
      break;
    }
    case "mel-cell": {
      if (melodyState.draftLocked) {
        status("Melody draft is locked — unlock to edit notes");
        break;
      }
      const pitch = Number(b.dataset.pitch);
      const step = Number(b.dataset.step);
      if (Number.isFinite(pitch) && Number.isFinite(step)) {
        const beforeCount = melodyState.notes.length;
        melodyState = {
          ...toggleMelodyNoteAt(melodyState, pitch, step, 2),
          inspectedPitch: pitch,
          inspectorDismissed: false,
        };
        if (melodyState.notes.length >= beforeCount) void auditionMelodyPitch(pitch);
        render();
      }
      break;
    }
    case "mel-select-note": {
      const noteId = b.dataset.note ?? b.dataset.noteId ?? "";
      const found = melodyState.notes.find((n) => n.id === noteId);
      if (found) {
        melodyState = {
          ...melodyState,
          selectedNoteId: found.id,
          selectedStep: found.startStep,
          inspectedPitch: found.pitch,
          inspectorDismissed: false,
        };
        void auditionMelodyPitch(found.pitch);
        render();
      }
      break;
    }
    case "mel-select-chord": {
      const step = Number(b.dataset.step);
      if (Number.isFinite(step)) {
        melodyState = { ...melodyState, selectedStep: step, selectedNoteId: null, inspectorDismissed: false };
        render();
      }
      break;
    }
    case "mel-dismiss-inspector": {
      const winY = window.scrollY;
      const mainTop = $("main").scrollTop;
      melodyState = { ...melodyState, inspectorDismissed: true };
      render();
      $("main").scrollTop = mainTop;
      window.scrollTo({ top: winY, behavior: "instant" as ScrollBehavior });
      const restoreTarget =
        document.querySelector<HTMLElement>('.mel-note-body[aria-pressed="true"]') ??
        document.querySelector<HTMLElement>('.mel-cell[tabindex="0"]');
      restoreTarget?.focus({ preventScroll: true });
      break;
    }
    case "mel-note-left":
    case "mel-note-right": {
      const id = b.dataset.note ?? melodyState.selectedNoteId;
      if (id) melodyState = moveMelodyNoteStep(melodyState, id, a === "mel-note-left" ? -1 : 1);
      render();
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
      const activeClip =
        melodyState.activeHarmonySlot === "B" && melodyState.compareClipId
          ? melodyState.compareClipId
          : (melodyState.sectionClipId ?? clipId);
      const extracted = extractChordBlocksFromProject(project, melodyState.sectionTrackId ?? trackId, activeClip, melodyState.stepTicks);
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
    case "mel-preview-mod": {
      const options = getCommonKeyChanges(melodyState.key, melodyState.mode);
      const optItem = options.find((o) => o.id === (b.dataset.previewMod ?? b.dataset.mod)) ?? options[0];
      if (!optItem) break;
      melodyState = { ...melodyState, pendingModulationId: optItem.id };
      render();
      status(`Previewing ${melodyState.modulationTransform === "pivot" ? "Key Pivot" : "Project Transpose"}: ${optItem.label}`);
      break;
    }
    case "mel-cancel-mod": {
      melodyState = { ...melodyState, pendingModulationId: null };
      render();
      break;
    }
    case "mel-apply-mod":
    case "mel-confirm-mod": {
      const options = getCommonKeyChanges(melodyState.key, melodyState.mode);
      const optItem = options.find((o) => o.id === (b.dataset.mod ?? melodyState.pendingModulationId));
      if (!optItem) break;
      const isPivot = melodyState.modulationTransform === "pivot";
      const shouldTranspose = !isPivot && optItem.semitoneShift !== 0;
      const targetProjMode =
        optItem.targetMode === "minor" ||
        optItem.targetMode === "dorian" ||
        optItem.targetMode === "harmonic-minor" ||
        optItem.targetMode === "phrygian"
          ? "minor"
          : "major";
      const useFlats = keyPrefersFlats(optItem.targetKey, targetProjMode);
      const nextNotes = shouldTranspose
        ? transposeMidiNotes(melodyState.notes, optItem.semitoneShift)
        : melodyState.notes;
      if (!isPivot) {
        change((p) => {
          p.key = optItem.targetKey;
          p.mode = targetProjMode;
          if (shouldTranspose) {
            for (const tr of p.tracks) {
              if (tr.kind === "drum" || tr.kind === "audio") continue;
              tr.clips = tr.clips.map(c => c.kind === "chord"
                ? shiftChordClip(c, optItem.semitoneShift, useFlats)
                : c.kind === "midi" ? transposeMidiClip(c, optItem.semitoneShift) : c);
            }
          }
        }, "Project transpose: " + optItem.label);
        const selected = clip();
        if (shouldTranspose && selected?.kind === "chord") {
          draft = chordDraft(selected, beats);
          resetGuitarWorkbench();
        }
      }
      melodyState = {
        ...melodyState,
        key: optItem.targetKey,
        mode: optItem.targetMode,
        pendingModulationId: null,
        undoStack: shouldTranspose ? [...melodyState.undoStack.slice(-50), melodyState.notes] : melodyState.undoStack,
        redoStack: shouldTranspose ? [] : melodyState.redoStack,
        notes: nextNotes,
      };
      render();
      status(
        (isPivot ? "Key Pivot (analysis only): " : "Transposed project to ") +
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
      const commitClipId =
        melodyState.activeHarmonySlot === "B" && melodyState.compareClipId
          ? melodyState.compareClipId
          : (melodyState.sectionClipId ?? clipId);
      const extracted = extractChordBlocksFromProject(
        project,
        melodyState.sectionTrackId ?? trackId,
        commitClipId,
        melodyState.stepTicks,
      );
      const midiClip = melodyNotesToMidiClip(
        melodyState.notes,
        melodyState.stepTicks,
        Math.max(melodyState.totalSteps, extracted.totalSteps),
        "Melody (" + melodyState.key + " " + melodyState.mode + ")",
      );
      midiClip.startTick = extracted.clipStartTick;
      const take = makeTrack("midi", project.tracks.length, undefined, {
        name: "Melody " + (1 + project.tracks.filter(t => t.kind === "midi" && /^melody/i.test(t.name)).length),
        instrument: melodyState.instrument,
      });
      take.clips.push(midiClip);
      change(p => p.tracks.push(take), "Added " + take.name + " to Studio");
      break;
    }
    case "mel-pull-studio": {
      const activeTr = track();
      const offset = extractChordBlocksFromProject(project, trackId, clipId, melodyState.stepTicks).clipStartTick;
      const midiTr =
        (activeTr?.kind === "midi" && activeTr.clips.length > 0 ? activeTr : null) ??
        [...project.tracks].reverse().find(tr => tr.kind === "midi" && /^melody/i.test(tr.name) && tr.clips.some(c => c.startTick === offset)) ??
        project.tracks.find((tr) => tr.kind === "midi" && /^melody/i.test(tr.name) && tr.clips.length > 0) ??
        project.tracks.find((tr) => tr.kind === "midi" && tr.clips.length > 0);
      const firstClip = midiTr?.clips.find(c => c.kind === "midi" && c.id === clipId) ??
        midiTr?.clips.find(c => c.kind === "midi" && c.startTick === offset) ??
        midiTr?.clips.find(c => c.kind === "midi");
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
    const step = Number(pad.dataset.step);
    const pitch = Number(pad.dataset.pitch);
    const laneId = pad.dataset.lane ?? seqFocusLane;
    const dt = activeDrumTarget();
    if (dt && Number.isInteger(step) && Number.isFinite(pitch)) {
      seqFocusLane = laneId;
      seqFocusStep = step;
      const specs = computeClipBarSpecs(dt.clip.startTick, dt.clip.lengthTicks, project.timeSignatures);
      const spec = specs[Math.max(0, Math.min(specs.length - 1, seqActiveBar))];
      const nextClip = toggleDrumStepInClip(dt.clip, spec, pitch, step, seqSwing, e.shiftKey);
      const hitNote = nextClip.notes.find((n) => n.pitch === pitch && n.tick >= spec.barStartRelTick + step * spec.stepTicks && n.tick < spec.barStartRelTick + (step + 1) * spec.stepTicks + 50);
      const newVel = hitNote?.velocity ?? 0;
      const stateWord = newVel === 0 ? "Off" : newVel < 80 ? "Ghost" : newVel < 110 ? "Struck" : "Accented";
      const laneName = pad.closest(".seq-lane")?.querySelector(".seq-lane-text strong")?.textContent?.trim() || laneId;
      if (newVel > 0 && !seqMutedPitches.has(pitch)) {
        const s = ensureSink();
        void s.resume().then(() => {
          s.schedule(
            { kind: "note", tick: 0, durationTicks: 120, pitch, velocity: newVel, trackId: dt.track.id, instrument: "drums", drum: true, gainDb: -4, pan: 0 },
            s.ctx.currentTime + 0.005,
            0.16,
          );
        }).catch(() => {});
      }
      change((p) => {
        const tr = p.tracks.find((x) => x.id === dt.track.id);
        const idx = tr?.clips.findIndex((x) => x.id === dt.clip.id) ?? -1;
        if (tr && idx >= 0) tr.clips[idx] = nextClip;
      }, "Edited drum step");
      status(`${laneName}, Bar ${seqActiveBar + 1}, Step ${step + 1}: ${stateWord}`);
      document.querySelector<HTMLElement>(`.seq-pad[data-lane="${laneId}"][data-step="${step}"]`)?.focus({ preventScroll: true });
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
    if (b.dataset.act === "select-clip" && b.dataset.track && b.dataset.clip) {
      const mode = e.shiftKey ? "range" : (e.metaKey || e.ctrlKey) ? "toggle" : "replace";
      setSelection(b.dataset.track, b.dataset.clip, mode);
      render();
      return;
    }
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
document.addEventListener("input", (e) => {
  const x = e.target as HTMLInputElement;
  if (x.id === "smart-search-input") {
    smartSearchQuery = x.value;
    smartSearchSelectedKey = null;
    stopAudition();
    renderSmartSearchHost(false);
    return;
  }
  if (x instanceof HTMLInputElement && x.dataset.ssMacro !== undefined && x.dataset.recipe) {
    const idx = Number(x.dataset.ssMacro);
    const rec = ALL_SMART_RECIPES.find((r) => r.id === x.dataset.recipe);
    if (rec && (idx === 0 || idx === 1)) {
      const base = resolveRecipeChain(rec, { macroValues: smartSearchMacros.get(rec.id) });
      const pair: [number, number] = [base.macroValues[0], base.macroValues[1]];
      pair[idx] = Number(x.value);
      smartSearchMacros.set(rec.id, pair);
      if (smartSearchPreviewPhase !== "idle") stopAudition();
      // Refresh the displayed parameters without replacing the active range input.
      const chain = resolveRecipeChain(rec, { macroValues: pair });
      const detail = x.closest(".ss-detail-card");
      detail?.querySelectorAll(".ss-w11-params").forEach((el, index) => {
        el.textContent = chain.devices[index]?.formattedParams.map(formatRecipeParam).join(" · ") ?? "";
      });
      const out = x.nextElementSibling;
      if (out instanceof HTMLOutputElement) {
        const unit = base.macros[idx].unit;
        out.textContent = `${pair[idx]}${unit ? " " + unit : ""}`;
      }
    }
    return;
  }
  if (x.id === "sound-browser-search") {
    const selStart = x.selectionStart;
    const selEnd = x.selectionEnd;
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
    for (const id of ["sequence-editor", "chord-preview", "chord-wheel"])
      $(id).replaceWith(fresh.querySelector("#" + id)!);
    const keyboard = document.getElementById("chord-keyboard");
    if (keyboard) keyboard.outerHTML = chordKeyboard(selectedHarmony());
  }
  if (x.id === "lesson-search") {
    query = x.value;
    $("catalog").innerHTML = catalog();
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
    const val = Number(x.value);
    const out = document.querySelector<HTMLElement>('[data-mixer-gain-out="' + CSS.escape(tid) + '"]');
    if (out) out.textContent = formatGainDb(val);
    const num = document.querySelector<HTMLInputElement>('[data-mixer-gain-num="' + CSS.escape(tid) + '"]');
    if (num) num.value = String(val);
    sink?.setLiveTrackParam(tid, "gainDb", val);
  }
  if (x.dataset.mixerPan) {
    const tid = x.dataset.mixerPan;
    const val = Number(x.value);
    const out = document.querySelector<HTMLElement>('[data-mixer-pan-out="' + CSS.escape(tid) + '"]');
    if (out) out.textContent = formatPan(val);
    sink?.setLiveTrackParam(tid, "pan", val);
  }
  if (x.dataset.mixerTrim) {
    const tid = x.dataset.mixerTrim;
    const val = Number(x.value);
    const out = document.querySelector<HTMLElement>('[data-mixer-trim-out="' + CSS.escape(tid) + '"]');
    if (out) out.textContent = formatGainDb(val);
    sink?.setLiveTrackParam(tid, "inputTrimDb", val);
  }
  if (x.dataset.mixerSend && x.dataset.track) {
    const tid = x.dataset.track;
    const kind = x.dataset.mixerSend === "delay" ? "delay" : "room";
    const val = Number(x.value);
    const out = x.closest(".mixer-send-row")?.querySelector("output");
    if (out) out.textContent = `${Math.round(val)}%`;
    sink?.setLiveTrackParam(tid, kind === "delay" ? "sendDelay" : "sendRoom", val);
  }
  if (x.dataset.busGain) {
    const busId = x.dataset.busGain as "group" | "room" | "delay" | "master";
    const val = Number(x.value);
    const out = document.querySelector<HTMLElement>('[data-bus-gain-out="' + CSS.escape(busId) + '"]');
    if (out) out.textContent = formatGainDb(val);
    sink?.setLiveBusParam(busId, "gainDb", val);
  }
  if (x.dataset.busPan) {
    const busId = x.dataset.busPan as "group" | "room" | "delay";
    const val = Number(x.value);
    const out = document.querySelector<HTMLElement>('[data-bus-pan-out="' + CSS.escape(busId) + '"]');
    if (out) out.textContent = formatPan(val);
    sink?.setLiveBusParam(busId, "pan", val);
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
    const key = x.dataset.fxKey as ProFxSliderKey;
    const val = Number(x.value);
    const out = x.closest(".amp-control")?.querySelector("output");
    if (out) out.textContent = formatFxReadout(key, val);
    if (["hpf", "low", "mid", "midFreq", "midQ", "presence", "presenceHz", "high", "lpf"].includes(key)) {
      const tid = x.dataset.track ?? trackId;
      const tr = project.tracks.find((t) => t.id === tid);
      const wrap = x.closest(".pro-fx-module")?.querySelector<HTMLElement>("[data-eq-curve]");
      if (tr && wrap) {
        const previewFx = { ...(tr.fx ?? {}), [key]: val };
        wrap.outerHTML = renderEqResponseSvg(previewFx);
      }
    }
  }
  const pluginParam = x.dataset.pluginParam ?? x.dataset.pluginParamNum;
  const pluginInst = x.dataset.pluginInstance;
  if (pluginParam && pluginInst) {
    const val = x.value.trim() ? Math.max(Number(x.min), Math.min(Number(x.max), Number(x.value))) : NaN;
    if (Number.isFinite(val)) {
      const tid = x.dataset.track ?? trackId;
      const typeId = x.dataset.pluginType ?? "";
      if (tid) sink?.setLivePluginParam(tid, pluginInst, pluginParam, val);
      const row = x.closest(".device-param-row, .pedal-param-row");
      const out = row?.querySelector<HTMLElement>("[data-plugin-output]");
      if (out) out.textContent = formatPluginParamReadout(typeId, pluginParam, val);
      const peer = x.dataset.pluginParam
        ? row?.querySelector<HTMLInputElement>("[data-plugin-param-num]")
        : row?.querySelector<HTMLInputElement>("[data-plugin-param]");
      if (peer && peer !== x) peer.value = String(val);
    }
  }
});
document.addEventListener("change", (e) => {
  const x = e.target as HTMLInputElement;
  try {
    if (x.id === "fet-cadence" || x.id === "fet-fixed-key") stopAudition();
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
    if (x.id.startsWith("mel-")) stopAudition();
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
    if (x.id === "sb-phrase") {
      soundBrowserState = { ...soundBrowserState, auditionPhrase: x.value as AuditionPhrase };
      render();
      return;
    }
    if (x.id === "db-source-filter") {
      stopAudition();
      soundBrowserState = { ...soundBrowserState, source: x.value as DeviceBrowserState["source"] };
      render();
      return;
    }
    if (x.id === "db-mfg-filter") {
      stopAudition();
      soundBrowserState = { ...soundBrowserState, manufacturer: x.value || "all" };
      render();
      return;
    }
    if (x.id === "db-target-track") {
      stopAudition();
      soundBrowserState = { ...soundBrowserState, targetTrackId: x.value || null, abCompare: null };
      render();
      return;
    }
    if (x.id === "mel-section") {
      const secs = listChordSectionsFromProject(project);
      const chosen = secs.find((sec) => sec.clipId === x.value);
      if (chosen) {
        melodyState = {
          ...melodyState,
          sectionTrackId: chosen.trackId,
          sectionClipId: chosen.clipId,
          activeHarmonySlot: "A",
        };
        render();
        status("Synced Melody to section: " + chosen.section);
      }
      return;
    }
    if (x.id === "mel-compare-section") {
      melodyState = {
        ...melodyState,
        compareClipId: x.value || null,
        activeHarmonySlot: x.value ? melodyState.activeHarmonySlot ?? "A" : "A",
      };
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
      const current = track();
      if (current && !confirmInstrumentReplacement(current)) { x.value = current.instrument; return; }
      editTrack(
        trackId,
        (t) => {
          selectCatalogInstrument(t, x.value);
        },
        "Changed instrument",
      );
    } else if (x.id === "timeline-step") {
      snapMode = isSnapMode(x.value) ? x.value : snapModeFromLegacy(x.value);
      persistArrangePrefs();
      status("Snap: " + snapMode);
    } else if (x.id === "clip-name" && clip()) {
      change((p) => { renameClip(p, trackId, clipId, x.value); }, "Renamed clip");
    }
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
      const lblSpan = x.parentElement?.querySelector("span");
      if (lblSpan) lblSpan.textContent = String(velocity);
    } else if (x.id === "note-length") {
      noteSteps = Number(x.value);
    } else if (x.id === "lesson-category") {
      category = x.value;
      lessonFilter.category = x.value;
      render();
    } else if (x.id === "lesson-difficulty") {
      lessonFilter.difficulty = x.value as LessonFilterState["difficulty"];
      render();
    } else if (x.id === "lesson-time") {
      lessonFilter.time = x.value as LessonFilterState["time"];
      render();
    } else if (x.id === "lesson-instrument") {
      lessonFilter.instrument = x.value as LessonFilterState["instrument"];
      render();
    } else if (x.id === "lesson-goal") {
      lessonFilter.goal = x.value as LessonFilterState["goal"];
      render();
    } else if (x.dataset.plMelodyStep !== undefined) {
      const idx = Number(x.dataset.plMelodyStep);
      const midiVal = Number(x.value);
      if (idx >= 0 && idx < 3 && Number.isFinite(midiVal)) {
        const nextEnding = [...exStates.melody.ending] as [number, number, number];
        nextEnding[idx] = midiVal;
        exStates.melody = { ...exStates.melody, ending: nextEnding, checked: undefined };
        render();
      }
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
      if (performance.now() - (mixerJustReset.get(`gain:${x.dataset.mixerGain}`) ?? 0) < 200) return;
      editTrack(
        x.dataset.mixerGain,
        (t) => {
          t.gainDb = Number(x.value);
        },
        "Adjusted mixer gain",
      );
    } else if (x.dataset.mixerPan) {
      if (performance.now() - (mixerJustReset.get(`pan:${x.dataset.mixerPan}`) ?? 0) < 200) return;
      editTrack(
        x.dataset.mixerPan,
        (t) => {
          t.pan = Number(x.value);
        },
        "Adjusted mixer pan",
      );
    } else if (x.dataset.mixerGainNum) {
      const val = clamp(Number(x.value), -36, 12);
      if (Number.isFinite(val)) {
        editTrack(x.dataset.mixerGainNum, (t) => { t.gainDb = Math.round(val * 10) / 10; }, "Typed mixer gain");
      }
    } else if (x.dataset.mixerTrim) {
      editTrack(x.dataset.mixerTrim, (t) => { t.inputTrimDb = clamp(Number(x.value), -18, 18); }, "Adjusted input trim");
    } else if (x.dataset.mixerSend && x.dataset.track) {
      const kind = x.dataset.mixerSend === "delay" ? "delay" : "room";
      const val = clamp(Number(x.value), 0, 100);
      editTrack(x.dataset.track, (t) => {
        setTrackSend(t, kind, { level: Math.round(val) });
      }, `Adjusted ${kind} send`);
    } else if (x.dataset.mixerOutput) {
      const dest = x.value === "group" ? "group" : "master";
      editTrack(x.dataset.mixerOutput, (t) => { t.outputBus = dest; }, `Routed output to ${dest}`);
    } else if (x.dataset.busGain) {
      const busId = x.dataset.busGain as "group" | "room" | "delay" | "master";
      const val = clamp(Number(x.value), -36, 12);
      change((p) => {
        const mx = ensureMixer(p);
        mx[busId].gainDb = Math.round(val * 10) / 10;
      }, `Adjusted ${busId} bus gain`);
    } else if (x.dataset.busPan) {
      const busId = x.dataset.busPan as "group" | "room" | "delay";
      const val = clamp(Number(x.value), -1, 1);
      change((p) => {
        const mx = ensureMixer(p);
        mx[busId].pan = Math.round(val * 100) / 100;
      }, `Adjusted ${busId} bus pan`);
    } else if (x.dataset.autoLaneSelect !== undefined) {
      autoUi = { ...autoUi, param: x.value as AutomationParam, selectedIndex: -1 };
      render();
    } else if (x.dataset.autoCurveSelect !== undefined) {
      const targetTid = x.dataset.autoTrack || trackId;
      const param = (x.dataset.autoParam as AutomationParam) || autoUi.param;
      const idx = Number(x.dataset.autoIndex ?? autoUi.selectedIndex);
      autoUi = { param, selectedIndex: idx, curveMode: x.value === "hold" ? "hold" : "linear" };
      if (idx >= 0) {
        editTrack(targetTid, (t) => {
          const lane = t.automation?.find((l) => l.param === param);
          if (lane && lane.points[idx]) lane.points[idx].curve = autoUi.curveMode;
        }, "Changed automation curve");
      }
    } else if (x.dataset.autoNumTick !== undefined) {
      const targetTid = x.dataset.autoTrack || trackId;
      const param = (x.dataset.autoParam as AutomationParam) || autoUi.param;
      const idx = Number(x.dataset.autoIndex ?? autoUi.selectedIndex);
      const nextTick = Math.round(clamp(Number(x.value), 0, Number(x.getAttribute("max"))));
      if (idx >= 0 && x.value !== "" && Number.isFinite(nextTick)) {
        editTrack(targetTid, (t) => {
          const lane = t.automation?.find((l) => l.param === param);
          if (lane && lane.points[idx]) {
            const moved = lane.points[idx];
            moved.tick = nextTick;
            lane.points.sort((a, b) => a.tick - b.tick);
            autoUi = { ...autoUi, param, selectedIndex: lane.points.indexOf(moved) };
          }
        }, "Moved automation point");
      }
    } else if (x.dataset.autoNumVal !== undefined) {
      const targetTid = x.dataset.autoTrack || trackId;
      const param = (x.dataset.autoParam as AutomationParam) || autoUi.param;
      const idx = Number(x.dataset.autoIndex ?? autoUi.selectedIndex);
      const numVal = Number(x.value);
      if (idx >= 0 && x.value !== "" && Number.isFinite(numVal)) {
        editTrack(targetTid, (t) => {
          const lane = t.automation?.find((l) => l.param === param);
          if (lane && lane.points[idx]) {
            lane.points[idx].value = clampAutomationValue(param, numVal, t);
          }
        }, "Edited automation value");
      }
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
        const strip = project.tracks.find(t => t.id === tid)?.fx;
        if (strip?.cabIrAssetId && !confirm("Reset the entire strip and remove its custom cabinet link?")) {
          render();
          return;
        }
        editTrack(tid, t => {
          // Strip reset leaves insert processing in the selected mode.
          if (t.fx?.calibratedDSP) t.fx = { calibratedDSP: true };
          else delete t.fx;
        }, "Reset track effects");
      } else if (preset && tid) {
        editTrack(tid, (t) => {
          const prev = t.fx;
          const next: Track["fx"] = { ...preset.values };
          if (prev?.calibratedDSP) next.calibratedDSP = true;
          if (prev?.tapeAutoGain) next.tapeAutoGain = true;
          if (prev?.cabIrAssetId) {
            next.cabIrAssetId = prev.cabIrAssetId;
            if (prev.cabIrName) next.cabIrName = prev.cabIrName;
            if (prev.cabIrNormalize !== undefined) next.cabIrNormalize = prev.cabIrNormalize;
          }
          t.fx = next;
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
          else if (key === "amp" || key === "cabModel" || key === "compModel" || key === "delayDivision") next[key] = x.value;
          else next[key] = Number(x.value);
          if (key.startsWith("comp")) {
            next.compModel ??= "vca";
            next.compression ??= 100;
          }
          t.fx = next as Track["fx"];
        }, "Adjusted " + key);
      }
    } else if (x.dataset.cabIrUpload) {
      const tid = x.dataset.cabIrUpload;
      const file = (x as HTMLInputElement).files?.[0];
      if (!tid || !file) return;
      const epoch = sessionEpoch;
      const revision = projectRevision;
      const store = db;
      if (!store) { status("Local audio storage is unavailable."); return; }
      if (file.size > MAX_IR_BYTES) { status("Cabinet IR must be 2 MB or smaller."); return; }
      (async () => {
        try {
          const buf = await file.arrayBuffer();
          const parsed = parseWavIr(buf);
          if (!parsed.ok) {
            status("Cabinet IR rejected: " + parsed.error);
            return;
          }
          const assetId = "ir_" + crypto.randomUUID().slice(0, 12);
          if (epoch !== sessionEpoch) return;
          await store.putAudio(assetId, buf, "audio/wav");
          if (epoch !== sessionEpoch || revision !== projectRevision) {
            await store.deleteAudioIfUnreferenced(assetId).catch(() => {});
            if (epoch === sessionEpoch) status("Project changed. Please import the IR again.");
            return;
          }
          cabinetIrRawBytes.set(assetId, buf.slice(0));
          bumpCabinetIrCacheVersion();
          editTrack(tid, (t) => {
            t.fx = {
              ...(t.fx ?? {}),
              cabModel: "custom-ir",
              cabBypass: false,
              cabIrAssetId: assetId,
              cabIrName: file.name.slice(0, 64),
              cabIrNormalize: t.fx?.cabIrNormalize ?? true,
            };
          }, "Imported cabinet IR: " + file.name);
          status("Loaded cabinet IR: " + file.name);
        } catch (err) {
          status("Could not import cabinet IR: " + (err instanceof Error ? err.message : String(err)));
        }
      })();
    } else if ((x.dataset.pluginParam || x.dataset.pluginParamNum) && x.dataset.pluginInstance) {
      const paramId = (x.dataset.pluginParam ?? x.dataset.pluginParamNum)!;
      const instId = x.dataset.pluginInstance;
      const tid = x.dataset.track ?? trackId;
      const previous = project.tracks.find(t => t.id === tid)?.plugins?.find(d => d.instanceId === instId)?.params[paramId];
      if (!tid || typeof previous !== "number") return;
      const val = x.value.trim() ? Math.max(Number(x.min), Math.min(Number(x.max), Number(x.value))) : previous;
      if (!Number.isFinite(val) || val === previous) {
        sink?.setLivePluginParam(tid, instId, paramId, previous);
        x.value = String(previous);
        x.dispatchEvent(new Event("input", { bubbles: true }));
        return;
      }
      const focusId = x.id ? `#${CSS.escape(x.id)}` : null;
      if (tid && Number.isFinite(val)) {
        editTrack(tid, (t) => { setTrackDeviceParam(t, instId, paramId, val); }, "Adjusted insert device " + paramId);
        restoreFocusAfterRender(focusId);
      }
    } else if (x.dataset.pluginParamBool && x.dataset.pluginInstance) {
      const paramId = x.dataset.pluginParamBool;
      const instId = x.dataset.pluginInstance;
      const tid = x.dataset.track ?? trackId;
      const checked = Boolean(x.checked);
      if (tid) {
        sink?.setLivePluginParam(tid, instId, paramId, checked);
        editTrack(tid, (t) => { setTrackDeviceParam(t, instId, paramId, checked); }, "Toggled insert device " + paramId);
      }
    } else if (x.dataset.pluginParamEnum && x.dataset.pluginInstance) {
      const paramId = x.dataset.pluginParamEnum;
      const instId = x.dataset.pluginInstance;
      const tid = x.dataset.track ?? trackId;
      const val = x.value;
      if (tid) {
        sink?.setLivePluginParam(tid, instId, paramId, val);
        editTrack(tid, (t) => { setTrackDeviceParam(t, instId, paramId, val); }, "Changed insert device " + paramId);
      }
    } else if (x.dataset.devicePresetSelect) {
      const instId = x.dataset.devicePresetSelect;
      const tid = x.dataset.track ?? trackId;
      const presetId = x.value;
      const tr = project.tracks.find((t) => t.id === tid);
      const inst = tr?.plugins?.find((p) => p.instanceId === instId);
      if (tid && inst && presetId) {
        const preset = listDevicePresets(inst.typeId).find((p) => p.id === presetId);
        if (preset) {
          editTrack(tid, (t) => { applyDeviceParamsToTrack(t, instId, preset.params); }, `Loaded preset ${preset.name}`);
          status(`Loaded device preset "${preset.name}"`);
        }
      }
    } else if (x.dataset.rackPresetSelect) {
      const tid = x.dataset.rackPresetSelect || trackId;
      const presetId = x.value;
      if (tid && presetId) {
        const preset = listRackPresets().find((p) => p.id === presetId);
        if (preset) {
          if (!applyRackPreset(tid, preset)) { x.value = ""; return; }
          restoreFocusAfterRender(`[data-rack-preset-select="${CSS.escape(tid)}"]`);
          status(`Loaded rack preset "${preset.name}"`);
        }
      }
    } else if (x.id === "import-file") {
      const file = x.files?.[0];
      const before = project;
      if (file)
        void file
          .text()
          .then((s) => {
            const incoming = parseProject(s);
            if (project !== before) {
              status("Project changed while reading import file; import cancelled.");
              return;
            }
            if (!mayReplace()) return;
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
const timelineGestures = attachTimelineGestures($("main"), {
  getProject: () => project,
  getCoord: () => coord(),
  getSnapMode: () => snapMode,
  getSelectedClipIds: () => selectedClipIds,
  getLoopRange: () => selectedRange(),
  setSelection: (tid, cid, mode) => {
    setSelection(tid, cid, mode);
    render();
  },
  setMultiSelection: (ids, primaryTid, primaryCid) => {
    selectedClipIds = new Set(ids);
    if (primaryTid) trackId = primaryTid;
    if (primaryCid) {
      clipId = primaryCid;
      anchorClipId = primaryCid;
    } else if (!ids.length) {
      clipId = "";
    }
    render();
    status(ids.length ? `Selected ${ids.length} clip${ids.length === 1 ? "" : "s"}` : "Selection cleared");
  },
  commitMove: (refs, deltaTicks, trackDelta, targetTrackId, altNewLane) => {
    let res: ReturnType<typeof moveClips> | undefined;
    change((p) => {
      res = moveClips(p, refs, deltaTicks, trackDelta, {
        targetTrackId,
        overlapPolicy: altNewLane ? "new-lane" : "reject",
        newTrackId: makeId,
      });
    }, refs.length > 1 ? `Moved ${refs.length} clips` : "Moved clip");
    if (res && res.moved.length) {
      const primary = res.moved.find((m) => m.clipId === clipId) ?? res.moved[0];
      trackId = primary.toTrackId;
      clipId = primary.clipId;
      selectedClipIds = new Set(res.moved.map((m) => m.clipId));
      render();
    }
  },
  commitTrimLeft: (tId, cId, newStartTick) => {
    const t = project.tracks.find((x) => x.id === tId);
    const c = t?.clips.find((x) => x.id === cId);
    if (!t || !c) return;
    const trimmed = trimClipLeft(c, newStartTick, coord().tempo);
    editTrack(tId, (tr) => {
      tr.clips = tr.clips.map((x) => (x.id === cId ? trimmed : x));
    }, "Trimmed clip start");
  },
  commitTrimRight: (tId, cId, newLengthTicks) => {
    const t = project.tracks.find((x) => x.id === tId);
    const c = t?.clips.find((x) => x.id === cId);
    if (!t || !c) return;
    const trimmed = trimClipRight(c, newLengthTicks, coord().tempo);
    editTrack(tId, (tr) => {
      tr.clips = tr.clips.map((x) => (x.id === cId ? trimmed : x));
    }, "Trimmed clip end");
  },
  commitLoopRange: (startTick, endTick) => {
    customLoop = loopRange(startTick / PPQ, endTick / PPQ);
    loop = true;
    updateLoop();
    render();
    status("Loop: " + coord().formatBarBeat(startTick) + " → " + coord().formatBarBeat(endTick));
  },
  onStatus: status,
  onError: fail,
  onSeek: seek,
  onDoubleClickClip: (tId, cId) => {
    const t = project.tracks.find((x) => x.id === tId);
    const c = t?.clips.find((x) => x.id === cId);
    if (!t || !c) return;
    customLoop = { startTick: c.startTick, endTick: c.startTick + c.lengthTicks };
    loop = true;
    setSelection(tId, cId);
    updateLoop();
    render();
    status("Looping " + (c.name || (c.kind === "chord" ? c.section || "clip" : t.name)));
  },
  onUserScroll: () => {
    if (!isAutoScrolling && followPlayhead && transport?.state === "playing") {
      followPlayhead = false;
      persistArrangePrefs();
      const btn = document.querySelector<HTMLButtonElement>('[data-act="follow-playhead"]');
      btn?.setAttribute("aria-pressed", "false");
    }
    if (showMinimap) {
      const mm = document.getElementById("timeline-minimap") as HTMLCanvasElement | null;
      const scroller = $("timeline-scroll");
      if (mm && scroller) {
        const r = selectedRange();
        drawMinimap(mm, scroller, project, coord(), Number(mm.dataset.totalTicks ?? PPQ * 32), tick(), {
          enabled: loop, startTick: r.startTick, endTick: r.endTick,
        });
      }
    }
  },
  onWheelZoom: (deltaY, clientX) => {
    const scroller = $("timeline-scroll");
    if (!scroller) return;
    const oldZ = zoom;
    const factor = deltaY < 0 ? 1.18 : 1 / 1.18;
    zoom = clamp(Math.round(zoom * factor * 10) / 10, ZOOM_MIN, ZOOM_MAX);
    if (zoom === oldZ) return;
    persistArrangePrefs();
    const rect = scroller.getBoundingClientRect();
    const headW = scroller.querySelector<HTMLElement>(".track-head")?.getBoundingClientRect().width ?? 208;
    const nextLeft = anchoredZoomScrollLeft(oldZ, zoom, clientX, rect.left, scroller.scrollLeft, headW);
    render();
    if ($("timeline-scroll")) $("timeline-scroll").scrollLeft = nextLeft;
  },
});

// Minimap click & drag viewport navigation
document.addEventListener("pointerdown", (e) => {
  const mm = (e.target as HTMLElement | null)?.closest<HTMLCanvasElement>("#timeline-minimap");
  if (!mm) return;
  const scroller = $("timeline-scroll");
  if (!scroller) return;
  e.preventDefault();
  mm.setPointerCapture(e.pointerId);
  const scrub = (clientX: number) => {
    const rect = mm.getBoundingClientRect();
    const ratio = clamp((clientX - rect.left) / Math.max(1, rect.width), 0, 1);
    const totalTicks = Number(mm.dataset.totalTicks ?? PPQ * 32);
    const headW = scroller.querySelector<HTMLElement>(".track-head")?.getBoundingClientRect().width ?? 208;
    const viewW = Math.max(120, scroller.clientWidth - headW);
    const targetPx = coord().tickToPx(ratio * totalTicks) - viewW * 0.5;
    scroller.scrollLeft = Math.max(0, targetPx);
  };
  scrub(e.clientX);
  mm.onpointermove = (ev) => scrub(ev.clientX);
  mm.onlostpointercapture = () => { mm.onpointermove = null; };
});
setupRecording({
  project: () => project,
  db,
  tick,
  click: () => click,
  seek,
  stop: () => {
    stopVocalSession();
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
let contextReturnSelector: string | null = null;
function showContextMenu(itemsHtml: string, x: number, y: number, returnFocus: HTMLElement | null, returnSelector?: string) {
  if (contextReturnFocus?.hasAttribute("aria-expanded")) {
    contextReturnFocus.setAttribute("aria-expanded", "false");
  }
  contextReturnFocus = returnFocus;
  contextReturnSelector = returnSelector ?? null;
  if (returnFocus?.hasAttribute("aria-expanded")) {
    returnFocus.setAttribute("aria-expanded", "true");
  }
  const menu = $("context");
  menu.setAttribute("role", "menu");
  menu.innerHTML = itemsHtml;
  menu.hidden = false;
  menu.style.left = Math.max(8, Math.min(x, innerWidth - menu.offsetWidth - 8)) + "px";
  menu.style.top = Math.max(8, Math.min(y, innerHeight - menu.offsetHeight - 8)) + "px";
  menu.querySelector<HTMLButtonElement>('button[role="menuitem"]')?.focus();
}
function closeContextMenu(restoreFocus = false) {
  const menu = $("context");
  if (menu.hidden) return;
  menu.hidden = true;
  if (contextReturnFocus?.hasAttribute("aria-expanded")) {
    contextReturnFocus.setAttribute("aria-expanded", "false");
  }
  if (restoreFocus) {
    const target =
      (contextReturnFocus?.isConnected ? contextReturnFocus : null) ??
      (contextReturnSelector ? document.querySelector<HTMLElement>(contextReturnSelector) : null);
    target?.focus({ preventScroll: true });
  }
  contextReturnFocus = null;
  contextReturnSelector = null;
}
function openAddTrackMenu(x: number, y: number, trigger: HTMLElement | null) {
  const html =
    '<div class="context-group-label" role="presentation">Instruments</div>' +
    button("add-track", icon("guitar", 14) + " Acoustic Guitar", 'role="menuitem" ' + dat("kind", "midi") + dat("instrument", "guitar") + dat("label", "Acoustic Guitar")) +
    button("add-track", icon("piano", 14) + " Piano", 'role="menuitem" ' + dat("kind", "midi") + dat("instrument", "piano") + dat("label", "Piano")) +
    button("add-track", icon("synth", 14) + " Analog Synth", 'role="menuitem" ' + dat("kind", "midi") + dat("instrument", "synth") + dat("label", "Analog Synth")) +
    button("add-track", icon("bass", 14) + " Bass", 'role="menuitem" ' + dat("kind", "midi") + dat("instrument", "bass") + dat("label", "Bass")) +
    '<div class="context-group-label" role="presentation">Rhythm &amp; Harmony</div>' +
    button("add-track", icon("drums", 14) + " Drums", 'role="menuitem" ' + dat("kind", "drum") + dat("instrument", "drums") + dat("label", "Drums")) +
    button("add-track", icon("chord", 14) + " Chord Track", 'role="menuitem" ' + dat("kind", "chord")) +
    '<div class="context-group-label" role="presentation">Audio</div>' +
    button("live-rig", icon("mic", 14) + " Audio Input (Guitar / Mic)", 'role="menuitem"') +
    button("import-sound", icon("audio", 14) + " Import WAV / Audio", 'role="menuitem"');
  showContextMenu(html, x, y, trigger, '[data-act="add-track-menu"]');
}
function openClipContextMenu(tId: string, cId: string, x: number, y: number, trigger: HTMLElement | null) {
  if (!selectedClipIds.has(cId)) {
    setSelection(tId, cId);
    render();
  }
  const t = project.tracks.find((tr) => tr.id === tId);
  const c = t?.clips.find((cl) => cl.id === cId);
  const hasAdjacent = Boolean(c && t?.clips.some((o) => o.id !== c.id && o.startTick === c.startTick + c.lengthTicks && o.kind === c.kind));
  const items = [
    ["duplicate", "Duplicate"],
    ["duplicate-new-lane", "Duplicate to new lane"],
    ["split", "Split at playhead"],
    ...(hasAdjacent ? [["rejoin-clip", "Rejoin with next"]] : []),
    ["trim-start", "Trim start"],
    ["trim-end", "Trim end"],
    ["delete-clip", "Delete"],
  ];
  showContextMenu(items.map(([a, label]) => button(a, label, 'role="menuitem"')).join(""), x, y, trigger);
}
function openTrackContextMenu(tId: string, x: number, y: number, trigger: HTMLElement | null) {
  setSelection(tId, "");
  render();
  const idx = project.tracks.findIndex((t) => t.id === tId);
  const t = project.tracks[idx];
  if (!t) return;
  const items: [string, string, string][] = [
    ...(t.kind !== "audio" ? [["add-clip", "+ Add clip", ""] as [string, string, string]] : []),
    ...(idx > 0 ? [["move-track-up", "Move track up", dat("track", tId)] as [string, string, string]] : []),
    ...(idx < project.tracks.length - 1 ? [["move-track-down", "Move track down", dat("track", tId)] as [string, string, string]] : []),
    ["mute", t.mute ? "Unmute track" : "Mute track", dat("track", tId)],
    ["solo", t.solo ? "Unsolo track" : "Solo track", dat("track", tId)],
    ["duplicate-track", "Duplicate track", ""],
    ["delete-track", "Delete track", 'class="danger"'],
  ];
  const returnSel = trigger?.matches(".track-menu-btn") ? `[data-act="track-menu"][data-track="${CSS.escape(tId)}"]` : `.track-head[data-track="${CSS.escape(tId)}"]`;
  showContextMenu(items.map(([a, label, extra]) => button(a, label, 'role="menuitem" ' + extra)).join(""), x, y, trigger, returnSel);
}
document.addEventListener("contextmenu", (e) => {
  const clipEl = (e.target as Element).closest<HTMLElement>(".clip");
  if (clipEl && clipEl.dataset.track && clipEl.dataset.clip) {
    e.preventDefault();
    openClipContextMenu(clipEl.dataset.track, clipEl.dataset.clip, e.clientX, e.clientY, clipEl);
    return;
  }
  const trackEl = (e.target as Element).closest<HTMLElement>(".track-head[data-track]");
  if (trackEl && trackEl.dataset.track) {
    e.preventDefault();
    openTrackContextMenu(trackEl.dataset.track, e.clientX, e.clientY, trackEl);
  }
});
document.addEventListener("click", (e) => {
  if (!(e.target as Element).closest('[data-act="track-menu"], [data-act="add-track-menu"]')) {
    closeContextMenu(false);
  }
  if (!(e.target as Element).closest("summary"))
    document.querySelector(".menu")?.removeAttribute("open");
});
$("context").addEventListener("keydown", (e) => {
  const menu = $("context");
  if (menu.hidden) return;
  const items = Array.from(menu.querySelectorAll<HTMLButtonElement>('button[role="menuitem"]:not(:disabled)'));
  if (!items.length) return;
  const idx = items.indexOf(document.activeElement as HTMLButtonElement);
  if (e.key === "ArrowDown") {
    e.preventDefault();
    items[(idx + 1) % items.length].focus();
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    items[(idx - 1 + items.length) % items.length].focus();
  } else if (e.key === "Home") {
    e.preventDefault();
    items[0].focus();
  } else if (e.key === "End") {
    e.preventDefault();
    items[items.length - 1].focus();
  } else if (e.key === "Tab") {
    closeContextMenu(false);
  }
});
document.addEventListener("keydown", (e) => {
  if (wamEditor && (e.target as HTMLElement)?.closest?.("[data-wam-gui-shell]")) {
    if (e.key === "Escape") {
      e.preventDefault();
      closeWamEditor(true);
    }
    return;
  }
  if (e.key === "Escape") {
    if (document.querySelector("dialog[open]")) return;
    if (smartSearchOpen) {
      e.preventDefault();
      smartSearchOpen = false;
      stopAudition();
      renderSmartSearchHost();
      return;
    }
    if (timelineGestures.cancel()) {
      e.preventDefault();
      return;
    }
    if (!$("context").hidden) {
      e.preventDefault();
      closeContextMenu(true);
      return;
    }
    const topBar = document.querySelector<HTMLElement>("header.top");
    if (topBar?.classList.contains("mobile-nav-open")) {
      e.preventDefault();
      topBar.classList.remove("mobile-nav-open");
      const mobileBtn = document.getElementById("mobile-menu-btn");
      mobileBtn?.setAttribute("aria-expanded", "false");
      mobileBtn?.focus({ preventScroll: true });
      return;
    }
    const transportBar = document.querySelector<HTMLElement>("section.transport");
    if (transportBar?.classList.contains("mobile-transport-open")) {
      e.preventDefault();
      transportBar.classList.remove("mobile-transport-open");
      const moreBtn = document.getElementById("transport-more-btn");
      if (moreBtn) {
        moreBtn.setAttribute("aria-expanded", "false");
        moreBtn.textContent = "More";
        moreBtn.focus({ preventScroll: true });
      }
      return;
    }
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
  if (smartSearchOpen) {
    if ((e.key === "ArrowDown" || e.key === "ArrowUp") && !e.altKey && !e.ctrlKey && !e.metaKey) {
      const inInput = target.id === "smart-search-input";
      const inRow = Boolean(target.closest(".ss-row"));
      if (inInput || inRow) {
        const resp = lastSmartSearchResponse;
        const keys = resp ? getSmartSearchEntryKeys(resp) : [];
        if (keys.length > 0) {
          e.preventDefault();
          const focusedKey = target.closest<HTMLElement>("[data-ss-row]")?.dataset.ssRow ?? smartSearchSelectedKey;
          const curIdx = focusedKey ? keys.indexOf(focusedKey) : 0;
          const delta = e.key === "ArrowDown" ? 1 : -1;
          const nextIdx = curIdx < 0 ? 0 : (curIdx + delta + keys.length) % keys.length;
          const nextKey = keys[nextIdx];
          stopAudition();
          smartSearchSelectedKey = nextKey;
          if (inRow) {
            renderSmartSearchHost(false, `.ss-row-select[data-ss-key="${CSS.escape(nextKey)}"]`);
          } else {
            renderSmartSearchHost(false);
            document
              .querySelector<HTMLElement>(`.ss-row[data-ss-row="${CSS.escape(nextKey)}"]`)
              ?.scrollIntoView({ block: "nearest" });
          }
        }
      }
      return;
    }
    if (e.key === "Tab") {
      const stops = Array.from(document.querySelectorAll<HTMLElement>("#smart-search-modal :is(input,button,a[href],summary):not(:disabled)")).filter(el => el.getClientRects().length);
      const index = stops.indexOf(target);
      if (index < 0 || (e.shiftKey ? index === 0 : index === stops.length - 1)) {
        e.preventDefault();
        stops[e.shiftKey ? stops.length - 1 : 0]?.focus();
      }
    }
    return;
  }
  if (view === "studio" && dock === "Sounds" && (target.closest(".sound-browser") || target.id === "sound-browser-search")) {
    const inSearchInput = target.id === "sound-browser-search";
    const inSelect = target.tagName === "SELECT";
    if (e.key === "Escape") {
      e.preventDefault();
      if (soundBrowserState.playingId) {
        stopAudition();
        render();
      } else if (soundBrowserState.query.trim().length > 0) {
        soundBrowserState = { ...soundBrowserState, query: "" };
        render();
        document.getElementById("sound-browser-search")?.focus({ preventScroll: true });
      }
      return;
    }
    if ((e.key === "ArrowDown" || e.key === "ArrowUp") && !inSelect && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const tgt = getDeviceBrowserTargetTrack();
      const items = filterDeviceEntries(deviceCatalog.entries, soundBrowserState, tgt?.kind ?? null);
      if (items.length > 0) {
        e.preventDefault();
        const curIdx = items.findIndex((i) => i.id === soundBrowserState.selectedId);
        const delta = e.key === "ArrowDown" ? 1 : -1;
        const nextIdx = curIdx < 0 ? 0 : (curIdx + delta + items.length) % items.length;
        const nextEntry = items[nextIdx];
        soundBrowserState = { ...soundBrowserState, selectedId: nextEntry.id };
        render();
        if (!inSearchInput) {
          const cardEl = document.querySelector<HTMLElement>(`.sb-card[data-device-id="${CSS.escape(nextEntry.id)}"]`);
          cardEl?.focus({ preventScroll: true });
          cardEl?.scrollIntoView({ block: "nearest" });
        } else {
          document.getElementById("sound-browser-search")?.focus({ preventScroll: true });
          document.querySelector<HTMLElement>(`.sb-card[data-device-id="${CSS.escape(nextEntry.id)}"]`)?.scrollIntoView({ block: "nearest" });
        }
      }
      return;
    }
    if (!inSearchInput && !inSelect && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const tgt = getDeviceBrowserTargetTrack();
      const items = filterDeviceEntries(deviceCatalog.entries, soundBrowserState, tgt?.kind ?? null);
      const sel = items.find((i) => i.id === soundBrowserState.selectedId) ?? items[0];
      if (e.key === " " && sel) {
        e.preventDefault();
        if (soundBrowserState.playingId === sel.id) {
          stopAudition();
          render();
        } else {
          void auditionDeviceEntry(sel).then(() => render());
        }
        return;
      }
      if (e.key === "Enter" && sel && target.classList.contains("sb-card")) {
        e.preventDefault();
        stopAudition();
        applyDeviceEntryToTrack(sel);
        render();
        return;
      }
      if ((e.key === "f" || e.key === "F") && sel) {
        e.preventDefault();
        const nextFavs = toggleFavoriteDeviceId(soundBrowserState.favorites, sel.id);
        soundBrowserState = { ...soundBrowserState, favorites: nextFavs };
        saveSoundPrefs(nextFavs, soundBrowserState.recentIds);
        render();
        document.querySelector<HTMLElement>(`.sb-card[data-device-id="${CSS.escape(sel.id)}"]`)?.focus({ preventScroll: true });
        return;
      }
    }
  }
  if (view === "melody" && e.key === "Escape") {
    if (melodyState.pendingModulationId) {
      e.preventDefault();
      melodyState = { ...melodyState, pendingModulationId: null };
      render();
      return;
    }
    if (window.innerWidth <= 960 && !melodyState.inspectorDismissed && (melodyState.selectedNoteId || melodyState.inspectedPitch != null)) {
      e.preventDefault();
      const winY = window.scrollY;
      melodyState = { ...melodyState, inspectorDismissed: true };
      render();
      window.scrollTo({ top: winY, behavior: "instant" as ScrollBehavior });
      const restoreTarget =
        document.querySelector<HTMLElement>('.mel-note-body[aria-pressed="true"]') ??
        document.querySelector<HTMLElement>('.mel-cell[tabindex="0"]');
      restoreTarget?.focus({ preventScroll: true });
      return;
    }
  }
  if (target.matches('[data-act="hear-pitch"]') && !e.metaKey && !e.ctrlKey && !e.altKey &&
      ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) {
    const notes = Array.from(target.parentElement!.querySelectorAll<HTMLButtonElement>('[data-act="hear-pitch"]'));
    const current = notes.findIndex(n => n === target);
    const step = e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 1;
    const index = e.key === "Home" ? 0 : e.key === "End" ? notes.length - 1 :
      target.matches(".orbit-note") ? (current + step + notes.length) % notes.length :
      clamp(current + step, 0, notes.length - 1);
    e.preventDefault();
    for (const note of notes) note.tabIndex = -1;
    notes[index].tabIndex = 0;
    notes[index].focus();
    return;
  }
  if (target.matches(".mel-cell") && ["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home","End"].includes(e.key)) {
    e.preventDefault();
    const rows = Array.from(document.querySelectorAll(".mel-row"));
    const r = rows.indexOf(target.closest(".mel-row")!);
    const col = Array.from(rows[r].querySelectorAll(".mel-cell")).indexOf(target);
    const row = rows[r + (e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0)];
    const cells = row?.querySelectorAll<HTMLButtonElement>(".mel-cell");
    const next = cells?.[e.key === "Home" ? 0 : e.key === "End" ? cells.length - 1 :
      col + (e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0)];
    if (next) {
      target.tabIndex = -1;
      next.tabIndex = 0;
      next.focus();
      const nextPitch = Number(next.dataset.pitch);
      const nextStep = Number(next.dataset.step);
      if (Number.isFinite(nextPitch) && Number.isFinite(nextStep)) {
        const covering = melodyState.notes.find(
          (n) => n.pitch === nextPitch && nextStep >= n.startStep && nextStep < n.startStep + n.durationSteps,
        );
        melodyState = {
          ...melodyState,
          selectedStep: nextStep,
          inspectedPitch: nextPitch,
          selectedNoteId: covering ? covering.id : null,
          inspectorDismissed: false,
        };
        render();
      }
    }
    return;
  }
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
  if (!$("context").hidden) {
    const btns = Array.from($("context").querySelectorAll<HTMLButtonElement>("button"));
    const cur = btns.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const next = btns[(cur + (e.key === "ArrowDown" ? 1 : -1) + btns.length) % btns.length];
      next?.focus();
      return;
    }
    return;
  }
  if (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10")) {
    const clipEl = target.closest<HTMLElement>(".clip");
    if (clipEl?.dataset.track && clipEl.dataset.clip) {
      e.preventDefault();
      const r = clipEl.getBoundingClientRect();
      openClipContextMenu(clipEl.dataset.track, clipEl.dataset.clip, r.left + 12, r.bottom + 4, clipEl);
      return;
    }
    const trackEl = target.closest<HTMLElement>(".track-head[data-track]");
    if (trackEl?.dataset.track) {
      e.preventDefault();
      const r = trackEl.getBoundingClientRect();
      openTrackContextMenu(trackEl.dataset.track, r.left + 12, r.bottom + 4, trackEl);
      return;
    }
  }
  if (mod && key === "a") {
    const all = orderedClips();
    if (all.length) {
      e.preventDefault();
      selectedClipIds = new Set(all.map((x) => x.clipId));
      trackId = all[0].trackId;
      clipId = all[0].clipId;
      render();
      status(`Selected all ${all.length} clips`);
    }
    return;
  }
  if (!mod && (e.key === "+" || e.key === "=")) {
    e.preventDefault();
    const fake = document.createElement("button");
    fake.dataset.amount = "8";
    void action("zoom", fake).catch(fail);
    return;
  }
  if (!mod && e.key === "-") {
    e.preventDefault();
    const fake = document.createElement("button");
    fake.dataset.amount = "-8";
    void action("zoom", fake).catch(fail);
    return;
  }
  if (!mod && e.key === "0") {
    e.preventDefault();
    void action("fit-song", target).catch(fail);
    return;
  }
  if (!mod && (e.key === "ArrowLeft" || e.key === "ArrowRight") && target.closest(".clip") && selectedClipIds.size) {
    e.preventDefault();
    const refs = project.tracks.flatMap((t) =>
      t.clips.filter((c) => selectedClipIds.has(c.id)).map((c) => ({ trackId: t.id, clipId: c.id, startTick: c.startTick })),
    );
    if (refs.length) {
      const step = Math.max(60, coord().effectiveSnapTicks(refs[0].startTick, snapMode));
      const delta = e.key === "ArrowRight" ? step : -step;
      try {
        change((p) => { moveClips(p, refs, delta, 0, { overlapPolicy: "reject" }); }, "Nudged clip");
      } catch (err) {
        fail(err);
      }
    }
    return;
  }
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
            : key === "delete" || key === "backspace"
              ? (target.closest(".clip") ? "delete-clip" : key === "delete" ? "delete-clip" : "")
              : e.code === "Space" && !target.closest("button,summary,a,[role='button'],[role='tab'],[role='menuitem'],[role='switch'],[role='option']")
                ? "play"
                : "";
  if (a) {
    e.preventDefault();
    void action(a, target).catch(fail);
  }
});
window.addEventListener("beforeunload", (e) => {
  if (dirty || isAudioRecordingActive() || midiRecorder.isRecording) {
    e.preventDefault();
    e.returnValue = "";
  }
});
type ViewportLayout = { side: number; dock: number; sidebar: boolean; browser: boolean };
const layoutBucket = () => (innerWidth >= 1180 ? "wide" : "compact");
const defaultLayout = (): ViewportLayout => ({
  side: 308,
  dock: 248,
  sidebar: innerWidth >= 1024,
  browser: false,
});
const safeNum = (v: unknown, fallback: number): number => {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
  return Number.isFinite(n) ? n : fallback;
};
const panelBounds = (): [number, number] => {
  const maxW = Math.min(480, Math.max(260, Math.floor((innerWidth || 1440) * 0.42)));
  return [260, maxW];
};
const dockBounds = (): [number, number] => {
  const maxH = Math.min(520, Math.max(180, Math.floor((innerHeight || 900) * 0.58)));
  return [180, maxH];
};
const sizePanel = (width: number) => {
  const [lo, hi] = panelBounds();
  const w = clamp(Math.round(safeNum(width, 308)), lo, hi);
  document.documentElement.style.setProperty("--side", w + "px");
  const r = document.getElementById("resizer");
  if (r) {
    r.setAttribute("aria-valuenow", String(w));
    r.setAttribute("aria-valuemin", String(lo));
    r.setAttribute("aria-valuemax", String(hi));
  }
  return w;
};
const sizeDock = (height: number) => {
  const [lo, hi] = dockBounds();
  const h = clamp(Math.round(safeNum(height, 248)), lo, hi);
  document.documentElement.style.setProperty("--dock-h", h + "px");
  const r = document.getElementById("dock-resizer");
  if (r) {
    r.setAttribute("aria-valuenow", String(h));
    r.setAttribute("aria-valuemin", String(lo));
    r.setAttribute("aria-valuemax", String(hi));
  }
  return h;
};
function saveLayout() {
  const all = localGet<Record<string, ViewportLayout>>("pr-layout-v1", {});
  const map = all && typeof all === "object" && !Array.isArray(all) ? all : {};
  const curSide = safeNum(parseInt(document.documentElement.style.getPropertyValue("--side")), 308);
  const curDock = safeNum(parseInt(document.documentElement.style.getPropertyValue("--dock-h")), 248);
  map[layoutBucket()] = { side: curSide, dock: curDock, sidebar, browser: browserOpen };
  localSet("pr-layout-v1", map);
}
function loadLayout() {
  const raw = localGet<unknown>("pr-layout-v1", {});
  const all = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, Partial<ViewportLayout>>) : {};
  const saved = all[layoutBucket()];
  const def = defaultLayout();
  const legacySide = localGet<unknown>("pr-panel", def.side);
  sizePanel(safeNum(saved?.side, safeNum(legacySide, def.side)));
  sizeDock(safeNum(saved?.dock, def.dock));
  if (saved && typeof saved === "object") {
    if (typeof saved.sidebar === "boolean") sidebar = saved.sidebar;
    if (typeof saved.browser === "boolean") browserOpen = saved.browser;
  }
}
function resetLayout() {
  try {
    localStorage.removeItem("pr-layout-v1");
    localStorage.removeItem("pr-panel");
  } catch { /* ignore */ }
  const def = defaultLayout();
  sidebar = def.sidebar;
  browserOpen = def.browser;
  if (!dock) dock = lastDockTab || "Editor";
  sizePanel(def.side);
  sizeDock(def.dock);
  render();
  status("Workspace layout reset to defaults");
}
loadLayout();
window.addEventListener("resize", () => {
  sizePanel(safeNum(parseInt(document.documentElement.style.getPropertyValue("--side")), 308));
  sizeDock(safeNum(parseInt(document.documentElement.style.getPropertyValue("--dock-h")), 248));
});
document.addEventListener("pointerdown", (e) => {
  const bar = e.target as HTMLElement;
  if (bar.id === "resizer") {
    bar.setPointerCapture(e.pointerId);
    bar.onpointermove = (ev) => sizePanel(innerWidth - ev.clientX - 16);
    bar.onlostpointercapture = () => {
      bar.onpointermove = null;
      const w = safeNum(parseInt(document.documentElement.style.getPropertyValue("--side")), 308);
      localSet("pr-panel", w);
      saveLayout();
    };
  } else if (bar.id === "dock-resizer") {
    bar.setPointerCapture(e.pointerId);
    const startY = e.clientY;
    const startH = safeNum(parseInt(document.documentElement.style.getPropertyValue("--dock-h")), 248);
    bar.onpointermove = (ev) => sizeDock(startH + (startY - ev.clientY));
    bar.onlostpointercapture = () => {
      bar.onpointermove = null;
      saveLayout();
    };
  }
});
document.addEventListener("keydown", (e) => {
  const target = e.target as HTMLElement;
  if (target.id === "resizer" && ["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) {
    e.preventDefault();
    const [lo, hi] = panelBounds();
    const cur = safeNum(parseInt(document.documentElement.style.getPropertyValue("--side")), 308);
    const step = e.shiftKey ? 48 : 20;
    const next = e.key === "Home" ? lo : e.key === "End" ? hi : cur + (e.key === "ArrowRight" ? -step : step);
    const clamped = sizePanel(next);
    localSet("pr-panel", clamped);
    saveLayout();
  } else if (target.id === "dock-resizer" && ["ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) {
    e.preventDefault();
    const [lo, hi] = dockBounds();
    const cur = safeNum(parseInt(document.documentElement.style.getPropertyValue("--dock-h")), 248);
    const step = e.shiftKey ? 48 : 24;
    const next = e.key === "Home" ? lo : e.key === "End" ? hi : cur + (e.key === "ArrowUp" ? step : -step);
    sizeDock(next);
    saveLayout();
  } else if (target.matches('.panel.dock .tabs [role="tab"]') && ["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
    const tablist = target.closest(".tabs");
    const list = tablist ? [...tablist.querySelectorAll<HTMLButtonElement>('[role="tab"]')] : [];
    const idx = list.indexOf(target as HTMLButtonElement);
    if (idx >= 0 && list.length > 0) {
      e.preventDefault();
      const nextIdx =
        e.key === "Home" ? 0
        : e.key === "End" ? list.length - 1
        : (idx + (e.key === "ArrowRight" ? 1 : -1) + list.length) % list.length;
      list[nextIdx].focus();
    }
  }
});
setInterval(renderTimer, 1000);
const frame = () => {
  if (transport?.state === "playing") renderTransport();
  liveRackMeters.update(view === "studio" && dock === "FX Rack" && transport?.state === "playing" ? sink?.graph : undefined, trackId);
  requestAnimationFrame(frame);
};
window.addEventListener("pagehide", () => {
  closeWamEditor();
  stopVocalSession();
  liveRackMeters.stop();
  pedalTools.stop();
  pedalTools.tuner(undefined, undefined, false);
  cancelPitchRequest();
  void writeQueue?.flushRecovery();
  localSet("pr-session-clean-exit", "1");
});
render();
requestAnimationFrame(frame);
async function bootSession() {
  if (!db) {
    showAppNotice(
      "Browser storage unavailable",
      `${storageInitError ?? "IndexedDB is unavailable."} Export JSON or a .pocket backup to save your work.`,
      '<button type="button" data-act="import">Import JSON</button><button type="button" data-act="new">Start blank</button>',
    );
    return;
  }
  const uncleanExit = localGet<string>("pr-session-clean-exit", "1") === "0";
  const last = localGet("pr-last-project", "");
  if (last) {
    try {
      const p = await db.load(last);
      if (p) {
        if (!dirty && !stored) load(p);
      } else {
        showAppNotice(
          "Last opened project was not found",
          "Your previous song could not be found in browser storage. Blue Hour is shown as a reference until you open or restore your song.",
          '<button type="button" data-act="open">Open saved projects</button><button type="button" data-act="restore">Restore .pocket backup</button><button type="button" data-act="new">Start blank</button>',
        );
      }
    } catch (err) {
      const info = classifyStorageError(err);
      showAppNotice(
        "Could not reopen your last song",
        `${info.message} ${info.action}`,
        '<button type="button" data-act="open">Open saved projects</button><button type="button" data-act="restore">Restore .pocket backup</button><button type="button" data-act="import">Import JSON</button><button type="button" data-act="new">Start blank</button>',
      );
    }
  }
  try {
    const recoveries = await db.listRecoveries();
    const candidate = recoveries.find((r) => r.updatedAt > r.savedAt || uncleanExit);
    if (candidate) {
      activeRecovery = candidate;
      renderRecoveryBanner();
    }
  } catch {
    /* non-fatal recovery listing error */
  }
}
void bootSession();


/* ── Step 04: Live Performance Engine, MIDI Capture & SMF Import Wiring ── */

function activeLiveTargetTrack(): Track | undefined {
  const cur = track();
  if (cur && (cur.kind === "midi" || cur.kind === "drum" || (cur.kind === "chord" && (cur.synthPatch || cur.samplerPatch || cur.wamInstrument?.enabled)))) return cur;
  return project.tracks.find((t) => t.kind === "midi" || t.kind === "drum");
}

function liveTickBridge(): TickClockBridge {
  const s = ensureSink();
  return {
    ctx: s.ctx,
    tickAtAudioTime: (audioTime: number) => transport ? transport.tickAtAudioTime(audioTime) : null,
    positionTick: () => tick(),
  };
}

function updateLiveKeyVisual(pitch: number, on: boolean) {
  document.querySelectorAll<HTMLElement>(`.live-key[data-live-pitch="${pitch}"]`).forEach((el) => {
    el.classList.toggle("active", on);
  });
}

function liveNoteOn(pitch: number, vel = liveVelocity, eventPerfMs?: number) {
  const p = clamp(Math.round(pitch), 0, 127);
  const v = clamp(Math.round(vel), 0, 127);
  if (v <= 0) {
    liveNoteOff(p, eventPerfMs);
    return;
  }
  const tr = activeLiveTargetTrack();
  const s = ensureSink();
  liveActivePitches.add(p);
  updateLiveKeyVisual(p, true);
  void s.resume().then(() => {
    if (!liveActivePitches.has(p)) return;
    if (tr?.wamInstrument?.enabled) {
      if (activeLiveTargetTrack() !== tr) return;
      if (!s.getWamInstrumentProcessor(tr.id)) s.syncProject(project);
      if (s.getWamInstrumentProcessor(tr.id)?.getStatus().status !== "ready") {
        status("Instrument is not ready. Check WAM in FX Rack.", true);
        return;
      }
    }
    if (tr?.plugins?.length) s.graph.ensureTrackChannel(tr.id, { ...tr, gainDb: Math.min(-3, tr.gainDb) });
    s.noteOn({
      pitch: p,
      velocity: v,
      trackId: tr?.id ?? "live-keys",
      instrument: tr?.instrument ?? "piano",
      drum: tr?.kind === "drum",
      gainDb: tr ? Math.min(-3, tr.gainDb) : -4,
      pan: tr?.pan ?? 0,
      fx: tr?.fxBypass ? undefined : tr?.fx,
      ...(tr?.synthPatch ? { synthPatch: tr.synthPatch, modWheel: liveModWheel, aftertouch: livePressure, bpm: new TempoMap(project.tempoMap).bpmAt(tick()) } : {}),
      ...(tr?.samplerPatch ? { samplerPatch: tr.samplerPatch } : {}),
    });
  }).catch(() => {});
  if (midiRecorder.isRecording) {
    // Detect loop wrap before stamping note
    const curTick = tick();
    if (loop && curTick < lastTransportTickForWrap - PPQ) {
      midiRecorder.flushAtBoundary(selectedRange().endTick);
    }
    lastTransportTickForWrap = curTick;
    midiRecorder.noteOn(p, v, liveTickBridge(), eventPerfMs);
  }
}

function liveNoteOff(pitch: number, eventPerfMs?: number) {
  const p = clamp(Math.round(pitch), 0, 127);
  liveActivePitches.delete(p);
  updateLiveKeyVisual(p, false);
  sink?.noteOff(p);
  if (midiRecorder.isRecording) {
    midiRecorder.noteOff(p, liveTickBridge(), eventPerfMs);
  }
}

function setLiveSustain(down: boolean, eventPerfMs?: number) {
  liveSustainDown = down;
  sink?.setSustain(down);
  if (midiRecorder.isRecording) {
    midiRecorder.setSustain(down, liveTickBridge(), eventPerfMs);
  }
}

function releaseAllLiveVoices() {
  liveModWheel = livePressure = 0;
  for (const p of [...liveActivePitches]) {
    sink?.noteOff(p);
    updateLiveKeyVisual(p, false);
  }
  liveActivePitches.clear();
  liveQwertyCodeToPitch.clear();
  if (liveSustainDown) {
    liveSustainDown = false;
    sink?.setSustain(false);
  }
}

function panicAllVoices() {
  liveActivePitches.clear();
  liveQwertyCodeToPitch.clear();
  liveSustainDown = false;
  document.querySelectorAll<HTMLElement>(".live-key.active").forEach((el) => el.classList.remove("active"));
  sink?.panic();
}

const webMidi = new WebMidiManager({
  onMessage: (msg, timeStamp) => {
    if (msg.kind === "all-notes-off") {
      setLiveSustain(false, timeStamp);
      for (const pitch of [...liveActivePitches]) liveNoteOff(pitch, timeStamp);
      releaseAllLiveVoices();
    } else if (msg.kind === "modWheel") liveModWheel = msg.value ?? 0;
    else if (msg.kind === "aftertouch") livePressure = msg.value ?? 0;
    else if (msg.kind === "note-on" && msg.pitch !== undefined && msg.velocity !== undefined) {
      liveNoteOn(msg.pitch, msg.velocity, timeStamp);
    } else if (msg.kind === "note-off" && msg.pitch !== undefined) {
      liveNoteOff(msg.pitch, timeStamp);
    } else if (msg.kind === "sustain" && msg.sustainDown !== undefined) {
      setLiveSustain(msg.sustainDown, timeStamp);
    }
  },
  onDevicesChanged: (devices, selId) => {
    midiDevices = devices;
    selectedMidiId = selId;
    render();
  },
  onDisconnect: (name) => {
    releaseAllLiveVoices();
    status(`MIDI device disconnected: ${name} — released held voices.`);
    render();
  },
  onStatus: (msg) => status(msg),
});

async function startMidiRecording() {
  const tr = activeLiveTargetTrack();
  if (tr?.kind === "chord") { status("Choose a MIDI track to record notes."); return; }
  if (!tr) {
    status("Add or select a MIDI or Drum track before recording MIDI.");
    return;
  }
  const s = ensureSink();
  const session = project;
  await s.resume();
  if (session !== project) return;
  s.syncProject(project);
  await s.preparePlugins();
  if (session !== project || activeLiveTargetTrack() !== tr) return;
  midiRecordTrackId = tr.id;
  const curClip = clip();
  midiRecordTargetClipId = curClip && curClip.kind === "midi" && trackId === tr.id ? curClip.id : "";
  const startTick = tick();
  const punch = midiPunchEnabled ? selectedRange() : null;
  lastTransportTickForWrap = startTick;
  midiRecorder.start(startTick, punch);
  if (transport && transport.state !== "playing") {
    transport.play();
  }
  status(`Recording MIDI (${midiRecordMode === "overdub" ? "Overdub" : "New Take"}) on ${tr.name}…`);
  render();
}

function stopMidiRecording() {
  const stopTick = tick();
  const captured = midiRecorder.stop(stopTick);
  if (transport && transport.state === "playing") {
    transport.pause();
  }
  releaseAllLiveVoices();
  if (!captured.length) {
    status("MIDI recording stopped (no notes captured).");
    render();
    return;
  }
  const res = midiRecorder.commitToProject(
    project,
    midiRecordTrackId,
    midiRecordMode,
    captured,
    midiRecordTargetClipId || undefined,
  );
  if (res) {
    change(() => {
      project = res.project;
    }, `Recorded ${captured.length} MIDI note(s)`);
    setSelection(midiRecordTrackId, res.clipId);
    status(`Captured ${captured.length} raw MIDI note(s) on ${track()?.name ?? "MIDI track"}.`);
  }
  render();
}

// On-screen piano key pointer events (with pointer capture so dragging off never sticks)
document.addEventListener("pointerdown", (e) => {
  const keyEl = (e.target as HTMLElement | null)?.closest<HTMLElement>(".live-key[data-live-pitch]");
  if (!keyEl || e.button !== 0) return;
  e.preventDefault();
  const pitch = Number(keyEl.dataset.livePitch);
  if (!Number.isFinite(pitch)) return;
  try { keyEl.setPointerCapture(e.pointerId); } catch { /* ignore */ }
  liveNoteOn(pitch, liveVelocity, e.timeStamp);
  const onEnd = (ev: PointerEvent) => {
    keyEl.removeEventListener("pointerup", onEnd);
    keyEl.removeEventListener("pointercancel", onEnd);
    liveNoteOff(pitch, ev.timeStamp);
  };
  keyEl.addEventListener("pointerup", onEnd);
  keyEl.addEventListener("pointercancel", onEnd);
});

// QWERTY piano keys (only active when liveQwertyEnabled === true; suppresses e.repeat and text inputs)
document.addEventListener("keydown", (e) => {
  if (!liveQwertyEnabled || e.metaKey || e.ctrlKey || e.altKey) return;
  const target = e.target as HTMLElement | null;
  if (
    !target ||
    target.closest("input,textarea,select,[contenteditable],[data-wam-gui-shell]") ||
    document.querySelector("dialog[open]") ||
    smartSearchOpen ||
    view !== "studio"
  ) return;
  const pitch = qwertyPitch(e.code, liveOctave);
  if (pitch === null) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (e.repeat || liveQwertyCodeToPitch.has(e.code)) return;
  liveQwertyCodeToPitch.set(e.code, pitch);
  liveNoteOn(pitch, liveVelocity, e.timeStamp);
}, true);

document.addEventListener("keyup", (e) => {
  const pitch = liveQwertyCodeToPitch.get(e.code);
  if (pitch === undefined) return;
  liveQwertyCodeToPitch.delete(e.code);
  liveNoteOff(pitch, e.timeStamp);
}, true);

// Window blur & visibilitychange voice safety
window.addEventListener("blur", () => releaseAllLiveVoices());
document.addEventListener("gtr-pluck-string", (ev: Event) => {
  const detail = (ev as CustomEvent<{ pitch?: number; instrument?: string }>).detail;
  const pitch = Number(detail?.pitch);
  if (!Number.isFinite(pitch) || !sink) return;
  const st = guitarWorkbenchState(draft);
  const t0 = sink.now() + 0.01;
  try {
    auditionHandles.push(
      sink.schedule(
        {
          kind: "note",
          tick: 0,
          durationTicks: PPQ,
          pitch: clamp(Math.round(pitch), 28, 96),
          velocity: 92,
          trackId: "__gtr_preview__",
          instrument: detail?.instrument || st.instrument,
          fingerstyle: true,
          fx: track()?.fx,
          drum: false,
          gainDb: -3,
          pan: 0,
        },
        t0,
        0.85,
      ),
    );
  } catch { /* ignore if audio not yet unlocked */ }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    stopVocalSession();
    if (fxViewMode === "vocal") render();
    releaseAllLiveVoices();
    if (pitchRequest) { cancelPitchRequest(); render(); }
  }
});

// Direct-clip drum sequencer & live performance form controls
document.addEventListener("input", (e) => {
  const el = e.target as HTMLInputElement | HTMLSelectElement | null;
  if (!el) return;
  if (el.id === "live-vel") {
    liveVelocity = clamp(Number(el.value) || 100, 1, 127);
    const valSpan = el.parentElement?.querySelector(".live-val");
    if (valSpan) valSpan.textContent = String(liveVelocity);
  } else if (el.id === "seq-direct-swing") {
    seqSwing = clamp(Number(el.value) || 50, 50, 67);
    const dt = activeDrumTarget();
    if (dt) {
      const nextClip = applyDrumSwingInClip(dt.clip, project.timeSignatures, seqSwing);
      change((p) => {
        const tr = p.tracks.find((x) => x.id === dt.track.id);
        const idx = tr?.clips.findIndex((x) => x.id === dt.clip.id) ?? -1;
        if (tr && idx >= 0) tr.clips[idx] = nextClip;
      }, `Set drum swing ${seqSwing}%`);
    }
  }
});

document.addEventListener("change", (e) => {
  const el = e.target as HTMLInputElement | HTMLSelectElement | null;
  if (!el) return;
  if (el.id === "live-midi-select") {
    webMidi.selectInput(el.value || null);
  } else if (el.id === "midi-rec-mode") {
    midiRecordMode = el.value === "overdub" ? "overdub" : "new-take";
  } else if (el.id === "seq-direct-bars") {
    const bars = Number(el.value) as 1 | 2 | 4 | 8;
    const dt = activeDrumTarget();
    if (dt && ([1, 2, 4, 8] as number[]).includes(bars)) {
      const nextClip = setDrumClipBars(dt.clip, bars, project.timeSignatures);
      seqActiveBar = Math.min(seqActiveBar, bars - 1);
      change((p) => {
        const tr = p.tracks.find((x) => x.id === dt.track.id);
        const idx = tr?.clips.findIndex((x) => x.id === dt.clip.id) ?? -1;
        if (tr && idx >= 0) tr.clips[idx] = nextClip;
      }, `Resized drum pattern to ${bars} bar(s)`);
    }
  } else if (el.id === "seq-groove-example" && el.value) {
    const dt = activeDrumTarget();
    if (dt) {
      const nextClip = buildGrooveExampleClip(el.value, dt.clip, project.timeSignatures);
      seqActiveBar = 0;
      change((p) => {
        const tr = p.tracks.find((x) => x.id === dt.track.id);
        const idx = tr?.clips.findIndex((x) => x.id === dt.clip.id) ?? -1;
        if (tr && idx >= 0) tr.clips[idx] = nextClip;
      }, "Loaded example drum groove", { select: { trackId: dt.track.id, clipId: nextClip.id } });
      status("Loaded editable 4-bar groove with turnaround fill.");
    }
  } else if (el.id === "midi-file-input") {
    const file = (el as HTMLInputElement).files?.[0];
    if (!file) return;
    void file.arrayBuffer().then((buf) => {
      try {
        const parsed = parseMidiFile(new Uint8Array(buf));
        pendingMidiImport = parsed;
        const body = document.getElementById("midi-import-body");
        const dlg = document.getElementById("midi-import-dialog") as HTMLDialogElement | null;
        if (body && dlg) {
          const tempos = parsed.tempoMap.map((t) => `${Math.round(t.bpm)} BPM`).join(" → ");
          const meters = parsed.timeSignatures.map((m) => `${m.numerator}/${m.denominator}`).join(", ");
          body.innerHTML =
            `<div class="midi-import-meta">` +
            `<span class="roll-ctx-chip">SMF Type ${parsed.format}</span>` +
            `<span class="roll-ctx-chip">${parsed.sourcePpq} PPQ</span>` +
            `<span class="roll-ctx-chip">Tempo: ${esc(tempos)}</span>` +
            `<span class="roll-ctx-chip">Meter: ${esc(meters)}</span>` +
            `</div>` +
            (parsed.warnings.length
              ? `<div class="midi-import-warn">${parsed.warnings.map((w) => esc(w)).join("<br>")}</div>`
              : "") +
            `<div class="midi-import-tracks">` +
            parsed.tracks
              .map(
                (tr) =>
                  `<label class="midi-import-track-row"><span><input type="checkbox" name="midi-tr" value="${esc(tr.id)}" checked> ` +
                  `<strong>${esc(tr.name)}</strong> ${tr.isDrum ? "<em>(Drums Ch 10)</em>" : `(Ch ${tr.channel + 1})`}</span>` +
                  `<span>${tr.noteCount} notes</span></label>`,
              )
              .join("") +
            `</div>` +
            `<div class="midi-import-mode">` +
            `<label><input type="radio" name="midi-mode" value="new-project" checked> Import as new project (keep file tempo &amp; meter)</label><br>` +
            `<label><input type="radio" name="midi-mode" value="align-current"> Add to current project (align to current tempo)</label>` +
            `</div>` +
            `<div class="rq-actions" style="justify-content:flex-end;margin-top:8px">` +
            `<button type="button" data-act="close-midi-import">Cancel</button>` +
            `<button type="button" class="primary" data-act="confirm-midi-import">Import MIDI</button>` +
            `</div>`;
          dlg.addEventListener("close", () => { pendingMidiImport = null; }, { once: true });
          openModal(dlg);
        }
      } catch (err) {
        fail(err);
      }
    });
  }
});

// Wire select change for switching a comp phrase's source take in-place
$("main").addEventListener("change", (ev) => {
  const target = ev.target as HTMLElement | null;
  if (target?.dataset.act === "take-swap-source") {
    void takeAction(target, {
      project, starredTakes, render, change, status, setSelection,
      audition: async () => {},
    }).catch(fail);
  }
});

// Expose deterministic simulated-MIDI test hook (never claims hardware validation)
if (["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)) (window as unknown as Record<string, unknown>).__studioMidiTest = {
  injectMidi: (data: number[], timeStamp?: number) => webMidi.dispatchSimulated(data, timeStamp),
  getActiveLiveCount: () => liveActivePitches.size,
  getSinkVoiceCount: () => sink?.activeVoiceCount ?? 0,
};

// Expose deterministic simulated-recording test hook (synthetic PCM only; never claims hardware validation)
if (["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)) (window as unknown as Record<string, unknown>).__studioRecTest = {
  addSyntheticTake: async (
    name: string,
    startTick: number,
    freqHz: number,
    durationSec: number,
    opts?: { sampleRate?: number; offsetCompensationMs?: number; passNumber?: number; compGroupId?: string; forceNewTrack?: boolean },
  ) => {
    const sr = opts?.sampleRate ?? 44100;
    const n = Math.max(1, Math.round(durationSec * sr));
    const pcm = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      pcm[i] = 0.45 * Math.sin((2 * Math.PI * freqHz * i) / sr);
    }
    const wav = encodeWav([pcm], sr);
    return addTake(
      {
        project: () => project,
        db,
        tick,
        click: () => click,
        seek,
        stop: () => { stopAudition(); transport?.stop(); seekTick = 0; renderTransport(); },
        change,
        select: setSelection,
        selectedTrack: track,
        render,
        status,
        sink: () => sink,
      },
      project,
      startTick,
      wav,
      "audio/wav",
      name,
      {
        offsetCompensationMs: opts?.offsetCompensationMs,
        passNumber: opts?.passNumber,
        compGroupId: opts?.compGroupId,
        forceNewTrack: opts?.forceNewTrack ?? true,
      },
    );
  },
  getProjectSummary: () => ({
    id: project.id,
    name: project.name,
    tracks: project.tracks.map((t) => ({
      id: t.id,
      name: t.name,
      kind: t.kind,
      armed: Boolean(t.armed),
      isComp: Boolean(t.isComp),
      mute: t.mute,
      clips: t.clips.map((c) =>
        c.kind === "audio"
          ? {
              id: c.id,
              name: c.name,
              audioId: c.audioId,
              startTick: c.startTick,
              lengthTicks: c.lengthTicks,
              offsetSeconds: c.offsetSeconds,
              offsetCompensationMs: c.offsetCompensationMs,
              passNumber: c.passNumber,
              hidden: c.hidden,
              discarded: c.discarded,
              fadeInMs: c.fadeInMs,
              fadeOutMs: c.fadeOutMs,
              fadeCurve: c.fadeCurve,
            }
          : { id: c.id, kind: c.kind, startTick: c.startTick, lengthTicks: c.lengthTicks },
      ),
    })),
  }),
};


// --- Step 06: Per-module FX bypass, Mixer dblclick reset, Shift/keyboard nudges, SVG Automation editor ---
document.addEventListener("click", (e) => {
  const el = e.target as Element | null;
  const pluginAddBtn = el?.closest<HTMLButtonElement>("[data-act='plugin-add']");
  if (pluginAddBtn) {
    const tid = pluginAddBtn.dataset.track || trackId;
    const typeId = pluginAddBtn.dataset.pluginType;
    if (tid && typeId) {
      const budget = checkPluginBudget(project.tracks, tid, 1);
      if (!budget.ok) {
        status(budget.message);
        return;
      }
      let addedId = "";
      editTrack(tid, (t) => { addedId = addTrackDevice(t, typeId).instanceId; }, "Added insert device");
      if (addedId) restoreFocusAfterRender(`[data-plugin-bypass="${CSS.escape(addedId)}"]`);
      if (budget.level === "warn") status(budget.message);
    }
    return;
  }
  const pluginOpenBrowserBtn = el?.closest<HTMLButtonElement>("[data-act='plugin-open-browser']");
  if (pluginOpenBrowserBtn) {
    soundBrowserState.targetTrackId = pluginOpenBrowserBtn.dataset.track ?? trackId;
    dock = "Sounds";
    sidebar = true;
    render();
    restoreFocusAfterRender("#sound-browser-search");
    return;
  }
  const wamFocus = el?.closest<HTMLButtonElement>("[data-act='wam-focus']")?.dataset.pluginInstance;
  if (wamFocus) {
    fxViewMode = "wam";
    render();
    document.querySelector<HTMLElement>(`[data-wam-effect-slot="${CSS.escape(wamFocus)}"] [data-wam-action="toggle-bypass"]`)?.focus();
    return;
  }
  const pluginFocusBtn = el?.closest<HTMLButtonElement>("[data-act='plugin-focus']");
  if (pluginFocusBtn) {
    const instId = pluginFocusBtn.dataset.pluginInstance;
    if (instId) {
      if (focusedPluginId === instId) {
        focusedPluginId = null;
        render();
        restoreFocusAfterRender(focusedPluginOpenerSelector);
      } else {
        focusedPluginId = instId;
        focusedPluginOpenerSelector = `[data-act="plugin-focus"][data-plugin-instance="${CSS.escape(instId)}"]`;
        render();
        restoreFocusAfterRender(`[data-focused-editor="${CSS.escape(instId)}"] input, [data-focused-editor="${CSS.escape(instId)}"] button`);
      }
    }
    return;
  }
  const pluginFocusCloseBtn = el?.closest<HTMLButtonElement>("[data-act='plugin-focus-close']");
  if (pluginFocusCloseBtn) {
    focusedPluginId = null;
    render();
    restoreFocusAfterRender(focusedPluginOpenerSelector);
    return;
  }
  const pluginAutomateBtn = el?.closest<HTMLButtonElement>("[data-act='plugin-automate']");
  if (pluginAutomateBtn) {
    const tid = pluginAutomateBtn.dataset.track || trackId;
    const instId = pluginAutomateBtn.dataset.pluginInstance;
    const paramId = pluginAutomateBtn.dataset.pluginParam;
    if (tid && instId && paramId) {
      const autoParam = makePluginAutomationParam(instId, paramId);
      autoUi = { ...autoUi, param: autoParam, selectedIndex: -1 };
      setSelection(tid);
      dock = "Mixer";
      sidebar = true;
      mixerShowAutomation = true;
      render();
      restoreFocusAfterRender("[data-auto-lane-select]");
    }
    return;
  }
  const pluginMoveBtn = el?.closest<HTMLButtonElement>("[data-plugin-move]");
  if (pluginMoveBtn) {
    const tid = pluginMoveBtn.dataset.track || trackId;
    const instId = pluginMoveBtn.dataset.pluginMove;
    const dir = Number(pluginMoveBtn.dataset.dir) < 0 ? -1 : 1;
    if (tid && instId) {
      editTrack(tid, (t) => { moveTrackDeviceById(t, instId, dir); }, dir < 0 ? "Moved insert device earlier" : "Moved insert device later");
      restoreFocusAfterRender(`[data-plugin-move="${CSS.escape(instId)}"][data-dir="${dir}"], [data-plugin-bypass="${CSS.escape(instId)}"]`);
    }
    return;
  }
  const pluginCollapseBtn = el?.closest<HTMLButtonElement>("[data-plugin-collapse]");
  if (pluginCollapseBtn) {
    const instId = pluginCollapseBtn.dataset.pluginCollapse;
    if (instId) {
      if (collapsedPluginIds.has(instId)) collapsedPluginIds.delete(instId);
      else collapsedPluginIds.add(instId);
      render();
      restoreFocusAfterRender(`[data-plugin-collapse="${CSS.escape(instId)}"]`);
    }
    return;
  }
  const pluginDupBtn = el?.closest<HTMLButtonElement>("[data-plugin-duplicate]");
  if (pluginDupBtn) {
    const tid = pluginDupBtn.dataset.track || trackId;
    const instId = pluginDupBtn.dataset.pluginDuplicate;
    if (tid && instId) {
      const budget = checkPluginBudget(project.tracks, tid, 1);
      if (!budget.ok) {
        status(budget.message);
        return;
      }
      let newId = "";
      editTrack(tid, (t) => { newId = duplicateTrackDevice(t, instId)?.instanceId ?? ""; }, "Duplicated insert device");
      if (newId) restoreFocusAfterRender(`[data-plugin-bypass="${CSS.escape(newId)}"]`);
    }
    return;
  }
  const pluginCopyBtn = el?.closest<HTMLButtonElement>("[data-plugin-copy]");
  if (pluginCopyBtn) {
    const tid = pluginCopyBtn.dataset.track || trackId;
    const instId = pluginCopyBtn.dataset.pluginCopy;
    const tr = project.tracks.find((t) => t.id === tid);
    const inst = tr?.plugins?.find((p) => p.instanceId === instId);
    if (inst) {
      deviceClipboard = {
        typeId: inst.typeId,
        stateVersion: inst.stateVersion,
        params: { ...inst.params },
        sourceName: inst.label ?? inst.typeId,
      };
      render();
      status("Copied device settings.");
      restoreFocusAfterRender(`[data-plugin-copy="${CSS.escape(instId!)}"]`);
    }
    return;
  }
  const pluginPasteBtn = el?.closest<HTMLButtonElement>("[data-plugin-paste]");
  if (pluginPasteBtn) {
    const tid = pluginPasteBtn.dataset.track || trackId;
    const instId = pluginPasteBtn.dataset.pluginPaste;
    if (tid && instId && deviceClipboard) {
      const clipParams = { ...deviceClipboard.params };
      editTrack(tid, (t) => { applyDeviceParamsToTrack(t, instId, clipParams); }, "Pasted device settings");
      status("Pasted device settings.");
      restoreFocusAfterRender(`[data-plugin-paste="${CSS.escape(instId)}"]`);
    }
    return;
  }
  const pluginAbBtn = el?.closest<HTMLButtonElement>("[data-plugin-ab]");
  if (pluginAbBtn) {
    const tid = pluginAbBtn.dataset.track || trackId;
    const instId = pluginAbBtn.dataset.pluginAb;
    const tr = project.tracks.find((t) => t.id === tid);
    const inst = tr?.plugins?.find((p) => p.instanceId === instId);
    if (tid && instId && inst) {
      const existing = comparisonsFor(tid).get(instId);
      if (!existing) {
        const def = defaultPluginRegistry.get(inst.typeId);
        const defaults = def?.defaultState ? { ...def.defaultState() } : { ...inst.params };
        comparisonsFor(tid).set(instId, { activeB: true, slotA: { ...inst.params }, slotB: defaults });
        editTrack(tid, (t) => { applyDeviceParamsToTrack(t, instId, defaults); }, "Switched device compare to B");
      } else if (existing.activeB) {
        existing.slotB = { ...inst.params };
        existing.activeB = false;
        editTrack(tid, (t) => { applyDeviceParamsToTrack(t, instId, existing.slotA); }, "Switched device compare to A");
      } else {
        existing.slotA = { ...inst.params };
        existing.activeB = true;
        editTrack(tid, (t) => { applyDeviceParamsToTrack(t, instId, existing.slotB); }, "Switched device compare to B");
      }
      restoreFocusAfterRender(`[data-plugin-ab="${CSS.escape(instId)}"]`);
    }
    return;
  }
  const rackAbBtn = el?.closest<HTMLButtonElement>("[data-act='rack-ab-toggle']");
  if (rackAbBtn) {
    const tid = rackAbBtn.dataset.track || trackId;
    const tr = project.tracks.find((t) => t.id === tid);
    if (tid && tr) {
      const cur = (tr.plugins ?? []).map(clonePluginInstance);
      const existing = rackAbMap.get(tid);
      if (!existing) {
        // Initialize B with reversed order when >= 2 devices so A/B compares signal order right away, or copy otherwise
        const alt = cur.length >= 2 ? [...cur].reverse().map(clonePluginInstance) : cur.map(clonePluginInstance);
        rackAbMap.set(tid, { activeB: true, slotA: cur, slotB: alt });
        editTrack(tid, (t) => { t.plugins = alt.length ? alt : undefined; }, "Switched rack compare to B");
      } else if (existing.activeB) {
        existing.slotB = cur;
        existing.activeB = false;
        const nextA = existing.slotA.map(clonePluginInstance);
        editTrack(tid, (t) => { t.plugins = nextA.length ? nextA : undefined; }, "Switched rack compare to A");
      } else {
        existing.slotA = cur;
        existing.activeB = true;
        const nextB = existing.slotB.map(clonePluginInstance);
        editTrack(tid, (t) => { t.plugins = nextB.length ? nextB : undefined; }, "Switched rack compare to B");
      }
      restoreFocusAfterRender(`[data-act="rack-ab-toggle"][data-track="${CSS.escape(tid)}"]`);
    }
    return;
  }
  const devPresetSaveBtn = el?.closest<HTMLButtonElement>("[data-plugin-preset-save]");
  if (devPresetSaveBtn) {
    const tid = devPresetSaveBtn.dataset.track || trackId;
    const instId = devPresetSaveBtn.dataset.pluginPresetSave;
    const tr = project.tracks.find((t) => t.id === tid);
    const inst = tr?.plugins?.find((p) => p.instanceId === instId);
    if (inst) {
      const name = prompt("Save device preset as:", inst.label ?? "My Device Preset");
      if (name && name.trim()) {
        try {
          const saved = saveDevicePreset(name.trim(), inst);
          render();
          status(`Saved device preset "${saved.name}".`);
        } catch (err) { status(err instanceof Error ? err.message : "Could not save preset"); }
      }
    }
    return;
  }
  const rackPresetSaveBtn = el?.closest<HTMLButtonElement>("[data-act='rack-preset-save']");
  if (rackPresetSaveBtn) {
    const tid = rackPresetSaveBtn.dataset.track || trackId;
    const tr = project.tracks.find((t) => t.id === tid);
    if (tr?.plugins?.length) {
      const name = prompt("Save rack chain preset as:", `${tr.name} Chain`);
      if (name && name.trim()) {
        try {
          const saved = saveRackPreset(name.trim(), tr.plugins);
          render();
          status(`Saved rack preset "${saved.name}".`);
        } catch (err) { status(err instanceof Error ? err.message : "Could not save preset"); }
      }
    }
    return;
  }
  const rackPresetImportBtn = el?.closest<HTMLButtonElement>("[data-act='rack-preset-import']");
  if (rackPresetImportBtn) {
    const raw = prompt("Paste device or rack preset JSON:");
    if (raw !== null) {
      const res = importPresetJson(raw);
      if (!res.ok) {
        status(`Preset import failed: ${res.error ?? "Invalid preset format."}`);
      } else {
        render();
        status(`Imported ${res.kind} preset "${res.preset?.name ?? ""}".`);
      }
    }
    return;
  }
  const ampReset = el?.closest<HTMLButtonElement>("[data-amp-reset]");
  const clearIr = el?.closest<HTMLButtonElement>("[data-cab-ir-clear]");
  if (ampReset || clearIr) {
    const tid = ampReset?.dataset.ampReset ?? clearIr?.dataset.cabIrClear;
    if (!tid) return;
    editTrack(tid, t => {
      if (!t.fx) return;
      const fx = { ...t.fx };
      if (ampReset) {
        for (const key of ["amp","bypassAmp","ampGain","ampInputTrimDb","ampMaster","ampOutputDb",
          "ampBass","ampMid","ampTreble","cabMicPos","cabBypass","cabModel"] as const) delete fx[key];
      } else {
        delete fx.cabIrAssetId;
        delete fx.cabIrName;
        delete fx.cabIrNormalize;
        if (fx.cabModel === "custom-ir") delete fx.cabModel;
      }
      t.fx = fx;
    }, ampReset ? "Reset amp and cabinet" : "Removed custom cabinet IR");
    return;
  }
  const meterResetBtn = el?.closest<HTMLButtonElement>("[data-act='meter-clip-reset']");
  if (meterResetBtn) {
    const mid = meterResetBtn.dataset.meterId || trackId;
    if (mid) {
      trackClipMemory.reset(mid);
      status("Clip memory reset");
      render();
    }
    return;
  }
  const fxViewBtn = el?.closest<HTMLButtonElement>("[data-act='fx-view-mode']");
  if (fxViewBtn) {
    const rawView = fxViewBtn.dataset.fxView;
    const nextView: "rack" | "pedalboard" | "synth" | "sampler" | "vocal" | "wam" = rawView === "pedalboard" ? "pedalboard" : rawView === "synth" ? "synth" : rawView === "sampler" ? "sampler" : rawView === "vocal" ? "vocal" : rawView === "wam" ? "wam" : "rack";
    if (fxViewMode !== nextView) {
      fxViewMode = nextView;
      render();
      document.querySelector<HTMLElement>(`[role="tab"][data-fx-view="${nextView}"]`)?.focus({ preventScroll: true });
    }
    return;
  }
  const pedalAddBtn = el?.closest<HTMLButtonElement>("[data-act='pedal-add']");
  if (pedalAddBtn) {
    const tid = pedalAddBtn.dataset.track || trackId;
    const sel = document.querySelector<HTMLSelectElement>(`[data-pedal-add-select="${CSS.escape(tid)}"]`);
    const typeId = sel?.value;
    if (tid && typeId) {
      const budget = checkPluginBudget(project.tracks, tid, 1);
      if (!budget.ok) {
        status(budget.message);
        return;
      }
      let addedId = "";
      editTrack(tid, (t) => { addedId = addTrackDevice(t, typeId).instanceId; }, "Added pedal");
      if (addedId) restoreFocusAfterRender(`[data-plugin-bypass="${CSS.escape(addedId)}"]`);
      if (budget.level === "warn") status(budget.message);
    }
    return;
  }
  const pedalStarterBtn = el?.closest<HTMLButtonElement>("[data-act='pedal-chain-starter']");
  if (pedalStarterBtn) {
    const tid = pedalStarterBtn.dataset.track || trackId;
    const chainId = pedalStarterBtn.dataset.chainId;
    const preset = chainId ? listRackPresets().find((p) => p.id === chainId) : undefined;
    if (tid && preset) {
      if (!applyRackPreset(tid, preset)) return;
      status(`Loaded pedal chain "${preset.name}"`);
    }
    return;
  }
  const tunerToggleBtn = el?.closest<HTMLButtonElement>("[data-act='pedal-tuner-toggle']");
  if (tunerToggleBtn) {
    pedalTunerOpen = !pedalTunerOpen;
    if (!pedalTunerOpen) pedalTunerMuted = false;
    render();
    return;
  }
  const tunerMuteBtn = el?.closest<HTMLButtonElement>("[data-act='pedal-tuner-mute']");
  if (tunerMuteBtn) {
    pedalTunerMuted = !pedalTunerMuted;
    render();
    return;
  }
  const looperBtn = el?.closest<HTMLButtonElement>("[data-act^='looper-']");
  if (looperBtn) {
    const act = looperBtn.dataset.act ?? "";
    const epoch = sessionEpoch;
    if (act === "looper-place") {
      const result = pedalTools.looper.placeInArrangement({ clipId: makeId(), audioId: makeId() });
      if (!result) { status("Capture a loop first."); return; }
      pedalTools.stop();
      looperBtn.disabled = true;
      void addTake({
        project: () => project, db, tick, click: () => click, seek,
        stop: () => transport?.stop(), change, select: setSelection,
        selectedTrack: track, render, status, sink: () => sink,
      }, project, result.clip.startTick, result.wav, "audio/wav", "Pedal loop", { forceNewTrack: true })
        .catch(err => { if (epoch === sessionEpoch) { render(); fail(err); } });
      return;
    }
    if ((act === "looper-clear" || act === "looper-rec") &&
        pedalTools.looper.getMetrics(new TempoMap(project.tempoMap).bpmAt(tick())).layerCount &&
        !confirm("Discard the current pedal loop and all its layers?")) return;
    void pedalTools.action(act, ensureSink(), project, trackId, tick(), p => prepareAudio(p, db, true))
      .then(message => {
        if (sessionEpoch === epoch) { render(); status(message); }
      }).catch(err => {
        if (sessionEpoch === epoch) { render(); status(String(err)); }
      });
    return;
  }
  const pluginBypassBtn = el?.closest<HTMLButtonElement>("[data-plugin-bypass]");
  if (pluginBypassBtn) {
    const tid = pluginBypassBtn.dataset.track || trackId;
    const instId = pluginBypassBtn.dataset.pluginBypass;
    if (tid && instId) {
      editTrack(tid, (t) => { toggleTrackDeviceBypass(t, instId); }, "Toggled insert device bypass");
      restoreFocusAfterRender(`[data-plugin-bypass="${CSS.escape(instId)}"]`);
    }
    return;
  }
  const pluginResetBtn = el?.closest<HTMLButtonElement>("[data-plugin-reset]");
  if (pluginResetBtn) {
    const tid = pluginResetBtn.dataset.track || trackId;
    const instId = pluginResetBtn.dataset.pluginReset;
    if (tid && instId) {
      editTrack(tid, (t) => { resetTrackDevice(t, instId); }, "Reset insert device");
      restoreFocusAfterRender(`[data-plugin-reset="${CSS.escape(instId)}"]`);
    }
    return;
  }
  const pluginRemoveBtn = el?.closest<HTMLButtonElement>("[data-plugin-remove]");
  if (pluginRemoveBtn) {
    const tid = pluginRemoveBtn.dataset.track || trackId;
    const instId = pluginRemoveBtn.dataset.pluginRemove;
    if (tid && instId) {
      const tr = project.tracks.find((t) => t.id === tid);
      const list = tr?.plugins ?? [];
      const idx = list.findIndex((p) => p.instanceId === instId);
      const neighbor = list[idx + 1]?.instanceId ?? list[idx - 1]?.instanceId ?? null;
      if (focusedPluginId === instId) focusedPluginId = null;
      comparisonsFor(tid).delete(instId);
      collapsedPluginIds.delete(instId);
      editTrack(tid, (t) => { removeTrackDevice(t, instId); }, "Removed insert device");
      restoreFocusAfterRender(
        neighbor
          ? `[data-plugin-bypass="${CSS.escape(neighbor)}"]`
          : `[data-act="plugin-add"][data-track="${CSS.escape(tid)}"]`,
      );
    }
    return;
  }
  const bypassBtn = el?.closest<HTMLButtonElement>("[data-fx-bypass]");
  if (bypassBtn) {
    const key = bypassBtn.dataset.fxBypass as "bypassAmp" | "bypassComp" | "bypassEq" | "bypassSpace";
    const tid = bypassBtn.dataset.track || trackId;
    if (tid) {
      editTrack(tid, (t) => {
        const next = { ...(t.fx ?? {}) };
        next[key] = !next[key];
        t.fx = next;
      }, "Toggled FX module bypass");
    }
    return;
  }
  const ptEl = el?.closest<SVGElement>("[data-auto-pt]");
  if (ptEl) {
    const idx = Number(ptEl.dataset.autoPt);
    if (Number.isInteger(idx) && idx >= 0) {
      autoUi = { ...autoUi, selectedIndex: idx };
      render();
    }
    return;
  }
  const svg = el?.closest<SVGSVGElement>("[data-auto-svg]");
  if (svg && !el?.closest("[data-auto-pt]")) {
    const targetTid = svg.dataset.autoTrack || trackId;
    const param = (svg.dataset.autoParam as AutomationParam) || autoUi.param;
    const maxTick = Math.max(PPQ * 4, Number(svg.dataset.maxTick) || PPQ * 16);
    const minVal = Number(svg.dataset.min);
    const maxVal = Number(svg.dataset.max);
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const { width, height } = svg.viewBox.baseVal;
    const padX = Number(svg.dataset.padX);
    const padY = Number(svg.dataset.padY);
    const nx = clamp(((e.clientX - rect.left) * width / rect.width - padX) / (width - padX * 2), 0, 1);
    const ny = clamp(((e.clientY - rect.top) * height / rect.height - padY) / (height - padY * 2), 0, 1);
    const rawTick = Math.min(maxTick, Math.round((nx * maxTick) / (PPQ / 2)) * (PPQ / 2));
    const rawVal = maxVal - ny * (maxVal - minVal);
    const targetTrack = project.tracks.find(tr => tr.id === targetTid);
    const reason = automationEditLimit(targetTrack, param, "add");
    if (reason) { status(reason, true); return; }
    const clampedVal = clampAutomationValue(param, Math.round(rawVal * 100) / 100, targetTrack);
    editTrack(targetTid, (t) => {
      t.automation ??= [];
      let lane = t.automation.find((l) => l.param === param);
      if (!lane) {
        lane = { param, enabled: true, points: [] };
        t.automation.push(lane);
      }
      lane.points = upsertAutomationPoint(lane.points, { tick: rawTick, value: clampedVal, curve: autoUi.curveMode });
      autoUi = { ...autoUi, param, selectedIndex: lane.points.findLastIndex((pt) => pt.tick === rawTick) };
    }, "Drew automation point");
  }
});

let mixerLastSlider: { key: string; kind: string; id: string; time: number } | null = null;
const mixerJustReset = new Map<string, number>();
const resetMixerControl = (kind: string, id: string, now: number) => {
  mixerJustReset.set(`${kind}:${id}`, now);
  if (kind === "gain") editTrack(id, (t) => { t.gainDb = 0; }, "Reset mixer gain to 0 dB");
  else if (kind === "pan") editTrack(id, (t) => { t.pan = 0; }, "Reset mixer pan to Center");
  else if (kind === "trim") editTrack(id, (t) => { t.inputTrimDb = 0; }, "Reset input trim to 0 dB");
  else if (kind === "bgain") {
    const busId = id as "group" | "room" | "delay" | "master";
    change((p) => { ensureMixer(p)[busId].gainDb = 0; }, `Reset ${busId} bus gain`);
  } else if (kind === "bpan") {
    const busId = id as "group" | "room" | "delay";
    change((p) => { ensureMixer(p)[busId].pan = 0; }, `Reset ${busId} bus pan`);
  }
};
document.addEventListener("mousedown", (e) => {
  const now = performance.now();
  const x = e.target as HTMLInputElement | null;
  if (e.detail >= 2 && mixerLastSlider && now - mixerLastSlider.time < 450) {
    const prev = mixerLastSlider;
    mixerLastSlider = null;
    e.preventDefault();
    resetMixerControl(prev.kind, prev.id, now);
    return;
  }
  if (!(x instanceof HTMLInputElement) || x.type !== "range") return;
  const info = x.dataset.mixerGain ? { kind: "gain", id: x.dataset.mixerGain }
    : x.dataset.mixerPan ? { kind: "pan", id: x.dataset.mixerPan }
    : x.dataset.mixerTrim ? { kind: "trim", id: x.dataset.mixerTrim }
    : x.dataset.busGain ? { kind: "bgain", id: x.dataset.busGain }
    : x.dataset.busPan ? { kind: "bpan", id: x.dataset.busPan }
    : null;
  if (!info) return;
  const key = `${info.kind}:${info.id}`;
  if (mixerLastSlider && mixerLastSlider.key === key && now - mixerLastSlider.time < 450) {
    mixerLastSlider = null;
    x.value = "0";
    e.preventDefault();
    resetMixerControl(info.kind, info.id, now);
    return;
  }
  mixerLastSlider = { key, kind: info.kind, id: info.id, time: now };
}, true);

document.addEventListener("dblclick", (e) => {
  const x = e.target as HTMLInputElement | null;
  if (!(x instanceof HTMLInputElement) || x.type !== "range") return;
  if (x.dataset.mixerGain) {
    editTrack(x.dataset.mixerGain, (t) => { t.gainDb = 0; }, "Reset mixer gain to 0 dB");
  } else if (x.dataset.mixerPan) {
    editTrack(x.dataset.mixerPan, (t) => { t.pan = 0; }, "Reset mixer pan to Center");
  } else if (x.dataset.mixerTrim) {
    editTrack(x.dataset.mixerTrim, (t) => { t.inputTrimDb = 0; }, "Reset input trim to 0 dB");
  } else if (x.dataset.mixerSend && x.dataset.track) {
    const kind = x.dataset.mixerSend === "delay" ? "delay" : "room";
    editTrack(x.dataset.track, (t) => {
      setTrackSend(t, kind, { level: 0 });
    }, `Reset ${kind} send`);
  } else if (x.dataset.busGain) {
    const busId = x.dataset.busGain as "group" | "room" | "delay" | "master";
    change((p) => { ensureMixer(p)[busId].gainDb = 0; }, `Reset ${busId} bus gain`);
  } else if (x.dataset.busPan) {
    const busId = x.dataset.busPan as "group" | "room" | "delay";
    change((p) => { ensureMixer(p)[busId].pan = 0; }, `Reset ${busId} bus pan`);
  }
});

document.addEventListener("keydown", (e) => {
  const x = e.target as HTMLInputElement | null;
  if (!(x instanceof HTMLInputElement) || x.type !== "range") return;
  if (!x.dataset.mixerGain && !x.dataset.mixerPan && !x.dataset.mixerTrim && !x.dataset.busGain && !x.dataset.busPan) return;
  if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
  e.preventDefault();
  const dir = e.key === "ArrowUp" || e.key === "ArrowRight" ? 1 : -1;
  const isPan = Boolean(x.dataset.mixerPan || x.dataset.busPan);
  const delta = e.shiftKey ? (isPan ? 0.02 : 0.1) : (isPan ? 0.05 : 1);
  const min = Number(x.min);
  const max = Number(x.max);
  const next = Math.round(clamp(Number(x.value) + dir * delta, min, max) * 100) / 100;
  x.value = String(next);
  x.dispatchEvent(new Event("input", { bubbles: true }));
  x.dispatchEvent(new Event("change", { bubbles: true }));
});

if (["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)) (window as unknown as Record<string, unknown>).__studioMixTest = {
  getProject: () => project,
  setProject: (nextProj: Project) => replace(nextProj, "Loaded test project"),
  renderMixdownDetailed,
  decodeWav,
  getSink: () => ensureSink(),
  getUndoCount: () => undo.length,
  setView: (v: "studio" | "mixer" | "lessons") => {
    if (v === "mixer") {
      dock = "Mixer";
      sidebar = true;
      render();
    } else {
      switchView(v);
    }
  },
};

// Step 09 keyboard-only navigation for Lessons Quiz and Functional Ear Trainer
document.addEventListener("keydown", (e) => {
  if (e.isComposing || e.defaultPrevented || smartSearchOpen || document.querySelector("dialog[open]") || e.repeat) return;
  const targetEl = e.target as HTMLElement | null;
  const tag = targetEl?.tagName;
  if (e.key === "Enter" && targetEl?.closest('button,a,summary,[role="button"],[role="tab"],[role="menuitem"]')) return;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || targetEl?.closest("[contenteditable]")) return;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const key = e.key.toLowerCase();

  if (view === "lessons" && selectedLesson) {
    const quizWrap = document.querySelector<HTMLElement>(".lesson-quiz-wrap");
    if (quizWrap) {
      const choiceMap: Record<string, number> = { "1": 0, "2": 1, "3": 2, "4": 3, a: 0, b: 1, c: 2, d: 3 };
      if (Object.hasOwn(choiceMap, key)) {
        const btn = quizWrap.querySelectorAll<HTMLButtonElement>('button[data-act="quiz-answer"]')[choiceMap[key]];
        if (btn && !btn.disabled) {
          e.preventDefault();
          btn.click();
          return;
        }
      }
      if (key === "enter" || key === "arrowright") {
        const nextBtn = quizWrap.querySelector<HTMLButtonElement>('button[data-act="quiz-next"]');
        if (nextBtn && !nextBtn.disabled) {
          e.preventDefault();
          nextBtn.click();
          return;
        }
      }
      if (key === "arrowleft") {
        const prevBtn = quizWrap.querySelector<HTMLButtonElement>('button[data-act="quiz-prev"]');
        if (prevBtn && !prevBtn.disabled) {
          e.preventDefault();
          prevBtn.click();
          return;
        }
      }
    }
  }

  if (view === "ear" && earLab.mode === "functional") {
    if (key === "r") {
      e.preventDefault();
      document.querySelector<HTMLButtonElement>('[data-act="fet-play-full"]')?.click();
      return;
    }
    if (key === "c") {
      e.preventDefault();
      document.querySelector<HTMLButtonElement>('[data-act="fet-play-context"]')?.click();
      return;
    }
    if (key === "t") {
      e.preventDefault();
      document.querySelector<HTMLButtonElement>('[data-act="fet-play-note"]')?.click();
      return;
    }
    if (key === "enter") {
      const nextBtn = document.querySelector<HTMLButtonElement>('[data-act="fet-next"]');
      if (nextBtn) {
        e.preventDefault();
        nextBtn.click();
        return;
      }
    }
    if (/^[1-7]$/.test(key) && !fetState.answered && !fetState.completed) {
      const btns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-act="fet-answer"]'));
      const match =
        btns.find((btn) => btn.dataset.degree === key) ??
        btns.find((btn) => btn.dataset.degree === "b" + key) ??
        btns[Number(key) - 1];
      if (match && !match.disabled) {
        e.preventDefault();
        match.click();
      }
    }
  }
});

// Pass 06: Roving keyboard navigation across Drum Sequencer pads (native Tab exits grid cleanly)
document.addEventListener("keydown", (e) => {
  const pad = (e.target as HTMLElement | null)?.closest<HTMLElement>(".seq-pad");
  if (!pad) return;
  if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) return;
  const grid = pad.closest<HTMLElement>(".seq-grid");
  if (!grid) return;
  e.preventDefault();
  const lanes = [...grid.querySelectorAll<HTMLElement>(".seq-lane")];
  const curLaneEl = pad.closest<HTMLElement>(".seq-lane");
  const lIdx = curLaneEl ? lanes.indexOf(curLaneEl) : 0;
  const curStep = Number(pad.dataset.step ?? 0);
  const maxStep = Math.max(0, (curLaneEl?.querySelectorAll(".seq-pad").length ?? 16) - 1);
  let nl = lIdx;
  let ns = curStep;
  if (e.key === "ArrowLeft") ns = Math.max(0, curStep - 1);
  else if (e.key === "ArrowRight") ns = Math.min(maxStep, curStep + 1);
  else if (e.key === "ArrowUp") nl = Math.max(0, lIdx - 1);
  else if (e.key === "ArrowDown") nl = Math.min(lanes.length - 1, lIdx + 1);
  else if (e.key === "Home") ns = 0;
  else if (e.key === "End") ns = maxStep;
  const nextPad = lanes[nl]?.querySelector<HTMLElement>(`.seq-pad[data-step="${ns}"]`);
  if (nextPad) {
    grid.querySelectorAll<HTMLElement>('.seq-pad[tabindex="0"]').forEach((el) => { el.tabIndex = -1; });
    nextPad.tabIndex = 0;
    seqFocusLane = nextPad.dataset.lane ?? seqFocusLane;
    seqFocusStep = ns;
    nextPad.focus();
  }
});

// --- Plugin Wave 02: Device Browser drag-and-drop onto compatible tracks ---
let draggingDeviceId: string | null = null;
function clearDeviceDropClasses() {
  document.querySelectorAll(".drop-ok, .drop-invalid").forEach((el) => {
    el.classList.remove("drop-ok", "drop-invalid");
  });
}
document.addEventListener("dragstart", (e) => {
  const card = (e.target as HTMLElement | null)?.closest<HTMLElement>(".sb-card[data-device-id]");
  if (!card || !e.dataTransfer) return;
  const id = card.dataset.deviceId ?? "";
  const entry = deviceCatalog.entries.find((item) => item.id === id);
  if (!entry || entry.availability !== "installed") {
    e.preventDefault();
    return;
  }
  draggingDeviceId = entry.id;
  e.dataTransfer.effectAllowed = entry.kind === "effect" ? "copy" : "copyMove";
  e.dataTransfer.setData("application/x-pocket-device", JSON.stringify({ id: entry.id, kind: entry.kind }));
  e.dataTransfer.setData("text/plain", entry.id);
  card.classList.add("is-dragging");
});
document.addEventListener("dragover", (e) => {
  if (!draggingDeviceId) return;
  const targetEl = (e.target as HTMLElement | null)?.closest<HTMLElement>(".track-head[data-track], .lane[data-track], .mixer-strip[data-track]");
  clearDeviceDropClasses();
  if (!targetEl) return;
  const tid = targetEl.dataset.track ?? "";
  const tr = project.tracks.find((t) => t.id === tid);
  const entry = deviceCatalog.entries.find((item) => item.id === draggingDeviceId);
  if (!tr || !entry) return;
  const compat = evaluateDeviceCompatibility(entry, tr.kind, tr.name);
  e.preventDefault();
  if (e.dataTransfer) {
    e.dataTransfer.dropEffect = compat.compatible ? (entry.kind === "effect" ? "copy" : "move") : "none";
  }
  targetEl.classList.add(compat.compatible ? "drop-ok" : "drop-invalid");
});
document.addEventListener("drop", (e) => {
  if (!draggingDeviceId) return;
  const targetEl = (e.target as HTMLElement | null)?.closest<HTMLElement>(".track-head[data-track], .lane[data-track], .mixer-strip[data-track]");
  const id = draggingDeviceId;
  draggingDeviceId = null;
  clearDeviceDropClasses();
  if (!targetEl) return;
  e.preventDefault();
  const tid = targetEl.dataset.track ?? "";
  const entry = deviceCatalog.entries.find((item) => item.id === id);
  if (!entry) return;
  stopAudition();
  applyDeviceEntryToTrack(entry, tid);
  render();
});
document.addEventListener("dragend", () => {
  draggingDeviceId = null;
  clearDeviceDropClasses();
  document.querySelectorAll(".sb-card.is-dragging").forEach((el) => el.classList.remove("is-dragging"));
});

// --- Wave 03: Escape closes focused FX editor & restores focus; Drag-and-drop chain reorder ---
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && focusedPluginId) {
    e.preventDefault();
    e.stopPropagation();
    focusedPluginId = null;
    render();
    restoreFocusAfterRender(focusedPluginOpenerSelector);
  }
}, true);

document.addEventListener("dragstart", (e) => {
  const card = (e.target as Element | null)?.closest<HTMLElement>(".device-card[data-plugin-index]");
  if (!card) return;
  const section = card.closest<HTMLElement>("[data-device-chain]");
  const tid = section?.dataset.deviceChain;
  const fromIndex = Number(card.dataset.pluginIndex);
  if (!tid || !Number.isInteger(fromIndex)) return;
  dragPluginContext = { trackId: tid, fromIndex };
  card.classList.add("is-dragging");
  try {
    e.dataTransfer?.setData("text/plain", `plugin:${tid}:${fromIndex}`);
    if (e.dataTransfer) e.dataTransfer.effectAllowed = "move";
  } catch {
    // ignore in restricted environments
  }
});

document.addEventListener("dragover", (e) => {
  if (!dragPluginContext) return;
  const card = (e.target as Element | null)?.closest<HTMLElement>(".device-card[data-plugin-index]");
  if (!card) return;
  const section = card.closest<HTMLElement>("[data-device-chain]");
  if (section?.dataset.deviceChain !== dragPluginContext.trackId) return;
  e.preventDefault();
  card.classList.add("is-drop-target");
});

document.addEventListener("dragleave", (e) => {
  const card = (e.target as Element | null)?.closest<HTMLElement>(".device-card[data-plugin-index]");
  if (card) card.classList.remove("is-drop-target");
});

document.addEventListener("drop", (e) => {
  if (!dragPluginContext) return;
  const card = (e.target as Element | null)?.closest<HTMLElement>(".device-card[data-plugin-index]");
  const ctx = dragPluginContext;
  dragPluginContext = null;
  document.querySelectorAll(".device-card.is-dragging, .device-card.is-drop-target").forEach((n) => {
    n.classList.remove("is-dragging", "is-drop-target");
  });
  if (!card) return;
  const section = card.closest<HTMLElement>("[data-device-chain]");
  if (section?.dataset.deviceChain !== ctx.trackId) return;
  const toIndex = Number(card.dataset.pluginIndex);
  if (!Number.isInteger(toIndex) || toIndex === ctx.fromIndex) return;
  e.preventDefault();
  editTrack(ctx.trackId, (t) => { reorderTrackDevices(t, ctx.fromIndex, toIndex); }, "Reordered insert devices");
});

document.addEventListener("dragend", () => {
  dragPluginContext = null;
  document.querySelectorAll(".device-card.is-dragging, .device-card.is-drop-target").forEach((n) => {
    n.classList.remove("is-dragging", "is-drop-target");
  });
});

// Wave 06: Interactive EQ-8 node keyboard & pointer drag handlers
document.addEventListener("keydown", (e) => {
  const target = e.target as Element | null;
  const nodeEl = target?.closest<SVGGElement>("[data-eq8-node]");
  if (!nodeEl) return;
  const key = e.key;
  if (key !== "ArrowLeft" && key !== "ArrowRight" && key !== "ArrowUp" && key !== "ArrowDown") return;
  e.preventDefault();
  const bandNum = Number(nodeEl.dataset.eq8Node);
  const instId = nodeEl.dataset.eq8Instance;
  const tid = nodeEl.dataset.track || trackId;
  if (!bandNum || !instId || !tid) return;
  const cut = ["lowpass", "highpass"].includes(nodeEl.dataset.bandType ?? "");
  if (cut && (key === "ArrowUp" || key === "ArrowDown")) return;
  const fine = e.shiftKey;
  const curFreq = Number(nodeEl.dataset.bandFreq) || 1000;
  const curGain = Number(nodeEl.dataset.bandGain) || 0;
  let nextFreq = curFreq;
  let nextGain = curGain;
  if (key === "ArrowRight") nextFreq = Math.min(20000, Math.round(curFreq * (fine ? 1.02 : 1.08)));
  if (key === "ArrowLeft") nextFreq = Math.max(20, Math.round(curFreq / (fine ? 1.02 : 1.08)));
  if (key === "ArrowUp") nextGain = Math.min(18, Math.round((curGain + (fine ? 0.2 : 1.0)) * 10) / 10);
  if (key === "ArrowDown") nextGain = Math.max(-18, Math.round((curGain - (fine ? 0.2 : 1.0)) * 10) / 10);
  editTrack(tid, (t) => {
    setTrackDeviceParam(t, instId, `b${bandNum}Freq`, nextFreq);
    if (!cut) setTrackDeviceParam(t, instId, `b${bandNum}Gain`, nextGain);
  }, `Adjusted EQ-8 band ${bandNum}`);
  restoreFocusAfterRender(`[data-eq8-node="${bandNum}"][data-eq8-instance="${CSS.escape(instId)}"]`);
});

document.addEventListener("pointerdown", (e) => {
  const target = e.target as Element | null;
  const nodeEl = target?.closest<SVGGElement>("[data-eq8-node]");
  if (!nodeEl) return;
  const svg = nodeEl.closest<SVGSVGElement>("[data-eq8-svg]");
  if (!svg) return;
  const bandNum = Number(nodeEl.dataset.eq8Node);
  const instId = nodeEl.dataset.eq8Instance;
  const tid = nodeEl.dataset.track || trackId;
  if (!bandNum || !instId || !tid) return;
  e.preventDefault();
  const plotW = Number(svg.dataset.plotW) || 504;
  const plotH = Number(svg.dataset.plotH) || 158;
  const padX = Number(svg.dataset.padX) || 28;
  const padY = Number(svg.dataset.padY) || 16;

  if (!e.isPrimary || e.button !== 0) return;
  const before = project;
  const cut = ["lowpass", "highpass"].includes(nodeEl.dataset.bandType ?? "");
  const original = {freq: Number(nodeEl.dataset.bandFreq), gain: Number(nodeEl.dataset.bandGain)};
  let next = original;
  const preview = ({freq, gain}: typeof original) => {
    sink?.setLivePluginParam(tid, instId, `b${bandNum}Freq`, freq);
    if (!cut) sink?.setLivePluginParam(tid, instId, `b${bandNum}Gain`, gain);
  };
  const onMove = (ev: PointerEvent) => {
    if (ev.pointerId !== e.pointerId || project !== before) return;
    const matrix = svg.getScreenCTM();
    if (!matrix) return;
    const point = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(matrix.inverse());
    const x = clamp(point.x, padX, padX + plotW);
    const y = cut ? padY + plotH / 2 : clamp(point.y, padY, padY + plotH);
    next = pointerToEq8FreqGain(x, y, plotW, plotH, padX, padY);
    preview(next);
    const circle = nodeEl.querySelector("circle")!;
    nodeEl.setAttribute("transform", `translate(${x - Number(circle.getAttribute("cx"))} ${y - Number(circle.getAttribute("cy"))})`);
  };
  const finish = (ev: PointerEvent | Event) => {
    if (ev instanceof PointerEvent && ev.pointerId !== e.pointerId) return;
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", finish);
    window.removeEventListener("pointercancel", finish);
    window.removeEventListener("blur", finish);
    nodeEl.removeAttribute("transform");
    if (project !== before) return;
    if (ev.type !== "pointerup" || !nodeEl.isConnected) { preview(original); return; }
    if (next.freq === original.freq && (cut || next.gain === original.gain)) return;
    editTrack(tid, t => {
      setTrackDeviceParam(t, instId, `b${bandNum}Freq`, next.freq);
      if (!cut) setTrackDeviceParam(t, instId, `b${bandNum}Gain`, next.gain);
    }, `Dragged EQ-8 band ${bandNum}`);
  };
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", finish);
  window.addEventListener("pointercancel", finish);
  window.addEventListener("blur", finish);
});

// ─── Wave 07: Expressive Synthesizer Patch Editor Handlers ──────────────────
function ensureTrackSynthPatch(t: Track): SynthPatch {
  delete t.samplerPatch;
  delete t.wamInstrument;
  t.instrument = "synth";
  if (!t.synthPatch) t.synthPatch = getDefaultSynthPatch();
  return t.synthPatch;
}

function setSynthParamByPath(patch: SynthPatch, path: string, rawVal: string | boolean): void {
  const num = typeof rawVal === "string" ? Number(rawVal) : NaN;
  if (path.startsWith("ampEnv.")) {
    const k = path.slice(7) as keyof SynthPatch["ampEnv"];
    if (Number.isFinite(num)) patch.ampEnv[k] = num;
    return;
  }
  if (path.startsWith("filterEnv.")) {
    const k = path.slice(10) as keyof SynthPatch["filterEnv"];
    if (Number.isFinite(num)) patch.filterEnv[k] = num;
    return;
  }
  if (path.startsWith("lfo1.") || path.startsWith("lfo2.")) {
    const lfo = path.startsWith("lfo1.") ? patch.lfo1 : patch.lfo2;
    const k = path.slice(5);
    if (k === "sync") lfo.sync = Boolean(rawVal);
    else if (k === "retrigger") lfo.retrigger = Boolean(rawVal);
    else if (k === "waveform" && typeof rawVal === "string") lfo.waveform = rawVal as SynthPatch["lfo1"]["waveform"];
    else if (k === "syncDiv" && typeof rawVal === "string") lfo.syncDiv = rawVal as SynthPatch["lfo1"]["syncDiv"];
    else if (k === "rateHz" && Number.isFinite(num)) lfo.rateHz = num;
    else if (k === "delaySec" && Number.isFinite(num)) lfo.delaySec = num;
    return;
  }
  const strKeys = new Set(["osc1Wave", "osc2Wave", "wtBank", "fmAlgorithm", "filterType", "voiceMode"]);
  if (strKeys.has(path) && typeof rawVal === "string") {
    (patch as unknown as Record<string, unknown>)[path] = rawVal;
    return;
  }
  if (Number.isFinite(num)) {
    const v = path === "maxPolyphony" || path === "unisonVoices" ? Math.round(num) : num;
    (patch as unknown as Record<string, unknown>)[path] = v;
  }
}

function refreshMacroReadoutsInPlace(editorEl: HTMLElement, patch: SynthPatch): void {
  const explanations = explainSynthMacros(patch);
  for (const exp of explanations) {
    const out = editorEl.querySelector<HTMLOutputElement>(`[data-synth-macro-output="${exp.id}"]`);
    if (out) out.textContent = String(exp.value);
    const card = editorEl.querySelector<HTMLElement>(`[data-synth-macro-card="${exp.id}"]`);
    const fill = card?.querySelector<HTMLElement>(".synth-macro-fill");
    if (fill) {
      const pct = Math.max(0, Math.min(100, exp.value));
      fill.style.left = `${Math.min(50, pct)}%`;
      fill.style.width = `${Math.abs(pct - 50)}%`;
    }
    for (const t of exp.targets) {
      const pill = editorEl.querySelector<HTMLElement>(`[data-synth-macro-delta="${exp.id}:${t.param}"]`);
      if (!pill) continue;
      const valEl = pill.querySelector<HTMLElement>(".synth-macro-pill-val");
      const dEl = pill.querySelector<HTMLElement>(".synth-macro-pill-delta");
      if (valEl) valEl.textContent = t.formattedEffective;
      if (dEl) {
        dEl.textContent = t.formattedDelta;
        dEl.classList.toggle("is-pos", t.delta > 0.0001);
        dEl.classList.toggle("is-neg", t.delta < -0.0001);
      }
    }
  }
}

document.addEventListener("click", (e) => {
  const el = e.target as Element | null;
  const btn = el?.closest<HTMLButtonElement>("[data-act^='synth-']");
  if (!btn) return;
  const act = btn.dataset.act;
  const tid = btn.dataset.track || trackId;

  if (act === "synth-create-track") {
    const newId = makeId();
    const newPatch = getDefaultSynthPatch();
    change((p) => {
      p.tracks.push({
        id: newId,
        name: "Expressive Synth",
        kind: "midi",
        instrument: "synth",
        gainDb: -4,
        pan: 0,
        mute: false,
        solo: false,
        clips: [],
        synthPatch: newPatch,
      });
    }, "Created Synth track");
    trackId = newId;
    fxViewMode = "synth";
    render();
    status("Created new Expressive Synth track.");
    return;
  }

  if (act === "synth-section-tab") {
    const sec = btn.dataset.synthSection as SynthEditorSection | undefined;
    if (sec && sec !== synthEditorSection) {
      synthEditorSection = sec;
      render();
      restoreFocusAfterRender(`[data-synth-tab-btn="${sec}"]`);
    }
    return;
  }

  if (act === "synth-set-mode" && tid) {
    const mode = btn.dataset.synthMode as SynthEngineMode | undefined;
    if (!mode) return;
    editTrack(tid, (t) => {
      const sp = ensureTrackSynthPatch(t);
      sp.mode = mode;
      sp.dirty = true;
    }, `Switched synth engine to ${mode}`);
    restoreFocusAfterRender(`[data-act="synth-set-mode"][data-synth-mode="${mode}"]`);
    return;
  }

  if (act === "synth-macro-reset" && tid) {
    const mid = btn.dataset.synthMacro as SynthMacroId | undefined;
    if (!mid) return;
    editTrack(tid, (t) => {
      const sp = ensureTrackSynthPatch(t);
      sp.macros[mid] = 50;
      sp.dirty = true;
    }, `Reset synth macro ${mid}`);
    return;
  }

  if (act === "synth-macros-reset-all" && tid) {
    editTrack(tid, (t) => {
      const sp = ensureTrackSynthPatch(t);
      sp.macros = createDefaultMacros();
      sp.dirty = true;
    }, "Reset all synth macros");
    return;
  }

  if (act === "synth-harm-preset" && tid) {
    const shape = btn.dataset.harmShape as "saw" | "square" | "odd" | "organ" | "bell" | "reset" | undefined;
    if (!shape) return;
    editTrack(tid, (t) => {
      const sp = ensureTrackSynthPatch(t);
      sp.additivePartials = harmonicShapePartials(shape);
      sp.dirty = true;
    }, `Applied additive shape ${shape}`);
    return;
  }

  if (act === "synth-mod-add" && tid) {
    editTrack(tid, (t) => {
      const sp = ensureTrackSynthPatch(t);
      if (sp.modMatrix.length < MAX_MOD_ROUTES) {
        sp.modMatrix.push({
          id: `mod-${Date.now().toString(36)}-${sp.modMatrix.length}`,
          source: "lfo1",
          dest: "filterCutoff",
          depth: 0.25,
        });
        sp.dirty = true;
      }
    }, "Added synth modulation route");
    return;
  }

  if (act === "synth-mod-reset" && tid) {
    const idx = Number(btn.dataset.modRow);
    if (!Number.isInteger(idx)) return;
    editTrack(tid, (t) => {
      const sp = ensureTrackSynthPatch(t);
      if (sp.modMatrix[idx]) {
        sp.modMatrix[idx] = { id: sp.modMatrix[idx].id, source: "none", dest: "none", depth: 0 };
        sp.dirty = true;
      }
    }, `Reset modulation route ${idx + 1}`);
    return;
  }

  if (act === "synth-mod-reset-all" && tid) {
    editTrack(tid, (t) => {
      const sp = ensureTrackSynthPatch(t);
      sp.modMatrix = [];
      sp.dirty = true;
    }, "Cleared synth modulation matrix");
    return;
  }

  if (act === "synth-save-patch" && tid) {
    const tr = project.tracks.find((x) => x.id === tid);
    if (!tr) return;
    const basePatch = tr.synthPatch ?? getDefaultSynthPatch();
    const suggested = basePatch.name.endsWith(" (Custom)") ? basePatch.name : `${basePatch.name} (Custom)`;
    const entered = typeof window.prompt === "function" ? window.prompt("Save user synth patch as:", suggested) : suggested;
    if (entered === null) return;
    let saved: SynthPatch;
    try {
      saved = saveUserSynthPatch(basePatch, entered);
    } catch {
      status("Could not save this preset. Check available browser storage. Your track is unchanged.");
      return;
    }
    editTrack(tid, (t) => {
      ensureTrackSynthPatch(t);
      t.synthPatch = cloneSynthPatch(saved);
    }, `Saved synth patch "${saved.name}"`);
    status(`Saved user synth patch "${saved.name}".`);
    return;
  }

  if (act === "synth-revert-patch" && tid) {
    const tr = project.tracks.find((x) => x.id === tid);
    const presetId = tr?.synthPatch?.presetId;
    const found = presetId ? findSynthPresetById(presetId) : getDefaultSynthPatch();
    if (!found) {
      status("The original preset is unavailable in this browser. Your track is unchanged.");
      return;
    }
    editTrack(tid, (t) => {
      ensureTrackSynthPatch(t);
      t.synthPatch = cloneSynthPatch(found);
    }, `Reverted synth patch to "${found.name}"`);
    status(`Reverted patch to "${found.name}".`);
    return;
  }

  if (act === "synth-dup-to-track" && tid) {
    const src = project.tracks.find((x) => x.id === tid);
    if (!src) return;
    const newId = makeId();
    const budget = checkPluginBudget(project.tracks, newId, src.plugins?.length ?? 0);
    if (!budget.ok) { status(budget.message); return; }
    change((p) => {
      const copy: Track = structuredClone(src);
      copy.id = newId;
      copy.name = `${src.name.slice(0, 190)} Copy`;
      copy.mute = true;
      copy.solo = false;
      ensureTrackSynthPatch(copy);
      remapTrackPluginIdsForDuplicate(copy);
      copy.clips = copy.clips.map((c) => ({ ...c, id: makeId() }));
      p.tracks.push(copy);
    }, `Duplicated synth track "${src.name}"`);
    setSelection(newId, project.tracks.find(t => t.id === newId)?.clips[0]?.id);
    render();
    status(`Duplicated "${src.name}" with an independent patch. Unmute the copy to hear it in playback.`);
    return;
  }

  if (act === "synth-audition" && tid) {
    const tr = project.tracks.find((x) => x.id === tid);
    const patch = cloneSynthPatch(tr?.synthPatch ?? getDefaultSynthPatch());
    const s = ensureSink();
    for (const h of synthAuditionHandles) { try { s.cancel(h); } catch { /* ignore */ } }
    const handles: unknown[] = [];
    synthAuditionHandles = handles;
    void s.resume().then(() => {
      if (handles !== synthAuditionHandles || !btn.isConnected) return;
      const now = s.ctx.currentTime + 0.02;
      const notes = patch.mode === "subtractive" && patch.osc1Semi <= -12
        ? [36, 43, 48]
        : [60, 64, 67, 72];
      notes.forEach((pitch, idx) => {
        const h = s.schedule(
          {
            kind: "note",
            tick: idx * 240,
            durationTicks: 360,
            pitch,
            velocity: 96,
            trackId: "__synth_preview__",
            instrument: "synth",
            synthPatch: patch,
            bpm: new TempoMap(project.tempoMap).bpmAt(tick()),
            drum: false,
            gainDb: -5,
            pan: 0,
          },
          now + idx * 0.22,
          0.35,
        );
        handles.push(h);
      });
    }).catch(() => status("Audition could not start. Check your audio output."));
    status(`Auditioning synth patch "${patch.name}" (${patch.mode}).`);
    return;
  }
});

document.addEventListener("input", (e) => {
  const target = e.target as HTMLInputElement | null;
  if (!target) return;
  const editorEl = target.closest<HTMLElement>("[data-synth-editor]");
  if (!editorEl) return;
  const tid = target.dataset.track || editorEl.dataset.track || trackId;
  const tr = project.tracks.find((x) => x.id === tid);
  if (!tr) return;

  if (target.dataset.synthMacro) {
    const mid = target.dataset.synthMacro as SynthMacroId;
    const sp = cloneSynthPatch(tr.synthPatch ?? getDefaultSynthPatch());
    sp.macros[mid] = Number(target.value);
    sp.dirty = true;
    refreshMacroReadoutsInPlace(editorEl, sp);
    const dirtyEl = editorEl.querySelector<HTMLElement>("[data-synth-dirty]");
    if (dirtyEl) { dirtyEl.dataset.synthDirty = "true"; dirtyEl.textContent = "Modified"; }
    return;
  }

  if (target.dataset.synthHarmonic) {
    const idx = Number(target.dataset.synthHarmonic) - 1;
    const sp = cloneSynthPatch(tr.synthPatch ?? getDefaultSynthPatch());
    if (idx >= 0 && idx < 16) {
      sp.additivePartials[idx] = Number(target.value);
      sp.dirty = true;
      const svgHost = editorEl.querySelector<SVGSVGElement>("[data-synth-spectrum-svg]");
      if (svgHost) svgHost.outerHTML = renderSynthSpectrumSvg(sp);
    }
    return;
  }

  if (target.dataset.synthModDepth !== undefined) {
    const idx = Number(target.dataset.synthModDepth);
    const sp = cloneSynthPatch(tr.synthPatch ?? getDefaultSynthPatch());
    if (sp.modMatrix[idx]) {
      const pct = Number(target.value);
      sp.modMatrix[idx].depth = pct / 100;
      sp.dirty = true;
      const out = editorEl.querySelector<HTMLOutputElement>(`[data-synth-mod-depth-out="${idx}"]`);
      if (out) out.textContent = `${pct >= 0 ? "+" : ""}${pct}%`;
    }
    return;
  }

  if (target.dataset.synthParam && target.type === "range") {
    const path = target.dataset.synthParam;
    const sp = cloneSynthPatch(tr.synthPatch ?? getDefaultSynthPatch());
    setSynthParamByPath(sp, path, target.value);
    sp.dirty = true;
    const out = editorEl.querySelector<HTMLOutputElement>(`[data-synth-param-out="${CSS.escape(path)}"]`);
    if (out) {
      const n = Number(target.value);
      if (path === "filterCutoff") out.textContent = `${Math.round(n)} Hz`;
      else if (path.endsWith("Semi")) out.textContent = `${Math.round(n)} st`;
      else if (path.endsWith("Cents") || path === "unisonDetune") out.textContent = `${Math.round(n)} ct`;
      else if (path === "glideMs") out.textContent = `${Math.round(n)} ms`;
      else if (path.endsWith("rateHz")) out.textContent = `${n.toFixed(2)} Hz`;
      else if (path.endsWith("attack")) out.textContent = `${n.toFixed(3)} s`;
      else if (path.endsWith("decay") || path.endsWith("release") || path.endsWith("delaySec") || path === "fmModDecay") out.textContent = `${n.toFixed(2)} s`;
      else if (path === "filterQ" || path.startsWith("fmIndex")) out.textContent = n.toFixed(1);
      else if (path.startsWith("fmRatio") || path.startsWith("additive")) out.textContent = n.toFixed(2);
      else if (path === "maxPolyphony" || path === "unisonVoices") out.textContent = String(Math.round(n));
      else out.textContent = `${Math.round(n * 100)}%`;
    }
    const svgHost = editorEl.querySelector<SVGSVGElement>("[data-synth-spectrum-svg]");
    if (svgHost) svgHost.outerHTML = renderSynthSpectrumSvg(sp);
  }
});

document.addEventListener("change", (e) => {
  const target = e.target as HTMLInputElement | HTMLSelectElement | null;
  if (!target) return;
  const editorEl = target.closest<HTMLElement>("[data-synth-editor]");
  if (!editorEl) return;
  const tid = target.dataset.track || editorEl.dataset.track || trackId;
  if (!tid) return;

  if (target.hasAttribute("data-synth-preset-select")) {
    const presetId = (target as HTMLSelectElement).value;
    const loaded = findSynthPresetById(presetId);
    if (!loaded) return;
    editTrack(tid, (t) => {
      ensureTrackSynthPatch(t);
      t.synthPatch = cloneSynthPatch(loaded);
    }, `Loaded synth preset "${loaded.name}"`);
    status(`Loaded synth preset "${loaded.name}".`);
    return;
  }

  const focusAttribute = Array.from(target.attributes).find(attr => attr.name.startsWith("data-synth-"));
  if (focusAttribute) {
    const { name, value } = focusAttribute;
    queueMicrotask(() => restoreFocusAfterRender(`[data-synth-editor] ${target.tagName}[${name}="${CSS.escape(value)}"]`));
  }
  if (target.dataset.synthMacro) {
    const mid = target.dataset.synthMacro as SynthMacroId;
    const val = Number(target.value);
    editTrack(tid, (t) => {
      const sp = ensureTrackSynthPatch(t);
      sp.macros[mid] = val;
      sp.dirty = true;
    }, `Adjusted synth macro ${mid}`);
    return;
  }

  if (target.dataset.synthHarmonic) {
    const idx = Number(target.dataset.synthHarmonic) - 1;
    const val = Number(target.value);
    editTrack(tid, (t) => {
      const sp = ensureTrackSynthPatch(t);
      if (idx >= 0 && idx < 16) {
        sp.additivePartials[idx] = val;
        sp.dirty = true;
      }
    }, `Adjusted additive harmonic ${idx + 1}`);
    return;
  }

  if (target.dataset.synthModSource !== undefined) {
    const idx = Number(target.dataset.synthModSource);
    const val = (target as HTMLSelectElement).value as ModSource;
    editTrack(tid, (t) => {
      const sp = ensureTrackSynthPatch(t);
      if (sp.modMatrix[idx]) { sp.modMatrix[idx].source = val; sp.dirty = true; }
    }, `Updated mod route ${idx + 1} source`);
    return;
  }

  if (target.dataset.synthModDest !== undefined) {
    const idx = Number(target.dataset.synthModDest);
    const val = (target as HTMLSelectElement).value as ModDestination;
    editTrack(tid, (t) => {
      const sp = ensureTrackSynthPatch(t);
      if (sp.modMatrix[idx]) { sp.modMatrix[idx].dest = val; sp.dirty = true; }
    }, `Updated mod route ${idx + 1} destination`);
    return;
  }

  if (target.dataset.synthModDepth !== undefined) {
    const idx = Number(target.dataset.synthModDepth);
    const val = Number(target.value) / 100;
    editTrack(tid, (t) => {
      const sp = ensureTrackSynthPatch(t);
      if (sp.modMatrix[idx]) { sp.modMatrix[idx].depth = val; sp.dirty = true; }
    }, `Updated mod route ${idx + 1} depth`);
    return;
  }

  if (target.dataset.synthParam) {
    const path = target.dataset.synthParam;
    const rawVal = target instanceof HTMLInputElement && target.type === "checkbox" ? target.checked : target.value;
    editTrack(tid, (t) => {
      const sp = ensureTrackSynthPatch(t);
      setSynthParamByPath(sp, path, rawVal);
      sp.dirty = true;
    }, `Updated synth ${path}`);
  }
});


/* ===== Wave 08: Local Sampler & Multisample Library Event Handlers ===== */
import { createSampleBuffer, prepareSamplerAudio } from "./recording.ts";
import { MAX_SAMPLE_BYTES, MAX_SAMPLER_PATCH_BYTES, MAX_SAMPLER_PCM_BYTES, validateSamplerPatch } from "../audio/samplerEngine.ts";
import { editSamplerField, renderSamplerWaveformSvg } from "./samplerUi.ts";


function samplerPeaks(buffer: AudioBuffer) {
  const peaks = computeWaveformPeaks(buffer.getChannelData(0), 2048);
  if (buffer.numberOfChannels < 2) return peaks;
  const right = computeWaveformPeaks(buffer.getChannelData(1), 2048);
  return peaks.map((peak, i) => Math.max(peak, right[i]));
}

async function hydrateSamplerTrackAssets(tr: Track | undefined): Promise<void> {
  if (!tr?.samplerPatch) return;
  const before = project;
  const current = () => before === project;
  try {
    const { missing } = await prepareSamplerAudio(project, db, current);
    if (!current()) return;
    let changed = false;
    for (const z of tr.samplerPatch.zones) {
      if (isDemoSampleAssetId(z.assetId)) continue;
      const buffer = samples.get(z.assetId);
      if (!buffer || missing.has(z.assetId)) {
        if (!samplerMissingAssets.has(z.assetId)) changed = true;
        samplerMissingAssets.add(z.assetId);
        samplerPeaksCache.delete(z.assetId);
      } else {
        if (samplerMissingAssets.delete(z.assetId)) changed = true;
        if (!samplerPeaksCache.has(z.assetId)) {
          samplerPeaksCache.set(z.assetId, samplerPeaks(buffer));
          changed = true;
        }
      }
    }
    if (changed && fxViewMode === "sampler" && tr.id === trackId) render();
  } catch (error) { if (current()) fail(error); }
}

function commitSampler(tid: string, patch: SamplerPatch, message: string) {
  const checked = validateSamplerPatch(patch);
  if (!checked.ok || !checked.value) throw Error(checked.errors[0] || "Invalid sampler patch.");
  const prior = project.tracks.find(t => t.id === tid)?.samplerPatch;
  editTrack(tid, t => {
    delete t.synthPatch;
    delete t.wamInstrument;
    t.samplerPatch = checked.value;
    t.instrument = "piano";
  }, message);
  // Undo retains IDs, not decoded audio. Never discard a shared clip or zone.
  const keep = new Set(project.tracks.flatMap(t => [
    ...(t.samplerPatch?.zones ?? []).map(z => z.assetId),
    ...t.clips.flatMap(c => c.kind === "audio" ? [c.audioId] : []),
  ]));
  for (const z of prior?.zones ?? []) {
    if (keep.has(z.assetId)) continue;
    samples.delete(z.assetId);
    samplerPeaksCache.delete(z.assetId);
    samplerClippedAssets.delete(z.assetId);
    samplerMissingAssets.delete(z.assetId);
  }
}

document.addEventListener("click", (e) => {
  const el = e.target as Element | null;
  if (el?.closest('[data-act="midi-panic"],[data-act="stop"]')) {
    previewRevision++;
    samplerPreview?.sink.cancel(samplerPreview.handle);
    samplerPreview = undefined;
  }
  const fxTab = el?.closest<HTMLButtonElement>("[data-act='fx-view-mode'][data-fx-view='sampler']");
  if (fxTab) {
    void hydrateSamplerTrackAssets(track());
  }
  const btn = el?.closest<HTMLButtonElement>("[data-act^='sampler-']");
  if (!btn) return;
  const act = btn.dataset.act;
  const tid = btn.dataset.track || trackId;

  if (act === "sampler-create-track") {
    const newId = makeId();
    const demo = createDemoMultisamplePatch();
    change((p) => {
      p.tracks.push({
        id: newId,
        name: "Local Sampler",
        kind: "midi",
        instrument: "piano",
        gainDb: -3,
        pan: 0,
        mute: false,
        solo: false,
        clips: [],
        samplerPatch: demo,
      });
    }, "Created Local Sampler track");
    trackId = newId;
    samplerSelectedZoneId = demo.zones[0]?.id ?? null;
    fxViewMode = "sampler";
    render();
    status("Created new Local Sampler track with Studio Felt Keys (Demo).");
    return;
  }

  if (act === "sampler-abort") {
    sampleImport?.abort();
    return;
  }
  if (!tid) return;
  const source = project.tracks.find(t => t.id === tid);
  if (!source) return;
  const bank = cloneSamplerPatch(source.samplerPatch ?? createEmptySamplerPatch());
  const selected = bank.zones.find(z => z.id === samplerSelectedZoneId) ?? bank.zones[0];
  try {
    if (act === "sampler-load-demo" || act === "sampler-new") {
      const next = act === "sampler-load-demo" ? createDemoMultisamplePatch() : createEmptySamplerPatch();
      samplerSelectedZoneId = next.zones[0]?.id ?? null;
      commitSampler(tid, next, `Loaded ${next.name} · ${next.zones.length} zones`);
      return;
    }
    if (act === "sampler-export") {
      download(fileName(bank.name) + ".sampler.json", JSON.stringify(bank));
      status("Saved preset references. Back up .pocket for a copy with the audio.");
      return;
    }
    if (selected && (act === "sampler-copy-zone" || act === "sampler-remove-zone")) {
      const copy = act === "sampler-copy-zone";
      if (copy) {
        const id = makeId();
        bank.zones.push({ ...selected, id, name: ((selected.name || "Zone") + " copy").slice(0, 120) });
        samplerSelectedZoneId = id;
      } else {
        bank.zones = bank.zones.filter(z => z !== selected);
        samplerSelectedZoneId = bank.zones[0]?.id ?? null;
      }
      bank.dirty = true;
      commitSampler(tid, bank, copy ? "Copied zone" : "Removed zone");
      return;
    }
  } catch (err) { fail(err); return; }

  if (act === "sampler-select-zone") {
    const zid = btn.dataset.zoneId ?? null;
    if (zid && samplerSelectedZoneId !== zid) {
      samplerSelectedZoneId = zid;
      render();
    }
    return;
  }

  if (act === "sampler-dup-to-track" && tid) {
    const src = project.tracks.find((x) => x.id === tid);
    if (!src?.samplerPatch) return;
    const newId = makeId();
    const cloned = cloneSamplerPatch(src.samplerPatch);
    change((p) => {
      p.tracks.push({
        id: newId,
        name: `${src.name} Sampler Copy`,
        kind: "midi",
        instrument: src.instrument,
        gainDb: src.gainDb,
        pan: src.pan,
        mute: false,
        solo: false,
        clips: [],
        samplerPatch: cloned,
      });
    }, "Duplicated sampler patch to new track");
    trackId = newId;
    fxViewMode = "sampler";
    render();
    status("Duplicated sampler patch to a new track.");
    return;
  }

  if (act !== "sampler-audition" && act !== "sampler-key-audition") return;
  if (!selected) return status("Load the Demo Bank or import a WAV first.");
  const zoneOnly = act === "sampler-audition";
  const pitch = zoneOnly ? selected.rootKey : Number(btn.dataset.midi);
  const velocity = zoneOnly ? Math.round((selected.velMin + selected.velMax) / 2) : samplerVelocity;
  if (zoneOnly) {
    bank.zones = [{ ...selected, enabled: true, lowKey: 0, highKey: 127 }];
  }
  const eligible = bank.zones.filter(z => z.enabled && z.lowKey <= pitch && pitch <= z.highKey &&
    z.velMin <= velocity && velocity <= z.velMax);
  if (!eligible.length) return status("No zone mapped to this key and velocity.");
  const rev = ++previewRevision;
  const s = ensureSink();
  void s.resume().then(async () => {
    await hydrateSamplerTrackAssets(source);
    if (rev !== previewRevision || track() !== source) return;
    if (eligible.some(z => samplerMissingAssets.has(z.assetId))) return status("Relink the WAV to audition this zone.", true);
    samplerPreview?.sink.cancel(samplerPreview.handle);
    const handle = s.schedule({
      kind: "note", tick: 0, durationTicks: 480, drum: false,
      pitch, velocity, trackId: source.id, instrument: source.instrument,
      gainDb: source.gainDb, pan: source.pan, fx: source.fx, samplerPatch: bank,
    }, s.now() + 0.01, 0.85);
    samplerPreview = { sink: s, handle };
    status(`Auditioning ${midiNoteLabel(pitch)} · velocity ${velocity}.`);
  }).catch(fail);
});

document.addEventListener("input", e => {
  const input = e.target;
  if (!(input instanceof HTMLInputElement)) return;
  if (input.hasAttribute("data-sampler-velocity")) {
    samplerVelocity = input.valueAsNumber;
    if (input.nextElementSibling) input.nextElementSibling.textContent = input.value;
  }
  if (!input.hasAttribute("data-sampler-zoom")) return;
  samplerZoom = input.valueAsNumber;
  const wrap = input.closest("[data-sampler-waveform-wrap]");
  const out = wrap?.querySelector("output");
  if (out) out.textContent = `${samplerZoom}×`;
  const zones = track()?.samplerPatch?.zones ?? [];
  const z = zones.find(z => z.id === samplerSelectedZoneId) ?? zones[0];
  const scroll = wrap?.querySelector(".sampler-wave-scroll");
  if (z && scroll) scroll.innerHTML = renderSamplerWaveformSvg(z, samplerZoom, samplerPeaksCache.get(z.assetId));
});

async function importSamplerFile(file: File, tid: string, zoneId?: string, preset = false) {
  sampleImport?.abort();
  const op = sampleImport = new AbortController();
  const before = project;
  const current = () => !op.signal.aborted && project === before && trackId === tid;
  const check = () => { if (!current()) throw Error("Sample import cancelled."); };
  const button = document.querySelector<HTMLButtonElement>('[data-act="sampler-abort"]');
  if (button) button.style.display = "inline-flex";
  let uncommitted: string | undefined;
  const store = db;
  try {
    const source = project.tracks.find(t => t.id === tid);
    if (!source || source.kind === "audio" || source.kind === "drum") throw Error("Choose a MIDI or chord track.");
    if (preset) {
      if (file.size > MAX_SAMPLER_PATCH_BYTES) throw Error("Preset exceeds 64 KiB.");
      const result = validateSamplerPatch(JSON.parse(await file.text()));
      check();
      if (!result.ok || !result.value) throw Error("Invalid sampler preset.");
      const proposed = structuredClone(project);
      proposed.tracks.find(t => t.id === tid)!.samplerPatch = result.value;
      await prepareSamplerAudio(proposed, store, current);
      check();
      samplerSelectedZoneId = result.value.zones[0]?.id ?? null;
      commitSampler(tid, result.value, "Loaded sampler preset");
      await hydrateSamplerTrackAssets(track());
      return;
    }
    if (!store) throw Error("Browser storage is unavailable. Sample not imported.");
    if (file.size > MAX_SAMPLE_BYTES) throw Error("WAV exceeds 16 MiB.");
    const patch = cloneSamplerPatch(source.samplerPatch ?? createEmptySamplerPatch());
    const link = patch.zones.find(z => z.id === zoneId);
    if (zoneId && !link) throw Error("Choose the zone to relink.");
    const bytes = await file.arrayBuffer();
    check();
    const result = await decodeAndValidateSampleWav(bytes, op.signal);
    check();
    if (!result.ok) throw Error(result.error);
    const wav = result.value;
    const assetId = crypto.randomUUID();
    const name = file.name.replace(/\.wav$/i, "").slice(0, 48) || "Local WAV";
    const ref = { assetId, name, sha256: wav.sha256, clipped: wav.clippedSamples > 0 };
    const id = link?.id ?? makeId();
    if (link) {
      Object.assign(link, ref);
    } else {
      patch.zones.push({
        ...ref, id, enabled: true, pan: 0, lowKey: 36, highKey: 84, rootKey: 60,
        velMin: 1, velMax: 127, rrGroup: 0, chokeGroup: 0, startFrac: 0, endFrac: 1,
        loopEnabled: false, loopStartFrac: 0.15, loopEndFrac: 0.85, loopCrossfadeMs: 12,
        reverse: false, triggerMode: "note", tuneCents: 0, gainDb: 0,
      });
    }
    patch.dirty = true;
    const valid = validateSamplerPatch(patch);
    if (!valid.ok) throw Error(valid.errors[0]);
    const next = structuredClone(project);
    next.tracks.find(t => t.id === tid)!.samplerPatch = patch;
    // Account for shared WAVs only once, including zones on other tracks.
    const used = await prepareSamplerAudio(next, store, current, assetId);
    check();
    if (used.bytes + wav.frameCount * wav.channelCount * 4 > MAX_SAMPLER_PCM_BYTES)
      throw Error("Sampler would exceed 96 MiB of decoded audio. Use a shorter WAV.");
    const buffer = createSampleBuffer(wav);
    const peaks = samplerPeaks(buffer);
    await store.putAudio(assetId, bytes, "audio/wav");
    uncommitted = assetId;
    check();
    samples.set(assetId, buffer);
    samplerPeaksCache.set(assetId, peaks);
    samplerSelectedZoneId = id;
    commitSampler(tid, patch, `${link ? "Relinked" : "Imported"} ${name} · ${wav.sampleRate} Hz · ${wav.durationSec.toFixed(2)} s`);
    uncommitted = undefined;
  } catch (err) {
    if (op === sampleImport && before === project) {
      if (err instanceof DOMException && err.name === "QuotaExceededError") fail("Browser storage full. Free space and try again.");
      else fail(err);
    }
  } finally {
    if (op === sampleImport) {
      sampleImport = undefined;
      if (button) button.style.display = "none";
    }
    if (uncommitted) {
      samples.delete(uncommitted);
      samplerPeaksCache.delete(uncommitted);
      await store?.deleteAudioIfUnreferenced(uncommitted).catch(() => false);
    }
  }
}

document.addEventListener("change", e => {
  const input = e.target;
  if (!(input instanceof HTMLInputElement)) return;
  const editor = input.closest<HTMLElement>("[data-sampler-editor]");
  const tid = editor?.dataset.track;
  if (!tid) return;
  if (input.type === "file") {
    const file = input.files?.[0];
    input.value = "";
    if (file) void importSamplerFile(file, tid, input.dataset.zoneId, input.hasAttribute("data-sampler-preset-input"));
  } else if (input.dataset.samplerZoneParam || input.dataset.samplerPatchParam) {
    try {
      if (!input.checkValidity() || !input.value.trim()) throw Error("Enter a valid sampler setting.");
      const patch = cloneSamplerPatch(track()?.samplerPatch ?? createEmptySamplerPatch());
      editSamplerField(patch, input);
      commitSampler(tid, patch, "Edited sampler");
    } catch (err) { render(); fail(err); }
    if (input.id) document.getElementById(input.id)?.focus({ preventScroll: true });
  }
});

for (const name of ["dragover", "drop"] as const) document.addEventListener(name, e => {
  const editor = (e.target as Element)?.closest<HTMLElement>("[data-sampler-editor]");
  if (!editor?.dataset.track || !e.dataTransfer?.types.includes("Files")) return;
  e.preventDefault();
  if (name !== "drop") return;
  if (e.dataTransfer.files.length !== 1) return status("Drop one WAV at a time.", true);
  void importSamplerFile(e.dataTransfer.files[0], editor.dataset.track);
});

/* ===== Wave 09: Singer-First Vocal Production Suite Event Handlers ===== */
function ensureTrackVocalSuite(tr: Track): VocalSuiteSettings {
  if (!tr.vocalSuite) {
    tr.vocalSuite = createDefaultVocalSuiteSettings();
  }
  return tr.vocalSuite;
}

function collectProjectChordSpans(): HarmonyChordSpan[] {
  const tm = new TempoMap(project.tempoMap);
  const spans: HarmonyChordSpan[] = [];
  for (const t of project.tracks) {
    for (const c of t.clips) {
      if (c.kind !== "chord") continue;
      for (const ch of c.chords) {
        const startTick = c.startTick + ch.tick;
        const endTick = startTick + ch.durationTicks;
        spans.push({
          startSec: tm.tickToSeconds(startTick),
          endSec: tm.tickToSeconds(endTick),
          symbol: ch.symbol,
          key: c.vocalKey?.root ?? project.key,
          mode: c.vocalKey?.mode ?? project.mode,
        });
      }
    }
  }
  return spans;
}

import { computeMatchedLevelBypassGain } from "../audio/vocalEffectsEngine.ts";

function vocalSettings(tr: Track) {
  const vs = structuredClone(tr.vocalSuite ?? createDefaultVocalSuiteSettings());
  for (const target of ["room", "delay"] as const) {
    const level = tr.sends?.find(s => s.target === target)?.level ?? 0;
    vs[target === "room" ? "reverbSendDb" : "delaySendDb"] = level > 0 ? Math.max(-60, 20 * Math.log10(level / 100)) : -60;
  }
  const source = vocalSource(tr, clipId);
  const frames = source?.vocalOverrides?.frames ?? [];
  vs.pitchCorrection.overrides = Object.fromEntries(frames.map(i => [i, true]));
  return vs;
}

function traceKey(tr: Track) {
  const v = vocalSettings(tr);
  return JSON.stringify([project.id, tr.id, vocalSource(tr, clipId), v.targetMode, v.manualScaleRoot,
    v.manualScaleMode, project.tempoMap, project.key, project.mode, collectProjectChordSpans()]);
}

function stopVocalPreview() {
  vocalAnalysisSignal?.abort();
  vocalAnalysisSignal = null;
  vocalPreview?.stop();
  vocalPreview?.disconnect();
  vocalPreview = undefined;
}

function closeVocalInput() {
  const input = vocalInput;
  vocalInput = undefined;
  vocalMonitorActive = false;
  input?.close();
}

function stopVocalSession() {
  stopVocalPreview();
  closeVocalInput();
  vocalOwner = "";
}

async function toggleVocalInput(tr: Track) {
  if (vocalInput) { closeVocalInput(); render(); status("Vocal monitor off."); return; }
  if (vocalConsent !== tr.id || pitchRequest || isAudioRecordingActive() || document.querySelector("#record-dialog[open]")) {
    status("Grant local consent and stop other microphone sessions first.");
    return;
  }
  stopPitchCoach();
  vocalOwner = tr.id;
  vocalMicError = null;
  const current = vocalInput = new LiveInputSession({
    buildFxChain: ctx => buildRigMonitorChain(ctx, {}, track(), new TempoMap(project.tempoMap).bpmAt(tick())),
    onInputEnded: () => {
      if (vocalInput !== current) return;
      closeVocalInput();
      vocalMicError = { code: "input-lost", message: "Input disconnected. Reconnect and enable monitoring again." };
      render();
    },
  });
  status("Waiting for microphone access…");
  try {
    await current.open({ mode: "microphone", gainDb: 0, monitor: "off", monitorGainDb: -18, unprocessed: true });
    if (vocalInput !== current) return;
    current.setMonitor("fx");
    vocalMonitorActive = true;
    status("Headphone monitor on at −18 dB. Only the rack is monitored.");
  } catch (err) {
    if (vocalInput !== current) return;
    closeVocalInput();
    const info = classifyInputError(err);
    vocalMicError = { code: info.code === "denied" ? "denied" : "unavailable", message: info.message };
    status(info.message, true);
  }
  render();
}

async function previewVocal(tr: Track, audio: AudioBuffer, dry: Float32Array | undefined, signal: AbortSignal) {
  const sink = ensureSink();
  const ctx = new OfflineAudioContext(2, audio.length + Math.round(audio.sampleRate * 1.5), audio.sampleRate);
  const rack = new WebAudioSink(ctx);
  let wet: AudioBuffer;
  try {
    const solo: Track = { ...tr, mute: false, solo: false, gainDb: 0, outputBus: "master", pan: 0 };
    const policy = evaluateWamExportPolicy(solo.plugins ?? [], solo.wamInstrument);
    if (!policy.allowed) throw Error(policy.blockedDevices[0].reason);
    rack.syncProject({ ...project, tracks: [solo], mixer: defaultProjectMixer() }, new TempoMap(project.tempoMap).bpmAt(vocalSource(tr, clipId)?.startTick ?? 0));
    await rack.preparePlugins(signal);
    await rack.flushPluginEvents(signal);
    signal.throwIfAborted();
    const src = ctx.createBufferSource();
    src.buffer = audio;
    src.connect(rack.graph.ensureTrackChannel(tr.id).input);
    src.start();
    wet = await ctx.startRendering();
  } finally { rack.dispose(); }
  signal.throwIfAborted();
  const source = vocalPreview = sink.ctx.createBufferSource();
  const gain = sink.ctx.createGain();
  gain.gain.value = 0.7;
  if (dry) {
    const buf = sink.ctx.createBuffer(1, dry.length, audio.sampleRate);
    buf.getChannelData(0).set(dry);
    if (vocalSettings(tr).matchedLevelBypass) {
      gain.gain.value *= computeMatchedLevelBypassGain(dry, wet.getChannelData(0), wet.getChannelData(1));
    }
    source.buffer = buf;
  } else source.buffer = wet;
  source.connect(gain).connect(sink.ctx.destination);
  source.onended = () => {
    source.disconnect();
    gain.disconnect();
    if (vocalPreview === source) vocalPreview = undefined;
  };
  source.start();
}

async function runVocalAction(tr: Track, action: string) {
  const clip = vocalSource(tr, clipId);
  if (!clip) throw Error("Record or import a vocal and select its audio track first.");
  const vs = vocalSettings(tr);
  const harmony = action.includes("harmony");
  const print = action.startsWith("vocal-render");
  const dry = action === "vocal-audition-dry";
  const analyze = action === "vocal-analyze";
  if (harmony && (!vs.harmony.enabled || vs.harmony.muted)) throw Error("Enable and unmute harmony first.");
  if (print && !db) throw Error("Local storage is unavailable. No take was created.");
  stopAudition();
  if (!analyze && !print && transport?.state === "playing") transport.pause();
  const job = vocalAnalysisSignal = new AbortController();
  const { signal } = job;
  const snapshot = project;
  const key = traceKey(tr);
  vocalOwner = tr.id;
  const check = () => {
    signal.throwIfAborted();
    if (snapshot !== project || trackId !== tr.id || traceKey(tr) !== key) throw Error("Selection changed. Try the current clip again.");
  };
  status(analyze ? "Analyzing this clip… Stop cancels." : "Preparing vocal audio… Stop cancels.");
  if (!print && !analyze) await ensureSink().resume();
  if (!samples.has(clip.audioId)) await prepareAudio({ ...project, tracks: [tr] }, db, true);
  check();
  const raw = samples.get(clip.audioId);
  if (!raw) throw Error("The selected take is missing. Restore its audio from a backup.");
  const mono = cropVocal(clip, raw, new TempoMap(project.tempoMap));
  const reference = dry ? mono.slice() : undefined;
  const { tempoMap, key: root, mode } = project;
  const result = await runVocalJob({
    action: analyze ? "analyze" : harmony ? "harmony" : "lead", mono, sampleRate: raw.sampleRate,
    song: { tempoMap, key: root, mode }, settings: vs, startTick: clip.startTick,
    chords: project.tracks.flatMap(t => t.clips.filter(c => c.kind === "chord")), spans: collectProjectChordSpans(),
  }, signal);
  check();
  if (vocalTraceKey !== key) vocalSelectedFrame = null;
  vocalTraceKey = key;
  vocalTraceByTrack.clear();
  vocalTraceByTrack.set(tr.id, result.trace);
  if (!result.channels) {
    render();
    status(`Analyzed ${result.trace.frames.length} pitch frames from the selected take.`);
    return;
  }
  const channels = result.channels;
  const buffer = new AudioBuffer({ length: channels[0].length, sampleRate: raw.sampleRate, numberOfChannels: channels.length });
  channels.forEach((channel, index) => buffer.getChannelData(index).set(channel));
  if (!print) {
    await previewVocal(tr, buffer, reference, signal);
    check();
    render();
    status(dry ? "Playing dry vocal." : "Playing edited vocal · " + result.summary);
    return;
  }
  const newAudioId = makeId();
  const newTrackId = makeId();
  const label = tr.name.slice(0, 165) + (harmony ? " · Harmony " + vs.harmony.interval : " · Lead take");
  const take: Track = {
    id: newTrackId, name: label, kind: "audio", instrument: "vocal",
    mute: !harmony, solo: false, gainDb: tr.gainDb, pan: tr.pan,
    plugins: structuredClone(tr.plugins), fx: structuredClone(tr.fx), fxBypass: tr.fxBypass,
    sends: structuredClone(tr.sends), inputTrimDb: tr.inputTrimDb,
    clips: [{
      kind: "audio", id: makeId(), audioId: newAudioId, startTick: clip.startTick, lengthTicks: clip.lengthTicks,
      offsetSeconds: 0, sourceDurationSeconds: buffer.duration, takeId: makeId(), parentTrackId: tr.id,
      fadeInMs: clip.fadeInMs, fadeOutMs: clip.fadeOutMs, fadeCurve: clip.fadeCurve,
    }],
  };
  remapTrackPluginIdsForDuplicate(take);
  const budget = checkPluginBudget(project.tracks, newTrackId, take.plugins?.length ?? 0);
  if (!budget.ok) throw Error(budget.message);
  const next = parseProject({ ...project, tracks: [...project.tracks, take] });
  await db!.putAudio(newAudioId, encodeWav(channels, raw.sampleRate), "audio/wav");
  try {
    check();
    samples.set(newAudioId, buffer);
    replace(next, "Rendered " + label);
  } catch (err) {
    samples.delete(newAudioId);
    await db!.deleteAudioIfUnreferenced(newAudioId);
    throw err;
  }
  const text = result.summary + (harmony ? " · Separate harmony track" : " · Lead track starts muted for comparison");
  vocalLastRenderByTrack.set(tr.id, text);
  render();
  status(text);
}

function vocalFailure(error: unknown) {
  if (!(error instanceof DOMException && error.name === "AbortError")) fail(error);
}

document.addEventListener("click", (e) => {
  const btn = (e.target as Element | null)?.closest<HTMLButtonElement>("[data-act^='vocal-']");
  const act = btn?.dataset.act;
  const tr = track();
  if (!btn || !act || !tr) return;
  try {
    if (act === "vocal-stop") {
      stopVocalSession();
      vocalConsent = "";
      render();
      status("Vocal monitoring, preview and processing stopped.");
    } else if (act === "vocal-monitor-toggle" || act === "vocal-mic-retry") {
      void toggleVocalInput(tr).catch(vocalFailure);
    } else if (act === "vocal-mark-intentional") {
      const idx = Number(btn.dataset.frameIndex);
      const source = vocalSource(tr, clipId);
      if (!source || !Number.isInteger(idx) || !vocalTraceByTrack.get(tr.id)?.frames[idx]) return;
      editTrack(tr.id, t => {
        const c = vocalSource(t, source.id)!;
        const frames = new Set(c.vocalOverrides?.frames);
        if (frames.has(idx)) frames.delete(idx); else frames.add(idx);
        c.vocalOverrides = { offset: c.offsetSeconds, frames: [...frames] };
      }, "Updated intentional pitch");
      vocalTraceKey = traceKey(track()!);
      vocalSelectedFrame = idx;
      render();
    } else if (act === "vocal-chain-preset") {
      const id = btn.dataset.vocalPreset as VocalChainPresetId;
      const preset = VOCAL_CHAIN_PRESETS[id];
      if (!preset) return;
      const slots = instantiateVocalChainPlugins(id, makeId());
      const budget = checkPluginBudget(project.tracks, tr.id, slots.length - (tr.plugins?.length ?? 0));
      if (!budget.ok) throw Error(budget.message);
      if ((tr.plugins?.some(d => !insertDefinition(d)) || tr.automation?.some(l => l.param.startsWith("plugin:"))) &&
          !confirm("Replace existing inserts and their automation with this vocal chain? You can undo this change.")) return;
      stopVocalSession();
      editTrack(tr.id, t => {
        const settings = ensureTrackVocalSuite(t);
        settings.chainPreset = id;
        settings.breathAttenuationDb = preset.breathAttenuationDb;
        settings.delaySendDb = preset.delaySendDb;
        settings.reverbSendDb = preset.reverbSendDb;
        t.sends = vocalSends(settings);
        t.plugins = slots;
        t.fxBypass = false;
        if (t.automation) t.automation = t.automation.filter(l => !l.param.startsWith("plugin:"));
      }, "Loaded " + preset.label + " inserts and sends");
    } else if (["vocal-analyze", "vocal-render-corrected", "vocal-render-harmony", "vocal-harmony-audition", "vocal-audition-dry", "vocal-audition-processed"].includes(act)) {
      void runVocalAction(tr, act).catch(vocalFailure);
    }
  } catch (err) { vocalFailure(err); }
});

document.addEventListener("input", e => {
  const el = e.target as HTMLInputElement;
  const suite = el.closest("[data-vocal-suite]");
  if (!suite || el.type !== "range") return;
  const attr = ["corr", "chain", "doubler", "harmony"].find(k => el.hasAttribute("data-vocal-" + k));
  if (!attr) return;
  const key = el.getAttribute("data-vocal-" + attr);
  const out = suite.querySelector("output[data-vocal-" + attr + "-out='" + key + "']");
  if (!out || !key) return;
  const v = el.valueAsNumber;
  out.textContent = key === "amount" ? v + "%" : ["mix", "stereoSpread"].includes(key) ? Math.round(v * 100) + "%"
    : key.endsWith("Ms") ? v + " ms" : key.endsWith("Cents") ? v + " ct" : key.endsWith("Db") ? v + " dB" : v + " st";
});

document.addEventListener("change", e => {
  const el = e.target as HTMLInputElement;
  const tr = track();
  if (!el.closest("[data-vocal-suite]") || !tr) return;
  const d = el.dataset;
  const value = el.value;
  const n = Number(value);
  const flag = el.checked;
  if ("vocalMicConsent" in d) {
    if (!flag) closeVocalInput();
    vocalConsent = flag ? tr.id : "";
    vocalMicError = null;
    render();
    return;
  }
  if ("vocalClip" in d) {
    stopVocalPreview();
    vocalSelectedFrame = null;
    vocalLastRenderByTrack.delete(tr.id);
    setSelection(tr.id, value);
    render();
    return;
  }
  if ("vocalFrame" in d) {
    vocalSelectedFrame = n;
    render();
    restoreFocusAfterRender("[data-vocal-frame]");
    return;
  }
  if (d.vocalRegion) {
    stopVocalPreview();
    change(p => {
      const chord = p.tracks.flatMap(t => t.clips).find(c => c.id === d.vocalRegion);
      if (chord?.kind !== "chord") return;
      const [root, mode] = value.split(" ");
      if (!root) delete chord.vocalKey;
      else chord.vocalKey = { root, mode: mode === "minor" ? "minor" : "major" };
    }, "Changed vocal key for chord clip");
    const details = document.querySelector<HTMLDetailsElement>(".vocal-regions");
    if (details) details.open = true;
    restoreFocusAfterRender(`[data-vocal-region="${CSS.escape(d.vocalRegion)}"]`);
    return;
  }
  const attr = Array.from(el.attributes).find(a => a.name.startsWith("data-vocal-"));
  if (!attr) return;
  stopVocalPreview();
  try {
    editTrack(tr.id, t => {
      const vs = ensureTrackVocalSuite(t);
      if ("vocalTargetMode" in d) vs.targetMode = value as VocalPitchTargetMode;
      if ("vocalScaleRoot" in d) vs.manualScaleRoot = value;
      if ("vocalScaleMode" in d) vs.manualScaleMode = value === "minor" ? "minor" : "major";
      if ("vocalMatchedBypass" in d) vs.matchedLevelBypass = flag;
      const corr = d.vocalCorr, dbl = d.vocalDoubler, hrm = d.vocalHarmony, chain = d.vocalChain;
      if (corr === "enabled" || corr === "bypass" || corr === "preserveExpression") vs.pitchCorrection[corr] = flag;
      if (corr === "amount" || corr === "timeResponseMs" || corr === "toleranceCents" || corr === "maxShiftSemitones") vs.pitchCorrection[corr] = n;
      if (dbl === "enabled" || dbl === "bypass") vs.doubler[dbl] = flag;
      if (dbl === "mix" || dbl === "stereoSpread" || dbl === "delayMs" || dbl === "pitchVariationCents") vs.doubler[dbl] = n;
      if (hrm === "enabled" || hrm === "muted" || hrm === "respectSlashChords" || hrm === "respectPhraseBoundaries") vs.harmony[hrm] = flag;
      if (hrm === "interval") vs.harmony.interval = value as VocalHarmonyInterval;
      if (hrm === "levelDb") vs.harmony.levelDb = n;
      if (chain === "breathAttenuationDb" || chain === "listenBackGoalCents") vs[chain] = n;
      if (chain === "delaySendDb" || chain === "reverbSendDb") {
        vs[chain] = n;
        const send = vocalSends(vs)!.find(x => x.target === (chain === "delaySendDb" ? "delay" : "room"))!;
        const old = t.sends?.find(x => x.target === send.target);
        if (old) old.level = send.level;
        else (t.sends ??= []).push(send);
      }
    }, "Edited vocal settings");
    restoreFocusAfterRender(`[${attr.name}="${CSS.escape(attr.value)}"]`);
  } catch (err) { fail(err); }
});

// The graph owns processors. An editor follows one processor, even when an undo
// or a chain rebuild reuses its saved instance ID.
function currentWamProcessor(editor: WamEditor) {
  return editor.instrument ? sink?.getWamInstrumentProcessor(editor.trackId)
    : sink?.getWamEffectProcessor(editor.trackId, editor.processor.instanceId);
}

function queueWamRender() {
  if (wamRenderQueued) return;
  wamRenderQueued = true;
  queueMicrotask(() => {
    wamRenderQueued = false;
    if (view === "studio" && dock === "FX Rack" && fxViewMode === "wam") render();
  });
}

function closeWamEditor(restore = false) {
  const editor = wamEditor;
  if (!editor) return;
  wamEditor = undefined;
  editor.events.abort();
  const id = editor.processor.instanceId;
  wamGuiController.closeGui(id);
  if (restore) {
    render();
    document.querySelector<HTMLElement>(`[data-wam-action="open-gui"][data-wam-instance="${CSS.escape(id)}"]`)?.focus();
  }
}

function updateWamControl(input: HTMLInputElement | HTMLSelectElement, commit: boolean) {
  const { wamParam: id, wamInstance: instance, wamScope, trackId: tid } = input.dataset;
  if (!id || !instance || !tid || tid !== trackId || input.disabled) return;
  const instrument = wamScope === "instrument";
  const proc = instrument ? sink?.getWamInstrumentProcessor(tid) : sink?.getWamEffectProcessor(tid, instance);
  if (!proc || proc.instanceId !== instance) return;
  const descriptor = proc.getStatus().parameters.find(p => p.id === id);
  if (!descriptor) return;
  const value = input instanceof HTMLInputElement && input.type === "checkbox" ? input.checked : Number(input.value);
  if (!Number.isFinite(Number(value))) return;
  const readout = input.parentElement?.querySelector("[data-wam-readout]");
  if (readout) readout.textContent = typeof value === "boolean" ? (value ? "On" : "Off")
    : descriptor.choices?.[value] ?? [value, descriptor.units].filter(x => x !== undefined).join(" ").trim();
  if (wamEditor?.processor === proc) {
    const control = document.querySelector("[data-wam-gui-host]")?.firstElementChild?.shadowRoot?.getElementById(id + "-control");
    if (control instanceof HTMLInputElement) {
      if (typeof value === "boolean") control.checked = value;
      else {
        control.value = String(value);
        const display = control.parentElement?.querySelector("output");
        if (display) display.value = value.toFixed(2);
      }
    }
  }
  // Preview during a pointer drag. A single change commits the undo frame.
  if (!commit) {
    proc.updateParam(id, value);
    return;
  }
  const slot = instrument ? track()?.wamInstrument : track()?.plugins?.find(p => p.instanceId === instance);
  if (!slot || slot.instanceId !== instance || slot.params[id] === value) return;
  editTrack(tid, t => {
    const target = instrument ? t.wamInstrument : t.plugins?.find(p => p.instanceId === instance);
    if (target) target.params[id] = value;
  }, `Updated WAM ${descriptor.label}`);
}

async function openWamEditor(processor: WamProcessor, instrument: boolean) {
  closeWamEditor();
  const editor: WamEditor = { processor, instrument, trackId, events: new AbortController() };
  wamEditor = editor;
  render();
  const host = document.querySelector<HTMLElement>("[data-wam-gui-host]");
  if (!host || wamEditor !== editor) return;
  host.focus();
  const id = processor.instanceId;
  const result = await wamGuiController.openGui(id, host, processor, null, () => {
    if (wamEditor === editor) closeWamEditor(true);
  });
  if (wamEditor !== editor) return;
  if (!result.ok) {
    editor.error = result.error ?? "Native GUI unavailable.";
    render();
    document.querySelector<HTMLElement>("[data-wam-gui-shell] button")?.focus();
    return;
  }
  // The pinned Example Template exposes these controls in its open shadow root.
  // Mirror actual user gestures only. Automation must never write to the song.
  if (processor.typeId !== "wam.webaudiomodules.example-template") return;
  const root = document.querySelector("[data-wam-gui-host]")?.firstElementChild?.shadowRoot;
  for (const param of ["gain", "bypass"]) {
    const native = root?.querySelector<HTMLInputElement>(`#${param}-control`);
    if (!native) continue;
    const mirror = (event: Event) => {
      if (wamEditor !== editor || currentWamProcessor(editor) !== processor) return;
      if (!instrument && param === "bypass") {
        const slot = track()?.plugins?.find(p => p.instanceId === id);
        if (slot && slot.bypass !== native.checked) {
          editTrack(trackId, t => { toggleTrackDeviceBypass(t, id); }, "Toggled WAM bypass");
        }
        return;
      }
      const input = document.querySelector<HTMLInputElement>(`[data-wam-instance="${CSS.escape(id)}"][data-wam-param="${param}"][data-wam-scope="${instrument ? "instrument" : "effect"}"]`);
      if (!input) return;
      if (param === "gain") input.value = native.value;
      else input.checked = native.checked;
      updateWamControl(input, event.type === "change");
    };
    if (param === "gain") native.addEventListener("input", mirror, { signal: editor.events.signal });
    native.addEventListener("change", mirror, { signal: editor.events.signal });
  }
}

document.addEventListener("click", (ev) => {
  const btn = (ev.target as HTMLElement | null)?.closest<HTMLButtonElement>("[data-wam-action]");
  if (!btn || btn.disabled) return;
  const { wamAction: action, trackId: tid, wamTypeId: typeId, wamInstance: id } = btn.dataset;
  if (!tid || tid !== trackId) return;
  try {
    if (action === "add-effect" || action === "use-instrument") {
      const entry = resolveAllowlistedWam(typeId ?? "");
      const instrument = action === "use-instrument";
      if (!entry || (instrument ? !entry.supportsInstrument || track()?.kind === "audio" : !entry.supportsEffect)) return;
      if (!instrument) {
        const budget = checkPluginBudget(project.tracks, tid, 1);
        if (!budget.ok) return status(budget.message);
      }
      const s = ensureSink();
      void s.resume().catch(fail);
      const slot = {
        instanceId: `wam-${instrument ? "inst" : "fx"}-${crypto.randomUUID()}`,
        typeId: entry.typeId,
        stateVersion: WAM_STATE_VERSION,
        params: { ...entry.defaultParams },
      };
      editTrack(tid, t => {
        if (instrument) t.wamInstrument = { ...slot, enabled: true, label: entry.name };
        else t.plugins = [...(t.plugins ?? []), { ...slot, bypass: false }];
      }, `Added WAM ${entry.name}`);
      return;
    }
    if (!id) return;
    if (action === "detach-instrument") {
      if (track()?.wamInstrument?.instanceId === id) editTrack(tid, t => { delete t.wamInstrument; }, "Detached WAM instrument");
    } else if (action === "toggle-bypass") {
      editTrack(tid, t => { toggleTrackDeviceBypass(t, id); }, "Toggled WAM bypass");
    } else if (action === "remove-effect") {
      editTrack(tid, t => { removeTrackDevice(t, id); }, "Removed WAM effect");
    } else if (action === "close-gui") {
      closeWamEditor(true);
    } else {
      const instrument = action === "retry-instrument" || btn.dataset.wamScope === "instrument";
      const proc = instrument ? sink?.getWamInstrumentProcessor(tid) : sink?.getWamEffectProcessor(tid, id);
      if (!proc || proc.instanceId !== id) return;
      if (action === "open-gui") void openWamEditor(proc, instrument).catch(fail);
      else if (action === "retry-effect" || action === "retry-instrument") void proc.retry().catch(fail);
    }
  } catch (error) { fail(error); }
});

for (const event of ["input", "change"]) document.addEventListener(event, ev => {
  const input = ev.target;
  if (!(input instanceof HTMLInputElement || input instanceof HTMLSelectElement) || !input.dataset.wamParam) return;
  try { updateWamControl(input, event === "change"); } catch (error) { fail(error); }
});
