# Handoff 07 — Connect Guitar, Sound Search and Melody Writing

## Git & Baseline Provenance
- **Base commit (Step 06 accepted):** `6cdb36e6927ac307bb790de9c1fd694abc49f413` (`gemini/06-mixer-export`)
- **Active branch:** `gemini/07-writing-workflow` (local-only; never pushed or merged to `main`)
- **Preserved invariants:** All **91** unique playable instrument IDs in `INSTRUMENT_CATALOG`, all **60** curated tone recipes in `TONE_RECIPES`, existing schema IDs and migrations, IndexedDB persistence, portable backups, and audio-clock scheduling.

## Summary of Changes

### 1. Editable Six-String Guitar Board & Harmonic Identity
- **Files:** `app/src/theory/identify.ts`, `app/src/studio/guitar.ts`, `app/src/storage/project.ts`, `app/src/studio/editing.ts`, `app/guitar.css`
- Added board orientation toggle (`E → e` / `e → E`), explicit `Mute all` / `Open all` actions, fret-window navigation, per-string pitch footer with single-string pluck audition (`gtr-pluck-string`), and capo preservation of locked shapes.
- Continuous chord identification from actual sounding pitches and true lowest note; differentiates dyads from clusters, avoids over-confident naming of sparse unknowns, exposes uncertain alternatives and user-selectable `rootOverride`, and distinguishes written shape from sounding chord when capoed.
- Preserves exact voicing (`guitarFrets`, `capo`, `guitarRootOverride`, picking fields) across duplication, transposition, split, and recall; supports A/B comparison of two locked shapes against a sustained sung reference note (`gtr-audition-ab`).

### 2. Compact Fingerstyle String-by-Time Editor
- **Files:** `app/src/theory/pattern.ts`, `app/src/studio/picking.ts`, `app/src/audio/events.ts`, `app/src/studio/parts.ts`, `app/src/studio/midi.ts`, `app/src/studio/guitar.ts`, `app/src/storage/project.ts`
- Added interactive string-by-time matrix (`B` bass, `A` alternating bass, physical strings `6..1`), editable rests, simultaneous pinches (`+`), accents, per-step velocity (`f/m/p`), pattern length (`4/6/8/12/16`), and step subdivision, alongside typed sequence input.
- Preserves 4 original fingerstyle presets (`Travis picking`, `Forward roll`, `Six-step arpeggio` 6/8, `Sparse singer-songwriter`), previews muted/missing bass string resolution (`analyzePatternOnVoicing`) before commit, and supports applying a pattern to one chord, clip, or selected section (`gtr-apply-section`).
- Persists `pickAccents`, `pickVelocities`, `guitarHumanize`, and `guitarVariationSeed` in `ChordEvent` while remaining backward-compatible with legacy projects; verified event-trace parity across preview, arrangement, offline render, and MIDI export.

### 3. Expressive Guitar Audio & Articulations
- **Files:** `app/src/audio/pluck.ts`, `app/src/audio/guitarVoices.ts`, `app/src/audio/instrumentBank.ts`, `app/src/audio/webAudioSink.ts`
- Differentiated clean single-coil neck (`guitar-strat-neck`), dedicated palm-muted electric (`guitar-muted`), steel acoustic (`guitar`), nylon (`guitar-nylon`), and warm hollowbody (`guitar-jazz`) via pick transient, velocity response, decay, damping (`dampRatio`), string position (`pluckPosition`), and `legato`.
- Added peak normalization in `pluck.ts`, `oversample = "2x"` on guitar WaveShapers, scheduled per-`(trackId, pitch)` retrigger choke with a 6-string guitar voice cap, and deterministic seeded variation (`eventSeed`) so loop playback and offline export match identically.

### 4. Fast Sound Browser & Transparent Smart Search
- **Files:** `app/src/studio/soundBrowser.ts`, `app/src/studio/smartSearch/engine.ts`, `app/src/studio/smartSearch/ui.ts`, `app/src/studio/main.ts`, `app/sound-browser.css`, `app/smart-search.css`
- Added persistent favorites (`★`) and recents (`localStorage` key `ss-sound-prefs-v1`), family + playing-style filter pills, Prev/Next audition with selectable audition phrase (`arpeggio`, `strum`, `riff`, `sustained`), non-destructive A/B comparison before assigning (`sb-ab-start`/`sb-ab-slot`/`sb-ab-commit`/`sb-ab-cancel`), and scroll-position preservation across searches/renders.
- Kept Smart Search local (TF-IDF + typed rig validation + direct hits ranked first), surfacing "Why it fits" / matched terms, "What it changes", educational starting-point framing, and low-confidence fallback without inventing rigs for learning or nonsense queries.

### 5. Melody & Arrangement Synchronization
- **Files:** `app/src/studio/melody/melodyState.ts`, `app/src/studio/melody/chordStability.ts`, `app/src/studio/melody/modulations.ts`, `app/src/studio/melody/feelInspectorUi.ts`, `app/src/studio/melody/gridUi.ts`, `app/src/studio/melody/melodyView.ts`, `app/src/studio/main.ts`, `app/melody-builder.css`
- Synced Melody Builder with Studio chord sections via explicit section picker (`#mel-section`), Harmonization B picker (`#mel-compare-section`), A/B Harmony toggle (`mel-harmony-slot`), and Lock Draft toggle (`mel-lock-draft`), preserving fractional chord durations via `getChordAtTick()`.
- Replaced universal "avoid" wording with context-aware stability labels, Roman numeral chord functions, suspension/passing/neighbor motion analysis (`motionContext`), and clickable nearby resolution audition pills (`mel-audition-pitch`).
- Distinguished `Pivot Key Only` (reframes scale degrees without shifting pitches) from `Transpose project` (shifts draft, Studio chords, and MIDI tracks while leaving drums/audio intact), with a dedicated `Preview impact` confirmation card (`mel-preview-mod` / `mel-confirm-mod` / `mel-cancel-mod`), one-click independent takes across multiple sections, and legacy draft recovery.

## Verification Results

### Typecheck, Unit Tests & Build
- `cd app && npm run check && npm run build`:
  - `tsc -p tsconfig.json`: **0 errors**
  - Unit tests: **243 / 243 PASS** (including 5 new suites in `app/tests/writing-workflow-step07.test.ts`)
  - Production bundle (`dist/`): built cleanly

### Real Chrome Browser Suites (`playwright-core` + `/usr/bin/google-chrome`)
- `scripts/browser-writing.mjs`: **PASS** (0 console/page errors; verified guitar board/orientation/mute/capo/A-B, fingerstyle matrix, Sound Browser favorites/filters/A-B, Smart Search, Melody section/A-B/Key Pivot preview, and 0px overflow at desktop & 390px)
- `scripts/browser-voicings.mjs`: **PASS**
- `scripts/browser-waves.mjs`: **PASS**
- `app/tests/browser-catalog.mjs`: **PASS** (offline Chrome rendered all 91 catalog voices with cancellation and cleanup)
- `scripts/browser-mixer.mjs`: **PASS** (real Chrome DSP parity + Mixer/FX/Automation/Stem UI + 0px overflow desktop & 390px)
- `scripts/browser-smoke.mjs`: **PASS**
- Inspected desktop and 390px screenshots (`guitar-desktop.png`, `sounds-desktop.png`, `smart-search-desktop.png`, `melody-desktop.png`, `melody-mobile-390.png`, `studio-mobile-390.png`): zero clipping or horizontal overflow.

## Notes for Prompt 08
- The `guitarVariationSeed` and `guitarHumanize` parameters are persisted on `ChordEvent` and honored identically by live playback, offline render, and MIDI export.
- All 6 browser suites should continue to pass alongside any new Step 08 tests.
