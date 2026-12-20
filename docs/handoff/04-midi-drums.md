# Step 04 Handoff — MIDI, Drums & Live Performance (`gemini/04-midi-drums`)

## 1. Input Revision & Branch Provenance
- **Accepted Base Commit (Step 03):** `30c000ab3e156398da804bfd57a6e3f6f9a068ee` (`gemini/03-arrangement`)
- **Step 03 Reference Digests:**
  - `Studio-03.zip` SHA-256: `f3bd82d66f73ce39cebe46177bb4b812482df5568d9bd650567b2a0b327454bc`
  - `Step-03.patch` SHA-256: `a52219555692b32af4e286196763515ce7e9c12a950618a013c1ebabf8f5dc55`
- **Topic Branch:** `gemini/04-midi-drums` (local commit only; `main` untouched)

## 2. What Changed

### Piano Roll (`app/src/studio/roll.ts`, `app/src/studio/dawTools.ts`, `app/arrange.css`)
- **Studio Clip Context & Sticky Navigation:** Context bar displaying track name, instrument, clip bar/beat range, active key/mode, loop state, live playhead bar/beat, and read-only ghost track indicator; sticky piano keys and meter-aware bar/beat ruler with per-column chord symbols.
- **Harmonic Awareness & Folding:** Subdued scale shading (`.in-scale` / `.scale-root`) plus stronger per-interval chord-tone highlights (`.chord-tone`) derived from Studio chord tracks (`chordTonesAtTick`). Enharmonic note spelling (`spellPitchInKey`) honors flat/sharp keys. Fold modes (`chromatic`, `scale`, `used`) keep off-scale notes visible and editable. Visual `Scale Shade` and explicit `Snap to Scale` pitch correction are strictly separate controls.
- **Read-Only Ghost Track Overlay:** Optional ghost overlay from any other MIDI track rendered non-interactively (`.roll-ghost-note`).
- **Editing Tools & Accessibility:** Draw, Select, Erase, and Audition tools with consistent cursors; single-click Draw inserts 1 note (drag stretches duration without duplicating); Select marquee box, move, left/right edge resize, duplicate, delete, velocity stems with drag-ramp gesture, numeric note inspector (`Pitch`, `Tick`, `Length`, `Vel`), keyboard cell toggle (`Enter`/`Space`), `Alt+Arrow` move, `Alt+Shift+Arrow` resize, and Arrow nudges. Reuses Step 03 `SNAP_OPTIONS` (including triplets + `Alt` temporary bypass) and explicit `Clamp` vs `Extend` clip-edge policy.
- **Previewable Non-Drifting Quantize / Swing / Humanize Panel:** Single-pass `transformMidiClip(originalClip, options)` always transforms from an immutable original-gesture snapshot (zero cumulative drift, swing applied once), displays a live before/after movement hint (`movedCount`, `avgDeltaTicks`, `maxDeltaTicks`), restores exact original on `Cancel` (0 undo), and commits 1 undoable edit on `Apply (1 Undo)`.

### Live Performance & MIDI Capture (`app/src/audio/midiClock.ts`, `app/src/audio/transport.ts`, `app/src/audio/webAudioSink.ts`, `app/src/studio/livePerformance.ts`)
- **Audio-Clock Calibration:** `perfMsToAudioTime(ctx, eventPerfMs, nowPerfMs)` maps DOM high-res timestamps to `AudioContext.currentTime` via `getOutputTimestamp()` with clean fallback at both 44.1 kHz and 48 kHz. `Transport.tickAtAudioTime(audioTime)` converts audio-clock seconds through `TempoMap`, count-in lead-in (`null`), and active loop wraps (never inferring timing from `requestAnimationFrame`).
- **On-Screen Keys, QWERTY & Optional Web MIDI:** 2-octave on-screen keyboard, documented QWERTY layout (`Z–M` lower octave, `Q–U` upper octave) with octave buttons, key-repeat suppression, and automatic suppression while typing in inputs/textareas/lyrics/chords/search. Web MIDI requests access only on user click (`requestMIDIAccess({ sysex: false })`), feature-detects missing/denied support, parses velocity, note-on velocity=0 as note-off, simultaneous notes, CC64 sustain, disconnect, window blur, view navigation voice release, and Panic (`All Notes Off`).
- **MIDI Recording (`MidiRecorder`):** Records raw unquantized performances with count-in, punch region, loop-wrap flush (preventing negative durations or stuck notes), CC64 sustain hold/release, and explicit `New Take` vs `Overdub` commit modes validated through `parseProject`.
- **Upgraded Live Polyphony & Drum Synthesis (`webAudioSink.ts`):** Discrete `noteOn`/`noteOff`/`setSustain`/`panic` with 36-voice polyphony cap and oldest-voice stealing; distinct synthesis for kick, rimshot, snare, clap, closed/pedal hi-hat with open-hat choke (42/44 chokes 46), open hi-hat, toms, crash, and ride.

### Meter-Aware Drum Sequencer (`app/src/studio/stepSequencer.ts`)
- **Direct `MidiClip.notes` Editing (Zero Divergence):** Reads and mutates ordinary `MidiClip.notes` directly so Beats and Piano Roll are always 100% in sync. Preserves unsupported MIDI pitches (e.g., percussion outside the 9 lanes) untouched.
- **Meter & Multi-Bar Support:** `computeClipBarSpecs` computes per-bar step grids from `project.timeSignatures` (4/4 = 16 steps, 3/4 = 12 steps, 6/8 = 12 steps grouped by 6) across 1, 2, 4, or 8 bars.
- **Musical Tools & Original Grooves:** Per-step velocity/accents (`Click` Off→Normal→Accent; `Shift+Click` Ghost→Med→Accent), non-compounding swing, per-lane audition & mute (filtered live in `projectEventProvider`), copy bar → next, lane rotate left/right, bar/lane clear, bar variation/fill, sample family labels, and 2 original editable 4-bar example grooves with turnaround fills (`Pocket Half-Time (4-bar + Fill)`, `Motorik Pulse (4-bar + Fill)`). Legacy `BEAT_PRESETS` and `gridFromMidiClip`/`midiClipFromGrid` preserved intact.

### Standard MIDI File Interchange (`app/src/studio/midiImport.ts`, `app/src/studio/midi.ts`, `app/index.html`)
- **Safe SMF Type 0 & Type 1 PPQ Importer:** Bounded limits (`5 MiB`, `64` tracks, `250,000` events, `LIMITS.notesPerClip`), running status, SysEx skip, note-on vel=0 pairing, CC64 sustain extension, same-pitch overlap trimming, dangling-note closure, tempo/meter extraction, channel 10 percussion mapping, and clean `MidiImportError` rejection of SMPTE time-division, Type 2, truncated chunks, and corrupt headers.
- **Import Preview Dialog (`#midi-import-dialog`):** Previews tracks, channels, note counts, tempo/meter changes, warnings, track checkboxes, and explicit `"Import as new project"` vs `"Align to current tempo & meter"` choice. Existing `midi()` exporter preserved byte-for-byte.

## 3. Verification Evidence (Node 24.1.0 + Real Chrome)
- **Typecheck & Unit Tests (`npm run check`):** **227 / 227 passed** (`0` failed), including new `app/tests/midi-drums-performance.test.ts` covering:
  - Audio-clock calibration at **44.1 kHz and 48 kHz** (`getOutputTimestamp` + fallback) and `Transport.tickAtAudioTime()` across tempo change (`92 → 126 BPM`), count-in lead-in, and loop wraps.
  - Live performance QWERTY, note-on vel=0, CC64 sustain, punch region, loop-wrap flush, raw unquantized capture, New Take vs Overdub.
  - Piano Roll enharmonics, chord tones, fold modes keeping off-scale notes visible, ghost overlay, and non-drifting `transformMidiClip`.
  - Meter-aware 4/4, 3/4, 6/8 drum sequencer, direct clip edits, unsupported-pitch preservation, non-compounding swing, and both original 4-bar fill grooves.
  - Synthetic SMF Type 1 with tuplets, overlapping equal pitches, CC64 sustain, pickup, tempo change, meter change, and channel 10 percussion parsed, imported, exported via `midi()`, and independently re-parsed; plus `MidiImportError` checks on SMPTE, truncated chunks, Type 2, and corrupt headers.
- **Production Build (`npm run build`):** Passed cleanly.
- **Real Chrome E2E Suites (7 / 7 passed, 0 console/page errors):**
  - `scripts/browser-smoke.mjs` — PASS
  - `scripts/browser-voicings.mjs` — PASS
  - `scripts/browser-waves.mjs` — PASS
  - `scripts/browser-foundation.mjs` — PASS
  - `scripts/browser-visual-system.mjs` — PASS
  - `scripts/browser-arrangement.mjs` — PASS (`24×128` drag p95 = `6.7ms`, 390px overflow = `0px`)
  - `scripts/browser-midi.mjs` — PASS (Dark & Warm Studio Piano Roll, single-click draw, numeric inspector, Quantize preview/Cancel/Apply, keyboard-only + simulated MIDI record → save → reload → export, meter-aware Beats → Piano Roll zero divergence, SMF import dialog, 390px mobile overflow `<= 2px`).
- **Visual Audit:** Desktop Dark Studio, Desktop Warm Studio (verified high-contrast white/black keys and ruler), Meter-Aware Drum Sequencer (verified clean 204px lane header alignment), and 390px Mobile screenshots inspected directly.
- **Hardware Disclosure:** Web MIDI input flows were verified via deterministic simulated MIDI messages (`window.__studioMidiTest.injectMidi`) and unit tests; physical USB/Bluetooth MIDI hardware was not attached in this headless test environment.

## 4. Known Limitations & Step 05 Preservation Rules
- **Preservation Rules for Step 05:**
  - Preserve existing Project v2 schema, IDs, migrations, `midi()` SMF export bytes, `BEAT_PRESETS` (6 non-empty presets), `renderRoll` legacy selectors (`data-note`, `scale-root`, `in-scale`, `data-act="quantize"|"humanize"|"swing"|"midi-transpose"`), and `Transport.tickAtAudioTime()`.
  - Keep `transformMidiClip` single-pass from immutable original clip snapshots and keep Beats editing `MidiClip.notes` directly.
  - Keep `requestMIDIAccess({ sysex: false })` strictly user-gesture-gated and never claim physical hardware validation without hardware tests.
