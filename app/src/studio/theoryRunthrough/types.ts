// Shared types for the Complete Music Theory Runthrough (Hooktheory I & II + Advanced Harmony).

export type TheoryLevel = "Foundation" | "Hooktheory II" | "Advanced" | "Masterclass";

export type ScaleDegreeColor = "1" | "2" | "3" | "4" | "5" | "6" | "7" | "chromatic";

export interface ChordStep {
  /** Roman numeral or functional label (e.g., "I", "V7/vi", "iv7", "bVI", "I6/4", "bII7"). */
  readonly roman: string;
  /**
   * Concrete chord symbol in the example's key.
   * MUST be parseable by app/src/theory/chords.ts parseChord():
   * Root: A-G with optional # or b
   * Quality: "", "m", "dim", "aug", "6", "m6", "7", "maj7", "m7", "m7b5", "dim7", "sus2", "sus4", "add9", "9", "maj9", "m9"
   * Optional slash bass: "/E", "/Bb", etc.
   */
  readonly symbol: string;
  /** Hooktheory-inspired scale-degree color tag. */
  readonly degree: ScaleDegreeColor;
  /** Short functional badge (e.g., "Tonic", "Sec. Dom", "Borrowed", "Tritone Sub", "Passing Dim"). */
  readonly functionTag?: string;
  /** Duration in beats (defaults to 4 if omitted). */
  readonly beats?: number;
  /** Concise note on voice-leading motion or color tone. */
  readonly note?: string;
}

export interface ProgressionExample {
  readonly id: string;
  readonly title: string;
  /** Key center root note (e.g., "C", "G", "F", "D", "Eb", "A"). */
  readonly key: string;
  readonly mode: "major" | "minor" | "dorian" | "mixolydian" | "lydian" | "phrygian" | "locrian" | "modal";
  readonly tempoBpm: number;
  readonly chords: readonly ChordStep[];
  /** Hooktheory-style intuition: why the ear loves this move and how tension/release behaves. */
  readonly hookTheoryInsight: string;
  /** Exact voice-leading mechanics (half-step resolutions, guide tones, common tones, bass contour). */
  readonly voiceLeading: string;
  /** Real-world songs demonstrating this exact concept or progression. */
  readonly realSongs: readonly string[];
  readonly guitarTip?: string;
  readonly pianoTip?: string;
}

export interface ConceptCard {
  readonly term: string;
  readonly formula?: string;
  readonly explanation: string;
  readonly emotionalColor: string;
  readonly example?: string;
}

export interface VoiceLeadingTable {
  readonly caption: string;
  readonly headers: readonly string[];
  readonly rows: readonly (readonly string[])[];
}

export interface PracticeDrill {
  readonly title: string;
  readonly prompt: string;
  /** Space-separated parseable chord symbols ready to load into the Studio arrangement. */
  readonly targetProgression?: string;
  readonly checkYourself: string;
}

export interface TheorySection {
  readonly id: string;
  readonly title: string;
  readonly level: TheoryLevel;
  readonly hooktheoryRef?: string;
  readonly summary: string;
  readonly deepDive: readonly string[];
  readonly concepts?: readonly ConceptCard[];
  readonly tables?: readonly VoiceLeadingTable[];
  readonly examples: readonly ProgressionExample[];
  readonly commonTraps?: readonly string[];
  readonly songwritingMoves?: readonly string[];
}

export interface TheoryChapter {
  readonly id: string;
  readonly number: number;
  readonly title: string;
  readonly subtitle: string;
  readonly levelRange: string;
  readonly estimatedMinutes: number;
  readonly accentColor: string;
  readonly hooktheoryScope: string;
  readonly overview: string;
  readonly keyTakeaways: readonly string[];
  readonly sections: readonly TheorySection[];
  readonly drills: readonly PracticeDrill[];
}
