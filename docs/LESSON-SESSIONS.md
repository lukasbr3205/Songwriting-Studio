# Pocket Rehearsal handoff for Gemini and Claude

Start from [feat/lesson-sessions](https://github.com/lukasbr3205/Songwriting-Studio/tree/feat/lesson-sessions) in [lukasbr3205/Songwriting-Studio](https://github.com/lukasbr3205/Songwriting-Studio). This work builds on [PR #9](https://github.com/lukasbr3205/Songwriting-Studio/pull/9) at `493abc0cd517f01a7ee263c73e47e13d0a39993b`.

## Try the new section

Choose **Lessons → Session videos** or open `/#sessions` on the running build. The 14 sessions include six songwriting videos and eight studio recording videos. Try John Mayer’s *In Repair*, the Beatles rehearsing and tracking, and Joshua Krell’s stereo acoustic guitar session. The latter has a **Jump to 5:32** shortcut for microphone placement.

Search by artist, technique or instrument. Each video has a listening prompt, an exercise and a linked guided lesson. **Back** returns to the filtered list. A separate mobile selector keeps long titles readable. Listening notes and watched flags save per video under `pr-session-v1:<video-id>` in this browser. They stay separate from project backups and lesson completion. YouTube opens in a new tab on request. The app does not load embedded videos or external thumbnails.

Other fixes include trimming search whitespace, restoring scroll and keyboard focus when returning to the catalog, showing **Review lesson** on completed lessons, and resetting the timer label when time expires.

## Continue development

Use Node 24. Fetch the latest head first. Pick a unique topic branch for each contributor, especially if editing shared files.

```sh
git fetch origin
git rev-parse origin/feat/lesson-sessions
git switch -c my-topic --no-track origin/feat/lesson-sessions
npm ci
npm run check
npm run build
node --experimental-strip-types scripts/verify-lessons.mjs
npm install --no-save --package-lock=false playwright-core
npm run preview
```

With Chrome installed, run `node scripts/browser-sessions.mjs` and `node scripts/browser-smoke.mjs` in a second terminal. See [Wave 8 checks](WAVE-8.md) for recording, backup, rehearsal and guitar tests.

- Edit `app/src/studio/curriculum/sessions.ts` for session metadata, prompts and lesson IDs. Keep existing video IDs stable. Use the exact YouTube title, channel and duration. Use zero for the beginning or a documented chapter start in seconds.
- Edit `app/src/studio/sessionLibrary.ts` and `app/session-library.css` for the session interface. The lesson navigation and timer live in `app/src/studio/main.ts`. Coordinate changes to this shared file.
- The verification script checks public YouTube metadata, durations and chapter starts. The Chrome regression checks navigation and links without opening YouTube. Playback availability can vary by region or account.
- The baseline passed TypeScript, 177 tests, production compilation, eight Chrome scripts and 209 YouTube source checks. Preserve existing lesson IDs, project backups and local audio.

Submit follow-up PRs against `feat/lesson-sessions` while this branch is open. If you cannot push, commit locally and return a patch generated with `git diff --binary origin/feat/lesson-sessions...HEAD > follow-up.patch` plus the base SHA and test results. Keep the original live site unchanged. Never include personal recordings, private notes or credentials.
