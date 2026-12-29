// Repeatable synthetic Chrome benchmark for offline mixdown scaling and parity (CP12).
// Run from the built worktree to measure its dist/, even when this script lives elsewhere.
// node scripts/bench-cp12-bounce.mjs --tracks=2 --bars=2 --notes-per-bar=8 --repeats=2 --include-track-only
// wallMs includes renderMixdownDetailed through PCM encoding. totalWallMs adds WAV decoding.
// Scaling uses median wallMs. Dry means no reverb sends, with ordinary inserts and master active.
import { parseArgs } from "node:util";
import { existsSync } from "node:fs";
import { realpath } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { chromium } from "playwright-core";

const DIST_DIR = resolve("dist");
const ORIGIN = "http://127.0.0.1";
const MAX_MIXDOWN_EVENTS = 30000;
const MAX_TRACKS = 128;
// Chrome may round a few samples differently on each run. Digests are diagnostic only.
const REPEAT_MAX_ABS_DIFF = 1e-4;
const WET_DIFF_MIN = 1e-4;

const PROFILES = {
  default: {
    baseTracks: 4,
    baseBars: 4,
    notesPerBar: 16,
    sampleRate: 44100,
    tailSeconds: 0.5,
    repeats: 1,
    deadlineMs: 120000,
  },
  large: {
    baseTracks: 8,
    baseBars: 8,
    notesPerBar: 32,
    sampleRate: 48000,
    tailSeconds: 1.0,
    repeats: 1,
    deadlineMs: 240000,
  },
  stress: {
    baseTracks: 12,
    baseBars: 12,
    notesPerBar: 48,
    sampleRate: 48000,
    tailSeconds: 1.5,
    repeats: 1,
    deadlineMs: 300000,
  },
};

function printHelp() {
  console.log(`Usage: node scripts/bench-cp12-bounce.mjs [options]

Options:
  --profile=default|large|stress   Preset scale (env: BENCH_PROFILE, default: default)
  --tracks=N                       Base track count (half=N/2, double=2*N; env: BENCH_TRACKS)
  --bars=N                         Base bar count (half=N/2, double=2*N; env: BENCH_BARS)
  --notes-per-bar=N                Dense MIDI notes per bar per track (env: BENCH_NOTES_PER_BAR)
  --sample-rate=44100|48000        OfflineAudioContext sample rate (env: BENCH_SAMPLE_RATE)
  --tail=S                         Tail seconds in [0, 12] (env: BENCH_TAIL_SECONDS)
  --repeats=N                      Extra runs per case, 1 to 5 (env: BENCH_REPEATS)
  --deadline-ms=MS                 Hard wall-clock deadline in ms (env: BENCH_DEADLINE_MS)
  --seed=INT                       Deterministic PRNG seed (env: BENCH_SEED)
  --include-track-only             Also run per-track reverb without shared room return
  --help                           Show this message and exit`);
}

function parseConfig(args) {
  const string = { type: "string" };
  const { values } = parseArgs({ args, options: {
    profile: string, tracks: string, bars: string, "notes-per-bar": string,
    "sample-rate": string, tail: string, repeats: string, "deadline-ms": string, seed: string,
    "include-track-only": { type: "boolean" }, help: { type: "boolean", short: "h" },
  } });
  if (values.help) return { help: true };
  const profile = values.profile ?? process.env.BENCH_PROFILE ?? "default";
  if (!Object.hasOwn(PROFILES, profile)) throw Error(`Unknown profile "${profile}"`);
  const preset = PROFILES[profile];
  function number(name, fallback, min, max) {
    const key = name === "tail" ? "TAIL_SECONDS" : name.toUpperCase().replaceAll("-", "_");
    const raw = values[name] ?? process.env[`BENCH_${key}`] ?? fallback;
    const n = Number(raw);
    if (!String(raw).trim() || !Number.isFinite(n) || n < min || n > max || (name !== "tail" && !Number.isInteger(n))) {
      throw Error(`Invalid ${name}: ${raw} (range ${min}..${max})`);
    }
    return n;
  }
  const baseTracks = number("tracks", preset.baseTracks, 2, MAX_TRACKS / 2);
  const baseBars = number("bars", preset.baseBars, 2, 128);
  const notesPerBar = number("notes-per-bar", preset.notesPerBar, 1, 256);
  const sampleRate = number("sample-rate", preset.sampleRate, 44100, 48000);
  if (![44100, 48000].includes(sampleRate)) throw Error("Expected 44100 or 48000 Hz");
  const maxEvents = 2 * baseTracks * baseBars * notesPerBar;
  if (maxEvents > MAX_MIXDOWN_EVENTS) throw Error(`Peak event count ${maxEvents} exceeds ${MAX_MIXDOWN_EVENTS}`);
  return {
    profile, baseTracks, halfTracks: Math.floor(baseTracks / 2), doubleTracks: baseTracks * 2,
    baseBars, halfBars: Math.floor(baseBars / 2), doubleBars: baseBars * 2, notesPerBar, sampleRate,
    tailSeconds: number("tail", preset.tailSeconds, 0, 12),
    repeats: number("repeats", preset.repeats, 1, 5),
    deadlineMs: number("deadline-ms", preset.deadlineMs, 5000, 600000),
    seed: number("seed", 123456789, 1, 0x7fffffff),
    includeTrackOnly: values["include-track-only"] ?? process.env.BENCH_INCLUDE_TRACK_ONLY === "1",
  };
}

function buildMatrix(cfg) {
  const cases = [
    { id: "half-tracks-dry", tracks: cfg.halfTracks, bars: cfg.baseBars, reverbMode: "none" },
    { id: "base-dry", tracks: cfg.baseTracks, bars: cfg.baseBars, reverbMode: "none", saveParity: true },
    { id: "double-tracks-dry", tracks: cfg.doubleTracks, bars: cfg.baseBars, reverbMode: "none" },
    { id: "half-dur-dry", tracks: cfg.baseTracks, bars: cfg.halfBars, reverbMode: "none" },
    { id: "double-dur-dry", tracks: cfg.baseTracks, bars: cfg.doubleBars, reverbMode: "none" },
    { id: "base-room", tracks: cfg.baseTracks, bars: cfg.baseBars, reverbMode: "room", saveParity: true },
    { id: "double-tracks-room", tracks: cfg.doubleTracks, bars: cfg.baseBars, reverbMode: "room" },
    { id: "base-room-track", tracks: cfg.baseTracks, bars: cfg.baseBars, reverbMode: "room+track", saveParity: true },
    { id: "double-tracks-room-track", tracks: cfg.doubleTracks, bars: cfg.baseBars, reverbMode: "room+track" },
    { id: "double-dur-room-track", tracks: cfg.baseTracks, bars: cfg.doubleBars, reverbMode: "room+track" },
  ];
  if (cfg.includeTrackOnly) {
    cases.push({ id: "base-track-only", tracks: cfg.baseTracks, bars: cfg.baseBars, reverbMode: "track", saveParity: true });
  }
  return cases;
}

// All requests are fulfilled in-process. Never open a port or forward a request.
async function serveBuild(ctx, failures) {
  const root = await realpath(DIST_DIR);
  await ctx.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin === ORIGIN && url.pathname === "/") {
      return route.fulfill({
        contentType: "text/html",
        headers: { "Content-Security-Policy": "default-src 'none'; script-src 'self'; img-src data:" },
        body: '<!doctype html><link rel="icon" href="data:,"><title>CP12 Benchmark</title>',
      });
    }
    if (url.origin === ORIGIN && url.pathname.startsWith("/assets/") && url.pathname.endsWith(".js")) {
      const path = await realpath(root + url.pathname).catch(() => null);
      if (path?.startsWith(root + sep)) return route.fulfill({ path, contentType: "text/javascript" });
    }
    failures.push("Blocked request outside the built JavaScript modules");
    return route.abort("blockedbyclient");
  });
}

function findChrome() {
  for (const p of [
    process.env.CHROME_PATH,
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean)) {
    if (existsSync(p)) return p;
  }
  return undefined;
}

function median(samples) {
  const sorted = samples.toSorted((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : Number(((sorted[mid - 1] + sorted[mid]) / 2).toFixed(3));
}

function ratio(num, den) {
  if (!Number.isFinite(num) || !Number.isFinite(den) || den <= 0) return null;
  return Number((num / den).toFixed(3));
}

function assertDistReady() {
  const required = [
    resolve(DIST_DIR, "assets/audio/wav.js"),
    resolve(DIST_DIR, "assets/storage/project.js"),
  ];
  for (const file of required) {
    if (!existsSync(file)) {
      throw new Error(`Missing built asset ${file}. Run "npm run build" before executing this benchmark.`);
    }
  }
}

async function main() {
  const cfg = parseConfig(process.argv.slice(2));
  if (cfg.help) {
    printHelp();
    return;
  }
  assertDistReady();

  const deadlineAt = Date.now() + cfg.deadlineMs;
  const remainingMs = () => deadlineAt - Date.now();
  const cases = buildMatrix(cfg);

  const executablePath = process.env.CHROME_PATH || findChrome();
  let browser = null;
  let timedOut = false;

  const hardTimer = setTimeout(async () => {
    timedOut = true;
    try {
      await browser?.close();
    } catch {}
    console.log(JSON.stringify({
      ok: false,
      error: `Hard deadline exceeded (${cfg.deadlineMs} ms)`,
      profile: cfg.profile,
    }));
    process.exit(1);
  }, cfg.deadlineMs);
  hardTimer.unref?.();

  const pageErrors = [];
  const consoleErrors = [];
  const results = [];
  const repeatChecks = [];
  const effectParity = [];
  const failures = [];
  let warmupMs = null;

  try {
    browser = await chromium.launch({
      ...(executablePath ? { executablePath } : { channel: "chrome" }),
      headless: true,
      args: [
        "--no-proxy-server",
        "--host-resolver-rules=MAP * ~NOTFOUND",
        "--disable-audio-output",
        "--disable-gpu",
        "--autoplay-policy=no-user-gesture-required",
      ],
    });

    const ctx = await browser.newContext({ serviceWorkers: "block" });
    await serveBuild(ctx, failures);
    const page = await ctx.newPage();
    page.on("pageerror", (e) => pageErrors.push(String(e)));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    const loadTimeout = Math.max(1000, Math.min(15000, remainingMs()));
    await page.goto(ORIGIN, { waitUntil: "domcontentloaded", timeout: loadTimeout });

    await page.evaluate(async () => {
      const [wavMod, projMod] = await Promise.all([
        import("/assets/audio/wav.js"),
        import("/assets/storage/project.js"),
      ]);
      const { renderMixdownDetailed, decodeWav, wavRange } = wavMod;
      const { parseProject, PPQ, defaultProjectMixer, newProject } = projMod;

      const savedBuffers = new Map();
      const origRandom = Math.random;

      function mulberry32(seed) {
        let a = seed >>> 0;
        return () => {
          a = (a + 0x6d2b79f5) >>> 0;
          let t = Math.imul(a ^ (a >>> 15), 1 | a);
          t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
      }

      function fnv1aHex(bytes) {
        let hash = 0x811c9dc5;
        for (let i = 0; i < bytes.length; i++) {
          hash ^= bytes[i];
          hash = Math.imul(hash, 0x01000193);
        }
        return (hash >>> 0).toString(16).padStart(8, "0");
      }

      function buildSyntheticProject(spec, opts) {
        const { id, tracks: trackCount, bars, reverbMode } = spec;
        const { notesPerBar, seed } = opts;
        const barTicks = 4 * PPQ;
        const totalTicks = bars * barTicks;
        const halfTicks = Math.floor(totalTicks / 2);
        const quarterTicks = Math.floor(totalTicks / 4);
        const threeQuarterTicks = Math.floor((totalTicks * 3) / 4);
        const useRoom = reverbMode === "room" || reverbMode === "room+track";
        const useTrackReverb = reverbMode === "track" || reverbMode === "room+track";
        const instruments = ["piano", "epiano", "synth", "guitar", "bass", "pad"];
        const scale = [0, 2, 4, 7, 9, 11, 12, 14];
        const drumPitches = [36, 38, 42, 46];

        const tracks = [];
        for (let ti = 0; ti < trackCount; ti++) {
          // Preserve the common notes when scaling the track or bar count.
          const prng = mulberry32(seed ^ Math.imul(ti, 2654435761));
          const isDrum = ti % 4 === 3;
          const instrument = isDrum ? "drums" : instruments[ti % instruments.length];
          const basePitch = instrument === "bass" ? 36 : instrument === "guitar" ? 48 : 60;
          const pan = trackCount === 1 ? 0 : Number((-0.75 + (1.5 * ti) / (trackCount - 1)).toFixed(3));
          const stepTicks = Math.max(1, barTicks / notesPerBar);
          const notes = [];

          for (let b = 0; b < bars; b++) {
            for (let n = 0; n < notesPerBar; n++) {
              const tick = Math.min(totalTicks - 1, Math.floor(b * barTicks + (n * barTicks) / notesPerBar));
              const rawDur = isDrum
                ? Math.max(30, Math.round(stepTicks * 0.5))
                : Math.max(60, Math.round(stepTicks * 1.6));
              const durationTicks = Math.max(1, Math.min(rawDur, totalTicks - tick));
              const pitch = isDrum
                ? drumPitches[(n + b + ti) % drumPitches.length]
                : Math.min(108, basePitch + scale[(n + b * 2 + ti) % scale.length]);
              const velocity = Math.max(1, Math.min(127, 52 + Math.floor(prng() * 58)));
              notes.push({ tick, durationTicks, pitch, velocity });
            }
          }

          const fx = {
            hpf: 80,
            low: ti % 2 === 0 ? 1 : -0.5,
            high: 1.5,
            compression: 20,
            ...(useTrackReverb ? { reverb: 22 } : {}),
          };

          const automation = [
            {
              param: "gainDb",
              enabled: true,
              points: [
                { tick: 0, value: -8, curve: "linear" },
                { tick: quarterTicks, value: -3, curve: "linear" },
                { tick: halfTicks, value: -6, curve: "hold" },
                { tick: threeQuarterTicks, value: -2.5, curve: "linear" },
                { tick: totalTicks, value: -5, curve: "linear" },
              ],
            },
            {
              param: "pan",
              enabled: true,
              points: [
                { tick: 0, value: Math.max(-1, Math.min(1, pan * 0.6)), curve: "linear" },
                { tick: halfTicks, value: Math.max(-1, Math.min(1, -pan * 0.6)), curve: "linear" },
                { tick: totalTicks, value: pan, curve: "linear" },
              ],
            },
          ];

          if (useRoom) {
            automation.push({
              param: "sendRoom",
              enabled: true,
              points: [
                { tick: 0, value: 14, curve: "linear" },
                { tick: halfTicks, value: 42, curve: "linear" },
                { tick: totalTicks, value: 20, curve: "linear" },
              ],
            });
          }

          tracks.push({
            id: `t-${ti}`,
            name: `Bench ${isDrum ? "Drums" : instrument} ${ti + 1}`,
            kind: isDrum ? "drum" : "midi",
            instrument,
            gainDb: isDrum ? -5 : -6,
            pan,
            mute: false,
            solo: false,
            outputBus: ti % 2 === 1 ? "group" : "master",
            fx,
            ...(useRoom ? { sends: [{ target: "room", level: 28, preFader: false }] } : {}),
            automation,
            clips: [{ id: `c-${ti}-0`, kind: "midi", startTick: 0, lengthTicks: totalTicks, notes }],
          });
        }

        const mixer = defaultProjectMixer();
        mixer.room.mute = !useRoom;
        mixer.delay.mute = true;
        const raw = {
          ...newProject(`bench-${id}`, `CP12 Bench ${id}`),
          key: "C",
          tempoMap: [{ tick: 0, bpm: 120 }, { tick: halfTicks, bpm: 144 }],
          mixer,
          tracks,
        };
        return { project: parseProject(raw), noteCount: trackCount * bars * notesPerBar, useRoom };
      }

      function compareBuffers(ref, cur) {
        const lenA = ref.ch0.length;
        const lenB = cur.ch0.length;
        const frameMatch = lenA === lenB;
        const n = Math.min(lenA, lenB);
        let maxAbsDiff = 0;
        let sumSqDiff = 0;
        for (let i = 0; i < n; i++) {
          const dl = Math.abs(ref.ch0[i] - cur.ch0[i]);
          const dr = Math.abs(ref.ch1[i] - cur.ch1[i]);
          if (dl > maxAbsDiff) maxAbsDiff = dl;
          if (dr > maxAbsDiff) maxAbsDiff = dr;
          sumSqDiff += dl * dl + dr * dr;
        }
        const rmsDiff = Math.sqrt(sumSqDiff / Math.max(1, n * 2));
        return {
          frameMatch,
          refFrames: lenA,
          curFrames: lenB,
          maxAbsDiff: Number(maxAbsDiff.toFixed(8)),
          rmsDiff: Number(rmsDiff.toFixed(8)),
          digestMatch: ref.digest === cur.digest,
          exactMatch: frameMatch && ref.digest === cur.digest && maxAbsDiff === 0,
        };
      }

      window.__benchCp12 = {
        async runCase(spec, opts) {
          const { project, noteCount, useRoom } = buildSyntheticProject(spec, opts);
          const mixOpts = {
            sampleRate: opts.sampleRate,
            tailSeconds: opts.tailSeconds,
            includeReturns: useRoom,
          };
          // Independent frame oracle: half of every 4/4 arrangement at each tempo.
          const framesPerBar = (120 / 120 + 120 / 144) * opts.sampleRate;
          const tailFrames = Math.ceil(opts.tailSeconds * opts.sampleRate - 1e-8);
          const expectedFrames = spec.bars * Math.round(framesPerBar) + tailFrames;
          const constant120Frames = spec.bars * 2 * opts.sampleRate + tailFrames;
          if (wavRange(project, mixOpts).totalFrames !== expectedFrames) {
            throw Error(`Unexpected tempo range for ${spec.id}: expected ${expectedFrames} frames`);
          }

          const controller = new AbortController();
          const timer = setTimeout(
            () => controller.abort(new Error(`Case "${spec.id}" exceeded remaining deadline`)),
            Math.max(500, opts.timeoutMs),
          );

          Math.random = mulberry32(opts.seed);
          const t0 = performance.now();
          let res;
          let wallMs;
          try {
            res = await renderMixdownDetailed(project, { ...mixOpts, signal: controller.signal });
            wallMs = performance.now() - t0;
          } finally {
            clearTimeout(timer);
            Math.random = origRandom;
          }

          const decoded = decodeWav(res.wav);
          const totalWallMs = performance.now() - t0;
          const ch0 = decoded.channelData[0];
          const ch1 = decoded.channelData[1] ?? new Float32Array(0);
          const n = ch0.length;
          const tailStart = Math.max(0, n - tailFrames);

          let nonFiniteSamples = 0;
          let peakL = 0;
          let peakR = 0;
          let sumSq = 0;
          let tailSumSq = 0;

          for (let i = 0; i < n; i++) {
            const l = ch0[i];
            const r = ch1[i];
            if (!Number.isFinite(l) || !Number.isFinite(r)) {
              nonFiniteSamples++;
              continue;
            }
            const al = Math.abs(l);
            const ar = Math.abs(r);
            if (al > peakL) peakL = al;
            if (ar > peakR) peakR = ar;
            const sq = l * l + r * r;
            sumSq += sq;
            if (i >= tailStart) tailSumSq += sq;
          }

          const decodedPeak = Math.max(peakL, peakR);
          const rms = Math.sqrt(sumSq / Math.max(1, n * 2));
          const tailRms = Math.sqrt(tailSumSq / Math.max(1, (n - tailStart) * 2));
          const digest = fnv1aHex(new Uint8Array(res.wav, 44));
          const expectedWavBytes = 44 + expectedFrames * 2 * 2;
          const wavBytesOk = res.wav.byteLength === expectedWavBytes;

          let diff = null;
          if (spec.compareTo) {
            const ref = savedBuffers.get(spec.compareTo);
            if (!ref) throw new Error(`Missing parity reference "${spec.compareTo}"`);
            diff = compareBuffers(ref, { ch0, ch1, digest });
          }

          if (spec.saveParity) {
            savedBuffers.set(spec.id, { ch0, ch1, digest });
          }

          return {
            id: spec.id,
            tracks: spec.tracks,
            bars: spec.bars,
            reverbMode: spec.reverbMode,
            notes: noteCount,
            sampleRate: decoded.sampleRate,
            channels: decoded.channels,
            durationSeconds: Number(res.durationSeconds.toFixed(4)),
            wallMs: Number(wallMs.toFixed(2)),
            totalWallMs: Number(totalWallMs.toFixed(2)),
            expectedFrames,
            actualFrames: decoded.frameCount,
            constant120Frames,
            tempoChangeShortenedFrames: expectedFrames < constant120Frames,
            frameLengthOk: decoded.frameCount === expectedFrames,
            wavBytesOk,
            nonFiniteSamples,
            peak: Number(res.peak.toFixed(6)),
            peakDb: Number.isFinite(res.peakDb) ? Number(res.peakDb.toFixed(2)) : null,
            decodedPeak: Number(decodedPeak.toFixed(6)),
            peakL: Number(peakL.toFixed(6)),
            peakR: Number(peakR.toFixed(6)),
            maxPeakDeltaVsResult: Number(Math.abs(Math.min(1, res.peak) - decodedPeak).toFixed(6)),
            rms: Number(rms.toFixed(6)),
            rmsDb: Number.isFinite(res.rmsDb) ? Number(res.rmsDb.toFixed(2)) : null,
            tailRms: tailFrames ? Number(tailRms.toFixed(6)) : null,
            clippedSamples: res.clippedSamples,
            digest,
            ...(diff ? { diff } : {}),
          };
        },
        compareSaved(aId, bId) {
          const ref = savedBuffers.get(aId);
          const cur = savedBuffers.get(bId);
          if (!ref || !cur) throw new Error(`Missing saved buffer for parity compare: ${aId} vs ${bId}`);
          return { a: aId, b: bId, ...compareBuffers(ref, cur) };
        },
        clearBuffers() {
          savedBuffers.clear();
        },
      };
    });

    const invokeCase = async (spec) => {
      const rem = remainingMs();
      if (rem <= 1000) {
        throw new Error(`Hard deadline reached before case "${spec.id}" (${rem} ms remaining)`);
      }
      return page.evaluate(
        ({ spec, opts }) => window.__benchCp12.runCase(spec, opts),
        { spec, opts: { ...cfg, timeoutMs: rem - 500 } },
      );
    };

    // Unmeasured warmup (kept tiny and discarded from scaling ratios)
    const warmup = await invokeCase({
      id: "warmup",
      tracks: Math.max(1, Math.min(2, cfg.halfTracks)),
      bars: Math.max(1, Math.min(2, cfg.halfBars)),
      reverbMode: "room+track",
    });
    warmupMs = warmup.wallMs;

    const byId = new Map();
    const validateCase = (r) => {
      const errs = [];
      if (!r.frameLengthOk) errs.push(`${r.id}: frame mismatch ${r.actualFrames} != ${r.expectedFrames}`);
      if (!r.wavBytesOk) errs.push(`${r.id}: unexpected WAV byte length`);
      if (r.channels !== 2) errs.push(`${r.id}: expected stereo, got ${r.channels} channels`);
      if (r.sampleRate !== cfg.sampleRate) errs.push(`${r.id}: sampleRate ${r.sampleRate} != ${cfg.sampleRate}`);
      if (r.nonFiniteSamples !== 0) errs.push(`${r.id}: ${r.nonFiniteSamples} non-finite samples`);
      if (!(r.decodedPeak > 1e-4)) errs.push(`${r.id}: output unexpectedly silent (peak ${r.decodedPeak})`);
      if (r.maxPeakDeltaVsResult > 0.002) errs.push(`${r.id}: decoded peak drift ${r.maxPeakDeltaVsResult}`);
      if (!r.tempoChangeShortenedFrames) errs.push(`${r.id}: tempo change did not shorten frame length vs constant 120 BPM`);
      for (const msg of errs) failures.push(msg);
    };

    // Interleave repeated passes to reduce order bias. Keep PCM only for base cases.
    for (let rep = 0; rep <= cfg.repeats; rep++) {
      for (const spec of rep % 2 ? cases.toReversed() : cases) {
        const r = await invokeCase(rep === 0 ? spec : {
          ...spec, saveParity: false, compareTo: spec.saveParity ? spec.id : undefined,
        });
        validateCase(r);
        if (!rep) {
          results.push(r);
          byId.set(spec.id, { wall: [], total: [], result: r });
        }
        const samples = byId.get(spec.id);
        samples.wall.push(r.wallMs);
        samples.total.push(r.totalWallMs);
        if (r.diff) {
          const id = `${spec.id}-repeat-${rep}`;
          const ok = r.diff.frameMatch && r.diff.maxAbsDiff <= REPEAT_MAX_ABS_DIFF;
          if (!ok) failures.push(`${id}: repeat mismatch (maxAbsDiff=${r.diff.maxAbsDiff})`);
          repeatChecks.push({ id, refId: spec.id, wallMs: r.wallMs, digest: r.digest, ok, ...r.diff });
        }
      }
    }
    for (const { wall, total, result } of byId.values()) {
      result.wallSamplesMs = wall;
      result.wallMs = median(wall);
      result.totalWallMs = median(total);
      result.realtimeFactor = ratio(result.actualFrames * 1000 / result.sampleRate, result.wallMs);
    }

    // Effect parity checks (wet vs dry and per-track+room vs shared-room)
    const pairs = [
      ["base-dry", "base-room"],
      ["base-room", "base-room-track"],
      ...(cfg.includeTrackOnly ? [["base-dry", "base-track-only"]] : []),
    ];
    for (const [aId, bId] of pairs) {
      const cmp = await page.evaluate(({ a, b }) => window.__benchCp12.compareSaved(a, b), { a: aId, b: bId });
      const ok = cmp.frameMatch && cmp.maxAbsDiff > WET_DIFF_MIN;
      if (!ok) {
        failures.push(`Effect parity ${aId} vs ${bId} failed (frameMatch=${cmp.frameMatch}, maxAbsDiff=${cmp.maxAbsDiff})`);
      }
      effectParity.push({ ...cmp, ok });
    }

    await page.evaluate(() => window.__benchCp12.clearBuffers());

    if (pageErrors.length > 0) failures.push(`pageErrors: ${pageErrors.join(" | ")}`);
    if (consoleErrors.length > 0) failures.push(`consoleErrors: ${consoleErrors.join(" | ")}`);

    const w = (id) => byId.get(id).result.wallMs;
    const t = (id) => byId.get(id).result.tailRms;
    const scaling = {
      tracksDryHalfToBase: ratio(w("base-dry"), w("half-tracks-dry")),
      tracksDryBaseToDouble: ratio(w("double-tracks-dry"), w("base-dry")),
      tracksRoomBaseToDouble: ratio(w("double-tracks-room"), w("base-room")),
      tracksRoomTrackBaseToDouble: ratio(w("double-tracks-room-track"), w("base-room-track")),
      durationDryHalfToBase: ratio(w("base-dry"), w("half-dur-dry")),
      durationDryBaseToDouble: ratio(w("double-dur-dry"), w("base-dry")),
      durationRoomTrackBaseToDouble: ratio(w("double-dur-room-track"), w("base-room-track")),
      reverbOverheadRoomVsDry: ratio(w("base-room"), w("base-dry")),
      reverbOverheadRoomTrackVsDry: ratio(w("base-room-track"), w("base-dry")),
      reverbOverheadRoomTrackVsRoom: ratio(w("base-room-track"), w("base-room")),
      tailRmsRoomVsDry: ratio(t("base-room"), t("base-dry")),
      tailRmsRoomTrackVsRoom: ratio(t("base-room-track"), t("base-room")),
    };

    const ok = failures.length === 0;
    console.log(JSON.stringify({
      ok,
      profile: cfg.profile,
      config: cfg,
      chrome: browser.version(),
      timing: "median of initial render and repeats, excluding warmup",
      repeatMaxAbsDiff: REPEAT_MAX_ABS_DIFF,
      elapsedMs: cfg.deadlineMs - remainingMs(),
      warmupMs,
      scaling,
      results,
      repeatChecks,
      effectParity,
      pageErrors: pageErrors.length,
      consoleErrors: consoleErrors.length,
      failures,
    }));

    if (!ok) process.exitCode = 1;
  } catch (err) {
    if (!timedOut) {
      console.log(JSON.stringify({
        ok: false,
        profile: cfg.profile,
        error: String(err),
        pageErrors: pageErrors.length,
        consoleErrors: consoleErrors.length,
        partialResults: results.length,
      }));
      process.exitCode = 1;
    }
  } finally {
    clearTimeout(hardTimer);
    try {
      await browser?.close();
    } catch {}
  }
}

try {
  await main();
} catch (err) {
  console.error(String(err));
  process.exitCode = 1;
}
