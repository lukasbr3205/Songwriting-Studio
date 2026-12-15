import test from "node:test";
import assert from "node:assert/strict";
import { sessions } from "../src/studio/curriculum/sessions.ts";
import { lessons } from "../src/studio/lessons.ts";
import { matchingSessions, videoTime } from "../src/studio/sessionLibrary.ts";

test("each session has a unique YouTube link, exercise, lesson and valid cue", () => {
  assert.ok(sessions.length >= 14);
  assert.equal(new Set(sessions.map((v) => v.id)).size, sessions.length);
  for (const video of sessions) {
    assert.match(video.id, /^[A-Za-z0-9_-]{11}$/);
    assert.equal(video.url, "https://www.youtube.com/watch?v=" + video.id);
    assert.ok(video.teacher.trim() && video.title.trim());
    assert.ok(lessons.some((l) => l.id === video.lesson));
    assert.ok(video.listen.length > 40 && video.practice.length > 40);
    assert.ok(
      video.seconds > 0 && video.start >= 0 && video.start < video.seconds,
    );
  }
});

test("session search combines the category and words across topic, artist and prompt", () => {
  assert.equal(
    matchingSessions("Songwriting", "  MAYer  guitar  ")[0].id,
    "_eWrQzNJgC8",
  );
  assert.equal(matchingSessions("Studio recording", "mayer").length, 0);
  assert.equal(matchingSessions("All", "Beatles").length, 2);
  assert.equal(
    matchingSessions("Studio recording", "microphones kreLL")[0].start,
    332,
  );
  assert.deepEqual(matchingSessions("All", "  "), sessions);
});

test("video times show minute and hour boundaries and pad seconds", () => {
  assert.equal(videoTime(58), "0:58");
  assert.equal(videoTime(332), "5:32");
  assert.equal(videoTime(3600), "1:00:00");
  assert.equal(videoTime(5256), "1:27:36");
});
