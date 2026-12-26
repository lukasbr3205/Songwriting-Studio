# Projects and recovery

## Follow one edit

- [project.ts](../app/src/storage/project.ts) validates schema v2 and migrates v1. Preserve older documents and integer positions at 480 ticks per quarter note.
- In [main.ts](../app/src/studio/main.ts), search for `function change(` and `function replace(` to trace cloning, validation, undo and local recovery. Check `load` when switching projects.
- [ProjectWriteQueue](../app/src/studio/sessionManager.ts) coordinates saves and recovery. Test a delayed write across a project switch. In [db.ts](../app/src/storage/db.ts), check saved projects and recovery references before deleting audio.

## Follow one backup

[backup.ts](../app/src/storage/backup.ts) packages referenced audio with the project. Restore checks integrity and remaps identifiers so a restored copy can survive deletion of the original. Include sampler assets and cabinet impulse responses in round-trip checks.

[Songbook](../app/src/studio/songbook.ts) links local notebook entries to projects. Search for `restore-file` in the studio controller for notebook and starred take restoration. Check warnings on partial recovery. [Learning progress](lessons.md) stays separate.

## Focused checks

Use disposable projects and synthetic WAVs. Run the relevant tests from the root. For browser checks, build and start `npm run preview` first.

```sh
node --experimental-strip-types --test app/tests/{project,db,recovery-integrity}.test.ts
node --experimental-strip-types --test app/tests/{backup,plugin-storage,songbook}.test.ts
node scripts/browser-backup.mjs
node scripts/browser-transfer.mjs
node scripts/browser-vocal-takes.mjs
```
