# Expressive synth

Select a MIDI or chord track and open **FX Rack → Synth**. Audition plays a short phrase without committing a patch. Choose a preset or edit a control to replace the track instrument. Undo restores the previous sound. To keep an existing instrument, choose **New Synth Track** from the preview instead.

**Save Patch** puts a reusable copy in this browser's local preset list. The project also carries its current patch independently, so it still plays if the local preset is unavailable. **Revert** requires access to the original preset. **Duplicate Track** makes a muted copy with independent clips, patch, device IDs and automation. Unmute it for comparison.

## Building a sound

- Start with **Rounded Bass** for single-note playing. Mono restarts envelopes. Legato uses a short crossfade into sustain for overlapping notes and allows a glide between them. It resynthesizes the voice at each note, so oscillator phase can change.
- On **Airy Vocal Pad**, route LFO 2 to **wtPos** and change depth to move through the eight original spectral frames. An unmodulated position blends adjacent frames. Modulation uses phase-aligned oscillators with interpolated weights.
- **Percussive Bell** uses one carrier and two modulators. Try switching from series to parallel while the second modulation index is nonzero. Series modulates the first operator. Parallel sends both operators to the carrier.
- **Harmonic Glass Organ** uses 16 editable harmonic weights. The display is a spectral sketch, not an analyzer. Zero all harmonics and turn off noise for silence.
- Subtractive mode uses two oscillators, a sine sub and optional seeded noise. Pulse width applies to both oscillators when set to PWM.

Macros offset parameters from their stored values. For example, brightness at 100 shifts filter cutoff up 2.2 octaves before key and velocity tracking, capped at 20 kHz. Matrix depths are bipolar and scaled down together when their absolute sum at a destination exceeds one. A disabled destination needs a different engine or settings. To modulate a free LFO rate use an envelope, velocity, key position or a controller. The two LFOs cannot feed each other's rates. Mod wheel and channel pressure are sampled at note-on. They are not recorded as continuous automation. Synced rates use the tempo at note onset.

## Audio limits and verification

One track supports up to 16 gated or releasing voices with up to four unison layers each. Voice steals use short fades. Dense wavetable scans cost more than stationary tables. Reduce unison or polyphony if playback breaks up. The browser band-limits periodic waves. Additive partials above 45% of the sample rate are removed and the tables use octave-dependent harmonic limits. FM deviation and delayed feedback are bounded using the available high-frequency headroom. Extreme FM settings can still alias.

Run `node scripts/browser-plugins-wave07.mjs` with the production preview running. It checks the actual four engines at 44.1 and 48 kHz, onset alignment in an encoded mixdown, level response, key-up, early release, voice stealing, sustain and panic, modulation, preset editing, undo and save/reload. Physical MIDI hardware is a separate check.
