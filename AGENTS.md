# Pocket Rehearsal

Help guitarists and singers write original songs by ear, practice and build editable demos in a free, local-first browser studio.

## Start small

Read only this file and the guide for the task. Search for the affected symbols and tests. Follow further links only when needed. Skip old handoffs, full chat histories and unrelated files.

| Task | Start here |
| --- | --- |
| Layout, themes, accessibility, timeline and note editing | [UI](docs/ui.md) |
| Playback, recording, MIDI, plugins, pitch and export | [Audio](docs/audio.md) |
| Chords, guitar, melody and sound search | [Writing](docs/writing.md) |
| Curriculum, workbooks, quizzes and ear training | [Lessons](docs/lessons.md) |
| Projects, undo, recovery, backups and songbook | [Storage](docs/storage.md) |
| Cross-cutting changes and build outputs | [Architecture](docs/ARCHITECTURE.md) |
| Parallel work, branch selection and review | [Collaboration](docs/COLLABORATION.md) |
| Current checkpoint and handoff | [Status](docs/status.md) |
| Legacy migration or authorized release | [Migration](docs/MIGRATION.md) or [Deployment](docs/DEPLOY.md) |

## Working rules

- Verify live GitHub branches and PRs before editing. Use a separate topic branch. Give parallel contributors separate worktrees and coordinate shared files.
- Preserve existing functionality, visual direction, audio clock, schema migrations, lesson IDs and independent backups.
- Use only free, open-source tools. No paid APIs. Keep recordings and project data local. Use synthetic fixtures. Never commit credentials or personal media.
- For code changes use Node 24, run `npm ci` on a fresh checkout, then `npm run check` and `npm run build`. Exercise the affected workflow in a real browser. For docs alone, verify links, paths and the diff.
- Document changes in the relevant guide. Finish each task by refreshing [status](docs/status.md) with the change, checks, gaps and next step. Keep it short.
- Show the diff in a PR and wait for approval before merging. Never force-push or overwrite unrelated work. Deployment requires authorization. Never deploy to the original Site from this checkout.
