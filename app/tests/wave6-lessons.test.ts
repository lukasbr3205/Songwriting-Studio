import test from "node:test";
import assert from "node:assert/strict";
import { lessons } from "../src/studio/lessons.ts";
import {
  lessonEnrichments,
  getLessonEnrichment,
} from "../src/studio/curriculum/enrich/index.ts";
import {
  renderSongwriterQuote,
  renderLessonCraftInsights,
  renderVideoLibrary,
  renderRecommendedArticles,
} from "../src/studio/lessonEnrichUi.ts";

const VALID_ROLES = new Set([
  "Deep dive",
  "Song breakdown",
  "Alternate angle",
  "Practice drill",
  "Masterclass",
]);

test("all 60 lessons have complete Wave 6 enrichments with zero missing or orphan IDs", () => {
  const lessonIds = new Set(lessons.map((l) => l.id));
  const enrichIds = new Set(Object.keys(lessonEnrichments));

  for (const id of lessonIds) {
    assert.ok(enrichIds.has(id), `Missing enrichment for lesson: ${id}`);
  }
  for (const id of enrichIds) {
    assert.ok(lessonIds.has(id), `Orphan enrichment ID not in lessons: ${id}`);
  }
  assert.equal(enrichIds.size, lessons.length);
  assert.equal(getLessonEnrichment("nonexistent"), undefined);
});

test("every lesson has deep craft notes, famous songwriter quote, 2+ extra YouTube videos, and 2+ verified articles", () => {
  for (const l of lessons) {
    const e = getLessonEnrichment(l.id);
    assert.ok(e, `Expected enrichment for ${l.id}`);

    assert.ok(e.deepDive.trim().length >= 40, `${l.id}: deepDive too short`);
    assert.ok(e.studioTip.trim().length >= 30, `${l.id}: studioTip too short`);
    assert.ok(e.commonPitfall.trim().length >= 30, `${l.id}: commonPitfall too short`);
    assert.ok(e.quote.text.trim().length >= 10, `${l.id}: quote.text too short`);
    assert.ok(e.quote.author.trim().length >= 2, `${l.id}: quote.author missing`);

    assert.ok(
      e.extraVideos.length >= 2,
      `${l.id}: expected at least 2 extraVideos, got ${e.extraVideos.length}`,
    );
    const seenVidUrls = new Set<string>([l.video.url]);
    for (const v of e.extraVideos) {
      assert.match(
        v.url,
        /^https:\/\/www\.youtube\.com\/watch\?v=[A-Za-z0-9_-]{6,}/,
        `${l.id}: invalid YouTube URL ${v.url}`,
      );
      assert.ok(
        !seenVidUrls.has(v.url),
        `${l.id}: duplicate video URL ${v.url}`,
      );
      seenVidUrls.add(v.url);
      assert.ok(v.title.trim().length > 0, `${l.id}: empty extra video title`);
      assert.ok(v.teacher.trim().length > 0, `${l.id}: empty extra video teacher`);
      assert.ok(v.watch.trim().length > 0, `${l.id}: empty extra video watch prompt`);
      assert.ok(VALID_ROLES.has(v.role), `${l.id}: invalid extra video role ${v.role}`);
    }

    assert.ok(
      e.articles.length >= 2,
      `${l.id}: expected at least 2 articles, got ${e.articles.length}`,
    );
    const seenArtUrls = new Set<string>();
    for (const a of e.articles) {
      assert.match(a.url, /^https:\/\//, `${l.id}: invalid article URL ${a.url}`);
      assert.ok(
        !seenArtUrls.has(a.url),
        `${l.id}: duplicate article URL ${a.url}`,
      );
      seenArtUrls.add(a.url);
      assert.ok(a.title.trim().length > 0, `${l.id}: empty article title`);
      assert.ok(a.source.trim().length > 0, `${l.id}: empty article source`);
      assert.ok(a.takeaway.trim().length > 0, `${l.id}: empty article takeaway`);
    }
  }
});

test("lessonEnrichUi escapes hostile markup and rejects non-https URLs", () => {
  const hostile = {
    deepDive: '<script>alert("deep")</script>Why it works',
    studioTip: '<img src=x onerror=alert(1)>Try Arp',
    commonPitfall: '<b>Pitfall</b>',
    quote: {
      text: '"<svg onload=alert(1)>Sing it"',
      author: '<em>Hostile</em>',
      context: '<script>x</script>',
    },
    extraVideos: [
      {
        url: "javascript:alert(1)",
        title: "<script>bad</script>",
        teacher: "Evil",
        watch: "Watch",
        role: "Deep dive" as const,
      },
      {
        url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        title: "Safe & Sound",
        teacher: "Teacher",
        watch: "Listen closely",
        role: "Song breakdown" as const,
      },
    ],
    articles: [
      {
        title: "<script>xss</script>",
        source: "BadSource",
        url: "javascript:alert(2)",
        takeaway: "Bad link",
      },
      {
        title: "Good Article",
        source: "Berklee Online",
        url: "https://online.berklee.edu/takenote/",
        takeaway: "Great takeaway",
      },
    ],
  };

  const qHtml = renderSongwriterQuote(hostile);
  assert.ok(!qHtml.includes("<svg"));
  assert.ok(!qHtml.includes("<script"));
  assert.ok(qHtml.includes("&lt;svg"));

  const cHtml = renderLessonCraftInsights(hostile);
  assert.ok(!cHtml.includes("<script"));
  assert.ok(!cHtml.includes("<img"));
  assert.ok(cHtml.includes("Try Arp"));

  const vHtml = renderVideoLibrary(
    {
      url: "https://www.youtube.com/watch?v=z3Dy6Mnp5Og",
      title: "Primary",
      teacher: "Signals",
      watch: "Hum",
    },
    hostile.extraVideos,
  );
  assert.ok(!vHtml.includes("javascript:"));
  assert.ok(vHtml.includes("https://www.youtube.com/watch?v=dQw4w9WgXcQ"));

  const aHtml = renderRecommendedArticles(hostile.articles);
  assert.ok(!aHtml.includes("javascript:"));
  assert.ok(!aHtml.includes("<script"));
  assert.ok(aHtml.includes("https://online.berklee.edu/takenote/"));
});
