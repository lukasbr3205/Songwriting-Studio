import test from "node:test";
import assert from "node:assert/strict";
import { effectRanges, newProject, parseProject } from "../src/storage/project.ts";
import { GEAR } from "../src/studio/gear.ts";
import { liveToneBanks, monitorEffects, takeTrack } from "../src/studio/recording.ts";
import {
  board, dials, dialValue, forgetTone, gearMatches, hasSlot, install, order,
  output, remove, savedTones, saveTone, slotOf, slots,
} from "../src/studio/toneBoard.ts";

test("every amp and pedal owns its controls, survives project export, and bypasses cleanly", () => {
  assert.ok(GEAR.length >= 60);
  assert.equal(new Set(GEAR.map(g => g.id)).size, GEAR.length);
  assert.equal(new Set(GEAR.map(g => g.name)).size, GEAR.length);
  const controls = Object.values(slots).flat();
  assert.equal(new Set(controls).size, controls.length);
  const project = newProject("tone-roundtrip");
  for (const g of GEAR) {
    const b = board({ limiter: true });
    const stage = install(b, g);
    assert.ok(order.includes(stage), g.id);
    assert.equal(b.models[stage], g.id);
    assert.ok(hasSlot(b, stage));
    for (const k of Object.keys(g.fx)) assert.ok(slots[stage].some(key => key === k), g.id);
    const knobs = dials(b.fx, stage);
    assert.ok(knobs.length > 0, g.id);
    for (const key of knobs) {
      const [min, max] = effectRanges[key], value = dialValue(b.fx, key);
      assert.ok(value >= min && value <= max, g.id + " / " + key);
    }
    const expected = { limiter: true, ...g.fx };
    const take = takeTrack(project, 0, 1, "Guitar", "sample", output(b));
    const restored = parseProject(JSON.parse(JSON.stringify({ ...project, tracks: [take] })));
    assert.deepEqual(restored.tracks[0].fx, expected, g.id);
    b.off.push(stage);
    assert.deepEqual(output(b), { limiter: true }, g.id);
    b.off = [];
    assert.deepEqual(output(b), expected);
    remove(b, stage);
    assert.deepEqual(b, board({ limiter: true }));
  }
});

test("replacing one pedal clears bypass only for that stage, including independent modulation effects", () => {
  const b = board({ delay: 65, drive: 4 });
  b.off.push("Drive", "Delay");
  for (const g of GEAR.filter(g => g.group === "Modulation" || g.group === "Delay")) install(b, g);
  assert.deepEqual(b.off, ["Drive"]);
  const active = output(b);
  assert.equal(active.delay, 0);
  assert.ok(active.delayMix && active.chorus && active.phaser && active.tremolo && active.flanger);
  b.off.push("Tremolo");
  assert.equal(output(b).tremoloRate, undefined);
  assert.equal(output(b).flangerRate, active.flangerRate);
  assert.equal(output(b).drive, undefined);
});

test("saved rigs preserve inactive dials while monitoring applies only active stages", t => {
  const prior = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const data = new Map<string, string>();
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, text: string) => data.set(key, text),
  }});
  t.after(() => {
    if (prior) Object.defineProperty(globalThis, "localStorage", prior);
    else Reflect.deleteProperty(globalThis, "localStorage");
  });
  const b = board({ reverb: 32 });
  install(b, GEAR.find(g => g.group === "Amp")!);
  install(b, GEAR.find(g => g.group === "Fuzz")!);
  b.fx.fuzz = 42;
  b.off.push("Fuzz");
  const id = saveTone(" Sunset ", "guitar-clean", b);
  assert.throws(() => saveTone("sunset", "guitar-clean", b));
  assert.throws(() => saveTone("  ", "guitar-clean", b));
  const [tone] = savedTones();
  assert.equal(tone.name, "Sunset");
  assert.equal(tone.instrument, "guitar-clean");
  assert.deepEqual(tone.board, b);
  assert.equal(tone.fx.fuzz, undefined);
  const track = takeTrack(newProject("live"), 0, 1, "Guitar", "sample", { fuzz: 10 });
  const banks = liveToneBanks(track);
  const key = "saved:" + id;
  assert.deepEqual(monitorEffects("fx", "track:" + track.id, banks), { fuzz: 10 });
  assert.equal(monitorEffects("off", key, banks), undefined);
  assert.equal(monitorEffects("dry", key, banks), undefined);
  forgetTone(id);
  assert.deepEqual(savedTones(), []);
  assert.equal(monitorEffects("fx", key, liveToneBanks()), undefined);
  assert.deepEqual(monitorEffects("fx", key, banks), output(b), "ongoing recording keeps its snapshot");
});

test("model names and hardware aliases find the right amp or pedal", () => {
  for (const g of GEAR) assert.equal(gearMatches(g.name)[0]?.id, g.id);
  const queries = {
    "Tube Screamer": "Drive", "TS-9": "Drive", "ProCo RAT": "Drive",
    "Fender Twin": "Amp", "Marshall JCM800": "Amp", "Big Muff": "Fuzz",
    "Cry Baby": "Wah", "vocal compressor": "Compressor", "dotted eighth": "Delay",
    "spring reverb": "Reverb", "tremolo": "Tremolo", "flanger": "Flanger",
  };
  for (const [name, expected] of Object.entries(queries))
    assert.equal(slotOf(gearMatches(name)[0]), expected, name);
  assert.deepEqual(gearMatches("guitar amps"), GEAR.filter(g => g.group === "Amp"));
  assert.deepEqual(gearMatches("guitar pedals"), GEAR.filter(g => g.group !== "Amp"));
});

import {effectTail} from "../src/audio/wav.ts";
import {stemSize} from "../src/audio/stems.ts";
test("Long delay feedback decays before the mix and synchronized stems end",()=>{
  const p=newProject("echoes");
  assert.equal(effectTail(p),2);
  p.tracks=[takeTrack(p,0,480,"Guitar","test",{delayMix:25,delayTime:.625,delayFeedback:.56})];
  const size=stemSize(p);
  assert.ok(effectTail(p)>6);
  p.tracks[0].fx={};
  assert.ok(stemSize(p)<size);
});
