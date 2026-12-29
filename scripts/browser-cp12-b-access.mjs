// Focused CP12-B Chrome verification:
// 1. Light File menu & Guide contrast (including #guide-search, active filter pill, badges, #backup-privacy)
// 2. Header File/Save visibility & zero overflow at 1152, 1200, 1280, and 1440
// 3. Stems dialog visible .stem-actions without scrolling at 1440x900, 1280x720, 390x844, 320x640 + Escape focus return (direct + File menu + mobile) + Light contrast
// 4. Primary touch controls at 320x640 and 390x844 (size, spacing, zero overlap, <=110px combined chrome)
// 5. Midnight dark theme preserved (contrast, <=96px chrome at 1440x900, zero console/page errors)
import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright-core");

// Optional URL arg, otherwise serve local dist/ on an ephemeral loopback port.
let server = null;
let baseUrl = process.argv[2] ?? "";
if (!baseUrl) {
  const dist = path.resolve("dist");
  const mime = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".woff2": "font/woff2",
    ".svg": "image/svg+xml",
    ".json": "application/json",
  };
  server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, "http://127.0.0.1").pathname);
    const file = path.join(dist, p === "/" ? "index.html" : p);
    if (!file.startsWith(dist + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { "Content-Type": mime[path.extname(file)] ?? "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  baseUrl = `http://127.0.0.1:${server.address().port}/`;
}
const base = new URL(baseUrl);
assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(base.hostname), "Use a local preview.");

const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" }),
  args: ["--disable-audio-output"],
});

const counts = { passed: 0, checks: [] };
function pass(name, detail) {
  counts.passed += 1;
  counts.checks.push({ name, detail });
  console.log(`PASS · ${name}${detail ? ` (${detail})` : ""}`);
}

const contrastEval = (rootSel) => {
  const parse = (s) => {
    if (!s || s === "transparent") return [0, 0, 0, 0];
    let m = s.match(/^color\(srgb\s+([\d.eE+-]+)\s+([\d.eE+-]+)\s+([\d.eE+-]+)(?:\s*\/\s*([\d.eE+-]+))?\)/);
    if (m) return [Number(m[1]) * 255, Number(m[2]) * 255, Number(m[3]) * 255, m[4] !== undefined ? Number(m[4]) : 1];
    m = s.match(/rgba?\(([^)]+)\)/);
    if (!m) return [0, 0, 0, 0];
    const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    return [p[0] || 0, p[1] || 0, p[2] || 0, p.length > 3 ? p[3] : 1];
  };
  const blend = (fg, bg) => {
    const a = fg[3];
    return [fg[0] * a + bg[0] * (1 - a), fg[1] * a + bg[1] * (1 - a), fg[2] * a + bg[2] * (1 - a), 1];
  };
  const effBg = (el) => {
    const chain = [];
    let cur = el;
    while (cur && cur.nodeType === 1) {
      chain.unshift(parse(getComputedStyle(cur).backgroundColor));
      cur = cur.parentElement;
    }
    let col = [255, 255, 255, 1];
    for (const c of chain) col = blend(c, col);
    return col;
  };
  const lum = ([r, g, b]) => {
    const f = (v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const ratio = (a, b) => Number(((Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05)).toFixed(2));
  const root = document.querySelector(rootSel);
  if (!root) return { checked: 0, failures: [{ sel: rootSel, error: "root not found" }] };
  const failures = [];
  let checked = 0;
  for (const el of [root, ...root.querySelectorAll("*")]) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || cs.display === "none") continue;
    const bg = effBg(el);
    if (el.tagName === "INPUT" && (el.type === "search" || el.type === "text")) {
      checked++;
      const fg = blend(parse(cs.color), bg);
      const c = ratio(fg, bg);
      if (c < 4.5) failures.push({ sel: el.id || el.tagName, txt: "<input>", ratio: c, fg: cs.color, bg: `rgb(${bg.slice(0, 3).map(Math.round).join(",")})` });
      const ph = getComputedStyle(el, "::placeholder");
      const phFg = blend(parse(ph.color), bg);
      const phC = ratio(phFg, bg);
      if (phC < 4.5) failures.push({ sel: (el.id || el.tagName) + "::placeholder", txt: el.placeholder, ratio: phC, fg: ph.color, bg: `rgb(${bg.slice(0, 3).map(Math.round).join(",")})` });
      continue;
    }
    const txt = Array.from(el.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(" ");
    if (!txt) continue;
    checked++;
    const fg = blend(parse(cs.color), bg);
    const c = ratio(fg, bg);
    const fs = parseFloat(cs.fontSize);
    const isLarge = fs >= 24 || (fs >= 18.66 && Number(cs.fontWeight) >= 700);
    const minRatio = isLarge ? 3 : 4.5;
    if (c < minRatio) {
      failures.push({
        sel: el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + (typeof el.className === "string" && el.className.trim() ? "." + el.className.trim().split(/\s+/).join(".") : ""),
        txt: txt.slice(0, 36),
        ratio: c,
        fg: cs.color,
        bg: `rgb(${bg.slice(0, 3).map(Math.round).join(",")})`,
      });
    }
  }
  return { checked, failures };
};

try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  const externalReqs = [];
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push("console.error: " + m.text()); });
  page.on("request", (req) => {
    const u = req.url();
    if (u.startsWith("http") && !u.startsWith(base.origin)) externalReqs.push(u);
  });

  await page.goto(new URL("index.html", base).href, { waitUntil: "networkidle" });
  await page.locator(".timeline").waitFor();

  // 1. Midnight Dark theme baseline preservation at 1440x900
  const darkBaseline = await page.evaluate(() => {
    const h = document.querySelector("header.top").getBoundingClientRect();
    const t = document.querySelector("section.transport").getBoundingClientRect();
    const parse = (s) => s.match(/\d+/g)?.slice(0, 3).map(Number) ?? [0, 0, 0];
    const lum = ([r, g, b]) => {
      const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const bg = lum(parse(getComputedStyle(document.body).backgroundColor));
    const fg = lum(parse(getComputedStyle(document.body).color));
    return {
      theme: document.documentElement.dataset.theme ?? "dark",
      combinedH: Math.round(t.bottom - h.top),
      overflowX: document.documentElement.scrollWidth - window.innerWidth,
      contrast: Number(((Math.max(bg, fg) + 0.05) / (Math.min(bg, fg) + 0.05)).toFixed(2)),
    };
  });
  assert.ok(darkBaseline.combinedH <= 96, `Midnight 1440x900 chrome > 96px: ${darkBaseline.combinedH}px`);
  assert.ok(darkBaseline.overflowX <= 1, `Midnight 1440x900 overflow: ${darkBaseline.overflowX}px`);
  assert.ok(darkBaseline.contrast >= 10, `Midnight dark contrast too low: ${darkBaseline.contrast}`);
  pass("Midnight dark preserved at 1440x900", `chrome=${darkBaseline.combinedH}px, contrast=${darkBaseline.contrast}:1`);

  // 2. Light File menu contrast
  await page.click("#theme-toggle");
  await page.waitForTimeout(80);
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), "light");
  await page.click(".file-actions details.menu > summary");
  await page.locator(".transfer-menu").waitFor({ state: "visible" });
  const fileMenuRes = await page.evaluate(contrastEval, ".transfer-menu");
  assert.deepEqual(fileMenuRes.failures, [], `Light File menu low contrast: ${JSON.stringify(fileMenuRes.failures)}`);
  assert.ok(fileMenuRes.checked >= 15, `Expected >=15 elements checked in File menu, got ${fileMenuRes.checked}`);
  // Also check hover state contrast on a regular button and danger button
  const dangerBtn = page.locator(".transfer-menu button.pr-btn--danger");
  await dangerBtn.hover();
  const dangerHoverRes = await page.evaluate(contrastEval, ".transfer-menu");
  assert.deepEqual(dangerHoverRes.failures, [], `Light File menu hover low contrast: ${JSON.stringify(dangerHoverRes.failures)}`);
  pass("Light File menu contrast", `${fileMenuRes.checked} elements >= 4.5:1 incl. danger hover`);

  // 3. Stems dialog opened from REAL File menu -> Escape restores focus to File summary
  await page.click('.transfer-menu [data-act="stems"]');
  await page.locator("dialog.stem-dialog[open]").waitFor();
  const stemsLightRes = await page.evaluate(contrastEval, "dialog.stem-dialog");
  assert.deepEqual(stemsLightRes.failures, [], `Light Stems dialog low contrast: ${JSON.stringify(stemsLightRes.failures)}`);
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.querySelector("dialog.stem-dialog"));
  const afterMenuEsc = await page.evaluate(() => document.activeElement?.matches('.file-actions details.menu > summary'));
  assert.equal(afterMenuEsc, true, "Escape from Stems (opened via File menu) must return focus to File menu summary");
  pass("Light Stems contrast & Escape focus from File menu", `${stemsLightRes.checked} elements >= 4.5:1`);

  // 4. Header File & Save visibility at 1152, 1200, 1280, and 1440
  for (const [w, h] of [[1152, 800], [1200, 800], [1280, 720], [1440, 900]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(60);
    const hdr = await page.evaluate(() => {
      const header = document.querySelector("header.top");
      const hr = header.getBoundingClientRect();
      const tr = document.querySelector("section.transport").getBoundingClientRect();
      const save = document.querySelector('.file-actions [data-act="save"]').getBoundingClientRect();
      const file = document.querySelector('.file-actions details.menu > summary').getBoundingClientRect();
      return {
        winW: window.innerWidth,
        scrollW: document.documentElement.scrollWidth,
        headerScrollW: header.scrollWidth,
        combinedH: Math.round(tr.bottom - hr.top),
        saveRight: Math.round(save.right),
        saveVisible: save.width > 0 && save.left >= 0 && save.right <= window.innerWidth + 1,
        fileRight: Math.round(file.right),
        fileVisible: file.width > 0 && file.left >= 0 && file.right <= window.innerWidth + 1,
        headerH: Math.round(hr.height),
      };
    });
    assert.ok(hdr.scrollW <= hdr.winW + 1, `${w}px page overflow: scrollW=${hdr.scrollW}`);
    assert.ok(hdr.headerScrollW <= hdr.winW + 1, `${w}px header overflow: headerScrollW=${hdr.headerScrollW}`);
    assert.equal(hdr.saveVisible, true, `${w}px Save clipped (right=${hdr.saveRight})`);
    assert.equal(hdr.fileVisible, true, `${w}px File clipped (right=${hdr.fileRight})`);
    if (w >= 1280) {
      assert.ok(hdr.combinedH <= 96, `${w}x${h} combined chrome > 96px: ${hdr.combinedH}px`);
    }
    pass(`Header File/Save at ${w}x${h}`, `headerScrollW=${hdr.headerScrollW}, saveR=${hdr.saveRight}, fileR=${hdr.fileRight}, chrome=${hdr.combinedH}px`);
  }

  // 5. Stems dialog visible actions without scrolling & Escape focus return across 4 viewports (8 tracks!)
  for (const vp of [{ width: 1440, height: 900 }, { width: 1280, height: 720 }, { width: 390, height: 844 }, { width: 320, height: 640 }]) {
    await page.setViewportSize(vp);
    await page.waitForTimeout(60);
    await page.evaluate(async () => {
      document.querySelector(".stem-dialog")?.remove();
      const opener = document.querySelector("#theme-toggle");
      if (opener && opener.getClientRects().length > 0) opener.focus();
      else document.querySelector("#mobile-menu-btn")?.focus();
      const { newProject, PPQ } = await import("./assets/storage/project.js");
      const { showStems } = await import("./assets/studio/stemDialog.js");
      const p = newProject("stems-8");
      p.tracks = Array.from({ length: 8 }, (_, i) => ({
        id: "t" + i, name: "Track " + (i + 1), kind: "midi", instrument: "synth",
        gainDb: 0, pan: 0, mute: false, solo: false,
        clips: [{ id: "c" + i, kind: "midi", startTick: 0, lengthTicks: 4 * PPQ, notes: [{ tick: 0, durationTicks: PPQ, velocity: 90, pitch: 60 }] }],
      }));
      showStems(p, async () => {}, () => {}, { loopRange: { startTick: 0, endTick: 2 * PPQ } });
    });
    await page.locator("dialog.stem-dialog[open]").waitFor();
    const stem = await page.evaluate(() => {
      const d = document.querySelector("dialog.stem-dialog");
      const dr = d.getBoundingClientRect();
      const cancel = d.querySelector("#stem-close").getBoundingClientRect();
      const submit = d.querySelector('button[type="submit"]').getBoundingClientRect();
      const within = (r) => r.width > 0 && r.height > 0 && r.top >= dr.top - 1 && r.bottom <= dr.bottom + 1 && r.top >= 0 && r.bottom <= window.innerHeight + 1;
      return {
        dialogH: Math.round(dr.height),
        cancelOk: within(cancel),
        submitOk: within(submit),
        cancelH: Math.round(cancel.height),
        submitH: Math.round(submit.height),
      };
    });
    assert.equal(stem.cancelOk, true, `Stems Cancel not visible at ${vp.width}x${vp.height}: ${JSON.stringify(stem)}`);
    assert.equal(stem.submitOk, true, `Stems Download ZIP not visible at ${vp.width}x${vp.height}: ${JSON.stringify(stem)}`);
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => !document.querySelector("dialog.stem-dialog"));
    const focused = await page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName);
    const expected = vp.width >= 1280 ? "theme-toggle" : "mobile-menu-btn";
    assert.equal(focused, expected, `Escape focus at ${vp.width}x${vp.height}: expected #${expected}, got ${focused}`);
    pass(`Stems actions & Escape focus at ${vp.width}x${vp.height}`, `dialogH=${stem.dialogH}px, focus=#${focused}`);
  }

  // 6. Crowded primary touch controls at 320x640 and 390x844
  for (const vp of [{ width: 320, height: 640 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(vp);
    await page.waitForTimeout(80);
    const mob = await page.evaluate(() => {
      const rects = (sel) => Array.from(document.querySelectorAll(sel))
        .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; })
        .map((el) => {
          const r = el.getBoundingClientRect();
          return { sel: el.id ? "#" + el.id : el.getAttribute("data-act") || el.tagName, l: r.left, r: r.right, t: r.top, b: r.bottom, w: Math.round(r.width), h: Math.round(r.height) };
        });
      const overlaps = (arr) => {
        const res = [];
        for (let i = 0; i < arr.length; i++)
          for (let j = i + 1; j < arr.length; j++) {
            const a = arr[i], b = arr[j];
            if (a.l < b.r - 0.5 && a.r > b.l + 0.5 && a.t < b.b - 0.5 && a.b > b.t + 0.5) res.push([a.sel, b.sel]);
          }
        return res;
      };
      const hRect = document.querySelector("header.top").getBoundingClientRect();
      const tRect = document.querySelector("section.transport").getBoundingClientRect();
      const title = document.querySelector("#project-name").getBoundingClientRect();
      const hdr = rects("header.top button, header.top summary, header.top a");
      const tr = rects("section.transport button");
      const arr = rects(".panel.arrangement .heading .actions button");
      const th = rects(".timeline .track-head:not(.ruler-head) .track-head-actions button");
      return {
        scrollW: document.documentElement.scrollWidth,
        innerW: window.innerWidth,
        combinedH: Math.round(tRect.bottom - hRect.top),
        titleW: Math.round(title.width),
        hdr,
        tr,
        arr,
        th,
        hdrOverlaps: overlaps(hdr),
        trOverlaps: overlaps(tr),
        arrOverlaps: overlaps(arr),
      };
    });
    assert.ok(mob.scrollW <= mob.innerW + 1, `${vp.width}x${vp.height} overflow: ${mob.scrollW} > ${mob.innerW}`);
    assert.ok(mob.combinedH <= 110, `${vp.width}x${vp.height} chrome > 110px: ${mob.combinedH}px`);
    assert.ok(mob.titleW >= 60, `${vp.width}x${vp.height} #project-name too narrow: ${mob.titleW}px`);
    assert.deepEqual(mob.hdrOverlaps, [], `${vp.width} header overlaps: ${JSON.stringify(mob.hdrOverlaps)}`);
    assert.deepEqual(mob.trOverlaps, [], `${vp.width} transport overlaps: ${JSON.stringify(mob.trOverlaps)}`);
    assert.deepEqual(mob.arrOverlaps, [], `${vp.width} arrangement overlaps: ${JSON.stringify(mob.arrOverlaps)}`);
    for (const btn of [...mob.hdr, ...mob.tr]) {
      assert.ok(btn.h >= 44 && btn.w >= 44, `${vp.width} touch control ${btn.sel} smaller than 44x44: ${btn.w}x${btn.h}`);
    }
    for (const btn of mob.arr) {
      assert.ok(btn.h >= 38, `${vp.width} arrangement control ${btn.sel} < 38px tall: ${btn.h}`);
    }
    for (const btn of mob.th) {
      assert.ok(btn.h >= 34, `${vp.width} track-head control ${btn.sel} < 34px tall: ${btn.h}`);
    }
    pass(`Mobile touch controls at ${vp.width}x${vp.height}`, `chrome=${mob.combinedH}px, titleW=${mob.titleW}px, primary=${mob.hdr.length + mob.tr.length} all >=44x44`);
  }

  // 7. Guide Light contrast (1440x900)
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(new URL("guide.html", base).href, { waitUntil: "networkidle" });
  await page.evaluate(() => {
    if (document.documentElement.dataset.theme !== "light") document.querySelector("#theme-toggle")?.click();
  });
  await page.waitForTimeout(80);
  const guideRes = await page.evaluate(contrastEval, "body");
  assert.deepEqual(guideRes.failures, [], `Guide Light low contrast: ${JSON.stringify(guideRes.failures.slice(0, 12))}`);
  const pillDistinct = await page.evaluate(() => {
    const active = document.querySelector('.filter-pill[aria-pressed="true"]');
    const inactive = document.querySelector('.filter-pill[aria-pressed="false"]');
    return active && inactive && getComputedStyle(active).backgroundColor !== getComputedStyle(inactive).backgroundColor;
  });
  assert.equal(pillDistinct, true, "Active filter pill must be visually distinct from inactive pills in Light mode");
  pass("Guide Light contrast", `${guideRes.checked} elements >= AA incl. #guide-search & active filter pill`);

  assert.deepEqual(externalReqs, [], `Unexpected external requests: ${externalReqs.join(", ")}`);
  assert.deepEqual(errors, [], `Console/page errors: ${errors.join("; ")}`);
  console.log(`TOTAL PASS: ${counts.passed}/${counts.passed} checks`);
  await ctx.close();
} finally {
  await browser.close();
  server?.close();
}
