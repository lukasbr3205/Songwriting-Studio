import {
  beatTicks,
  effectRanges,
  LIMITS,
  type Project,
  type Track,
  type AudioClip,
  type Effects,
} from "../storage/project.ts";
import type { ProjectStore } from "../storage/db.ts";
import { WebAudioSink, samples } from "../audio/webAudioSink.ts";
import { TempoMap, MeterMap } from "../audio/tempo.ts";
import { Transport } from "../audio/transport.ts";
import { audibleTracks, projectEventProvider } from "../audio/events.ts";
import { mixdown, encodeWav } from "../audio/wav.ts";

interface Host {
  project(): Project;
  db?: ProjectStore;
  tick(): number;
  click(): boolean;
  stop(): void;
  seek(tick: number): void;
  change(fn: (project: Project) => void, message: string): void;
  select(trackId: string, clipId: string): void;
  render(): void;
  status(message: string, error?: boolean): void;
  sink(): WebAudioSink | undefined;
}

const element = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
const escape = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const decode = (data: ArrayBuffer) =>
  new OfflineAudioContext(2, 1, 44100).decodeAudioData(data);
const effects = Object.keys(effectRanges) as (keyof Effects)[];
const expanded = new Set<string>();

export function mixControls(t: Track) {
  const name = escape(t.name);
  const id = escape(t.id);
  const knobs = effects
    .map((key) => {
      const [min, max] = effectRanges[key];
      const label = {
        low: "Bass",
        high: "Treble",
        compression: "Compression",
        delay: "Delay",
        reverb: "Reverb",
      }[key];
      const value = t.fx?.[key] ?? 0;
      const unit = min === 0 ? "%" : " dB";
      return `<label>${label} <output>${value}${unit}</output><input type="range" min="${min}" max="${max}" value="${value}" data-fx="${key}" data-channel="${id}" data-unit="${unit}" aria-label="${name} ${label}"></label>`;
    })
    .join("");
  return `<meter class="track-meter" style="width:100%" data-channel="${id}" aria-label="${name} peak" high=".9" optimum=".4" value="0"></meter><details class="track-fx" data-channel="${id}" ${expanded.has(t.id) ? "open" : ""}><summary>Effects</summary>${knobs}</details>`;
}

const loading = new Map<string, Promise<void>>();
export async function prepareAudio(p: Project, db?: ProjectStore) {
  // Retain only this project’s decoded clips. Deleted clips can be reloaded on undo/play.
  const ids = new Set(
    p.tracks.flatMap((t) =>
      t.clips.flatMap((c) => (c.kind === "audio" ? [c.audioId] : [])),
    ),
  );
  for (const id of samples.keys()) if (!ids.has(id)) samples.delete(id);
  const audible = new Set(audibleTracks(p.tracks));
  let missing = 0;
  for (const track of p.tracks)
    for (const c of track.clips) {
      if (c.kind !== "audio" || samples.has(c.audioId)) continue;
      let task = loading.get(c.audioId);
      if (!task) {
        task = (async () => {
          const audio = await db?.getAudio(c.audioId);
          if (audio) samples.set(c.audioId, await decode(audio.data));
        })().finally(() => loading.delete(c.audioId));
        loading.set(c.audioId, task);
      }
      await task;
      if (!samples.has(c.audioId) && audible.has(track)) missing++;
    }
  if (missing)
    throw Error(
      "Missing local recordings. Mute their tracks to play the rest, or import the audio files.",
    );
}

const waveCache = new WeakMap<AudioBuffer, Map<string, string>>();
export function waveform(c: AudioClip, project: Project) {
  const audio = samples.get(c.audioId);
  if (!audio) return "<small>Local audio unavailable</small>";
  const cache = waveCache.get(audio) ?? new Map<string, string>();
  const key = [
    c.offsetSeconds,
    c.startTick,
    c.lengthTicks,
    JSON.stringify(project.tempoMap),
  ].join(":");
  if (cache.has(key)) return cache.get(key)!;
  const data = audio.getChannelData(0);
  const tempo = new TempoMap(project.tempoMap);
  const sampleAt = (x: number) =>
    Math.floor(
      audio.sampleRate *
        (c.offsetSeconds +
          tempo.secondsBetween(
            c.startTick,
            c.startTick + (x * c.lengthTicks) / 180,
          )),
    );
  let lines = "";
  for (let x = 0; x < 180; x++) {
    let peak = 0;
    const end = Math.min(data.length, sampleAt(x + 1));
    for (let i = sampleAt(x); i < end; i++)
      peak = Math.max(peak, Math.abs(data[i]));
    const h = Math.min(12, Math.round(12 * Math.sqrt(peak)));
    lines += "M" + x + " " + (12 - h) + "V" + (12 + h);
  }
  const svg = `<svg class="waveform" viewBox="0 0 180 24" width="100%" height="24" preserveAspectRatio="none" aria-hidden="true"><path stroke="currentColor" d="${lines}"/></svg>`;
  if (cache.size >= 32) cache.clear();
  cache.set(key, svg);
  waveCache.set(audio, cache);
  return svg;
}

export function takeTrack(
  p: Project,
  startTick: number,
  seconds: number,
  name: string,
  audioId: string,
): Track {
  const tempo = new TempoMap(p.tempoMap);
  const lengthTicks = Math.max(
    1,
    Math.round(
      tempo.secondsToTick(tempo.tickToSeconds(startTick) + seconds) - startTick,
    ),
  );
  return {
    id: crypto.randomUUID(),
    kind: "audio",
    instrument: "audio",
    name: name.slice(0, 200),
    gainDb: 0,
    pan: 0,
    mute: false,
    solo: false,
    color: "#f19b93",
    clips: [
      {
        kind: "audio",
        id: crypto.randomUUID(),
        audioId,
        offsetSeconds: 0,
        startTick,
        lengthTicks,
      },
    ],
  };
}

async function addTake(
  host: Host,
  p: Project,
  tick: number,
  data: ArrayBuffer,
  mime: string,
  name: string,
) {
  if (!host.db) throw Error("Local audio storage is unavailable.");
  if (p.tracks.length >= LIMITS.tracks) throw Error("Track limit reached.");
  const buffer = await decode(data.slice(0));
  if (buffer.duration > 600.01) throw Error("Choose a file under ten minutes.");
  const id = crypto.randomUUID();
  const track = takeTrack(p, tick, buffer.duration, name, id);
  if (host.project() !== p)
    throw Error("Project changed during import. Please try again.");
  await host.db.putAudio(id, data, mime);
  if (host.project() !== p)
    throw Error("Project changed during import. Please try again.");
  samples.set(id, buffer);
  host.change((song) => song.tracks.push(track), "Added " + name);
  host.select(track.id, track.clips[0].id);
  host.seek(tick);
  host.render();
  host.status(
    "Added " + name + " · Compare with Solo or Mute, then save the project.",
  );
}

function saveFile(name: string, data: ArrayBuffer) {
  const url = URL.createObjectURL(new Blob([data], { type: "audio/wav" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name.replace(/[^\w-]+/g, "-").slice(0, 80) + ".wav";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

async function record(host: Host) {
  if (!host.db) throw Error("Local audio storage is unavailable.");
  if (
    !navigator.mediaDevices?.getUserMedia ||
    typeof AudioWorkletNode === "undefined"
  ) {
    throw Error(
      "Recording needs a browser with microphone access on HTTPS or localhost.",
    );
  }
  const p = host.project();
  if (p.tracks.length >= LIMITS.tracks) throw Error("Track limit reached.");
  const startTick = Math.round(host.tick());
  host.stop();
  host.seek(startTick);
  const dialog = document.createElement("dialog");
  dialog.id = "record-dialog";
  dialog.setAttribute("aria-labelledby", "record-title");
  dialog.innerHTML = `<h2 id="record-title">Record a take</h2>
    <p>Use headphones. Choose a microphone or guitar interface. Each take adds a local track.</p>
    <label>Input <select id="input-device"><option value="">System default</option></select></label>
    <p role="status" id="record-state">Up to 10 minutes · Mono input</p>
    <meter style="width:100%" id="input-level" aria-label="Input level" value="0" high=".9" optimum=".4"></meter>
    <div class="inline"><button id="start-take" class="primary">Start recording</button>
    <button id="end-take" disabled>Keep take</button><button id="discard-take">Cancel</button></div>`;
  document.body.append(dialog);
  dialog.showModal();
  const device = element<HTMLSelectElement>("input-device");
  const state = element("record-state");
  const meter = element<HTMLMeterElement>("input-level");
  const start = element<HTMLButtonElement>("start-take");
  const end = element<HTMLButtonElement>("end-take");
  const discard = element<HTMLButtonElement>("discard-take");
  const chunks: Float32Array[] = [];
  let context: AudioContext | undefined;
  let stream: MediaStream | undefined;
  let backing: Transport | undefined;
  let worklet: AudioWorkletNode | undefined;
  let timer: number | undefined;
  let complete = false;
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    clearInterval(timer);
    stream?.getTracks().forEach((t) => t.stop());
    backing?.dispose();
    worklet?.disconnect();
    worklet?.port.close();
    if (context) void context.close();
    element("record").setAttribute("aria-pressed", "false");
  };
  const close = () => {
    if (complete) return;
    complete = true;
    release();
    window.removeEventListener("pagehide", close);
    dialog.close();
    dialog.remove();
  };
  const fail = (error: unknown) => {
    close();
    host.status(error instanceof Error ? error.message : String(error), true);
  };
  discard.onclick = () => {
    if (chunks.length && !confirm("Discard this unsaved take?")) return;
    close();
    host.status("Recording cancelled.");
  };
  dialog.oncancel = (event) => {
    event.preventDefault();
    discard.click();
  };
  window.addEventListener("pagehide", close, { once: true });
  void navigator.mediaDevices
    .enumerateDevices()
    .then((devices) => {
      for (const d of devices)
        if (d.kind === "audioinput" && d.deviceId && d.deviceId !== "default") {
          device.add(
            new Option(d.label || "Input " + device.length, d.deviceId),
          );
        }
    })
    .catch(() => {
      /* A default device can still be requested. */
    });

  async function begin() {
    start.disabled = device.disabled = true;
    state.textContent = "Waiting for microphone access…";
    const ctx = (context = new AudioContext({ latencyHint: "interactive" }));
    const sink = new WebAudioSink(ctx);
    await sink.resume();
    if (complete) return;
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        ...(device.value ? { deviceId: { exact: device.value } } : {}),
        channelCount: 1,
        echoCancellation: false,
        autoGainControl: false,
        noiseSuppression: false,
      },
    });
    if (complete) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    stream.getAudioTracks()[0].onended = () =>
      fail(Error("Audio input disconnected."));
    await Promise.all([
      prepareAudio(p, host.db),
      ctx.audioWorklet.addModule(
        new URL("../audio/capture.js", import.meta.url),
      ),
    ]);
    if (complete) return;
    const node = (worklet = new AudioWorkletNode(ctx, "pocket-capture", {
      channelCount: 1,
      channelCountMode: "explicit",
    }));
    node.onprocessorerror = () =>
      fail(Error("Audio processor stopped unexpectedly."));
    ctx.createMediaStreamSource(stream).connect(node).connect(ctx.destination);
    const tempo = new TempoMap(p.tempoMap),
      signature = new MeterMap(p.timeSignatures);
    const sig = signature.signatureAt(startTick);
    const beat = (beatTicks(sig) * 60) / (tempo.bpmAt(startTick) * p.ppq);
    const beats = element<HTMLInputElement>("count-in").checked
      ? sig.numerator
      : 0;
    const lead = 0.15 + beats * beat;
    backing = new Transport({
      clock: () => ctx.currentTime,
      sink,
      tempoMap: tempo,
      meterMap: signature,
      provider: projectEventProvider(p),
      startLatencySeconds: lead,
    });
    backing.setMetronome(host.click());
    backing.seek(startTick);
    const at = ctx.currentTime + lead;
    backing.play();
    for (let i = 0; i < beats; i++)
      sink.schedule(
        { kind: "click", tick: 0, accent: i === 0 },
        at - (beats - i) * beat,
        0.05,
      );
    element("record").setAttribute("aria-pressed", "true");
    node.port.onmessage = ({ data }) => {
      if (complete) return;
      if (data === "end") {
        end.disabled = discard.disabled = true;
        state.textContent = "Saving local take…";
        release();
        const pcm = new Float32Array(
          chunks.reduce((n, chunk) => n + chunk.length, 0),
        );
        let at = 0;
        for (const chunk of chunks) {
          pcm.set(chunk, at);
          at += chunk.length;
        }
        if (!pcm.length) {
          close();
          host.status("Take is empty.");
          return;
        }
        const name =
          "Take " + (p.tracks.filter((t) => t.kind === "audio").length + 1);
        const wav = encodeWav([pcm], ctx.sampleRate);
        void addTake(host, p, startTick, wav, "audio/wav", name)
          .then(close)
          .catch((error) => {
            state.textContent =
              "Local save failed. Download your take before closing. " +
              String(error);
            discard.disabled = false;
            start.disabled = false;
            start.textContent = "Download take";
            start.onclick = () => saveFile(name, wav);
            start.focus();
          });
        return;
      }
      chunks.push(data);
      if (chunks.length === 1) {
        end.disabled = false;
        end.focus();
      }
      let peak = 0;
      for (const v of data) peak = Math.max(peak, Math.abs(v));
      meter.value = peak;
    };
    node.port.postMessage(at);
    end.onclick = () => {
      end.disabled = true;
      node.port.postMessage("end");
    };
    discard.textContent = "Discard";
    timer = window.setInterval(() => {
      const elapsed = ctx.currentTime - at;
      const label =
        elapsed < 0
          ? beats
            ? "Count in · " + Math.min(beats, Math.ceil(-elapsed / beat))
            : "Ready"
          : "Recording · " +
            Math.floor(elapsed / 60) +
            ":" +
            String(Math.floor(elapsed % 60)).padStart(2, "0");
      if (state.textContent !== label) state.textContent = label;
    }, 60);
  }
  start.onclick = () => {
    void begin().catch(fail);
  };
}

export function setupRecording(host: Host) {
  const fail = (err: unknown) =>
    host.status(err instanceof Error ? err.message : String(err), true);
  element("record").addEventListener("click", () => {
    void record(host).catch(fail);
  });
  element("audio-import").addEventListener("click", () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "audio/*";
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;
      if (file.size > 120 * 1024 * 1024)
        return host.status("Choose audio smaller than 120 MB.", true);
      const p = host.project(),
        at = Math.round(host.tick());
      host.stop();
      host.status("Decoding audio…");
      void file
        .arrayBuffer()
        .then((data) =>
          addTake(host, p, at, data, file.type, file.name.trim() || "Audio"),
        )
        .catch(fail);
    };
    input.click();
  });
  const button = element<HTMLButtonElement>("wav-export");
  button.addEventListener("click", async () => {
    const p = host.project();
    button.disabled = true;
    try {
      host.status("Rendering stereo WAV…");
      await prepareAudio(p, host.db);
      saveFile(p.name, await mixdown(p));
      host.status("Exported 44.1 kHz stereo WAV.");
    } catch (e) {
      fail(e);
    } finally {
      button.disabled = false;
    }
  });
  document.addEventListener(
    "toggle",
    (event) => {
      const node = event.target;
      if (
        node instanceof HTMLDetailsElement &&
        node.matches(".track-fx[data-channel]")
      ) {
        const id = node.dataset.channel!;
        if (node.open) expanded.add(id);
        else expanded.delete(id);
      }
    },
    true,
  );
  document.addEventListener("input", (event) => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || !input.dataset.fx) return;
    const output = input.parentElement?.querySelector("output");
    if (output) output.textContent = input.value + input.dataset.unit;
  });
  document.addEventListener("change", (event) => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || !input.dataset.fx) return;
    const key = input.dataset.fx as keyof Effects;
    if (!effects.includes(key)) return;
    try {
      host.change((p) => {
        const t = p.tracks.find((t) => t.id === input.dataset.channel);
        if (t) t.fx = { ...t.fx, [key]: Number(input.value) };
      }, "Adjusted effects");
      for (const next of document.querySelectorAll<HTMLInputElement>(
        "input[data-fx]",
      )) {
        if (
          next.dataset.channel === input.dataset.channel &&
          next.dataset.fx === key
        )
          next.focus({ preventScroll: true });
      }
    } catch (e) {
      fail(e);
    }
  });
  window.setInterval(() => {
    const sink = host.sink();
    if (!sink || document.hidden) return;
    for (const meter of document.querySelectorAll<HTMLMeterElement>(
      ".track-meter",
    )) {
      const value = Math.min(1, sink.level(meter.dataset.channel!));
      if (meter.value !== value) meter.value = value;
    }
  }, 60);
}
