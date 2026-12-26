# Pocket Rehearsal

A local-first songwriting studio for guitarists and singers. Play the eight-bar **Blue Hour** sketch or choose **New** to start empty. Save projects in the browser, record and compare takes, edit chord sections and MIDI, or practice with 60 guided lessons.

[Earlier hosted preview](https://pocket-rehearsal-studio-preview.bracedbison32.chatgpt.site) · [User guide](docs/STUDIO-PREVIEW.md) · [How the code works](docs/ARCHITECTURE.md) · [Deployment](docs/DEPLOY.md)

In the Midnight workspace, choose a chord in **Harmony**. Press the center of the wheel to hear it or play individual notes around the ring. Open **Editor** on a chord clip to try the same notes on the keys. Violet marks the root and mint marks other sounding pitches. Editing the progression updates both previews before you apply it to the clip.

Explore the updated arrangement editor, automation, mixer, take management and interactive assignments. Read the [UI integration review](docs/UI-REVIEW.md) for the latest fixes, test results and remaining work.

Choose **+ Track** to add an instrument. Select a chord clip and open **Guitar** to edit a voicing, then choose **Tall** to give the fretboard and picking pattern more room. On a phone, **Menu** opens navigation and file commands. **More** reveals transport options. Swipe the tool and editor rows sideways for additional actions.

## Instruments and vocals

Open **FX Rack** to edit a synth patch, map local WAVs across the keyboard or compare a vocal phrase with an offline edit. [Instruments and vocals](docs/INSTRUMENTS-AND-VOCALS.md) explains how to save patches, back up audio and render a separate take.

## Using inserts

Select a track, open **FX Rack**, then choose **+ Utility Gain**. Try −6 dB, listen and toggle Bypass. The studio preset controls the channel strip. Numbered inserts run after that strip and before the fader. Resetting the strip leaves the inserts intact. A track-wide FX bypass skips both stages.

For a guitar or microphone overdub, select an audio track, open **Audio Input**, check **Overdub** and choose **Track inserts** with **Live FX**. Use headphones. Monitoring starts off. The recording is dry after input gain. The monitor uses a snapshot of the destination strip and inserts without its fader or sends. Pick another monitoring preset to preview that tone instead.

Open **Sounds** to search 91 instruments, 24 effects and 68 presets. Preview an effect dry and wet, then add it to a track. In **FX Rack**, add Warm Overdrive and Studio Delay. Choose **Rack A/B** to hear the order reversed. Use **Edit** to save device settings and **Auto** to add points in the mixer. See the [FX Rack guide](docs/FX-RACK-GUIDE.md) for automation, presets and slot limits.

With the preview server running, check the browser workflows in a second terminal.

```sh
node scripts/browser-plugins-wave01.mjs
node scripts/browser-plugins-wave02.mjs
node scripts/browser-plugins-wave03.mjs
node scripts/browser-plugins-wave04.mjs
node scripts/browser-plugins-wave05.mjs
node scripts/browser-plugins-wave06.mjs
node scripts/browser-plugins-wave07.mjs
node scripts/browser-plugins-wave08.mjs
node scripts/browser-plugins-wave09.mjs
node scripts/browser-vocal-takes.mjs
node scripts/browser-mix-edge.mjs
```

Unknown or unsupported device versions stay saved but pass sound through unchanged, including on export. See the [plugin architecture](docs/PLUGIN-ARCHITECTURE.md) before adding a device. External WAM and desktop plugin loading remain future work.

## Sounds, melody and ear training

Press **⌘K** or **Ctrl+K** to find an instrument, tone, lesson or session. Try **John Mayer Gravity**, audition the rig, then choose a Studio chord clip and open **Melody**. Use **Send to Studio Track** to add a new take. Lessons now have a quiz in both the app and workbook. Open **Ear Lab → Functional Ear** for a 15-question round.

Read the [Waves 9–11 handoff](docs/WAVES-9-11.md) for controls, verification and development notes.

## Session videos

Open **Lessons → Session videos** for 14 songwriting and studio sessions, with listening prompts and exercises connected to the course. See the [Gemini and Claude handoff](docs/LESSON-SESSIONS.md) for code, verification and follow-up instructions.

## Wave 8

Select a chord section and choose **Rehearse** to practice with your lyrics or a slower guitar guide. Find **My guitar ideas** under Guitar and **Sing it back** under Ear Lab. The File menu offers a portable song backup and separate WAV tracks. Read the [Wave 8 guide](docs/WAVE-8.md) before sharing a backup.

## Wave 7

Open **Studio Guide** in the top bar for the searchable gear reference. See [Wave 7 controls and test instructions](docs/WAVE-7.md) for sound previews, vocal comping, the FX Rack and Ear Lab.

## Shared development

[PR #6](https://github.com/lukasbr3205/Songwriting-Studio/pull/6) is based on [PR #5](https://github.com/lukasbr3205/Songwriting-Studio/pull/5) and includes [PR #2's theory work](https://github.com/lukasbr3205/Songwriting-Studio/pull/2). The plugin work continued from **feat/plugin-rack** in [PR #15](https://github.com/lukasbr3205/Songwriting-Studio/pull/15) through **feat/plugin-suite** in [PR #16](https://github.com/lukasbr3205/Songwriting-Studio/pull/16) and [PR #17](https://github.com/lukasbr3205/Songwriting-Studio/pull/17).

Start with [AGENTS.md](AGENTS.md) for the task index. See [status](docs/status.md) for the latest handoff and [collaboration](docs/COLLABORATION.md) for shared work. Verify the live PR before branching. This Node 24 example uses the CP09 branch. Substitute the verified base if work has moved on.

```sh
git clone --branch feat/plugin-instruments-vocals https://github.com/lukasbr3205/Songwriting-Studio.git
cd Songwriting-Studio
npm ci
npm run check
npm run build
npm run preview
```

Open [the local studio](http://127.0.0.1:4173/). Rebuild after source edits. The production app uses browser APIs, with no API keys, external instruments or runtime npm dependencies. The preview URL above is owner-only. Anyone with repository access can run the same build locally.

## Learning materials

The six paths cover melody, harmony, guitar, voice and ear training, lyrics, and production. Each session includes a 25-minute practice sequence and a ten-page workbook. Choose **Lessons**, open a lesson and select **Read or print notes**. Page three links to the named teacher's YouTube video. The optional online check validates oEmbed titles, channels, video lengths and chapter start times.

```sh
node --experimental-strip-types scripts/verify-lessons.mjs
```

Edit [lesson data](app/src/studio/lessons.ts), [workbook text](app/src/studio/curriculum/notes.ts), [practice checks](app/src/studio/curriculum/checkpoints.ts) and [references](app/src/studio/curriculum/videos.ts) together. Preserve lesson IDs for existing learners. [Print the whole set](docs/WORKBOOKS.md) from the checked-in sources.

## Data and recovery

Save your project before closing. Choose **File → Back up song** to include the project, songbook, take stars and referenced original recordings in one unencrypted file. Keep your original recordings and stereo mix separately as well. Storage is local to each browser and site origin. Clearing site data can remove all local work. The [sanitized archive](legacy/pocket-rehearsal/README.md) is separate from the app and the [original deployment](https://pocket-rehearsal.bracedbison32.chatgpt.site).
