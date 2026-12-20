# Integrated studio handoff

Use `feat/gemini-studio-integration` in [Songwriting-Studio](https://github.com/lukasbr3205/Songwriting-Studio) as the starting point. Follow [the contribution guide](COLLABORATION.md) for parallel work. Leave main and the original live site unchanged.

## What is included

This branch stacks on `feat/lesson-sessions` at `7dcec14ada1d673516ad5800f9a9d0cb4ba05ad4`. It includes the reviewed [Waves 9–11](WAVES-9-11.md) source at local revision `e10a5bc44b357dd48794ac8fdd6d5773d161dabc` and the ten steps from Pocket-Rehearsal-Gemini-FINAL.zip. The ZIP SHA-256 was `be25708e54ec930acafeeb98381b945b54f31d73fd3eb33e4ffc73ab99afd4ad`. All 286 manifest checks passed. The patch applied cleanly to the local revision and matched the enclosed source before review fixes.

Start with the Blue Hour demo. Edit and split a clip, move a MIDI note, compare takes, audition a tone with Ctrl+K or ⌘K, and open a lesson to try its exercise. See [the step notes](handoff/) for implementation details. Browser storage is local to each origin and profile. Back up songs with their recordings before changing browsers or clearing storage.

## Review fixes

- Preserve repeated attacks and seeking, solo effect returns without the dry signal, and isolate exported stems.
- Keep recovered songs until a durable save succeeds. Protect legacy audio references and separate writes across project sessions.
- Check sung pitch before giving credit. Cancel pending microphone requests safely, release inputs and handle silence.
- Keep selection when cancelling a drag, correct the trim and loop controls and give timeline labels enough room.
- Fix keyboard answers after quiz shuffling, incomplete attempts, lesson exercise state and ear coaching. Remove repeated filler in wrong answers and add regression tests.

## Reproduce

Use Node 24, npm and Chrome. Run `npm ci`, `npm run check`, `npm run build` and `npm run preview`. With the preview running at http://127.0.0.1:4173/ use a second terminal.

```sh
node scripts/browser-smoke.mjs
node scripts/browser-arrangement.mjs
node scripts/browser-sing-back.mjs
node scripts/browser-learning-flow.mjs
node scripts/browser-release-audit.mjs
node --experimental-strip-types scripts/verify-lessons.mjs
```

The last command needs network access. GitHub Studio checks run install, typecheck, tests and build. The browser checks are separate.

## Local verification and remaining work

TypeScript and the production build passed, along with 264 automated tests. All 22 Chrome suites passed across runs, including reruns after the cancelled-drag fix. Coverage included desktop and mobile layouts, nested hosting, saving and reopening songs, recovery, simulated inputs and rendering 91 instruments. Video checks covered 209 sources and print checks covered 60 workbooks.

Use real microphones, guitar interfaces and MIDI hardware to check latency and routing before relying on a live rig. Smart search ranks local content. Quiz editing remains a priority because the correct option is still uniquely longest in 556 of 720 questions. The 60 lessons share six types of interactive exercise. The content checks do not replace a teacher's review of every question, demonstration and video.
