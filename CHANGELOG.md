## Unreleased — studio interface and curriculum

- Added independent browser studio UI built on the existing schema v2, transport, Web Audio, theory and IndexedDB core.
- Editable chord symbols and per-chord durations, track/clip arrangement, piano roll, drum grid, mixer, transport, undo/redo and local projects.
- Added 22 original 25-minute lessons with relevant video references, checklists, reflections and a lesson timer.
- Added static build/preview scripts and seven studio-model tests. Existing live site unchanged. Full browser and dependency validation outstanding.

## Unreleased — transport and persistence (claude/transport-persistence)
- `TempoMap`: exact tick↔seconds across stepped tempo changes (binary search, round-trip tested). `MeterMap`: bar/beat display, bar lookup, metronome clicks with bar-start accents for any time signature.
- `Transport`: look-ahead scheduler on an injected audio clock and timer. play / pause / stop / seek, loop regions (including mid-song loops across tempo changes and loop-end note clipping), metronome, end-tick auto-stop, live tempo/provider/loop edits. Every event is cancellable; reanchoring never doubles or drops an event, and sounding notes keep ringing when only future events are re-planned.
- `projectEventProvider`: Project → time-ordered note events (chord clips expand to pad voicings via `voiceChord`; mute/solo respected).
- `WebAudioSink`: browser output with built-in synths, drum sounds, and a click. Typechecked only (needs a browser).
- `IndexedDbProjectStore` + `MemoryProjectStore` (same `ProjectStore` contract): validated saves, migrating loads, separate audio store. Tested with fake-indexeddb through a real save → close → reopen cycle.

## Unreleased — project schema v2 (claude/project-schema)
- Project model v2: `tempoMap` (stepped tempo changes), `timeSignatures` (bar-aligned changes), `mode`, track `instrument`/`color`, and a new `chord` clip kind that stores chord symbols so progressions stay editable.
- `parseProject` / `validateProject`: JSON or object in, normalized `Project` out. Collects every problem with a path (`tracks[1].clips[0].notes[3].velocity: expected integer 1–127, got 200`).
- Checks: numeric ranges, unique track ids and project-wide unique clip ids, note/chord timing inside the clip, clip kind matching track kind, chord symbols parse, time-signature changes land on bar lines, strictly increasing ticks.
- `migrateProject`: v1 → v2 (bpm → tempo map, 4/4 added, instruments filled). Idempotent, never mutates input. Newer versions are rejected with an "update the app" message.
- Note: tests run with Node strip-types, which forbids TypeScript parameter properties (`constructor(readonly x)`); use explicit fields.

# Changelog

## Unreleased — theory spelling fix (claude/theory-spelling)
- Fixed enharmonic spelling: chords and keys now use correct letter names (Eb major = Eb G Bb, not D# G A#).
- Added minor-mode and diatonic seventh progressions, 6/m6/9/maj9/m9 chords, transposeChord, keyPrefersFlats.
- Added tsconfig.json and `npm run typecheck`; `npm run check` runs typecheck + tests (strip-types alone does not type-check).
- Backward compatible with all earlier tests.

## Unreleased — core foundation proposal
- Documented migration status and local-first architecture.
- Added standalone chord parsing, note transposition, major-key progression helpers and project model types.
- Added unit tests and a minimal TypeScript test command.
- No legacy source, live deployment, UI, persistence, or audio engine has been migrated.
