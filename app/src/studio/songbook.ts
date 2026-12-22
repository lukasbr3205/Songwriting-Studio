import { type Project, PPQ } from "../storage/project.ts";

const prompts = {
  Verse: [
    "Choose an object in the room. Write what changed about it between yesterday and today.",
    "Sing the verse on a single note. Which word needs to climb? Mark it and try the line again.",
  ],
  Chorus: [
    "Speak your title three ways. Start the chorus on the stressed syllable that asks for the longest note.",
    "Leave a full breath before the title. Compare how the same line lands without that pause.",
  ],
  Bridge: [
    "Let someone else in the story answer the chorus. What do they know that the narrator missed?",
    "Take the shortest line in your verse and stretch its rhythm over two bars. Where does the bridge turn?",
  ],
  Lyrics: [
    "Record yourself saying a sentence. Keep the stresses and rests when you set it to music.",
    "Replace one abstract word with a sound. Sing both drafts to see which carries the feeling.",
  ],
  Melody: [
    "Hum a two-beat question, then play it back on one guitar string. Note the frets and the rhythm.",
    "Sing your hook twice. Keep the pitches but move the second entrance an eighth note later.",
  ],
  Chords: [
    "Type chord symbols separated by spaces. Add a duration in beats, as in Am7:2 D9:2 Gmaj7:4.",
    "Hold your vocal melody steady. Change only the bass of the second chord using a slash chord.",
  ],
  "Title & concept": [
    "Collect three titles from things you overheard. Give each a one-sentence story and circle the surprise.",
    "Write a title that can mean two things. Give each meaning its own verse.",
  ],
  "Project notes": [
    "What do you want someone to feel at the last chord? Name one arrangement change that would help.",
    "Listen once without playing along. Mark the first moment you want to join in. What made room for you?",
  ],
  Assignment: [
    "Write down your musical choice, the alternative you tried and what your ear preferred.",
    "Return to your first take. Which detail would you still keep? Plan one experiment for tomorrow.",
  ],
};
type Kind = keyof typeof prompts;
const kinds = Object.keys(prompts) as Kind[];
interface Draft {
  title: string;
  body: string;
  kind: Kind;
}
interface Revision extends Draft {
  at: number;
}
interface Entry extends Draft {
  history: Revision[];
}
interface Notebook {
  entries: Entry[];
  cursor: number;
}
interface Session {
  project: Project;
  book: Notebook;
  query: string;
  prompt: number;
  status: string;
}
const sessions = new Map<string, Session>();
let current: Session | undefined;
let sbComposing = false;
const key = (id: string) => "pr-songbook-v2:" + id;
const blank = (kind: Kind, title: string, body = ""): Entry => ({
  kind,
  title,
  body,
  history: [],
});
const esc = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

function open(project: Project, legacy: string): Session {
  const found = sessions.get(project.id);
  if (found) {
    found.project = project;
    return found;
  }
  const entries = legacy
    ? [blank("Project notes", "Project notes", legacy)]
    : [
        blank("Verse", "Verse 1"),
        blank("Chorus", "Chorus"),
        blank("Project notes", "Project notes"),
      ];
  const saved = localStorage.getItem(key(project.id));
  const book: Notebook = saved ? JSON.parse(saved) : { entries, cursor: 0 };
  if (
    !book.entries[book.cursor] ||
    !book.entries.every(
      (e) =>
        kinds.includes(e.kind) &&
        typeof e.title === "string" &&
        typeof e.body === "string" &&
        Array.isArray(e.history),
    )
  )
    throw Error("Cannot open the stored songbook.");
  const session = {
    project,
    book,
    query: "",
    prompt: 0,
    status: "Local autosave",
  };
  sessions.set(project.id, session);
  return session;
}
/** Include the latest edit even if browser autosave ran out of space. */
export function songbookSnapshot(id: string): unknown {
  const session = sessions.get(id);
  if (session) return structuredClone(session.book);
  try {
    return JSON.parse(localStorage.getItem(key(id)) ?? "null");
  } catch {
    throw Error("Cannot read the songbook for this backup. Use File → Export project JSON for project data only.");
  }
}

export function lyricPages(project: Project, legacy: string) {
  try {
    return open(project, legacy).book.entries
      .filter(entry => ["Lyrics", "Verse", "Chorus", "Bridge"].includes(entry.kind) && entry.body.trim())
      .map(({title,body,kind})=>({title:title || kind,body}));
  } catch {
    return [];
  }
}

function persist(s: Session) {
  try {
    localStorage.setItem(key(s.project.id), JSON.stringify(s.book));
    s.status = "Saved in this browser";
    if (typeof document !== "undefined")
      document.dispatchEvent(
        new CustomEvent("songbook-saved", { detail: s.project.id }),
      );
  } catch {
    s.status = "Unsaved · Download text before leaving";
    throw Error("Songbook could not save. Download the text before leaving.");
  }
}
export function saveAssignment(
  project: Project,
  title: string,
  text: string,
): void {
  if (!text.trim())
    throw Error("Write your reflection before saving it to the songbook.");
  const legacy = JSON.parse(localStorage.getItem("pr-journal-v1") ?? "{}")?.[
    project.id
  ];
  const s = open(project, typeof legacy === "string" ? legacy : "");
  s.book.cursor = s.book.entries.push(blank("Assignment", title, text)) - 1;
  s.query = "";
  persist(s);
}
function snapshot(e: Entry): Revision {
  return { title: e.title, body: e.body, kind: e.kind, at: Date.now() };
}
function saveRevision(e: Entry) {
  const h = e.history[0];
  if (!h || h.body !== e.body || h.title !== e.title || h.kind !== e.kind)
    e.history.unshift(snapshot(e));
  e.history.length = Math.min(e.history.length, 20);
}
const time = (at: number) => new Date(at).toLocaleString();
function download(s: Session) {
  const format = (d: Draft) => "[" + d.kind + "] " + d.title + "\n" + d.body;
  const revisions = s.book.entries.flatMap((e) =>
    e.history.map((h) => time(h.at) + "\n" + format(h)),
  );
  const text = [
    s.project.name,
    ...s.book.entries.map(format),
    ...(revisions.length ? ["REVISION HISTORY", ...revisions] : []),
  ].join("\n\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([text], { type: "text/plain;charset=utf-8" }),
  );
  a.download =
    (s.project.name.replace(/[^\w-]+/g, "-").slice(0, 80) || "song") +
    "-songbook.txt";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

function list(s: Session) {
  const q = s.query.trim().toLocaleLowerCase();
  return (
    s.book.entries
      .map((e, i) =>
        [e.kind, e.title, e.body].some((v) => v.toLocaleLowerCase().includes(q))
          ? `<button data-book="select" data-index="${i}" ${s.book.cursor === i ? 'aria-current="true"' : ""}>
 <small>${esc(e.kind)}</small><strong>${esc(e.title.trim() || "Untitled")}</strong>
 </button>`
          : "",
      )
      .join("") || "<p>No matching entries.</p>"
  );
}
const options = (kind: Kind) =>
  kinds
    .map((k) => `<option ${k === kind ? "selected" : ""}>${esc(k)}</option>`)
    .join("");
function render(s: Session) {
  const { cursor, entries } = s.book,
    e = entries[cursor],
    p = s.project;
  const audio = p.tracks.filter((t) => t.kind === "audio" && t.clips.length);
  const chordClips = p.tracks
    .flatMap((t) => t.clips)
    .filter((c) => c.kind === "chord")
    .sort((a, b) => a.startTick - b.startTick);
  const wc = e.body.trim().split(/\s+/).filter(Boolean).length;
  return `
 <div class="sb-head">
  <div><small>${esc(p.name)}</small><h1>Songbook</h1></div>
  <div><small id="sb-status" role="status">${esc(s.status)}</small><button data-book="export">Download text</button></div>
 </div>
 <div class="sb-layout">
  <aside class="sb-shelf">
   <div class="sb-add"><select id="sb-kind" aria-label="New entry type">${options("Verse")}</select><button data-book="add" class="primary">+ Add</button></div>
   <input type="search" aria-label="Search songbook" id="sb-search" placeholder="Find a section or phrase" value="${esc(s.query)}">
   <div id="sb-list">${list(s)}</div>
   <div class="sb-record"><button data-act="memo">Record voice memo</button>
   ${audio.length ? `<details><summary>Audio tracks (${audio.length})</summary><ul>${audio.map((t) => "<li>" + esc(t.name) + "</li>").join("")}</ul><button data-act="studio">Listen in Studio</button></details>` : ""}
   <small>Save the project to reopen this notebook and its takes.</small></div>
  </aside>
  <section class="sb-editor" aria-label="Edit entry">
   <div class="sb-tools">
    <select id="sb-type" aria-label="Entry type">${options(e.kind)}</select>
    <button data-book="up" ${cursor === 0 ? "disabled" : ""}>Earlier</button>
    <button data-book="down" ${cursor === entries.length - 1 ? "disabled" : ""}>Later</button>
    <button data-book="remove" class="danger">Delete entry</button>
   </div>
   <input id="sb-title" aria-label="Entry title" maxlength="200" value="${esc(e.title)}" placeholder="Untitled">
   <div class="sb-prompt"><span id="sb-cue">${esc(prompts[e.kind][s.prompt])}</span><button data-book="prompt">New prompt</button></div>
   <textarea id="sb-text" aria-label="Entry text" placeholder="${e.kind === "Chords" ? "Dm7:2 G7:2 Cmaj7:4" : "Start writing…"}">${esc(e.body)}</textarea>
   ${
     e.kind === "Chords"
       ? `<div class="sb-tools"><button data-act="songbook-chords" data-symbol="${esc(e.body)}">Try in Harmony</button>
    ${
      chordClips.length
        ? `<select id="sb-clip" aria-label="Studio chords">${chordClips
            .map(
              (c, i) =>
                `<option value="${i}">Beat ${1 + c.startTick / PPQ} · ${esc(
                  c.chords
                    .map((x) => x.symbol)
                    .join(" ")
                    .slice(0, 48),
                )}</option>`,
            )
            .join("")}</select><button data-book="append">Append clip</button>`
        : ""
    }</div>`
       : ""
   }
   <div class="sb-tools">
    <small id="sb-count">${wc} words</small>
    <button data-book="checkpoint">Save version</button>
   </div>
   <details class="sb-versions"><summary>Version history (${e.history.length} of 20)</summary>
   <p>Save a version before rewriting. The newest 20 versions are kept. Restoring saves the current draft.</p>
   ${e.history.map((h, i) => `<details><summary>${esc(time(h.at))} · ${esc(h.title)}</summary><pre>${esc(h.body)}</pre><button data-book="restore" data-index="${i}">Restore this version</button></details>`).join("")}
   </details>
  </section>
 </div>`;
}
export function songbook(project: Project, legacyNotes: string): string {
  try {
    current = open(project, legacyNotes);
    return '<div id="songbook">' + render(current) + "</div>";
  } catch {
    current = undefined;
    return (
      "<h1>Songbook unavailable</h1><p>Check browser storage. Your previous notes are shown below.</p><pre>" +
      esc(legacyNotes) +
      "</pre>"
    );
  }
}

function handle(ev: Event) {
  const s = current,
    el = ev.target;
  if (!s || !(el instanceof Element) || !el.closest("#songbook")) return;
  const root = document.getElementById("songbook")!;
  const { entries, cursor } = s.book,
    e = entries[cursor];
  const note = () => {
    document.getElementById("sb-status")!.textContent = s.status;
  };
  const updateList = () => {
    document.getElementById("sb-list")!.innerHTML = list(s);
  };
  const value = (id: string) =>
    (document.getElementById(id) as HTMLSelectElement).value;
  try {
    if (ev.type === "compositionstart") {
      sbComposing = true;
      return;
    }
    if (ev.type === "compositionend") {
      sbComposing = false;
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
        if (el.id === "sb-title") e.title = el.value;
        else if (el.id === "sb-text") {
          e.body = el.value;
          const send = root.querySelector<HTMLElement>(
            '[data-act="songbook-chords"]',
          );
          if (send) send.dataset.symbol = e.body;
          document.getElementById("sb-count")!.textContent =
            e.body.trim().split(/\s+/).filter(Boolean).length + " words";
        } else return;
        updateList();
        persist(s);
        note();
      }
      return;
    }
    if (
      ev.type === "input" &&
      (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)
    ) {
      if (el.id === "sb-search") {
        s.query = el.value;
        updateList();
        return;
      }
      if (el.id === "sb-title") e.title = el.value;
      else if (el.id === "sb-text") {
        e.body = el.value;
        const send = root.querySelector<HTMLElement>(
          '[data-act="songbook-chords"]',
        );
        if (send) send.dataset.symbol = e.body;
        document.getElementById("sb-count")!.textContent =
          e.body.trim().split(/\s+/).filter(Boolean).length + " words";
      } else return;
      const composingNow =
        sbComposing || (typeof InputEvent !== "undefined" && ev instanceof InputEvent && ev.isComposing);
      if (composingNow) {
        s.status = "Composing…";
        note();
        return;
      }
      updateList();
      persist(s);
      note();
      return;
    }
    const button = el.closest<HTMLButtonElement>("button[data-book]");
    const action =
      ev.type === "click"
        ? button?.dataset.book
        : ev.type === "change" && el.id === "sb-type"
          ? "type"
          : "";
    const i = Number(button?.dataset.index);
    switch (action) {
      case "export":
        download(s);
        return;
      case "prompt":
        s.prompt = 1 - s.prompt;
        document.getElementById("sb-cue")!.textContent =
          prompts[e.kind][s.prompt];
        return;
      case "add": {
        const k = value("sb-kind") as Kind,
          n = entries.filter((x) => x.kind === k).length + 1;
        s.book.cursor =
          entries.push(blank(k, k + (n > 1 || k === "Verse" ? " " + n : ""))) -
          1;
        s.query = "";
        break;
      }
      case "type":
        e.kind = value("sb-type") as Kind;
        break;
      case "select":
        s.book.cursor = i;
        break;
      case "up":
      case "down": {
        const target = cursor + (action === "up" ? -1 : 1);
        if (!entries[target]) return;
        entries.splice(cursor, 1);
        entries.splice(target, 0, e);
        s.book.cursor = target;
        break;
      }
      case "remove":
        if (!confirm("Delete this entry and its versions?")) return;
        entries.splice(cursor, 1);
        if (!entries.length) entries.push(blank("Verse", "Verse 1"));
        s.book.cursor = Math.min(cursor, entries.length - 1);
        break;
      case "checkpoint":
        saveRevision(e);
        break;
      case "restore": {
        const h = e.history[i];
        saveRevision(e);
        e.body = h.body;
        e.kind = h.kind;
        e.title = h.title;
        break;
      }
      case "append": {
        const clip = s.project.tracks
          .flatMap((t) => t.clips)
          .filter((c) => c.kind === "chord")
          .sort((a, b) => a.startTick - b.startTick)[Number(value("sb-clip"))];
        e.body = [
          e.body,
          ...clip.chords.map((c) => c.symbol + ":" + c.durationTicks / PPQ),
        ]
          .join(" ")
          .trim();
        break;
      }
      default:
        return;
    }
    s.prompt = 0;
    try {
      persist(s);
    } finally {
      root.innerHTML = render(s);
    }
    const target =
      action === "select"
        ? "#sb-text"
        : action === "add"
          ? "#sb-title"
          : action === "type"
            ? "#sb-type"
            : action === "restore"
              ? ".sb-versions summary"
              : '[data-book="' + action + '"]';
    root.querySelector<HTMLElement>(target)?.focus({ preventScroll: true });
    if (action === "add")
      (document.getElementById("sb-title") as HTMLInputElement).select();
  } catch {
    note();
  }
}
if (typeof document !== "undefined")
  for (const name of ["input", "click", "change", "compositionstart", "compositionend"])
    document.addEventListener(name, handle);


export interface NotebookAssignmentLink {
  id: string;
  lessonId: string;
  lessonTitle: string;
  projectId: string;
  projectName: string;
  sectionLabel: string;
  lyricExcerpt: string;
  reflection: string;
  savedAt: string;
}

export function renderSongwritingNotebook(
  project: Project,
  links: readonly NotebookAssignmentLink[],
  groupBy: "project" | "lesson" = "project",
): string {
  const entries = current?.book.entries ?? [];
  const totalRevisions = entries.reduce((sum, e) => sum + e.history.length, 0);
  const memoCount = project.tracks.filter((t) => t.kind === "audio").reduce((sum, t) => sum + t.clips.length, 0);
  const titles = entries.map((e) => e.title.trim() || "Untitled");

  const groups = new Map<string, NotebookAssignmentLink[]>();
  for (const link of links) {
    const key = groupBy === "lesson" ? link.lessonTitle : link.projectName;
    const arr = groups.get(key) ?? [];
    arr.push(link);
    groups.set(key, arr);
  }

  const groupHtml =
    groups.size === 0
      ? `<p class="hint">No saved lesson assignments yet. Finish a practice reflection in Lessons and click <strong>Save to Songbook &amp; Link Project</strong> to collect your drafts here.</p>`
      : Array.from(groups.entries())
          .map(
            ([heading, items]) => `<article class="nb-group">
              <h4>${esc(heading)} <span>(${items.length})</span></h4>
              <ul>${items
                .map(
                  (it) => `<li>
                    <div>
                      <strong>${esc(groupBy === "lesson" ? it.projectName : it.lessonTitle)}</strong>
                      <small> · ${esc(it.sectionLabel)}</small>
                      ${it.reflection ? `<p>${esc(it.reflection.slice(0, 160))}</p>` : ""}
                    </div>
                    <div class="nb-item-actions">
                      <button type="button" data-act="lesson-open" data-lesson="${esc(it.lessonId)}">Return to lesson</button>
                      <button type="button" data-act="pl-open-linked" data-link-id="${esc(it.id)}">Open project</button>
                    </div>
                  </li>`,
                )
                .join("")}</ul>
            </article>`,
          )
          .join("");

  return `<section class="panel nb-overview" aria-label="Songwriting Notebook overview">
    <div class="nb-head">
      <div>
        <h2>Songwriting Notebook</h2>
        <p>Your own titles, revisions, drafts, voice memos, and saved lesson assignments — grouped for returning to unfinished work.</p>
      </div>
      <div class="nb-toggle" role="group" aria-label="Group notebook by">
        <button type="button" class="${groupBy === "project" ? "primary" : ""}" data-act="nb-group" data-group="project" aria-pressed="${groupBy === "project" ? "true" : "false"}">By project</button>
        <button type="button" class="${groupBy === "lesson" ? "primary" : ""}" data-act="nb-group" data-group="lesson" aria-pressed="${groupBy === "lesson" ? "true" : "false"}">By lesson</button>
      </div>
    </div>
    <div class="nb-stats">
      <span><strong>${entries.length}</strong> drafts in current song</span>
      <span><strong>${totalRevisions}</strong> saved revisions</span>
      <span><strong>${memoCount}</strong> audio memos / takes</span>
      <span><strong>${links.length}</strong> linked lesson assignments</span>
    </div>
    <div class="nb-titles"><strong>Current song sections:</strong> ${esc(titles.join(" · ") || "None yet")}</div>
    <div class="nb-groups">${groupHtml}</div>
    <p class="nb-scope-note"><strong>Storage note:</strong> Songbook drafts and audio takes are exported in your portable project backup; lesson progress and ear history stay local to this browser.</p>
  </section>`;
}
