# Studio preview (independent replacement)

The original deployed Pocket Rehearsal is unchanged. This frontend connects to the existing schema v2, audio transport, theory and IndexedDB modules on the transport branch.

## Run locally
Use Node 22.6+ (22.16 or later recommended). From the repository root:
1. npm ci
2. npm run check
3. npm run build
4. npm run preview
Open http://127.0.0.1:4173.

For Cloudflare Pages: build command npm run build, output directory dist, root directory the repository root. No keys or paid services required. The application uses native TypeScript/DOM instead of React for this first preview, reducing dependencies and keeping the production build static. The existing TypeScript lockfile pins a version supporting rewriteRelativeImportExtensions.

## Implemented
- Flexible chord clips, diatonic palette in major/minor, chord note display, chord transposition, independent examples, arbitrary 1–128 chord sequences and selectable durations.
- Multitrack timeline, ruler seeking, same-track clip dragging, add/delete/duplicate, clip position and duration controls, zoom and undo/redo.
- Piano roll, drum grid, velocity, note duration, octave/page navigation; mixer gain/pan/mute/solo.
- Play/pause/stop, loop selection or song, metronome and tempo using existing transport and Web Audio synth.
- IndexedDB save/open, project JSON import/export, songbook notes and lesson progress stored locally.
- 22 original 25-minute guided lessons. Linked videos are outside references; video excerpts are optional and full videos may take longer than the practice session.

## Limits and validation
- No microphone recording, audio-clip playback, waveform editing, MIDI hardware, MIDI/WAV export, effects automation or cloud sync yet. Imported audio clip metadata is preserved; JSON backup does not include audio blobs.
- Mixer changes replan upcoming events through the transport. Already sounding notes can retain their previous gain/pan until they finish.
- Timeline is capped at 128 bars in this preview, and the clip inspector edits position in quarter-note beats. Imported tempo/meter maps are preserved; only initial tempo is editable here.
- Video URLs are based on the creators' public video listings and linked references. Playback availability can vary.
- Keep this preview branch separate until the full dependency check and browser smoke test pass. Do not deploy over the original site.
