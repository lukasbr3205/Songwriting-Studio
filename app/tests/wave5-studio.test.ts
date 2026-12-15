import test from "node:test";
import assert from "node:assert/strict";
import {
  PPQ,
  newProject,
  validateProject,
  type MidiClip,
  type Project,
  type Track,
} from "../src/storage/project.ts";
import { chordClip } from "../src/studio/editing.ts";
import { midi } from "../src/studio/midi.ts";
import {
  BEAT_PRESETS,
  gridFromMidiClip,
  midiClipFromGrid,
  renderStepSequencer,
  type BeatPresetId,
} from "../src/studio/stepSequencer.ts";
import {
  generateArpClip,
  renderArpPanel,
  DEFAULT_ARP_CONFIG,
  type ArpPattern,
} from "../src/studio/arpeggiator.ts";
import { renderMixerConsole } from "../src/studio/mixerConsole.ts";

function projectWithTrack(track: Track, id = "wave5-test"): Project {
  const p = newProject(id, "Wave 5 Studio Test");
  p.tracks = [track];
  return p;
}

function drumTrack(clip: MidiClip, overrides: Partial<Track> = {}): Track {
  return {
    id: "t-drums",
    name: "Drum Kit",
    kind: "drum",
    instrument: "drums",
    gainDb: -3,
    pan: 0,
    mute: false,
    solo: false,
    clips: [clip],
    ...overrides,
  };
}

function midiTrack(
  instrument: string,
  clip: MidiClip,
  overrides: Partial<Track> = {},
): Track {
  return {
    id: `t-${instrument}`,
    name: instrument.toUpperCase(),
    kind: "midi",
    instrument,
    gainDb: -6,
    pan: 0,
    mute: false,
    solo: false,
    clips: [clip],
    ...overrides,
  };
}

function assertValidCollisionFreeClip(clip: MidiClip, label: string): void {
  assert.equal(clip.kind, "midi", `${label}: expected midi clip`);
  assert.ok(clip.notes.length > 0, `${label}: expected at least one note`);
  const byPitch = new Map<number, { tick: number; end: number }[]>();
  for (const n of clip.notes) {
    assert.ok(Number.isInteger(n.tick), `${label}: non-integer tick`);
    assert.ok(Number.isInteger(n.durationTicks) && n.durationTicks > 0);
    assert.ok(n.tick >= 0 && n.tick + n.durationTicks <= clip.lengthTicks);
    assert.ok(Number.isInteger(n.pitch) && n.pitch >= 0 && n.pitch <= 127);
    assert.ok(Number.isInteger(n.velocity) && n.velocity >= 1 && n.velocity <= 127);
    const list = byPitch.get(n.pitch) ?? [];
    list.push({ tick: n.tick, end: n.tick + n.durationTicks });
    byPitch.set(n.pitch, list);
  }
  for (const [pitch, spans] of byPitch) {
    spans.sort((a, b) => a.tick - b.tick || a.end - b.end);
    for (let i = 1; i < spans.length; i++) {
      assert.ok(spans[i - 1].end <= spans[i].tick, `${label}: overlap on pitch ${pitch}`);
    }
  }
}

test("Step Sequencer: all genre presets validate, round-trip hits/accents, keep swing bounded, and render 16-step pads", () => {
  const keys = (Object.keys(BEAT_PRESETS) as BeatPresetId[]).filter((k) => k !== "empty");
  assert.equal(keys.length, 6);

  for (const key of keys) {
    const clip = midiClipFromGrid(BEAT_PRESETS[key], { clipId: `c-beat-${key}`, bars: 2, swing: 54 });
    assertValidCollisionFreeClip(clip, `BEAT_PRESETS.${key}`);
    assert.equal(validateProject(projectWithTrack(drumTrack(clip), `beat-${key}`)).ok, true);
  }

  const seedGrid = BEAT_PRESETS.lofi;
  const initialClip = midiClipFromGrid(seedGrid, { clipId: "c-rt", bars: 1, swing: 50 });
  const parsedGrid = gridFromMidiClip(initialClip);
  const rebuiltClip = midiClipFromGrid(parsedGrid, { clipId: "c-rt", bars: 1, swing: 50 });
  const norm = (c: MidiClip) =>
    [...c.notes]
      .sort((a, b) => a.tick - b.tick || a.pitch - b.pitch)
      .map(({ tick, pitch, velocity }) => ({ tick, pitch, accented: velocity >= 112 }));
  assert.deepEqual(norm(rebuiltClip), norm(initialClip));

  for (const swing of [50, 54, 58, 62, 67]) {
    const swung = midiClipFromGrid(seedGrid, { clipId: `c-sw-${swing}`, bars: 2, swing });
    assertValidCollisionFreeClip(swung, `swing=${swing}`);
    assert.equal(validateProject(projectWithTrack(drumTrack(swung), `sw-${swing}`)).ok, true);
  }

  const html = renderStepSequencer(parsedGrid, {
    bars: 2,
    swing: 54,
    preset: "lofi",
    hasDrumTrack: true,
  });
  const step0 = html.match(/data-step="0"/g) ?? [];
  const step15 = html.match(/data-step="15"/g) ?? [];
  assert.ok(step0.length >= 6);
  assert.equal(step15.length, step0.length);
});

test("Arpeggiator & Bassline Generator: all 7 patterns produce valid collision-free clips and escape track names", () => {
  const progression = chordClip(["D", "A", "Bm", "G"], 4, 0);
  const patterns: readonly ArpPattern[] = [
    "up",
    "down",
    "up-down",
    "chord-pulse",
    "bass-root-fifth",
    "bass-octave",
    "bass-walking",
  ];

  for (const pattern of patterns) {
    const clip = generateArpClip(
      progression,
      {
        ...DEFAULT_ARP_CONFIG,
        pattern,
        instrument: pattern.startsWith("bass-") ? "bass" : "synth",
      },
      `c-arp-${pattern}`,
    );
    assert.equal(clip.startTick, progression.startTick);
    assert.equal(clip.lengthTicks, progression.lengthTicks);
    assertValidCollisionFreeClip(clip, `arp:${pattern}`);
    const track = midiTrack(pattern.startsWith("bass-") ? "bass" : "synth", clip);
    assert.equal(validateProject(projectWithTrack(track, `arp-${pattern}`)).ok, true);
  }

  const panelHtml = renderArpPanel(
    DEFAULT_ARP_CONFIG,
    '<script>alert(1)</script> & "Chords"',
  );
  assert.doesNotMatch(panelHtml, /<script\b/i);
  assert.match(panelHtml, /&lt;script&gt;/);
});

test("Mixer Console: escapes hostile fields, renders Mute/Solo states, metering/FX hooks, and Master Bus Strip", () => {
  const p = newProject("mixer-test", "Mixer Test");
  p.tracks = [
    {
      id: 't-hostile-" onfocus="alert(1)',
      name: '<img src=x onerror="alert(2)"> & "Lead"',
      kind: "midi",
      instrument: "epiano",
      color: '#4f8cff" style="background:url(javascript:alert(3))',
      gainDb: -4,
      pan: -0.25,
      mute: true,
      solo: false,
      clips: [],
    },
    {
      id: "t-soloed",
      name: "Synth Lead",
      kind: "midi",
      instrument: "synth",
      color: "#a855f7",
      gainDb: 0,
      pan: 0.3,
      mute: false,
      solo: true,
      clips: [],
    },
  ];
  const html = renderMixerConsole(p, "t-soloed");
  assert.doesNotMatch(html, /<img\b/i);
  assert.doesNotMatch(html, /onerror="/i);
  assert.doesNotMatch(html, /javascript:alert/i);
  assert.match(html, /&lt;img/);
  assert.match(html, /aria-pressed="true"/);
  assert.match(html, /aria-pressed="false"/);
  assert.match(html, /track-meter/);
  assert.match(html, /data-fx-preset/);
  assert.match(html, /mixer-master/);
  assert.match(html, /data-master-meter/);
});

test('MIDI Export: "epiano" emits GM Program 4 and "synth" emits GM Program 81 before first note', async () => {
  for (const { instrument, program } of [
    { instrument: "epiano", program: 4 },
    { instrument: "synth", program: 81 },
  ] as const) {
    const clip: MidiClip = {
      kind: "midi",
      id: `c-${instrument}`,
      startTick: 0,
      lengthTicks: PPQ * 4,
      notes: [
        { tick: 0, durationTicks: PPQ, pitch: 60, velocity: 96 },
        { tick: PPQ, durationTicks: PPQ, pitch: 64, velocity: 90 },
      ],
    };
    const p = projectWithTrack(midiTrack(instrument, clip), `midi-${instrument}`);
    assert.equal(validateProject(p).ok, true);
    const bytes = Buffer.from(await midi(p).arrayBuffer());
    assert.equal(bytes.subarray(0, 4).toString(), "MThd");
    const expectedPrefix = Buffer.from([0, 192, program, 0, 176, 10, 64, 0, 144]);
    assert.ok(bytes.includes(expectedPrefix), `Missing GM Program ${program} for ${instrument}`);
  }
});
