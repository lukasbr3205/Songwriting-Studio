import test from "node:test";
import assert from "node:assert/strict";
import {
  PPQ,
  ProjectValidationError,
  defaultProjectMixer,
  fallbackBusOnDelete,
  newProject,
  parseProject,
  type Project,
  type Track,
} from "../src/storage/project.ts";
import { TempoMap } from "../src/audio/tempo.ts";
import {
  buildAutomationKeyframes,
  evaluateAutomationAtTick,
  syncedDelaySeconds,
  upsertAutomationPoint,
} from "../src/audio/automation.ts";
import {
  dbToLinear,
  equalPowerPanGains,
  linearToDb,
  resolveMixAudibility,
} from "../src/audio/mixGraph.ts";
import { computeEqResponseCurve } from "../src/audio/plugins.ts";
import { audibleTracks } from "../src/audio/events.ts";
import { decodeWav, encodeWav } from "../src/audio/wav.ts";
import { stemSize } from "../src/audio/stems.ts";
import { renderMixerConsole } from "../src/studio/mixerConsole.ts";
import { renderProFxRack } from "../src/studio/ampRackUi.ts";
import { renderAutomationPanel } from "../src/studio/automationUi.ts";
import { GUIDE_SECTIONS } from "../src/studio/guide.ts";

test("Step 06 DSP math: dB conversion, equal-power pan law, RBJ EQ curve, and tempo-synced delay", () => {
  assert.ok(Math.abs(dbToLinear(0) - 1) < 1e-9);
  assert.ok(Math.abs(dbToLinear(-6) - 0.5011872336) < 1e-6);
  assert.ok(Math.abs(dbToLinear(6) - 1.995262315) < 1e-6);
  assert.ok(Math.abs(linearToDb(0.5) - -6.0205999) < 1e-4);
  assert.equal(linearToDb(0), -120);

  // Equal-power pan law: L^2 + R^2 === 1 across [-1, 1]
  for (const pan of [-1, -0.5, 0, 0.25, 0.5, 1]) {
    const { left, right } = equalPowerPanGains(pan);
    assert.ok(Math.abs(left * left + right * right - 1) < 1e-6, `pan=${pan}`);
  }
  const center = equalPowerPanGains(0);
  assert.ok(Math.abs(center.left - Math.SQRT1_2) < 1e-6);
  assert.ok(Math.abs(center.right - Math.SQRT1_2) < 1e-6);
  const hardL = equalPowerPanGains(-1);
  assert.ok(Math.abs(hardL.left - 1) < 1e-6 && Math.abs(hardL.right) < 1e-6);
  const hardR = equalPowerPanGains(1);
  assert.ok(Math.abs(hardR.left) < 1e-6 && Math.abs(hardR.right - 1) < 1e-6);

  // RBJ EQ curve: HPF attenuates 40 Hz strongly while passing 1 kHz; mid bell boosts target freq
  const freqs = [40, 100, 1000, 2500, 10000];
  const hpfCurve = computeEqResponseCurve({ hpf: 160 }, freqs, 48000);
  assert.ok(hpfCurve[0] < -18, `expected 40 Hz attenuated by 160 Hz HPF, got ${hpfCurve[0]}`);
  assert.ok(Math.abs(hpfCurve[2]) < 0.5, `expected 1 kHz near 0 dB, got ${hpfCurve[2]}`);

  const bellCurve = computeEqResponseCurve({ mid: 6, midFreq: 2500, midQ: 2.0 }, freqs, 48000);
  assert.ok(bellCurve[3] > 5.5 && bellCurve[3] < 6.5, `expected +6 dB bell at 2500 Hz, got ${bellCurve[3]}`);
  assert.ok(Math.abs(bellCurve[0]) < 0.5, "bell should not boost 40 Hz");

  const bypassedCurve = computeEqResponseCurve({ hpf: 200, mid: 8, bypassEq: true }, freqs, 48000);
  assert.deepEqual(bypassedCurve, [0, 0, 0, 0, 0]);

  // Tempo-synced delay at two distinct tempos (90 BPM vs 140 BPM)
  assert.ok(Math.abs(syncedDelaySeconds(90, "1/8") - 1 / 3) < 1e-6);
  assert.ok(Math.abs(syncedDelaySeconds(140, "1/8") - 3 / 14) < 1e-6);
  assert.ok(Math.abs(syncedDelaySeconds(120, "1/8d") - 0.375) < 1e-6);
  assert.ok(Math.abs(syncedDelaySeconds(120, "1/4") - 0.5) < 1e-6);
});

test("Step 06 routing schema: round-trips buses/sends/automation, rejects dangling refs & feedback cycles", () => {
  const p = newProject("Mix Routing Test");
  p.mixer = defaultProjectMixer();
  p.mixer.group!.gainDb = -2.5;
  p.mixer.room!.gainDb = -6;
  p.mixer.delay!.fx = { delaySync: true, delayDivision: "1/8d" };
  p.tracks.push({
    id: "vox",
    name: "Lead Vocal",
    kind: "audio",
    instrument: "vocal",
    gainDb: -1.5,
    pan: 0,
    inputTrimDb: 3,
    outputBus: "group",
    soloIsolate: true,
    fxBypass: false,
    sends: [
      { target: "room", level: 0.25, preFader: false },
      { target: "delay", level: 0.15, preFader: true },
    ],
    automation: [
      {
        param: "gainDb",
        enabled: true,
        points: [
          { tick: 0, value: -3, curve: "linear" },
          { tick: PPQ * 4, value: 1.5, curve: "hold" },
        ],
      },
    ],
    fx: { hpf: 90, mid: -2, midFreq: 350, midQ: 1.4, delaySync: true, delayDivision: "1/8" },
    mute: false,
    solo: false,
    clips: [],
  });

  const roundTripped = parseProject(JSON.stringify(p));
  const vox = roundTripped.tracks.find((t) => t.id === "vox")!;
  assert.equal(vox.inputTrimDb, 3);
  assert.equal(vox.outputBus, "group");
  assert.equal(vox.soloIsolate, true);
  assert.equal(vox.sends?.length, 2);
  assert.equal(vox.automation?.[0].points.length, 2);
  assert.equal(vox.fx?.midFreq, 350);
  assert.equal(roundTripped.mixer?.group?.gainDb, -2.5);

  // Dangling outputBus rejected
  const badBus = structuredClone(roundTripped) as unknown as Record<string, unknown>;
  ((badBus.tracks as Track[])[0] as unknown as Record<string, unknown>).outputBus = "missing-bus";
  assert.throws(() => parseProject(badBus), ProjectValidationError);

  // Dangling send target rejected
  const badSend = structuredClone(roundTripped);
  (badSend.tracks[0].sends as unknown as Array<Record<string, unknown>>) = [{ target: "ghost", level: 0.5 }];
  assert.throws(() => parseProject(badSend), ProjectValidationError);

  // Feedback cycle on group bus rejected
  const badCycle = structuredClone(roundTripped) as unknown as { mixer: { group: { output: string } } };
  badCycle.mixer.group.output = "group";
  assert.throws(() => parseProject(badCycle), ProjectValidationError);

  // Deletion fallback routes tracks safely back to master
  const afterDel = fallbackBusOnDelete(roundTripped, "group");
  assert.equal(afterDel.tracks.find((t) => t.id === "vox")!.outputBus, "master");
});

test("Step 06 solo/mute/soloIsolate matrix across nested Group, Room, and Delay buses", () => {
  const mkTrack = (id: string, overrides: Partial<Track> = {}): Track => ({
    id,
    name: id,
    kind: "midi",
    instrument: "piano",
    gainDb: 0,
    pan: 0,
    mute: false,
    solo: false,
    clips: [],
    ...overrides,
  });

  const tracks = [
    mkTrack("vox", { solo: true, mute: true }), // solo overrides mute
    mkTrack("gtr", { outputBus: "group" }),
    mkTrack("click", { soloIsolate: true }),
    mkTrack("pad", { mute: true }),
  ];

  // Track solo active: vox (solo overrides mute) and click (soloIsolate) are audible; gtr & pad silent
  const p1 = newProject("Aud1"); p1.tracks = tracks; p1.mixer = defaultProjectMixer();
  const aud1 = resolveMixAudibility(p1);
  assert.equal(aud1.trackAudible.get("vox"), true);
  assert.equal(aud1.trackAudible.get("click"), true);
  assert.equal(aud1.trackAudible.get("gtr"), false);
  assert.equal(aud1.trackAudible.get("pad"), false);
  assert.equal(aud1.roomAudible, true); // returns stay solo-safe
  assert.equal(aud1.delayAudible, true);

  // Also matches audibleTracks() helper
  const eventAud = audibleTracks(tracks, defaultProjectMixer().group).map((t) => t.id);
  assert.deepEqual(eventAud, ["vox", "click"]);

  // Group bus muted mutes tracks routed to group even when track itself is unmuted
  const unsoloed = [mkTrack("gtr", { outputBus: "group" }), mkTrack("vox", { outputBus: "master" })];
  const mxMutedGroup = defaultProjectMixer();
  mxMutedGroup.group!.mute = true;
  const p2 = newProject("Aud2"); p2.tracks = unsoloed; p2.mixer = mxMutedGroup;
  const aud2 = resolveMixAudibility(p2);
  assert.equal(aud2.trackAudible.get("gtr"), false);
  assert.equal(aud2.trackAudible.get("vox"), true);

  // Group bus solo isolates group-routed tracks + soloIsolate tracks
  const mxSoloGroup = defaultProjectMixer();
  mxSoloGroup.group!.solo = true;
  const p3 = newProject("Aud3"); p3.tracks = unsoloed; p3.mixer = mxSoloGroup;
  const aud3 = resolveMixAudibility(p3);
  assert.equal(aud3.trackAudible.get("gtr"), true);
  assert.equal(aud3.trackAudible.get("vox"), false);
});

test("Step 06 automation: tempo changes, seek-into-ramp, loop wrap, identical-tick jump, pre-first-point, and bypass", () => {
  const lane = {
    param: "gainDb" as const,
    enabled: true,
    points: [
      { tick: PPQ * 2, value: -12, curve: "linear" as const },
      { tick: PPQ * 6, value: 0, curve: "linear" as const },
      { tick: PPQ * 6, value: 6, curve: "hold" as const },
      { tick: PPQ * 8, value: -6, curve: "linear" as const },
    ],
  };

  // Pre-first-point holds first point value
  assert.equal(evaluateAutomationAtTick(lane, 0, -3), -12);
  assert.equal(evaluateAutomationAtTick(lane, PPQ, -3), -12);

  // Seek into linear ramp midpoint (tick 4 beats => halfway between -12 and 0 => -6)
  assert.ok(Math.abs(evaluateAutomationAtTick(lane, PPQ * 4, -3) - -6) < 1e-6);

  // Identical-tick jump: at tick 6 beats, right-most point wins (+6)
  assert.equal(evaluateAutomationAtTick(lane, PPQ * 6, -3), 6);

  // Hold curve holds +6 until tick 8 beats where it jumps to -6
  assert.equal(evaluateAutomationAtTick(lane, PPQ * 7, -3), 6);
  assert.equal(evaluateAutomationAtTick(lane, PPQ * 8, -3), -6);
  assert.equal(evaluateAutomationAtTick(lane, PPQ * 12, -3), -6);

  // Bypassed lane returns fallback
  assert.equal(evaluateAutomationAtTick({ ...lane, enabled: false }, PPQ * 4, -3), -3);

  // Tempo change inside linear ramp subdivides keyframes at TempoMap.changeTicks
  const tempo = new TempoMap([
    { tick: 0, bpm: 90 },
    { tick: PPQ * 4, bpm: 150 },
  ]);
  const frames = buildAutomationKeyframes(lane, -3, tempo, PPQ * 2, PPQ * 6, PPQ * 2, 1.0);
  assert.ok(frames.length >= 3, "should include start, tempo-change midpoint, and end");
  const tempoChangeFrame = frames.find((f) => Math.abs(f.value - -6) < 1e-3);
  assert.ok(tempoChangeFrame, "should subdivide ramp at tempo change tick (4 beats => -6 dB)");
  // 2 beats at 90 BPM = 4/3 seconds from anchorTime 1.0 => ~2.3333s
  assert.ok(Math.abs(tempoChangeFrame.time - (1.0 + 4 / 3)) < 1e-4);

  // Loop wrap: building a window [0, 4*PPQ) after [4*PPQ, 8*PPQ) resets cleanly to exact start value
  const loopPass1 = buildAutomationKeyframes(lane, -3, tempo, PPQ * 4, PPQ * 8, PPQ * 4, 5.0);
  const loopPass2 = buildAutomationKeyframes(lane, -3, tempo, 0, PPQ * 4, 0, 6.6);
  assert.ok(Math.abs(loopPass1[0].value - -6) < 1e-4);
  assert.equal(loopPass2[0].value, -12);

  // upsertAutomationPoint preserves sorted order
  const pts = upsertAutomationPoint(lane.points, { tick: PPQ * 3, value: -9, curve: "linear" });
  assert.equal(pts.length, 5);
  assert.equal(pts[1].tick, PPQ * 3);
});

test("Step 06 WAV encode/decode parity (44.1 kHz & 48 kHz) and stem size estimation", () => {
  for (const rate of [44100, 48000] as const) {
    const len = Math.floor(rate * 0.25);
    const left = new Float32Array(len);
    const right = new Float32Array(len);
    // Synthetic 440 Hz sine on L (-6 dBFS), impulse at sample 100 on R
    for (let i = 0; i < len; i++) {
      left[i] = 0.5 * Math.sin((2 * Math.PI * 440 * i) / rate);
    }
    right[100] = 0.8;

    const wav = encodeWav([left, right], rate);
    const dec = decodeWav(wav);
    assert.equal(dec.sampleRate, rate);
    assert.equal(dec.channels, 2);
    assert.equal(dec.frameCount, len);
    assert.equal(dec.bitsPerSample, 16);

    // Peak and impulse timing verified within 16-bit PCM quantization tolerance
    let peakL = 0;
    for (let i = 0; i < len; i++) {
      assert.ok(Number.isFinite(dec.channelData[0][i]) && Number.isFinite(dec.channelData[1][i]));
      peakL = Math.max(peakL, Math.abs(dec.channelData[0][i]));
    }
    assert.ok(Math.abs(peakL - 0.5) < 0.002);
    assert.ok(Math.abs(dec.channelData[1][100] - 0.8) < 0.002);
    assert.ok(Math.abs(dec.channelData[1][99]) < 1e-4);
  }

  // Stem size scales cleanly with sampleRate and tailSeconds
  const p = newProject("Stem Estimate");
  p.tracks.push({
    id: "t1",
    name: "Guitar",
    kind: "midi",
    instrument: "guitar",
    gainDb: 0,
    pan: 0,
    mute: false,
    solo: false,
    clips: [{ id: "c1", kind: "midi", startTick: 0, lengthTicks: PPQ * 8, notes: [{ pitch: 60, tick: 0, durationTicks: PPQ, velocity: 100 }] }],
  });
  const s44 = stemSize(p, { sampleRate: 44100, tailSeconds: 2 });
  const s48 = stemSize(p, { sampleRate: 48000, tailSeconds: 4 });
  assert.ok(s48 > s44);
});

test("Step 06 UI renderers: Mixer strips, FX Rack EQ/GR/AB, Automation SVG, and Guide sections", () => {
  const p = newProject("UI Check");
  p.tracks.push({
    id: "t-vox",
    name: "Vocal <script>alert(1)</script>",
    kind: "audio",
    instrument: "vocal",
    gainDb: -2,
    pan: 0,
    outputBus: "group",
    soloIsolate: true,
    sends: [{ target: "room", level: 0.2 }],
    fx: { hpf: 90, mid: -2, midFreq: 400, midQ: 1.5, compression: 40, delaySync: true, delayDivision: "1/8" },
    mute: false,
    solo: false,
    clips: [],
  });

  const mixerHtml = renderMixerConsole(p, "t-vox", { compact: false, showAutomation: true });
  assert.ok(!mixerHtml.includes("<script>"), "mixer must escape hostile track names");
  assert.ok(mixerHtml.includes('data-bus="group"'));
  assert.ok(mixerHtml.includes('data-bus="room"'));
  assert.ok(mixerHtml.includes('data-bus="delay"'));
  assert.ok(mixerHtml.includes('data-bus="master"'));
  assert.ok(mixerHtml.includes('data-act="solo-isolate"'));
  assert.ok(mixerHtml.includes('data-mixer-trim="t-vox"'));
  assert.ok(mixerHtml.includes('data-auto-svg'));

  const compactHtml = renderMixerConsole(p, "t-vox", { compact: true, showAutomation: false });
  assert.ok(compactHtml.includes("is-compact"));

  const fxHtml = renderProFxRack("t-vox", "Vocal", { ...p.tracks[0].fx }, true, false);
  assert.ok(fxHtml.includes("data-eq-curve"));
  assert.ok(fxHtml.includes('data-gr-meter="t-vox"'));
  assert.ok(fxHtml.includes('data-act="fx-ab"'));
  assert.ok(fxHtml.includes('data-fx-bypass="bypassEq"'));
  assert.ok(fxHtml.includes('data-fx-key="midFreq"'));
  assert.ok(fxHtml.includes('data-fx-key="delayDivision"'));

  const autoHtml = renderAutomationPanel(p, p.tracks[0], { param: "gainDb", selectedIndex: -1, curveMode: "linear" });
  assert.ok(autoHtml.includes("data-auto-svg"));

  // Guide includes all 3 Step 06 sections
  const ids = new Set(GUIDE_SECTIONS.map((s) => s.id));
  assert.ok(ids.has("vocal-guitar-mix-recipes"));
  assert.ok(ids.has("common-mixing-mistakes"));
  assert.ok(ids.has("daw-stem-midi-import"));
});
