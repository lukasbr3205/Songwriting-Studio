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

export function path(category: string, studies: Study[]) {
  const minutes = [4, 6, 10, 5];
  const levels = ["Foundation", "Intermediate", "Advanced"];
  return studies.map(({ steps, video, chapter, ...study }) => ({
    ...study, category,
    video: {
      ...videos[video],
      watch: (chapter ? "Start at " + chapter + ". " : "") + videos[video].watch,
      start: chapter?.split(":").reduce((total, part) => total * 60 + Number(part), 0) ?? 0,
    },
    steps: steps.map((text, i) => ({minutes: minutes[i], text})),
  })).sort((a, b) => levels.indexOf(a.level) - levels.indexOf(b.level));
}
