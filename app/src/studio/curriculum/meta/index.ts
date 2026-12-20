import type { WorkbookMeta } from "./types.ts";
import { MELODY_META } from "./melody.ts";
import { HARMONY_META } from "./harmony.ts";
import { GUITAR_META } from "./guitar.ts";
import { VOICE_EAR_META } from "./voiceEar.ts";
import { LYRICS_META } from "./lyrics.ts";
import { PRODUCTION_META } from "./production.ts";

export type { WorkbookMeta, WorkbookContrast } from "./types.ts";

export const WORKBOOK_META: Record<string, WorkbookMeta> = {
  ...MELODY_META,
  ...HARMONY_META,
  ...GUITAR_META,
  ...VOICE_EAR_META,
  ...LYRICS_META,
  ...PRODUCTION_META,
};

export function getWorkbookMeta(lessonId: string): WorkbookMeta | undefined {
  return WORKBOOK_META[lessonId];
}
