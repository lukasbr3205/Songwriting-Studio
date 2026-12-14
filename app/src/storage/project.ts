export const PPQ = 480;
export interface Note {
  tick: number;
  durationTicks: number;
  pitch: number;
  velocity: number;
}
interface ClipBase { id: string; startTick: number; lengthTicks: number }
export interface MidiClip extends ClipBase { kind: "midi"; notes: Note[] }
export interface AudioClip extends ClipBase { kind: "audio"; audioId: string; offsetSeconds: number }
export type Clip = MidiClip | AudioClip;
export interface Track {
  id: string;
  name: string;
  kind: "midi" | "drum" | "audio";
  gainDb: number;
  pan: number;
  mute: boolean;
  solo: boolean;
  clips: Clip[];
}
export interface Project {
  version: 1;
  id: string;
  name: string;
  bpm: number;
  key: string;
  ppq: typeof PPQ;
  tracks: Track[];
}
export function newProject(id:string,name="Untitled"):Project {
  if (!id.trim()) throw new Error("Project id required");
  return { version:1,id,name,bpm:80,key:"D",ppq:PPQ,tracks:[] };
}
