import type { Project } from "../storage/project.ts";
import { projectEndTick, projectEventProvider } from "./events.ts";
import { WebAudioSink } from "./webAudioSink.ts";
import { TempoMap } from "./tempo.ts";

/** Interleaved little-endian PCM for portable stems and local raw takes. */
export function encodeWav(channels: Float32Array[], rate: number): ArrayBuffer {
  if (!channels.length || channels.length > 2 || channels.some(c => c.length !== channels[0].length)) {
    throw new Error("WAV needs matching mono or stereo channels.");
  }
  const size = channels[0].length * channels.length * 2;
  const data = new ArrayBuffer(44 + size);
  const view = new DataView(data);
  const ascii = (at: number, s: string) => [...s].forEach((c,i) => view.setUint8(at+i,c.charCodeAt(0)));
  ascii(0,"RIFF");
  view.setUint32(4,36 + size,true);
  ascii(8,"WAVEfmt ");
  view.setUint32(16,16,true);
  view.setUint16(20,1,true);
  view.setUint16(22,channels.length,true);
  view.setUint32(24,rate,true);
  view.setUint32(28,rate * channels.length * 2,true);
  view.setUint16(32,channels.length * 2,true);
  view.setUint16(34,16,true);
  ascii(36,"data");
  view.setUint32(40,size,true);
  let offset = 44;
  for (let i = 0; i < channels[0].length; i++) {
    for (const channel of channels) {
      const v = Math.min(1,Math.max(-1,channel[i]));
      view.setInt16(offset,Math.round(v * (v < 0 ? 32768 : 32767)),true);
      offset += 2;
    }
  }
  return data;
}

// Keep stems aligned. Allow the same feedback decay time for the entire project.
export function effectTail(p: Project): number {
  let seconds=2;
  for (const {fx} of p.tracks){
    if (!fx?.delayMix) continue;
    const fb=Math.min(.75,fx.delayFeedback??.3);
    const repeats=fb>0?1+Math.ceil(Math.log(.003)/Math.log(fb)):1;
    seconds=Math.max(seconds,(fx.delayTime??.32)*repeats+.3);
  }
  return seconds;
}

/** Drive the exact live synth, effects, sample and mix graph from an offline audio clock. */
export async function mixdown(p: Project): Promise<ArrayBuffer> {
  const tempo = new TempoMap(p.tempoMap);
  const end = projectEndTick(p);
  const seconds = tempo.tickToSeconds(end);
  if (seconds > 600) throw new Error("Mixdown supports up to ten minutes per project.");
  const events = projectEventProvider(p)(0,end);
  if (!events.length) throw new Error("No audible clips. Check mute and solo.");
  if (events.length > 30000) throw new Error("Mixdown supports up to 30,000 simultaneous and scheduled voices.");
  const sampleRate = 44100;
  const context = new OfflineAudioContext(2,Math.ceil((seconds + effectTail(p)) * sampleRate),sampleRate);
  const sink = new WebAudioSink(context);
  for (const event of events) if (event.kind !== "click") {
    sink.schedule(event,tempo.tickToSeconds(event.tick),tempo.secondsBetween(event.tick,event.tick + event.durationTicks));
  }
  const buffer = await context.startRendering();
  return encodeWav([buffer.getChannelData(0),buffer.getChannelData(1)],sampleRate);
}
