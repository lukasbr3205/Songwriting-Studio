# Architecture

The static studio uses TypeScript, DOM event delegation and native browser audio. The [build script](../scripts/build.mjs) compiles ES modules into `dist/assets/` and copies three entry points into `dist/` along with styles and fonts. These are the [studio](../app/index.html), [guide](../app/guide.html) and [workbook reader](../app/notes.html). All URLs are relative for hosting under a repository path.

- **Source of truth.** `storage/project.ts` validates schema v2 and migrates v1. Placements are integer ticks at 480 per quarter. Every arrangement edit passes through a validated project snapshot and undo history. Mixer effects and chord section names are optional for older documents.
- **Transport.** `audio/transport.ts` schedules against AudioContext time. The lookahead timer feeds the audio clock. Tempo, meter and seek anchors handle changes, loop wraps and count-in. `audio/events.ts` expands chord voicings and chases sustained notes and audio offsets when playback starts inside a clip.
- **Media.** An AudioWorklet sends aligned PCM blocks to the recorder. IndexedDB stores audio separately from the project. Decoded buffers and waveform caches stay in memory. Offline rendering uses the same synth and effects routing. MIDI writing uses project note events without rendering effects.
- **Editor.** `studio/main.ts` owns selection, rendering, file actions and history. Keep model operations pure in editing, arrange, parts and theory modules. The note editor and recording bridge register their own handlers. The songbook stores project-linked entries in localStorage. Lesson completion is keyed by stable lesson ID across projects.
- **Education.** Lesson records feed both the studio and the standalone reader. Workbook pages reuse theory, guitar voicing and timing data. Video checks are opt-in network tests. Studio checks need no network after installation.

See [the contributor guide](COLLABORATION.md) for branch ownership and testing. Keep runtime data, screenshots of personal projects and credentials out of Git.
