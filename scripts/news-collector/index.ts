import fs from "fs";
import path from "path";
import { INITIAL_LINK_ITEMS } from "../../src/data/mockData";
import type { LinkItem } from "../../src/types/blog";
import { DuplicateDetector } from "./dedupe";
import { buildPrBody, buildPrTitle } from "./prBody";
import {
  fetchEqualLoveNews,
  fetchGoogleNewsShokoRss,
  fetchManualSeedUrl,
  fetchOfficialYouTubeRss,
} from "./sources";
import type {
  CollectorRunReport,
  NewsCandidate,
  NewsCandidatesStore,
  RawFetchedItem,
  SourceFetchResult,
} from "./types";
import {
  buildArticleId,
  extractSourceArticleId,
  formatJstDate,
  formatJstIso,
  normalizeUrl,
} from "./utils";

export interface CollectorOptions {
  referenceDate?: Date;
  lookbackDays?: number;
  dryRun?: boolean;
  seedUrls?: string[];
  candidatesFilePath?: string;
  publishedAutoNewsPath?: string;
  reportOutputPath?: string;
  prBodyOutputPath?: string;
  prTitleOutputPath?: string;
  existingPublishedItems?: LinkItem[];
  sourceFetchers?: Array<() => Promise<SourceFetchResult>>;
}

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
  "reports/pr-body.md"
);
const DEFAULT_PR_TITLE_PATH = path.resolve(
  process.cwd(),
  "reports/pr-title.txt"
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
    channelName:
      item.contentType === "youtube" ? item.sourceName : undefined,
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
 * ニュース自動収集パイプライン（ユニット・統合テストから直接呼び出し可能）
 */
export async function runNewsCollector(
  options: CollectorOptions = {}
): Promise<CollectorRunReport> {
  const referenceDate = options.referenceDate ?? new Date();
  const lookbackDays = options.lookbackDays ?? 14;
  const dryRun = options.dryRun ?? false;
  const candidatesPath = options.candidatesFilePath ?? DEFAULT_CANDIDATES_PATH;
  const publishedAutoPath =
    options.publishedAutoNewsPath ?? DEFAULT_PUBLISHED_AUTO_PATH;

  const runAtJst = formatJstIso(referenceDate);
  const runDateJst = formatJstDate(referenceDate);

  const store = loadCandidatesStore(candidatesPath);
  const existingAutoPublished = loadPublishedAutoNews(publishedAutoPath);
  const basePublished = options.existingPublishedItems ?? INITIAL_LINK_ITEMS;

  // 既存公開データ + 承認済み自動公開データ + 既存候補台帳で重複判定器を初期化
  const detector = new DuplicateDetector(
    [...existingAutoPublished, ...basePublished],
    store.candidates
  );

  // ソース取得実行
  const fetchers = options.sourceFetchers ?? [
    () => fetchEqualLoveNews(),
    () => fetchOfficialYouTubeRss(),
    () => fetchGoogleNewsShokoRss(),
  ];

  const sourceResults: SourceFetchResult[] = [];
  const allFetched: RawFetchedItem[] = [];

  for (const fetcher of fetchers) {
    const res = await fetcher();
    sourceResults.push(res);
    allFetched.push(...res.items);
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

  // 関連度・発表日降順・一次情報優先でソート（公式情報を二次報道より優先採用するため）
  const priorityOrder = (item: RawFetchedItem): number => {
    const vBonus = item.verificationStatus === "verified" ? 1000 : 0;
    const seedBonus = item.sourceKind === "manual_seed" ? 500 : 0;
    return vBonus + seedBonus + item.relevanceScore;
  };
  allFetched.sort((a, b) => {
    const pDiff = priorityOrder(b) - priorityOrder(a);
    if (pDiff !== 0) return pDiff;
    return b.publishedAt.localeCompare(a.publishedAt);
  });

  const newCandidates: NewsCandidate[] = [];
  const needsVerificationCandidates: NewsCandidate[] = [];
  const updateCandidates: NewsCandidate[] = [];
  const skippedDuplicates: CollectorRunReport["skippedDuplicates"] = [];
  let skippedStaleCount = 0;

  for (const item of allFetched) {
    const decision = detector.classify(item, referenceDate, lookbackDays);

    if (decision.kind === "stale_past") {
      skippedStaleCount++;
      continue;
    }

    if (decision.kind === "duplicate") {
      skippedDuplicates.push({
        title: item.title,
        sourceUrl: item.sourceUrl,
        duplicateOf: decision.duplicateOf,
        reason: decision.reason,
      });
      continue;
    }

    const normUrl = normalizeUrl(item.sourceUrl);
    const sourceArticleId = extractSourceArticleId(normUrl);
    const articleId = buildArticleId(sourceArticleId, normUrl, item.publishedAt);

    const isUpdate = decision.kind === "update_candidate";
    const isAutoPublishDraftEligible =
      !isUpdate && item.verificationStatus === "verified";

    const candidate: NewsCandidate = {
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
      sourceKind: item.sourceKind,
      sourceArticleId,
      detectedAtJst: runAtJst,
      verificationNotes: item.verificationNotes,
      evidenceUrls: item.evidenceUrls,
      draftLinkItem: isAutoPublishDraftEligible
        ? buildDraftLinkItem(articleId, item, runAtJst)
        : null,
    };

    // 同一実行内の後続重複を防ぐため即座にインデックス登録
    detector.addCandidateToIndex(candidate);

    if (isUpdate) {
      updateCandidates.push(candidate);
    } else if (item.verificationStatus === "verified") {
      newCandidates.push(candidate);
    } else {
      needsVerificationCandidates.push(candidate);
    }
  }

  const warnings: string[] = [];
  for (const s of sourceResults) {
    if (s.status === "structure_warning") {
      warnings.push(`[HTML/RSS構造変更警告] ${s.sourceLabel}: ${s.message}`);
    } else if (s.status === "error") {
      warnings.push(`[取得失敗] ${s.sourceLabel}: ${s.message}`);
    }
  }

  // 主要ソース（＝LOVE公式NEWS）がエラーまたは構造変更の場合は重大失敗フラグ
  const primaryOfficial = sourceResults.find(
    (s) => s.sourceKind === "equal_love_news"
  );
  const allSourcesFailed =
    sourceResults.length > 0 && sourceResults.every((s) => s.status !== "ok");
  const hasCriticalFailure =
    allSourcesFailed ||
    (primaryOfficial !== undefined && primaryOfficial.status !== "ok");

  const addedTotal =
    newCandidates.length +
    needsVerificationCandidates.length +
    updateCandidates.length;

  const shouldCreateOrUpdatePr = addedTotal > 0;

  const report: CollectorRunReport = {
    runAtJst,
    runDateJst,
    lookbackDays,
    dryRun,
    sourceResults,
    newCandidates,
    updateCandidates,
    needsVerificationCandidates,
    skippedDuplicates,
    skippedStaleCount,
    shouldCreateOrUpdatePr,
    hasCriticalFailure,
    warnings,
  };

  // ファイル出力（dryRun=false かつ 候補が1件以上ある場合のみデータファイルを更新）
  if (!dryRun && addedTotal > 0) {
    const mergedCandidates = [
      ...newCandidates,
      ...needsVerificationCandidates,
      ...updateCandidates,
      ...store.candidates,
    ];
    const nextStore: NewsCandidatesStore = {
      schemaVersion: 1,
      lastRunAtJst: runAtJst,
      candidates: mergedCandidates,
    };
    fs.mkdirSync(path.dirname(candidatesPath), { recursive: true });
    fs.writeFileSync(
      candidatesPath,
      `${JSON.stringify(nextStore, null, 2)}\n`,
      "utf-8"
    );

    // 公開用データ（publishedAutoNews.json）には verified な新規候補のみ追記
    const newDrafts = newCandidates
      .map((c) => c.draftLinkItem)
      .filter((d): d is LinkItem => d !== null);
    if (newDrafts.length > 0) {
      const existingIds = new Set(existingAutoPublished.map((i) => i.id));
      const dedupedDrafts = newDrafts.filter((d) => !existingIds.has(d.id));
      const nextPublished = [...dedupedDrafts, ...existingAutoPublished];
      fs.mkdirSync(path.dirname(publishedAutoPath), { recursive: true });
      fs.writeFileSync(
        publishedAutoPath,
        `${JSON.stringify(nextPublished, null, 2)}\n`,
        "utf-8"
      );
    }
  }

  // レポート・PR本文の書き出し
  const reportPath = options.reportOutputPath ?? DEFAULT_REPORT_PATH;
  const prBodyPath = options.prBodyOutputPath ?? DEFAULT_PR_BODY_PATH;
  const prTitlePath = options.prTitleOutputPath ?? DEFAULT_PR_TITLE_PATH;

  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`, "utf-8");

  const prTitle = buildPrTitle(report);
  const prBody = buildPrBody(report);
  fs.writeFileSync(prTitlePath, `${prTitle}\n`, "utf-8");
  fs.writeFileSync(prBodyPath, `${prBody}\n`, "utf-8");

  // GitHub Actions Step Summary 出力
  const stepSummaryPath = process.env.GITHUB_STEP_SUMMARY;
  if (stepSummaryPath) {
    fs.appendFileSync(stepSummaryPath, `${prBody}\n`, "utf-8");
  }

  return report;
}

// CLI 直接実行エントリポイント
async function runCli() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const lookbackArg = args.find((a) => a.startsWith("--lookback="));
  const lookbackDays = lookbackArg
    ? parseInt(lookbackArg.split("=")[1], 10) || 14
    : 14;
  const seedArg = args.find((a) => a.startsWith("--seed-urls="));
  const seedUrls = seedArg
    ? seedArg
        .slice("--seed-urls=".length)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  console.log("==================================================");
  console.log("📰 しょこらの部屋｜新着記事自動収集システム 開始");
  console.log(`   dryRun=${dryRun} / lookbackDays=${lookbackDays}`);
  console.log("==================================================");

  const report = await runNewsCollector({
    dryRun,
    lookbackDays,
    seedUrls,
  });

  console.log(`🕒 実行日時 (JST): ${report.runAtJst}`);
  console.log(`✨ 新規候補（一次確認済）: ${report.newCandidates.length}件`);
  console.log(`⚠️ 要確認候補（公開保留）: ${report.needsVerificationCandidates.length}件`);
  console.log(`🔄 既存記事の更新候補: ${report.updateCandidates.length}件`);
  console.log(`⏭️ 重複除外: ${report.skippedDuplicates.length}件 / 過去記事除外: ${report.skippedStaleCount}件`);
  console.log(`📬 PR作成・更新対象: ${report.shouldCreateOrUpdatePr}`);

  if (report.warnings.length > 0) {
    console.warn("警告一覧:");
    for (const w of report.warnings) console.warn("  ", w);
  }

  // GitHub Actions 出力連携
  const githubOutput = process.env.GITHUB_OUTPUT;
  if (githubOutput) {
    fs.appendFileSync(
      githubOutput,
      [
        `should_create_pr=${report.shouldCreateOrUpdatePr}`,
        `new_count=${report.newCandidates.length}`,
        `verify_count=${report.needsVerificationCandidates.length}`,
        `update_count=${report.updateCandidates.length}`,
        `run_date_jst=${report.runDateJst}`,
        `has_critical_failure=${report.hasCriticalFailure}`,
      ].join("\n") + "\n",
      "utf-8"
    );
  }

  if (report.hasCriticalFailure) {
    console.error("❌ 主要ソースの取得失敗またはHTML構造変更を検知しました。");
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
