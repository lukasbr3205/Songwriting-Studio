# Pocket Rehearsal Asset Ledger (CP-09)

This ledger tracks every bundled or deterministic local audio asset introduced in Waves 07–09, along with its exact format, byte length, deterministic SHA-256 checksum, and license provenance.

## Wave 08 — Deterministic Demo Multisample Bank (`Studio Felt Keys (Demo)`)

All 12 demo multisamples are deterministically synthesized in-process by `synthesizeDemoSamplePcm()` in `app/src/audio/samplerEngine.ts` with zero external downloads, zero third-party copyrighted samples, and zero base64 blobs stored inside project JSON.

| Asset ID | Zone Name | Root & Key Range | Velocity & Round Robin | Format | WAV Bytes | SHA-256 (Canonical Mono PCM16 WAV) | Provenance & License |
| --- | --- | --- | --- | --- | ---: | --- | --- |
| `demo-felt-keys:r48:v1:rr1` | Felt C3 Soft RR1 | MIDI 48 (36–53) | Vel 1–79 / RR1 | 44100 Hz / Mono / 16-bit PCM | 141164 | `fb2268d322055d4371a2d197d3e47a2a8ed851bb96a85e8344d70c254e136af2` | Original deterministic synthesis (MIT / CC0-1.0) |
| `demo-felt-keys:r48:v1:rr2` | Felt C3 Soft RR2 | MIDI 48 (36–53) | Vel 1–79 / RR2 | 44100 Hz / Mono / 16-bit PCM | 141164 | `a9f3012acb8ca511f6fdc12e8a2eeefd143fe8c1f928c8557522613716f03181` | Original deterministic synthesis (MIT / CC0-1.0) |
| `demo-felt-keys:r48:v2:rr1` | Felt C3 Hard RR1 | MIDI 48 (36–53) | Vel 80–127 / RR1 | 44100 Hz / Mono / 16-bit PCM | 141164 | `7e98f6028a1eafafa80e955fd92ea5134f3eb93b45e70d81d001a2ee963604bd` | Original deterministic synthesis (MIT / CC0-1.0) |
| `demo-felt-keys:r48:v2:rr2` | Felt C3 Hard RR2 | MIDI 48 (36–53) | Vel 80–127 / RR2 | 44100 Hz / Mono / 16-bit PCM | 141164 | `970ccff3f4c6912162be4dc4331ce1f8b5d18a04812e878531eaccc03d4135e9` | Original deterministic synthesis (MIT / CC0-1.0) |
| `demo-felt-keys:r60:v1:rr1` | Felt C4 Soft RR1 | MIDI 60 (54–65) | Vel 1–79 / RR1 | 44100 Hz / Mono / 16-bit PCM | 141164 | `7d20c76f07303fdd755ef6e599fb4247af3a4232a830f686b7a450ef5acbb90d` | Original deterministic synthesis (MIT / CC0-1.0) |
| `demo-felt-keys:r60:v1:rr2` | Felt C4 Soft RR2 | MIDI 60 (54–65) | Vel 1–79 / RR2 | 44100 Hz / Mono / 16-bit PCM | 141164 | `89c56f14bff399bdacf2c51a92fbd9be54db926c2b95a5b4dfeb543eca47d0e6` | Original deterministic synthesis (MIT / CC0-1.0) |
| `demo-felt-keys:r60:v2:rr1` | Felt C4 Hard RR1 | MIDI 60 (54–65) | Vel 80–127 / RR1 | 44100 Hz / Mono / 16-bit PCM | 141164 | `4cea3db6da12b9a1ec7ec5d1a89191326d0a3365392495341dd0e1bd0265529f` | Original deterministic synthesis (MIT / CC0-1.0) |
| `demo-felt-keys:r60:v2:rr2` | Felt C4 Hard RR2 | MIDI 60 (54–65) | Vel 80–127 / RR2 | 44100 Hz / Mono / 16-bit PCM | 141164 | `15d47a8c2f12b60efe0fd64092f50415960e89c12201285ed9a0236e44e8cdbb` | Original deterministic synthesis (MIT / CC0-1.0) |
| `demo-felt-keys:r72:v1:rr1` | Felt C5 Soft RR1 | MIDI 72 (66–84) | Vel 1–79 / RR1 | 44100 Hz / Mono / 16-bit PCM | 141164 | `c42180376ba0cea31ed9cb7b46fd11347c55fb108f66676f92049fcebbd290e3` | Original deterministic synthesis (MIT / CC0-1.0) |
| `demo-felt-keys:r72:v1:rr2` | Felt C5 Soft RR2 | MIDI 72 (66–84) | Vel 1–79 / RR2 | 44100 Hz / Mono / 16-bit PCM | 141164 | `a9b7e261aa334b46bed03ee24e24b26d2a4afaff69f14430545d4d61f7ae0070` | Original deterministic synthesis (MIT / CC0-1.0) |
| `demo-felt-keys:r72:v2:rr1` | Felt C5 Hard RR1 | MIDI 72 (66–84) | Vel 80–127 / RR1 | 44100 Hz / Mono / 16-bit PCM | 141164 | `251fdbd9b75331772eaec84e78aa32c752a9070a88bf41fa47910be852430aef` | Original deterministic synthesis (MIT / CC0-1.0) |
| `demo-felt-keys:r72:v2:rr2` | Felt C5 Hard RR2 | MIDI 72 (66–84) | Vel 80–127 / RR2 | 44100 Hz / Mono / 16-bit PCM | 141164 | `24028526a4bf19940de117ebb09fb8be2e2cf5e51d69a892c4e8221c5e45fc1a` | Original deterministic synthesis (MIT / CC0-1.0) |

## User-Imported Local WAV Samples

- **Storage Model:** Raw WAV bytes are stored in IndexedDB (`audio` object store) referenced solely by UUID `assetId` + SHA-256 checksum inside `track.samplerPatch.zones[*]`.
- **Bounds:** Max 16 MiB per WAV, max 30.0 s duration, 8 kHz–192 kHz sample rate, mono/stereo PCM16, PCM24, or IEEE Float32.
- **No Silent Normalization:** Clipped sources (`>= 0 dBFS`) are preserved verbatim with an explicit UI warning.
- **Portability:** `.pocket` backups bundle referenced user WAV assets by SHA-256 checksum and remap UUIDs on restore; missing assets trigger an explicit relink banner in the Sampler UI.
