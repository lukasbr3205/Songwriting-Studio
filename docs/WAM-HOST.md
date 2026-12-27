# Web Audio Modules in Pocket Rehearsal

## Use a module

Open **FX Rack → WAM** on the selected track. Add the stereo gain effect to an insert, or choose the instrument on a note track. The instrument takes priority until detached or replaced. Detach it to hear the underlying track sound again. Use **Mixer** to draw a gain lane for an individual insert. Bypass and gain are separate controls.

The module editor uses labelled HTML controls. Escape closes it and returns focus to its button. If the optional editor fails, use the generic controls. Retry a failed device after restoring its local assets. If the browser cached a failed module import, reload the page. Bypass or remove missing effects explicitly. Restore a missing instrument, mute its track or detach it. An active unavailable device blocks affected playback and rendering.

## Supported source and trust boundary

The [allowlist](../app/src/audio/wam/wamAllowlist.ts) contains one dual-purpose module. The build copies the SDK, module and notices under `dist/wam/`. Loading is lazy and relative to the application directory. Projects never supply paths or executable code. Modules share the application's origin and audio context. Review code and licenses before adding any module. There is no process sandbox.

| Component | Pin | Source and license |
| --- | --- | --- |
| WAM API | 2.0.0-alpha.6 | [API package](https://github.com/webaudiomodules/api/blob/ea39fccecc57db352980ac36bcd7ea8ae4de25e0/package.json), MIT |
| WAM SDK | 0.0.12 | [SDK package](https://github.com/webaudiomodules/sdk/blob/d425ee7ec0479b2a2ee0940374242356997b8ba6/package.json), MIT |
| WamExampleTemplate | 1.0.0, descriptor API 2.0.0 | [Pinned example](https://github.com/webaudiomodules/wam-examples/tree/2179e50cf7bbc1f038a6e423651d9915505621f8/packages/WamExampleTemplate), [MIT notice](../app/wam/modules/wam-example-template/LICENSE) |

The example's identifier is `com.webaudiomodules.wam-examples.template`. Its saved type is `wam.webaudiomodules.example-template`. The local adaptation uses the packaged SDK, shares processor registration per context, assigns unique instance IDs, uses stereo input and handles all-notes-off. Its original noise generator became a velocity-sensitive, 16-voice pitched synth with a short envelope. Native HTML controls replace the optional third-party widget library. The GUI loads separately and releases its listeners on close. No external widget code, image, WASM binary or MIDI permission is required. The SDK and API manifests declare MIT and the release trees lack separate license files. The bundle carries the working group's [MIT terms](https://github.com/webaudiomodules/wam-examples/blob/2179e50cf7bbc1f038a6e423651d9915505621f8/LICENSE).

## Host contract

- [Host](../app/src/audio/wam/wamHost.ts) shares a host group per audio context, checks the SDK API and descriptor, and destroys late instances. The [adapter](../app/src/audio/wam/wamAdapter.ts) implements the existing device contract. It checks zero reported latency, restores reviewed parameters, reads them back, and connects the wet path only after successful initialization.
- Schema v2 adds optional `Track.wamInstrument`. Effects use `Track.plugins`. Version 1 stores primitive parameters with limits of 128 keys, 32,768 UTF-8 bytes and 2,048 characters per string. Unknown versions stay opaque. There is no general binary plugin-state import. Project files and backups keep the settings locally.
- [Playback](../app/src/audio/webAudioSink.ts) waits for audible modules before starting. [MIDI scheduling](../app/src/audio/wam/wamMidi.ts) clears canceled lookahead events and replans retained notes. Stop sends note-offs and CC123. Gain automation uses timestamped values. Linear ramps use intermediate values roughly every 25 ms, with a reduced density on long windows.
- [Mixdown](../app/src/audio/wav.ts) and [track capture](../app/src/audio/trackTools.ts) prepare processors, schedule events and await a same-port parameter reply on each active worklet before rendering. The fixture uses MessagePort even when shared memory is available, keeping queued events and cancellation on one channel. See the [upstream event implementation](https://github.com/webaudiomodules/sdk/blob/d425ee7ec0479b2a2ee0940374242356997b8ba6/src/WamNode.js).

## Compatibility and verification

| Area | Coverage |
| --- | --- |
| Desktop Chrome on macOS | Real AudioWorklet playback, offline WAV, root and nested paths, both themes, desktop and phone viewport |
| No cross-origin isolation | Dense MIDI and automation, 44.1 and 48 kHz WAV, measured output before and after seek |
| Missing AudioWorklet | Unavailable state and preserved data. Requires a secure context or localhost for normal use |
| Live microphone monitoring | Excludes WAM inserts. No hardware latency or feedback certification |
| Safari, Firefox, Edge and physical mobile devices | Unverified |
| Native desktop plugins | VST3, AU, CLAP and LV2 binaries are unsupported |

After `npm ci`, `npm run check` and `npm run build`, run `npm run preview` and `npm run preview -- studio-app` in separate terminals. Run the following in another terminal with Chrome installed.

```sh
node scripts/browser-plugins-wave10.mjs
node scripts/browser-wam-render.mjs
node scripts/browser-wam-editor.mjs
```

The first script compares SDK gain, automation, bypass and independent instances, opens the editor and simulates unavailable worklets. The second measures actual studio output across transport changes and WAV exports. The third exercises loading cancellation, retry, native edits, undo, redo, bypass, reload and GUI failure. Unit tests also use deterministic doubles for lifecycle and failure cases.
