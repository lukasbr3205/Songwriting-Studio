import type { Effects, Track } from "../../storage/project.ts";
import type { DeviceDefinition } from "../../audio/plugin/types.ts";
import type { ToneRecipe } from "./toneRecipes.ts";
import {
  buildTrackApplyPlan,
  resolveRecipeChain,
  type ApplyMode,
  type FormattedParam,
  type ResolvedRecipeChain,
} from "./recipeChain.ts";

export function formatRecipeParam({label, value, unit}: FormattedParam): string {
  const display = typeof value === "number" ? Number(value.toFixed(3))
    : typeof value === "boolean" ? (value ? "On" : "Off") : value;
  return `${label}: ${display}${unit ? " " + unit : ""}`;
}

// HTML renderers for the Smart Search Bar
// and Interactive Command Palette Overlay. Zero DOM dependencies.

export type SearchCategoryFilter =
  | "all"
  | "recipe"
  | "instrument"
  | "effect"
  | "lesson"
  | "session"
  | "guide";

export type SearchResultKind = Exclude<SearchCategoryFilter, "all">;
export type TargetTrackKind = "midi" | "chord" | "drum" | "audio";

export interface SynthesizedRig {
  title?: string;
  name?: string;
  instrument: string;
  instrumentLabel?: string;
  fx?: Effects;
  reasoning?: string;
  summary?: string;
  tags?: readonly string[];
  bpm?: number;
  key?: string;
  progression?: string;
  confidence?: number;
}

export interface ToneRecipePayload {
  id?: string;
  title?: string;
  artist?: string;
  domain?: string;
  instrument?: string;
  instrumentLabel?: string;
  fx?: Effects;
  whyItSoundsLikeIt?: string;
  playingTip?: string;
  progression?: string;
  bpm?: number;
  key?: string;
  tags?: readonly string[];
}

export interface SearchResultItem {
  id: string;
  kind: SearchResultKind;
  title: string;
  subtitle?: string;
  description?: string;
  summary?: string;
  score?: number;
  tags?: readonly string[];
  matchedTerms?: readonly string[];
  reasons?: readonly string[];
  effectTypeId?: string;
  effectDevice?: DeviceDefinition;

  // Tone recipe fields (flat or nested under `recipe`)
  artist?: string;
  domain?: string;
  instrument?: string;
  instrumentLabel?: string;
  fx?: Effects;
  whyItSoundsLikeIt?: string;
  playingTip?: string;
  progression?: string;
  bpm?: number;
  key?: string;
  recipe?: ToneRecipePayload | ToneRecipe;

  // Instrument fields
  category?: string;
  instrumentId?: string;

  // Lesson fields
  lesson?: { readonly id: string };
  level?: string;
  goal?: string;

  // Session fields
  session?: { readonly id: string };
  channel?: string;
  teacher?: string;
  duration?: string;
  durationSeconds?: number;

  // Guide fields
  sectionId?: string;
  anchor?: string;
}

export interface SmartSearchResponse {
  query: string;
  filter?: SearchCategoryFilter;
  activeFilter?: SearchCategoryFilter;
  results: readonly SearchResultItem[];
  counts?: Partial<Record<SearchCategoryFilter, number>>;
  totalCount?: number;
  aiSuggestion?: SynthesizedRig | null;
  fallbackGuidance?: string;
}

export interface SmartSearchModalViewOptions {
  activeTrack?: Track;
  allTracks?: readonly Track[];
  applyMode?: ApplyMode;
  macroValues?: readonly [number, number];
  previewPhase?: "idle" | "playing" | "dry" | "wet";
}

export interface QuickPromptChip {
  readonly label: string;
  readonly query: string;
  readonly tag: string;
}

export const QUICK_SEARCH_PROMPTS: readonly QuickPromptChip[] = [
  { label: "John Mayer Gravity", query: "John Mayer Gravity", tag: "Tone Rig" },
  { label: "Fleetwood Mac Dreams", query: "Fleetwood Mac Dreams", tag: "Tone Rig" },
  { label: "Billie Eilish Ocean Eyes", query: "Billie Eilish Ocean Eyes", tag: "Tone Rig" },
  { label: "Radiohead Creep", query: "Radiohead Creep", tag: "Tone Rig" },
  { label: "Lo-Fi Tape Piano", query: "Lo-Fi Tape Piano", tag: "Sound" },
  { label: "How does a compressor work?", query: "How does a compressor work?", tag: "Gear Guide" },
];

const CATEGORY_TABS: readonly {
  readonly id: SearchCategoryFilter;
  readonly label: string;
}[] = [
  { id: "all", label: "All" },
  { id: "recipe", label: "Tone Rigs" },
  { id: "instrument", label: "Instruments" },
  { id: "effect", label: "Effects" },
  { id: "lesson", label: "Lessons" },
  { id: "session", label: "Sessions" },
  { id: "guide", label: "Gear Guide" },
];

const AMP_LABELS: Record<string, string> = {
  "clean-twin": "Clean Twin",
  "tweed-crunch": "Tweed Crunch",
  "brit-stack": "Brit Stack",
  "acoustic-preamp": "Acoustic Preamp",
  "bass-svt": "Bass SVT",
};

const COMP_LABELS: Record<string, string> = {
  vca: "VCA Comp",
  opto: "Opto Comp",
  fet: "FET Comp",
};

const TRACK_KIND_LABELS: Record<TargetTrackKind, string> = {
  midi: "Instrument",
  chord: "Chords",
  drum: "Drums",
  audio: "Audio",
};

const INSTRUMENT_LABELS: Record<string, string> = {
  "acoustic-piano": "Acoustic Piano",
  "felt-piano": "Felt Piano",
  "electric-piano": "Electric Piano",
  rhodes: "Rhodes EP",
  wurlitzer: "Wurlitzer EP",
  "nylon-guitar": "Nylon Guitar",
  "steel-guitar": "Steel Acoustic",
  "acoustic-guitar": "Acoustic Guitar",
  "electric-clean": "Clean Electric",
  "electric-guitar": "Electric Guitar",
  "jazz-guitar": "Jazz Guitar",
  "overdrive-guitar": "Overdrive Guitar",
  "finger-bass": "Finger Bass",
  "pick-bass": "Pick Bass",
  "synth-bass": "Synth Bass",
  "sub-bass": "Sub Bass",
  "warm-pad": "Warm Pad",
  "analog-pad": "Analog Pad",
  strings: "Studio Strings",
  organ: "Tonewheel Organ",
  "lead-synth": "Lead Synth",
  "pluck-synth": "Pluck Synth",
  drums: "Studio Kit",
  "acoustic-kit": "Acoustic Kit",
  "lofi-kit": "Lo-Fi Kit",
  voice: "Lead Vocal",
  audio: "Audio / Vocal",
};

export function smartSearchItemKey(kind: SearchResultKind | "ai", id: string): string {
  return `${kind}:${id}`;
}

function esc(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeFragment(raw: string): string {
  return encodeURIComponent(raw.trim().replace(/^#/, ""));
}

function formatInstrumentName(id?: string, explicitLabel?: string): string {
  if (explicitLabel && explicitLabel.trim()) return explicitLabel.trim();
  if (!id || !id.trim()) return "Studio Instrument";
  const key = id.trim().toLowerCase();
  if (INSTRUMENT_LABELS[key]) return INSTRUMENT_LABELS[key];
  return id
    .trim()
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function formatDuration(duration?: string, durationSeconds?: number): string {
  if (duration && duration.trim()) return duration.trim();
  if (typeof durationSeconds === "number" && Number.isFinite(durationSeconds) && durationSeconds > 0) {
    const total = Math.round(durationSeconds);
    const hrs = Math.floor(total / 3600);
    const mins = Math.floor((total % 3600) / 60);
    const secs = total % 60;
    if (hrs > 0) {
      return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    }
    return `${mins}:${String(secs).padStart(2, "0")}`;
  }
  return "";
}

function inferRigKind(instrumentId: string | undefined, category?: string): TargetTrackKind {
  const id = (instrumentId ?? "").trim().toLowerCase();
  if (id === "audio") return "audio";
  if (
    id === "drums" ||
    id.includes("drum") ||
    id.endsWith("-kit") ||
    (category ?? "").trim().toLowerCase() === "drums"
  ) {
    return "drum";
  }
  return "midi";
}

function isTargetCompatible(
  rigKind: TargetTrackKind,
  activeTrackName?: string,
  activeTrackKind?: TargetTrackKind | null,
): boolean {
  if (!activeTrackName?.trim()) return false;
  if (!activeTrackKind) return true;
  if (rigKind === "audio") return activeTrackKind === "audio";
  if (rigKind === "drum") return activeTrackKind === "drum";
  return activeTrackKind === "midi" || activeTrackKind === "chord";
}

interface ChainStages {
  readonly source: string;
  readonly amp: string | null;
  readonly effects: readonly string[];
}

function extractChainStages(
  instrumentId: string | undefined,
  instrumentLabel: string | undefined,
  fx: Effects | undefined,
): ChainStages {
  const source = formatInstrumentName(instrumentId, instrumentLabel);
  if (!fx) {
    return { source, amp: null, effects: [] };
  }

  let amp: string | null = null;
  if (fx.amp && fx.amp !== "off") {
    const ampName = AMP_LABELS[fx.amp] ?? fx.amp;
    const gain = typeof fx.ampGain === "number" && fx.ampGain > 0 ? ` · ${Math.round(fx.ampGain)}%` : "";
    amp = `${ampName}${gain}`;
  }

  const effects: string[] = [];
  const compAmount = typeof fx.compression === "number" ? fx.compression : 0;
  if (compAmount > 0 || (fx.compModel && typeof fx.compRatio === "number" && fx.compRatio > 1.2)) {
    const compName = (fx.compModel && COMP_LABELS[fx.compModel]) || "Comp";
    const detail = compAmount > 0 ? ` ${Math.round(compAmount)}%` : "";
    effects.push(`${compName}${detail}`);
  }

  const eqActive =
    (typeof fx.low === "number" && Math.abs(fx.low) >= 1) ||
    (typeof fx.mid === "number" && Math.abs(fx.mid) >= 1) ||
    (typeof fx.high === "number" && Math.abs(fx.high) >= 1) ||
    (typeof fx.presence === "number" && Math.abs(fx.presence) >= 1) ||
    (typeof fx.hpf === "number" && fx.hpf >= 40) ||
    (typeof fx.lpf === "number" && fx.lpf < 16000);
  if (eqActive) effects.push("EQ");

  if (typeof fx.tape === "number" && fx.tape > 0) effects.push(`Tape ${Math.round(fx.tape)}%`);
  if (typeof fx.chorus === "number" && fx.chorus > 0) effects.push(`Chorus ${Math.round(fx.chorus)}%`);
  if (typeof fx.phaser === "number" && fx.phaser > 0) effects.push(`Phaser ${Math.round(fx.phaser)}%`);

  const delayVal =
    typeof fx.delayMix === "number" && fx.delayMix > 0
      ? fx.delayMix
      : typeof fx.delay === "number" && fx.delay > 0
        ? fx.delay
        : 0;
  if (delayVal > 0) effects.push(`Delay ${Math.round(delayVal)}%`);

  if (typeof fx.reverb === "number" && fx.reverb > 0) effects.push(`Reverb ${Math.round(fx.reverb)}%`);

  return { source, amp, effects };
}

function summarizeTonalCue(stages: ChainStages, fallback?: string): string {
  const parts: string[] = [stages.source];
  if (stages.amp) parts.push(stages.amp.replace(" · ", " "));
  if (stages.effects.length > 0) {
    parts.push(stages.effects.slice(0, 2).join(" · "));
  }
  if (parts.length > 1) return parts.join(" → ");
  if (fallback && fallback.trim()) return fallback.trim();
  return `${stages.source} · Instrument only`;
}

function renderChainDiagram(stages: ChainStages, isInstrumentOnly: boolean): string {
  const nodes: string[] = [];

  nodes.push(`<div class="ss-stage ss-stage--inst">
    <span class="ss-stage-kicker">Instrument</span>
    <span class="ss-stage-value">${esc(stages.source)}</span>
  </div>`);

  if (!isInstrumentOnly) {
    nodes.push('<span class="ss-stage-arrow" aria-hidden="true">→</span>');
    nodes.push(`<div class="ss-stage ss-stage--amp${stages.amp ? "" : " is-bypass"}">
      <span class="ss-stage-kicker">Amp</span>
      <span class="ss-stage-value">${esc(stages.amp ?? "Direct / Bypass")}</span>
    </div>`);

    nodes.push('<span class="ss-stage-arrow" aria-hidden="true">→</span>');
    nodes.push(`<div class="ss-stage ss-stage--fx${stages.effects.length > 0 ? "" : " is-bypass"}">
      <span class="ss-stage-kicker">Effects</span>
      <span class="ss-stage-value">${
        stages.effects.length > 0
          ? stages.effects.map((fxName) => `<span class="ss-fx-tag">${esc(fxName)}</span>`).join("")
          : "Dry"
      }</span>
    </div>`);
  } else {
    nodes.push('<span class="ss-stage-arrow" aria-hidden="true">→</span>');
    nodes.push(`<div class="ss-stage ss-stage--fx is-bypass">
      <span class="ss-stage-kicker">Amp &amp; FX</span>
      <span class="ss-stage-value">Instrument only (keeps current track FX)</span>
    </div>`);
  }

  return `<div class="ss-chain-diagram" role="group" aria-label="Signal chain">${nodes.join("")}</div>`;
}

function computeCounts(response: SmartSearchResponse): Record<SearchCategoryFilter, number> {
  const derived: Record<SearchCategoryFilter, number> = {
    all: response.results.length,
    recipe: 0,
    instrument: 0,
    effect: 0,
    lesson: 0,
    session: 0,
    guide: 0,
  };

  for (const item of response.results) {
    if (item.kind in derived) {
      derived[item.kind] += 1;
    }
  }

  const provided = response.counts;
  if (!provided) {
    if (typeof response.totalCount === "number") {
      derived.all = response.totalCount;
    }
    return derived;
  }

  return {
    all:
      typeof provided.all === "number"
        ? provided.all
        : typeof response.totalCount === "number"
          ? response.totalCount
          : derived.all,
    recipe: typeof provided.recipe === "number" ? provided.recipe : derived.recipe,
    instrument: typeof provided.instrument === "number" ? provided.instrument : derived.instrument,
    effect: typeof provided.effect === "number" ? provided.effect : derived.effect,
    lesson: typeof provided.lesson === "number" ? provided.lesson : derived.lesson,
    session: typeof provided.session === "number" ? provided.session : derived.session,
    guide: typeof provided.guide === "number" ? provided.guide : derived.guide,
  };
}

type SelectableEntry =
  | { readonly key: string; readonly kind: "ai"; readonly rig: SynthesizedRig }
  | { readonly key: string; readonly kind: SearchResultKind; readonly item: SearchResultItem };

function renderRow(entry: SelectableEntry, isSelected: boolean): string {
  // Arrow keys move the current row. Tab should reach the selected action
  // and its details without crossing every other result in the list.
  const rowTabIndex = isSelected ? 0 : -1;
  if (entry.kind === "ai") {
    const rig = entry.rig;
    const title = rig.title?.trim() || rig.name?.trim() || "Suggested Studio Rig";
    const stages = extractChainStages(rig.instrument, rig.instrumentLabel, rig.fx);
    const cue = summarizeTonalCue(stages, rig.reasoning ?? rig.summary);
    const auditionLabel = rig.instrument === "audio" ? "Preview" : "Audition";

    return `<div class="ss-row ss-row--ai${isSelected ? " is-selected" : ""}" data-ss-row="${esc(entry.key)}">
  <button type="button" tabindex="${rowTabIndex}" class="ss-row-select" data-act="ss-select-result" data-ss-key="${esc(entry.key)}" aria-current="${isSelected ? "true" : "false"}">
    <span class="ss-row-top">
      <span class="ss-row-title">${esc(title)}</span>
      <span class="ss-kind-pill ss-kind-pill--ai">Suggested Rig</span>
    </span>
    <span class="ss-row-cue">${esc(cue)}</span>
  </button>
  <button type="button" tabindex="${rowTabIndex}" class="ss-row-action ss-row-audition" data-act="ss-audition" data-custom="true" data-instrument="${esc(rig.instrument)}" aria-label="Audition ${esc(title)}">▶ ${auditionLabel}</button>
</div>`;
  }

  const item = entry.item;

  if (item.kind === "recipe") {
    const r = item.recipe;
    const recipeId = r?.id ?? item.id;
    const title = r?.title ?? item.title;
    const artist = r?.artist ?? item.artist ?? item.subtitle ?? "";
    const instrumentId = r?.instrument ?? item.instrument ?? item.instrumentId ?? "electric-clean";
    const instrumentLabel = (r && "instrumentLabel" in r ? r.instrumentLabel : undefined) ?? item.instrumentLabel;
    const fx = r?.fx ?? item.fx;
    const stages = extractChainStages(instrumentId, instrumentLabel, fx);
    const cue = summarizeTonalCue(stages, r?.whyItSoundsLikeIt ?? item.description);
    const displayTitle =
      artist && !title.toLowerCase().includes(artist.toLowerCase()) ? `${artist} · ${title}` : title;
    const auditionLabel = instrumentId === "audio" ? "Preview" : "Audition";

    return `<div class="ss-row ss-row--recipe${isSelected ? " is-selected" : ""}" data-ss-row="${esc(entry.key)}">
  <button type="button" tabindex="${rowTabIndex}" class="ss-row-select" data-act="ss-select-result" data-ss-key="${esc(entry.key)}" aria-current="${isSelected ? "true" : "false"}">
    <span class="ss-row-top">
      <span class="ss-row-title">${esc(displayTitle)}</span>
      <span class="ss-kind-pill ss-kind-pill--recipe">Tone Rig</span>
    </span>
    <span class="ss-row-cue">${esc(cue)}</span>
  </button>
  <button type="button" tabindex="${rowTabIndex}" class="ss-row-action ss-row-audition" data-act="ss-audition" data-recipe="${esc(recipeId)}" data-instrument="${esc(instrumentId)}" aria-label="Audition ${esc(displayTitle)}">▶ ${auditionLabel}</button>
</div>`;
  }

  if (item.kind === "instrument") {
    const instrumentId = item.instrumentId ?? item.instrument ?? item.id;
    const category = item.category ?? item.domain ?? "Instrument";
    const cue = item.description ?? item.summary ?? item.subtitle ?? "Studio instrument";
    const auditionLabel = instrumentId === "audio" ? "Preview" : "Audition";

    return `<div class="ss-row ss-row--instrument${isSelected ? " is-selected" : ""}" data-ss-row="${esc(entry.key)}">
  <button type="button" tabindex="${rowTabIndex}" class="ss-row-select" data-act="ss-select-result" data-ss-key="${esc(entry.key)}" aria-current="${isSelected ? "true" : "false"}">
    <span class="ss-row-top">
      <span class="ss-row-title">${esc(item.title)}</span>
      <span class="ss-kind-pill ss-kind-pill--instrument">${esc(category)}</span>
    </span>
    <span class="ss-row-cue">${esc(cue)}</span>
  </button>
  <button type="button" tabindex="${rowTabIndex}" class="ss-row-action ss-row-audition" data-act="ss-audition" data-instrument="${esc(instrumentId)}" aria-label="Audition ${esc(item.title)}">▶ ${auditionLabel}</button>
</div>`;
  }

  if (item.kind === "effect") {
    const typeId = item.effectTypeId ?? item.id.replace(/^effect:/, "");
    const cat = item.category ?? "Effect";
    const cue = item.summary ?? item.description ?? item.subtitle ?? "Built-in insert effect";
    return `<div class="ss-row ss-row--effect${isSelected ? " is-selected" : ""}" data-ss-row="${esc(entry.key)}">
  <button type="button" tabindex="${rowTabIndex}" class="ss-row-select" data-act="ss-select-result" data-ss-key="${esc(entry.key)}" aria-current="${isSelected ? "true" : "false"}">
    <span class="ss-row-top">
      <span class="ss-row-title">${esc(item.title)}</span>
      <span class="ss-kind-pill ss-kind-pill--effect">${esc(cat)}</span>
    </span>
    <span class="ss-row-cue">${esc(cue)}</span>
  </button>
  <button type="button" tabindex="${rowTabIndex}" class="ss-row-action ss-row-open" data-act="ss-add-effect" data-plugin-type="${esc(typeId)}" aria-label="Insert ${esc(item.title)}">Insert</button>
</div>`;
  }

  if (item.kind === "lesson") {
    const pill = item.level ? `Lesson · ${item.level}` : "Lesson";
    const cue = item.goal ?? item.description ?? item.summary ?? item.subtitle ?? "Interactive studio lesson";

    return `<div class="ss-row ss-row--lesson${isSelected ? " is-selected" : ""}" data-ss-row="${esc(entry.key)}">
  <button type="button" tabindex="${rowTabIndex}" class="ss-row-select" data-act="ss-select-result" data-ss-key="${esc(entry.key)}" aria-current="${isSelected ? "true" : "false"}">
    <span class="ss-row-top">
      <span class="ss-row-title">${esc(item.title)}</span>
      <span class="ss-kind-pill ss-kind-pill--lesson">${esc(pill)}</span>
    </span>
    <span class="ss-row-cue">${esc(cue)}</span>
  </button>
  <button type="button" tabindex="${rowTabIndex}" class="ss-row-action ss-row-open" data-act="ss-open-lesson" data-lesson="${esc(item.lesson?.id ?? item.id.replace(/^lesson:/, ""))}" aria-label="Open lesson ${esc(item.title)}">Open</button>
</div>`;
  }

  if (item.kind === "session") {
    const speaker = item.artist ?? item.channel ?? item.teacher ?? item.subtitle ?? "";
    const duration = formatDuration(item.duration, item.durationSeconds);
    const cue = [speaker, duration, item.description ?? item.summary ?? ""].filter(Boolean).join(" · ") || "Guided session";

    return `<div class="ss-row ss-row--session${isSelected ? " is-selected" : ""}" data-ss-row="${esc(entry.key)}">
  <button type="button" tabindex="${rowTabIndex}" class="ss-row-select" data-act="ss-select-result" data-ss-key="${esc(entry.key)}" aria-current="${isSelected ? "true" : "false"}">
    <span class="ss-row-top">
      <span class="ss-row-title">${esc(item.title)}</span>
      <span class="ss-kind-pill ss-kind-pill--session">Session</span>
    </span>
    <span class="ss-row-cue">${esc(cue)}</span>
  </button>
  <button type="button" tabindex="${rowTabIndex}" class="ss-row-action ss-row-open" data-act="ss-open-session" data-session="${esc(item.session?.id ?? item.id.replace(/^session:/, ""))}" aria-label="Open session ${esc(item.title)}">Open</button>
</div>`;
  }

  // guide
  const anchor = item.anchor ?? item.sectionId ?? item.id;
  const href = `./guide.html#${safeFragment(anchor)}`;
  const category = item.category ?? item.domain ?? "Gear Guide";
  const cue = item.summary ?? item.description ?? item.subtitle ?? "Studio Gear Guide reference";

  return `<div class="ss-row ss-row--guide${isSelected ? " is-selected" : ""}" data-ss-row="${esc(entry.key)}">
  <button type="button" tabindex="${rowTabIndex}" class="ss-row-select" data-act="ss-select-result" data-ss-key="${esc(entry.key)}" aria-current="${isSelected ? "true" : "false"}">
    <span class="ss-row-top">
      <span class="ss-row-title">${esc(item.title)}</span>
      <span class="ss-kind-pill ss-kind-pill--guide">${esc(category)}</span>
    </span>
    <span class="ss-row-cue">${esc(cue)}</span>
  </button>
  <a tabindex="${rowTabIndex}" class="ss-row-action ss-row-open" href="${esc(href)}" target="_blank" rel="noopener" aria-label="Open ${esc(item.title)} in Studio Guide">Guide ↗</a>
</div>`;
}

function renderDisclosure(
  summaryLabel: string,
  blocks: readonly string[],
): string {
  const nonEmpty = blocks.filter(Boolean);
  if (nonEmpty.length === 0) return "";
  return `<details class="ss-disclosure">
    <summary class="ss-disclosure-summary">${esc(summaryLabel)}</summary>
    <div class="ss-disclosure-body">${nonEmpty.join("")}</div>
  </details>`;
}

function renderDetailPane(
  entry: SelectableEntry,
  activeTrackName?: string,
  activeTrackKind?: TargetTrackKind | null,
  viewOpts?: SmartSearchModalViewOptions,
): string {
  const trimmedTrack = activeTrackName?.trim() ?? "";
  const targetKindLabel = activeTrackKind ? TRACK_KIND_LABELS[activeTrackKind] : "";

  if (entry.kind === "ai") {
    const rig = entry.rig;
    const title = rig.title?.trim() || rig.name?.trim() || "Suggested Studio Rig";
    const reasoning = rig.reasoning?.trim() || rig.summary?.trim() || "";
    const stages = extractChainStages(rig.instrument, rig.instrumentLabel, rig.fx);
    const rigKind = inferRigKind(rig.instrument);
    const compatible = isTargetCompatible(rigKind, trimmedTrack, activeTrackKind);
    const applyLabel = trimmedTrack ? `Apply to ${trimmedTrack}` : "Apply to Track";
    const metaPills: string[] = [];
    if (typeof rig.bpm === "number" && rig.bpm > 0) metaPills.push(`${Math.round(rig.bpm)} BPM`);
    if (rig.key && rig.key.trim()) metaPills.push(`Key of ${rig.key.trim()}`);

    const consequence = compatible
      ? `${rig.instrument === "audio" ? "Updates strip effects" : `Updates the instrument (${esc(stages.source)}) and strip effects`} on <strong>${esc(trimmedTrack)}</strong>. Existing inserts and automation stay in place.`
      : trimmedTrack
        ? `<strong>${esc(trimmedTrack)}</strong> is a ${esc(targetKindLabel || "different")} track. Use <strong>Create track</strong> to add this ${esc(TRACK_KIND_LABELS[rigKind])} rig without altering ${esc(trimmedTrack)}.`
        : `No active track selected. <strong>Create track</strong> adds a new ${esc(TRACK_KIND_LABELS[rigKind])} track with this rig.`;

    const disclosure = renderDisclosure("Why this rig fits & studio note", [
      reasoning ? `<p class="ss-detail-note">${esc(reasoning)}</p>` : "",
      `<p class="ss-detail-caveat">Starting-point estimate synthesized locally from your query, not a historic session sheet.</p>`,
    ]);

    return `<section class="ss-detail-card ss-detail-card--ai" aria-label="Selected result details">
  <div class="ss-detail-head">
    <div class="ss-detail-pills">
      <span class="ss-kind-pill ss-kind-pill--ai">Suggested Rig</span>
      ${metaPills.map((m) => `<span class="ss-meta-pill">${esc(m)}</span>`).join("")}
    </div>
    <h3 id="ss-selection-title" class="ss-detail-title">${esc(title)}</h3>
  </div>
  ${renderChainDiagram(stages, false)}
  <p class="ss-consequence-note${compatible ? "" : " is-warn"}">${consequence}</p>
  <div class="ss-detail-actions">
    <button type="button" class="ss-btn ss-btn--ghost" data-act="ss-audition" data-custom="true" data-instrument="${esc(rig.instrument)}">▶ ${rig.instrument === "audio" ? "Preview FX on choir" : "Audition"}</button>
    ${
      compatible
        ? `<button type="button" class="ss-btn ss-btn--primary" ${viewOpts?.activeTrack && (viewOpts.activeTrack.samplerPatch || viewOpts.activeTrack.synthPatch || viewOpts.activeTrack.wamInstrument || viewOpts.activeTrack.fx?.cabIrAssetId) ? 'disabled title="Create a track to protect this custom sound"' : ""} data-act="ss-apply-custom">${esc(applyLabel)}</button>
           <button type="button" class="ss-btn ss-btn--secondary" data-act="ss-new-track-custom">Create track</button>`
        : `<button type="button" class="ss-btn ss-btn--primary" data-act="ss-new-track-custom">Create track</button>
           ${trimmedTrack ? `<button type="button" class="ss-btn ss-btn--disabled" disabled title="Incompatible with ${esc(trimmedTrack)} (${esc(targetKindLabel)})">${esc(applyLabel)}</button>` : ""}`
    }
  </div>
  ${disclosure}
</section>`;
  }

  const item = entry.item;

  if (item.kind === "recipe") {
    const r = item.recipe;
    const recipeId = r?.id ?? item.id;
    const title = r?.title ?? item.title;
    const artist = r?.artist ?? item.artist ?? item.subtitle ?? "";
    const domain = r?.domain ?? item.domain ?? item.category ?? "Tone Rig";
    const instrumentId = r?.instrument ?? item.instrument ?? item.instrumentId ?? "electric-clean";
    const instrumentLabel = (r && "instrumentLabel" in r ? r.instrumentLabel : undefined) ?? item.instrumentLabel;
    const fx = r?.fx ?? item.fx;
    const why = r?.whyItSoundsLikeIt ?? item.whyItSoundsLikeIt ?? item.description ?? item.summary ?? "";
    const tip = r?.playingTip ?? item.playingTip ?? "";
    const progression = r?.progression ?? item.progression ?? "";
    const bpm = r?.bpm ?? item.bpm;
    const key = r?.key ?? item.key;
    const tempoChange = bpm && Number.isFinite(bpm)
      ? " and set starting tempo to " + Math.max(40, Math.min(220, Math.round(bpm))) + " BPM"
      : "";

    const stages = extractChainStages(instrumentId, instrumentLabel, fx);
    const rigKind = inferRigKind(instrumentId, domain);
    const compatible = isTargetCompatible(rigKind, trimmedTrack, activeTrackKind);
    const applyLabel = trimmedTrack ? `Apply to ${trimmedTrack}` : "Apply to Track";

    const metaBits: string[] = [];
    if (typeof bpm === "number" && bpm > 0) metaBits.push(`${Math.round(bpm)} BPM`);
    if (key && key.trim()) metaBits.push(key.trim());

    const consequence = compatible
      ? `Replaces instrument (<strong>${esc(stages.source)}</strong>)${fx ? " and FX chain" : ""} on <strong>${esc(trimmedTrack)}</strong>. Auditioning never modifies your song.`
      : trimmedTrack
        ? `<strong>${esc(trimmedTrack)}</strong> is a ${esc(targetKindLabel || "different")} track. Use <strong>Create track</strong> to add this ${esc(TRACK_KIND_LABELS[rigKind])} rig without altering ${esc(trimmedTrack)}.`
        : `No active track selected. <strong>Create track</strong> adds a new track with this tone rig.`;

    const applyMode: ApplyMode = viewOpts?.applyMode ?? "replace";
    const previewPhase = viewOpts?.previewPhase ?? "idle";
    const isFullRecipe = Boolean(r && "whyItSoundsLikeIt" in r && "tags" in r && "lessonIds" in r);
    const resolved: ResolvedRecipeChain | null = isFullRecipe
      ? resolveRecipeChain(r as ToneRecipe, { macroValues: viewOpts?.macroValues })
      : null;
    const plan = resolved && viewOpts?.activeTrack
      ? buildTrackApplyPlan(viewOpts.activeTrack, resolved, applyMode, { allTracks: viewOpts.allTracks })
      : null;

    const reasonsHtml = item.reasons && item.reasons.length > 0
      ? `<div class="ss-reasons" aria-label="Match rationale">${item.reasons.map((rsn) => `<span class="ss-reason-chip">${esc(rsn)}</span>`).join("")}</div>`
      : "";

    const chainDevicesHtml = resolved
      ? `<div class="ss-w11-chain" aria-label="Ordered signal chain">
          <div class="ss-w11-chain-head">
            <span class="ss-w11-interp">${esc(resolved.interpretationLabel)}</span>
            <span class="ss-w11-comp">Output trim: <strong>${resolved.outputCompensationDb >= 0 ? "+" : ""}${resolved.outputCompensationDb.toFixed(1)} dB</strong></span>
          </div>
          ${resolved.instrumentSubstitutedFrom ? `<p>Using ${esc(resolved.instrumentLabel)} in place of ${esc(resolved.instrumentSubstitutedFrom)}</p>` : ""}
          <ol class="ss-w11-devices">
            ${resolved.devices.map((slot) => {
              const badge =
                slot.status === "substituted"
                  ? `<span class="ss-sub-badge is-sub" title="${esc(slot.substitutionReason ?? "Substituted")}">Substituted</span>`
                  : slot.status === "unavailable"
                    ? `<span class="ss-sub-badge is-unavail" title="${esc(slot.substitutionReason ?? "Unavailable")}">Unavailable</span>`
                    : "";
              const paramsStr = slot.formattedParams
                .map(formatRecipeParam).join(" · ");
              return `<li class="ss-w11-device"><strong>${esc(slot.name)}</strong> ${badge}<span class="ss-w11-params">${esc(paramsStr)}</span></li>`;
            }).join("")}
          </ol>
          <p class="ss-w11-listening"><strong>Listening note:</strong> ${esc(resolved.listeningNote)}</p>
          ${resolved.alternative ? `<p class="ss-w11-alt"><strong>Alternative (${esc(resolved.alternative.label)}):</strong> ${esc(resolved.alternative.description)}</p>` : ""}
        </div>`
      : "";

    const macrosHtml = resolved
      ? `<div class="ss-w11-macros" aria-label="Editable tone macros">
          ${resolved.macros.map((m, idx) => {
            const cur = resolved.macroValues[idx];
            return `<label class="ss-macro-row">
              <span class="ss-macro-label">${esc(m.label)}</span>
              <input type="range" class="ss-macro-slider" data-ss-macro="${idx}" data-recipe="${esc(recipeId)}" min="${m.min}" max="${m.max}" step="${m.max - m.min <= 15 ? "0.5" : "1"}" value="${cur}" aria-label="${esc(m.label)}" />
              <output class="ss-macro-val">${cur}${m.unit ? ` ${esc(m.unit)}` : ""}</output>
            </label>`;
          }).join("")}
        </div>`
      : "";

    const modeAndDiffHtml = compatible && trimmedTrack
      ? `<div class="ss-apply-mode-bar" role="group" aria-label="Apply mode">
          <button type="button" class="ss-mode-btn${applyMode === "replace" ? " is-active" : ""}" data-act="ss-apply-mode" data-mode="replace" aria-pressed="${applyMode === "replace" ? "true" : "false"}">Replace chain</button>
          <button type="button" class="ss-mode-btn${applyMode === "append" ? " is-active" : ""}" data-act="ss-apply-mode" data-mode="append" aria-pressed="${applyMode === "append" ? "true" : "false"}">Append inserts</button>
        </div>
        ${plan ? `<div class="ss-diff-preview${plan.budgetOk ? "" : " is-warn"}">
          <span><strong>Change preview:</strong> ${plan.mode === "replace" ? "Replace" : "Append"} (${plan.insertDelta.beforeCount} → ${plan.insertDelta.afterCount} inserts${plan.instrumentChange ? ` · ${esc(plan.instrumentChange)}` : ""}). ${esc(plan.preservedSummary)}</span>
          ${plan.stripFxChanges.length ? `<details><summary>Channel strip changes (${plan.stripFxChanges.length})</summary>${plan.stripFxChanges.map(esc).join(" · ")}</details>` : ""}
          ${!plan.compatible && plan.incompatibilityReason ? `<span class="ss-diff-warn">${esc(plan.incompatibilityReason)}</span>` : ""}
          ${!plan.budgetOk && plan.budgetReason ? `<span class="ss-diff-warn">${esc(plan.budgetReason)}</span>` : ""}
        </div>` : ""}`
      : "";

    const disclosure = renderDisclosure("Tone notes, playing tip & match rationale", [
      why ? `<p class="ss-detail-note">${esc(why)}</p>` : "",
      tip ? `<p class="ss-detail-tip"><strong>Playing tip:</strong> ${esc(tip)}</p>` : "",
      progression ? `<p class="ss-detail-tip"><strong>Progression:</strong> <code>${esc(progression)}</code></p>` : "",
      item.matchedTerms && item.matchedTerms.length > 0
        ? `<p class="ss-why-terms"><strong>Matched:</strong> ${item.matchedTerms.slice(0, 6).map((t) => `<span>${esc(t)}</span>`).join(" ")}</p>`
        : "",
    ]);

    return `<section class="ss-detail-card ss-detail-card--recipe" aria-label="Selected result details">
  <div class="ss-detail-head">
    <div class="ss-detail-pills">
      <span class="ss-kind-pill ss-kind-pill--recipe">${esc(domain)}</span>
      ${metaBits.map((m) => `<span class="ss-meta-pill">${esc(m)}</span>`).join("")}
    </div>
    <h3 id="ss-selection-title" class="ss-detail-title">${artist && !title.toLowerCase().includes(artist.toLowerCase()) ? `<span class="ss-detail-artist">${esc(artist)}</span> · ` : ""}${esc(title)}</h3>
    ${reasonsHtml}
  </div>
  ${renderChainDiagram(stages, false)}
  ${macrosHtml}
  <div class="ss-detail-actions">
    <button type="button" class="ss-btn ss-btn--ghost" data-act="ss-audition" data-recipe="${esc(recipeId)}" data-instrument="${esc(instrumentId)}">▶ ${instrumentId === "audio" ? "Preview FX on choir" : "Preview"}</button>
    <button type="button" class="ss-btn ss-btn--ghost" data-act="ss-preview-stop"${previewPhase === "idle" ? " disabled" : ""}>■ Stop</button>
    <button type="button" class="ss-btn ss-btn--ghost${previewPhase === "dry" ? " is-active" : ""}" data-act="ss-compare-dry" data-recipe="${esc(recipeId)}" data-instrument="${esc(instrumentId)}" aria-pressed="${previewPhase === "dry" ? "true" : "false"}">Compare dry</button>
  </div>
  ${modeAndDiffHtml}
  <p class="ss-consequence-note${compatible ? "" : " is-warn"}">${plan && compatible ? "Preview plays the recipe on an isolated source. Append adds only its inserts." : consequence}</p>
  <div class="ss-detail-actions">
    ${
      compatible
        ? `<button type="button" class="ss-btn ss-btn--primary" data-act="ss-apply-recipe" data-recipe="${esc(recipeId)}" data-mode="${applyMode}"${plan && (!plan.compatible || !plan.budgetOk) ? " disabled" : ""}>${esc(applyMode === "append" ? `Append to ${trimmedTrack}` : applyLabel)}</button>
           <button type="button" class="ss-btn ss-btn--secondary" data-act="ss-new-track-recipe" data-recipe="${esc(recipeId)}">Create track</button>`
        : `<button type="button" class="ss-btn ss-btn--primary" data-act="ss-new-track-recipe" data-recipe="${esc(recipeId)}">Create track</button>
           ${trimmedTrack ? `<button type="button" class="ss-btn ss-btn--disabled" disabled title="Incompatible with ${esc(trimmedTrack)} (${esc(targetKindLabel)})">${esc(applyLabel)}</button>` : ""}`
    }
    <button type="button" class="ss-btn ss-btn--secondary" data-act="ss-save-preset" data-recipe="${esc(recipeId)}">Save insert preset</button>
    <span role="status" id="ss-preset-notice"></span>
    ${
      progression
        ? `<button type="button" class="ss-btn ss-btn--accent" data-act="ss-load-chords" data-recipe="${esc(recipeId)}" title="Append ${esc(progression)} to your Chords track${tempoChange}">Load chords${tempoChange}</button>`
        : ""
    }
  </div>
  ${chainDevicesHtml}
  ${disclosure}
</section>`;
  }

  if (item.kind === "instrument") {
    const instrumentId = item.instrumentId ?? item.instrument ?? item.id;
    const category = item.category ?? item.domain ?? "Instrument";
    const desc = item.description ?? item.summary ?? item.subtitle ?? "";
    const stages = extractChainStages(instrumentId, item.title, undefined);
    const rigKind = inferRigKind(instrumentId, category);
    const compatible = isTargetCompatible(rigKind, trimmedTrack, activeTrackKind);
    const applyLabel = trimmedTrack ? `Apply to ${trimmedTrack}` : "Apply to Track";

    const consequence = compatible
      ? `Switches instrument on <strong>${esc(trimmedTrack)}</strong> to <strong>${esc(item.title)}</strong> while keeping existing track FX. Auditioning never changes your song.`
      : trimmedTrack
        ? `<strong>${esc(trimmedTrack)}</strong> is a ${esc(targetKindLabel || "different")} track. Use <strong>Create track</strong> to add a new ${esc(TRACK_KIND_LABELS[rigKind])} track.`
        : `No active track selected. <strong>Create track</strong> adds a new ${esc(TRACK_KIND_LABELS[rigKind])} track.`;

    const disclosure = renderDisclosure("Sound notes & match rationale", [
      desc ? `<p class="ss-detail-note">${esc(desc)}</p>` : "",
      item.matchedTerms && item.matchedTerms.length > 0
        ? `<p class="ss-why-terms"><strong>Matched:</strong> ${item.matchedTerms.slice(0, 6).map((t) => `<span>${esc(t)}</span>`).join(" ")}</p>`
        : "",
    ]);

    return `<section class="ss-detail-card ss-detail-card--instrument" aria-label="Selected result details">
  <div class="ss-detail-head">
    <div class="ss-detail-pills">
      <span class="ss-kind-pill ss-kind-pill--instrument">${esc(category)}</span>
    </div>
    <h3 id="ss-selection-title" class="ss-detail-title">${esc(item.title)}</h3>
  </div>
  ${renderChainDiagram(stages, true)}
  <p class="ss-consequence-note${compatible ? "" : " is-warn"}">${consequence}</p>
  <div class="ss-detail-actions">
    <button type="button" class="ss-btn ss-btn--ghost" data-act="ss-audition" data-instrument="${esc(instrumentId)}">▶ ${instrumentId === "audio" ? "Preview FX on choir" : "Audition"}</button>
    ${
      compatible
        ? `<button type="button" class="ss-btn ss-btn--primary" data-act="ss-use-instrument" data-instrument="${esc(instrumentId)}">${esc(applyLabel)}</button>
           <button type="button" class="ss-btn ss-btn--secondary" data-act="ss-add-instrument" data-instrument="${esc(instrumentId)}">Create track</button>`
        : `<button type="button" class="ss-btn ss-btn--primary" data-act="ss-add-instrument" data-instrument="${esc(instrumentId)}">Create track</button>
           ${trimmedTrack ? `<button type="button" class="ss-btn ss-btn--disabled" disabled title="Incompatible with ${esc(trimmedTrack)} (${esc(targetKindLabel)})">${esc(applyLabel)}</button>` : ""}`
    }
  </div>
  ${disclosure}
</section>`;
  }

  if (item.kind === "effect") {
    const typeId = item.effectTypeId ?? item.id.replace(/^effect:/, "");
    const dev = item.effectDevice;
    const cat = item.category ?? dev?.category ?? "Effect";
    const desc = item.summary ?? item.description ?? "";
    const reasonsHtml = item.reasons && item.reasons.length > 0
      ? `<div class="ss-reasons">${item.reasons.map((rsn) => `<span class="ss-reason-chip">${esc(rsn)}</span>`).join("")}</div>`
      : "";
    const paramsHtml = dev?.parameters?.length
      ? `<ul class="ss-w11-devices">${dev.parameters.slice(0, 6).map((pm) => `<li class="ss-w11-device"><strong>${esc(pm.label)}</strong> <span class="ss-w11-params">Default: ${esc(String(pm.defaultValue))}${pm.unit && pm.unit !== "bool" && pm.unit !== "enum" ? ` ${esc(pm.unit)}` : ""}</span></li>`).join("")}</ul>`
      : "";
    return `<section class="ss-detail-card ss-detail-card--effect" aria-label="Selected result details">
  <div class="ss-detail-head">
    <div class="ss-detail-pills"><span class="ss-kind-pill ss-kind-pill--effect">${esc(cat)}</span><span class="ss-meta-pill">Insert Effect</span></div>
    <h3 id="ss-selection-title" class="ss-detail-title">${esc(item.title)}</h3>
    ${reasonsHtml}
  </div>
  <p class="ss-detail-note">${esc(desc)}</p>
  ${paramsHtml}
  <div class="ss-detail-actions">
    <button type="button" class="ss-btn ss-btn--primary" data-act="ss-add-effect" data-plugin-type="${esc(typeId)}"${trimmedTrack ? "" : " disabled"}>${trimmedTrack ? `Insert on ${esc(trimmedTrack)}` : "Select a track to insert"}</button>
  </div>
</section>`;
  }

    if (item.kind === "lesson") {
    const pillParts = [item.category ?? item.domain, item.level].filter(
      (v): v is string => Boolean(v && v.trim()),
    );
    const pillText = pillParts.length > 0 ? pillParts.join(" · ") : "Lesson";
    const goal = item.goal ?? item.description ?? item.summary ?? item.subtitle ?? "";
    const disclosure = renderDisclosure("Match rationale", [
      item.matchedTerms && item.matchedTerms.length > 0
        ? `<p class="ss-why-terms"><strong>Matched:</strong> ${item.matchedTerms.slice(0, 6).map((t) => `<span>${esc(t)}</span>`).join(" ")}</p>`
        : "",
    ]);

    return `<section class="ss-detail-card ss-detail-card--lesson" aria-label="Selected result details">
  <div class="ss-detail-head">
    <div class="ss-detail-pills">
      <span class="ss-kind-pill ss-kind-pill--lesson">${esc(pillText)}</span>
    </div>
    <h3 id="ss-selection-title" class="ss-detail-title">${esc(item.title)}</h3>
  </div>
  ${goal ? `<p class="ss-detail-note">${esc(goal)}</p>` : ""}
  <p class="ss-consequence-note">Switches to the Lessons view without altering your current song.</p>
  <div class="ss-detail-actions">
    <button type="button" class="ss-btn ss-btn--primary" data-act="ss-open-lesson" data-lesson="${esc(item.lesson?.id ?? item.id.replace(/^lesson:/, ""))}">Open lesson</button>
  </div>
  ${disclosure}
</section>`;
  }

  if (item.kind === "session") {
    const speaker = item.artist ?? item.channel ?? item.teacher ?? item.subtitle ?? "";
    const duration = formatDuration(item.duration, item.durationSeconds);
    const desc = item.description ?? item.summary ?? "";
    const disclosure = renderDisclosure("Match rationale", [
      item.matchedTerms && item.matchedTerms.length > 0
        ? `<p class="ss-why-terms"><strong>Matched:</strong> ${item.matchedTerms.slice(0, 6).map((t) => `<span>${esc(t)}</span>`).join(" ")}</p>`
        : "",
    ]);

    return `<section class="ss-detail-card ss-detail-card--session" aria-label="Selected result details">
  <div class="ss-detail-head">
    <div class="ss-detail-pills">
      <span class="ss-kind-pill ss-kind-pill--session">${esc(speaker || "Session")}</span>
      ${duration ? `<span class="ss-meta-pill">${esc(duration)}</span>` : ""}
    </div>
    <h3 id="ss-selection-title" class="ss-detail-title">${esc(item.title)}</h3>
  </div>
  ${desc ? `<p class="ss-detail-note">${esc(desc)}</p>` : ""}
  <p class="ss-consequence-note">Opens this guided session in Lessons without altering your current song.</p>
  <div class="ss-detail-actions">
    <button type="button" class="ss-btn ss-btn--primary" data-act="ss-open-session" data-session="${esc(item.session?.id ?? item.id.replace(/^session:/, ""))}">Open session</button>
  </div>
  ${disclosure}
</section>`;
  }

  // guide
  const anchor = item.anchor ?? item.sectionId ?? item.id;
  const href = `./guide.html#${safeFragment(anchor)}`;
  const summary = item.summary ?? item.description ?? item.subtitle ?? "";
  const category = item.category ?? item.domain ?? "Gear Guide";
  const disclosure = renderDisclosure("Match rationale", [
    item.matchedTerms && item.matchedTerms.length > 0
      ? `<p class="ss-why-terms"><strong>Matched:</strong> ${item.matchedTerms.slice(0, 6).map((t) => `<span>${esc(t)}</span>`).join(" ")}</p>`
      : "",
  ]);

  return `<section class="ss-detail-card ss-detail-card--guide" aria-label="Selected result details">
  <div class="ss-detail-head">
    <div class="ss-detail-pills">
      <span class="ss-kind-pill ss-kind-pill--guide">${esc(category)}</span>
    </div>
    <h3 id="ss-selection-title" class="ss-detail-title">${esc(item.title)}</h3>
  </div>
  ${summary ? `<p class="ss-detail-note">${esc(summary)}</p>` : ""}
  <p class="ss-consequence-note">Opens the Studio Gear Guide in a new tab; your song stays open here.</p>
  <div class="ss-detail-actions">
    <a class="ss-btn ss-btn--guide" href="${esc(href)}" target="_blank" rel="noopener">Open in Studio Guide ↗</a>
  </div>
  ${disclosure}
</section>`;
}

function renderQuickPrompts(): string {
  return `<section class="ss-prompts" aria-label="Quick prompt ideas">
  <div class="ss-section-label">Try a Tone, Sound, or Studio Question</div>
  <div class="ss-prompt-grid">
    ${QUICK_SEARCH_PROMPTS.map(
      (chip) => `<button type="button" class="ss-prompt-chip" data-act="ss-prompt" data-query="${esc(chip.query)}">
      <span class="ss-prompt-text">${esc(chip.label)}</span>
      <span class="ss-prompt-tag">${esc(chip.tag)}</span>
    </button>`,
    ).join("")}
  </div>
</section>`;
}

export function renderSmartSearchTrigger(): string {
  return `<button type="button" class="ss-trigger-btn" data-act="ss-open" aria-haspopup="dialog" aria-controls="smart-search-modal" title="Smart Search (⌘K / Ctrl+K)">
  <svg class="ss-trigger-icon" aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>
  <span class="ss-trigger-label">Search tones, sounds, lessons...</span>
  <kbd class="ss-kbd">⌘K</kbd>
</button>`;
}

export function renderSmartSearchModal(
  response: SmartSearchResponse,
  isOpen: boolean,
  activeTrackName?: string,
  selectedResultKey?: string | null,
  activeTrackKind?: TargetTrackKind | null,
  viewOpts?: SmartSearchModalViewOptions,
): string {
  const query = response.query ?? "";
  const trimmedQuery = query.trim();
  const activeFilter: SearchCategoryFilter =
    response.filter ?? response.activeFilter ?? "all";
  const counts = computeCounts(response);

  const visibleResults =
    activeFilter === "all"
      ? response.results
      : response.results.filter((item) => item.kind === activeFilter);

  const showAiCard =
    Boolean(response.aiSuggestion) &&
    (activeFilter === "all" || activeFilter === "recipe");

  const entries: SelectableEntry[] = [];
  if (showAiCard && response.aiSuggestion) {
    entries.push({ key: smartSearchItemKey("ai", "suggested"), kind: "ai", rig: response.aiSuggestion });
  }
  for (const item of visibleResults) {
    entries.push({ key: smartSearchItemKey(item.kind, item.id), kind: item.kind, item });
  }

  const hasContent = entries.length > 0;
  const selectedEntry = hasContent
    ? (entries.find((e) => e.key === selectedResultKey) ?? entries[0])
    : null;

  const lowConfBanner =
    trimmedQuery &&
    hasContent &&
    (!showAiCard || (response.aiSuggestion && (response.aiSuggestion.confidence ?? 1) < 0.65)) &&
    (visibleResults.length === 0 || (visibleResults[0].score ?? 0) < 45)
      ? `<div class="ss-low-conf" role="status"><strong>Closest local matches:</strong> Try naming an instrument (&ldquo;felt piano&rdquo;, &ldquo;muted trumpet&rdquo;) or artist/song for tighter results.</div>`
      : "";

  const splitHtml =
    hasContent && selectedEntry
      ? `<div class="ss-split">
  <div class="ss-list-pane" role="group" aria-label="${trimmedQuery ? "Search results" : "Featured studio results"}">
    ${entries.map((entry) => renderRow(entry, entry.key === selectedEntry.key)).join("")}
  </div>
  <aside class="ss-detail-pane">
    ${renderDetailPane(selectedEntry, activeTrackName, activeTrackKind, viewOpts)}
  </aside>
</div>`
      : "";

  const bodyHtml = !trimmedQuery
    ? `${renderQuickPrompts()}${splitHtml}`
    : hasContent
      ? `${lowConfBanner}${splitHtml}`
      : `<div class="ss-empty" role="status">
          <p class="ss-empty-title">No exact matches for &ldquo;${esc(trimmedQuery)}&rdquo;</p>
          <p class="ss-empty-hint">${esc(response.fallbackGuidance ?? 'Try an artist or song ("John Mayer Gravity"), a sound texture ("warm felt piano"), or a studio topic ("compressor").')}</p>
          ${renderQuickPrompts()}
        </div>`;

  const trimmedTrack = activeTrackName?.trim() ?? "";
  const kindSuffix = activeTrackKind ? ` <span class="ss-target-kind">${esc(TRACK_KIND_LABELS[activeTrackKind])}</span>` : "";
  const trackBadge = trimmedTrack
    ? `<span class="ss-target-track" title="Changes apply to ${esc(trimmedTrack)}">Target: <strong>${esc(trimmedTrack)}</strong>${kindSuffix}</span>`
    : `<span class="ss-target-track is-none">Target: <strong>New track</strong></span>`;

  return `<div id="smart-search-modal" class="ss-backdrop${isOpen ? " is-open" : ""}" role="dialog" aria-modal="true" aria-labelledby="ss-modal-title"${isOpen ? "" : " hidden"}>
  <div class="ss-dialog" role="document">
    <h2 id="ss-modal-title" class="ss-sr-only">Universal Studio Smart Search</h2>
    <div class="ss-header">
      <div class="ss-search-row">
        <span class="ss-search-icon" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>
        </span>
        <input
          id="smart-search-input"
          class="ss-input"
          type="text"
          role="searchbox"
          ${hasContent ? 'aria-describedby="ss-browse-hint ss-selection-title"' : ""}
          inputmode="search"
          autocomplete="off"
          autocorrect="off"
          spellcheck="false"
          aria-label="Search tones, instruments, lessons, sessions, and studio gear guide"
          placeholder='Try "John Mayer Gravity", "warm felt piano", "compressor", or "fingerstyle"...'
          value="${esc(query)}"
        />
        ${
          trimmedQuery
            ? `<button type="button" class="ss-icon-btn ss-clear-btn" data-act="ss-clear" aria-label="Clear search" title="Clear search">Clear</button>`
            : ""
        }
        <button type="button" class="ss-icon-btn ss-close-btn" data-act="ss-close" aria-label="Close Smart Search" title="Close (Esc)">Esc</button>
      </div>
      <div class="ss-filter-bar">
        <div class="ss-filter-pills" role="group" aria-label="Filter results by category">
          ${CATEGORY_TABS.map((tab) => {
            const selected = activeFilter === tab.id;
            const count = counts[tab.id];
            return `<button type="button" class="ss-filter-pill${selected ? " is-active" : ""}" data-act="ss-filter" data-filter="${tab.id}" aria-pressed="${selected ? "true" : "false"}">${esc(tab.label)} <span class="ss-pill-count">${count}</span></button>`;
          }).join("")}
        </div>
        ${trackBadge}
      </div>
    </div>
    <div class="ss-body">
      ${bodyHtml}
    </div>
    <div class="ss-footer">
      <span id="ss-browse-hint" class="ss-footer-hint"><kbd class="ss-kbd">↑</kbd><kbd class="ss-kbd">↓</kbd> browse · Audition never alters your song</span>
      <span class="ss-footer-keys"><kbd class="ss-kbd">Esc</kbd> close</span>
    </div>
  </div>
</div>`;
}
