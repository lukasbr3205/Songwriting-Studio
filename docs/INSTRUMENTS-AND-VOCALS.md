# Instruments and vocals

Select a track, open **FX Rack** and choose **Synth**, **Sampler** or **Vocal**. The rack still processes the track after its instrument. Existing projects keep their original sounds until an edit attaches a new instrument. Use Undo to restore a previous choice.

## Patches and performances

The [synth guide](SYNTH-PATCHES.md) covers each engine, its control ranges, MIDI and the limits of the synthesis models. Factory patches and local user patches are in the Synth menu. The patch on a track is a separate copy. A catalog replacement clears the custom patch. The arpeggiator can use the selected synth when its instrument is Synth. Select the same underlying instrument for a sampler. Preview plays the pattern without writing additional notes.

## Build an instrument from WAV files

1. Choose a MIDI or chord track. Start an **Empty bank** or load the 12-zone **Studio Felt Keys** demo. The demo uses three roots, two velocity layers and two alternates per layer. It requires no network connection. See the [asset ledger](ASSET-LEDGER.md).
2. Use **Import WAV** or drop one WAV onto the editor. Start with a clean isolated note. Set its root to the note you recorded. Select its lowest and highest keys and play the mapping keyboard. **Audition zone** isolates the selected source.
3. Use velocity ranges to divide soft and loud notes. Layer fade blends adjacent ranges with matching keys, root and alternate order. When both layers share a choke group they play together until the next hit in that group cuts them off. Where zones overlap, the narrowest key range wins, then the narrowest velocity interval, closest root, lowest round-robin order and stable zone ID. Gaps play silence.
4. Positive round-robin orders cycle within one root, key range and velocity interval. Order zero opts out. A fresh transport start after Stop and a fresh offline export begin with the first alternate in deterministic mode. A loop wrap continues the cycle.
5. Use note mode for sustained loops and key release. One-shot plays the trimmed sample through its end. Stop and Panic can interrupt either mode. The waveform, reverse, boundaries, crossfade, gain, pan, envelopes and tuning leave the source file intact.
6. Use **Save preset** for a reusable mapping. Both preset and project JSON reference local audio. Use a **.pocket backup** to move your actual WAVs. Missing media can be relinked in Sampler. Disable the missing zone or mute its track to keep playing other parts.

The import accepts mono or stereo PCM16, PCM24 and float32 WAV from 8 to 192 kHz, up to 16 MiB and 30 seconds per file. A project allows 96 MiB of decoded user sample data. Browser storage quota may be lower. The engine limits a patch to 128 zones and 24 voices. Samples are decoded at their source rate. A raw two-channel, 30-second 48 kHz sample needs about 11 MiB of decoded memory. Loops, processing and previews can require additional working memory.

## Compare a vocal phrase

1. Record dry through **Audio Input** or import a recording. Select the audio track and the desired clip in **Vocal**. Use a single voice. Split clips longer than two minutes before analysis. The processor folds a stereo source to mono and works on a copy of the selected crop.
2. Choose Song Key, Manual Scale, Current Chord or Chromatic. Under **Vocal key changes by chord clip**, assign a local key to a section if the harmony changes key. This affects the vocal tools only. Song Key follows the clip. Manual Scale fixes the pitch target independently. Choose **Analyze Take** and inspect the trace. Use **Keep this pitch** to protect an intentional frame. Moving the source trim resets crop-specific overrides.
3. Compare **Hear dry** and **Hear edits**. Level matching changes the dry preview gain only. Enable pitch correction deliberately. Start with a modest amount and listen for slides, vowels and consonants. The estimator expects one melody. Bleed, room reflections and stacked voices can reduce reliability. Offline processing preserves length but does not preserve formants. Large shifts can sound unnatural.
4. Try a starting chain. This changes the track inserts and sends, which remain editable. The doubler, breath attenuation and correction are rendered into a new lead file. The five starting chains reuse the existing EQ, de-esser and compressor. **Render Lead Take** places the result on a muted track at the source clip's tick. Mute the original and unmute the new lead to compare in the arrangement.
5. To add harmony, enable the voice, choose the interval and audition. Render it to its own track. It has its own mute and fader. Changing an offline setting affects future renders. Undo removes the last arrangement edit. The source recording and comp remain available.

Monitoring starts off. Use headphones, grant local consent and enable monitoring only when ready. The headphone path uses the selected rack at a conservative level. Offline vocal processing is separate. Stop cancels the worker, stops the preview and closes input. Leaving the panel or hiding the page closes its monitor. Mic consent is session-only. Browser permission decisions and hardware latency vary by device.

## Engineering checks

TypeScript compiles the analysis worker alongside the studio modules. Keep its relative module URL valid under subdirectory hosting. The audio clock, MIDI notes, project event provider, mix graph, stems and WAV path are shared. In schema v2, the optional track fields are `synthPatch`, `samplerPatch` and `vocalSuite`. Chord clips can carry `vocalKey` and audio clips can carry `vocalOverrides`. Raw media stays in IndexedDB. Backups remap referenced media IDs and verify content before restoring.

Run the three browser scripts for plugin waves 07, 08 and 09 and `node scripts/browser-vocal-takes.mjs` after building and starting the local preview. The last script checks clip selection, crop, key persistence, source checksum, reversible printing, clean-profile restore, onset and rendered pitch at two sample rates. Chrome's virtual input tests cannot certify a physical interface, headphone feedback, hardware MIDI or mobile audio unlock.
