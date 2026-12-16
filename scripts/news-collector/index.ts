import fs from "fs";
import path from "path";
import { INITIAL_LINK_ITEMS } from "../../src/data/mockData";
import type { LinkItem } from "../../src/types/blog";
import { DuplicateDetector } from "./dedupe";
import { buildPrBody, buildPrTitle } from "./prBody";
import {
  classifyRelevance,
  fetchEqualLoveNews,
  fetchEqualLoveSchedule,
  fetchGoogleNewsShokoRss,
  fetchManualSeedUrl,
  fetchOfficialYouTubeRss,
} from "./sources";
import type {
  ArticleAuditEntry,
  CollectorRunReport,
  NewsCandidate,
  NewsCandidatesStore,
  NewsCollectorConfig,
  RawFetchedItem,
  SourceFetchResult,
  SubjectScope,
} from "./types";
import {
  buildArticleId,
  extractSourceArticleId,
  formatJstDate,
  formatJstIso,
  normalizeUrl,
} from "./utils";
import { loadCollectorConfig } from "./validate";

export interface CollectorOptions {
  referenceDate?: Date;
  lookbackDays?: number;
  maxPublishPerRun?: number;
  autoPublishEnabledOverride?: boolean;
  dryRun?: boolean;
  seedUrls?: string[];
  configPath?: string;
  candidatesFilePath?: string;
  publishedAutoNewsPath?: string;
  reportOutputPath?: string;
  prBodyOutputPath?: string;
  prTitleOutputPath?: string;
  existingPublishedItems?: LinkItem[];
  sourceFetchers?: Array<() => Promise<SourceFetchResult>>;
}

const DEFAULT_CONFIG_PATH = path.resolve(
  process.cwd(),
  "src/data/newsCollectorConfig.json"
);
const DEFAULT_CANDIDATES_PATH = path.resolve(
  process.cwd(),
  "src/data/newsCandidates.json"
);
const DEFAULT_PUBLISHED_AUTO_PATH = path.resolve(
  process.cwd(),
  "src/data/publishedAutoNews.json"
);
const DEFAULT_REPORT_PATH = path.resolve(
  process.cwd(),
  "reports/news-collector-latest.json"
);
const DEFAULT_PR_BODY_PATH = path.resolve(
  process.cwd(),
  "reports/auto-publish-summary.md"
);
const DEFAULT_PR_TITLE_PATH = path.resolve(
  process.cwd(),
  "reports/commit-title.txt"
);

export function loadCandidatesStore(filePath: string): NewsCandidatesStore {
  if (!fs.existsSync(filePath)) {
    return { schemaVersion: 1, lastRunAtJst: null, candidates: [] };
  }
  try {
    const raw = fs.readFileSync(filePath, "utf-8");
    const parsed = JSON.parse(raw) as Partial<NewsCandidatesStore>;
    return {
      schemaVersion: parsed.schemaVersion ?? 1,
      lastRunAtJst: parsed.lastRunAtJst ?? null,
      candidates: Array.isArray(parsed.candidates) ? parsed.candidates : [],
    };
  } catch {
    return { schemaVersion: 1, lastRunAtJst: null, candidates: [] };
  }
}

export function loadPublishedAutoNews(filePath: string): LinkItem[] {
  if (!fs.existsSync(filePath)) return [];
  try {
    const raw = fs.readFileSync(filePath, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LinkItem[]) : [];
  } catch {
    return [];
  }
}

function isUrlOnAllowedDomain(
  rawUrl: string,
  allowedDomains: string[]
): boolean {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== "https:") return false;
    return allowedDomains.includes(u.hostname.toLowerCase());
  } catch {
    return false;
  }
}

/**
 * 自動公開ゲート: すべての安全条件を満たす一次情報のみ true を返す
 */
export function isEligibleForAutoPublish(
  item: RawFetchedItem,
  config: NewsCollectorConfig
): { eligible: boolean; reason: string } {
  if (item.verificationStatus !== "verified") {
    return { eligible: false, reason: "一次検証済み(verified)ではないため保留" };
  }
  if (item.directSourceVerified === false) {
    return { eligible: false, reason: "出典詳細ページの直接確認が未完了のため保留" };
  }
  if (!config.allowedAutoPublishSourceKinds.includes(item.sourceKind)) {
    return {
      eligible: false,
      reason: `自動公開対象外ソース(${item.sourceKind})のため保留`,
    };
  }
  if (!isUrlOnAllowedDomain(item.sourceUrl, config.allowedAutoPublishDomains)) {
    return {
      eligible: false,
      reason: `許可外ドメイン(${item.sourceUrl})のため保留`,
    };
  }
  if (item.relevanceScore < config.minAutoPublishRelevanceScore) {
    return {
      eligible: false,
      reason: `関連度スコア(${item.relevanceScore})が基準(${config.minAutoPublishRelevanceScore})未満のため保留`,
    };
  }
  return { eligible: true, reason: "自動公開条件をすべて満たしています" };
}

function buildDraftLinkItem(
  articleId: string,
  item: RawFetchedItem,
  detectedAtJst: string
): LinkItem {
  const year =
    parseInt(item.publishedAt.slice(0, 4), 10) || new Date().getFullYear();
  return {
    id: articleId,
    title: item.title,
    sourceName: item.sourceName,
    channelName: item.contentType === "youtube" ? item.sourceName : undefined,
    sourceURL: item.sourceUrl,
    publishedDate: item.publishedAt,
    year,
    category: item.category,
    tags: item.tags,
    description: item.summary,
    thumbnailURL: item.thumbnailUrl || "/images/logo.png",
    contentType: item.contentType,
    youtubeURL: item.youtubeUrl ?? undefined,
    videoId: item.videoId,
    verified: true,
    lastCheckedAt: detectedAtJst,
    isFeatured: item.relevanceScore >= 85,
    isHighlight: item.relevanceScore >= 95,
  };
}

/**
 * 完全自動公開対応 ニュース自動収集・検証パイプライン
 */
export async function runNewsCollector(
  options: CollectorOptions = {}
): Promise<CollectorRunReport> {
  const referenceDate = options.referenceDate ?? new Date();
  const configPath = options.configPath ?? DEFAULT_CONFIG_PATH;
  const config: NewsCollectorConfig = fs.existsSync(configPath)
    ? loadCollectorConfig(configPath)
    : {
        autoPublishEnabled: true,
        maxPublishPerRun: 3,
        lookbackDays: 14,
        scheduleForwardDays: 31,
        maxAllowedCandidatesPerRun: 20,
        minAutoPublishRelevanceScore: 75,
        allowedAutoPublishSourceKinds: [
          "equal_love_news",
          "equal_love_schedule",
          "youtube_official_rss",
        ],
        allowedAutoPublishDomains: ["equal-love.jp", "www.youtube.com"],
      };

  // 二重停止スイッチ（configファイル + 環境変数 AUTO_PUBLISH_ENABLED=false）
  const envKillSwitchDisabled =
    process.env.AUTO_PUBLISH_ENABLED?.toLowerCase() === "false";
  const autoPublishEnabled =
    options.autoPublishEnabledOverride !== undefined
      ? options.autoPublishEnabledOverride
      : config.autoPublishEnabled && !envKillSwitchDisabled;

  const lookbackDays = options.lookbackDays ?? config.lookbackDays;
  const maxPublishPerRun = Math.max(
    1,
    Math.min(10, options.maxPublishPerRun ?? config.maxPublishPerRun)
  );
  const dryRun = options.dryRun ?? false;

  const candidatesPath = options.candidatesFilePath ?? DEFAULT_CANDIDATES_PATH;
  const publishedAutoPath =
    options.publishedAutoNewsPath ?? DEFAULT_PUBLISHED_AUTO_PATH;

  const runAtJst = formatJstIso(referenceDate);
  const runDateJst = formatJstDate(referenceDate);

  const store = loadCandidatesStore(candidatesPath);
  const existingAutoPublished = loadPublishedAutoNews(publishedAutoPath);
  const basePublished = options.existingPublishedItems ?? INITIAL_LINK_ITEMS;

  // 既存公開データ + 既存自動公開データ + 既存候補台帳で重複判定器を初期化
  const detector = new DuplicateDetector(
    [...existingAutoPublished, ...basePublished],
    store.candidates
  );

  // ソース取得実行
  const fetchers = options.sourceFetchers ?? [
    () => fetchEqualLoveNews(18, referenceDate, lookbackDays, 3),
    () => fetchEqualLoveSchedule(referenceDate, 25),
    () => fetchOfficialYouTubeRss(),
    () => fetchGoogleNewsShokoRss(),
  ];

  const sourceResults: SourceFetchResult[] = [];
  const allFetched: RawFetchedItem[] = [];
  const articleAudits: ArticleAuditEntry[] = [];
  let preFilteredStaleCount = 0;

  for (const fetcher of fetchers) {
    const res = await fetcher();
    sourceResults.push(res);
    allFetched.push(...res.items);

    if (res.excludedItems && res.excludedItems.length > 0) {
      for (const ex of res.excludedItems) {
        if (ex.reasonCategory === "期間外") {
          preFilteredStaleCount++;
        }
        articleAudits.push({
          title: ex.title,
          sourceUrl: ex.sourceUrl,
          sourceKind: ex.sourceKind,
          publishedAt: ex.publishedAt,
          eventDate: ex.eventDate,
          subjectScope: ex.subjectScope,
          relevanceScore: ex.relevanceScore,
          disposition:
            ex.reasonCategory === "期間外"
              ? "excluded_stale"
              : "excluded_irrelevant",
          reasonCategory: ex.reasonCategory,
          reasonDetail: ex.reasonDetail,
          duplicateOf: null,
        });
      }
    }
  }

  // 手動シードURLが指定された場合のみ追加取得
  if (options.seedUrls && options.seedUrls.length > 0) {
    const seededItems: RawFetchedItem[] = [];
    for (const seedUrl of options.seedUrls) {
      const seeded = await fetchManualSeedUrl(seedUrl);
      if (seeded) seededItems.push(seeded);
    }
    sourceResults.push({
      sourceKind: "manual_seed",
      sourceLabel: "指定URL照合",
      status: seededItems.length > 0 ? "ok" : "error",
      fetchedCount: options.seedUrls.length,
      filteredCount: seededItems.length,
      message: `指定URL ${options.seedUrls.length}件中 ${seededItems.length}件を取得`,
      items: seededItems,
    });
    allFetched.push(...seededItems);
  }

  // 一次公式NEWS最優先 → 公式SCHEDULE → YouTube公式 → 二次報道、その中で関連度＆日付降順
  const sourcePriority = (item: RawFetchedItem): number => {
    const kindScore =
      item.sourceKind === "equal_love_news"
        ? 3000
        : item.sourceKind === "equal_love_schedule"
          ? 2000
          : item.sourceKind === "youtube_official_rss"
            ? 1500
            : 0;
    const vBonus = item.verificationStatus === "verified" ? 500 : 0;
    return kindScore + vBonus + item.relevanceScore;
  };
  allFetched.sort((a, b) => {
    const pDiff = sourcePriority(b) - sourcePriority(a);
    if (pDiff !== 0) return pDiff;
    return b.publishedAt.localeCompare(a.publishedAt);
  });

  const autoPublishedCandidates: NewsCandidate[] = [];
  const deferredByLimitCandidates: NewsCandidate[] = [];
  const needsVerificationCandidates: NewsCandidate[] = [];
  const updateCandidates: NewsCandidate[] = [];
  const skippedDuplicates: CollectorRunReport["skippedDuplicates"] = [];
  let skippedStaleCount = preFilteredStaleCount;

  for (const item of allFetched) {
    const itemScope: SubjectScope =
      item.subjectScope ?? classifyRelevance(item.title, item.summary).subjectScope;

    const decision = detector.classify(
      item,
      referenceDate,
      lookbackDays,
      config.scheduleForwardDays
    );

    if (decision.kind === "stale_past") {
      skippedStaleCount++;
      articleAudits.push({
        title: item.title,
        sourceUrl: item.sourceUrl,
        sourceKind: item.sourceKind,
        publishedAt: item.publishedAt,
        eventDate: item.eventDate,
        subjectScope: itemScope,
        relevanceScore: item.relevanceScore,
        disposition: "excluded_stale",
        reasonCategory: "期間外",
        reasonDetail: decision.reason,
        duplicateOf: null,
      });
      continue;
    }

    if (decision.kind === "duplicate") {
      skippedDuplicates.push({
        title: item.title,
        sourceUrl: item.sourceUrl,
        duplicateOf: decision.duplicateOf,
        reason: decision.reason,
      });
      articleAudits.push({
        title: item.title,
        sourceUrl: item.sourceUrl,
        sourceKind: item.sourceKind,
        publishedAt: item.publishedAt,
        eventDate: item.eventDate,
        subjectScope: itemScope,
        relevanceScore: item.relevanceScore,
        disposition: "excluded_duplicate",
        reasonCategory: "重複",
        reasonDetail: decision.reason,
        duplicateOf: decision.duplicateOf,
      });
      continue;
    }

    const normUrl = normalizeUrl(item.sourceUrl);
    const sourceArticleId = extractSourceArticleId(normUrl);
    const articleId = buildArticleId(sourceArticleId, normUrl, item.publishedAt);
    const isUpdate = decision.kind === "update_candidate";

    const gate = isUpdate
      ? { eligible: false, reason: "既存記事の続報のため自動上書きせず保留" }
      : isEligibleForAutoPublish(item, config);

    if (gate.eligible) {
      const draftLinkItem = buildDraftLinkItem(articleId, item, runAtJst);
      const candidate: NewsCandidate = {
        articleId,
        title: item.title,
        category: item.category,
        sourceUrl: normUrl,
        sourceName: item.sourceName,
        publishedAt: item.publishedAt,
        eventDate: item.eventDate,
        summary: item.summary,
        verificationStatus: "verified",
        reviewStatus: autoPublishEnabled ? "auto_published" : "pending_review",
        duplicateOf: null,
        relevanceScore: item.relevanceScore,
        subjectScope: itemScope,
        sourceKind: item.sourceKind,
        sourceArticleId,
        detectedAtJst: runAtJst,
        verificationNotes: item.verificationNotes,
        evidenceUrls: item.evidenceUrls,
        draftLinkItem,
      };

      detector.addCandidateToIndex(candidate);

      if (autoPublishedCandidates.length < maxPublishPerRun) {
        autoPublishedCandidates.push(candidate);
        articleAudits.push({
          title: item.title,
          sourceUrl: normUrl,
          sourceKind: item.sourceKind,
          publishedAt: item.publishedAt,
          eventDate: item.eventDate,
          subjectScope: itemScope,
          relevanceScore: item.relevanceScore,
          disposition: "auto_published",
          reasonCategory: "自動公開",
          reasonDetail: gate.reason,
          duplicateOf: null,
        });
      } else {
        // 1日上限超過分は今回書き込まず次回繰り越し（翌回自動公開）
        candidate.reviewStatus = "pending_review";
        deferredByLimitCandidates.push(candidate);
        articleAudits.push({
          title: item.title,
          sourceUrl: normUrl,
          sourceKind: item.sourceKind,
          publishedAt: item.publishedAt,
          eventDate: item.eventDate,
          subjectScope: itemScope,
          relevanceScore: item.relevanceScore,
          disposition: "deferred_limit",
          reasonCategory: "上限繰越",
          reasonDetail: `1回公開上限(${maxPublishPerRun}件)超過のため次回繰り越し`,
          duplicateOf: null,
        });
      }
      continue;
    }

    // 自動公開条件を満たさない記事（GoogleニュースRSS・出典未直接確認・関連度基準未満・続報候補）は保留台帳のみ
    const isLowRelevance =
      !isUpdate && item.relevanceScore < config.minAutoPublishRelevanceScore;
    const heldCandidate: NewsCandidate = {
      articleId,
      title: item.title,
      category: item.category,
      sourceUrl: normUrl,
      sourceName: item.sourceName,
      publishedAt: item.publishedAt,
      eventDate: item.eventDate,
      summary: item.summary,
      verificationStatus: item.verificationStatus,
      reviewStatus: isUpdate ? "update_candidate" : "pending_review",
      duplicateOf: decision.duplicateOf,
      relevanceScore: item.relevanceScore,
      subjectScope: itemScope,
      sourceKind: item.sourceKind,
      sourceArticleId,
      detectedAtJst: runAtJst,
      verificationNotes: `${item.verificationNotes}（保留理由: ${gate.reason}）`,
      evidenceUrls: item.evidenceUrls,
      draftLinkItem: null,
    };

    detector.addCandidateToIndex(heldCandidate);
    if (isUpdate) {
      updateCandidates.push(heldCandidate);
    } else {
      needsVerificationCandidates.push(heldCandidate);
    }

    articleAudits.push({
      title: item.title,
      sourceUrl: normUrl,
      sourceKind: item.sourceKind,
      publishedAt: item.publishedAt,
      eventDate: item.eventDate,
      subjectScope: itemScope,
      relevanceScore: item.relevanceScore,
      disposition: isUpdate
        ? "held_update"
        : isLowRelevance
          ? "held_low_relevance"
          : "held_verification",
      reasonCategory: isUpdate
        ? "続報保留"
        : isLowRelevance
          ? "関連性不足"
          : "要一次確認",
      reasonDetail: isUpdate ? decision.reason : gate.reason,
      duplicateOf: decision.duplicateOf,
    });
  }

  const warnings: string[] = [];
  for (const s of sourceResults) {
    if (s.status === "structure_warning") {
      warnings.push(`[HTML/RSS構造変更警告] ${s.sourceLabel}: ${s.message}`);
    } else if (s.status === "error") {
      warnings.push(`[取得失敗] ${s.sourceLabel}: ${s.message}`);
    }
  }

  // 異常検知ロジック（異常時は自動公開を完全停止）
  const primaryOfficial = sourceResults.find(
    (s) => s.sourceKind === "equal_love_news"
  );
  const allSourcesFailed =
    sourceResults.length > 0 && sourceResults.every((s) => s.status !== "ok");
  const totalAutoEligible =
    autoPublishedCandidates.length + deferredByLimitCandidates.length;
  const anomalyTooMany = totalAutoEligible > config.maxAllowedCandidatesPerRun;

  let abortedReason: string | null = null;
  if (allSourcesFailed) {
    abortedReason = "全ソースの取得に失敗したため自動公開を停止しました";
  } else if (primaryOfficial && primaryOfficial.status !== "ok") {
    abortedReason = `主要一次ソース（＝LOVE公式NEWS）で異常（${primaryOfficial.status}）を検出したため自動公開を停止しました`;
  } else if (anomalyTooMany) {
    abortedReason = `1回の検出件数(${totalAutoEligible}件)が異常閾値(${config.maxAllowedCandidatesPerRun}件)を超えたため安全停止しました`;
  } else if (!autoPublishEnabled) {
    warnings.push("自動公開停止スイッチ（autoPublishEnabled=false / AUTO_PUBLISH_ENABLED=false）が有効のため本番公開をスキップします");
  }

  const hasCriticalFailure = Boolean(abortedReason);

  // 今回ファイルへ書き込む対象があるか
  const hasAutoPublishWrites =
    autoPublishEnabled && !hasCriticalFailure && autoPublishedCandidates.length > 0;
  const hasHeldWrites =
    !hasCriticalFailure &&
    (needsVerificationCandidates.length > 0 || updateCandidates.length > 0);
  const shouldCommitChanges = !dryRun && (hasAutoPublishWrites || hasHeldWrites);

  const byScope: Record<SubjectScope, number> = {
    shoko_personal: 0,
    group_all: 0,
    other_member: 0,
    unclear: 0,
  };
  for (const a of articleAudits) {
    byScope[a.subjectScope] = (byScope[a.subjectScope] || 0) + 1;
  }

  const auditSummary = {
    totalInspected: articleAudits.length,
    autoPublished: articleAudits.filter((a) => a.disposition === "auto_published").length,
    deferredLimit: articleAudits.filter((a) => a.disposition === "deferred_limit").length,
    heldUpdate: articleAudits.filter((a) => a.disposition === "held_update").length,
    heldVerification: articleAudits.filter((a) => a.disposition === "held_verification").length,
    heldLowRelevance: articleAudits.filter((a) => a.disposition === "held_low_relevance").length,
    excludedDuplicate: articleAudits.filter((a) => a.disposition === "excluded_duplicate").length,
    excludedStale: articleAudits.filter((a) => a.disposition === "excluded_stale").length,
    excludedIrrelevant: articleAudits.filter((a) => a.disposition === "excluded_irrelevant").length,
    byScope,
  };

  const report: CollectorRunReport = {
    runAtJst,
    runDateJst,
    lookbackDays,
    dryRun,
    autoPublishEnabled,
    maxPublishPerRun,
    sourceResults,
    autoPublishedCandidates:
      hasCriticalFailure ? [] : autoPublishedCandidates,
    deferredByLimitCandidates:
      hasCriticalFailure ? [] : deferredByLimitCandidates,
    newCandidates: hasCriticalFailure ? [] : autoPublishedCandidates,
    updateCandidates,
    needsVerificationCandidates,
    skippedDuplicates,
    skippedStaleCount,
    articleAudits,
    auditSummary,
    shouldCommitChanges,
    shouldCreateOrUpdatePr:
      !hasCriticalFailure &&
      (autoPublishedCandidates.length > 0 ||
        needsVerificationCandidates.length > 0 ||
        updateCandidates.length > 0),
    hasCriticalFailure,
    abortedReason,
    warnings,
  };

  // ファイル反映（dryRun=false かつ 異常なし かつ 書き込み対象がある場合のみ）
  if (shouldCommitChanges) {
    // 1. 保留台帳 + 公開履歴（newsCandidates.json）を更新（次回繰り越し分は入れず次回再検出させる）
    const recordsToRecord: NewsCandidate[] = [
      ...(hasAutoPublishWrites ? autoPublishedCandidates : []),
      ...needsVerificationCandidates,
      ...updateCandidates,
    ];

    if (recordsToRecord.length > 0) {
      const existingIds = new Set(store.candidates.map((c) => c.articleId));
      const uniqueNewRecords = recordsToRecord.filter(
        (c) => !existingIds.has(c.articleId)
      );
      const nextStore: NewsCandidatesStore = {
        schemaVersion: 1,
        lastRunAtJst: runAtJst,
        candidates: [...uniqueNewRecords, ...store.candidates],
      };
      fs.mkdirSync(path.dirname(candidatesPath), { recursive: true });
      fs.writeFileSync(
        candidatesPath,
        `${JSON.stringify(nextStore, null, 2)}\n`,
        "utf-8"
      );
    }

    // 2. 公開データ（publishedAutoNews.json）への追記（既存記事は一切削除しない）
    if (hasAutoPublishWrites) {
      const newLinkItems = autoPublishedCandidates
        .map((c) => c.draftLinkItem)
        .filter((d): d is LinkItem => d !== null);
      const existingPubIds = new Set(existingAutoPublished.map((i) => i.id));
      const dedupedNewPubs = newLinkItems.filter(
        (i) => !existingPubIds.has(i.id)
      );
      if (dedupedNewPubs.length > 0) {
        const nextPublished = [...dedupedNewPubs, ...existingAutoPublished];
        fs.mkdirSync(path.dirname(publishedAutoPath), { recursive: true });
        fs.writeFileSync(
          publishedAutoPath,
          `${JSON.stringify(nextPublished, null, 2)}\n`,
          "utf-8"
        );
      }
    }
  }

  // ログ・サマリー出力
  const reportPath = options.reportOutputPath ?? DEFAULT_REPORT_PATH;
  const prBodyPath = options.prBodyOutputPath ?? DEFAULT_PR_BODY_PATH;
  const prTitlePath = options.prTitleOutputPath ?? DEFAULT_PR_TITLE_PATH;

  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`, "utf-8");

  const summaryMd = buildPrBody(report);
  const commitTitle = buildPrTitle(report);
  fs.writeFileSync(prTitlePath, `${commitTitle}\n`, "utf-8");
  fs.writeFileSync(prBodyPath, `${summaryMd}\n`, "utf-8");

  const stepSummaryPath = process.env.GITHUB_STEP_SUMMARY;
  if (stepSummaryPath) {
    fs.appendFileSync(stepSummaryPath, `${summaryMd}\n`, "utf-8");
  }

  return report;
}

// CLI 直接実行エントリポイント
async function runCli() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const lookbackArg = args.find((a) => a.startsWith("--lookback="));
  const lookbackDays = lookbackArg
    ? parseInt(lookbackArg.split("=")[1], 10) || undefined
    : undefined;
  const maxPubArg = args.find((a) => a.startsWith("--max-publish="));
  const maxPublishPerRun = maxPubArg
    ? parseInt(maxPubArg.split("=")[1], 10) || undefined
    : undefined;
  const seedArg = args.find((a) => a.startsWith("--seed-urls="));
  const seedUrls = seedArg
    ? seedArg
        .slice("--seed-urls=".length)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  console.log("==================================================");
  console.log("📰 しょこらの部屋｜完全自動公開ニュース収集 開始");
  console.log(
    `   dryRun=${dryRun} / maxPublish=${maxPublishPerRun ?? "config"}`
  );
  console.log("==================================================");

  const report = await runNewsCollector({
    dryRun,
    lookbackDays,
    maxPublishPerRun,
    seedUrls,
  });

  console.log(`🕒 実行日時 (JST): ${report.runAtJst}`);
  console.log(`🚦 自動公開設定: ${report.autoPublishEnabled ? "ENABLED" : "STOPPED"}`);
  console.log(
    `🚀 自動公開対象: ${report.autoPublishedCandidates.length}件 (上限: ${report.maxPublishPerRun}件 / 次回繰り越し: ${report.deferredByLimitCandidates.length}件)`
  );
  console.log(
    `📥 公開保留（要確認）: ${report.needsVerificationCandidates.length}件 / 続報保留: ${report.updateCandidates.length}件`
  );
  console.log(
    `⏭️ 重複除外: ${report.skippedDuplicates.length}件 / 期間外除外: ${report.skippedStaleCount}件 / 関連性不足除外: ${report.auditSummary?.excludedIrrelevant ?? 0}件`
  );
  if (report.auditSummary) {
    const s = report.auditSummary;
    console.log(
      `📊 精査計: ${s.totalInspected}件（本人関連: ${s.byScope.shoko_personal} / ＝LOVE全体: ${s.byScope.group_all} / 他メンバー: ${s.byScope.other_member} / その他: ${s.byScope.unclear}）`
    );
    console.log(
      `   内訳: 自動公開=${s.autoPublished}, 繰越=${s.deferredLimit}, 続報保留=${s.heldUpdate}, 要一次確認=${s.heldVerification}, 関連性不足保留=${s.heldLowRelevance}, 重複=${s.excludedDuplicate}, 期間外=${s.excludedStale}, 関連性不足除外=${s.excludedIrrelevant}`
    );
  }
  console.log(`💾 データ反映対象: ${report.shouldCommitChanges}`);

  if (report.autoPublishedCandidates.length > 0) {
    console.log("公開記事一覧:");
    for (const c of report.autoPublishedCandidates) {
      console.log(`  - [${c.publishedAt}] ${c.title} (${c.sourceUrl})`);
    }
  }

  if (report.warnings.length > 0) {
    console.warn("警告一覧:");
    for (const w of report.warnings) console.warn("  ", w);
  }

  const githubOutput = process.env.GITHUB_OUTPUT;
  if (githubOutput) {
    fs.appendFileSync(
      githubOutput,
      [
        `should_commit=${report.shouldCommitChanges}`,
        `auto_published_count=${report.autoPublishedCandidates.length}`,
        `deferred_count=${report.deferredByLimitCandidates.length}`,
        `held_count=${report.needsVerificationCandidates.length + report.updateCandidates.length}`,
        `auto_publish_enabled=${report.autoPublishEnabled}`,
        `run_date_jst=${report.runDateJst}`,
        `has_critical_failure=${report.hasCriticalFailure}`,
      ].join("\n") + "\n",
      "utf-8"
    );
  }

  if (report.hasCriticalFailure) {
    console.error(`❌ 異常検知のため処理を停止しました: ${report.abortedReason}`);
    process.exit(1);
  }
}

const isMain =
  typeof require !== "undefined"
    ? require.main === module
    : process.argv[1]?.endsWith("index.ts") ||
      process.argv[1]?.endsWith("index.js");

if (isMain) {
  runCli().catch((err) => {
    console.error("❌ 予期しないエラーが発生しました:", err);
    process.exit(1);
  });
}
