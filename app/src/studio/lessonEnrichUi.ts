import { FAMOUS_SONGWRITER_QUOTES } from "./curriculum/songcraftLibrary.ts";
import type {
  ExtraVideo,
  LessonEnrichment,
  RecommendedArticle,
} from "./curriculum/enrich/types.ts";

export type PrimaryVideo = {
  url: string;
  title: string;
  teacher: string;
  watch: string;
  start?: number;
};

type CraftCard = {
  key: "why" | "studio" | "pitfall";
  kicker: string;
  title: string;
  body: string;
};

const HTML_ESCAPE_MAP: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

function escapeHtml(value: string): string {
  return String(value).replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch] ?? ch);
}

function safeHttpsUrl(rawUrl: string, startSeconds?: number): string | null {
  const trimmed = String(rawUrl ?? "").trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return null;
    if (
      typeof startSeconds === "number" &&
      Number.isFinite(startSeconds) &&
      startSeconds > 0
    ) {
      parsed.searchParams.set("t", `${Math.floor(startSeconds)}s`);
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function roleSlug(role: string): string {
  return role
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function renderExternalLink(
  rawUrl: string,
  label: string,
  className: string,
  startSeconds?: number,
): string {
  const href = safeHttpsUrl(rawUrl, startSeconds);
  const safeLabel = escapeHtml(label);
  if (!href) {
    return `<span class="${escapeHtml(className)} is-disabled" aria-disabled="true">${safeLabel}</span>`;
  }
  return (
    `<a class="${escapeHtml(className)}" href="${escapeHtml(href)}" ` +
    `target="_blank" rel="noopener noreferrer">${safeLabel}` +
    `<span class="lesson-ext-arrow" aria-hidden="true"> ↗</span></a>`
  );
}

// Only the curated library has citations. Never publish a legacy attribution
// as a sourced quote when a new lesson is still awaiting a source.
export function quoteForLesson(id: string) {
  return FAMOUS_SONGWRITER_QUOTES.find(entry => entry.lessons.includes(id));
}
export function renderSongwriterQuote(enrichment: LessonEnrichment, id?: string): string {
  if (id) {
    const quote = quoteForLesson(id);
    if (!quote) return "";
    return (
      `<figure class="panel lesson-quote" aria-label="Songwriter quote">` +
      `<blockquote class="lesson-quote__text"><p>${escapeHtml(quote.text)}</p></blockquote>` +
      `<figcaption class="lesson-quote__meta"><cite class="lesson-quote__author">${escapeHtml(quote.author)}</cite>` +
      renderExternalLink(quote.source, quote.publication, "quote-source") +
      `<span class="lesson-quote__context">${escapeHtml(quote.context)}</span></figcaption></figure>`
    );
  }
  const text = enrichment.quote?.text?.trim();
  const author = enrichment.quote?.author?.trim();
  const context = enrichment.quote?.context?.trim();
  if (!text) return "";

  const metaParts: string[] = [];
  if (author) {
    metaParts.push(
      `<cite class="lesson-quote__author">Attributed to ${escapeHtml(author)} · Source unverified</cite>`,
    );
  }
  if (context) {
    metaParts.push(
      `<span class="lesson-quote__context">${escapeHtml(context)}</span>`,
    );
  }

  return (
    `<figure class="panel lesson-quote" aria-label="Songwriter quote">` +
    `<blockquote class="lesson-quote__text"><p>${escapeHtml(text)}</p></blockquote>` +
    (metaParts.length > 0
      ? `<figcaption class="lesson-quote__meta">${metaParts.join("")}</figcaption>`
      : "") +
    `</figure>`
  );
}

export function renderLessonCraftInsights(enrichment: LessonEnrichment): string {
  const allCards: CraftCard[] = [
    {
      key: "why",
      kicker: "Craft lens",
      title: "Why It Works",
      body: enrichment.deepDive?.trim() ?? "",
    },
    {
      key: "studio",
      kicker: "Hands-on move",
      title: "Try It in the Studio",
      body: enrichment.studioTip?.trim() ?? "",
    },
    {
      key: "pitfall",
      kicker: "Common trap",
      title: "Watch Out For",
      body: enrichment.commonPitfall?.trim() ?? "",
    },
  ];
  const cards = allCards.filter((card) => card.body.length > 0);

  if (cards.length === 0) return "";

  const itemsHtml = cards
    .map(
      (card) =>
        `<article class="lesson-craft__card is-${card.key}">` +
        `<span class="lesson-craft__kicker">${escapeHtml(card.kicker)}</span>` +
        `<h3 class="lesson-craft__title">${escapeHtml(card.title)}</h3>` +
        `<p class="lesson-craft__body">${escapeHtml(card.body)}</p>` +
        `</article>`,
    )
    .join("");

  return (
    `<section class="panel lesson-craft" aria-label="Lesson craft insights">` +
    `<div class="heading lesson-enrich-head">` +
    `<h2>Craft Insights</h2>` +
    `<span class="tag">Theory · Practice · Pitfalls</span>` +
    `</div>` +
    `<div class="lesson-craft__grid">${itemsHtml}</div>` +
    `</section>`
  );
}

export function renderVideoLibrary(
  primary: PrimaryVideo,
  extras: ExtraVideo[],
): string {
  const validExtras = Array.isArray(extras) ? extras : [];
  const totalCount = 1 + validExtras.length;
  const countLabel = `${totalCount} ${totalCount === 1 ? "video" : "videos"}`;

  const primaryHtml =
    `<article class="lesson-video-card is-primary">` +
    `<div class="lesson-video-card__top">` +
    `<span class="lesson-badge is-primary">Primary</span>` +
    `<span class="lesson-video-card__teacher">${escapeHtml(primary.teacher)}</span>` +
    `</div>` +
    `<h3 class="lesson-video-card__title">${escapeHtml(primary.title)}</h3>` +
    `<p class="lesson-video-card__watch">${escapeHtml(primary.watch)}</p>` +
    `<div class="lesson-video-card__foot">` +
    renderExternalLink(
      primary.url,
      "Watch on YouTube",
      "lesson-video-card__link",
      primary.start,
    ) +
    `</div>` +
    `</article>`;

  const extrasHtml = validExtras
    .map((video) => {
      const slug = roleSlug(video.role);
      return (
        `<article class="lesson-video-card">` +
        `<div class="lesson-video-card__top">` +
        `<span class="lesson-badge" data-role="${escapeHtml(slug)}">${escapeHtml(video.role)}</span>` +
        `<span class="lesson-video-card__teacher">${escapeHtml(video.teacher)}</span>` +
        `</div>` +
        `<h3 class="lesson-video-card__title">${escapeHtml(video.title)}</h3>` +
        `<p class="lesson-video-card__watch">${escapeHtml(video.watch)}</p>` +
        `<div class="lesson-video-card__foot">` +
        renderExternalLink(
          video.url,
          "Watch on YouTube",
          "lesson-video-card__link",
        ) +
        `</div>` +
        `</article>`
      );
    })
    .join("");

  return (
    `<section class="panel lesson-videos" aria-label="Video companions">` +
    `<div class="heading lesson-enrich-head">` +
    `<h2>Video Companions</h2>` +
    `<span class="tag">${escapeHtml(countLabel)}</span>` +
    `</div>` +
    `<div class="lesson-video-list">${primaryHtml}${extrasHtml}</div>` +
    `<p class="meter-note">Optional listening outside your 25 minutes of practice.</p>` +
    `</section>`
  );
}

export function renderRecommendedArticles(
  articles: RecommendedArticle[],
): string {
  if (!Array.isArray(articles) || articles.length === 0) return "";
  const countLabel = `${articles.length} ${articles.length === 1 ? "article" : "articles"}`;

  const itemsHtml = articles
    .map((article) => {
      const linkHtml = renderExternalLink(
        article.url,
        article.title,
        "lesson-article-card__title",
      );
      return (
        `<article class="lesson-article-card">` +
        `<div class="lesson-article-card__head">` +
        `<span class="lesson-source-badge">${escapeHtml(article.source)}</span>` +
        `</div>` +
        `<h3 class="lesson-article-card__heading">${linkHtml}</h3>` +
        `<p class="lesson-article-card__takeaway">${escapeHtml(article.takeaway)}</p>` +
        `</article>`
      );
    })
    .join("");

  return (
    `<section class="panel lesson-reading" aria-label="Recommended reading">` +
    `<div class="heading lesson-enrich-head">` +
    `<h2>Recommended Reading</h2>` +
    `<span class="tag">${escapeHtml(countLabel)}</span>` +
    `</div>` +
    `<div class="lesson-article-list">${itemsHtml}</div>` +
    `</section>`
  );
}

function createEl<K extends keyof HTMLElementTagNameMap>(
  parent: HTMLElement,
  tag: K,
  text?: string,
  className?: string,
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  parent.append(el);
  return el;
}

function appendSafeLink(
  parent: HTMLElement,
  rawUrl: string,
  label: string,
  className?: string,
): HTMLElement {
  const href = safeHttpsUrl(rawUrl);
  if (!href) {
    return createEl(parent, "span", label, className);
  }
  const link = createEl(parent, "a", label, className);
  link.href = href;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  return link;
}

export function appendReaderEnrichment(
  bookEl: HTMLElement,
  enrichment: LessonEnrichment,
  lessonId: string,
): void {
  const sheet = createEl(bookEl, "article", undefined, "enrichment-sheet");

  const running = createEl(sheet, "div", undefined, "running");
  createEl(running, "span", "Craft Companion   /   Further Study");
  createEl(running, "span", "Companion Sheet");

  createEl(sheet, "h2", "Craft Deep Dive & Further Study");

  const quote = quoteForLesson(lessonId);
  if (quote) {
    const quoteBox = createEl(sheet, "figure", undefined, "reader-quote");
    createEl(createEl(quoteBox, "blockquote"), "p", quote.text);
    const caption = createEl(quoteBox, "figcaption");
    createEl(caption, "cite", quote.author);
    appendSafeLink(caption, quote.source, quote.publication);
    createEl(caption, "span", quote.context, "reader-quote__context");
  }

  const craftSections: Array<{ label: string; text: string; key: string }> = [
    { label: "Why It Works", text: enrichment.deepDive?.trim() ?? "", key: "why" },
    {
      label: "Try It in the Studio",
      text: enrichment.studioTip?.trim() ?? "",
      key: "studio",
    },
    {
      label: "Watch Out For",
      text: enrichment.commonPitfall?.trim() ?? "",
      key: "pitfall",
    },
  ].filter((item) => item.text.length > 0);

  if (craftSections.length > 0) {
    const craftWrap = createEl(sheet, "div", undefined, "reader-craft");
    for (const item of craftSections) {
      const block = createEl(
        craftWrap,
        "section",
        undefined,
        `reader-craft__item is-${item.key}`,
      );
      createEl(block, "h3", item.label);
      createEl(block, "p", item.text);
    }
  }

  if (Array.isArray(enrichment.extraVideos) && enrichment.extraVideos.length > 0) {
    createEl(sheet, "h3", "Further Watching");
    const list = createEl(sheet, "ul", undefined, "reader-resource-list");
    for (const video of enrichment.extraVideos) {
      const li = createEl(list, "li", undefined, "reader-resource-item");
      const meta = createEl(li, "div", undefined, "reader-resource-item__head");
      createEl(meta, "span", video.role, "reader-badge");
      createEl(meta, "span", video.teacher, "reader-resource-item__sub");
      const titleWrap = createEl(
        li,
        "div",
        undefined,
        "reader-resource-item__title",
      );
      appendSafeLink(titleWrap, video.url, video.title);
      createEl(li, "p", video.watch, "reader-resource-item__desc");
    }
  }

  if (Array.isArray(enrichment.articles) && enrichment.articles.length > 0) {
    createEl(sheet, "h3", "Further Reading");
    const list = createEl(sheet, "ul", undefined, "reader-resource-list");
    for (const article of enrichment.articles) {
      const li = createEl(list, "li", undefined, "reader-resource-item");
      const meta = createEl(li, "div", undefined, "reader-resource-item__head");
      createEl(meta, "span", article.source, "reader-badge is-source");
      const titleWrap = createEl(
        li,
        "div",
        undefined,
        "reader-resource-item__title",
      );
      appendSafeLink(titleWrap, article.url, article.title);
      createEl(li, "p", article.takeaway, "reader-resource-item__desc");
    }
  }

  createEl(sheet, "small", "Pocket Rehearsal    /    Companion Sheet");
}
