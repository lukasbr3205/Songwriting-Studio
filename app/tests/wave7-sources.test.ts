import assert from "node:assert/strict";
import test from "node:test";
import { FAMOUS_SONGWRITER_QUOTES, SONG_STRUCTURE_BLUEPRINTS } from "../src/studio/curriculum/songcraftLibrary.ts";
import { lessons } from "../src/studio/lessons.ts";
import { getLessonEnrichment } from "../src/studio/curriculum/enrich/index.ts";
import { quoteForLesson, renderSongwriterQuote } from "../src/studio/lessonEnrichUi.ts";

test("each lesson has one short attributed excerpt, a source link and a separate practice prompt", () => {
  assert.deepEqual(FAMOUS_SONGWRITER_QUOTES.flatMap(q => q.lessons).sort(), lessons.map(l => l.id).sort());
  for (const lesson of lessons) {
    const quote = quoteForLesson(lesson.id)!;
    const html = renderSongwriterQuote(getLessonEnrichment(lesson.id)!, lesson.id);
    assert.equal(new URL(quote.source).protocol, "https:");
    assert.ok(html.includes(quote.source));
    assert.ok(html.includes(quote.author));
    assert.ok(!html.includes("Source unverified"));
    assert.ok(quote.context.length > 45);
    assert.ok(quote.text.split(/\s+/).length <= 25);
  }
  for (const blueprint of SONG_STRUCTURE_BLUEPRINTS)
    assert.equal(blueprint.totalBars, blueprint.sections.reduce((sum, part) => sum + part.bars, 0));
});
