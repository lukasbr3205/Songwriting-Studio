# Working together in Pocket Rehearsal

Coordinate Claude, Gemini, Codex and human contributors through [the GitHub repository](https://github.com/lukasbr3205/Songwriting-Studio). While [PR #6](https://github.com/lukasbr3205/Songwriting-Studio/pull/6) is open, `feat/pocket-studio` is the integration branch. PR #6 proposes those changes to `feat/studio-workspace`. If it has merged, start from the branch containing the merged changes and update the PR target accordingly.

### Working on Wave 7

For Wave 7 specifically, use `origin/feat/gemini-wave-7` for both the base and the PR target for follow-up work. It builds on [PR #7](https://github.com/lukasbr3205/Songwriting-Studio/pull/7) and includes the earlier PR #6 work. Start a new topic branch and record the full base SHA. See [Wave 7](WAVE-7.md) for the browser tests. The example below covers changes to the earlier integration branch.

## Start a focused change

1. Check the live PR and open issues. Claim one task, list the files you expect to change and name the test that will demonstrate success. Each parallel contributor should use a separate checkout and branch.
2. In a clean clone, choose a unique branch name such as `gemini/piano-velocity`, `claude/vocal-exercise` or `codex/clip-trim`. Record the full starting SHA for the handoff.

```sh
git fetch origin
git rev-parse origin/feat/pocket-studio
git switch --no-track -c gemini/piano-velocity origin/feat/pocket-studio
npm ci
```

3. Agree on one editor for shared surfaces such as `app/src/studio/main.ts`, `app/index.html`, `app/studio.css`, the project schema and build scripts. Other contributors can implement independent modules and tests, then provide their import, call signature and expected UI behavior to that editor.

| Area | Primary files under `app/src/` | Preserve |
| --- | --- | --- |
| Timing and recording | `audio/`, `studio/recording.ts` | Audio-clock scheduling and local audio references |
| Arrangement and theory | `studio/arrange.ts`, `studio/roll.ts`, `theory/`, `studio/guitar.ts` | Integer ticks, chord spelling and editable clips |
| Lessons and notes | `studio/lessons.ts`, `studio/curriculum/`, `studio/reader.ts` | Stable lesson IDs, chapter links and workbook alignment |
| Persistence | `storage/`, `studio/songbook.ts` | Old project imports and notebook recovery |

## Verify and hand off

Use Node 24. Commit only the intended files on your branch before synchronizing. Fetch again before review. If the integration branch advanced, merge the new commits into your topic branch, resolve any overlap with the file owner and repeat the checks. Never force-push.

```sh
git fetch origin
git merge origin/feat/pocket-studio
npm run check
npm run build
npm run preview
```

Visit [the local build](http://127.0.0.1:4173/) in an isolated browser profile. Exercise your change and save and reopen a disposable project. For the automated Chrome smoke test, run these commands in another terminal with Chrome installed.

```sh
npm install --no-save --package-lock=false playwright-core
node scripts/browser-smoke.mjs
```

For lessons, run `node --experimental-strip-types scripts/verify-lessons.mjs` with network access. Open the affected lesson, check its video cue and print-preview the ten pages.

Review `git status --short`, stage only your files and inspect `git diff --cached`. Commit any remaining changes and run `git push -u origin HEAD`. Open a PR **targeting `feat/pocket-studio`** and link PR #6. Include the base SHA, affected files, test results, manual checks and any limitations. Leave integration and deployment to the designated maintainer.

If an assistant has read-only access, return a reviewed patch against the recorded SHA and the same verification notes to the maintainer. A collaborator can generate the patch with `git diff origin/feat/pocket-studio...HEAD` after committing and syncing. Use synthetic test data. Keep credentials, browser profiles, local project exports, lyrics, recordings and private chat links out of Git, shared prompts and screenshots.
