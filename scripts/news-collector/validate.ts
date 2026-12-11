import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import type { LinkItem } from "../../src/types/blog";
import type { NewsCandidate, NewsCandidatesStore, NewsCollectorConfig } from "./types";

const ALLOWED_THUMBNAIL_PREFIXES = [
  "/images/logo.png",
  "https://i.ytimg.com/vi/",
];

const VALID_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  publishedCount: number;
  candidatesCount: number;
}

export function loadCollectorConfig(
  configPath = path.resolve(process.cwd(), "src/data/newsCollectorConfig.json")
): NewsCollectorConfig {
  const raw = fs.readFileSync(configPath, "utf-8");
  const cfg = JSON.parse(raw) as NewsCollectorConfig;
  return cfg;
}

export function validatePublishedLinkItem(
  item: unknown,
  config: NewsCollectorConfig,
  index: number
): string[] {
  const errors: string[] = [];
  if (!item || typeof item !== "object") {
    return [`publishedAutoNews[${index}]: オブジェクトではありません`];
  }
  const rec = item as Partial<LinkItem>;

  if (typeof rec.id !== "string" || !rec.id.trim()) {
    errors.push(`publishedAutoNews[${index}]: id が不正です`);
  }
  if (typeof rec.title !== "string" || rec.title.trim().length < 4 || rec.title.length > 200) {
    errors.push(`publishedAutoNews[${index}]: title が不正です`);
  }
  if (typeof rec.sourceName !== "string" || !rec.sourceName.trim()) {
    errors.push(`publishedAutoNews[${index}]: sourceName が不正です`);
  }
  if (typeof rec.sourceURL !== "string" || !rec.sourceURL.startsWith("https://")) {
    errors.push(`publishedAutoNews[${index}]: sourceURL が https:// ではありません`);
  } else {
    try {
      const host = new URL(rec.sourceURL).hostname.toLowerCase();
      if (!config.allowedAutoPublishDomains.includes(host)) {
        errors.push(
          `publishedAutoNews[${index}]: 許可外ドメインの自動公開を検知 (${host})`
        );
      }
    } catch {
      errors.push(`publishedAutoNews[${index}]: sourceURL の形式が不正です`);
    }
  }
  if (typeof rec.publishedDate !== "string" || !VALID_DATE_RE.test(rec.publishedDate)) {
    errors.push(`publishedAutoNews[${index}]: publishedDate (${rec.publishedDate}) が YYYY-MM-DD ではありません`);
  }
  if (typeof rec.year !== "number" || rec.year < 2017 || rec.year > 2035) {
    errors.push(`publishedAutoNews[${index}]: year が不正です`);
  }
  if (typeof rec.category !== "string" || !rec.category.trim()) {
    errors.push(`publishedAutoNews[${index}]: category が不正です`);
  }
  if (!Array.isArray(rec.tags) || rec.tags.length === 0) {
    errors.push(`publishedAutoNews[${index}]: tags が空または配列ではありません`);
  }
  if (
    typeof rec.description !== "string" ||
    rec.description.trim().length < 10 ||
    rec.description.length > 600
  ) {
    errors.push(`publishedAutoNews[${index}]: description の長さが不正です`);
  }
  if (
    typeof rec.thumbnailURL !== "string" ||
    !ALLOWED_THUMBNAIL_PREFIXES.some((p) => rec.thumbnailURL!.startsWith(p))
  ) {
    errors.push(
      `publishedAutoNews[${index}]: 無断画像防止ルール違反の thumbnailURL (${rec.thumbnailURL})`
    );
  }
  if (rec.verified !== true) {
    errors.push(`publishedAutoNews[${index}]: verified が true ではありません`);
  }
  if (typeof rec.lastCheckedAt !== "string" || !rec.lastCheckedAt.trim()) {
    errors.push(`publishedAutoNews[${index}]: lastCheckedAt が不正です`);
  }

  return errors;
}

export function validateCandidateItem(item: unknown, index: number): string[] {
  const errors: string[] = [];
  if (!item || typeof item !== "object") {
    return [`candidates[${index}]: オブジェクトではありません`];
  }
  const c = item as Partial<NewsCandidate>;
  const requiredStrings: Array<keyof NewsCandidate> = [
    "articleId",
    "title",
    "category",
    "sourceUrl",
    "sourceName",
    "publishedAt",
    "summary",
    "verificationStatus",
    "reviewStatus",
  ];
  for (const field of requiredStrings) {
    if (typeof c[field] !== "string" || !(c[field] as string).trim()) {
      errors.push(`candidates[${index}]: 必須フィールド ${field} が欠落または不正です`);
    }
  }
  if (c.eventDate !== null && (typeof c.eventDate !== "string" || !VALID_DATE_RE.test(c.eventDate))) {
    errors.push(`candidates[${index}]: eventDate が null または YYYY-MM-DD ではありません`);
  }
  if (c.duplicateOf !== null && typeof c.duplicateOf !== "string") {
    errors.push(`candidates[${index}]: duplicateOf の型が不正です`);
  }
  if (
    typeof c.relevanceScore !== "number" ||
    c.relevanceScore < 0 ||
    c.relevanceScore > 100
  ) {
    errors.push(`candidates[${index}]: relevanceScore が 0〜100 の範囲外です`);
  }
  return errors;
}

export function validateCollectorDataFiles(options: {
  configPath?: string;
  publishedAutoNewsPath?: string;
  candidatesFilePath?: string;
  previousPublishedIds?: string[];
} = {}): ValidationResult {
  const errors: string[] = [];
  const configPath =
    options.configPath ??
    path.resolve(process.cwd(), "src/data/newsCollectorConfig.json");
  const publishedPath =
    options.publishedAutoNewsPath ??
    path.resolve(process.cwd(), "src/data/publishedAutoNews.json");
  const candidatesPath =
    options.candidatesFilePath ??
    path.resolve(process.cwd(), "src/data/newsCandidates.json");

  let config: NewsCollectorConfig;
  try {
    config = loadCollectorConfig(configPath);
    if (typeof config.autoPublishEnabled !== "boolean") {
      errors.push("config.autoPublishEnabled は boolean である必要があります");
    }
    if (
      typeof config.maxPublishPerRun !== "number" ||
      config.maxPublishPerRun < 1 ||
      config.maxPublishPerRun > 10
    ) {
      errors.push("config.maxPublishPerRun は 1〜10 の範囲で指定してください");
    }
  } catch (err) {
    return {
      valid: false,
      errors: [`設定ファイル読み込みエラー: ${String(err)}`],
      publishedCount: 0,
      candidatesCount: 0,
    };
  }

  let published: LinkItem[] = [];
  try {
    const raw = JSON.parse(fs.readFileSync(publishedPath, "utf-8"));
    if (!Array.isArray(raw)) {
      errors.push("publishedAutoNews.json は配列である必要があります");
    } else {
      published = raw as LinkItem[];
      const seenIds = new Set<string>();
      const seenUrls = new Set<string>();
      published.forEach((item, idx) => {
        errors.push(...validatePublishedLinkItem(item, config, idx));
        if (item?.id) {
          if (seenIds.has(item.id)) {
            errors.push(`publishedAutoNews: 重複IDを検知 (${item.id})`);
          }
          seenIds.add(item.id);
        }
        if (item?.sourceURL) {
          const nu = item.sourceURL.trim().toLowerCase();
          if (seenUrls.has(nu)) {
            errors.push(`publishedAutoNews: 重複URLを検知 (${item.sourceURL})`);
          }
          seenUrls.add(nu);
        }
      });

      // 既存記事の無断削除チェック
      if (options.previousPublishedIds) {
        for (const prevId of options.previousPublishedIds) {
          if (!seenIds.has(prevId)) {
            errors.push(
              `安全違反: 既存の公開済み記事 (${prevId}) が削除されています`
            );
          }
        }
      }
    }
  } catch (err) {
    errors.push(`publishedAutoNews.json 読み込みエラー: ${String(err)}`);
  }

  let candidatesCount = 0;
  try {
    const raw = JSON.parse(
      fs.readFileSync(candidatesPath, "utf-8")
    ) as Partial<NewsCandidatesStore>;
    if (!raw || !Array.isArray(raw.candidates)) {
      errors.push("newsCandidates.json の candidates が配列ではありません");
    } else {
      candidatesCount = raw.candidates.length;
      const seenCandIds = new Set<string>();
      raw.candidates.forEach((c, idx) => {
        errors.push(...validateCandidateItem(c, idx));
        if (c?.articleId) {
          if (seenCandIds.has(c.articleId)) {
            errors.push(`newsCandidates: 重複 articleId (${c.articleId})`);
          }
          seenCandIds.add(c.articleId);
        }
      });
    }
  } catch (err) {
    errors.push(`newsCandidates.json 読み込みエラー: ${String(err)}`);
  }

  return {
    valid: errors.length === 0,
    errors,
    publishedCount: published.length,
    candidatesCount,
  };
}

function runCli() {
  const args = process.argv.slice(2);
  let previousPublishedIds: string[] | undefined;

  if (args.includes("--check-no-deletions-from-git")) {
    try {
      const prevJson = execSync("git show HEAD:src/data/publishedAutoNews.json", {
        encoding: "utf-8",
        stdio: ["ignore", "pipe", "ignore"],
      });
      const prevArr = JSON.parse(prevJson) as LinkItem[];
      previousPublishedIds = prevArr.map((i) => i.id);
    } catch {
      previousPublishedIds = [];
    }
  }

  const result = validateCollectorDataFiles({ previousPublishedIds });
  if (!result.valid) {
    console.error("❌ 自動公開データ検証に失敗しました:");
    for (const e of result.errors) {
      console.error(`  - ${e}`);
    }
    process.exit(1);
  }

  console.log(
    `✅ スキーマ・掲載ルール検証OK (公開済み自動記事: ${result.publishedCount}件 / 候補台帳: ${result.candidatesCount}件)`
  );
}

const isMain =
  typeof require !== "undefined"
    ? require.main === module
    : process.argv[1]?.endsWith("validate.ts") ||
      process.argv[1]?.endsWith("validate.js");

if (isMain) {
  runCli();
}
