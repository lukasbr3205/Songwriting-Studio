// Key modulation & key-change engine for the Melody Builder.
// Pure, framework-independent music theory helpers built on ../../theory/chords.ts.

import {
  pitchClass,
  transpose,
  transposeChord,
  keyPrefersFlats,
} from "../../theory/chords.ts";

export type ModulationMode =
  | "major"
  | "minor"
  | "dorian"
  | "mixolydian"
  | "harmonic-minor"
  | "lydian"
  | "phrygian";

export interface KeyChangeOption {
  readonly id: string;
  readonly label: string;
  readonly targetKey: string;
  readonly targetMode: ModulationMode;
  readonly semitoneShift: number;
  readonly category: "parallel" | "relative" | "lift" | "circle" | "mediant" | "modal";
  readonly feel: string;
  readonly exampleUse: string;
}

const MOD12 = (n: number): number => ((n % 12) + 12) % 12;
const normalizeNote = (s: string): string => s.trim().replaceAll("♯", "#").replaceAll("♭", "b");

const CHORD_SYMBOL_RE = /^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/;

const MAJOR_FAMILY_MODES: ReadonlySet<ModulationMode> = new Set([
  "major",
  "mixolydian",
  "lydian",
]);

function isMajorFamily(mode: ModulationMode): boolean {
  return MAJOR_FAMILY_MODES.has(mode);
}

/**
 * Resolve a clean, conventional key name (preferring keys with fewer accidentals)
 * after shifting `baseKey` by `semitones` into `targetMode`.
 */
function spellTargetKey(
  baseKey: string,
  semitones: number,
  targetMode: ModulationMode,
): string {
  const normalized = normalizeNote(baseKey);
  const inputIsFlat = normalized.includes("b");
  const inputIsSharp = normalized.includes("#");
  const targetPc = MOD12(pitchClass(normalized) + semitones);

  if (isMajorFamily(targetMode)) {
    // Conventional major-family spellings: C, Db, D, Eb, E, F, F#/Gb, G, Ab, A, Bb, B
    const useFlats =
      targetPc === 1 ||
      targetPc === 3 ||
      targetPc === 8 ||
      targetPc === 10 ||
      (targetPc === 6 && inputIsFlat);
    return transpose(normalized, semitones, useFlats);
  }

  // Conventional minor-family spellings: C, C#, D, Eb/D#, E, F, F#, G, G#, A, Bb, B
  const useFlats =
    targetPc === 10 ||
    (targetPc === 3 && !inputIsSharp);
  return transpose(normalized, semitones, useFlats);
}

/**
 * Determine whether chords in `(key, mode)` should prefer flats or sharps,
 * mapping church modes to their parent major key signature.
 */
function modePrefersFlats(key: string, mode: ModulationMode): boolean {
  const normalized = normalizeNote(key);
  switch (mode) {
    case "major":
      return keyPrefersFlats(normalized, "major");
    case "minor":
    case "harmonic-minor":
      return keyPrefersFlats(normalized, "minor");
    case "dorian": {
      const parentMajor = spellTargetKey(normalized, -2, "major");
      return keyPrefersFlats(parentMajor, "major");
    }
    case "mixolydian": {
      const parentMajor = spellTargetKey(normalized, 5, "major");
      return keyPrefersFlats(parentMajor, "major");
    }
    case "lydian": {
      const parentMajor = spellTargetKey(normalized, 7, "major");
      return keyPrefersFlats(parentMajor, "major");
    }
    case "phrygian": {
      const parentMajor = spellTargetKey(normalized, 8, "major");
      return keyPrefersFlats(parentMajor, "major");
    }
  }
}

/**
 * Returns 8–10 curated, musical key-change options dynamically computed for
 * the active `(currentKey, currentMode)`.
 */
export function getCommonKeyChanges(
  currentKey: string,
  currentMode: ModulationMode,
): KeyChangeOption[] {
  const normalizedKey = normalizeNote(currentKey);
  // Validate key early via pitchClass
  pitchClass(normalizedKey);

  const majorBased = isMajorFamily(currentMode);
  const options: KeyChangeOption[] = [];

  // 1. Parallel Minor / Parallel Major (same tonic, flipped quality)
  if (majorBased) {
    options.push({
      id: "parallel-minor",
      label: "Parallel Minor",
      targetKey: normalizedKey,
      targetMode: "minor",
      semitoneShift: 0,
      category: "parallel",
      feel: "Darkens the mood while keeping the exact same home note",
      exampleUse: "Bridge contrast or bittersweet final chorus",
    });
  } else {
    options.push({
      id: "parallel-major",
      label: "Parallel Major",
      targetKey: normalizedKey,
      targetMode: "major",
      semitoneShift: 0,
      category: "parallel",
      feel: "Opens into sudden sunlight while keeping the exact same home note",
      exampleUse: "Triumphant chorus lift or hopeful outro (Picardy-style resolution)",
    });
  }

  // 2. Relative Minor / Relative Major (same pitch set, shifted tonal center)
  if (majorBased) {
    const relMinorKey = spellTargetKey(normalizedKey, -3, "minor");
    options.push({
      id: "relative-minor",
      label: "Relative Minor",
      targetKey: relMinorKey,
      targetMode: "minor",
      semitoneShift: 0,
      category: "relative",
      feel: "Uses the exact same notes but shifts gravity to the brooding vi chord",
      exampleUse: "Seamless verse-to-pre-chorus or introspective bridge",
    });
  } else {
    const relMajorKey = spellTargetKey(normalizedKey, 3, "major");
    options.push({
      id: "relative-major",
      label: "Relative Major",
      targetKey: relMajorKey,
      targetMode: "major",
      semitoneShift: 0,
      category: "relative",
      feel: "Uses the exact same notes but lifts gravity to the bright ♭III home",
      exampleUse: "Soaring pop chorus after a moody minor verse",
    });
  }

  // 3. Half-Step Lift (+1 semitone — Truck Driver's Shift)
  const halfStepKey = spellTargetKey(normalizedKey, 1, currentMode);
  options.push({
    id: "lift-half-step",
    label: "+1 Semitone Lift",
    targetKey: halfStepKey,
    targetMode: currentMode,
    semitoneShift: 1,
    category: "lift",
    feel: "Instant burst of fresh energy and vocal urgency (the classic truck driver's shift)",
    exampleUse: "Final chorus climax for maximum emotional payoff",
  });

  // 4. Whole-Step Lift (+2 semitones)
  const wholeStepKey = spellTargetKey(normalizedKey, 2, currentMode);
  options.push({
    id: "lift-whole-step",
    label: "+2 Semitone Lift",
    targetKey: wholeStepKey,
    targetMode: currentMode,
    semitoneShift: 2,
    category: "lift",
    feel: "Bold, anthemic upward leap that feels wider and more heroic than a half-step",
    exampleUse: "Power-ballad outro or soaring double-chorus finale",
  });

  // 5. Up a Fifth (Dominant V, +7 semitones)
  const dominantKey = spellTargetKey(normalizedKey, 7, currentMode);
  options.push({
    id: "circle-dominant",
    label: majorBased ? "Dominant (V)" : "Dominant (v)",
    targetKey: dominantKey,
    targetMode: currentMode,
    semitoneShift: 7,
    category: "circle",
    feel: "Brightens by one sharp on the circle of fifths with natural forward momentum",
    exampleUse: "Classical-style B-section, guitar solo, or uplifting bridge",
  });

  // 6. Up a Fourth (Subdominant IV, +5 semitones)
  const subdominantKey = spellTargetKey(normalizedKey, 5, currentMode);
  options.push({
    id: "circle-subdominant",
    label: majorBased ? "Subdominant (IV)" : "Subdominant (iv)",
    targetKey: subdominantKey,
    targetMode: currentMode,
    semitoneShift: 5,
    category: "circle",
    feel: "Warms and relaxes the harmony by one flat, feeling grounded and expansive",
    exampleUse: "Laid-back bridge, breakdown, or soulful verse turn",
  });

  // 7. Chromatic Mediant (♭VI Major / ♭III Major)
  const flatSixKey = spellTargetKey(normalizedKey, -4, "major");
  options.push({
    id: "mediant-flat-vi",
    label: "Chromatic Mediant (♭VI)",
    targetKey: flatSixKey,
    targetMode: "major",
    semitoneShift: -4,
    category: "mediant",
    feel: "Cinematic, sweeping harmonic surprise with a lush shared-tone pivot",
    exampleUse: "Dramatic bridge, film-score swell, or epic chorus turnaround",
  });

  if (majorBased) {
    const flatThreeKey = spellTargetKey(normalizedKey, 3, "major");
    options.push({
      id: "mediant-flat-iii",
      label: "Chromatic Mediant (♭III)",
      targetKey: flatThreeKey,
      targetMode: "major",
      semitoneShift: 3,
      category: "mediant",
      feel: "Heroic, unexpected lift that shares the tonic's 5th/3rd color in a new light",
      exampleUse: "Rock/indie pre-chorus twist or dramatic bridge modulation",
    });
  }

  // 8–9/10. Modal Shifts (2 contrasting modes tailored to currentMode)
  if (majorBased) {
    if (currentMode !== "mixolydian") {
      options.push({
        id: "modal-mixolydian",
        label: "Mixolydian Mode",
        targetKey: normalizedKey,
        targetMode: "mixolydian",
        semitoneShift: 0,
        category: "modal",
        feel: "Swaps the leading tone for a gritty ♭7 for swaggering rock and soul grooves",
        exampleUse: "Driving riff section, jammy chorus, or blues-rock outro",
      });
    }
    if (currentMode !== "lydian") {
      options.push({
        id: "modal-lydian",
        label: "Lydian Mode",
        targetKey: normalizedKey,
        targetMode: "lydian",
        semitoneShift: 0,
        category: "modal",
        feel: "Raises the 4th (♯4) for a floating, dreamy, cinematic shimmer",
        exampleUse: "Ethereal intro, atmospheric bridge, or filmic hook",
      });
    }
    if (currentMode !== "major") {
      options.push({
        id: "modal-major",
        label: "Ionian (Major)",
        targetKey: normalizedKey,
        targetMode: "major",
        semitoneShift: 0,
        category: "modal",
        feel: "Resolves modal color back into classic, bright major stability",
        exampleUse: "Clean, singable chorus resolution",
      });
    }
  } else {
    if (currentMode !== "dorian") {
      options.push({
        id: "modal-dorian",
        label: "Dorian Mode",
        targetKey: normalizedKey,
        targetMode: "dorian",
        semitoneShift: 0,
        category: "modal",
        feel: "Lifts the 6th to a soulful ♮6 — funky, bittersweet, and less heavy than natural minor",
        exampleUse: "R&B/funk groove, neo-soul verse, or sophisticated minor vamp",
      });
    }
    if (currentMode !== "harmonic-minor") {
      options.push({
        id: "modal-harmonic-minor",
        label: "Harmonic Minor",
        targetKey: normalizedKey,
        targetMode: "harmonic-minor",
        semitoneShift: 0,
        category: "modal",
        feel: "Adds a dramatic raised leading tone (♮7) for intense pull back to the tonic",
        exampleUse: "High-tension pre-chorus, flamenco/neoclassical turn, or dark climax",
      });
    }
    if (currentMode !== "minor") {
      options.push({
        id: "modal-minor",
        label: "Natural Minor (Aeolian)",
        targetKey: normalizedKey,
        targetMode: "minor",
        semitoneShift: 0,
        category: "modal",
        feel: "Grounds the harmony in classic, melancholic natural minor with a dark ♭6",
        exampleUse: "Emotional verse or moody breakdown",
      });
    }
  }

  return options;
}

/**
 * Purely transposes an array of MIDI note objects by `semitones`, wrapping
 * octaves cleanly whenever a shifted pitch would fall outside `[minMidi, maxMidi]`.
 */
export function transposeMidiNotes<T extends { pitch: number }>(
  notes: readonly T[],
  semitones: number,
  minMidi = 36,
  maxMidi = 96,
): T[] {
  const low = Math.min(minMidi, maxMidi);
  const high = Math.max(minMidi, maxMidi);

  return notes.map((note) => {
    let pitch = note.pitch + semitones;
    while (pitch < low && pitch + 12 <= high) {
      pitch += 12;
    }
    while (pitch > high && pitch - 12 >= low) {
      pitch -= 12;
    }
    if (pitch < low) pitch = low;
    if (pitch > high) pitch = high;

    return { ...note, pitch };
  });
}

/**
 * Purely transposes an array of chord symbols by `semitones` using the proper
 * flat/sharp preference for `(targetKey, targetMode)`.
 */
export function transposeChordSymbols(
  symbols: readonly string[],
  semitones: number,
  targetKey: string,
  targetMode: ModulationMode,
): string[] {
  const useFlats = modePrefersFlats(targetKey, targetMode);

  return symbols.map((symbol) => {
    const trimmed = symbol.trim();
    if (!trimmed) return symbol;

    try {
      return transposeChord(trimmed, semitones, useFlats);
    } catch {
      // Graceful fallback for extended/power suffixes (e.g. "F#5", "Cmaj13") or "N.C."
      const normalized = normalizeNote(trimmed);
      const match = CHORD_SYMBOL_RE.exec(normalized);
      if (!match) return symbol;
      const [, root, suffix, bass] = match;
      const newRoot = transpose(root, semitones, useFlats);
      const newBass = bass ? "/" + transpose(bass, semitones, useFlats) : "";
      return newRoot + suffix + newBass;
    }
  });
}

function adaptParallelBass(
  bass: string,
  keyPc: number,
  targetMode: "major" | "minor",
  useFlats: boolean,
): string {
  const offset = MOD12(pitchClass(bass) - keyPc);
  if (targetMode === "minor") {
    // Lower major 3rd (4), 6th (9), and 7th (11) by a semitone
    if (offset === 4 || offset === 9 || offset === 11) {
      return transpose(bass, -1, useFlats);
    }
  } else {
    // Raise minor ♭3 (3), ♭6 (8), and ♭7 (10) by a semitone
    if (offset === 3 || offset === 8 || offset === 10) {
      return transpose(bass, 1, useFlats);
    }
  }
  return transpose(bass, 0, useFlats);
}

/**
 * Smart helper for previewing parallel minor/major borrowed chord swaps
 * (e.g., `I ↔ i`, `IV ↔ iv`, `vi ↔ ♭VI`, `iii ↔ ♭III`, `ii ↔ ii°`, `vii° ↔ ♭VII`).
 */
export function adaptChordToParallelMode(
  symbol: string,
  key: string,
  targetMode: "major" | "minor",
): string {
  const trimmed = symbol.trim();
  if (!trimmed) return symbol;

  const normalized = normalizeNote(trimmed);
  const match = CHORD_SYMBOL_RE.exec(normalized);
  if (!match) return symbol;

  const [, root, rawSuffix, bass] = match;
  const keyPc = pitchClass(normalizeNote(key));
  const rootOffset = MOD12(pitchClass(root) - keyPc);
  const useFlats = keyPrefersFlats(normalizeNote(key), targetMode);

  const isMajorTriad = rawSuffix === "" || rawSuffix === "maj" || rawSuffix === "M";
  const isMajor7 = rawSuffix === "maj7" || rawSuffix === "M7";
  const isMinorTriad = rawSuffix === "m" || rawSuffix === "min";
  const isMinor7 = rawSuffix === "m7" || rawSuffix === "min7";
  const isDim = rawSuffix === "dim";
  const isHalfDim = rawSuffix === "m7b5";
  const isDom7 = rawSuffix === "7";

  let rootShift = 0;
  let nextSuffix = rawSuffix;

  if (targetMode === "minor") {
    switch (rootOffset) {
      case 0: // I → i
        if (isMajorTriad) nextSuffix = "m";
        else if (isMajor7) nextSuffix = "m7";
        else if (rawSuffix === "6") nextSuffix = "m6";
        else if (rawSuffix === "maj9" || rawSuffix === "M9") nextSuffix = "m9";
        break;
      case 2: // ii → ii°
        if (isMinorTriad) nextSuffix = "dim";
        else if (isMinor7) nextSuffix = "m7b5";
        break;
      case 4: // iii → ♭III
        if (isMinorTriad) {
          rootShift = -1;
          nextSuffix = "";
        } else if (isMinor7) {
          rootShift = -1;
          nextSuffix = "maj7";
        }
        break;
      case 5: // IV → iv
        if (isMajorTriad) nextSuffix = "m";
        else if (isMajor7) nextSuffix = "m7";
        break;
      case 9: // vi → ♭VI
        if (isMinorTriad) {
          rootShift = -1;
          nextSuffix = "";
        } else if (isMinor7) {
          rootShift = -1;
          nextSuffix = "maj7";
        }
        break;
      case 11: // vii° → ♭VII
        if (isDim) {
          rootShift = -1;
          nextSuffix = "";
        } else if (isHalfDim) {
          rootShift = -1;
          nextSuffix = "7";
        }
        break;
      default:
        break;
    }
  } else {
    switch (rootOffset) {
      case 0: // i → I
        if (isMinorTriad) nextSuffix = "";
        else if (isMinor7) nextSuffix = "maj7";
        else if (rawSuffix === "m6") nextSuffix = "6";
        else if (rawSuffix === "m9" || rawSuffix === "min9") nextSuffix = "maj9";
        break;
      case 2: // ii° → ii
        if (isDim) nextSuffix = "m";
        else if (isHalfDim) nextSuffix = "m7";
        break;
      case 3: // ♭III → iii
        if (isMajorTriad) {
          rootShift = 1;
          nextSuffix = "m";
        } else if (isMajor7) {
          rootShift = 1;
          nextSuffix = "m7";
        }
        break;
      case 5: // iv → IV
        if (isMinorTriad) nextSuffix = "";
        else if (isMinor7) nextSuffix = "maj7";
        break;
      case 7: // v → V
        if (isMinorTriad) nextSuffix = "";
        else if (isMinor7) nextSuffix = "7";
        break;
      case 8: // ♭VI → vi
        if (isMajorTriad) {
          rootShift = 1;
          nextSuffix = "m";
        } else if (isMajor7) {
          rootShift = 1;
          nextSuffix = "m7";
        }
        break;
      case 10: // ♭VII → vii°
        if (isMajorTriad) {
          rootShift = 1;
          nextSuffix = "dim";
        } else if (isDom7) {
          rootShift = 1;
          nextSuffix = "m7b5";
        }
        break;
      default:
        break;
    }
  }

  const nextRoot = transpose(root, rootShift, useFlats);
  const nextBass = bass
    ? "/" + adaptParallelBass(bass, keyPc, targetMode, useFlats)
    : "";

  return nextRoot + nextSuffix + nextBass;
}

export interface ModulationPreviewProjectLike {
  readonly key: string;
  readonly mode: string;
  readonly tracks: readonly {
    readonly name: string;
    readonly kind: "chord" | "midi" | "audio" | "drum";
    readonly clips: readonly {
      readonly kind: "chord" | "midi" | "audio" | "drum";
      readonly chords?: readonly { readonly symbol: string }[];
    }[];
  }[];
}

export interface ModulationPreview {
  readonly mode: "transpose" | "pivot";
  readonly option: KeyChangeOption;
  readonly affectedChordTracks: number;
  readonly affectedMidiTracks: number;
  readonly unchangedAudioTracks: number;
  readonly unchangedDrumTracks: number;
  readonly wrappedNoteCount: number;
  readonly sampleChords: readonly { before: string; after: string }[];
  readonly summary: string;
}

/**
 * Compute a safe, non-destructive preview of what a Key Pivot vs. Project Transpose
 * will touch before the user commits it.
 */
export function buildModulationPreview(
  project: ModulationPreviewProjectLike,
  notes: readonly { pitch: number }[],
  option: KeyChangeOption,
  mode: "transpose" | "pivot",
  minMidi = 36,
  maxMidi = 96,
): ModulationPreview {
  if (mode === "pivot") {
    return {
      mode,
      option,
      affectedChordTracks: 0,
      affectedMidiTracks: 0,
      unchangedAudioTracks: project.tracks.filter((t) => t.kind === "audio").length,
      unchangedDrumTracks: project.tracks.filter((t) => t.kind === "drum").length,
      wrappedNoteCount: 0,
      sampleChords: [],
      summary: `Key Pivot only: keeps all melody notes and Studio tracks at their exact pitches while reframing scale degrees in ${option.targetKey} ${option.targetMode}.`,
    };
  }

  let affectedChordTracks = 0;
  let affectedMidiTracks = 0;
  let unchangedAudioTracks = 0;
  let unchangedDrumTracks = 0;
  const rawChords: string[] = [];

  for (const track of project.tracks) {
    if (track.kind === "chord") {
      if (track.clips.length > 0) affectedChordTracks++;
      for (const clip of track.clips) {
        for (const ch of clip.chords ?? []) {
          if (rawChords.length < 4 && !rawChords.includes(ch.symbol)) {
            rawChords.push(ch.symbol);
          }
        }
      }
    } else if (track.kind === "midi") {
      if (track.clips.length > 0) affectedMidiTracks++;
    } else if (track.kind === "audio") {
      unchangedAudioTracks++;
    } else if (track.kind === "drum") {
      unchangedDrumTracks++;
    }
  }

  const shifted = transposeChordSymbols(
    rawChords,
    option.semitoneShift,
    option.targetKey,
    option.targetMode,
  );
  const sampleChords = rawChords.map((before, i) => ({
    before,
    after:
      option.category === "parallel" &&
      option.semitoneShift === 0 &&
      (option.targetMode === "major" || option.targetMode === "minor")
        ? adaptChordToParallelMode(before, option.targetKey, option.targetMode)
        : shifted[i] ?? before,
  }));

  let wrappedNoteCount = 0;
  for (const n of notes) {
    const raw = n.pitch + option.semitoneShift;
    if (raw < minMidi || raw > maxMidi) wrappedNoteCount++;
  }

  const unchangedParts: string[] = [];
  if (unchangedAudioTracks > 0) unchangedParts.push(`${unchangedAudioTracks} audio`);
  if (unchangedDrumTracks > 0) unchangedParts.push(`${unchangedDrumTracks} drum`);
  const unchangedText = unchangedParts.length
    ? ` Keeps ${unchangedParts.join(" + ")} track(s) untouched.`
    : "";

  return {
    mode,
    option,
    affectedChordTracks,
    affectedMidiTracks,
    unchangedAudioTracks,
    unchangedDrumTracks,
    wrappedNoteCount,
    sampleChords,
    summary: `Project Transpose (${option.semitoneShift >= 0 ? "+" : ""}${option.semitoneShift} st → ${option.targetKey} ${option.targetMode}): shifts ${affectedChordTracks} chord track(s), ${affectedMidiTracks} MIDI track(s), and ${notes.length} draft note(s)${wrappedNoteCount ? ` (${wrappedNoteCount} octave-wrapped)` : ""}.${unchangedText}`,
  };
}
