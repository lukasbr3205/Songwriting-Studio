# Studio field guide

## Write and arrange

1. Press **Space** outside a control to play or pause. Click the ruler to seek. Use the tempo field, meter selector and metronome in the transport.
2. Choose **New** for empty Harmony, Melody and Drums tracks. Select a key and major or minor palette. Enter a progression such as `Am7:2 D9:2 Gmaj7:4`. Numbers are quarter beats. Select a chord button under the text to change its duration, reorder, copy or remove it. Apply the draft to create or update a clip. Name the section in Editor.
3. **Add as new section** appends at the next bar. Select a section to edit its harmony separately. The transpose buttons shift the selected progression or a changed draft. Existing recordings and MIDI stay at their original pitch. For reharmonization, copy the chord track and alternate mutes while keeping your melody.
4. Use **Guitar** for capo-relative fingerings, borrowed chords and secondary dominants. **Backing** turns a selected chord clip into editable picked piano, bass, guide tone or drum MIDI. These parts remain independent after generation. The supplied groove is in four beats.
5. Drag clips between tracks of the same type. Use snap, zoom and horizontal scrolling. A custom loop uses quarter beats from zero. Right-click a clip to duplicate, split or trim at the playhead. Undo can recover a trim. Move overlapping clips apart using their start fields.
6. Select a MIDI or drum clip. Click a note name to audition, click a cell to toggle, drag an onset to move it or drag its end to resize. Shift-click applies the velocity field. Arrow keys navigate, Alt plus arrows moves notes, and Alt plus Shift plus left or right resizes. Swing rewrites sixteenth-note positions. Undo restores the previous pattern.

## Record and compare

On localhost or HTTPS, connect a compatible microphone or interface, use headphones and choose **Record**. Choose the input and **Start recording**. Permission is requested at capture time. Count-in uses one bar. Choose **Keep take**. Each mono recording becomes a separate local audio track. **File → Add audio** accepts formats the browser can decode.

Select an audio clip to compare takes with the instrument backing. The comparison clears solo and mutes all other audio tracks. Undo restores the previous mix. The original download belongs to the selected clip. Mixer controls include peak meters, gain, pan, mute, solo, shelf EQ, compression, delay and reverb.

## Save and exchange

- **Save** writes the current arrangement to IndexedDB. The first notebook save links new entries to a local project. Use Save again after arrangement changes. Lesson progress, reflections and songbook drafts are local. Save a songbook version before rewriting. Each entry retains up to 20 manual checkpoints.
- **File → Export project JSON** saves the project structure and local audio references. Import creates an independent project ID. It does not relink recordings missing on another device. Back up original audio from the clip inspector and download the songbook text separately.
- **WAV** renders audible tracks at 44.1 kHz, 16-bit stereo with two extra seconds for effects. **MIDI** exports audible instrument parts, meter, tempo and pan. Use up to 15 pitched parts per export plus percussion. For GarageBand, import the WAV for the studio sound or use MIDI and assign sounds there. There is no native GarageBand project export.
- **Limits** include a 128-bar timeline view, 2,000 symbols per clip, 32 beats per entered chord, up to 10 minutes per take, decoded import or mix, 120 MB per imported file and 30,000 scheduled mix events. Loops are session settings. The app supports initial tempo and meter editing and preserves imported maps. Hardware latency calibration, external MIDI input, time stretching and effects automation are future work.
