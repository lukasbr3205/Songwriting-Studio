# Pocket Rehearsal · Plugin Architecture (Waves 01–09)

**Repository:** `https://github.com/lukasbr3205/Songwriting-Studio`
**Upstream Baseline:** `feat/plugin-suite` @ `999eab1a575ca40db442915e5a0d3890ba2a0392`
**Reviewed branch** `feat/plugin-instruments-vocals`
**Scope:** Browser-track extensible plugin contract, internal Web Audio fast path, project persistence, FX Rack UI integration, studio dynamics, pedalboard, cabinet IRs, live meters and EQ. See the [FX Rack guide](FX-RACK-GUIDE.md).

---

## Instruments and vocal processing

Read [Instruments and vocals](INSTRUMENTS-AND-VOCALS.md) for the saved fields and limits. The note event carries the optional instrument patch and synth tempo. WebAudioSink allocates bounded track voices before routing into the same channel input used by the original instruments. Load local sampler assets with prepareAudio before rendering. The vocal worker receives a copy of the selected samples and returns a trace and optional processed audio. It runs outside the microphone and transport paths. A new take is committed only after storage succeeds and its source selection is rechecked.

## 1. Signal-Path Audit Findings

### 1.1 Trace A — Real-Time `Blue Hour` Chord Clip to Master
1. **Project fixture (`app/src/studio/parts.ts:142-162`):** `demo()` creates `"Blue Hour"` at `92 BPM`. Track `0` (`"Warm pad"`, `kind: "chord"`, `instrument: "pad"`) contains two 4-bar `ChordClip`s (`Verse`: `Dmaj7 Gadd9 Bm7 A`, `Chorus`: `Gmaj7 A F#m7 Bm7`), followed by 3 backing tracks (`Picked piano`, `Bass`, `Drums`).
2. **Event expansion (`app/src/audio/events.ts:52-99, 172-210`):** `projectEventProvider(project)` expands each chord via `voiceChord(ch.symbol)` into ascending-tick `NoteEvent`s carrying `trackId`, `instrument: "pad"`, `fx`, `gainDb`, and `pan`. On seek/loop/edit (`chase === true`), sustained notes spanning the anchor are emitted with remaining duration.
3. **Audio-clock scheduler (`app/src/audio/transport.ts:74-329`):** `Transport.play()` anchors `idleTick` at `clock() + 0.05s` (`startLatencySeconds`). Every `25 ms`, `pump()` schedules a `150 ms` lookahead window via `scheduleWindow()`, firing `onWindowScheduled` (automation) and `sink.schedule(ev, when, dur)`.
4. **Instrument voice (`app/src/audio/webAudioSink.ts:48-59, 234-236, 438-472`):** `WebAudioSink.schedule()` routes `"pad"` notes into `this.graph.ensureTrackChannel(ev.trackId, ...).input`. Each voice creates two detuned `sawtooth` `OscillatorNode`s (`-7/+7 cents`) → `1800 Hz` low-pass `BiquadFilterNode` → per-voice envelope `GainNode` → `trackChannel.input`.
5. **Track channel (`app/src/audio/mixGraph.ts:235-356`):**
   ```
   input → inputTrim
     ├─► dryBypass ──────────────────────────────────────────────► postInsert
     └─► buildPluginChain (legacy track.fx) → wetBus
           └─► DeviceChainHost (track.plugins[]) → wetGain ──────► postInsert
   postInsert (mute/solo gate)
     ├─► sendRoomPre / sendDelayPre → roomInput / delayInput
     └─► fader (dB, automatable) → panner (equal-power, automatable) → postPan
           ├─► sendRoomPost / sendDelayPost → roomInput / delayInput
           └─► muteGate (return-solo gate) → StereoMeterTap + (groupInput | masterInput)
   ```
6. **Group, Returns & Master (`app/src/audio/mixGraph.ts:590-688`):**
   - **Group Bus:** `groupInput` → optional `buildPluginChain` → `groupPostInsert` → `groupFader` → `groupPanner` → `groupMuteGate` → `masterInput`.
   - **Shared Room Return:** `roomInput` → `120 Hz` HPF → `9500 Hz` LPF → single `ConvolverNode` (`1.6 s` stereo IR) → `roomFader` → `roomPanner` → `roomMuteGate` → `masterInput`.
   - **Shared Delay Return:** `delayInput` → `180 Hz` HPF → tempo-synced `DelayNode` + `5500 Hz` feedback LPF (`0.35` feedback) → `delayFader` → `delayPanner` → `delayMuteGate` → `masterInput`.
   - **Master Bus:** `masterInput` → `masterGain` (`0.8 * dbToLinear(gainDb)`) → optional `masterComp` (`-3 dB`, `8:1`, full-scale sample guard on the wet branch, crossfaded dry/wet) → `masterOut` → `ctx.destination`.

The transport and offline renderer use the same `delaySync.ts` clock. A synchronized insert exposes its current `syncedDelay` control. Channel strips and groups can have both a legacy send and an extended delay. The shared return participates even if the project has no automation lanes. Each lag equals the elapsed time over the preceding subdivision. Schedule ramps at both ends of every tempo crossing, including when the delayed read head reaches the change. Free-time delays do not register. Keep the existing two-second node capacity.

### 1.2 Trace B — Offline WAV & Stem Export
- **WAV (`app/src/audio/wav.ts:117-202`):** `renderMixdownDetailed()` creates one ephemeral `OfflineAudioContext(2, totalFrames, sampleRate)` (`44100` or `48000 Hz`), instantiates `WebAudioSink`, calls `syncProject(p)` and `scheduleAutomationWindow(p, tempo, startTick, endTick, startTick, 0)`, schedules all non-click events in one loop anchored at `t = 0`, awaits `startRendering()`, computes peak/RMS/clipping metrics, calls `sink.dispose()`, and encodes 16-bit PCM WAV.
- **Protected WAV** uses `protectPeaks: true` on `renderMixdownDetailed`. After rendering, `exportPeak.ts` checks each original sample and three intermediate phases with a 32-tap Blackman-windowed sinc. It applies one stereo-linked gain with a PCM16 rounding allowance before telemetry and encoding. The reported `peakDb` remains a sample peak and `peakReductionDb` reports the gain trim. This optional offline estimate is separate from live sample limiting.
- **Stems (`app/src/audio/stems.ts:75-165`):** Renders one `OfflineAudioContext` per selected track (soloing only that track, muting others). When `!includeEffects`, strips `t.fx`, `t.plugins`, `t.sends`, and `mixer.group.fx`, and disables returns and master nonlinear dynamics.
- **Differences vs Real-Time:**
  - `StereoMeterTap` skips `ChannelSplitterNode` and `AnalyserNode` allocation offline (`mixGraph.ts:158-161`).
  - `setParamSmooth()` uses instantaneous `setValueAtTime` offline instead of `setTargetAtTime(..., 0.012)` (`mixGraph.ts:215-227`).
  - `resetTrackChannels()` disconnects synchronously offline (`mixGraph.ts:899-905`).
  - Tail length is explicitly padded (`tailSeconds`, default `2 s`, clamped `0..12 s`) without extending clip notes.
  - **Known offline caveat:** `impulse(ctx)` in `app/src/audio/mix.ts:38-48` uses `Math.random()` per `BaseAudioContext`, so separate offline renders with reverb enabled use distinct noise IRs.

### 1.3 Trace C — Monitored Guitar & Dry Capture Branch Point
- **Input front-end (`app/src/audio/liveInput.ts:347-458`):** `MediaStreamAudioSourceNode` (with `echoCancellation: false`, `autoGainControl: false`, and `noiseSuppression: false` for instruments) → `inputGain` (`-12..+24 dB`) → `analyser`.
- **Exact dry capture branch point (`app/src/audio/liveInput.ts:560-562`, `app/src/studio/recording.ts:1579-1585`):** `LiveInputSession.getInputNode()` returns `this.inputGain`. `beginTake()` connects `inputGain` directly to `AudioWorkletNode("pocket-capture")` (which outputs silence to `ctx.destination` to avoid feedback). **Raw PCM capture is strictly post-`inputGain` and pre-monitor-FX.** Loopback latency measurement also taps `this.inputGain`.
- **Monitored wet path (`app/src/audio/liveInput.ts:474-510`):** Branches separately from `this.inputGain`:
  - `"off"`: ramps `monitorGain` to `0` (`15 ms`) and tears down after `25 ms`.
  - `"dry"`: `inputGain → monitorGain (-36..+6 dB) → ctx.destination`.
  - `"fx"`: `inputGain → fxChain.input → [buildPluginChain → DeviceChainHost] → fxChain.output → monitorGain → ctx.destination`.

---

### Overdub monitoring and recovery

With Overdub checked, Track inserts uses the destination strip and devices at the start tempo. A monitor preset replaces this sound for comparison. Monitoring stays off until enabled. The destination fader, pan, sends and automation are outside this monitor path. Track-wide bypass skips the strip and all inserts. The device bypass affects only its slot. Live-safe synchronous processors run on the headphone branch. Failed setup disables monitoring while capture stays independent.

The saved strip owns the original controls and presets. It runs exactly once before ordered inserts. The legacy registration is metadata only. Resetting the strip leaves inserts unchanged. In automation work, address each insert by track ID, instance ID and parameter ID. The automatable flag is capability metadata. The timeline does not yet expose insert automation.

A track may contain at most 32 inserts. Unknown types and unreadable state versions are inert. Their saved scalar parameter maps are preserved within the schema limits (128 keys and 32 KiB serialized UTF-8 per map). These placeholders have a remove action and no editable controls. They contribute no processing to a mixdown. Future executable plugin loading must have an explicit approval and export policy. No state from a song grants permission to run external code.

Run `node scripts/browser-plugins-wave01.mjs` and `node scripts/browser-rig.mjs` against the local production preview for the audio and monitor tests.

## 2. Module Ownership Map

| Module | Current Responsibility & Owned Resources | Wave 01 Integration Role |
| :--- | :--- | :--- |
| `app/src/audio/plugins.ts` | Stateless builder `buildPluginChain()` for legacy `Effects` (`hpf`, `low`, `mid`, `high`, `presence`, `drive`, legacy `compression`, `chorus`, parallel `delay`/`reverb`); exports `PLUGIN_DEFINITIONS`, `PLUGIN_RANGES`, `FX_PRESETS`, `makeDriveCurve`, `computeEqResponseCurve`. | Preserved intact for legacy `track.fx` ownership; metadata bridged with `plugin/legacyBridge.ts` without breaking any existing export. |
| `app/src/audio/ampRack.ts` | Extended studio chain (`amp`, `ampGain`, `lpf`, `tape`, pro `compModel`/`comp*`, `phaser`, `delayMix`/`delaySync`, brickwall `limiter`). Skips legacy compressor when `hasExtendedCompressor(fx)` is true. | Preserved intact inside `buildPluginChain()`. Never duplicated by `track.plugins`. |
| `app/src/audio/mixGraph.ts` | Owns `MixGraph` (Group, Room, Delay, Master buses) and `Map<string, TrackMixChannel>`. Updates fader/pan/trim/sends in place; rebuilds only a single track's `chain` when `fxTopologySignature` changes. | Hosts `DeviceChainHost` per `TrackMixChannel` (`wetBus → DeviceChainHost → wetGain`). In-place parameter updates (`syncInstances` / `setLivePluginParam`) never rebuild unrelated channels or legacy `chain`. |
| `app/src/audio/mix.ts` | Shared `WeakMap`-cached `impulse(ctx)` and legacy standalone `Channel`. | Unchanged. |
| `app/src/audio/liveInput.ts` | Owns `MediaStream`, `inputGain`, `analyser`, `monitorGain`, optional monitor `fxChain`. Dry capture branches at `inputGain`. | Unchanged in Wave 01 (dry capture remains strictly pre-FX; live monitoring never enabled automatically). |
| `app/src/audio/webAudioSink.ts` | Owns `MixGraph`, active voices, sample buffers. Bridges `Transport` and `MixGraph`. | Exposes `setLivePluginParam(trackId, instanceId, paramId, value)` for click-free real-time parameter drags. |
| `app/src/studio/pluginRack.ts` | Legacy channel-strip rack renderer (`FX_META`, `FX_PRESET_OPTIONS`, `renderPluginRack`, `applyPresetToTrack`) used in `recording.ts`. | All existing exports preserved; shared ranges/defaults cross-checked against `plugin/legacyBridge.ts`. |
| `app/src/studio/ampRackUi.ts` | Renders the primary FX Rack dock (`renderProFxRack`, `PRO_FX_SLIDERS`, `PRO_FX_PRESETS`, EQ curve SVG, GR meter, A/B compare). | Renders the new **Insert Devices** section (`deviceChainUi.ts`) alongside all existing legacy modules. |
| `app/src/storage/project.ts` | Canonical `Project` (`v2`), `Track`, `Effects`, `ProjectMixer` types, `migrateProject()`, `validateProject()`, `parseProject()`. | Adds optional `plugins?: PluginInstance[]` on `Track` with bounded validation, duplicate `instanceId` rejection, known-device param clamping/validation, and verbatim preservation of unknown devices. |
| `app/src/storage/db.ts` | IndexedDB (`projects`, `audio`, `recovery`) and `MemoryProjectStore`; `projectReferencesAudio()` for GC. | Preserves `track.plugins` via `parseProject()`; scans `track.plugins[].assets` for linked audio asset references so GC does not orphan plugin assets. |
| `app/src/storage/backup.ts` | `.pocket` v1 portable binary archive (`POCKET01` + SHA-256 manifest + ordered audio blobs). | Preserves `track.plugins` ordering and linked audio assets (`assets` with `role === "audio"`), rewriting asset IDs atomically on restore. |

---

## 3. Plugin Contract Design (`app/src/audio/plugin/`)

### 3.1 Three-Layer Separation
1. **`DeviceDefinition` (Static Descriptor & Factory):** Registered once per device type. Declares stable namespaced `typeId` (e.g., `pocket.utility.gain`), `version` (state schema integer), `kind`, `category`, `vendor`, `channelLayouts`, `capabilities` (`syncFastPath`, `asyncPrepare`, `offlineCapable`, `liveInputSafe`, `automatable`, `reportsLatency`, `reportsTail`, `supportsMidi`), `parameters: readonly ParameterDescriptor[]`, optional `migrateState()`, optional `prepare(host, signal)` (for async work outside the audio callback such as Worklet/WASM/IR loading), and `createProcessor(host, instance)`.
2. **`PluginInstance` (Saved Document Model):** Pure JSON-serializable object stored on `Track.plugins[]`:
   ```ts
   interface PluginInstance {
     instanceId: string;           // Independent unique ID per instance
     typeId: string;               // Stable namespaced type ID (e.g. "pocket.utility.gain")
     stateVersion: number;         // Positive integer matching device schema version
     bypass: boolean;              // Independent per-instance bypass
     params: Record<string, number | boolean | string>;
     label?: string;               // Optional user label
     assets?: PluginAssetRef[];    // Optional linked asset refs ({ id, role })
   }
   ```
   **Invariant:** Zero `AudioNode`s, `AudioParam`s, file handles, closures, or DOM references ever enter `PluginInstance` or `Project`.
3. **`DeviceProcessor` (Running Audio Instance):** Owns live Web Audio / Worklet nodes (`input`, `output`), supports synchronous fast-path creation for built-in Web Audio devices, optional `prepare(signal?)`, `scheduleEvents()`, `updateParam(paramId, value, atTime?)`, `setBypass(bypass, atTime?)`, `getState()`, `getLatencySamples()`, `getTailSeconds()`, `cancelScheduled()`, and idempotent `dispose()`.

### 3.2 Parameter Metadata & Explicit Units
Every `ParameterDescriptor` explicitly declares:
- `type`: `"number" | "boolean" | "enum"`
- `unit`: `"dB" | "Hz" | "kHz" | "s" | "ms" | "%" | "normalized" | ":1" | "Q" | "bool" | "enum" | ""`
- `valueDomain`: `"percent"` (`0..100`) vs `"normalized"` (`0..1`) vs `"physical"` (`dB`, `Hz`, `s`, `:1`, `Q`) — eliminating the historical ambiguity where `plugins.ts` stored percentages (`0..100`), `ampRack.ts` stored seconds (`compAttack`) and normalized feedback (`0..0.75`), and `AmpModelSpec.defaultGain` used `0..1`.
- `min`, `max`, `step`, `defaultValue`, `enumValues`, `scaling` (`"linear" | "log" | "db" | "stepped"`), `automatable`, `smoothingSeconds`, `formatDisplay`, and `parseDisplay`.

### 3.3 Legacy Ownership & Unknown-Device Recovery
- **Explicit ownership (zero double-processing):** `track.fx` continues to own the legacy channel strip (`buildPluginChain`). `track.plugins` owns the new ordered `PluginInstance[]` chain (`DeviceChainHost`). Adding an available Overdrive or Delay insert clears its overlapping strip amount. The editor disables that strip amount while the insert is present. Imports retain previously saved values. Independent send returns stay available. A project with no `track.plugins` (or an empty array) skips `DeviceChainHost` node insertion completely (`wetBus → wetGain` direct), producing bit-identical routing and zero sound change.
- **Unknown devices:** When `PluginRegistry.createProcessor()` encounters an unregistered `typeId`, it mounts a pass-through inert placeholder (`createPlaceholderProcessor`) that passes audio unchanged at unity gain, preserves the exact saved `params`, `stateVersion`, `bypass`, `label`, and `assets` across saves/undo/backups, marks `isPlaceholder: true`, and renders an informational card in FX Rack telling the user the device is unavailable while allowing safe retention or removal.

### 3.4 Reference Device: Utility Gain (`pocket.utility.gain`)
- **Parameters:** `gainDb` (`-36..+12 dB`, step `0.1`, default `0 dB`, `scaling: "db"`, `automatable: true`, `smoothingSeconds: 0.012`).
- **Behavior:** Linear gain `10^(gainDb / 20)` (`-6 dB` ≈ `0.501187`). When `bypass: true`, exact unity (`1.0`). Instantaneous `setValueAtTime` in `OfflineAudioContext`, click-free `setTargetAtTime(..., 0.012)` in real-time `AudioContext`. Zero latency (`0` samples), zero tail (`0 s`), idempotent `dispose()`.
- **Multi-instance:** Multiple independent copies on the same track each own their own `instanceId` and `GainNode`, cascading in exact array order (`-6 dB` + `-6 dB` = `-12 dB` ≈ `0.251`).

---

## 4. Latency Compensation Gap & Safety Policy

- **Current status (Waves 01–09):** **Plugin Delay Compensation (PDC) is not yet implemented** in `MixGraph`, `wav.ts`, or `stems.ts`. Parallel tracks, group buses, and shared Room/Delay returns currently assume `0`-sample insert latency.
- **Guard against silent misalignment:** Every `DeviceProcessor` must report `getLatencySamples()`. `DeviceChainHost` sums chain latency and enforces `MAX_UNCOMPENSATED_LATENCY_SAMPLES = 0` (`assertSupportedLatency()`). If a future device reports `latencySamples > 0` before PDC is implemented, the host refuses to silently misalign the mix (throwing `UnsupportedLatencyError` / bypassing with an explicit warning) instead of introducing hidden phase/timing drift across tracks or stems.

---

## 5. Native Desktop Boundary (Documentation Only)

This repository implements the **browser plugin host** (built-in Web Audio / AudioWorklet devices and future explicitly approved web plugins). The following concerns are strictly out of scope for the browser build and belong to a separate native desktop host project:
- Native binary formats (**VST3**, **Audio Units / AU**, **CLAP**, **LV2**).
- OS filesystem plugin scanning, sandboxed out-of-process crash isolation, and native Cocoa/Win32 plugin editor windows.
- Hardware audio driver / ASIO / CoreAudio certification.

**Shared handoff contract for a future native host:** Because `PluginInstance` uses stable namespaced `typeId`s, independent `instanceId`s, integer `stateVersion`s, explicit `unit`/`valueDomain` parameter schemas, and unknown-device passthrough preservation, a future native host can map `typeId`s (e.g., `vst3.<vendor>.<uid>` or `au.<mfg>.<subt>`) into the same `Track.plugins[]` document model while the browser host safely preserves those entries as inert placeholders without data loss. The browser UI must never present a browser effect, preset, or file picker as native desktop plugin support.
