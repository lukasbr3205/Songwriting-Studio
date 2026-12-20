# Step 03 Handoff — Multitrack Arrangement Editor

## 1. Input Revision & Branch
- **Repository of record:** `https://github.com/lukasbr3205/Songwriting-Studio`
- **Accepted Step 02 Base Commit:** `0369081b7d9a1e46d6c8ffedfe82845f13af997a` (`gemini/02-visual-system`)
  - `Studio-02.zip` SHA-256: `32a5c94f71ae80375324febe9466a15706e9b3622c5ed0ef8be5956921102bcf`
  - `Step-02.patch` SHA-256: `4ce78bef55763f144976ebbd00efa09587759422ec04d40a49e6758261e1ff95`
- **Active Topic Branch:** `gemini/03-arrangement` (local commit only; not pushed or merged to `main`)

## 2. Coordinate System & Overlap Policy

### Coordinate System (`app/src/studio/arrangementCoord.ts`)
- **Single source of truth:** `ArrangementCoord` maps between musical ticks (`PPQ = 480`), meter-aware `bar:beat`, elapsed seconds (via `TempoMap`), canvas/DOM pixels (`pxPerBeat = zoom`, `pxPerTick = zoom / PPQ`), and horizontal `scrollLeft`.
- **Meter-aware ruler & snapping:** `computeRulerBars()` walks actual `MeterMap` segments (e.g., `4/4` → `3/4` or `6/8`) so bar lines, bar numbers, beat subdivisions, and `bar` / `beat` snap modes always align to the active time signature without cumulative rounding drift.
- **Snap modes (`SNAP_OPTIONS`):** `off` (1 tick), `bar`, `beat`, `1/4` (480), `1/8` (240), `1/16` (120), `1/8T` (160), and `1/16T` (80) — all exact integer divisors of `PPQ = 480`.
- **Pointer-anchored zoom & fitting:** `anchoredZoomScrollLeft()` keeps the tick under the pointer fixed on Ctrl/Cmd+Wheel zoom; `fitRangeZoom()` fits the full song or current selection cleanly inside the visible viewport.

### Legal Destinations & Overlap Policy (`app/src/studio/arrange.ts`)
- **Strict track-kind compatibility:** Chord clips move only to `chord` tracks, drum clips only to `drum` tracks, pitched MIDI clips only to `midi` tracks, and audio clips only to `audio` tracks. Cross-kind drops are visually flagged as `.drop-invalid` during pointer preview and rejected cleanly on release (never silently converting or dropping clips).
- **Non-destructive overlap policy (`OverlapPolicy = "reject" | "new-lane"`):**
  - Default drag/move uses `"reject"`: if any clip in a single- or multi-selection move would overlap an unselected clip on its target track, the entire atomic transaction is rejected and the prior arrangement state is preserved untouched.
  - Explicit `"new-lane"` mode (`Dup → Lane` in the inspector / `moveClips(..., "new-lane")`) allocates a fresh compatible lane for colliding clips so existing material is never overwritten or truncated.
- **View preferences separated from musical data (`app/src/studio/arrangementPrefs.ts`):** Zoom, snap mode, lane height, follow-playhead, loop-pinning, and minimap visibility persist in `localStorage` (`pr-arrange-prefs-v1`) without dirtying or mutating the `Project` record.

## 3. Summary of Changes
- **Schema (`app/src/storage/project.ts`):** Backward-compatible v2 optional fields `ClipBase.name`, `AudioClip.recordedBpm`, `AudioClip.sourceDurationSeconds`, and `Project.sections` (`SectionMarker[]`, validated and sorted, `LIMITS.sections = 200`). Existing v1/v2 projects, IDs, and migrations remain intact.
- **Coordinate authority (`app/src/studio/arrangementCoord.ts`):** Meter-aware bar/beat grid, all 8 snap modes (including triplets), pointer-anchored zoom math, range fitting, and elapsed-time formatting.
- **Pure arrangement operations (`app/src/studio/arrange.ts`):**
  - Preserved legacy exports (`splitClip`, `moveClip`, `loopRange`, `editNote`, `swingDrums`).
  - Added `splitCrossingNotes?: boolean` on `splitClip` (UI uses `false` so held MIDI notes truncate at the cut cleanly without duplicate note-on events).
  - Added `rejoinClips`, `trimClipLeft`, `trimClipRight` (audio left-trim integrates `offsetSeconds` through `TempoMap` across tempo boundaries and allows non-destructive recovery back to `0.00s`), `moveClips` (atomic multi-clip drag preserving relative tick and track offsets), `duplicateClips` (fresh IDs while retaining `audioId`), `renameClip`, `renameTrack`, `setTrackColor`, `reorderTrack`, and section marker CRUD.
- **Waveform peak cache (`app/src/studio/recording.ts`):** Multi-resolution `WaveformMipmap` cache (`WeakMap<AudioBuffer, WaveformMipmap>` + ID lookup, levels `[64, 256, 1024, 4096]`, stereo per-channel + combined peaks) and visible-slice canvas renderer `drawWaveformSlice` so zooms/scrolls never rescan raw PCM per frame.
- **Zero-re-render gesture engine & minimap (`app/src/studio/arrangementView.ts`):** Pointer-captured single/multi-clip drag (GPU `transform` preview + single validated commit on release), left/right edge trim, draggable ruler loop brace & handles, marquee box selection, floating numeric `.timeline-hud`, edge auto-scroll, `Escape`/`pointercancel`/`blur` exact-state cancellation, Ctrl/Cmd+Wheel pointer-anchored zoom, and coarse-pointer / 390px touch-scroll safety.
- **Arrangement UI & CSS (`app/src/studio/main.ts`, `app/arrange.css`, `app/design-system.css`):** Sticky ruler & track headers, variable `--lane-h` (`S`/`M`/`L`), merged explicit + derived section bar and top-aligned ruler flags (zero bar-number overlap), interactive minimap, single GPU-composited `#playhead-global`, follow-playhead yielding to manual scroll, keyboard shortcuts (`+`/`-`/`0`, `ArrowLeft`/`ArrowRight` nudge, `Cmd/Ctrl+A`, `Escape`), accessible clip & track context menus (right-click, `Shift+F10`, track `⋯` button), and numeric inspector controls (clip/track rename, color swatches, track reorder, Rejoin, Dup → Lane, audio anchor badge & Recover trimmed start).

## 4. Verification Evidence

### Test Hardware & Runtime
- **OS / Kernel:** Linux `6.12.105+` (`x86_64`)
- **CPU / RAM:** 2 vCPUs, 7.8 GiB RAM
- **Node.js:** `v24.1.0`
- **Browser:** Real Chrome (`/usr/bin/google-chrome`, Playwright `playwright-core`)

### Unit & Type Checks (`npm run check && npm run build`)
- `tsc -p tsconfig.json`: **0 errors**
- `npm test` (`app/tests/*.test.ts`): **222 / 222 passed** (including 5 new adversarial & stress tests in `app/tests/arrangement-editor.test.ts` covering 2 tempo changes, 4/4 → 3/4 meter change, rests, held MIDI note split + rejoin, capo fingerstyle clip trim invariants, stereo audio left-trim across tempo boundaries + recovery to `0.00s`, multi-clip drag, legal targets, overlap policies, muted lane preservation, and 24-track × 128-bar validation).
- `npm run build`: **Succeeded** (`dist/`).

### Real-Chrome Browser Suites (against `npm run preview`)
1. `scripts/browser-arrangement.mjs`: **PASS** — Sticky headers/ruler, snap `1/8T`, lane height, zoom, section marker add/jump, clip rename, Ctrl+click multi-select, split + rejoin, drag + live HUD + `Escape` exact restore, invalid cross-kind drop rejection, right-click context menu + `Escape`, loop brace, **24-track × 128-bar real-Chrome drag benchmark (41 samples: median 4.3 ms, p95 6.0 ms, max 8.1 ms)**, and **390×844 mobile layout (0 px horizontal overflow, `touch-action: pan-x pan-y`)**.
2. `scripts/browser-smoke.mjs`: **PASS**
3. `scripts/browser-voicings.mjs`: **PASS**
4. `scripts/browser-waves.mjs`: **PASS**
5. `scripts/browser-foundation.mjs`: **PASS**
6. `scripts/browser-visual-system.mjs`: **PASS**
- **Visual audit:** Inspected rendered screenshots of Dark Studio (`1440×900`), Warm Studio (`1440×900`), and Mobile (`390×844`); fixed ruler `.section-flag` vertical sizing so section flags and bar numbers sit in distinct bands with zero overlap.

## 5. Known Limitations & Step 04 Preservation Rules
- **Known limitations:** Audio clips remain unstretched real-time recordings (source-anchored via `offsetSeconds` and `recordedBpm` badge; time-stretching/pitch-shifting is out of scope for Step 03). Virtualized horizontal DOM culling of clips is not yet needed at 24×128 (4.3 ms median drag latency), though very large multi-thousand-clip sessions would benefit from windowing in a later pass.
- **Preserve in Step 04:**
  - Keep `ArrangementCoord` (`app/src/studio/arrangementCoord.ts`) as the single tick ↔ pixel ↔ bar:beat ↔ seconds authority.
  - Keep `pr-arrange-prefs-v1` view preferences separate from musical `Project` persistence.
  - Preserve existing DOM IDs/selectors (`#timeline-step`, `#timeline-minimap`, `#playhead-global`, `#context`, `.clip`, `.lane`, `.loop-band`, `.section-chip`) and all 6 browser verification suites.
