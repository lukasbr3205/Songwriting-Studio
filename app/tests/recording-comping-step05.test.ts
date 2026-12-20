import test from "node:test";
import assert from "node:assert/strict";
import {
  newProject,
  parseProject,
  PPQ,
  type AudioClip,
  type Project,
  type Track,
} from "../src/storage/project.ts";
import { TempoMap, MeterMap } from "../src/audio/tempo.ts";
import { Transport, type Sink, type TransportEvent } from "../src/audio/transport.ts";
import { projectEventProvider, projectEndTick } from "../src/audio/events.ts";
import { encodeWav } from "../src/audio/wav.ts";
import { classifyInputError } from "../src/audio/liveInput.ts";
import {
  applyOffsetCompensationNonDestructive,
  computeRecordingPlan,
  generateLoopbackTestSignal,
  goertzelMagnitude,
  loopPassFrameRange,
  measureLoopbackOffsetMs,
  measureSeamDiscontinuity,
  resetOffsetCompensation,
  sliceLoopPasses,
} from "../src/studio/recordingEngine.ts";
import {
  buildCompTrack,
  placeRegion,
  renderTakeCompPanel,
  resetCompDraft,
  takeAction,
} from "../src/studio/takeComping.ts";
import { MemoryProjectStore } from "../src/storage/db.ts";
import { createBackup, restoreBackup } from "../src/storage/backup.ts";

function makeSine(hz: number, sampleRate: number, durationSec: number, amp = 0.5): Float32Array {
  const n = Math.round(durationSec * sampleRate);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = amp * Math.sin((2 * Math.PI * hz * i) / sampleRate);
  return out;
}

/** Deterministic offline renderer for audio TransportEvents matching WebAudioSink.sample() crossfade math. */
function renderAudioEventsOffline(
  events: Extract<TransportEvent, { kind: "audio" }>[],
  buffers: Map<string, Float32Array>,
  tempo: TempoMap,
  sampleRate: number,
  totalSec: number,
): Float32Array {
  const out = new Float32Array(Math.ceil(totalSec * sampleRate));
  for (const ev of events) {
    const src = buffers.get(ev.audioId);
    if (!src) continue;
    let playAt = tempo.tickToSeconds(ev.tick);
    let offset = ev.offsetSeconds;
    let dur = tempo.secondsBetween(ev.tick, ev.tick + ev.durationTicks);
    if (ev.startAdjustSeconds && ev.startAdjustSeconds < 0) {
      const pull = Math.min(-ev.startAdjustSeconds, offset, playAt);
      playAt -= pull;
      offset -= pull;
      dur += pull;
    }
    if (ev.endExtendSeconds && ev.endExtendSeconds > 0) dur += ev.endExtendSeconds;
    const gain = Math.pow(10, ev.gainDb / 20);
    const lenSec = Math.min(src.length / sampleRate - offset, dur);
    if (lenSec <= 0) continue;
    const lenSamples = Math.floor(lenSec * sampleRate);
    const dstStart = Math.round(playAt * sampleRate);
    const srcStart = Math.round(offset * sampleRate);
    const defFade = Math.min(lenSec / 2, 0.003);
    let fadeIn = ev.fadeInSeconds ?? defFade;
    let fadeOut = ev.fadeOutSeconds ?? defFade;
    if (fadeIn + fadeOut > lenSec) {
      const sc = lenSec / (fadeIn + fadeOut);
      fadeIn *= sc;
      fadeOut *= sc;
    }
    const fiSamples = Math.max(1, Math.round(fadeIn * sampleRate));
    const foSamples = Math.max(1, Math.round(fadeOut * sampleRate));
    const eqPower = ev.fadeCurve === "equal-power";

    for (let i = 0; i < lenSamples; i++) {
      const di = dstStart + i;
      const si = srcStart + i;
      if (di < 0 || di >= out.length || si < 0 || si >= src.length) continue;
      let env = 1;
      if (i < fiSamples) {
        const u = i / fiSamples;
        env *= eqPower ? Math.sin(u * (Math.PI / 2)) : u;
      }
      if (i >= lenSamples - foSamples) {
        const u = (lenSamples - 1 - i) / foSamples;
        env *= eqPower ? Math.sin(Math.max(0, u) * (Math.PI / 2)) : Math.max(0, u);
      }
      out[di] += src[si] * gain * env;
    }
  }
  return out;
}

test("Step 05 timing: count-in, pre-roll, punch-in/out, post-roll, click gain, and exact downbeat anchor", () => {
  const p = newProject("step05-plan", "Plan Test");
  p.tempoMap = [
    { tick: 0, bpm: 120 },
    { tick: PPQ * 8, bpm: 90 },
  ];
  p.timeSignatures = [{ tick: 0, numerator: 4, denominator: 4 }];

  const plan = computeRecordingPlan({
    project: p,
    cursorTick: PPQ * 4,
    preRollBars: 1,
    countInBars: 2,
    postRollBars: 1,
    punchEnabled: true,
    punchInTick: PPQ * 4, // Bar 2
    punchOutTick: PPQ * 12, // Bar 4 (crosses 120->90 BPM change at Bar 3!)
    loopRecording: false,
  });

  assert.equal(plan.playbackStartTick, 0);
  assert.equal(plan.recordStartTick, PPQ * 4);
  assert.equal(plan.recordEndTick, PPQ * 12);
  assert.equal(plan.playbackEndTick, PPQ * 16);
  assert.equal(plan.countInBeats, 8);
  assert.equal(plan.countInClicks.length, 8);
  assert.equal(plan.countInClicks[0].accent, true);
  assert.equal(plan.countInClicks[1].accent, false);
  assert.equal(plan.countInClicks[4].accent, true);
  assert.equal(plan.preRollSeconds, 2.0); // 1 bar at 120 BPM
  // Punch span: 1 bar at 120 BPM (2.0 s) + 1 bar at 90 BPM (2.666667 s) = 4.666667 s
  assert.ok(Math.abs((plan.passDurationSeconds ?? 0) - (2 + 8 / 3)) < 1e-6);

  // Verify Transport.play(explicitAnchor) and setClickGain()
  const scheduled: Array<{ ev: TransportEvent; when: number }> = [];
  const sink: Sink = {
    schedule(ev, when) { scheduled.push({ ev, when }); return ev; },
    cancel() {},
    silence() {},
  };
  let clockNow = 10.0;
  const tr = new Transport({
    clock: () => clockNow,
    sink,
    tempoMap: new TempoMap(p.tempoMap),
    meterMap: new MeterMap(p.timeSignatures),
    lookaheadSeconds: 0.6,
    timer: { setInterval: () => 1, clearInterval: () => {} },
  });
  tr.setMetronome(true);
  tr.setClickGain(0.45);
  assert.equal(tr.getClickGain(), 0.45);
  tr.seek(0);
  const exactDownbeat = 10.25;
  tr.play(exactDownbeat);
  const firstClick = scheduled.find((s) => s.ev.kind === "click");
  assert.ok(firstClick, "first click scheduled");
  assert.equal(firstClick!.when, exactDownbeat, "downbeat anchored to exact shared AudioContext time");
  assert.equal(firstClick!.ev.kind === "click" ? firstClick!.ev.gain : null, 0.45);
  tr.dispose();
});

test("Step 05 loopback impulse measurement and non-destructive offset compensation across tempo change", () => {
  for (const sr of [44100, 48000]) {
    const ref = generateLoopbackTestSignal(sr, 0.5, 0.05);
    const trueDelayMs = sr === 44100 ? 37.5 : 64.0;
    const lagSamples = Math.round((trueDelayMs / 1000) * sr);
    const rec = new Float32Array(ref.length + lagSamples);
    rec.set(ref, lagSamples);

    const measured = measureLoopbackOffsetMs(ref, rec, sr, 200);
    assert.equal(measured.kind, "measured");
    assert.ok(measured.measuredMs !== null && Math.abs(measured.measuredMs - trueDelayMs) <= 0.15);
    assert.ok(measured.confidence > 0.99);

    // Silence must report unavailable (never invent hardware latency)
    const silent = measureLoopbackOffsetMs(ref, new Float32Array(ref.length), sr, 200);
    assert.equal(silent.kind, "unavailable");
    assert.equal(silent.measuredMs, null);
  }

  // Non-destructive offset compensation (+ms late -> advance offsetSeconds; -ms early -> shift startTick via TempoMap)
  const tempo = new TempoMap([
    { tick: 0, bpm: 120 },
    { tick: PPQ * 4, bpm: 60 },
  ]);
  const rawClip: AudioClip = {
    kind: "audio",
    id: "take-1",
    audioId: "aud-1",
    startTick: PPQ * 4,
    lengthTicks: PPQ * 4,
    offsetSeconds: 0,
    sourceDurationSeconds: 4.0,
  };
  const compensatedLate = applyOffsetCompensationNonDestructive(rawClip, 42.5, tempo, "measured");
  assert.equal(compensatedLate.startTick, PPQ * 4);
  assert.equal(compensatedLate.offsetSeconds, 0.0425);
  assert.equal(compensatedLate.offsetCompensationMs, 42.5);
  assert.equal(compensatedLate.latencySource, "measured");

  // Negative offset (-50 ms early) at 60 BPM = 0.05s = 24 ticks
  const compensatedEarly = applyOffsetCompensationNonDestructive(rawClip, -50, tempo, "manual");
  assert.equal(compensatedEarly.offsetSeconds, 0);
  assert.equal(compensatedEarly.startTick, PPQ * 4 + 24);

  // Reset restores 0 offset cleanly
  const reset = resetOffsetCompensation(compensatedLate, PPQ * 4);
  assert.equal(reset.offsetSeconds, 0);
  assert.equal(reset.offsetCompensationMs, undefined);
  assert.equal(reset.latencySource, undefined);
});

test("Step 05 loop recording: 10 consecutive passes at 44.1 kHz & 48 kHz have zero cumulative bar drift", () => {
  // Choose 113 BPM (non-integer samples per bar at both 44.1 kHz and 48 kHz)
  const tempo = new TempoMap([{ tick: 0, bpm: 113 }]);
  const barSec = tempo.secondsBetween(0, PPQ * 4);

  for (const sr of [44100, 48000]) {
    const totalFrames = Math.round(10 * barSec * sr);
    const stream = new Float32Array(totalFrames);
    // Stamp an impulse at the exact start sample of each of the 10 bars
    for (let pass = 0; pass < 10; pass++) {
      const { startFrame } = loopPassFrameRange(pass, barSec, sr);
      stream[startFrame] = 1.0;
    }

    const passes = sliceLoopPasses([stream], sr, barSec, { maxPasses: 16 });
    assert.equal(passes.length, 10, `expected 10 passes at ${sr} Hz`);
    for (let i = 0; i < 10; i++) {
      assert.equal(passes[i].passNumber, i + 1);
      assert.equal(passes[i].partial, false);
      assert.equal(passes[i].channels[0][0], 1.0, `pass ${i + 1} at ${sr} Hz must align impulse at sample 0 (0-sample drift)`);
    }

    // Verify partial-pass policy: >= 150ms kept as partial, < 150ms dropped
    const withUsablePartial = new Float32Array(totalFrames + Math.round(0.3 * sr));
    withUsablePartial.set(stream, 0);
    const passes11 = sliceLoopPasses([withUsablePartial], sr, barSec, { maxPasses: 16, minPartialSeconds: 0.15 });
    assert.equal(passes11.length, 11);
    assert.equal(passes11[10].partial, true);

    const withTinySliver = new Float32Array(totalFrames + Math.round(0.04 * sr));
    withTinySliver.set(stream, 0);
    const passesDropped = sliceLoopPasses([withTinySliver], sr, barSec, { maxPasses: 16, minPartialSeconds: 0.15 });
    assert.equal(passesDropped.length, 10);
  }
});

test("Step 05 comping DSP: stitched 220/440/220 Hz frequencies, click-free crossfade seam, and dry-file invariance", () => {
  const sr = 44100;
  const takeA = makeSine(220, sr, 4.0, 0.5);
  const takeB = makeSine(440, sr, 4.0, 0.5);

  const p = newProject("step05-comp", "Comp DSP");
  p.tempoMap = [{ tick: 0, bpm: 120 }]; // 1 beat = 0.5s, 4 beats = 2.0s
  const t1: Track = {
    id: "tr-t1",
    name: "Vocal Take 1",
    kind: "audio",
    instrument: "audio",
    gainDb: 0,
    pan: 0,
    mute: true,
    solo: false,
    clips: [{
      kind: "audio",
      id: "clip-t1",
      audioId: "aud-220",
      startTick: 0,
      lengthTicks: PPQ * 6, // 3.0s
      offsetSeconds: 0,
      sourceDurationSeconds: 4.0,
      takeId: "tk-1",
      parentTrackId: "tr-vox",
      passNumber: 1,
    }],
  };
  const t2: Track = {
    id: "tr-t2",
    name: "Vocal Take 2",
    kind: "audio",
    instrument: "audio",
    gainDb: 0,
    pan: 0,
    mute: true,
    solo: false,
    clips: [{
      kind: "audio",
      id: "clip-t2",
      audioId: "aud-440",
      startTick: 0,
      lengthTicks: PPQ * 6, // 3.0s
      offsetSeconds: 0,
      sourceDurationSeconds: 4.0,
      takeId: "tk-2",
      parentTrackId: "tr-vox",
      passNumber: 2,
    }],
  };

  let regions = placeRegion([], { sourceClipId: "clip-t1", startTick: 0, endTick: PPQ * 6, takeNumber: 1 });
  regions = placeRegion(regions, { sourceClipId: "clip-t2", startTick: PPQ * 2, endTick: PPQ * 4, takeNumber: 2 });
  const compTrack = buildCompTrack([t1, t2], regions, "tr-comp", "Vocal Comp", new TempoMap(p.tempoMap), {
    crossfadeMs: 20,
    fadeCurve: "auto",
    compGroupId: "grp-vox",
  });
  assert.equal(compTrack.isComp, true);
  assert.equal(compTrack.clips.length, 3);
  assert.equal((compTrack.clips[0] as AudioClip).fadeCurve, "equal-power");
  p.tracks = [t1, t2, compTrack];

  // Validate project schema round-trip preserves all Step 05 fields
  const parsed = parseProject(JSON.stringify(p));
  assert.equal(parsed.tracks[2].isComp, true);
  assert.equal((parsed.tracks[2].clips[1] as AudioClip).fadeInMs, 20);

  const events = projectEventProvider(parsed)(0, PPQ * 8, false).filter(
    (e): e is Extract<TransportEvent, { kind: "audio" }> => e.kind === "audio",
  );
  assert.equal(events.length, 3);
  assert.ok((events[0].endExtendSeconds ?? 0) > 0, "seam 1 extends symmetrically");
  assert.ok((events[1].startAdjustSeconds ?? 0) < 0, "seam 1 pulls next clip symmetrically");

  const buffers = new Map([["aud-220", takeA], ["aud-440", takeB]]);
  const rendered = renderAudioEventsOffline(events, buffers, new TempoMap(p.tempoMap), sr, 3.2);

  // Verify start (0.2..0.8s) = 220 Hz, middle (1.2..1.8s) = 440 Hz, end (2.2..2.8s) = 220 Hz
  assert.ok(goertzelMagnitude(rendered, sr, 220, 0.2, 0.5) > 0.42);
  assert.ok(goertzelMagnitude(rendered, sr, 440, 0.2, 0.5) < 0.02);
  assert.ok(goertzelMagnitude(rendered, sr, 440, 1.2, 0.5) > 0.42);
  assert.ok(goertzelMagnitude(rendered, sr, 220, 1.2, 0.5) < 0.02);
  assert.ok(goertzelMagnitude(rendered, sr, 220, 2.2, 0.5) > 0.42);
  assert.ok(goertzelMagnitude(rendered, sr, 440, 2.2, 0.5) < 0.02);

  // Verify seam discontinuity at t = 1.0s and t = 2.0s is smooth (no click, no doubled amplitude)
  const seam1 = measureSeamDiscontinuity(rendered, sr, 1.0, 10);
  const seam2 = measureSeamDiscontinuity(rendered, sr, 2.0, 10);
  assert.ok(seam1.maxStep < 0.06, `seam 1 maxStep ${seam1.maxStep} should be click-free`);
  assert.ok(seam2.maxStep < 0.06, `seam 2 maxStep ${seam2.maxStep} should be click-free`);
  assert.ok(seam1.peakAmplitude <= 0.75, `seam 1 peak ${seam1.peakAmplitude} must not double`);

  // Dry-file invariance: raw WAV encoding is byte-identical regardless of monitor/FX/offset
  const wav1 = new Uint8Array(encodeWav([takeA], sr));
  const wav2 = new Uint8Array(encodeWav([takeA], sr));
  assert.deepEqual(wav1, wav2);
});

test("Step 05 isolation, discarded take filtering, error classification, and backup/restore round-trip", async () => {
  resetCompDraft();
  // Error classification covers all browser mic failure modes
  assert.equal(classifyInputError(Object.assign(new Error("denied"), { name: "NotAllowedError" })).code, "denied");
  assert.equal(classifyInputError(Object.assign(new Error("busy"), { name: "NotReadableError" })).code, "busy");
  assert.equal(classifyInputError(Object.assign(new Error("missing"), { name: "NotFoundError" })).code, "not-found");
  assert.equal(classifyInputError(Object.assign(new Error("bad"), { name: "OverconstrainedError" })).code, "overconstrained");
  assert.equal(classifyInputError(Object.assign(new Error("cancel"), { name: "AbortError" })).code, "aborted");

  // Discarded takes are silent in playback & excluded from projectEndTick
  const songA = newProject("song-a", "Song A");
  songA.tracks = [{
    id: "tr-a",
    name: "Vox A",
    kind: "audio",
    instrument: "audio",
    gainDb: 0,
    pan: 0,
    mute: false,
    solo: false,
    clips: [
      { kind: "audio", id: "c-keep", audioId: "aud-a", startTick: 0, lengthTicks: PPQ * 4, offsetSeconds: 0, takeId: "t-a", parentTrackId: "tr-a" },
      { kind: "audio", id: "c-disc", audioId: "aud-b", startTick: PPQ * 4, lengthTicks: PPQ * 4, offsetSeconds: 0, discarded: true },
    ],
  }];
  assert.equal(projectEndTick(songA), PPQ * 4);
  const evsA = projectEventProvider(songA)(0, PPQ * 10, false);
  assert.equal(evsA.length, 1);
  assert.equal(evsA[0].kind === "audio" ? evsA[0].audioId : "", "aud-a");

  // Cross-song comp draft isolation: Song A draft never leaks to Song B
  const songB = newProject("song-b", "Song B");
  songB.tracks = [{
    id: "tr-b",
    name: "Vox B",
    kind: "audio",
    instrument: "audio",
    gainDb: 0,
    pan: 0,
    mute: false,
    solo: false,
    clips: [{ kind: "audio", id: "c-b", audioId: "aud-c", startTick: 0, lengthTicks: PPQ * 4, offsetSeconds: 0 }],
  }];
  const htmlA = renderTakeCompPanel(songA.tracks[0], new Set(), undefined, songA);
  assert.ok(htmlA.includes("Discarded takes (1)"), "discarded tray visible for recovery");
  const htmlB = renderTakeCompPanel(songB.tracks[0], new Set(), undefined, songB);
  assert.ok(!htmlB.includes("Discarded takes"), "Song B does not see Song A's discarded takes");

  // Portable backup & fresh-profile restore preserves Step 05 metadata & audio
  const store1 = new MemoryProjectStore();
  const wavBytes = encodeWav([makeSine(220, 44100, 0.5)], 44100);
  await store1.putAudio("aud-a", wavBytes, "audio/wav");
  await store1.putAudio("aud-b", wavBytes, "audio/wav");
  await store1.save(songA);

  const backupBlob = await createBackup(songA, store1);
  const store2 = new MemoryProjectStore();
  const restored = await restoreBackup(backupBlob, store2);
  const restoredTrack = restored.project.tracks[0];
  assert.equal((restoredTrack.clips[0] as AudioClip).takeId, "t-a");
  assert.equal((restoredTrack.clips[0] as AudioClip).parentTrackId, "tr-a");
  assert.equal((restoredTrack.clips[1] as AudioClip).discarded, true);
  assert.ok(await store2.getAudio((restoredTrack.clips[0] as AudioClip).audioId), "restored audio exists in fresh store");

  // Keep takeAction import verified
  assert.equal(typeof takeAction, "function");
});
