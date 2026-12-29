import { renderStems, stemPlan, stemSize, type StemExportOptions } from "../audio/stems.ts";
import type { Project } from "../storage/project.ts";

export interface StemDialogOptions {
  loopRange?: { startTick: number; endTick: number } | null;
}

export function showStems(
  project: Project,
  prepare: (project: Project) => Promise<void>,
  save: (zip: Blob) => void,
  dialogOpts: StemDialogOptions = {},
) {
  const hasLoop = Boolean(dialogOpts.loopRange && dialogOpts.loopRange.endTick > dialogOpts.loopRange.startTick);
  let fullExceedsLimit = false;
  let stems;
  try {
    stems = stemPlan(project);
  } catch (err) {
    if (hasLoop && dialogOpts.loopRange) {
      stems = stemPlan(project, {
        rangeStartTick: dialogOpts.loopRange.startTick,
        rangeEndTick: dialogOpts.loopRange.endTick,
      });
      fullExceedsLimit = true;
    } else {
      throw err;
    }
  }
  if (!stems.length)
    throw Error("Add notes or a recording before exporting tracks.");
  const dialog = document.createElement("dialog");
  dialog.className = "stem-dialog";
  dialog.setAttribute("aria-labelledby", "stem-title");
  dialog.innerHTML = `<form>
    <small id="stem-format-badge">EXPORT · 44.1 kHz / 16-bit PCM stereo WAV</small>
    <h2 id="stem-title">Separate WAV tracks</h2>
    <p>All stems start together at the beginning of the song or loop. Parts that rest through the loop export as silent tracks.</p>
    <fieldset><legend>Choose tracks</legend>
      <div class="stem-picks">
        <button type="button" value="audible">Audible</button>
        <button type="button" value="all">All</button>
        <button type="button" value="none">None</button>
      </div>
      <div class="stem-list"></div>
      <div class="stem-options-grid">
        <label class="stem-opt">Sample rate
          <select id="stem-rate">
            <option value="44100" selected>44.1 kHz (CD / DAW)</option>
            <option value="48000">48 kHz (Video / Pro)</option>
          </select>
        </label>
        <label class="stem-opt">Range
          <select id="stem-range">
            ${fullExceedsLimit ? `<option value="full" disabled>Full song (over 10 min)</option>` : `<option value="full" selected>Full song</option>`}
            ${hasLoop ? `<option value="loop"${fullExceedsLimit ? " selected" : ""}>Loop region</option>` : ""}
          </select>
        </label>
        <label class="stem-opt">Tail length
          <select id="stem-tail">
            <option value="0">0 s (tight)</option>
            <option value="2" selected>2 s (standard)</option>
            <option value="4">4 s (reverb/delay)</option>
            <option value="6">6 s (long tails)</option>
          </select>
        </label>
      </div>
      <label class="stem-fx"><input type="checkbox" id="stem-fx" checked>Include track effects (processed stems)</label>
      <label class="stem-fx"><input type="checkbox" id="stem-returns">Include shared Room &amp; Delay returns</label>
    </fieldset>
    <p class="stem-hint" id="stem-summing-note">Processed stems include each track's insert FX. Uncheck effects for <strong>Dry Linear Stems</strong> (bypasses nonlinear master limiting &amp; shared returns so stems sum cleanly). Nonlinear master compression and shared returns prevent processed stems from summing identically to the stereo mix.</p>
    <details class="stem-import-guide">
      <summary>How to import aligned WAV + Standard MIDI into another DAW</summary>
      <ol>
        <li>Export this WAV ZIP and, if you want editable MIDI parts, export <strong>MIDI (.mid)</strong> from the same menu.</li>
        <li>Create a new session in Logic, Reaper, Ableton, or GarageBand at the same tempo and sample rate (note: this exports standard WAV + MIDI files, not a native GarageBand project bundle).</li>
        <li>Place full-song WAVs and MIDI at bar 1. Place loop WAVs at the original loop start when combining them with full-song MIDI.</li>
      </ol>
    </details>
    <progress hidden></progress>
    <p class="stem-message" role="status"></p>
    <div class="stem-actions"><button type="button" id="stem-close">Cancel</button><button class="primary" type="submit">Download ZIP</button></div>
  </form>`;
  const form = dialog.querySelector("form")!;
  const fields = form.querySelector("fieldset")!;
  const list = form.querySelector(".stem-list")!;
  const message = form.querySelector(".stem-message")!;
  const progress = form.querySelector("progress")!;
  const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const cancel = form.querySelector<HTMLButtonElement>("#stem-close")!;
  const fx = form.querySelector<HTMLInputElement>("#stem-fx")!;
  const returnsBox = form.querySelector<HTMLInputElement>("#stem-returns")!;
  const rateSel = form.querySelector<HTMLSelectElement>("#stem-rate")!;
  const rangeSel = form.querySelector<HTMLSelectElement>("#stem-range")!;
  const tailSel = form.querySelector<HTMLSelectElement>("#stem-tail")!;
  const badge = form.querySelector<HTMLElement>("#stem-format-badge")!;

  const boxes = stems.map(({ track, filename, selected }) => {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.checked = selected;
    const part = document.createElement("span");
    part.textContent = filename;
    const type = document.createElement("small");
    type.textContent = track.kind;
    label.append(input, part, type);
    list.append(label);
    return input;
  });

  const selection = () => stems.filter((_, i) => boxes[i].checked);

  const currentExportOptions = (): StemExportOptions => {
    const sampleRate = rateSel.value === "48000" ? 48000 : 44100;
    const tailSeconds = Math.max(0, Math.min(12, Number(tailSel.value) || 0));
    const useLoop = rangeSel.value === "loop" && hasLoop && dialogOpts.loopRange;
    return {
      sampleRate,
      tailSeconds,
      ...(useLoop ? { rangeStartTick: dialogOpts.loopRange!.startTick, rangeEndTick: dialogOpts.loopRange!.endTick } : {}),
      includeReturns: fx.checked && returnsBox.checked,
      bypassMasterNonlinear: !fx.checked,
    };
  };

  function update() {
    returnsBox.disabled = !fx.checked;
    if (!fx.checked) returnsBox.checked = false;
    const opts = currentExportOptions();
    badge.textContent = `EXPORT · ${opts.sampleRate === 48000 ? "48 kHz" : "44.1 kHz"} / 16-bit PCM stereo WAV`;
    let bytes;
    try {
      bytes = stemSize(project, opts);
    } catch (e) {
      submit.disabled = true;
      message.textContent = e instanceof Error ? e.message : String(e);
      return;
    }
    const n = selection().length;
    const size = (bytes * n) / (1024 * 1024);
    submit.disabled = !n || size > 512;
    message.textContent =
      size > 512
        ? "Choose fewer tracks to stay under 512 MiB."
        : n
          ? `${n} of ${stems.length} tracks · about ${size.toFixed(1)} MiB (${fx.checked ? "Processed" : "Dry linear"})`
          : "Choose at least one track.";
  }

  fields.onchange = update;
  for (const pick of fields.querySelectorAll("button")) {
    pick.onclick = () => {
      boxes.forEach(
        (box, i) =>
          (box.checked =
            pick.value === "all" ||
            (pick.value === "audible" && stems[i].selected)),
      );
      update();
    };
  }

  const rawOpener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const openerMenu = rawOpener?.closest("details.menu") ?? null;
  const isRestorable = (el: HTMLElement | null): el is HTMLElement => {
    if (!el || !el.isConnected || el === document.body || el === document.documentElement) return false;
    let cur: Element | null = el;
    while (cur) {
      const closedDetails: Element | null = cur.closest("details:not([open])");
      if (!closedDetails) break;
      if (closedDetails.querySelector(":scope > summary")?.contains(cur)) {
        cur = closedDetails.parentElement;
      } else {
        return false;
      }
    }
    if (el.hasAttribute("disabled") || el.closest("[hidden], [inert]")) return false;
    const style = getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden") return false;
    return el.getClientRects().length > 0;
  };
  const restoreFocus = () => {
    const candidates: Array<HTMLElement | null> = [
      rawOpener,
      openerMenu?.querySelector<HTMLElement>(":scope > summary") ?? null,
      document.querySelector<HTMLElement>(".file-actions details.menu > summary"),
      document.querySelector<HTMLElement>("#mobile-menu-btn"),
    ];
    for (const el of candidates) {
      if (isRestorable(el)) {
        el.focus({ preventScroll: true });
        return;
      }
    }
  };

  const controller = new AbortController();
  const { signal } = controller;
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    controller.abort();
    dialog.close();
    dialog.remove();
    restoreFocus();
  };
  cancel.onclick = close;
  dialog.oncancel = (e) => {
    e.preventDefault();
    close();
  };

  form.onsubmit = async (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    const selected = selection();
    const opts = currentExportOptions();
    fields.disabled = submit.disabled = true;
    progress.hidden = false;
    progress.max = selected.length;
    progress.value = 0;
    message.textContent = "Preparing recordings…";
    try {
      await prepare({
        ...project,
        tracks: selected.map(({ track }) => ({
          ...track,
          mute: false,
          // Each checked track is rendered in solo, even on a muted group.
          // Verify its local recordings and sampler assets under the same rules.
          solo: true,
        })),
      });
      const zip = await renderStems(
        project,
        selected,
        fx.checked,
        signal,
        (index, file) => {
          progress.value = index;
          message.textContent = `Rendering ${index + 1} of ${selected.length} · ${file}`;
        },
        undefined,
        opts,
      );
      if (!signal.aborted) {
        save(zip);
        close();
      }
    } catch (e) {
      if (signal.aborted) return;
      message.textContent = e instanceof Error ? e.message : String(e);
      progress.hidden = true;
      fields.disabled = submit.disabled = false;
    }
  };
  update();
  document.body.append(dialog);
  dialog.showModal();
}
