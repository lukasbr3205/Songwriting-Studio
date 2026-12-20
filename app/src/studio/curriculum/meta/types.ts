export interface WorkbookContrast {
  variable: string;
  versionA: string;
  versionB: string;
  hear: string;
  alternative: string;
}

export interface WorkbookMeta {
  prerequisite: string;
  listeningQuestion: string;
  workedExample: string;
  contrast: WorkbookContrast;
  instrumentNote: string;
  commonMistake: string;
  rubric: [string, string, string];
  listeningLens: string;
  followUp: {
    id: string;
    why: string;
  };
}
