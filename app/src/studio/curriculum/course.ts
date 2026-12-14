import { videos } from "./videos.ts";

export type Study = {
  id: string;
  title: string;
  level: "Foundation" | "Intermediate" | "Advanced";
  goal: string;
  explanation: string;
  progression: string;
  video: keyof typeof videos;
  // Optional starting point in an uploader's chapter list.
  chapter?: string;
  steps: [string, string, string, string];
  deliverable: string;
  challenge: string;
};

const listening: Record<string, string> = {
  minor:
    "Take one rule for choosing a chord and compare it with a minor-key cadence.",
  relative:
    "Sing the ascending intervals before checking them against your instrument.",
  object: "Freewrite one sensory detail before trying to name the scene.",
};
export function path(category: string, studies: Study[]) {
  const minutes = [4, 6, 10, 5];
  const levels = ["Foundation", "Intermediate", "Advanced"];
  return studies
    .map(({ steps, video, chapter, ...study }) => ({
      ...study,
      category,
      video: {
        ...videos[video],
        watch:
          (chapter ? "Start at " + chapter + ". " : "") +
          (listening[study.id] ?? videos[video].watch),
        start:
          chapter
            ?.split(":")
            .reduce((total, part) => total * 60 + Number(part), 0) ?? 0,
      },
      steps: steps.map((text, i) => ({ minutes: minutes[i], text })),
    }))
    .sort((a, b) => levels.indexOf(a.level) - levels.indexOf(b.level));
}
