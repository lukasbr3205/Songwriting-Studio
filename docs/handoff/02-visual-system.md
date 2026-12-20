# Pocket Rehearsal — Step 02 Handoff: Visual System & Typography

**Step:** `02 OF 10` — Redesign the Whole Interface and Typography
**Topic Branch:** `gemini/02-visual-system` (local-only commit; not pushed to GitHub)
**Repository of Record:** `https://github.com/lukasbr3205/Songwriting-Studio`

---

## 1. Input Revision & Baseline

- **Base Revision:** Step 01 (`gemini/01-studio-foundation`, commit `66599f8a09391f0b0ed96533ff13f97a3b326a7b`, `Studio-01.zip` SHA-256 `abc4f58280ef13afc2c6dda3ffb3275b95ee52361f6ebef5de84869397a24795`).
- **Untouched Baseline:** Preserved outside the working tree for `Step-02.patch` verification via `git apply --check`.
- **Single Design System Owner:** `app/design-system.css` is loaded last in `app/index.html`, `app/guide.html`, and `app/notes.html`, acting as the single authoritative owner for fonts, color tokens, spacing, radii, responsive rules, high-contrast/reduced-motion rules, and print styles.

---

## 2. Before vs. After Visual Audit

Real Chromium screenshots and computed layout metrics were captured before and after across both themes (`dark` and `light`), all core views (`Studio`, `Melody`, `Songbook`, `Lessons`, `Ear Lab`, `Sound Browser`, `FX Rack`, `Smart Search`, `guide.html`, `notes.html`), and 4 viewports (`1440×900`, `1280×800`, `1024×768`, `390×844`):

| Metric / Surface | Before (Step 01) | After (Step 02) |
|---|---|---|
| **Desktop Global Nav (`1440×900`, `1280×800`, `1024×768`)** | 93–103 px (wrapped onto 2 rows; `Ear Lab` & `Studio Guide` dropped to row 2) | **47 px** single non-wrapping row across all desktop widths |
| **Typography** | Generic system sans-serif everywhere; no editorial serif; non-tabular counters | Self-hosted **IBM Plex Sans** (UI), **IBM Plex Mono** (tabular numerals for bar/beat, elapsed time, BPM, meter), **Source Serif 4** (Lessons, Songbook, Guide, Notes) |
| **Transport Readout** | Bar · Beat only (`001 : 01`); save status buried in footer | Bar · Beat (`001 : 01`) + live **Elapsed Time (`0:00.0`)** + inline **`Saved` / `Unsaved`** pill |
| **Visual Restraint** | Neon green glowing pill Play button, 14–16 px SaaS card radii, `☀ Light` / `☾ Warm Dark` emoji toggle, `✨ Ask AI Smart Search` copy | Crisp **3–6 px** DAW radii, flat 1 px hairline borders, zero decorative glows, crisp SVG theme icons (`theme.ts`), plain musical labeling |
| **Workspace Ergonomics** | No left browser rail, no horizontal bottom-dock splitter, no `Reset layout`, inspector close dropped focus to `document.body` | Collapsible left `#studio-browser`, keyboard-accessible `#dock-resizer` & `#resizer` persisted per viewport (`pr-layout-v1`), **File → Reset layout**, and inspector close returns focus to active track header |
| **Mobile `390×844`** | Stacked 176 px header + giant wrapped `+ Track` pills | Compact header with labeled **Menu** drawer for secondary controls, 1-tap workspace nav, horizontally scrollable `+ Track` strip, 0 px document overflow |
| **Contrast (Dark / Light)** | Legacy muted/light surfaces | Dark `#171A1D` / `#F1EFE8` (**15.1:1**), Light `#F4F1EA` / `#1E2226` (**14.2:1**) — exceeds WCAG AAA |

---

## 3. Design System Reference (Tokens, Fonts & Component Recipes)

### Self-Hosted Typography (`app/fonts/`, 376 KB total, Zero Remote Font Requests)
All bundled WOFF2 files are licensed under the **SIL Open Font License Version 1.1** (full license texts included in `app/fonts/`):
- **IBM Plex Sans** (`400`, `500`, `600`, `latin` + `latin-ext`) — `app/fonts/LICENSE-IBM-PLEX-SANS.txt`
  - Stack: `--font-sans: "IBM Plex Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;`
  - Usage: `13–14px` controls, `11–12px` secondary instrument labels.
- **IBM Plex Mono** (`400`, `500`, `600`, `latin` + `latin-ext`) — `app/fonts/LICENSE-IBM-PLEX-MONO.txt`
  - Stack: `--font-mono: "IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;`
  - Usage: Bar/beat (`#position`), elapsed time (`#elapsed`), BPM, meter, diagnostics, step numbers (`font-variant-numeric: tabular-nums`).
- **Source Serif 4** (`400`, `600`, `400 italic`, `latin` + `latin-ext`) — `app/fonts/LICENSE-SOURCE-SERIF-4.txt`
  - Stack: `--font-serif: "Source Serif 4", Georgia, "Iowan Old Style", "Times New Roman", serif;`
  - Usage: `17.5px` / `1.68–1.72` leading, `68ch` reading measure for Lessons, Songbook, `guide.html`, and `notes.html`.
- Tested accented names and musical symbols: `Björk`, `Dvořák`, `F♯m7♭5`, `CΔ`, `BØ`.

### Color Tokens (`app/design-system.css`)

| Token | Dark Graphite (Default) | Warm Paper Light (`[data-theme="light"]`) | Role |
|---|---|---|---|
| `--pr-bg` / `--bg` | `#171A1D` | `#F4F1EA` | App canvas |
| `--pr-surface` / `--surface` | `#22272B` | `#FCFBF8` | Panels, headers, inspector |
| `--pr-recessed` | `#1B1F23` | `#EAE5DB` | Transport bar, inputs, recessed wells |
| `--pr-border` / `--border` | `#394148` | `#CFC8BA` | 1 px structural hairlines |
| `--pr-ink` / `--text` | `#F1EFE8` | `#1E2226` | Primary text |
| `--pr-muted` / `--muted` | `#B4BFC5` | `#525A62` | Secondary labels & metadata |
| `--pr-accent` / `--accent` | `#F2B56D` | `#9E540B` | Active editing, selection, `:focus-visible` |
| `--pr-play` / `--play` | `#3FB88B` | `#1E7E5B` | Transport Play & saved state |
| `--pr-rec` / `--rec` | `#E25B6A` | `#BD3144` | Record, clipping, destructive actions |

### Radii, Spacing & Component Recipes
- **Radii:** `--r-sm: 3px` (chips, clips, compact toolbar buttons), `--r-md: 5px` (controls, inputs, LCD), `--r-lg: 6px` (panels, browser rail, dialogs).
- **Splitters:** Vertical `#resizer` (`--side`, clamped `260–480px`, default `308px`) and horizontal `#dock-resizer` (`--dock-h`, clamped `180–520px`, default `248px`) support both pointer drag and arrow-key resizing without interrupting audio playback, persisted per viewport bucket in `localStorage["pr-layout-v1"]`.
- **Print Styles:** `@media print` renders white paper (`#ffffff`), black ink (`#111111`), `Source Serif 4` `11.5pt`, and hides interactive navigation/filter chrome on `guide.html` and `notes.html`.

---

## 4. Summary of Changed & Added Files

- **`app/fonts/*` (new):** 18 minimal WOFF2 font subsets (IBM Plex Sans, IBM Plex Mono, Source Serif 4) + 3 SIL OFL 1.1 license files.
- **`app/design-system.css` (new):** Single authoritative visual system, typography, tokens, DAW layout, responsive drawer, reduced-motion, forced-colors, and print rules.
- **`app/index.html`, `app/guide.html`, `app/notes.html`:** Loaded `./design-system.css` last, updated `theme-color`, added `#elapsed`, `#save-pill`, `#mobile-menu-btn`, and `Reset layout` menu item.
- **`app/src/studio/theme.ts`:** Replaced emoji toggle text with crisp accessible SVG sun/moon icons, synced `<meta name="theme-color">`, preserved `"pocket-rehearsal-theme"` cross-tab sync.
- **`app/src/studio/soundBrowser.ts`:** Replaced `✨ Ask AI Smart Search` with `Search tones & lessons`.
- **`app/src/studio/main.ts`:** Wired live elapsed time in `renderTransport()`, `#save-pill` in `setHeader()`, collapsible `#studio-browser`, horizontal `#dock-resizer`, viewport-keyed `pr-layout-v1` persistence, `Reset layout`, focus restoration to active track on inspector close, and mobile drawer toggle (auto-closing on `switchView`).
- **`scripts/build.mjs` & `scripts/serve.mjs`:** Bundled `design-system.css` and `app/fonts/` into `dist/` and added `font/woff2` / `image/svg+xml` MIME types.
- **`scripts/browser-waves.mjs`:** Updated line 35 palette assertion from legacy `#17191d` / `#f6f3ed` to the new intentional Step 02 palette `#171A1D` / `#F4F1EA`.
- **`scripts/browser-visual-system.mjs` (new):** Repeatable real-Chrome verification of self-hosted fonts, WCAG contrast, live theme switch & dock resize while playing, browser rail, inspector focus return, Reset layout, accented/musical glyphs, 390 px drawer & overflow, and standalone `guide.html` / `notes.html`.

---

## 5. Test Evidence (Node v24.1.0 + Real Chromium)

| Command | Result |
|---|---|
| `npm run check` | **0 TypeScript errors**, **217 / 217 unit tests passed** |
| `npm run build` | Clean `dist/` build including `design-system.css` and `dist/fonts/` |
| `node scripts/browser-smoke.mjs` | **PASS** |
| `node scripts/browser-waves.mjs` | **PASS** |
| `node scripts/browser-education.mjs` | **PASS** |
| `node scripts/browser-sessions.mjs` | **PASS** |
| `node scripts/browser-foundation.mjs` | **PASS** |
| `node scripts/browser-visual-system.mjs` | **PASS** |

---

## 6. Limitations & What Step 03 Must Preserve

- **Local-Only Git Commit:** Committed locally on `gemini/02-visual-system`; not pushed to GitHub.
- **VM Loopback Proxy Note:** As in Step 01, the sandbox's managed Chromium policy blocks `127.0.0.1` while permitting `[::1]`; all 6 browser scripts ran unmodified against `npm run preview` (`127.0.0.1:4173`) via a local `[::1]:4173` forwarder.
- **Preserve in Step 03+:**
  1. Keep `app/design-system.css` as the single last-loaded token/layout owner and do not introduce remote font links or emoji UI labels.
  2. Keep self-hosted `app/fonts/` and their SIL OFL 1.1 license files bundled in `scripts/build.mjs`.
  3. Preserve `#elapsed`, `#save-pill`, `#studio-browser`, `#dock-resizer`, `#resizer`, `pr-layout-v1`, `Reset layout`, and `"pocket-rehearsal-theme"` cross-tab sync.
  4. Preserve all Step 01 persistence/audio/diagnostics invariants, all 217 unit tests, and all 6 browser verification suites.
