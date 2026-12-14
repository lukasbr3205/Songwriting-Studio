# Architecture

Status: proposed replacement, not recovered Pocket Rehearsal source.

## Decisions
- Local-first React + TypeScript + Vite UI, with a framework-independent theory and project model.
- Audio scheduling against the Web Audio clock; evaluate Tone.js for transport and synthesis.
- IndexedDB for project records and separately keyed recordings; versioned JSON plus media backup.
- Browser MIDI import/export, microphone capture, and offline audio rendering.
- Lesson content is data, not UI code. Coach offers hints, questions and explanations without a paid API.
- Keep the original deployment untouched; only switch after acceptance testing and explicit approval.
- Keep repository private. Free private-repository hosting must be verified separately; do not assume GitHub Pages supports it on the current plan.

## Model boundaries
Musical positions and durations use integer ticks (480 per quarter note); MIDI notes 0–127; velocities 1–127; tempo BPM; gain in dB; pan -1 to 1. The arrangement, piano roll, mixer, playback and exports read the same model. Audio clips reference separately stored assets. The transport is transient, never persisted as project content.

## Acceptance gates
M0: recover original project files and verify a reproducible local build; otherwise explicitly authorize a replacement.
M1: theory tests, project schema, IndexedDB round trip, audio-clock transport, save/reopen.
M2: editable piano roll, drum grid, MIDI export.
M3: arrangement, mixer and offline rendering.
M4: chord progression builder, guitar voicings, backing patterns.
M5: microphone capture, takes, latency handling, tuner.
M6: interactive lessons, ear training and offline coach.
M7: songbook, verified educational videos, accessibility and polish.

Current branch delivers only documentation and a small tested-by-design theory/project seed; it does not claim any milestone is complete.
