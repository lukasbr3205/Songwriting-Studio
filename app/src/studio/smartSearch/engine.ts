// Universal AI Smart Search Engine & Dynamic Tone Rig Synthesizer.
// 100% local-first, zero-API-key, zero-DOM-dependency search across all studio
// Tone & Rig Recipes, Instruments, Guided Lessons, Session Videos, and Gear Guide sections.

import { ALL_SMART_RECIPES, type ToneRecipe } from "./toneRecipes.ts";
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
import { defaultPluginRegistry, type DeviceDefinition } from "../../audio/plugin/index.ts";

export type SearchCategoryFilter =
  | "all"
  | "recipe"
  | "instrument"
  | "effect"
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
  /** Transparent plain-language reasons explaining why this item matched. */
  readonly reasons?: readonly string[];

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

  // Effect fields (Wave 11 separated effect results)
  readonly effectTypeId?: string;
  readonly effectDevice?: DeviceDefinition;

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
  results: SearchResultItem[];
  counts: Record<SearchCategoryFilter, number>;
  /** Helpful plain-language guidance when a query is ambiguous or yields no matches. */
  fallbackGuidance?: string;
}

export interface SearchIndexInput {
  readonly recipes?: readonly ToneRecipe[];
  readonly instruments?: readonly InstrumentMeta[];
  readonly effects?: readonly DeviceDefinition[];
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
  inversion: ["slash", "bass", "voicing", "chord", "triad", "inversions"],
  inversions: ["slash", "bass", "voicing", "chord", "triad", "inversion"],
  deesser: ["sibilance", "vocal", "harsh", "dynamics"],
  sibilance: ["deesser", "vocal", "harsh", "dynamics"],
  tremolo: ["pulse", "amplitude", "vintage", "surf", "modulation"],
  flanger: ["jet", "sweep", "modulation", "chorus"],
  wah: ["filter", "funk", "envelope", "guitar"],
  fuzz: ["distortion", "drive", "grunge", "psychedelic"],
  limiter: ["ceiling", "loudness", "mastering", "dynamics"],
  transient: ["punch", "attack", "sustain", "drums", "tight"],
  airy: ["shimmer", "pad", "bright", "reverb", "chorus", "open"],
  male: ["vocal", "baritone", "chest", "voice", "lead"],
  dry: ["tight", "punchy", "close", "short", "indie"],
  picked: ["pick", "plectrum", "attack", "bass", "guitar"],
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
  "something",
  "please",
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
  "lessons",
  "teach",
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
  "ear",
  "training",
  "solfege",
  "interval",
  "intervals",
]);

function normalizeText(raw: string): string {
  return raw
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/lo[\s-]+fi/g, "lofi")
    .replace(/r&b/g, "rnb")
    .replace(/\bvocals\b/g, "vocal")
    .replace(/\be[\s-]?piano\b/g, "electric piano")
    .replace(/\bfinger[\s-]?(?:pick(?:ing|ed)?|style)\b/g, "fingerstyle")
    .replace(/['’`]/g, "")
    // Separate artist/title pairs, retaining slash chords and time signatures.
    .replace(/([a-z]{3})\/(?=[a-z]{3})/g, "$1 ")
    .replace(/[^a-z0-9/\s-]/g, " ")
    .replace(/(^|\s)\/+|\/+(\s|$)/g, " ")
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
  // An adjacent letter swap ("paino") is a common single typing error.
  if (la === lb) {
    let i = 0;
    while (a[i] === b[i]) i++;
    if (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2)) return 1;
  }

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
  excluded: Set<string>;
  sidechain: boolean;
  normalized: string;
  allTokens: string[];
  meaningfulTokens: string[];
  synonymTokens: string[];
  hasLearningIntent: boolean;
  wantsLesson: boolean;
}

// Restrict exclusions to recognizable musical terms so titles containing “no”
// remain searchable. Canonical names also identify the effects to turn off.
const cueAliases = new Map(Object.entries({
  echo: "delay", flanger: "phaser", distortion: "drive", overdrive: "drive", fuzz: "drive",
  crunch: "drive", crunchy: "drive", compressor: "compression", saturation: "tape",
  comp: "compression", saturator: "tape", drum: "drums", guitars: "guitar", keys: "piano", ducking: "sidechain",
}));
const cue = (word: string) => cueAliases.get(word) ?? word;
const excludable = new Set([
  "reverb", "delay", "chorus", "phaser", "drive", "tape", "amp", "compression", "limiter", "sidechain",
  "guitar", "piano", "organ", "synth", "pad", "bass", "drums", "strings", "brass", "vocal",
]);

const cueWord = `(?:${[...excludable, ...cueAliases.keys()].join("|")})`;
const negativeCues = new RegExp(
  String.raw`\b(?:(?:no|not|without|zero|avoid|minus|skip)[\s-]+(?:(?:any|heavy|extra|much|the|a)\s+)?${cueWord}(?:\s+(?:or|and|nor)\s+${cueWord})*|${cueWord}[\s-]+off)\b`, "g",
);

function analyzeQuery(raw: string): QueryAnalysis {
  const normalized = normalizeText(raw)
    .replace(/^synthesi[sz]er (lead|pluck)$/, "synth-$1")
    .replace(/\bsynthesi[sz]ers?\b/g, "synth")
    .replace(/\bside[\s-]*chain(?:ing|ed)?\b/g, "sidechain");
  const excluded = new Set<string>();
  const positive = normalized.replace(negativeCues, (phrase) => {
    for (const token of phrase.split(/[\s-]+/)) {
      const key = cue(token);
      if (excludable.has(key)) excluded.add(key);
    }
    return " ";
  }).replace(/\s+/g, " ").trim();
  const allTokens = positive.split(/[\s-]+/).filter(Boolean);
  const meaningful = allTokens.filter((t) => !STOPWORDS.has(t) && t.length > 0);
  const meaningfulTokens = uniqueStrings(meaningful);

  const expanded: string[] = [];
  for (const tok of meaningfulTokens) {
    const direct = MUSICAL_SYNONYMS[tok];
    if (Array.isArray(direct)) {
      for (const phrase of direct) {
        expanded.push(...tokenize(phrase));
      }
    }
  }
  if (Array.isArray(MUSICAL_SYNONYMS[positive])) {
    for (const phrase of MUSICAL_SYNONYMS[positive]) {
      expanded.push(...tokenize(phrase));
    }
  }

  const directSet = new Set(meaningfulTokens);
  const synonymTokens = uniqueStrings(
    expanded.filter((t) => !directSet.has(t) && !excluded.has(cue(t)) && !STOPWORDS.has(t) && t.length >= 2),
  );

  const hasLearningIntent =
    raw.trim().endsWith("?") ||
    allTokens.some((t) => LEARNING_INTENT_WORDS.has(t));

  const wantsLesson = allTokens.some((t) => ["lesson", "lessons", "practice", "learn", "teach"].includes(t));

  return {
    excluded,
    sidechain: allTokens.some((t) => cue(t) === "sidechain"),
    normalized: positive,
    allTokens,
    meaningfulTokens,
    synonymTokens,
    hasLearningIntent,
    wantsLesson,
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

  const work = normalizeText(recipe.songOrStyle.split("(")[0]);
  const exactAliases = uniqueStrings(
    [
      normalizeText(displayTitle),
      normalizeText(recipe.songOrStyle),
      // The source includes a production subtitle, e.g. "Gravity (Continuum Clean Blues)".
      // Multiple references like "Abbey Road / Rubber Soul" remain searchable,
      // but do not outrank a recipe dedicated to one of those works.
      work,
      artist && work ? normalizeText(`${artist} ${work}`) : "",
      artist ? normalizeText(`${artist} ${recipe.songOrStyle}`) : "",
      artist ? normalizeText(artist) : "",
    ].filter(Boolean),
  );

  return {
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
  if (token.length >= 3 && doc.primaryText.includes(token)) return 16;

  if (doc.secondaryTokens.includes(token)) return 20;
  if (doc.secondaryTokens.some((st) => st.startsWith(token) && token.length >= 2)) {
    return 14;
  }
  if (token.length >= 3 && doc.secondaryText.includes(token)) return 10;

  if (doc.bodyTokens.includes(token)) return 10;
  if (doc.bodyTokens.some((bt) => bt.startsWith(token) && token.length >= 3)) {
    return 7;
  }

  if (allowFuzzy && token.length >= 4) {
    const maxDist = token.length >= 7 ? 2 : 1;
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

// A preset may use either legacy strip parameters or an editable insert chain.
function contradicts(item: SearchDocument["item"], excluded: ReadonlySet<string>): boolean {
  const rejectsDevice = (id: string) => excluded.has(cue(id.split(".").at(-1)!));
  if (item.instrument && excluded.has(item.instrument.split("-")[0])) return true;
  if (item.effectTypeId && rejectsDevice(item.effectTypeId)) return true;
  if (item.recipe?.chain?.devices.some((device) => rejectsDevice(device.typeId))) return true;
  const fx = item.fx;
  if (!fx) return false;
  if (excluded.has("amp") && fx.amp && fx.amp !== "off") return true;
  if (excluded.has("delay") && fx.delayMix) return true;
  if (excluded.has("drive") && (fx.tape || /crunch|breakup|stack|high-gain/.test(fx.amp ?? ""))) return true;
  return Object.entries(fx).some(([name, value]) => excluded.has(name) && (value === true || Number(value) > 0));
}

function scoreDocument(
  doc: SearchDocument,
  qa: QueryAnalysis,
): { score: number; matchedTerms: string[] } {
  let score = 0;
  const matchedTerms: string[] = [];

  // Filler alone is insufficient evidence, even if included in a description.
  if (!qa.meaningfulTokens.length && !doc.exactAliases.includes(qa.normalized)) {
    return { score: 0, matchedTerms };
  }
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

  let synonymScore = 0;
  for (const syn of qa.synonymTokens) {
    const s = scoreTokenAgainstDoc(syn, doc, false);
    if (s > 0) {
      synonymScore += s * 0.4;
      if (matchedTerms.length < 8) matchedTerms.push(syn);
    }
  }
  score += Math.min(synonymScore, 64);

  if (score <= 0) return { score: 0, matchedTerms: [] };

  if (qa.hasLearningIntent) {
    if (doc.item.kind === "guide") score += 28;
    else if (doc.item.kind === "lesson") score += qa.wantsLesson ? 96 : 20;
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
  return availableIds.has(fallback) ? fallback : "";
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

export function synthesizeCustomRig(
  query: string,
  instruments: readonly InstrumentMeta[] = INSTRUMENT_CATALOG,
): SynthesizedRig | null {
  const qa = analyzeQuery(query);
  if (qa.sidechain || qa.hasLearningIntent || !qa.meaningfulTokens.length || !instruments.length) return null;

  const text = qa.normalized.replace(/-/g, " ");
  const tokSet = new Set(qa.allTokens);
  const availIds = new Set(instruments.map((i) => i.id));
  const instMap = instrumentLabelMap(instruments);
  const excluded = qa.excluded;
  const unprocessed = tokSet.has("unprocessed");
  const isDry = unprocessed || tokSet.has("dry");
  const clean = hasAny(text, tokSet, ["clean", "pristine", "glassy", "sparkling", "chimey"]);
  const noDrive = unprocessed || excluded.has("drive") ||
    (clean && !hasAny(text, tokSet, ["crunch", "crunchy", "overdrive", "distortion", "drive", "fuzz", "dirty", "gritty", "breakup"]));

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
  const wants12String = hasAny(text, tokSet, ["12 string", "twelve string", "jangle"]);
  const wantsJazzGuitar = hasAny(text, tokSet, ["hollowbody", "archtop", "jazz guitar"]);
  const wantsCrunchGuitar = !noDrive && hasAny(text, tokSet, [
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
    "electric",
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
    wantsExplicitElectric ||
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
  const wantsPiano = hasAny(text, tokSet, ["piano", "grand", "keys", "keyboard", "ballad"]);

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
  const wantsBrass = hasAny(text, tokSet, ["brass", "horn", "horns", "trumpet", "sax", "saxophone"]);
  const soloInstrument = tokSet.has("trumpet") && tokSet.has("muted") ? "trumpet-muted"
    : tokSet.has("sax") || tokSet.has("saxophone") ? "sax-tenor"
    : text.includes("french horn") ? "french-horn"
    : ["trumpet", "violin", "cello", "clarinet", "flute", "marimba", "vibraphone"].find((id) => tokSet.has(id));
  const wantsDrums = hasAny(text, tokSet, ["drums", "drum", "kit", "beat", "snare", "kick"]);

  // Detect tone, vibe, genre & FX cues
  const isWarm = hasAny(text, tokSet, ["warm", "warmth", "vintage", "analog", "tube", "mellow", "smooth", "cozy", "woody"]);
  const isDreamy = hasAny(text, tokSet, ["dreamy", "ambient", "ethereal", "shimmer", "shoegaze", "spacey", "lush", "floating", "atmospheric", "ocean"]);
  const isLofi = hasAny(text, tokSet, ["lofi", "chill", "chillhop", "dusty", "tape", "nostalgic", "bedroom"]);
  const isPunchy = hasAny(text, tokSet, ["punchy", "tight", "snappy", "funk", "funky", "groove", "slap", "aggressive"]);
  const isGritty = !noDrive && hasAny(text, tokSet, ["drive", "crunch", "crunchy", "gritty", "overdrive", "distortion", "fuzz", "rock", "heavy", "metal", "punk", "grunge", "raw", "dirty"]);
  const isBright = hasAny(text, tokSet, ["bright", "glassy", "sparkle", "sparkling", "chime", "chimey", "crisp", "shiny", "twang"]);
  const isDark = hasAny(text, tokSet, ["dark", "moody", "deep", "sub", "smoky"]);
  const isSad = hasAny(text, tokSet, ["sad", "emotional", "melancholy", "heartbreak", "lonely", "ballad", "intimate"]);
  const isBlues = hasAny(text, tokSet, ["blues", "bluesy", "gravity", "mayer", "soul", "soulful"]);
  const isJazz = hasAny(text, tokSet, ["jazz", "jazzy", "neo soul", "hollowbody", "bossa", "swing"]);
  const isIndieFolk = hasAny(text, tokSet, ["indie", "folk", "singer songwriter", "acoustic"]);
  const is80s = hasAny(text, tokSet, ["80s", "synthwave", "retrowave", "new wave", "retro"]);
  const isFunk = hasAny(text, tokSet, ["funk", "funky", "groove", "disco", "stevie"]);
  const isMudFix = hasAny(text, tokSet, ["muddy", "boomy", "rumble", "clean up"]);

  const wantsChorus = hasAny(text, tokSet, ["chorus", "wide", "stereo", "80s", "dreamy", "shoegaze"]);
  const wantsPhaser = hasAny(text, tokSet, ["phaser", "swirl", "psychedelic", "tame impala", "flanger"]);
  const wantsDelay = hasAny(text, tokSet, ["delay", "echo", "edge", "gilmour", "ambient", "dreamy", "lead"]);
  const wantsReverb = hasAny(text, tokSet, ["reverb", "space", "room", "hall", "plate", "dreamy", "ambient", "ballad", "sad", "gravity"]);

  const hasInstrumentCue =
    wantsAcoustic || wantsNylon || wants12String || wantsJazzGuitar || wantsCrunchGuitar ||
    wantsMutedGuitar || wantsCleanGuitar || wantsFeltPiano || wantsRhodes || wantsWurlitzer ||
    wantsOrgan || wantsClavinet || wantsPiano || wantsSynthLead || wantsSynthPluck ||
    wantsShimmerPad || wantsPad || wantsSynth || wantsSubBass || wantsUprightBass ||
    wantsPickedBass || wantsBass || wantsStrings || wantsBrass || wantsDrums || Boolean(soloInstrument);

  const hasVibeCue =
    isWarm || isDreamy || isLofi || isPunchy || isGritty || isBright || isDark ||
    isSad || isBlues || isJazz || isIndieFolk || is80s || isFunk || isMudFix;

  const hasFxCue = wantsChorus || wantsPhaser || wantsDelay || wantsReverb;

  // A generated MIDI part cannot fulfill a vocal recording request.
  if (!hasInstrumentCue && hasAny(text, tokSet, ["vocal", "singing", "voice"])) {
    return null;
  }
  if (!hasInstrumentCue && !hasVibeCue && !hasFxCue) {
    return null;
  }

  // A stated instrument takes precedence over genre cues such as rock or funk.
  const otherInstrument = wantsPiano || wantsFeltPiano || wantsRhodes || wantsWurlitzer || wantsOrgan ||
    wantsClavinet || wantsSynth || wantsSynthLead || wantsSynthPluck || wantsPad || wantsShimmerPad ||
    wantsStrings || wantsBrass;
  const allowGuitar = !otherInstrument || hasAny(text, tokSet, [
    "guitar", "strat", "tele", "les paul", "lespaul", "hollowbody", "archtop",
  ]);

  // 1. Choose Instrument
  let instrumentId: string;
  let family: "guitar-electric" | "guitar-acoustic" | "keys" | "synth" | "bass" | "orchestral" | "drums";

  if (soloInstrument && !availIds.has(soloInstrument)) return null;
  if (soloInstrument) {
    family = "orchestral";
    instrumentId = soloInstrument;
  } else if (wantsBass || wantsSubBass || wantsUprightBass || wantsPickedBass) {
    family = "bass";
    if (wantsSubBass || is80s || wantsSynth) {
      instrumentId = pickAvailableInstrument(["bass-sub", "bass-reese", "bass"], availIds, "bass-sub");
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
  } else if (wantsNylon && allowGuitar) {
    family = "guitar-acoustic";
    instrumentId = pickAvailableInstrument(["guitar-nylon", "guitar"], availIds, "guitar-nylon");
  } else if (wants12String) {
    family = "guitar-acoustic";
    instrumentId = pickAvailableInstrument(["guitar-12string", "guitar"], availIds, "guitar-12string");
  } else if (wantsAcoustic && !wantsExplicitElectric && allowGuitar) {
    family = "guitar-acoustic";
    instrumentId = pickAvailableInstrument(["guitar", "guitar-nylon"], availIds, "guitar");
  } else if (wantsJazzGuitar) {
    family = "guitar-electric";
    instrumentId = pickAvailableInstrument(["guitar-jazz", "guitar-clean"], availIds, "guitar-jazz");
  } else if (wantsMutedGuitar && allowGuitar) {
    family = "guitar-electric";
    instrumentId = pickAvailableInstrument(["guitar-muted", "guitar-clean"], availIds, "guitar-muted");
  } else if (wantsCrunchGuitar && allowGuitar) {
    family = "guitar-electric";
    instrumentId = pickAvailableInstrument([tokSet.has("metal") ? "guitar-highgain" : "guitar-lespaul-warm", "guitar-crunch", "guitar-clean"], availIds, "guitar-crunch");
  } else if (wantsCleanGuitar && allowGuitar) {
    family = "guitar-electric";
    instrumentId = pickAvailableInstrument(["guitar-strat-neck", "guitar-strat", "guitar-tele", "guitar-clean", "guitar"], availIds, "guitar-clean");
  } else if (wantsClavinet || (isFunk && !otherInstrument)) {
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
    const preferFelt = /\b(upright|felt)\b/.test(text) && !isLofi && !/\btape\b/.test(text);
    instrumentId = pickAvailableInstrument(
      preferFelt ? ["piano-felt", "piano-lofi", "piano"] : ["piano-lofi", "piano-felt", "piano"],
      availIds,
      "piano-felt",
    );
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
    instrumentId = pickAvailableInstrument(["strings", "strings-chamber"], availIds, "strings");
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

  if (!instrumentId || excluded.has(instrumentId.split("-")[0])) return null;
  const instLabel = instMap.get(instrumentId)?.label ?? instrumentId;

  const isLead =
    hasAny(text, tokSet, ["lead", "melody"]) ||
    (tokSet.has("solo") && (family === "guitar-electric" || family === "synth"));

  // 2. Choose Amp Model & Gain
  let amp: AmpModel = "off";
  let ampGain = 0;

  if (unprocessed || excluded.has("amp")) {
    amp = "off";
  } else if (family === "bass") {
    if (instrumentId === "bass-upright") {
      amp = "acoustic-preamp";
      ampGain = isWarm ? 24 : 18;
    } else if ((instrumentId === "bass-sub" || instrumentId === "bass-reese") && !isGritty && !tokSet.has("svt")) {
      amp = "off";
      ampGain = 0;
    } else {
      amp = "bass-svt";
      ampGain = isGritty ? 58 : isPunchy ? 42 : 30;
    }
  } else if (family === "guitar-acoustic") {
    amp = "acoustic-preamp";
    ampGain = isWarm ? 24 : 18;
  } else if (family === "guitar-electric") {
    if (!noDrive && hasAny(text, tokSet, ["metal", "brit", "marshall", "heavy", "punk", "grunge", "creep", "radiohead", "high gain"])) {
      amp = "brit-stack";
      ampGain = isLead ? 74 : 64;
    } else if (isGritty) {
      amp = "tweed-crunch";
      ampGain = isLead ? 60 : 48;
    } else if (!noDrive && isBlues && isWarm && !isBright) {
      amp = "tweed-crunch";
      ampGain = 36;
    } else {
      amp = "clean-twin";
      ampGain = isBlues ? 32 : isJazz ? 20 : 26;
    }
  } else if (family === "keys" && !noDrive && (wantsOrgan || wantsWurlitzer || isGritty)) {
    amp = "tweed-crunch";
    ampGain = isGritty ? 42 : 24;
  } else {
    amp = "off";
    ampGain = 0;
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
    family === "orchestral"
  ) {
    compModel = "opto";
    compression = 32;
    compThreshold = -20;
    compRatio = 2.8;
    compAttack = 0.025;
    compRelease = 0.34;
    compMakeup = 1.8;
  }

  // 4. Sculpt EQ, Saturation & Space
  let hpf =
    family === "drums" ? 0
    : family === "bass" ? 35
    : family === "guitar-acoustic" ? 85
    : family === "guitar-electric" ? 80
    : 65;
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
  if (isBright && !isDark) {
    high += 2.5;
    presence += 2;
    presenceHz = isLofi ? 3600 : 4200;
  }
  if (isDark && !isBright) {
    high -= 2.5;
    low += 1.5;
    lpf = Math.min(lpf, 7500);
  } else if (isDark && isBright) {
    lpf = Math.min(lpf, 9500);
  }
  if (isLofi) {
    hpf = Math.max(hpf, family === "bass" ? 45 : family === "drums" ? 55 : 110);
    lpf = Math.min(lpf, isBright ? 8000 : 4400);
    tape = Math.max(tape, 55);
    if (family !== "drums") chorus = Math.max(chorus, 18);
    reverb = Math.max(reverb, 28);
  }
  if (isMudFix) {
    hpf = Math.max(hpf, family === "bass" ? 45 : family === "drums" ? 60 : 120);
    low -= 2.5;
    mid -= 2;
    presence += 1.5;
  }
  if (isGritty) {
    drive = family === "guitar-acoustic" ? 14 : amp === "brit-stack" ? 45 : amp === "off" ? 20 : 30;
    mid += 2;
    presence += 1.5;
  }
  if (isBlues) {
    mid += 1;
    presence += 1.5;
    if (!noDrive && family !== "guitar-acoustic") {
      drive = Math.max(drive, 16);
    }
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
  if (excluded.has("reverb") || (isDry && !tokSet.has("reverb"))) reverb = 0;
  if (excluded.has("delay") || (isDry && !tokSet.has("delay") && !tokSet.has("echo"))) delayMix = 0;
  if (excluded.has("chorus") || (isDry && !tokSet.has("chorus"))) chorus = 0;
  if (excluded.has("phaser") || (isDry && !tokSet.has("phaser"))) phaser = 0;
  if (excluded.has("tape") || excluded.has("drive")) tape = 0;
  if (excluded.has("compression")) {
    compression = 0;
    compRatio = 1;
    compMakeup = 0;
  }

  const fx: Effects = unprocessed ? { amp: "off", compression: 0, limiter: false } : clampEffects({
    amp,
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
    delay: 0, // The studio delay already provides the wet signal.
    delayTime,
    delayFeedback: delayMix ? delayFeedback : 0,
    delayMix,
    reverb,
    limiter: !excluded.has("limiter"),
  });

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
  if (isDry && !fx.reverb && !fx.delayMix && !fx.chorus && !fx.phaser) vibeWords.push("Dry");
  if (isWarm) vibeWords.push("Warm");
  if (isDreamy) vibeWords.push("Dreamy");
  if (isLofi) vibeWords.push("Lo-Fi");
  if (isPunchy) vibeWords.push("Punchy");
  if (isGritty) vibeWords.push("Gritty");
  if (isBright && !isDark) vibeWords.push("Glassy");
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
  const title = leadAdjectives ? `${leadAdjectives} ${instLabel} Rig` : `Custom ${instLabel} Rig`;

  const reasons: string[] = [];
  const ampText =
    amp === "off"
      ? ((fx.drive ?? 0) > 0 || (fx.tape ?? 0) > 0 ? "direct studio signal (no amp sim)" : "direct clean studio signal")
      : `${getAmpLabel(amp)} (${fx.ampGain ?? 0}% gain)`;
  reasons.push(`Paired ${instLabel} with ${ampText}`);
  if (fx.compression) reasons.push(`${getCompLabel(compModel)} dynamics to ${compModel === "fet" ? "lock in fast transients and punch" : compModel === "opto" ? "smoothly level notes with musical warmth" : "glue the part cohesively"}`);

  const eqNotes: string[] = [];
  if ((fx.hpf ?? 0) >= 80) eqNotes.push(`HPF at ${fx.hpf} Hz to clear low-end mud`);
  if ((fx.lpf ?? 20000) <= 12000) eqNotes.push(`LPF at ${fx.lpf} Hz for velvety top-end roll-off`);
  if ((fx.tape ?? 0) > 0) eqNotes.push(`${fx.tape}% tape saturation for analog warmth`);
  if ((fx.drive ?? 0) > 0) eqNotes.push(`${fx.drive}% harmonic drive`);
  if (eqNotes.length > 0) reasons.push(eqNotes.join(", "));

  const fxNotes: string[] = [];
  if ((fx.chorus ?? 0) > 0) fxNotes.push(`${fx.chorus}% stereo chorus`);
  if ((fx.phaser ?? 0) > 0) fxNotes.push(`${fx.phaser}% phaser swirl`);
  if ((fx.delayMix ?? 0) > 0) fxNotes.push(`${Math.round((fx.delayTime ?? 0.35) * 1000)} ms delay (${fx.delayMix}% mix)`);
  if ((fx.reverb ?? 0) > 0) fxNotes.push(`${fx.reverb}% studio reverb`);
  if (fxNotes.length > 0) reasons.push(`finished with ${fxNotes.join(" + ")}`);
  else if (isDry && (fx.reverb ?? 0) === 0 && (fx.delayMix ?? 0) === 0) {
    reasons.push("kept dry (no delay or reverb)");
  }

  const reasoning = `${reasons.join("; ")}.`;

  const tags = uniqueStrings([
    ...vibeWords.map((w) => w.toLowerCase()),
    ...(amp !== "off" ? [amp] : []),
    ...(fx.compression ? [compModel] : []),
    instrumentId,
  ]).slice(0, 6);

  const cueCount =
    (hasInstrumentCue ? 2 : 0) +
    (hasVibeCue ? 2 : 0) +
    (hasFxCue ? 1 : 0) +
    (bpm ? 1 : 0);
  const confidence = Math.min(0.96, Math.round((0.55 + cueCount * 0.07) * 100) / 100);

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

function buildEffectDocument(def: DeviceDefinition): SearchDocument {
  const paramSummary = def.parameters
    .slice(0, 4)
    .map((p) => (p.unit && p.unit !== "bool" && p.unit !== "enum" ? `${p.label} (${p.unit})` : p.label))
    .join(" · ");
  const desc = `${def.name} (${def.category}) insert processor by ${def.vendor}.`;
  const layoutText = def.channelLayouts.join("/");
  const tags = [def.category, def.kind, def.typeId, ...def.parameters.map((p) => p.label.toLowerCase())];
  const item: SearchResultItem = {
    id: `effect:${def.typeId}`,
    kind: "effect",
    title: def.name,
    subtitle: `Insert Effect · ${def.category} · ${layoutText}`,
    description: desc,
    summary: paramSummary ? `${desc} Controls: ${paramSummary}.` : desc,
    category: def.category,
    badge: "Effect",
    tags,
    score: 0,
    matchedTerms: [],
    effectTypeId: def.typeId,
    effectDevice: def,
  };
  const primaryText = `${def.name} ${def.typeId}`;
  const secondaryText = `${def.category} ${def.kind} effect plugin insert`;
  const bodyText = `${desc} ${paramSummary}`;
  const exactAliases = [normalizeText(def.name), normalizeText(def.typeId)].filter(Boolean);
  return {
    item,
    primaryText: normalizeText(primaryText),
    secondaryText: normalizeText(secondaryText),
    bodyText: normalizeText(bodyText),
    primaryTokens: tokenize(primaryText),
    secondaryTokens: tokenize(secondaryText),
    bodyTokens: tokenize(bodyText),
    exactAliases,
  };
}

function effectDocuments(definitions = defaultPluginRegistry.list()): SearchDocument[] {
  return definitions
    .filter((d) => !d.metadataOnly && (d.kind === "effect" || d.kind === "utility") &&
      d.capabilities.syncFastPath && d.capabilities.offlineCapable)
    .map(buildEffectDocument);
}

function buildCorpus(input?: SearchIndexInput): SearchDocument[] {
  const recipeList = input?.recipes ?? ALL_SMART_RECIPES;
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
  docs.push(...effectDocuments(input?.effects));
  return docs;
}

/**
 * Fit a sparse TF‑IDF model on the recipe catalogue only. A mention in an
 * artist/title counts more than one in a playing tip. Inverse document
 * frequency lets distinctive words outweigh terms common to many recipes.
 * The bundled model is fitted once. No query or project data is retained.
 */
function fitRecipeIndex(corpus: readonly SearchDocument[]) {
  const frequencies = new Map<string, number>();
  const names = new Set<string>();
  const rows = corpus.filter((d) => d.item.kind === "recipe").map((doc) => {
    const vector = new Map<string, number>();
    function add(tokens: readonly string[], weight: number) {
      for (const token of tokens) {
        if (token.length < 2 || STOPWORDS.has(token)) continue;
        vector.set(token, (vector.get(token) ?? 0) + weight);
      }
    }
    add(doc.primaryTokens, 3);
    add(doc.secondaryTokens, 2);
    add(doc.bodyTokens, 1);
    for (const token of doc.primaryTokens) names.add(token);
    for (const token of vector.keys()) frequencies.set(token, (frequencies.get(token) ?? 0) + 1);
    return { doc, vector, artist: tokenize(doc.item.artist ?? ""), norm: 0 };
  });
  const idf = (token: string) => 1 + Math.log((1 + rows.length) / (1 + (frequencies.get(token) ?? 0)));
  for (const row of rows) {
    for (const [token, count] of row.vector) {
      const weight = (1 + Math.log(count)) * idf(token);
      row.vector.set(token, weight);
      row.norm += weight * weight;
    }
    row.norm = Math.sqrt(row.norm);
  }

  // Only complete an unknown prefix or typo when it points to one unique name.
  function canonical(token: string): string {
    if (frequencies.has(token) || token.length < 4) return token;
    let found: string | undefined;
    for (const name of names) {
      if (!name.startsWith(token) &&
          !(token.length >= 5 && boundedEditDistance(token, name, 1) <= 1)) continue;
      if (found) return token;
      found = name;
    }
    return found ?? token;
  }

  return (qa: QueryAnalysis) => {
    const matches = new Map<string, { boost: number; named: boolean }>();
    if (qa.meaningfulTokens.length < 2 || qa.hasLearningIntent) return matches;
    const terms = uniqueStrings(qa.meaningfulTokens.map(canonical)).filter((term) => frequencies.has(term));
    if (terms.length < 2) return matches;
    const queryNorm = Math.hypot(...terms.map(idf));
    for (const { doc, vector, artist, norm } of rows) {
      let hits = 0, nameHits = 0, dot = 0;
      for (const term of terms) {
        const weight = vector.get(term);
        if (!weight) continue;
        hits++;
        if (doc.primaryTokens.includes(term)) nameHits++;
        dot += weight * idf(term);
      }
      // One vague word or a synonym chain is insufficient evidence.
      if (hits < 2 || hits < terms.length / 2) continue;
      const similarity = dot / (norm * queryNorm);
      const named = nameHits >= 2 && nameHits === terms.length && terms.some((term) => artist.includes(term));
      matches.set(doc.item.id, { boost: Math.round(240 * similarity), named });
    }
    return matches;
  };
}

// Registry entries may be registered after this module loads. Keep the static
// catalogue fitted once, and read the current insert definitions at query time.
const DEFAULT_CORPUS: readonly SearchDocument[] = buildCorpus({ effects: [] });
const DEFAULT_RECIPE_INDEX = fitRecipeIndex(DEFAULT_CORPUS);

function emptyCounts(): Record<SearchCategoryFilter, number> {
  return {
    all: 0,
    recipe: 0,
    instrument: 0,
    effect: 0,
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
    opts.effects !== undefined ||
    opts.lessons !== undefined ||
    opts.sessions !== undefined ||
    opts.guideSections !== undefined;

  const corpus = hasCustomData ? buildCorpus(opts) : [...DEFAULT_CORPUS, ...effectDocuments()];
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
  // Avoid treating a normal compressor as a match for external key routing.
  // The UI shows summaries even when the empty-state guidance is hidden.
  if (qa.sidechain) {
    const guidance = "External sidechain routing is unavailable. Built-in compressors respond to their own track. Use Mixer volume automation for rhythmic ducking.";
    const ids = ["guide:compressor", "effect:pocket.mix.comp", "effect:pocket.dynamics.comp"];
    const alternatives: SearchResultItem[] = [];
    for (const id of ids) {
      const item = corpus.find((doc) => doc.item.id === id)?.item;
      if (!item || qa.excluded.has("compression")) continue;
      counts.all++;
      counts[item.kind]++;
      if (filter !== "all" && filter !== item.kind) continue;
      alternatives.push({
        ...item, summary: guidance, score: 50, matchedTerms: [],
        reasons: ["Related compressor with internal detection only"],
      });
    }
    return {
      query: trimmed, filter, aiSuggestion: null, results: alternatives.slice(0, limit),
      counts, fallbackGuidance: guidance,
    };
  }
  const scored: SearchResultItem[] = [];
  const recipeMatches = (hasCustomData ? fitRecipeIndex(corpus) : DEFAULT_RECIPE_INDEX)(qa);
  const exact = new Set<string>();

  for (const doc of corpus) {
    if (qa.excluded.size && contradicts(doc.item, qa.excluded)) continue;
    const lexical = scoreDocument(doc, qa);
    const { matchedTerms } = lexical;
    const rm = recipeMatches.get(doc.item.id);
    const score = lexical.score + (rm?.boost ?? 0);
    const isExact = qa.normalized.length >= 3 && doc.exactAliases.includes(qa.normalized);
    if (isExact) exact.add(doc.item.id);
    if (score > 0) {
      const reasons: string[] = [];
      if (qa.wantsLesson && doc.item.kind === "lesson") reasons.push("You asked for a lesson");
      if (isExact) {
        reasons.push("Exact title or artist match");
      } else if (rm?.named) {
        reasons.push("Strong artist/song title match");
      }
      if (matchedTerms.length > 0) {
        const direct = matchedTerms.filter((t) => qa.allTokens.includes(t));
        const expanded = matchedTerms.filter((t) => !qa.allTokens.includes(t));
        if (direct.length > 0) {
          reasons.push(`Matched: ${direct.slice(0, 4).join(", ")}`);
        }
        if (expanded.length > 0) {
          reasons.push(`Related musical terms: ${expanded.slice(0, 3).join(", ")}`);
        }
      } else if (rm && rm.boost > 0) {
        reasons.push("Matched distinctive tone descriptors");
      }
      if (doc.item.kind === "recipe" && doc.item.artist && doc.item.artist !== "Pocket Rehearsal") {
        reasons.push("Original Pocket Rehearsal interpretation");
      }
      scored.push({
        ...doc.item,
        score,
        matchedTerms,
        reasons,
      });
    }
  }

  scored.sort((a, b) => {
    if (exact.has(a.id) !== exact.has(b.id)) return exact.has(a.id) ? -1 : 1;
    if (b.score !== a.score) return b.score - a.score;
    return a.title.localeCompare(b.title);
  });

  for (const item of scored) {
    counts.all++;
    counts[item.kind]++;
  }

  const filtered =
    filter === "all"
      ? scored.slice(0, limit)
      : scored.filter((item) => item.kind === filter).slice(0, limit);

  // A second, rule-generated rig above a known artist/song or instrument
  // would hide the requested settings and can conflict with the exact match.
  const top = filtered[0];
  const meaningfulTokens = qa.meaningfulTokens;
  const topMatchedAll = Boolean(
    top &&
    meaningfulTokens.length > 0 &&
    (top.kind === "instrument" || top.kind === "recipe") &&
    meaningfulTokens.every((t: string) => (top.matchedTerms ?? []).some((m: string) => m.toLowerCase().includes(t) || t.includes(m.toLowerCase()))),
  );
  // Keep a strongly matching authored chain visible when a user adds a mood
  // word to an otherwise complete description (e.g. "dreamy airy chorus pad").
  const titleTokens = top?.kind === "recipe" ? tokenize(top.title) : [];
  const strongRecipe = meaningfulTokens.length >= 4 &&
    meaningfulTokens.filter((term) => titleTokens.includes(term)).length >= meaningfulTokens.length - 1;
  const known = Boolean(top && (exact.has(top.id) || recipeMatches.get(top.id)?.named || topMatchedAll || strongRecipe));
  const shouldSynthesize =
    (!known || qa.excluded.size > 0) && !qa.hasLearningIntent &&
    opts.includeAiSuggestion !== false &&
    (filter === "all" || filter === "recipe" || filter === "instrument");

  const aiSuggestion = shouldSynthesize
    ? synthesizeCustomRig(trimmed, opts.instruments ?? INSTRUMENT_CATALOG)
    : null;

  const fallbackGuidance =
    filtered.length === 0 && !aiSuggestion
      ? "No exact match found. Try describing the instrument, mood, or playing technique — for example: 'clean fingerstyle guitar with space for vocals', 'soft electric piano', 'dry indie drums', 'intimate male vocal', or 'lesson on inversions'."
      : undefined;

  return {
    query: trimmed,
    filter,
    aiSuggestion,
    results: filtered,
    counts,
    fallbackGuidance,
  };
}

export function runSmartSearch(
  query: string,
  filter: SearchCategoryFilter = "all",
  limit = 24,
): SmartSearchResponse {
  return smartSearch(query, { filter, limit });
}
