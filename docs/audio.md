# Audio contributor map

## Playback and monitoring

Follow [project events](../app/src/audio/events.ts) through [Transport](../app/src/audio/transport.ts), [WebAudioSink](../app/src/audio/webAudioSink.ts) and [MixGraph](../app/src/audio/mixGraph.ts). Keep positions in integer ticks. Use the audio clock for scheduling. Check both playback and offline rendering after changing a voice or channel.

[Recording](../app/src/studio/recording.ts) uses [LiveInputSession](../app/src/audio/liveInput.ts). Monitoring starts off to prevent feedback. With headphones, switch between dry and FX, then verify that stopping releases the input.

## Instruments and effects

- For a device change, start with the [registry](../app/src/audio/plugin/registry.ts) and [chain host](../app/src/audio/plugin/chainHost.ts). See [plugin architecture](PLUGIN-ARCHITECTURE.md) for routing and the [FX Rack guide](FX-RACK-GUIDE.md) for controls.
- For [synth patches](SYNTH-PATCHES.md), trace voices in [synthEngine](../app/src/audio/synthEngine.ts). For [sampler zones](../app/src/audio/samplerEngine.ts), load local assets with `prepareAudio` in recording.ts before playback or export.
- [Vocal jobs](../app/src/studio/vocalTake.ts) send copied samples to a [worker](../app/src/studio/vocalWorker.ts). Preserve the original take. See [Instruments and vocals](INSTRUMENTS-AND-VOCALS.md) for sampler and vocal workflows.

## MIDI and export

Trace MIDI files through [import](../app/src/studio/midiImport.ts) and [export](../app/src/studio/midi.ts). [Stem rendering](../app/src/audio/stems.ts) calls [WAV mixdown](../app/src/audio/wav.ts), which uses WebAudioSink with an OfflineAudioContext.

## Focused checks

From the repository root, run the relevant tests with Node 24. After building, check routing in Chrome.

```sh
node --experimental-strip-types --test app/tests/{transport,audio-routing,plugin-host}.test.ts
node --experimental-strip-types --test app/tests/{synth-studio-wave07,sampler-wave08,vocal-suite-wave09}.test.ts
node --experimental-strip-types --test app/tests/{midi-drums-performance,mixer-automation-export-step06}.test.ts
npm run build
node app/tests/browser-audio-routing.mjs
```
