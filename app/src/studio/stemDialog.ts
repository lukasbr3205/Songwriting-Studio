import { renderStems, stemPlan, stemSize } from "../audio/stems.ts";
import type { Project } from "../storage/project.ts";

export function showStems(
  project: Project,
  prepare: (project: Project) => Promise<void>,
  save: (zip: Blob) => void,
) {
  const stems = stemPlan(project);
  if (!stems.length)
    throw Error("Add notes or a recording before exporting tracks.");
  const dialog = document.createElement("dialog");
  dialog.className = "stem-dialog";
  dialog.setAttribute("aria-labelledby", "stem-title");
  dialog.innerHTML = `<form>
    <small>EXPORT · 44.1 kHz / 16-bit stereo</small>
    <h2 id="stem-title">Separate WAV tracks</h2>
    <p>Unzip the files and line them up at bar 1 in GarageBand or another studio. Each starts at zero and includes the same two-second tail.</p>
    <fieldset><legend>Choose tracks</legend>
      <div class="stem-picks">
        <button type="button" value="audible">Audible</button>
        <button type="button" value="all">All</button>
        <button type="button" value="none">None</button>
      </div>
      <div class="stem-list"></div>
      <label class="stem-fx"><input type="checkbox" id="stem-fx" checked>Include track effects</label>
    </fieldset>
    <p class="stem-hint">Gain, pan and master processing stay on. Each file renders separately.</p>
    <progress hidden></progress>
    <p class="stem-message" role="status"></p>
    <div class="stem-actions"><button type="button" id="stem-close">Cancel</button><button class="primary" type="submit">Download ZIP</button></div>
  </form>`;
  const form = dialog.querySelector("form")!;
  const fields = form.querySelector("fieldset")!;
  const list = form.querySelector(".stem-list")!;
  const message = form.querySelector(".stem-message")!;
  const progress = form.querySelector("progress")!;
  const submit = form.querySelector<HTMLButtonElement>(
    'button[type="submit"]',
  )!;
  const cancel = form.querySelector<HTMLButtonElement>("#stem-close")!;
  const fx = form.querySelector<HTMLInputElement>("#stem-fx")!;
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
  const bytes = stemSize(project);
  function update() {
    const n = selection().length;
    const size = (bytes * n) / (1024 * 1024);
    submit.disabled = !n || size > 512;
    message.textContent =
      size > 512
        ? "Choose fewer tracks to stay under 512 MiB."
        : n
          ? n +
            " of " +
            stems.length +
            " tracks · about " +
            size.toFixed(1) +
            " MiB"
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
  const controller = new AbortController();
  const { signal } = controller;
  const close = () => {
    controller.abort();
    dialog.close();
    dialog.remove();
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
          solo: false,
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
