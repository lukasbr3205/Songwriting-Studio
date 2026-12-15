# Pocket Rehearsal · Wave 7

## Try a song idea

1. Open the demo and select a chord clip. In **Guitar**, pick a sound, click a fret to place a note and click it again to remove it. The sounding chord label follows the bass and voicing. Try adding the second fret on the low E string to the opening Dmaj7 for Dmaj7/F♯.
2. Choose Travis picking or enter your own sequence such as `6 3 2 1`. Use `+` for a pinch and `-` for a rest. Audition it and apply the change to the chord or clip. The guitar sound belongs to the track.
3. In **Editor**, use **Hear sound** to compare instruments. The catalog contains 24 pitched sounds and drums. Guitar attacks and decay vary by model and playing pattern. All sounds use Web Audio synthesis.
4. In **FX Rack**, try Clean Twin Studio. Compare it with Flat at similar loudness. **Hear FX** auditions a short phrase on a pitched track. For recordings or drums, play the timeline. Each preset replaces that track’s effect settings. Undo restores the previous settings.
5. Open [Studio Guide](../app/guide.html) from the running app’s top bar, or use a question mark in the rack. Try searching for “threshold” or opening `guide.html#compressor` and `guide.html#eq`. The guide has 23 entries, listening exercises and a frequency map.

## Compare two vocal takes

Use headphones and start with monitoring off. In **Live Rig / Rec**, choose the available microphone or audio interface and record two passes at the same timeline position. Monitoring through FX keeps the audio dry. A new track can retain editable effects. An overdub keeps the destination track’s settings.

In **Takes**, promote the stronger performance, then audition an alternate phrase. In and Out count quarter notes from the start of the source clip. Choose **Use range**. Later selections replace overlapping sections. Review the source mute option and create the comp before saving. A separate track references the selected audio and keeps both originals intact. The draft selection is temporary. Stars stay in this browser.

Keep separate backups of recordings, project JSON and the finished WAV. A project file alone cannot transfer locally stored audio to a different device. Hardware latency, input choices and permissions depend on the device and browser.

## Practice by ear

Choose **Ear Lab** for intervals, chord qualities and progressions. Sing a prediction, play the example, answer and read the feedback. Accuracy and best streak are local to this browser. **Spark Lab** includes 24 original writing prompts. Send a progression to the studio to add an editable section, then record your own melody.

The 60 lessons retain their ten teaching pages. Each workbook also includes an enrichment sheet. Source links distinguish the songwriter’s own words from the practice prompts.

## Reproduce the checks

Use Node 24. Start in the repository root with Chrome installed.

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
node --experimental-strip-types scripts/verify-lessons.mjs
```

The first check covers `index.html`, `guide.html`, keyboard control, mobile layouts, audio, editing, downloads and reopening. The second synthesizes two test WAVs and checks the frequencies in a reopened mix. The third uses Chrome’s fake media device in a fresh profile to exercise input switching, retake, saving and closing a pending stream. The final check needs the network for YouTube metadata and chapter verification.

Use [the deployment instructions](DEPLOY.md) for static hosting. Ship the entire `dist/` directory, including `guide.html`, `notes.html` and their assets. Keep the original site separate.
