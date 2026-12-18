// Central registry, search, transposition, and statistics for the Complete Music Theory Runthrough.
import { keyPrefersFlats, pitchClass, transposeChord } from "../../theory/chords.ts";
import { chapter01 } from "./chapters/ch01.ts";
import { chapter02 } from "./chapters/ch02.ts";
import { chapter03 } from "./chapters/ch03.ts";
import { chapter04 } from "./chapters/ch04.ts";
import { chapter05 } from "./chapters/ch05.ts";
import { chapter06 } from "./chapters/ch06.ts";
import { chapter07 } from "./chapters/ch07.ts";
import { chapter08 } from "./chapters/ch08.ts";
import { chapter09 } from "./chapters/ch09.ts";
import { chapter10 } from "./chapters/ch10.ts";
import { chapter11 } from "./chapters/ch11.ts";
import { chapter12 } from "./chapters/ch12.ts";
import type {
  ChordStep,
  ProgressionExample,
  ScaleDegreeColor,
  TheoryChapter,
  TheoryLevel,
  TheorySection,
} from "./types.ts";

export * from "./types.ts";

export const THEORY_CHAPTERS: readonly TheoryChapter[] = [
  chapter01,
  chapter02,
  chapter03,
  chapter04,
  chapter05,
  chapter06,
  chapter07,
  chapter08,
  chapter09,
  chapter10,
  chapter11,
  chapter12,
];

export const TRANSPOSER_KEYS = [
  "Original",
  "C",
  "Db",
  "D",
  "Eb",
  "E",
  "F",
  "F#",
  "G",
  "Ab",
  "A",
  "Bb",
  "B",
] as const;

export type TransposerKey = (typeof TRANSPOSER_KEYS)[number];

export const THEORY_LEVELS: readonly ("All" | TheoryLevel)[] = [
  "All",
  "Foundation",
  "Hooktheory II",
  "Advanced",
  "Masterclass",
];

/** Hooktheory-inspired functional degree color metadata. */
export const DEGREE_COLOR_META: Record<
  ScaleDegreeColor,
  { readonly label: string; readonly cssVar: string }
> = {
  "1": { label: "1 · Tonic", cssVar: "--ht-deg-1" },
  "2": { label: "2 · Supertonic", cssVar: "--ht-deg-2" },
  "3": { label: "3 · Mediant", cssVar: "--ht-deg-3" },
  "4": { label: "4 · Subdominant", cssVar: "--ht-deg-4" },
  "5": { label: "5 · Dominant", cssVar: "--ht-deg-5" },
  "6": { label: "6 · Submediant", cssVar: "--ht-deg-6" },
  "7": { label: "7 · Leading Tone", cssVar: "--ht-deg-7" },
  chromatic: { label: "Chromatic / Borrowed", cssVar: "--ht-deg-chr" },
};

export interface TheoryRunthroughStats {
  readonly chapters: number;
  readonly sections: number;
  readonly examples: number;
  readonly concepts: number;
  readonly tables: number;
  readonly drills: number;
  readonly realSongs: number;
  readonly totalMinutes: number;
}

export function getTheoryRunthroughStats(): TheoryRunthroughStats {
  let sections = 0;
  let examples = 0;
  let concepts = 0;
  let tables = 0;
  let drills = 0;
  let realSongs = 0;
  let totalMinutes = 0;
  for (const ch of THEORY_CHAPTERS) {
    totalMinutes += ch.estimatedMinutes;
    drills += ch.drills.length;
    sections += ch.sections.length;
    for (const sec of ch.sections) {
      examples += sec.examples.length;
      concepts += sec.concepts?.length ?? 0;
      tables += sec.tables?.length ?? 0;
      for (const ex of sec.examples) realSongs += ex.realSongs.length;
    }
  }
  return {
    chapters: THEORY_CHAPTERS.length,
    sections,
    examples,
    concepts,
    tables,
    drills,
    realSongs,
    totalMinutes,
  };
}

/** Transpose a progression example to a target key (or return unchanged when targetKey === "Original"). */
export function transposeExampleChords(
  example: ProgressionExample,
  targetKey: TransposerKey,
): { readonly keyLabel: string; readonly chords: readonly ChordStep[] } {
  if (targetKey === "Original" || targetKey === example.key) {
    return { keyLabel: example.key, chords: example.chords };
  }
  const semitones = (pitchClass(targetKey) - pitchClass(example.key) + 12) % 12;
  const minorish =
    example.mode === "minor" ||
    example.mode === "dorian" ||
    example.mode === "phrygian" ||
    example.mode === "locrian";
  const flats = keyPrefersFlats(targetKey, minorish ? "minor" : "major");
  return {
    keyLabel: targetKey,
    chords: example.chords.map((step) => ({
      ...step,
      symbol: transposeChord(step.symbol, semitones, flats),
    })),
  };
}

/** Find a progression example anywhere in the 12 chapters by its unique ID. */
export function findExampleById(exampleId: string): ProgressionExample | undefined {
  for (const ch of THEORY_CHAPTERS) {
    for (const sec of ch.sections) {
      for (const ex of sec.examples) {
        if (ex.id === exampleId) return ex;
      }
    }
  }
  return undefined;
}

export interface SearchSectionMatch {
  readonly chapter: TheoryChapter;
  readonly section: TheorySection;
}

/** Filter sections across all chapters (or within a specific chapter) by search query and level. */
export function searchTheorySections(
  query: string,
  level: "All" | TheoryLevel = "All",
  chapterId?: string,
): readonly SearchSectionMatch[] {
  const words = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  const matches: SearchSectionMatch[] = [];
  for (const chapter of THEORY_CHAPTERS) {
    if (chapterId && chapter.id !== chapterId) continue;
    for (const section of chapter.sections) {
      if (level !== "All" && section.level !== level) continue;
      if (words.length > 0) {
        const haystack = [
          chapter.title,
          chapter.subtitle,
          chapter.hooktheoryScope,
          section.title,
          section.level,
          section.hooktheoryRef ?? "",
          section.summary,
          ...section.deepDive,
          ...(section.concepts ?? []).flatMap((c) => [c.term, c.formula ?? "", c.explanation, c.emotionalColor]),
          ...section.examples.flatMap((e) => [
            e.title,
            e.hookTheoryInsight,
            e.voiceLeading,
            ...e.realSongs,
            ...e.chords.map((c) => `${c.roman} ${c.symbol} ${c.functionTag ?? ""}`),
          ]),
        ]
          .join(" ")
          .toLowerCase();
        if (!words.every((w) => haystack.includes(w))) continue;
      }
      matches.push({ chapter, section });
    }
  }
  return matches;
}
