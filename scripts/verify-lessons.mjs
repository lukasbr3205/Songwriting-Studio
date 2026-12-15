// Optional network check, run with node --experimental-strip-types scripts/verify-lessons.mjs
// No keys, cookies or external runtime services needed by the studio.
import assert from "node:assert/strict";
import { lessons } from "../app/src/studio/lessons.ts";
import { getLessonEnrichment } from "../app/src/studio/curriculum/enrich/index.ts";

import { sessions } from "../app/src/studio/curriculum/sessions.ts";

const primary = lessons.map(l => l.video);
const primaryUrls = new Set(primary.map(v => v.url));
const extras = lessons.flatMap(l => getLessonEnrichment(l.id)?.extraVideos ?? []);
const videos = Map.groupBy([...primary, ...extras, ...sessions], v => v.url);
const stamp = s => s.split(":").reduce((total, n) => total * 60 + Number(n), 0);
async function get(url) {
  const attempt = () => fetch(url, {signal: AbortSignal.timeout(20000)});
  const res = await attempt().catch(attempt);
  assert.ok(res.ok, "YouTube HTTP " + res.status);
  return res;
}
async function verify(url, uses) {
  assert.match(url, /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/);
  const meta = await (await get("https://www.youtube.com/oembed?url=" + url + "&format=json")).json();
  for (const {title, teacher} of uses) {
    assert.equal(meta.title, title);
    assert.equal(meta.author_name, teacher);
  }
  if (!primaryUrls.has(url) && !uses.some(v => v.start || v.seconds)) return;
  const page = await (await get(url)).text();
  const desc = page.match(/"shortDescription":("(?:[^"\\]|\\.)*")/);
  const length = Number(page.match(/"lengthSeconds":"(\d+)"/)?.[1]);
  assert.ok(desc && length, "Watch page did not expose video details");
  const chapters = new Set([...JSON.parse(desc[1]).matchAll(/^\s*(\d{1,2}:\d{2})\b/gm)].map(m => stamp(m[1])));
  for (const {start, seconds} of uses) {
    if (seconds) assert.equal(length, seconds, "Session duration changed");
    if (start) assert.ok(start < length && chapters.has(start), "Check chapter at " + start + " seconds");
  }
}

// Workers share an iterator so each URL is requested once, even across learning paths.
const pending = videos.entries();
let checked = 0;
async function worker() {
  for (const [url, uses] of pending) {
    try {
      await verify(url, uses);
      checked++;
    } catch (err) {
      console.error(url, err.message);
      process.exitCode = 1;
    }
  }
}
await Promise.all(Array.from({length: 4}, worker));
console.log("Verified %d/%d YouTube sources across %d lessons and %d session videos", checked, videos.size, lessons.length, sessions.length);
