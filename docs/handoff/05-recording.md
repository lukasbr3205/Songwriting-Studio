# Step 05 Handoff — Recording & Real Take Comping (`gemini/05-recording`)

## 1. Input Revision & Branch Provenance
- **Accepted Base Commit (Step 04):** `c22285ac56579809b0f2144efba82766c3af1c0b` (`gemini/04-midi-drums`)
- **Step 04 Reference Digests:**
  - `Studio-04.zip` SHA-256: `308ad789a2af1701ef31c895d0a95c88c5286c2686da12f716cdbd29ad4a9987`
  - `Step-04.patch` SHA-256: `c2b815b7415b88cfb5125ce78c415403cf3e265ae9526d2eb58af9cf2772da5e`
- **Topic Branch:** `gemini/05-recording` (local commit only; `main` untouched)

## 2. What Changed

### Model & Audio Engine (`app/src/storage/project.ts`, `app/src/audio/transport.ts`, `app/src/audio/events.ts`, `app/src/audio/webAudioSink.ts`, `app/src/audio/capture.ts`, `app/src/audio/liveInput.ts`)
- **Backward-Compatible Project Schema (`project.ts`):** Added validated optional Step 05 metadata on `AudioClip` (`takeId`, `parentTrackId`, `compGroupId`, `passNumber`, `recordedAt`, `hidden`, `discarded`, `fadeInMs`, `fadeOutMs`, `fadeCurve`, `offsetCompensationMs`, `latencySource`) and `Track` (`compGroupId`, `isComp`, `activeTakeId`, `armed`). Undefined optional fields are omitted on serialization so existing v2 schema and migration tests remain unchanged.
- **Exact Audio-Clock Downbeat & Independent Click Gain (`transport.ts`, `webAudioSink.ts`):** Added `Transport.play(startAtAudioTime?)` so playback and capture worklet share the exact same downbeat anchor timestamp; added independent `setClickGain(gain)` / `getClickGain()` passed to `webAudioSink.click(..., gainScale)`.
- **Symmetric Non-Destructive Seam Crossfades (`events.ts`, `webAudioSink.ts`):** `projectEventProvider` detects adjacent clips on the same track, computes symmetric overlap fades (equal-power sin/cos for uncorrelated takes, linear for correlated same-source splits, clamped to `<= 40%` of the shorter clip), and filters `discarded` takes out of live playback, `mixdown()`, `renderStems()`, and `projectEndTick()`. `webAudioSink.sample()` applies symmetric fade curves with `startAdjustSeconds` / `endExtendSeconds` identically across live playback, offline mixdown, and stem renders.
- **Worklet Capture & Input Safety (`capture.ts`, `liveInput.ts`):**
  - Hardened `"pocket-capture"` AudioWorklet with `outputs[0]?.[0]` guard, optional mono/stereo capture (`channels: 1 | 2`), exact `stopAtSeconds` punch-out frame boundary, and zero-drift loop pass splitting.
  - Added `unprocessed` music-input toggle (`echoCancellation: false`, `noiseSuppression: false`, `autoGainControl: false`), separate `monitorGainDb` (`setMonitorGainDb`), `GrantedInputInfo` (derived from `track.getSettings()`), `LatencyDisclosure` (derived from `ctx.baseLatency` / `ctx.outputLatency` — never invented), `listAudioInputsDetailed()` (explaining why browser labels are hidden before mic permission), and `classifyInputError()` (`NotAllowedError`, `NotReadableError`, `NotFoundError`, `OverconstrainedError`, `AbortError`).
  - Monitoring stays **OFF by default**; never silently enables monitoring or auto-reconnects a lost input. Stops all `MediaStreamTrack`s and releases worklets on cancel, failure, tab hide (`visibilitychange`), and modal close (including closing during a delayed permission grant).

### Recording Timing Engine & Live Rig (`app/src/studio/recordingEngine.ts`, `app/src/studio/recording.ts`, `app/src/studio/main.ts`)
- **Deterministic Recording Engine (`recordingEngine.ts`):** Pure functions for `computeRecordingPlan()`, `loopPassFrameRange()`, `sliceLoopPasses()` (zero cumulative bar drift across 10 passes at 44.1 kHz & 48 kHz + 150 ms partial-pass threshold), `applyOffsetCompensationNonDestructive()` (`+ms` = input arrived late -> advance clip `offsetSeconds`; `-ms` = early -> `TempoMap` tick shift), `resetOffsetCompensation()`, `generateLoopbackTestSignal()`, `measureLoopbackOffsetMs()`, `measureSeamDiscontinuity()`, and `goertzelMagnitude()`.
- **Compact Setup Strip & Live Rig (`recording.ts`, `main.ts`):**
  - Added track **Arm (`R`)** button (`[data-act="arm"]`) on audio tracks + inline Recording Setup Strip (`renderRecordingSetupStrip(project)`) showing input device, mono/stereo, live meter + peak hold, clipping indicator, monitor mode, hardware status, and one-click Live Rig launch.
  - Upgraded `#record-dialog` with stereo/mono selector, peak-hold dB readout, granted-settings & reported-latency disclosure chips, headphone & hardware-direct-monitor warning, separate **Preamp Input Gain**, **Monitor Level**, **Playback Click Level**, and **Input Offset (+ Measure loopback + Reset)** controls, plus **Punch-In / Punch-Out**, **Loop Takes**, **Pre-roll**, **1/2-bar Count-in**, and **Post-roll**.
  - Records **raw dry PCM** by default (removed destructive pre-encode latency trimming). Persists to IndexedDB (`putAudio`) first, with an explicit **Download WAV** recovery fallback if storage fails. Includes a collapsible First-Verse Quick Guide.

### Real Take Lanes & Non-Destructive Comping (`app/src/studio/takeComping.ts`, `app/arrange.css`)
- **Cross-Song Isolation & Draft Undo/Redo:** Comping draft state is strictly scoped by `project.id`, with draft-level Undo/Redo (`draftUndo` / `draftRedo`).
- **Synchronized Waveforms & Swipe Comping:** Full-height synchronized SVG peak waveforms (`renderMiniPeakSvg`) per take lane, clearly marked proportional **Composite** lane bar, and pointer swipe-range selection (`wireTakeCompSwipe`) synced to `[data-in]` / `[data-out]`.
- **Musical Comp Controls:** In-place phrase source switching (`take-swap-source`), seam boundary nudge + context audition (`take-audition-seam`), A/B compare, take rename, hide/unhide, explicit soft-discard with recoverable **Discarded takes** tray (`take-discard` / `take-restore`), adjustable crossfade (0–50 ms) & curve (`Auto` / `Equal-power` / `Linear`), and separate **Bounce WAV** (`take-bounce`) that renders a new bounced audio track while keeping the editable comp and all original takes intact.
- **Responsive Studio Styling (`app/arrange.css`):** Dark & Warm Studio styling for setup strip, Live Rig (`740px` desktop), synchronized `36px` take waveform lanes, and 390px mobile layout with zero horizontal overflow.

## 3. Verification Evidence (Node 24.1.0 + Real Chrome)
- **Typecheck & Unit Tests (`npm run check`):** **232 / 232 passed** (`0` failed, `0` TypeScript errors), including new `app/tests/recording-comping-step05.test.ts`:
  - 10 loop passes at 113 BPM on both **44.1 kHz** and **48 kHz**: **0-sample** cumulative bar drift on pass 10, plus 150 ms partial-pass discard threshold.
  - Non-destructive offset compensation (`+ms`, `-ms`, and `Reset`) leaving original PCM buffers byte-identical.
  - Synthetic loopback impulse recovery: `37.5 ms` (44.1 kHz) and `64.0 ms` (48 kHz) recovered within `<= 0.15 ms`.
  - Stitched 220 / 440 / 220 Hz comp seam continuity: `maxStep < 0.06` and peak `<= 0.75` (no click or level jump).
  - Cross-song draft isolation, soft-discard filtering from playback/mixdown, and restore.
- **Production Build (`npm run build`):** Passed cleanly.
- **Real Chrome E2E Suites (6 / 6 passed, 0 console/page errors):**
  - `scripts/browser-rig.mjs` — PASS (desktop dialog `738/738`, mobile 390px dialog `355/355`, monitor OFF default, retake + keep, `0` live tracks after close & delayed permission grant).
  - `scripts/browser-comping.mjs` — PASS (reopened mix frequencies `[220, 445, 220]`, audition, phrase comp, undo/redo, source preservation, mobile layout, IndexedDB, WAV export).
  - `scripts/browser-backup.mjs` — PASS (portable audio backup, fresh IDs, songbook history, stars, reopen, WAV, corruption recovery).
  - `scripts/browser-transfer.mjs` — PASS (220 Hz matching, octave rejection, mic release, mobile, stem ZIP, equal-length PCM, CRC checks).
  - `scripts/browser-recording.mjs` (new) — PASS (0 mic requests on load/arm, `NotAllowedError` handling, monitor OFF default + headphone warning, punch/loop/pre-roll/post-roll, offset + reset, setup strip, synchronized SVG waveforms, composite lane, draft undo/redo, 25 ms crossfade, Create Comp, Bounce WAV, discard + restore, reload persistence, 390px mobile `0px` overflow).
  - `scripts/browser-midi.mjs` — PASS (Step 04 regression check: desktop Dark/Warm + mobile 390px).
- **Visual Audit:** Inspected desktop Live Rig, desktop Take Comping, and 390px mobile Take Comping screenshots directly — clean typography, crisp full-height synchronized waveforms, zero clipping or horizontal overflow.

## 4. Hardware-Only Checks (Not Validated in Headless Chrome)
All automated browser tests above used deterministic synthetic `MediaStream` / PCM signals (`window.__studioRecTest`, fake audio devices). The following **require real physical hardware** on your desk and have **not** been hardware-validated:
1. **USB Audio Interface Hi-Z & Preamp Headroom:** Plugging an electric/acoustic guitar or condenser mic into a real interface (e.g., Focusrite / Audient / UA) to verify real noise floor, gain staging, and clipping LED responsiveness.
2. **Hardware Direct-Monitor Double-Monitoring Check:** Confirming zero comb-filtering/doubling when an interface's hardware direct-monitor switch is enabled (keep Pocket Rehearsal monitor **OFF**).
3. **Physical Speaker-to-Mic / Cable Loopback Latency Measurement:** Running the loopback calibration button with real headphones/speakers or a physical patch cable to measure your specific OS + driver + interface round-trip offset.
4. **OS-Level Mic Permission Revoke & USB Unplug Mid-Take:** Unplugging a USB interface or revoking macOS/Windows microphone permission while actively recording to confirm clean stop and zero audio hang.
5. **Real Acoustic Bleed, Feel & Vocal/Guitar Comp Seams:** Judging breath transitions, acoustic guitar pick transients, and live monitoring feel through closed-back headphones in a real room.

## 5. First-Verse Quick Guide (Safe, Zero-Feedback, Non-Destructive)
1. **Put on closed-back headphones** before arming a track. If your audio interface has a hardware Direct Monitor switch, turn it on and leave Pocket Rehearsal's **Monitor: OFF**.
2. Click **R** (Arm) on your Guitar or Vocal track, then click **Open Live Rig** (no mic prompt fires until you explicitly click **Enable Microphone**).
3. Select your input device and **Mono** (for guitar/vocal) or **Stereo**, keep **Unprocessed music input** ON, and sing/strum your loudest chorus line so peaks sit around **-12 to -6 dB** with zero **CLIP**.
4. Set **Count-in** (1 or 2 bars), **Playback Click Level**, and optional **Punch-In / Punch-Out** + **Loop Takes** over Verse 1. Click **Record** to capture 2–3 dry passes (each pass becomes an identifiable take; raw PCM is never overwritten).
5. Open **Take Comping**, swipe across each take lane to pick your best phrases, audition seams with the **Seam** nudge/play buttons, adjust crossfade (e.g., 15–25 ms), and click **Create Comp** (or **Bounce WAV** when you want a printed stereo file while keeping the editable comp intact).

## 6. Known Limitations & Step 06 Preservation Rules
- **Known Limitations:**
  - `scripts/browser-smoke.mjs` timed out in this sandbox only on its `target="_blank"` popup check for `http://127.0.0.1:4173/guide.html` due to VM loopback policy on `127.0.0.1` (not an app regression).
  - Browser-reported `baseLatency` / `outputLatency` varies by OS and Chromium build; when absent, the UI explicitly labels latency as unavailable rather than inventing a number.
- **Preservation Rules for Step 06:**
  - Preserve Project v2 optional `AudioClip` / `Track` fields (`takeId`, `parentTrackId`, `compGroupId`, `passNumber`, `recordedAt`, `hidden`, `discarded`, `fadeInMs`, `fadeOutMs`, `fadeCurve`, `offsetCompensationMs`, `latencySource`, `armed`, `isComp`, `activeTakeId`).
  - Preserve `.waveform` class on `<canvas class="clip-wave-canvas waveform">` in `main.ts` (required by `browser-rig`, `browser-comping`, `browser-backup`).
  - Keep monitoring **OFF** by default, keep dry PCM capture non-destructive (apply offset compensation via metadata, never trimming raw WAV bytes), and preserve `projectEventProvider` symmetric seam crossfading across live playback, `mixdown()`, and `renderStems()`.
