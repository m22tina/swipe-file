import type { Discipline, SourceType } from "../config/settings";

export type ContentType =
  | "product update"
  | "research"
  | "policy change"
  | "opinion"
  | "event";

export type Card = {
  id: string;
  title: string;
  url: string;
  sourceName: string;
  sourceType: SourceType;
  /** True when the source is the company or institute that made the news. */
  official: boolean;
  discipline: Discipline;
  publishedAt: string;
  imageUrl: string | null;
  takeaway: string;
  whyItMatters: string;
  talkingPoint: string;
  contentType: ContentType;
  rank: number;
  weekKey: string;
  createdAt: string;
};

export type TriageState = "new" | "saved" | "analyse" | "ignored";

export type Triage = {
  cardId: string;
  state: TriageState;
  note: string;
  updatedAt: string;
};

export type SourceRecord = {
  id: string;
  name: string;
  url: string;
  type: SourceType;
  disciplines: Discipline[];
  enabled: boolean;
  /** News sites and commentators are not official; they rank below the original. */
  official: boolean;
  feedUrl: string | null;
  lastChecked: string | null;
  lastError: string | null;
  lastItemCount: number | null;
};

export type StyleId = "neo-brutalist" | "ultra-modern" | "gradient-glow" | "editorial";

export type Appearance = {
  style: StyleId;
  accent: string;
  background: string;
  headingFont: string;
  bodyFont: string;
  corners: "square" | "soft" | "round";
  borders: "none" | "thin" | "bold";
  shadows: "none" | "soft" | "hard";
  density: "compact" | "comfortable" | "spacious";
};

export type Webhook = { id: string; name: string; url: string };

export type Settings = {
  disciplines: Discipline[];
  webhooks: Webhook[];
  digestEnabled: boolean;
  appearance: Appearance;
};

export type RunLog = {
  id: string;
  weekKey: string;
  trigger: "schedule" | "manual";
  status: "running" | "done" | "stopped-budget" | "failed" | "awaiting-cards";
  startedAt: string;
  finishedAt: string | null;
  sourcesChecked: number;
  sourcesFailed: number;
  itemsFound: number;
  cardsMade: number;
  costUsd: number;
  errors: string[];
};

export type MonthSpend = { month: string; usd: number; calls: number };
