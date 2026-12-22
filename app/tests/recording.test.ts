import test from "node:test";
import assert from "node:assert/strict";
import { encodeWav } from "../src/audio/wav.ts";
import { projectEventProvider } from "../src/audio/events.ts";
import { Transport, type TransportEvent } from "../src/audio/transport.ts";
import { MeterMap, TempoMap } from "../src/audio/tempo.ts";
import { defaultProjectMixer, newProject, parseProject, type AudioClip } from "../src/storage/project.ts";
import { loopPassWriter, takeTrack, waveform } from "../src/studio/recording.ts";
import { samples } from "../src/audio/webAudioSink.ts";
import { renderMixerConsole } from "../src/studio/mixerConsole.ts";
import { renderTakeCompPanel } from "../src/studio/takeComping.ts";

function song() {
  const p = newProject("demo");
  p.tempoMap = [{tick:0,bpm:120},{tick:480,bpm:60}];
  p.tracks.push(takeTrack(p,240,2.25,"Take 1","recording"));
  return p;
}

test("takes follow tempo boundaries and preserve local sample references", () => {
  const p = song();
  const clip = p.tracks[0].clips[0];
  assert.equal(clip.lengthTicks,1200);
  assert.deepEqual(parseProject(JSON.stringify(p)),p);
  assert.deepEqual(projectEventProvider(p)(240,241).map(e => e.kind),["audio"]);
  assert.equal(projectEventProvider(p)(241,480).length,0);
  p.tracks[0].mute = true;
  assert.equal(projectEventProvider(p)(0,1440).length,0);
});

test("the audio clock chases the correct source time once per loop and trims to the right edge", () => {
  const p = song();
  (p.tracks[0].clips[0] as AudioClip).offsetSeconds = .5;
  const rendered: [number,number,number][] = [];
  const sink = {
    schedule(ev: TransportEvent, when: number, duration: number) {
      if (ev.kind === "audio") rendered.push([ev.offsetSeconds,when,duration]);
    },
    cancel(){}, silence(){},
  };
  const tr = new Transport({clock:()=>0,sink,tempoMap:new TempoMap(p.tempoMap),meterMap:new MeterMap(p.timeSignatures),
    provider:projectEventProvider(p),timer:{setInterval(){},clearInterval(){}},lookaheadSeconds:2,startLatencySeconds:0});
  tr.setLoop({startTick:720,endTick:1200});
  tr.seek(720);
  tr.play(); tr.pump(); tr.stop();
  assert.deepEqual(rendered,[[1.25,0,1],[1.25,1,1]]);
});

test("only sustained musical tones are chased, never drum hits", () => {
  const p = song();
  const track = p.tracks[0];
  track.kind = "midi";
  track.clips = [{kind:"midi",id:"m",startTick:0,lengthTicks:480,notes:[{tick:0,durationTicks:480,pitch:60,velocity:110}]}];
  const [ev] = projectEventProvider(p)(240,480,true);
  assert.equal(ev.tick,240);
  assert.equal(ev.kind === "note" && ev.durationTicks,240);
  track.kind = "drum";
  assert.equal(projectEventProvider(p)(240,480,true).length,0);
});

test("validated inserts are included in playback and unknown fields are stripped", () => {
  const p = song();
  const fx = {low:-4,high:5,compression:27,reverb:75,delay:30};
  Object.assign(p.tracks[0], {fx:{...fx, ignored:true}});
  const valid = parseProject(p);
  assert.deepEqual(valid.tracks[0].fx,fx);
  const [event] = projectEventProvider(valid)(0,480);
  assert.deepEqual(event.kind === "audio" && event.fx,fx);
  for (const invalid of [{low:13},{high:-13},{delay:-1},{reverb:110},{compression:NaN},null]) {
    Object.assign(p.tracks[0],{fx:invalid});
    assert.throws(()=>parseProject(p),/fx/);
  }
});

test("WAV writes signed interleaved PCM16 and correct RIFF sizes", () => {
  const data = encodeWav([new Float32Array([-1.5,0]),new Float32Array([2,.5])],44100);
  const view = new DataView(data);
  assert.equal(data.byteLength,52);
  assert.equal(new TextDecoder().decode(data.slice(0,4)),"RIFF");
  assert.equal(view.getUint32(4,true),44);
  assert.equal(view.getUint16(22,true),2);
  assert.equal(view.getUint32(24,true),44100);
  assert.equal(view.getUint32(28,true),176400);
  assert.equal(view.getUint32(40,true),8);
  assert.deepEqual([44,46,48,50].map(i=>view.getInt16(i,true)),[-32768,32767,0,16384]);
  assert.throws(()=>encodeWav([new Float32Array(2),new Float32Array(1)],48000),/matching/);
});

test("waveform respects the clip's source offset and flags missing samples", () => {
  const p = song();
  const clip = p.tracks[0].clips[0] as AudioClip;
  assert.match(waveform(clip,p),/unavailable/);
  const data = new Float32Array(5000);
  data[0] = -1;
  samples.set(clip.audioId,{getChannelData:()=>data,sampleRate:1000} as unknown as AudioBuffer);
  try {
    assert.match(waveform(clip,p),/M0 0V24/);
    clip.offsetSeconds = 2.25;
    assert.match(waveform(clip,p),/M0 12V12/);
  } finally { samples.clear(); }
});

test("Retry Save resumes from the failed loop pass without duplicating earlier takes", async () => {
  const save = loopPassWriter();
  const attempts: number[] = [];
  const write = async (pass: number) => {
    attempts.push(pass);
    if (attempts.length === 2) throw new Error("Storage full");
  };
  await assert.rejects(save([1, 2, 3], write), /Storage full/);
  await save([1, 2, 3], write);
  assert.deepEqual(attempts, [1, 2, 2, 3]);
});

test("Takes and Mixer follow group mute, solo isolation and return-only playback", () => {
  const p = song();
  const take = p.tracks[0];
  take.outputBus = "group";
  p.mixer = defaultProjectMixer();
  p.mixer.group!.mute = true;
  const panel = () => renderTakeCompPanel(take, new Set(), undefined, p);
  const mixer = () => renderMixerConsole(p, take.id);
  assert.match(panel(), /Group muted/);
  assert.match(mixer(), /0\/1 active/);
  p.mixer.group!.mute = false;
  p.mixer.room!.solo = true;
  assert.match(panel(), /Returns only/);
  assert.match(mixer(), /1\/1 active/);
  p.mixer.room!.solo = false;
  const other = takeTrack(p, 240, 1, "Take 2", "other");
  other.solo = true;
  p.tracks.push(other);
  assert.match(panel(), /Not soloed/);
  take.soloIsolate = true;
  assert.doesNotMatch(panel(), /Not soloed/);
  assert.match(mixer(), /2\/2 active/);
  assert.match(mixer(), /Reset clip indicator for Take 1/);
});
