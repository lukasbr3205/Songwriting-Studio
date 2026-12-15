export type ExtraVideo = {
  url: string;
  title: string;
  teacher: string;
  watch: string;
  role: "Deep dive" | "Song breakdown" | "Alternate angle" | "Practice drill" | "Masterclass";
};

export type RecommendedArticle = {
  title: string;
  source: string;
  url: string;
  takeaway: string;
};

export type SongwriterQuote = {
  text: string;
  author: string;
  context?: string;
};

export type LessonEnrichment = {
  deepDive: string;
  studioTip: string;
  commonPitfall: string;
  extraVideos: ExtraVideo[];
  articles: RecommendedArticle[];
  quote: SongwriterQuote;
};

export type LessonEnrichmentMap = Record<string, LessonEnrichment>;
