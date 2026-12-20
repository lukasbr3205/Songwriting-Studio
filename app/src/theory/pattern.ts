// Pure fingerstyle pattern definitions and parser (zero storage/studio dependencies).
// Low E through high e. Physical string numbers run in the opposite direction.
export const tuning = [40, 45, 50, 55, 59, 64] as const;

export interface PatternStepSpec {
  /** String tokens ("1".."6", "B", "A"). Empty array = explicit rest. */
  tokens: string[];
  /** Optional explicit MIDI velocity override (1..127). */
  velocity?: number;
  /** True = accent boost (+8 default when velocity is unset). */
  accent?: boolean;
  /** Optional ring-out duration multiplier in steps (default: 2 bass, 3 treble). */
  sustainSteps?: number;
}

export interface PatternPresetMeta {
  name: string;
  pattern: string;
  meterHint?: "4/4" | "6/8" | "3/4";
  defaultStepTicks?: number;
  description: string;
}

export const presets: Record<string, string> = {
  "Travis picking": "B+2 3 A 1 B 2 A 3",
  "Forward roll": "B 3 2 1 A 3 2 1",
  "Reverse roll": "B 1 2 3 A 1 2 3",
  Pinch: "B+1 - 3+2 - A+1 - 3+2 -",
  "Six-step arpeggio": "B 3 2 1 2 3",
  "Syncopated bass": "B - 3 1+2 - A 3 2",
  "Sparse singer-songwriter": "B - 3 - 2 - 1 -",
};

export const PATTERN_PRESET_META: readonly PatternPresetMeta[] = [
  {
    name: "Travis picking",
    pattern: presets["Travis picking"],
    meterHint: "4/4",
    defaultStepTicks: 240,
    description: "Alternating thumb (B/A) with syncopated treble melody.",
  },
  {
    name: "Forward roll",
    pattern: presets["Forward roll"],
    meterHint: "4/4",
    defaultStepTicks: 240,
    description: "Rolling ascending arpeggio across strings 3-2-1 over alternating bass.",
  },
  {
    name: "Reverse roll",
    pattern: presets["Reverse roll"],
    meterHint: "4/4",
    defaultStepTicks: 240,
    description: "Descending treble roll 1-2-3 over alternating bass.",
  },
  {
    name: "Pinch",
    pattern: presets["Pinch"],
    meterHint: "4/4",
    defaultStepTicks: 240,
    description: "Simultaneous bass + treble pinches with breathing rests.",
  },
  {
    name: "Six-step arpeggio",
    pattern: presets["Six-step arpeggio"],
    meterHint: "6/8",
    defaultStepTicks: 240,
    description: "Compound 6/8 rolling ballad arpeggio (B-3-2-1-2-3).",
  },
  {
    name: "Syncopated bass",
    pattern: presets["Syncopated bass"],
    meterHint: "4/4",
    defaultStepTicks: 240,
    description: "Off-beat pinch and delayed alternate thumb.",
  },
  {
    name: "Sparse singer-songwriter",
    pattern: presets["Sparse singer-songwriter"],
    meterHint: "4/4",
    defaultStepTicks: 240,
    description: "Open, vocal-friendly space with alternating rests.",
  },
];

/** One token per subdivision. Plus joins strings attacked together. */
export function parsePattern(text: string): string[] {
  if (text.length > 200)
    throw Error("Picking pattern must be 200 characters or fewer.");
  const tokens = text.trim().toUpperCase().split(/\s+/, 65);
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

export function isValidPattern(text: string): boolean {
  if (text === "strum") return true;
  try {
    parsePattern(text);
    return true;
  } catch {
    return false;
  }
}

const TOKEN_ORDER: Record<string, number> = { B: 0, A: 1, "6": 2, "5": 3, "4": 4, "3": 5, "2": 6, "1": 7 };

/** Convert a legacy pattern string into structured step objects for the grid editor. */
export function parsePatternSteps(text: string): PatternStepSpec[] {
  return parsePattern(text).map((tok) => ({
    tokens: tok === "-" ? [] : tok.split("+"),
  }));
}

/** Serialize structured step objects back to a canonical space-delimited pattern string. */
export function formatPattern(steps: readonly PatternStepSpec[]): string {
  if (!steps.length) return "-";
  return steps
    .map((step) => {
      const unique = [...new Set(step.tokens.map((t) => t.toUpperCase()).filter((t) => /^[1-6BA]$/.test(t)))];
      if (!unique.length) return "-";
      unique.sort((a, b) => (TOKEN_ORDER[a] ?? 9) - (TOKEN_ORDER[b] ?? 9));
      return unique.slice(0, 6).join("+");
    })
    .join(" ");
}
