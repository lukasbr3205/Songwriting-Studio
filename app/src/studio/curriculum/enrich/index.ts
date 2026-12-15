import type { LessonEnrichment, LessonEnrichmentMap } from "./types.ts";
import { melodyEnrichments } from "./melody.ts";
import { harmonyEnrichments } from "./harmony.ts";
import { guitarEnrichments } from "./guitar.ts";
import { voiceEarEnrichments } from "./voiceEar.ts";
import { lyricsEnrichments } from "./lyrics.ts";
import { productionEnrichments } from "./production.ts";

export type {
  ExtraVideo,
  RecommendedArticle,
  SongwriterQuote,
  LessonEnrichment,
  LessonEnrichmentMap,
} from "./types.ts";

export const lessonEnrichments: LessonEnrichmentMap = {
  ...melodyEnrichments,
  ...harmonyEnrichments,
  ...guitarEnrichments,
  ...voiceEarEnrichments,
  ...lyricsEnrichments,
  ...productionEnrichments,
};

export function getLessonEnrichment(id: string): LessonEnrichment | undefined {
  return Object.prototype.hasOwnProperty.call(lessonEnrichments, id)
    ? lessonEnrichments[id]
    : undefined;
}
