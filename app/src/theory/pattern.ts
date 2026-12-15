// Pure fingerstyle pattern definitions and parser (zero storage/studio dependencies).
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
