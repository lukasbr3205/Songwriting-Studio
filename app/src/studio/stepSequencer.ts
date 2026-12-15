// Standalone FL Studio-style 16-step Drum Machine & Step Sequencer module.
// Produces validated, collision-free MidiClips at 16th-note resolution (120 ticks/step, 1920 ticks/bar).
import { PPQ, type MidiClip, type Note } from "../storage/project.ts";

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
