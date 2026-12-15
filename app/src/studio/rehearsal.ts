import {
  bpmAt,
  PPQ,
  type ChordClip,
  type Project,
} from "../storage/project.ts";
import { projectEventProvider } from "../audio/events.ts";
import { TempoMap, MeterMap } from "../audio/tempo.ts";
import { Transport } from "../audio/transport.ts";
import type { WebAudioSink } from "../audio/webAudioSink.ts";
import { isGuitarVoice } from "../audio/guitarVoices.ts";
import { guitarShapes } from "./guitar.ts";

export function sections(p: Project) {
  const meter = new MeterMap(p.timeSignatures);
  return p.tracks
    .flatMap((track) =>
      track.clips.flatMap((clip) => {
        if (
          clip.kind !== "chord" ||
          !clip.chords.length ||
          clip.lengthTicks < PPQ / 8
        )
          return [];
        const bar = meter.barBeatAt(clip.startTick).bar;
        return [
          {
            clip: {
              ...clip,
              chords: [...clip.chords].sort((a, b) => a.tick - b.tick),
            },
            title:
              (clip.section || "Chords") + " · " + track.name + " · Bar " + bar,
          },
        ];
      }),
    )
    .sort((a, b) => a.clip.startTick - b.clip.startTick);
}

// Use the played time range rather than an assumed fixed number of beats per chord.
export function cueAt(clip: ChordClip, absoluteTick: number) {
  const position = absoluteTick - clip.startTick;
  let low = 0,
    high = clip.chords.length;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (clip.chords[middle].tick <= position) low = middle + 1;
    else high = middle;
  }
  const index = low - 1;
  const current = clip.chords[index];
  const active =
    current &&
    position < current.tick + current.durationTicks &&
    position < clip.lengthTicks;
  return { index: active ? index : -1, next: (index + 1) % clip.chords.length };
}

export function guitarGuide(
  p: Project,
  clip: ChordClip,
  speed: number,
): Project {
  const track = p.tracks.find((t) => t.clips.some((c) => c.id === clip.id))!;
  return {
    ...p,
    tempoMap: p.tempoMap.map((t) => ({ ...t, bpm: t.bpm * speed })),
    tracks: [
      {
        ...track,
        clips: [clip],
        instrument: isGuitarVoice(track.instrument)
          ? track.instrument
          : "guitar",
        mute: false,
        solo: false,
        pan: 0,
        gainDb: -5,
        fx: undefined,
      },
    ],
  };
}

export function rehearse(
  p: Project,
  selectedId: string,
  lyrics: { title: string; body: string }[],
  sink: WebAudioSink,
  prepare: () => Promise<void>,
) {
  const choices = sections(p);
  if (!choices.length)
    throw Error("Add a chord section in Harmony to rehearse.");
  const dialog = document.createElement("dialog");
  dialog.className = "rehearsal";
  dialog.setAttribute("aria-labelledby", "rehearse-name");
  dialog.innerHTML = `<header><div><small>Section rehearsal</small><h2 id="rehearse-name"></h2></div>
    <button id="rh-exit">Back to studio</button></header>
    <div class="rh-row">
      <label>Loop section<select id="rh-section"></select></label>
      <label>Backing<select id="rh-mode"><option value="mix">Studio mix</option><option value="guitar">Guitar only</option></select></label>
      <label>Guitar speed<select id="rh-speed" disabled><option value=".5">50%</option><option value=".75">75%</option><option value=".9">90%</option><option value="1" selected>100%</option></select></label>
    </div>
    <div class="rh-stage">
      <div><small>Current chord</small><strong id="rh-chord"></strong><span id="rh-frets"></span></div>
      <div><small>Next</small><strong id="rh-next"></strong><span id="rh-position"></span></div>
    </div>
    <div class="rh-strip" aria-label="Jump to chord"></div>
    <div class="rh-row rh-transport">
      <button class="primary" id="rh-play">Play loop</button><button id="rh-reset">Restart</button>
      <button id="rh-click" aria-pressed="false">Metronome</button><span id="rh-bpm"></span>
    </div>
    <p id="rh-info" role="status"></p>
    <div class="rh-words"><label>Songbook<select id="rh-page"></select></label><div id="rh-text" tabindex="0"></div></div>`;
  const get = <T extends HTMLElement = HTMLElement>(id: string) =>
    dialog.querySelector<T>("#rh-" + id)!;
  const select = get<HTMLSelectElement>("section"),
    mode = get<HTMLSelectElement>("mode"),
    speed = get<HTMLSelectElement>("speed");
  const page = get<HTMLSelectElement>("page");
  const play = get<HTMLButtonElement>("play");
  const strip = dialog.querySelector<HTMLElement>(".rh-strip")!;
  dialog.querySelector("h2")!.textContent = p.name;
  for (const [i, c] of choices.entries())
    select.add(new Option(c.title, String(i)));
  select.selectedIndex = Math.max(
    0,
    choices.findIndex((c) => c.clip.id === selectedId),
  );
  let clip = choices[select.selectedIndex].clip;
  lyrics.forEach((entry, i) => page.add(new Option(entry.title, String(i))));
  const showPage = () =>
    (get("text").textContent =
      lyrics[page.selectedIndex]?.body ||
      "Add lyrics in Songbook to follow along here.");
  if (!lyrics.length) {
    page.hidden = true;
    page.parentElement!.hidden = true;
  }
  page.onchange = showPage;
  function matchPage() {
    const section = clip.section?.trim().toLowerCase();
    const match = section
      ? lyrics.findIndex(
          (entry) => entry.title.trim().toLowerCase() === section,
        )
      : -1;
    if (match >= 0) page.selectedIndex = match;
    showPage();
  }
  matchPage();
  const meter = new MeterMap(p.timeSignatures);
  const transport = new Transport({
    clock: () => sink.now(),
    sink,
    tempoMap: new TempoMap(p.tempoMap),
    meterMap: meter,
  });
  let last = -2,
    frame = 0,
    session = 0;
  let backing = p;
  const setText = (id: string, value: string) => {
    const node = get(id);
    if (node.textContent !== value) node.textContent = value;
  };
  function draw() {
    const t = transport.positionTick();
    const { bar, beat } = meter.barBeatAt(t);
    const { index, next } = cueAt(clip, t);
    setText("position", "Bar " + bar + " · Beat " + beat);
    setText("bpm", String(Math.round(bpmAt(backing, t))) + " BPM");
    if (last === index) return;
    strip.children[last]?.removeAttribute("aria-current");
    last = index;
    const current = clip.chords[index];
    setText("chord", current?.symbol ?? "Rest");
    setText("next", clip.chords[next].symbol);
    const frets =
      current &&
      (current.frets ?? guitarShapes(current.symbol, current.capo)[0]);
    setText(
      "frets",
      frets
        ? (current.capo ? "Capo " + current.capo + " · " : "") +
            frets.map((f) => (f < 0 ? "×" : f)).join("  ")
        : "",
    );
    const button = strip.children[index] as HTMLElement | undefined;
    if (button) {
      button.setAttribute("aria-current", "true");
      const r = button.getBoundingClientRect(),
        bounds = strip.getBoundingClientRect();
      if (r.left < bounds.left || r.right > bounds.right)
        strip.scrollLeft += r.left - bounds.left;
    }
  }
  function animate() {
    draw();
    if (transport.state === "playing") frame = requestAnimationFrame(animate);
  }
  function pause() {
    session++;
    cancelAnimationFrame(frame);
    transport.pause();
    play.disabled = false;
    play.textContent = "Play loop";
    draw();
  }
  async function toggle() {
    if (transport.state === "playing" || play.disabled) {
      pause();
      return;
    }
    const token = ++session;
    play.disabled = true;
    try {
      await sink.resume();
      if (mode.value === "mix") await prepare();
      if (token !== session || !dialog.open) return;
      transport.play();
      play.textContent = "Pause";
      animate();
    } catch (err) {
      if (token === session) {
        pause();
        setText("info", err instanceof Error ? err.message : String(err));
      }
    } finally {
      if (token === session) play.disabled = false;
    }
  }
  function configure() {
    const playing = transport.state === "playing";
    pause();
    clip = choices[select.selectedIndex].clip;
    speed.disabled = mode.value !== "guitar";
    backing = speed.disabled ? p : guitarGuide(p, clip, Number(speed.value));
    transport.setProvider(projectEventProvider(backing));
    transport.setTempoMap(new TempoMap(backing.tempoMap));
    transport.setLoop({
      startTick: clip.startTick,
      endTick: clip.startTick + clip.lengthTicks,
    });
    transport.seek(clip.startTick);
    strip.replaceChildren();
    for (const chord of clip.chords) {
      const button = document.createElement("button");
      button.textContent = chord.symbol;
      button.title =
        "Bar " +
        meter.barBeatAt(clip.startTick + chord.tick).bar +
        " · Jump to " +
        chord.symbol;
      button.onclick = () => {
        transport.seek(clip.startTick + chord.tick);
        draw();
      };
      strip.append(button);
    }
    last = -2;
    draw();
    setText(
      "info",
      speed.disabled
        ? "Follows mixer mute and solo. Choose Guitar only to slow down."
        : "Guitar uses the clip’s picking and voicings. Fret numbers run from low E to high e.",
    );
    if (playing) void toggle();
  }
  select.onchange = () => {
    configure();
    matchPage();
  };
  mode.onchange = speed.onchange = configure;
  play.onclick = () => void toggle();
  get("reset").onclick = () => {
    transport.seek(clip.startTick);
    draw();
  };
  get("click").onclick = () => {
    const active = get("click").getAttribute("aria-pressed") !== "true";
    transport.setMetronome(active);
    get("click").setAttribute("aria-pressed", String(active));
  };
  dialog.onkeydown = (e) => {
    if (
      e.code === "Space" &&
      !e.repeat &&
      !(e.target as Element).closest("button,select")
    ) {
      e.preventDefault();
      void toggle();
    }
  };
  const close = () => {
    pause();
    transport.dispose();
    window.removeEventListener("pagehide", close);
    dialog.close();
    dialog.remove();
  };
  get("exit").onclick = close;
  dialog.oncancel = (e) => {
    e.preventDefault();
    close();
  };
  configure();
  document.body.append(dialog);
  dialog.showModal();
  play.focus();
  window.addEventListener("pagehide", close);
}
