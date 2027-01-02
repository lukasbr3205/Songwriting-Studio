# Current handoff

## CP12 limiter, tempo sync and accessibility

`fix/cp12-limiter-tempo-access` builds on [PR #27](https://github.com/lukasbr3205/Songwriting-Studio/pull/27) at `0405cddaf153429a7d9fe72e6bc36675f9f24ca3`. No merge or deployment.

- **Limiter (M16)** — The existing insert already enforced its sample ceiling. In the synthetic 100 Hz, amplitude 2 test, the ratio of residual RMS to fundamental RMS fell from 10.99% to 0.82% after smoothing the detector over 6 ms and lowering its threshold by 0.5 dB. The sample guard still catches transients immediately. A 0 to −12 dB ceiling edit used to raise a quiet 0.05 peak to 0.0774. The reciprocal gains now share one control and keep the peak at 0.05. Saved limiter settings are unchanged, but loud material can sound different.
- The enabled master safety limiter now bounds its wet samples at full scale. A test impulse peaked at 1.0 with the limiter on and 6.4 with it off or bypassed for linear stems. Live limiting has no inter-sample guarantee.
- **File → Export protected WAV** estimates the final stereo peak at 4× and lowers both channels equally only when required. A quarter-sample-rate sine at 45° phase measured 0 dBTP in the regular export and about −1.002 dBTP in the protected file using an independent quadrature measurement. Both had 36,000 frames and 2:1 channel balance. This is a finite-filter estimate, with no codec guarantee. Regular WAV export and stems do not run the extra stage.
- **Tempo (M23)** — Shared, group, strip, extended and insert delays follow tempo changes during playback and export without rebuilding the strip. For a 120 → 90 BPM change half a beat after an impulse, the quarter-note echo moved from frame 24,000 to 28,000 at 48 kHz. The insert and shared return filters shift the peak by one and two samples respectively. Full and split windows agreed. The fixed 200 ms insert stayed at frame 9,601. Long divisions still cap at two seconds.
- **Accessibility (M25–M32)** — Adjusted tab, instrument, meter, melody and mobile save colors, chord labels, reduced motion and timeline badges. Moved Snap next to Clip and kept the toolbar scrollable. The 44 px Snap target passed edge hit tests, emulated taps and keyboard type-ahead at 320 and 390 px. The first clip begins at y=320 at 390 px. FX tabs precede preset controls, stay visible on desktop scroll and pass a hit test before scrolling at 1280×720. Active tab text measured 7.12:1 in dark and 6.51:1 in light.
- TypeScript, 518 automated tests, production compilation and 66 distinct Chrome suites passed across the integration pass. After `npm run build` and `npm run preview`, run `node scripts/browser-limiter-tempo.mjs` (optionally append `webkit`) and `node scripts/browser-studio-access.mjs`. These use synthetic audio, actual WAV downloads and browser interactions. Physical devices, VoiceOver, Safari and Firefox remain unverified. Follow up separately on sampler loop crossfade levels, transient processing, initial load cost and live legacy strip rebuilds (M15, M21, M22, M24).

## CP12 instrument reliability

`fix/cp12-instrument-reliability` builds on [PR #26](https://github.com/lukasbr3205/Songwriting-Studio/pull/26) at `18f57fd72f0d8bcaf1303afa3e78be61ea158074`. No merge or deployment.

- **M14** — A shared choke group now treats a velocity blend as one hit in the direct sampler API. Two identical layers at velocity 64/127 produced 47.5% of a single hit's level on PR #26 and 100% after the fix. The transport already handled choking separately.
- **M18** — The first overdub playback started at 0.2 in the constant-signal test. It now starts and wraps at zero. The looper applies its 3 ms edge fade to the sum on playback and export and leaves the original layers intact. The pedalboard's output mute uses an independent gain stage with an 8 ms time constant. The pre-strip tuner remains live.
- **M19** — Live input, pedalboard and tuner taps size their analysis windows for the audio context. At 96 kHz the tap now uses 4,096 frames and measured 82.4069 Hz for guitar E2. The old 2,048-frame tap returned no note. The default detector range remains 60–1,200 Hz. Custom lower limits require a matching analysis window.
- **M20** — Cabinet IR downsampling uses a windowed sinc filter with silence outside the original impulse. A 30 kHz probe at 96 kHz folded at −2.69 dB and 0 dB on PR #26. The residual measured −95.59 dB at 44.1 kHz and −96.68 dB at 48 kHz, excluding boundary transients. The 1 kHz level changed by less than 0.01 dB. Same-rate and upsampling behavior is unchanged. Previously imported high-rate cabinets can sound different when converted.
- Separate checks at 192 kHz preserved the one-second impulse length at both output rates. A 30 kHz input folded below −95 dB in both cases. A synthetic E2 with a stronger second and third harmonic read within 0.01 cents from 44.1 through 192 kHz.
- TypeScript, 511 automated tests, the production build and all 64 Chrome suites passed. Run `npm run build`, start `npm run preview`, then run `node scripts/browser-instrument-reliability.mjs` or append `webkit` or `firefox`. Chrome and Playwright WebKit 27.2 passed the synthetic signal and pedalboard checks. Firefox failed before page load with “Could not find profile folder” even with a fresh profile. Physical input, hardware latency and Safari remain unverified.

## CP12 repeatability and low-latency distortion

`fix/cp12-render-consistency` builds on [PR #25](https://github.com/lukasbr3205/Songwriting-Studio/pull/25) at `5d19581ea77d1cec2292c71efffbca242c799893`. No merge or deployment.

- Fixed a timing race in layered voices. A snare body can end at 150 ms while its wires continue to 210 ms. Each layer now finishes before the sink disconnects the voice. The previous four-step deviation reproduced with just the drum track. Waiting for every layer brought it down to one step in five full-mix comparisons with the original noise seed.
- Each offline sink now has a reproducible drum noise table. This changes the exact texture of noise-based hits across old and new exports. Live playback keeps its variation and explicitly random sampler selection is unchanged. Do not assume bit-identical output across browsers or independent plugins.
- **Reduce aliasing** is an optional checkbox on the Distortion and Fuzz inserts in the Pedalboard and FX Rack. It starts off, including on saved projects. It averages two clipped estimates from the current and previous samples. It uses extra processing and can soften high harmonics. The dry path stays aligned and the control is saved with the insert. Other drives and amp models are unchanged.
- In Chrome at 44.1 and 48 kHz, the tested near-5 kHz sine gave 6.5–12.6 dB less non-harmonic energy relative to the fundamental across both pedals and calibration modes. At maximum drive with a hotter input, reduction ranged from 4.7 to 10.0 dB. Low-level and strong impulses kept the same onset and peak positions. These are synthetic measurements. Physical round-trip latency, subjective listening, Safari and Firefox remain unverified.
- After building, run `node scripts/bench-cp12-bounce.mjs --tracks=4 --bars=10 --notes-per-bar=16 --include-track-only --repeats=3 --deadline-ms=220000`. All 12 comparisons passed the unchanged 0.0001 peak limit. Maximum measured difference was 0.00003055. Separate 48 kHz repeats with no random override stayed within one PCM16 step. Six fresh drum checks matched exactly, including after a preceding hit.
- TypeScript, 490 automated tests, the production build and all 63 Chrome suites passed. Run `node scripts/browser-drive-quality.mjs` from the built checkout. With the local preview on port 4173, run `node scripts/browser-drum-repeat.mjs` and `node scripts/browser-dsp-settings.mjs`. The six old insert cases matched PR #25 sample for sample.

## CP12 offline export performance

`fix/cp12-bounce-scaling` builds on [PR #24](https://github.com/lukasbr3205/Songwriting-Studio/pull/24) at `19f98377b712956457076cdeda83a2c50494adb9`. No merge or deployment.

- Dense exports (512 or more events) create voices about two seconds ahead on one offline graph, preserving ongoing releases, effects and automation. WAM, early clip crossfades and browsers missing the required audio APIs keep the original scheduling path. Live playback stays unchanged.
- Compatible static tracks share a strip convolution or one matching reverb pedal per bus and pan. Sends, active automation, incompatible insert chains and strip limiters after the reverb keep their independent paths. The shared Room return remains separate.
- TypeScript, 480 tests, production build and all 61 Chrome suites passed. Run `node scripts/browser-bounce-scaling.mjs <prior-dist> --stress` to compare against PR #24. Without a prior build the reference disables both optimizations. Tests cover tempo changes, range chase, synth and sampler patches, different track levels, mono and stereo, tails, cancellation and recovery. A 512-clip crossfade matched exactly. A 640-event mixed WAM/native test kept eager scheduling and both channels audible.
- On this Mac the 24-track, 64-bar stress case rendered 6,144 piano and drum notes into 6,168,000 stereo frames at 48 kHz in 6.89 seconds with no other suite running. This synthetic high-level signal peaks above full scale. The timing is workload-specific. Six compatible reverbs across two bus/pan pairs used two convolvers. Eight automated tracks retained all eight.
- **Open repeatability check.** The small 2-track benchmark below passed. With `node scripts/bench-cp12-bounce.mjs --tracks=4 --bars=10 --notes-per-bar=16 --include-track-only --deadline-ms=180000`, both PR #24 and this branch reached a maximum repeat difference of 0.00012207 against the unchanged 0.0001 limit. The prior build flagged dry audio. The final run flagged dry and room, with RMS differences at most 0.00000134. Direct old/new checks passed within three 16-bit steps. Investigate run-to-run variation before claiming deterministic output. Safari, Firefox and physical devices remain unverified.

## CP12 audio integration

`fix/cp12-dsp-integration` builds on [PR #23](https://github.com/lukasbr3205/Songwriting-Studio/pull/23) at `e11b3ae49e36643c47e37edaf16cbc86a723a231`. Review separately before merging. No deployment.

- Both FX Rack options start off. **Calibrated DSP** changes strip filter response, insert gate detection, DC filtering on asymmetric drive stages and stereo linking for the mix compressor. **Tape level match** sets a fixed trim using a sine peaking at −12 dBFS. Lower monitor volume before switching. The trim can raise peaks and does not prevent clipping.
- Both choices survive a Pro FX preset change, save and backup. Flat resets tape matching and leaves the insert calibration choice intact. **Max GR** shows the deepest reduction reported by a single active processor or band. Strip GR remains separate. Compressor makeup can increase output level.
- Run `node scripts/browser-dsp-compat.mjs <prior-dist>` and `node scripts/browser-insert-recall.mjs <prior-dist>` against a build of PR #23. Each of six strip and six insert fixtures had zero sample difference with the new settings absent. In Chrome, calibration moved cutoff gain from +0.71 to −3.01 dB. Tape at 60% changed from −4.10 to +0.04 dB gain for the reference sine. Linked compressor reduction for a left-only test rose from 4.47 to 8.99 dB with silent right output.
- TypeScript, 466 tests, the production build and all 60 Chrome suites passed. The calibrated gate measured 0.0962% THD or less across the tested steady-state knee cases. The settings suite covers preset switching, undo and redo, saved track state and narrow viewports.
- Keep pedal oversampling out for now. The candidate added 192 samples at 48 kHz. Large-session bounce scaling and per-track convolution remain open. Synthetic browser checks do not establish hardware latency, physical input behavior or Safari and Firefox parity.

## Vocal expression review

`fix/cp12-vocal-expression` is stacked on [PR #22](https://github.com/lukasbr3205/Songwriting-Studio/pull/22) at `056d6fcdd7a5f0aa46b876cd8be8f192133c88ee`. That PR passed its GitHub check. No merge or deployment.

- New vocal settings enable **Preserve vibrato and slides**. Pitch correction itself remains off by default. Unmarked saved settings retain the previous correction mode. The toggle follows edit history, save and backup. Vocal correction estimates the underlying note of detected vibrato. Offline rendering still creates a new take, mixes stereo to mono and does not preserve formants.
- Breath attenuation now uses spectral cues to protect consonants, including mixed breath and sibilance. It is a level adjustment on unvoiced frames. It cannot separate competing sources. Re-rendered breath processing can differ from previous versions.
- TypeScript, 447 tests and production build passed. Chrome Wave 09, vocal takes and CP12 integrity passed with synthetic media. With 12 dB attenuation, eight synthetic seeds per sample rate at 44.1 and 48 kHz gave 11.79–11.82 dB attenuation for the filtered breath alone and 0.15–1.02 dB for equal-level breath plus sibilance. At 96 kHz some mixtures lost up to 2.19 dB. Physical microphones and real vocal takes were not tested.
- Remaining review covers compatibility and real audio checks for the gate, filter, distortion, tape and compressor candidates. Oversampling and large-session export performance remain open.

## Smart Search intent review

`fix/cp12-search-intent` builds on [PR #21](https://github.com/lukasbr3205/Songwriting-Studio/pull/21) at `7072f6b5550062f5c7c4208a63d81b288a40bee2`. The integrity and access checks on that PR passed on GitHub. Keep both branches separate from main pending review.

- Smart Search recognizes synthesizer spelling variants and honors explicit exclusions such as “without reverb or delay” in generated rigs and matching results. Sidechain searches label internal compressor alternatives and explain the external routing limitation.
- TypeScript, 438 tests, build and the Chrome Wave 02, 11, 12 and integrity suites passed on the stacked branch. Independent comparison on the original CP12 base preserved ranking and scores for 506 previously working queries.
- Audible DSP and vocal candidates remain separate. The first pedal oversampling candidate added 192 samples at 48 kHz, so it remains outside the zero-latency insert path.

## CP12 stabilization review

Branch `fix/cp12-integrity` builds on `feat/plugin-recipes-audit` at `7137ba0449984b8a3cf767d5b70211149c1907bf`. Check live heads before editing. No merge or deployment.

- Track and group cabinet impulses now reach processed renders. A missing active custom impulse stops export. Dry, bypassed and inaudible paths are covered separately. Explicitly selected stems are rendered in isolation.
- Presets preserve extended effects. Library writes protect existing and malformed entries. Device Browser recipes honor the target track, apply inserts and support undo.
- Automation permits full EQ racks while keeping per-lane and aggregate point limits. Seeking honors pre/post sends. Sorted lane lookups and PCM encoding avoid repeated work.
- File and Guide light contrast, laptop header fit, Stems focus and mobile primary actions were corrected. The 44-pixel target check covers primary controls only.
- Room reverb now uses a repeatable stereo impulse per audio context. The shared convolver starts on first use and retains tails. Active track inserts stay separate to preserve routing. The exact room texture can differ from earlier randomized renders.
- Local validation passed TypeScript, 432 tests and the production build. Of 54 Chrome suites, 52 passed on the combined build and two reported the first mobile clip at 322 px. After tightening padding, both passed at 318 px and both new suites passed again.
- Run `node scripts/bench-cp12-bounce.mjs --tracks=2 --bars=2 --notes-per-bar=8 --repeats=2 --include-track-only` after building. The small Chrome run passed 11 cases, eight PCM comparisons and three effect checks. Base median times were 68.2 ms dry, 115.8 ms shared room, 163 ms track only and 225.5 ms combined. Timing varies by machine. Large-session scaling and active per-track convolution cost remain open.
- At this checkpoint, Smart Search and audible DSP changes were next for review. Preserve compatibility with existing mixes. Physical devices, cross-browser parity and long sessions remain unverified.

## Prior CP12 checkpoint

Plugin Waves 11 and 12 are on [feat/plugin-recipes-audit](https://github.com/lukasbr3205/Songwriting-Studio/tree/feat/plugin-recipes-audit), based on [CP10 PR #19](https://github.com/lukasbr3205/Songwriting-Studio/pull/19) at `f7a5a496defb313341d57b033de21145aeea156d`. Verify live branch heads before editing. Older contributor examples are historical.

- [CP12 audit](https://github.com/lukasbr3205/Songwriting-Studio/blob/feat/plugin-recipes-audit/docs/RELEASE-AUDIT-CP12.md) covers Smart Search ranking, editable audio previews, non-destructive recipe application, aligned loop stems and cross-profile recovery.
- TypeScript, 408 tests, 52 Chrome suites and production build passed on macOS. Physical audio and mobile devices, Safari, Firefox and long sessions remain unverified. See the audit for export and portability limits.
- The [task index and focused guides](https://github.com/lukasbr3205/Songwriting-Studio/pull/18) remain a separate documentation review.
- At this checkpoint the next step was owner review and independent verification of CP12. No further wave, merge or deployment is authorized.
