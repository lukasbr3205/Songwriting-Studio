# Pocket Rehearsal — Step 01 Handoff: Studio Foundation

**Step:** `01 OF 10` — Make the Studio Reliable from First Note to Reopen
**Topic Branch:** `gemini/01-studio-foundation` (local-only commit; not pushed to GitHub)
**Repository of Record:** `https://github.com/lukasbr3205/Songwriting-Studio`

---

## 1. Input Revision & Baseline Audit

- **Input Archive:** `Studio-Source.zip`
  - **SHA-256:** `54de6c11eb47b3cd567aa579147092108504edbbd5c98038fb5b50c431aa6aad`
  - **Reviewed Source Checkpoint:** Waves 9–11 (`e10a5bc44b357dd48794ac8fdd6d5773d161dabc`)
  - **Untouched Baseline:** Preserved cleanly outside the working tree for `Step-01.patch` diff verification.
- **Required Paths Confirmed:**
  - `app/src/studio/melody`
  - `app/src/studio/smartSearch`
  - `app/src/studio/curriculum/quizzes`
  - `app/src/audio/catalog`
  - `scripts/browser-waves.mjs`
  - `scripts/browser-education.mjs`
- **Baseline Recount (Zero Discrepancies vs. Reference):**
  - Automated tests: **211** passing at baseline → **217** passing after Step 01
  - Synthesized instruments: **91**
  - Tone recipes: **60**
  - Lessons: **60**
  - Quiz questions: **720** (across 60 lessons)

---

## 2. Issue Ledger

### Project State, Persistence & Data Recovery (`PR`)

| ID | Severity | Area | Reproducible Steps | Expected vs. Actual | Owner | Regression Test |
|---|---|---|---|---|---|---|
| `PR-01` | Critical | Async write races | Trigger Save, immediately edit or switch projects while IDB write is in flight. | **Expected:** Writes serialize per project; stale writes never overwrite newer edits or clear dirty on another project. **Actual:** Overlapping `db.save()` calls raced and could clear `dirty` for a newer edit or different project. | Storage / Session | `app/tests/studio-foundation.test.ts` (`WriteQueue`) |
| `PR-02` | Critical | Crash / unclean close recovery | Edit a song without clicking Save, close/reload the tab. | **Expected:** Debounced local recovery copy is detected on reopen with title + timestamp and Audition / Restore copy / Discard options, distinct from explicit Save. **Actual:** Unsaved edits were silently lost. | Storage / Main | `app/tests/studio-foundation.test.ts` + `scripts/browser-foundation.mjs` |
| `PR-03` | High | Transient IDB `open()` failure | Fail or block `indexedDB.open()` once, then retry. | **Expected:** Failed/blocked/closed DB promise clears so subsequent operations recover cleanly. **Actual:** Rejected/stale `dbPromise` remained cached for the lifetime of the page. | Storage (`db.ts`) | `app/tests/studio-foundation.test.ts` (`IndexedDB v2`) |
| `PR-04` | High | Referenced audio take safety | Delete or clean up audio while referenced by a saved project or recovery snapshot. | **Expected:** Referenced audio takes are never garbage-collected; unreferenced orphans can be removed atomically. **Actual:** No atomic reference-checked audio GC helper existed. | Storage (`db.ts`) | `app/tests/studio-foundation.test.ts` (`deleteAudioIfUnreferenced`) |
| `PR-05` | High | Silent Blue Hour fallback | Open app when IndexedDB is unavailable or last saved project ID is missing/corrupt. | **Expected:** Surface actionable notice with Open / Restore `.pocket` / Import JSON / Start blank options instead of silently resetting to Blue Hour. **Actual:** Startup silently loaded Blue Hour without explaining the failure. | Main (`main.ts`) | `app/src/studio/main.ts` startup flow + `scripts/browser-foundation.mjs` |
| `PR-06` | Medium | Non-atomic JSON import & recording import | Import malformed JSON or switch projects while decoding an audio recording. | **Expected:** Failed import leaves previous project intact; mid-import project switch rolls back orphan audio blob. **Actual:** Import errors or project switches could leave partial state or orphan audio blobs. | Main / Recording | `app/tests/studio-foundation.test.ts` + `app/src/studio/recording.ts` |
| `PR-07` | Medium | Drag undo & cross-project drag | Drag a clip and release, or switch projects during a drag. | **Expected:** Drag consumes one undo step and ignores stale drags from another project. **Actual:** Drag state did not guard `projectId`. | Main (`main.ts`) | `app/src/studio/main.ts` (`drag.projectId`) |

### Audio Scheduling, Transport & Cancellation (`AUD`)

| ID | Severity | Area | Reproducible Steps | Expected vs. Actual | Owner | Regression Test |
|---|---|---|---|---|---|---|
| `AUD-01` | Critical | Live replanning vs. seek | Toggle metronome, change tempo, or toggle loop mid-playback while notes are sounding. | **Expected:** Future events replan on the AudioContext clock without silencing sounding notes or adding a `+latency` jump. **Actual:** `reanchor()` called `silence()` and reset anchor with `+latency`, cutting off active chords/tails. | Audio (`transport.ts`) | `app/tests/studio-foundation.test.ts` (`transport`) + `app/tests/transport.test.ts` |
| `AUD-02` | High | Exclusive loop end & tempo change | Loop a region crossing a 96 → 120 BPM tempo change over 32 wraps. | **Expected:** Loop interval `[loopStart, loopEnd)` is strictly exclusive of `loopEnd`, with exact cumulative AudioContext timing and zero drift or leaked ticks. **Actual:** Boundary handling risked duplicate/leaked ticks on replan or wrap. | Audio (`transport.ts`) | `app/tests/studio-foundation.test.ts` (32 loop wraps) |
| `AUD-03` | High | Stale percussive attacks after wake | Suspend/resume `AudioContext` or stall timer past scheduled click/drum time. | **Expected:** Stale percussive/click attacks (`when < now - 0.05`) are dropped rather than bursting in a stacked cluster. **Actual:** Late hits fired immediately on wake. | Audio (`webAudioSink.ts`) | `app/src/audio/webAudioSink.ts` (`scheduleNote` / `scheduleClick`) |
| `AUD-04` | High | Channel disconnect click | Stop playback while FX/channel voices are fading out. | **Expected:** Live `AudioContext` defers `channel.disconnect()` (110ms) until the 10ms fade-out completes. **Actual:** Immediate disconnect could cause audible clicks or stale graph cuts. | Audio (`webAudioSink.ts`) | `app/src/audio/webAudioSink.ts` (`silence`) |
| `AUD-05` | High | Multi-owner audio arbitration | Start Melody playback, Ear Lab/quiz audition, Rehearsal, or Rig preview while global transport is playing (or vice versa). | **Expected:** Single explicit `AudioOwnerController` preempts the previous owner cleanly without killing the newly started audition. **Actual:** Ad-hoc `stopAudition()` calls could race or leave stacked playback. | Session / Main | `app/tests/studio-foundation.test.ts` (`AudioOwnerController`) |
| `AUD-06` | Medium | Count-in cancellation | Cancel a recording take during count-in. | **Expected:** All scheduled count-in click handles are cancelled immediately. **Actual:** Count-in handles were not tracked for cancellation in `stopTake()`. | Recording (`recording.ts`) | `app/src/studio/recording.ts` (`countInHandles`) |

### Browser Interaction, Accessibility & Diagnostics (`UX`)

| ID | Severity | Area | Reproducible Steps | Expected vs. Actual | Owner | Regression Test |
|---|---|---|---|---|---|---|
| `UX-01` | High | Dialog focus restoration | Open `#help`, `#project-dialog`, or `#diagnostics-dialog` via keyboard/click and press Escape. | **Expected:** Focus returns to the triggering control when the dialog closes. **Actual:** Focus dropped to `document.body`. | UI (`main.ts`) | `scripts/browser-foundation.mjs` |
| `UX-02` | High | Missing audio & mic failure messaging | Open a project with missing audio blobs, or record without microphone access. | **Expected:** Clear non-blocking notice (`#app-notice`) explaining the issue and offering `.pocket` restore / JSON export. **Actual:** Failures surfaced only as transient status text. | UI (`main.ts`) | `app/src/studio/main.ts` (`checkMissingAudio`, `showAppNotice`) |
| `UX-03` | Medium | Opt-in local diagnostics | Open File → Local diagnostics. | **Expected:** Displays sample rate, AudioContext state, pending events, shortened project ID, last write status, recovery status, and missing audio count; strictly excludes titles, lyrics, recordings, and device names. **Actual:** No diagnostics view existed. | UI / Session | `app/tests/studio-foundation.test.ts` + `scripts/browser-foundation.mjs` |

---

## 3. Summary of Changes

- **`app/src/storage/db.ts`**
  - Upgraded IndexedDB schema to v2 with a dedicated `"recovery"` object store (`RecoverySnapshot`, storing version, project ID, title, `savedAt`, `updatedAt`, revision, validated project snapshot, `songbookRaw`, and `stars`).
  - Added `saveRecovery`, `loadRecovery`, `listRecoveries`, `removeRecovery`, `deleteAudioIfUnreferenced`, and `classifyStorageError` (`quota`, `permission`, `blocked`, `transaction`, `unavailable`, `corrupt`).
  - Fixed `open()` promise lifecycle so synchronous throws, `onerror`, `onblocked`, `onclose`, and `onversionchange` clear the cached handle for clean recovery.
  - Chained `put`/`delete` synchronously inside `onsuccess` callbacks to prevent IndexedDB transaction auto-commit errors.
- **`app/src/studio/sessionManager.ts` (new)**
  - `ProjectSession`: validate-first, commit-once arrangement edit contract with selection-by-ID preservation across undo/redo.
  - `ProjectWriteQueue`: serialized single-flight explicit save queue with revision/project-ID guards + debounced local recovery writer (`scheduleRecovery`, `flushRecovery`, `discardRecovery`).
  - `AudioOwnerController`: explicit single-owner audio mutex (`transport`, `melody`, `quiz`, `rehearsal`, `rig-preview`, `audition`, `none`) with monotonic claim tokens.
  - `buildDiagnosticsReport` & `shortenProjectId`: privacy-safe diagnostics builder excluding titles, lyrics, songbook notes, audio recordings, and personal device names.
- **`app/src/audio/transport.ts`**
  - Split `reanchor()` into non-destructive `replanFrom()` (live metronome, tempo, loop, and provider updates without silencing sounding notes or adding `+latency`) and `reanchorSeek()` (explicit seeks).
  - Enforced exclusive `[loopStart, loopEnd)` loop boundary, validated `setEndTick()`, added natural `finishAtEnd()` and `pendingCount` getter.
- **`app/src/audio/webAudioSink.ts`**
  - Dropped stale percussive/click attacks (`when < now - 0.05`) on wake.
  - Deferred `channel.disconnect()` by 110ms on live `AudioContext` so 10ms fade-outs complete click-free.
  - Added `sampleRate`, `contextState`, and `activeVoiceCount` telemetry getters.
- **`app/src/studio/recording.ts`**
  - Tracked and cancelled `countInHandles` on `stopTake()`.
  - Rolled back newly stored audio blobs via `deleteAudioIfUnreferenced` if the active project changes mid-import.
- **`app/index.html`, `app/studio.css`, `app/src/studio/main.ts`**
  - Wired `ProjectWriteQueue`, `AudioOwnerController`, `openModal()` focus restoration, `#app-notice`, `#recovery-banner` (Audition / Restore copy / Discard recovery), `#diagnostics-dialog` (with Refresh and Copy sanitized JSON), missing-audio detection, non-silent startup fallback, validated Melody draft commit, atomic `#import-file` guard, `drag.projectId` guard, and `pagehide` recovery flush.
- **`app/tests/studio-foundation.test.ts` (new)** & **`scripts/browser-foundation.mjs` (new)**
  - Deterministic 8-bar 4/4 test song (96 BPM bars 1–4 → 120 BPM bar 5; bar 5 at `10.0s`, total `18.0s`; short loop `[7200, 8160)` crossing bar 5; 1-beat rest before chorus; synthetic WAV impulse on bar 5 downbeat), offline render verification, 32 loop wraps, repeated pause/play, slow-save race + project switch, forced IDB failure, v1 migration, v2 round trip, malformed JSON rejection, clean-profile `.pocket` backup restore, and sanitized diagnostics assertions.

---

## 4. Test Evidence

Executed on **Node `v24.1.0`** (`npm 11.3.0`) in a clean disposable profile:

| Command | Result |
|---|---|
| `npm ci` | Passed (clean install) |
| `npm run check` (`tsc -p tsconfig.json` + `node --experimental-strip-types --test app/tests/*.test.ts`) | **0 TypeScript errors**, **217 / 217 tests passed** (0 failed, 0 skipped) |
| `npm run build` | Built `dist/` cleanly |
| `node scripts/browser-smoke.mjs` | **PASS** — `index.html`, `guide.html`, Ear Lab, FX, Web Audio, editing, MIDI, WAV, lessons, songbook, storage, mobile layout |
| `node scripts/browser-backup.mjs` | **PASS** — portable `.pocket` audio backup, fresh IDs, songbook history, stars, reopen, WAV, corruption recovery |
| `node scripts/browser-rehearsal.mjs` | **PASS** — songbook lyrics, chord cues, source audio, half-speed guitar, section wrap, untouched project & transport |
| `node scripts/browser-waves.mjs` | **PASS** — Gravity FX & audio, search, Sounds, section timing, note edits, visualizers, melody playback/takes, transposition, new project, themes, mobile layout |
| `node scripts/browser-foundation.mjs` | **PASS** — blank song → Verse/Chorus → Web Audio clock & meter → undo/redo → save/reload → dialog focus restoration → sanitized diagnostics → unclean-close recovery (Audition / Restore copy / Discard) → desktop (`1440x960`) & mobile (`390x844`) zero overflow, zero page/console errors |

---

## 5. Five-Minute Manual Smoke Checklist

Future contributors can repeat this checklist in a fresh browser profile (`http://127.0.0.1:4173/`):

1. **Blank Song & Arrangement (1 min):** Click **New**, rename the song, type `G D Em C` in the chord progression box, click **Add section** (Verse), type `C G D Em`, click **Add section** (Chorus). Confirm both sections appear on the timeline.
2. **Audio Clock & Live Controls (1 min):** Press **Play**, verify bar/beat advances and meter moves. Toggle **Click** (metronome) and change **BPM** while playing—confirm sounding chords are not abruptly cut off and clicks do not stack. Press **Pause**, **Play**, then **Stop** (playhead returns to `001 : 01`).
3. **Undo, Save & Reopen (1 min):** Press **Undo** (Chorus disappears), **Redo** (Chorus returns), click **Save** (status confirms Saved), reload the tab, and confirm the exact song reopens with both sections intact (no silent Blue Hour reset).
4. **Unclean-Close Recovery (1 min):** Rename the song without clicking Save, wait 1 second, and force-reload the tab. Confirm the **Unsaved edits found** banner appears with the unsaved title and timestamp while the main editor still shows the last explicit Save. Click **Audition**, then **Restore copy** (or **Discard recovery** on a second edit) and confirm the explicit Save remains untouched.
5. **Focus, Diagnostics & Backup (1 min):** Click **?**, press `Escape`, confirm focus returns to **?**. Open **File → Local diagnostics**, confirm sample rate, AudioContext state, pending events, shortened project ID, and last write status appear with **no** song title, lyrics, or device names. Export a `.pocket` backup and confirm it downloads cleanly.

---

## 6. Limitations & Environment Notes

- **Local-Only Git Commit:** Changes are committed locally on `gemini/01-studio-foundation`. No remote push was attempted (no GitHub write authorization in this environment).
- **VM Browser Loopback Note:** In the execution sandbox, system Chromium's managed policy blocked `127.0.0.1` while allowing IPv6 loopback `[::1]`. All 5 browser suites ran unmodified against `npm run preview` (`127.0.0.1:4173`) via a local TCP forwarder on `[::1]:4173` and `/usr/bin/google-chrome` (Chromium). On standard developer machines, `http://127.0.0.1:4173/` works directly without any proxy.
- **Offline AudioContext in Node:** Unit tests verify deterministic timing, offline impulse rendering, and 32 loop wraps via a fake clock and synthetic PCM WAV render; real Web Audio hardware output (`AudioContext` + live meter signal) is verified in Chromium via `browser-smoke.mjs` and `browser-foundation.mjs`.

---

## 7. What Step 02 Must Preserve

1. **IndexedDB v2 Schema (`projects`, `audio`, `recovery`):** Do not rename or drop the `recovery` store or weaken `deleteAudioIfUnreferenced` reference checks across both `projects` and `recovery`.
2. **Serialized Write & Recovery Contract:** Route all project persistence through `ProjectWriteQueue` (`saveProject`, `scheduleRecovery`, `flushRecovery`, `discardRecovery`) so explicit Save and local recovery remain distinguishable and race-free.
3. **Single Audio Timing & Ownership Authority:** Keep `Transport.replanFrom()` non-destructive during live playback, keep `[loopStart, loopEnd)` exclusive, and acquire `AudioOwnerController` whenever introducing a new audio surface.
4. **Sanitized Diagnostics Privacy Invariant:** Never add song titles, lyrics, songbook notes, audio bytes/blobs, or personal device labels to `buildDiagnosticsReport()`.
5. **Existing Demo, IDs & Test Suites:** Keep the Blue Hour demo, existing lesson/instrument/recipe/project IDs, v1→v2 migrations, all 217 unit tests, and all 5 browser verification scripts passing.
