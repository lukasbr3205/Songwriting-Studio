import test from "node:test";
import assert from "node:assert/strict";
import { lessons } from "../src/studio/lessons.ts";
import { workbook } from "../src/studio/curriculum/workbook.ts";
test("each lesson has ten distinct teaching pages with its own checks and video cue", () => {
  const all = new Set<string>();
  for (const l of lessons) {
    const pages = workbook(l);
    assert.equal(pages.length, 10);
    for (const p of pages) {
      assert.ok(
        p.extra?.trim() && p.prompt && p.prose.split(/\s+/).length >= 30,
        l.id + " " + p.title,
      );
      assert.ok(!all.has(p.prose), l.id);
      all.add(p.prose);
      assert.ok(p.rows.every((r) => r.length === p.rows[0].length));
    }
    const url = new URL(pages[2].url!);
    assert.equal(
      url.searchParams.get("v"),
      new URL(l.video.url).searchParams.get("v"),
    );
    assert.equal(
      url.searchParams.get("t"),
      l.video.start ? l.video.start + "s" : null,
    );
  }
});
