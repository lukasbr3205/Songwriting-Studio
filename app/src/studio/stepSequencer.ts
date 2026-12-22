// Standalone FL Studio-style 16-step Drum Machine & Step Sequencer module.
// Produces validated, collision-free MidiClips at 16th-note resolution (120 ticks/step, 1920 ticks/bar).
import { LIMITS, PPQ, type MidiClip, type Note, type TimeSignature } from "../storage/project.ts";
import { MeterMap } from "../audio/tempo.ts";
import { resolveSamePitchCollisions } from "./dawTools.ts";

export interface DrumLane {
  id: string;
  label: string;
  pitch: number;
  color: string;
}

export const DRUM_LANES: DrumLane[] = [
  { id: "kick", label: "Kick", pitch: 36, color: "#ef5350" },
  { id: "snare", label: "Snare", pitch: 38, color: "#f59e42" },
  { id: "clap", label: "Clap", pitch: 39, color: "#ec6ba9" },
  { id: "closed-hat", label: "Closed Hat", pitch: 42, color: "#4fc3f7" },
  { id: "open-hat", label: "Open Hat", pitch: 46, color: "#26c6da" },
  { id: "tom", label: "Tom", pitch: 45, color: "#b388ff" },
];

export type StepValue = 0 | 1 | 2;
export type StepGrid = Record<string, StepValue[]>;

export const STEP_COUNT = 16;
export const STEP_TICKS = PPQ / 4; // 120 ticks per 16th note
export const BAR_TICKS = PPQ * 4; // 1920 ticks per 4/4 bar
export const NORMAL_VELOCITY = 96;
export const ACCENT_VELOCITY = 122;
export const ACCENT_THRESHOLD = 112;

export type BeatPresetId =
  | "lofi"
  | "indie-rock"
  | "four-on-floor"
  | "trap-bounce"
  | "folk-acoustic"
  | "bossa-nova"
  | "empty";

export const BEAT_PRESET_LABELS: Record<BeatPresetId, string> = {
  lofi: "Lo-Fi Boom Bap",
  "indie-rock": "Indie Rock",
  "four-on-floor": "Four-on-the-Floor",
  "trap-bounce": "Trap Bounce",
  "folk-acoustic": "Folk Acoustic",
  "bossa-nova": "Bossa Nova",
  empty: "Empty Pattern",
};

const EMPTY_ROW: StepValue[] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];

export const BEAT_PRESETS: Record<BeatPresetId, StepGrid> = {
  lofi: {
    kick:         [2, 0, 0, 0,  0, 0, 0, 1,  0, 0, 2, 0,  0, 0, 0, 0],
    snare:        [0, 0, 0, 0,  2, 0, 0, 0,  0, 1, 0, 0,  2, 0, 0, 1],
    clap:         [0, 0, 0, 0,  1, 0, 0, 0,  0, 0, 0, 0,  1, 0, 0, 0],
    "closed-hat": [1, 0, 1, 0,  1, 0, 1, 0,  1, 0, 1, 0,  1, 0, 0, 1],
    "open-hat":   [0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 1, 0],
    tom:          [0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0],
  },
  "indie-rock": {
    kick:         [2, 0, 0, 0,  0, 0, 1, 0,  2, 0, 1, 0,  0, 0, 0, 0],
    snare:        [0, 0, 0, 0,  2, 0, 0, 0,  0, 0, 0, 0,  2, 0, 0, 0],
    clap:         [0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0],
    "closed-hat": [2, 0, 1, 0,  2, 0, 1, 0,  2, 0, 1, 0,  2, 0, 0, 0],
    "open-hat":   [0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 2, 0],
    tom:          [0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 1],
  },
  "four-on-floor": {
    kick:         [2, 0, 0, 0,  2, 0, 0, 0,  2, 0, 0, 0,  2, 0, 0, 0],
    snare:        [0, 0, 0, 0,  1, 0, 0, 0,  0, 0, 0, 0,  1, 0, 0, 0],
    clap:         [0, 0, 0, 0,  2, 0, 0, 0,  0, 0, 0, 0,  2, 0, 0, 0],
    "closed-hat": [1, 0, 0, 1,  1, 0, 0, 1,  1, 0, 0, 1,  1, 0, 0, 1],
    "open-hat":   [0, 0, 2, 0,  0, 0, 2, 0,  0, 0, 2, 0,  0, 0, 2, 0],
    tom:          [0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0],
  },
  "trap-bounce": {
    kick:         [2, 0, 0, 1,  0, 0, 0, 0,  0, 0, 2, 0,  0, 1, 0, 0],
    snare:        [0, 0, 0, 0,  0, 0, 0, 0,  2, 0, 0, 0,  0, 0, 0, 0],
    clap:         [0, 0, 0, 0,  0, 0, 0, 0,  2, 0, 0, 0,  0, 0, 0, 1],
    "closed-hat": [2, 1, 1, 1,  2, 0, 0, 1,  2, 0, 1, 0,  2, 1, 1, 1],
    "open-hat":   [0, 0, 0, 0,  0, 0, 1, 0,  0, 0, 0, 0,  0, 0, 0, 0],
    tom:          [0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0],
  },
  "folk-acoustic": {
    kick:         [2, 0, 0, 0,  0, 0, 1, 0,  2, 0, 0, 0,  0, 0, 1, 0],
    snare:        [0, 0, 0, 0,  1, 0, 0, 0,  0, 0, 0, 0,  1, 0, 0, 0],
    clap:         [0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0],
    "closed-hat": [1, 0, 1, 0,  1, 0, 1, 0,  1, 0, 1, 0,  1, 0, 1, 0],
    "open-hat":   [0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0],
    tom:          [0, 0, 0, 1,  0, 0, 0, 0,  0, 0, 0, 1,  0, 0, 0, 0],
  },
  "bossa-nova": {
    kick:         [2, 0, 0, 1,  2, 0, 0, 1,  2, 0, 0, 1,  2, 0, 0, 1],
    snare:        [1, 0, 0, 1,  0, 0, 1, 0,  0, 0, 1, 0,  0, 1, 0, 0],
    clap:         [0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0],
    "closed-hat": [1, 0, 1, 0,  1, 0, 1, 0,  1, 0, 1, 0,  1, 0, 1, 0],
    "open-hat":   [0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0],
    tom:          [0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 1],
  },
  empty: {
    kick:         [...EMPTY_ROW],
    snare:        [...EMPTY_ROW],
    clap:         [...EMPTY_ROW],
    "closed-hat": [...EMPTY_ROW],
    "open-hat":   [...EMPTY_ROW],
    tom:          [...EMPTY_ROW],
  },
};

function normalizeStep(value: unknown): StepValue {
  if (value === 2) return 2;
  if (value === 1) return 1;
  return 0;
}

function normalizeRow(row?: readonly StepValue[]): StepValue[] {
  const out: StepValue[] = new Array<StepValue>(STEP_COUNT);
  for (let i = 0; i < STEP_COUNT; i++) {
    out[i] = normalizeStep(row?.[i]);
  }
  return out;
}

function emptyGrid(): StepGrid {
  const out: StepGrid = {};
  for (const lane of DRUM_LANES) {
    out[lane.id] = new Array<StepValue>(STEP_COUNT).fill(0);
  }
  return out;
}

/** Deep-clone a 16-step grid, ensuring every drum lane has a fresh 16-step array. */
export function cloneGrid(grid: StepGrid): StepGrid {
  const out: StepGrid = {};
  for (const lane of DRUM_LANES) {
    out[lane.id] = normalizeRow(grid[lane.id]);
  }
  for (const key of Object.keys(grid)) {
    if (!Object.hasOwn(out, key)) {
      out[key] = normalizeRow(grid[key]);
    }
  }
  return out;
}

const PITCH_TO_LANE_ID = new Map<number, string>(
  DRUM_LANES.map((lane) => [lane.pitch, lane.id]),
);

/**
 * Extract a 16-step drum grid from the first bar of a drum MidiClip.
 * Notes are quantized to the nearest 16th-note slot (120 ticks).
 * Velocity >= 112 maps to accent (2); otherwise normal hit (1).
 */
export function gridFromMidiClip(clip: MidiClip): StepGrid {
  const grid = emptyGrid();
  for (const note of clip.notes) {
    if (note.tick < 0 || note.tick >= BAR_TICKS) continue;
    const laneId = PITCH_TO_LANE_ID.get(note.pitch);
    if (!laneId) continue;
    const step = Math.min(STEP_COUNT - 1, Math.max(0, Math.round(note.tick / STEP_TICKS)));
    const val: StepValue = note.velocity >= ACCENT_THRESHOLD ? 2 : 1;
    if (val > grid[laneId][step]) {
      grid[laneId][step] = val;
    }
  }
  return grid;
}

export interface MidiClipFromGridOptions {
  clipId?: string;
  startTick?: number;
  bars?: number;
  swing?: number;
}

const noteOrder = (a: Note, b: Note): number => a.tick - b.tick || a.pitch - b.pitch;

/**
 * Convert a 16-step grid into a valid, sorted, collision-free MidiClip.
 * Repeats the 1-bar pattern for `bars` (default 2, clamped 1..8) and applies
 * optional 16th-note swing (50..67%, shifting odd 16th steps like `swingDrums`).
 */
export function midiClipFromGrid(
  grid: StepGrid,
  options?: MidiClipFromGridOptions,
): MidiClip {
  const rawBars = options?.bars ?? 2;
  const bars = Number.isFinite(rawBars)
    ? Math.min(8, Math.max(1, Math.round(rawBars)))
    : 2;

  const rawStart = options?.startTick ?? 0;
  const startTick = Number.isFinite(rawStart)
    ? Math.max(0, Math.round(rawStart))
    : 0;

  const rawSwing = options?.swing ?? 50;
  const swing = Number.isFinite(rawSwing)
    ? Math.min(67, Math.max(50, rawSwing))
    : 50;

  const clipId = options?.clipId?.trim() || "clip-drums-seq";
  const lengthTicks = bars * BAR_TICKS;
  const swingOffset = Math.round(STEP_TICKS * (swing / 50 - 1));

  const seen = new Set<string>();
  const notes: Note[] = [];

  for (let bar = 0; bar < bars; bar++) {
    const barStart = bar * BAR_TICKS;
    for (let step = 0; step < STEP_COUNT; step++) {
      const tick = barStart + step * STEP_TICKS + (step % 2 === 1 ? swingOffset : 0);
      if (tick < 0 || tick >= lengthTicks) continue;
      const durationTicks = Math.min(STEP_TICKS, lengthTicks - tick);
      if (durationTicks < 1) continue;

      for (const lane of DRUM_LANES) {
        const val = normalizeStep(grid[lane.id]?.[step]);
        if (val === 0) continue;
        const key = `${lane.pitch}:${tick}`;
        if (seen.has(key)) continue;
        seen.add(key);
        notes.push({
          tick,
          durationTicks,
          pitch: lane.pitch,
          velocity: val === 2 ? ACCENT_VELOCITY : NORMAL_VELOCITY,
        });
      }
    }
  }

  notes.sort(noteOrder);

  // Trim same-pitch consecutive hits so swung odd steps never overlap the following step.
  const lastByPitch = new Map<number, Note>();
  for (const n of notes) {
    const prev = lastByPitch.get(n.pitch);
    if (prev && prev.tick + prev.durationTicks > n.tick) {
      prev.durationTicks = Math.max(1, n.tick - prev.tick);
    }
    lastByPitch.set(n.pitch, n);
  }

  return {
    kind: "midi",
    id: clipId,
    startTick,
    lengthTicks,
    notes,
  };
}

export interface RenderStepSequencerOptions {
  bars: number;
  swing: number;
  preset: string;
  hasDrumTrack: boolean;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function stepLabel(step: number): string {
  const beat = Math.floor(step / 4) + 1;
  const sub = ["", "e", "&", "a"][step % 4];
  return `${beat}${sub}`;
}

function velocityLabel(val: StepValue): string {
  if (val === 2) return `accent (vel ${ACCENT_VELOCITY})`;
  if (val === 1) return `normal (vel ${NORMAL_VELOCITY})`;
  return "off";
}

function padLabel(lane: DrumLane, step: number, value: StepValue) {
  return `${lane.label}, step ${step + 1} (beat ${stepLabel(step)}): ${velocityLabel(value)}`;
}

/** A single hit should preserve keyboard focus and the grid's scroll position. */
export function updatePad(pad: HTMLElement, value: StepValue) {
  const lane = DRUM_LANES.find((entry) => entry.id === pad.dataset.lane);
  if (!lane) return;
  pad.dataset.vel = String(value);
  pad.title = padLabel(lane, Number(pad.dataset.step), value);
  pad.setAttribute("aria-label", pad.title);
  pad.setAttribute("aria-pressed", String(value > 0));
}

/**
 * Render an accessible, tactile FL Studio-style 16-step drum sequencer matrix.
 */
export function renderStepSequencer(
  grid: StepGrid,
  options: RenderStepSequencerOptions,
): string {
  const bars = Number.isFinite(options.bars)
    ? Math.min(8, Math.max(1, Math.round(options.bars)))
    : 2;
  const swing = Number.isFinite(options.swing)
    ? Math.min(67, Math.max(50, Math.round(options.swing)))
    : 50;
  const preset = options.preset;
  const hasDrumTrack = Boolean(options.hasDrumTrack);

  const presetOptions = (Object.keys(BEAT_PRESET_LABELS) as BeatPresetId[])
    .map((id) => {
      const selected = preset === id ? " selected" : "";
      return `<option value="${escapeHtml(id)}"${selected}>${escapeHtml(BEAT_PRESET_LABELS[id])}</option>`;
    })
    .join("");

  const barChoices = Array.from(new Set([1, 2, 4, 8, bars])).sort((a, b) => a - b);
  const barOptions = barChoices
    .map((n) => {
      const selected = n === bars ? " selected" : "";
      return `<option value="${n}"${selected}>${n} ${n === 1 ? "bar" : "bars"}</option>`;
    })
    .join("");

  const swingText = swing === 50 ? "50% (Straight)" : `${swing}%`;

  const stepHeaders = Array.from({ length: STEP_COUNT }, (_, step) => {
    const beat = Math.floor(step / 4);
    const isDownbeat = step % 4 === 0;
    return `<span class="seq-step-num${isDownbeat ? " is-downbeat" : ""}" data-beat="${beat}" aria-hidden="true">${step + 1}</span>`;
  }).join("");

  const lanesHtml = DRUM_LANES.map((lane) => {
    const row = normalizeRow(grid[lane.id]);
    const pads = row
      .map((val, step) => {
        const beat = Math.floor(step / 4);
        const aria = padLabel(lane, step, val);
        return `<button type="button" class="seq-pad" data-lane="${escapeHtml(lane.id)}" data-pitch="${lane.pitch}" data-step="${step}" data-beat="${beat}" data-vel="${val}" aria-pressed="${val > 0 ? "true" : "false"}" aria-label="${escapeHtml(aria)}" title="${escapeHtml(aria)}"></button>`;
      })
      .join("");

    return `<div class="seq-lane" data-lane="${escapeHtml(lane.id)}" data-pitch="${lane.pitch}" style="--lane-color:${lane.color}">
      <button type="button" class="seq-lane-label" data-audition="${lane.pitch}" aria-label="Audition ${escapeHtml(lane.label)}" title="Audition ${escapeHtml(lane.label)}">
        <span class="seq-lane-dot" aria-hidden="true"></span>
        <span class="seq-lane-name">${escapeHtml(lane.label)}</span>
      </button>
      <div class="seq-pads" role="group" aria-label="${escapeHtml(lane.label)} 16-step pattern">${pads}</div>
    </div>`;
  }).join("\n");

  const applyText = hasDrumTrack ? "Apply to Drum Track" : "Create Drum Track & Apply";
  const loadDisabled = hasDrumTrack ? "" : " disabled";

  return `<section class="seq-panel" aria-label="16-Step Drum Sequencer">
  <header class="seq-header">
    <div class="seq-controls">
      <label class="seq-control" for="seq-preset">
        <span>Preset</span>
        <select id="seq-preset" aria-label="Beat preset">${presetOptions}</select>
      </label>
      <label class="seq-control" for="seq-bars">
        <span>Bars</span>
        <select id="seq-bars" aria-label="Pattern length in bars">${barOptions}</select>
      </label>
      <label class="seq-control seq-swing-control" for="seq-swing">
        <span>Swing <strong class="seq-swing-value">${swingText}</strong></span>
        <input id="seq-swing" type="range" min="50" max="67" step="1" value="${swing}" aria-label="Swing percentage">
      </label>
    </div>
    <div class="seq-actions">
      <button type="button" class="seq-btn seq-btn-primary primary" data-act="seq-apply">${applyText}</button>
      <button type="button" class="seq-btn" data-act="seq-load-clip"${loadDisabled} title="${hasDrumTrack ? "Load pattern from selected drum clip" : "Add a drum track first to load a clip"}">Load Clip</button>
      <button type="button" class="seq-btn" data-act="seq-clear">Clear</button>
    </div>
  </header>
  <div class="seq-grid" role="region" aria-label="Drum step grid">
    <div class="seq-ruler">
      <span class="seq-ruler-spacer" aria-hidden="true">Kit</span>
      <div class="seq-ruler-steps">${stepHeaders}</div>
    </div>
    ${lanesHtml}
  </div>
  <div class="seq-footer">
    <span class="seq-hint">Tap a pad to cycle through off, normal and accent. The 4/4 pattern repeats for the selected number of bars.</span>
  </div>
</section>`;
}


/* ── Step 04: Meter-Aware 1/2/4/8-Bar Direct-Clip Drum Sequencer ── */

export interface ExtendedDrumLane {
  readonly id: string;
  readonly label: string;
  readonly family: string;
  readonly pitch: number;
  readonly color: string;
}

export const EXTENDED_DRUM_LANES: readonly ExtendedDrumLane[] = [
  { id: "kick", label: "Kick", family: "Low · Kick", pitch: 36, color: "#e57350" },
  { id: "snare", label: "Snare", family: "Mid · Snare", pitch: 38, color: "#f2b56d" },
  { id: "rim", label: "Rim", family: "Wood · Rimshot", pitch: 37, color: "#d69a62" },
  { id: "clap", label: "Clap", family: "Hand · Clap", pitch: 39, color: "#d67a9f" },
  { id: "closed-hat", label: "CHat", family: "Metal · Closed Hat", pitch: 42, color: "#5cb89e" },
  { id: "open-hat", label: "OHat", family: "Metal · Open Hat", pitch: 46, color: "#56a5c4" },
  { id: "tom", label: "Tom", family: "Shell · Mid Tom", pitch: 45, color: "#9b7ee0" },
  { id: "crash", label: "Crash", family: "Cymbal · Crash", pitch: 49, color: "#e2c86b" },
  { id: "ride", label: "Ride", family: "Cymbal · Ride", pitch: 51, color: "#79b8d9" },
] as const;

export const EXTENDED_DRUM_PITCHES = new Set<number>(EXTENDED_DRUM_LANES.map((l) => l.pitch));

export interface BarStepSpec {
  barIndex: number;
  barStartRelTick: number;
  barLengthTicks: number;
  numerator: number;
  denominator: number;
  stepTicks: number;
  stepsPerBar: number;
  beatGroupSize: number;
}

export function computeClipBarSpecs(
  clipStartTick: number,
  clipLengthTicks: number,
  timeSignatures: readonly TimeSignature[],
): BarStepSpec[] {
  const meter = new MeterMap(timeSignatures.length ? [...timeSignatures] : [{ tick: 0, numerator: 4, denominator: 4 }]);
  const stepTicks = STEP_TICKS;
  const specs: BarStepSpec[] = [];
  let rel = 0;
  let barIdx = 0;
  while (rel < clipLengthTicks && barIdx < 16) {
    const abs = clipStartTick + rel;
    const sig = meter.signatureAt(abs);
    const barLen = Math.max(stepTicks, Math.round((PPQ * 4 * sig.numerator) / sig.denominator));
    const effLen = Math.min(barLen, clipLengthTicks - rel);
    const stepsPerBar = Math.max(1, Math.round(effLen / stepTicks));
    const beatGroupSize = sig.denominator === 8 && sig.numerator % 3 === 0 ? 6 : sig.denominator === 8 ? 2 : 4;
    specs.push({
      barIndex: barIdx,
      barStartRelTick: rel,
      barLengthTicks: effLen,
      numerator: sig.numerator,
      denominator: sig.denominator,
      stepTicks,
      stepsPerBar,
      beatGroupSize,
    });
    rel += barLen;
    barIdx++;
  }
  if (!specs.length) {
    specs.push({
      barIndex: 0,
      barStartRelTick: 0,
      barLengthTicks: PPQ * 4,
      numerator: 4,
      denominator: 4,
      stepTicks,
      stepsPerBar: 16,
      beatGroupSize: 4,
    });
  }
  return specs;
}

export function swungStepTick(barStartRelTick: number, stepIndex: number, stepTicks: number, swingPercent: number): number {
  const clampedSwing = Math.max(50, Math.min(67, Math.round(swingPercent)));
  const offset = stepIndex % 2 === 1 && clampedSwing > 50
    ? Math.round(stepTicks * (clampedSwing / 50 - 1))
    : 0;
  return barStartRelTick + stepIndex * stepTicks + offset;
}

export function canonicalStepIndex(relTick: number, barStartRelTick: number, stepTicks: number, stepsPerBar: number): number {
  const local = relTick - barStartRelTick;
  if (local < 0) return -1;
  const approx = Math.floor((local + stepTicks * 0.25) / stepTicks);
  return Math.max(0, Math.min(stepsPerBar - 1, approx));
}

export function readDrumBarVelocities(
  clip: MidiClip,
  spec: BarStepSpec,
): Record<string, number[]> {
  const out: Record<string, number[]> = {};
  for (const lane of EXTENDED_DRUM_LANES) {
    out[lane.id] = new Array(spec.stepsPerBar).fill(0);
  }
  const barEnd = spec.barStartRelTick + spec.barLengthTicks;
  for (const note of clip.notes) {
    if (note.tick < spec.barStartRelTick || note.tick >= barEnd) continue;
    const lane = EXTENDED_DRUM_LANES.find((l) => l.pitch === note.pitch);
    if (!lane) continue;
    const step = canonicalStepIndex(note.tick, spec.barStartRelTick, spec.stepTicks, spec.stepsPerBar);
    if (step >= 0 && step < spec.stepsPerBar) {
      out[lane.id][step] = Math.max(out[lane.id][step], note.velocity);
    }
  }
  return out;
}

export function countUnsupportedDrumNotes(clip: MidiClip): number {
  return clip.notes.filter((n) => !EXTENDED_DRUM_PITCHES.has(n.pitch)).length;
}

export function setDrumStepVelocityInClip(
  clip: MidiClip,
  spec: BarStepSpec,
  pitch: number,
  stepIndex: number,
  velocity: number,
  swingPercent = 50,
): MidiClip {
  if (stepIndex < 0 || stepIndex >= spec.stepsPerBar) return clip;
  const barEnd = spec.barStartRelTick + spec.barLengthTicks;
  const kept = clip.notes.filter((n) => {
    if (n.pitch !== pitch) return true;
    if (n.tick < spec.barStartRelTick || n.tick >= barEnd) return true;
    return canonicalStepIndex(n.tick, spec.barStartRelTick, spec.stepTicks, spec.stepsPerBar) !== stepIndex;
  });
  const vel = Math.max(0, Math.min(127, Math.round(velocity)));
  if (vel > 0) {
    const tick = Math.min(
      clip.lengthTicks - 1,
      swungStepTick(spec.barStartRelTick, stepIndex, spec.stepTicks, swingPercent),
    );
    const dur = Math.max(1, Math.min(spec.stepTicks, clip.lengthTicks - tick));
    kept.push({ tick, durationTicks: dur, pitch, velocity: vel });
  }
  return { ...clip, notes: resolveSamePitchCollisions(kept, clip.lengthTicks) };
}

export function toggleDrumStepInClip(
  clip: MidiClip,
  spec: BarStepSpec,
  pitch: number,
  stepIndex: number,
  swingPercent = 50,
  shiftGhost = false,
): MidiClip {
  const barVels = readDrumBarVelocities(clip, spec);
  const lane = EXTENDED_DRUM_LANES.find((l) => l.pitch === pitch);
  const current = lane ? (barVels[lane.id]?.[stepIndex] ?? 0) : 0;
  let nextVel: number;
  if (shiftGhost) {
    nextVel = current === 0 ? 58 : current < 80 ? 96 : current < 112 ? 124 : 0;
  } else {
    nextVel = current === 0 ? NORMAL_VELOCITY : current < ACCENT_THRESHOLD ? ACCENT_VELOCITY : 0;
  }
  return setDrumStepVelocityInClip(clip, spec, pitch, stepIndex, nextVel, swingPercent);
}

export function setDrumClipBars(
  clip: MidiClip,
  targetBars: 1 | 2 | 4 | 8,
  timeSignatures: readonly TimeSignature[],
): MidiClip {
  const meter = new MeterMap(timeSignatures.length ? [...timeSignatures] : [{ tick: 0, numerator: 4, denominator: 4 }]);
  let totalLen = 0;
  for (let b = 0; b < targetBars; b++) {
    const sig = meter.signatureAt(clip.startTick + totalLen);
    totalLen += Math.max(STEP_TICKS, Math.round((PPQ * 4 * sig.numerator) / sig.denominator));
  }
  totalLen = Math.min(LIMITS.maxTick - clip.startTick, Math.max(STEP_TICKS, totalLen));
  if (totalLen === clip.lengthTicks) return clip;
  if (totalLen < clip.lengthTicks) {
    const trimmed = clip.notes
      .filter((n) => n.tick < totalLen)
      .map((n) => ({ ...n, durationTicks: Math.max(1, Math.min(n.durationTicks, totalLen - n.tick)) }));
    return { ...clip, lengthTicks: totalLen, notes: resolveSamePitchCollisions(trimmed, totalLen) };
  }
  const oldLen = Math.max(STEP_TICKS, clip.lengthTicks);
  const expanded: Note[] = [];
  for (let offset = 0; offset < totalLen; offset += oldLen) {
    for (const n of clip.notes) {
      const t = offset + n.tick;
      if (t >= totalLen) continue;
      expanded.push({ ...n, tick: t, durationTicks: Math.max(1, Math.min(n.durationTicks, totalLen - t)) });
    }
  }
  return { ...clip, lengthTicks: totalLen, notes: resolveSamePitchCollisions(expanded, totalLen) };
}

export function copyDrumBarInClip(
  clip: MidiClip,
  srcSpec: BarStepSpec,
  dstSpec: BarStepSpec,
  swingPercent = 50,
): MidiClip {
  const srcVels = readDrumBarVelocities(clip, srcSpec);
  const dstEnd = dstSpec.barStartRelTick + dstSpec.barLengthTicks;
  const kept = clip.notes.filter((n) => {
    if (!EXTENDED_DRUM_PITCHES.has(n.pitch)) return true;
    return n.tick < dstSpec.barStartRelTick || n.tick >= dstEnd;
  });
  for (const lane of EXTENDED_DRUM_LANES) {
    const row = srcVels[lane.id] ?? [];
    for (let s = 0; s < dstSpec.stepsPerBar; s++) {
      const vel = row[s % row.length] ?? 0;
      if (vel <= 0) continue;
      const tick = Math.min(clip.lengthTicks - 1, swungStepTick(dstSpec.barStartRelTick, s, dstSpec.stepTicks, swingPercent));
      kept.push({ tick, durationTicks: Math.max(1, Math.min(dstSpec.stepTicks, clip.lengthTicks - tick)), pitch: lane.pitch, velocity: vel });
    }
  }
  return { ...clip, notes: resolveSamePitchCollisions(kept, clip.lengthTicks) };
}

export function rotateDrumLaneInClip(
  clip: MidiClip,
  spec: BarStepSpec,
  pitch: number,
  deltaSteps: number,
  swingPercent = 50,
): MidiClip {
  const barVels = readDrumBarVelocities(clip, spec);
  const lane = EXTENDED_DRUM_LANES.find((l) => l.pitch === pitch);
  if (!lane) return clip;
  const row = barVels[lane.id];
  const n = spec.stepsPerBar;
  const barEnd = spec.barStartRelTick + spec.barLengthTicks;
  const kept = clip.notes.filter((note) => !(note.pitch === pitch && note.tick >= spec.barStartRelTick && note.tick < barEnd));
  for (let s = 0; s < n; s++) {
    const srcIdx = ((s - deltaSteps) % n + n) % n;
    const vel = row[srcIdx] ?? 0;
    if (vel <= 0) continue;
    const tick = Math.min(clip.lengthTicks - 1, swungStepTick(spec.barStartRelTick, s, spec.stepTicks, swingPercent));
    kept.push({ tick, durationTicks: Math.max(1, Math.min(spec.stepTicks, clip.lengthTicks - tick)), pitch, velocity: vel });
  }
  return { ...clip, notes: resolveSamePitchCollisions(kept, clip.lengthTicks) };
}

export function clearDrumBarInClip(clip: MidiClip, spec: BarStepSpec, pitch?: number): MidiClip {
  const barEnd = spec.barStartRelTick + spec.barLengthTicks;
  const kept = clip.notes.filter((n) => {
    if (n.tick < spec.barStartRelTick || n.tick >= barEnd) return true;
    if (pitch !== undefined) return n.pitch !== pitch;
    return !EXTENDED_DRUM_PITCHES.has(n.pitch);
  });
  return { ...clip, notes: kept };
}

export function applyDrumSwingInClip(
  clip: MidiClip,
  timeSignatures: readonly TimeSignature[],
  swingPercent: number,
): MidiClip {
  const specs = computeClipBarSpecs(clip.startTick, clip.lengthTicks, timeSignatures);
  const nextNotes: Note[] = clip.notes.map((n) => {
    if (!EXTENDED_DRUM_PITCHES.has(n.pitch)) return { ...n };
    const spec = specs.find((s) => n.tick >= s.barStartRelTick && n.tick < s.barStartRelTick + s.barLengthTicks);
    if (!spec) return { ...n };
    const step = canonicalStepIndex(n.tick, spec.barStartRelTick, spec.stepTicks, spec.stepsPerBar);
    if (step < 0) return { ...n };
    const tick = Math.min(clip.lengthTicks - 1, swungStepTick(spec.barStartRelTick, step, spec.stepTicks, swingPercent));
    return { ...n, tick, durationTicks: Math.max(1, Math.min(n.durationTicks, clip.lengthTicks - tick)) };
  });
  return { ...clip, notes: resolveSamePitchCollisions(nextNotes, clip.lengthTicks) };
}

export function varyDrumBarInClip(
  clip: MidiClip,
  spec: BarStepSpec,
  swingPercent = 50,
): MidiClip {
  let next = clip;
  const n = spec.stepsPerBar;
  if (n >= 8) {
    next = setDrumStepVelocityInClip(next, spec, 38, n - 5, 58, swingPercent);
    next = setDrumStepVelocityInClip(next, spec, 38, n - 4, 114, swingPercent);
    next = setDrumStepVelocityInClip(next, spec, 45, n - 3, 96, swingPercent);
    next = setDrumStepVelocityInClip(next, spec, 45, n - 2, 108, swingPercent);
    next = setDrumStepVelocityInClip(next, spec, 38, n - 1, 122, swingPercent);
    next = setDrumStepVelocityInClip(next, spec, 46, n - 2, 84, swingPercent);
  }
  return next;
}

export interface GrooveExample {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly bars: 4;
  readonly swing: number;
}

export const GROOVE_EXAMPLES: readonly GrooveExample[] = [
  {
    id: "pocket-halftime-fill",
    name: "Pocket Half-Time (4-bar + Fill)",
    description: "Warm songwriter pocket with rim/snare backbeat, ghost notes, open-hat lift, and bar-4 tom/snare turnaround.",
    bars: 4,
    swing: 54,
  },
  {
    id: "backbeat-drive-fill",
    name: "Backbeat Drive (4-bar + Fill)",
    description: "Driving chorus groove with accented snare, syncopated kick, crash downbeat, and bar-4 fill into the next section.",
    bars: 4,
    swing: 50,
  },
] as const;

export function buildGrooveExampleClip(
  exampleId: string,
  baseClip: MidiClip,
  timeSignatures: readonly TimeSignature[],
): MidiClip {
  const example = GROOVE_EXAMPLES.find((g) => g.id === exampleId) ?? GROOVE_EXAMPLES[0];
  const resized = setDrumClipBars(
    { ...baseClip, name: example.name, notes: baseClip.notes.filter((n) => !EXTENDED_DRUM_PITCHES.has(n.pitch)) },
    example.bars,
    timeSignatures,
  );
  const specs = computeClipBarSpecs(resized.startTick, resized.lengthTicks, timeSignatures);
  let out = resized;

  for (let b = 0; b < specs.length; b++) {
    const spec = specs[b];
    const n = spec.stepsPerBar;
    const isLast = b === specs.length - 1;
    const isHalf = example.id === "pocket-halftime-fill";

    if (b === 0) out = setDrumStepVelocityInClip(out, spec, 49, 0, 102, example.swing);

    for (let s = 0; s < n; s++) {
      if (isHalf) {
        if (s === 0) out = setDrumStepVelocityInClip(out, spec, 36, s, 118, example.swing);
        if (s === 6 && n >= 12) out = setDrumStepVelocityInClip(out, spec, 36, s, 96, example.swing);
        if (s === 10 && n >= 16) out = setDrumStepVelocityInClip(out, spec, 36, s, 102, example.swing);
        if (s === 4 && n >= 8) out = setDrumStepVelocityInClip(out, spec, 37, s, 88, example.swing);
        if (s === 8 && n >= 12) out = setDrumStepVelocityInClip(out, spec, 38, s, 120, example.swing);
        if (s === 11 && n >= 16 && !isLast) out = setDrumStepVelocityInClip(out, spec, 38, s, 54, example.swing);
        if (s % 2 === 0 && !(isLast && s >= n - 4)) {
          const isOpen = s === n - 2 && b % 2 === 1;
          out = setDrumStepVelocityInClip(out, spec, isOpen ? 46 : 42, s, s % 4 === 0 ? 94 : 74, example.swing);
        }
      } else {
        if (s === 0) out = setDrumStepVelocityInClip(out, spec, 36, s, 122, example.swing);
        if (s === 6 && n >= 12) out = setDrumStepVelocityInClip(out, spec, 36, s, 98, example.swing);
        if (s === 8 && n >= 12) out = setDrumStepVelocityInClip(out, spec, 36, s, 112, example.swing);
        if (s === 4 && n >= 8) out = setDrumStepVelocityInClip(out, spec, 38, s, 122, example.swing);
        if (s === 12 && n >= 16) out = setDrumStepVelocityInClip(out, spec, 38, s, 124, example.swing);
        if (s % 2 === 0 && !(isLast && s >= n - 4)) {
          out = setDrumStepVelocityInClip(out, spec, b >= 2 ? 51 : 42, s, s % 4 === 0 ? 100 : 78, example.swing);
        }
      }
    }

    if (isLast && n >= 8) {
      out = setDrumStepVelocityInClip(out, spec, 38, n - 4, 112, example.swing);
      out = setDrumStepVelocityInClip(out, spec, 45, n - 3, 102, example.swing);
      out = setDrumStepVelocityInClip(out, spec, 45, n - 2, 110, example.swing);
      out = setDrumStepVelocityInClip(out, spec, 38, n - 1, 124, example.swing);
    }
  }
  return out;
}

export interface MeterAwareSeqRenderOptions {
  clip: MidiClip | null;
  trackName: string;
  timeSignatures: readonly TimeSignature[];
  activeBar: number;
  swing: number;
  mutedPitches: ReadonlySet<number>;
  focusLane?: string;
  focusStep?: number;
}

export function renderMeterAwareSequencer(opts: MeterAwareSeqRenderOptions): string {
  const { clip, trackName, timeSignatures, swing, mutedPitches } = opts;
  if (!clip) {
    return (
      `<section class="seq-panel" aria-label="Meter-Aware Drum Sequencer">` +
      `<header class="seq-header"><div class="seq-title-group"><h3 class="seq-title">Drum Sequencer</h3>` +
      `<p class="seq-subtitle">Add or select a drum track to program 1–8 bar grooves directly into its MIDI clip.</p></div>` +
      `<div class="seq-actions"><button type="button" class="seq-btn seq-btn-primary primary" data-act="add-track" data-kind="drum">+ Add Drum Track</button></div></header></section>`
    );
  }

  const specs = computeClipBarSpecs(clip.startTick, clip.lengthTicks, timeSignatures);
  const activeBar = Math.max(0, Math.min(specs.length - 1, opts.activeBar));
  const spec = specs[activeBar];
  const barVels = readDrumBarVelocities(clip, spec);
  const unsupportedCount = countUnsupportedDrumNotes(clip);
  const currentBars = specs.length;

  const barButtons = specs
    .map(
      (s, i) =>
        `<button type="button" class="seq-bar-tab${i === activeBar ? " active" : ""}" data-act="seq-bar" data-bar="${i}" aria-pressed="${i === activeBar}">` +
        `Bar ${i + 1} <small>${s.numerator}/${s.denominator}</small></button>`,
    )
    .join("");

  const subLabel = (beatGroup: number, beatSub: number, groupSize: number): string => {
    if (beatSub === 0) return String(beatGroup + 1);
    if (groupSize === 4) return beatSub === 1 ? "e" : beatSub === 2 ? "&" : "a";
    if (groupSize === 6) return beatSub === 3 ? "&" : "·";
    if (groupSize === 2) return "&";
    return "·";
  };
  const stepHeaders = Array.from({ length: spec.stepsPerBar }, (_, step) => {
    const beatGroup = Math.floor(step / spec.beatGroupSize);
    const beatSub = step % spec.beatGroupSize;
    const label = subLabel(beatGroup, beatSub, spec.beatGroupSize);
    return `<span class="seq-step-num${beatSub === 0 ? " is-beat" : ""}" data-step="${step}" data-beat="${beatGroup % 4}" data-beat-start="${beatSub === 0 ? "true" : "false"}">${label}</span>`;
  }).join("");

  const activeFocusLane = opts.focusLane && EXTENDED_DRUM_LANES.some((l) => l.id === opts.focusLane)
    ? opts.focusLane
    : EXTENDED_DRUM_LANES[0].id;
  const activeFocusStep = Math.max(0, Math.min(spec.stepsPerBar - 1, opts.focusStep ?? 0));

  const lanesHtml = EXTENDED_DRUM_LANES.map((lane) => {
    const row = barVels[lane.id] ?? [];
    const muted = mutedPitches.has(lane.pitch);
    const pads = row
      .map((vel, step) => {
        const beatGroup = Math.floor(step / spec.beatGroupSize);
        const beatSub = step % spec.beatGroupSize;
        const velLevel = vel === 0 ? 0 : vel < 80 ? 1 : vel < ACCENT_THRESHOLD ? 2 : 3;
        const stepState = velLevel === 0 ? "off" : velLevel === 1 ? "ghost" : velLevel === 2 ? "on" : "accent";
        const stateLabel = velLevel === 0 ? "Off" : velLevel === 1 ? "Ghost" : velLevel === 2 ? "Struck" : "Accented";
        const stateCls = velLevel === 3 ? " is-accent" : velLevel === 1 ? " is-on is-ghost" : velLevel === 2 ? " is-on" : "";
        const heightPct = vel > 0 ? Math.max(22, Math.round((vel / 127) * 100)) : 0;
        const isRoving = lane.id === activeFocusLane && step === activeFocusStep;
        return (
          `<button type="button" class="seq-pad${stateCls}" data-act="seq-pad" data-lane="${lane.id}" data-pitch="${lane.pitch}" data-step="${step}" data-beat="${beatGroup % 4}" ` +
          `data-beat-start="${beatSub === 0 ? "true" : "false"}" data-vel="${velLevel}" data-step-state="${stepState}" ` +
          `tabindex="${isRoving ? "0" : "-1"}" aria-pressed="${vel > 0}" ` +
          `aria-label="${escapeHtml(lane.label)}, Bar ${activeBar + 1}, Step ${step + 1}: ${stateLabel} (velocity ${vel})" ` +
          `title="${escapeHtml(lane.label)} · Step ${step + 1} · ${stateLabel} (Vel ${vel || 0})">` +
          `<span class="seq-pad-bar" style="height:${heightPct}%"></span></button>`
        );
      })
      .join("");

    return (
      `<div class="seq-lane${muted ? " is-muted" : ""}" data-lane="${lane.id}" style="--lane-color:${lane.color}">` +
      `<div class="seq-lane-head">` +
      `<button type="button" class="seq-lane-audition" data-act="seq-audition" data-pitch="${lane.pitch}" title="Audition ${escapeHtml(lane.label)} (${escapeHtml(lane.family)})">` +
      `<span class="seq-lane-swatch"></span><span class="seq-lane-text"><strong>${escapeHtml(lane.label)}</strong><small>${escapeHtml(lane.family)}</small></span></button>` +
      `<div class="seq-lane-tools">` +
      `<button type="button" class="seq-mini-btn${muted ? " active" : ""}" data-act="seq-mute-lane" data-pitch="${lane.pitch}" aria-pressed="${muted}" title="Mute ${escapeHtml(lane.label)}">M</button>` +
      `<button type="button" class="seq-mini-btn" data-act="seq-rotate" data-pitch="${lane.pitch}" data-dir="-1" title="Rotate ${escapeHtml(lane.label)} left">‹</button>` +
      `<button type="button" class="seq-mini-btn" data-act="seq-rotate" data-pitch="${lane.pitch}" data-dir="1" title="Rotate ${escapeHtml(lane.label)} right">›</button>` +
      `<button type="button" class="seq-mini-btn" data-act="seq-clear-lane" data-pitch="${lane.pitch}" title="Clear ${escapeHtml(lane.label)} in Bar ${activeBar + 1}">×</button>` +
      `</div></div>` +
      `<div class="seq-pads" style="--seq-steps:${spec.stepsPerBar}">${pads}</div>` +
      `</div>`
    );
  }).join("");

  const grooveOptions = GROOVE_EXAMPLES.map(
    (g) => `<option value="${g.id}">${escapeHtml(g.name)}</option>`,
  ).join("");

  const barChoices = ([1, 2, 4, 8] as const)
    .map((b) => `<option value="${b}"${currentBars === b ? " selected" : ""}>${b} ${b === 1 ? "bar" : "bars"}</option>`)
    .join("");

  return (
    `<section class="seq-panel seq-direct" aria-label="Meter-Aware Drum Sequencer">` +
    `<header class="seq-header">` +
    `<div class="seq-title-group">` +
    `<h3 class="seq-title">Drum Sequencer · ${escapeHtml(trackName)}</h3>` +
    `<p class="seq-subtitle">Editing ordinary MIDI notes live (${spec.numerator}/${spec.denominator} · ${spec.stepsPerBar} steps/bar${unsupportedCount > 0 ? ` · ${unsupportedCount} extra pitch note(s) preserved` : ""}).</p>` +
    `</div>` +
    `<div class="seq-controls">` +
    `<label class="seq-control"><span>Example</span><select id="seq-groove-example" aria-label="Original groove examples"><option value="">Load groove…</option>${grooveOptions}</select></label>` +
    `<label class="seq-control"><span>Length</span><select id="seq-direct-bars" aria-label="Drum pattern length in bars">${barChoices}</select></label>` +
    `<label class="seq-control seq-swing-control"><span>Swing <strong class="seq-swing-value">${swing === 50 ? "Straight" : swing + "%"}</strong></span>` +
    `<input id="seq-direct-swing" type="range" min="50" max="67" step="1" value="${swing}" aria-label="Non-compounding drum swing"></label>` +
    `</div>` +
    `<div class="seq-actions">` +
    `<button type="button" class="seq-btn seq-btn-preview" data-act="seq-preview-bar" title="Audition Bar ${activeBar + 1} without changing the project">Preview Bar</button>` +
    `<button type="button" class="seq-btn" data-act="seq-copy-bar" ${specs.length > 1 ? "" : "disabled"} title="Copy Bar ${activeBar + 1} to the next bar">Copy → Next</button>` +
    `<button type="button" class="seq-btn" data-act="seq-vary" title="Add ghost snare and turnaround fill to Bar ${activeBar + 1}">Vary / Fill</button>` +
    `<button type="button" class="seq-btn" data-act="seq-clear-bar" title="Clear visible lanes in Bar ${activeBar + 1}">Clear Bar</button>` +
    `</div>` +
    `</header>` +
    `<div class="seq-bar-strip" role="tablist" aria-label="Pattern bars">${barButtons}<span class="seq-subdiv-badge">${spec.numerator}/${spec.denominator} · ${spec.beatGroupSize === 4 ? "16th (groups of 4)" : spec.beatGroupSize === 6 ? "16th (groups of 6)" : `groups of ${spec.beatGroupSize}`}</span></div>` +
    `<div class="seq-grid" role="region" aria-label="Drum step grid" data-active-bar="${activeBar}">` +
    `<div class="seq-ruler"><span class="seq-ruler-spacer">Kit / Family</span>` +
    `<div class="seq-ruler-steps" style="--seq-steps:${spec.stepsPerBar}">${stepHeaders}</div></div>` +
    `${lanesHtml}</div>` +
    `<div class="seq-footer"><span class="seq-hint">Click pad: Off → Normal → Accent · Shift+Click: Ghost → Med → Accent · Changes sync live with Piano Roll.</span></div>` +
    `</section>`
  );
}
