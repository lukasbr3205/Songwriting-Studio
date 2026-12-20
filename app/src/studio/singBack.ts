import { detectPitch } from "../audio/tuner.ts";
import {
  evaluateSingBackReading,
  type FetSingBackHold,
} from "./functionalEarTrainer.ts";

// Keep the microphone silent and local. Abort must also cover the period before
// the browser settles a pending permission request.
export async function listenForPitch(
  context: AudioContext,
  target: number,
  signal: AbortSignal,
  feedback: (message: string) => void,
): Promise<boolean> {
  if (!navigator.mediaDevices?.getUserMedia)
    throw Error("Microphone unavailable");
  await context.resume();
  if (signal.aborted) return false;
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
    },
  });
  let source: MediaStreamAudioSourceNode | undefined;
  let analyser: AnalyserNode | undefined;
  let frame = 0;
  let deadline = 0;
  try {
    if (signal.aborted) return false;
    source = context.createMediaStreamSource(stream);
    const meter = (analyser = context.createAnalyser());
    meter.fftSize = 4096;
    source.connect(meter);
    const samples = new Float32Array(meter.fftSize);
    let hold: FetSingBackHold | undefined;
    return await new Promise<boolean>((resolve, reject) => {
      const finish = () => resolve(false);
      signal.addEventListener("abort", finish, { once: true });
      for (const track of stream.getAudioTracks())
        track.addEventListener("ended", finish, { once: true });
      deadline = window.setTimeout(finish, 15000);
      const read = () => {
        if (signal.aborted) return finish();
        try {
          meter.getFloatTimeDomainData(samples);
          const result = evaluateSingBackReading(
            target,
            detectPitch(samples, context.sampleRate),
            context.currentTime,
            hold,
          );
          hold = result.hold;
          feedback(result.message);
          if (result.status === "matched") return resolve(true);
          frame = requestAnimationFrame(read);
        } catch (err) {
          reject(err);
        }
      };
      read();
    });
  } finally {
    clearTimeout(deadline);
    cancelAnimationFrame(frame);
    stream.getTracks().forEach((t) => t.stop());
    source?.disconnect();
    analyser?.disconnect();
  }
}
