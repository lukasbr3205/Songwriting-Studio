import { chordNotes, parseChord, pitchClass } from "../../theory/chords.ts";

export type MelodyStarterStyle =
  | "pop-hook"
  | "chord-anchor"
  | "tension-resolve"
  | "pentatonic-soul"
  | "chromatic-blues";

export interface GeneratedMelodyNote {
  readonly id: string;
  readonly startStep: number;
  readonly durationSteps: number;
  readonly pitch: number;
  readonly velocity: number;
}

export interface GeneratorChordInput {
  readonly symbol: string;
  readonly startStep: number;
  readonly durationSteps: number;
}

export interface MelodyStarterPreset {
  readonly id: MelodyStarterStyle;
  readonly label: string;
  readonly description: string;
}

export const MELODY_STARTER_PRESETS: readonly MelodyStarterPreset[] = [
  {
    id: "pop-hook",
    label: "Pop Hook",
    description: "Catchy singable motif with stepwise motion & rhythmic repetition.",
  },
  {
    id: "chord-anchor",
    label: "Chord Anchor",
    description: "Lands solidly on the 1st, 3rd, and 5th of every Studio chord.",
  },
  {
    id: "tension-resolve",
    label: "Tension & Resolve",
    description: "Uses expressive 4→3 and 2→1 suspensions that resolve cleanly into chord tones.",
  },
  {
    id: "pentatonic-soul",
    label: "Soul / R&B Riff",
    description: "Syncopated pentatonic phrases with warm phrasing.",
  },
  {
    id: "chromatic-blues",
    label: "Chromatic Lift",
    description: "Tasteful chromatic approach notes (♭3, ♯4, ♭7) leading into chord tones.",
  },
] as const;

const MIN_PITCH = 48; // C3
const MAX_PITCH = 84; // C6

const MODE_INTERVALS: Record<string, readonly number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  maj: [0, 2, 4, 5, 7, 9, 11],
  ionian: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  min: [0, 2, 3, 5, 7, 8, 10],
  aeolian: [0, 2, 3, 5, 7, 8, 10],
  "natural minor": [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  locrian: [0, 1, 3, 5, 6, 8, 10],
  "harmonic minor": [0, 2, 3, 5, 7, 8, 11],
  "melodic minor": [0, 2, 3, 5, 7, 9, 11],
};

const MINOR_FAMILY_MODES = new Set([
  "minor",
  "min",
  "aeolian",
  "natural minor",
  "dorian",
  "phrygian",
  "locrian",
  "harmonic minor",
  "melodic minor",
]);

interface ResolvedChordWindow {
  readonly startStep: number;
  readonly endStep: number;
  readonly rootPc: number;
  readonly chordPcs: readonly number[];
  readonly isMinorLike: boolean;
}

interface DraftNote {
  startStep: number;
  durationSteps: number;
  pitch: number;
  velocity: number;
}

function mod12(n: number): number {
  return ((n % 12) + 12) % 12;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function foldPitchToRange(pitch: number, min = MIN_PITCH, max = MAX_PITCH): number {
  let p = Math.round(pitch);
  while (p < min) p += 12;
  while (p > max) p -= 12;
  return clamp(p, min, max);
}

function normalizeMode(mode: string): string {
  return mode.trim().toLowerCase().replace(/[_-]+/g, " ");
}

function safePitchClass(note: string, fallback = 0): number {
  try {
    return pitchClass(note);
  } catch {
    return fallback;
  }
}

function getScalePitchClasses(keyPc: number, mode: string): readonly number[] {
  const intervals = MODE_INTERVALS[normalizeMode(mode)] ?? MODE_INTERVALS.major;
  return intervals.map((semi) => mod12(keyPc + semi));
}

function getPentatonicPitchClasses(keyPc: number, mode: string): readonly number[] {
  const isMinor = MINOR_FAMILY_MODES.has(normalizeMode(mode));
  const intervals = isMinor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9];
  return intervals.map((semi) => mod12(keyPc + semi));
}

function resolveChordWindow(
  input: GeneratorChordInput,
  endStep: number,
  keyPc: number,
  mode: string,
): ResolvedChordWindow {
  const isMinorMode = MINOR_FAMILY_MODES.has(normalizeMode(mode));
  try {
    const parsed = parseChord(input.symbol);
    const notes = chordNotes(parsed.root, parsed.quality);
    const pcs = notes.map((n) => pitchClass(n));
    const rootPc = pcs[0] ?? safePitchClass(parsed.root, keyPc);
    const isMinorLike =
      parsed.quality === "min" ||
      parsed.quality === "min7" ||
      parsed.quality === "min9" ||
      parsed.quality === "m6" ||
      parsed.quality === "m7b5" ||
      parsed.quality === "dim" ||
      parsed.quality === "dim7";
    return {
      startStep: input.startStep,
      endStep,
      rootPc,
      chordPcs: pcs.length > 0 ? pcs : [rootPc, mod12(rootPc + (isMinorLike ? 3 : 4)), mod12(rootPc + 7)],
      isMinorLike,
    };
  } catch {
    const third = isMinorMode ? 3 : 4;
    return {
      startStep: input.startStep,
      endStep,
      rootPc: keyPc,
      chordPcs: [keyPc, mod12(keyPc + third), mod12(keyPc + 7)],
      isMinorLike: isMinorMode,
    };
  }
}

function buildChordWindows(
  chords: readonly GeneratorChordInput[],
  key: string,
  mode: string,
  totalSteps: number,
): ResolvedChordWindow[] {
  const keyPc = safePitchClass(key, 0);
  const validInputs = chords
    .map((c) => ({
      symbol: c.symbol,
      startStep: Math.max(0, Math.floor(c.startStep)),
      durationSteps: Math.max(1, Math.floor(c.durationSteps)),
    }))
    .filter((c) => c.startStep < totalSteps)
    .sort((a, b) => a.startStep - b.startStep);

  if (validInputs.length === 0) {
    const isMinor = MINOR_FAMILY_MODES.has(normalizeMode(mode));
    const fallbackSymbol = `${key.trim() || "C"}${isMinor ? "m" : ""}`;
    return [
      resolveChordWindow(
        { symbol: fallbackSymbol, startStep: 0, durationSteps: totalSteps },
        totalSteps,
        keyPc,
        mode,
      ),
    ];
  }

  const windows: ResolvedChordWindow[] = [];
  for (let i = 0; i < validInputs.length; i++) {
    const current = validInputs[i];
    const nextStart = i + 1 < validInputs.length ? validInputs[i + 1].startStep : totalSteps;
    const endStep = Math.min(totalSteps, nextStart, current.startStep + current.durationSteps);
    if (endStep <= current.startStep) continue;
    windows.push(resolveChordWindow(current, endStep, keyPc, mode));
  }

  return windows;
}

function nearestPitchForPc(
  pc: number,
  targetPitch: number,
  min = MIN_PITCH,
  max = MAX_PITCH,
): number {
  const normalizedPc = mod12(pc);
  let best = foldPitchToRange(targetPitch, min, max);
  let bestDist = Infinity;

  for (let p = min; p <= max; p++) {
    if (mod12(p) !== normalizedPc) continue;
    const dist = Math.abs(p - targetPitch);
    if (dist < bestDist) {
      bestDist = dist;
      best = p;
    }
  }
  return best;
}

function nearestPitchInSet(
  pcs: readonly number[],
  targetPitch: number,
  min = MIN_PITCH,
  max = MAX_PITCH,
): number {
  const pcSet = new Set(pcs.map(mod12));
  let best = foldPitchToRange(targetPitch, min, max);
  let bestDist = Infinity;

  for (let p = min; p <= max; p++) {
    if (!pcSet.has(mod12(p))) continue;
    const dist = Math.abs(p - targetPitch);
    if (dist < bestDist) {
      bestDist = dist;
      best = p;
    }
  }
  return best;
}

function buildPitchLadder(
  pcs: readonly number[],
  min = MIN_PITCH,
  max = MAX_PITCH,
): number[] {
  const pcSet = new Set(pcs.map(mod12));
  const ladder: number[] = [];
  for (let p = min; p <= max; p++) {
    if (pcSet.has(mod12(p))) ladder.push(p);
  }
  return ladder;
}

function stepAlongLadder(
  ladder: readonly number[],
  currentPitch: number,
  deltaSteps: number,
): number {
  if (ladder.length === 0) return foldPitchToRange(currentPitch);
  let bestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < ladder.length; i++) {
    const dist = Math.abs(ladder[i] - currentPitch);
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = i;
    }
  }
  const nextIdx = clamp(bestIdx + deltaSteps, 0, ladder.length - 1);
  return ladder[nextIdx];
}

function chordTonePc(chord: ResolvedChordWindow, toneIndex: number): number {
  if (chord.chordPcs.length === 0) return chord.rootPc;
  return chord.chordPcs[toneIndex % chord.chordPcs.length];
}

function generatePopHookChord(
  chord: ResolvedChordWindow,
  chordIndex: number,
  totalChords: number,
  scaleLadder: readonly number[],
  centerPitch: number,
  prevPitch: number,
): { notes: DraftNote[]; lastPitch: number } {
  const notes: DraftNote[] = [];
  const len = chord.endStep - chord.startStep;
  const isLastChord = chordIndex === totalChords - 1;

  // Choose an anchor chord tone (alternating 3rd & 5th for call-and-response, tonic/3rd on final chord)
  const anchorToneIdx = isLastChord ? 0 : chordIndex % 2 === 0 ? 1 : 2;
  const anchorPc = chordTonePc(chord, anchorToneIdx);
  const voiceTarget = Math.round(prevPitch * 0.55 + centerPitch * 0.45);
  const anchorPitch = nearestPitchForPc(anchorPc, voiceTarget);

  const phraseStart = chord.startStep;
  let currentPitch = anchorPitch;

  // Tile 16-step pop motif chunks across the chord window
  for (let offset = 0; offset < len; offset += 16) {
    const remaining = len - offset;
    const base = phraseStart + offset;

    if (remaining >= 12) {
      // Classic syncopated pop hook motif: 3 + 3 + 2 | 2 + 2 + 3 (+1 breath)
      const dir = chordIndex % 2 === 0 ? 1 : -1;
      const p0 = anchorPitch;
      const p1 = stepAlongLadder(scaleLadder, p0, dir);
      const p2 = stepAlongLadder(scaleLadder, p1, dir);
      const p3 = nearestPitchInSet(chord.chordPcs, stepAlongLadder(scaleLadder, p2, -dir));
      const p4 = stepAlongLadder(scaleLadder, p3, -dir);
      const p5 = nearestPitchInSet(
        chord.chordPcs,
        isLastChord ? nearestPitchForPc(chord.rootPc, centerPitch) : stepAlongLadder(scaleLadder, p4, -dir),
      );

      const pattern: readonly [number, number, number, number][] = [
        [0, 3, p0, 98],
        [3, 3, p1, 90],
        [6, 2, p2, 84],
        [8, 2, p3, 94],
        [10, 2, p4, 82],
        [12, Math.min(3, remaining - 12), p5, 92],
      ];

      for (const [rel, dur, pitch, vel] of pattern) {
        if (rel < remaining && dur >= 1) {
          notes.push({
            startStep: base + rel,
            durationSteps: Math.min(dur, remaining - rel),
            pitch,
            velocity: vel,
          });
          currentPitch = pitch;
        }
      }
    } else if (remaining >= 6) {
      const dir = chordIndex % 2 === 0 ? 1 : -1;
      const p0 = anchorPitch;
      const p1 = stepAlongLadder(scaleLadder, p0, dir);
      const p2 = nearestPitchInSet(chord.chordPcs, stepAlongLadder(scaleLadder, p1, -dir));
      const pattern: readonly [number, number, number, number][] = [
        [0, 3, p0, 96],
        [3, 2, p1, 86],
        [5, Math.min(2, remaining - 5), p2, 90],
      ];
      for (const [rel, dur, pitch, vel] of pattern) {
        if (rel < remaining && dur >= 1) {
          notes.push({
            startStep: base + rel,
            durationSteps: Math.min(dur, remaining - rel),
            pitch,
            velocity: vel,
          });
          currentPitch = pitch;
        }
      }
    } else if (remaining >= 3) {
      const p0 = anchorPitch;
      const p1 = stepAlongLadder(scaleLadder, p0, chordIndex % 2 === 0 ? 1 : -1);
      notes.push({ startStep: base, durationSteps: 2, pitch: p0, velocity: 94 });
      notes.push({ startStep: base + 2, durationSteps: remaining - 2, pitch: p1, velocity: 86 });
      currentPitch = p1;
    } else {
      notes.push({ startStep: base, durationSteps: remaining, pitch: anchorPitch, velocity: 94 });
      currentPitch = anchorPitch;
    }
  }

  return { notes, lastPitch: currentPitch };
}

function generateChordAnchorChord(
  chord: ResolvedChordWindow,
  chordIndex: number,
  centerPitch: number,
  prevPitch: number,
): { notes: DraftNote[]; lastPitch: number } {
  const notes: DraftNote[] = [];
  const len = chord.endStep - chord.startStep;

  const rootPc = chordTonePc(chord, 0);
  const thirdPc = chordTonePc(chord, 1);
  const fifthPc = chordTonePc(chord, 2);

  const voiceTarget = Math.round(prevPitch * 0.5 + centerPitch * 0.5);
  const rootPitch = nearestPitchForPc(rootPc, voiceTarget);
  const thirdPitch = nearestPitchForPc(thirdPc, rootPitch + 3);
  const fifthPitch = nearestPitchForPc(fifthPc, thirdPitch + 3);

  // Alternate ascending (1 -> 3 -> 5 -> 3) and descending arch (5 -> 3 -> 1 -> 3)
  const seq =
    chordIndex % 2 === 0
      ? [rootPitch, thirdPitch, fifthPitch, thirdPitch]
      : [fifthPitch, thirdPitch, rootPitch, thirdPitch];

  let currentPitch = seq[0];

  for (let offset = 0; offset < len; offset += 16) {
    const remaining = len - offset;
    const base = chord.startStep + offset;

    if (remaining >= 12) {
      const pattern: readonly [number, number, number, number][] = [
        [0, 4, seq[0], 96],
        [4, 4, seq[1], 88],
        [8, 4, seq[2], 92],
        [12, Math.min(3, remaining - 12), seq[3], 86],
      ];
      for (const [rel, dur, pitch, vel] of pattern) {
        if (rel < remaining && dur >= 1) {
          notes.push({
            startStep: base + rel,
            durationSteps: Math.min(dur, remaining - rel),
            pitch,
            velocity: vel,
          });
          currentPitch = pitch;
        }
      }
    } else if (remaining >= 6) {
      const pattern: readonly [number, number, number, number][] = [
        [0, 3, seq[0], 96],
        [3, 3, seq[1], 88],
        [6, Math.min(2, remaining - 6), seq[2], 90],
      ];
      for (const [rel, dur, pitch, vel] of pattern) {
        if (rel < remaining && dur >= 1) {
          notes.push({
            startStep: base + rel,
            durationSteps: Math.min(dur, remaining - rel),
            pitch,
            velocity: vel,
          });
          currentPitch = pitch;
        }
      }
    } else if (remaining >= 4) {
      notes.push({ startStep: base, durationSteps: 2, pitch: seq[0], velocity: 94 });
      notes.push({ startStep: base + 2, durationSteps: remaining - 2, pitch: seq[1], velocity: 88 });
      currentPitch = seq[1];
    } else {
      notes.push({ startStep: base, durationSteps: remaining, pitch: seq[0], velocity: 94 });
      currentPitch = seq[0];
    }
  }

  return { notes, lastPitch: currentPitch };
}

function generateTensionResolveChord(
  chord: ResolvedChordWindow,
  chordIndex: number,
  scaleLadder: readonly number[],
  centerPitch: number,
  prevPitch: number,
): { notes: DraftNote[]; lastPitch: number } {
  const notes: DraftNote[] = [];
  const len = chord.endStep - chord.startStep;

  const voiceTarget = Math.round(prevPitch * 0.5 + centerPitch * 0.5);
  const rootPitch = nearestPitchForPc(chordTonePc(chord, 0), voiceTarget);
  const thirdPitch = nearestPitchForPc(chordTonePc(chord, 1), rootPitch + 3);
  const fifthPitch = nearestPitchForPc(chordTonePc(chord, 2), thirdPitch + 3);

  // Expressive suspensions: 4 -> 3 (diatonic step above 3rd) and 2 -> 1 (diatonic step above root)
  const sus4Pitch = stepAlongLadder(scaleLadder, thirdPitch, 1);
  const sus2Pitch = stepAlongLadder(scaleLadder, rootPitch, 1);
  const sus6Pitch = stepAlongLadder(scaleLadder, fifthPitch, 1);

  const pairA: readonly [number, number] =
    chordIndex % 2 === 0 ? [sus4Pitch, thirdPitch] : [sus6Pitch, fifthPitch];
  const pairB: readonly [number, number] =
    chordIndex % 2 === 0 ? [sus2Pitch, rootPitch] : [sus4Pitch, thirdPitch];

  let currentPitch = pairA[1];

  for (let offset = 0; offset < len; offset += 16) {
    const remaining = len - offset;
    const base = chord.startStep + offset;

    if (remaining >= 12) {
      const pattern: readonly [number, number, number, number][] = [
        [0, 3, pairA[0], 96], // tension lean
        [3, 4, pairA[1], 84], // clean resolution
        [8, 3, pairB[0], 92], // second suspension
        [11, Math.min(4, remaining - 11), pairB[1], 80], // warm release
      ];
      for (const [rel, dur, pitch, vel] of pattern) {
        if (rel < remaining && dur >= 1) {
          notes.push({
            startStep: base + rel,
            durationSteps: Math.min(dur, remaining - rel),
            pitch,
            velocity: vel,
          });
          currentPitch = pitch;
        }
      }
    } else if (remaining >= 6) {
      const [tension, resolve] = chordIndex % 2 === 0 ? pairA : pairB;
      notes.push({ startStep: base, durationSteps: 3, pitch: tension, velocity: 95 });
      notes.push({
        startStep: base + 3,
        durationSteps: Math.min(4, remaining - 3),
        pitch: resolve,
        velocity: 82,
      });
      currentPitch = resolve;
    } else if (remaining >= 2) {
      const [tension, resolve] = chordIndex % 2 === 0 ? pairA : pairB;
      const tensionDur = Math.max(1, Math.floor(remaining / 2));
      notes.push({ startStep: base, durationSteps: tensionDur, pitch: tension, velocity: 94 });
      notes.push({
        startStep: base + tensionDur,
        durationSteps: remaining - tensionDur,
        pitch: resolve,
        velocity: 82,
      });
      currentPitch = resolve;
    } else {
      notes.push({ startStep: base, durationSteps: remaining, pitch: pairA[1], velocity: 88 });
      currentPitch = pairA[1];
    }
  }

  return { notes, lastPitch: currentPitch };
}

function generatePentatonicSoulChord(
  chord: ResolvedChordWindow,
  chordIndex: number,
  pentLadder: readonly number[],
  pentPcs: readonly number[],
  centerPitch: number,
  prevPitch: number,
): { notes: DraftNote[]; lastPitch: number } {
  const notes: DraftNote[] = [];
  const len = chord.endStep - chord.startStep;

  // Prefer pentatonic notes that also belong to the current chord
  const sharedPcs = chord.chordPcs.filter((pc) => pentPcs.includes(mod12(pc)));
  const homePcs = sharedPcs.length > 0 ? sharedPcs : pentPcs;
  const voiceTarget = Math.round(prevPitch * 0.55 + centerPitch * 0.45);
  const homePitch = nearestPitchInSet(homePcs, voiceTarget);

  const dir = chordIndex % 2 === 0 ? 1 : -1;
  const p0 = homePitch;
  const p1 = stepAlongLadder(pentLadder, p0, dir);
  const p2 = stepAlongLadder(pentLadder, p1, dir);
  const p3 = stepAlongLadder(pentLadder, p2, -dir);
  const p4 = stepAlongLadder(pentLadder, p0, -dir);
  const pLanding = nearestPitchInSet(homePcs, p0);

  let currentPitch = pLanding;

  for (let offset = 0; offset < len; offset += 16) {
    const remaining = len - offset;
    const base = chord.startStep + offset;

    if (remaining >= 12) {
      // Syncopated R&B / soul pentatonic riff with warm phrasing
      const pattern: readonly [number, number, number, number][] = [
        [0, 2, p0, 86],
        [2, 1, p1, 72],
        [3, 3, p2, 90],
        [7, 2, p3, 84],
        [9, 1, p1, 70],
        [10, 2, p4, 78],
        [12, Math.min(3, remaining - 12), pLanding, 88],
      ];
      for (const [rel, dur, pitch, vel] of pattern) {
        if (rel < remaining && dur >= 1) {
          notes.push({
            startStep: base + rel,
            durationSteps: Math.min(dur, remaining - rel),
            pitch,
            velocity: vel,
          });
          currentPitch = pitch;
        }
      }
    } else if (remaining >= 6) {
      const pattern: readonly [number, number, number, number][] = [
        [0, 2, p0, 86],
        [2, 1, p1, 72],
        [3, 2, p2, 90],
        [6, Math.min(2, remaining - 6), pLanding, 84],
      ];
      for (const [rel, dur, pitch, vel] of pattern) {
        if (rel < remaining && dur >= 1) {
          notes.push({
            startStep: base + rel,
            durationSteps: Math.min(dur, remaining - rel),
            pitch,
            velocity: vel,
          });
          currentPitch = pitch;
        }
      }
    } else if (remaining >= 3) {
      notes.push({ startStep: base, durationSteps: 1, pitch: p1, velocity: 74 });
      notes.push({ startStep: base + 1, durationSteps: 2, pitch: p0, velocity: 88 });
      if (remaining > 3) {
        notes.push({ startStep: base + 3, durationSteps: remaining - 3, pitch: p4, velocity: 80 });
        currentPitch = p4;
      } else {
        currentPitch = p0;
      }
    } else {
      notes.push({ startStep: base, durationSteps: remaining, pitch: p0, velocity: 86 });
      currentPitch = p0;
    }
  }

  return { notes, lastPitch: currentPitch };
}

function generateChromaticBluesChord(
  chord: ResolvedChordWindow,
  chordIndex: number,
  centerPitch: number,
  prevPitch: number,
): { notes: DraftNote[]; lastPitch: number } {
  const notes: DraftNote[] = [];
  const len = chord.endStep - chord.startStep;

  const voiceTarget = Math.round(prevPitch * 0.5 + centerPitch * 0.5);
  const rootPitch = nearestPitchForPc(chordTonePc(chord, 0), voiceTarget);
  const thirdPitch = nearestPitchForPc(chordTonePc(chord, 1), rootPitch + 3);
  const fifthPitch = nearestPitchForPc(chordTonePc(chord, 2), thirdPitch + 3);

  // Chromatic approach notes (♭3 -> 3, ♯4 -> 5, ♭7 -> root/5th)
  const flat3Approach = foldPitchToRange(
    chord.isMinorLike ? thirdPitch - 1 : rootPitch + 3,
  );
  const sharp4Approach = foldPitchToRange(fifthPitch - 1);
  const flat7Note = nearestPitchForPc(mod12(chord.rootPc + 10), fifthPitch + 3);
  const landingRoot = nearestPitchForPc(chord.rootPc, flat7Note + 2);

  let currentPitch = fifthPitch;

  for (let offset = 0; offset < len; offset += 16) {
    const remaining = len - offset;
    const base = chord.startStep + offset;

    if (remaining >= 12) {
      const pattern: readonly [number, number, number, number][] =
        chordIndex % 2 === 0
          ? [
              [0, 1, flat3Approach, 76],
              [1, 3, thirdPitch, 94],
              [5, 1, sharp4Approach, 78],
              [6, 4, fifthPitch, 96],
              [11, 1, flat7Note, 84],
              [12, Math.min(3, remaining - 12), landingRoot, 90],
            ]
          : [
              [0, 1, sharp4Approach, 78],
              [1, 3, fifthPitch, 94],
              [5, 2, flat7Note, 88],
              [8, 1, flat3Approach, 76],
              [9, 3, thirdPitch, 92],
              [12, Math.min(3, remaining - 12), rootPitch, 90],
            ];

      for (const [rel, dur, pitch, vel] of pattern) {
        if (rel < remaining && dur >= 1) {
          notes.push({
            startStep: base + rel,
            durationSteps: Math.min(dur, remaining - rel),
            pitch,
            velocity: vel,
          });
          currentPitch = pitch;
        }
      }
    } else if (remaining >= 6) {
      const pattern: readonly [number, number, number, number][] = [
        [0, 1, flat3Approach, 76],
        [1, 3, thirdPitch, 94],
        [4, 1, sharp4Approach, 78],
        [5, Math.min(3, remaining - 5), fifthPitch, 92],
      ];
      for (const [rel, dur, pitch, vel] of pattern) {
        if (rel < remaining && dur >= 1) {
          notes.push({
            startStep: base + rel,
            durationSteps: Math.min(dur, remaining - rel),
            pitch,
            velocity: vel,
          });
          currentPitch = pitch;
        }
      }
    } else if (remaining >= 2) {
      const approach = chordIndex % 2 === 0 ? flat3Approach : sharp4Approach;
      const target = chordIndex % 2 === 0 ? thirdPitch : fifthPitch;
      notes.push({ startStep: base, durationSteps: 1, pitch: approach, velocity: 76 });
      notes.push({
        startStep: base + 1,
        durationSteps: remaining - 1,
        pitch: target,
        velocity: 94,
      });
      currentPitch = target;
    } else {
      notes.push({ startStep: base, durationSteps: remaining, pitch: thirdPitch, velocity: 92 });
      currentPitch = thirdPitch;
    }
  }

  return { notes, lastPitch: currentPitch };
}

function sanitizeMonophonicNotes(
  drafts: readonly DraftNote[],
  style: MelodyStarterStyle,
  totalSteps: number,
): GeneratedMelodyNote[] {
  const maxSteps = Math.floor(totalSteps);
  if (maxSteps <= 0) return [];

  const sorted = drafts
    .map((n) => ({
      startStep: Math.floor(n.startStep),
      durationSteps: Math.max(1, Math.floor(n.durationSteps)),
      pitch: foldPitchToRange(n.pitch, MIN_PITCH, MAX_PITCH),
      velocity: clamp(Math.round(n.velocity), 1, 127),
    }))
    .filter((n) => n.startStep >= 0 && n.startStep < maxSteps)
    .sort((a, b) => a.startStep - b.startStep);

  const result: GeneratedMelodyNote[] = [];
  let lastEnd = 0;

  for (let i = 0; i < sorted.length; i++) {
    const note = sorted[i];
    if (note.startStep < lastEnd) continue;

    const nextStart = i + 1 < sorted.length ? sorted[i + 1].startStep : maxSteps;
    const boundedEnd = Math.min(maxSteps, nextStart, note.startStep + note.durationSteps);
    const durationSteps = boundedEnd - note.startStep;
    if (durationSteps < 1) continue;

    result.push({
      id: `mel-${style}-${result.length}`,
      startStep: note.startStep,
      durationSteps,
      pitch: note.pitch,
      velocity: note.velocity,
    });
    lastEnd = note.startStep + durationSteps;
  }

  return result;
}

export function generateMelodyStarter(
  style: MelodyStarterStyle,
  key: string,
  mode: string,
  chords: readonly GeneratorChordInput[],
  totalSteps: number,
  octaveBase = 4,
): GeneratedMelodyNote[] {
  const maxSteps = Math.floor(totalSteps);
  if (maxSteps <= 0) return [];

  const keyPc = safePitchClass(key, 0);
  const centerPitch = foldPitchToRange((Math.round(octaveBase) + 1) * 12 + keyPc + 4);
  const scalePcs = getScalePitchClasses(keyPc, mode);
  const scaleLadder = buildPitchLadder(scalePcs);
  const pentPcs = getPentatonicPitchClasses(keyPc, mode);
  const pentLadder = buildPitchLadder(pentPcs);

  const windows = buildChordWindows(chords, key, mode, maxSteps);
  const drafts: DraftNote[] = [];
  let prevPitch = centerPitch;

  for (let i = 0; i < windows.length; i++) {
    const chord = windows[i];
    let generated: { notes: DraftNote[]; lastPitch: number };

    switch (style) {
      case "pop-hook":
        generated = generatePopHookChord(chord, i, windows.length, scaleLadder, centerPitch, prevPitch);
        break;
      case "chord-anchor":
        generated = generateChordAnchorChord(chord, i, centerPitch, prevPitch);
        break;
      case "tension-resolve":
        generated = generateTensionResolveChord(chord, i, scaleLadder, centerPitch, prevPitch);
        break;
      case "pentatonic-soul":
        generated = generatePentatonicSoulChord(chord, i, pentLadder, pentPcs, centerPitch, prevPitch);
        break;
      case "chromatic-blues":
        generated = generateChromaticBluesChord(chord, i, centerPitch, prevPitch);
        break;
    }

    drafts.push(...generated.notes);
    prevPitch = generated.lastPitch;
  }

  return sanitizeMonophonicNotes(drafts, style, maxSteps);
}

export function shiftMelodyOctave<T extends { pitch: number }>(
  notes: readonly T[],
  octaves: 1 | -1,
): T[] {
  const delta = octaves * 12;
  return notes.map((note) => ({
    ...note,
    pitch: clamp(Math.round(note.pitch + delta), MIN_PITCH, MAX_PITCH),
  }));
}

export function invertMelodyContour<T extends { pitch: number }>(
  notes: readonly T[],
): T[] {
  if (notes.length === 0) return [];
  let minP = Infinity;
  let maxP = -Infinity;
  for (const note of notes) {
    if (note.pitch < minP) minP = note.pitch;
    if (note.pitch > maxP) maxP = note.pitch;
  }
  const axis = Math.round((minP + maxP) / 2);

  return notes.map((note) => ({
    ...note,
    pitch: clamp(Math.round(2 * axis - note.pitch), MIN_PITCH, MAX_PITCH),
  }));
}

export function humanizeMelodyVelocities<T extends { velocity: number }>(
  notes: readonly T[],
): T[] {
  const grooveOffsets = [6, -7, 3, -5, 8, -4, 2, -8, 5, -6, 4, -3] as const;
  return notes.map((note, idx) => {
    const baseOffset = grooveOffsets[idx % grooveOffsets.length];
    const micro = ((idx * 17 + Math.round(note.velocity) * 7) % 5) - 2;
    const velocity = clamp(Math.round(note.velocity + baseOffset + micro), 24, 124);
    return {
      ...note,
      velocity,
    };
  });
}

export function scaleMelodyRhythm<T extends { startStep: number; durationSteps: number }>(
  notes: readonly T[],
  factor: 0.5 | 2,
  maxSteps: number,
): T[] {
  const limit = Math.floor(maxSteps);
  if (limit <= 0 || notes.length === 0) return [];

  const scaled = notes
    .map((note) => ({
      note,
      startStep: Math.floor(note.startStep * factor),
      durationSteps: Math.max(1, Math.round(note.durationSteps * factor)),
    }))
    .filter((entry) => entry.startStep >= 0 && entry.startStep < limit)
    .sort((a, b) => a.startStep - b.startStep);

  const result: T[] = [];
  let lastEnd = 0;

  for (let i = 0; i < scaled.length; i++) {
    const entry = scaled[i];
    if (entry.startStep < lastEnd) continue;

    const nextStart = i + 1 < scaled.length ? scaled[i + 1].startStep : limit;
    const boundedEnd = Math.min(limit, nextStart, entry.startStep + entry.durationSteps);
    const durationSteps = boundedEnd - entry.startStep;
    if (durationSteps < 1) continue;

    result.push({
      ...entry.note,
      startStep: entry.startStep,
      durationSteps,
    });
    lastEnd = entry.startStep + durationSteps;
  }

  return result;
}
