# Pocket Rehearsal plugin audit

Waves 11 and 12 build on [reviewed CP10](https://github.com/lukasbr3205/Songwriting-Studio/commit/f7a5a496defb313341d57b033de21145aeea156d). The incoming patch reproduced all 398 returned files from the 392-file reference. The fixes below are part of the reviewed branch. No new dependency, user asset, network service or project migration is required.

## Findings in order of severity

1. **High, destructive replacement.** Try Replace with automation bound to an insert, a sampler or synth patch, custom impulse, WAM instrument or unavailable slot. The plan now blocks destructive changes. Append retains the strip and adds inserts within the track and project limits. An unresolved chain cannot partially apply. Saving an insert preset avoids existing names even after truncation.
2. **High, misleading audio preview.** Edit a macro on Soft Electric Piano, play it and compare dry. Preview previously skipped the edited rack. The isolated source now uses the resolved strip, output compensation and inserts. Stop clears the preview graph. Audio recipes audition a synthetic choir, leaving live input closed. Append can sound different because it retains the destination strip.
3. **High, missing or misaligned stems.** Loop over a passage where one part rests. Active and silent files use one tempo-map conversion and sample rounding rule, including the tail. A selected resting part gets aligned silence only if it plays elsewhere. Missing recordings, active unavailable WAMs, invalid ranges and empty full mixes still fail. The 3.5-second fixture yielded 154,350 and 168,000 stereo frames at 44.1 and 48 kHz.
4. **Medium, access to short ranges.** In a song longer than ten minutes, open Stems with a short loop. The dialog can use the loop while full export retains the duration limit.
5. **Medium, inconsistent search.** Search for Abbey Road, Silk Sonic, inversions or a misspelling. Ranking handles references, lessons, unavailable capabilities and unrelated queries. Smart Search uses 71 recipes including 13 authored chains. The Device Browser still draws from 60 original recipes and eight strip presets. Auditions, editing, application and saving use the full search catalog.
6. **Medium, control access.** Edit a macro with the keyboard and compare dry. Values update in place and preview controls appear before the long parameter list. Both themes, Escape, focus return, reduced motion and page overflow are covered by the browser checks.

## Coverage by wave

Evidence names below are in `app/tests` or `scripts`. Each row identifies tested behavior. The checks cover parts of the musician journeys separately.

| Wave | Capability and boundary | Selected evidence |
| --- | --- | --- |
| 01 | Device registry, chains and recovery of unknown states | plugin-architecture-wave01.test.ts |
| 02 | Device Browser compatibility and built-in counts of 91 instruments, 24 effects and 68 presets | device-browser-wave02.test.ts |
| 03 | Ordered racks, duplicate instances, automation and budgets | fx-rack-wave03.test.ts |
| 04 | Guitar amps, cabinets and local impulse references | amp-studio-wave04.test.ts |
| 05 | Pedals, tuner and looper with synthetic input | pedalboard-wave05.test.ts |
| 06 | Mix processing and metering | mixing-suite-wave06.test.ts |
| 07 | Synth patches, controls and expression | synth-studio-wave07.test.ts |
| 08 | Local WAV samples and multisample patches | sampler-wave08.test.ts |
| 09 | Offline monophonic vocal correction, harmony and doubling. Formants can shift | vocal-suite-wave09.test.ts, plugin-integration-cp09.test.ts |
| 10 | One allowlisted external module, wam.webaudiomodules.example-template v1. Offline events and missing-module recovery | wam-host-wave10.test.ts, browser-wam-render.mjs, browser-wam-editor.mjs |
| 11 | Local deterministic ranking, interpretations, two macros, dry comparison, undo, reopen and rendered signal | smart-search-ranking.test.ts, smart-search-relevance.test.ts, smart-search-wave11.test.ts, browser-plugins-wave11.mjs, browser-recipe-audio.mjs |
| 12 | Range export, profile transfer, guide and responsive audit | wave12-release-audit.test.ts, browser-stem-ranges.mjs, browser-checkpoint-portability.mjs, browser-plugins-wave12.mjs, browser-release-audit.mjs |

## Measured comparison

Run `node scripts/compare-midnight.mjs` with built Midnight 46d4ff86 on loopback port 4192 and CP12 on 4173. The same Chrome process loaded the original demo into separate contexts and checked track and clip IDs, chord symbols and strip values. The 48 kHz offline mix used four tracks, 56 scheduled events over 3,840 ticks and a 250 ms tail.

| Measurement | Midnight | CP12 |
| --- | ---: | ---: |
| Parse project JSON and validate, mean of 100 (ms) | 0.039 | 0.044 |
| Reorder model, mean of 500 (ms) | 0.0004 | 0.0004 |
| Local search, mean of 50 (ms) | 1.344 | 1.980 |
| Offline mix wall time (ms) | 133.8 | 132.7 |
| Play to second animation frame, median of five (ms) | 32.6 | 31.0 |
| Observed long tasks including warm-up | 1 at 133 ms | 0 |
| JS heap before and after five play, stop and remove cycles (MiB) | 6.11 → 6.89 | 7.07 → 8.01 |

Search took about 0.64 ms more per query in this run. The sample is small and timer precision limits the reorder result. Frame timing measures UI response. Audio CPU, hardware latency and sustained memory growth require separate measurement.

## Verification and limits

Node 24.24.0 on macOS passed TypeScript, 408 tests and production compilation. All 52 Chrome suites passed using headless Chrome 159.0.8154.113. The release audit checks both root and /studio-app/ hosting. Layout coverage includes 1440×900, 1280×720, 390×844 and 320×640 with CSS zoom at 125% as a separate check. Storage quota and permission denial are simulated. Real touch, native browser zoom, assistive technology, full contrast compliance, Safari, Firefox, interfaces, acoustic feedback and hardware MIDI remain unverified.

Two isolated profiles verified byte-for-byte restoration of synthetic sample and impulse data with new IDs, an Assignment note, WAM gain and automation. An unavailable module preserved other tracks, blocked export and made no request to the embedded URL. Practice Lab progress, links and the local preset library stay profile-local. An insert preset saves the rack only. MIDI carries musical events without the rendered sound, recordings, inserts or cabinet impulse. Use WAV for sound and a portable project backup for editable state.

Tempo-map changes affect event positions and file length. Synced effects take the tempo at the range start and may not follow later changes. See [WAM hosting](WAM-HOST.md) for permissions, licensing and offline behavior, [plugin architecture](PLUGIN-ARCHITECTURE.md) for extension points and the Studio Guide for musician walkthroughs. Native VST, AU and CLAP hosting is outside the browser implementation.
