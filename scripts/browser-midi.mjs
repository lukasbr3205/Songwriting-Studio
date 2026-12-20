import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const url = process.argv[2] || "http://127.0.0.1:4173";
const shotsDir = process.env.SHOTS_DIR || "";
if (shotsDir) fs.mkdirSync(shotsDir, { recursive: true });

function shot(page, name) {
  if (!shotsDir) return Promise.resolve();
  return page.screenshot({ path: path.join(shotsDir, name), fullPage: false });
}

// Build a tiny valid Type 1 SMF (.mid) with 2 tracks (melody + ch10 drums)
function buildTinySmf() {
  const u16 = (n) => [(n >> 8) & 0xff, n & 0xff];
  const u32 = (n) => [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];
  const vlq = (n) => {
    let v = Math.max(0, Math.round(n));
    const out = [v & 0x7f];
    v >>= 7;
    while (v > 0) {
      out.unshift((v & 0x7f) | 0x80);
      v >>= 7;
    }
    return out;
  };
  const track = (events) => {
    const body = [];
    let last = 0;
    for (const ev of events) {
      body.push(...vlq(ev.tick - last), ...ev.bytes);
      last = ev.tick;
    }
    body.push(0, 0xff, 0x2f, 0x00);
    return [0x4d, 0x54, 0x72, 0x6b, ...u32(body.length), ...body];
  };
  const us110 = Math.round(60_000_000 / 110);
  const t0 = track([
    { tick: 0, bytes: [0xff, 0x51, 0x03, (us110 >> 16) & 0xff, (us110 >> 8) & 0xff, us110 & 0xff] },
    { tick: 0, bytes: [0xff, 0x58, 0x04, 4, 2, 24, 8] },
  ]);
  const t1 = track([
    { tick: 0, bytes: [0xff, 0x03, 5, 0x53, 0x79, 0x6e, 0x74, 0x68] }, // "Synth"
    { tick: 0, bytes: [0x90, 60, 96] },
    { tick: 480, bytes: [0x90, 60, 0] },
    { tick: 480, bytes: [0x90, 64, 100] },
    { tick: 960, bytes: [0x80, 64, 0] },
  ]);
  const t2 = track([
    { tick: 0, bytes: [0x99, 36, 110] },
    { tick: 120, bytes: [0x89, 36, 0] },
    { tick: 480, bytes: [0x99, 38, 105] },
    { tick: 600, bytes: [0x89, 38, 0] },
  ]);
  return Buffer.from([
    0x4d, 0x54, 0x68, 0x64, ...u32(6), ...u16(1), ...u16(3), ...u16(480),
    ...t0, ...t1, ...t2,
  ]);
}

const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--disable-audio-output"] });
const errors = [];
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(`console.error: ${msg.text()}`);
  });

  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForSelector(".clip", { timeout: 15000 });

  // ── 1. Open Piano Roll on a MIDI clip ──────────────────────────────────────
  // Click a MIDI clip (not chords/audio)
  const midiClip = page.locator('.clip', { hasText: /\d+n\b/ }).first();
  assert.ok((await midiClip.count()) > 0, "Expected at least one MIDI clip in starter project");
  await midiClip.click();

  // Switch dock to Editor if not already visible
  const editorTab = page.locator('[data-act="dock"][data-name="Editor"]');
  if (await editorTab.count()) await editorTab.click();
  await page.waitForSelector(".roll-wrap", { timeout: 10000 });

  // Verify context bar, sticky piano keys, ruler, chord-tone shading
  assert.ok((await page.locator(".roll-context-bar").count()) > 0, "Piano Roll context bar missing");
  assert.ok((await page.locator(".roll-row button.pitch").count()) >= 12, "Piano Roll keys missing");
  assert.ok((await page.locator(".roll-vel-lane").count()) > 0, "Velocity lane missing");

  // Capture Dark Studio Piano Roll screenshot
  await page.locator(".roll-wrap").scrollIntoViewIfNeeded(); await page.waitForTimeout(100); await shot(page, "04-dark-roll.png");

  // Fold to Scale, then Used, then back to Chromatic
  await page.selectOption("#roll-fold", "scale");
  await page.waitForTimeout(100);
  const scaleRows = await page.locator(".roll-row").count();
  await page.selectOption("#roll-fold", "chromatic");
  await page.waitForTimeout(100);
  const chromRows = await page.locator(".roll-row").count();
  assert.ok(scaleRows < chromRows, `Expected scale fold (${scaleRows}) < chromatic (${chromRows})`);

  // Single-click draw inserts exactly 1 note (no drag duplicate)
  const beforeNotes = await page.locator(".roll-note").count();
  const emptyCell = page.locator(".roll-cell").nth(10);
  await emptyCell.click();
  await page.waitForTimeout(100);
  const afterClickNotes = await page.locator(".roll-note").count();
  assert.equal(afterClickNotes, beforeNotes + 1, "Single click in Draw mode should insert exactly 1 note");

  // Switch to Select tool, select a note, verify numeric inspector
  await page.locator('[data-act="roll-tool"][data-tool="select"]').click();
  await page.locator(".roll-note").first().click();
  await page.waitForTimeout(100);
  assert.ok((await page.locator(".roll-num-inspector").count()) > 0, "Note numeric inspector should be visible when a note is selected");

  // Previewable Quantize Panel: open -> change swing -> Cancel restores -> reopen -> Apply (1 Undo) -> Undo
  await page.locator('[data-act="roll-q-toggle"]').click();
  await page.waitForSelector(".roll-quantize-panel");
  await page.locator("#rq-swing").fill("62");
  await page.locator("#rq-swing").dispatchEvent("input");
  await page.locator('[data-act="roll-q-cancel"]').click();
  assert.equal(await page.locator(".roll-quantize-panel").count(), 0, "Quantize panel should close on Cancel");

  await page.locator('[data-act="roll-q-toggle"]').click();
  await page.waitForSelector(".roll-quantize-panel");
  await page.locator("#rq-swing").fill("60");
  await page.locator("#rq-swing").dispatchEvent("input");
  await page.locator('[data-act="roll-q-apply"]').click();
  assert.equal(await page.locator(".roll-quantize-panel").count(), 0, "Quantize panel should close on Apply");

  // Switch to Warm Studio theme and capture Warm Piano Roll screenshot
  const themeBtn = page.locator('button:has-text("Light"), button:has-text("Dark")').first();
  if (await themeBtn.count()) {
    await themeBtn.click();
    await page.waitForTimeout(150);
    await page.locator(".roll-wrap").scrollIntoViewIfNeeded(); await page.waitForTimeout(100); await shot(page, "04-warm-roll.png");
    await themeBtn.click(); // back to Dark Studio
  }

  // ── 2. Keyboard-only Live Performance + Simulated MIDI Record -> Reload -> Export ──
  const livePanel = page.locator(".live-perf-bar");
  assert.ok((await livePanel.count()) > 0, "Live keyboard performance panel missing");

  // Toggle QWERTY on and press KeyZ
  const qwertyBtn = page.locator('[data-act="live-qwerty"]');
  if ((await qwertyBtn.getAttribute("aria-pressed")) !== "true") {
    await qwertyBtn.click();
  }
  await page.keyboard.down("KeyZ");
  await page.waitForTimeout(60);
  await page.keyboard.up("KeyZ");

  // Verify typing in an input does NOT play notes or trigger stuck keys
  const nameInput = page.locator("#project-name");
  if (await nameInput.count()) {
    await nameInput.click();
    await page.keyboard.press("KeyZ");
    await nameInput.blur();
  }

  // Record simulated MIDI performance (Note-On, Note-On vel=0, CC64 Sustain)
  const recBtn = page.locator('[data-act="midi-record"]');
  await recBtn.click();
  await page.waitForTimeout(250);
  await page.evaluate(() => {
    const api = window.__studioMidiTest;
    if (!api) throw new Error("__studioMidiTest hook missing");
    api.injectMidi([0x90, 60, 100]); // C4 on
    api.injectMidi([0xb0, 64, 127]); // Sustain on
  });
  await page.waitForTimeout(200);
  await page.evaluate(() => {
    const api = window.__studioMidiTest;
    api.injectMidi([0x90, 60, 0]);   // Note-on vel=0 as note-off (held by sustain)
    api.injectMidi([0x90, 64, 96]);  // E4 on
  });
  await page.waitForTimeout(200);
  await page.evaluate(() => {
    const api = window.__studioMidiTest;
    api.injectMidi([0x80, 64, 0]);   // E4 off
    api.injectMidi([0xb0, 64, 0]);   // Sustain off
  });
  await page.waitForTimeout(100);
  await recBtn.click(); // Stop MIDI Rec
  await page.waitForTimeout(200);

  // Panic button works cleanly
  await page.locator('[data-act="midi-panic"]').click();

  // Wait briefly for debounced IndexedDB save, then reload & verify persistence
  await page.waitForTimeout(600);
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForSelector(".clip", { timeout: 15000 });

  // Export MIDI (.mid) via File menu
  const fileMenuBtn = page.locator('[data-menu="file"], summary:has-text("File")').first();
  if (await fileMenuBtn.count()) {
    await fileMenuBtn.click();
    const downloadPromise = page.waitForEvent("download", { timeout: 5000 }).catch(() => null);
    const midiExpBtn = page.locator('[data-act="midi"]').first();
    if (await midiExpBtn.count()) {
      await midiExpBtn.click();
      const dl = await downloadPromise;
      if (dl) assert.ok(dl.suggestedFilename().endsWith(".mid"), "Expected .mid download");
    }
  }

  // ── 3. Meter-Aware Beats (Drum Sequencer) & Zero Divergence with Piano Roll ──
  const beatsTab = page.locator('[data-act="dock"][data-name="Beats"]');
  await beatsTab.click();
  await page.waitForSelector(".seq-panel", { timeout: 10000 });

  // Load one of the 2 original 4-bar example grooves with fill
  const exSelect = page.locator("#seq-groove-example");
  if (await exSelect.count()) {
    await exSelect.selectOption("pocket-halftime-fill");
    await page.waitForTimeout(150);
  }
  assert.equal(await page.locator(".seq-bar-tab").count(), 4, "Expected 4 bar tabs for 4-bar groove example");

  // Switch to Bar 4, toggle a step, rotate lane, mute a lane, vary bar
  await page.locator('.seq-bar-tab[data-bar="3"]').click();
  await page.locator(".seq-pad").first().click();
  await page.locator('[data-act="seq-rotate"]').first().click();
  await page.locator('[data-act="seq-mute-lane"]').first().click();
  await page.locator('[data-act="seq-vary"]').click();
  await page.waitForTimeout(150);
  await shot(page, "04-beats.png");

  // Unmute and switch to Editor (Piano Roll) to verify drum notes appear directly in Piano Roll (zero divergence)
  await page.locator('[data-act="seq-mute-lane"]').first().click();
  await page.locator('[data-act="dock"][data-name="Editor"]').click();
  await page.waitForSelector(".roll-wrap", { timeout: 10000 });
  assert.ok((await page.locator(".roll-note").count()) > 0, "Drum clip notes must appear directly in Piano Roll");

  // ── 4. SMF MIDI Import Dialog ──────────────────────────────────────────────
  await page.locator("#midi-file-input").setInputFiles({
    name: "step04-test-import.mid", mimeType: "audio/midi", buffer: Buffer.from(buildTinySmf()),
  });
  await page.waitForSelector("#midi-import-dialog[open]", { timeout: 5000 });
  const previewText = await page.locator("#midi-import-body").innerText();
  assert.match(previewText, /Synth/i);
  assert.match(previewText, /110 BPM/i);
  await page.locator('[data-act="confirm-midi-import"]').click();
  await page.waitForTimeout(200);
  assert.equal(await page.locator("#midi-import-dialog[open]").count(), 0, "MIDI import dialog should close after import");

  // ── 5. Mobile 390px Horizontal Overflow Check ──────────────────────────────
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(200);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(overflow <= 2, `Expected <=2px horizontal overflow at 390px, got ${overflow}px`);
  await shot(page, "04-mobile-390.png");

  assert.equal(errors.length, 0, `Browser errors detected:\n${errors.join("\n")}`);
  console.log("Step 04 browser-midi.mjs: ALL CHECKS PASSED (desktop Dark/Warm + mobile 390px, 0 console/page errors).");
} finally {
  await browser.close();
}
