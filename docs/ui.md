# Studio UI and arrangement

## Find the right file

- **Studio controls** — Trace markup and stylesheet order in [index.html](../app/index.html), then follow event handling in [main.ts](../app/src/studio/main.ts). Coordinate shared edits using [Collaboration](COLLABORATION.md).
- **Design** — Check [studio layout](../app/studio.css) and [design tokens](../app/design-system.css). [Midnight](../app/midnight.css) loads last and overrides fonts and colors. Inspect computed styles in both themes. [theme.ts](../app/src/studio/theme.ts) synchronizes the studio, workbooks and guide. See [Ink & Copper](UI-DIRECTION.md) for earlier design decisions.
- **Timeline** — For lane layout, start with [arrange.css](../app/arrange.css). For waveforms, selection and pointer gestures, open [arrangementView.ts](../app/src/studio/arrangementView.ts). Use [arrangementCoord.ts](../app/src/studio/arrangementCoord.ts) to convert between pixels, seconds and integer project ticks.
- **Editing** — [arrange.ts](../app/src/studio/arrange.ts) handles track compatibility, moves, splits and trims. [roll.ts](../app/src/studio/roll.ts) handles MIDI notes and velocity.

## Check the change

Use Node 24 and installed Chrome. Run `npm ci`, `npm run check`, `npm run build`, then `npm run preview`. In a second terminal, choose the relevant check.

| Change | Command |
| --- | --- |
| Responsive layout and themes | `node scripts/browser-pass12.mjs` |
| Timeline interactions | `node scripts/browser-arrangement-pass04.mjs` |

Open [the preview](http://127.0.0.1:4173/) in an isolated profile. Start with [Blue Hour](STUDIO-REVIEW.md), exercise the changed controls, then save and reopen a disposable project. See [UI review](UI-REVIEW.md) for previous measurements and the full browser suite.
