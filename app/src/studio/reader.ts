import { initTheme } from "./theme.ts";
import { lessons } from "./lessons.ts";
import { workbook } from "./curriculum/workbook.ts";
import { getLessonEnrichment } from "./curriculum/enrich/index.ts";
import { appendReaderEnrichment } from "./lessonEnrichUi.ts";
import { getLessonQuiz } from "./curriculum/quizzes/index.ts";
import { appendReaderQuiz } from "./curriculum/quizzes/quizUi.ts";
const book = document.getElementById("book")!;
const select = document.getElementById("lesson") as HTMLSelectElement;
const slug = new URLSearchParams(location.search).get("lesson");
const lesson = lessons.find((l) => l.id === slug) ?? lessons[0];
const num = (n: number) => String(n).padStart(2, "0");
const index = num(1 + lessons.indexOf(lesson));
document.title = index + " · " + lesson.title + " | Pocket Rehearsal";
lessons.forEach((l, i) =>
  select.add(
    new Option(num(i + 1) + "  " + l.title, l.id, false, l === lesson),
  ),
);
select.onchange = () =>
  location.assign("?lesson=" + encodeURIComponent(select.value));
document.getElementById("print")!.onclick = () => window.print();
function add(parent: HTMLElement, tag: string, body: string, cls = "") {
  const el = document.createElement(tag);
  el.textContent = body;
  el.className = cls;
  parent.append(el);
  return el;
}
for (const [i, p] of workbook(lesson).entries()) {
  const sheet = add(book, "article", "");
  const running = add(sheet, "div", "", "running");
  add(running, "span", lesson.category + "   /   Lesson " + index);
  add(running, "span", num(i + 1) + "  /  10");
  add(sheet, i === 0 ? "h1" : "p", lesson.title, "lesson");
  add(sheet, "h2", p.title);
  add(sheet, "p", p.prose, "lead");
  add(sheet, "h3", p.label);
  if (p.url) {
    const link = add(sheet, "a", p.extra) as HTMLAnchorElement;
    link.href = p.url;
    link.target = "_blank";
    link.rel = "noreferrer";
  } else add(sheet, "p", p.extra);
  const table = add(sheet, "table", "");
  for (const [j, row] of p.rows.entries()) {
    const tr = add(table, "tr", "");
    for (const [k, value] of row.entries())
      add(
        tr,
        row.length > 2 ? (j === 0 ? "th" : "td") : k === 0 ? "th" : "td",
        value,
      );
  }
  const journal = add(sheet, "div", "", "journal");
  add(journal, "strong", p.prompt);
  add(journal, "div", "", "rule");
  add(journal, "div", "", "rule");
  add(sheet, "small", "Pocket Rehearsal    /    " + lesson.level);
}
const enrichment = getLessonEnrichment(lesson.id);
if (enrichment) appendReaderEnrichment(book, enrichment, lesson.id);
const quizQuestions = getLessonQuiz(lesson.id);
if (quizQuestions.length > 0) appendReaderQuiz(book, lesson.id, lesson.title, quizQuestions);

initTheme();
