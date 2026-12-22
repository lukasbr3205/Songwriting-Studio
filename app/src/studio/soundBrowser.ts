// Studio Sound Library Browser UI for the Sounds dock tab.
// Pure, XSS-safe HTML renderer and filter for browsing 91+ studio instruments.

export interface SoundBrowserItem {
  id: string;
  label: string;
  category: string;
  gmProgram: number;
  description: string;
  tags?: readonly string[];
  isDrum?: boolean;
}

export type AuditionPhrase = "arpeggio" | "strum" | "riff" | "sustained";
export type SoundTargetTrackKind = "midi" | "chord" | "drum" | "audio";

export interface SoundBrowserAbState {
  originalId: string;
  candidateId: string;
  active: "A" | "B";
}

export interface SoundBrowserState {
  category: string;
  query: string;
  styleTag?: string;
  favoritesOnly?: boolean;
  recentsOnly?: boolean;
  favorites?: readonly string[];
  recentIds?: readonly string[];
  auditionPhrase?: AuditionPhrase;
  selectedId?: string | null;
  abCompare?: SoundBrowserAbState | null;
}

export const SOUND_BROWSER_CATEGORIES: readonly string[] = [
  "All",
  "Guitars",
  "Plucked & World",
  "Pianos & Keys",
  "Organs",
  "Synths & Pads",
  "Bass",
  "Orchestral",
  "Drums",
] as const;

export const SOUND_STYLE_FILTERS: readonly { id: string; label: string; keywords: readonly string[] }[] = [
  { id: "all", label: "All Styles", keywords: [] },
  { id: "clean", label: "Clean", keywords: ["clean", "glassy", "sparkle", "bell", "chime"] },
  { id: "warm", label: "Warm", keywords: ["warm", "mellow", "hollow", "jazz", "felt", "lofi", "nylon"] },
  { id: "fingerstyle", label: "Fingerstyle", keywords: ["fingerstyle", "folk", "acoustic", "nylon", "parlor", "pluck", "harp", "kalimba"] },
  { id: "muted", label: "Muted", keywords: ["muted", "mute", "palm", "tight", "funk", "pizzicato"] },
  { id: "bright", label: "Bright / Twang", keywords: ["bright", "twang", "steel", "12-string", "harpsichord", "clav"] },
  { id: "crunch", label: "Crunch / Lead", keywords: ["crunch", "overdrive", "lead", "gain", "rock", "fuzz", "distortion"] },
  { id: "ambient", label: "Ambient / Pad", keywords: ["ambient", "pad", "shimmer", "dreamy", "shoegaze", "cinematic", "atmospheric"] },
] as const;

export const AUDITION_PHRASE_OPTIONS: readonly { id: AuditionPhrase; label: string }[] = [
  { id: "arpeggio", label: "Arpeggio" },
  { id: "strum", label: "Chord Strum" },
  { id: "riff", label: "Melodic Riff" },
  { id: "sustained", label: "Sustained Note" },
] as const;

const TRACK_KIND_LABELS: Record<SoundTargetTrackKind, string> = {
  midi: "Instrument",
  chord: "Chords",
  drum: "Drums",
  audio: "Audio",
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function normalizeCategory(category: string): string {
  const trimmed = category.trim();
  return trimmed.length > 0 ? trimmed : "All";
}

function isItemCompatibleWithTrack(
  item: Pick<SoundBrowserItem, "isDrum">,
  activeTrackName?: string,
  activeTrackKind?: SoundTargetTrackKind | null,
): boolean {
  if (!activeTrackName?.trim()) return false;
  if (!activeTrackKind) return true;
  if (activeTrackKind === "audio") return false;
  return Boolean(item.isDrum) === (activeTrackKind === "drum");
}

function shortTrackLabel(trackName: string, maxLen = 16): string {
  const clean = trackName.trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1)}…`;
}

export function filterSounds(
  items: readonly SoundBrowserItem[],
  state: SoundBrowserState,
): SoundBrowserItem[] {
  const activeCat = normalizeCategory(state.category).toLowerCase();
  const favSet = state.favoritesOnly ? new Set(state.favorites ?? []) : null;
  const recentOrder = state.recentsOnly ? new Map((state.recentIds ?? []).map((id, idx) => [id, idx])) : null;
  // Favorites and Recent are top-level views; do not silently intersect with a stale category tab.
  const filterByCategory = activeCat !== "all" && !favSet && !recentOrder;
  const styleDef = state.styleTag && state.styleTag !== "all"
    ? SOUND_STYLE_FILTERS.find((s) => s.id === state.styleTag)
    : undefined;
  const tokens = state.query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((token) => token.length > 0);

  const matched = items.filter((item) => {
    if (favSet && !favSet.has(item.id)) return false;
    if (recentOrder && !recentOrder.has(item.id)) return false;
    if (filterByCategory && item.category.trim().toLowerCase() !== activeCat) {
      return false;
    }

    const haystack = [
      item.id,
      item.label,
      item.category,
      item.description,
      `gm ${item.gmProgram}`,
      ...(item.tags ?? []),
    ]
      .join(" ")
      .toLowerCase();

    if (styleDef && styleDef.keywords.length > 0) {
      if (!styleDef.keywords.some((kw) => haystack.includes(kw))) return false;
    }
    if (tokens.length === 0) return true;
    return tokens.every((token) => haystack.includes(token));
  });

  if (recentOrder) {
    matched.sort((a, b) => (recentOrder.get(a.id) ?? 999) - (recentOrder.get(b.id) ?? 999));
  }
  return matched;
}

function countByCategory(items: readonly SoundBrowserItem[]): Map<string, number> {
  const counts = new Map<string, number>();
  counts.set("all", items.length);
  for (const item of items) {
    const key = item.category.trim().toLowerCase();
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}

function renderCard(
  item: SoundBrowserItem,
  isActive: boolean,
  isSelected: boolean,
  isFavorite: boolean,
  activeTrackName?: string,
  activeTrackKind?: SoundTargetTrackKind | null,
): string {
  const safeId = escapeHtml(item.id);
  const safeLabel = escapeHtml(item.label);
  const safeCategory = escapeHtml(item.category);
  const safeDesc = escapeHtml(item.description);
  const trimmedTrack = activeTrackName?.trim() ?? "";
  const safeTrackSuffix = trimmedTrack.length > 0 ? ` on ${escapeHtml(trimmedTrack)}` : " on current track";
  const compatible = isItemCompatibleWithTrack(item, trimmedTrack, activeTrackKind);
  const targetKindLabel = activeTrackKind ? TRACK_KIND_LABELS[activeTrackKind] : "";

  const tags = (item.tags ?? [])
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > 0)
    .slice(0, 3);

  const tagsHtml =
    tags.length > 0
      ? `<div class="sb-tags" aria-label="Vibe tags">${tags
          .map((tag) => `<span class="sb-tag">${escapeHtml(tag)}</span>`)
          .join("")}</div>`
      : "";

  const activeBadgeHtml = isActive
    ? `<span class="sb-active-badge" aria-label="Applied on ${escapeHtml(trimmedTrack || "current track")}"><span class="sb-active-dot" aria-hidden="true"></span>Applied</span>`
    : "";

  const applyButtonHtml = compatible
    ? `<button type="button" class="sb-btn sb-btn-use${isActive ? " is-current" : ""}" data-act="ss-use-instrument" data-instrument="${safeId}" aria-label="${isActive ? "Applied" : "Apply"} ${safeLabel}${safeTrackSuffix}" title="${isActive ? `Currently applied on ${escapeHtml(trimmedTrack || "active track")}` : `Apply ${safeLabel}${safeTrackSuffix}`}">${isActive ? "✓ Applied" : trimmedTrack ? `Apply to ${escapeHtml(shortTrackLabel(trimmedTrack))}` : "Apply to Track"}</button>`
    : `<button type="button" class="sb-btn sb-btn-use is-incompatible" disabled title="${trimmedTrack ? `${escapeHtml(trimmedTrack)} is a ${escapeHtml(targetKindLabel || "different")} track — use + New track` : "No active track — use + New track"}">New track only</button>`;

  const addButtonClass = compatible ? "sb-btn sb-btn-add" : "sb-btn sb-btn-add sb-btn-add--primary";

  return `<article class="sb-card${isActive ? " is-active" : ""}${isSelected ? " is-selected" : ""}${item.isDrum ? " is-drum" : ""}" data-instrument-card="${safeId}" data-category="${safeCategory}">
  <div class="sb-card-head">
    <div class="sb-card-title-row">
      <button type="button" class="sb-fav-btn${isFavorite ? " is-fav" : ""}" data-act="sb-favorite" data-instrument="${safeId}" aria-pressed="${isFavorite ? "true" : "false"}" aria-label="${isFavorite ? "Remove" : "Add"} ${safeLabel} ${isFavorite ? "from" : "to"} favorites" title="${isFavorite ? "Unfavorite" : "Favorite"}">${isFavorite ? "★" : "☆"}</button>
      <h4 class="sb-card-title" title="${safeLabel}">${safeLabel}</h4>
      ${activeBadgeHtml}
    </div>
    <span class="sb-cat-badge">${safeCategory}</span>
  </div>
  <p class="sb-card-desc">${safeDesc}</p>
  ${tagsHtml}
  <div class="sb-card-actions">
    <button type="button" class="sb-btn sb-btn-audition" data-act="ss-audition" data-instrument="${safeId}" aria-label="Audition ${safeLabel}">▶ Audition</button>
    <button type="button" class="sb-btn sb-btn-compare" data-act="sb-ab-start" data-instrument="${safeId}" aria-label="A/B compare ${safeLabel} against current track sound">A/B</button>
    ${applyButtonHtml}
    <button type="button" class="${addButtonClass}" data-act="ss-add-instrument" data-instrument="${safeId}" aria-label="Create new track with ${safeLabel}">+ New track</button>
  </div>
</article>`;
}

export function renderSoundBrowser(
  items: readonly SoundBrowserItem[],
  state: SoundBrowserState,
  activeInstrumentId?: string,
  activeTrackName?: string,
  activeTrackKind?: SoundTargetTrackKind | null,
): string {
  const activeCategory = normalizeCategory(state.category);
  const activeCategoryLower = activeCategory.toLowerCase();
  const activeStyle = state.styleTag || "all";
  const favSet = new Set(state.favorites ?? []);
  const recentCount = (state.recentIds ?? []).length;
  const filtered = filterSounds(items, state);
  const counts = countByCategory(items);
  const phrase: AuditionPhrase = state.auditionPhrase ?? "arpeggio";

  const totalCount = items.length;
  const totalLabel = `${totalCount} Studio Sound${totalCount === 1 ? "" : "s"}`;
  const isFiltered =
    activeCategoryLower !== "all" ||
    state.query.trim().length > 0 ||
    activeStyle !== "all" ||
    Boolean(state.favoritesOnly) ||
    Boolean(state.recentsOnly);
  const matchCountHtml = isFiltered
    ? `<span class="sb-match-count" aria-live="polite">${filtered.length} shown</span>`
    : "";

  const trimmedTrack = activeTrackName?.trim() ?? "";
  const kindSuffix = activeTrackKind
    ? ` <span class="sb-track-kind">${escapeHtml(TRACK_KIND_LABELS[activeTrackKind])}</span>`
    : "";
  const trackBadgeHtml =
    trimmedTrack.length > 0
      ? `<span class="sb-track-chip" title="Apply actions update ${escapeHtml(trimmedTrack)}">Target: <strong>${escapeHtml(trimmedTrack)}</strong>${kindSuffix}</span>`
      : `<span class="sb-track-chip is-none">Target: <strong>New track</strong></span>`;

  const pillsHtml = SOUND_BROWSER_CATEGORIES.map((category) => {
    const key = category.toLowerCase();
    const isSelected = key === activeCategoryLower && !state.favoritesOnly && !state.recentsOnly;
    const count = counts.get(key) ?? 0;
    const safeCat = escapeHtml(category);
    return `<button type="button" class="sb-pill${isSelected ? " is-active" : ""}" data-act="sb-category" data-category="${safeCat}" aria-pressed="${isSelected ? "true" : "false"}"><span class="sb-pill-label">${safeCat}</span><span class="sb-pill-count">${count}</span></button>`;
  }).join("");

  const favRecentHtml = `<button type="button" class="sb-pill sb-pill--special${state.favoritesOnly ? " is-active" : ""}" data-act="sb-filter-favs" aria-pressed="${state.favoritesOnly ? "true" : "false"}">★ Favorites <span class="sb-pill-count">${favSet.size}</span></button>` +
    `<button type="button" class="sb-pill sb-pill--special${state.recentsOnly ? " is-active" : ""}" data-act="sb-filter-recents" aria-pressed="${state.recentsOnly ? "true" : "false"}">Recent <span class="sb-pill-count">${recentCount}</span></button>`;

  const stylePillsHtml = SOUND_STYLE_FILTERS.map((st) => {
    const isSel = activeStyle === st.id;
    return `<button type="button" class="sb-style-pill${isSel ? " is-active" : ""}" data-act="sb-style" data-style="${escapeHtml(st.id)}" aria-pressed="${isSel ? "true" : "false"}">${escapeHtml(st.label)}</button>`;
  }).join("");

  const phraseOptsHtml = AUDITION_PHRASE_OPTIONS.map((opt) =>
    `<option value="${opt.id}"${opt.id === phrase ? " selected" : ""}>${escapeHtml(opt.label)}</option>`,
  ).join("");

  const ab = state.abCompare;
  const candidateItem = ab ? items.find((i) => i.id === ab.candidateId) : undefined;
  const abCompatible = candidateItem ? isItemCompatibleWithTrack(candidateItem, trimmedTrack, activeTrackKind) : true;
  const labelFor = (id: string) => items.find((i) => i.id === id)?.label ?? id;
  const abCommitLabel = abCompatible
    ? (trimmedTrack ? `Apply B to ${shortTrackLabel(trimmedTrack)}` : "Apply B")
    : "Create track with B";
  const abBarHtml = ab
    ? `<div class="sb-ab-bar" role="status">
        <span class="sb-ab-label">A/B Compare (song untouched):</span>
        <button type="button" class="sb-btn${ab.active === "A" ? " is-current" : ""}" data-act="sb-ab-slot" data-slot="A" aria-pressed="${ab.active === "A" ? "true" : "false"}">A: ${escapeHtml(labelFor(ab.originalId))}</button>
        <button type="button" class="sb-btn${ab.active === "B" ? " is-current" : ""}" data-act="sb-ab-slot" data-slot="B" aria-pressed="${ab.active === "B" ? "true" : "false"}">B: ${escapeHtml(labelFor(ab.candidateId))}</button>
        <button type="button" class="sb-btn sb-btn-use" data-act="sb-ab-commit">${escapeHtml(abCommitLabel)}</button>
        <button type="button" class="sb-btn" data-act="sb-ab-cancel">Done</button>
      </div>`
    : "";

  const safeQuery = escapeHtml(state.query);
  const gridContent =
    filtered.length > 0
      ? `<div class="sb-grid">${filtered
          .map((item) =>
            renderCard(
              item,
              activeInstrumentId !== undefined && item.id === activeInstrumentId,
              state.selectedId === item.id,
              favSet.has(item.id),
              activeTrackName,
              activeTrackKind,
            ),
          )
          .join("")}</div>`
      : `<div class="sb-empty" role="status">
  <p class="sb-empty-title">No studio sounds match${state.query.trim() ? ` &ldquo;${escapeHtml(state.query.trim())}&rdquo;` : " this filter"}.</p>
  <div class="sb-empty-actions">
    <button type="button" class="sb-btn sb-btn-reset" data-act="sb-category" data-category="All">Show All Sounds</button>
    <button type="button" class="sb-btn sb-btn-ai" data-act="ss-open">Search Tones &amp; Lessons</button>
  </div>
</div>`;

  return `<section class="sound-browser" aria-label="Studio Sound Library Browser">
  <header class="sb-header">
    <div class="sb-header-top">
      <div class="sb-title-group">
        ${trackBadgeHtml}
        <span class="sb-count-badge">${escapeHtml(totalLabel)}</span>
        ${matchCountHtml}
      </div>
      <div class="sb-header-controls">
        <div class="sb-search-wrap">
          <span class="sb-search-icon" aria-hidden="true">⌕</span>
          <input
            type="search"
            id="sound-browser-search"
            class="sb-search-input"
            value="${safeQuery}"
            placeholder="Search sounds, tags, vibes..."
            aria-label="Search studio sounds"
            autocomplete="off"
            spellcheck="false"
          />
          ${
            state.query.trim().length > 0
              ? `<button type="button" class="sb-search-clear" data-act="sb-clear-search" aria-label="Clear sound search" title="Clear search">✕</button>`
              : ""
          }
        </div>
        <div class="sb-audition-nav" role="group" aria-label="Audition navigation">
          <button type="button" class="sb-btn" data-act="sb-audition-prev" title="Audition previous sound with same phrase" aria-label="Previous sound">◀ Prev</button>
          <select id="sb-phrase" class="sb-phrase-select" aria-label="Audition phrase">${phraseOptsHtml}</select>
          <button type="button" class="sb-btn" data-act="sb-audition-next" title="Audition next sound with same phrase" aria-label="Next sound">Next ▶</button>
        </div>
        <button type="button" class="sb-ai-btn" data-act="ss-open">Search tones &amp; lessons</button>
      </div>
    </div>
    <div class="sb-pills" role="group" aria-label="Instrument categories">
      ${favRecentHtml}
      ${pillsHtml}
    </div>
    <div class="sb-style-row" role="group" aria-label="Playing style filters">
      <span class="sb-style-label">Style:</span>
      ${stylePillsHtml}
    </div>
    ${abBarHtml}
  </header>
  <div class="sb-grid-scroll">
    ${gridContent}
  </div>
</section>`;
}
