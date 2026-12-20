# Handoff 06 — Mix, Automate and Export a Finished Demo

- **Step:** 06 of 10 (`gemini/06-mixer-export`)
- **Base Commit (Step 05):** `5d4039c6d59bbf17c8f9b2fb7402bba6245cd0b4`
- **Repository of Record:** `https://github.com/lukasbr3205/Songwriting-Studio`

---

## 1. Signal Flow Architecture (`MixGraph`)

Playback (`WebAudioSink`) and offline WAV/stem rendering (`wav.ts`, `stems.ts`) share a single graph builder (`app/src/audio/mixGraph.ts`) and timing contract (`TempoMap` + `automation.ts`):

```text
Track Source (Synth / Sampler / AudioBufferSourceNode)
  │
  ▼
[Input Trim (trimDb, -24..+24 dB)]
  │
  ▼
[Track Inserts (plugins.ts / ampRack.ts)]
  ├─ Amp & Cab Sim (bypassAmp, click-free crossfade)
  ├─ Compressor (bypassComp, threshold/ratio/attack/release/makeup + live GR tap)
  ├─ Parametric EQ (bypassEq: variable HPF, LPF, Low shelf, Mid bell freq/Q/gain, High shelf, Presence)
  └─ Color / Mod / Space (Tape, Chorus, Phaser, Tempo-Synced Delay, Reverb)
  │
  ├──► (if preFader) ──► [Room Send] ──► Shared Room Return Bus ──┐
  ├──► (if preFader) ──► [Delay Send] ─► Shared Delay Return Bus ─┼──► [Master Bus]
  ▼                                                               │      ├─ Master Trim (dB)
[Channel Fader (gainDb, -60..+12 dB)]                             │      ├─ Optional Safety Limiter
  │                                                               │      ├─ Stereo Peak + RMS Meter Tap
  ▼                                                               │      └─ Destination
[Equal-Power Pan (-1..+1, cos/sin law)]                           │
  │                                                               │
  ├──► [Post-Fader Stereo Peak + RMS Meter Tap]                   │
  ├──► (if !preFader) ─► [Room Send]  ──► Shared Room Return Bus ─┤
  ├──► (if !preFader) ─► [Delay Send] ──► Shared Delay Return Bus ┤
  ▼                                                               │
[Output Bus] ──► "master" ────────────────────────────────────────┤
             └─► "group" ──► [Group Bus (Fader, Pan, M/S, Meter)] ┘
```

### Routing & Solo/Mute Contract
- **No duplicate gain/pan/FX:** Track `gainDb`, `pan`, `trimDb`, sends, and inserts are applied once inside `MixGraph`.
- **Single shared returns:** Room (shared impulse-response convolver) and Delay (shared tempo-aware stereo delay) are instantiated once per graph, never per note.
- **Validation & deletion fallback:** `validateProject` rejects dangling `outputBus` references, invalid send targets, and bus feedback cycles (`group -> group` or `return -> group`). Deleting or clearing a bus target falls back safely to `"master"`.
- **Nested Solo/Mute/Solo-Isolate:** `computeEffectiveAuditState` resolves `mute`, `solo`, and `soloIsolate` consistently across tracks, Group Bus, and shared Room/Delay returns.

---

## 2. Key Changes by Module

| Area | Files | Summary |
| --- | --- | --- |
| **Schema & Routing** | `app/src/storage/project.ts` | Added `trimDb`, `outputBus`, `soloIsolate`, `sends`, `automation` on `Track`; `project.mix` (`group`, `room`, `delay`, `master`); `midFreq`, `midQ`, `delaySync`, `delayDiv`, `bypassAmp`, `bypassComp`, `bypassEq`, `bypassMod` on `TrackFx`. Backward-compatible defaults preserve older projects. |
| **Automation Engine** | `app/src/audio/automation.ts`, `app/src/audio/tempo.ts`, `app/src/audio/transport.ts`, `app/src/audio/events.ts` | Tick-based lanes (`gainDb`, `pan`, `roomSend`, `delaySend`) with `linear` and `hold` curves, bypass, pre-first-point hold, identical-tick step jumps, tempo-change ramp scheduling, seek-into-ramp evaluation, loop-wrap re-anchor, and offline render parity. |
| **Unified Mix Graph & DSP** | `app/src/audio/mixGraph.ts`, `app/src/audio/plugins.ts`, `app/src/audio/ampRack.ts`, `app/src/audio/webAudioSink.ts` | Shared `MixGraph` builder, equal-power panner, RBJ EQ frequency-response calculation, live `DynamicsCompressorNode.reduction` tap, click-free bypass smoothing, tempo-synced delay conversion, stereo Peak + RMS + Peak Hold + Clip metering. |
| **WAV & Stem Export** | `app/src/audio/wav.ts`, `app/src/audio/stems.ts`, `app/src/studio/stemDialog.ts` | 44.1 kHz / 48 kHz export, Full Song vs Loop Range, 0–6 s tail, Dry Linear Stems vs Processed Stems (+ shared Room/Delay returns), clipping warning, accurate byte size estimate, `AbortSignal` cancellation, and aligned WAV + Standard MIDI DAW import guide. |
| **Mixer, FX & Automation UI** | `app/src/studio/mixerConsole.ts`, `app/src/studio/ampRackUi.ts`, `app/src/studio/automationUi.ts`, `app/src/studio/recording.ts`, `app/src/studio/main.ts`, `app/mixer-seq.css`, `app/amp-rack.css` | Aligned channel strips with track color, editable name, arm/M/S/SI, input trim, pre/post Room & Delay sends, FX badges, output bus selector, dB faders, stereo Peak+RMS+Hold+Clip meters updated on `rAF` without DOM/graph rebuilds, Group/Room/Delay buses, pinned non-overlapping Master strip, Compact/Expanded toggle, double-click reset, Shift fine adjust, keyboard nudges, typed numeric dB, interactive SVG automation editor, live RBJ EQ curve + GR meter + level-matched A/B compare in FX Rack. |
| **Studio Guide** | `app/src/studio/guide.ts` | Added plain-English guides for Mixing & Shared Buses, Automation & Rides, and Exporting WAV Stems + Standard MIDI into GarageBand / Logic / Ableton / Reaper. |
| **Tests** | `app/tests/mixer-automation-export-step06.test.ts`, `scripts/browser-mixer.mjs` | Deterministic unit suites + real-Chrome `OfflineAudioContext` DSP parity, Mixer/FX/Automation/Stem UI, and 0 px desktop/390 px mobile overflow verification. |

---

## 3. Verification Results

### Typecheck & Deterministic Unit Tests (`cd app && npm run check && npm run build`)
- `tsc -p tsconfig.json`: **0 errors**
- `npm test`: **238 / 238 passed (0 failed)**, including all 6 new Step 06 suites in `app/tests/mixer-automation-export-step06.test.ts`.
- `npm run build`: clean `dist/` bundle.

### Real-Chrome `OfflineAudioContext` DSP Parity & Browser Suites
1. **`scripts/browser-mixer.mjs` — PASS (0 console/page errors)**
   - Track fader `-6 dB` vs `0 dB` gain ratio: **`0.5011867`** (theoretical `0.5011872`)
   - Equal-power pan hard-left: `L = 0.3892`, `R = 0.0000`; center L/R diff: **`0.0000`**
   - Variable HPF (`200 Hz` on `60 Hz` sine): **`-100.99 dB`** attenuation
   - Dry linear stem sum vs dry mix max sample error: **`0.0000305`** (1 LSB of 16-bit PCM)
   - Shared Room Return tail RMS (post-clip tail): dry **`0.00000`**, wet **`0.00048`**
   - Offline volume automation ramp (`-18 dB → 0 dB`): **`3.387×`** RMS ratio
   - Export sample rates verified: **`44100 Hz`** & **`48000 Hz`** stereo WAV
   - UI verified: Group/Room/Delay/Master buses, Compact/Expanded view, Solo Isolate, Group routing, typed `-9.5 dB`, double-click reset to `0 dB`, SVG automation draw, FX Rack EQ curve + GR meter + per-module bypass + A/B compare, Stem Export dialog (`44.1/48 kHz` + DAW guide), **0 px horizontal overflow** at `1280×800` and `390×844` (screenshots visually inspected).
2. **`scripts/browser-recording.mjs` — PASS**
3. **`scripts/browser-smoke.mjs` — PASS**
4. **`scripts/browser-rig.mjs` — PASS**
5. **`scripts/browser-transfer.mjs` — PASS**
6. **`app/tests/browser-catalog.mjs` — PASS** (91 catalog voices rendered, cancellation and cleanup)

---

## 4. Honest Limitations & DAW Interchange
- **No proprietary `.band` export:** Pocket Rehearsal exports industry-standard bar-aligned **16-bit PCM WAV stems** (44.1 or 48 kHz) plus a tempo/meter-mapped **Standard MIDI File (`.mid`)**, which import cleanly in sync into GarageBand, Logic Pro, Ableton Live, Reaper, FL Studio, and Pro Tools.
- **Peak + RMS dBFS metering:** Meters report truthful digital stereo Peak, RMS, Peak Hold, and Clip indicators in dBFS; integrated ITU-R BS.1770 LUFS is intentionally not claimed.

---

## 5. Preservation Rules for Step 07
- Preserve `MixGraph` as the single signal-path authority for both live playback and offline renders.
- Preserve all `project.mix`, `Track.sends`, `Track.automation`, `Track.outputBus`, `Track.trimDb`, `Track.soloIsolate`, and `TrackFx` fields, IDs, and validation rules.
- Keep Master strip outside `.mixer-strips` so horizontal track scrolling never overlaps the pinned Master bus.
- Maintain all 238 unit tests and all 6 real-Chrome browser suites green.
