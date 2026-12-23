// Restrained Split-View Unified Device Browser UI for Pocket Rehearsal (Plugin Wave 02).
// Preserves all Sounds tab DOM contracts (#sound-browser-search, #sb-phrase, .sb-grid-scroll,
// .sb-grid, .sb-card, .sb-track-chip, .sb-fav-btn left of .sb-card-title, .sb-btn-audition,
// .sb-ab-bar, data-act hooks) while unifying Instruments, Audio FX, and Presets.

import {
  countInstalledIds,
  evaluateDeviceCompatibility,
  filterDeviceEntries,
  hasActiveDeviceFilters,
  type DeviceBrowserEntry,
  type DeviceBrowserState,
  type DeviceCatalogStats,
  type DeviceEntryKind,
} from "./deviceBrowser.ts";
import {
  AUDITION_PHRASE_OPTIONS,
  SOUND_STYLE_FILTERS,
  type SoundTargetTrackKind,
} from "./soundBrowser.ts";

export interface DeviceTrackTarget {
  readonly id: string;
  readonly name: string;
  readonly kind: SoundTargetTrackKind;
  readonly instrument?: string;
}

const TRACK_KIND_LABELS: Record<SoundTargetTrackKind, string> = {
  midi: "Instrument",
  chord: "Chords",
  drum: "Drums",
  audio: "Audio",
};

const KIND_BADGE_LABELS: Record<DeviceEntryKind, string> = {
  instrument: "Instrument",
  effect: "Audio FX",
  preset: "Preset",
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function shortLabel(text: string, maxLen = 18): string {
  const clean = text.trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1)}…`;
}

function entryKindBadge(entry: DeviceBrowserEntry): string {
  if (entry.kind === "preset") {
    return entry.presetKind === "fx-preset" ? "FX Preset" : "Tone Preset";
  }
  return KIND_BADGE_LABELS[entry.kind];
}

function renderEntryRow(
  entry: DeviceBrowserEntry,
  opts: {
    isActive: boolean;
    isSelected: boolean;
    isPlaying: boolean;
    playingPhase: DeviceBrowserState["playingPhase"];
    isFavorite: boolean;
    targetTrack: DeviceTrackTarget | null;
  },
): string {
  const safeId = escapeHtml(entry.id);
  const safeLabel = escapeHtml(entry.label);
  const safeFamily = escapeHtml(entry.family);
  const safeDesc = escapeHtml(entry.description);
  const kindBadge = entryKindBadge(entry);
  const compat = evaluateDeviceCompatibility(entry, opts.targetTrack?.kind ?? null, opts.targetTrack?.name);

  const playingLabel = opts.playingPhase === "dry"
    ? "Playing · Dry"
    : opts.playingPhase === "wet"
      ? "Playing · Wet"
      : "Playing";

  const statusMarkers: string[] = [];
  if (opts.isPlaying) {
    statusMarkers.push(`<span class="sb-state-badge sb-state-badge--playing" aria-label="${playingLabel}">■ ${playingLabel}</span>`);
  }
  if (opts.isActive) {
    statusMarkers.push(`<span class="sb-active-badge" aria-label="On selected track"><span class="sb-active-dot" aria-hidden="true"></span>✓ On track</span>`);
  }
  if (opts.isSelected) {
    statusMarkers.push(`<span class="sb-state-badge sb-state-badge--selected">Selected</span>`);
  }
  if (!compat.compatible && entry.availability === "installed" && opts.targetTrack) {
    statusMarkers.push(`<span class="sb-state-badge sb-state-badge--compat" title="${escapeHtml(compat.reason ?? "")}">New track</span>`);
  }

  const auditionBtn = opts.isPlaying
    ? `<button type="button" class="sb-btn sb-btn-audition is-playing" data-act="db-stop-preview" data-device-id="${safeId}" aria-label="Stop previewing ${safeLabel}">■ Stop</button>`
    : entry.kind === "instrument"
      ? `<button type="button" class="sb-btn sb-btn-audition" data-act="ss-audition" data-instrument="${safeId}" data-device-id="${safeId}" aria-label="Preview ${safeLabel}">▶</button>`
      : `<button type="button" class="sb-btn sb-btn-audition" data-act="db-preview" data-device-id="${safeId}" aria-label="Preview ${safeLabel}">▶</button>`;

  let quickActionBtn = "";
  if (entry.kind === "effect") {
    quickActionBtn = `<button type="button" class="sb-btn sb-btn-use sb-btn-add-fx" data-act="db-add-effect" data-device-id="${safeId}"${compat.compatible ? "" : " disabled"} title="${escapeHtml(compat.reason ?? compat.primaryLabel)}">+ Add FX</button>`;
  } else if (entry.kind === "preset" && entry.presetKind === "fx-preset") {
    quickActionBtn = `<button type="button" class="sb-btn sb-btn-use" data-act="db-apply-fx-preset" data-device-id="${safeId}"${compat.compatible ? "" : " disabled"} title="${escapeHtml(compat.reason ?? compat.primaryLabel)}">Apply FX</button>`;
  } else if (entry.kind === "preset" && entry.presetKind === "tone-recipe") {
    const recId = escapeHtml(entry.recipeId ?? "");
    quickActionBtn = compat.compatible
      ? `<button type="button" class="sb-btn sb-btn-use" data-act="ss-apply-recipe" data-recipe="${recId}" data-device-id="${safeId}">Apply Rig</button>`
      : `<button type="button" class="sb-btn sb-btn-add sb-btn-add--primary" data-act="ss-new-track-recipe" data-recipe="${recId}" data-device-id="${safeId}">+ New track</button>`;
  } else {
    quickActionBtn = compat.compatible
      ? `<button type="button" class="sb-btn sb-btn-use${opts.isActive ? " is-current" : ""}" data-act="ss-use-instrument" data-instrument="${safeId}" data-device-id="${safeId}" title="${escapeHtml(compat.primaryLabel)}">${opts.isActive ? "✓ Applied" : "Replace"}</button>`
      : `<button type="button" class="sb-btn sb-btn-add sb-btn-add--primary" data-act="ss-add-instrument" data-instrument="${safeId}" data-device-id="${safeId}" title="${escapeHtml(compat.reason ?? compat.newTrackLabel)}">+ New</button>`;
  }

  const abBtn = entry.kind === "instrument"
    ? `<button type="button" class="sb-btn sb-btn-compare" data-act="sb-ab-start" data-instrument="${safeId}" aria-label="A/B compare ${safeLabel}">A/B</button>`
    : "";

  const classes = [
    "sb-card",
    `sb-card--${entry.kind}`,
    opts.isActive ? "is-active" : "",
    opts.isSelected ? "is-selected" : "",
    opts.isPlaying ? "is-playing" : "",
    entry.isDrum ? "is-drum" : "",
    !compat.compatible ? "is-incompatible" : "",
  ].filter(Boolean).join(" ");

  return `<article class="${classes}" role="option" tabindex="${opts.isSelected ? "0" : "-1"}" aria-selected="${opts.isSelected ? "true" : "false"}" draggable="${entry.availability === "installed" ? "true" : "false"}" data-act="db-select" data-device-id="${safeId}" data-device-kind="${entry.kind}" data-instrument-card="${safeId}" data-category="${safeFamily}" data-playing="${opts.isPlaying ? "true" : "false"}">
  <div class="sb-card-head">
    <div class="sb-card-title-row">
      <button type="button" class="sb-fav-btn${opts.isFavorite ? " is-fav" : ""}" data-act="sb-favorite" data-instrument="${safeId}" data-device-id="${safeId}" aria-pressed="${opts.isFavorite ? "true" : "false"}" aria-label="${opts.isFavorite ? "Remove" : "Add"} ${safeLabel} ${opts.isFavorite ? "from" : "to"} favorites" title="${opts.isFavorite ? "Unfavorite" : "Favorite"}">${opts.isFavorite ? "★" : "☆"}</button>
      <h4 class="sb-card-title" title="${safeLabel}">${safeLabel}</h4>
      ${statusMarkers.join("")}
    </div>
    <div class="sb-card-meta-badges">
      <span class="sb-kind-badge sb-kind-badge--${entry.kind}">${escapeHtml(kindBadge)}</span>
      <span class="sb-cat-badge">${safeFamily}</span>
    </div>
  </div>
  <p class="sb-card-desc">${safeDesc}</p>
  <div class="sb-card-actions">
    ${auditionBtn}
    ${abBtn}
    ${quickActionBtn}
  </div>
</article>`;
}

function renderDetailPane(
  entry: DeviceBrowserEntry | null,
  state: DeviceBrowserState,
  tracks: readonly DeviceTrackTarget[],
  targetTrack: DeviceTrackTarget | null,
  isActiveOnTarget: boolean,
): string {
  if (!entry) {
    return `<aside class="sb-detail-pane is-empty" aria-label="Selected device details">
      <div class="sb-detail-empty">
        <p class="sb-detail-empty-title">Select a device or preset</p>
        <p class="sb-detail-empty-copy">Use Up/Down arrows to browse, Space to preview, and Enter to add or replace.</p>
      </div>
    </aside>`;
  }

  const safeId = escapeHtml(entry.id);
  const safeLabel = escapeHtml(entry.label);
  const safeFamily = escapeHtml(entry.family);
  const safeMfg = escapeHtml(entry.manufacturer);
  const safeDesc = escapeHtml(entry.description);
  const kindBadge = entryKindBadge(entry);
  const isFavorite = state.favorites.includes(entry.id);
  const isPlaying = state.playingId === entry.id;
  const compat = evaluateDeviceCompatibility(entry, targetTrack?.kind ?? null, targetTrack?.name);

  const trackSelectOptions = tracks.length > 0
    ? tracks.map((t) => {
        const selected = targetTrack?.id === t.id ? " selected" : "";
        return `<option value="${escapeHtml(t.id)}"${selected}>${escapeHtml(t.name)} (${escapeHtml(TRACK_KIND_LABELS[t.kind])})</option>`;
      }).join("")
    : `<option value="">No tracks in song</option>`;

  const previewControls = entry.kind === "effect" || (entry.kind === "preset" && entry.presetKind === "fx-preset")
    ? `<div class="sb-detail-preview-modes" role="group" aria-label="Effect preview mode">
        <button type="button" class="sb-mode-btn${state.effectPreviewMode === "dry-wet" ? " is-active" : ""}" data-act="db-effect-mode" data-mode="dry-wet" aria-pressed="${state.effectPreviewMode === "dry-wet" ? "true" : "false"}">Dry → Wet</button>
        <button type="button" class="sb-mode-btn${state.effectPreviewMode === "wet" ? " is-active" : ""}" data-act="db-effect-mode" data-mode="wet" aria-pressed="${state.effectPreviewMode === "wet" ? "true" : "false"}">Wet</button>
        <button type="button" class="sb-mode-btn${state.effectPreviewMode === "dry" ? " is-active" : ""}" data-act="db-effect-mode" data-mode="dry" aria-pressed="${state.effectPreviewMode === "dry" ? "true" : "false"}">Dry</button>
      </div>`
    : "";

  const previewBtn = isPlaying
    ? `<button type="button" class="sb-detail-btn sb-detail-btn--stop" data-act="db-stop-preview" data-device-id="${safeId}">■ Stop preview${state.playingPhase === "dry" ? " (Dry)" : state.playingPhase === "wet" ? " (Wet)" : ""}</button>`
    : entry.kind === "instrument"
      ? `<button type="button" class="sb-detail-btn sb-detail-btn--preview" data-act="ss-audition" data-instrument="${safeId}" data-device-id="${safeId}">▶ Preview sound</button>`
      : `<button type="button" class="sb-detail-btn sb-detail-btn--preview" data-act="db-preview" data-device-id="${safeId}">▶ Preview ${entry.kind === "effect" ? "Dry / Wet" : "Preset"}</button>`;

  let actionButtons = "";
  if (entry.kind === "effect") {
    actionButtons = `<button type="button" class="sb-detail-btn sb-detail-btn--primary" data-act="db-add-effect" data-device-id="${safeId}"${compat.compatible ? "" : " disabled"}>+ ${escapeHtml(compat.primaryLabel)}</button>`;
  } else if (entry.kind === "preset" && entry.presetKind === "fx-preset") {
    actionButtons = `<button type="button" class="sb-detail-btn sb-detail-btn--primary" data-act="db-apply-fx-preset" data-device-id="${safeId}"${compat.compatible ? "" : " disabled"}>${escapeHtml(compat.primaryLabel)}</button>`;
  } else if (entry.kind === "preset" && entry.presetKind === "tone-recipe") {
    const recId = escapeHtml(entry.recipeId ?? "");
    actionButtons = `<button type="button" class="sb-detail-btn sb-detail-btn--primary" data-act="ss-apply-recipe" data-recipe="${recId}" data-device-id="${safeId}"${compat.compatible ? "" : " disabled"}>${escapeHtml(compat.primaryLabel)}</button>
      <button type="button" class="sb-detail-btn" data-act="ss-new-track-recipe" data-recipe="${recId}" data-device-id="${safeId}">${escapeHtml(compat.newTrackLabel)}</button>`;
  } else {
    actionButtons = `<button type="button" class="sb-detail-btn sb-detail-btn--primary" data-act="ss-use-instrument" data-instrument="${safeId}" data-device-id="${safeId}"${compat.compatible ? "" : " disabled"}>${isActiveOnTarget && compat.compatible ? `✓ On ${escapeHtml(shortLabel(targetTrack?.name ?? "track", 14))}` : escapeHtml(compat.primaryLabel)}</button>
      <button type="button" class="sb-detail-btn" data-act="ss-add-instrument" data-instrument="${safeId}" data-device-id="${safeId}">${escapeHtml(compat.newTrackLabel)}</button>`;
  }

  const reasonHtml = compat.reason
    ? `<p class="sb-detail-reason" role="status">${escapeHtml(compat.reason)}</p>`
    : "";

  const tagsHtml = entry.tags.length > 0
    ? `<div class="sb-detail-tags">${entry.tags.slice(0, 5).map((t) => `<span class="sb-tag">${escapeHtml(t)}</span>`).join("")}</div>`
    : "";

  return `<aside class="sb-detail-pane" aria-label="Selected device details" data-detail-id="${safeId}">
  <div class="sb-detail-head">
    <div>
      <div class="sb-detail-badges">
        <span class="sb-kind-badge sb-kind-badge--${entry.kind}">${escapeHtml(kindBadge)}</span>
        <span class="sb-cat-badge">${safeFamily}</span>
        ${isActiveOnTarget ? `<span class="sb-active-badge"><span class="sb-active-dot" aria-hidden="true"></span>✓ On track</span>` : ""}
      </div>
      <h3 class="sb-detail-title">${safeLabel}</h3>
    </div>
    <button type="button" class="sb-fav-btn${isFavorite ? " is-fav" : ""}" data-act="sb-favorite" data-instrument="${safeId}" data-device-id="${safeId}" aria-pressed="${isFavorite ? "true" : "false"}" aria-label="${isFavorite ? "Remove from" : "Add to"} favorites">${isFavorite ? "★" : "☆"}</button>
  </div>
  <p class="sb-detail-desc">${safeDesc}</p>
  ${tagsHtml}
  <dl class="sb-detail-specs">
    <div class="sb-detail-spec"><dt>Source</dt><dd>${safeMfg} · ${escapeHtml(entry.source === "preset" ? "Preset" : "Built-in")}</dd></div>
    <div class="sb-detail-spec"><dt>Compatible</dt><dd>${escapeHtml(compat.compatibleInputsLabel)}</dd></div>
    <div class="sb-detail-spec"><dt>Device ID</dt><dd><code>${safeId}</code></dd></div>
  </dl>
  <div class="sb-detail-dest">
    <label class="sb-detail-dest-label" for="db-target-track">Destination track</label>
    <select id="db-target-track" class="sb-detail-select" data-act="db-target-track" aria-label="Destination track">${trackSelectOptions}</select>
  </div>
  ${reasonHtml}
  <div class="sb-detail-preview-bar">
    ${previewBtn}
    ${previewControls}
  </div>
  <div class="sb-detail-actions">
    ${actionButtons}
  </div>
  <p class="sb-detail-hint">Drag onto any compatible track header, or use ↑/↓, Space (preview), Enter (apply), Esc (stop).</p>
</aside>`;
}

export function renderDeviceBrowser(
  entries: readonly DeviceBrowserEntry[],
  stats: DeviceCatalogStats,
  state: DeviceBrowserState,
  tracks: readonly DeviceTrackTarget[],
  activeTrackId?: string | null,
): { html: string; filtered: DeviceBrowserEntry[]; selectedEntry: DeviceBrowserEntry | null } {
  const effectiveTrackId = state.targetTrackId && tracks.some((t) => t.id === state.targetTrackId)
    ? state.targetTrackId
    : activeTrackId ?? tracks[0]?.id ?? null;
  const targetTrack = tracks.find((t) => t.id === effectiveTrackId) ?? null;

  const filtered = filterDeviceEntries(entries, state, targetTrack?.kind ?? null);
  const selectedEntry = (state.selectedId ? filtered.find((e) => e.id === state.selectedId) : null)
    ?? filtered[0]
    ?? null;

  const favSet = new Set(state.favorites);
  const favInstalledCount = countInstalledIds(state.favorites, entries);
  const recentInstalledCount = countInstalledIds(state.recentIds, entries);
  const isFiltered = hasActiveDeviceFilters(state);

  const trackBadgeHtml = targetTrack
    ? `<span class="sb-track-chip" title="Actions target ${escapeHtml(targetTrack.name)}">Target: <strong>${escapeHtml(targetTrack.name)}</strong> <span class="sb-track-kind">${escapeHtml(TRACK_KIND_LABELS[targetTrack.kind])}</span></span>`
    : `<span class="sb-track-chip is-none">Target: <strong>New track</strong></span>`;

  const kindTabs: { id: DeviceBrowserState["kind"]; label: string; count: number }[] = [
    { id: "all", label: "All", count: entries.length },
    { id: "instrument", label: "Instruments", count: stats.instrumentCount },
    { id: "effect", label: "Audio FX", count: stats.effectCount },
    { id: "preset", label: "Presets", count: stats.presetCount },
  ];

  const kindPillsHtml = kindTabs.map((kt) => {
    const active = state.kind === kt.id;
    return `<button type="button" class="sb-kind-pill${active ? " is-active" : ""}" data-act="db-kind" data-kind="${kt.id}" aria-pressed="${active ? "true" : "false"}">${kt.label} <span class="sb-pill-count">${kt.count}</span></button>`;
  }).join("");

  const familyCounts = new Map<string, number>();
  familyCounts.set("all", entries.length);
  for (const e of entries) {
    const key = e.family.toLowerCase();
    familyCounts.set(key, (familyCounts.get(key) ?? 0) + 1);
  }
  const activeCatLower = state.category.trim().toLowerCase() || "all";

  const familyPillsHtml = stats.families.map((fam) => {
    const key = fam.toLowerCase();
    const isSel = key === activeCatLower && !state.favoritesOnly && !state.recentsOnly;
    const count = familyCounts.get(key) ?? 0;
    const safeFam = escapeHtml(fam);
    return `<button type="button" class="sb-pill${isSel ? " is-active" : ""}" data-act="sb-category" data-category="${safeFam}" aria-pressed="${isSel ? "true" : "false"}"><span class="sb-pill-label">${safeFam}</span><span class="sb-pill-count">${count}</span></button>`;
  }).join("");

  const quickPillsHtml = `<button type="button" class="sb-pill sb-pill--special${state.favoritesOnly ? " is-active" : ""}" data-act="sb-filter-favs" aria-pressed="${state.favoritesOnly ? "true" : "false"}">★ Favorites <span class="sb-pill-count">${favInstalledCount}</span></button>`
    + `<button type="button" class="sb-pill sb-pill--special${state.recentsOnly ? " is-active" : ""}" data-act="sb-filter-recents" aria-pressed="${state.recentsOnly ? "true" : "false"}">Recent <span class="sb-pill-count">${recentInstalledCount}</span></button>`
    + `<button type="button" class="sb-pill sb-pill--special${state.availability === "compatible" ? " is-active" : ""}" data-act="db-filter-compat" aria-pressed="${state.availability === "compatible" ? "true" : "false"}">Compatible</button>`;

  const stylePillsHtml = SOUND_STYLE_FILTERS.map((st) => {
    const isSel = state.styleTag === st.id;
    return `<button type="button" class="sb-style-pill${isSel ? " is-active" : ""}" data-act="sb-style" data-style="${escapeHtml(st.id)}" aria-pressed="${isSel ? "true" : "false"}">${escapeHtml(st.label)}</button>`;
  }).join("");

  const phraseOptsHtml = AUDITION_PHRASE_OPTIONS.map((opt) =>
    `<option value="${opt.id}"${opt.id === state.auditionPhrase ? " selected" : ""}>${escapeHtml(opt.label)}</option>`,
  ).join("");

  const mfgOptsHtml = stats.manufacturers.map((m) =>
    `<option value="${escapeHtml(m)}"${m === state.manufacturer ? " selected" : ""}>${m === "all" ? "All makers" : escapeHtml(m)}</option>`,
  ).join("");

  const sourceOptsHtml = [
    { id: "all", label: "All sources" },
    { id: "built-in", label: "Built-in" },
    { id: "preset", label: "Presets" },
  ].map((s) => `<option value="${s.id}"${s.id === state.source ? " selected" : ""}>${s.label}</option>`).join("");

  const ab = state.abCompare;
  const candidateItem = ab ? entries.find((i) => i.id === ab.candidateId) : undefined;
  const originalItem = ab ? entries.find((i) => i.id === ab.originalId) : undefined;
  const commitLabel = targetTrack && candidateItem &&
    evaluateDeviceCompatibility(candidateItem, targetTrack.kind, targetTrack.name).compatible
    ? `Apply B to ${shortLabel(targetTrack.name, 18)}`
    : "Create track with B";
  const abBarHtml = ab && candidateItem
    ? `<div class="sb-ab-bar" role="status" aria-live="polite">
        <span class="sb-ab-label">A/B Compare</span>
        <button type="button" class="sb-ab-slot${ab.active === "A" ? " is-active" : ""}" data-act="sb-ab-slot" data-slot="A" aria-pressed="${ab.active === "A" ? "true" : "false"}">A: ${escapeHtml(originalItem?.label ?? ab.originalId)}</button>
        <button type="button" class="sb-ab-slot${ab.active === "B" ? " is-active" : ""}" data-act="sb-ab-slot" data-slot="B" aria-pressed="${ab.active === "B" ? "true" : "false"}">B: ${escapeHtml(candidateItem.label)}</button>
        <button type="button" class="sb-btn sb-btn-use" data-act="sb-ab-commit">${escapeHtml(commitLabel)}</button>
        <button type="button" class="sb-btn" data-act="sb-ab-cancel">Done</button>
      </div>`
    : "";

  const clearBtnHtml = state.query.trim().length > 0
    ? `<button type="button" class="sb-search-clear" data-act="sb-clear-search" aria-label="Clear search">✕</button>`
    : "";

  const resetFiltersHtml = isFiltered
    ? `<button type="button" class="sb-btn sb-btn-reset-all" data-act="db-reset-filters">Clear filters</button>`
    : "";

  const stopPreviewBtnHtml = state.playingId
    ? `<button type="button" class="sb-btn sb-btn-stop-global" data-act="db-stop-preview" aria-label="Stop active preview">■ Stop</button>`
    : `<button type="button" class="sb-btn sb-btn-stop-global is-idle" data-act="db-stop-preview" disabled aria-label="No preview playing">■ Stop</button>`;

  const listHtml = filtered.length > 0
    ? `<div class="sb-grid sb-device-list" role="listbox" aria-label="Devices and presets">${filtered
        .map((entry) =>
          renderEntryRow(entry, {
            isActive: Boolean(entry.kind === "instrument" && targetTrack?.instrument === entry.id),
            isSelected: selectedEntry?.id === entry.id,
            isPlaying: state.playingId === entry.id,
            playingPhase: state.playingPhase,
            isFavorite: favSet.has(entry.id),
            targetTrack,
          }),
        )
        .join("")}</div>`
    : `<div class="sb-empty" role="status">
        <p class="sb-empty-title">No matching devices or presets</p>
        <p class="sb-empty-hint">${
          state.favoritesOnly
            ? "Star any instrument, effect, or preset to build your quick-pick list."
            : state.recentsOnly
              ? "Preview or select sounds to populate your recent history."
              : "Try a broader phrase like clean fingerstyle, soft electric piano, room reverb, warm bass, or utility gain."
        }</p>
        <button type="button" class="sb-btn sb-btn-reset" data-act="db-reset-filters">Reset all filters</button>
      </div>`;

  const detailHtml = renderDetailPane(
    selectedEntry,
    state,
    tracks,
    targetTrack,
    Boolean(selectedEntry && selectedEntry.kind === "instrument" && targetTrack?.instrument === selectedEntry.id),
  );

  const html = `<section class="sound-browser sb-unified" aria-label="Device Browser" data-playing-id="${escapeHtml(state.playingId ?? "")}">
  <header class="sb-header">
    <div class="sb-header-top">
      <div class="sb-title-group">
        <h3 class="sb-title">Device Browser</h3>
        ${trackBadgeHtml}
        <span class="sb-count-badge" title="${stats.instrumentCount} instruments, ${stats.effectCount} audio effects, ${stats.presetCount} presets">${stats.totalDevices} devices · ${stats.presetCount} presets</span>
        ${isFiltered ? `<span class="sb-match-count" aria-live="polite">${filtered.length} shown</span>` : ""}
      </div>
      <div class="sb-header-controls">
        <div class="sb-search-wrap">
          <input type="search" id="sound-browser-search" class="sb-search-input" value="${escapeHtml(state.query)}" placeholder="Try clean fingerstyle or warm bass" aria-label="Search devices and presets" autocomplete="off" spellcheck="false" />
          ${clearBtnHtml}
        </div>
        <div class="sb-audition-nav" role="group" aria-label="Quick preview controls">
          <button type="button" class="sb-btn sb-btn-step" data-act="sb-audition-prev" title="Previous result" aria-label="Preview previous result">‹</button>
          <select id="sb-phrase" class="sb-phrase-select" aria-label="Instrument preview phrase">${phraseOptsHtml}</select>
          <button type="button" class="sb-btn sb-btn-step" data-act="sb-audition-next" title="Next result" aria-label="Preview next result">›</button>
          ${stopPreviewBtnHtml}
        </div>
        ${resetFiltersHtml}
        <button type="button" class="sb-ai-btn" data-act="ss-open" title="Open Smart Search (⌘K)">Smart Search</button>
      </div>
    </div>
    <div class="sb-filter-bar">
      <div class="sb-kind-tabs" role="group" aria-label="Device type filter">${kindPillsHtml}</div>
      <div class="sb-meta-filters" role="group" aria-label="Source and manufacturer filters">
        <select id="db-source-filter" class="sb-mini-select" data-act="db-source" aria-label="Filter by source">${sourceOptsHtml}</select>
        <select id="db-mfg-filter" class="sb-mini-select" data-act="db-manufacturer" aria-label="Filter by manufacturer">${mfgOptsHtml}</select>
      </div>
    </div>
    <div class="sb-pills" role="group" aria-label="Device family and quick filters">${quickPillsHtml}${familyPillsHtml}</div>
    <div class="sb-style-row" role="group" aria-label="Style filters"><span class="sb-style-label">Style:</span>${stylePillsHtml}</div>
    ${abBarHtml}
  </header>
  <div class="sb-split">
    <div class="sb-grid-scroll">${listHtml}</div>
    ${detailHtml}
  </div>
</section>`;

  return { html, filtered, selectedEntry };
}
