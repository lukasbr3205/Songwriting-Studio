import { cpSync, mkdirSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
rmSync("dist", { recursive: true, force: true });
const result = spawnSync(
  process.execPath,
  ["node_modules/typescript/bin/tsc", "-p", "tsconfig.browser.json"],
  { stdio: "inherit" },
);
if (result.status !== 0) process.exit(result.status ?? 1);
mkdirSync("dist", { recursive: true });
cpSync("app/index.html", "dist/index.html");
cpSync("app/studio.css", "dist/studio.css");
cpSync("app/arrange.css", "dist/arrange.css");
cpSync("app/guitar.css", "dist/guitar.css");
for (const file of [
  "session-library.css",
  "rehearsal.css",
  "transfer.css",
  "pitch-coach.css",
  "daw.css",
  "mixer-seq.css",
  "lessons-enrich.css",
  "amp-rack.css",
  "take-comping.css",
  "ear-trainer.css",
  "wave7-polish.css",
  "guide.html",
  "guide.css",
  "smart-search.css",
  "sound-browser.css",
  "melody-builder.css",
  "lesson-quiz.css",
  "functional-ear.css",
  "warm-studio-theme.css",
  "design-system.css",
  "midnight.css",
]) {
  cpSync("app/" + file, "dist/" + file);
}
cpSync("app/fonts", "dist/fonts", { recursive: true });
cpSync("app/songbook.css", "dist/songbook.css");
for (const file of ["notes.html", "notes.css"]) {
  cpSync("app/" + file, "dist/" + file);
}
mkdirSync("dist/wam/sdk", { recursive: true });
cpSync("node_modules/@webaudiomodules/sdk/dist/index.js", "dist/wam/sdk/index.js");
cpSync("app/wam/modules/wam-example-template/LICENSE", "dist/wam/sdk/LICENSE");
cpSync("app/wam/modules", "dist/wam/modules", { recursive: true });
console.log("Built dist/ — serve using any static HTTP server.");
