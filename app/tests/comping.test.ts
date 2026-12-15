import test from "node:test";
import assert from "node:assert/strict";
import {
  newProject,
  parseProject,
  type Track,
  type AudioClip,
} from "../src/storage/project.ts";
import { TempoMap } from "../src/audio/tempo.ts";
import {
  buildCompTrack,
  placeRegion,
  renderTakeCompPanel,
  resetCompDraft,
  takeAction,
} from "../src/studio/takeComping.ts";

function session() {
  const p = newProject("test");
  p.tempoMap = [
    { tick: 0, bpm: 120 },
    { tick: 480, bpm: 60 },
  ];
  p.timeSignatures = [{ tick: 0, numerator: 3, denominator: 4 }];
  p.tracks = ["a", "b"].map((id): Track => ({
    id,
    name: "Vocal <" + id + ">",
    mute: false,
    solo: false,
    kind: "audio",
    instrument: "audio",
    pan: 0,
    gainDb: -3,
    fx: { amp: "clean-twin", limiter: true, compModel: "fet" },
    clips: [
      {
        kind: "audio",
        id: id + "-take",
        audioId: id + "-recording",
        offsetSeconds: 0.25,
        startTick: 0,
        lengthTicks: 1920,
      },
    ],
  }));
  return p;
}

test("cross-track vocal punch keeps both surrounding phrases, tempo changes, source offsets and rack models", () => {
  const p = session(),
    before = structuredClone(p);
  const first = {
    sourceClipId: "a-take",
    startTick: 0,
    endTick: 1920,
    takeNumber: 1,
  };
  const middle = {
    sourceClipId: "b-take",
    startTick: 960,
    endTick: 1440,
    takeNumber: 2,
  };
  const draft = placeRegion([first], middle);
  assert.deepEqual(
    draft.map((r) => [r.sourceClipId, r.startTick, r.endTick]),
    [
      ["a-take", 0, 960],
      ["b-take", 960, 1440],
      ["a-take", 1440, 1920],
    ],
  );
  const comp = buildCompTrack(
    p.tracks,
    draft,
    "comp",
    "Comp",
    new TempoMap(p.tempoMap),
  );
  assert.deepEqual(
    comp.clips.map((c) => c.kind === "audio" && [c.audioId, c.offsetSeconds]),
    [
      ["a-recording", 0.25],
      ["b-recording", 1.75],
      ["a-recording", 2.75],
    ],
  );
  assert.deepEqual(comp.fx, p.tracks[0].fx);
  assert.notEqual(comp.fx, p.tracks[0].fx);
  assert.deepEqual(p, before);
  assert.deepEqual(first.endTick, 1920);
  assert.equal(
    parseProject({ ...p, tracks: [...p.tracks, comp] }).tracks.length,
    3,
  );
  assert.throws(() => placeRegion(draft, { ...middle, endTick: 0 }));
});

test("Takes panel exposes all recording tracks with accurate meter and active click hooks", () => {
  const p = session();
  const html = renderTakeCompPanel(
    undefined,
    new Set(["b-take"]),
    undefined,
    p,
  );
  assert.ok(html.includes("Vocal &lt;b&gt;"));
  assert.ok(html.includes("Bar 1.1 – 2.2"));
  assert.ok(html.includes('data-clip="a-take"'));
  assert.ok(html.includes('data-act="take-create"'));
  assert.ok(html.includes('data-act="take-add"'));
});

test("take actions audition the selected phrase, preserve source clips, and commit an undoable comp in one change", async () => {
  resetCompDraft();
  const project = session(),
    original = structuredClone(project.tracks);
  const starredTakes = new Set<string>();
  let heard: AudioClip | undefined;
  let changes = 0;
  const host = {
    project,
    starredTakes,
    change(fn: (p: typeof project) => void) {
      changes++;
      fn(project);
    },
    status() {},
    render() {},
    setSelection() {},
    async audition(t: Track, c: AudioClip) {
      heard = c;
    },
  };
  const panel = {
    querySelectorAll: () => [
      {
        dataset: { clipId: "b-take" },
        querySelector: (key: string) => ({
          value: key === "[data-in]" ? "2" : "3",
        }),
      },
    ],
    querySelector: () => ({ checked: true }),
  };
  const click = (act: string, clip?: string) =>
    takeAction(
      {
        dataset: { act, clip },
        closest: () => panel,
      } as unknown as HTMLElement,
      host,
    );
  await click("take-star", "b-take");
  assert.ok(starredTakes.has("b-take"));
  await click("take-promote", "a-take");
  await click("take-select", "b-take");
  assert.equal(heard?.offsetSeconds, 1.75);
  assert.equal(heard?.lengthTicks, 480);
  await click("take-add", "b-take");
  assert.deepEqual(project.tracks, original);
  await click("take-create");
  assert.equal(changes, 1);
  assert.equal(project.tracks[2].clips.length, 3);
  assert.deepEqual(
    project.tracks.slice(0, 2),
    original.map((t) => ({ ...t, mute: true })),
  );
  assert.equal(parseProject(project).tracks.length, 3);
});
