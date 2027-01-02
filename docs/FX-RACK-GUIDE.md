# FX Rack Signal Chain Guide & Plugin Author APIs

## Quick Guide for Musicians

### Hearing Signal Order: Drive Before Delay vs. Drive After Delay
Audio flows left-to-right in the **Signal Flow** bar (`IN → [1] → [2] → … → OUT`):
- **Overdrive → Delay**: Your guitar clips first, and the delay repeats that saturated tone cleanly as each echo fades out. Great for focused lead tones and articulate solos.
- **Delay → Overdrive**: The echoes hit the overdrive together with your dry playing, compressing and saturating the repeats together into a gritty, lo-fi wash.
- Use the **← / →** buttons on any device card (or drag cards to reorder) to swap order live, or click **Rack A/B** to compare two chain orders with one click.

### Everyday Workflow
- **Add devices**: Click **+ Overdrive**, **+ Delay**, or **+ Utility Gain** in the FX Rack, or click **Browse…** to search and preview in the unified Device Browser.
- **Focused editing**: Click **Edit** on any device (or click its chip in the Signal Flow bar) to open the Focused Editor with sliders, exact numeric entry, device presets, and A/B compare. Press **Escape** to close and return focus.
- **Presets & A/B**: Save and load named presets at both the individual device level and full rack chain level, or paste JSON via **Import JSON**.
- **Automation**: Click **Auto** next to any automatable parameter (such as `Utility Gain · Gain`, `Warm Overdrive · Wet / Dry`, or `Studio Delay · Wet / Dry`) to draw tick-accurate curves that follow the track's tempo map, loop wraps, seeks, and WAV/stem export. Automation stays attached to the device even when you reorder the chain.
- The editor allows **8 inserts per track** and **48 per song**. It warns at 6 and 36. These counts include bypassed and unavailable slots. Remove a device to free a slot. Existing project files can still load up to 32 slots per track. If a new take would exceed the budget, the recording is saved without copying the inserts. Performance depends on your device.

### What stays with your song

**Drive and delay.** Adding Warm Overdrive or Studio Delay clears the matching strip amount on that track. Use the insert controls until you remove the device. Undo restores the old settings. Bypassing the insert keeps the strip amount off. Presets respect this rule. Existing imported songs keep their saved sound.

**Automation.** Add a point, click it and edit its tick and value. Hold keeps the previous value until the next change. Linear joins the values. Duplicating the track copies its curves to fresh devices. Duplicating one device starts the copy without curves. Loading a whole rack creates fresh IDs and removes the previous insert lanes after confirmation. Fader and pan lanes stay in place. Undo restores the old rack and its curves.

**Comparisons.** Device B starts at factory settings. Rack B starts with the order reversed. Switching between A and B retains edits for the session. Adding or removing inserts clears the rack comparison. Undo, redo and project changes clear comparisons. Save a named preset to reuse settings in this browser. Save the project to keep the active sound with the song.

**Compatibility.** Unknown or newer processors remain silent in the effects path while their input passes through unchanged. Their stored settings and automation survive a save. This browser rack runs built-in Web Audio processors with zero reported processing latency. It cannot load a desktop VST or Audio Unit. The intentional echo time in Studio Delay is part of the sound.

---

## Guitar, looper and meters

**Amp and cabinet.** Choose an amp in the channel strip. Select a cabinet or use Import WAV IR to load up to 1 second and 2 MB of local impulse response audio. If playback or export uses a lower sample rate, the cabinet filters out frequencies above the new range during conversion. Your source file stays intact. Mic position approximates a tonal change with filtering. Reset affects amp and cabinet controls while keeping the imported file available. Clear IR removes its assignment. Use a portable backup to move projects with audio between browsers.

**Pedalboard.** Switch between rack and pedalboard to edit the same ordered chain. Try Fingerstyle Chain, bypass one pedal and listen again. The pedalboard tuner follows single notes at the selected track input. Mute Output fades the track input down while the tuner keeps listening. Delay and reverb tails can ring out. Unmute to fade the signal back in. For microphone or interface input, use Audio Input and its live tuner.

**Loops.** Choose a bar containing a clip. Capture 2 bars renders the selected track through its strip and inserts before master processing. The captured loop repeats independently. Stop the transport to stop the loop too. Overdub renders another layer of equal duration. Playback and the placed WAV use the same short fade at each loop boundary. Replaying the loop does not add more fades. Undo removes the last overdub. Choose Place on new track to write a local WAV at the original bar, then save the project. Other loop layers and compare states last for this session only.

**EQ.** Drag a node or use the arrow keys. Hold Shift for smaller keyboard changes. Enable a band before listening for a change. Analyzer shows the signal before the EQ, after it or both during playback. The dashed trace is the input. The curve shows filter response. The display stops analyzing hidden graphs.

**Levels.** During playback, the visible rack estimates post-fader loudness for the selected track. M covers 400 ms and I covers the uninterrupted monitoring interval. Stop, hide the rack or change tracks to restart. A long display stall can interrupt measurement. Clip memory is independent of the measurement interval. Strip GR reads the channel strip compressor only. The insert limiter caps individual samples at its own output (default −1 dBFS). Downstream effects, faders and summing can change levels. The enabled master limiter caps its processed signal at digital full scale. Its bypass leaves the signal unchanged.

**Export peaks.** Choose **File → Export WAV mix** for the usual export. **Export protected WAV** estimates the reconstructed peaks at four times the output rate. If either channel would exceed −1 dBTP, it lowers the entire stereo mix by one fixed amount. The status message reports the reduction. This preserves stereo balance, timing and dynamics. It cannot repair earlier clipping or predict every converter or lossy codec. The setting applies only to that download. It leaves stems and playback alone.

**Automation.** Use Auto on parameters with a scheduled lane. Controls that rebuild a curve, including Saturator Drive, are manual. A synced delay follows the tempo map as the song plays and exports. A quarter-note echo played half a beat before a tempo change spends half its beat at each tempo. The pitch of an echo already in progress can glide as the delay adjusts. Delay time stays between 20 ms and two seconds. Turn sync off for a constant delay in milliseconds.

## APIs for Future Instrument & Effect Authors

All Wave 04–12 instrument and effect modules should build strictly against these exported contracts rather than modifying `MixGraph` or `main.ts` directly:

| Module | Exported APIs | Purpose |
| --- | --- | --- |
| `app/src/audio/plugin/types.ts` | `DeviceDefinition`, `DeviceProcessor`, `ParameterDescriptor`, `PluginInstance`, `DeviceHostContext`, `DeviceAutomationKeyframe`, `MAX_UNCOMPENSATED_LATENCY_SAMPLES`, `UnsupportedLatencyError` | Static device schema, serializable state (never store AudioNodes/handles), running processor lifecycle, and TempoMap-aligned `scheduleAutomation` hook. |
| `app/src/audio/plugin/registry.ts` | `PluginRegistry`, `defaultPluginRegistry`, `validateParamsAgainstDefinition`, `assertSupportedLatency` | Register namespaced `typeId`s (e.g. `vendor.category.name`), detect duplicates, validate/migrate state, and enforce the latency alignment guard. |
| `app/src/audio/plugin/chainHost.ts` | `DeviceChainHost` | Serial insert hosting with build-before-teardown safety, 15 ms live crossfade on structural edits, instantaneous offline swaps, and automation forwarding. |
| `app/src/audio/plugin/budget.ts` | `checkPluginBudget`, `MAX_PLUGINS_PER_TRACK`, `MAX_PLUGINS_PER_PROJECT` | Documented per-track (8) and project-wide (48) resource caps. |
| `app/src/storage/project.ts` | `makePluginAutomationParam`, `parsePluginAutomationParam`, `isBuiltinAutomationParam`, `parseProject`, `serializeProject` | Stable `plugin:<instanceId>:<paramId>` automation lane addressing, validation, and unknown-device round-trip preservation. |
| `app/src/audio/automation.ts` | `buildAutomationKeyframes`, `evaluateAutomationAtTick`, `clampAutomationValue` | Single `TempoMap` timing clock shared by live playback, seeking, looping, and offline WAV/stem export. |
| `app/src/studio/deviceChainUi.ts` | `addTrackDevice`, `duplicateTrackDevice`, `reorderTrackDevices`, `moveTrackDeviceById`, `removeTrackDevice`, `setTrackDeviceParam`, `toggleTrackDeviceBypass`, `resetTrackDevice`, `remapTrackPluginIdsForDuplicate` | Pure, undo-friendly state mutations that preserve automation bindings on reorder and prune orphaned lanes atomically on remove. |
| `app/src/studio/pluginPresets.ts` | `listDevicePresets`, `listRackPresets`, `saveDevicePreset`, `saveRackPreset`, `importPresetJson`, `instantiateRackPreset` | Versioned (`ss-plugin-presets-v1`) device and rack preset persistence with validated JSON import. |

### Policies Established in Wave 03
- **Duplication policy**: Duplicating a device assigns a fresh `instanceId`, copies parameters and bypass state, and keeps existing automation lanes attached to the original instance so the duplicate does not unexpectedly fight the original's envelope. Duplicating an entire track remaps all `instanceId`s and their automation lanes together.
- **Latency & parallel alignment**: Processors must report `getLatencySamples()` honestly. Any device with internal wet/dry blending must keep its dry and wet paths sample-aligned (0-sample alignment today via `oversample = "none"` on `Warm Overdrive`). Non-zero latency devices are rejected with `UnsupportedLatencyError` until Plugin Delay Compensation (PDC) is introduced.
- **Tails, bypass & feedback**: Feedback is strictly bounded (`<= 75%` on `Studio Delay`). Bypass crossfades smoothly (`12 ms` live) without duplicating the dry signal or producing bursts.
