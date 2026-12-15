# Pocket Rehearsal · Wave 8

This branch builds on [Wave 7](https://github.com/lukasbr3205/Songwriting-Studio/commit/91d77f75d39acb3bbae58015a251aa2976ee88cb). Start follow-up work from `origin/feat/codex-wave-8`. See [collaboration](COLLABORATION.md) for branch conventions and [deployment](DEPLOY.md) for static hosting. Keep the original live site separate.

## Practice a chorus

1. Select a chord clip in Arrangement and choose **Rehearse**. Use **Loop section** to change sections. The current chord, the next change and the bar and beat follow the audio clock. Click any chord to jump there.
2. Choose **Guitar only** and start at 75%. Sing or play over the guide. Fret numbers run from low E to high e and count from the capo. A cross means mute. The guitar guide plays the chord clip’s picking pattern. It can run at half speed without changing the recorded takes or the project tempo.
3. Open Songbook to write a verse, chorus, bridge or lyrics entry. Match its title to a section name to show it automatically, or choose the entry manually in Rehearse. The screen shows the entry as written. It does not infer syllable timing.
4. Switch to **Studio mix** to compare the phrase with the full arrangement at its original speed. This respects mute and solo. Exit with Escape or **Back to studio**. Rehearsal uses its own temporary transport and leaves the studio playhead and loop alone.

## Save a guitar idea

In **Guitar → My guitar ideas**, save a voicing with the sound, capo, picking order and subdivision. **Hear saved** lets you compare with the current edit. **Pattern only** keeps the current fingering. **Load idea** recalls the whole setup. Apply it to a chord or clip to change the arrangement. The library holds up to 100 ideas across songs in this browser.

## Match a pitch

In **Ear Lab → Sing it back**, choose a comfortable target, hear the reference and hum it back after starting the mic. Hold within 25 cents for 0.8 seconds. The coach checks octave as well as pitch class. A match, cancellation, navigation or 45-second timeout stops the input. Listening is local and the coach saves no recording. The match counter resets when the page reloads. Microphone support requires permission and HTTPS or localhost.

## Take a song to another device

**File → Back up song** exports a `.pocket` file. **Restore a copy** validates it and assigns new project and recording IDs. The original project remains separate. Referenced recordings are deduplicated, and the new project and recordings are written together in IndexedDB. The songbook, up to 20 saved revisions per entry and take stars use browser local storage. Keep the file if storage is full.

The backup is unencrypted. It includes full original files referenced by any clip, including muted takes and trimmed material. Keep it private. Limits are 256 MiB of audio, 2,048 unique recordings and a 16 MiB manifest. SHA-256 checks detect corruption. Browser-wide guitar ideas, Ear Lab scores and lesson progress stay on the original device. Applied guitar parts and assignments saved to this songbook travel with the project. JSON remains an arrangement-only exchange format.

**File → Separate WAV tracks** exports a ZIP of selected stereo WAV files. Unzip it, create a track for each WAV in GarageBand and align all left edges at bar 1. Preserve leading silence. Each file uses 44.1 kHz, 16-bit PCM and the full arrangement length plus two seconds. Gain, pan and master processing apply to each isolated render. Track effects are optional. The result can differ from a stereo mix when summed. Choose smaller batches above 512 MiB. Rendering supports songs up to ten minutes and 30,000 scheduled voices per track.

## Run and verify

Use Node 24 and Chrome. Run the following from the repository root.

```sh
npm ci
npm run check
npm run build
npm install --no-save --package-lock=false playwright-core
npm run preview
```

With the preview running at `http://127.0.0.1:4173`, use another terminal.

```sh
node scripts/browser-smoke.mjs
node scripts/browser-comping.mjs
node scripts/browser-rig.mjs
node scripts/browser-backup.mjs
node scripts/browser-voicings.mjs
node scripts/browser-transfer.mjs
node scripts/browser-rehearsal.mjs
```

The browser tests use isolated profiles, generated audio and simulated inputs. Check physical audio devices and other browsers separately. Publish the entire `dist/` directory after a passing build.
