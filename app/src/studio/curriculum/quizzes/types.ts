// Shared types for Wave 11 Lesson Multiple-Choice Quizzes (60 lessons × 12 questions).

export interface QuizQuestion {
  /** Stable unique ID, e.g. "held-q01" */
  id: string;
  /** Which of the 10 workbook pages (1..10) this question is grounded in */
  page: number;
  /** Clear, practical multiple-choice question grounded in the lesson's 10-page notes */
  question: string;
  /** Exactly 4 distinct, plausible answer choices */
  options: [string, string, string, string];
  /** Zero-based index (0..3) of the correct option */
  correctIndex: 0 | 1 | 2 | 3;
  /** 1–2 sentence explanation tying the answer directly back to the lesson's craft concept */
  explanation: string;
}

export interface QuizSessionState {
  lessonId: string;
  questionIds: string[];
  /** Display position → source option index, fixed for this attempt. */
  choiceOrder: Record<string, number[]>;
  currentIndex: number;
  answers: Record<string, number>;
  completed: boolean;
  reviewMode: "all" | "missed";
}

export interface QuizSummary {
  total: number;
  answered: number;
  correct: number;
  missed: number;
  percent: number;
  missedIds: string[];
}

export interface QuizProgressRecord {
  bestPercent: number;
  bestCorrect: number;
  total: number;
  attempts: number;
  completedAt: string;
}
