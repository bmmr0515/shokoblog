import type { Category, ContentType, LinkItem } from "../../src/types/blog";

export type VerificationStatus =
  | "verified"
  | "needs_verification"
  | "unverified";

export type ReviewStatus =
  | "auto_published"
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

export interface NewsCollectorConfig {
  autoPublishEnabled: boolean;
  maxPublishPerRun: number;
  lookbackDays: number;
  scheduleForwardDays: number;
  maxAllowedCandidatesPerRun: number;
  minAutoPublishRelevanceScore: number;
  allowedAutoPublishSourceKinds: SourceKind[];
  allowedAutoPublishDomains: string[];
}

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
  draftLinkItem: LinkItem | null;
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
  directSourceVerified?: boolean;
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
  autoPublishEnabled: boolean;
  maxPublishPerRun: number;
  sourceResults: SourceFetchResult[];
  autoPublishedCandidates: NewsCandidate[];
  deferredByLimitCandidates: NewsCandidate[];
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
  shouldCommitChanges: boolean;
  shouldCreateOrUpdatePr: boolean;
  hasCriticalFailure: boolean;
  abortedReason: string | null;
  warnings: string[];
}
