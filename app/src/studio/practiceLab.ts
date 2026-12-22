// Step 09 Practice Lab: Focused lesson navigation, 4-state progress tracking,
// reusable exercise contract with 6 deep path-specific interactive exercises,
// isolated project import preview, and durable lesson <-> project links.

import { icon } from "./icons.ts";
import { lessons } from "./lessons.ts";
import { WORKBOOK_META } from "./curriculum/meta/index.ts";
import { loadQuizProgress } from "./curriculum/quizzes/quizUi.ts";
import type { PlaybackEvent } from "./earTrainer.ts";
import type { Project } from "../storage/project.ts";

export type Lesson = (typeof lessons)[number];
export type PathName =
  | "Melody"
  | "Harmony"
  | "Guitar"
  | "Voice & ear"
  | "Lyrics"
  | "Production";

export interface PathProfile {
  readonly name: PathName;
  readonly summary: string;
  readonly skills: readonly string[];
  readonly typicalMinutes: number;
  readonly primaryInstrument: "Guitar" | "Voice" | "Keys / MIDI" | "No instrument";
}

export const PATH_PROFILES: Readonly<Record<PathName, PathProfile>> = {
  Melody: {
    name: "Melody",
    summary: "Shape singable motifs, phrase endings, contour, and rhythmic hooks by ear.",
    skills: ["Motif variation", "Contour & breath", "Rhythmic hooks", "Chorus lift"],
    typicalMinutes: 25,
    primaryInstrument: "Voice",
  },
  Harmony: {
    name: "Harmony",
    summary: "Hear how bass movement, chord color, and tension change the meaning of a melody.",
    skills: ["Reharmonization", "Bass voice-leading", "Cadences", "Modal color"],
    typicalMinutes: 25,
    primaryInstrument: "Guitar",
  },
  Guitar: {
    name: "Guitar",
    summary: "Connect fretboard shapes, economy of motion, picking texture, and capo choices to your songs.",
    skills: ["Voicing economy", "Slash bass lines", "Picking patterns", "Fretboard geography"],
    typicalMinutes: 25,
    primaryInstrument: "Guitar",
  },
  "Voice & ear": {
    name: "Voice & ear",
    summary: "Lock in comfortable pitch, hear chord tones from the outside in, and sing ideas back reliably.",
    skills: ["Chord-tone hearing", "Comfortable range", "Sing-back pitch", "Phrasing dynamics"],
    typicalMinutes: 20,
    primaryInstrument: "Voice",
  },
  Lyrics: {
    name: "Lyrics",
    summary: "Align natural spoken stress with musical beats and write concrete scenes instead of clichés.",
    skills: ["Prosody & stress", "Concrete imagery", "Chorus titles", "Story progression"],
    typicalMinutes: 20,
    primaryInstrument: "No instrument",
  },
  Production: {
    name: "Production",
    summary: "Build grooves, section contrast, and level-matched static balances that support the song.",
    skills: ["Pocket & groove", "Arrangement contrast", "Level-matched A/B", "Finishing demos"],
    typicalMinutes: 30,
    primaryInstrument: "Keys / MIDI",
  },
};

export interface LessonFilterState {
  query: string;
  category: string;
  time: "All" | "20" | "25" | "30";
  difficulty: "All" | "Foundation" | "Intermediate" | "Advanced";
  instrument: "All" | "Guitar" | "Voice" | "Keys / MIDI" | "No instrument";
  goal: "All" | "Writing" | "Ear & singing" | "Arranging & mix" | "Unfinished";
}

export const DEFAULT_LESSON_FILTER: LessonFilterState = {
  query: "",
  category: "All",
  time: "All",
  difficulty: "All",
  instrument: "All",
  goal: "All",
};

export interface LessonCompletionStates {
  reading: boolean;
  practice: boolean;
  assignment: boolean;
  quiz: boolean;
}

export interface SavedProjectLink {
  id: string;
  lessonId: string;
  lessonTitle: string;
  projectId: string;
  projectName: string;
  sectionLabel: string;
  clipId?: string;
  takeId?: string;
  lyricExcerpt: string;
  reflection: string;
  savedAt: string;
}

export interface PracticeResumePoint {
  lessonId: string;
  exerciseId: string;
  updatedAt: number;
}

export interface PracticeLabStore {
  version: 1;
  states: Record<string, LessonCompletionStates>;
  resume?: PracticeResumePoint;
  jumpReturnLessonId?: string;
  links: SavedProjectLink[];
}

export interface PracticeStorageStatus {
  available: boolean;
  warning?: string;
}

const PRACTICE_LAB_KEY = "pr-practice-lab-v1";

function emptyStore(): PracticeLabStore {
  return { version: 1, states: {}, links: [] };
}

let memoryFallbackStore: PracticeLabStore | null = null;
let lastStorageStatus: PracticeStorageStatus = { available: true };

export function getPracticeStorageStatus(): PracticeStorageStatus {
  return { ...lastStorageStatus };
}

export function loadPracticeLabStore(): PracticeLabStore {
  // Reads can still succeed after a quota error and return stale progress.
  // Keep the newer session copy until the next successful write.
  if (!lastStorageStatus.available && memoryFallbackStore) return structuredClone(memoryFallbackStore);
  try {
    if (typeof localStorage === "undefined") {
      lastStorageStatus = {
        available: false,
        warning: "Browser storage is unavailable. Practice progress stays active for this session only.",
      };
      return memoryFallbackStore ? structuredClone(memoryFallbackStore) : emptyStore();
    }
    const raw = localStorage.getItem(PRACTICE_LAB_KEY);
    lastStorageStatus = { available: true };
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw) as Partial<PracticeLabStore>;
    return {
      version: 1,
      states: parsed.states && typeof parsed.states === "object" ? parsed.states : {},
      resume: parsed.resume,
      jumpReturnLessonId: typeof parsed.jumpReturnLessonId === "string" ? parsed.jumpReturnLessonId : undefined,
      links: Array.isArray(parsed.links) ? parsed.links : [],
    };
  } catch {
    lastStorageStatus = {
      available: false,
      warning: "Browser storage could not be read. Your practice progress is kept in memory for this session.",
    };
    return memoryFallbackStore ? structuredClone(memoryFallbackStore) : emptyStore();
  }
}

export function savePracticeLabStore(store: PracticeLabStore): PracticeStorageStatus {
  memoryFallbackStore = structuredClone(store);
  try {
    if (typeof localStorage === "undefined") {
      lastStorageStatus = {
        available: false,
        warning: "Browser storage is unavailable. Practice progress stays active for this session only.",
      };
      return getPracticeStorageStatus();
    }
    localStorage.setItem(PRACTICE_LAB_KEY, JSON.stringify(store));
    lastStorageStatus = { available: true };
  } catch {
    lastStorageStatus = {
      available: false,
      warning: "Browser storage is full or blocked. Practice progress is kept in memory until you free storage.",
    };
  }
  return getPracticeStorageStatus();
}

export function resetMemoryPracticeLabForTests(): void {
  memoryFallbackStore = null;
  lastStorageStatus = { available: true };
}

export function getLessonStates(
  store: PracticeLabStore,
  lessonId: string,
): LessonCompletionStates {
  const saved = store.states[lessonId];
  let quizPassed = saved?.quiz ?? false;
  if (!quizPassed) {
    try {
      const q = loadQuizProgress(lessonId);
      if (q && q.total > 0 && q.attempts > 0) quizPassed = true;
    } catch {
      // ignore storage errors
    }
  }
  return {
    reading: Boolean(saved?.reading),
    practice: Boolean(saved?.practice),
    assignment: Boolean(saved?.assignment),
    quiz: quizPassed,
  };
}

export function updateLessonState(
  store: PracticeLabStore,
  lessonId: string,
  patch: Partial<LessonCompletionStates>,
): PracticeLabStore {
  const prev = getLessonStates(store, lessonId);
  const next: PracticeLabStore = {
    ...store,
    states: {
      ...store.states,
      [lessonId]: {
        reading: patch.reading ?? prev.reading,
        practice: patch.practice ?? prev.practice,
        assignment: patch.assignment ?? prev.assignment,
        quiz: patch.quiz ?? prev.quiz,
      },
    },
  };
  savePracticeLabStore(next);
  return next;
}

export function setResumePoint(
  store: PracticeLabStore,
  lessonId: string,
  exerciseId: string,
): PracticeLabStore {
  const next: PracticeLabStore = {
    ...store,
    resume: { lessonId, exerciseId, updatedAt: Date.now() },
  };
  savePracticeLabStore(next);
  return next;
}

export function setJumpReturnLesson(
  store: PracticeLabStore,
  lessonId: string | undefined,
): PracticeLabStore {
  const next: PracticeLabStore = {
    ...store,
    jumpReturnLessonId: lessonId,
  };
  savePracticeLabStore(next);
  return next;
}

export function estimateLessonMinutes(lesson: Lesson): number {
  const total = lesson.steps.reduce((sum, s) => sum + (s.minutes || 5), 0);
  if (total <= 20) return 20;
  if (total >= 28) return 30;
  return 25;
}

export function getLessonInstrumentTag(
  lesson: Lesson,
): "Guitar" | "Voice" | "Keys / MIDI" | "No instrument" {
  const profile = PATH_PROFILES[lesson.category as PathName];
  if (lesson.category === "Guitar") return "Guitar";
  if (lesson.category === "Voice & ear") return "Voice";
  if (lesson.category === "Lyrics") return "No instrument";
  if (lesson.category === "Production") return "Keys / MIDI";
  if (lesson.progression && /guitar|fret|capo|strum|voic/i.test(lesson.explanation + lesson.title)) {
    return "Guitar";
  }
  return profile?.primaryInstrument ?? "Guitar";
}

export function getLessonGoalTag(
  lesson: Lesson,
): "Writing" | "Ear & singing" | "Arranging & mix" {
  if (lesson.category === "Voice & ear") return "Ear & singing";
  if (lesson.category === "Production") return "Arranging & mix";
  return "Writing";
}

export function getLessonPrerequisite(lessonId: string): string {
  return WORKBOOK_META[lessonId]?.prerequisite ?? "No prior lesson required — start directly with your instrument.";
}

export function getLessonFollowUp(lessonId: string): { id: string; title: string; why: string } | undefined {
  const fu = WORKBOOK_META[lessonId]?.followUp;
  if (!fu) return undefined;
  const target = lessons.find((l) => l.id === fu.id);
  if (!target) return undefined;
  return { id: target.id, title: target.title, why: fu.why };
}

export function filterLessons(
  allLessons: readonly Lesson[],
  filter: LessonFilterState,
  store: PracticeLabStore,
): Lesson[] {
  const q = filter.query.trim().toLowerCase();
  return allLessons.filter((l) => {
    if (filter.category !== "All" && l.category !== filter.category) return false;
    if (filter.difficulty !== "All" && l.level !== filter.difficulty) return false;
    if (filter.time !== "All") {
      const mins = estimateLessonMinutes(l);
      if (filter.time === "20" && mins > 20) return false;
      if (filter.time === "25" && mins !== 25) return false;
      if (filter.time === "30" && mins < 30) return false;
    }
    if (filter.instrument !== "All" && getLessonInstrumentTag(l) !== filter.instrument) {
      return false;
    }
    if (filter.goal !== "All") {
      if (filter.goal === "Unfinished") {
        const st = getLessonStates(store, l.id);
        if (st.practice && st.assignment) return false;
      } else if (getLessonGoalTag(l) !== filter.goal) {
        return false;
      }
    }
    if (q) {
      const meta = WORKBOOK_META[l.id];
      const hay = [
        l.title,
        l.category,
        l.goal,
        l.level,
        meta?.prerequisite ?? "",
        meta?.listeningQuestion ?? "",
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function suggestNextLesson(
  allLessons: readonly Lesson[],
  store: PracticeLabStore,
  preferredCategory?: string,
): { lesson: Lesson; reason: string } {
  // 1. If a resume point exists and its assignment isn't done yet, suggest continuing it.
  if (store.resume) {
    const resuming = allLessons.find((l) => l.id === store.resume?.lessonId);
    if (resuming) {
      const st = getLessonStates(store, resuming.id);
      if (!st.assignment || !st.practice) {
        return {
          lesson: resuming,
          reason: "Continue where you left off to finish your practice and original assignment.",
        };
      }
      const fu = getLessonFollowUp(resuming.id);
      if (fu) {
        const nextL = allLessons.find((l) => l.id === fu.id);
        if (nextL) {
          return { lesson: nextL, reason: `Next after "${resuming.title}": ${fu.why}` };
        }
      }
    }
  }
  // 2. Otherwise pick the first Foundation lesson in preferred category (or overall) without completed assignment.
  const pool =
    preferredCategory && preferredCategory !== "All"
      ? allLessons.filter((l) => l.category === preferredCategory)
      : allLessons;
  const firstUnfinished =
    pool.find((l) => l.level === "Foundation" && !getLessonStates(store, l.id).assignment) ??
    pool.find((l) => !getLessonStates(store, l.id).assignment) ??
    pool[0] ??
    allLessons[0];
  return {
    lesson: firstUnfinished,
    reason:
      firstUnfinished.level === "Foundation"
        ? `Strong starting point in ${firstUnfinished.category} (${estimateLessonMinutes(firstUnfinished)} min).`
        : `Suggested next step in ${firstUnfinished.category}.`,
  };
}

// ============================================================================
// REUSABLE EXERCISE CONTRACT & 6 DEEP PATH EXERCISES
// ============================================================================

export type ExerciseKind =
  | "melody-ending"
  | "harmony-bass"
  | "guitar-voicing"
  | "voice-chord-tone"
  | "lyrics-stress"
  | "production-ab"
  | "guided-contrast";

export interface PracticeExerciseSpec {
  id: string;
  lessonId: string;
  path: PathName;
  kind: ExerciseKind;
  title: string;
  exampleLabel: string;
  exampleDescription: string;
  actionPrompt: string;
  hint: string;
  listeningQuestion: string;
  deliverable: string;
  hasObjectiveCheck: boolean;
}

export interface ExerciseCheckResult {
  passed: boolean;
  summary: string;
  detail: string;
}

// --- 1. MELODY: Vary only the ending of a motif ---
export interface MelodyEndingState {
  // 8-step motif in C major (MIDI notes). Steps 0..4 are the fixed opening; 5..7 are editable.
  original: readonly number[];
  ending: [number, number, number];
  checked?: ExerciseCheckResult;
}

export const MELODY_ENDING_DEFAULT: readonly number[] = [64, 67, 69, 67, 64, 62, 64, 60]; // E4 G4 A4 G4 E4 | D4 E4 C4
export const MELODY_ENDING_CHOICES: ReadonlyArray<{ label: string; midi: number }> = [
  { label: "C4 (1)", midi: 60 },
  { label: "D4 (2)", midi: 62 },
  { label: "E4 (3)", midi: 64 },
  { label: "F4 (4)", midi: 65 },
  { label: "G4 (5)", midi: 67 },
  { label: "A4 (6)", midi: 69 },
  { label: "C5 (1↑)", midi: 72 },
];

export function createMelodyEndingState(): MelodyEndingState {
  return {
    original: MELODY_ENDING_DEFAULT,
    ending: [62, 64, 60],
  };
}

export function checkMelodyEndingVariation(state: MelodyEndingState): ExerciseCheckResult {
  const origEnd = state.original.slice(5);
  const changedCount = state.ending.filter((p, i) => p !== origEnd[i]).length;
  if (changedCount === 0) {
    return {
      passed: false,
      summary: "Ending is still identical to the original motif.",
      detail: "Change at least one of the last three notes (steps 6–8) while keeping steps 1–5 intact, then compare A vs. B by ear.",
    };
  }
  const finalNote = state.ending[2];
  const feel =
    finalNote === 60 || finalNote === 72
      ? "lands on tonic C (closed, resolved ending)"
      : finalNote === 62 || finalNote === 67
        ? "pauses on D or G (open, question-like ending)"
        : "colors the ending with an expressive non-tonic landing";
  return {
    passed: true,
    summary: `Opening kept intact; ${changedCount} of 3 ending notes varied.`,
    detail: `Your variation preserves the 5-note hook and ${feel}. Neither ending is 'more correct'—keep the one that serves your lyric.`,
  };
}

export function buildMelodyEndingPlayback(
  pitches: readonly number[],
): PlaybackEvent[] {
  return pitches.map((p, i) => ({
    pitches: [p],
    offsetSec: Number((i * 0.34).toFixed(3)),
    durationSec: i === pitches.length - 1 ? 0.65 : 0.3,
  }));
}

// --- 2. HARMONY: Hold a melody while changing one bass note ---
export interface HarmonyBassOption {
  id: string;
  label: string;
  bassMidi: number;
  chordName: string;
  effect: string;
}

export const HARMONY_BASS_MELODY: readonly number[] = [64, 67, 69, 67]; // E4 G4 A4 G4
export const HARMONY_BASS_OPTIONS: readonly HarmonyBassOption[] = [
  { id: "C", label: "C bass (original)", bassMidi: 48, chordName: "C6 / Cmaj", effect: "Bright, grounded tonic stability." },
  { id: "A", label: "A bass (relative minor)", bassMidi: 45, chordName: "Am7", effect: "Same melody turns reflective and bittersweet." },
  { id: "F", label: "F bass (subdominant)", bassMidi: 41, chordName: "Fmaj9", effect: "Adds warm, floating lift under the exact same top line." },
  { id: "G", label: "G bass (dominant pedal)", bassMidi: 43, chordName: "G6sus4", effect: "Creates forward momentum wanting to resolve." },
];

export interface HarmonyBassState {
  baselineBassId: string;
  selectedBassId: string;
  checked?: ExerciseCheckResult;
}

export function createHarmonyBassState(): HarmonyBassState {
  return { baselineBassId: "C", selectedBassId: "C" };
}

export function checkHarmonyBassChange(state: HarmonyBassState): ExerciseCheckResult {
  const chosen = HARMONY_BASS_OPTIONS.find((o) => o.id === state.selectedBassId) ?? HARMONY_BASS_OPTIONS[0];
  if (chosen.id === state.baselineBassId) {
    return {
      passed: false,
      summary: "Pick a different bass note to reharmonize the held melody.",
      detail: "Keep E4–G4–A4–G4 unchanged and try A, F, or G underneath to hear how one bass note transforms the emotion.",
    };
  }
  return {
    passed: true,
    summary: `Melody held constant while bass shifted C → ${chosen.id} (${chosen.chordName}).`,
    detail: `${chosen.effect} Use this whenever a repeating chorus hook needs fresh emotional color on bar 2.`,
  };
}

export function buildHarmonyBassPlayback(bassMidi: number): PlaybackEvent[] {
  return [
    { pitches: [bassMidi], offsetSec: 0, durationSec: 1.85 },
    ...HARMONY_BASS_MELODY.map((p, i) => ({
      pitches: [p],
      offsetSec: Number((0.08 + i * 0.42).toFixed(3)),
      durationSec: 0.38,
    })),
  ];
}

// --- 3. GUITAR: Compare two playable voicings by moving the fewest fingers ---
export interface GuitarVoicingCandidate {
  id: string;
  label: string;
  chord: string;
  frets: readonly (number | null)[]; // low E to high e
  midi: readonly number[];
  note: string;
}

export const GUITAR_START_VOICING: GuitarVoicingCandidate = {
  id: "C-open",
  label: "Starting chord: C major (open)",
  chord: "C",
  frets: [null, 3, 2, 0, 1, 0],
  midi: [48, 52, 55, 60, 64],
  note: "Ring on A-3, middle on D-2, index on B-1.",
};

export const GUITAR_CANDIDATE_VOICINGS: readonly GuitarVoicingCandidate[] = [
  {
    id: "Am7-open",
    label: "Option A: Am7 open (x02010)",
    chord: "Am7",
    frets: [null, 0, 2, 0, 1, 0],
    midi: [45, 52, 55, 60, 64],
    note: "Lift only your ring finger (A string 3 → open). Index and middle stay planted.",
  },
  {
    id: "Am7-barre5",
    label: "Option B: Am7 5th-fret barre (575555)",
    chord: "Am7",
    frets: [5, 7, 5, 5, 5, 5],
    midi: [45, 52, 55, 60, 64, 69],
    note: "Shifts the entire left hand up five frets and requires a full barre.",
  },
  {
    id: "Am-open-full",
    label: "Option C: Am open (x02210)",
    chord: "Am",
    frets: [null, 0, 2, 2, 1, 0],
    midi: [45, 52, 57, 60, 64],
    note: "Moves ring finger from A-3 to G-2 while index and middle stay planted.",
  },
];

export function computeFingerMoves(
  fromFrets: readonly (number | null)[],
  toFrets: readonly (number | null)[],
): number {
  let moves = 0;
  for (let i = 0; i < 6; i++) {
    const a = fromFrets[i] ?? 0;
    const b = toFrets[i] ?? 0;
    if (a !== b && (a > 0 || b > 0)) moves += 1;
  }
  return moves;
}

export interface GuitarVoicingState {
  selectedId: string;
  checked?: ExerciseCheckResult;
}

export function createGuitarVoicingState(): GuitarVoicingState {
  return { selectedId: "" };
}

export function checkGuitarVoicingChoice(state: GuitarVoicingState): ExerciseCheckResult {
  const chosen = GUITAR_CANDIDATE_VOICINGS.find((v) => v.id === state.selectedId);
  if (!chosen) {
    return {
      passed: false,
      summary: "Audition the options and pick the voicing that moves the fewest fingers from C.",
      detail: "Compare the fret numbers string by string against C (x32010).",
    };
  }
  const moves = computeFingerMoves(GUITAR_START_VOICING.frets, chosen.frets);
  const minMoves = Math.min(
    ...GUITAR_CANDIDATE_VOICINGS.map((v) => computeFingerMoves(GUITAR_START_VOICING.frets, v.frets)),
  );
  if (moves === minMoves) {
    return {
      passed: true,
      summary: `Correct — ${chosen.label} moves only ${moves} finger from open C.`,
      detail: `${chosen.note} Keeping two anchor fingers steady lets you focus on vocal phrasing while changing chords.`,
    };
  }
  return {
    passed: false,
    summary: `${chosen.label} changes the fretting on ${moves} strings. Look for a shape that changes just ${minMoves}.`,
    detail: "Try releasing the note on the A string while leaving the other five strings as they are.",
  };
}

export function buildGuitarStrumPlayback(midiNotes: readonly number[]): PlaybackEvent[] {
  return midiNotes.map((pitch, idx) => ({
    pitches: [pitch],
    offsetSec: Number((idx * 0.045).toFixed(3)),
    durationSec: 1.25,
  }));
}

// --- 4. VOICE & EAR: Sing a chord tone in a comfortable octave ---
export interface VoiceChordToneState {
  octaveShift: -12 | 0 | 12; // Low (C3), Mid (C4), High (C5)
  targetRole: "root" | "third" | "fifth";
  matchedVia: "" | "mic" | "ear-button";
  checked?: ExerciseCheckResult;
}

const VOICE_CHORD_TONES: Readonly<Record<"root" | "third" | "fifth", { label: string; semitone: number; desc: string }>> = {
  root: { label: "Root (C)", semitone: 0, desc: "Grounds the chord at rest." },
  third: { label: "Major 3rd (E)", semitone: 4, desc: "Warm, singing inner color of C major." },
  fifth: { label: "Perfect 5th (G)", semitone: 7, desc: "Open, resonant upper anchor." },
};

export function createVoiceChordToneState(): VoiceChordToneState {
  return { octaveShift: 0, targetRole: "third", matchedVia: "" };
}

export function getVoiceTargetMidi(state: VoiceChordToneState): number {
  return 60 + state.octaveShift + VOICE_CHORD_TONES[state.targetRole].semitone;
}

export function buildVoiceChordPlayback(state: VoiceChordToneState): PlaybackEvent[] {
  const base = 60 + state.octaveShift;
  const target = getVoiceTargetMidi(state);
  return [
    { pitches: [base, base + 4, base + 7], offsetSec: 0, durationSec: 1.0 },
    { pitches: [target], offsetSec: 1.15, durationSec: 1.0 },
  ];
}

export function checkVoiceChordToneMatch(
  state: VoiceChordToneState,
  pickedRole: "root" | "third" | "fifth",
  via: "mic" | "ear-button",
): ExerciseCheckResult {
  const targetSpec = VOICE_CHORD_TONES[state.targetRole];
  if (pickedRole === state.targetRole) {
    const octaveName = state.octaveShift < 0 ? "low" : state.octaveShift > 0 ? "high" : "mid";
    return {
      passed: true,
      summary: `Matched ${targetSpec.label} in your comfortable ${octaveName} octave (${via === "mic" ? "mic sing-back" : "ear verification"}).`,
      detail: `${targetSpec.desc} Singing in your natural octave keeps your throat relaxed while locking in the exact harmonic function.`,
    };
  }
  return {
    passed: false,
    summary: `That button is ${VOICE_CHORD_TONES[pickedRole].label}; listen again for the ${targetSpec.label}.`,
    detail: "Replay the chord + target tone, hum the pitch quietly first, and notice whether it sits at the bottom (Root), warm middle (3rd), or open top (5th).",
  };
}

// --- 5. LYRICS: Mark spoken stresses against beats ---
export interface LyricSyllable {
  index: number;
  text: string;
  naturalStress: boolean;
}

export const LYRIC_STRESS_LINE: readonly LyricSyllable[] = [
  { index: 0, text: "WAIT-", naturalStress: true },
  { index: 1, text: "ing", naturalStress: false },
  { index: 2, text: "on", naturalStress: false },
  { index: 3, text: "the", naturalStress: false },
  { index: 4, text: "COR-", naturalStress: true },
  { index: 5, text: "ner", naturalStress: false },
  { index: 6, text: "in", naturalStress: false },
  { index: 7, text: "the", naturalStress: false },
  { index: 8, text: "COLD", naturalStress: true },
  { index: 9, text: "RAIN", naturalStress: true },
];

export interface LyricsStressState {
  marked: number[];
  pickup: boolean;
  checked?: ExerciseCheckResult;
}

export function createLyricsStressState(): LyricsStressState {
  return { marked: [], pickup: false };
}

export function checkLyricsStress(state: LyricsStressState): ExerciseCheckResult {
  if (state.marked.length === 0) {
    return {
      passed: false,
      summary: "Tap the syllables you naturally stress when speaking the line aloud.",
      detail: "Say 'Waiting on the corner in the cold rain' at normal conversation speed and mark the syllables that carry weight.",
    };
  }
  const naturalSet = new Set(LYRIC_STRESS_LINE.filter((s) => s.naturalStress).map((s) => s.index));
  const hits = state.marked.filter((i) => naturalSet.has(i)).length;
  const unstressedMarked = state.marked.filter((i) => !naturalSet.has(i)).length;
  if (hits >= 3 && unstressedMarked <= 1) {
    return {
      passed: true,
      summary: `Strong natural prosody (${hits}/4 key spoken stresses marked).`,
      detail: state.pickup
        ? "With a pickup shift, watch how the accent lands on 'COR-ner' and 'COLD RAIN'—compare both placements by speaking against the click."
        : "Placing 'WAIT-ing' on Beat 1 and 'COR-ner' on Beat 3 lets the melody agree with conversational English.",
    };
  }
  return {
    passed: false,
    summary: `You marked ${hits} of the 4 primary spoken stresses (and ${unstressedMarked} lighter function words).`,
    detail: "Speak the line casually without singing: 'WAIT-ing on the COR-ner in the COLD RAIN.' Notice how 'on', 'the', and 'in' glide between the stressed beats.",
  };
}

export function buildLyricsBeatPlayback(marked: readonly number[], pickup: boolean): PlaybackEvent[] {
  const events: PlaybackEvent[] = [];
  for (let beat = 0; beat < 4; beat++) {
    events.push({
      pitches: [beat === 0 ? 76 : 71],
      offsetSec: beat * 0.5 + (pickup ? 0.25 : 0),
      durationSec: 0.08,
    });
  }
  // Place WAIT and COR on beats 1 and 3. A pickup starts an eighth
  // before beat 1, so shift the clicks later instead of delaying the words.
  const syllableOffsets = [0, 0.25, 0.5, 0.75, 1, 1.125, 1.25, 1.375, 1.5, 1.75];
  for (const idx of marked) {
    events.push({
      pitches: [64],
      offsetSec: syllableOffsets[idx],
      durationSec: 0.14,
    });
  }
  return events;
}

// --- 6. PRODUCTION: Identify one change in a pair of mixes ---
export interface ProductionAbChange {
  id: string;
  label: string;
  explanation: string;
  mixA: PlaybackEvent[];
  mixB: PlaybackEvent[];
}

export const PRODUCTION_AB_SCENARIOS: readonly ProductionAbChange[] = [
  {
    id: "bass-cut",
    label: "Bass register dropped out (thinner low end)",
    explanation: "Mix B removes the bass notes C2 and G2. Listen for the loss of low end while the other three voices stay in place.",
    mixA: [
      { pitches: [36, 60, 64, 67], offsetSec: 0, durationSec: 0.85 },
      { pitches: [43, 62, 67, 71], offsetSec: 0.9, durationSec: 0.85 },
    ],
    mixB: [
      { pitches: [60, 64, 67], offsetSec: 0, durationSec: 0.85 },
      { pitches: [62, 67, 71], offsetSec: 0.9, durationSec: 0.85 },
    ],
  },
  {
    id: "top-voicing",
    label: "Top melody note moved up a step",
    explanation: "Mix B keeps the exact same bass and inner harmony, changing only the upper voice from G4 to A4.",
    mixA: [
      { pitches: [48, 60, 64, 67], offsetSec: 0, durationSec: 0.85 },
      { pitches: [45, 60, 64, 67], offsetSec: 0.9, durationSec: 0.85 },
    ],
    mixB: [
      { pitches: [48, 60, 64, 69], offsetSec: 0, durationSec: 0.85 },
      { pitches: [45, 60, 64, 69], offsetSec: 0.9, durationSec: 0.85 },
    ],
  },
  {
    id: "rhythm-space",
    label: "Second chord enters later (longer gap)",
    explanation: "Mix B delays the second chord by a quarter of a second. Both chords keep their original durations.",
    mixA: [
      { pitches: [48, 60, 64, 67], offsetSec: 0, durationSec: 0.85 },
      { pitches: [41, 57, 60, 65], offsetSec: 0.9, durationSec: 0.85 },
    ],
    mixB: [
      { pitches: [48, 60, 64, 67], offsetSec: 0, durationSec: 0.85 },
      { pitches: [41, 57, 60, 65], offsetSec: 1.15, durationSec: 0.85 },
    ],
  },
];

export interface ProductionAbState {
  scenarioIndex: number;
  selectedId: string;
  listenedA: boolean;
  listenedB: boolean;
  checked?: ExerciseCheckResult;
}

export function createProductionAbState(scenarioIndex = 0): ProductionAbState {
  return {
    scenarioIndex: ((scenarioIndex % PRODUCTION_AB_SCENARIOS.length) + PRODUCTION_AB_SCENARIOS.length) % PRODUCTION_AB_SCENARIOS.length,
    selectedId: "",
    listenedA: false,
    listenedB: false,
  };
}

export function checkProductionAbChoice(state: ProductionAbState): ExerciseCheckResult {
  const actual = PRODUCTION_AB_SCENARIOS[state.scenarioIndex];
  if (!state.selectedId) {
    return {
      passed: false,
      summary: "Listen to both Mix A and Mix B, then select the single change.",
      detail: "Toggle back and forth at the same volume before deciding.",
    };
  }
  if (state.selectedId === actual.id) {
    return {
      passed: true,
      summary: `Correct — you spotted the single change: ${actual.label}.`,
      detail: actual.explanation,
    };
  }
  return {
    passed: false,
    summary: "Not quite — listen again to Mix A vs. Mix B and focus on one layer at a time.",
    detail: "Check the low end first, then the highest pitch, then the timing gap between bar 1 and bar 2.",
  };
}

// --- Map EVERY lesson to a PracticeExerciseSpec ---
export function getExerciseForLesson(lessonId: string): PracticeExerciseSpec {
  const lesson = lessons.find((l) => l.id === lessonId) ?? lessons[0];
  const meta = WORKBOOK_META[lesson.id];
  const path = lesson.category as PathName;

  const kindByPath: Record<PathName, ExerciseKind> = {
    Melody: "melody-ending",
    Harmony: "harmony-bass",
    Guitar: "guitar-voicing",
    "Voice & ear": "voice-chord-tone",
    Lyrics: "lyrics-stress",
    Production: "production-ab",
  };

  const titleByPath: Record<PathName, string> = {
    Melody: "Interactive Lab: Vary only the ending of a motif",
    Harmony: "Interactive Lab: Hold a melody while changing one bass note",
    Guitar: "Interactive Lab: Compare voicings by moving the fewest fingers",
    "Voice & ear": "Interactive Lab: Sing or match a chord tone in your comfortable octave",
    Lyrics: "Interactive Lab: Mark spoken stresses against beats",
    Production: "Interactive Lab: Identify one change in a pair of mixes",
  };

  return {
    id: `${lesson.id}::${kindByPath[path]}`,
    lessonId: lesson.id,
    path,
    kind: kindByPath[path],
    title: titleByPath[path],
    exampleLabel: meta?.contrast.variable ?? lesson.progression ?? "Worked musical example",
    exampleDescription: meta?.workedExample ?? lesson.explanation,
    actionPrompt: lesson.steps[0]?.text ?? lesson.goal,
    hint: meta?.commonMistake ?? lesson.challenge,
    listeningQuestion: meta?.listeningQuestion ?? "What changed first when you compared Version A and Version B?",
    deliverable: lesson.deliverable,
    hasObjectiveCheck: true,
  };
}

// ============================================================================
// ISOLATED PRACTICE BRIDGE & DURABLE PROJECT LINKS
// ============================================================================

export interface PracticeImportPreview {
  lessonId: string;
  lessonTitle: string;
  progression: string;
  targetTempo: number;
  targetKey: string;
  targetTrackName: string;
  targetRegionLabel: string;
  chordCount: number;
}

export function buildImportPreview(
  lesson: Lesson,
  project: Project,
  chordCount: number,
  nextBarNumber: number,
): PracticeImportPreview {
  const chordTrack = project.tracks.find((t) => t.kind === "chord");
  return {
    lessonId: lesson.id,
    lessonTitle: lesson.title,
    progression: lesson.progression,
    targetTempo: project.tempoMap[0]?.bpm ?? 90,
    targetKey: project.key,
    targetTrackName: chordTrack ? chordTrack.name : "New Harmony track",
    targetRegionLabel: `Bars ${nextBarNumber}–${nextBarNumber + Math.max(1, chordCount) - 1} (appended after existing clips)`,
    chordCount,
  };
}

export type ProjectLinkResolution =
  | { status: "found"; project: Project; note: string }
  | { status: "renamed"; project: Project; note: string }
  | { status: "duplicated"; projects: Project[]; note: string }
  | { status: "missing"; note: string };

export function resolveProjectLinkStatus(
  link: SavedProjectLink,
  knownProjects: readonly Project[],
  activeProject: Project,
): ProjectLinkResolution {
  const all = knownProjects.some((p) => p.id === activeProject.id)
    ? [...knownProjects]
    : [activeProject, ...knownProjects];

  const byId = all.find((p) => p.id === link.projectId);
  const byName = all.filter((p) => p.name === link.projectName);

  if (byId) {
    if (byId.name !== link.projectName) {
      return {
        status: "renamed",
        project: byId,
        note: `Project was renamed from "${link.projectName}" to "${byId.name}".`,
      };
    }
    if (byName.length > 1) {
      return {
        status: "duplicated",
        projects: byName,
        note: `${byName.length} projects share the name "${link.projectName}". Linked by original project ID.`,
      };
    }
    return { status: "found", project: byId, note: `Linked to "${byId.name}".` };
  }

  if (byName.length > 1) {
    return {
      status: "duplicated",
      projects: byName,
      note: `Original ID not found, and ${byName.length} copies named "${link.projectName}" exist. Pick one to re-link.`,
    };
  }
  if (byName.length === 1) {
    return {
      status: "renamed",
      project: byName[0],
      note: `Matched by project name "${byName[0].name}" (project ID changed, e.g. from backup restore).`,
    };
  }
  return {
    status: "missing",
    note: `"${link.projectName}" is not in this browser's project list. Your saved reflection and lyric excerpt remain intact.`,
  };
}

export function addSavedProjectLink(
  store: PracticeLabStore,
  link: Omit<SavedProjectLink, "id" | "savedAt">,
): { store: PracticeLabStore; link: SavedProjectLink } {
  const created: SavedProjectLink = {
    ...link,
    id: `pl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    savedAt: new Date().toISOString(),
  };
  const next: PracticeLabStore = {
    ...store,
    links: [created, ...store.links],
    states: {
      ...store.states,
      [link.lessonId]: {
        ...getLessonStates(store, link.lessonId),
        assignment: true,
      },
    },
  };
  savePracticeLabStore(next);
  return { store: next, link: created };
}

export function relinkSavedProject(
  store: PracticeLabStore,
  linkId: string,
  targetProject: Project,
): PracticeLabStore {
  const next: PracticeLabStore = {
    ...store,
    links: store.links.map((l) =>
      l.id === linkId
        ? { ...l, projectId: targetProject.id, projectName: targetProject.name }
        : l,
    ),
  };
  savePracticeLabStore(next);
  return next;
}

// ============================================================================
// RENDERERS (HTML)
// ============================================================================

function esc(s: unknown): string {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function renderPathGuide(
  activeCategory: string,
  store: PracticeLabStore,
  allLessons: readonly Lesson[],
): string {
  const suggestion = suggestNextLesson(allLessons, store, activeCategory);
  const resumeLesson = store.resume
    ? allLessons.find((l) => l.id === store.resume?.lessonId)
    : undefined;
  const storageStatus = getPracticeStorageStatus();

  const pathIcon: Record<PathName, string> = {
    Melody:"pad", Harmony:"piano", Guitar:"guitar", "Voice & ear":"audio", Lyrics:"book", Production:"mixer",
  };
  const pathCards = (Object.values(PATH_PROFILES) as PathProfile[])
    .map((p) => {
      const pathLessons = allLessons.filter((l) => l.category === p.name);
      const doneAssignments = pathLessons.filter((l) => getLessonStates(store, l.id).assignment).length;
      const isSelected = activeCategory === p.name;
      return `<button type="button" class="pl-path-card${isSelected ? " is-active" : ""}" data-act="pl-pick-path" data-path="${esc(p.name)}" aria-pressed="${isSelected ? "true" : "false"}">
        <span class="path-progress" aria-hidden="true" style="--written:${doneAssignments / Math.max(1, pathLessons.length)}turn">${icon(pathIcon[p.name], 21)}</span>
        <div class="pl-path-card__top"><strong>${esc(p.name)}</strong><span>${doneAssignments}/${pathLessons.length} written</span></div>
        <p>${esc(p.summary)}</p>
        <div class="pl-path-card__skills">${p.skills.map((sk) => `<span>${esc(sk)}</span>`).join("")}</div>
      </button>`;
    })
    .join("");

  const resumeBanner = resumeLesson
    ? `<div class="pl-resume-card">
        <div>
          <span class="pl-kicker">Resume exact exercise</span>
          <strong>${esc(resumeLesson.title)}</strong>
          <small>${esc(resumeLesson.category)} · ${esc(resumeLesson.level)}</small>
        </div>
        <button type="button" class="primary" data-act="pl-resume-exercise" data-lesson="${esc(resumeLesson.id)}">Resume exercise →</button>
      </div>`
    : "";

  const jumpReturnBanner = store.jumpReturnLessonId
    ? (() => {
        const prev = allLessons.find((l) => l.id === store.jumpReturnLessonId);
        return prev
          ? `<div class="pl-jump-banner">
              <span>Jumped ahead from <strong>${esc(prev.title)}</strong>.</span>
              <button type="button" data-act="pl-return-jump" data-lesson="${esc(prev.id)}">Return to ${esc(prev.title)}</button>
            </div>`
          : "";
      })()
    : "";

  const storageNotice = !storageStatus.available
    ? `<div class="pl-storage-warning" role="status">${esc(storageStatus.warning ?? "Browser storage unavailable.")}</div>`
    : "";

  return `<section class="pl-nav-panel" aria-label="Course paths and next step">
    ${storageNotice}
    <div class="pl-top-grid">
      <div class="pl-next-card">
        <div>
          <span class="pl-kicker">Suggested next lesson</span>
          <strong>${esc(suggestion.lesson.title)}</strong>
          <small>${esc(suggestion.reason)}</small>
        </div>
        <div class="pl-next-card__actions">
          <button type="button" class="primary" data-act="pl-open-suggested" data-lesson="${esc(suggestion.lesson.id)}">Open suggested lesson</button>
          <button type="button" data-act="pl-jump-ahead" data-lesson="finish" title="Jump ahead to an advanced lesson and keep a one-click return link">Jump ahead</button>
        </div>
      </div>
      ${resumeBanner}
    </div>
    ${jumpReturnBanner}
    <details class="pl-storage-scope"><summary>Where is my progress saved?</summary>
      <strong>Local browser-only learning history:</strong> lesson progress, ear accuracy, and saved links stay in this browser.
      <strong>Portable song backup:</strong> use Save / Backup in Studio to export your songs, recordings, and songbook drafts.
    </details>
    <div class="pl-path-grid">${pathCards}</div>
  </section>`;
}

export function renderLessonStateBadges(states: LessonCompletionStates): string {
  const pill = (label: string, done: boolean, key: string) =>
    `<span class="pl-state-pill${done ? " is-done" : ""}" data-state="${key}">${done ? "✓ " : "○ "}${label}</span>`;
  return `<div class="pl-state-row" aria-label="Lesson progress states">
    ${pill("Reading", states.reading, "reading")}
    ${pill("Practice", states.practice, "practice")}
    ${pill("Original assignment", states.assignment, "assignment")}
    ${pill("Quiz", states.quiz, "quiz")}
  </div>`;
}

export interface InteractiveExerciseStates {
  melody: MelodyEndingState;
  harmony: HarmonyBassState;
  guitar: GuitarVoicingState;
  voice: VoiceChordToneState;
  lyrics: LyricsStressState;
  production: ProductionAbState;
}

export function createInitialExerciseStates(): InteractiveExerciseStates {
  return {
    melody: createMelodyEndingState(),
    harmony: createHarmonyBassState(),
    guitar: createGuitarVoicingState(),
    voice: createVoiceChordToneState(),
    lyrics: createLyricsStressState(),
    production: createProductionAbState(0),
  };
}

export function renderInteractiveExerciseCard(
  lesson: Lesson,
  exStates: InteractiveExerciseStates,
  showHint: boolean,
): string {
  const spec = getExerciseForLesson(lesson.id);
  let body = "";
  let checkResult: ExerciseCheckResult | undefined;

  if (spec.kind === "melody-ending") {
    const st = exStates.melody;
    checkResult = st.checked;
    const lockedSteps = st.original
      .slice(0, 5)
      .map((m, i) => {
        const label = MELODY_ENDING_CHOICES.find((c) => c.midi === m)?.label ?? `MIDI ${m}`;
        return `<span class="pl-step-chip is-locked">Step ${i + 1}: ${esc(label)}</span>`;
      })
      .join("");
    const editSteps = st.ending
      .map((m, idx) => {
        const options = MELODY_ENDING_CHOICES.map(
          (c) => `<option value="${c.midi}"${c.midi === m ? " selected" : ""}>${esc(c.label)}</option>`,
        ).join("");
        return `<label class="pl-step-select">Step ${idx + 6} (editable)<select data-pl-melody-step="${idx}">${options}</select></label>`;
      })
      .join("");
    body = `<p class="pl-ex-desc">Keep the opening five notes fixed, change only steps 6–8, and compare Original (A) vs. your Variation (B).</p>
      <div class="pl-step-row">${lockedSteps}</div>
      <div class="pl-step-edits">${editSteps}</div>
      <div class="pl-ex-actions">
        <button type="button" data-act="pl-ex-play" data-kind="melody-a">▶ Hear Original A</button>
        <button type="button" data-act="pl-ex-play" data-kind="melody-b">▶ Hear Your Ending B</button>
        <button type="button" class="primary" data-act="pl-ex-check" data-kind="melody-ending">Check variation</button>
      </div>`;
  } else if (spec.kind === "harmony-bass") {
    const st = exStates.harmony;
    checkResult = st.checked;
    const opts = HARMONY_BASS_OPTIONS.map(
      (o) => `<button type="button" class="pl-choice-btn${st.selectedBassId === o.id ? " is-selected" : ""}" data-act="pl-harmony-bass" data-bass="${esc(o.id)}" aria-pressed="${st.selectedBassId === o.id ? "true" : "false"}">
        <strong>${esc(o.label)}</strong><small>${esc(o.chordName)}</small>
      </button>`,
    ).join("");
    body = `<p class="pl-ex-desc">Held melody: <strong>E4 – G4 – A4 – G4</strong>. Keep the melody frozen and switch one bass note underneath.</p>
      <div class="pl-choice-grid">${opts}</div>
      <div class="pl-ex-actions">
        <button type="button" data-act="pl-ex-play" data-kind="harmony-a">▶ Hear Original (C bass)</button>
        <button type="button" data-act="pl-ex-play" data-kind="harmony-b">▶ Hear Selected Bass</button>
        <button type="button" class="primary" data-act="pl-ex-check" data-kind="harmony-bass">Check reharmonization</button>
      </div>`;
  } else if (spec.kind === "guitar-voicing") {
    const st = exStates.guitar;
    checkResult = st.checked;
    const cards = GUITAR_CANDIDATE_VOICINGS.map((v) => {
      const selected = st.selectedId === v.id;
      return `<div class="pl-voicing-card${selected ? " is-selected" : ""}">
        <button type="button" class="pl-choice-btn${selected ? " is-selected" : ""}" data-act="pl-guitar-pick" data-voicing="${esc(v.id)}" aria-pressed="${selected ? "true" : "false"}">
          <strong>${esc(v.label)}</strong>
          <small>Frets: ${v.frets.map((f) => (f === null ? "x" : f)).join(" ")}</small>
        </button>
        <button type="button" data-act="pl-ex-play" data-kind="guitar-voicing" data-voicing="${esc(v.id)}">▶ Strum</button>
      </div>`;
    }).join("");
    body = `<p class="pl-ex-desc">Start on <strong>C major (x 3 2 0 1 0)</strong>. Audition each next-chord voicing and choose the one that changes fretting on the fewest strings.</p>
      <div class="pl-ex-actions">
        <button type="button" data-act="pl-ex-play" data-kind="guitar-start">▶ Strum Starting C (x32010)</button>
      </div>
      <div class="pl-voicing-grid">${cards}</div>
      <div class="pl-ex-actions">
        <button type="button" class="primary" data-act="pl-ex-check" data-kind="guitar-voicing">Check minimum-finger choice</button>
      </div>`;
  } else if (spec.kind === "voice-chord-tone") {
    const st = exStates.voice;
    checkResult = st.checked;
    const octaves: Array<{ val: -12 | 0 | 12; label: string }> = [
      { val: -12, label: "Low octave (C3)" },
      { val: 0, label: "Mid octave (C4)" },
      { val: 12, label: "High octave (C5)" },
    ];
    const roles: Array<{ id: "root" | "third" | "fifth"; label: string }> = [
      { id: "root", label: "Root (C)" },
      { id: "third", label: "Major 3rd (E)" },
      { id: "fifth", label: "Perfect 5th (G)" },
    ];
    body = `<p class="pl-ex-desc">Pick a comfortable octave, hear the C major chord and target chord tone, then hum it back or verify by ear (no mic required).</p>
      <div class="pl-ex-actions">
        ${octaves.map((o) => `<button type="button" class="${st.octaveShift === o.val ? "primary" : ""}" data-act="pl-voice-octave" data-octave="${o.val}" aria-pressed="${st.octaveShift === o.val ? "true" : "false"}">${esc(o.label)}</button>`).join("")}
      </div>
      <div class="pl-ex-actions">
        <button type="button" data-act="pl-ex-play" data-kind="voice-chord">▶ Hear Chord + Target Tone</button>
        <button type="button" data-act="pl-voice-mic">🎙 Optional Mic Sing-Back</button>
      </div>
      <div class="pl-ex-actions" role="group" aria-label="Identify or verify chord tone without mic">
        ${roles.map((r) => `<button type="button" data-act="pl-voice-verify" data-role="${r.id}">Verify: ${esc(r.label)}</button>`).join("")}
      </div>`;
  } else if (spec.kind === "lyrics-stress") {
    const st = exStates.lyrics;
    checkResult = st.checked;
    const syllables = LYRIC_STRESS_LINE.map((s) => {
      const on = st.marked.includes(s.index);
      return `<button type="button" class="pl-syllable${on ? " is-stressed" : ""}" data-act="pl-lyric-syl" data-index="${s.index}" aria-pressed="${on ? "true" : "false"}">${esc(s.text)}</button>`;
    }).join("");
    body = `<p class="pl-ex-desc">Speak this line aloud at normal speed and tap the syllables that naturally carry stress against the 4-beat bar.</p>
      <div class="pl-syllable-row" role="group" aria-label="Lyric syllables">${syllables}</div>
      <div class="pl-ex-actions">
        <button type="button" data-act="pl-lyric-pickup" aria-pressed="${st.pickup ? "true" : "false"}">${st.pickup ? "✓ Pickup beat active" : "Try pickup shift"}</button>
        <button type="button" data-act="pl-ex-play" data-kind="lyrics-beat">▶ Hear 4-beat click + stresses</button>
        <button type="button" class="primary" data-act="pl-ex-check" data-kind="lyrics-stress">Check stress alignment</button>
      </div>`;
  } else {
    const st = exStates.production;
    checkResult = st.checked;
    const opts = PRODUCTION_AB_SCENARIOS.map(
      (sc) => `<button type="button" class="pl-choice-btn${st.selectedId === sc.id ? " is-selected" : ""}" data-act="pl-prod-pick" data-change="${esc(sc.id)}" aria-pressed="${st.selectedId === sc.id ? "true" : "false"}">${esc(sc.label)}</button>`,
    ).join("");
    body = `<p class="pl-ex-desc">Compare Mix A and Mix B at the same volume setting. Exactly one element changed between them—identify it by ear.</p>
      <div class="pl-ex-actions">
        <button type="button" data-act="pl-ex-play" data-kind="prod-a">▶ Play Mix A${st.listenedA ? " ✓" : ""}</button>
        <button type="button" data-act="pl-ex-play" data-kind="prod-b">▶ Play Mix B${st.listenedB ? " ✓" : ""}</button>
        <button type="button" data-act="pl-prod-next">Next A/B scenario</button>
      </div>
      <div class="pl-choice-grid">${opts}</div>
      <div class="pl-ex-actions">
        <button type="button" class="primary" data-act="pl-ex-check" data-kind="production-ab">Check A/B identification</button>
      </div>`;
  }

  const feedbackHtml = checkResult
    ? `<div class="pl-ex-feedback ${checkResult.passed ? "is-pass" : "is-hint"}" role="status">
        <strong>${esc(checkResult.summary)}</strong>
        <p>${esc(checkResult.detail)}</p>
      </div>`
    : "";

  const hintHtml = showHint
    ? `<div class="pl-ex-hint"><strong>Hint:</strong> ${esc(spec.hint)}</div>`
    : "";

  return `<section class="panel pl-exercise-card" data-exercise-id="${esc(spec.id)}" data-exercise-kind="${esc(spec.kind)}" aria-label="${esc(spec.title)}">
    <div class="pl-ex-header">
      <div>
        <span class="pl-kicker">Interactive Practice · ${esc(spec.path)}</span>
        <h2>${esc(spec.title)}</h2>
      </div>
      <button type="button" data-act="pl-toggle-hint" aria-expanded="${showHint ? "true" : "false"}">${showHint ? "Hide hint" : "Show hint"}</button>
    </div>
    ${body}
    ${hintHtml}
    ${feedbackHtml}
    <div class="pl-ex-listen-q">
      <strong>Listening question:</strong> ${esc(spec.listeningQuestion)}
    </div>
  </section>`;
}

export function renderImportPreviewModal(preview: PracticeImportPreview): string {
  return `<div class="pl-preview-backdrop" role="dialog" aria-modal="true" aria-labelledby="pl-preview-title">
    <div class="pl-preview-modal">
      <h2 id="pl-preview-title">Preview practice import before changing your project</h2>
      <p>Your current project, recordings, and Songbook stay untouched if you cancel or choose a scratch project.</p>
      <dl class="pl-preview-dl">
        <dt>Lesson</dt><dd>${esc(preview.lessonTitle)}</dd>
        <dt>Progression</dt><dd><code>${esc(preview.progression)}</code> (${preview.chordCount} chords)</dd>
        <dt>Tempo &amp; Key</dt><dd>${preview.targetTempo} BPM · Key of ${esc(preview.targetKey)} (unchanged)</dd>
        <dt>Target Track</dt><dd>${esc(preview.targetTrackName)}</dd>
        <dt>Target Region</dt><dd>${esc(preview.targetRegionLabel)}</dd>
      </dl>
      <div class="pl-preview-actions">
        <button type="button" class="primary" data-act="pl-import-scratch" data-lesson="${esc(preview.lessonId)}">Create scratch project</button>
        <button type="button" data-act="pl-import-append" data-lesson="${esc(preview.lessonId)}">Append to selected section (1 Undo)</button>
        <button type="button" data-act="pl-import-cancel">Cancel</button>
      </div>
    </div>
  </div>`;
}

export function renderSavedLinksSection(
  lessonId: string,
  store: PracticeLabStore,
  knownProjects: readonly Project[],
  activeProject: Project,
): string {
  const items = store.links.filter((l) => l.lessonId === lessonId);
  if (items.length === 0) {
    return `<p class="hint">No saved project link for this lesson yet. Save your reflection, lyric, or current section below to reopen it after reload.</p>`;
  }
  return `<div class="pl-links-list">${items
    .map((item) => {
      const res = resolveProjectLinkStatus(item, knownProjects, activeProject);
      const badgeClass =
        res.status === "found"
          ? "is-ok"
          : res.status === "missing"
            ? "is-missing"
            : "is-warn";
      const relinkBtn =
        res.status === "missing" || res.status === "duplicated"
          ? `<button type="button" data-act="pl-relink" data-link-id="${esc(item.id)}">Re-link to current project</button>`
          : `<button type="button" data-act="pl-open-linked" data-link-id="${esc(item.id)}">Open in Studio</button>`;
      return `<article class="pl-link-item">
        <div class="pl-link-item__top">
          <strong>${esc(item.projectName)} · ${esc(item.sectionLabel)}</strong>
          <span class="pl-link-badge ${badgeClass}">${esc(res.status)}</span>
        </div>
        <small>${esc(res.note)}</small>
        ${item.reflection ? `<p>${esc(item.reflection.slice(0, 180))}</p>` : ""}
        <div class="pl-link-item__actions">${relinkBtn}</div>
      </article>`;
    })
    .join("")}</div>`;
}
