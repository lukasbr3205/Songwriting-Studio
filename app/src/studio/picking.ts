import { LIMITS, PPQ, type Note, type PickingStepSpec } from "../storage/project.ts";
import { parsePattern, presets, tuning } from "../theory/pattern.ts";

export { parsePattern, presets, tuning };

export interface PickNotesOptions {
  /** Optional per-step velocity/accent/sustain metadata aligned 1:1 with pattern steps. */
  stepSpecs?: readonly PickingStepSpec[];
  /** Optional active time signature for compound (e.g. 6/8) downbeat accents. */
  meter?: { numerator: number; denominator: number };
}

export interface PatternVoicingAnalysis {
  /** 1-based physical string numbers targeted by the pattern that are currently muted (-1). */
  mutedStrings: number[];
  /** 1-based step indices that hit only muted strings (silent steps despite non-rest tokens). */
  silentSteps: number[];
  /** True when both B and A appear in the pattern but the voicing has <2 sounding strings. */
  bassDoubled: boolean;
  /** Human-readable preview note shown before committing. */
  summary: string;
}

/**
 * Inspect how a picking pattern interacts with a specific voicing (muted strings,
 * missing alternate bass) so the user sees the exact musical result before committing.
 */
export function analyzePatternOnVoicing(
  frets: readonly number[],
  capo: number,
  pattern: string,
): PatternVoicingAnalysis {
  if (pattern === "strum" || frets.length !== 6) {
    const sounding = frets.filter((f) => f >= 0).length;
    return {
      mutedStrings: [],
      silentSteps: [],
      bassDoubled: false,
      summary: sounding === 0 ? "All strings muted — strum will be silent." : `Strums ${sounding} sounding string${sounding === 1 ? "" : "s"}.`,
    };
  }
  const strings = tuning.map((open, i) => (frets[i] < 0 ? -1 : open + frets[i] + capo));
  const activeCount = strings.filter((p) => p >= 0).length;
  let tokens: string[];
  try {
    tokens = parsePattern(pattern);
  } catch {
    return { mutedStrings: [], silentSteps: [], bassDoubled: false, summary: "Pattern syntax incomplete." };
  }
  const mutedSet = new Set<number>();
  const silentSteps: number[] = [];
  let usesB = false;
  let usesA = false;
  tokens.forEach((tok, idx) => {
    if (tok === "-") return;
    const parts = tok.split("+");
    let soundingInStep = 0;
    for (const part of parts) {
      if (part === "B") {
        usesB = true;
        if (activeCount >= 1) soundingInStep++;
      } else if (part === "A") {
        usesA = true;
        if (activeCount >= 1) soundingInStep++;
      } else {
        const phys = Number(part);
        const pitch = strings[6 - phys];
        if (pitch < 0) mutedSet.add(phys);
        else soundingInStep++;
      }
    }
    if (soundingInStep === 0) silentSteps.push(idx + 1);
  });
  const mutedStrings = [...mutedSet].sort((a, b) => b - a);
  const bassDoubled = usesB && usesA && activeCount < 2;
  const notes: string[] = [];
  if (activeCount === 0) {
    notes.push("All strings are muted — pattern will be silent.");
  } else {
    if (mutedStrings.length) {
      notes.push(`String${mutedStrings.length > 1 ? "s" : ""} ${mutedStrings.join(", ")} muted (skipped in place)`);
    }
    if (bassDoubled) {
      notes.push("Only 1 bass string sounding (A falls back to B)");
    }
    if (!notes.length) {
      notes.push(`${tokens.length}-step pattern · all targeted strings active`);
    }
  }
  return { mutedStrings, silentSteps, bassDoubled, summary: notes.join(" · ") };
}

/**
 * Editable notes relative to one chord, in integer project ticks.
 * B and A follow the two lowest sounding strings, even on crossed voicings.
 * Explicitly muted strings make no attack and still consume their step.
 */
export function pickNotes(
  frets: readonly number[],
  capo: number,
  pattern: string,
  step: number,
  duration: number,
  options?: PickNotesOptions,
): Note[] {
  if (
    frets.length !== 6 ||
    !Number.isInteger(capo) ||
    capo < 0 ||
    capo > LIMITS.maxCapo ||
    !tuning.every(
      (_, i) =>
        Number.isInteger(frets[i]) &&
        frets[i] >= -1 &&
        frets[i] <= LIMITS.maxFret &&
        (frets[i] < 0 || frets[i] + capo <= LIMITS.maxFret),
    )
  )
    throw Error("Choose six valid guitar frets and a capo position.");
  if (
    ![step, duration].every(
      (n) => Number.isInteger(n) && n > 0 && n <= LIMITS.maxTick,
    )
  )
    throw Error(
      "Picking step and chord length must be positive project ticks.",
    );

  const strings = tuning.map((open, i) =>
    frets[i] < 0 ? -1 : open + frets[i] + capo,
  );
  const active = strings.filter((p) => p >= 0);
  const basses = [...active].sort((a, b) => a - b);
  const resolve = (token: string) =>
    token === "B"
      ? basses[0]
      : token === "A"
        ? (basses[1] ?? basses[0])
        : strings[6 - Number(token)];

  const notes: Note[] = [];
  const previous = new Map<number, Note>();
  // The piano roll has one cell per pitch and tick, including for unisons.
  function attack(
    pitch: number,
    tick: number,
    length: number,
    velocity: number,
  ) {
    if (tick >= duration) return;
    const clampedLen = Math.min(duration - tick, length);
    if (clampedLen <= 0) return;
    const last = previous.get(pitch);
    if (last) {
      if (last.tick === tick) return;
      last.durationTicks = Math.min(last.durationTicks, tick - last.tick);
    }
    if (notes.length >= LIMITS.notesPerClip)
      throw Error(
        "Too many picked notes. Shorten the section or choose a slower subdivision.",
      );
    const note = {
      pitch,
      tick,
      durationTicks: clampedLen,
      velocity: Math.max(1, Math.min(127, Math.round(velocity))),
    };
    previous.set(pitch, note);
    notes.push(note);
  }

  if (pattern === "strum") {
    const spacing = Math.min(PPQ / 48, Math.floor(duration / 6));
    active.forEach((pitch, i) =>
      attack(pitch, i * spacing, duration, 89 - i * 3),
    );
    return notes;
  }

  const sequence = parsePattern(pattern).map((token) =>
    token === "-"
      ? []
      : token
          .split("+")
          .map(resolve)
          .filter((p) => p >= 0),
  );
  if (sequence.every((chord) => !chord.length)) return notes;
  const specs = options?.stepSpecs;
  const isCompound =
    options?.meter?.denominator === 8 && options.meter.numerator % 3 === 0;
  const accentPeriod = isCompound ? Math.round(PPQ * 1.5) : PPQ;

  const maxSteps = LIMITS.notesPerClip * 4;
  for (let tick = 0, i = 0; tick < duration; tick += step, i++) {
    if (i >= maxSteps)
      throw Error(
        "Too many picking steps. Shorten the section or choose a slower subdivision.",
      );
    const stepIdx = i % sequence.length;
    const spec = specs && specs.length === sequence.length ? specs[stepIdx] : undefined;
    for (const pitch of sequence[stepIdx]) {
      const thumb = pitch === basses[0] || pitch === basses[1];
      const baseVel = spec?.velocity ?? (thumb ? 79 : 69);
      const accentBoost =
        spec?.accent === true
          ? 12
          : spec?.accent === false
            ? 0
            : tick % accentPeriod === 0
              ? 8
              : 0;
      const sustainMult = spec?.sustainSteps ?? (thumb ? 2 : 3);
      attack(pitch, tick, step * sustainMult, baseVel + accentBoost);
    }
  }
  return notes;
}
