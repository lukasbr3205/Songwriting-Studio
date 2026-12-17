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
import { impulse } from "../audio/mix.ts";
import { TempoMap, MeterMap } from "../audio/tempo.ts";
import { Transport } from "../audio/transport.ts";
import { audibleTracks, projectEventProvider } from "../audio/events.ts";
import { mixdown, encodeWav } from "../audio/wav.ts";
import {
  FX_PRESETS,
  FX_PRESET_LABELS,
  buildPluginChain,
  type FxPresetId,
} from "../audio/plugins.ts";
import {
  LiveInputSession,
  listAudioInputs,
  type InputMode,
  type MonitorMode,
} from "../audio/liveInput.ts";
import { detectPitch } from "../audio/tuner.ts";
import { trimLatencyOffset } from "./dawTools.ts";
import { renderPluginRack, applyPresetToTrack } from "./pluginRack.ts";
import { PRO_FX_PRESETS } from "./ampRackUi.ts";
import { savedTones } from "./toneBoard.ts";

interface Host {
  project(): Project;
  db?: ProjectStore;
  tick(): number;
  click(): boolean;
  stop(): void;
  seek(tick: number): void;
  change(fn: (project: Project) => void, message: string): void;
  select(trackId: string, clipId: string): void;
  selectedTrack?: () => Track | undefined;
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

// Scope IDs by bank because some studio and legacy presets share a name.
interface RigBank {
  label: string;
  presets: { id: string; label: string; values: Readonly<Effects> }[];
}
const rigBanks: RigBank[] = [
  {
    label: "Live essentials",
    presets: (Object.keys(FX_PRESETS) as FxPresetId[]).map((id) => ({
      id, label: FX_PRESET_LABELS[id], values: FX_PRESETS[id],
    })),
  },
  {
    label: "Studio FX Rack",
    presets: PRO_FX_PRESETS.map(({ id, label, values }) => ({
      id: "rack:" + id, label, values,
    })),
  },
];

// Take one snapshot per session so the kept take uses the same FX as monitoring,
// even when a saved tone is edited in another tab while recording.
export function liveToneBanks(track?: Track): RigBank[] {
  const banks: RigBank[] = [];
  if (track?.fx && Object.keys(track.fx).length) {
    banks.push({
      label: "Selected track",
      presets: [{ id: "track:" + track.id, label: track.name + " · Track FX", values: { ...track.fx } }],
    });
  }
  const saved = savedTones();
  if (saved.length) {
    banks.push({
      label: "Saved rigs",
      presets: saved.map(({ id, name, fx }) => ({ id: "saved:" + id, label: name, values: { ...fx } })),
    });
  }
  return [...banks, ...rigBanks];
}

export function monitorEffects(
  mode: MonitorMode,
  preset: string,
  banks: readonly RigBank[] = rigBanks,
): Effects | undefined {
  if (mode !== "fx") return undefined;
  for (const bank of banks) {
    const match = bank.presets.find((p) => p.id === preset);
    if (match) return { ...match.values };
  }
  return undefined;
}

interface RigPrefs {
  deviceId: string;
  mode: InputMode;
  gainDb: number;
  monitor: MonitorMode;
  preset: string;
  countInBars: number;
  latencyMs: number;
  overdub: boolean;
}

const rigPrefs: RigPrefs = {
  deviceId: "",
  mode: "instrument",
  gainDb: 0,
  monitor: "off",
  preset: "clean-guitar",
  countInBars: 1,
  latencyMs: 0,
  overdub: false,
};

export function mixControls(t: Track) {
  return renderPluginRack(t, expanded);
}

const loading = new Map<string, Promise<void>>();
export async function prepareAudio(p: Project, db?: ProjectStore, retainOthers = false) {
  // Retain only this project’s decoded clips. Deleted clips can be reloaded on undo/play.
  const ids = new Set(
    p.tracks.flatMap((t) =>
      t.clips.flatMap((c) => (c.kind === "audio" ? [c.audioId] : [])),
    ),
  );
  if (!retainOthers) for (const id of samples.keys()) if (!ids.has(id)) samples.delete(id);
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

function makeAudioClip(
  p: Project,
  startTick: number,
  seconds: number,
  audioId: string,
): AudioClip {
  const tempo = new TempoMap(p.tempoMap);
  const lengthTicks = Math.max(
    1,
    Math.round(
      tempo.secondsToTick(tempo.tickToSeconds(startTick) + Math.max(0, seconds)) -
        startTick,
    ),
  );
  return {
    kind: "audio",
    id: crypto.randomUUID(),
    audioId,
    offsetSeconds: 0,
    startTick,
    lengthTicks,
  };
}

export function takeTrack(
  p: Project,
  startTick: number,
  seconds: number,
  name: string,
  audioId: string,
  fx?: Effects,
): Track {
  const clip = makeAudioClip(p, startTick, seconds, audioId);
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
    ...(fx && Object.keys(fx).length ? { fx } : {}),
    clips: [clip],
  };
}

function canOverdubOnTrack(
  track: Track,
  startTick: number,
  lengthTicks: number,
): boolean {
  if (track.kind !== "audio" || track.clips.length >= LIMITS.clipsPerTrack) {
    return false;
  }
  const endTick = startTick + lengthTicks;
  return !track.clips.some(
    (c) => c.startTick < endTick && startTick < c.startTick + c.lengthTicks,
  );
}

async function addTake(
  host: Host,
  p: Project,
  tick: number,
  data: ArrayBuffer,
  mime: string,
  name: string,
  opts?: { targetTrackId?: string; fx?: Effects },
) {
  if (!host.db) throw Error("Local audio storage is unavailable.");
  const buffer = await decode(data.slice(0));
  if (buffer.duration > 600.01) throw Error("Choose a file under ten minutes.");
  const id = crypto.randomUUID();
  const clip = makeAudioClip(p, tick, buffer.duration, id);
  const target = opts?.targetTrackId
    ? p.tracks.find((t) => t.id === opts.targetTrackId)
    : undefined;
  const overdub = Boolean(
    target && canOverdubOnTrack(target, clip.startTick, clip.lengthTicks),
  );
  if (!overdub && p.tracks.length >= LIMITS.tracks) {
    throw Error("Track limit reached.");
  }
  if (host.project() !== p)
    throw Error("Project changed during import. Please try again.");
  await host.db.putAudio(id, data, mime);
  if (host.project() !== p)
    throw Error("Project changed during import. Please try again.");
  samples.set(id, buffer);

  if (overdub && target) {
    host.change((song) => {
      const liveTarget = song.tracks.find(
        (t) => t.id === target.id && t.kind === "audio",
      );
      if (
        liveTarget &&
        canOverdubOnTrack(liveTarget, clip.startTick, clip.lengthTicks)
      ) {
        liveTarget.clips.push(clip);
        liveTarget.clips.sort((a, b) => a.startTick - b.startTick);
      } else {
        song.tracks.push(takeTrack(song, tick, buffer.duration, name, id, opts?.fx));
      }
    }, "Recorded onto " + target.name);
    host.select(target.id, clip.id);
    host.seek(tick);
    host.render();
    host.status(
      "Recorded onto " +
        target.name +
        " · Compare with Solo or Mute, then save the project.",
    );
    return;
  }

  const track = takeTrack(p, tick, buffer.duration, name, id, opts?.fx);
  host.change((song) => song.tracks.push(track), "Added " + name);
  host.select(track.id, track.clips[0].id);
  host.seek(tick);
  host.render();
  const overlapNote =
    opts?.targetTrackId && target
      ? " (placed on new track to avoid overlap)"
      : "";
  host.status(
    "Added " +
      name +
      overlapNote +
      " · Compare with Solo or Mute, then save the project.",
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
  const selectedTrack = host.selectedTrack?.();
  const canSelectOverdub = Boolean(selectedTrack && selectedTrack.kind === "audio");
  if (!canSelectOverdub && p.tracks.length >= LIMITS.tracks) {
    throw Error("Track limit reached.");
  }

  const countInEl = document.getElementById("count-in") as HTMLInputElement | null;
  if (countInEl) rigPrefs.countInBars = countInEl.checked ? rigPrefs.countInBars || 1 : 0;
  rigPrefs.monitor = "off";

  const startTick = Math.round(host.tick());
  host.stop();
  host.seek(startTick);

  const banks = liveToneBanks(selectedTrack);
  if (!banks.some(bank => bank.presets.some(tone => tone.id === rigPrefs.preset))) {
    rigPrefs.preset = "clean-guitar";
  }
  const presetOptions = banks.map(({ label, presets }) =>
    `<optgroup label="${escape(label)}">` +
    presets.map(({ id, label }) =>
      `<option value="${escape(id)}"${rigPrefs.preset === id ? " selected" : ""}>${escape(label)}</option>`,
    ).join("") + "</optgroup>",
  ).join("");

  const dialog = document.createElement("dialog");
  dialog.id = "record-dialog";
  dialog.className = "live-rig-dialog";
  dialog.setAttribute("aria-labelledby", "record-title");
  dialog.innerHTML = `<div class="live-rig">
    <div class="live-rig-header">
      <div class="live-rig-title">
        <h2 id="record-title">Live Guitar &amp; Mic Rig</h2>
        <span class="rig-status-pill" id="record-state" role="status">Connecting input…</span>
      </div>
      <button type="button" class="close" id="rig-close-x" aria-label="Close">×</button>
    </div>

    <div class="live-rig-grid">
      <section class="tuner-card" id="rig-tuner-card" aria-label="Chromatic tuner">
        <div class="tuner-header">
          <span class="tuner-string-pill" id="tuner-string">Play a string</span>
          <span class="tuner-freq" id="tuner-freq">--.- Hz</span>
        </div>
        <div class="tuner-note-row">
          <span class="tuner-note" id="tuner-note">--</span>
          <span class="tuner-cents" id="tuner-cents">0¢</span>
        </div>
        <div class="tuner-gauge" aria-hidden="true">
          <div class="tuner-track">
            <div class="tuner-center-zone"></div>
            <div class="tuner-needle" id="tuner-needle" style="--cents-pct:50%"></div>
          </div>
          <div class="tuner-scale"><span>-50¢</span><span>0</span><span>+50¢</span></div>
        </div>
      </section>

      <section class="rig-controls" aria-label="Input and monitoring controls">
        <div class="input-meter-wrap">
          <div class="input-meter-head">
            <span class="rig-field-label">Input Level</span>
            <button type="button" class="clip-led" id="rig-clip-led" title="Click to clear clip indicator">CLIP</button>
          </div>
          <div class="input-meter-row">
            <div class="input-meter-bar" aria-hidden="true">
              <div class="input-meter-rms" id="rig-meter-rms" style="--rms:0%"></div>
              <div class="input-meter-peak" id="rig-meter-peak" style="--peak:0%"></div>
            </div>
            <meter hidden id="input-level" aria-label="Input level" value="0" high=".9" optimum=".4"></meter>
          </div>
        </div>

        <div class="rig-device-row">
          <label class="rig-field">
            <span class="rig-field-label">Audio Interface / Mic</span>
            <select id="input-device" class="rig-device-select"><option value="">System default</option></select>
          </label>
        </div>

        <div class="rig-routing-row">
          <div class="rig-field">
            <span class="rig-field-label">Input Mode</span>
            <div class="rig-mode-pills" role="group" aria-label="Input mode">
              <button type="button" class="rig-mode-btn" data-rig-mode="instrument" aria-pressed="${rigPrefs.mode === "instrument"}">Guitar (Hi-Z)</button>
              <button type="button" class="rig-mode-btn" data-rig-mode="microphone" aria-pressed="${rigPrefs.mode === "microphone"}">Mic</button>
            </div>
          </div>
          <div class="rig-field">
            <span class="rig-field-label">Monitor (Use Headphones)</span>
            <div class="rig-monitor-seg" role="group" aria-label="Direct monitor">
              <button type="button" class="rig-seg-btn" data-rig-mon="off" aria-pressed="true">Off</button>
              <button type="button" class="rig-seg-btn" data-rig-mon="dry" aria-pressed="false">Dry</button>
              <button type="button" class="rig-seg-btn" data-rig-mon="fx" aria-pressed="false">Live FX</button>
            </div>
          </div>
        </div>

        <div class="rig-routing-row">
          <label class="rig-field">
            <span class="rig-field-label">Live Tone Preset</span>
            <select id="rig-preset" class="rig-device-select" aria-describedby="rig-tone-help">${presetOptions}</select>
          </label>
          <label class="rig-field">
            <span class="rig-field-label">Count-in</span>
            <select id="rig-count-in" class="rig-device-select">
              <option value="0" ${rigPrefs.countInBars === 0 ? "selected" : ""}>Off</option>
              <option value="1" ${rigPrefs.countInBars === 1 ? "selected" : ""}>1 bar</option>
              <option value="2" ${rigPrefs.countInBars === 2 ? "selected" : ""}>2 bars</option>
            </select>
          </label>
        </div>

        <small id="rig-tone-help">Save a rig in Amps &amp; Pedals to use it here. Live FX applies your choice to new tracks. Audio stays dry and overdubs keep their track’s effects.</small>
        <div class="rig-sliders">
          <label class="rig-slider-row">
            <span class="rig-slider-top"><span>Input Gain</span><output class="rig-readout" id="rig-gain-out">${rigPrefs.gainDb >= 0 ? "+" : ""}${rigPrefs.gainDb} dB</output></span>
            <input type="range" id="rig-gain" min="-12" max="24" step="1" value="${rigPrefs.gainDb}" />
          </label>
          <label class="rig-slider-row">
            <span class="rig-slider-top"><span>Latency Trim</span><output class="rig-readout" id="rig-lat-out">${rigPrefs.latencyMs} ms</output></span>
            <input type="range" id="rig-latency" min="0" max="250" step="1" value="${rigPrefs.latencyMs}" />
          </label>
        </div>

        <label class="rig-overdub-row">
          <input type="checkbox" id="rig-overdub" ${canSelectOverdub && rigPrefs.overdub ? "checked" : ""} ${canSelectOverdub ? "" : "disabled"} />
          <span>${canSelectOverdub ? `Overdub on "${escape(selectedTrack!.name)}"` : "Records onto a new Audio track"}</span>
        </label>
      </section>
    </div>

    <div class="rig-take-bar">
      <button type="button" id="start-take" class="rig-btn-record primary" disabled>Record</button>
      <button type="button" id="end-take" class="rig-btn-keep" disabled>Keep take</button>
      <button type="button" id="retake-take" class="rig-btn-retake" disabled>Retake</button>
      <button type="button" id="discard-take" class="rig-btn-stop">Close</button>
    </div>
  </div>`;

  document.body.append(dialog);
  dialog.showModal();

  const device = element<HTMLSelectElement>("input-device");
  const state = element("record-state");
  const meter = element<HTMLMeterElement>("input-level");
  const meterRms = element("rig-meter-rms");
  const meterPeak = element("rig-meter-peak");
  const clipLed = element<HTMLButtonElement>("rig-clip-led");
  const tunerCard = element("rig-tuner-card");
  const tunerNote = element("tuner-note");
  const tunerCents = element("tuner-cents");
  const tunerFreq = element("tuner-freq");
  const tunerString = element("tuner-string");
  const tunerNeedle = element("tuner-needle");
  const presetSelect = element<HTMLSelectElement>("rig-preset");
  const countInSelect = element<HTMLSelectElement>("rig-count-in");
  const gainInput = element<HTMLInputElement>("rig-gain");
  const gainOut = element("rig-gain-out");
  const latencyInput = element<HTMLInputElement>("rig-latency");
  const latencyOut = element("rig-lat-out");
  const overdubInput = element<HTMLInputElement>("rig-overdub");
  const start = element<HTMLButtonElement>("start-take");
  const end = element<HTMLButtonElement>("end-take");
  const retake = element<HTMLButtonElement>("retake-take");
  const discard = element<HTMLButtonElement>("discard-take");
  const closeX = element<HTMLButtonElement>("rig-close-x");

  const chunks: Float32Array[] = [];
  let session: LiveInputSession | undefined;
  let sink: WebAudioSink | undefined;
  let backing: Transport | undefined;
  let worklet: AudioWorkletNode | undefined;
  let workletLoaded = false;
  let timer: number | undefined;
  let tunerRaf: number | undefined;
  let clipTimer: number | undefined;
  let recording = false;
  let complete = false;
  let released = false;

  const setStatus = (text: string, mode: "live" | "recording" | "idle" = "idle") => {
    state.textContent = text;
    state.classList.toggle("is-live", mode === "live");
    state.classList.toggle("is-recording", mode === "recording");
  };

  const populateDevices = async (current: LiveInputSession) => {
    const list = await listAudioInputs();
    if (current !== session) return;
    const prev = rigPrefs.deviceId || device.value;
    device.innerHTML = `<option value="">System default</option>`;
    for (const d of list) {
      if (d.deviceId && d.deviceId !== "default") {
        device.add(new Option(d.label, d.deviceId));
      }
    }
    if (prev && [...device.options].some((o) => o.value === prev)) {
      device.value = prev;
    }
  };

  const stopTake = () => {
    recording = false;
    if (timer !== undefined) {
      clearInterval(timer);
      timer = undefined;
    }
    backing?.dispose();
    backing = undefined;
    if (worklet) {
      worklet.port.onmessage = null;
      worklet.onprocessorerror = null;
      try {
        session?.getInputNode()?.disconnect(worklet);
        worklet.disconnect();
        worklet.port.close();
      } catch {
        /* ignore disconnect race */
      }
      worklet = undefined;
    }
    chunks.length = 0;
    const recBtn = document.getElementById("record");
    recBtn?.setAttribute("aria-pressed", "false");
    recBtn?.classList.remove("is-recording");
    start.classList.remove("is-recording");
    start.setAttribute("aria-pressed", "false");
    start.disabled = !Boolean(session?.getInputNode());
    end.disabled = true;
    retake.disabled = true;
    device.disabled = false;
    discard.textContent = "Close";
  };

  const releaseAll = () => {
    if (released) return;
    released = true;
    stopTake();
    if (tunerRaf !== undefined) {
      cancelAnimationFrame(tunerRaf);
      tunerRaf = undefined;
    }
    if (clipTimer !== undefined) {
      clearTimeout(clipTimer);
      clipTimer = undefined;
    }
    session?.close();
    session = undefined;
    sink = undefined;
  };

  const close = () => {
    if (complete) return;
    complete = true;
    releaseAll();
    window.removeEventListener("pagehide", close);
    dialog.close();
    dialog.remove();
  };

  const fail = (error: unknown) => {
    if (complete) return;
    close();
    host.status(error instanceof Error ? error.message : String(error), true);
  };

  const activeFx = () => monitorEffects(rigPrefs.monitor, rigPrefs.preset, banks);

  const openPreview = async () => {
    if (complete || released || recording) return false;
    start.disabled = true;
    setStatus("Connecting input…");
    session?.close();
    sink = undefined;
    workletLoaded = false;
    const current = new LiveInputSession({
      onInputEnded: () => {
        if (current !== session) return;
        if (recording && worklet) {
          end.disabled = retake.disabled = true;
          worklet.port.postMessage("end");
          host.status("Input disconnected. Saving the captured audio.", true);
        } else fail(Error("Audio input disconnected. Reconnect it and reopen the rig."));
      },
      buildFxChain: (ctx, opts) => {
        const input = ctx.createGain();
        const output = ctx.createGain();
        const chain = buildPluginChain(ctx, input, output, { ...opts.fx, limiter: true }, impulse);
        return {
          input,
          output,
          dispose: () => {
            chain.disconnect();
            try { input.disconnect(); } catch {}
            try { output.disconnect(); } catch {}
          },
        };
      },
    });
    session = current;
    try {
      const info = await current.open({
        deviceId: rigPrefs.deviceId || undefined,
        mode: rigPrefs.mode,
        gainDb: rigPrefs.gainDb,
        monitor: "off",
      });
      if (current !== session) return false;
      current.setGainDb(rigPrefs.gainDb);
      current.setMonitor(rigPrefs.monitor, activeFx());
      const ctx = current.getAudioContext();
      if (!ctx) throw Error("Audio input is not ready.");
      sink = new WebAudioSink(ctx);
      await populateDevices(current);
      if (current !== session) return false;
      start.disabled = false;
      setStatus(`Live · ${info.deviceLabel}`, "live");
      return true;
    } catch (error) {
      if (current !== session) return false;
      current.close();
      session = undefined;
      rigPrefs.deviceId = "";
      throw error;
    }
  };

  const startMeterLoop = () => {
    let frameCount = 0;
    const tickLoop = () => {
      if (complete) return;
      if (session && session.getInputNode()) {
        const reading = session.readMeter();
        const peakPct = Math.min(100, Math.round(reading.peak * 100));
        const rmsPct = Math.min(100, Math.round(Math.sqrt(reading.rms) * 100));
        meter.value = Math.min(1, reading.peak);
        meterPeak.style.setProperty("--peak", `${peakPct}%`);
        meterRms.style.setProperty("--rms", `${rmsPct}%`);
        if (reading.clipping) {
          clipLed.classList.add("is-clipping");
          if (clipTimer !== undefined) clearTimeout(clipTimer);
          clipTimer = window.setTimeout(
            () => clipLed.classList.remove("is-clipping"),
            1500,
          );
        }
        // Run YIN chromatic tuner at ~20 fps to stay lightweight
        if (frameCount++ % 3 === 0) {
          const ctx = session.getAudioContext();
          const pitch = ctx ? detectPitch(reading.samples, ctx.sampleRate) : null;
          if (pitch) {
            const inTune = Math.abs(pitch.cents) <= 5;
            const pct = Math.max(0, Math.min(100, 50 + pitch.cents));
            tunerCard.classList.toggle("in-tune", inTune);
            tunerNote.innerHTML = `${escape(pitch.note)}<span class="tuner-octave">${pitch.octave}</span>`;
            const sign = pitch.cents > 0 ? "+" : "";
            tunerCents.textContent = `${sign}${pitch.cents}¢`;
            tunerCents.classList.toggle("in-tune", inTune);
            tunerCents.classList.toggle("is-flat", pitch.cents < -5);
            tunerCents.classList.toggle("is-sharp", pitch.cents > 5);
            tunerFreq.textContent = `${pitch.frequency.toFixed(1)} Hz`;
            tunerNeedle.style.setProperty("--cents-pct", `${pct}%`);
            tunerString.textContent = pitch.closestString
              ? `${pitch.closestString.name} string`
              : "Chromatic";
          } else {
            tunerCard.classList.remove("in-tune");
          }
        }
      }
      tunerRaf = requestAnimationFrame(tickLoop);
    };
    tunerRaf = requestAnimationFrame(tickLoop);
  };

  clipLed.onclick = () => clipLed.classList.remove("is-clipping");

  device.onchange = () => {
    rigPrefs.deviceId = device.value;
    if (!recording) void openPreview().catch(fail);
  };

  for (const btn of dialog.querySelectorAll<HTMLButtonElement>("[data-rig-mode]")) {
    btn.onclick = () => {
      if (recording || released) return;
      rigPrefs.mode = btn.dataset.rigMode as InputMode;
      for (const b of dialog.querySelectorAll<HTMLButtonElement>("[data-rig-mode]")) {
        b.setAttribute("aria-pressed", String(b === btn));
      }
      void openPreview().catch(fail);
    };
  }

  for (const btn of dialog.querySelectorAll<HTMLButtonElement>("[data-rig-mon]")) {
    btn.onclick = () => {
      rigPrefs.monitor = btn.dataset.rigMon as MonitorMode;
      for (const b of dialog.querySelectorAll<HTMLButtonElement>("[data-rig-mon]")) {
        b.setAttribute("aria-pressed", String(b === btn));
      }
      session?.setMonitor(rigPrefs.monitor, activeFx());
    };
  }

  presetSelect.onchange = () => {
    rigPrefs.preset = presetSelect.value;
    if (rigPrefs.monitor === "fx") {
      session?.setMonitor("fx", activeFx());
    }
  };

  countInSelect.onchange = () => {
    rigPrefs.countInBars = Math.max(0, Math.min(2, Number(countInSelect.value) || 0));
    if (countInEl) countInEl.checked = rigPrefs.countInBars > 0;
  };

  gainInput.oninput = () => {
    rigPrefs.gainDb = Number(gainInput.value);
    gainOut.textContent = `${rigPrefs.gainDb >= 0 ? "+" : ""}${rigPrefs.gainDb} dB`;
    session?.setGainDb(rigPrefs.gainDb);
  };

  latencyInput.oninput = () => {
    rigPrefs.latencyMs = Number(latencyInput.value);
    latencyOut.textContent = `${rigPrefs.latencyMs} ms`;
  };

  overdubInput.onchange = () => {
    rigPrefs.overdub = overdubInput.checked;
  };

  discard.onclick = () => {
    if (recording && chunks.length && !confirm("Discard this unsaved take?")) return;
    close();
    host.status("Live rig closed.");
  };
  closeX.onclick = () => discard.click();
  dialog.oncancel = (event) => {
    event.preventDefault();
    discard.click();
  };
  window.addEventListener("pagehide", close, { once: true });

  async function beginTake() {
    if (complete || released || recording) return;
    if (!session?.getInputNode() && !(await openPreview())) return;
    const ctx = session?.getAudioContext();
    const inputNode = session?.getInputNode();
    if (!ctx || !inputNode || !sink) throw Error("Audio input is not ready.");
    recording = true;
    chunks.length = 0;
    start.disabled = device.disabled = true;
    retake.disabled = true;
    discard.textContent = "Cancel";
    setStatus("Preparing take…", "recording");

    await sink.resume();
    if (complete) return;
    await prepareAudio(p, host.db);
    if (complete) return;
    if (!workletLoaded) {
      await ctx.audioWorklet.addModule(
        new URL("../audio/capture.js", import.meta.url),
      );
      workletLoaded = true;
    }
    if (complete || !recording) return;

    const node = (worklet = new AudioWorkletNode(ctx, "pocket-capture", {
      channelCount: 1,
      channelCountMode: "explicit",
    }));
    node.onprocessorerror = () =>
      fail(Error("Audio processor stopped unexpectedly."));
    // The capture node taps input gain before the separate monitor effects path.
    inputNode.connect(node);
    node.connect(ctx.destination);

    const tempo = new TempoMap(p.tempoMap);
    const signature = new MeterMap(p.timeSignatures);
    const sig = signature.signatureAt(startTick);
    const beat = (beatTicks(sig) * 60) / (tempo.bpmAt(startTick) * p.ppq);
    const beats = rigPrefs.countInBars * sig.numerator;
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
    for (let i = 0; i < beats; i++) {
      sink.schedule(
        { kind: "click", tick: 0, accent: i % sig.numerator === 0 },
        at - (beats - i) * beat,
        0.05,
      );
    }

    const recBtn = document.getElementById("record");
    recBtn?.setAttribute("aria-pressed", "true");
    recBtn?.classList.add("is-recording");
    start.classList.add("is-recording");
    start.setAttribute("aria-pressed", "true");

    node.port.onmessage = ({ data }) => {
      if (complete || !recording) return;
      if (data === "end") {
        end.disabled = retake.disabled = discard.disabled = true;
        setStatus("Saving local take…", "idle");
        const captured = chunks.slice();
        stopTake();
        const rawPcm = new Float32Array(
          captured.reduce((n, chunk) => n + chunk.length, 0),
        );
        let offset = 0;
        for (const chunk of captured) {
          rawPcm.set(chunk, offset);
          offset += chunk.length;
        }
        const pcm = trimLatencyOffset(rawPcm, ctx.sampleRate, rigPrefs.latencyMs);
        if (!pcm.length) {
          setStatus("Take was empty — ready to try again.", "live");
          discard.disabled = false;
          return;
        }
        const name =
          (rigPrefs.mode === "instrument" ? "Guitar Take " : "Mic Take ") +
          (p.tracks.filter((t) => t.kind === "audio").length + 1);
        const wav = encodeWav([pcm], ctx.sampleRate);
        const targetTrackId =
          canSelectOverdub && overdubInput.checked ? selectedTrack?.id : undefined;
        const trackFx = activeFx();
        releaseAll();
        start.disabled = device.disabled = true;
        void addTake(host, p, startTick, wav, "audio/wav", name, {
          targetTrackId,
          fx: trackFx,
        })
          .then(close)
          .catch((error) => {
            setStatus("Local save failed — download your take.", "idle");
            discard.disabled = false;
            start.disabled = false;
            start.textContent = "Download take";
            start.onclick = () => saveFile(name, wav);
            start.focus();
            host.status(String(error), true);
          });
        return;
      }
      chunks.push(data);
      if (chunks.length === 1) {
        end.disabled = false;
        end.focus();
      }
    };

    node.port.postMessage(at);
    end.onclick = () => {
      end.disabled = true;
      retake.disabled = true;
      node.port.postMessage("end");
    };
    retake.onclick = () => {
      stopTake();
      setStatus("Ready for retake", "live");
      start.focus();
    };
    retake.disabled = false;

    timer = window.setInterval(() => {
      const elapsed = ctx.currentTime - at;
      const label =
        elapsed < 0
          ? beats
            ? "Count-in · " + Math.min(beats, Math.ceil(-elapsed / beat))
            : "Ready…"
          : "● REC " +
            Math.floor(elapsed / 60) +
            ":" +
            String(Math.floor(elapsed % 60)).padStart(2, "0");
      if (state.textContent !== label) state.textContent = label;
    }, 60);
  }

  start.onclick = () => {
    void beginTake().catch(fail);
  };

  startMeterLoop();
  void openPreview().catch((err) => {
    if (complete) return;
    setStatus("Input access needed", "idle");
    host.status(
      err instanceof Error ? err.message : "Allow microphone/interface access to use Live Rig.",
      true,
    );
    start.disabled = false;
  });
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
    const target = event.target;
    if (target instanceof HTMLSelectElement && target.dataset.fxPreset) {
      const channelId = target.dataset.fxPreset;
      const presetKey = target.value;
      try {
        host.change((p) => {
          const t = p.tracks.find((tr) => tr.id === channelId);
          if (t) applyPresetToTrack(t, presetKey);
        }, "Applied FX preset");
      } catch (e) {
        fail(e);
      }
      return;
    }
    if (!(target instanceof HTMLInputElement) || !target.dataset.fx) return;
    const key = target.dataset.fx as keyof Effects;
    if (!effects.includes(key)) return;
    try {
      host.change((p) => {
        const t = p.tracks.find((t) => t.id === target.dataset.channel);
        if (t) t.fx = { ...t.fx, [key]: Number(target.value) };
      }, "Adjusted effects");
      for (const next of document.querySelectorAll<HTMLInputElement>(
        "input[data-fx]",
      )) {
        if (
          next.dataset.channel === target.dataset.channel &&
          next.dataset.fx === key
        )
          next.focus({ preventScroll: true });
      }
    } catch (e) {
      fail(e);
    }
  });
  document.addEventListener("click", (event) => {
    const btn = (event.target as Element | null)?.closest<HTMLButtonElement>(
      "[data-fx-reset]",
    );
    if (!btn) return;
    const channelId = btn.dataset.fxReset!;
    try {
      host.change((p) => {
        const t = p.tracks.find((tr) => tr.id === channelId);
        if (t) applyPresetToTrack(t, "flat");
      }, "Reset track FX");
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
    const masterMeters = document.querySelectorAll<HTMLMeterElement>(
      "#master-meter, [data-master-meter]",
    );
    if (masterMeters.length) {
      const peak = Math.min(1, sink.masterPeak());
      for (const m of masterMeters) {
        if (m.value !== peak) m.value = peak;
      }
    }
  }, 60);
}
