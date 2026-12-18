import { GUITAR_PRESETS } from "./guitarPresets.ts";
import {fxDetails,gearMatches,savedTones,slotOf} from "../toneBoard.ts";
import type { Effects } from "../../storage/project.ts";

// Pure, 100% XSS-safe HTML renderers for the Universal AI Smart Search Bar
// and Interactive Command Palette Overlay. Zero DOM dependencies.

export type SearchCategoryFilter =
  | "all"
  | "recipe"
  | "instrument"
  | "lesson"
  | "session"
  | "guide";

export type SearchResultKind = Exclude<SearchCategoryFilter, "all">;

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
  recipe?: ToneRecipePayload;

  // Instrument fields
  category?: string;
  instrumentId?: string;

  // Lesson fields
  level?: string;
  goal?: string;

  // Session fields
  channel?: string;
  teacher?: string;
  duration?: string;
  durationSeconds?: number;

  // Guide fields
  sectionId?: string;
  anchor?: string;
}

export interface SmartSearchResponse {
  matchedSong?:string;
  query: string;
  filter?: SearchCategoryFilter;
  activeFilter?: SearchCategoryFilter;
  results: readonly SearchResultItem[];
  counts?: Partial<Record<SearchCategoryFilter, number>>;
  totalCount?: number;
  aiSuggestion?: SynthesizedRig | null;
}

export interface QuickPromptChip {
  readonly label: string;
  readonly query: string;
  readonly tag: string;
}

export const QUICK_SEARCH_PROMPTS: readonly QuickPromptChip[] = [
  { label: "John Mayer Gravity", query: "John Mayer Gravity", tag: "Tone Rig" },
  { label: "Falling · Harry Styles", query: "Falling by Harry Styles", tag: "Piano + voice" },
  { label: "Clean Tele + slapback", query: "clean Telecaster slapback delay 95ms", tag: "Guitar" },
  { label: "Radiohead Creep", query: "Radiohead Creep", tag: "Tone Rig" },
  { label: "Tube Screamer", query: "Tube Screamer", tag: "Sound" },
  { label: "How does a compressor work?", query: "How does a compressor work?", tag: "Gear Guide" },
];

const CATEGORY_TABS: readonly {
  readonly id: SearchCategoryFilter;
  readonly label: string;
}[] = [
  { id: "all", label: "All" },
  { id: "recipe", label: "Tone Rigs" },
  { id: "instrument", label: "Instruments" },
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
  "vox-chime": "British Chime",
  "recto-modern": "Modern High-Gain",
  "dumble-smooth": "Boutique OD",
  "jazz-chorus": "Solid-State 2x12",
};

const CAB_LABELS: Record<string, string> = {
  "1x12-open": "1x12 Open",
  "2x12-open": "2x12 Open",
  "4x12-closed": "4x12 Brit",
  "4x12-v30": "4x12 V30",
  "1x15-vintage": "1x15",
  "8x10-sealed": "8x10 Bass",
  "direct-ir": "Direct DI",
};

const COMP_LABELS: Record<string, string> = {
  vca: "VCA Comp",
  opto: "Opto Comp",
  fet: "FET Comp",
};

const INSTRUMENT_LABELS: Record<string, string> = {
  "acoustic-piano": "Acoustic Piano",
  "felt-piano": "Felt Piano",
  "electric-piano": "Electric Piano",
  "rhodes": "Rhodes EP",
  "wurlitzer": "Wurlitzer EP",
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
  "strings": "Studio Strings",
  "organ": "Tonewheel Organ",
  "lead-synth": "Lead Synth",
  "pluck-synth": "Pluck Synth",
  "drums": "Studio Kit",
  "acoustic-kit": "Acoustic Kit",
  "lofi-kit": "Lo-Fi Kit",
  "voice": "Lead Vocal",
};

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

interface SignalBadge {
  readonly role: "inst" | "amp" | "comp" | "fx";
  readonly label: string;
}

function buildSignalChain(
  instrumentId: string | undefined,
  instrumentLabel: string | undefined,
  fx: Effects | undefined,
  includeEqSummary: boolean,
): SignalBadge[] {
  const badges: SignalBadge[] = [];

  if(instrumentId==="audio") instrumentLabel="Vocal audio";
  if (instrumentId || instrumentLabel) {
    badges.push({
      role: "inst",
      label: formatInstrumentName(instrumentId, instrumentLabel),
    });
  }

  if (!fx) return badges;
  for(const k of ["gate","wah","boost","fuzz","drive","flanger","tremolo"] as const){
    if(fx[k])badges.push({role:"fx",label:k[0].toUpperCase()+k.slice(1)+" "+fx[k]+"%"});
  }

  if (fx.amp && fx.amp !== "off") {
    const ampName = AMP_LABELS[fx.amp] ?? fx.amp;
    const gain = typeof fx.ampGain === "number" && fx.ampGain > 0 ? ` ${Math.round(fx.ampGain)}%` : "";
    const cab = fx.cabModel && CAB_LABELS[fx.cabModel] ? ` · ${CAB_LABELS[fx.cabModel]}` : "";
    badges.push({ role: "amp", label: `${ampName}${gain}${cab}` });
  }

  const compAmount = typeof fx.compression === "number" ? fx.compression : 0;
  if (compAmount > 0 || (fx.compModel && typeof fx.compRatio === "number" && fx.compRatio > 1.2)) {
    const compName = (fx.compModel && COMP_LABELS[fx.compModel]) || "Comp";
    const detail = compAmount > 0 ? ` ${Math.round(compAmount)}%` : "";
    badges.push({ role: "comp", label: `${compName}${detail}` });
  }

  const eqActive =
    (typeof fx.low === "number" && Math.abs(fx.low) >= 1) ||
    (typeof fx.mid === "number" && Math.abs(fx.mid) >= 1) ||
    (typeof fx.high === "number" && Math.abs(fx.high) >= 1) ||
    (typeof fx.presence === "number" && Math.abs(fx.presence) >= 1) ||
    (typeof fx.hpf === "number" && fx.hpf >= 40) ||
    (typeof fx.lpf === "number" && fx.lpf < 16000);

  if (includeEqSummary && eqActive) {
    badges.push({ role: "fx", label: "EQ Sculpt" });
  }

  if (typeof fx.tape === "number" && fx.tape > 0) {
    badges.push({ role: "fx", label: `Tape ${Math.round(fx.tape)}%` });
  }
  if (typeof fx.chorus === "number" && fx.chorus > 0) {
    badges.push({ role: "fx", label: `Chorus ${Math.round(fx.chorus)}%` });
  }
  if (typeof fx.phaser === "number" && fx.phaser > 0) {
    badges.push({ role: "fx", label: `Phaser ${Math.round(fx.phaser)}%` });
  }

  const delayVal =
    typeof fx.delayMix === "number" && fx.delayMix > 0
      ? fx.delayMix
      : typeof fx.delay === "number" && fx.delay > 0
        ? fx.delay
        : 0;
  if (delayVal > 0) {
    badges.push({ role: "fx", label: `Delay ${Math.round(delayVal)}%` });
  }

  if (typeof fx.reverb === "number" && fx.reverb > 0) {
    badges.push({ role: "fx", label: `Reverb ${Math.round(fx.reverb)}%` });
  }

  if (!includeEqSummary && eqActive && badges.length <= 2) {
    badges.push({ role: "fx", label: "EQ" });
  }

  return badges;
}

function renderSignalChain(badges: readonly SignalBadge[], withArrows: boolean): string {
  if (badges.length === 0) return "";
  return `<div class="ss-chain" aria-label="Sound and effects">${badges
    .map((badge, idx) => {
      const arrow =
        withArrows && idx > 0
          ? '<span class="ss-chain-arrow" aria-hidden="true">·</span>'
          : "";
      return `${arrow}<span class="ss-chip ss-chip--${badge.role}">${esc(badge.label)}</span>`;
    })
    .join("")}</div>`;
}

function computeCounts(response: SmartSearchResponse): Record<SearchCategoryFilter, number> {
  const derived: Record<SearchCategoryFilter, number> = {
    all: response.results.length,
    recipe: 0,
    instrument: 0,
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
    lesson: typeof provided.lesson === "number" ? provided.lesson : derived.lesson,
    session: typeof provided.session === "number" ? provided.session : derived.session,
    guide: typeof provided.guide === "number" ? provided.guide : derived.guide,
  };
}

function settings(fx?:Effects){
  if(!fx)return "";
  const list=fxDetails(fx);
  return list.length?`<details class="ss-dials"><summary>View settings</summary>${list.map(([k,v])=>`<div><strong>${esc(k)}</strong> ${esc(v)}</div>`).join("")}</details>`:"";
}
function gearStrip(query:string,matched:boolean,results:readonly SearchResultItem[],style=false){
  const parts=matched?results.filter(r=>r.recipe):[];
  const jump=parts.length<2?"":`<div class="ss-parts">${parts.map((r,i)=>`<button data-act="ss-jump" data-index="${i}">${esc(r.domain)}</button>`).join("")}<button data-act="ss-arrange">+ Add all ${parts.length} tracks</button></div>`;
  const gearQuery=query.replace(/\b(?:no|without) (?:any )?(?:fuzz|overdrive|drive|distortion|crunch|delay|echo|chorus|phaser|flanger|tremolo|wah|boost|reverb|tape|compression|compressor|amp)\b/gi,"").replace(/\b(?:gain|bass|mids?|treble) [0-9.]+\b/gi,"").trim();
  const found=gearQuery && !matched && !style?gearMatches(gearQuery).slice(0,3):[];
  const saved=savedTones().filter(r=>r.name.toLowerCase().includes(query.toLowerCase())).slice(0,4);
  return `<section class="ss-gear">
    <div class="ss-gear-line"><b>${matched?"Song-inspired starting points":found.length?"Matching gear":!query?"Guitar presets":"Guitar tones"}</b>
    <button type="button" class="tone-launch" data-act="rig-open">Amps &amp; Pedals</button></div>
    ${jump}
    ${saved.length?`<div class="ss-my-rigs">Saved ${saved.map(r=>`<button data-act="rig-open" data-saved="${esc(r.id)}">${esc(r.name)}</button>`).join("")}</div>`:""}
    ${found.length?`<div class="ss-equipment">${found.map(g=>`<div>
    <small>${slotOf(g)}</small><strong>${esc(g.name)}</strong>
    ${found.length===1?`<p>${esc(g.about)}</p>${settings(g.fx)}`:""}
    <div><button data-act="ss-gear-preview" data-gear="${g.id}" aria-label="Hear ${esc(g.name)}">Hear</button>
    <button data-act="rig-open" data-gear="${g.id}" aria-label="Edit ${esc(g.name)}">Edit rig</button></div></div>`).join("")}</div>`:""}
  </section>`;
}

function renderAiSuggestionCard(rig: SynthesizedRig, activeTrackName?: string): string {
  const title = rig.title?.trim() || rig.name?.trim() || "Custom Studio Rig";
  const reasoning = rig.reasoning?.trim() || rig.summary?.trim() || "";
  const badges = buildSignalChain(rig.instrument, rig.instrumentLabel, rig.fx, true);
  const trackHint = activeTrackName?.trim()
    ? `Apply rig to ${activeTrackName.trim()}`
    : "Apply rig to active track";

  const metaPills: string[] = [];
  if (typeof rig.bpm === "number" && rig.bpm > 0) metaPills.push(`${Math.round(rig.bpm)} BPM`);
  if (rig.key && rig.key.trim()) metaPills.push(`Key of ${rig.key.trim()}`);

  return `<section class="ss-ai-card" aria-label="Suggested setup">
  <div class="ss-ai-head">
    <span class="ss-ai-badge">
      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z"/></svg>
      Suggested setup
    </span>
    ${
      metaPills.length > 0
        ? `<div class="ss-meta-row">${metaPills.map((m) => `<span class="ss-meta-pill">${esc(m)}</span>`).join("")}</div>`
        : ""
    }
  </div>
  <h3 class="ss-ai-title">${esc(title)}</h3>
  ${renderSignalChain(badges, true)}
  ${reasoning ? `<p class="ss-ai-reason">${esc(reasoning)}</p>` : ""}
  ${rig.confidence===0?`<div class="ss-parts">${["warm piano","vocal compressor","glassy guitar","crunch guitar"].map(sound=>`<button data-act="ss-prompt" data-query="${sound}">${sound}</button>`).join("")}</div>`:""}
  ${settings(rig.fx)}
  <div class="ss-actions">
    <button type="button" class="ss-btn ss-btn--accent" data-act="rig-open" data-custom-rig="true">Edit rig</button>
    <button type="button" class="ss-btn ss-btn--primary" data-act="ss-apply-custom" title="${esc(trackHint)}">Apply to Track</button>
    <button type="button" class="ss-btn ss-btn--secondary" data-act="ss-new-track-custom">+ New Track</button>
    <button type="button" class="ss-btn ss-btn--ghost" data-act="ss-audition" data-custom-rig="true" data-instrument="${esc(rig.instrument)}">${rig.instrument==="audio"?"Hear on choir":"Audition"}</button>
  </div>
</section>`;
}

function renderRecipeCard(item: SearchResultItem, activeTrackName?: string): string {
  const r = item.recipe;
  const recipeId = r?.id ?? item.id;
  const title = r?.title ?? item.title;
  const artist = r?.artist ?? item.artist ?? item.subtitle ?? "";
  const domain = r?.domain ?? item.domain ?? item.category ?? "Tone Rig";
  const instrumentId = r?.instrument ?? item.instrument ?? item.instrumentId ?? "electric-clean";
  const instrumentLabel = r?.instrumentLabel ?? item.instrumentLabel;
  const fx = r?.fx ?? item.fx;
  const why = r?.whyItSoundsLikeIt ?? item.whyItSoundsLikeIt ?? item.description ?? item.summary ?? "";
  const tip = r?.playingTip ?? item.playingTip ?? "";
  const progression = r?.progression ?? item.progression ?? "";
  const bpm = r?.bpm ?? item.bpm;
  const key = r?.key ?? item.key;

  const badges = buildSignalChain(instrumentId, instrumentLabel, fx, false);
  const trackHint = activeTrackName?.trim()
    ? `Apply tone rig to ${activeTrackName.trim()}`
    : "Apply tone rig to active track";

  const heading = artist && !title.toLowerCase().includes(artist.toLowerCase())
    ? `<span class="ss-card-artist">${esc(artist)}</span><span class="ss-card-sep" aria-hidden="true">·</span><span class="ss-card-name">${esc(title)}</span>`
    : `<span class="ss-card-name">${esc(title)}</span>`;

  const metaBits: string[] = [];
  if (typeof bpm === "number" && bpm > 0) metaBits.push(`${Math.round(bpm)} BPM`);
  if (key && key.trim()) metaBits.push(key.trim());

  return `<article class="ss-card ss-card--recipe">
  <div class="ss-card-top">
    <h4 class="ss-card-title">${heading}</h4>
    <div class="ss-card-pills">
      <span class="ss-domain-pill ss-domain-pill--recipe">${esc(domain)}</span>
      ${metaBits.map((m) => `<span class="ss-meta-pill">${esc(m)}</span>`).join("")}
    </div>
  </div>
  ${renderSignalChain(badges, true)}
  ${why ? `<p class="ss-card-desc">${esc(why)}</p>` : ""}
  ${
    tip
      ? `<p class="ss-playing-tip"><strong>Playing tip:</strong> ${esc(tip)}</p>`
      : ""
  }
  ${settings(fx)}
  <div class="ss-actions">
    <button type="button" class="ss-btn ss-btn--accent" data-act="rig-open" data-recipe="${esc(recipeId)}">Edit rig</button>
    <button type="button" class="ss-btn ss-btn--primary" data-act="ss-apply-recipe" data-recipe="${esc(recipeId)}" title="${esc(trackHint)}">${instrumentId==="audio"?"Use vocal FX":"Apply to Track"}</button>
    <button type="button" class="ss-btn ss-btn--secondary" data-act="ss-new-track-recipe" data-recipe="${esc(recipeId)}">+ New Track</button>
    ${
      progression
        ? `<button type="button" class="ss-btn ss-btn--accent" data-act="ss-load-chords" data-recipe="${esc(recipeId)}" title="${esc(progression)}">Load Chords</button>`
        : ""
    }
    <button type="button" class="ss-btn ss-btn--ghost" data-act="ss-audition" data-recipe="${esc(recipeId)}" data-instrument="${esc(instrumentId)}">${instrumentId==="audio"?"Hear on choir":"Audition"}</button>
  </div>
</article>`;
}

function renderInstrumentCard(item: SearchResultItem, activeTrackName?: string): string {
  const instrumentId = item.instrumentId ?? item.instrument ?? item.id;
  const category = item.category ?? item.domain ?? "Instrument";
  const desc = item.description ?? item.summary ?? item.subtitle ?? "";
  const trackHint = activeTrackName?.trim()
    ? `Use on ${activeTrackName.trim()}`
    : "Use on active track";

  return `<article class="ss-card ss-card--instrument">
  <div class="ss-card-top">
    <h4 class="ss-card-title"><span class="ss-card-name">${esc(item.title)}</span></h4>
    <div class="ss-card-pills">
      <span class="ss-domain-pill ss-domain-pill--instrument">${esc(category)}</span>
    </div>
  </div>
  ${desc ? `<p class="ss-card-desc">${esc(desc)}</p>` : ""}
  <div class="ss-actions">
    <button type="button" class="ss-btn ss-btn--ghost" data-act="ss-audition" data-instrument="${esc(instrumentId)}">Audition</button>
    <button type="button" class="ss-btn ss-btn--primary" data-act="ss-use-instrument" data-instrument="${esc(instrumentId)}" title="${esc(trackHint)}">Use on Track</button>
    <button type="button" class="ss-btn ss-btn--secondary" data-act="ss-add-instrument" data-instrument="${esc(instrumentId)}">+ New Track</button>
  </div>
</article>`;
}

function renderLessonCard(item: SearchResultItem): string {
  const pillParts = [item.category ?? item.domain, item.level].filter(
    (v): v is string => Boolean(v && v.trim()),
  );
  const pillText = pillParts.length > 0 ? pillParts.join(" · ") : "Lesson";
  const goal = item.goal ?? item.description ?? item.summary ?? item.subtitle ?? "";

  return `<article class="ss-card ss-card--lesson">
  <div class="ss-card-top">
    <h4 class="ss-card-title"><span class="ss-card-name">${esc(item.title)}</span></h4>
    <div class="ss-card-pills">
      <span class="ss-domain-pill ss-domain-pill--lesson">${esc(pillText)}</span>
    </div>
  </div>
  ${goal ? `<p class="ss-card-desc">${esc(goal)}</p>` : ""}
  <div class="ss-actions">
    <button type="button" class="ss-btn ss-btn--secondary" data-act="ss-open-lesson" data-lesson="${esc(item.id)}">Open Lesson</button>
  </div>
</article>`;
}

function renderSessionCard(item: SearchResultItem): string {
  const speaker = item.artist ?? item.channel ?? item.teacher ?? item.subtitle ?? "";
  const duration = formatDuration(item.duration, item.durationSeconds);
  const desc = item.description ?? item.summary ?? "";

  return `<article class="ss-card ss-card--session">
  <div class="ss-card-top">
    <h4 class="ss-card-title"><span class="ss-card-name">${esc(item.title)}</span></h4>
    <div class="ss-card-pills">
      ${speaker ? `<span class="ss-domain-pill ss-domain-pill--session">${esc(speaker)}</span>` : ""}
      ${duration ? `<span class="ss-meta-pill">${esc(duration)}</span>` : ""}
    </div>
  </div>
  ${desc ? `<p class="ss-card-desc">${esc(desc)}</p>` : ""}
  <div class="ss-actions">
    <button type="button" class="ss-btn ss-btn--secondary" data-act="ss-open-session" data-session="${esc(item.id)}">Open Session</button>
  </div>
</article>`;
}

function renderGuideCard(item: SearchResultItem): string {
  const anchor = item.anchor ?? item.sectionId ?? item.id;
  const href = `./guide.html#${safeFragment(anchor)}`;
  const summary = item.summary ?? item.description ?? item.subtitle ?? "";
  const category = item.category ?? item.domain ?? "Gear Guide";

  return `<article class="ss-card ss-card--guide">
  <div class="ss-card-top">
    <h4 class="ss-card-title"><span class="ss-card-name">${esc(item.title)}</span></h4>
    <div class="ss-card-pills">
      <span class="ss-domain-pill ss-domain-pill--guide">${esc(category)}</span>
    </div>
  </div>
  ${summary ? `<p class="ss-card-desc">${esc(summary)}</p>` : ""}
  <div class="ss-actions">
    <a class="ss-btn ss-btn--guide" href="${esc(href)}" target="_blank" rel="noopener">Open in Studio Guide ↗</a>
  </div>
</article>`;
}

export function renderResultCard(item: SearchResultItem, activeTrackName?: string): string {
  switch (item.kind) {
    case "recipe":
      return renderRecipeCard(item, activeTrackName);
    case "instrument":
      return renderInstrumentCard(item, activeTrackName);
    case "lesson":
      return renderLessonCard(item);
    case "session":
      return renderSessionCard(item);
    case "guide":
      return renderGuideCard(item);
  }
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

function guitarPicker(): string {
  const chips = GUITAR_PRESETS.map(p =>
    `<button type="button" data-act="ss-prompt" data-query="${esc(p.title)}">${esc(p.title)}</button>`);
  return `<section class="ss-styles" aria-label="Guitar presets">
    <div class="ss-style-grid">${chips.slice(0, 8).join("")}</div>
    <details><summary>More guitar presets (${chips.length - 8})</summary>
      <div class="ss-style-grid">${chips.slice(8).join("")}</div>
    </details>
  </section>`;
}

export function renderSmartSearchBody(response: SmartSearchResponse, activeTrackName?: string): string {
  const trimmedQuery = response.query?.trim() ?? "";
  const activeFilter = response.filter ?? response.activeFilter ?? "all";
  const showGear = activeFilter === "all" || activeFilter === "recipe";
  const style = response.results[0]?.recipe?.id?.startsWith("style-") && !response.aiSuggestion;
  const visibleResults =
    activeFilter === "all"
      ? response.results
      : response.results.filter((item) => item.kind === activeFilter);

  // A specific piece of gear is already actionable. Avoid placing a generic
  // fallback rig between it and the results, especially for model numbers.
  const specificGear=!style && trimmedQuery && activeFilter==="all" && !response.matchedSong &&
    !/\b(?:vocal|piano|without|no|off|gain|mix|ms|bpm|with)\b|\b\d+\s*(?:ms|%|$)/i.test(trimmedQuery) &&
    gearMatches(trimmedQuery).length===1;
  const showAiCard = !specificGear &&
    Boolean(response.aiSuggestion) &&
    (activeFilter === "all" || activeFilter === "recipe" || activeFilter === "instrument");

  const hasContent = specificGear || showAiCard || visibleResults.length > 0;

  // Only build the first screen of cards and their detailed settings while
  // typing. Multi-part songs need every card present for their jump buttons.
  const pageSize = response.matchedSong ? visibleResults.length : 6;
  const cards = `<div class="ss-results-list">${visibleResults.slice(0, pageSize)
    .map(item => renderResultCard(item, activeTrackName)).join("")}</div>${
    visibleResults.length > pageSize
      ? `<button type="button" class="ss-btn ss-btn--secondary ss-more" data-act="ss-more">Show ${visibleResults.length - pageSize} more results</button>`
      : ""}`;
  const bodyHtml = !trimmedQuery
    ? `${renderQuickPrompts()}${
        hasContent
          ? `<section class="ss-results-section" aria-label="Featured studio results">
              <div class="ss-section-label">Featured in Studio</div>
              ${cards}
            </section>`
          : ""
      }`
    : hasContent
      ? `${showAiCard && response.aiSuggestion ? renderAiSuggestionCard(response.aiSuggestion, activeTrackName) : ""}${
          visibleResults.length > 0
            ? `<section class="ss-results-section" aria-label="Search results">
                ${cards}
              </section>`
            : ""
        }`
      : `<div class="ss-empty" role="status">
          <p class="ss-empty-title">No exact matches for &ldquo;${esc(trimmedQuery)}&rdquo;</p>
          <p class="ss-empty-hint">Try an artist or song (&ldquo;John Mayer Gravity&rdquo;), a sound texture (&ldquo;warm felt piano&rdquo;), or a studio topic (&ldquo;compressor&rdquo;).</p>
          ${renderQuickPrompts()}
        </div>`;

  const strip = showGear ? gearStrip(trimmedQuery, Boolean(response.matchedSong), visibleResults, style) : "";
  return strip + (showGear && !trimmedQuery ? guitarPicker() : "") + bodyHtml;
}

export function renderSmartSearchModal(
  response: SmartSearchResponse,
  isOpen: boolean,
  activeTrackName?: string,
): string {
  const query = response.query ?? "";
  const activeFilter: SearchCategoryFilter =
    response.filter ?? response.activeFilter ?? "all";
  const counts = computeCounts(response);

  const trackBadge = activeTrackName?.trim()
    ? `<span class="ss-target-track" title="Active target track">Target: <strong>${esc(activeTrackName.trim())}</strong></span>`
    : "";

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
          inputmode="search"
          maxlength="240" autocomplete="off"
          autocorrect="off"
          spellcheck="false"
          aria-label="Search tones, instruments, lessons, sessions, and studio gear guide"
          placeholder='Song, tone, amp or pedal…'
          value="${esc(query)}"
        />
        <button type="button" class="ss-icon-btn ss-clear-btn" data-act="ss-clear" aria-label="Clear search" title="Clear search">Clear</button>
        <button type="button" class="ss-icon-btn ss-close-btn" data-act="ss-close" aria-label="Close Smart Search" title="Close (Esc)">Esc</button>
      </div>
      <div class="ss-filter-bar" role="group" aria-label="Filter results by category">
        <div class="ss-filter-pills">
          ${CATEGORY_TABS.map((tab) => {
            const selected = activeFilter === tab.id;
            const count = counts[tab.id];
            return `<button type="button" class="ss-filter-pill${selected ? " is-active" : ""}" data-act="ss-filter" data-filter="${tab.id}" aria-pressed="${selected ? "true" : "false"}">${esc(tab.label)} <span class="ss-pill-count">${count}</span></button>`;
          }).join("")}
        </div>
        ${trackBadge}
      </div>
    </div>
    <div class="ss-body" data-query="${esc(query.trim())}">${renderSmartSearchBody(response, activeTrackName)}</div>
    <div class="ss-footer">
      <span class="ss-footer-hint">Local suggestions · Original settings inspired by the sound</span>
      <span class="ss-footer-keys"><kbd class="ss-kbd">Esc</kbd> to close</span>
    </div>
  </div>
</div>`;
}
