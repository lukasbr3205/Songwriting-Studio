import type {
  QuizProgressRecord,
  QuizQuestion,
  QuizSessionState,
  QuizSummary,
} from "./types.ts";

const CHOICE_LETTERS = ["A", "B", "C", "D"] as const;
const STORAGE_PREFIX = "songwriting_studio_quiz_progress_v1:";

const HTML_ESCAPE_MAP: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function escapeHtml(value: string): string {
  return String(value).replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch] ?? ch);
}

/* ==========================================================================
   Pure State Helpers
   ========================================================================== */

export function createQuizSession(
  lessonId: string,
  questions: readonly QuizQuestion[],
  onlyIds?: string[],
): QuizSessionState {
  const allIds = questions.map((q) => q.id);

  if (Array.isArray(onlyIds) && onlyIds.length > 0) {
    const allowed = new Set(onlyIds);
    const filtered = allIds.filter((id) => allowed.has(id));
    if (filtered.length > 0) {
      return {
        lessonId,
        questionIds: filtered,
        currentIndex: 0,
        answers: {},
        completed: false,
        reviewMode: "missed",
      };
    }
  }

  return {
    lessonId,
    questionIds: allIds,
    currentIndex: 0,
    answers: {},
    completed: false,
    reviewMode: "all",
  };
}

export function answerQuizQuestion(
  state: QuizSessionState,
  questionId: string,
  choiceIndex: number,
): QuizSessionState {
  if (!Number.isInteger(choiceIndex) || choiceIndex < 0 || choiceIndex > 3) {
    return state;
  }
  if (!state.questionIds.includes(questionId)) {
    return state;
  }
  if (Object.prototype.hasOwnProperty.call(state.answers, questionId)) {
    return state;
  }

  return {
    ...state,
    answers: {
      ...state.answers,
      [questionId]: choiceIndex,
    },
  };
}

export function nextQuizQuestion(state: QuizSessionState): QuizSessionState {
  if (state.questionIds.length === 0) {
    return state.completed ? state : { ...state, completed: true };
  }
  if (state.currentIndex >= state.questionIds.length - 1) {
    return state.completed ? state : { ...state, completed: true };
  }
  return {
    ...state,
    currentIndex: state.currentIndex + 1,
    completed: false,
  };
}

export function prevQuizQuestion(state: QuizSessionState): QuizSessionState {
  if (state.currentIndex <= 0) {
    return state.completed ? { ...state, completed: false } : state;
  }
  return {
    ...state,
    currentIndex: state.currentIndex - 1,
    completed: false,
  };
}

export function jumpToQuizQuestion(
  state: QuizSessionState,
  index: number,
): QuizSessionState {
  if (
    !Number.isInteger(index) ||
    index < 0 ||
    index >= state.questionIds.length
  ) {
    return state;
  }
  if (index === state.currentIndex && !state.completed) {
    return state;
  }
  return {
    ...state,
    currentIndex: index,
    completed: false,
  };
}

export function computeQuizSummary(
  state: QuizSessionState,
  questions: readonly QuizQuestion[],
): QuizSummary {
  const byId = new Map<string, QuizQuestion>();
  for (const q of questions) {
    byId.set(q.id, q);
  }

  let total = 0;
  let answered = 0;
  let correct = 0;
  const missedIds: string[] = [];

  for (const id of state.questionIds) {
    const q = byId.get(id);
    if (!q) continue;
    total += 1;
    if (Object.prototype.hasOwnProperty.call(state.answers, id)) {
      answered += 1;
      if (state.answers[id] === q.correctIndex) {
        correct += 1;
      } else {
        missedIds.push(id);
      }
    } else {
      missedIds.push(id);
    }
  }

  const percent = total > 0 ? Math.round((correct / total) * 100) : 0;

  return {
    total,
    answered,
    correct,
    missed: missedIds.length,
    percent,
    missedIds,
  };
}

export function retryMissedQuestions(
  state: QuizSessionState,
  questions: readonly QuizQuestion[],
): QuizSessionState {
  const summary = computeQuizSummary(state, questions);
  if (summary.missedIds.length > 0) {
    return createQuizSession(state.lessonId, questions, summary.missedIds);
  }
  return createQuizSession(state.lessonId, questions);
}

/* ==========================================================================
   LocalStorage Persistence (Safe in Node / Headless Environments)
   ========================================================================== */

function getSafeStorage(): Storage | null {
  try {
    if (typeof globalThis === "undefined" || !("localStorage" in globalThis)) {
      return null;
    }
    const storage = globalThis.localStorage;
    if (
      !storage ||
      typeof storage.getItem !== "function" ||
      typeof storage.setItem !== "function"
    ) {
      return null;
    }
    return storage;
  } catch {
    return null;
  }
}

function storageKey(lessonId: string): string {
  return `${STORAGE_PREFIX}${lessonId}`;
}

function isValidProgressRecord(value: unknown): value is QuizProgressRecord {
  if (!value || typeof value !== "object") return false;
  const rec = value as Record<string, unknown>;
  return (
    typeof rec.bestPercent === "number" &&
    Number.isFinite(rec.bestPercent) &&
    typeof rec.bestCorrect === "number" &&
    Number.isFinite(rec.bestCorrect) &&
    typeof rec.total === "number" &&
    Number.isFinite(rec.total) &&
    typeof rec.attempts === "number" &&
    Number.isFinite(rec.attempts) &&
    typeof rec.completedAt === "string"
  );
}

export function loadQuizProgress(lessonId: string): QuizProgressRecord | null {
  const storage = getSafeStorage();
  if (!storage || !lessonId) return null;
  try {
    const raw = storage.getItem(storageKey(lessonId));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isValidProgressRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveQuizProgress(
  lessonId: string,
  summary: QuizSummary,
): QuizProgressRecord {
  const existing = loadQuizProgress(lessonId);
  const record: QuizProgressRecord = {
    bestPercent: existing
      ? Math.max(existing.bestPercent, summary.percent)
      : summary.percent,
    bestCorrect: existing
      ? Math.max(existing.bestCorrect, summary.correct)
      : summary.correct,
    total: existing ? Math.max(existing.total, summary.total) : summary.total,
    attempts: (existing?.attempts ?? 0) + 1,
    completedAt: new Date().toISOString(),
  };

  const storage = getSafeStorage();
  if (storage && lessonId) {
    try {
      storage.setItem(storageKey(lessonId), JSON.stringify(record));
    } catch {
      // Ignore storage quota or private-mode write errors.
    }
  }

  return record;
}

/* ==========================================================================
   XSS-Safe HTML Renderer
   ========================================================================== */

function feedbackForScore(percent: number): string {
  if (percent === 100) {
    return "Flawless run! You have every craft concept from this lesson locked in.";
  }
  if (percent >= 85) {
    return "Strong command of the material — review the few missed details below to sharpen your instincts.";
  }
  if (percent >= 65) {
    return "Solid progress! Revisit the explanations below and retry the missed questions to cement these moves.";
  }
  return "Good warm-up! Read through the answer explanations below, then run a quick retry to lock in the core ideas.";
}

function renderQuizHeader(
  lessonTitle: string,
  state: QuizSessionState,
  summary: QuizSummary,
  saved?: QuizProgressRecord | null,
): string {
  const total = state.questionIds.length;
  const badgeText =
    state.reviewMode === "missed" ? "Missed Review" : "Lesson Quiz";
  const progressText = state.completed
    ? `Completed · ${summary.correct} of ${summary.total} correct`
    : `Question ${Math.min(state.currentIndex + 1, total)} of ${total}`;

  const progressPct = state.completed
    ? 100
    : total > 0
      ? Math.round((summary.answered / total) * 100)
      : 0;

  const bestPillHtml = saved
    ? `<span class="lq-best-pill" title="Best recorded score for this lesson">` +
      `Best: ${escapeHtml(String(saved.bestPercent))}% (${escapeHtml(String(saved.bestCorrect))}/${escapeHtml(String(saved.total))})` +
      `</span>`
    : "";

  return (
    `<header class="lq-header">` +
    `<div class="lq-header__top">` +
    `<div class="lq-header__titles">` +
    `<span class="lq-badge">${escapeHtml(badgeText)}</span>` +
    `<h2 class="lq-title">${escapeHtml(lessonTitle)}</h2>` +
    `</div>` +
    `<div class="lq-header__meta">` +
    `<span class="lq-progress-label">${escapeHtml(progressText)}</span>` +
    bestPillHtml +
    `</div>` +
    `</div>` +
    `<div class="lq-progress" role="progressbar" aria-label="Quiz progress" ` +
    `aria-valuenow="${escapeHtml(String(progressPct))}" aria-valuemin="0" aria-valuemax="100">` +
    `<div class="lq-progress__fill" style="width:${progressPct}%"></div>` +
    `</div>` +
    `</header>`
  );
}

function renderStepper(
  state: QuizSessionState,
  byId: Map<string, QuizQuestion>,
): string {
  const pills = state.questionIds
    .map((id, idx) => {
      const q = byId.get(id);
      const isCurrent = !state.completed && idx === state.currentIndex;
      const hasAnswered = Object.prototype.hasOwnProperty.call(
        state.answers,
        id,
      );
      const classes = ["lq-step"];
      if (isCurrent) classes.push("is-current");
      if (hasAnswered && q) {
        classes.push(
          state.answers[id] === q.correctIndex ? "is-correct" : "is-wrong",
        );
      }

      const ariaCurrent = isCurrent ? ` aria-current="step"` : "";
      return (
        `<button type="button" class="${classes.join(" ")}" ` +
        `data-act="quiz-jump" data-index="${idx}" ` +
        `aria-label="Question ${idx + 1}"${ariaCurrent}>` +
        `${idx + 1}` +
        `</button>`
      );
    })
    .join("");

  return `<nav class="lq-stepper" aria-label="Quiz questions">${pills}</nav>`;
}

function renderActiveQuestion(
  state: QuizSessionState,
  byId: Map<string, QuizQuestion>,
): string {
  const total = state.questionIds.length;
  const safeIndex = Math.max(0, Math.min(state.currentIndex, total - 1));
  const activeId = state.questionIds[safeIndex];
  const question = activeId ? byId.get(activeId) : undefined;

  if (!question) {
    return (
      `<div class="lq-card">` +
      `<p class="lq-empty">Question could not be loaded.</p>` +
      `</div>`
    );
  }

  const hasAnswered = Object.prototype.hasOwnProperty.call(
    state.answers,
    question.id,
  );
  const chosenIndex = hasAnswered ? state.answers[question.id] : -1;
  const isCorrect = hasAnswered && chosenIndex === question.correctIndex;

  const optionsHtml = question.options
    .map((optText, idx) => {
      const classes = ["lq-option"];
      let mark = "";
      if (hasAnswered) {
        if (idx === question.correctIndex) {
          classes.push("is-correct");
          mark = "✓";
        } else if (idx === chosenIndex) {
          classes.push("is-wrong");
          mark = "✕";
        } else {
          classes.push("is-dim");
        }
      }
      const disabledAttr = hasAnswered ? ` disabled aria-disabled="true"` : "";
      const markHtml = mark
        ? `<span class="lq-option__mark" aria-hidden="true">${mark}</span>`
        : "";

      return (
        `<button type="button" class="${classes.join(" ")}" ` +
        `data-act="quiz-answer" data-qid="${escapeHtml(question.id)}" ` +
        `data-choice="${idx}"${disabledAttr}>` +
        `<span class="lq-option__letter">${CHOICE_LETTERS[idx] ?? String(idx + 1)}</span>` +
        `<span class="lq-option__text">${escapeHtml(optText)}</span>` +
        markHtml +
        `</button>`
      );
    })
    .join("");

  const correctLetter =
    CHOICE_LETTERS[question.correctIndex] ?? String(question.correctIndex + 1);
  const explanationHtml = hasAnswered
    ? `<div class="lq-explanation ${isCorrect ? "is-correct" : "is-wrong"}" role="status">` +
      `<div class="lq-explanation__head">` +
      `<span class="lq-explanation__verdict">${
        isCorrect
          ? "Correct!"
          : `Not quite — Answer ${escapeHtml(correctLetter)}`
      }</span>` +
      `<span class="lq-explanation__label">Answer Explanation</span>` +
      `</div>` +
      `<p class="lq-explanation__body">${escapeHtml(question.explanation)}</p>` +
      `</div>`
    : "";

  const isFirst = safeIndex === 0;
  const isLast = safeIndex >= total - 1;
  const nextLabel = isLast ? "Finish Quiz" : "Next Question";
  const nextClass = isLast ? "lq-btn lq-btn--primary" : "lq-btn lq-btn--next";

  return (
    `<div class="lq-card">` +
    `<div class="lq-card__meta">` +
    `<span class="lq-page-badge">From Page ${escapeHtml(String(question.page))} of 10</span>` +
    `</div>` +
    `<h3 class="lq-question">${escapeHtml(question.question)}</h3>` +
    `<div class="lq-options" role="group" aria-label="Answer choices">${optionsHtml}</div>` +
    explanationHtml +
    `<div class="lq-nav">` +
    `<button type="button" class="lq-btn lq-btn--prev" data-act="quiz-prev"${
      isFirst ? " disabled" : ""
    }>Previous</button>` +
    `<button type="button" class="${nextClass}" data-act="quiz-next">${escapeHtml(nextLabel)}</button>` +
    `</div>` +
    renderStepper(state, byId) +
    `</div>`
  );
}

function renderCompletedSummary(
  state: QuizSessionState,
  summary: QuizSummary,
  byId: Map<string, QuizQuestion>,
): string {
  const feedback = feedbackForScore(summary.percent);
  const scoreHeadline = `${summary.correct} / ${summary.total} · ${summary.percent}%`;

  const missedItemsHtml = summary.missedIds
    .map((id) => {
      const q = byId.get(id);
      if (!q) return "";
      const hasAnswered = Object.prototype.hasOwnProperty.call(
        state.answers,
        id,
      );
      const chosenIdx = hasAnswered ? state.answers[id] : -1;
      const chosenText =
        hasAnswered && chosenIdx >= 0 && chosenIdx < q.options.length
          ? `${CHOICE_LETTERS[chosenIdx]}: ${q.options[chosenIdx]}`
          : "Skipped (no answer selected)";
      const correctText = `${CHOICE_LETTERS[q.correctIndex]}: ${q.options[q.correctIndex]}`;

      return (
        `<article class="lq-review-item">` +
        `<div class="lq-review-item__top">` +
        `<span class="lq-page-badge">From Page ${escapeHtml(String(q.page))} of 10</span>` +
        `</div>` +
        `<h4 class="lq-review-item__q">${escapeHtml(q.question)}</h4>` +
        `<div class="lq-review-item__answers">` +
        `<p class="lq-review-item__yours"><strong>Your choice:</strong> ${escapeHtml(chosenText)}</p>` +
        `<p class="lq-review-item__correct"><strong>Correct answer:</strong> ${escapeHtml(correctText)}</p>` +
        `</div>` +
        `<p class="lq-review-item__exp">${escapeHtml(q.explanation)}</p>` +
        `</article>`
      );
    })
    .filter(Boolean)
    .join("");

  const reviewSectionHtml =
    summary.missedIds.length > 0
      ? `<div class="lq-review">` +
        `<h3 class="lq-review__heading">Review Missed Answers (${escapeHtml(String(summary.missedIds.length))})</h3>` +
        `<div class="lq-review__list">${missedItemsHtml}</div>` +
        `</div>`
      : "";

  const retryMissedBtnHtml =
    summary.missedIds.length > 0
      ? `<button type="button" class="lq-btn lq-btn--primary" data-act="quiz-retry-missed">` +
        `Retry Missed Only (${escapeHtml(String(summary.missedIds.length))})` +
        `</button>`
      : "";

  return (
    `<div class="lq-summary">` +
    `<div class="lq-summary__hero">` +
    `<div class="lq-score-ring" style="--lq-pct:${summary.percent}%" aria-hidden="true">` +
    `<span class="lq-score-ring__value">${escapeHtml(String(summary.percent))}%</span>` +
    `</div>` +
    `<div class="lq-summary__copy">` +
    `<h3 class="lq-summary__headline">${escapeHtml(scoreHeadline)}</h3>` +
    `<p class="lq-summary__feedback">${escapeHtml(feedback)}</p>` +
    `</div>` +
    `</div>` +
    `<div class="lq-summary__actions">` +
    retryMissedBtnHtml +
    `<button type="button" class="lq-btn lq-btn--secondary" data-act="quiz-restart">Retake Full Quiz</button>` +
    `</div>` +
    reviewSectionHtml +
    `</div>`
  );
}

function renderLessonQuizInner(
  lessonTitle: string,
  questions: readonly QuizQuestion[],
  state: QuizSessionState,
  saved?: QuizProgressRecord | null,
): string {
  if (questions.length === 0 || state.questionIds.length === 0) {
    return (
      `<div class="lq-card">` +
      `<p class="lq-empty">No quiz questions are available for ${escapeHtml(lessonTitle)} yet.</p>` +
      `</div>`
    );
  }

  const byId = new Map<string, QuizQuestion>();
  for (const q of questions) {
    byId.set(q.id, q);
  }

  const summary = computeQuizSummary(state, questions);
  const headerHtml = renderQuizHeader(lessonTitle, state, summary, saved);
  const bodyHtml = state.completed
    ? renderCompletedSummary(state, summary, byId)
    : renderActiveQuestion(state, byId);

  return `${headerHtml}${bodyHtml}`;
}

export function renderLessonQuizPanel(
  lessonId: string,
  lessonTitle: string,
  questions: readonly QuizQuestion[],
  state: QuizSessionState,
  saved?: QuizProgressRecord | null,
): string {
  const inner = renderLessonQuizInner(lessonTitle, questions, state, saved);
  return (
    `<section class="lesson-quiz-wrap" data-lesson-id="${escapeHtml(lessonId)}" aria-label="Lesson Quiz">` +
    inner +
    `</section>`
  );
}

/* ==========================================================================
   Standalone Interactive DOM Mounter for notes.html (reader.ts)
   ========================================================================== */

export function appendReaderQuiz(
  container: HTMLElement,
  lessonId: string,
  lessonTitle: string,
  questions: readonly QuizQuestion[],
): void {
  if (!container || questions.length === 0) return;

  let state = createQuizSession(lessonId, questions);
  let saved = loadQuizProgress(lessonId);

  const section = document.createElement("section");
  section.className = "lesson-quiz-wrap is-reader";
  section.dataset.lessonId = lessonId;
  section.setAttribute("aria-label", `Lesson Quiz: ${lessonTitle}`);

  const render = (): void => {
    section.innerHTML = renderLessonQuizInner(
      lessonTitle,
      questions,
      state,
      saved,
    );
  };

  section.addEventListener("click", (event: Event) => {
    const target = event.target as HTMLElement | null;
    const actionEl = target?.closest<HTMLElement>("[data-act]");
    if (!actionEl || !section.contains(actionEl)) return;

    const act = actionEl.dataset.act;
    switch (act) {
      case "quiz-answer": {
        const qid = actionEl.dataset.qid ?? "";
        const choice = Number(actionEl.dataset.choice);
        const nextState = answerQuizQuestion(state, qid, choice);
        if (nextState !== state) {
          state = nextState;
          render();
        }
        break;
      }
      case "quiz-next": {
        const wasCompleted = state.completed;
        state = nextQuizQuestion(state);
        if (!wasCompleted && state.completed && state.reviewMode === "all") {
          saved = saveQuizProgress(
            lessonId,
            computeQuizSummary(state, questions),
          );
        }
        render();
        break;
      }
      case "quiz-prev": {
        const nextState = prevQuizQuestion(state);
        if (nextState !== state) {
          state = nextState;
          render();
        }
        break;
      }
      case "quiz-jump": {
        const idx = Number(actionEl.dataset.index);
        const nextState = jumpToQuizQuestion(state, idx);
        if (nextState !== state) {
          state = nextState;
          render();
        }
        break;
      }
      case "quiz-retry-missed": {
        state = retryMissedQuestions(state, questions);
        render();
        break;
      }
      case "quiz-restart": {
        state = createQuizSession(lessonId, questions);
        render();
        break;
      }
      default:
        break;
    }
  });

  render();
  container.append(section);
}
