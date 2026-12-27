# Lessons and practice

## Edit one lesson

Start in [lessons.ts](../app/src/studio/lessons.ts) or [extra.ts](../app/src/studio/curriculum/extra.ts). Keep all 60 IDs and step order stable so saved progress still matches. Follow the ID through [checkpoints](../app/src/studio/curriculum/checkpoints.ts), [video cues](../app/src/studio/curriculum/videos.ts), [quizzes](../app/src/studio/curriculum/quizzes/) and [session links](../app/src/studio/curriculum/sessions.ts). Preserve video IDs and chapter starts. See the [curriculum handoff](handoff/08-curriculum.md) and [session notes](LESSON-SESSIONS.md).

[Workbook assembly](../app/src/studio/curriculum/workbook.ts) combines [teaching paragraphs](../app/src/studio/curriculum/notes.ts) and [path metadata](../app/src/studio/curriculum/meta/) into ten core pages. The [reader](../app/src/studio/reader.ts) adds enrichment and quizzes. Edit the sources before [regenerating PDFs](WORKBOOKS.md).

## Practice by ear or voice

[Practice Lab](../app/src/studio/practiceLab.ts) tracks reading, practice, original assignments and quizzes independently. Keep learning history local and separate from song backups. The [practice handoff](handoff/09-practice-lab.md) covers project links and preview, cancel and undo behavior.

[Ear Lab](../app/src/studio/earTrainer.ts) covers intervals, chords and progressions. For scale degrees, pair the [trainer](../app/src/studio/functionalEarTrainer.ts) with its [interface](../app/src/studio/functionalEarUi.ts). Keep answers hidden until a guess, including screen reader announcements. Voice practice must support a comfortable octave and ear buttons without microphone access.

## Focused checks

With Node 24, run from the repository root.

```sh
node --experimental-strip-types --test app/tests/{workbook,ear-lab,practice-lab-step09}.test.ts
node --experimental-strip-types scripts/verify-lessons.mjs
```

Video verification needs network access. After [building and starting preview](COLLABORATION.md), run the relevant Chrome checks in another terminal.

```sh
node scripts/browser-education.mjs
node scripts/browser-sessions.mjs
node scripts/browser-learning-flow.mjs
```

Open the changed lesson, check its video cue on page three and print-preview all ten core pages.
