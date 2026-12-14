import test from "node:test";
import assert from "node:assert/strict";
import { newProject, PPQ, type Project } from "../src/storage/project.ts";
import { projectEventProvider, projectNoteEvents, projectEndTick, audibleTracks } from "../src/audio/events.ts";
import { voiceChord } from "../src/theory/voicing.ts";

const proj = (): Project => ({
  ...newProject("p"),
  tracks: [
    { id: "chords", name: "Chords", kind: "chord", instrument: "pad", gainDb: -3, pan: 0, mute: false, solo: false,
      clips: [{ kind: "chord", id: "c1", startTick: PPQ * 4, lengthTicks: PPQ * 8, chords: [{ tick: 0, durationTicks: PPQ * 4, symbol: "C" }, { tick: PPQ * 4, durationTicks: PPQ * 4, symbol: "Am" }] }] },
    { id: "lead", name: "Lead", kind: "midi", instrument: "piano", gainDb: 0, pan: 0, mute: false, solo: false,
      clips: [{ kind: "midi", id: "c2", startTick: 0, lengthTicks: PPQ * 4, notes: [{ tick: 0, durationTicks: PPQ, pitch: 72, velocity: 100 }, { tick: PPQ * 2, durationTicks: PPQ, pitch: 74, velocity: 80 }] }] },
  ],
});

test("voiceChord gives ascending closed voicings with the bass two octaves down", () => {
  assert.deepEqual(voiceChord("C"), { bass: 36, pad: [60, 64, 67] });
  assert.deepEqual(voiceChord("Am"), { bass: 45, pad: [69 - 12, 72 - 12, 76 - 12].map((x) => x + 0) });
  const g = voiceChord("G7/B");
  assert.equal(g.bass, 47);
  assert.deepEqual(g.pad, [55, 59, 62, 65]);
  for (const sym of ["F#m7b5", "Bbmaj7", "Dsus4", "Cadd9", "C9"]) {
    const { pad } = voiceChord(sym);
    assert.deepEqual([...pad].sort((a, b) => a - b), pad, sym + " ascends");
    assert.ok(pad.every((p) => p >= 48 && p < 96), sym + " stays in range");
  }
});
test("events are absolute-tick, time-ordered, and chord clips expand to pad notes", () => {
  const ev = projectNoteEvents(proj());
  assert.deepEqual(ev.map((e) => [e.tick, e.pitch]), [[0, 72], [960, 74], [1920, 60], [1920, 64], [1920, 67], [3840, 57], [3840, 60], [3840, 64]]);
  assert.equal(ev[2].instrument, "pad");
  assert.equal(ev[2].gainDb, -3);
});
test("provider returns half-open windows with no gaps or duplicates", () => {
  const prov = projectEventProvider(proj());
  const all = prov(0, 1e9).length;
  assert.equal(all, 8);
  let sum = 0;
  for (let t = 0; t < 4800; t += 480) sum += prov(t, t + 480).length;
  assert.equal(sum, all);
  assert.equal(prov(1920, 1921).length, 3);
  assert.equal(prov(1921, 3840).length, 0);
});
test("mute and solo decide which tracks sound", () => {
  const p = proj();
  p.tracks[0].mute = true;
  assert.deepEqual(audibleTracks(p.tracks).map((t) => t.id), ["lead"]);
  p.tracks[0].mute = false; p.tracks[0].solo = true;
  assert.deepEqual(audibleTracks(p.tracks).map((t) => t.id), ["chords"]);
  p.tracks[1].solo = true; p.tracks[1].mute = true; // solo beats mute
  assert.deepEqual(audibleTracks(p.tracks).map((t) => t.id), ["chords", "lead"]);
});
test("drum tracks flag their notes as drums; end tick is the last clip end", () => {
  const p = proj();
  p.tracks.push({ id: "d", name: "Drums", kind: "drum", instrument: "drums", gainDb: 0, pan: 0, mute: false, solo: false,
    clips: [{ kind: "midi", id: "c9", startTick: 0, lengthTicks: PPQ * 16, notes: [{ tick: 0, durationTicks: 60, pitch: 36, velocity: 110 }] }] });
  assert.equal(projectNoteEvents(p).filter((e) => e.drum).length, 1);
  assert.equal(projectEndTick(p), PPQ * 16);
});
test('chord playback sounds the specified slash bass even without a bass track',()=>{
 const p=proj(), c=p.tracks[0].clips[0]
 if(c.kind!=='chord')throw Error()
 c.chords[0].symbol='C/E'
 assert.deepEqual(projectNoteEvents(p).filter(n=>n.tick===PPQ*4).map(n=>n.pitch),[40,60,64,67])
})
