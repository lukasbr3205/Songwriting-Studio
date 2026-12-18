import {
  sessions,
  type SessionVideo,
  type SessionCategory,
} from "./curriculum/sessions.ts";
import { lessons } from "./lessons.ts";
import { icon } from "./icons.ts";

export function videoTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  return (
    (minutes >= 60
      ? Math.floor(minutes / 60) + ":" + String(minutes % 60).padStart(2, "0")
      : String(minutes)) +
    ":" +
    String(seconds % 60).padStart(2, "0")
  );
}
type Filter = "All" | SessionCategory;
const filters: Filter[] = ["All", "Songwriting", "Studio recording"];
export function matchingSessions(filter: Filter, query: string) {
  const words = query.trim().toLowerCase().split(/\s+/);
  return sessions.filter((v) => {
    if (filter !== "All" && v.category !== filter) return false;
    const haystack = [
      v.topic,
      v.category,
      v.title,
      v.teacher,
      v.listen,
      v.practice,
    ]
      .join(" ")
      .toLowerCase();
    return words.every((w) => haystack.includes(w));
  });
}

export type LessonLibraryMode = "guided" | "sessions" | "theory";

export function lessonSwitcher(active: boolean | LessonLibraryMode) {
  const mode: LessonLibraryMode =
    typeof active === "boolean" ? (active ? "sessions" : "guided") : active;
  return `<div class="lesson-modes" role="group" aria-label="Lesson library">
   <button data-act="lesson-mode" data-mode="guided" aria-pressed="${mode === "guided"}">${icon("learn")} Guided lessons</button>
   <button data-act="lesson-mode" data-mode="sessions" aria-pressed="${mode === "sessions"}">${icon("play")} Session videos <span>${sessions.length}</span></button>
   <button data-act="lesson-mode" data-mode="theory" aria-pressed="${mode === "theory"}">${icon("book")} Theory Runthrough <span>12</span></button>
 </div>`;
}

const sessionKey = (id: string) => "pr-session-v1:" + id;
export class SessionLibrary {
  private filter: Filter = "All";
  private query = "";
  private current = sessions[0].id;
  private records = new Map<string, { watched: boolean; notes: string }>();
  private scroll = 0;
  private unavailable = false;
  constructor() {
    for (const video of sessions) {
      let watched = false,
        notes = "";
      try {
        const raw = JSON.parse(
          localStorage.getItem(sessionKey(video.id)) ?? "null",
        );
        watched = raw?.watched === true;
        if (typeof raw?.notes === "string") notes = raw.notes.slice(0, 4000);
      } catch {
        this.unavailable = true;
      }
      this.records.set(video.id, { watched, notes });
    }
  }
  openSession(id: string) {
    if (sessions.some((v) => v.id === id)) {
      this.current = id;
      this.filter = "All";
      this.query = "";
    }
  }
  private save(id: string) {
    try {
      localStorage.setItem(
        sessionKey(id),
        JSON.stringify(this.records.get(id)),
      );
      this.unavailable = false;
    } catch {
      this.unavailable = true;
    }
  }
  mount(root: HTMLElement) {
    root.innerHTML = `<div class="session-tools">
       <div class="session-filters" role="group" aria-label="Session type">${filters.map((f) => `<button type="button" aria-pressed="${this.filter === f}">${f}</button>`).join("")}</div>
       <input type="search" aria-label="Search sessions" placeholder="Search artists or techniques" maxlength="100">
    </div>
    <div class="session-browser">
      <section class="session-picker" aria-label="Choose a session">
        <div class="session-count" role="status"></div>
        <div class="session-list"></div>
        <select aria-label="Choose session"></select>
      </section>
      <section class="session-detail" aria-label="Session details"></section>
    </div>`;
    const input = root.querySelector("input")!;
    const list = root.querySelector<HTMLElement>(".session-list")!;
    const picker = root.querySelector("select")!;
    const detail = root.querySelector<HTMLElement>(".session-detail")!;
    const count = root.querySelector<HTMLElement>(".session-count")!;
    const buttons = root.querySelectorAll<HTMLButtonElement>(
      ".session-filters button",
    );
    input.value = this.query;
    const choose = (id: string) => {
      this.current = id;
      this.scroll = list.scrollTop;
      refresh();
      if (picker.offsetWidth === 0)
        list
          .querySelector<HTMLButtonElement>('[aria-current="true"]')
          ?.focus({ preventScroll: true });
    };
    const refresh = () => {
      const visible = matchingSessions(this.filter, this.query);
      const current = visible.find((v) => v.id === this.current) ?? visible[0];
      const watched = sessions.filter(
        (v) => this.records.get(v.id)?.watched,
      ).length;
      count.textContent =
        visible.length +
        " shown · " +
        watched +
        " of " +
        sessions.length +
        " watched";
      list.replaceChildren();
      picker.replaceChildren();
      picker.hidden = list.hidden = !current;
      if (!current) {
        detail.innerHTML =
          "<h2>No sessions found</h2><p>Try a different artist or instrument.</p><button>Clear filters</button>";
        detail.querySelector("button")!.onclick = () => {
          input.value = "";
          this.query = "";
          buttons[0].click();
          input.focus();
        };
        return;
      }
      this.current = current.id;
      visible.forEach((v) => {
        const active = v.id === this.current;
        const done = this.records.get(v.id)!.watched;
        const row = document.createElement("button");
        row.className = "session-choice";
        row.dataset.video = v.id;
        if (active) row.setAttribute("aria-current", "true");
        row.innerHTML = `<span class="session-icon">${done ? "✓" : icon(v.category === "Songwriting" ? "guitar" : "mixer")}</span>
          <span><strong></strong><small></small></span><time></time>`;
        row.querySelector("strong")!.textContent = v.topic.split(" · ")[0];
        row.querySelector("small")!.textContent = v.topic.split(" · ")[1];
        row.querySelector("time")!.textContent = videoTime(v.seconds);
        row.setAttribute(
          "aria-label",
          v.topic + ", " + videoTime(v.seconds) + (done ? ", watched" : ""),
        );
        row.onclick = () => choose(v.id);
        list.append(row);
        picker.add(
          new Option((done ? "✓ " : "") + v.topic, v.id, false, active),
        );
      });
      list.scrollTop = this.scroll;
      const active = list.querySelector<HTMLElement>('[aria-current="true"]')!;
      if (
        active.offsetTop < list.scrollTop ||
        active.offsetTop + active.offsetHeight >
          list.scrollTop + list.clientHeight
      )
        list.scrollTop = active.offsetTop;
      this.showDetail(current, detail, () => {
        this.scroll = list.scrollTop;
        refresh();
        detail
          .querySelector<HTMLButtonElement>(".session-watched")
          ?.focus({ preventScroll: true });
      });
    };
    buttons.forEach(
      (btn, i) =>
        (btn.onclick = () => {
          this.filter = filters[i];
          this.scroll = 0;
          buttons.forEach((b) =>
            b.setAttribute("aria-pressed", String(b === btn)),
          );
          refresh();
        }),
    );
    list.onscroll = () => {
      this.scroll = list.scrollTop;
    };
    input.oninput = () => {
      this.query = input.value;
      this.scroll = 0;
      refresh();
    };
    picker.onchange = () => choose(picker.value);
    refresh();
  }
  private showDetail(v: SessionVideo, detail: HTMLElement, redraw: () => void) {
    const record = this.records.get(v.id)!;
    const lesson = lessons.find((l) => l.id === v.lesson)!;
    detail.innerHTML = `<div class="session-lead">
      <div class="session-kicker">${v.category} <span>·</span> ${videoTime(v.seconds)}</div>
      <h2></h2><p class="session-creator"></p>
      <div class="session-actions"><a class="session-watch" href="${v.url}" target="_blank" rel="noopener noreferrer">${icon("play")} Watch on YouTube ↗</a>
        ${v.start ? `<a class="session-chapter" href="${v.url}&amp;t=${v.start}s" target="_blank" rel="noopener noreferrer">Jump to ${videoTime(v.start)} ↗</a>` : ""}
        <button class="session-watched" aria-pressed="${record.watched}">${record.watched ? "✓ Watched" : "Mark watched"}</button>
      </div></div>
      <div class="session-study"><h3>Listen for</h3><p class="session-focus"></p>
      <h3>Try it in your song</h3><p class="session-task"></p>
      <button data-act="lesson-open" class="session-lesson"></button>
      <label for="session-notes">Listening notes</label>
      <textarea id="session-notes" rows="3" maxlength="4000" placeholder="What would you try on your next take?"></textarea>
      <small class="session-state" role="status"></small></div>`;
    detail.querySelector("h2")!.textContent = v.title;
    detail.querySelector(".session-creator")!.textContent = v.teacher;
    detail.querySelector(".session-focus")!.textContent = v.listen;
    detail.querySelector(".session-task")!.textContent = v.practice;
    const related = detail.querySelector<HTMLButtonElement>(".session-lesson")!;
    related.dataset.lesson = v.lesson;
    related.textContent = "Practice · " + lesson.title + " →";
    const notes = detail.querySelector("textarea")!;
    notes.value = record.notes;
    const state = detail.querySelector(".session-state")!;
    const notice = () =>
      (state.textContent = this.unavailable
        ? "Storage unavailable. Keep a copy of your notes."
        : "Notes and watched status save in this browser.");
    notice();
    notes.oninput = () => {
      record.notes = notes.value;
      this.save(v.id);
      notice();
    };
    detail.querySelector<HTMLButtonElement>(".session-watched")!.onclick =
      () => {
        record.watched = !record.watched;
        this.save(v.id);
        redraw();
      };
  }
}
