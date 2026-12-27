import test from "node:test";
import assert from "node:assert/strict";

import { newProject, PPQ, type Project } from "../src/storage/project.ts";
import { renderStems, stemPlan, stemSize } from "../src/audio/stems.ts";
import { mixdown, decodeWav } from "../src/audio/wav.ts";
import { GUIDE_SECTIONS } from "../src/studio/guide.ts";

function makeTwoTrackProject(): Project {
  const proj = newProject("w12-stems", "Wave 12 Stems");
  proj.tempoMap = [{ tick: 0, bpm: 120 }];
  // Track 1 plays in bars 1–2 (ticks 0..3840)
  // Track 2 plays ONLY in bars 3–4 (ticks 3840..7680) — silent during loop bars 1–2!
  proj.tracks.push(
    {
      id: "trk-1",
      name: "Guitar",
      kind: "midi",
      instrument: "guitar-electric",
      color: "#38bdf8",
      gainDb: 0,
      pan: 0,
      mute: false,
      solo: false,
      clips: [
        {
          id: "c-1",
          kind: "midi",
          startTick: 0,
          lengthTicks: PPQ * 8,
          notes: [{ tick: 0, durationTicks: PPQ * 2, pitch: 64, velocity: 96 }],
        },
      ],
    },
    {
      id: "trk-2",
      name: "Bridge Pad",
      kind: "midi",
      instrument: "piano-felt",
      color: "#a855f7",
      gainDb: 0,
      pan: 0,
      mute: false,
      solo: false,
      clips: [
        {
          id: "c-2",
          kind: "midi",
          startTick: PPQ * 8,
          lengthTicks: PPQ * 8,
          notes: [{ tick: 0, durationTicks: PPQ * 2, pitch: 60, velocity: 88 }],
        },
      ],
    },
  );
  return proj;
}

test("Wave 12: silent loop stems contain aligned stereo PCM at both rates across a tempo change", async () => {
  const p = makeTwoTrackProject();
  p.tempoMap.push({ tick: 2 * PPQ, bpm: 60 });
  const plan = stemPlan(p);
  assert.equal(plan.length, 2);
  for (const sampleRate of [44100, 48000] as const) {
    const options = { sampleRate, rangeStartTick: PPQ + 0.3, rangeEndTick: 3 * PPQ - 0.2, tailSeconds: 0.25 };
    const zip = await renderStems(p, [plan[1]], false, new AbortController().signal, () => {}, undefined, options);
    const bytes = await zip.arrayBuffer();
    const header = new DataView(bytes);
    const size = header.getUint32(18, true);
    const start = 30 + header.getUint16(26, true) + header.getUint16(28, true);
    assert.equal(size, stemSize(p, options));
    const wav = decodeWav(bytes.slice(start, start + size));
    assert.equal(wav.sampleRate, sampleRate);
    assert.equal(wav.channels, 2);
    assert.equal(wav.frameCount, 1.75 * sampleRate);
    for (const channel of wav.channelData) assert.ok(channel.every(v => v === 0));
  }
});

test("Wave 12: padding cannot hide an invalid range, muted song, absent WAM or cancellation", async () => {
  const p = makeTwoTrackProject();
  const span = { rangeStartTick: 0, rangeEndTick: PPQ, allowSilentRange: true };
  const bridge = p.tracks[1];
  p.tracks = [bridge];
  await assert.rejects(mixdown(p, { rangeEndTick: PPQ }), /No audible clips/);
  for (const rangeStartTick of [PPQ, PPQ * 2, NaN]) {
    await assert.rejects(mixdown(p, { ...span, rangeStartTick }), /non-empty range/);
  }
  await assert.rejects(mixdown(p, { ...span, tailSeconds: NaN }), /finite tail/);
  bridge.mute = true;
  await assert.rejects(mixdown(p, span), /No audible clips/);
  await assert.rejects(mixdown(p, { allowSilentRange: true }), /No audible clips/);
  const plan = stemPlan(p);
  const render = (processed: boolean, signal = new AbortController().signal) =>
    renderStems(p, plan, processed, signal, () => {}, undefined, span);
  const missing = { instanceId: "missing", typeId: "wam.missing.fixture", stateVersion: 1, params: {} };
  bridge.plugins = [{ ...missing, bypass: false }];
  await assert.rejects(render(true), /Offline export blocked/);
  await render(false); // Dry explicitly skips inserts, never the instrument.
  bridge.wamInstrument = { ...missing, enabled: true };
  await assert.rejects(render(false), /Offline export blocked/);
  await assert.rejects(render(false, AbortSignal.abort()), { name: "AbortError" });
});

test("Wave 12: nonzero range origin does not add a phantom frame to an exact beat", () => {
  const p = makeTwoTrackProject();
  p.tempoMap = [{ tick: 0, bpm: 100 }];
  assert.equal(stemSize(p, { rangeStartTick: 3 * PPQ, rangeEndTick: 4 * PPQ, tailSeconds: 0 }), 44 + 4 * 26460);
});

test("Wave 12: stemPlan allows <=10-min loop range on a >10-min project while still guarding full-song >10-min exports", () => {
  const proj = newProject("w12-long", "Long Project");
  // At 120 BPM (2 beats/sec), 11 minutes = 660s = 1320 beats = 1320 * 480 ticks
  proj.tracks.push({
    id: "trk-long",
    name: "Long Guitar",
    kind: "midi",
    instrument: "guitar",
    color: "#38bdf8",
    gainDb: 0,
    pan: 0,
    mute: false,
    solo: false,
    clips: [
      {
        id: "c-long",
        kind: "midi",
        startTick: 0,
        lengthTicks: 1320 * PPQ,
        notes: [{ tick: 0, durationTicks: PPQ, pitch: 60, velocity: 90 }],
      },
    ],
  });

  // Full song still rejected (> 600s)
  assert.throws(() => stemPlan(proj), /ten minutes/i);

  // Bounded 4-bar loop region succeeds
  const loopStems = stemPlan(proj, { rangeStartTick: 0, rangeEndTick: PPQ * 16 });
  assert.equal(loopStems.length, 1);
});

test("Wave 12: Studio Guide includes all 6 Wave 12 reference sections with honest verified WAM & desktop boundary", () => {
  const requiredIds = [
    "first-guitar-chain",
    "vocal-chain-quickstart",
    "sampler-import-guide",
    "preset-recovery-limits",
    "developer-adding-device",
    "verified-plugins-licensing-desktop",
  ];
  for (const id of requiredIds) {
    const sec = GUIDE_SECTIONS.find((s) => s.id === id);
    assert.ok(sec, `Missing Wave 12 Studio Guide section: ${id}`);
    assert.ok(sec.controls.length >= 3, `Expected >=3 controls/items in ${id}`);
  }
  const verifiedSec = GUIDE_SECTIONS.find((s) => s.id === "verified-plugins-licensing-desktop")!;
  const body = JSON.stringify(verifiedSec);
  assert.match(body, /wam\.webaudiomodules\.example-template/);
  assert.match(body, /VST3.*AU.*CLAP/i);
  assert.match(body, /cannot directly load native desktop/i);
});
