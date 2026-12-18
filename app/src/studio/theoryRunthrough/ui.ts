// Interactive Hooktheory-inspired UI for the Complete Music Theory Runthrough (10x Upgrade).
import {
  DEGREE_COLOR_META,
  THEORY_CHAPTERS,
  THEORY_LEVELS,
  TRANSPOSER_KEYS,
  findExampleById,
  getTheoryRunthroughStats,
  searchTheorySections,
  transposeExampleChords,
  type ProgressionExample,
  type TheoryChapter,
  type TheoryLevel,
  type TheorySection,
  type TransposerKey,
} from "./index.ts";
import { renderMasterCheatSheet } from "./cheatsheet.ts";
import {
  getSandboxPreset,
  renderCircleOfFifthsLab,
  renderSandboxLab,
  renderScaleExplorerLab,
  type SandboxStep,
} from "./labs.ts";
import { getQuizProgressSummary, renderChapterQuizPanel } from "./quizzes.ts";
import { renderChordInspectorPanel, renderTensionCurveSvg } from "./visuals.ts";

export type TheorySubView = "chapters" | "labs" | "cheatsheet" | "bookmarks";
export type TheoryLabTab = "circle" | "scales" | "sandbox";

export const THEORY_INSTRUMENTS = [
  { id: "piano-felt", label: "Felt Piano" },
  { id: "piano", label: "Grand Piano" },
  { id: "epiano", label: "Electric Rhodes" },
  { id: "guitar", label: "Acoustic Guitar" },
  { id: "guitar-clean", label: "Clean Electric" },
  { id: "guitar-jazz", label: "Jazz Hollowbody" },
  { id: "pad", label: "Warm Synth Pad" },
] as const;

export type TheoryInstrumentId = (typeof THEORY_INSTRUMENTS)[number]["id"];

export type TheoryVoicingStyle = "block" | "arp";

export interface InspectedChord {
  readonly exampleId: string;
  readonly stepIndex: number;
  readonly symbol: string;
  readonly roman: string;
  readonly nextSymbol?: string;
  readonly nextRoman?: string;
  readonly guitarVoicingIndex?: number;
}

export interface TheoryRunthroughState {
  subView: TheorySubView;
  activeLab: TheoryLabTab;
  activeChapterId: string;
  searchQuery: string;
  levelFilter: "All" | TheoryLevel;
  transposeKey: TransposerKey;
  instrument: TheoryInstrumentId;
  tempoScale: 0.75 | 1 | 1.25;
  voicingStyle: TheoryVoicingStyle;
  loopPlayback: boolean;
  playingExampleId: string;
  playingStepIndex: number;
  playingSandbox: boolean;
  inspectedChord: InspectedChord | null;
  completedChapters: string[];
  bookmarkedExamples: string[];
  quizAnswers: Record<string, number>;
  chapterNotes: Record<string, string>;
  cofKey: string;
  scaleKey: string;
  scaleId: string;
  sandboxKey: string;
  sandboxSteps: SandboxStep[];
  sandboxHistory: SandboxStep[][];
  sandboxInspectedIndex: number;
  sandboxVoicingIndex: number;
  sandboxTransformNote: string;
}

export interface PersistedTheoryData {
  completedChapters?: string[];
  bookmarkedExamples?: string[];
  quizAnswers?: Record<string, number>;
  chapterNotes?: Record<string, string>;
  activeChapterId?: string;
  transposeKey?: TransposerKey;
  instrument?: TheoryInstrumentId;
  tempoScale?: 0.75 | 1 | 1.25;
  voicingStyle?: TheoryVoicingStyle;
}

export function createInitialTheoryState(
  persisted: string[] | PersistedTheoryData = [],
): TheoryRunthroughState {
  const data: PersistedTheoryData = Array.isArray(persisted)
    ? { completedChapters: persisted }
    : persisted;
  const validChapter =
    data.activeChapterId && THEORY_CHAPTERS.some((c) => c.id === data.activeChapterId)
      ? data.activeChapterId
      : (THEORY_CHAPTERS[0]?.id ?? "ch01-foundations");
  const validKey: TransposerKey =
    data.transposeKey && TRANSPOSER_KEYS.includes(data.transposeKey)
      ? data.transposeKey
      : "Original";
  const validInst: TheoryInstrumentId =
    data.instrument && THEORY_INSTRUMENTS.some((i) => i.id === data.instrument)
      ? data.instrument
      : "piano-felt";
  const validTempo: 0.75 | 1 | 1.25 =
    data.tempoScale === 0.75 || data.tempoScale === 1.25 ? data.tempoScale : 1;
  const validVoicing: TheoryVoicingStyle = data.voicingStyle === "arp" ? "arp" : "block";
  const initialLabKey = validKey === "Original" ? "C" : validKey;
  return {
    subView: "chapters",
    activeLab: "circle",
    activeChapterId: validChapter,
    searchQuery: "",
    levelFilter: "All",
    transposeKey: validKey,
    instrument: validInst,
    tempoScale: validTempo,
    voicingStyle: validVoicing,
    loopPlayback: false,
    playingExampleId: "",
    playingStepIndex: -1,
    playingSandbox: false,
    inspectedChord: null,
    completedChapters: [...(data.completedChapters ?? [])],
    bookmarkedExamples: [...(data.bookmarkedExamples ?? [])],
    quizAnswers: { ...(data.quizAnswers ?? {}) },
    chapterNotes: { ...(data.chapterNotes ?? {}) },
    cofKey: initialLabKey,
    scaleKey: initialLabKey,
    scaleId: "lydian",
    sandboxKey: initialLabKey,
    sandboxSteps: getSandboxPreset(initialLabKey, "axis"),
    sandboxHistory: [],
    sandboxInspectedIndex: -1,
    sandboxVoicingIndex: 0,
    sandboxTransformNote: "",
  };
}

function esc(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderDegreeLegend(): string {
  const keys = Object.keys(DEGREE_COLOR_META) as (keyof typeof DEGREE_COLOR_META)[];
  return (
    '<div class="tr-legend" aria-label="Hooktheory-style scale degree color legend">' +
    '<span class="tr-legend-label">Degree Colors:</span>' +
    keys
      .map(
        (k) =>
          `<span class="tr-deg-chip tr-deg-${esc(k)}">${esc(DEGREE_COLOR_META[k].label)}</span>`,
      )
      .join("") +
    "</div>"
  );
}

function renderProgressionExample(
  ex: ProgressionExample,
  state: TheoryRunthroughState,
): string {
  const transposed = transposeExampleChords(ex, state.transposeKey);
  const isPlaying = state.playingExampleId === ex.id;
  const activeIdx = isPlaying ? state.playingStepIndex : -1;
  const isBookmarked = state.bookmarkedExamples.includes(ex.id);
  const studioString = transposed.chords.map((c) => c.symbol).join(" ");
  const modeLabel = ex.mode.charAt(0).toUpperCase() + ex.mode.slice(1);
  const inspectedHere =
    state.inspectedChord && state.inspectedChord.exampleId === ex.id
      ? state.inspectedChord
      : null;

  return (
    `<article class="tr-example-card${isPlaying ? " is-playing-card" : ""}" data-example-id="${esc(ex.id)}">` +
    `<header class="tr-example-head">` +
    `<div>` +
    `<h4 class="tr-example-title">${esc(ex.title)}</h4>` +
    `<div class="tr-example-meta">` +
    `<span class="tr-meta-pill">Key of ${esc(transposed.keyLabel)} ${esc(modeLabel)}</span>` +
    `<span class="tr-meta-pill">${Math.round(ex.tempoBpm * state.tempoScale)} BPM</span>` +
    (state.transposeKey !== "Original" && state.transposeKey !== ex.key
      ? `<span class="tr-meta-pill tr-meta-transposed">Transposed from ${esc(ex.key)}</span>`
      : "") +
    `</div>` +
    `</div>` +
    `<div class="tr-example-actions">` +
    `<button type="button" class="tr-btn tr-btn-bookmark${isBookmarked ? " is-saved" : ""}" ` +
    `data-act="tr-bookmark" data-example="${esc(ex.id)}" aria-pressed="${isBookmarked}" title="${isBookmarked ? "Remove bookmark" : "Save progression to Bookmarks"}">` +
    `${isBookmarked ? "★ Saved" : "☆ Save"}` +
    `</button>` +
    `<button type="button" class="tr-btn tr-btn-play${isPlaying ? " is-playing" : ""}" data-act="tr-play" data-example="${esc(ex.id)}">` +
    `${isPlaying ? "■ Stop" : state.loopPlayback ? "▶ Loop" : "▶ Play"}` +
    `</button>` +
    `<button type="button" class="tr-btn tr-btn-copy" data-act="tr-copy-chords" data-chords="${esc(studioString)}" data-label="${esc(ex.title + " (" + transposed.keyLabel + " " + modeLabel + ")")}" title="Copy chord symbols to clipboard">` +
    `📋 Copy` +
    `</button>` +
    `<button type="button" class="tr-btn tr-btn-load" data-act="tr-load" data-chords="${esc(studioString)}" data-beats="${transposed.chords.map((c) => c.beats ?? 4).join(",")}" data-title="${esc(ex.title)}">` +
    `+ Load in Studio` +
    `</button>` +
    `</div>` +
    `</header>` +
    `<div class="tr-tension-wrap" aria-label="Harmonic tension curve">` +
    renderTensionCurveSvg(transposed.chords, activeIdx) +
    `</div>` +
    `<div class="tr-chord-strip" role="list" aria-label="Chord progression steps (click any chord to hear & inspect piano/guitar voicing)">` +
    transposed.chords
      .map((step, i) => {
        const nextStep = transposed.chords[i + 1];
        const isCurrent = activeIdx === i;
        const isInspected = inspectedHere?.stepIndex === i;
        const flexGrow = Math.max(1, step.beats ?? 4);
        return (
          `<button type="button" role="listitem" class="tr-chord-block tr-deg-${esc(step.degree)}${isCurrent ? " is-current" : ""}${isInspected ? " is-inspected" : ""}" ` +
          `style="flex:${flexGrow} 1 112px" ` +
          `data-act="tr-inspect-chord" data-example="${esc(ex.id)}" data-step="${i}" ` +
          `data-symbol="${esc(step.symbol)}" data-roman="${esc(step.roman)}" ` +
          (nextStep
            ? `data-next-symbol="${esc(nextStep.symbol)}" data-next-roman="${esc(nextStep.roman)}" `
            : "") +
          `title="Click to hear ${esc(step.symbol)} &amp; inspect Piano/Guitar voicing + voice leading">` +
          `<span class="tr-chord-roman">${esc(step.roman)}</span>` +
          `<strong class="tr-chord-symbol">${esc(step.symbol)}</strong>` +
          (step.functionTag
            ? `<span class="tr-chord-fn">${esc(step.functionTag)}</span>`
            : "") +
          (step.beats && step.beats !== 4
            ? `<span class="tr-chord-beats">${step.beats}b</span>`
            : "") +
          (step.note ? `<span class="tr-chord-note">${esc(step.note)}</span>` : "") +
          `</button>`
        );
      })
      .join("") +
    `</div>` +
    (inspectedHere
      ? `<div class="tr-inspector-slot">${renderChordInspectorPanel(
          transposed.chords[inspectedHere.stepIndex]?.symbol ?? inspectedHere.symbol,
          transposed.chords[inspectedHere.stepIndex]?.roman ?? inspectedHere.roman,
          transposed.chords[inspectedHere.stepIndex + 1]?.symbol,
          transposed.chords[inspectedHere.stepIndex + 1]?.roman,
          inspectedHere.guitarVoicingIndex ?? 0,
          {
            canPrev: inspectedHere.stepIndex > 0,
            canNext: inspectedHere.stepIndex < transposed.chords.length - 1,
          },
        )}</div>`
      : "") +
    `<div class="tr-example-notes">` +
    `<p><strong>Why it works:</strong> ${esc(ex.hookTheoryInsight)}</p>` +
    `<p><strong>Voice leading:</strong> ${esc(ex.voiceLeading)}</p>` +
    (ex.realSongs.length
      ? `<div class="tr-songs"><strong>Hear it in real songs:</strong> ${ex.realSongs
          .map((s) => `<span class="tr-song-pill">${esc(s)}</span>`)
          .join("")}</div>`
      : "") +
    (ex.guitarTip || ex.pianoTip
      ? `<div class="tr-voicing-tips">` +
        (ex.guitarTip
          ? `<div class="tr-tip"><strong>Guitar voicing:</strong> ${esc(ex.guitarTip)}</div>`
          : "") +
        (ex.pianoTip
          ? `<div class="tr-tip"><strong>Piano voicing:</strong> ${esc(ex.pianoTip)}</div>`
          : "") +
        `</div>`
      : "") +
    `</div>` +
    `</article>`
  );
}

function renderSection(
  section: TheorySection,
  chapter: TheoryChapter,
  state: TheoryRunthroughState,
  showChapterBadge: boolean,
): string {
  const levelSlug = section.level.toLowerCase().replaceAll(/\s+/g, "-");
  return (
    `<section class="tr-section" id="tr-sec-${esc(section.id)}">` +
    `<header class="tr-section-head">` +
    `<div class="tr-section-badges">` +
    (showChapterBadge
      ? `<span class="tr-badge tr-badge-ch" style="--ch-accent:${esc(chapter.accentColor)}">Ch. ${chapter.number}: ${esc(chapter.title)}</span>`
      : "") +
    `<span class="tr-badge tr-level-${esc(levelSlug)}">${esc(section.level)}</span>` +
    (section.hooktheoryRef
      ? `<span class="tr-badge tr-badge-ref">${esc(section.hooktheoryRef)}</span>`
      : "") +
    `</div>` +
    `<h3>${esc(section.title)}</h3>` +
    `<p class="tr-section-summary">${esc(section.summary)}</p>` +
    `</header>` +
    `<div class="tr-deep-dive">` +
    section.deepDive.map((p) => `<p>${esc(p)}</p>`).join("") +
    `</div>` +
    (section.concepts?.length
      ? `<div class="tr-concepts-grid">` +
        section.concepts
          .map(
            (c) =>
              `<div class="tr-concept-card">` +
              `<div class="tr-concept-top">` +
              `<h4>${esc(c.term)}</h4>` +
              (c.formula ? `<code class="tr-formula">${esc(c.formula)}</code>` : "") +
              `</div>` +
              `<p>${esc(c.explanation)}</p>` +
              `<div class="tr-concept-feel"><strong>Emotional color:</strong> ${esc(c.emotionalColor)}</div>` +
              (c.example
                ? `<div class="tr-concept-ex"><strong>Example:</strong> ${esc(c.example)}</div>`
                : "") +
              `</div>`,
          )
          .join("") +
        `</div>`
      : "") +
    (section.tables?.length
      ? section.tables
          .map(
            (t) =>
              `<div class="tr-table-wrap">` +
              `<table class="tr-table">` +
              `<caption>${esc(t.caption)}</caption>` +
              `<thead><tr>${t.headers.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead>` +
              `<tbody>${t.rows
                .map(
                  (row) =>
                    `<tr>${row.map((cell) => `<td>${esc(cell)}</td>`).join("")}</tr>`,
                )
                .join("")}</tbody>` +
              `</table></div>`,
          )
          .join("")
      : "") +
    (section.examples.length
      ? `<div class="tr-examples-stack">` +
        section.examples.map((ex) => renderProgressionExample(ex, state)).join("") +
        `</div>`
      : "") +
    (section.songwritingMoves?.length || section.commonTraps?.length
      ? `<div class="tr-callout-pair">` +
        (section.songwritingMoves?.length
          ? `<div class="tr-callout tr-callout-moves"><h4>Songwriting Moves</h4><ul>${section.songwritingMoves
              .map((m) => `<li>${esc(m)}</li>`)
              .join("")}</ul></div>`
          : "") +
        (section.commonTraps?.length
          ? `<div class="tr-callout tr-callout-traps"><h4>Common Traps to Avoid</h4><ul>${section.commonTraps
              .map((t) => `<li>${esc(t)}</li>`)
              .join("")}</ul></div>`
          : "") +
        `</div>`
      : "") +
    `</section>`
  );
}

function renderChapterView(chapter: TheoryChapter, state: TheoryRunthroughState): string {
  const isDone = state.completedChapters.includes(chapter.id);
  const filteredSections =
    state.levelFilter === "All"
      ? chapter.sections
      : chapter.sections.filter((s) => s.level === state.levelFilter);
  const idx = THEORY_CHAPTERS.findIndex((c) => c.id === chapter.id);
  const prevChapter = idx > 0 ? THEORY_CHAPTERS[idx - 1] : undefined;
  const nextChapter = idx >= 0 && idx < THEORY_CHAPTERS.length - 1 ? THEORY_CHAPTERS[idx + 1] : undefined;
  const noteVal = state.chapterNotes[chapter.id] ?? "";

  return (
    `<article class="tr-chapter" style="--ch-accent:${esc(chapter.accentColor)}">` +
    `<header class="tr-chapter-hero">` +
    `<div class="tr-chapter-kicker">` +
    `<span class="tr-chapter-num">Chapter ${chapter.number} of ${THEORY_CHAPTERS.length}</span>` +
    `<span class="tr-badge">${esc(chapter.hooktheoryScope)}</span>` +
    `<span class="tr-badge">${esc(chapter.levelRange)}</span>` +
    `<span class="tr-badge">~${chapter.estimatedMinutes} min read</span>` +
    `</div>` +
    `<h2>${esc(chapter.title)}</h2>` +
    `<p class="tr-chapter-sub">${esc(chapter.subtitle)}</p>` +
    `<p class="tr-chapter-overview">${esc(chapter.overview)}</p>` +
    `<div class="tr-takeaways">` +
    `<h4>What you'll master in Chapter ${chapter.number}</h4>` +
    `<ul>${chapter.keyTakeaways.map((k) => `<li>${esc(k)}</li>`).join("")}</ul>` +
    `</div>` +
    `<div class="tr-chapter-jump">` +
    `<span class="tr-jump-label">Jump to section:</span>` +
    filteredSections
      .map(
        (s, i) =>
          `<a class="tr-jump-pill" href="#tr-sec-${esc(s.id)}">${i + 1}. ${esc(s.title)}</a>`,
      )
      .join("") +
    `<a class="tr-jump-pill" href="#tr-quiz-${esc(chapter.id)}">★ Chapter Quiz</a>` +
    `</div>` +
    `</header>` +
    (filteredSections.length > 0
      ? filteredSections.map((sec) => renderSection(sec, chapter, state, false)).join("")
      : `<div class="tr-empty">No sections in Chapter ${chapter.number} match the <strong>${esc(state.levelFilter)}</strong> filter. Switch to <strong>All</strong> levels to view every section.</div>`) +
    `<section class="tr-drills">` +
    `<h3>Chapter ${chapter.number} Practice Drills &amp; Studio Challenges</h3>` +
    `<div class="tr-drills-grid">` +
    chapter.drills
      .map(
        (d, i) =>
          `<div class="tr-drill-card">` +
          `<div class="tr-drill-num">Drill ${i + 1}</div>` +
          `<h4>${esc(d.title)}</h4>` +
          `<p>${esc(d.prompt)}</p>` +
          `<p class="tr-drill-check"><strong>Check yourself:</strong> ${esc(d.checkYourself)}</p>` +
          (d.targetProgression
            ? `<div class="tr-drill-actions">` +
              `<code class="tr-drill-chords">${esc(d.targetProgression)}</code>` +
              `<div class="tr-drill-btns">` +
              `<button type="button" class="tr-btn tr-btn-play" data-act="tr-play-raw" data-chords="${esc(d.targetProgression)}" data-title="${esc(d.title)}">▶ Hear</button>` +
              `<button type="button" class="tr-btn tr-btn-load" data-act="tr-load" data-chords="${esc(d.targetProgression)}" data-title="${esc(`Ch.${chapter.number} Drill: ${d.title}`)}">+ Load in Studio</button>` +
              `</div>` +
              `</div>`
            : "") +
          `</div>`,
      )
      .join("") +
    `</div>` +
    `</section>` +
    `<div id="tr-quiz-${esc(chapter.id)}">` +
    renderChapterQuizPanel(chapter.id, chapter.number, state.quizAnswers) +
    `</div>` +
    `<section class="tr-notes-box">` +
    `<label for="tr-chapter-notes"><strong>Personal Study Notes (Chapter ${chapter.number})</strong> <small>Auto-saved in this browser</small></label>` +
    `<textarea id="tr-chapter-notes" data-chapter="${esc(chapter.id)}" rows="3" placeholder="Jot down favorite chord moves, song ideas, or voicings to try on guitar/piano…">${esc(noteVal)}</textarea>` +
    `</section>` +
    `<div class="tr-chapter-footer">` +
    `<button type="button" class="tr-btn tr-btn-complete${isDone ? " is-done" : ""}" data-act="tr-complete" data-chapter="${esc(chapter.id)}">` +
    `${isDone ? "✓ Chapter Completed" : "Mark Chapter Complete"}` +
    `</button>` +
    `<div class="tr-chapter-nav">` +
    (prevChapter
      ? `<button type="button" class="tr-btn" data-act="tr-chapter" data-chapter="${esc(prevChapter.id)}">‹ Ch. ${prevChapter.number}: ${esc(prevChapter.title)}</button>`
      : `<span></span>`) +
    (nextChapter
      ? `<button type="button" class="tr-btn tr-btn-next" data-act="tr-chapter" data-chapter="${esc(nextChapter.id)}">Ch. ${nextChapter.number}: ${esc(nextChapter.title)} ›</button>`
      : `<span></span>`) +
    `</div>` +
    `</div>` +
    `</article>`
  );
}

function renderLabsView(state: TheoryRunthroughState): string {
  return (
    `<div class="tr-labs-wrap">` +
    `<div class="tr-lab-tabs" role="tablist" aria-label="Interactive Music Theory Labs">` +
    `<button type="button" role="tab" class="tr-pill${state.activeLab === "circle" ? " is-active" : ""}" data-act="tr-lab-tab" data-lab="circle" aria-selected="${state.activeLab === "circle"}">Circle of Fifths &amp; Gravity Wheel</button>` +
    `<button type="button" role="tab" class="tr-pill${state.activeLab === "scales" ? " is-active" : ""}" data-act="tr-lab-tab" data-lab="scales" aria-selected="${state.activeLab === "scales"}">Mode &amp; Exotic Scale Explorer (14)</button>` +
    `<button type="button" role="tab" class="tr-pill${state.activeLab === "sandbox" ? " is-active" : ""}" data-act="tr-lab-tab" data-lab="sandbox" aria-selected="${state.activeLab === "sandbox"}">Hookpad Mini: Sandbox &amp; Reharmonizer</button>` +
    `</div>` +
    (state.activeLab === "circle"
      ? renderCircleOfFifthsLab(state.cofKey)
      : state.activeLab === "scales"
      ? renderScaleExplorerLab(state.scaleKey, state.scaleId)
      : renderSandboxLab(
          state.sandboxKey,
          state.sandboxSteps,
          state.sandboxTransformNote,
          state.sandboxHistory.length > 0,
          state.sandboxInspectedIndex,
          state.sandboxVoicingIndex,
          state.playingSandbox,
        )) +
    `</div>`
  );
}

function renderBookmarksView(state: TheoryRunthroughState): string {
  const saved: ProgressionExample[] = [];
  for (const id of state.bookmarkedExamples) {
    const ex = findExampleById(id);
    if (ex) saved.push(ex);
  }
  if (saved.length === 0) {
    return (
      `<div class="tr-empty">` +
      `<h3>No saved progressions yet</h3>` +
      `<p>Click <strong>☆ Save</strong> on any of the 158 progression examples across Chapters 1–12 to collect your favorite harmonic moves here for quick transposition and Studio loading.</p>` +
      `<button type="button" class="tr-btn tr-btn-load" data-act="tr-subview" data-subview="chapters">Browse Chapters</button>` +
      `</div>`
    );
  }
  return (
    `<div class="tr-bookmarks-wrap">` +
    `<div class="tr-search-header">` +
    `<h3>Saved Progressions (${saved.length})</h3>` +
    `<button type="button" class="tr-btn" data-act="tr-clear-bookmarks">Clear All</button>` +
    `</div>` +
    `<div class="tr-examples-stack">` +
    saved.map((ex) => renderProgressionExample(ex, state)).join("") +
    `</div>` +
    `</div>`
  );
}

/** Render the full interactive Complete Music Theory Runthrough view (10x Upgrade). */
export function renderTheoryRunthrough(state: TheoryRunthroughState): string {
  const stats = getTheoryRunthroughStats();
  const completedCount = state.completedChapters.filter((id) =>
    THEORY_CHAPTERS.some((c) => c.id === id),
  ).length;
  const quizSummary = getQuizProgressSummary(state.quizAnswers);
  const isSearching = state.searchQuery.trim().length > 0;
  return (
    `<div class="tr-root">` +
    `<section class="tr-banner">` +
    `<div class="tr-banner-copy">` +
    `<span class="tr-eyebrow">Interactive Songwriting Encyclopedia · Hooktheory I &amp; II + Advanced Labs</span>` +
    `<h2>Complete Music Theory Runthrough</h2>` +
    `<p>Click any chord block to inspect live Piano &amp; Guitar voicings + voice-leading arrows, explore the Circle of Fifths, 14 Modes &amp; Exotic Scales, reharmonize progressions in the Hookpad Mini Sandbox, or test your ear with 60 mastery questions.</p>` +
    `</div>` +
    `<div class="tr-stats-grid">` +
    `<div class="tr-stat"><strong>${stats.chapters}</strong><span>Chapters</span></div>` +
    `<div class="tr-stat"><strong>${stats.examples}</strong><span>Playable Examples</span></div>` +
    `<div class="tr-stat"><strong>${stats.realSongs}+</strong><span>Real Songs</span></div>` +
    `<div class="tr-stat"><strong>${quizSummary.correct}/${quizSummary.total}</strong><span>Quiz Mastered</span></div>` +
    `<div class="tr-stat"><strong>${completedCount}/${stats.chapters}</strong><span>Chapters Done</span></div>` +
    `</div>` +
    `<div class="tr-mastery-bar-wrap" aria-label="Overall theory mastery progress">` +
    `<div class="tr-mastery-meta">` +
    `<span>Overall Mastery</span>` +
    `<strong>${Math.round(((completedCount + quizSummary.correct) / Math.max(1, stats.chapters + quizSummary.total)) * 100)}%</strong>` +
    `</div>` +
    `<div class="tr-mastery-track"><div class="tr-mastery-fill" style="width:${Math.round(((completedCount + quizSummary.correct) / Math.max(1, stats.chapters + quizSummary.total)) * 100)}%"></div></div>` +
    `</div>` +
    `</section>` +
    `<div class="tr-subnav" role="tablist" aria-label="Theory Runthrough workspace views">` +
    `<button type="button" role="tab" class="tr-subnav-btn${state.subView === "chapters" ? " is-active" : ""}" data-act="tr-subview" data-subview="chapters" aria-selected="${state.subView === "chapters"}">Chapters (1–12)</button>` +
    `<button type="button" role="tab" class="tr-subnav-btn${state.subView === "labs" ? " is-active" : ""}" data-act="tr-subview" data-subview="labs" aria-selected="${state.subView === "labs"}">Interactive Labs <span>3</span></button>` +
    `<button type="button" role="tab" class="tr-subnav-btn${state.subView === "cheatsheet" ? " is-active" : ""}" data-act="tr-subview" data-subview="cheatsheet" aria-selected="${state.subView === "cheatsheet"}">Master Cheat Sheet</button>` +
    `<button type="button" role="tab" class="tr-subnav-btn${state.subView === "bookmarks" ? " is-active" : ""}" data-act="tr-subview" data-subview="bookmarks" aria-selected="${state.subView === "bookmarks"}">★ Saved <span>${state.bookmarkedExamples.length}</span></button>` +
    `</div>` +
    `<div class="tr-toolbar">` +
    (state.subView === "chapters"
      ? `<div class="tr-search-wrap">` +
        `<input type="search" id="tr-search" placeholder="Search concepts, chords, scales, or songs (e.g. secondary dominant, backdoor, tritone, Radiohead)…" aria-label="Search music theory runthrough" value="${esc(state.searchQuery)}">` +
        `<button type="button" class="tr-btn tr-btn-clear" data-act="tr-clear-search"${isSearching ? "" : " hidden"}>Clear</button>` +
        `</div>`
      : "") +
    `<div class="tr-controls-row">` +
    (state.subView === "chapters"
      ? `<div class="tr-levels" role="group" aria-label="Filter by difficulty level">` +
        THEORY_LEVELS.map(
          (lvl) =>
            `<button type="button" class="tr-pill${state.levelFilter === lvl ? " is-active" : ""}" data-act="tr-level" data-level="${esc(lvl)}" aria-pressed="${state.levelFilter === lvl}">${esc(lvl)}</button>`,
        ).join("") +
        `</div>`
      : `<span class="tr-audio-hint">Global Playback &amp; Transposition Controls</span>`) +
    `<div class="tr-audio-controls">` +
    `<label class="tr-transpose-label">` +
    `<span>Key:</span>` +
    `<select id="tr-transpose" aria-label="Transpose all progression examples">` +
    TRANSPOSER_KEYS.map(
      (k) =>
        `<option value="${esc(k)}"${state.transposeKey === k ? " selected" : ""}>${esc(k === "Original" ? "Original" : k)}</option>`,
    ).join("") +
    `</select>` +
    `</label>` +
    `<label class="tr-transpose-label">` +
    `<span>Sound:</span>` +
    `<select id="tr-instrument" aria-label="Playback instrument">` +
    THEORY_INSTRUMENTS.map(
      (inst) =>
        `<option value="${esc(inst.id)}"${state.instrument === inst.id ? " selected" : ""}>${esc(inst.label)}</option>`,
    ).join("") +
    `</select>` +
    `</label>` +
    `<label class="tr-transpose-label">` +
    `<span>Speed:</span>` +
    `<select id="tr-speed" aria-label="Playback speed">` +
    ([0.75, 1, 1.25] as const)
      .map(
        (sp) =>
          `<option value="${sp}"${state.tempoScale === sp ? " selected" : ""}>${sp}×</option>`,
      )
      .join("") +
    `</select>` +
    `</label>` +
    `<button type="button" class="tr-pill${state.voicingStyle === "arp" ? " is-active" : ""}" data-act="tr-voicing-style" aria-pressed="${state.voicingStyle === "arp"}" title="Switch between Block chords and Arpeggiated roll">${state.voicingStyle === "arp" ? "🎹 Arpeggio" : "🎹 Block"}</button>` +
    `<button type="button" class="tr-pill${state.loopPlayback ? " is-active" : ""}" data-act="tr-loop" aria-pressed="${state.loopPlayback}" title="Loop progression playback">🔁 Loop</button>` +
    `</div>` +
    `</div>` +
    renderDegreeLegend() +
    `</div>` +
    (state.subView === "labs"
      ? renderLabsView(state)
      : state.subView === "cheatsheet"
      ? renderMasterCheatSheet(state.transposeKey)
      : state.subView === "bookmarks"
      ? renderBookmarksView(state)
      : renderTheoryLayout(state)) +
    `</div>`
  );
}

// The chapter list and results can be refreshed without remounting the search box.
export function renderTheoryLayout(state: TheoryRunthroughState): string {
  const completedCount = state.completedChapters.filter(id => THEORY_CHAPTERS.some(ch => ch.id === id)).length;
  const activeChapter =
    THEORY_CHAPTERS.find((c) => c.id === state.activeChapterId) ?? THEORY_CHAPTERS[0];
  const isSearching = state.subView === "chapters" && state.searchQuery.trim().length > 0;
  const searchResults = isSearching
    ? searchTheorySections(state.searchQuery, state.levelFilter)
    : [];

  return (
    `<div class="tr-layout">` +
        `<aside class="tr-sidebar" aria-label="Theory chapters">` +
        `<div class="tr-sidebar-head"><strong>Chapters (1–12)</strong><span>${completedCount}/${THEORY_CHAPTERS.length}</span></div>` +
        `<nav class="tr-toc">` +
        THEORY_CHAPTERS.map((ch) => {
          const active = !isSearching && ch.id === activeChapter.id;
          const done = state.completedChapters.includes(ch.id);
          const chQuiz = getQuizProgressSummary(state.quizAnswers, ch.id);
          return (
            `<button type="button" class="tr-toc-item${active ? " is-active" : ""}${done ? " is-done" : ""}" ` +
            `style="--ch-accent:${esc(ch.accentColor)}" data-act="tr-chapter" data-chapter="${esc(ch.id)}" aria-current="${active ? "page" : "false"}">` +
            `<span class="tr-toc-num">${ch.number < 10 ? "0" + ch.number : ch.number}</span>` +
            `<span class="tr-toc-text"><strong>${esc(ch.title)}</strong><small>${esc(ch.hooktheoryScope)}${chQuiz.answered > 0 ? ` · Quiz ${chQuiz.correct}/${chQuiz.total}` : ""}</small></span>` +
            (done ? `<span class="tr-toc-check" aria-label="Completed">✓</span>` : "") +
            `</button>`
          );
        }).join("") +
        `</nav>` +
        `</aside>` +
        `<div class="tr-content">` +
        (isSearching
          ? `<div class="tr-search-header">` +
            `<h3>Search Results for &ldquo;${esc(state.searchQuery)}&rdquo;</h3>` +
            `<span class="tr-badge">${searchResults.length} matching section${searchResults.length === 1 ? "" : "s"}</span>` +
            `</div>` +
            (searchResults.length > 0
              ? searchResults
                  .map(({ chapter, section }) => renderSection(section, chapter, state, true))
                  .join("")
              : `<div class="tr-empty">No concepts or song examples matched &ldquo;${esc(state.searchQuery)}&rdquo;. Try searching for <em>secondary dominant</em>, <em>diminished</em>, <em>Lydian</em>, <em>tritone</em>, <em>backdoor</em>, or <em>Royal Road</em>.</div>`)
          : renderChapterView(activeChapter, state)) +
        `</div>` +
        `</div>`
  );
}

/** Resolve transposed chords for playback when the user clicks Play on an example. */
export function getPlayableExample(
  exampleId: string,
  transposeKey: TransposerKey,
): {
  readonly title: string;
  readonly tempoBpm: number;
  readonly chords: readonly { symbol: string; roman: string; beats: number }[];
} | null {
  const ex = findExampleById(exampleId);
  if (!ex) return null;
  const transposed = transposeExampleChords(ex, transposeKey);
  return {
    title: ex.title,
    tempoBpm: ex.tempoBpm,
    chords: transposed.chords.map((c) => ({
      symbol: c.symbol,
      roman: c.roman,
      beats: c.beats ?? 4,
    })),
  };
}
