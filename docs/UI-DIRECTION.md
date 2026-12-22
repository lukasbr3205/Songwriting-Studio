# Pocket Rehearsal · UI Direction (Ink & Copper)

**Pass 01 of 12 — Visual Identity & Design Token System**
**Baseline:** `feat/gemini-studio-integration` (`f18f78b21702a56e3e8f4ca0adbc959a0f7507bc` / `Pocket-Rehearsal-Integrated.zip`)
**Topic Branch:** `feat/pocket-ui`

---

## 1. Visual Philosophy — Music Ahead of Chrome

Pocket Rehearsal is a local-first songwriting studio for guitarists and singers. Its **Ink & Copper** visual language keeps surrounding studio chrome quiet, low-glare, and structured so the musical artifacts — arrangement clips, chord strips, notation, fretboard diagrams, and vocal takes — carry the visual weight.

- **Quiet chrome, deliberate accents:** Inert utility controls (`Save`, idle `Play`, idle `Live Rig / Rec`, header actions, and outlined arrangement controls) use calm elevated surfaces with crisp boundaries rather than saturated fills.
- **One primary commit accent:** Warm **amber copper** (`#E29547` dark / `#E08E3A` light) with dark ink is reserved for the active primary commit action (`Update chord clip`) and active selection highlights.
- **Semantic state colors only when active:**
  - **Mint** (`#44CA97` dark / `#1B8E64` light) fills `#play` only while `.is-playing` is active; at rest it appears as a subtle 3px left indicator bar.
  - **Coral** (`#EA6D7A` dark / `#E56472` light) fills `#record` only when armed/recording or for warnings; at rest it appears as a subtle 3px left indicator bar.
  - **Clear sky blue** (`#67C3FF` dark / `#0B6CB8` light) is reserved exclusively for `:focus-visible` keyboard focus rings so focus is never confused with selection or playback state.
- **Grayscale-distinguishable selection:** Selected tabs, clips, pills, and track rows combine a distinct boundary/ring with a structural accent bar (bottom bar on tabs, left accent bar on rows/controls) so state remains legible without color.

---

## 2. Semantic Design Tokens (`app/design-system.css`)

### Surfaces, Dividers & Control Boundaries

| Token | Dark (`:root`) | Light (`[data-theme="light"]`) | Role |
| :--- | :--- | :--- | :--- |
| `--pr-bg` / `--bg` | `#151B21` | `#F5F2EB` | Ink-blue / warm-paper studio canvas |
| `--pr-recessed` / `--recessed` | `#10151A` | `#EAE5DA` | Recessed bars, transport well, timeline wells |
| `--pr-surface` / `--panel` | `#1B222A` | `#FCFBF7` | Primary panels, inspector, dock body |
| `--pr-elevated` / `--panel-2` | `#232B32` | `#F1EDE4` | Header bar, raised controls, hover cards |
| `--pr-divider` / `--hairline` | `#2E3740` | `#D6CFC1` | Hairline structural dividers |
| `--pr-border` / `--line-strong` | `#4B5866` | `#867F72` | Meaningful control & input boundaries (≥ 3:1) |

### Typography & Ink

| Token | Dark | Light | Role |
| :--- | :--- | :--- | :--- |
| `--pr-ink` / `--ink` | `#F2EFE9` | `#1B2229` | Primary UI text & labels (≥ 14:1 on canvas) |
| `--pr-ink-2` / `--ink-2` | `#C8D0D8` | `#404A54` | Secondary labels & metadata |
| `--pr-muted` / `--muted` | `#9AA5B1` | `#5B646E` | Supporting captions & micro-labels (≥ 4.5:1) |
| `--font-ui` | `"IBM Plex Sans"` | `"IBM Plex Sans"` | Controls (`13–14px`), supporting labels (`12px`) |
| `--font-mono` | `"IBM Plex Mono"` | `"IBM Plex Mono"` | Fixed-width tabular numerals (`Bar · Beat`, `Time`, `BPM`, `Meter`, meters) |
| `--font-serif` | `"Source Serif 4"` | `"Source Serif 4"` | Lesson & guide reading prose (`16.5px`, `1.65` line-height) |

### Semantic Accents & Keyboard Focus

| Token | Dark | Light | Role |
| :--- | :--- | :--- | :--- |
| `--pr-accent` / `--accent` | `#E29547` | `#E08E3A` | Primary commit fill (paired with `#14181C` / `#17130E` ink) |
| `--pr-accent-text` | `#EAA55E` | `#9A5311` | High-contrast amber text on surface |
| `--pr-play` / `--mint` | `#44CA97` | `#1B8E64` | Active playback fill & left indicator |
| `--pr-rec` / `--coral` | `#EA6D7A` | `#E56472` | Active record / warning fill & left indicator |
| `--pr-focus` / `--focus-ring` | `#67C3FF` | `#0B6CB8` | `:focus-visible` `2px` outline (`2px` offset) |

### Rhythm, Corners, Control Heights, Motion & Density

- **Spacing rhythm:** `4px` base grid (`--sp-1: 4px`, `--sp-2: 8px`, `--sp-3: 12px`, `--sp-4: 16px`, `--sp-5: 20px`, `--sp-6: 24px`) with `2px` optical nudge (`--sp-0: 2px`).
- **Corners:** Restraint across chrome (`--r-sm: 3px`, `--r-md: 4px`, `--r-lg: 5px`).
- **Control heights:** `--ctrl-sm: 28px`, `--ctrl-md: 32px`, `--ctrl-lg: 36px`; default bottom dock `--dock-h: 248px` (preserved for resize and layout contract).
- **Motion:** `--dur-fast: 110ms`, `--dur-base: 160ms`, `--ease-std: cubic-bezier(0.2, 0.7, 0.2, 1)`, respecting `prefers-reduced-motion: reduce`.

---

## 3. Inspected BEFORE vs. AFTER Measurements (Real Chrome, `dist/`)

### Layout & Above-the-Fold Space (`Blue Hour` project)

| Metric | BEFORE | AFTER | Delta |
| :--- | :--- | :--- | :--- |
| `1440×900` Dark — `header.top` height | `47px` | `45px` | `−2px` |
| `1440×900` Dark — `section.transport` height | `74px` | `53px` | `−21px` |
| `1440×900` Dark — `firstClipTop` (`y`) | `372px` | `341px` | **`−31px` higher** |
| `1440×900` Dark — Full visible lanes | `4 / 4` | `4 / 4` | Preserved |
| `390×844` Mobile — Horizontal overflow (`scrollWidth`) | `390px` (0) | `390px` (0) | `0px` overflow |
| `390×844` Mobile — `section.transport` height | `218px` | `195px` | `−23px` |
| `390×844` Mobile — `firstClipTop` (`y`) | `763px` | `728px` | **`−35px` higher** |

### Computed Styles & Contrast Audit (Toolbar, Lane, Form)

| Element (Surface) | Theme | Computed Ink / Fill / Border | Contrast |
| :--- | :--- | :--- | :--- |
| **Canvas** (`body`) | Dark | `rgb(242, 239, 233)` on `rgb(21, 27, 33)` | **15.12 : 1** (AAA) |
| **Canvas** (`body`) | Light | `rgb(27, 34, 41)` on `rgb(245, 242, 235)` | **14.37 : 1** (AAA) |
| **Toolbar** (`header.top`) | Dark | `rgb(242, 239, 233)` on `rgb(35, 43, 50)`, bottom `rgb(46, 55, 64)` | **12.56 : 1** |
| **Toolbar** (`header.top`) | Light | `rgb(27, 34, 41)` on `rgb(252, 251, 247)`, bottom `rgb(214, 207, 193)` | **15.60 : 1** |
| **Toolbar calm button** (`#save` / idle `#play`) | Dark | `rgb(242, 239, 233)` on `rgb(43, 52, 61)`, border `rgb(75, 88, 102)` | **11.01 : 1** text / **3.0+ : 1** boundary |
| **Toolbar calm button** (`#save` / idle `#play`) | Light | `rgb(28, 35, 42)` on `rgb(240, 236, 227)`, border `rgb(134, 127, 114)` | **13.46 : 1** text / **3.6 : 1** boundary |
| **Arrangement lane** (`.lane`) | Dark | `rgb(242, 239, 233)` on `rgb(21, 24, 29)`, divider `rgb(46, 55, 64)` | **15.4 : 1** (`58px` height) |
| **Arrangement lane** (`.lane`) | Light | `rgb(27, 34, 41)` on `rgb(242, 237, 227)`, divider `rgb(220, 213, 199)` | **13.6 : 1** (`58px` height) |
| **Form input** (`#project-name`) | Dark | `rgb(242, 239, 233)` on `rgb(20, 22, 26)`, border `rgb(75, 88, 102)` | **15.9 : 1** text / **3.0+ : 1** boundary |
| **Form input** (`#project-name`) | Light | `rgb(28, 35, 42)` on `rgb(248, 246, 242)`, border `rgb(134, 127, 114)` | **14.70 : 1** text / **3.6 : 1** boundary |
| **Primary commit button** (`#apply-chords`) | Dark | `rgb(20, 24, 28)` on `rgb(226, 149, 71)` | **8.1 : 1** (AAA) |
| **Primary commit button** (`#apply-chords`) | Light | `rgb(23, 19, 14)` on `rgb(224, 142, 58)` | **7.7 : 1** (AAA) |
| **Keyboard focus** (`:focus-visible` on `#record`) | Dark | `2px solid rgb(103, 195, 255)` (`#67C3FF`) | **7.3 : 1** on `#232B32` / **9.0 : 1** on `#151B21` |
| **Keyboard focus** (`:focus-visible`) | Light | `2px solid rgb(11, 108, 184)` (`#0B6CB8`) | **5.2 : 1** on `#F5F2EB` / **5.6 : 1** on `#FCFBF7` |

### Self-Hosted Offline Fonts Verified (`document.fonts`)
- `IBM Plex Sans` (400, 500, 600) — loaded from `app/fonts/`
- `IBM Plex Mono` (400, 500, 600) — loaded from `app/fonts/`
- `Source Serif 4` (400, 600) — loaded from `app/fonts/`
- Zero remote font requests.
