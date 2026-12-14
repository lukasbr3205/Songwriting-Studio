// Optional network check, run with node --experimental-strip-types scripts/verify-lessons.mjs
// No keys, cookies or external runtime services needed by the studio.
import assert from "node:assert/strict";
import { lessons } from "../app/src/studio/lessons.ts";

const videos = Map.groupBy(lessons.map(l => l.video), v => v.url);
const stamp = s => s.split(":").reduce((total, n) => total * 60 + Number(n), 0);
async function get(url) {
  const attempt = () => fetch(url, {signal: AbortSignal.timeout(20000)});
  const res = await attempt().catch(attempt);
  assert.ok(res.ok, "YouTube HTTP " + res.status);
  return res;
}
let checked = 0;
for (const [url, uses] of videos) {
  try {
    const meta = await (await get("https://www.youtube.com/oembed?url=" + url + "&format=json")).json();
    const page = await (await get(url)).text();
    const desc = page.match(/"shortDescription":("(?:[^"\\]|\\.)*")/);
    const length = Number(page.match(/"lengthSeconds":"(\d+)"/)?.[1]);
    assert.ok(desc && length, "Watch page did not expose video details");
    const chapters = new Set([...JSON.parse(desc[1]).matchAll(/^\s*(\d{1,2}:\d{2})\b/gm)].map(m => stamp(m[1])));
    for (const {title, teacher, start} of uses) {
      assert.equal(meta.title, title);
      assert.equal(meta.author_name, teacher);
      if (start) assert.ok(start < length && chapters.has(start), "Check chapter at " + start + " seconds");
    }
    checked++;
  } catch (err) {
    console.error(url, err.message);
    process.exitCode = 1;
  }
}
console.log("Verified %d/%d YouTube sources across %d lessons", checked, videos.size, lessons.length);
