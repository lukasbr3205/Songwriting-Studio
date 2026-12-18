// Universal AI Smart Search Engine & Dynamic Tone Rig Synthesizer.
// 100% local-first, zero-API-key, zero-DOM-dependency search across all studio
// Tone & Rig Recipes, Instruments, Guided Lessons, Session Videos, and Gear Guide sections.

import { GUITAR_PRESETS } from "./guitarPresets.ts";
import { TONE_RECIPES, type ToneRecipe } from "./toneRecipes.ts";
import { lessons } from "../lessons.ts";
import { sessions, type SessionVideo } from "../curriculum/sessions.ts";
import { GUIDE_SECTIONS, type GuideSection } from "../guide.ts";
import {
  INSTRUMENT_CATALOG,
  type InstrumentMeta,
} from "../../audio/instrumentBank.ts";
import {
  AMP_MODELS,
  COMP_MODELS,
  type AmpModel,
  type CompModel,
} from "../../audio/ampRack.ts";
import { effectRanges, type Effects } from "../../storage/project.ts";

export type SearchCategoryFilter =
  | "all"
  | "recipe"
  | "instrument"
  | "lesson"
  | "session"
  | "guide";

export type SearchResultKind = Exclude<SearchCategoryFilter, "all">;

export type LessonEntry = (typeof lessons)[number];

export interface SearchResultItem {
  readonly id: string;
  readonly kind: SearchResultKind;
  readonly title: string;
  readonly subtitle: string;
  readonly description: string;
  readonly summary: string;
  readonly category: string;
  readonly badge: string;
  readonly tags: readonly string[];
  readonly score: number;
  readonly matchedTerms: readonly string[];

  // Tone recipe fields (flat for direct UI access + nested payload)
  readonly artist?: string;
  readonly domain?: string;
  readonly instrument?: string;
  readonly instrumentLabel?: string;
  readonly fx?: Effects;
  readonly whyItSoundsLikeIt?: string;
  readonly playingTip?: string;
  readonly progression?: string;
  readonly bpm?: number;
  readonly key?: string;
  readonly recipe?: ToneRecipe;

  // Instrument fields
  readonly instrumentId?: string;
  readonly instrumentMeta?: InstrumentMeta;

  // Lesson fields
  readonly level?: string;
  readonly goal?: string;
  readonly lesson?: LessonEntry;

  // Session fields
  readonly channel?: string;
  readonly teacher?: string;
  readonly duration?: string;
  readonly durationSeconds?: number;
  readonly session?: SessionVideo;

  // Guide fields
  readonly sectionId?: string;
  readonly anchor?: string;
  readonly guide?: GuideSection;
}

export interface SynthesizedRig {
  readonly title: string;
  readonly subtitle: string;
  readonly instrument: string;
  readonly instrumentLabel: string;
  readonly amp: AmpModel;
  readonly compModel: CompModel;
  readonly fx: Effects;
  readonly bpm?: number;
  readonly key?: string;
  readonly mode?: "major" | "minor";
  readonly progression?: string;
  readonly tags: readonly string[];
  readonly reasoning: string;
  readonly confidence: number;
}

export interface SmartSearchResponse {
  query: string;
  filter: SearchCategoryFilter;
  aiSuggestion: SynthesizedRig | null;
  matchedSong?: string;
  results: SearchResultItem[];
  counts: Record<SearchCategoryFilter, number>;
}

export interface SearchIndexInput {
  readonly recipes?: readonly ToneRecipe[];
  readonly instruments?: readonly InstrumentMeta[];
  readonly lessons?: readonly LessonEntry[];
  readonly sessions?: readonly SessionVideo[];
  readonly guideSections?: readonly GuideSection[];
}

export interface SmartSearchOptions extends SearchIndexInput {
  readonly filter?: SearchCategoryFilter;
  readonly limit?: number;
  readonly includeAiSuggestion?: boolean;
}

export const QUICK_SEARCH_PROMPTS: readonly string[] = [
  "John Mayer Gravity",
  "Falling by Harry Styles",
  "Radiohead Creep",
  "Billie Eilish Ocean Eyes",
  "Lo-Fi Chillhop Piano",
  "Fleetwood Mac Dreams",
  "Warm Jazz Hollowbody",
  "How does compression work?",
  "Fingerstyle Acoustic",
] as const;

// ---------------------------------------------------------------------------
// 1. Rich Musical Synonym & Intent Expansion
// ---------------------------------------------------------------------------

export const MUSICAL_SYNONYMS: Readonly<Record<string, readonly string[]>> = {
  // Iconic artist / song triggers
  gravity: ["john mayer", "strat", "clean-twin", "blues", "slow", "reverb"],
  mayer: ["john mayer", "strat", "clean-twin", "blues", "reverb", "guitar-clean"],
  creep: ["radiohead", "brit-stack", "crunch", "grunge", "guitar-crunch", "chorus"],
  dreams: ["fleetwood mac", "rhodes", "epiano", "bass", "warm", "vintage", "soft rock"],
  ocean: ["billie eilish", "pad", "shimmer", "reverb", "dreamy", "vocal", "piano-felt"],
  eilish: ["billie eilish", "pad", "shimmer", "reverb", "intimate", "sub", "vocal"],
  beatles: ["tweed-crunch", "vintage", "tape", "harmony", "motif", "guitar"],
  hendrix: ["strat", "tweed-crunch", "fuzz", "phaser", "blues", "rock"],
  gilmour: ["strat", "clean-twin", "delay", "reverb", "lead", "blues", "pink floyd"],
  floyd: ["strat", "clean-twin", "delay", "reverb", "ambient", "phaser", "pink floyd"],
  edge: ["delay", "clean-twin", "shimmer", "chorus", "u2", "guitar-clean"],
  tame: ["phaser", "chorus", "tape", "synth", "psychedelic", "lofi", "reverb"],
  impala: ["phaser", "chorus", "tape", "synth", "psychedelic", "lofi", "reverb"],
  bridgers: ["acoustic", "felt", "reverb", "indie", "folk", "sad", "intimate"],
  stevie: ["clavinet", "funk", "groove", "rhodes", "moog", "soul"],

  // Timbral & vibe descriptors
  warm: ["tube", "tape", "opto", "felt", "rhodes", "jazz", "analog", "low-mid"],
  warmth: ["tube", "tape", "opto", "felt", "rhodes", "jazz", "analog", "low-mid"],
  dreamy: ["shimmer", "chorus", "shoegaze", "reverb", "delay", "pad", "celesta"],
  ambient: ["shimmer", "chorus", "shoegaze", "reverb", "delay", "pad", "celesta"],
  ethereal: ["shimmer", "reverb", "delay", "pad-shimmer", "chorus", "celesta"],
  spacey: ["reverb", "delay", "phaser", "shimmer", "pad", "ambient"],
  lush: ["chorus", "reverb", "pad", "strings", "warm", "stereo"],
  crunch: ["tweed-crunch", "brit-stack", "overdrive", "drive", "lespaul", "tele", "rock"],
  crunchy: ["tweed-crunch", "brit-stack", "overdrive", "drive", "lespaul", "tele", "rock"],
  gritty: ["tweed-crunch", "brit-stack", "overdrive", "drive", "lespaul", "tele", "saturation"],
  rock: ["tweed-crunch", "brit-stack", "overdrive", "drive", "lespaul", "tele", "crunch"],
  heavy: ["brit-stack", "drive", "guitar-crunch", "bass-picked", "fet", "metal"],
  metal: ["brit-stack", "drive", "guitar-crunch", "bass-picked", "fet", "high-gain"],
  punk: ["brit-stack", "tweed-crunch", "drive", "bass-picked", "fast", "raw"],
  grunge: ["brit-stack", "drive", "chorus", "guitar-crunch", "raw"],
  funk: ["clavinet", "jbass", "slap", "fet", "strat", "moog", "stevie wonder"],
  funky: ["clavinet", "jbass", "slap", "fet", "strat", "moog", "groove"],
  groove: ["clavinet", "jbass", "slap", "fet", "strat", "moog", "stevie wonder", "rhythm"],
  lofi: ["tape", "lpf", "piano-lofi", "pad-lofi", "rhodes", "vibraphone", "chill"],
  "lo-fi": ["tape", "lpf", "piano-lofi", "pad-lofi", "rhodes", "vibraphone", "chill"],
  chill: ["tape", "lpf", "piano-lofi", "pad-lofi", "rhodes", "vibraphone", "lofi"],
  chillhop: ["lofi", "tape", "lpf", "piano-felt", "epiano", "rhodes", "chill"],
  dusty: ["tape", "lpf", "lofi", "vintage", "rhodes", "piano-felt"],
  vintage: ["tape", "tweed-crunch", "rhodes", "wurlitzer", "organ", "opto", "warm"],
  retro: ["synth", "chorus", "tape", "80s", "synthwave", "analog", "vintage"],
  "80s": ["synth", "synthwave", "chorus", "reverb", "pad", "pluck", "analog"],
  synthwave: ["synth", "80s", "chorus", "delay", "bass-sub", "pad", "analog"],
  vocal: ["opto", "hpf", "reverb", "takes", "comping", "pitch", "singing"],
  vocals: ["opto", "hpf", "reverb", "takes", "comping", "pitch", "singing"],
  singing: ["opto", "hpf", "reverb", "takes", "comping", "pitch", "vocal"],
  voice: ["opto", "hpf", "reverb", "takes", "comping", "pitch", "vocal"],
  sad: ["felt", "cello", "minor", "slow", "strings", "reverb", "ballad"],
  emotional: ["felt", "cello", "minor", "slow", "strings", "reverb", "ballad"],
  melancholy: ["felt", "cello", "minor", "slow", "strings", "reverb", "piano-felt"],
  ballad: ["felt", "cello", "minor", "slow", "strings", "reverb", "piano"],
  intimate: ["felt", "piano-felt", "guitar-nylon", "acoustic-preamp", "opto", "warm"],
  muddy: ["hpf", "eq", "low-mid", "cut", "rumble", "clarity"],
  boomy: ["hpf", "eq", "low-mid", "cut", "low", "rumble"],
  harsh: ["lpf", "eq", "presence", "high", "tape", "warm"],
  punchy: ["fet", "compression", "picked", "snappy", "transient", "tight"],
  tight: ["fet", "compression", "picked", "snappy", "muted", "guitar-muted"],
  snappy: ["fet", "compression", "clavinet", "picked", "guitar-clean", "transient"],
  clean: ["clean-twin", "guitar-clean", "glassy", "sparkle", "chime"],
  glassy: ["clean-twin", "strat", "guitar-clean", "presence", "reverb", "sparkle"],
  bright: ["presence", "high", "clean-twin", "guitar-12string", "acoustic"],
  dark: ["lpf", "guitar-jazz", "piano-felt", "warm", "mellow", "bass"],
  mellow: ["guitar-jazz", "guitar-nylon", "piano-felt", "rhodes", "opto", "warm"],
  blues: ["clean-twin", "tweed-crunch", "strat", "reverb", "tube", "guitar-clean"],
  bluesy: ["clean-twin", "tweed-crunch", "strat", "reverb", "tube", "blues"],
  jazz: ["guitar-jazz", "hollowbody", "bass-upright", "rhodes", "clean-twin", "warm"],
  jazzy: ["guitar-jazz", "hollowbody", "bass-upright", "rhodes", "clean-twin", "warm"],
  indie: ["chorus", "reverb", "tweed-crunch", "guitar-clean", "acoustic", "tape"],
  folk: ["guitar", "guitar-nylon", "guitar-12string", "acoustic-preamp", "fingerstyle", "warm"],
  country: ["tele", "clean-twin", "guitar", "compression", "delay", "bright"],
  shoegaze: ["reverb", "delay", "chorus", "drive", "brit-stack", "dreamy", "pad-shimmer"],
  soul: ["rhodes", "organ", "wurlitzer", "bass", "opto", "warm", "vintage"],
  rnb: ["rhodes", "epiano", "bass-sub", "pad", "reverb", "chorus", "warm"],
  cinematic: ["strings", "brass", "pad-shimmer", "reverb", "piano", "orchestral"],
  orchestral: ["strings", "brass", "cello", "reverb", "cinematic"],
  fingerstyle: ["guitar", "guitar-nylon", "acoustic-preamp", "opto", "picking", "acoustic"],
  fingerpicking: ["guitar", "guitar-nylon", "acoustic-preamp", "opto", "picking", "acoustic"],
  acoustic: ["guitar", "guitar-nylon", "guitar-12string", "acoustic-preamp", "woody"],
  strat: ["guitar-clean", "clean-twin", "single-coil", "blues", "glassy"],
  tele: ["guitar-clean", "tweed-crunch", "bright", "country", "twang"],
  lespaul: ["guitar-crunch", "brit-stack", "tweed-crunch", "humbucker", "thick"],
  hollowbody: ["guitar-jazz", "clean-twin", "jazz", "warm", "archtop"],
  rhodes: ["epiano", "warm", "chorus", "phaser", "soul", "lofi", "jazz"],
  wurli: ["wurlitzer", "epiano", "tremolo", "vintage", "rock", "soul"],
  b3: ["organ", "hammond", "rotary", "soul", "gospel", "rock"],
  hammond: ["organ", "rotary", "soul", "gospel", "rock"],
  moog: ["synth", "synth-lead", "bass-sub", "analog", "funk"],
  "808": ["bass-sub", "sub", "hip-hop", "trap", "low"],
  sub: ["bass-sub", "808", "low", "deep"],
  echo: ["delay", "delayTime", "delayFeedback", "space", "ambient"],
  swirl: ["phaser", "chorus", "modulation", "psychedelic", "wide"],
  wide: ["chorus", "reverb", "stereo", "pad", "guitar-12string"],
  compress: ["compressor", "compression", "opto", "fet", "vca", "dynamics"],
  compression: ["compressor", "opto", "fet", "vca", "dynamics", "threshold", "ratio"],
  compressor: ["compression", "opto", "fet", "vca", "dynamics", "threshold", "ratio"],
  eq: ["hpf", "lpf", "low", "mid", "high", "presence", "frequency"],
  distortion: ["drive", "overdrive", "saturation", "brit-stack", "tweed-crunch", "amp"],
  overdrive: ["drive", "saturation", "tweed-crunch", "brit-stack", "tube", "crunch"],
  saturation: ["tape", "drive", "tube", "warm", "overdrive"],
  chords: ["harmony", "progression", "voicing", "cadence"],
  melody: ["motif", "contour", "hook", "singing", "interval"],
  lyrics: ["rhyme", "hook", "story", "verse", "chorus"],
  mix: ["eq", "compressor", "reverb", "hpf", "limiter", "balance"],
  mixing: ["eq", "compressor", "reverb", "hpf", "limiter", "balance"],
  vox: ["vox-chime", "ac30", "chime", "britpop", "jangle", "guitar"],
  ac30: ["vox-chime", "vox", "chime", "britpop", "jangle", "2x12"],
  recto: ["recto-modern", "4x12-v30", "high-gain", "metal", "chug"],
  rectifier: ["recto-modern", "4x12-v30", "high-gain", "metal", "chug"],
  dumble: ["dumble-smooth", "boutique", "overdrive", "mayer", "smooth", "blues"],
  jc120: ["jazz-chorus", "clean", "chorus", "80s", "smiths", "prince"],
  klon: ["klon-clean", "overdrive", "transparent", "drive", "boost"],
  octavia: ["octave", "fuzz", "hendrix", "psychedelic"],
  spring: ["reverb", "surf", "blues", "vintage", "clean-twin"],
  plate: ["reverb", "studio", "vocal", "classic", "bright"],
  shimmer: ["reverb", "ambient", "dreamy", "pad", "ethereal"],
};

// ---------------------------------------------------------------------------
// 2. Text Normalization, Tokenization & Fuzzy Matching
// ---------------------------------------------------------------------------

const STOPWORDS = new Set([
  "a",
  "an",
  "the",
  "and",
  "or",
  "but",
  "for",
  "with",
  "without",
  "to",
  "of",
  "in",
  "on",
  "at",
  "by",
  "from",
  "as",
  "is",
  "are",
  "was",
  "be",
  "do",
  "does",
  "did",
  "can",
  "could",
  "should",
  "would",
  "my",
  "your",
  "me",
  "i",
  "we",
  "it",
  "this",
  "that",
  "song",
  "track",
  "sound",
  "tone",
  "style",
  "vibe",
  "like",
  "get",
  "make",
  "use",
  "using",
  "need",
  "want",
  "best",
  "good",
  "nice",
]);

const LEARNING_INTENT_WORDS = new Set([
  "how",
  "what",
  "why",
  "when",
  "where",
  "explain",
  "learn",
  "tutorial",
  "lesson",
  "practice",
  "guide",
  "work",
  "works",
  "working",
  "fix",
  "tip",
  "tips",
  "meaning",
  "difference",
  "between",
]);

function normalizeText(raw: string): string {
  return raw
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/lo[\s-]+fi/g, "lofi")
    .replace(/r&b/g, "rnb")
    .replace(/\bac[\s/]+dc\b/g, "acdc")
    .replace(/['’`]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(raw: string): string[] {
  const norm = normalizeText(raw);
  if (!norm) return [];
  return norm.split(/[\s-]+/).filter(Boolean);
}

function uniqueStrings(list: readonly string[]): string[] {
  return Array.from(new Set(list.filter(Boolean)));
}

/** Fast bounded Levenshtein distance (returns maxDist + 1 if exceeded). */
function boundedEditDistance(a: string, b: string, maxDist: number): number {
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > maxDist) return maxDist + 1;
  if (a === b) return 0;

  let prev = new Array<number>(lb + 1);
  let curr = new Array<number>(lb + 1);
  for (let j = 0; j <= lb; j++) prev[j] = j;

  for (let i = 1; i <= la; i++) {
    curr[0] = i;
    let rowMin = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= lb; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      const val = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      curr[j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }
  return prev[lb];
}

interface QueryAnalysis {
  raw: string;
  normalized: string;
  allTokens: string[];
  meaningfulTokens: string[];
  synonymTokens: string[];
  hasLearningIntent: boolean;
  isPureQuestion: boolean;
}

function analyzeQuery(raw: string): QueryAnalysis {
  // Bound fuzzy work on pasted paragraphs. Keep the original query for display.
  const allTokens = tokenize(raw.slice(0, 512)).slice(0, 32);
  const normalized = allTokens.join(" ");
  const meaningful = allTokens.filter((t) => !STOPWORDS.has(t) && t.length > 0);
  const meaningfulTokens = uniqueStrings(
    meaningful.length > 0 ? meaningful : allTokens,
  );

  const expanded: string[] = [];
  for (const tok of meaningfulTokens) {
    const direct = MUSICAL_SYNONYMS[tok];
    if (Object.hasOwn(MUSICAL_SYNONYMS, tok)) {
      for (const phrase of direct) {
        expanded.push(...tokenize(phrase));
      }
    }
  }
  if (Object.hasOwn(MUSICAL_SYNONYMS, normalized)) {
    for (const phrase of MUSICAL_SYNONYMS[normalized]) {
      expanded.push(...tokenize(phrase));
    }
  }

  const directSet = new Set(meaningfulTokens);
  const synonymTokens = uniqueStrings(
    expanded.filter((t) => !directSet.has(t) && !STOPWORDS.has(t) && t.length >= 2),
  );

  const hasLearningIntent =
    raw.trim().endsWith("?") ||
    allTokens.some((t) => LEARNING_INTENT_WORDS.has(t));

  const startsWithQuestion =
    /^(how|what|why|when|where|explain|can you explain)\b/.test(normalized);
  const isPureQuestion = startsWithQuestion || raw.trim().endsWith("?");

  return {
    raw,
    normalized,
    allTokens,
    meaningfulTokens,
    synonymTokens,
    hasLearningIntent,
    isPureQuestion,
  };
}

// ---------------------------------------------------------------------------
// 3. Domain Scoring Engine
// ---------------------------------------------------------------------------

interface SearchDocument {
  readonly item: Omit<SearchResultItem, "score" | "matchedTerms">;
  readonly primaryText: string;
  readonly primaryTokens: readonly string[];
  readonly secondaryText: string;
  readonly secondaryTokens: readonly string[];
  readonly bodyText: string;
  readonly bodyTokens: readonly string[];
  readonly exactAliases: readonly string[];
  readonly references?: readonly { display: string; words: string[]; artist: string[] }[];
}

function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function instrumentLabelMap(
  instruments: readonly InstrumentMeta[],
): Map<string, InstrumentMeta> {
  return new Map(instruments.map((inst) => [inst.id, inst]));
}

function deriveInstrumentTags(meta: InstrumentMeta): string[] {
  const tags = [meta.category.toLowerCase(), ...tokenize(meta.id), ...tokenize(meta.label)];
  if (meta.isDrum) tags.push("drums", "percussion", "beat", "kit");
  return uniqueStrings(tags);
}

function buildRecipeDocument(
  recipe: ToneRecipe,
  instMap: Map<string, InstrumentMeta>,
): SearchDocument {
  const artist = recipe.artist.trim();
  const displayTitle = recipe.title.trim() || recipe.id;
  const domain = recipe.domain;
  const instId = recipe.instrument;
  const instMeta = instMap.get(instId);
  const instLabel = instMeta?.label ?? instId;
  const description = recipe.whyItSoundsLikeIt;
  const tags = uniqueStrings([
    ...recipe.tags,
    domain.toLowerCase(),
    instId,
    ...(recipe.fx.amp && recipe.fx.amp !== "off" ? [recipe.fx.amp] : []),
    ...(recipe.fx.compModel ? [recipe.fx.compModel] : []),
  ]);

  const subtitleParts = [
    artist || domain,
    instLabel,
    recipe.bpm ? `${recipe.bpm} BPM` : "",
  ].filter(Boolean);

  const primaryRaw = `${artist} ${displayTitle} ${recipe.songOrStyle}`;
  const secondaryRaw = `${domain} ${instLabel} ${instId} ${tags.join(" ")} ${recipe.key ?? ""}`;
  const bodyRaw = `${description} ${recipe.playingTip} ${recipe.progression ?? ""}`;

  const exactAliases = uniqueStrings(
    [
      normalizeText(displayTitle),
      normalizeText(recipe.songOrStyle),
      artist ? normalizeText(`${artist} ${recipe.songOrStyle}`) : "",
      artist ? normalizeText(artist) : "",
    ].filter(Boolean),
  );

  // Legacy entries may contain two song names plus a tone description.
  const titles = recipe.songOrStyle.split(/\s*\(/)[0].split(/\s+\/\s+/);
  // Parenthetical words may be part of the actual song title.
  if (recipe.songOrStyle.includes("(")) titles.push(recipe.songOrStyle);
  if (recipe.id === "nirvana-grunge-crunch") titles.push("Smells Like Teen Spirit");
  if (artist === "Arctic Monkeys" && titles.includes("AM")) titles.push("Do I Wanna Know");
  const references = titles.map(title => ({
    display: artist + " · " + title.trim(),
    words: tokenize(title),
    artist: tokenize(artist).filter(t=>t!=="the"),
  }));
  return {
    references,
    item: {
      id: `recipe:${recipe.id}`,
      kind: "recipe",
      title: displayTitle,
      subtitle: subtitleParts.join(" · "),
      description,
      summary: description,
      category: domain,
      badge: "Tone Rig",
      tags,
      artist: artist || undefined,
      domain,
      instrument: instId,
      instrumentLabel: instLabel,
      fx: recipe.fx,
      whyItSoundsLikeIt: recipe.whyItSoundsLikeIt,
      playingTip: recipe.playingTip,
      progression: recipe.progression,
      bpm: recipe.bpm,
      key: recipe.key,
      recipe,
    },
    primaryText: normalizeText(primaryRaw),
    primaryTokens: uniqueStrings(tokenize(primaryRaw)),
    secondaryText: normalizeText(secondaryRaw),
    secondaryTokens: uniqueStrings(tokenize(secondaryRaw)),
    bodyText: normalizeText(bodyRaw),
    bodyTokens: uniqueStrings(tokenize(bodyRaw)),
    exactAliases,
  };
}

function buildInstrumentDocument(meta: InstrumentMeta): SearchDocument {
  const tags = deriveInstrumentTags(meta);
  const primaryRaw = `${meta.label} ${meta.id}`;
  const secondaryRaw = `${meta.category} ${tags.join(" ")}`;
  const bodyRaw = meta.description;

  return {
    item: {
      id: `instrument:${meta.id}`,
      kind: "instrument",
      title: meta.label,
      subtitle: `${meta.category} · Studio Instrument`,
      description: meta.description,
      summary: meta.description,
      category: meta.category,
      badge: meta.category,
      tags,
      instrument: meta.id,
      instrumentId: meta.id,
      instrumentLabel: meta.label,
      instrumentMeta: meta,
    },
    primaryText: normalizeText(primaryRaw),
    primaryTokens: uniqueStrings(tokenize(primaryRaw)),
    secondaryText: normalizeText(secondaryRaw),
    secondaryTokens: uniqueStrings(tokenize(secondaryRaw)),
    bodyText: normalizeText(bodyRaw),
    bodyTokens: uniqueStrings(tokenize(bodyRaw)),
    exactAliases: uniqueStrings([normalizeText(meta.label), normalizeText(meta.id)]),
  };
}

function buildLessonDocument(lesson: LessonEntry): SearchDocument {
  const tags = uniqueStrings([
    lesson.category.toLowerCase(),
    lesson.level.toLowerCase(),
    "lesson",
    ...tokenize(lesson.title).slice(0, 4),
  ]);
  const primaryRaw = `${lesson.title} ${lesson.category}`;
  const secondaryRaw = `${lesson.level} ${lesson.goal} ${lesson.progression}`;
  const bodyRaw = `${lesson.explanation} ${lesson.deliverable} ${lesson.challenge}`;

  return {
    item: {
      id: `lesson:${lesson.id}`,
      kind: "lesson",
      title: lesson.title,
      subtitle: `${lesson.category} · ${lesson.level}`,
      description: lesson.goal,
      summary: lesson.explanation,
      category: lesson.category,
      badge: `${lesson.level} Lesson`,
      tags,
      level: lesson.level,
      goal: lesson.goal,
      progression: lesson.progression,
      lesson,
    },
    primaryText: normalizeText(primaryRaw),
    primaryTokens: uniqueStrings(tokenize(primaryRaw)),
    secondaryText: normalizeText(secondaryRaw),
    secondaryTokens: uniqueStrings(tokenize(secondaryRaw)),
    bodyText: normalizeText(bodyRaw),
    bodyTokens: uniqueStrings(tokenize(bodyRaw)),
    exactAliases: [normalizeText(lesson.title)],
  };
}

function buildSessionDocument(session: SessionVideo): SearchDocument {
  const duration = formatDuration(session.seconds);
  const tags = uniqueStrings([
    session.category.toLowerCase(),
    "session",
    "video",
    ...tokenize(session.topic).slice(0, 5),
  ]);
  const primaryRaw = `${session.topic} ${session.title}`;
  const secondaryRaw = `${session.teacher} ${session.category} ${session.lesson}`;
  const bodyRaw = `${session.listen} ${session.practice}`;

  return {
    item: {
      id: `session:${session.id}`,
      kind: "session",
      title: session.topic,
      subtitle: `${session.teacher} · ${duration}`,
      description: session.title,
      summary: session.listen,
      category: session.category,
      badge: "Session Video",
      tags,
      channel: session.teacher,
      teacher: session.teacher,
      duration,
      durationSeconds: session.seconds,
      session,
    },
    primaryText: normalizeText(primaryRaw),
    primaryTokens: uniqueStrings(tokenize(primaryRaw)),
    secondaryText: normalizeText(secondaryRaw),
    secondaryTokens: uniqueStrings(tokenize(secondaryRaw)),
    bodyText: normalizeText(bodyRaw),
    bodyTokens: uniqueStrings(tokenize(bodyRaw)),
    exactAliases: uniqueStrings([
      normalizeText(session.topic),
      normalizeText(session.title),
    ]),
  };
}

function buildGuideDocument(section: GuideSection): SearchDocument {
  const controlNames = section.controls.map((c) => c.name);
  const controlDescs = section.controls.map((c) => `${c.name} ${c.description}`).join(" ");
  const tags = uniqueStrings([
    section.category.toLowerCase(),
    "guide",
    ...tokenize(section.id),
    ...controlNames.flatMap((n) => tokenize(n)).slice(0, 8),
  ]);
  const primaryRaw = `${section.title} ${section.id}`;
  const secondaryRaw = `${section.category} ${section.plainEnglish} ${controlNames.join(" ")}`;
  const bodyRaw = `${section.whatItDoes} ${section.whenToUse} ${section.safeStartingSettings} ${section.proTip} ${controlDescs}`;

  return {
    item: {
      id: `guide:${section.id}`,
      kind: "guide",
      title: section.title,
      subtitle: `${section.category} · Gear & FX Guide`,
      description: section.plainEnglish,
      summary: section.whatItDoes,
      category: section.category,
      badge: "Gear Guide",
      tags,
      sectionId: section.id,
      anchor: section.id,
      guide: section,
    },
    primaryText: normalizeText(primaryRaw),
    primaryTokens: uniqueStrings(tokenize(primaryRaw)),
    secondaryText: normalizeText(secondaryRaw),
    secondaryTokens: uniqueStrings(tokenize(secondaryRaw)),
    bodyText: normalizeText(bodyRaw),
    bodyTokens: uniqueStrings(tokenize(bodyRaw)),
    exactAliases: uniqueStrings([normalizeText(section.title), normalizeText(section.id)]),
  };
}

function scoreTokenAgainstDoc(
  token: string,
  doc: SearchDocument,
  allowFuzzy: boolean,
): number {
  if (doc.primaryTokens.includes(token)) return 34;
  if (doc.primaryTokens.some((pt) => pt.startsWith(token) && token.length >= 2)) {
    return 24;
  }
  if (token.length >= 5 && doc.primaryText.includes(token)) return 16;

  if (doc.secondaryTokens.includes(token)) return 20;
  if (doc.secondaryTokens.some((st) => st.startsWith(token) && token.length >= 2)) {
    return 14;
  }
  if (token.length >= 5 && doc.secondaryText.includes(token)) return 10;

  if (doc.bodyTokens.includes(token)) return 10;
  if (doc.bodyTokens.some((bt) => bt.startsWith(token) && token.length >= 3)) {
    return 7;
  }

  if (allowFuzzy && token.length >= 5) {
    const maxDist = token.length >= 9 ? 2 : 1;
    for (const pt of doc.primaryTokens) {
      if (pt.length >= 4 && boundedEditDistance(token, pt, maxDist) <= maxDist) {
        return 16;
      }
    }
    for (const st of doc.secondaryTokens) {
      if (st.length >= 4 && boundedEditDistance(token, st, maxDist) <= maxDist) {
        return 10;
      }
    }
  }

  return 0;
}

function scoreDocument(
  doc: SearchDocument,
  qa: QueryAnalysis,
): { score: number; matchedTerms: string[] } {
  let score = 0;
  const matchedTerms: string[] = [];

  if (qa.normalized.length >= 3) {
    if (doc.exactAliases.includes(qa.normalized)) {
      score += doc.item.kind === "recipe" ? 160 : 125;
    } else if (doc.primaryText.includes(qa.normalized)) {
      score += doc.item.kind === "recipe" ? 120 : 90;
    } else if (doc.secondaryText.includes(qa.normalized)) {
      score += 45;
    } else if (doc.bodyText.includes(qa.normalized)) {
      score += 24;
    }
  }

  let directHits = 0;
  let primaryHits = 0;
  for (const tok of qa.meaningfulTokens) {
    const tokScore = scoreTokenAgainstDoc(tok, doc, true);
    if (tokScore > 0) {
      score += tokScore;
      directHits++;
      matchedTerms.push(tok);
      if (tokScore >= 16) primaryHits++;
    }
  }

  if (qa.meaningfulTokens.length >= 2 && directHits === qa.meaningfulTokens.length) {
    score += doc.item.kind === "recipe" ? 75 : 55;
    if (primaryHits === qa.meaningfulTokens.length) {
      score += doc.item.kind === "recipe" ? 50 : 30;
    }
  } else if (qa.meaningfulTokens.length >= 3 && directHits >= qa.meaningfulTokens.length - 1) {
    score += 22;
  }

  // Expanded terms should break ties, not send a query for an artist to
  // every instrument that happens to use a little reverb.
  if (!directHits && !score && doc.item.kind!=="session") return { score: 0, matchedTerms: [] };
  let synonymScore = 0;
  for (const syn of qa.synonymTokens) {
    const s = scoreTokenAgainstDoc(syn, doc, false);
    if (s > 0) {
      synonymScore += s * 0.4;
      if (matchedTerms.length < 8) matchedTerms.push(syn);
    }
  }
  score += Math.min(synonymScore, 22);

  if (score <= 0) return { score: 0, matchedTerms: [] };

  const voice = qa.meaningfulTokens.some(t=>/^(voice|vocal|vocals|singing)$/.test(t));
  if (voice && doc.item.domain === "Vocal") score += 65;
  if (qa.meaningfulTokens.includes("guitar") && doc.item.domain === "Guitar") score += 32;
  if (qa.hasLearningIntent) {
    if (doc.item.kind === "guide") score += 28;
    else if (doc.item.kind === "lesson") score += 20;
    else if (doc.item.kind === "session") score += 10;
  } else if (doc.item.kind === "recipe" && primaryHits >= 1) {
    score += 12;
  }

  return {
    score: Math.round(score * 10) / 10,
    matchedTerms: uniqueStrings(matchedTerms),
  };
}

// ---------------------------------------------------------------------------
// 4. Dynamic AI Rig Synthesizer (`synthesizeCustomRig`)
// ---------------------------------------------------------------------------

function clampFxValue<K extends keyof typeof effectRanges>(
  key: K,
  value: number,
): number {
  const [min, max] = effectRanges[key];
  const clamped = Math.min(max, Math.max(min, value));
  return Math.round(clamped * 1000) / 1000;
}

function clampEffects(raw: Effects): Effects {
  const out: Effects = {};
  if (raw.amp !== undefined) out.amp = raw.amp;
  if (raw.cabModel !== undefined) out.cabModel = raw.cabModel;
  if (raw.driveModel !== undefined) out.driveModel = raw.driveModel;
  if (raw.fuzzModel !== undefined) out.fuzzModel = raw.fuzzModel;
  if (raw.delayModel !== undefined) out.delayModel = raw.delayModel;
  if (raw.reverbModel !== undefined) out.reverbModel = raw.reverbModel;
  if (raw.compModel !== undefined) out.compModel = raw.compModel;
  if (raw.limiter !== undefined) out.limiter = raw.limiter;

  for (const key of Object.keys(effectRanges) as (keyof typeof effectRanges)[]) {
    const val = raw[key];
    if (typeof val === "number" && Number.isFinite(val)) {
      out[key] = clampFxValue(key, val);
    }
  }
  return out;
}

function pickAvailableInstrument(
  candidates: readonly string[],
  availableIds: Set<string>,
  fallback: string,
): string {
  for (const id of candidates) {
    if (availableIds.has(id)) return id;
  }
  return availableIds.has(fallback) ? fallback : Array.from(availableIds)[0] ?? "piano";
}

function hasAny(text: string, tokens: Set<string>, words: readonly string[]): boolean {
  for (const w of words) {
    if (w.includes(" ")) {
      if (text.includes(w)) return true;
    } else if (tokens.has(w)) {
      return true;
    }
  }
  return false;
}

function getAmpLabel(amp: AmpModel): string {
  return AMP_MODELS.find((m) => m.id === amp)?.label ?? amp;
}

function getCompLabel(comp: CompModel): string {
  return COMP_MODELS.find((m) => m.id === comp)?.label ?? comp;
}

// Read amp dials before classifying the instrument. In “bass 4 mids 6”
// bass means a tone control, while “bass guitar” still names an instrument.
function toneInput(query:string) {
  const raw=query.slice(0,512).toLowerCase().replace(/\s+/g," ");
  const eq:Partial<Record<"low"|"mid"|"high"|"presence",number>>={};
  const controls=[...raw.matchAll(/\b(bass|low|mids?|middle|treble|high|presence)\b[\s:=]*(?:at |to )?([+-]?\d{1,3}(?:\.\d+)?)\b(?!\s*(?:ms|bpm|hz)\b)(?:\s*(db|%|\/10))?/g)];
  const ampScale=controls.length>=2 && controls.every(([, ,value,unit])=>
    (!unit || unit==="/10") && !/^[+-]/.test(value) && Number(value)<=10);
  let cues=raw;
  for(const [phrase,name,value,unit] of controls){
    const key=name==="bass"||name==="low"?"low":name==="treble"||name==="high"?"high":name==="presence"?"presence":"mid";
    const n=Number(value);
    eq[key]=clampFxValue(key,ampScale || unit==="/10" ? (n-5)*2.4 : unit==="%" ? (n-50)*.24 : n);
    cues=cues.replace(phrase," ");
  }
  const bypass=new Set<string>();
  const block="(?:noise gate|delay mix|gate|fuzz|overdrive|drive|distortion|crunch|delay|echo|chorus|phaser|flanger|tremolo|wah|boost|reverb|tape|compression|compressor|amp)";
  const off=new RegExp("\\b(?:no|without) (?:any )?("+block+"(?:(?:, | and | or )"+block+")*)\\b|\\b("+block+") off\\b","g");
  cues=cues.replace(off,(_,a,b)=>{
    for(const name of (a||b).split(/, | and | or /)) bypass.add(name);
    return " ";
  });
  return {raw,eq,ampScale,bypass,cues:cues.replace(/\b(djent|metalcore|deathcore)\b/g,"metal")};
}

export function synthesizeCustomRig(
  query: string,
  instruments: readonly InstrumentMeta[] = INSTRUMENT_CATALOG,
): SynthesizedRig | null {
  if (!query.trim()) return null;
  const {raw:input,eq,ampScale,bypass,cues}=toneInput(query);
  const qa = analyzeQuery(cues);

  const text = qa.normalized;
  const tokSet = new Set(qa.allTokens);
  const vocal = requestedDomain(qa.allTokens)==="Vocal";
  const guitarWords = hasAny(text,tokSet,[
    "guitar","guitars","strat","stratocaster","tele","telecaster","les paul","amp","amps","pedal",
    "pedals","amplifier","tube screamer","klon","tweed","twin","high gain","marshall","plexi",
    "humbucker","dumble","muff","tube drive","fuzz","overdrive","wah","rig","pedalboard",
    "vox","ac30","ac15","recto","rectifier","5150","jc120","jc 120","jazz chorus","octavia","rat","v30","4x12","2x12","1x12",
  ]);
  const availIds = new Set(instruments.map((i) => i.id));
  const instMap = instrumentLabelMap(instruments);

  // Detect instrument cues
  const wantsAcoustic = hasAny(text, tokSet, [
    "acoustic",
    "folk",
    "fingerstyle",
    "fingerpicking",
    "strum",
    "strumming",
    "campfire",
    "unplugged",
    "singer songwriter",
  ]);
  const wantsNylon = hasAny(text, tokSet, ["nylon", "classical", "bossa", "spanish"]);
  const wants12String = hasAny(text, tokSet, ["12 string", "12-string", "twelve string", "jangle"]);
  const wantsJazzGuitar = hasAny(text, tokSet, ["hollowbody", "archtop", "jazz guitar"]);
  const wantsCrunchGuitar = hasAny(text, tokSet, [
    "crunch",
    "crunchy",
    "overdrive",
    "distortion",
    "rock",
    "grunge",
    "punk",
    "metal",
    "les paul",
    "lespaul",
    "heavy",
    "brit",
    "marshall",
    "creep",
    "radiohead",
  ]);
  const wantsMutedGuitar = hasAny(text, tokSet, ["palm mute", "muted", "chug"]);
  const wantsExplicitElectric = hasAny(text, tokSet, [
    "strat",
    "tele",
    "electric guitar",
    "clean guitar",
    "stratocaster",
    "telecaster",
    "gravity",
    "mayer",
    "john mayer",
    "lead guitar",
    "shoegaze",
    "twang",
    "gilmour",
    "hendrix",
    "u2",
    "edge",
  ]);
  const wantsCleanGuitar =
    wantsExplicitElectric || guitarWords ||
    hasAny(text, tokSet, ["guitar", "blues", "bluesy", "country"]);

  const wantsFeltPiano = hasAny(text, tokSet, [
    "felt",
    "upright",
    "intimate piano",
    "lofi piano",
    "chillhop",
    "sad piano",
    "emotional piano",
    "billie",
    "bridgers",
  ]);
  const wantsRhodes = hasAny(text, tokSet, ["rhodes", "epiano", "electric piano", "tine", "dreams", "fleetwood"]);
  const wantsWurlitzer = hasAny(text, tokSet, ["wurlitzer", "wurli", "reed"]);
  const wantsOrgan = hasAny(text, tokSet, ["organ", "hammond", "b3", "gospel", "rotary"]);
  const wantsClavinet = hasAny(text, tokSet, ["clavinet", "clav", "stevie"]);
  const explicitPiano = hasAny(text,tokSet,["piano","grand","keyboard","keys","rhodes","epiano","wurli","wurlitzer"]);
  const wantsPiano = explicitPiano || tokSet.has("ballad");

  const wantsSynthLead = hasAny(text, tokSet, ["synth lead", "mono lead", "moog lead"]);
  const wantsSynthPluck = hasAny(text, tokSet, ["pluck", "arp", "arpeggio"]);
  const wantsShimmerPad = hasAny(text, tokSet, ["shimmer", "ethereal", "ocean eyes", "ambient pad"]);
  const wantsPad = hasAny(text, tokSet, ["pad", "ambient", "atmosphere", "atmospheric", "wash"]);
  const wantsSynth = hasAny(text, tokSet, ["synth", "synthwave", "80s", "retro", "analog", "electronic", "cyberpunk", "tame impala"]);

  const wantsSubBass = hasAny(text, tokSet, ["808", "sub", "sub bass", "trap", "hip hop", "hiphop"]);
  const wantsUprightBass = hasAny(text, tokSet, ["upright bass", "double bass", "acoustic bass", "jazz bass"]);
  const wantsPickedBass = hasAny(text, tokSet, ["picked bass", "pick bass", "rock bass", "punk bass"]);
  const wantsBass = hasAny(text, tokSet, ["bass", "jbass", "pbass", "slap", "svt", "low end"]);

  const wantsStrings = hasAny(text, tokSet, ["strings", "cello", "violin", "orchestral", "cinematic", "symphonic"]);
  const wantsBrass = hasAny(text, tokSet, ["brass", "horn", "horns", "trumpet", "sax"]);
  const wantsDrums = hasAny(text, tokSet, ["drums", "drum", "kit", "beat", "snare", "kick"]);

  // Detect tone, vibe, genre & FX cues
  const isWarm = hasAny(text, tokSet, ["warm", "warmth", "vintage", "analog", "tube", "mellow", "smooth", "cozy", "woody"]);
  const isDreamy = hasAny(text, tokSet, ["dreamy", "ambient", "ethereal", "shimmer", "shoegaze", "spacey", "lush", "floating", "atmospheric", "ocean"]);
  const isLofi = hasAny(text, tokSet, ["lofi", "chill", "chillhop", "dusty", "tape", "nostalgic", "bedroom"]);
  const isPunchy = hasAny(text, tokSet, ["punchy", "tight", "snappy", "funk", "funky", "groove", "slap", "aggressive"]);
  const isGritty = hasAny(text, tokSet, ["crunch", "crunchy", "gritty", "overdrive", "distortion", "fuzz", "rock", "heavy", "metal", "punk", "grunge", "raw", "dirty"]);
  const isBright = hasAny(text, tokSet, ["bright", "glassy", "sparkle", "sparkling", "chime", "chimey", "crisp", "shiny", "twang"]);
  const isDark = hasAny(text, tokSet, ["dark", "moody", "deep", "sub", "smoky"]);
  const isSad = hasAny(text, tokSet, ["sad", "emotional", "melancholy", "heartbreak", "lonely", "ballad", "intimate"]);
  const isBlues = hasAny(text, tokSet, ["blues", "bluesy", "gravity", "mayer", "soul", "soulful"]);
  const isJazz = hasAny(text, tokSet, ["jazz", "jazzy", "neo soul", "hollowbody", "bossa", "swing"]);
  const isIndieFolk = hasAny(text, tokSet, ["indie", "folk", "singer songwriter", "acoustic"]);
  const is80s = hasAny(text, tokSet, ["80s", "synthwave", "retrowave", "new wave", "retro"]);
  const isFunk = hasAny(text, tokSet, ["funk", "funky", "groove", "disco", "stevie"]);
  const isLead = hasAny(text, tokSet, ["lead", "solo", "melody"]);
  const isMudFix = hasAny(text, tokSet, ["muddy", "boomy", "rumble", "clean up"]);

  const wantsChorus = hasAny(text, tokSet, ["chorus", "wide", "stereo", "80s", "dreamy", "shoegaze"]);
  const wantsPhaser = hasAny(text, tokSet, ["phaser", "swirl", "psychedelic", "tame impala"]);
  const wantsDelay = hasAny(text, tokSet, ["delay", "echo", "edge", "gilmour", "ambient", "dreamy", "lead", "solo"]);
  const wantsReverb = hasAny(text, tokSet, ["reverb", "space", "room", "hall", "plate", "dreamy", "ambient", "ballad", "sad", "gravity"]);

  const hasInstrumentCue =
    wantsAcoustic || wantsNylon || wants12String || wantsJazzGuitar || wantsCrunchGuitar ||
    wantsMutedGuitar || wantsCleanGuitar || wantsFeltPiano || wantsRhodes || wantsWurlitzer ||
    wantsOrgan || wantsClavinet || wantsPiano || wantsSynthLead || wantsSynthPluck ||
    wantsShimmerPad || wantsPad || wantsSynth || wantsSubBass || wantsUprightBass ||
    wantsPickedBass || wantsBass || wantsStrings || wantsBrass || wantsDrums;

  const hasVibeCue =
    isWarm || isDreamy || isLofi || isPunchy || isGritty || isBright || isDark ||
    isSad || isBlues || isJazz || isIndieFolk || is80s || isFunk || isMudFix;

  const hasFxCue = wantsChorus || wantsPhaser || wantsDelay || wantsReverb ||
    hasAny(text,tokSet,["compressor","compression","vca","fet","opto","eq","boost","gate","flanger","tremolo"]);
  const named = instruments.find(i=>normalizeText(i.label)===text || (i.id!=="guitar" && normalizeText(i.id)===text));

  // 1. Choose Instrument
  let instrumentId: string;
  let family: "vocal" | "guitar-electric" | "guitar-acoustic" | "keys" | "synth" | "bass" | "orchestral" | "drums";

  if (vocal) {
    family = "vocal";
    instrumentId = "audio";
  } else if (explicitPiano && !tokSet.has("guitar") && !tokSet.has("bass")) {
    family = "keys";
    const voice=wantsWurlitzer ? "wurlitzer" : wantsRhodes ? "epiano" :
      isLofi ? "piano-lofi" : wantsFeltPiano || isSad || isWarm ? "piano-felt" : "piano";
    instrumentId = pickAvailableInstrument([voice, "piano", "piano-felt"],availIds,"piano");
  } else if (wantsBass || (wantsSubBass && !guitarWords) || wantsUprightBass || wantsPickedBass) {
    family = "bass";
    if (wantsSubBass || is80s || wantsSynth) {
      instrumentId = pickAvailableInstrument(["bass-moog", "bass-synth", "bass-sub", "bass"], availIds, "bass-sub");
    } else if (wantsUprightBass || isJazz) {
      instrumentId = pickAvailableInstrument(["bass-upright", "bass"], availIds, "bass-upright");
    } else if (wantsPickedBass || isGritty || isPunchy) {
      instrumentId = pickAvailableInstrument(["bass-picked", "bass-jbass", "bass"], availIds, "bass-picked");
    } else {
      instrumentId = pickAvailableInstrument(["bass-jbass", "bass"], availIds, "bass");
    }
  } else if (wantsDrums) {
    family = "drums";
    instrumentId = pickAvailableInstrument(["drums"], availIds, "drums");
  } else if (wantsNylon) {
    family = "guitar-acoustic";
    instrumentId = pickAvailableInstrument(["guitar-nylon", "guitar"], availIds, "guitar-nylon");
  } else if (wants12String) {
    family = "guitar-acoustic";
    instrumentId = pickAvailableInstrument(["guitar-12string", "guitar"], availIds, "guitar-12string");
  } else if (wantsAcoustic && !wantsExplicitElectric && !wantsCrunchGuitar) {
    family = "guitar-acoustic";
    instrumentId = pickAvailableInstrument(["guitar", "guitar-nylon"], availIds, "guitar");
  } else if (wantsJazzGuitar) {
    family = "guitar-electric";
    instrumentId = pickAvailableInstrument(["guitar-jazz", "guitar-clean"], availIds, "guitar-jazz");
  } else if (wantsMutedGuitar) {
    family = "guitar-electric";
    instrumentId = pickAvailableInstrument(["guitar-muted", "guitar-clean"], availIds, "guitar-muted");
  } else if (hasAny(text,tokSet,["tele","telecaster","twang"])) {
    family = "guitar-electric";
    instrumentId = pickAvailableInstrument(["guitar-tele-twang","guitar-clean"],availIds,"guitar");
  } else if (hasAny(text,tokSet,["shoegaze","surf","high gain","metal","les paul","lespaul"])) {
    family = "guitar-electric";
    const voice=tokSet.has("shoegaze")?"guitar-shoegaze":tokSet.has("surf")?"guitar-surf":
      hasAny(text,tokSet,["les paul","lespaul"])?"guitar-lespaul-warm":"guitar-highgain";
    instrumentId=pickAvailableInstrument([voice,"guitar-crunch"],availIds,"guitar-clean");
  } else if (wantsCrunchGuitar && !wantsPiano && (!wantsSynth || guitarWords)) {
    family = "guitar-electric";
    instrumentId = pickAvailableInstrument(["guitar-crunch", "guitar-clean"], availIds, "guitar-crunch");
  } else if (wantsCleanGuitar) {
    family = "guitar-electric";
    instrumentId = pickAvailableInstrument(["guitar-strat-neck", "guitar-strat", "guitar-tele", "guitar-clean", "guitar"], availIds, "guitar-clean");
  } else if (hasAny(text,tokSet,["juno","moog","prophet"])) {
    family="synth";
    instrumentId=pickAvailableInstrument(["synth-"+["juno","moog","prophet"].find(t=>tokSet.has(t))],availIds,"synth");
  } else if (wantsClavinet || (isFunk && !wantsSynth)) {
    family = "keys";
    instrumentId = pickAvailableInstrument(["clavinet", "epiano"], availIds, "clavinet");
  } else if (wantsWurlitzer) {
    family = "keys";
    instrumentId = pickAvailableInstrument(["wurlitzer", "epiano"], availIds, "wurlitzer");
  } else if (wantsRhodes) {
    family = "keys";
    instrumentId = pickAvailableInstrument(["epiano", "wurlitzer", "piano-felt"], availIds, "epiano");
  } else if (wantsOrgan) {
    family = "keys";
    instrumentId = pickAvailableInstrument(["organ", "epiano"], availIds, "organ");
  } else if (wantsFeltPiano || (wantsPiano && (isLofi || isSad || isWarm))) {
    family = "keys";
    instrumentId = pickAvailableInstrument([isLofi ? "piano-lofi" : "piano-felt", "piano-felt", "piano"], availIds, "piano-felt");
  } else if (wantsPiano) {
    family = "keys";
    instrumentId = pickAvailableInstrument(["piano", "piano-felt"], availIds, "piano");
  } else if (wantsShimmerPad || (wantsPad && isDreamy)) {
    family = "synth";
    instrumentId = pickAvailableInstrument(["pad-shimmer", "pad-lofi", "pad"], availIds, "pad-shimmer");
  } else if (wantsPad) {
    family = "synth";
    instrumentId = pickAvailableInstrument(["pad-lofi", "pad", "pad-shimmer"], availIds, "pad");
  } else if (wantsSynthLead) {
    family = "synth";
    instrumentId = pickAvailableInstrument(["synth-lead", "synth"], availIds, "synth-lead");
  } else if (wantsSynthPluck) {
    family = "synth";
    instrumentId = pickAvailableInstrument(["synth-pluck", "synth"], availIds, "synth-pluck");
  } else if (wantsSynth || is80s) {
    family = "synth";
    instrumentId = pickAvailableInstrument(["synth", "synth-pluck", "pad"], availIds, "synth");
  } else if (wantsStrings) {
    family = "orchestral";
    instrumentId = pickAvailableInstrument(["strings-cello", "strings"], availIds, "strings");
  } else if (wantsBrass) {
    family = "orchestral";
    instrumentId = pickAvailableInstrument(["brass", "strings"], availIds, "brass");
  } else if (isLofi) {
    family = "keys";
    instrumentId = pickAvailableInstrument(["piano-lofi", "piano-felt", "epiano"], availIds, "piano-felt");
  } else if (isJazz) {
    family = "guitar-electric";
    instrumentId = pickAvailableInstrument(["guitar-jazz", "epiano"], availIds, "guitar-jazz");
  } else if (isBlues) {
    family = "guitar-electric";
    instrumentId = pickAvailableInstrument(["guitar-strat-neck", "guitar-strat", "guitar-clean"], availIds, "guitar-clean");
  } else if (isDreamy) {
    family = "synth";
    instrumentId = pickAvailableInstrument(["pad-shimmer", "pad", "guitar-clean"], availIds, "pad-shimmer");
  } else if (isSad) {
    family = "keys";
    instrumentId = pickAvailableInstrument(["piano-felt", "strings"], availIds, "piano-felt");
  } else {
    family = "guitar-electric";
    instrumentId = pickAvailableInstrument(["guitar-clean", "piano"], availIds, "guitar-clean");
  }

  // Exact catalog names should not be overridden by broader keyword rules.
  if (named && !vocal) {
    instrumentId=named.id;
    switch (named.category) {
      case "Guitars": family=/^(guitar|guitar-(nylon|12string|parlor|silk|resonator|flamenco))$/.test(named.id)?"guitar-acoustic":"guitar-electric"; break;
      case "Pianos & Keys": case "Organs": family="keys"; break;
      case "Synths & Pads": family="synth"; break;
      case "Bass": family="bass"; break;
      case "Drums": family="drums"; break;
      default: family="orchestral";
    }
  }
  const instLabel = vocal ? "Vocal input" : instMap.get(instrumentId)?.label ?? instrumentId;
  const fallback = !bypass.size && !Object.keys(eq).length && !vocal && !named && !hasInstrumentCue && !hasVibeCue && !hasFxCue && family==="guitar-electric";

  // 2. Choose Amp Model & Gain
  let amp: AmpModel = "off";
  let ampGain = 0;

  if (family === "bass") {
    amp = "bass-svt";
    ampGain = isGritty ? 58 : isPunchy ? 42 : 30;
  } else if (family === "guitar-acoustic") {
    amp = "acoustic-preamp";
    ampGain = isWarm ? 24 : 18;
  } else if (family === "guitar-electric") {
    if (hasAny(text, tokSet, ["metal", "brit", "plexi", "high gain", "marshall", "heavy", "punk", "grunge", "creep", "radiohead", "high-gain"])) {
      amp = "brit-stack";
      ampGain = isLead ? 74 : 64;
    } else if (isGritty || tokSet.has("tweed")) {
      amp = "tweed-crunch";
      ampGain = isLead ? 60 : 48;
    } else if (isBlues && isWarm && !isBright) {
      amp = "tweed-crunch";
      ampGain = 36;
    } else {
      amp = "clean-twin";
      ampGain = isBlues ? 32 : isJazz ? 20 : 26;
    }
  } else if (family === "keys" && (instrumentId==="organ" || instrumentId==="wurlitzer" || isGritty)) {
    amp = "tweed-crunch";
    ampGain = isGritty ? 42 : 24;
  } else {
    amp = "off";
    ampGain = 0;
  }

  if (family==="guitar-electric") {
    if (hasAny(text,tokSet,["vox","ac30","ac15","top boost","chime"])) {amp="vox-chime";ampGain=38;}
    else if (hasAny(text,tokSet,["recto","rectifier","dual rectifier","5150","modern high gain"])) {amp="recto-modern";ampGain=80;}
    else if (hasAny(text,tokSet,["dumble","two rock","boutique"])) {amp="dumble-smooth";ampGain=42;}
    else if (hasAny(text,tokSet,["jc120","jc 120","jazz chorus","solid state"])) {amp="jazz-chorus";ampGain=12;}
    else if (tokSet.has("twin")) {amp="clean-twin";ampGain=22;}
  }
  if (bypass.has("amp") || hasAny(text,tokSet,["bypass amp","direct input"])) {amp="off";ampGain=0;}

  let cabModel: Effects["cabModel"];
  if (amp !== "off") {
    if (hasAny(text,tokSet,["v30","4x12 v30"])) cabModel = "4x12-v30";
    else if (hasAny(text,tokSet,["4x12","greenback","closed back"])) cabModel = "4x12-closed";
    else if (hasAny(text,tokSet,["2x12","alnico"])) cabModel = "2x12-open";
    else if (hasAny(text,tokSet,["1x12"])) cabModel = "1x12-open";
    else if (hasAny(text,tokSet,["1x15"])) cabModel = "1x15-vintage";
    else if (hasAny(text,tokSet,["8x10"])) cabModel = "8x10-sealed";
  }
  // 3. Choose Compressor Model & Dynamics
  let compModel: CompModel = "vca";
  let compression = 28;
  let compThreshold = -18;
  let compRatio = 3.2;
  let compAttack = 0.015;
  let compRelease = 0.18;
  let compMakeup = 1.5;

  if (isPunchy || isFunk || family === "drums" || (family === "bass" && isGritty)) {
    compModel = "fet";
    compression = 48;
    compThreshold = -22;
    compRatio = 5.5;
    compAttack = 0.004;
    compRelease = 0.11;
    compMakeup = 2.8;
  } else if (
    isWarm ||
    isSad ||
    isDreamy ||
    isLofi ||
    family === "guitar-acoustic" ||
    family === "keys" ||
    family === "orchestral" || vocal
  ) {
    compModel = "opto";
    compression = 32;
    compThreshold = -20;
    compRatio = 2.8;
    compAttack = 0.025;
    compRelease = 0.34;
    compMakeup = 1.8;
  }

  if (tokSet.has("fet") || tokSet.has("1176")) {compModel="fet";compAttack=.003;compRelease=.1;compRatio=4;}
  if (tokSet.has("opto") || text.includes("la 2a")) {compModel="opto";compAttack=.025;compRelease=.34;compRatio=2.8;}
  if (tokSet.has("vca")) compModel="vca";

  // 4. Sculpt EQ, Saturation & Space
  let hpf = family === "bass" ? 35 : family === "guitar-acoustic" ? 85 : family === "guitar-electric" ? 80 : 65;
  let lpf = 18000;
  let low = 0;
  let mid = 0;
  let high = 0;
  let presence = 0;
  let presenceHz = 3200;
  let drive = 0;
  let tape = 0;
  let chorus = 0;
  let phaser = 0;
  let delayTime = 0.36;
  let delayFeedback = 0.3;
  let delayMix = 0;
  let reverb = 22;

  if (isWarm) {
    low += 1.5;
    mid += 1;
    high -= 1;
    tape = Math.max(tape, 28);
    lpf = Math.min(lpf, 11500);
  }
  if (isBright) {
    high += 2.5;
    presence += 2;
    presenceHz = 4200;
  }
  if (isDark) {
    high -= 2.5;
    low += 1.5;
    lpf = Math.min(lpf, 7500);
  }
  if (isLofi) {
    hpf = Math.max(hpf, 110);
    lpf = Math.min(lpf, 4400);
    tape = Math.max(tape, 55);
    chorus = Math.max(chorus, 18);
    reverb = Math.max(reverb, 28);
  }
  if (isMudFix) {
    hpf = Math.max(hpf, 120);
    low -= 2.5;
    mid -= 2;
    presence += 1.5;
  }
  if (isGritty) {
    drive = amp === "brit-stack" ? 45 : 30;
    mid += 2;
    presence += 1.5;
  }
  if (isBlues) {
    mid += 1;
    presence += 1.5;
    drive = Math.max(drive, 16);
    reverb = Math.max(reverb, 38);
  }
  if (isJazz) {
    high -= 2.5;
    low += 1;
    lpf = Math.min(lpf, 6800);
    reverb = Math.max(reverb, 24);
  }
  if (wantsChorus || isDreamy || is80s) {
    chorus = Math.max(chorus, is80s ? 44 : isDreamy ? 38 : 32);
  }
  if (wantsPhaser) {
    phaser = 42;
  }
  if (wantsDelay || isLead || isDreamy) {
    delayMix = isDreamy ? 34 : isLead ? 26 : 24;
    delayTime = isDreamy ? 0.44 : isLead ? 0.38 : 0.32;
    delayFeedback = isDreamy ? 0.48 : 0.34;
  }
  if (wantsReverb || isDreamy || isSad || isIndieFolk) {
    reverb = isDreamy ? 62 : isSad ? 48 : isIndieFolk ? 36 : 38;
  }
  if (family === "bass") {
    reverb = isDreamy ? 18 : 6;
    if (wantsChorus || is80s) chorus = Math.max(chorus, 34);
  }

  if (vocal) { hpf=Math.max(85,hpf);presence+=1.5; }
  if (tokSet.has("scooped")) mid=-4;
  let driveModel: Effects["driveModel"];
  if (hasAny(text,tokSet,["klon","centaur","klone"])) {
    drive=Math.max(24,drive); driveModel="klon-clean";
  } else if (hasAny(text,tokSet,["rat","proco"])) {
    drive=Math.max(58,drive); driveModel="rat-hard";
  } else if (hasAny(text,tokSet,["metal zone","hm2","chainsaw"])) {
    drive=Math.max(80,drive); driveModel="metal-high";
  } else if (hasAny(text,tokSet,["tube screamer","ts9","ts808","drive"])) {
    drive=Math.max(23,drive); mid+=1.5;
    if (hasAny(text,tokSet,["tube screamer","ts9","ts808"])) driveModel="tube-od";
  }

  let delayModel: Effects["delayModel"];
  if (hasAny(text,tokSet,["tape delay","tape echo","space echo","re201","echoplex"])) {
    delayModel="tape"; delayMix=Math.max(delayMix,26);
  } else if (hasAny(text,tokSet,["digital delay","dd3","dd7","dotted eighth"])) {
    delayModel="digital"; delayMix=Math.max(delayMix,28);
  } else if (hasAny(text,tokSet,["analog delay","bbd","carbon copy"])) {
    delayModel="analog"; delayMix=Math.max(delayMix,24);
  }

  let reverbModel: Effects["reverbModel"];
  if (tokSet.has("spring")) { reverbModel="spring"; reverb=Math.max(reverb,36); }
  else if (tokSet.has("plate")) { reverbModel="plate"; reverb=Math.max(reverb,32); }
  else if (hasAny(text,tokSet,["hall","cathedral"])) { reverbModel="hall"; reverb=Math.max(reverb,48); }
  else if (hasAny(text,tokSet,["shimmer","bigsky"])) { reverbModel="shimmer"; reverb=Math.max(reverb,62); }

  const fx = clampEffects({
    amp,
    ...(cabModel ? { cabModel } : {}),
    ...(driveModel ? { driveModel } : {}),
    ...(delayModel ? { delayModel } : {}),
    ...(reverbModel ? { reverbModel } : {}),
    ampGain,
    compModel,
    compression,
    compThreshold,
    compRatio,
    compAttack,
    compRelease,
    compMakeup,
    hpf,
    lpf,
    low,
    mid,
    high,
    presence,
    presenceHz,
    drive,
    tape,
    chorus,
    phaser,
    delay:0, // the independent fixed echo must stay off when using delayMix
    delayTime,
    delayFeedback,
    delayMix,
    reverb,
    limiter: true,
  });

  // Honor explicit knob values over the mood defaults. A time in milliseconds
  // belongs to delayTime and must not accidentally set the delay mix to 100%.
  Object.assign(fx,eq);
  const knob=(names:string, value:number, scale=false)=>{
    const name=new RegExp("^(?:"+names+")$");
    if ([...bypass].some(label=>name.test(label))) return 0;
    const setting=new RegExp("\\b(?:"+names+")\\b[\\s:=]*(?:at |to )?(\\d{1,3}(?:\\.\\d+)?)\\b(?!\\s*(?:ms|bpm)\\b)(?:\\s*(%|/10))?").exec(input);
    if (!setting) return value;
    const n=Number(setting[1]);
    return Math.min(100,n*(setting[2]==="/10" || (scale && !setting[2] && n<=10) ? 10 : 1));
  };
  if(amp!=="off") fx.ampGain=knob("amp gain|gain",ampGain,ampScale);
  fx.drive=knob("drive|overdrive|distortion",drive);
  fx.chorus=knob("chorus",chorus);
  fx.phaser=knob("phaser",phaser);
  fx.reverb=knob("reverb",tokSet.has("dry")?0:reverb);
  fx.tape=knob("tape",tape);
  fx.delayMix=knob("delay(?: mix)?|echo",tokSet.has("dry")?0:delayMix);
  if (bypass.has("compression") || bypass.has("compressor")) {
    fx.compression=0;
    fx.compRatio=1;
    fx.compMakeup=0;
  }
  const ms=input.match(/\b(\d{1,4})\s*ms\b/);
  if (ms && fx.delayMix) fx.delayTime=clampFxValue("delayTime",Number(ms[1])/1000);
  const pedalNotes:string[]=[];
  for (const [key,amount] of Object.entries({boost:22,gate:28,fuzz:45,tremolo:42,wah:55,flanger:30})) {
    if (!Object.hasOwn(effectRanges,key)) continue;
    const fuzzCue = key==="fuzz" && hasAny(text,tokSet,["muff","big muff","octavia","octave fuzz","germanium","tone bender"]);
    const level=knob(key,tokSet.has(key) || fuzzCue ? amount : 0);
    if (level) {
      fx[key as keyof typeof effectRanges]=level;
      if (key==="fuzz") {
        if (hasAny(text,tokSet,["octavia","octave fuzz"])) fx.fuzzModel="octave";
        else if (hasAny(text,tokSet,["muff","big muff"])) fx.fuzzModel="muff";
        else if (hasAny(text,tokSet,["germanium","tone bender"])) fx.fuzzModel="germanium";
      }
      pedalNotes.push(level+"% "+key);
    }
  }

  // 5. Infer BPM, Key, Mode & Progression when mood/genre detected
  let bpm: number | undefined;
  let key: string | undefined;
  let mode: "major" | "minor" | undefined;
  let progression: string | undefined;

  if (hasAny(text, tokSet, ["slow", "ballad", "gravity"])) {
    bpm = 68;
  } else if (hasAny(text, tokSet, ["fast", "upbeat", "punk", "energetic"])) {
    bpm = 136;
  }

  if (isBlues) {
    bpm ??= 70;
    key = "G";
    mode = "major";
    progression = "G C G D7";
  } else if (is80s) {
    bpm ??= 108;
    key = "A";
    mode = "minor";
    progression = "Am F C G";
  } else if (isLofi) {
    bpm ??= 78;
    key = "D";
    mode = "major";
    progression = "Dmaj7 Bm7 Em7 A7";
  } else if (isJazz) {
    bpm ??= 96;
    key = "F";
    mode = "major";
    progression = "Gm7 C7 Fmaj7 Dm7";
  } else if (isFunk) {
    bpm ??= 106;
    key = "E";
    mode = "minor";
    progression = "Em7 A7 Em7 A7";
  } else if (isIndieFolk) {
    bpm ??= 84;
    key = "C";
    mode = "major";
    progression = "C Am F G";
  } else if (isDreamy) {
    bpm ??= 82;
    key = "E";
    mode = "major";
    progression = "Emaj7 C#m7 A B";
  } else if (isSad) {
    bpm ??= 72;
    key = "A";
    mode = "minor";
    progression = "Am F C Em";
  } else if (isGritty) {
    bpm ??= 118;
    key = "E";
    mode = "minor";
    progression = "Em C G D";
  }

  // 6. Build Title & Plain-English Reasoning
  const vibeWords: string[] = [];
  if (isWarm) vibeWords.push("Warm");
  if (isDreamy) vibeWords.push("Dreamy");
  if (isLofi) vibeWords.push("Lo-Fi");
  if (isPunchy) vibeWords.push("Punchy");
  if (isGritty) vibeWords.push("Gritty");
  if (isBright) vibeWords.push("Glassy");
  if (is80s) vibeWords.push("80s Synthwave");
  if (isBlues) vibeWords.push("Blues");
  if (isJazz) vibeWords.push("Jazz");
  if (isIndieFolk && !vibeWords.includes("Warm")) vibeWords.push("Indie Folk");
  if (isFunk) vibeWords.push("Funk");
  if (isSad && vibeWords.length < 2) vibeWords.push("Intimate");

  const instLabelLower = instLabel.toLowerCase();
  const leadAdjectives = uniqueStrings(vibeWords)
    .filter((w) => !instLabelLower.includes(w.toLowerCase()))
    .slice(0, 2)
    .join(" ");
  const title = vocal ? getCompLabel(compModel) + " vocal chain" : fallback ? "Clean guitar starting point" : leadAdjectives ? `${leadAdjectives} ${instLabel} Rig` : `Custom ${instLabel} Rig`;

  const reasons: string[] = [];
  reasons.push(`Paired ${instLabel} with ${amp === "off" ? "direct clean studio signal" : `${getAmpLabel(amp)} (${fx.ampGain ?? 0}% gain)`}`);
  if (fx.compression) reasons.push(`${getCompLabel(compModel)} dynamics to ${compModel === "fet" ? "lock in fast transients and punch" : compModel === "opto" ? "smoothly level notes with musical warmth" : "glue the part cohesively"}`);

  const eqNotes: string[] = [];
  if (ampScale) eqNotes.push("Tone controls use a 0–10 scale with 5 at center");
  for(const [band,value] of Object.entries(eq)) eqNotes.push(band+" "+(value>0?"+":"")+value+" dB");
  if ((fx.hpf ?? 0) >= 80) eqNotes.push(`HPF at ${fx.hpf} Hz to clear low-end mud`);
  if ((fx.lpf ?? 20000) <= 12000) eqNotes.push(`LPF at ${fx.lpf} Hz for velvety top-end roll-off`);
  if ((fx.tape ?? 0) > 0) eqNotes.push(`${fx.tape}% tape saturation for analog warmth`);
  if ((fx.drive ?? 0) > 0) eqNotes.push(`${fx.drive}% harmonic drive`);
  if (eqNotes.length > 0) reasons.push(eqNotes.join(", "));

  const fxNotes: string[] = [...pedalNotes];
  if ((fx.chorus ?? 0) > 0) fxNotes.push(`${fx.chorus}% stereo chorus`);
  if ((fx.phaser ?? 0) > 0) fxNotes.push(`${fx.phaser}% phaser swirl`);
  if ((fx.delayMix ?? 0) > 0) fxNotes.push(`${Math.round((fx.delayTime ?? 0.35) * 1000)} ms delay (${fx.delayMix}% mix)`);
  if ((fx.reverb ?? 0) > 15) fxNotes.push(`${fx.reverb}% studio reverb`);
  if (fxNotes.length > 0) reasons.push(`finished with ${fxNotes.join(" + ")}`);

  const reasoning = fallback
    ? "No specific tone identified. Try a clean amp with light compression and room reverb, then add a style or a pedal name to refine it."
    : reasons.map(r=>r[0].toUpperCase()+r.slice(1)).join(". ") + ".";

  const tags = uniqueStrings([
    ...vibeWords.map((w) => w.toLowerCase()),
    ...(amp !== "off" ? [amp] : []),
    compModel,
    instrumentId,
  ]).slice(0, 6);

  const cueCount =
    (hasInstrumentCue ? 2 : 0) +
    (hasVibeCue ? 2 : 0) +
    (hasFxCue ? 1 : 0) +
    (bpm ? 1 : 0);
  const confidence = fallback ? 0 : Math.min(0.96, Math.round((0.55 + cueCount * 0.07) * 100) / 100);

  return {
    title,
    subtitle: `${instLabel} · ${amp === "off" ? "Direct Studio Chain" : getAmpLabel(amp)}${bpm ? ` · ${bpm} BPM` : ""}`,
    instrument: instrumentId,
    instrumentLabel: instLabel,
    amp,
    compModel,
    fx,
    bpm,
    key,
    mode,
    progression,
    tags,
    reasoning,
    confidence,
  };
}

// ---------------------------------------------------------------------------
// 5. Unified Smart Search Entry Points
// ---------------------------------------------------------------------------

function buildCorpus(input?: SearchIndexInput): SearchDocument[] {
  const recipeList = input?.recipes ?? TONE_RECIPES;
  const instrumentList = input?.instruments ?? INSTRUMENT_CATALOG;
  const lessonList = input?.lessons ?? lessons;
  const sessionList = input?.sessions ?? sessions;
  const guideList = input?.guideSections ?? GUIDE_SECTIONS;

  const instMap = instrumentLabelMap(instrumentList);

  const docs: SearchDocument[] = [];
  for (const r of recipeList) docs.push(buildRecipeDocument(r, instMap));
  for (const i of instrumentList) docs.push(buildInstrumentDocument(i));
  for (const l of lessonList) docs.push(buildLessonDocument(l));
  for (const s of sessionList) docs.push(buildSessionDocument(s));
  for (const g of guideList) docs.push(buildGuideDocument(g));
  return docs;
}

const DEFAULT_CORPUS: readonly SearchDocument[] = buildCorpus();

// Match whole style requests only. Extra instructions like "no delay" or
// "gain 5" must still go through the custom rig synthesizer.
const guitarStyles = new Map<string, string>();
for (const preset of GUITAR_PRESETS) {
  for (const tag of preset.tags) guitarStyles.set(normalizeText(tag), preset.id);
}
function requestedStyle(q: string): string | undefined {
  if (/^(?:electric )?guitars?(?: (?:tones?|presets?|rigs?|sounds?))?$/.test(q)) return "all";
  const words = q.split(" ").filter(w => !/^(?:give|me|a|an|some|please|show|want|i|for|electric|guitars?|tones?|presets?|rigs?|sounds?|settings?)$/.test(w));
  const name = words.join(" ");
  const exact = guitarStyles.get(name);
  if (exact || !q.includes("guitar") || name.length < 5) return exact;
  // Only correct a typo when the user explicitly asked for guitar.
  const matches = new Set<string>();
  for (const [alias, id] of guitarStyles) {
    if (closeWord(name, alias)) matches.add(id);
  }
  return matches.size === 1 ? [...matches][0] : undefined;
}

// A song request is stronger than keyword overlap. In particular a word
// like “Falling” should not match a similar song by a different artist.
const qualifiers = new Set([
  ...STOPWORDS, "give", "please", "settings", "preset", "presets", "rig", "effects", "fx",
  "tone", "tones", "setup", "pedals", "pedal", "amp", "amps", "amplifier", "sounds",
  "clean", "lead", "electric", "acoustic", "guitar", "piano", "keys", "keyboard", "synth",
  "bass", "drums", "vocal", "vocals", "voice", "chain", "compressor", "compression", "solo",
  "intro", "verse", "chorus", "version", "live", "album", "studio", "play", "how", "what",
  "chords", "progression", "recommend", "recreate", "eq", "mix", "reverb", "delay",
]);

function closeWord(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.min(a.length,b.length) < 4) return false;
  // A swapped pair of adjacent letters is a single typing slip.
  if (a.length === b.length) {
    let i=0;
    while (a[i]===b[i]) i++;
    if (a[i]===b[i+1] && a[i+1]===b[i] && a.slice(i+2)===b.slice(i+2)) return true;
  }
  return boundedEditDistance(a,b,1) === 1;
}

type SongMatch = { name: string; quality: number; docs: Set<SearchDocument> };
function matchSong(qa:QueryAnalysis, corpus:readonly SearchDocument[]): SongMatch | undefined {
  let best: SongMatch | undefined;
  const q = qa.allTokens;
  for (const doc of corpus) {
    for (const {words,artist,display} of doc.references ?? []) {
      if (!artist.length || !words.length || words.length > q.length) continue;
      for (let start=0; start<=q.length-words.length; start++) {
        const end=start+words.length;
        if (!words.every((word,i)=>closeWord(word,q[start+i]))) continue;
        const exact=words.every((word,i)=>word===q[start+i]);
        const extra=q.slice(0,start).concat(q.slice(end));
        const hits=artist.filter(a=>extra.some(t=>closeWord(a,t))).length;
        if (extra.some(t=>!qualifiers.has(t) && !artist.some(a=>closeWord(a,t)))) continue;
        if (!hits && (extra.includes("by") || words.join("").length<3)) continue;
        // Don't infer a song title from a lone near-match such as “timer” vs “Time”.
        if (!hits && !exact && (words.length===1 && words[0].length<6 || q.length!==words.length)) continue;
        // Ambiguous genre names need the artist as context.
        if (!hits && /^(indie rock|post punk|funk rock|acoustic jazz trio|classic soul reed piano)$/.test(words.join(" "))) continue;
        const quality=hits*8 + (exact?4:0) + words.length;
        if (!best || quality>best.quality) best={name:display, quality, docs:new Set()};
        if (quality===best.quality && best.name===display) best.docs.add(doc);
      }
    }
  }
  return best;
}

function requestedDomain(tokens:string[]): ToneRecipe["domain"] | undefined {
  if (tokens.some(t=>["vocals","vocal","voice","singing"].includes(t))) return "Vocal";
  if (tokens.some(t=>["amp","pedal","pedals","guitar","guitars"].includes(t))) return "Guitar";
  if (tokens.some(t=>["piano","keys","keyboard","rhodes"].includes(t))) return "Keys & Piano";
  if (tokens.includes("bass")) return "Bass";
  if (tokens.includes("synth") || tokens.includes("pad")) return "Synth & Pad";
}

function emptyCounts(): Record<SearchCategoryFilter, number> {
  return {
    all: 0,
    recipe: 0,
    instrument: 0,
    lesson: 0,
    session: 0,
    guide: 0,
  };
}

export function smartSearch(
  query: string,
  opts: SmartSearchOptions = {},
): SmartSearchResponse {
  const filter: SearchCategoryFilter = opts.filter ?? "all";
  const limit = Math.max(1, Math.min(200, opts.limit ?? 24));
  const hasCustomData =
    opts.recipes !== undefined ||
    opts.instruments !== undefined ||
    opts.lessons !== undefined ||
    opts.sessions !== undefined ||
    opts.guideSections !== undefined;

  const corpus = hasCustomData ? buildCorpus(opts) : DEFAULT_CORPUS;
  const trimmed = query.trim();
  const counts = emptyCounts();

  if (!trimmed) {
    const allItems: SearchResultItem[] = corpus.map((doc) => ({
      ...doc.item,
      score: 1,
      matchedTerms: [],
    }));
    for (const item of allItems) {
      counts.all++;
      counts[item.kind]++;
    }
    const filtered =
      filter === "all"
        ? allItems.slice(0, limit)
        : allItems.filter((item) => item.kind === filter).slice(0, limit);

    return {
      query: "",
      filter,
      aiSuggestion: null,
      results: filtered,
      counts,
    };
  }

  const qa = analyzeQuery(trimmed);
  const scored: SearchResultItem[] = [];
  const style = !hasCustomData
    ? requestedStyle(qa.normalized) : undefined;
  const song = style ? undefined : matchSong(qa,corpus);
  const showSong = song && (filter==="all" || filter==="recipe");
  const domain = requestedDomain(qa.allTokens);
  const artistOnly = corpus.some(d=>d.item.artist && normalizeText(d.item.artist)===qa.normalized);
  let songRank=0;

  for (const doc of corpus) {
    if (style && doc.item.recipe) {
      const id = doc.item.recipe.id;
      if (style === id || (style === "all" && id.startsWith("style-"))) {
        scored.push({ ...doc.item, score: 2000 - songRank++, matchedTerms: qa.meaningfulTokens });
      }
      continue;
    }
    if (song && doc.item.recipe) {
      if (song.docs.has(doc)) {
        // Preserve the author's part order unless the user asks for a specific part.
        const priority = domain && doc.item.domain===domain ? 100 : 0;
        scored.push({...doc.item,score:1000+priority-songRank++,matchedTerms:qa.meaningfulTokens});
      }
      continue;
    }
    const { score, matchedTerms } = scoreDocument(doc, qa);
    if (score > 0) {
      // Ignore stray body text or isolated spelling guesses for unrelated songs.
      if (!qa.hasLearningIntent && (filter==="all" || filter==="recipe") && !artistOnly) {
        if (score<14 || (qa.meaningfulTokens.length>=2 && score<32)) continue;
        if (qa.meaningfulTokens.length>=2 && !matchedTerms.some(t=>doc.primaryTokens.includes(t)||doc.secondaryTokens.includes(t)) && score<50) continue;
      }
      scored.push({
        ...doc.item,
        score,
        matchedTerms,
      });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.title.localeCompare(b.title);
  });

  for (const item of scored) {
    counts.all++;
    counts[item.kind]++;
  }

  if (showSong) counts.all=counts.recipe;
  const filtered =
    filter === "all"
      ? (showSong ? scored.filter(item=>item.kind==="recipe") : scored).slice(0, limit)
      : scored.filter((item) => item.kind === filter).slice(0, limit);

  const needsPart = domain && !filtered.some(item=>item.domain===domain);
  const shouldSynthesize =
    (!style || filter === "instrument") && opts.includeAiSuggestion !== false &&
    (!showSong || needsPart) &&
    (!artistOnly || !filtered.length) &&
    (!qa.isPureQuestion || !filtered.length || Boolean(domain)) &&
    (filter === "all" || filter === "recipe" || filter === "instrument");

  const aiSuggestion = shouldSynthesize
    ? synthesizeCustomRig(trimmed, opts.instruments ?? INSTRUMENT_CATALOG)
    : null;

  return {
    query: trimmed,
    ...(showSong ? {matchedSong:song.name} : {}),
    filter,
    aiSuggestion,
    results: filtered,
    counts,
  };
}

export function runSmartSearch(
  query: string,
  filter: SearchCategoryFilter = "all",
  limit = 24,
): SmartSearchResponse {
  return smartSearch(query, { filter, limit });
}
