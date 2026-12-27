# Writing and finding sounds

## Chords and guitar

Start with [editing.ts](../app/src/studio/editing.ts) for chord text, clip creation and transposition. Check [chord spelling](../app/src/theory/chords.ts), [identification](../app/src/theory/identify.ts) or [voicing](../app/src/theory/voicing.ts) only for the calculation you need.

Follow a shape through [guitar.ts](../app/src/studio/guitar.ts) and [picking.ts](../app/src/studio/picking.ts) into [playback events](../app/src/audio/events.ts). Compare displayed frets and sounding pitches after changing capo or key. Verify that editing preserves compatible guitar choices. The [writing handoff](handoff/07-writing-workflow.md) records earlier workflow decisions.

## Melody and search

- For Melody Builder, trace the [draft and chord selection](../app/src/studio/melody/melodyState.ts) into the [view](../app/src/studio/melody/melodyView.ts). Check [scale feel](../app/src/studio/melody/scaleFeel.ts) and [chord stability](../app/src/studio/melody/chordStability.ts) for note guidance.
- For Smart Search, inspect the [local search engine](../app/src/studio/smartSearch/engine.ts) and [tone recipes](../app/src/studio/smartSearch/toneRecipes.ts). Device filtering lives separately in [deviceBrowser.ts](../app/src/studio/deviceBrowser.ts).

## Focused checks

Pick the relevant group from the repository root. The browser scripts use the built studio running under `npm run preview`.

```sh
node --experimental-strip-types --test app/tests/{chord-display,guitar-workbench,picking}.test.ts
node --experimental-strip-types --test app/tests/{melody-regressions,smart-search-relevance,device-browser-wave02}.test.ts
node scripts/browser-voicings.mjs
node scripts/browser-writing.mjs
```
