import { useOfflineBuild } from "./offline-fixture.mjs";
// Optional local integration test. Requires installed Chrome.
// npm install --no-save --package-lock=false playwright-core
// npm run build && npm run preview
// In a second terminal: node scripts/browser-waves.mjs [loopback URL]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright-core");

const url = new URL(process.argv[2] ?? "http://127.0.0.1:4173");
assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(url.hostname), "Use a local preview.");
const browser = await chromium.launch({ ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" }), args: ["--disable-audio-output"] });

const errors = [];
function monitor(page) {
  page.setDefaultTimeout(5500);
  page.on("pageerror", err => errors.push(err.message));
  page.on("console", msg => { if (msg.type() === "error") errors.push(msg.text()); });
}
async function inspect(page, label, target) {
  if (target) await page.locator(target).first().evaluate(e => e.scrollIntoView({block:"center"}));
  const overflow = await page.evaluate(() => {
    const elements = [document.documentElement, ...document.querySelectorAll("body > header, .mel-workspace, .fet-panel, .lq-summary, #book")];
    return elements.filter(e => e.scrollWidth > e.clientWidth + 1).map(e => [e.tagName, e.className, e.scrollWidth, e.clientWidth]);
  });
  assert.deepEqual(overflow, [], label);
  if (process.env.QA_SHOTS) {
    await page.screenshot({ path: process.env.QA_SHOTS + "/" + label + page.viewportSize().width + ".png", animations: "disabled" });
  }
}
const act = name => '[data-act="' + name + '"]';
async function toggle(page, theme) {
  await page.click("#theme-toggle");
  assert.equal(await page.getAttribute("html", "data-theme"), theme);
  assert.equal(await page.innerText("#theme-toggle"), theme === "light" ? "☾ Warm Dark" : "☀ Light");
}
async function quiz(page, name) {
  let missed = 0;
  for (let i = 0; i < 12; i++) {
    assert.equal(await page.locator(act("quiz-answer")).count(), 4);
    await page.locator(act("quiz-answer")).first().click();
    assert.ok((await page.innerText(".lq-explanation__body")).trim().length > 15);
    missed += await page.locator(".lq-explanation.is-wrong").count();
    if (i === 0) await inspect(page, name + "Explanation", ".lq-explanation");
    await page.click(act("quiz-next"));
  }
  assert.ok(missed > 0 && missed < 12);
  assert.equal(await page.locator(".lq-review-item").count(), missed);
  assert.ok(await page.isVisible(".lq-summary__headline"));
  await inspect(page, name + "Score", ".lq-summary__hero");
  await page.click(act("quiz-retry-missed"));
  assert.equal(await page.locator(".lq-step").count(), missed);
  assert.equal(await page.locator(act("quiz-answer")).count(), 4);
  console.log(name, "12 answers, explanations and retry", missed);
}

async function run(width) {
  const ctx = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 960 } });
  await useOfflineBuild(ctx);
  const page = await ctx.newPage();
  monitor(page);
  const click = selector => page.locator(selector).first().click();
  const action = name => click(act(name));
  const view = name => click('[data-view="' + name + '"]');
  const shot = (name, target) => inspect(page, name, target);
  const signal = () => page.waitForFunction(() => document.querySelector("#master-meter").value > 0.001);
  await page.goto(url.href);
  await page.waitForSelector(".timeline");
  if (width === 1440 && process.env.STUDIO_OFFLINE === "1") {
    const peaks = await page.evaluate(async () => {
      const { SESSION_VOICES } = await import("/assets/audio/catalog/sessionVoices.js");
      const { renderBankVoice } = await import("/assets/audio/instrumentBank.js");
      const result = {};
      for (const {id} of SESSION_VOICES) {
        const audio = new OfflineAudioContext(1, 48000, 48000);
        const cancel = renderBankVoice(audio, audio.destination, id, 60, .02, .45, 96);
        if (!cancel) throw Error("Missing renderer " + id);
        const data = (await audio.startRendering()).getChannelData(0);
        result[id] = data.reduce((max,x) => Math.max(max,Math.abs(x)),0);
      }
      return result;
    });
    assert.equal(Object.keys(peaks).length,17);
    for (const [id,peak] of Object.entries(peaks)) assert.ok(peak > .005 && peak < 1, id);
    console.log("17 new voices rendered non-silent, unclipped test notes");
  }
  for (const name of ["studio","journal","lessons","ear","melody"]) {
    await view(name);
    await shot(name + "Dark");
    const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const old = await bg();
    await toggle(page, "light");
    await page.waitForFunction(previous => getComputedStyle(document.body).backgroundColor !== previous, old);
    await shot(name + "Light");
    await toggle(page, "dark");
  }
  await view("studio");
  for (const shortcut of ["Control+k","Meta+k",null]) {
    if (shortcut) await page.keyboard.press(shortcut);
    else await click(".ss-trigger-btn");
    await page.fill("#smart-search-input", "John Mayer Gravity");
    const results = await page.innerText("#smart-search-modal");
    assert.match(results, /John Mayer.*Gravity/i);
    assert.match(results, /Strat Neck Clean/);
    assert.match(results, /Clean Twin/);
    await shot("gravity");
    if (!shortcut) {
      await page.fill("#smart-search-input", "clean ambient guitar delay 380ms");
      await click('[data-act="ss-audition"][data-custom-rig]');
      await signal();
      await page.fill("#smart-search-input","John Mayer Gravity");
      await click('[data-act="ss-audition"][data-recipe]');
      await signal();
      await action("ss-apply-recipe");
      await click('[data-name="Editor"]');
      assert.match(await page.innerText("#instrument option:checked"), /Strat Neck/);
      await action("undo");
      continue;
    }
    await page.keyboard.press("Escape");
    await page.waitForSelector("#smart-search-modal", { state:"hidden" });
  }
  await click('[data-name="Sounds"]');
  const cards = page.locator("[data-instrument-card]");
  assert.equal(new Set(await cards.evaluateAll(els => els.map(e => e.dataset.instrumentCard))).size, 108);
  await click('[data-category="New"]');
  assert.equal(await cards.count(),17);
  await click('[data-act="sb-star"][data-instrument="guitar-pedal-steel"]');
  await click('[data-category="Favorites"]');
  assert.equal(await cards.count(),1);
  assert.match(await cards.innerText(),/Pedal Steel/);
  await click('[data-category="All"]');
  await page.fill("#sound-browser-search","Strat Neck");
  assert.ok(await cards.count() > 0 && await cards.count() < 108);
  await shot("filtered", ".sb-card");
  await action("ss-audition");
  await signal();
  await action("stop");
  await page.fill("#sound-browser-search","zzzzmissing");
  await click(".sb-btn-reset");
  assert.equal(await cards.count(),108);
  await click('[data-name="Editor"]');
  await page.selectOption("#key","C");
  await page.fill("#chord-draft","Dm7 G7 Cmaj7");
  await action("apply-chords");
  await view("melody");
  await toggle(page,"light");
  assert.equal(await page.inputValue("#mel-key"),"C");
  const chords = page.locator(".mel-chord-symbol");
  assert.deepEqual(await chords.allTextContents(),["Dm7","G7","Cmaj7"]);
  assert.equal(await page.locator(".mel-chord-roman").count(),3);
  const rows = page.locator(".mel-row");
  const initial = await rows.count();
  await action("mel-chromatic");
  assert.ok(await rows.count() > initial);
  await action("mel-chromatic");
  assert.equal(await rows.count(),initial);
  const cell = '[data-act="mel-cell"][data-pitch="64"]';
  await click(cell + '[data-step="2"]');
  await action("mel-note-longer");
  await click(cell + '[data-step="22"]');
  assert.equal(await page.locator(".mel-note-body").count(),2);
  assert.ok(await page.isVisible(".mel-inspector--active .mel-stability-pill"));
  await shot("inspector",".mel-inspector--active");
  await action("mel-undo");
  assert.equal(await page.locator(".mel-note-body").count(),1);
  await action("mel-redo");
  assert.equal(await page.locator(".mel-note-body").count(),2);
  await click('[data-act="mel-vis-mode"][data-mode="guitar"]');
  assert.equal(await page.locator(".mel-guitar-string").count(),6);
  await shot("guitar",".mel-guitar-wrap");
  await click('[data-act="mel-vis-mode"][data-mode="piano"]');
  assert.ok(await page.isVisible(".mel-piano-wrap"));
  await shot("piano",".mel-piano-wrap");
  const mod = page.locator('[data-act="mel-apply-mod"][data-target-key="D"]').first();
  await mod.click();
  assert.equal(await page.inputValue("#mel-key"),"D");
  assert.match(await page.innerText(".mel-stats-card"),/D Major/i);
  assert.deepEqual(await chords.allTextContents(),["Em7","A7","Dmaj7"]);
  await shot("stats",".mel-stats-card");
  await action("mel-play");
  await signal();
  await action("mel-stop");
  await action("save");
  await page.waitForFunction(() => document.querySelector("#status").textContent.includes("Saved locally"));
  await page.reload();
  await page.waitForFunction(() => document.querySelector("#status").textContent.includes("Opened"));
  await click('[data-name="Sounds"]');
  await click('[data-category="Favorites"]');
  assert.equal(await cards.count(),1);
  await view("melody");
  assert.equal(await page.locator(".mel-note-body").count(),2);
  await action("mel-commit-studio");
  await action("mel-commit-studio");
  await view("studio");
  assert.match(await page.innerText(".timeline"),/Melody 2/);
  console.log(width, "themes, search, catalog, grid, modulation, audio and takes passed");
  await view("lessons");
  await action("lesson-open");
  const notes = await page.locator("a[href*='notes.html']").first().getAttribute("href");
  await quiz(page,"lesson");
  const reader = await ctx.newPage();
  monitor(reader);
  await reader.goto(new URL(notes,page.url()).href);
  assert.equal(await reader.getAttribute("html","data-theme"),"light");
  await toggle(reader,"dark");
  await page.waitForSelector('html[data-theme="dark"]');
  await inspect(reader,"readerDark");
  await reader.emulateMedia({media:"print"});
  assert.equal(await reader.locator("#book article:not(.enrichment-sheet)").count(), 10);
  assert.ok(await reader.isHidden(".lesson-quiz-wrap"));
  assert.equal(await reader.locator("#book h2").first().evaluate(e=>getComputedStyle(e).color),
    await reader.locator("#book article").first().evaluate(e=>getComputedStyle(e).color));
  await reader.emulateMedia({media:"screen"});
  await toggle(reader,"light");
  await inspect(reader,"readerLight");
  await quiz(reader,"reader");
  await reader.close();
  await view("ear");
  await click('[data-act="ear-mode"][data-mode="functional"]');
  for (const [mode,cadence] of [["minor","min-i-V-i"],["major","maj-I-V-I"]]) {
    await click(act("fet-mode") + '[data-mode="' + mode + '"]');
    await page.selectOption("#fet-cadence",cadence);
    assert.equal(await page.inputValue("#fet-cadence"),cadence);
    await action("fet-play-full");
    await signal();
    await shot(mode,".fet-progress");
  }
  const pad = page.locator(act("fet-answer"));
  for (const preset of ["1-4","4-7"]) {
    await click(act("fet-preset") + '[data-preset="' + preset + '"]');
    assert.equal(await pad.count(),4);
    assert.match((await pad.first().textContent()).trim(),new RegExp("^" + preset[0]));
  }
  await action("fet-toggle-degree");
  assert.equal(await pad.count(),5);
  await action("fet-toggle-common-chromatics");
  for (const degree of ["♭3","♭6","♭7"]) assert.ok((await pad.allTextContents()).some(s=>s.includes(degree)));
  await shot("custom",".fet-progress");
  let resolved = false;
  for (let i = 1; i <= 15; i++) {
    assert.equal(await page.innerText(".fet-question-count"),"Question " + i + " / 15");
    await pad.first().click();
    if (!resolved && await page.isVisible(".fet-feel-card")) {
      assert.match(await page.innerText(".fet-feel-card__kicker"),/How .+ Feels in .+ Key/i);
      await shot("missed",".fet-feel-card");
      await page.waitForFunction(() => document.querySelector("#master-meter").value < 0.001);
      await click(".fet-feel-card " + act("fet-play-resolution"));
      await signal();
      resolved = true;
    }
    await action("fet-next");
  }
  assert.ok(resolved);
  assert.match(await page.innerText(".fet-summary__score"),/\/ 15/);
  await shot("completed",".fet-summary");
  await ctx.close();
  assert.deepEqual(errors,[]);
  console.log(width, "cadences, degree selections, resolution signal and 15 questions passed");
}
try {
  for (const width of [1440,390]) await run(width);
} finally {
  await browser.close();
}
