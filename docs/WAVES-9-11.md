# Pocket Rehearsal · Waves 9–11

Historical handoff. Start new work from the [integrated studio](STUDIO-REVIEW.md).

## Shared starting point

Use [feat/gemini-waves-9-11](https://github.com/lukasbr3205/Songwriting-Studio/tree/feat/gemini-waves-9-11). Its parent is [the session library](https://github.com/lukasbr3205/Songwriting-Studio/commit/7dcec14ada1d673516ad5800f9a9d0cb4ba05ad4). The combined Gemini patch is already integrated. Follow [the collaboration guide](COLLABORATION.md) to create a separate branch. Do not reapply the patch or overwrite another contributor's branch.

## Try it

1. In **Studio**, choose **Sounds** to browse 91 synthesized instruments. Preview before assigning a sound. For a tone chain press **⌘K** or **Ctrl+K** and search for **John Mayer Gravity**. Expect a Strat neck pickup, clean Twin amp, optical compression and reverb. The 60 curated recipes are creative approximations. Applying a rig replaces the target's effects. Use **New Track** to keep your current settings.
2. Select a chord clip such as the Blue Hour chorus, then open **Melody**. Click a pitch or move between cells with the arrow keys and press Enter. Turn on **Chromatic** for out-of-key notes. Compare the inspector's in-key feel and chord role. A fourth can sound unsettled against I and become the root of IV. Compare the same note on the keyboard and fretboard.
3. **Pivot Key Only** changes the analysis. **Transpose project** moves the melody draft, Studio chords and pitched MIDI by the selected interval. Recorded audio and drums keep their pitch. Study examples change the project key and starting tempo and append a chord section. Try them in a fresh sketch first.
4. **Save** keeps one editable melody draft per project. It also travels with JSON and portable backups. **Send to Studio Track** adds a separate playable MIDI take at the selected chord section. Repeated sends stack independent tracks, so mute or solo to compare. **Pull from Studio** imports the selected MIDI clip or a matching take to the eighth-note grid. Use **Send** before exporting a mix. A draft alone makes no sound in the mix.
5. **Lessons** and the standalone workbook share best quiz scores in this browser. Each of the 60 lessons has 12 multiple-choice questions with explanations and workbook page references. A missed-question retry is practice and cannot inflate the full-round score.
6. In **Ear Lab → Functional Ear**, choose major or minor, a cadence and a subset of degrees. Add chromatic pitches individually or as a group. Play the context, guess the target, then use the feedback and resolution playback to sing it back before continuing. Each round has 15 questions.
7. The appearance button switches between warm dark and light on Studio, Melody, Lessons, Songbook, Ear Lab, workbooks and the gear guide.

## Engineering handoff

- Audio lives in `app/src/audio`. Instrument IDs are persisted in projects. Keep old IDs working and check new voices through the real Web Audio sink. Timed melody preview uses the same transport and event provider as the arrangement.
- Search in `app/src/studio/smartSearch` combines a local TF-IDF recipe index, keyword filters and rule-based rig construction. It does not contact a language model, learn from private projects or fetch recordings. Vocal FX previews use a synthetic choir proxy.
- Melody UI and theory live in `app/src/studio/melody`. The project validator accepts an optional `melodyDraft` containing relative MIDI notes. Existing version 2 projects can omit it. Older clients may discard that field when saving. The grid displays the meter at the section start. For mid-section meter changes, split at the change for accurate bar labels.
- Education lives in `app/src/studio/curriculum/quizzes` and the functional ear modules. Automated checks cover question structure, option uniqueness, references and score flow. Editorial review against each page remains useful, especially distractor plausibility and answer length.
- Shared appearance lives in `app/warm-studio-theme.css` and `app/src/studio/theme.ts`. Test rendered colors as well as toggle state. Keep horizontal scrolling inside musical grids.

## Verify

Use Node 24 and Chrome. From the checkout run the following commands.

```sh
npm ci
npm run check
npm run build
npm run preview
```

Open [the studio](http://127.0.0.1:4173/). In a second terminal run the browser checks against this server. The optional YouTube check requires network access.

```sh
npm install --no-save --package-lock=false playwright-core
for suite in smoke comping rig backup voicings transfer rehearsal sessions waves education
do
  node "scripts/browser-$suite.mjs" || exit 1
done
node app/tests/browser-catalog.mjs
node --experimental-strip-types scripts/verify-lessons.mjs
```

The capture tests use simulated input. Check physical interfaces, latency and mobile Safari separately. See [deployment](DEPLOY.md) for static hosting instructions. The original site and private working preview are separate. Keep personal audio and project exports out of Git.
