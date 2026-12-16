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

export type SubjectScope =
  | "shoko_personal"
  | "group_all"
  | "other_member"
  | "unclear";

export type AuditDisposition =
  | "auto_published"
  | "deferred_limit"
  | "held_update"
  | "held_verification"
  | "held_low_relevance"
  | "excluded_duplicate"
  | "excluded_stale"
  | "excluded_irrelevant";

export type AuditReasonCategory =
  | "自動公開"
  | "上限繰越"
  | "続報保留"
  | "要一次確認"
  | "関連性不足"
  | "重複"
  | "期間外";

export interface ExcludedSourceItem {
  title: string;
  sourceUrl: string;
  sourceKind: SourceKind;
  publishedAt: string | null;
  eventDate: string | null;
  subjectScope: SubjectScope;
  relevanceScore: number;
  reasonCategory: "関連性不足" | "期間外";
  reasonDetail: string;
}

export interface ArticleAuditEntry {
  title: string;
  sourceUrl: string;
  sourceKind: SourceKind;
  publishedAt: string | null;
  eventDate: string | null;
  subjectScope: SubjectScope;
  relevanceScore: number;
  disposition: AuditDisposition;
  reasonCategory: AuditReasonCategory;
  reasonDetail: string;
  duplicateOf: string | null;
}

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
  subjectScope?: SubjectScope;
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
  subjectScope?: SubjectScope;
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
  excludedItems?: ExcludedSourceItem[];
  pagesFetched?: number;
  oldestPublishedAt?: string | null;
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
  articleAudits?: ArticleAuditEntry[];
  auditSummary?: {
    totalInspected: number;
    autoPublished: number;
    deferredLimit: number;
    heldUpdate: number;
    heldVerification: number;
    heldLowRelevance: number;
    excludedDuplicate: number;
    excludedStale: number;
    excludedIrrelevant: number;
    byScope: Record<SubjectScope, number>;
  };
  shouldCommitChanges: boolean;
  shouldCreateOrUpdatePr: boolean;
  hasCriticalFailure: boolean;
  abortedReason: string | null;
  warnings: string[];
}
