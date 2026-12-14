import { LIMITS, PPQ, type Note } from "../storage/project.ts";

// Low E through high e. Physical string numbers run in the opposite direction.
export const tuning = [40, 45, 50, 55, 59, 64] as const;

export const presets: Record<string, string> = {
  "Travis picking": "B+2 3 A 1 B 2 A 3",
  "Forward roll": "B 3 2 1 A 3 2 1",
  "Reverse roll": "B 1 2 3 A 1 2 3",
  Pinch: "B+1 - 3+2 - A+1 - 3+2 -",
  "Six-step arpeggio": "B 3 2 1 2 3",
  "Syncopated bass": "B - 3 1+2 - A 3 2",
};

/** One token per subdivision. Plus joins strings attacked together. */
export function parsePattern(text: string): string[] {
  const tokens = text.trim().toUpperCase().split(/\s+/);
  if (!tokens[0] || tokens.length > 64)
    throw Error("Enter 1–64 picking steps separated by spaces.");
  for (const [index, token] of tokens.entries()) {
    if (token === "-") continue;
    const strings = token.split("+");
    if (
      strings.length > 6 ||
      strings.some((s) => !/^[1-6BA]$/.test(s)) ||
      new Set(strings).size !== strings.length
    )
      throw Error(
        "Check step " +
          (index + 1) +
          ". Use 6–1, B or A for bass, + for a pinch, or - to skip a step.",
      );
  }
  return tokens;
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
): Note[] {
  if (
    frets.length !== 6 ||
    !tuning.every(
      (_, i) => Number.isInteger(frets[i]) && frets[i] >= -1 && frets[i] <= 24,
    ) ||
    !Number.isInteger(capo) ||
    capo < 0 ||
    capo > 12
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
      durationTicks: Math.min(duration - tick, length),
      velocity,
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
  for (let tick = 0, i = 0; tick < duration; tick += step, i++) {
    for (const pitch of sequence[i % sequence.length]) {
      const thumb = pitch === basses[0] || pitch === basses[1];
      const accent = tick % PPQ === 0 ? 8 : 0;
      attack(pitch, tick, step * (thumb ? 2 : 3), (thumb ? 79 : 69) + accent);
    }
  }
  return notes;
}
