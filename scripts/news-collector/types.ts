import type { Category, ContentType, LinkItem } from "../../src/types/blog";

export type VerificationStatus =
  | "verified"
  | "needs_verification"
  | "unverified";

export type ReviewStatus =
  | "pending_review"
  | "update_candidate"
  | "approved"
  | "rejected";

export type SourceKind =
  | "equal_love_news"
  | "equal_love_schedule"
  | "youtube_official_rss"
  | "google_news_rss"
  | "manual_seed";

export interface NewsCandidate {
  articleId: string;
  title: string;
  category: Category;
  sourceUrl: string;
  sourceName: string;
  publishedAt: string; // YYYY-MM-DD (発表日・公開日)
  eventDate: string | null; // YYYY-MM-DD (放送日・開催日・発売日など、判明時のみ)
  summary: string;
  verificationStatus: VerificationStatus;
  reviewStatus: ReviewStatus;
  duplicateOf: string | null;
  relevanceScore: number; // 0-100
  // 運用・根拠・下書き用メタデータ
  sourceKind: SourceKind;
  sourceArticleId: string | null;
  detectedAtJst: string;
  verificationNotes: string;
  evidenceUrls: string[];
  draftLinkItem: LinkItem | null; // verified かつ新規候補のみ公開用下書きを生成
}

export interface NewsCandidatesStore {
  schemaVersion: number;
  lastRunAtJst: string | null;
  candidates: NewsCandidate[];
}

export interface RawFetchedItem {
  title: string;
  sourceUrl: string;
  sourceName: string;
  sourceKind: SourceKind;
  publishedAt: string;
  eventDate: string | null;
  summary: string;
  category: Category;
  contentType: ContentType;
  tags: string[];
  verificationStatus: VerificationStatus;
  verificationNotes: string;
  evidenceUrls: string[];
  relevanceScore: number;
  thumbnailUrl?: string;
  youtubeUrl?: string | null;
  videoId?: string;
}

export interface SourceFetchResult {
  sourceKind: SourceKind;
  sourceLabel: string;
  status: "ok" | "structure_warning" | "error";
  fetchedCount: number;
  filteredCount: number;
  message: string;
  items: RawFetchedItem[];
}

export interface DuplicateDecision {
  kind: "new" | "update_candidate" | "duplicate" | "stale_past";
  duplicateOf: string | null;
  reason: string;
}

export interface CollectorRunReport {
  runAtJst: string;
  runDateJst: string;
  lookbackDays: number;
  dryRun: boolean;
  sourceResults: SourceFetchResult[];
  newCandidates: NewsCandidate[];
  updateCandidates: NewsCandidate[];
  needsVerificationCandidates: NewsCandidate[];
  skippedDuplicates: Array<{
    title: string;
    sourceUrl: string;
    duplicateOf: string | null;
    reason: string;
  }>;
  skippedStaleCount: number;
  shouldCreateOrUpdatePr: boolean;
  hasCriticalFailure: boolean;
  warnings: string[];
}
