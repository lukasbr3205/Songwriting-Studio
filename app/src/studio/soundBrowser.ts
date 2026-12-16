import { SESSION_VOICES } from "../audio/catalog/sessionVoices.ts";
const additions = new Set(SESSION_VOICES.map(v => v.id));
// Studio Sound Library Browser UI for the Sounds dock tab.
// Pure, XSS-safe HTML renderer and filter for browsing 90+ studio instruments.

export interface SoundBrowserItem {
  id: string;
  label: string;
  category: string;
  gmProgram: number;
  description: string;
  tags?: readonly string[];
  isDrum?: boolean;
}

export interface SoundBrowserState {
  category: string;
  query: string;
  favorites?: readonly string[];
}

export const SOUND_BROWSER_CATEGORIES: readonly string[] = [
  "All",
  "Favorites",
  "New",
  "Guitars",
  "Plucked & World",
  "Pianos & Keys",
  "Organs",
  "Synths & Pads",
  "Bass",
  "Orchestral",
  "Drums",
] as const;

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

export function filterSounds(
  items: readonly SoundBrowserItem[],
  state: SoundBrowserState,
): SoundBrowserItem[] {
  const activeCat = normalizeCategory(state.category).toLowerCase();
  const filterByCategory = activeCat !== "all";
  const tokens = state.query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((token) => token.length > 0);

  return items.filter((item) => {
    if (activeCat === "favorites") {
      if (!state.favorites?.includes(item.id)) return false;
    } else if (activeCat === "new") {
      if (!additions.has(item.id)) return false;
    } else if (filterByCategory && item.category.trim().toLowerCase() !== activeCat) {
      return false;
    }
    if (tokens.length === 0) {
      return true;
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

    return tokens.every((token) => haystack.includes(token));
  });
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
  favorite: boolean,
  activeTrackName?: string,
): string {
  const safeId = escapeHtml(item.id);
  const safeLabel = escapeHtml(item.label);
  const safeCategory = escapeHtml(item.category);
  const safeDesc = escapeHtml(item.description);
  const safeTrackSuffix =
    activeTrackName && activeTrackName.trim().length > 0
      ? ` on ${escapeHtml(activeTrackName.trim())}`
      : " on current track";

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
    ? `<span class="sb-active-badge" aria-label="Active instrument on track"><span class="sb-active-dot" aria-hidden="true"></span>Active</span>`
    : "";

  return `<article class="sb-card${isActive ? " is-active" : ""}${item.isDrum ? " is-drum" : ""}" data-instrument-card="${safeId}" data-category="${safeCategory}">
  <div class="sb-card-head">
    <div class="sb-card-title-row">
      <h4 class="sb-card-title" title="${safeLabel}">${safeLabel}</h4>
      ${activeBadgeHtml}
      <button type="button" data-act="sb-star" data-instrument="${safeId}" class="sb-star" aria-label="Favorite ${safeLabel}" aria-pressed="${favorite}" title="${favorite ? "Remove from favorites" : "Add to favorites"}">${favorite ? "★" : "☆"}</button>
    </div>
    <span class="sb-cat-badge">${safeCategory}</span>
  </div>
  <p class="sb-card-desc">${safeDesc}</p>
  ${tagsHtml}
  <div class="sb-card-actions">
    <button type="button" class="sb-btn sb-btn-audition" data-act="ss-audition" data-instrument="${safeId}" aria-label="Audition ${safeLabel}">▶ Audition</button>
    <button type="button" class="sb-btn sb-btn-use${isActive ? " is-current" : ""}" data-act="ss-use-instrument" data-instrument="${safeId}" aria-label="Use ${safeLabel}${safeTrackSuffix}">Use on Track</button>
    <button type="button" class="sb-btn sb-btn-add" data-act="ss-add-instrument" data-instrument="${safeId}" aria-label="Create new track with ${safeLabel}">+ New Track</button>
  </div>
</article>`;
}

export function renderSoundBrowser(
  items: readonly SoundBrowserItem[],
  state: SoundBrowserState,
  activeInstrumentId?: string,
  activeTrackName?: string,
): string {
  const activeCategory = normalizeCategory(state.category);
  const activeCategoryLower = activeCategory.toLowerCase();
  const filtered = filterSounds(items, state);
  const counts = countByCategory(items);
  counts.set("favorites", items.filter(i=>state.favorites?.includes(i.id)).length);
  counts.set("new", items.filter(i=>additions.has(i.id)).length);

  const totalCount = items.length;
  const totalLabel = `${totalCount} Studio Sound${totalCount === 1 ? "" : "s"}`;
  const isFiltered =
    activeCategoryLower !== "all" || state.query.trim().length > 0;
  const matchCountHtml = isFiltered
    ? `<span class="sb-match-count" aria-live="polite">${filtered.length} shown</span>`
    : "";

  const trimmedTrack = activeTrackName?.trim() ?? "";
  const trackBadgeHtml =
    trimmedTrack.length > 0
      ? `<span class="sb-track-chip" title="Target track: ${escapeHtml(trimmedTrack)}">Track: <strong>${escapeHtml(trimmedTrack)}</strong></span>`
      : "";

  const pillsHtml = SOUND_BROWSER_CATEGORIES.map((category) => {
    const key = category.toLowerCase();
    const isSelected = key === activeCategoryLower;
    const count = counts.get(key) ?? 0;
    const safeCat = escapeHtml(category);
    return `<button type="button" class="sb-pill${isSelected ? " is-active" : ""}" data-act="sb-category" data-category="${safeCat}" aria-pressed="${isSelected ? "true" : "false"}"><span class="sb-pill-label">${safeCat}</span><span class="sb-pill-count">${count}</span></button>`;
  }).join("");

  const safeQuery = escapeHtml(state.query);
  const gridContent =
    filtered.length > 0
      ? `<div class="sb-grid" role="list">${filtered
          .map((item) =>
            renderCard(
              item,
              activeInstrumentId !== undefined && item.id === activeInstrumentId,
              state.favorites?.includes(item.id) ?? false,
              activeTrackName,
            ),
          )
          .join("")}</div>`
      : `<div class="sb-empty" role="status">
  <p class="sb-empty-title">${activeCategory === "Favorites" && !counts.get("favorites") ? "Star a sound to keep it here." : `No studio sounds match${state.query.trim() ? ` &ldquo;${escapeHtml(state.query.trim())}&rdquo;` : " this filter"}.`}</p>
  <div class="sb-empty-actions">
    <button type="button" class="sb-btn sb-btn-reset" data-act="sb-reset" data-category="All">Show All Sounds</button>
    <button type="button" class="sb-btn sb-btn-ai" data-act="ss-open">Search tone rigs</button>
  </div>
</div>`;

  return `<section class="sound-browser" aria-label="Studio Sound Library Browser">
  <header class="sb-header">
    <div class="sb-header-top">
      <div class="sb-title-group">
        <span class="sb-count-badge">${escapeHtml(totalLabel)}</span>
        ${matchCountHtml}
        ${trackBadgeHtml}
      </div>
      <div class="sb-header-controls">
        <label class="sb-search-wrap" for="sound-browser-search">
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
        </label>
        <button type="button" class="sb-ai-btn" data-act="ss-open">Search tone rigs</button>
      </div>
    </div>
    <div class="sb-pills" role="group" aria-label="Instrument categories">
      ${pillsHtml}
    </div>
  </header>
  <div class="sb-grid-scroll">
    ${gridContent}
  </div>
</section>`;
}
