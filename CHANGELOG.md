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
