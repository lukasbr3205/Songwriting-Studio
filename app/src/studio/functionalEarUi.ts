// Wave 11 Functional Ear Trainer UI Renderer.
// Pure HTML rendering helper for the Benbassat-style scale-degree recognition trainer.

import {
  buildTargetedReviewPlan,
  buildWrongAnswerCoaching,
  computeFetStats,
  degree4Context,
  FET_CADENCES,
  FET_DEGREE_PRESETS,
  FET_KEYS,
  getFetCadencesForMode,
  getFetDegreesForMode,
  type FetCadenceSpec,
  type FetDegreeSpec,
  type FetLocalHistory,
  type FetMode,
  type FetState,
} from "./functionalEarTrainer.ts";

/** Strict HTML escaping for every dynamic text and attribute value. */
export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Validates a hex color token before placing it in an inline CSS custom property. */
function safeCssColor(color: string | undefined): string {
  const trimmed = (color ?? "").trim();
  if (/^#[0-9a-fA-F]{3,8}$/.test(trimmed)) return trimmed;
  return "#c7afff";
}

function formatModeLabel(mode: FetMode): string {
  return mode === "minor" ? "Minor" : "Major";
}

function formatKeyDisplay(key: string): string {
  return key.replace(/b/g, "♭").replace(/#/g, "♯");
}

function setsEqual(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  const setA = new Set(a);
  return b.every((item) => setA.has(item));
}

function shortPresetLabel(presetId: string, fallback: string): string {
  switch (presetId) {
    case "1-3":
      return "1–3";
    case "1-4":
      return "1–4";
    case "1-5":
      return "1–5";
    case "4-7":
      return "4–7";
    case "1-7":
      return "1–7";
    default:
      return fallback;
  }
}

function renderSetupBar(
  state: FetState,
  diatonic: FetDegreeSpec[],
  chromatic: FetDegreeSpec[],
  cadences: FetCadenceSpec[],
): string {
  const { config } = state;
  const activeDiatonicSet = new Set(config.activeDegrees);
  const activeChromaticSet = new Set(config.activeChromatics);
  const diatonicPresets = FET_DEGREE_PRESETS.filter((p) => p.kind === "diatonic");

  const cadenceOptions = (cadences.length > 0 ? cadences : FET_CADENCES)
    .map((cadence) => {
      const selected = cadence.id === config.cadenceId ? " selected" : "";
      const text = `${cadence.roman} — ${cadence.label}`;
      return `<option value="${escapeHtml(cadence.id)}"${selected}>${escapeHtml(text)}</option>`;
    })
    .join("");

  const fixedKeySelect =
    config.keyMode === "fixed"
      ? `<select id="fet-fixed-key" class="fet-setup__select" aria-label="Fixed tonic key">${FET_KEYS.map(
          (key) => {
            const selected = key === config.fixedKey ? " selected" : "";
            return `<option value="${escapeHtml(key)}"${selected}>${escapeHtml(
              `${formatKeyDisplay(key)} ${formatModeLabel(config.mode)}`,
            )}</option>`;
          },
        ).join("")}</select>`
      : "";

  const presetButtons = diatonicPresets
    .map((preset) => {
      const targetIds = preset.degreesByMode[config.mode] ?? [];
      const isActive = setsEqual(config.activeDegrees, targetIds);
      const pillText = shortPresetLabel(preset.id, preset.label);
      return `<button type="button" class="fet-chip${isActive ? " is-active" : ""}" data-act="fet-preset" data-preset="${escapeHtml(
        preset.id,
      )}" title="${escapeHtml(preset.description)}" aria-pressed="${isActive ? "true" : "false"}">${escapeHtml(
        pillText,
      )}</button>`;
    })
    .join("");

  const diatonicChips = diatonic
    .map((deg) => {
      const isActive = activeDiatonicSet.has(deg.id);
      const color = safeCssColor(deg.color);
      return `<button type="button" class="fet-chip fet-chip--degree${
        isActive ? " is-active" : ""
      }" style="--deg-color:${color}" data-act="fet-toggle-degree" data-degree="${escapeHtml(
        deg.id,
      )}" title="${escapeHtml(`${deg.label} · ${deg.solfege} — ${deg.feelTitle}`)}" aria-pressed="${
        isActive ? "true" : "false"
      }"><span>${escapeHtml(deg.label)}</span><span class="fet-chip__sub">${escapeHtml(
        deg.solfege,
      )}</span></button>`;
    })
    .join("");

  const chromaAction = config.includeCommonChromatics ? "Remove" : "Add";
  const commonNotes = config.mode === "minor" ? "♮7, ♮3, ♮6" : "♭3, ♭6, ♭7";
  const commonChromaLabel = `${chromaAction} Common Chromatics (${commonNotes})`;

  const chromaticChips = chromatic
    .map((deg) => {
      const isActive = activeChromaticSet.has(deg.id);
      const color = safeCssColor(deg.color);
      return `<button type="button" class="fet-chip fet-chip--chromatic${
        isActive ? " is-active" : ""
      }" style="--deg-color:${color}" data-act="fet-toggle-chromatic" data-degree="${escapeHtml(
        deg.id,
      )}" title="${escapeHtml(`${deg.label} · ${deg.solfege} — ${deg.feelTitle}`)}" aria-pressed="${
        isActive ? "true" : "false"
      }"><span>${escapeHtml(deg.label)}</span><span class="fet-chip__sub">${escapeHtml(
        deg.solfege,
      )}</span></button>`;
    })
    .join("");

  return `<section class="fet-setup" aria-label="Functional Ear Trainer Setup">
  <div class="fet-setup__row">
    <div class="fet-setup__group" role="group" aria-label="Key quality">
      <span class="fet-setup__label">Mode</span>
      <div class="fet-segmented">
        <button type="button" class="fet-segmented__btn${
          config.mode === "major" ? " is-active" : ""
        }" data-act="fet-mode" data-mode="major" aria-pressed="${
          config.mode === "major" ? "true" : "false"
        }">Major</button>
        <button type="button" class="fet-segmented__btn${
          config.mode === "minor" ? " is-active" : ""
        }" data-act="fet-mode" data-mode="minor" aria-pressed="${
          config.mode === "minor" ? "true" : "false"
        }">Minor</button>
      </div>
    </div>

    <div class="fet-setup__group">
      <label class="fet-setup__label" for="fet-cadence">Cadence</label>
      <select id="fet-cadence" class="fet-setup__select">${cadenceOptions}</select>
      <button type="button" class="fet-btn fet-btn--small" data-act="fet-preview-cadence" title="Hear the cadence alone without a target note">▶ Preview Cadence</button>
    </div>

    <div class="fet-setup__group" role="group" aria-label="Key selection mode">
      <span class="fet-setup__label">Key</span>
      <div class="fet-segmented">
        <button type="button" class="fet-segmented__btn${
          config.keyMode === "random" ? " is-active" : ""
        }" data-act="fet-key-mode" data-key-mode="random" aria-pressed="${
          config.keyMode === "random" ? "true" : "false"
        }">Random Key</button>
        <button type="button" class="fet-segmented__btn${
          config.keyMode === "fixed" ? " is-active" : ""
        }" data-act="fet-key-mode" data-key-mode="fixed" aria-pressed="${
          config.keyMode === "fixed" ? "true" : "false"
        }">Fixed Key</button>
      </div>
      ${fixedKeySelect}
    </div>
  </div>

  <div class="fet-setup__divider" aria-hidden="true"></div>
  <small>Pick at least two degrees. Changing the settings starts a fresh round.${
    config.mode === "minor"
      ? " In natural minor, ♭3, ♭6, and ♭7 are already diatonic (no duplicate pitches); raised ♮7 (leading tone) and ♮6 (Dorian lift) appear under Chromatics."
      : ""
  }</small>

  <div class="fet-setup__row">
    <div class="fet-setup__group">
      <span class="fet-setup__label">Range</span>
      <div class="fet-chip-row">${presetButtons}</div>
    </div>
    <div class="fet-setup__group">
      <span class="fet-setup__label">Degrees</span>
      <div class="fet-chip-row">${diatonicChips}</div>
    </div>
  </div>

  <div class="fet-setup__row">
    <div class="fet-setup__group">
      <span class="fet-setup__label">Chromatics</span>
      <div class="fet-chip-row">
        <button type="button" class="fet-chip fet-chip--quick${
          config.includeCommonChromatics ? " is-active" : ""
        }" data-act="fet-toggle-common-chromatics" aria-pressed="${
          config.includeCommonChromatics ? "true" : "false"
        }">${escapeHtml(commonChromaLabel)}</button>
        ${chromaticChips}
      </div>
    </div>
  </div>
</section>`;
}

function renderDegreeButton(
  deg: FetDegreeSpec,
  state: FetState,
  isChromaticRow: boolean,
): string {
  const color = safeCssColor(deg.color);
  const targetId = state.current.targetDegree.id;
  const classes = ["fet-deg-btn"];
  if (isChromaticRow) classes.push("fet-deg-btn--chromatic");

  if (state.answered) {
    if (deg.id === targetId) {
      classes.push("is-correct");
    } else if (deg.id === state.lastChoiceId && !state.lastCorrect) {
      classes.push("is-wrong");
    } else {
      classes.push("is-dim");
    }
  }

  const disabledAttr = state.answered ? " disabled" : "";
  return `<button type="button" class="${classes.join(" ")}" style="--deg-color:${color}" data-act="fet-answer" data-degree="${escapeHtml(deg.id)}" aria-label="Scale degree ${escapeHtml(deg.label)}, ${escapeHtml(deg.solfege)}"${disabledAttr}>
  <span class="fet-deg-btn__main">
    <span>${escapeHtml(deg.label)}</span>
    <span class="fet-deg-btn__sep" aria-hidden="true">·</span>
    <span class="fet-deg-btn__solfege">${escapeHtml(deg.solfege)}</span>
  </span>
</button>`;
}

function renderFeelCallout(
  state: FetState,
  degreeMap: Map<string, FetDegreeSpec>,
): string {
  if (!state.answered) return "";

  const q = state.current;
  const target = q.targetDegree;
  const modeLabel = formatModeLabel(q.mode);
  const keyTitle = `${formatKeyDisplay(q.key)} ${modeLabel}`;

  if (state.lastCorrect) {
    return `<section class="fet-feel-popup is-correct" role="status" aria-live="polite">
  <div class="fet-feel-popup__verdict">
    <span>✓ Correct — ${escapeHtml(target.label)} · ${escapeHtml(target.solfege)} (${escapeHtml(
      q.targetNoteName,
    )} in ${escapeHtml(keyTitle)})</span>
    <span class="fet-resolution-badge">${escapeHtml(target.resolutionLabel)}</span>
  </div>
  <div class="fet-feel-popup__verdict-sub">${escapeHtml(target.feelTitle)}</div>
</section>`;
  }

  const pickedSpec = state.lastChoiceId ? degreeMap.get(state.lastChoiceId) : undefined;
  const pickedText = pickedSpec
    ? `${pickedSpec.label} (${pickedSpec.solfege})`
    : state.lastChoiceId ?? "—";
  const verdictLine = `You picked ${pickedText} — that was ${target.label} (${q.targetNoteName} in ${keyTitle})`;
  const cardHeading = `How This Note Feels in Key · ${target.label} in ${modeLabel}`;

  return `<section class="fet-feel-popup is-wrong" role="status" aria-live="polite">
  <div class="fet-feel-popup__verdict">
    <span>${escapeHtml(verdictLine)}</span>
  </div>

  <article class="fet-feel-card">
    <div class="fet-feel-card__header">
      <div>
        <div class="fet-feel-card__kicker">${escapeHtml(cardHeading)}</div>
        <h4 class="fet-feel-card__title">${escapeHtml(target.feelTitle)}</h4>
      </div>
      <span class="fet-resolution-badge" title="Natural melodic resolution">${escapeHtml(
        target.resolutionLabel,
      )}</span>
    </div>

    ${(() => {
      const coaching = buildWrongAnswerCoaching(q, state.lastChoiceId ?? "");
      const deg4Demo = coaching.showDegree4Compare
        ? renderDegree4Comparison(q.mode)
        : "";
      return `<p class="fet-feel-card__body">${escapeHtml(coaching.actualTendency)}</p>
    <p class="fet-feel-card__context"><strong>What you picked:</strong> ${escapeHtml(coaching.chosenFeel)}</p>
    <p class="fet-feel-card__context"><strong>How the chord shapes it:</strong> ${escapeHtml(coaching.chordContext)}</p>
    <p class="fet-feel-card__tip"><strong>Singable path home:</strong> ${escapeHtml(coaching.singablePath)}</p>
    ${deg4Demo}
    <div class="fet-feel-card__actions">
      <button type="button" class="fet-btn fet-btn--resolve" data-act="fet-play-resolution">▶ Hear It Resolve Home</button>
      <button type="button" class="fet-btn" data-act="fet-play-mistake">♪ Hear Your Pick in Context</button>
      <button type="button" class="fet-btn" data-act="fet-play-correct">♪ Hear Actual in Context</button>
    </div>`;
    })()}
  </article>
</section>`;
}

function renderActiveSession(
  state: FetState,
  diatonic: FetDegreeSpec[],
  chromatic: FetDegreeSpec[],
  singBackActive = false,
  singBackStatus = "",
): string {
  const q = state.current;
  const stats = computeFetStats(state);
  const modeLabel = formatModeLabel(q.mode);
  const keyBadgeText = `Key of ${formatKeyDisplay(q.key)} ${modeLabel}`;
  const questionNum = Math.min(q.index + 1, q.total);
  const completedSteps = state.answered ? questionNum : q.index;
  const progressPct = Math.max(
    0,
    Math.min(100, Math.round((completedSteps / Math.max(1, q.total)) * 100)),
  );

  const activeDiatonicSet = new Set(state.config.activeDegrees);
  const activeChromaticSet = new Set(state.config.activeChromatics);
  const enabledDiatonic = diatonic.filter((d) => activeDiatonicSet.has(d.id));
  const enabledChromatic = chromatic.filter((d) => activeChromaticSet.has(d.id));

  const degreeMap = new Map<string, FetDegreeSpec>();
  for (const deg of [...diatonic, ...chromatic]) {
    degreeMap.set(deg.id, deg);
  }

  const diatonicPadHtml = enabledDiatonic
    .map((deg) => renderDegreeButton(deg, state, false))
    .join("");

  const chromaticPadHtml =
    enabledChromatic.length > 0
      ? `<div class="fet-pad__section-label">Chromatic Degrees</div>
      <div class="fet-pad__grid fet-pad__grid--chromatic">${enabledChromatic
        .map((deg) => renderDegreeButton(deg, state, true))
        .join("")}</div>`
      : "";

  const resolutionBtnHtml = state.answered && state.lastCorrect
    ? `<button type="button" class="fet-btn fet-btn--resolve" data-act="fet-play-resolution">↺ Hear Resolution Home</button>`
    : "";

  const nextBtnLabel =
    q.index + 1 >= q.total ? "See Results →" : "Next Question →";
  const nextRowHtml = state.answered
    ? `<div class="fet-next-row">
      <button type="button" class="fet-btn fet-btn--primary fet-btn--next" data-act="fet-next">${escapeHtml(
        nextBtnLabel,
      )}</button>
    </div>`
    : "";

  const accuracyText = stats.answered > 0 ? `${stats.accuracy}%` : "—";
  const phaseClass = !state.answered
    ? "is-awaiting"
    : state.lastCorrect
      ? "is-correct"
      : "is-wrong";
  const phaseLabel = !state.answered
    ? "Awaiting response"
    : state.lastCorrect
      ? "✓ Correct"
      : "✕ Review & Resolve";

  return `<section class="fet-progress" aria-label="Session progress">
  <div class="fet-progress__top">
    <div class="fet-progress__identity">
      <span class="fet-question-count">Question ${escapeHtml(questionNum)} / ${escapeHtml(
        q.total,
      )}</span>
      <span class="fet-key-badge">${escapeHtml(keyBadgeText)}</span>
      <span class="fet-cadence-pill">${escapeHtml(q.cadenceLabel)}</span>
      <span class="fet-phase-pill ${phaseClass}">${phaseLabel}</span>
    </div>
    <div class="fet-progress__stats">
      <div class="fet-stat-pill">
        <span class="fet-stat-pill__label">Accuracy</span>
        <span class="fet-stat-pill__value">${escapeHtml(accuracyText)}</span>
      </div>
      <div class="fet-stat-pill${state.streak >= 3 ? " is-hot" : ""}">
        <span class="fet-stat-pill__label">Streak</span>
        <span class="fet-stat-pill__value">${escapeHtml(state.streak)}</span>
      </div>
    </div>
  </div>
  <div class="fet-progress__track" role="progressbar" aria-label="Round progress" aria-valuenow="${escapeHtml(
    completedSteps,
  )}" aria-valuemin="0" aria-valuemax="${escapeHtml(q.total)}">
    <div class="fet-progress__fill" style="width:${progressPct}%"></div>
  </div>
</section>

<div class="fet-controls" role="group" aria-label="Audio playback controls">
  <button type="button" class="fet-btn fet-btn--primary" data-act="fet-play-full">▶ Play Cadence + Note</button>
  <button type="button" class="fet-btn" data-act="fet-play-context">↺ Replay Context Only</button>
  <button type="button" class="fet-btn" data-act="fet-play-note">♪ Replay Note Only</button>
  <button type="button" class="fet-btn" data-act="fet-sing-back" aria-pressed="${singBackActive ? "true" : "false"}">${singBackActive ? "■ Stop Sing-Back" : "🎙 Sing-Back (Optional)"}</button>
  ${resolutionBtnHtml}
</div>
${singBackStatus ? `<p class="fet-sing-status" role="status" aria-live="polite">${escapeHtml(singBackStatus)}</p>` : ""}
<div class="fet-kbd-hint" aria-label="Keyboard shortcuts">Shortcuts: 1–7 answer · R cadence+note · C context · T target note · Enter next · Target stays hidden until you guess.</div>

<section class="fet-pad" aria-label="Scale degree answer pad">
  <div class="fet-pad__grid">${diatonicPadHtml}</div>
  ${chromaticPadHtml}
</section>

${renderFeelCallout(state, degreeMap)}
${nextRowHtml}`;
}

function renderSummaryView(
  state: FetState,
  diatonic: FetDegreeSpec[],
  chromatic: FetDegreeSpec[],
): string {
  const stats = computeFetStats(state);
  const degreeMap = new Map<string, FetDegreeSpec>();
  for (const deg of [...diatonic, ...chromatic]) {
    degreeMap.set(deg.id, deg);
  }

  // Sort lowest-accuracy first so weak degrees jump out immediately.
  const sortedDegrees = [...stats.perDegree].sort((a, b) => {
    if (a.accuracy !== b.accuracy) return a.accuracy - b.accuracy;
    return b.total - a.total;
  });

  const barsHtml = sortedDegrees
    .map((entry) => {
      const spec = degreeMap.get(entry.id);
      const solfege = spec ? spec.solfege : "";
      const tierClass =
        entry.accuracy < 60 ? " is-weak" : entry.accuracy < 85 ? " is-mid" : "";
      const pct = Math.max(0, Math.min(100, entry.accuracy));
      return `<div class="fet-bar-row${tierClass}">
      <div class="fet-bar-row__label">
        <span>${escapeHtml(entry.label)}</span>
        ${solfege ? `<span class="fet-bar-row__solfege">${escapeHtml(solfege)}</span>` : ""}
      </div>
      <div class="fet-bar-row__track" aria-hidden="true">
        <div class="fet-bar-row__fill" style="width:${pct}%"></div>
      </div>
      <div class="fet-bar-row__pct">${escapeHtml(entry.correct)}/${escapeHtml(
        entry.total,
      )} · ${escapeHtml(pct)}%</div>
    </div>`;
    })
    .join("");

  const retryMissedBtn =
    stats.missedIds.length > 0
      ? `<button type="button" class="fet-btn fet-btn--resolve" data-act="fet-retry-missed">Practice Missed Degrees (${escapeHtml(
          stats.missedIds.length,
        )})</button>`
      : "";

  const totalCount = stats.answered || state.config.sessionLength;

  return `<section class="fet-summary" aria-label="Session summary">
  <div class="fet-summary__hero">
    <div>
      <div class="fet-summary__kicker">Session Complete · ${escapeHtml(
        formatModeLabel(state.config.mode),
      )} Key</div>
      <h3 class="fet-summary__score">${escapeHtml(stats.correct)} / ${escapeHtml(
        totalCount,
      )} · ${escapeHtml(stats.accuracy)}%</h3>
    </div>
    <div class="fet-summary__meta">
      <div class="fet-summary__stat">
        <span class="fet-summary__stat-label">Best Streak</span>
        <span class="fet-summary__stat-val">${escapeHtml(state.bestStreak)}</span>
      </div>
      <div class="fet-summary__stat">
        <span class="fet-summary__stat-label">Missed Degrees</span>
        <span class="fet-summary__stat-val">${escapeHtml(stats.missedIds.length)}</span>
      </div>
    </div>
  </div>

  <div>
    <h4 class="fet-summary__section-title">Per-Degree Accuracy (Weakest First)</h4>
    <div class="fet-bars">${barsHtml}</div>
  </div>

  <div class="fet-summary__actions">
    ${retryMissedBtn}
    <button type="button" class="fet-btn fet-btn--primary" data-act="fet-restart">Start New ${state.config.sessionLength}-Question Set</button>
  </div>
</section>`;
}

function renderDegree4Comparison(mode: FetMode): string {
  const minor = mode === "minor";
  return `<div class="fet-deg4-compare">
    <button type="button" class="fet-btn fet-btn--small" data-act="fet-play-deg4-i">▶ Hear 4 over ${minor ? "i (pulls to ♭3)" : "I (pulls to 3)"}</button>
    <button type="button" class="fet-btn fet-btn--small" data-act="fet-play-deg4-iv">▶ Hear 4 over ${minor ? "iv" : "IV"} (stable root)</button>
  </div>`;
}

function renderLocalHistoryPanel(
  state: FetState,
  history?: FetLocalHistory,
): string {
  if (!history) return "";
  const firstAcc =
    history.firstTryTotal > 0
      ? Math.round((history.firstTryCorrect / history.firstTryTotal) * 100)
      : 0;
  const plan = buildTargetedReviewPlan(history, state.config.mode);
  const topConfusions: string[] = [];
  for (const [targetId, map] of Object.entries(history.confusions)) {
    for (const [chosenId, count] of Object.entries(map)) {
      topConfusions.push(`${targetId} heard as ${chosenId} (${count}×)`);
    }
  }
  topConfusions.sort((a, b) => {
    const ca = Number(a.match(/\((\d+)×\)/)?.[1] ?? 0);
    const cb = Number(b.match(/\((\d+)×\)/)?.[1] ?? 0);
    return cb - ca;
  });

  return `<section class="fet-history-card" aria-label="Local ear practice history">
    <div class="fet-history-card__head">
      <div>
        <span class="fet-setup__label">Local Browser-Only Practice History</span>
        <p class="fet-history-card__sub">${escapeHtml(plan.reason)}</p>
      </div>
      <div class="fet-history-card__actions">
        <button type="button" class="fet-btn fet-btn--resolve" data-act="fet-targeted-review">Start 6-Question Targeted Review</button>
        <button type="button" class="fet-btn" data-act="fet-reset-history">Reset Local History</button>
      </div>
    </div>
    <div class="fet-history-stats">
      <span>Attempts: <strong>${history.attempts}</strong></span>
      <span>First-try accuracy: <strong>${history.firstTryTotal > 0 ? firstAcc + "%" : "—"}</strong></span>
      <span>Repetitions: <strong>${history.repetitions}</strong></span>
      <span>Top confusions: <strong>${escapeHtml(topConfusions.slice(0, 3).join(", ") || "None yet")}</strong></span>
    </div>
    <details class="fet-deg4-lab">
      <summary>Hear how the chord changes the feel of scale degree 4</summary>
      <p>${escapeHtml(degree4Context(state.config.mode))}</p>
      ${renderDegree4Comparison(state.config.mode)}
    </details>
  </section>`;
}

export function renderFunctionalEarPanel(
  state: FetState,
  opts?: {
    history?: FetLocalHistory;
    singBackActive?: boolean;
    singBackStatus?: string;
  },
): string {
  const { diatonic, chromatic } = getFetDegreesForMode(state.config.mode);
  const cadences = getFetCadencesForMode(state.config.mode);

  const setupHtml = renderSetupBar(state, diatonic, chromatic, cadences);
  const bodyHtml = state.completed
    ? renderSummaryView(state, diatonic, chromatic)
    : renderActiveSession(
        state,
        diatonic,
        chromatic,
        Boolean(opts?.singBackActive),
        opts?.singBackStatus ?? "",
      );
  const historyHtml = renderLocalHistoryPanel(state, opts?.history);

  return `<div class="fet-panel" data-fet-mode="${escapeHtml(state.config.mode)}">
${setupHtml}
${bodyHtml}
${historyHtml}
</div>`;
}
