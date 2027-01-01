# Current handoff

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
