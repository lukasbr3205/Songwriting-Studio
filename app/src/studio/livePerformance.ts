// Live performance controller: on-screen playable keys, documented QWERTY keyboard layout,
// user-action Web MIDI input (no SysEx), sustain CC64, panic, and audio-clock-calibrated
// MIDI lane recording with count-in, tempo map, punch region, loop wrap, and New Take / Overdub.

import { LIMITS, PPQ, parseProject, type MidiClip, type Note, type Project } from "../storage/project.ts";
import { perfMsToAudioTime, type AudioClockSource } from "../audio/midiClock.ts";
import { resolveSamePitchCollisions, spellPitchInKey } from "./dawTools.ts";

export interface QwertyBinding {
  code: string;
  label: string;
  semitoneOffset: number; // 0..23 relative to base octave C
}

export const QWERTY_LAYOUT: readonly QwertyBinding[] = [
  // Lower octave (base C..B)
  { code: "KeyZ", label: "Z", semitoneOffset: 0 },
  { code: "KeyS", label: "S", semitoneOffset: 1 },
  { code: "KeyX", label: "X", semitoneOffset: 2 },
  { code: "KeyD", label: "D", semitoneOffset: 3 },
  { code: "KeyC", label: "C", semitoneOffset: 4 },
  { code: "KeyV", label: "V", semitoneOffset: 5 },
  { code: "KeyG", label: "G", semitoneOffset: 6 },
  { code: "KeyB", label: "B", semitoneOffset: 7 },
  { code: "KeyH", label: "H", semitoneOffset: 8 },
  { code: "KeyN", label: "N", semitoneOffset: 9 },
  { code: "KeyJ", label: "J", semitoneOffset: 10 },
  { code: "KeyM", label: "M", semitoneOffset: 11 },
  // Upper octave (base+1 C..B)
  { code: "KeyQ", label: "Q", semitoneOffset: 12 },
  { code: "Digit2", label: "2", semitoneOffset: 13 },
  { code: "KeyW", label: "W", semitoneOffset: 14 },
  { code: "Digit3", label: "3", semitoneOffset: 15 },
  { code: "KeyE", label: "E", semitoneOffset: 16 },
  { code: "KeyR", label: "R", semitoneOffset: 17 },
  { code: "Digit5", label: "5", semitoneOffset: 18 },
  { code: "KeyT", label: "T", semitoneOffset: 19 },
  { code: "Digit6", label: "6", semitoneOffset: 20 },
  { code: "KeyY", label: "Y", semitoneOffset: 21 },
  { code: "Digit7", label: "7", semitoneOffset: 22 },
  { code: "KeyU", label: "U", semitoneOffset: 23 },
];

export const QWERTY_BY_CODE = new Map<string, QwertyBinding>(
  QWERTY_LAYOUT.map((b) => [b.code, b]),
);

export const QWERTY_BY_OFFSET = new Map<number, QwertyBinding>(
  QWERTY_LAYOUT.map((b) => [b.semitoneOffset, b]),
);

export function qwertyPitch(code: string, octave: number): number | null {
  const b = QWERTY_BY_CODE.get(code);
  if (!b) return null;
  const p = (octave + 1) * 12 + b.semitoneOffset;
  return p >= 0 && p <= 127 ? p : null;
}

export interface ParsedMidiMessage {
  kind: "note-on" | "note-off" | "sustain" | "modWheel" | "aftertouch" | "all-notes-off" | "other";
  value?: number; // normalized CC1 or channel pressure
  channel: number;
  pitch?: number;
  velocity?: number;
  sustainDown?: boolean;
}

/** Decode notes, sustain, modulation wheel and two-byte channel pressure. */
export function parseRawMidiMessage(data: ArrayLike<number>): ParsedMidiMessage {
  if (!data || data.length < 2) return { kind: "other", channel: 0 };
  const status = data[0] & 0xff;
  const hi = status & 0xf0;
  const channel = status & 0x0f;
  const d1 = data[1] & 0x7f;
  const d2 = data.length >= 3 ? data[2] & 0x7f : 0;

  if (hi === 0xd0) return { kind: "aftertouch", channel, value: d1 / 127 };
  if (data.length < 3) return { kind: "other", channel };
  if (hi === 0xb0 && (d1 === 120 || d1 === 123)) return { kind: "all-notes-off", channel };
  if (hi === 0xb0 && d1 === 1) return { kind: "modWheel", channel, value: d2 / 127 };
  if (hi === 0x90) {
    if (d2 === 0) return { kind: "note-off", channel, pitch: d1, velocity: 0 };
    return { kind: "note-on", channel, pitch: d1, velocity: d2 };
  }
  if (hi === 0x80) {
    return { kind: "note-off", channel, pitch: d1, velocity: d2 };
  }
  if (hi === 0xb0 && d1 === 64) {
    return { kind: "sustain", channel, sustainDown: d2 >= 64 };
  }
  return { kind: "other", channel };
}

/* ── Audio-Clock-Calibrated MIDI Recorder ── */

export type MidiRecordMode = "new-take" | "overdub";

export interface PunchRegion {
  startTick: number;
  endTick: number;
}

export interface RecordedNoteEvent {
  absStartTick: number;
  durationTicks: number;
  pitch: number;
  velocity: number;
}

export interface TickClockBridge {
  readonly ctx: AudioClockSource;
  tickAtAudioTime(audioTime: number): number | null;
  positionTick(): number;
}

interface OpenCapturedNote {
  absStartTick: number;
  velocity: number;
  sustained: boolean;
}

/**
 * Pure, testable MIDI performance recorder.
 * Calibrates event DOMHighResTimeStamps against the Web Audio clock -> Transport tick
 * without ever inferring note timing from requestAnimationFrame paint callbacks.
 */
export class MidiRecorder {
  private active = false;
  private sustainDown = false;
  private open = new Map<number, OpenCapturedNote>();
  private captured: RecordedNoteEvent[] = [];
  private punch: PunchRegion | null = null;
  private startAnchorTick = 0;

  get isRecording(): boolean { return this.active; }
  get count(): number { return this.captured.length; }
  get openCount(): number { return this.open.size; }

  start(startTick: number, punch: PunchRegion | null = null): void {
    this.active = true;
    this.sustainDown = false;
    this.open.clear();
    this.captured = [];
    this.startAnchorTick = Math.max(0, Math.round(startTick));
    this.punch = punch && punch.endTick > punch.startTick ? { ...punch } : null;
  }

  private resolveTick(bridge: TickClockBridge, eventPerfMs?: number, nowPerfMs?: number): number | null {
    if (typeof eventPerfMs === "number" && Number.isFinite(eventPerfMs)) {
      const { audioTime } = perfMsToAudioTime(bridge.ctx, eventPerfMs, nowPerfMs);
      return bridge.tickAtAudioTime(audioTime);
    }
    return bridge.tickAtAudioTime(bridge.ctx.currentTime);
  }

  private closePitch(pitch: number, endTickRaw: number): void {
    const o = this.open.get(pitch);
    if (!o) return;
    let endTick = Math.round(endTickRaw);
    if (this.punch && endTick > this.punch.endTick) {
      endTick = this.punch.endTick;
    }
    const durationTicks = Math.max(1, endTick - o.absStartTick);
    this.captured.push({
      absStartTick: o.absStartTick,
      durationTicks,
      pitch,
      velocity: o.velocity,
    });
    this.open.delete(pitch);
  }

  /** Record a note-on event stamped in the DOMHighResTimeStamp domain (performance.now / MIDIMessageEvent.timeStamp). */
  noteOn(
    pitch: number,
    velocity: number,
    bridge: TickClockBridge,
    eventPerfMs?: number,
    nowPerfMs?: number,
  ): boolean {
    if (!this.active) return false;
    const p = Math.max(0, Math.min(127, Math.round(pitch)));
    const vel = Math.max(0, Math.min(127, Math.round(velocity)));
    if (vel <= 0) {
      this.noteOff(p, bridge, eventPerfMs, nowPerfMs);
      return false;
    }
    const rawTick = this.resolveTick(bridge, eventPerfMs, nowPerfMs);
    if (rawTick === null) return false; // Still in count-in lead-in
    const tick = Math.max(0, Math.round(rawTick));
    if (this.punch && (tick < this.punch.startTick || tick >= this.punch.endTick)) {
      return false; // Outside punch region: audition only
    }
    // If same pitch already held, close previous cleanly before retriggering
    if (this.open.has(p)) {
      this.closePitch(p, tick);
    }
    this.open.set(p, { absStartTick: tick, velocity: vel, sustained: false });
    return true;
  }

  noteOff(
    pitch: number,
    bridge: TickClockBridge,
    eventPerfMs?: number,
    nowPerfMs?: number,
  ): void {
    if (!this.active) return;
    const p = Math.max(0, Math.min(127, Math.round(pitch)));
    const o = this.open.get(p);
    if (!o) return;
    if (this.sustainDown) {
      o.sustained = true;
      return;
    }
    const rawTick = this.resolveTick(bridge, eventPerfMs, nowPerfMs);
    const endTick = rawTick !== null ? rawTick : Math.max(o.absStartTick + 1, bridge.positionTick());
    this.closePitch(p, endTick);
  }

  setSustain(down: boolean, bridge: TickClockBridge, eventPerfMs?: number, nowPerfMs?: number): void {
    this.sustainDown = down;
    if (!this.active || down) return;
    const rawTick = this.resolveTick(bridge, eventPerfMs, nowPerfMs);
    const endTick = rawTick !== null ? rawTick : bridge.positionTick();
    for (const [p, o] of [...this.open.entries()]) {
      if (o.sustained) {
        this.closePitch(p, Math.max(o.absStartTick + 1, endTick));
      }
    }
  }

  /** Flush all open/sustained notes cleanly at a loop wrap or seek boundary without negative durations. */
  flushAtBoundary(boundaryTick: number): void {
    if (!this.active || this.open.size === 0) return;
    const bound = Math.max(0, Math.round(boundaryTick));
    for (const p of [...this.open.keys()]) {
      const o = this.open.get(p)!;
      this.closePitch(p, Math.max(o.absStartTick + 1, bound));
    }
  }

  /** Stop recording, close any held/sustained notes cleanly, and return raw unquantized events. */
  stop(stopTick: number): RecordedNoteEvent[] {
    if (this.active) {
      this.flushAtBoundary(stopTick);
    }
    this.active = false;
    this.sustainDown = false;
    this.open.clear();
    return this.captured.map((n) => ({ ...n }));
  }

  /**
   * Commit captured raw performance into the Project as either a fresh New Take clip
   * or an Overdub merged into the target clip. Validates via `parseProject`.
   */
  commitToProject(
    project: Project,
    trackId: string,
    mode: MidiRecordMode,
    events: RecordedNoteEvent[],
    targetClipId?: string,
  ): { project: Project; clipId: string } | null {
    if (!events.length) return null;
    const next = structuredClone(project);
    const tr = next.tracks.find((t) => t.id === trackId && (t.kind === "midi" || t.kind === "drum"));
    if (!tr) return null;

    const minAbs = Math.min(...events.map((e) => e.absStartTick));
    const maxAbsEnd = Math.max(...events.map((e) => e.absStartTick + e.durationTicks));

    if (mode === "overdub" && targetClipId) {
      const existing = tr.clips.find((c): c is MidiClip => c.id === targetClipId && c.kind === "midi");
      if (existing) {
        const newStart = Math.min(existing.startTick, Math.floor(minAbs / PPQ) * PPQ);
        const shift = existing.startTick - newStart;
        const newEnd = Math.max(existing.startTick + existing.lengthTicks, Math.ceil(maxAbsEnd / PPQ) * PPQ);
        const newLen = Math.min(LIMITS.maxTick - newStart, Math.max(PPQ, newEnd - newStart));
        const shiftedExisting: Note[] = existing.notes.map((n) => ({
          ...n,
          tick: n.tick + shift,
        }));
        const added: Note[] = events.map((e) => {
          const relTick = Math.max(0, Math.min(newLen - 1, e.absStartTick - newStart));
          const dur = Math.max(1, Math.min(newLen - relTick, e.durationTicks));
          return { tick: relTick, durationTicks: dur, pitch: e.pitch, velocity: e.velocity };
        });
        existing.startTick = newStart;
        existing.lengthTicks = newLen;
        existing.notes = resolveSamePitchCollisions([...shiftedExisting, ...added], newLen);
        return { project: parseProject(next), clipId: existing.id };
      }
    }

    // New Take: align clip start cleanly to bar/beat floor at or before earliest note (or start anchor)
    const clipStart = Math.max(0, Math.min(Math.floor(minAbs / PPQ) * PPQ, Math.floor(this.startAnchorTick / PPQ) * PPQ));
    const clipEnd = Math.max(clipStart + PPQ * 4, Math.ceil(maxAbsEnd / PPQ) * PPQ);
    const clipLen = Math.min(LIMITS.maxTick - clipStart, Math.max(PPQ, clipEnd - clipStart));
    const usedIds = new Set(next.tracks.flatMap((t) => t.clips.map((c) => c.id)));
    let n = 1;
    let clipId = `take-midi-${Date.now().toString(36)}-${n}`;
    while (usedIds.has(clipId)) {
      n++;
      clipId = `take-midi-${Date.now().toString(36)}-${n}`;
    }
    const notes: Note[] = resolveSamePitchCollisions(
      events.map((e) => {
        const relTick = Math.max(0, Math.min(clipLen - 1, e.absStartTick - clipStart));
        const dur = Math.max(1, Math.min(clipLen - relTick, e.durationTicks));
        return { tick: relTick, durationTicks: dur, pitch: e.pitch, velocity: e.velocity };
      }),
      clipLen,
    );
    const clip: MidiClip = {
      kind: "midi",
      id: clipId,
      name: `${tr.name} Take ${tr.clips.length + 1}`.slice(0, 80),
      startTick: clipStart,
      lengthTicks: clipLen,
      notes,
    };
    tr.clips.push(clip);
    return { project: parseProject(next), clipId };
  }
}

/* ── Optional Web MIDI Input Manager (User-Action Only, No SysEx) ── */

export interface MidiDeviceInfo {
  id: string;
  name: string;
  manufacturer: string;
  state: string;
}

export interface WebMidiCallbacks {
  onMessage(msg: ParsedMidiMessage, timeStamp: number): void;
  onDevicesChanged(devices: MidiDeviceInfo[], selectedId: string | null): void;
  onDisconnect(deviceName: string): void;
  onStatus(message: string): void;
}

export class WebMidiManager {
  private access: MIDIAccess | null = null;
  private selectedId: string | null = null;
  private attachedInput: MIDIInput | null = null;
  private cb: WebMidiCallbacks;

  constructor(cb: WebMidiCallbacks) {
    this.cb = cb;
  }

  static isSupported(): boolean {
    return typeof navigator !== "undefined" && typeof navigator.requestMIDIAccess === "function";
  }

  get connected(): boolean { return this.access !== null; }
  get currentInputId(): string | null { return this.selectedId; }

  listDevices(): MidiDeviceInfo[] {
    if (!this.access) return [];
    const list: MidiDeviceInfo[] = [];
    this.access.inputs.forEach((inp) => {
      list.push({
        id: inp.id,
        name: inp.name || "MIDI Input",
        manufacturer: inp.manufacturer || "",
        state: inp.state || "connected",
      });
    });
    return list;
  }

  /** MUST only be called from an explicit user click/gesture. Never requests SysEx. */
  async connect(): Promise<boolean> {
    if (!WebMidiManager.isSupported()) {
      this.cb.onStatus("Web MIDI is not supported in this browser. Use the on-screen keys or QWERTY layout.");
      return false;
    }
    try {
      this.access = await navigator.requestMIDIAccess({ sysex: false });
      this.access.onstatechange = (ev: MIDIConnectionEvent) => {
        const port = ev.port;
        if (port && port.type === "input" && port.id === this.selectedId && port.state === "disconnected") {
          this.detach();
          this.cb.onDisconnect(port.name || "MIDI controller");
        }
        const devices = this.listDevices();
        if (!this.selectedId && devices.length > 0) {
          this.selectInput(devices[0].id);
        } else {
          this.cb.onDevicesChanged(devices, this.selectedId);
        }
      };
      const devices = this.listDevices();
      if (devices.length > 0) {
        this.selectInput(devices[0].id);
        this.cb.onStatus(`Connected to MIDI input: ${devices[0].name}`);
      } else {
        this.cb.onDevicesChanged([], null);
        this.cb.onStatus("Web MIDI enabled — plug in a MIDI controller to select it.");
      }
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.cb.onStatus(`MIDI access denied or unavailable (${msg}). Use on-screen keys or QWERTY.`);
      return false;
    }
  }

  selectInput(id: string | null): void {
    this.detach();
    this.selectedId = id;
    if (!this.access || !id) {
      this.cb.onDevicesChanged(this.listDevices(), null);
      return;
    }
    const input = this.access.inputs.get(id);
    if (input) {
      this.attachedInput = input;
      input.onmidimessage = (e: MIDIMessageEvent) => {
        if (!e.data) return;
        const parsed = parseRawMidiMessage(e.data);
        if (parsed.kind !== "other") {
          this.cb.onMessage(parsed, e.timeStamp);
        }
      };
    }
    this.cb.onDevicesChanged(this.listDevices(), this.selectedId);
  }

  /** Inject a simulated raw MIDI message (for automated tests without claiming hardware). */
  dispatchSimulated(data: number[], timeStamp = typeof performance !== "undefined" ? performance.now() : 0): void {
    const parsed = parseRawMidiMessage(data);
    if (parsed.kind !== "other") {
      this.cb.onMessage(parsed, timeStamp);
    }
  }

  detach(): void {
    if (this.attachedInput) {
      this.attachedInput.onmidimessage = null;
      this.attachedInput = null;
    }
  }

  dispose(): void {
    this.detach();
    if (this.access) {
      this.access.onstatechange = null;
      this.access = null;
    }
    this.selectedId = null;
  }
}

/* ── On-Screen Playable Keyboard & MIDI Capture Panel Renderer ── */

export interface LiveKeyboardRenderState {
  octave: number;
  velocity: number;
  qwertyEnabled: boolean;
  sustainDown: boolean;
  recording: boolean;
  recordMode: MidiRecordMode;
  punchEnabled: boolean;
  trackName: string;
  instrumentName: string;
  keyName: string;
  mode: "major" | "minor";
  midiSupported: boolean;
  midiConnected: boolean;
  midiDevices: MidiDeviceInfo[];
  selectedMidiId: string | null;
  activePitches: ReadonlySet<number>;
  canRecord: boolean;
}

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const BLACK_OFFSETS = new Set([1, 3, 6, 8, 10]);

export function renderLiveKeyboardPanel(s: LiveKeyboardRenderState): string {
  const basePitch = (s.octave + 1) * 12;
  const whiteKeys: string[] = [];
  const blackKeys: string[] = [];
  let whiteIdx = 0;

  for (let offset = 0; offset < 24; offset++) {
    const pitch = basePitch + offset;
    if (pitch > 127) break;
    const isBlack = BLACK_OFFSETS.has(offset % 12);
    const keycap = QWERTY_BY_OFFSET.get(offset)?.label ?? "";
    const noteName = spellPitchInKey(pitch, s.keyName, s.mode);
    const isActive = s.activePitches.has(pitch);

    if (!isBlack) {
      whiteKeys.push(
        `<button type="button" class="live-key white${isActive ? " active" : ""}" data-live-pitch="${pitch}" aria-label="${esc(noteName)}${keycap ? ` (Key ${keycap})` : ""}">` +
          `<span class="live-key-cap">${esc(keycap)}</span>` +
          `<span class="live-key-note">${esc(noteName)}</span>` +
          `</button>`,
      );
      whiteIdx++;
    } else {
      // Position black key between the previous white key and the next
      const leftPct = ((whiteIdx - 0.34) / 14) * 100;
      blackKeys.push(
        `<button type="button" class="live-key black${isActive ? " active" : ""}" data-live-pitch="${pitch}" style="left:${leftPct.toFixed(2)}%" aria-label="${esc(noteName)}${keycap ? ` (Key ${keycap})` : ""}">` +
          `<span class="live-key-cap">${esc(keycap)}</span>` +
          `</button>`,
      );
    }
  }

  const midiControl = s.midiConnected
    ? `<label class="live-ctrl">MIDI In <select id="live-midi-select" aria-label="MIDI Input Device">` +
      `<option value="">None</option>` +
      s.midiDevices
        .map(
          (d) =>
            `<option value="${esc(d.id)}"${d.id === s.selectedMidiId ? " selected" : ""}>${esc(d.name)}</option>`,
        )
        .join("") +
      `</select></label>`
    : `<button type="button" data-act="midi-connect" ${s.midiSupported ? "" : 'title="Web MIDI not available in this browser"'}>${s.midiSupported ? "Connect MIDI" : "MIDI Unsupported"}</button>`;

  return (
    `<div class="live-perf-bar" role="region" aria-label="Live Performance Keyboard and MIDI Capture">` +
    `<div class="live-perf-controls">` +
    `<span class="live-perf-target"><strong>${esc(s.trackName)}</strong> · <small>${esc(s.instrumentName)}</small></span>` +
    `<button type="button" data-act="live-qwerty" aria-pressed="${s.qwertyEnabled}" title="Toggle computer keyboard play (Z–M lower octave, Q–U upper octave)">QWERTY Keys: ${s.qwertyEnabled ? "On" : "Off"}</button>` +
    `<span class="segmented" role="group" aria-label="Keyboard octave">` +
    `<button type="button" data-act="live-oct" data-dir="-1" aria-label="Octave down">Oct −</button>` +
    `<span class="live-oct-readout">C${s.octave}–B${s.octave + 1}</span>` +
    `<button type="button" data-act="live-oct" data-dir="1" aria-label="Octave up">Oct +</button>` +
    `</span>` +
    `<label class="live-ctrl">Vel <input id="live-vel" type="range" min="16" max="127" value="${s.velocity}"><span class="live-val">${s.velocity}</span></label>` +
    `<button type="button" data-act="live-sustain" aria-pressed="${s.sustainDown}" title="Hold sustain pedal (CC64)">Sustain</button>` +
    midiControl +
    `<span class="tool-sep" aria-hidden="true"></span>` +
    `<select id="midi-rec-mode" aria-label="MIDI record mode">` +
    `<option value="new-take"${s.recordMode === "new-take" ? " selected" : ""}>New Take</option>` +
    `<option value="overdub"${s.recordMode === "overdub" ? " selected" : ""}>Overdub</option>` +
    `</select>` +
    `<button type="button" data-act="midi-punch" aria-pressed="${s.punchEnabled}" title="Record only inside the active loop range">Punch</button>` +
    `<button type="button" class="midi-rec-btn${s.recording ? " recording" : ""}" data-act="midi-record" ${s.canRecord ? "" : "disabled"} aria-pressed="${s.recording}">${s.recording ? "■ Stop MIDI Rec" : "● Record MIDI"}</button>` +
    `<button type="button" class="panic-btn" data-act="midi-panic" title="Immediately silence all stuck voices (All Notes Off)">Panic</button>` +
    `</div>` +
    `<div class="live-keys-wrap">` +
    `<div class="live-keys-white">${whiteKeys.join("")}</div>` +
    `<div class="live-keys-black">${blackKeys.join("")}</div>` +
    `</div>` +
    `<p class="live-perf-hint">QWERTY: <code>Z–M</code> (C${s.octave}–B${s.octave}) · <code>Q–U</code> (C${s.octave + 1}–B${s.octave + 1}) · Ignored while typing in lyrics, chords, or search.</p>` +
    `</div>`
  );
}
