// Standalone Ableton / Logic-style Arpeggiator & Bassline Generator.
// Pure MIDI clip generation from any ChordClip plus a lightweight HTML panel renderer.
import { PPQ, type ChordClip, type MidiClip, type Note } from "../storage/project.ts";
import { parseChord, pitchClass } from "../theory/chords.ts";
import { voiceChord } from "../theory/voicing.ts";

export type ArpPattern =
  | "up"
  | "down"
  | "up-down"
  | "chord-pulse"
  | "bass-root-fifth"
  | "bass-octave"
  | "bass-walking";

export type ArpInstrument = "synth" | "epiano" | "piano" | "guitar" | "bass";

export interface ArpConfig {
  pattern: ArpPattern;
  rateTicks: number;
  octaves: 1 | 2;
  gate: number;
  velocity: number;
  instrument: ArpInstrument;
}

export const ARP_PATTERNS: Array<{ id: ArpPattern; label: string; category: "arp" | "bass" }> = [
  { id: "up", label: "Up", category: "arp" },
  { id: "down", label: "Down", category: "arp" },
  { id: "up-down", label: "Up-Down", category: "arp" },
  { id: "chord-pulse", label: "Chord Pulse", category: "arp" },
  { id: "bass-root-fifth", label: "Root-Fifth", category: "bass" },
  { id: "bass-octave", label: "Octave Pump", category: "bass" },
  { id: "bass-walking", label: "Walking Bass", category: "bass" },
];

export const ARP_RATES: ReadonlyArray<{ label: string; ticks: number }> = [
  { label: "1/4", ticks: PPQ },
  { label: "1/8", ticks: PPQ / 2 },
  { label: "1/8T", ticks: PPQ / 3 },
  { label: "1/16", ticks: PPQ / 4 },
];

export const ARP_INSTRUMENTS: ReadonlyArray<{ id: ArpInstrument; label: string }> = [
  { id: "synth", label: "Synth" },
  { id: "epiano", label: "E-Piano" },
  { id: "piano", label: "Piano" },
  { id: "guitar", label: "Guitar" },
  { id: "bass", label: "Bass" },
];

export const DEFAULT_ARP_CONFIG: ArpConfig = {
  pattern: "up",
  rateTicks: PPQ / 2,
  octaves: 1,
  gate: 0.8,
  velocity: 96,
  instrument: "synth",
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function clampInt(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function uniqueSortedPitches(pitches: number[]): number[] {
  const set = new Set<number>();
  for (const p of pitches) {
    if (Number.isFinite(p)) set.add(clampInt(p, 0, 127));
  }
  return Array.from(set).sort((a, b) => a - b);
}

function expandAcrossOctaves(basePitches: number[], octaves: 1 | 2): number[] {
  const base = uniqueSortedPitches(basePitches);
  if (octaves === 1 || base.length === 0) return base;
  const expanded = [...base];
  for (const p of base) {
    if (p + 12 <= 127) expanded.push(p + 12);
  }
  return uniqueSortedPitches(expanded);
}

function buildUpDownSequence(pitches: number[]): number[] {
  if (pitches.length <= 2) return pitches;
  const desc = pitches.slice(1, -1).reverse();
  return [...pitches, ...desc];
}

function fifthSemitonesForQuality(quality: string): number {
  if (quality === "dim" || quality === "dim7" || quality === "m7b5") return 6;
  if (quality === "aug") return 8;
  return 7;
}

function extractBassRoot(symbol: string): number | null {
  try {
    return clampInt(voiceChord(symbol).bass, 0, 127);
  } catch {
    return null;
  }
}

function buildBassSequence(
  symbol: string,
  pattern: "bass-root-fifth" | "bass-octave" | "bass-walking",
  octaves: 1 | 2,
): number[] | null {
  let parsed: ReturnType<typeof parseChord>;
  let voiced: ReturnType<typeof voiceChord>;
  try {
    parsed = parseChord(symbol);
    voiced = voiceChord(symbol);
  } catch {
    return null;
  }

  const root = clampInt(voiced.bass, 0, 127);
  const fifth = clampInt(root + fifthSemitonesForQuality(parsed.quality), 0, 127);
  const octUp = clampInt(root + 12, 0, 127);

  if (pattern === "bass-root-fifth") {
    if (octaves === 2) {
      return [root, fifth, octUp, clampInt(fifth + 12, 0, 127)];
    }
    return [root, fifth];
  }

  if (pattern === "bass-octave") {
    if (octaves === 2) {
      return [root, octUp, clampInt(root + 24, 0, 127), octUp];
    }
    return [root, octUp];
  }

  // bass-walking: build ascending chord tones from the bass root.
  const rootPc = root % 12;
  const chordTones: number[] = [root];
  for (const noteName of parsed.notes) {
    const pc = pitchClass(noteName);
    const offset = (pc - rootPc + 12) % 12;
    if (offset > 0) chordTones.push(clampInt(root + offset, 0, 127));
  }
  const uniqueTones = uniqueSortedPitches(chordTones);
  if (uniqueTones.length < 4 && octUp > uniqueTones[uniqueTones.length - 1]) {
    uniqueTones.push(octUp);
  }
  return octaves === 2 ? expandAcrossOctaves(uniqueTones, 2) : uniqueTones;
}

/**
 * Guarantees Project v2 MIDI invariants:
 * - Every note has integer tick in [0, clipLengthTicks - 1]
 * - durationTicks >= 1 and tick + durationTicks <= clipLengthTicks
 * - pitch in 0..127, velocity in 1..127
 * - Zero same-pitch overlaps or duplicate onsets
 */
function resolveSamePitchCollisions(notes: Note[], clipLengthTicks: number): Note[] {
  if (clipLengthTicks <= 0 || notes.length === 0) return [];

  const maxTick = clipLengthTicks - 1;
  const normalized: Note[] = [];
  for (const n of notes) {
    if (!Number.isFinite(n.tick) || !Number.isFinite(n.durationTicks)) continue;
    const tick = clampInt(n.tick, 0, maxTick);
    const maxDur = clipLengthTicks - tick;
    if (maxDur < 1) continue;
    normalized.push({
      tick,
      durationTicks: clampInt(n.durationTicks, 1, maxDur),
      pitch: clampInt(n.pitch, 0, 127),
      velocity: clampInt(n.velocity, 1, 127),
    });
  }

  normalized.sort(
    (a, b) =>
      a.tick - b.tick ||
      a.pitch - b.pitch ||
      b.velocity - a.velocity ||
      b.durationTicks - a.durationTicks,
  );

  const lastByPitch = new Map<number, Note>();
  const resolved: Note[] = [];

  for (const note of normalized) {
    const prev = lastByPitch.get(note.pitch);
    if (!prev) {
      resolved.push(note);
      lastByPitch.set(note.pitch, note);
      continue;
    }

    if (note.tick === prev.tick) {
      prev.velocity = Math.max(prev.velocity, note.velocity);
      prev.durationTicks = Math.min(
        clipLengthTicks - prev.tick,
        Math.max(prev.durationTicks, note.durationTicks),
      );
      continue;
    }

    if (prev.tick + prev.durationTicks > note.tick) {
      prev.durationTicks = Math.max(1, note.tick - prev.tick);
    }

    resolved.push(note);
    lastByPitch.set(note.pitch, note);
  }

  resolved.sort((a, b) => a.tick - b.tick || a.pitch - b.pitch);
  return resolved;
}

/**
 * Pure Arpeggiator & Bassline generator: converts a ChordClip into an editable MidiClip.
 * Gracefully skips empty or unparseable chord events without throwing.
 */
export function generateArpClip(
  chordClip: ChordClip,
  config: ArpConfig,
  clipId?: string,
): MidiClip {
  const id = clipId && clipId.trim() ? clipId.trim() : `${chordClip.id || "clip"}-arp`;
  const startTick = Number.isFinite(chordClip.startTick) ? Math.max(0, Math.round(chordClip.startTick)) : 0;
  const clipLength = Number.isFinite(chordClip.lengthTicks) ? Math.max(0, Math.round(chordClip.lengthTicks)) : 0;

  if (clipLength <= 0 || !Array.isArray(chordClip.chords) || chordClip.chords.length === 0) {
    return { kind: "midi", id, startTick, lengthTicks: clipLength, notes: [] };
  }

  const stepTicks =
    typeof config.rateTicks === "number" && Number.isFinite(config.rateTicks) && config.rateTicks >= 1
      ? Math.round(config.rateTicks)
      : PPQ / 2;
  const octaves: 1 | 2 = config.octaves === 2 ? 2 : 1;
  const gate =
    typeof config.gate === "number" && Number.isFinite(config.gate)
      ? clamp(config.gate, 0.05, 1)
      : DEFAULT_ARP_CONFIG.gate;
  const velocity =
    typeof config.velocity === "number" && Number.isFinite(config.velocity)
      ? clampInt(config.velocity, 1, 127)
      : DEFAULT_ARP_CONFIG.velocity;
  const pattern = config.pattern;

  const sortedChords = [...chordClip.chords].sort((a, b) => a.tick - b.tick);
  const rawNotes: Note[] = [];

  for (let i = 0; i < sortedChords.length; i++) {
    const ev = sortedChords[i];
    if (!ev || typeof ev.symbol !== "string" || !ev.symbol.trim()) continue;
    if (!Number.isFinite(ev.tick) || !Number.isFinite(ev.durationTicks)) continue;

    const chordStart = Math.max(0, Math.round(ev.tick));
    const chordEnd = Math.min(clipLength, chordStart + Math.max(0, Math.round(ev.durationTicks)));
    if (chordStart >= chordEnd || chordStart >= clipLength) continue;

    const totalSteps = Math.ceil((chordEnd - chordStart) / stepTicks);

    if (
      pattern === "bass-root-fifth" ||
      pattern === "bass-octave" ||
      pattern === "bass-walking"
    ) {
      const seq = buildBassSequence(ev.symbol, pattern, octaves);
      if (!seq || seq.length === 0) continue;

      const nextChord = sortedChords[i + 1];
      const nextRoot =
        pattern === "bass-walking" && nextChord && typeof nextChord.symbol === "string"
          ? extractBassRoot(nextChord.symbol)
          : null;

      let prevPitch = seq[0];
      for (let step = 0, tick = chordStart; tick < chordEnd; step++, tick += stepTicks) {
        const remainingChordTicks = chordEnd - tick;
        const durationTicks = Math.max(
          1,
          Math.min(Math.round(stepTicks * gate), remainingChordTicks, clipLength - tick),
        );

        let pitch = seq[step % seq.length];
        if (pattern === "bass-walking" && totalSteps >= 2 && step === totalSteps - 1 && nextRoot !== null) {
          const approach = prevPitch <= nextRoot ? nextRoot - 1 : nextRoot + 1;
          pitch = clampInt(approach, 0, 127);
        }

        rawNotes.push({ tick, durationTicks, pitch: clampInt(pitch, 0, 127), velocity });
        prevPitch = pitch;
      }
      continue;
    }

    // Arpeggiator patterns: "up" | "down" | "up-down" | "chord-pulse"
    let voiced: ReturnType<typeof voiceChord>;
    try {
      voiced = voiceChord(ev.symbol);
    } catch {
      continue;
    }

    const tones = expandAcrossOctaves(voiced.pad, octaves);
    if (tones.length === 0) continue;

    if (pattern === "chord-pulse") {
      for (let tick = chordStart; tick < chordEnd; tick += stepTicks) {
        const remainingChordTicks = chordEnd - tick;
        const durationTicks = Math.max(
          1,
          Math.min(Math.round(stepTicks * gate), remainingChordTicks, clipLength - tick),
        );
        for (const pitch of tones) {
          rawNotes.push({ tick, durationTicks, pitch, velocity });
        }
      }
      continue;
    }

    const seq =
      pattern === "down"
        ? [...tones].reverse()
        : pattern === "up-down"
          ? buildUpDownSequence(tones)
          : tones;

    for (let step = 0, tick = chordStart; tick < chordEnd; step++, tick += stepTicks) {
      const remainingChordTicks = chordEnd - tick;
      const durationTicks = Math.max(
        1,
        Math.min(Math.round(stepTicks * gate), remainingChordTicks, clipLength - tick),
      );
      const pitch = seq[step % seq.length];
      rawNotes.push({ tick, durationTicks, pitch, velocity });
    }
  }

  return {
    kind: "midi",
    id,
    startTick,
    lengthTicks: clipLength,
    notes: resolveSamePitchCollisions(rawNotes, clipLength),
  };
}

/**
 * Renders an Ableton / Logic-inspired Arpeggiator & Bassline Generator panel.
 * Emits `data-arp-field` attributes for parameter controls and `data-act="arp-generate"`
 * for one-click MIDI track generation.
 */
export interface ArpPanelContext {
  targetTrackName?: string;
  canReplace?: boolean;
}

export function renderArpPanel(config: ArpConfig, chordTrackName?: string, ctx?: ArpPanelContext): string {
  const arpOptions = ARP_PATTERNS.filter((p) => p.category === "arp")
    .map(
      (p) =>
        `<option value="${p.id}"${config.pattern === p.id ? " selected" : ""}>${escapeHtml(p.label)}</option>`,
    )
    .join("");
  const bassOptions = ARP_PATTERNS.filter((p) => p.category === "bass")
    .map(
      (p) =>
        `<option value="${p.id}"${config.pattern === p.id ? " selected" : ""}>${escapeHtml(p.label)}</option>`,
    )
    .join("");

  const rateButtons = ARP_RATES.map((r) => {
    const active = Math.round(config.rateTicks) === r.ticks;
    return `<button type="button" class="arp-rate-btn${active ? " is-active" : ""}" data-arp-field="rateTicks" data-value="${r.ticks}" aria-pressed="${active}">${r.label}</button>`;
  }).join("");

  const octaveButtons = ([1, 2] as const)
    .map((oct) => {
      const active = config.octaves === oct;
      return `<button type="button" class="arp-oct-btn${active ? " is-active" : ""}" data-arp-field="octaves" data-value="${oct}" aria-pressed="${active}">${oct} Oct</button>`;
    })
    .join("");

  const gatePct = clampInt(
    (Number.isFinite(config.gate) ? config.gate : DEFAULT_ARP_CONFIG.gate) * 100,
    25,
    100,
  );

  const instrumentOptions = ARP_INSTRUMENTS.map(
    (inst) =>
      `<option value="${inst.id}"${config.instrument === inst.id ? " selected" : ""}>${escapeHtml(inst.label)}</option>`,
  ).join("");

  const instLabel = ARP_INSTRUMENTS.find((i) => i.id === config.instrument)?.label ?? config.instrument;
  const sourceName = chordTrackName && chordTrackName.trim() ? chordTrackName.trim() : "Chord Track";
  const destName = ctx?.canReplace && ctx.targetTrackName
    ? ctx.targetTrackName
    : `New ${instLabel} track`;
  const sourceLabel = `<div class="arp-routing-strip" aria-label="Arp signal routing">` +
    `<span class="arp-source">Source: <strong>${escapeHtml(sourceName)}</strong></span>` +
    `<span class="arp-route-arrow" aria-hidden="true">→</span>` +
    `<span class="arp-sound-chip">Sound: <strong>${escapeHtml(instLabel)}</strong></span>` +
    `<span class="arp-route-arrow" aria-hidden="true">→</span>` +
    `<span class="arp-dest-chip">Destination: <strong>${escapeHtml(destName)}</strong></span>` +
    `</div>`;

  return [
    `<section class="arp-panel" aria-label="Arpeggiator and Bassline Generator">`,
    `  <header class="arp-panel-header">`,
    `    <h3 class="arp-panel-title">Arp &amp; Bassline Generator</h3>`,
    `    ${sourceLabel}`,
    `  </header>`,
    `  <div class="arp-controls">`,
    `    <label class="arp-field">`,
    `      <span class="arp-label">Pattern</span>`,
    `      <select class="arp-select" name="pattern" data-arp-field="pattern">`,
    `        <optgroup label="Arpeggiator">${arpOptions}</optgroup>`,
    `        <optgroup label="Bassline">${bassOptions}</optgroup>`,
    `      </select>`,
    `    </label>`,
    `    <div class="arp-field">`,
    `      <span class="arp-label">Rate</span>`,
    `      <div class="arp-btn-group" role="group" aria-label="Arp Rate">${rateButtons}</div>`,
    `    </div>`,
    `    <div class="arp-field">`,
    `      <span class="arp-label">Octaves</span>`,
    `      <div class="arp-btn-group" role="group" aria-label="Octaves">${octaveButtons}</div>`,
    `    </div>`,
    `    <label class="arp-field">`,
    `      <span class="arp-label">Gate <output class="arp-gate-value">${gatePct}%</output></span>`,
    `      <input class="arp-slider" type="range" name="gate" min="25" max="100" step="5" value="${gatePct}" data-arp-field="gate" />`,
    `    </label>`,
    `    <label class="arp-field">`,
    `      <span class="arp-label">Instrument</span>`,
    `      <select class="arp-select" name="instrument" data-arp-field="instrument">${instrumentOptions}</select>`,
    `    </label>`,
    `  </div>`,
    `  <div class="arp-panel-footer">`,
    `    <button type="button" class="arp-preview-btn" data-act="arp-preview" title="Audition the current pattern without creating or replacing a track">Preview Pattern</button>`,
    `    <span class="arp-footer-sep" aria-hidden="true"></span>`,
    `    <button type="button" class="arp-generate-btn primary" data-act="arp-generate">Generate MIDI Track</button>`,
    ctx?.canReplace && ctx.targetTrackName
      ? `    <button type="button" class="arp-replace-btn" data-act="arp-replace" title="Replace clips on ${escapeHtml(ctx.targetTrackName)}">Replace ${escapeHtml(ctx.targetTrackName)}</button>`
      : ``,
    `  </div>`,
    `</section>`,
  ].join("\n");
}
