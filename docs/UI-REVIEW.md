# Pocket Rehearsal · Final UI Review (Passes 01–12)

Cumulative review of topic branch `feat/pocket-ui` against reviewed starting commit `f18f78b21702a56e3e8f4ca0adbc959a0f7507bc` (`feat/gemini-studio-integration`) and `docs/UI-DIRECTION.md` (Ink & Copper).

## 1. Before / After Measured Geometry (`Blue Hour`)

All "After (Pass 12)" values were measured directly in headless Google Chrome via `scripts/browser-pass12.mjs` against rebuilt `dist/`.

| Metric / Viewport | Starting Baseline | After Pass 01 | After Pass 12 (Final) |
| :--- | :--- | :--- | :--- |
| `1440×900` Dark — `header.top` height | — | `45px` | **`42px`** |
| `1440×900` Dark — `section.transport` height | — | `53px` | **`48px`** |
| `1440×900` Dark — Combined top chrome | — | `98px` | **`90px`** |
| `1440×900` Dark — First clip `top` (`y`) | — | `341px` | **`232px`** |
| `1440×900` Dark — Visible lanes / total | — | `4 / 4` | **`4 / 4`** |
| `390×844` Mobile Dark — Combined top chrome | — | `195px` (transport alone) | **`92px`** (`45px` header + `47px` transport) |
| `390×844` Mobile Dark — First clip `top` (`y`) | `~760px` | `728px` | **`296px`** (`-464px` vs baseline) |
| `390×844` Mobile Dark — Visible lanes / total | — | — | **`4 / 4`** |
| `320×640` Small Phone Dark — Combined chrome / `firstClipTop` | — | — | **`92px`** (single-row transport) / **`296px`** |
| `768×1024` Tablet Dark — Combined chrome / `firstClipTop` | — | — | **`90px`** / **`292px`** (`0px` overflow) |
| `1024×768` & `1280×720` Dark/Light — Horizontal overflow | — | — | **`0px`** |
| `720×450` (200% zoom) Light — Combined chrome / overflow | — | — | **`92px`** / **`0px`** (`3 / 4` lanes visible) |
| `844×390` Landscape Light — Horizontal overflow | — | — | **`0px`** |
| Actions to add an instrument track | — | — | **2 clicks** (`+ Track` → `Piano`) |
| Mixer last channel reachable (`8` channels incl. Master) | — | — | **Yes (`true`)** |
| Layout shift during playback start/stop | — | — | **`0px`** |
| Duplicate DOM IDs / unlabeled visible icon buttons | — | — | **`0` / `0`** |
| Console errors / unexpected external requests | — | — | **`0` / `0`** |

## 2. Pass 12 Fixes Applied

- **Sticky-chrome focus clearance (`app/design-system.css`):** Added `scroll-margin-top: 76px; scroll-margin-bottom: 28px;` on `:focus-visible` interactive controls and `scroll-margin-bottom: 72px` inside `dialog#record-dialog .live-rig-body` so keyboard focus never hides behind sticky transport or take bars.
- **Dialog viewport cap & focus restoration (`app/src/studio/main.ts`, `app/design-system.css`):** Capped standard `<dialog>` elements to `max-height: min(88dvh, 720px)` with internal scrolling and sticky `.diag-actions` / `.rq-actions`; switched `#midi-import-dialog` to `openModal(dlg)` with `pendingMidiImport = null` cleanup on `close`; guarded background `Escape` handlers behind `if (document.querySelector("dialog[open]")) return;`; expanded the quiz `Enter` guard to include ARIA button/tab/menuitem roles.
- **Safe-area insets & tablet/phone/zoom breakpoints (`app/index.html`, `app/design-system.css`):** Added `viewport-fit=cover` and `env(safe-area-inset-*)` padding on `header.top`, `section.transport`, and `footer.bar`; added zero-overflow `721px–1024px` tablet/narrow-desktop rules; prevented `section.transport` from wrapping to two rows on `320×640`; disabled sticky transport at `<=720px` and `<=500px` height (200% zoom); added `scroll-padding-bottom: 44px` on `.mel-grid-scroll`; adjusted track header widths on phones; and expanded `@media (pointer: coarse)` touch targets without `.track-head-actions` grid collisions.

## 3. Integration verification

The supplied ZIP passed all 306 manifest checks. The patch applied to `f18f78b21702a56e3e8f4ca0adbc959a0f7507bc` and reproduced the supplied Git tree `a187245ded89049315dc82b9c8a200bc168c9ca2` before integration edits. Use [the collaboration guide](COLLABORATION.md) to branch from the reviewed source.

All five originally reported browser failures reproduced. The tests now check both current theme colors and operate the collapsed mobile menu with actual clicks. Further fixes restore melody grid focus after redraw, keep track names above phone controls, prevent overlapping Mute and Solo targets, and give keyboard tooltips priority over incidental pointer events. The touch emulation check at 390px placed the first clip at 302px. Both 320px and 390px tracks showed their names.

The guitar panel now synchronizes the selected chord with Harmony and preserves custom picking dynamics on the right slot. Changing to strumming clears stored step metadata. Search opens the selected lesson or session. Live Rig separates reconnecting an input from starting a take and retains already captured audio for recovery after a save failure. Mixer and take indicators reflect routing and mute state.

Fresh installation used `npm ci --prefer-online`. TypeScript, **270/270 unit tests**, the production build and **33/33 Chrome suites** passed. The release audit loaded Studio, the lesson reader and the guide under `/studio-app/` with `nestedChecked: true`. Chrome used synthetic inputs for audio capture, pitch and MIDI. Physical latency, microphone characteristics and device compatibility still need real hardware checks.

### Reproduce the checks

Use Node 24 and installed Google Chrome. Run `npm ci`, `npm run check` and `npm run build`. In separate terminals start `npm run preview` and `npm run preview -- studio-app`. The second command serves only the nested build on port 4181. Leave the build unchanged until the suite completes.

```sh
set -e
for file in scripts/browser-*.mjs app/tests/browser-*.mjs
do
  if [ "$file" = scripts/browser-release-audit.mjs ]
  then
    node "$file" http://127.0.0.1:4173/ http://127.0.0.1:4181/studio-app/
  else
    node "$file"
  fi
done
```

GitHub Actions runs the install, typecheck, unit tests and build on this branch. Browser tests are local. Browser projects are isolated by origin, so back up any work before switching between local and hosted versions.
