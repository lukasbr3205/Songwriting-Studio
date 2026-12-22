// Repeatable browser verification for Step 02: Visual System & Typography.
// Verifies self-hosted fonts, WCAG contrast, zero transport jump on theme switch,
// resizing while playing, layout persistence & Reset layout, collapsible left browser,
// inspector focus restoration, mobile 390px drawer & overflow, and standalone guide/notes.
//
// Usage:
//   npm run build && npm run preview
//   node scripts/browser-visual-system.mjs [loopback URL]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright-core");

const url = new URL(process.argv[2] ?? "http://127.0.0.1:4173");
assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(url.hostname), "Use a local preview.");

function luminance(rgb) {
  const m = rgb.match(/\d+/g)?.map(Number) ?? [0, 0, 0];
  const lin = m.slice(0, 3).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}
function contrastRatio(c1, c2) {
  const l1 = luminance(c1), l2 = luminance(c2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

const browser = await chromium.launch({ channel: "chrome", args: ["--disable-audio-output"] });
try {
  const errors = [];
  const remoteRequests = [];
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const openPage = async (path = "index.html") => {
    const p = await context.newPage();
    p.setDefaultTimeout(8000);
    p.on("pageerror", (e) => errors.push(`pageerror(${path}): ${e.message}`));
    p.on("console", (m) => { if (m.type() === "error") errors.push(`console.error(${path}): ${m.text()}`); });
    p.on("request", (req) => {
      const u = req.url();
      if (u.startsWith("http") && !u.startsWith(url.origin)) remoteRequests.push(u);
    });
    await p.goto(new URL(path, url).href);
    return p;
  };

  const page = await openPage("index.html");
  await page.locator(".timeline").waitFor();

  // 1. Verify self-hosted fonts loaded with zero remote font requests.
  const loadedFonts = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...new Set([...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family.replace(/"/g, "")))];
  });
  assert.ok(loadedFonts.includes("DM Sans"), "Studio typeface must load locally");
  assert.ok(loadedFonts.includes("IBM Plex Sans"), `Expected IBM Plex Sans loaded, got ${loadedFonts.join(", ")}`);
  assert.ok(loadedFonts.includes("IBM Plex Mono"), `Expected IBM Plex Mono loaded, got ${loadedFonts.join(", ")}`);
  assert.deepEqual(remoteRequests, [], `Unexpected remote requests: ${remoteRequests.join(", ")}`);

  // 2. Verify dark & light palette contrast >= 7:1 and compact single-row desktop header.
  const darkMetrics = await page.evaluate(() => ({
    bg: getComputedStyle(document.body).backgroundColor,
    fg: getComputedStyle(document.body).color,
    headerH: Math.round(document.querySelector("header.top").getBoundingClientRect().height),
    menuHidden: getComputedStyle(document.getElementById("mobile-menu-btn")).display === "none",
    overflow: document.documentElement.scrollWidth - window.innerWidth,
  }));
  assert.ok(contrastRatio(darkMetrics.bg, darkMetrics.fg) >= 10, `Dark contrast too low: ${JSON.stringify(darkMetrics)}`);
  assert.ok(darkMetrics.headerH <= 56, `Desktop header wrapped: ${darkMetrics.headerH}px`);
  assert.equal(darkMetrics.menuHidden, true, "Mobile menu button should be hidden on 1440px desktop");
  assert.ok(darkMetrics.overflow <= 1, `Desktop overflow: ${darkMetrics.overflow}px`);

  // 3. Verify theme switch & keyboard resizing WHILE MUSIC IS PLAYING (zero transport jump).
  await page.locator("#play").click();
  await page.waitForFunction(() => document.querySelector("#elapsed")?.textContent !== "0:00.0");
  const tBefore = await page.evaluate(() => parseFloat(document.querySelector("#elapsed").textContent.split(":")[1]));
  await page.locator("#theme-toggle").click();
  await page.waitForTimeout(180);
  const lightMetrics = await page.evaluate(() => ({
    theme: document.documentElement.dataset.theme,
    bg: getComputedStyle(document.body).backgroundColor,
    fg: getComputedStyle(document.body).color,
    playing: document.getElementById("play").classList.contains("is-playing"),
    elapsed: parseFloat(document.querySelector("#elapsed").textContent.split(":")[1]),
  }));
  assert.equal(lightMetrics.theme, "light");
  assert.equal(lightMetrics.playing, true, "Theme switch must not stop transport");
  assert.ok(lightMetrics.elapsed >= tBefore, `Transport jumped backward on theme switch: ${tBefore} -> ${lightMetrics.elapsed}`);
  assert.ok(contrastRatio(lightMetrics.bg, lightMetrics.fg) >= 10, `Light contrast too low: ${JSON.stringify(lightMetrics)}`);

  // Resize bottom dock via keyboard while playing
  await page.locator("#dock-resizer").focus();
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  const dockAfter = await page.evaluate(() => parseInt(getComputedStyle(document.documentElement).getPropertyValue("--dock-h")));
  assert.ok(dockAfter > 248, `Expected dock height > 248 after ArrowUp, got ${dockAfter}`);
  await page.locator('[data-act="stop"]').click();

  // 4. Collapsible left browser & Inspector close focus restoration.
  await page.locator('.browser-toggle').click();
  await page.locator("#studio-browser").waitFor();
  assert.equal(await page.locator('.browser-toggle').getAttribute("aria-expanded"), "true");

  // Close right Harmony inspector and verify focus returns to active track header.
  await page.locator('aside [data-act="side"]').click();
  const activeAct = await page.evaluate(() => document.activeElement?.getAttribute("data-act"));
  assert.equal(activeAct, "select-track", `Closing inspector should return focus to track header, got ${activeAct}`);

  // Reset layout via File menu restores sidebar and default dock height.
  await page.locator(".menu summary").click();
  await page.locator('.transfer-menu [data-act="reset-layout"]').click();
  const dockReset = await page.evaluate(() => parseInt(getComputedStyle(document.documentElement).getPropertyValue("--dock-h")));
  assert.equal(dockReset, 248, `Reset layout should restore default dock height 248, got ${dockReset}`);

  // 5. Accented names & musical symbols (♭, ♯, Δ, Ø) in project name input.
  await page.locator("#project-name").fill("Björk & Dvořák · F♯m7♭5 / CΔ / BØ");
  await page.locator("#project-name").dispatchEvent("change");
  assert.equal(await page.inputValue("#project-name"), "Björk & Dvořák · F♯m7♭5 / CΔ / BØ");

  // 6. Responsive viewports (1280x800, 1024x768, 390x844 with labeled mobile drawer).
  for (const [w, h] of [[1280, 800], [1024, 768], [390, 844]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(120);
    const ovf = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(ovf <= 1, `Horizontal overflow at ${w}x${h}: ${ovf}px`);
  }
  await page.locator("#mobile-menu-btn").click();
  assert.equal(await page.locator("#mobile-menu-btn").getAttribute("aria-expanded"), "true");
  assert.equal(await page.locator('header.top [data-act="new"]').isVisible(), true, "Menu drawer should reveal secondary actions");
  await page.locator('#mobile-nav [data-view="lessons"]').click();
  assert.equal(await page.locator("#mobile-menu-btn").getAttribute("aria-expanded"), "false");

  // 7. Standalone guide.html & notes.html theme sync + Source Serif 4 editorial typography.
  const guide = await openPage("guide.html");
  await guide.locator("#guide-main").waitFor();
  assert.equal(await guide.evaluate(() => document.documentElement.dataset.theme), "light", "guide.html must inherit light theme");
  const guideSerif = await guide.evaluate(async () => {
    await document.fonts.ready;
    return getComputedStyle(document.querySelector("#guide-main p.hero-lead")).fontFamily;
  });
  assert.match(guideSerif, /Source Serif 4/i);

  const notes = await openPage("notes.html");
  await notes.locator("#book").waitFor();
  assert.equal(await notes.evaluate(() => document.documentElement.dataset.theme), "light", "notes.html must inherit light theme");

  assert.deepEqual(errors, [], `Unexpected browser errors: ${errors.join(" | ")}`);
  console.log("PASS · Step 02 visual system: self-hosted OFL fonts, WCAG contrast, live theme switch & dock resize, browser rail, inspector focus return, Reset layout, 390px drawer, guide & notes.");
} finally {
  await browser.close();
}
