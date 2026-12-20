// Unified index for all 60 Wave 11 Lesson Multiple-Choice Quizzes (720 questions total).
import type { QuizQuestion } from "./types.ts";
import { QUIZZES_MELODY } from "./batch1Melody.ts";
import { QUIZZES_HARMONY } from "./batch2Harmony.ts";
import { QUIZZES_GUITAR } from "./batch3Guitar.ts";
import { QUIZZES_VOICE_EAR } from "./batch4VoiceEar.ts";
import { QUIZZES_LYRICS } from "./batch5Lyrics.ts";
import { QUIZZES_PRODUCTION } from "./batch6Production.ts";

export type { QuizQuestion, QuizSessionState, QuizSummary, QuizProgressRecord } from "./types.ts";

export const ALL_LESSON_QUIZZES: Record<string, readonly QuizQuestion[]> = {
  ...QUIZZES_MELODY,
  ...QUIZZES_HARMONY,
  ...QUIZZES_GUITAR,
  ...QUIZZES_VOICE_EAR,
  ...QUIZZES_LYRICS,
  ...QUIZZES_PRODUCTION,
};

export function getLessonQuiz(lessonId: string): readonly QuizQuestion[] {
  return ALL_LESSON_QUIZZES[lessonId] ?? [];
}
