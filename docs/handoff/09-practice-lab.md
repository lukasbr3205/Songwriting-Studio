# Step 09 Handoff — Practice Lab, Listening, Singing & Real Projects

- **Topic Branch:** `gemini/09-practice-lab` (local commit only; `main` untouched)
- **Base Commit (Step 08):** `14b8b4a0ed4e27defc5ead6b773e251c321a6d94`
- **Repository of Record:** `https://github.com/lukasbr3205/Songwriting-Studio`
- **Preserved Invariants:** All 60 lesson IDs, Step 08 workbook & quiz editorial changes, 91 playable instrument IDs, 60 curated tone recipes, local storage & portable backup schemas, and audio-clock scheduling.

## What Was Built

1. **Focused Lessons Navigation (`app/src/studio/practiceLab.ts`, `app/src/studio/main.ts`)**
   - Six path cards (`Melody`, `Harmony`, `Guitar`, `Voice & ear`, `Lyrics`, `Production`) with concise summaries, skills developed, and written-assignment counts.
   - Suggested next lesson, one-click **Resume exact exercise**, prerequisites and follow-up links wired from `WORKBOOK_META`, filters by **time, difficulty, instrument, and goal**, **Jump ahead & return** for advanced learners, and a quiet pauseable practice timer (`Start 25 min` / `Pause` / `Resume` / `Reset timer`).
   - Four independent completion states (**Reading**, **Practice**, **Original assignment**, **Quiz**) stored in `pr-practice-lab-v1` with in-memory fallback and user-visible warning when `localStorage` throws. A completed/perfect quiz never auto-completes the original assignment.

2. **Reusable Exercise Contract & 6 Deep Interactive Path Exercises (`app/src/studio/practiceLab.ts`)**
   - Every one of the 60 lessons maps to a `PracticeExerciseSpec` (musical example, action prompt, objective check where applicable without grading artistic taste, hint, listening question, and original deliverable).
   - Six deep interactive labs:
     - **Melody (`melody-ending`)**: Keep steps 1–5 fixed and vary only steps 6–8, auditioning Original A vs. Variation B.
     - **Harmony (`harmony-bass`)**: Hold `E4–G4–A4–G4` while switching one bass note (`C` → `A` / `F` / `G`) to hear reharmonization.
     - **Guitar (`guitar-voicing`)**: Audition open `C (x32010)` against candidate `Am7`/`Am` shapes and identify the 1-finger move (`Am7 open x02010`).
     - **Voice & ear (`voice-chord-tone`)**: Pick Low/Mid/High comfortable octave, audition C major + chord tone, verify via optional mic sing-back OR full non-mic ear buttons (no mic required).
     - **Lyrics (`lyrics-stress`)**: Tap spoken stresses against a 4-beat bar with optional pickup shift and click guide.
     - **Production (`production-ab`)**: Identify the single change between level-matched Mix A and Mix B.

3. **Isolated Practice & Safe Project Bridge (`app/src/studio/practiceLab.ts`, `app/src/studio/main.ts`)**
   - **Preview & try in Studio** shows tempo, key, target track, and bar range before mutating anything.
   - Explicit **Create scratch project**, **Append to selected section (1 Undo)**, or **Cancel** (leaves current project, takes, and Songbook completely untouched).
   - One-click **← Back to lesson** return banner in Studio.
   - Durable lesson ↔ project links (`SavedProjectLink`) persist across reload and gracefully detect `found`, `renamed`, `duplicated`, or `missing` projects with one-click re-linking.

4. **Deeper Functional Ear Trainer (`app/src/studio/functionalEarTrainer.ts`, `app/src/studio/functionalEarUi.ts`)**
   - Cadence Preview (`fet-preview-cadence`), separate **Replay Context Only** (`fet-play-context`) vs. **Replay Note Only** (`fet-play-note`), accessible `aria-label`s, keyboard shortcuts (`1–7`, `R`, `C`, `T`, `Enter`), double-submission guard, and strict zero-leak before guessing (no target degree, solfege, or note name in DOM or `aria-live` until answered).
   - Mode-aware minor explanation (`♭3, ♭6, ♭7` already diatonic in natural minor; raised `♮6`/`♮7` in chromatics; zero duplicate pitch classes).
   - Four-part contextual wrong-answer coaching (what your pick feels like, what the actual pitch tends to do, how the current chord shapes it, one singable path home), A/B replay of mistaken vs. actual pitch in the same cadence, and explicit audible comparison of **scale degree 4 over I (unsettled → 3)** vs. **scale degree 4 over IV (stable root)**.
   - Optional sing-back (`evaluateSingBackReading`) with silence detection, noisy-mic retry without penalty, and octave tolerance.
   - Local browser-only ear history (`pr-fet-history-v1`) separating attempts, first-try accuracy, repetitions, and pitch confusions, driving a **6-Question Targeted Review** with plain-English rationale and a **Reset Local History** control.

5. **Songwriting Notebook & Keyboard Quizzes (`app/src/studio/songbook.ts`, `app/src/studio/curriculum/quizzes/quizUi.ts`)**
   - Songwriting Notebook overview inside Songbook groups titles, saved revisions, drafts, audio memos, and saved lesson assignments by **project** or by **lesson** with return prompts (never generating lyrics), clearly distinguishing browser-only learning history from portable song backup data.
   - Keyboard-only quiz navigation (`1–4` / `A–D`, `Enter`, `ArrowLeft` / `ArrowRight`) works on both Lessons and `notes.html`.

---

## Seven-Day Practice Plan (Guitarist Who Writes by Ear — One Evolving Original Project)

**Project:** Create one original project in Studio (e.g., *Rain on the Porch*, 84 BPM, Key of G or C) and build it across seven 25-minute sessions.

| Day | Real Lesson ID | Focus & Interactive Lab | Action in Your Evolving Project |
| :--- | :--- | :--- | :--- |
| **Day 1** | `held` (*One note, many harmonies*) | Hear one held vocal pitch shift meaning as the bass moves underneath. | Pick one comfortable vocal note in your key; record a 4-bar scratch guitar loop testing two different chords under that same sung note. Save your link in Lessons. |
| **Day 2** | `motif` (*Repeat a motif, change the ending*) | Use the **Melody** interactive lab to lock steps 1–5 and vary only steps 6–8. | Sing a 2-bar opening hook over your Day 1 chords; keep bars 1–2 identical on the repeat and change only the last 3 notes (open vs. closed ending). |
| **Day 3** | `voicelead` (*Keep one finger still*) | Use the **Guitar** interactive lab to compare 1-finger moves (`C → Am7`) vs. barre jumps. | Re-voice your Day 1 guitar progression so at least one anchor finger stays planted between bars 1–2 and 3–4; audition in Guitar workbench. |
| **Day 4** | `major` (*Build your own progression*) | Use the **Harmony** interactive lab + **Functional Ear** (`1–5`, Major, 15-Q round). | Preview & append a contrasting pre-chorus or B-section clip (test with 1 Undo if needed) so your chorus lands with clear harmonic lift. |
| **Day 5** | `pitch` (*Sing a phrase comfortably in key*) | Use the **Voice & ear** lab in your natural octave (mic optional) + **Functional Ear** degree-4 over I vs. IV demo. | Transpose or capo your arrangement so the chorus peak sits effortlessly in your voice; record one dry vocal take and star your best phrase. |
| **Day 6** | `prosody` (*Make words and melody agree*) | Use the **Lyrics** interactive lab to align spoken stresses to beats 1 & 3. | Write 4 concrete verse lines and 1 chorus title in **Songbook**; test spoken stress against your Day 2 rhythm and save a version checkpoint. |
| **Day 7** | `mix` (*Balance before effects*) | Use the **Production** level-matched A/B lab + **Functional Ear** 6-question Targeted Review. | Balance vocal, guitar, and bass levels without boosting everything; review your **Songwriting Notebook** return notes and export a portable backup. |

---

## Verification Matrix

- `cd app && npm run check`: **250 / 250 PASS** (0 TypeScript errors, including `app/tests/practice-lab-step09.test.ts`).
- `cd app && npm run build`: **PASS** (`dist/` built cleanly).
- Real Chrome headless suites against built `dist/`:
  - `scripts/browser-education.mjs`: **PASS**
  - `scripts/browser-sessions.mjs`: **PASS**
  - `scripts/browser-transfer.mjs`: **PASS**
  - `scripts/browser-rehearsal.mjs`: **PASS**
  - `scripts/browser-learning-flow.mjs`: **PASS** (all 6 paths, keyboard-only quiz on both surfaces, isolated preview/Cancel/Append+1-Undo/Scratch, reload persistence, Songwriting Notebook, Functional Ear non-leak/minor+chromatics/targeted review, simulated missing mic, simulated `localStorage` failure, desktop 1280×800 & mobile 390×844 zero-overflow screenshots).
