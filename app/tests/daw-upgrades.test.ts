import test from "node:test";
import assert from "node:assert/strict";
import {
  PPQ,
  effectRanges,
  newProject,
  parseProject,
  validateProject,
  type Effects,
  type MidiClip,
  type Project,
  type Track,
} from "../src/storage/project.ts";
import { detectPitch } from "../src/audio/tuner.ts";
import {
  TapTempo,
  GRID_SNAPS,
  snapTick,
  humanizeMidiClip,
  quantizeMidiClip,
  transposeMidiClip,
  trimLatencyOffset,
} from "../src/studio/dawTools.ts";
import { makeDriveCurve, FX_PRESETS } from "../src/audio/plugins.ts";
import { renderPluginRack, applyPresetToTrack } from "../src/studio/pluginRack.ts";
import { renderRoll } from "../src/studio/roll.ts";

function synthSine(
  hz: number,
  sampleRate = 48000,
  length = 4096,
  amplitude = 0.8,
): Float32Array {
  const buf = new Float32Array(length);
  const w = (2 * Math.PI * hz) / sampleRate;
  for (let i = 0; i < length; i++) buf[i] = amplitude * Math.sin(w * i);
  return buf;
}

function synthGuitarHarmonics(
  hz: number,
  sampleRate = 48000,
  length = 4096,
  amplitude = 0.8,
): Float32Array {
  const weights = [1.0, 0.55, 0.35, 0.2, 0.1];
  const norm = weights.reduce((a, b) => a + b, 0);
  const buf = new Float32Array(length);
  const base = (2 * Math.PI * hz) / sampleRate;
  for (let i = 0; i < length; i++) {
    let sum = 0;
    for (let h = 0; h < weights.length; h++) {
      sum += weights[h] * Math.sin(base * (h + 1) * i + h * 0.37);
    }
    buf[i] = (amplitude * sum) / norm;
  }
  return buf;
}

function centsBetween(measuredHz: number, targetHz: number): number {
  return 1200 * Math.log2(measuredHz / targetHz);
}

function baseTrack(overrides: Partial<Track> = {}): Track {
  return {
    id: "t-fx",
    name: "Electric Guitar",
    kind: "audio",
    instrument: "audio",
    gainDb: 0,
    pan: 0,
    mute: false,
    solo: false,
    clips: [
      {
        kind: "audio",
        id: "c-fx",
        startTick: 0,
        lengthTicks: PPQ * 4,
        audioId: "take-fx",
        offsetSeconds: 0,
      },
    ],
    ...overrides,
  };
}

function projectWithFx(fx?: Effects): Project {
  const p = newProject("wave4-fx", "Wave 4 FX Test");
  p.tracks = [baseTrack(fx ? { fx } : {})];
  return p;
}

function sampleMidiClip(): MidiClip {
  return {
    kind: "midi",
    id: "c-midi",
    startTick: 0,
    lengthTicks: PPQ * 4,
    notes: [
      { tick: 18, durationTicks: 240, pitch: 60, velocity: 90 },
      { tick: 255, durationTicks: 240, pitch: 64, velocity: 85 },
      { tick: 465, durationTicks: 240, pitch: 67, velocity: 95 },
      { tick: 1890, durationTicks: 30, pitch: 72, velocity: 100 },
    ],
  };
}

test("Chromatic tuner detects all 6 standard guitar strings within ±2 cents (sine & harmonics)", () => {
  const sampleRate = 48000;
  const strings = [
    { note: "E", octave: 2, hz: 82.41 },
    { note: "A", octave: 2, hz: 110.0 },
    { note: "D", octave: 3, hz: 146.83 },
    { note: "G", octave: 3, hz: 196.0 },
    { note: "B", octave: 3, hz: 246.94 },
    { note: "E", octave: 4, hz: 329.63 },
  ];

  for (const { note, octave, hz } of strings) {
    for (const [label, buf] of [
      ["sine", synthSine(hz, sampleRate, 4096)],
      ["multi-harmonic", synthGuitarHarmonics(hz, sampleRate, 4096)],
    ] as const) {
      const res = detectPitch(buf, sampleRate);
      assert.ok(res !== null, `Expected pitch detection for ${note}${octave} (${label})`);
      const errCents = Math.abs(centsBetween(res.frequency, hz));
      assert.ok(
        errCents <= 2,
        `${note}${octave} (${label}): measured ${res.frequency.toFixed(2)} Hz (${errCents.toFixed(2)}c off)`,
      );
      assert.equal(res.note, note);
      assert.equal(res.octave, octave);
      assert.ok(Math.abs(res.cents) <= 2);
      assert.equal(res.closestString?.name, `${note}${octave}`);
    }
  }
});

test("Chromatic tuner reports accurate signed cents for flat (-25c) and sharp (+30c) signals", () => {
  const sampleRate = 48000;
  const cases = [
    { note: "A", octave: 2, refHz: 110.0, offsetCents: -25 },
    { note: "G", octave: 3, refHz: 196.0, offsetCents: -25 },
    { note: "D", octave: 3, refHz: 146.83, offsetCents: +30 },
    { note: "E", octave: 4, refHz: 329.63, offsetCents: +30 },
  ];

  for (const { note, octave, refHz, offsetCents } of cases) {
    const detunedHz = refHz * Math.pow(2, offsetCents / 1200);
    const res = detectPitch(synthGuitarHarmonics(detunedHz, sampleRate, 4096), sampleRate);
    assert.ok(res !== null);
    assert.equal(res.note, note);
    assert.equal(res.octave, octave);
    assert.ok(Math.abs(res.cents - offsetCents) <= 2, `got ${res.cents}c vs ${offsetCents}c`);
    assert.equal(Math.sign(res.cents), Math.sign(offsetCents));
  }
});

test("Chromatic tuner returns null for silence and low-amplitude noise", () => {
  assert.equal(detectPitch(new Float32Array(4096), 48000), null);
  assert.equal(detectPitch(new Float32Array(0), 48000), null);
  assert.equal(detectPitch(synthSine(110, 48000, 4096, 1e-4), 48000), null);
  const noise = new Float32Array(4096);
  let state = 0x12345678;
  for (let i = 0; i < noise.length; i++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    noise[i] = ((state / 0xffffffff) * 2 - 1) * 0.002;
  }
  assert.equal(detectPitch(noise, 48000), null);
});

test("TapTempo measures 90, 120, and 150 BPM, clamps to [20, 400], and resets after >2.2s gap", () => {
  for (const targetBpm of [90, 120, 150]) {
    const tapper = new TapTempo();
    const intervalMs = 60000 / targetBpm;
    let t = 1000;
    assert.equal(tapper.tap(t), null);
    let measured: number | null = null;
    for (let i = 1; i <= 4; i++) {
      t += intervalMs;
      measured = tapper.tap(t);
    }
    assert.equal(measured, targetBpm);
  }

  const fast = new TapTempo();
  fast.tap(0);
  assert.equal(fast.tap(50), 400);

  const resetter = new TapTempo();
  resetter.tap(0);
  assert.equal(resetter.tap(600), 100);
  assert.equal(resetter.tap(600 + 2300), null);
  assert.equal(resetter.tap(600 + 2300 + 500), 120);

  assert.equal(GRID_SNAPS["1/8T"].ticks, 160);
  assert.equal(snapTick(150, 160), 160);
  assert.equal(snapTick(-50, 120), 0);
});

test("quantizeMidiClip, humanizeMidiClip, transposeMidiClip, and trimLatencyOffset preserve DAW invariants", () => {
  const clip = sampleMidiClip();
  const snapshot = JSON.stringify(clip);

  const full = quantizeMidiClip(clip, 120, 1);
  assert.equal(full.notes[0].tick, 0);
  assert.equal(full.notes[1].tick, 240);
  assert.equal(full.notes[2].tick, 480);
  const last = full.notes[full.notes.length - 1];
  assert.ok(last.tick >= 0 && last.tick + last.durationTicks <= full.lengthTicks);

  const half = quantizeMidiClip(clip, 120, 0.5);
  assert.equal(half.notes[0].tick, 9);

  const runA = humanizeMidiClip(clip, { timingTicks: 16, velocitySpread: 0.15, seed: 42 });
  const runB = humanizeMidiClip(clip, { timingTicks: 16, velocitySpread: 0.15, seed: 42 });
  assert.deepEqual(runA, runB);
  for (const n of runA.notes) {
    assert.ok(n.tick >= 0 && n.tick + n.durationTicks <= clip.lengthTicks);
    assert.ok(n.velocity >= 1 && n.velocity <= 127);
  }

  const up = transposeMidiClip(
    {
      kind: "midi",
      id: "c-tr",
      startTick: 0,
      lengthTicks: PPQ * 4,
      notes: [
        { tick: 0, durationTicks: 240, pitch: 5, velocity: 80 },
        { tick: 240, durationTicks: 240, pitch: 60, velocity: 90 },
        { tick: 480, durationTicks: 240, pitch: 120, velocity: 100 },
      ],
    },
    12,
  );
  assert.deepEqual(
    up.notes.map((n) => n.pitch),
    [17, 72, 127],
  );

  // trimLatencyOffset(samples, sampleRate, latencyMs)
  const pcm = new Float32Array(4800);
  for (let i = 0; i < pcm.length; i++) pcm[i] = i / pcm.length;
  const trimmed = trimLatencyOffset(pcm, 48000, 10);
  assert.equal(trimmed.length, 4800 - 480);
  assert.equal(trimmed[0], pcm[480]);
  assert.equal(trimLatencyOffset(pcm, 48000, 0).length, pcm.length);
  assert.ok(trimLatencyOffset(pcm, 48000, 5000).length >= 1);

  assert.equal(JSON.stringify(clip), snapshot);
});

test("Extended FX schema (hpf, mid, drive, chorus), makeDriveCurve, and renderPluginRack", () => {
  const newKeys = ["hpf", "mid", "drive", "chorus"] as const;
  for (const key of newKeys) {
    assert.ok(key in effectRanges, `Missing ${key} in effectRanges`);
  }

  const fullFx: Effects = {
    hpf: 90,
    low: -2,
    mid: 3,
    high: 2,
    drive: 42,
    compression: 35,
    chorus: 28,
    delay: 20,
    reverb: 40,
  };
  const parsed = parseProject(JSON.stringify(projectWithFx(fullFx)));
  assert.deepEqual(parsed.tracks[0].fx, fullFx);

  for (const key of newKeys) {
    const [min, max] = effectRanges[key];
    assert.equal(validateProject(projectWithFx({ [key]: min })).ok, true);
    assert.equal(validateProject(projectWithFx({ [key]: max })).ok, true);
    assert.equal(validateProject(projectWithFx({ [key]: max + 1 })).ok, false);
  }

  for (const amount of [0, 25, 50, 100]) {
    const curve = makeDriveCurve(amount);
    assert.ok(curve instanceof Float32Array && curve.length >= 256);
    for (let i = 0; i < curve.length; i++) {
      assert.ok(Number.isFinite(curve[i]) && curve[i] >= -1 && curve[i] <= 1);
    }
  }

  // Presets all validate cleanly
  for (const [name, preset] of Object.entries(FX_PRESETS)) {
    const t = baseTrack();
    applyPresetToTrack(t, name);
    const p = newProject("preset-" + name, "Preset Test");
    p.tracks = [t];
    assert.equal(validateProject(p).ok, true, `Preset ${name} failed validation`);
    assert.ok(typeof preset === "object");
  }

  // XSS escaping + active badge count
  const hostile = baseTrack({
    id: 't-" onmouseover="alert(1)',
    name: '<img src=x onerror="alert(2)"> & "Lead"',
    fx: { hpf: 80, drive: 45, reverb: 30 },
  });
  const html = renderPluginRack(hostile, new Set());
  assert.doesNotMatch(html, /<img\b/i);
  assert.doesNotMatch(html, /onerror="/i);
  assert.match(html, /&lt;img/);
  assert.match(html, /3 active/);

  // Piano roll scale highlighting
  const midiTrack: Track = {
    id: "t-piano",
    name: "Piano",
    kind: "midi",
    instrument: "piano",
    gainDb: -6,
    pan: 0,
    mute: false,
    solo: false,
    clips: [sampleMidiClip()],
  };
  const rollHtml = renderRoll({
    step: 120,
    page: 0,
    octave: 4,
    velocity: 90,
    length: 2,
    clip: sampleMidiClip(),
    track: midiTrack,
    key: "D",
    mode: "major",
  });
  assert.match(rollHtml, /scale-root/);
  assert.match(rollHtml, /in-scale/);
  assert.match(rollHtml, /data-act="quantize"/);
  assert.match(rollHtml, /data-act="humanize"/);
  assert.match(rollHtml, /data-act="midi-transpose"/);
});
