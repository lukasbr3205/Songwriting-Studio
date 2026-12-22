import { headerAction } from "./header-actions.mjs";
// Run with Chrome against npm run preview. Uses a new, disposable profile.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
const { chromium } = createRequire(import.meta.url)("playwright-core");
const base = new URL(process.argv[2] ?? "http://127.0.0.1:4173/");
assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(base.hostname));
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--disable-audio-output"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 930 } });
  p.setDefaultTimeout(5500);
  const errors = [];
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  p.on("pageerror", (e) => errors.push(e.message));
  const click = (s) => p.locator(s).first().click();
  const act = (a) => click("[data-act=" + a + "]");
  const view = (v) => headerAction(p, "[data-view=" + v + "]");
  const signal = () =>
    p.waitForFunction(
      () => document.querySelector("#master-meter").value > 0.001,
    );
  const project = async () => {
    await click(".menu summary");
    const [d] = await Promise.all([p.waitForEvent("download"), act("export")]);
    return JSON.parse(await readFile(await d.path(), "utf8"));
  };
  const theme = async (t) => {
    assert.equal(await p.getAttribute("html", "data-theme"), t);
    const palette = await p.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue("--bg").trim());
    assert.equal(palette.toUpperCase(), t === "light" ? "#F4F3FA" : "#0C0C12");
  };
  const fits = async () =>
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      await p.getAttribute("main", "class"),
    );
  await p.goto(base.href);
  await theme("dark");
  // Audition a chord and a single note in a disposable session.
  assert.equal(await p.locator(".orbit-note").count(), 12);
  assert.equal(await p.locator(".keybed button").count(), 24);
  assert.equal(await p.locator(".keybed .voiced").count(), 4);
  await click(".orbit-play");
  await signal();
  await p.keyboard.press("Tab");
  assert.equal(await p.locator(".orbit-note:focus").getAttribute("data-pitch"), "50");
  await p.keyboard.press("ArrowRight");
  await p.keyboard.press("Enter");
  await p.waitForSelector(".orbit-note.sounding");
  await click(".keybed .root");
  await p.waitForSelector(".keybed .sounding");
  await p.keyboard.press("ArrowRight");
  assert.equal(await p.locator(".keybed button:focus").getAttribute("data-pitch"), "51");
  await click('[data-act=pick-chord][data-index="1"]');
  assert.equal(await p.textContent(".orbit-play strong"), "Gadd9");
  assert.equal(await p.textContent(".keybed-heading strong"), "Gadd9");
  await p.fill("#chord-draft", "C/E");
  assert.deepEqual(await p.locator(".keybed .voiced").evaluateAll(keys => keys.map(k => Number(k.dataset.pitch))), [52,55,60]);
  assert.equal(await p.textContent(".orbit-play strong"), "C/E");
  await p.fill("#chord-draft", "?");
  assert.equal(await p.locator(".keybed .voiced, .orbit-play").count(), 0);
  assert.match(await p.locator(".clip").first().innerText(), /Dmaj7/);
  await p.reload();
  await p.waitForSelector(".timeline");
  await headerAction(p, "#theme-toggle");
  await theme("light");
  await p.keyboard.press("Control+k");
  await p.fill("#smart-search-input", "John Mayer Gravity");
  const recipe = "[data-recipe=john-mayer-gravity]";
  await click("[data-act=ss-audition]" + recipe);
  await signal();
  await click("[data-act=ss-apply-recipe]" + recipe);
  assert.equal(await p.inputValue("[data-fx-key=amp]"), "clean-twin");
  assert.equal(await p.inputValue("[data-fx-key=compression]"), "32");
  await click("[data-name=Editor]");
  assert.equal(await p.inputValue("#instrument"), "guitar-strat-neck");
  await click(".ss-trigger-btn");
  await p.fill("#smart-search-input", "melody");
  assert.ok((await p.locator("[data-act=ss-open-lesson]").count()) > 0);
  await p.keyboard.press("Escape");
  assert.ok(await p.locator(".ss-trigger-btn:focus").count());
  await click("[data-name=Sounds]");
  assert.ok((await p.locator(".sb-card").count()) >= 91);
  await p.fill("#sound-browser-search", "felt");
  await click(".sb-card .sb-btn-audition");
  await signal();
  await act("stop");
  const before = await project();
  const section = before.tracks[0].clips[1];
  assert.ok(section.startTick > 0);
  await p.locator(".clip").nth(1).click();
  await view("melody");
  assert.deepEqual(
    await p.locator(".mel-chord-symbol").allTextContents(),
    section.chords.map((c) => c.symbol),
  );
  assert.ok(await p.locator(".mel-chord-roman").count());
  const rows = () => p.locator('[data-act=mel-cell][data-step="0"]').count();
  const count = await rows();
  await act("mel-chromatic");
  assert.ok((await rows()) > count);
  await click('[data-act=mel-cell][data-pitch="66"][data-step="0"]');
  assert.match(await p.innerText(".mel-inspector"), /In-Key Feel/i);
  assert.match(await p.innerText(".mel-inspector"), /Over /i);
  assert.equal(await p.locator('.mel-cell[tabindex="0"]').count(), 1);
  await p.locator('.mel-cell[tabindex="0"]').focus();
  await p.keyboard.press("ArrowRight");
  assert.equal(await p.getAttribute(".mel-cell:focus", "data-step"), "1");
  await act("mel-note-right");
  await click('[data-act=mel-note-dur][data-delta="1"]');
  assert.ok(await p.locator(".mel-stats-card").count());
  await click("[data-act=mel-vis-mode][data-mode=guitar]");
  assert.ok((await p.locator(".mel-guitar-cell").count()) > 60);
  await click("[data-act=mel-vis-mode][data-mode=piano]");
  assert.ok((await p.locator(".mel-piano-key").count()) > 30);
  await click(".mel-piano-key--white");
  await signal();
  await click(".mel-piano-key--black");
  await signal();
  await act("mel-play");
  await signal();
  await act("mel-loop");
  await act("mel-stop");
  await act("save");
  await p.waitForFunction(() =>
    document.querySelector("#status").textContent.includes("Saved locally"),
  );
  await p.reload();
  await p.waitForFunction(() =>
    document.querySelector("#status").textContent.includes("Opened"),
  );
  await view("melody");
  assert.equal(await p.locator(".mel-note-body").count(), 1);
  assert.deepEqual(
    await p.locator(".mel-chord-symbol").allTextContents(),
    section.chords.map((c) => c.symbol),
  );
  await act("mel-commit-studio");
  await act("mel-commit-studio");
  await view("studio");
  const after = await project();
  assert.deepEqual(after.tracks.slice(0, before.tracks.length), before.tracks);
  assert.equal(after.tracks.length, before.tracks.length + 2);
  const sent = after.tracks.at(-1).clips[0];
  assert.equal(sent.startTick, section.startTick);
  assert.equal(sent.notes[0].pitch, 66);
  assert.equal(sent.notes[0].durationTicks, sent.notes[0].tick * 3);
  await view("melody");
  await act("mel-clear");
  await act("mel-pull-studio");
  assert.equal(await p.locator(".mel-note-body").count(), 1);
  await p.selectOption("#mel-key", "F");
  await p.selectOption("#mel-mode", "major");
  await click("[data-mod=parallel-minor]");
  assert.equal(await p.inputValue("#mel-mode"), "minor");
  await click("[data-act=mel-mod-mode][data-mode=transpose]");
  await click("[data-mod=lift-whole-step]");
  await view("studio");
  const transposed = await project();
  assert.equal(transposed.tracks.at(-1).clips[0].notes[0].pitch, 68);
  assert.notEqual(
    transposed.tracks[0].clips[1].chords[0].symbol,
    section.chords[0].symbol,
  );
  assert.deepEqual(
    transposed.tracks.filter((t) => t.kind === "drum"),
    before.tracks.filter((t) => t.kind === "drum"),
  );
  p.once("dialog", (d) => d.accept());
  await act("new");
  await view("melody");
  assert.equal(await p.locator(".mel-note-body").count(), 0);
  await p.setViewportSize({ width: 390, height: 844 });
  for (const name of ["studio", "melody", "lessons", "journal", "ear"]) {
    await view(name);
    if (name === "melody") assert.ok(await p.locator("main").evaluate(el => el.scrollWidth <= el.clientWidth));
    await fits();
    await theme("light");
    await headerAction(p, "#theme-toggle");
    await theme("dark");
    await fits();
    await headerAction(p, "#theme-toggle");
    if (await p.locator("#mobile-menu-btn").getAttribute("aria-expanded") === "true") await p.keyboard.press("Escape");
  }
  await click(".ss-trigger-btn");
  await fits();
  await p.keyboard.press("Escape");
  for (const file of ["notes.html?lesson=held", "guide.html"]) {
    await p.goto(new URL(file, base).href);
    await theme("light");
    await fits();
    await headerAction(p, "#theme-toggle");
    await theme("dark");
    await fits();
    await headerAction(p, "#theme-toggle");
  }
  assert.deepEqual(errors, []);
  console.log(
    "PASS • Gravity FX and audio, search, Sounds, section timing, note edits, both visualizers, melody playback and independent takes, transposition, new project, themes and mobile layout.",
  );
} finally {
  await browser.close();
}
