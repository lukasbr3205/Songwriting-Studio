import {
  PPQ,
  type MidiClip,
  type Track,
  type Note,
  type Mode,
} from "../storage/project.ts";
import { pitchClass } from "../theory/chords.ts";
import { WebAudioSink } from "../audio/webAudioSink.ts";
import { editNote } from "./arrange.ts";
import { toggleNote } from "./editing.ts";

type Grid = {
  step: number;
  snapStep?: number;
  page: number;
  octave: number;
  velocity: number;
  length: number;
  key?: string;
  mode?: Mode;
};
type Editor = Grid & { clip: MidiClip; track: Track };
const pitches = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
];
const pitchName = (n: number) => pitches[n % 12] + (Math.floor(n / 12) - 1);
const kit: [number, string][] = [
  [36, "Kick"],
  [38, "Snare"],
  [42, "Closed hat"],
  [46, "Open hat"],
  [49, "Crash"],
  [45, "Tom"],
];
const options = (choices: [number, string][], selected: number) =>
  choices
    .map(
      ([v, name]) =>
        `<option value="${v}" ${selected === v ? "selected" : ""}>${name}</option>`,
    )
    .join("");

export function renderRoll({
  step,
  page,
  octave,
  velocity,
  length,
  clip: c,
  track,
  key,
  mode,
}: Editor) {
  const drums = track.kind === "drum";
  let rootPc = -1;
  let scalePcs: Set<number> | undefined;
  if (!drums && key) {
    try {
      rootPc = pitchClass(key);
      const intervals = mode === "minor" ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
      scalePcs = new Set(intervals.map((iv) => (rootPc + iv) % 12));
    } catch {
      scalePcs = undefined;
    }
  }
  const rows = drums
    ? kit
    : Array.from({ length: 24 }, (_, i) => {
        const p = (octave + 1) * 12 + 23 - i;
        return [p, pitchName(p)] as [number, string];
      }).filter(([p]) => p <= 127);
  const pages = Math.ceil(c.lengthTicks / (step * 16));
  const first = page * 16;
  // Bucket notes once per page. An off-grid onset keeps its exact stored tick.
  const starts = new Map<string, number>(),
    tails = new Map<string, number>();
  c.notes.forEach((n, i) => {
    const a = Math.floor(n.tick / step),
      last = Math.floor((n.tick + n.durationTicks - 1) / step);
    if (a >= first && a < first + 16) starts.set(n.pitch + ":" + a, i);
    for (let j = Math.max(first, a + 1); j <= Math.min(first + 15, last); j++)
      tails.set(n.pitch + ":" + j, i);
  });
  let cells =
    '<span class="pitch">Audition</span>' +
    Array.from(
      { length: 16 },
      (_, i) => '<span class="stepnum">' + (first + i + 1) + "</span>",
    ).join("");
  for (const [pitch, name] of rows) {
    const pc = pitch % 12;
    const scaleCls = scalePcs
      ? pc === rootPc
        ? " scale-root"
        : scalePcs.has(pc)
          ? " in-scale"
          : " out-scale"
      : "";
    cells += `<button class="pitch${scaleCls}" data-audition="${pitch}" aria-label="Audition ${name}">${name}</button>`;
    for (let i = 0; i < 16; i++) {
      const pos = first + i,
        tick = pos * step,
        key = pitch + ":" + pos;
      const onset = starts.get(key),
        index = onset ?? tails.get(key),
        note = index === undefined ? undefined : c.notes[index];
      const tail = note && note.tick + note.durationTicks <= tick + step;
      const label =
        name +
        " step " +
        (pos + 1) +
        (note
          ? (onset === undefined ? " held" : " on") +
            ", velocity " +
            note.velocity +
            ", start tick " +
            note.tick
          : " off");
      cells += `<button tabindex="${pitch === rows[0][0] && i === 0 ? 0 : -1}" data-cell data-pitch="${pitch}" data-tick="${tick}" ${note ? 'data-note="' + index + '" style="--velocity:' + Math.round((note.velocity / 127) * 100) + '%"' : ""}
        class="${note ? "on " : ""}${tick % PPQ === 0 ? "beat" : ""}${scaleCls}" aria-label="${label}" title="${label}" aria-pressed="${!!note}" ${tick >= c.lengthTicks ? "disabled" : ""}>
        ${onset !== undefined ? "●" : note ? "━" : ""}${tail ? '<span class="handle" aria-hidden="true"></span>' : ""}</button>`;
    }
  }
  return `<div class="inline">
    <label>Grid <select id="grid">${options(
      [
        [60, "1/32"],
        [120, "1/16"],
        [160, "1/8T"],
        [240, "1/8"],
        [480, "1/4"],
      ],
      step,
    )}</select></label>
    ${
      drums
        ? '<label>Swing <select id="swing">' +
          options(
            [
              [50, "Straight"],
              [54, "54%"],
              [58, "58%"],
              [62, "62%"],
              [67, "67%"],
            ],
            58,
          ) +
          '</select></label><button data-act="swing" title="Quantize all hits to swung sixteenths">Apply to 16ths</button>'
        : '<label>Octave <select id="octave">' +
          options(
            Array.from({ length: 10 }, (_, i) => [i - 1, String(i - 1)]),
            octave,
          ) +
          "</select></label>"
    }
    <label>Length <select id="note-length">${options(
      [1, 2, 4, 8].map((n) => [n, n + " step" + (n === 1 ? "" : "s")]),
      length,
    )}</select></label>
    <label>Velocity <input id="velocity" type="number" min="1" max="127" value="${velocity}"></label>
    <button data-act="page" aria-label="Previous steps" data-amount="-1" ${page === 0 ? "disabled" : ""}>‹</button>
    <span class="tag">${page + 1} / ${pages}</span>
    <button data-act="page" aria-label="Next steps" data-amount="1" ${page === pages - 1 ? "disabled" : ""}>›</button>
  </div>
  <div class="daw-toolbar" role="toolbar" aria-label="MIDI tools">
    <div class="daw-toolbar-group">
      <button type="button" class="daw-quantize-btn" data-act="quantize" title="Snap notes to current grid">Quantize</button>
      <button type="button" class="daw-humanize-btn" data-act="humanize" title="Add subtle groove and velocity variation">Humanize</button>
    </div>
    ${
      drums
        ? ""
        : `<div class="daw-toolbar-group daw-transpose-group" aria-label="Transpose notes">
      <span class="daw-toolbar-label">Transpose</span>
      <button type="button" class="daw-transpose-btn" data-act="midi-transpose" data-amount="-12" title="Down one octave">−8va</button>
      <button type="button" class="daw-transpose-btn" data-act="midi-transpose" data-amount="-1" title="Down one semitone">−1</button>
      <button type="button" class="daw-transpose-btn" data-act="midi-transpose" data-amount="1" title="Up one semitone">+1</button>
      <button type="button" class="daw-transpose-btn" data-act="midi-transpose" data-amount="12" title="Up one octave">+8va</button>
    </div>`
    }
  </div>
  <p class="meter-note">${c.notes.length} notes · Click to toggle, drag to move or drag the end to resize. Shift-click to set velocity.</p>
  <div class="roll-wrap"><div class="roll" style="grid-template-columns:92px repeat(16,minmax(24px,1fr))">${cells}</div></div>
  <details><summary>Keyboard editing</summary>Arrow keys move focus. Enter toggles a note. Shift+Enter applies velocity. Alt+arrows move a note. Alt+Shift+left or right resizes it. Use a finer grid to separate nearby notes.</details>`;
}

let auditionSink: WebAudioSink | undefined;
async function audition(t: Track, pitch: number, velocity: number) {
  const out = (auditionSink ??= new WebAudioSink(new AudioContext()));
  await out.resume();
  out.schedule(
    {
      kind: "note",
      trackId: t.id,
      instrument: t.instrument,
      drum: t.kind === "drum",
      tick: 0,
      durationTicks: PPQ,
      pitch,
      velocity,
      gainDb: Math.min(-6, t.gainDb),
      pan: t.pan,
    },
    out.now(),
    0.32,
  );
}

export function bindRoll(
  current: () => Editor | undefined,
  commit: (c: MidiClip, message: string) => void,
  fail: (error: unknown) => void,
) {
  function focus(pitch: number, tick: number) {
    document
      .querySelector<HTMLButtonElement>(
        `[data-cell][data-pitch="${pitch}"][data-tick="${tick}"]`,
      )
      ?.focus({ preventScroll: true });
  }
  function write(
    s: Editor,
    next: MidiClip,
    message: string,
    pitch: number,
    tick: number,
    vel?: number,
  ) {
    const wrap = document.querySelector(".roll-wrap");
    const top = wrap?.scrollTop ?? 0,
      left = wrap?.scrollLeft ?? 0;
    commit(next, message);
    const updated = document.querySelector(".roll-wrap");
    if (updated) {
      updated.scrollLeft = left;
      updated.scrollTop = top;
    }
    focus(pitch, Math.floor(tick / s.step) * s.step);
    if (vel !== undefined) void audition(s.track, pitch, vel).catch(fail);
  }
  function modify(s: Editor, index: number, changes: Partial<Note>) {
    const next = editNote(s.clip, index, changes);
    const n = { ...s.clip.notes[index], ...changes };
    write(s, next, "Updated note", n.pitch, n.tick, n.velocity);
  }

  let suppress = false;
  document.addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLElement>(
      "[data-cell],[data-audition]",
    );
    const s = current();
    if (!b || !s || suppress) return;
    if (b.dataset.audition !== undefined) {
      void audition(s.track, +b.dataset.audition, s.velocity).catch(fail);
      return;
    }
    const pitch = Number(b.dataset.pitch),
      tick = Number(b.dataset.tick),
      i = Number(b.dataset.note);
    const n = s.clip.notes[i];
    try {
      if (n && e.shiftKey) {
        modify(s, i, { velocity: s.velocity });
        return;
      }
      const next = n
        ? { ...s.clip, notes: s.clip.notes.filter((_, index) => index !== i) }
        : toggleNote(
            s.clip,
            pitch,
            tick,
            Math.min(s.length * s.step, s.clip.lengthTicks - tick),
            s.velocity,
          );
      write(
        s,
        next,
        n ? "Removed note" : "Added note",
        pitch,
        tick,
        n ? undefined : s.velocity,
      );
    } catch (err) {
      fail(err);
    }
  });

  document.addEventListener("keydown", (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>("[data-cell]");
    const s = current();
    if (!s || !b || !e.key.startsWith("Arrow")) return;
    e.preventDefault();
    const dx = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
    const dy = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
    const cells = Array.from(
      document.querySelectorAll<HTMLButtonElement>("[data-cell]"),
    );
    const index = cells.indexOf(b),
      dest = cells[index + dy * 16 + dx];
    const i = Number(b.dataset.note),
      n = s.clip.notes[i];
    try {
      if (e.altKey && n && e.shiftKey && dx)
        modify(s, i, { durationTicks: n.durationTicks + dx * s.step });
      else if (
        dest &&
        !dest.disabled &&
        Math.floor(index / 16) + dy === Math.floor((index + dy * 16 + dx) / 16)
      ) {
        if (e.altKey && n)
          modify(s, i, {
            pitch: Number(dest.dataset.pitch),
            tick: n.tick + dx * s.step,
          });
        else dest.focus();
      }
    } catch (err) {
      fail(err);
    }
  });

  document.addEventListener("pointerdown", (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>(
      "[data-note][data-cell]",
    );
    const s = current();
    if (!b || !s || e.button !== 0 || !e.isPrimary) return;
    const i = Number(b.dataset.note),
      n = s.clip.notes[i];
    const resize = (e.target as Element).closest(".handle");
    let target: HTMLButtonElement | null = null;
    b.setPointerCapture(e.pointerId);
    function move(ev: PointerEvent) {
      if (
        Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 4 &&
        !target
      )
        return;
      target?.classList.remove("is-target");
      target =
        document
          .elementFromPoint(ev.clientX, ev.clientY)
          ?.closest<HTMLButtonElement>("[data-cell]:enabled") ?? null;
      target?.classList.add("is-target");
    }
    b.onpointermove = move;
    b.onlostpointercapture = () => {
      b.onpointermove = b.onpointerup = b.onlostpointercapture = null;
      target?.classList.remove("is-target");
    };
    b.onpointerup = (ev) => {
      if (Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 4)
        return;
      suppress = true;
      setTimeout(() => {
        suppress = false;
      }, 0);
      move(ev);
      if (!target || s.clip !== current()?.clip) return;
      const tick = Number(target.dataset.tick),
        pitch = Number(target.dataset.pitch);
      try {
        if (resize)
          modify(s, i, {
            durationTicks: Math.min(s.clip.lengthTicks, tick + s.step) - n.tick,
          });
        else
          modify(s, i, { pitch, tick: n.tick + tick - Number(b.dataset.tick) });
      } catch (err) {
        fail(err);
      }
    };
  });
}
if (typeof document !== "undefined")
  document.addEventListener("focusin", (e) => {
    const cell = (e.target as HTMLElement).closest<HTMLButtonElement>(
      "[data-cell]",
    );
    if (!cell) return;
    document
      .querySelectorAll<HTMLButtonElement>('[data-cell][tabindex="0"]')
      .forEach((b) => (b.tabIndex = -1));
    cell.tabIndex = 0;
  });
