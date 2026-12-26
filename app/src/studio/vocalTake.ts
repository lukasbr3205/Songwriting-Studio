import type { AudioClip, Project, Track } from "../storage/project.ts";
import { TempoMap } from "../audio/tempo.ts";
import type { VocalSuiteSettings, HarmonyChordSpan } from "../audio/vocalEffectsEngine.ts";
import type { VocalPitchTrace } from "../audio/vocalPitchEngine.ts";

export function vocalSource(track: Track, id: string) {
  const clips = track.clips.filter((c): c is AudioClip => c.kind === "audio" && !c.discarded);
  return clips.find(c => c.id === id) ?? clips.find(c => !c.hidden) ?? clips[0];
}

/** The viewport and render share one crop. Never transfer a cached source buffer to a worker. */
export function cropVocal(clip: AudioClip, buffer: Pick<AudioBuffer, "sampleRate" | "length" | "numberOfChannels" | "getChannelData">, tempo: TempoMap) {
  const rate = buffer.sampleRate;
  const start = Math.round(clip.offsetSeconds * rate);
  const length = Math.min(buffer.length - start,
    Math.round(tempo.secondsBetween(clip.startTick, clip.startTick + clip.lengthTicks) * rate));
  if (length < 1) throw Error("The selection starts past the available audio.");
  if (length > rate * 120) throw Error("Split this clip into phrases of two minutes or less for vocal processing.");
  const mono = new Float32Array(length);
  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    const data = buffer.getChannelData(ch);
    for (let i = 0; i < length; i++) mono[i] += data[start + i] / buffer.numberOfChannels;
  }
  return mono;
}

export function vocalSendLevel(db: number) {
  return db <= -60 ? 0 : Math.min(100, 100 * 10 ** (db / 20));
}

export function vocalSends(settings: VocalSuiteSettings): Track["sends"] {
  return [
    { target: "room", level: vocalSendLevel(settings.reverbSendDb) },
    { target: "delay", level: vocalSendLevel(settings.delaySendDb) },
  ];
}

export type VocalJob = {
  action: "analyze" | "lead" | "harmony";
  mono: Float32Array;
  sampleRate: number;
  settings: VocalSuiteSettings;
  song: Pick<Project, "tempoMap" | "key" | "mode">;
  chords: import("../storage/project.ts").ChordClip[];
  spans: HarmonyChordSpan[];
  startTick: number;
};
export interface VocalResult {
  trace: VocalPitchTrace;
  channels?: Float32Array[];
  summary?: string;
  error?: string;
}

export function runVocalJob(job: VocalJob, signal: AbortSignal): Promise<VocalResult> {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const worker = new Worker(new URL("./vocalWorker.js", import.meta.url), { type: "module" });
    const finish = () => {
      worker.terminate();
      signal.removeEventListener("abort", abort);
    };
    function abort() { finish(); reject(signal.reason); }
    signal.addEventListener("abort", abort, { once: true });
    worker.onmessage = ({ data }: MessageEvent<VocalResult>) => {
      finish();
      if (data.error) reject(Error(data.error));
      else resolve(data);
    };
    worker.onerror = (event) => { finish(); reject(Error(event.message || "Vocal processing unavailable.")); };
    try { worker.postMessage(job, [job.mono.buffer]); }
    catch (err) { finish(); reject(err); }
  });
}
