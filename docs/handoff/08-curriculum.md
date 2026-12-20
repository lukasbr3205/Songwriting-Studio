# Handoff 08 — Rewrite and Verify the 60-Lesson Course

## Git & Baseline Provenance
- **Input revision (Step 07 accepted):** `cf7380af9b527bda328c93a1f127fd4ae00f7f7a` (`gemini/07-writing-workflow`)
- **Active branch:** `gemini/08-curriculum` (local-only; never force-pushed, merged to `main`, or published to live Sites)
- **Preserved invariants:** All 60 original lesson IDs, 6 learning paths, 25-minute core session structure (`4 + 6 + 10 + 5` min), progress tracking, workbook links, 91 playable instruments, 60 curated tone recipes, IndexedDB persistence, portable backups, and audio-clock scheduling.

## Edit Log by Path
- **Shared Workbook Architecture (`app/src/studio/curriculum/meta/types.ts`, `meta/index.ts`, `workbook.ts`, `app/notes.css`, `scripts/workbooks.mjs`):**
  - Replaced generic workbook boilerplate on pages 1, 4, 5, 6, 8, 9, and 10 with per-lesson structured `WorkbookMeta` authored across six disjoint per-path modules (`meta/melody.ts`, `meta/harmony.ts`, `meta/guitar.ts`, `meta/voiceEar.ts`, `meta/lyrics.ts`, `meta/production.ts`).
  - Refined `@media print` A5 typography in `app/notes.css` (`9.5pt` body, `18.5pt` headings, clean `.enrichment-sheet` page break) and updated `scripts/workbooks.mjs` to target the 10 core A5 sheets (`#book > article:not(.enrichment-sheet)`), eliminating all print overflows.
- **Melody (10 lessons — `meta/melody.ts`, `quizzes/batch1Melody.ts`):** Concrete pitch/beat examples, controlled single-variable contrasts, breath/contour/chorus lift rubrics, and rebalanced 120-question quiz bank.
- **Harmony (12 lessons — `meta/harmony.ts`, `quizzes/batch2Harmony.ts`):** Ear-first contextual function framing, exact chord voicings and resolutions, and full answer-index rebalancing (from `[57, 84, 3, 0]` to `[36, 36, 36, 36]`).
- **Guitar (9 lessons — `meta/guitar.ts`, `quizzes/batch3Guitar.ts`):** Standard tuning (`EADGBE`), explicit low-to-high string order (`6E-1e`), capo options, and playable alternative grips on every guitar lesson.
- **Voice & ear (10 lessons — `meta/voiceEar.ts`, `quizzes/batch4VoiceEar.ts`):** Easy comfortable range, breaks, and stop-at-discomfort guidance across all 10 lessons; zero diagnosis, forceful technique, or guaranteed range-extension claims.
- **Lyrics (9 lessons — `meta/lyrics.ts`, `quizzes/batch5Lyrics.ts`):** Concrete sensory examples, read-aloud breath/stress checks, camera distance, rhyme density, prosody, meter, story arc, and subtext contrasts.
- **Production (10 lessons — `meta/production.ts`, `quizzes/batch6Production.ts`):** Audible cause-and-effect monitoring checks before terminology, exact dB/Hz/pan/beat worked examples, and level-matched A/B demo finishing workflow.

## Quiz Audit Summary (All 720 Questions)
| Metric | Before Step 08 | After Step 08 |
| --- | --- | --- |
| Total questions | 720 (60 × 12) | 720 (60 × 12) |
| `correctIndex` distribution `[0, 1, 2, 3]` | `[201, 229, 147, 143]` (Harmony: `[57, 84, 3, 0]`) | **`[180, 180, 180, 180]`** (exact 25% per slot in every path) |
| Correct option strictly longest | 591 / 720 (82.1%) | **176 / 720 (24.4%)** |
| Correct option >1.45× avg distractor length | 513 / 720 (71.3%) | **12 / 720 (1.7%)** |
| Absolute/giveaway wording (`always`, `never`, `must always`, `avoid note`, `guaranteed`, `only way`) | 108 | **0** |
| Duplicate options / out-of-bounds page refs | 0 / 0 | **0 / 0** |

## Representative Before / After Lessons
- **Guitar (`caged`):**
  - *Before:* Page 5 showed a generic key-transposition table (`Original / Down a tone / Up a tone`); Page 6 gave generic grip prose without capo or alternative grip guidance; Page 9 had no rubric.
  - *After:* Page 1 opens with a specific listening question and prerequisite; Page 4 gives exact open C (`x32010`) → A-shape C (`x35553`) beats 1–8; Page 5 contrasts Version A (open C all 8 beats) vs. Version B (shift to A-shape on beat 5) with audible outcome and alternative; Page 6 specifies `EADGBE (6E-1e)`, Capo 3, and triad/F alternatives; Page 9 provides a 3-point observable rubric; Page 10 adds a John Mayer listening lens and `triad` follow-up.
- **Production (`mix`):**
  - *Before:* Page 5 showed generic Version A/B text unrelated to fader/pan balance; Page 9 lacked concrete headroom/masking rubric criteria.
  - *After:* Page 4 specifies concrete dry fader/pan starting points (`Vox 0 dB C, Kick -3 dB C, Bass -5 dB C, Acoustic Gtr -8 dB L35, Shaker -12 dB R40`); Page 5 contrasts centered crowding vs. stepped level/pan spread; Page 8 flags over-EQing an unbalanced fader; Page 9 includes a 3-item mix rubric.

## Verification Evidence
- **Typecheck, Unit Tests & Build (`cd app && npm run check && npm run build`):**
  - `tsc -p tsconfig.json`: **0 errors**
  - Unit tests: **246 / 246 PASS** (including `app/tests/curriculum-step08.test.ts`)
- **Print Pagination (`scripts/workbooks.mjs` in real Chrome print media):**
  - Initial measurement after adding structured metadata: **46 / 600** A5 sheets had vertical overflow (`+4px` to `+56px`, `0px` horizontal).
  - After `app/notes.css` print refinement: **0 / 600** overflows across all 60 workbooks (`Printed 60 workbooks plus course.pdf`).
- **Real Chrome Browser Suites:**
  - `scripts/browser-education.mjs`: **PASS** (12-question quizzes on Lessons + `notes.html`, shuffled letters, explanations, Retry Missed, best-score persistence, Functional Ear Trainer, mobile layout)
  - `scripts/browser-sessions.mjs`: **PASS** (session links, filters, chapters, local notes, watched state, focus return, 25-min timer, 320px mobile layout)
  - Visual screenshot inspection at desktop (1440px) and mobile (390px): zero clipping or horizontal overflow.

## Unresolved Source Checks & Limitations
- **Live YouTube Metadata Check (`scripts/verify-lessons.mjs`):** Timed out in this offline VM sandbox because outbound internet access to `www.youtube.com` is unavailable. No YouTube URLs, IDs, titles, uploaders, or chapter timestamps were invented or altered; live availability/duration checks should be run in a networked environment via `node --experimental-strip-types scripts/verify-lessons.mjs`.
- **Generated PDFs:** Excluded from `Studio-08.zip` per delivery rules; regenerate locally anytime with `node --experimental-strip-types scripts/workbooks.mjs`.

## Complete 60-Lesson Review Matrix
| ID | Path | Level | Prerequisite | Objective | Pages | Progression | Quiz Refs | Source Status | Next |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `held` | Melody | Foundation | Hum a steady pitch over one strummed chord | Hear tension change without changing pitch. | 10 + enrich | D G Bm7 A | 12q (p1–10) | Sourced quote; YT offline | `target` |
| `motif` | Melody | Foundation | held | Develop a short idea into a repeatable phrase. | 10 + enrich | Am F C G | 12q (p1–10) | Sourced quote; YT offline | `sequence` |
| `breath` | Melody | Foundation | motif | Give each sung idea a clear end and a place to breathe. | 10 + enrich | G Em C D | 12q (p1–10) | Sourced quote; YT offline | `contour` |
| `contour` | Melody | Intermediate | breath | Make the chorus lift through pitch and space. | 10 + enrich | C Em F G | 12q (p1–10) | Sourced quote; YT offline | `chorus` |
| `rhythm` | Melody | Intermediate | motif | Make a hook identifiable by its rhythm alone. | 10 + enrich | Em7 A7 Dmaj7 | 12q (p1–10) | Sourced quote; YT offline | `elastic` |
| `target` | Melody | Intermediate | held | Control when a melody arrives or delays. | 10 + enrich | Bm7 E A E/G# F#m7 | 12q (p1–10) | Sourced quote; YT offline | `answer` |
| `answer` | Melody | Intermediate | target | Use an open ending to invite a second phrase. | 10 + enrich | C G7 F:2 G7:2 C | 12q (p1–10) | Sourced quote; YT offline | `sequence` |
| `sequence` | Melody | Intermediate | motif | Develop a short cell without losing its identity. | 10 + enrich | C Dm Em G7 | 12q (p1–10) | Sourced quote; YT offline | `chorus` |
| `chorus` | Melody | Advanced | contour | Test whether a title hook survives without accompaniment. | 10 + enrich | F:2 G:2 Am C/E F G C | 12q (p1–10) | Sourced quote; YT offline | `reharm` |
| `elastic` | Melody | Advanced | rhythm | Delay one peak without losing the underlying pulse. | 10 + enrich | Em9 Cmaj7 G D | 12q (p1–10) | Sourced quote; YT offline | `suspension` |
| `major` | Harmony | Foundation | Play open C, Dm, Em, F, G chords cleanly | Create harmony in any key without copying the default loop. | 10 + enrich | C Dm Em G | 12q (p1–10) | Sourced quote; YT offline | `function` |
| `minor` | Harmony | Foundation | major | Hear natural minor and a raised leading tone. | 10 + enrich | Am Dm F E7 | 12q (p1–10) | Sourced quote; YT offline | `borrow` |
| `function` | Harmony | Foundation | major | Hear tonic, preparation and dominant as actions. | 10 + enrich | C Dm G7 C | 12q (p1–10) | Sourced quote; YT offline | `harmonic-clock` |
| `harmonic-clock` | Harmony | Foundation | function | Shape urgency by editing chord lengths. | 10 + enrich | G:8 C:4 Am:2 D:2 | 12q (p1–10) | Sourced quote; YT offline | `seventh` |
| `seventh` | Harmony | Intermediate | function | Add color without obscuring chord function. | 10 + enrich | Cmaj7 Am7 Dm9 G7 | 12q (p1–10) | Sourced quote; YT offline | `suspension` |
| `suspension` | Harmony | Intermediate | seventh | Resolve a suspension in a single audible voice. | 10 + enrich | F Gsus4:2 G:2 C | 12q (p1–10) | Sourced quote; YT offline | `pedal` |
| `pedal` | Harmony | Intermediate | function | Hold a pedal tone under three distinct harmonies. | 10 + enrich | Em C/E D/E Em | 12q (p1–10) | Sourced quote; YT offline | `line-cliche` |
| `borrow` | Harmony | Advanced | minor; function | Use borrowed chords as intentional emotional changes. | 10 + enrich | C F Fm C | 12q (p1–10) | Sourced quote; YT offline | `secondary` |
| `secondary` | Harmony | Advanced | function; minor | Create a temporary destination inside a key. | 10 + enrich | C A7 Dm G7 C | 12q (p1–10) | Sourced quote; YT offline | `pivot` |
| `pivot` | Harmony | Advanced | secondary | Use a shared chord and cadence to establish a second tonic. | 10 + enrich | C F G7 C Am D7 G G | 12q (p1–10) | Sourced quote; YT offline | `reharm` |
| `line-cliche` | Harmony | Advanced | seventh; pedal | Use half-step voice leading to change the color of a static harmony. | 10 + enrich | C Cmaj7 C7 C6 F | 12q (p1–10) | Sourced quote; YT offline | `reharm` |
| `reharm` | Harmony | Advanced | held; borrow; secondary | Design two harmonizations for one fixed melody. | 10 + enrich | C Am Dm9 G7 | 12q (p1–10) | Sourced quote; YT offline | `chorus` |
| `caged` | Guitar | Foundation | Open C, F, and G chords; steady downbeat strum | Find one chord in two overlapping regions of the neck. | 10 + enrich | C:8 F G | 12q (p1–10) | Sourced quote; YT offline | `triad` |
| `strum` | Guitar | Foundation | Clean Am, F, C, G switches at 72-84 BPM | Strum an offbeat pattern while maintaining the pulse. | 10 + enrich | Am F C G | 12q (p1–10) | Sourced quote; YT offline | `finger` |
| `triad` | Guitar | Foundation | caged; basic triad intervals (root, 3rd, 5th) | Recognize inversions on the top three strings. | 10 + enrich | C:8 Am:8 | 12q (p1–10) | Sourced quote; YT offline | `voicelead` |
| `voicelead` | Guitar | Intermediate | triad; familiarity with Dmaj7, Bm7, Em7, A7 | Find smaller movements between chords. | 10 + enrich | Dmaj7 Bm7 Em7 A7 | 12q (p1–10) | Sourced quote; YT offline | `shell` |
| `bass` | Guitar | Intermediate | Open A, E, F#m7, D; clean thumb-to-finger balance | Use the bass as a second melody. | 10 + enrich | A E/G# F#m7 D | 12q (p1–10) | Sourced quote; YT offline | `finger` |
| `finger` | Guitar | Intermediate | strum; steady alternating thumb pulse on 6E-4D | Separate a steady bass from a syncopated upper line. | 10 + enrich | Em C G D | 12q (p1–10) | Sourced quote; YT offline | `response` |
| `response` | Guitar | Intermediate | finger; echo (basic pitch matching) | Transfer a guitar idea into a voice-friendly register. | 10 + enrich | A D A E7 | 12q (p1–10) | Sourced quote; YT offline | `countervoice` |
| `shell` | Guitar | Advanced | voicelead; know 3rd and 7th of Dm7, G7, Cmaj7 | Outline seventh chords with only their thirds and sevenths above bass. | 10 + enrich | Dm7 G7 Cmaj7 Cmaj7 | 12q (p1–10) | Sourced quote; YT offline | `guide` |
| `counter` | Guitar | Advanced | triad; strum; comfortable muting above fret 5 | Arrange interlocking parts with distinct registers and attack times. | 10 + enrich | Bm G D A | 12q (p1–10) | Sourced quote; YT offline | `response` |
| `pitch` | Voice & ear | Foundation | None; quiet room and comfortable breathing | Match a pitch, then keep the same ease on a phrase. | 10 + enrich | G C D | 12q (p1–10) | Sourced quote; YT offline | `echo` |
| `echo` | Voice & ear | Foundation | pitch; able to match one sustained chord tone | Start on a remembered pitch without sliding up to it. | 10 + enrich | C:8 | 12q (p1–10) | Sourced quote; YT offline | `relative` |
| `relative` | Voice & ear | Foundation | echo; hum a major scale up 3 steps comfortably | Sing scale degrees one, two and three from different starting notes. | 10 + enrich | C F G7 C | 12q (p1–10) | Sourced quote; YT offline | `vowel` |
| `vowel` | Voice & ear | Foundation | pitch; relative | Keep a short phrase easy as consonants return. | 10 + enrich | D G D A | 12q (p1–10) | Sourced quote; YT offline | `key-test` |
| `ear` | Voice & ear | Intermediate | relative; recognize root vs. bright upper note | Hear outer notes, then inner chord tones. | 10 + enrich | Cmaj7 Dm7 G7 | 12q (p1–10) | Sourced quote; YT offline | `interval` |
| `interval` | Voice & ear | Intermediate | ear; comfortable singing a single whole step | Recognize a minor and major third in both directions. | 10 + enrich | A Am A Am | 12q (p1–10) | Sourced quote; YT offline | `guide` |
| `guide` | Voice & ear | Intermediate | interval; ear | Follow thirds and sevenths without defaulting to the root. | 10 + enrich | Am7 D7 Gmaj7 Gmaj7 | 12q (p1–10) | Sourced quote; YT offline | `third-harmony` |
| `key-test` | Voice & ear | Intermediate | vowel; know your comfortable speaking pitch | Choose a repeatable key for both low verse and high chorus. | 10 + enrich | G D Em C | 12q (p1–10) | Sourced quote; YT offline | `third-harmony` |
| `third-harmony` | Voice & ear | Intermediate | interval; key-test | Maintain a second sung part beside a lead. | 10 + enrich | C Dm Em C | 12q (p1–10) | Sourced quote; YT offline | `countervoice` |
| `countervoice` | Voice & ear | Advanced | third-harmony; breath | Shape an independent harmony without hiding the lead words. | 10 + enrich | Fmaj7 Em7 Dm7 Cmaj7 | 12q (p1–10) | Sourced quote; YT offline | `depth` |
| `object` | Lyrics | Foundation | None; bring a notebook and a 3-minute timer. | Move from abstraction to a vivid scene. | 10 + enrich | Spoken/mix | 12q (p1–10) | Sourced quote; YT offline | `lens` |
| `lens` | Lyrics | Foundation | object (sensory detail without mood labels) | Tell a scene through location, gesture and close detail. | 10 + enrich | Spoken/mix | 12q (p1–10) | Sourced quote; YT offline | `metaphor` |
| `rhyme` | Lyrics | Foundation | object; basic strumming on Am-F-G-C | Use rhyme strength to shape a sense of closure. | 10 + enrich | Am F G C | 12q (p1–10) | Sourced quote; YT offline | `prosody` |
| `prosody` | Lyrics | Intermediate | rhyme; comfortable on Dm-G-Cmaj7 | Align linguistic stress with musical emphasis. | 10 + enrich | Dm G Cmaj7 | 12q (p1–10) | Sourced quote; YT offline | `meter` |
| `hook` | Lyrics | Intermediate | prosody; smooth strumming on F-C-Am-G | Make the chorus answer the verse. | 10 + enrich | F C Am G | 12q (p1–10) | Sourced quote; YT offline | `story` |
| `metaphor` | Lyrics | Intermediate | object and lens | Develop one comparison across a verse and chorus. | 10 + enrich | Spoken/mix | 12q (p1–10) | Sourced quote; YT offline | `subtext` |
| `meter` | Lyrics | Intermediate | prosody; comfortable on Em-C-G-D | Preserve stress patterns while introducing new information. | 10 + enrich | Em C G D | 12q (p1–10) | Sourced quote; YT offline | `story` |
| `story` | Lyrics | Advanced | meter and hook; Am-F-C-G-E7 progression | Advance the story instead of repeating it. | 10 + enrich | Am F C G E7 | 12q (p1–10) | Sourced quote; YT offline | `subtext` |
| `subtext` | Lyrics | Advanced | story and metaphor; Bm-G-D-F#7 progression | Let a contradiction reveal a hidden motive. | 10 + enrich | Bm G D F#7 | 12q (p1–10) | Sourced quote; YT offline | `depth` |
| `groove` | Production | Foundation | Basic rhythm strumming on Dm7-G7 at 85-95 bpm | Make drums and bass cooperate. | 10 + enrich | Dm7 G7 | 12q (p1–10) | Sourced quote; YT offline | `backbeat` |
| `backbeat` | Production | Foundation | groove; Am-Dm loop at 100-120 bpm | Change the perceived speed without touching tempo. | 10 + enrich | Am Dm | 12q (p1–10) | Sourced quote; YT offline | `arrange` |
| `takes` | Production | Foundation | Basic recording app setup; G-C-G-D progression | Compare two takes with one controlled change. | 10 + enrich | G C G D | 12q (p1–10) | Sourced quote; YT offline | `mix` |
| `arrange` | Production | Intermediate | groove and backbeat; Cmaj7-Em7-Am7-Fmaj7 | Create contrast through layering and negative space. | 10 + enrich | Cmaj7 Em7 Am7 Fmaj7 | 12q (p1–10) | Sourced quote; YT offline | `transition` |
| `mix` | Production | Intermediate | takes; at least 3 recorded tracks (vox, gtr, bass/drum) | Make each part audible with level and panning. | 10 + enrich | Spoken/mix | 12q (p1–10) | Sourced quote; YT offline | `layers` |
| `bassline` | Production | Intermediate | groove; G-D-Em-C progression | Lead into a change with a short bass pickup. | 10 + enrich | G D Em C | 12q (p1–10) | Sourced quote; YT offline | `layers` |
| `layers` | Production | Intermediate | mix; Fmaj7-Am7-G-C progression | Separate parts through pitch, rhythm and sustain. | 10 + enrich | Fmaj7 Am7 G C | 12q (p1–10) | Sourced quote; YT offline | `transition` |
| `transition` | Production | Intermediate | arrange; layers; Dm-Am-F-G7-C progression | Build anticipation with subtraction, pickups and dynamics. | 10 + enrich | Dm Am F G7 C | 12q (p1–10) | Sourced quote; YT offline | `depth` |
| `depth` | Production | Advanced | mix; layers; Em-G-C-B7 progression | Keep a lead close while moving an answer behind it. | 10 + enrich | Em G C B7 | 12q (p1–10) | Sourced quote; YT offline | `finish` |
| `finish` | Production | Advanced | mix; depth; one complete rough demo section | Decide which changes your demo needs before sharing it. | 10 + enrich | Spoken/mix | 12q (p1–10) | Sourced quote; YT offline | `held` |

## What Step 09 Must Preserve
- All 60 lesson IDs, `WORKBOOK_META` coverage, 0/600 A5 print overflow budget in `app/notes.css`, balanced 720-question quiz bank, and passing `curriculum-step08.test.ts`, `browser-education.mjs`, `browser-sessions.mjs`, and `workbooks.mjs`.
