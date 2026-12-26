# Working together in Pocket Rehearsal

Coordinate Claude, Gemini, Codex and human contributors through [the GitHub repository](https://github.com/lukasbr3205/Songwriting-Studio). Start with [AGENTS.md](../AGENTS.md). Check the live PRs, including [the earlier studio PR #6](https://github.com/lukasbr3205/Songwriting-Studio/pull/6), and verify the current integration head against the [handoff](status.md) before choosing a base.

The examples for [the updated studio](UI-REVIEW.md) use [CP09 PR #17](https://github.com/lukasbr3205/Songwriting-Studio/pull/17). Substitute the verified branch throughout if it has changed. [Instruments and vocals](INSTRUMENTS-AND-VOCALS.md) builds on [PR #16](https://github.com/lukasbr3205/Songwriting-Studio/pull/16) at `999eab1a575ca40db442915e5a0d3890ba2a0392` and the earlier stacked PRs. Keep their review order intact.

## Start a focused change

1. Check the live PR and open issues. Claim one task, list the files you expect to change and name the test that will demonstrate success. Each parallel contributor should use a separate checkout and branch.
2. For docs alone, skip dependency installation and app checks. Validate changed links, paths and the Markdown diff. In a clean clone, choose a unique branch name such as `gemini/piano-velocity`, `claude/vocal-exercise` or `codex/clip-trim`. Record the full starting SHA for the handoff.

```sh
git fetch origin
git rev-parse origin/feat/plugin-instruments-vocals
git switch --no-track -c gemini/piano-velocity origin/feat/plugin-instruments-vocals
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
git merge origin/feat/plugin-instruments-vocals
npm run check
npm run build
npm run preview
```

Visit [the local build](http://127.0.0.1:4173/) in an isolated browser profile. Exercise your change and save and reopen a disposable project. For the automated Chrome smoke test, run these commands in another terminal with Chrome installed.

```sh
node scripts/browser-smoke.mjs
node scripts/browser-sessions.mjs
node scripts/browser-waves.mjs
node scripts/browser-plugins-wave01.mjs
node scripts/browser-rig.mjs
node scripts/browser-education.mjs
node app/tests/browser-catalog.mjs
```

For lessons, run `node --experimental-strip-types scripts/verify-lessons.mjs` with network access. Open the affected lesson, check its video cue and print-preview the ten pages.

Refresh [status](status.md) before the final commit. Review `git status --short`, stage only your files and inspect `git diff --cached`. Commit any remaining changes and run `git push -u origin HEAD`. Open a PR against the verified base (`feat/plugin-instruments-vocals` for CP09) and link the preceding plugin PR. Include the base SHA, affected files, test results, manual checks and any limitations. Leave integration and deployment to the designated maintainer.

If an assistant has read-only access, return a reviewed patch against the recorded SHA and the same verification notes to the maintainer. A collaborator can generate the patch with `git diff --binary --full-index origin/feat/plugin-instruments-vocals...HEAD` after committing and syncing. Use synthetic test data. Keep credentials, browser profiles, local project exports, lyrics, recordings and private chat links out of Git, shared prompts and screenshots.
