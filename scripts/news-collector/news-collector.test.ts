import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import type { LinkItem } from "../../src/types/blog";
import { runNewsCollector } from "./index";
import { buildPrBody, buildPrTitle } from "./prBody";
import {
  computeRelevanceScore,
  parseEqualLoveNewsDetailHtml,
  parseEqualLoveNewsListHtml,
  parseGoogleNewsRssXml,
  parseYouTubeRssXml,
} from "./sources";
import type { SourceFetchResult } from "./types";
import {
  extractSourceArticleId,
  formatJstDate,
  formatJstIso,
  isWithinLookbackWindow,
  normalizeUrl,
} from "./utils";

function makeTempWorkspace() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "shokoblog-news-test-"));
  return {
    dir,
    candidatesFilePath: path.join(dir, "newsCandidates.json"),
    publishedAutoNewsPath: path.join(dir, "publishedAutoNews.json"),
    reportOutputPath: path.join(dir, "report.json"),
    prBodyOutputPath: path.join(dir, "pr-body.md"),
    prTitleOutputPath: path.join(dir, "pr-title.txt"),
  };
}

const SAMPLE_EXISTING_PUBLISHED: LinkItem[] = [
  {
    id: "link-adomachi-20261127",
    title: "瀧脇笙古、テレビ東京『出没！アド街ック天国』に出演決定！",
    sourceName: "テレビ東京 / ＝LOVE Official",
    sourceURL: "https://equal-love.jp/news/detail/12504",
    publishedDate: "2026-11-27",
    year: 2026,
    category: "テレビ・ラジオ",
    tags: ["瀧脇笙古", "＝LOVE", "出没！アド街ック天国"],
    description: "2026年12月12日放送のテレビ東京『出没！アド街ック天国』に瀧脇笙古が出演。",
    thumbnailURL: "/images/logo.png",
    contentType: "tv",
    verified: true,
    lastCheckedAt: "2026-12-09T08:15:00.000Z",
  },
];

// 1. 初回実行テスト
test("1. 初回実行: 空の候補台帳から新規候補を検出し12必須フィールドを正しく生成する", async () => {
  const tmp = makeTempWorkspace();
  const refDate = new Date("2026-12-11T08:00:00+09:00");

  const report = await runNewsCollector({
    ...tmp,
    referenceDate: refDate,
    existingPublishedItems: SAMPLE_EXISTING_PUBLISHED,
    sourceFetchers: [
      async (): Promise<SourceFetchResult> => ({
        sourceKind: "equal_love_news",
        sourceLabel: "＝LOVE公式NEWS",
        status: "ok",
        fetchedCount: 1,
        filteredCount: 1,
        message: "ok",
        items: [
          {
            title: "【出演情報】テレビ朝日系「くりぃむクイズ ミラクル9」※音嶋莉沙、瀧脇笙古",
            sourceUrl: "https://equal-love.jp/news/detail/12530",
            sourceName: "テレビ朝日系 / ＝LOVE Official",
            sourceKind: "equal_love_news",
            publishedAt: "2026-12-09",
            eventDate: "2026-12-23",
            summary: "2026年12月23日（水）19:00〜21:54放送。出演：音嶋莉沙、瀧脇笙古。",
            category: "テレビ・ラジオ",
            contentType: "tv",
            tags: ["＝LOVE", "瀧脇笙古", "テレビ・ラジオ"],
            verificationStatus: "verified",
            verificationNotes: "公式確認済み",
            evidenceUrls: ["https://equal-love.jp/news/detail/12530"],
            relevanceScore: 100,
          },
        ],
      }),
    ],
  });

  assert.equal(report.newCandidates.length, 1);
  assert.equal(report.shouldCreateOrUpdatePr, true);
  assert.equal(report.hasCriticalFailure, false);

  const cand = report.newCandidates[0];
  // 12必須フィールドの検証
  assert.equal(cand.articleId, "auto-equal-love-news-12530");
  assert.equal(cand.title.includes("ミラクル9"), true);
  assert.equal(cand.category, "テレビ・ラジオ");
  assert.equal(cand.sourceUrl, "https://equal-love.jp/news/detail/12530");
  assert.equal(cand.sourceName, "テレビ朝日系 / ＝LOVE Official");
  assert.equal(cand.publishedAt, "2026-12-09");
  assert.equal(cand.eventDate, "2026-12-23");
  assert.ok(cand.summary.length > 0);
  assert.equal(cand.verificationStatus, "verified");
  assert.equal(cand.reviewStatus, "pending_review");
  assert.equal(cand.duplicateOf, null);
  assert.equal(cand.relevanceScore, 100);
  assert.ok(cand.draftLinkItem !== null);

  // publishedAutoNews.json に公開下書きが生成されている
  const published = JSON.parse(fs.readFileSync(tmp.publishedAutoNewsPath, "utf-8"));
  assert.equal(published.length, 1);
  assert.equal(published[0].id, "auto-equal-love-news-12530");
});

// 2. 新着0件テスト（空PR抑止）
test("2. 新着0件: 候補が0件のときはPR作成フラグがfalseになりデータファイルを書き換えない", async () => {
  const tmp = makeTempWorkspace();
  const refDate = new Date("2026-12-11T08:00:00+09:00");

  const report = await runNewsCollector({
    ...tmp,
    referenceDate: refDate,
    existingPublishedItems: SAMPLE_EXISTING_PUBLISHED,
    sourceFetchers: [
      async () => ({
        sourceKind: "equal_love_news",
        sourceLabel: "＝LOVE公式NEWS",
        status: "ok",
        fetchedCount: 0,
        filteredCount: 0,
        message: "0件",
        items: [],
      }),
    ],
  });

  assert.equal(report.newCandidates.length, 0);
  assert.equal(report.shouldCreateOrUpdatePr, false);
  assert.equal(fs.existsSync(tmp.candidatesFilePath), false);
  assert.equal(fs.existsSync(tmp.publishedAutoNewsPath), false);
});

// 3. 新着複数件テスト（verified と needs_verification の厳格分離）
test("3. 新着複数件: 一次確認済みのみ公開下書きに反映し、要確認候補は公開データから除外する", async () => {
  const tmp = makeTempWorkspace();
  const refDate = new Date("2026-12-11T08:00:00+09:00");

  const report = await runNewsCollector({
    ...tmp,
    referenceDate: refDate,
    existingPublishedItems: SAMPLE_EXISTING_PUBLISHED,
    sourceFetchers: [
      async () => ({
        sourceKind: "equal_love_news",
        sourceLabel: "＝LOVE公式NEWS",
        status: "ok",
        fetchedCount: 2,
        filteredCount: 2,
        message: "ok",
        items: [
          {
            title: "【出演情報】テレビ朝日系「くりぃむクイズ ミラクル9」※音嶋莉沙、瀧脇笙古",
            sourceUrl: "https://equal-love.jp/news/detail/12530",
            sourceName: "テレビ朝日系 / ＝LOVE Official",
            sourceKind: "equal_love_news",
            publishedAt: "2026-12-09",
            eventDate: "2026-12-23",
            summary: "ミラクル9出演",
            category: "テレビ・ラジオ",
            contentType: "tv",
            tags: ["＝LOVE", "瀧脇笙古"],
            verificationStatus: "verified",
            verificationNotes: "公式",
            evidenceUrls: ["https://equal-love.jp/news/detail/12530"],
            relevanceScore: 100,
          },
          {
            title: "【出演情報】日本テレビ系「発表！今年イチバン聴いた歌〜年間ミュージックアワード2026〜」※＝LOVE",
            sourceUrl: "https://equal-love.jp/news/detail/12528",
            sourceName: "日本テレビ系 / ＝LOVE Official",
            sourceKind: "equal_love_news",
            publishedAt: "2026-12-11",
            eventDate: "2026-12-28",
            summary: "年間ミュージックアワード2026出演",
            category: "テレビ・ラジオ",
            contentType: "tv",
            tags: ["＝LOVE", "瀧脇笙古"],
            verificationStatus: "verified",
            verificationNotes: "公式",
            evidenceUrls: ["https://equal-love.jp/news/detail/12528"],
            relevanceScore: 80,
          },
        ],
      }),
      async () => ({
        sourceKind: "google_news_rss",
        sourceLabel: "Google News RSS",
        status: "ok",
        fetchedCount: 1,
        filteredCount: 1,
        message: "ok",
        items: [
          {
            title: "＝LOVE・瀧脇笙古、バブーシュカ姿が話題に",
            sourceUrl: "https://news.livedoor.com/article/detail/33026636/",
            sourceName: "スポーツ報知 / ライブドアニュース",
            sourceKind: "google_news_rss",
            publishedAt: "2026-12-10",
            eventDate: null,
            summary: "Instagram投稿引用報道（本人投稿確認待ち）",
            category: "ニュース",
            contentType: "news",
            tags: ["瀧脇笙古", "Instagram"],
            verificationStatus: "needs_verification",
            verificationNotes: "本人Instagram直接確認待ち",
            evidenceUrls: ["https://news.livedoor.com/article/detail/33026636/"],
            relevanceScore: 90,
          },
        ],
      }),
    ],
  });

  assert.equal(report.newCandidates.length, 2);
  assert.equal(report.needsVerificationCandidates.length, 1);
  assert.equal(report.needsVerificationCandidates[0].draftLinkItem, null);

  // 公開下書きJSONには verified の2件だけが含まれること
  const published = JSON.parse(fs.readFileSync(tmp.publishedAutoNewsPath, "utf-8"));
  assert.equal(published.length, 2);
  assert.equal(
    published.some((p: LinkItem) => p.sourceURL?.includes("33026636")),
    false
  );
});

// 4. 重複記事テスト（URL正規化・出典ID一致・過去記事除外）
test("4. 重複記事: URL表記揺れ(http/クエリ/末尾スラッシュ)や出典ID一致・過去記事を除外する", async () => {
  const tmp = makeTempWorkspace();
  const refDate = new Date("2026-12-11T08:00:00+09:00");

  assert.equal(
    normalizeUrl("http://www.equal-love.jp/news/detail/12504/?utm_source=x#top"),
    "https://equal-love.jp/news/detail/12504"
  );
  assert.equal(
    extractSourceArticleId("https://equal-love.jp/news/detail/12504/"),
    "equal-love-news:12504"
  );

  const report = await runNewsCollector({
    ...tmp,
    referenceDate: refDate,
    lookbackDays: 14,
    existingPublishedItems: SAMPLE_EXISTING_PUBLISHED,
    sourceFetchers: [
      async () => ({
        sourceKind: "equal_love_news",
        sourceLabel: "＝LOVE公式NEWS",
        status: "ok",
        fetchedCount: 2,
        filteredCount: 2,
        message: "ok",
        items: [
          {
            // 既存12504とクエリ・末尾スラッシュ違いの重複
            title: "【出演情報】テレビ東京「出没！アド街ック天国」※瀧脇笙古",
            sourceUrl: "http://equal-love.jp/news/detail/12504/?utm_medium=social",
            sourceName: "＝LOVE Official",
            sourceKind: "equal_love_news",
            publishedAt: "2026-11-28",
            eventDate: "2026-12-12",
            summary: "重複記事",
            category: "テレビ・ラジオ",
            contentType: "tv",
            tags: ["瀧脇笙古"],
            verificationStatus: "verified",
            verificationNotes: "公式",
            evidenceUrls: ["https://equal-love.jp/news/detail/12504"],
            relevanceScore: 100,
          },
          {
            // 過去記事（14日より前）の誤登録防止
            title: "過去記事: 2026年10月のイベント情報",
            sourceUrl: "https://equal-love.jp/news/detail/11999",
            sourceName: "＝LOVE Official",
            sourceKind: "equal_love_news",
            publishedAt: "2026-10-01",
            eventDate: "2026-10-15",
            summary: "過去記事",
            category: "公式情報",
            contentType: "official",
            tags: ["瀧脇笙古"],
            verificationStatus: "verified",
            verificationNotes: "公式",
            evidenceUrls: ["https://equal-love.jp/news/detail/11999"],
            relevanceScore: 95,
          },
        ],
      }),
    ],
  });

  assert.equal(report.newCandidates.length, 0);
  assert.equal(report.skippedDuplicates.length, 1);
  assert.equal(report.skippedStaleCount, 1);
  assert.equal(report.shouldCreateOrUpdatePr, false);
});

// 5. 既存記事の続報テスト（update_candidate）
test("5. 既存記事の続報: 既存記事と同一イベントで新しい発表日の場合は更新候補に分類する", async () => {
  const tmp = makeTempWorkspace();
  const refDate = new Date("2026-12-11T08:00:00+09:00");

  const report = await runNewsCollector({
    ...tmp,
    referenceDate: refDate,
    existingPublishedItems: SAMPLE_EXISTING_PUBLISHED,
    sourceFetchers: [
      async () => ({
        sourceKind: "equal_love_news",
        sourceLabel: "＝LOVE公式NEWS",
        status: "ok",
        fetchedCount: 1,
        filteredCount: 1,
        message: "ok",
        items: [
          {
            title: "瀧脇笙古出演『出没！アド街ック天国』横浜・日本大通り特集の見どころ公開",
            sourceUrl: "https://equal-love.jp/news/detail/12599",
            sourceName: "テレビ東京 / ＝LOVE Official",
            sourceKind: "equal_love_news",
            publishedAt: "2026-12-10",
            eventDate: "2026-12-12",
            summary: "12月12日放送回の続報",
            category: "テレビ・ラジオ",
            contentType: "tv",
            tags: ["瀧脇笙古", "出没！アド街ック天国"],
            verificationStatus: "verified",
            verificationNotes: "公式続報",
            evidenceUrls: ["https://equal-love.jp/news/detail/12599"],
            relevanceScore: 100,
          },
        ],
      }),
    ],
  });

  assert.equal(report.newCandidates.length, 0);
  assert.equal(report.updateCandidates.length, 1);
  assert.equal(report.updateCandidates[0].reviewStatus, "update_candidate");
  assert.equal(report.updateCandidates[0].duplicateOf, "link-adomachi-20261127");
  assert.equal(report.shouldCreateOrUpdatePr, true);
});

// 6. 情報取得失敗テスト
test("6. 情報取得失敗: 補助ソース失敗時は継続し、主要公式ソース失敗時はエラー検知フラグを立てる", async () => {
  const tmp1 = makeTempWorkspace();
  const refDate = new Date("2026-12-11T08:00:00+09:00");

  // 補助ソースのみ失敗
  const partialReport = await runNewsCollector({
    ...tmp1,
    referenceDate: refDate,
    existingPublishedItems: SAMPLE_EXISTING_PUBLISHED,
    sourceFetchers: [
      async () => ({
        sourceKind: "equal_love_news",
        sourceLabel: "＝LOVE公式NEWS",
        status: "ok",
        fetchedCount: 10,
        filteredCount: 0,
        message: "ok",
        items: [],
      }),
      async () => ({
        sourceKind: "google_news_rss",
        sourceLabel: "Google News RSS",
        status: "error",
        fetchedCount: 0,
        filteredCount: 0,
        message: "取得失敗: ETIMEDOUT",
        items: [],
      }),
    ],
  });
  assert.equal(partialReport.hasCriticalFailure, false);
  assert.equal(partialReport.warnings.length, 1);

  // 主要公式ソースが失敗
  const tmp2 = makeTempWorkspace();
  const criticalReport = await runNewsCollector({
    ...tmp2,
    referenceDate: refDate,
    existingPublishedItems: SAMPLE_EXISTING_PUBLISHED,
    sourceFetchers: [
      async () => ({
        sourceKind: "equal_love_news",
        sourceLabel: "＝LOVE公式NEWS",
        status: "error",
        fetchedCount: 0,
        filteredCount: 0,
        message: "取得失敗: 503 Service Unavailable",
        items: [],
      }),
    ],
  });
  assert.equal(criticalReport.hasCriticalFailure, true);
  assert.ok(criticalReport.warnings[0].includes("503"));
});

// 7. 公式サイトのHTML構造変更テスト
test("7. HTML構造変更: リンクが抽出できなくなったHTMLを構造変更警告として検知する", () => {
  const brokenHtml = `<html><body><div class="redesigned-app">No detail links here</div></body></html>`;
  const parsed = parseEqualLoveNewsListHtml(brokenHtml);
  assert.equal(parsed.entries.length, 0);
  assert.ok(parsed.structureWarning && parsed.structureWarning.includes("HTML構造変更"));

  const validHtml = `
    <ul>
      <li><a href="/news/detail/12530">メディア 2026.12.09 NEW 【出演情報】テレビ朝日系「くりぃむクイズ ミラクル9」※音嶋莉沙、瀧脇笙古</a></li>
      <li><a href="/news/detail/12524">メディア 2026.12.08 NEW 【出演情報】アニメ※野口衣織</a></li>
    </ul>
  `;
  const okParsed = parseEqualLoveNewsListHtml(validHtml);
  assert.equal(okParsed.structureWarning, null);
  assert.equal(okParsed.entries.length, 2);
  assert.equal(computeRelevanceScore(okParsed.entries[0].title), 100);
  assert.equal(computeRelevanceScore(okParsed.entries[1].title), 0);

  const detailParsed = parseEqualLoveNewsDetailHtml(
    `<div>【番組名】くりぃむクイズ ミラクル9 【放送日】2026年12月23日（水） 【時 間】19:00〜21:54 【放送局】テレビ朝日系 【出 演】音嶋莉沙、瀧脇笙古</div>`,
    "2026-12-09"
  );
  assert.equal(detailParsed.eventDate, "2026-12-23");
  assert.equal(detailParsed.station, "テレビ朝日系");

  // RSSパーサー構造変更検知
  assert.ok(parseYouTubeRssXml("<feed></feed>").structureWarning !== null);
  assert.ok(parseGoogleNewsRssXml("<rss><channel></channel></rss>").structureWarning !== null);
});

// 8. GitHub Actions再実行テスト（冪等性）
test("8. 再実行の冪等性: 同一ソースで2回連続実行しても2回目は重複として除外され再追加されない", async () => {
  const tmp = makeTempWorkspace();
  const refDate = new Date("2026-12-11T08:00:00+09:00");
  const fetcher = async (): Promise<SourceFetchResult> => ({
    sourceKind: "equal_love_news",
    sourceLabel: "＝LOVE公式NEWS",
    status: "ok",
    fetchedCount: 1,
    filteredCount: 1,
    message: "ok",
    items: [
      {
        title: "【出演情報】日本テレビ系「発表！今年イチバン聴いた歌〜年間ミュージックアワード2026〜」※＝LOVE",
        sourceUrl: "https://equal-love.jp/news/detail/12528",
        sourceName: "日本テレビ系 / ＝LOVE Official",
        sourceKind: "equal_love_news",
        publishedAt: "2026-12-11",
        eventDate: "2026-12-28",
        summary: "年末音楽特番出演",
        category: "テレビ・ラジオ",
        contentType: "tv",
        tags: ["＝LOVE", "瀧脇笙古"],
        verificationStatus: "verified",
        verificationNotes: "公式",
        evidenceUrls: ["https://equal-love.jp/news/detail/12528"],
        relevanceScore: 80,
      },
    ],
  });

  const first = await runNewsCollector({
    ...tmp,
    referenceDate: refDate,
    existingPublishedItems: SAMPLE_EXISTING_PUBLISHED,
    sourceFetchers: [fetcher],
  });
  assert.equal(first.newCandidates.length, 1);
  assert.equal(first.shouldCreateOrUpdatePr, true);

  const second = await runNewsCollector({
    ...tmp,
    referenceDate: refDate,
    existingPublishedItems: SAMPLE_EXISTING_PUBLISHED,
    sourceFetchers: [fetcher],
  });
  assert.equal(second.newCandidates.length, 0);
  assert.equal(second.skippedDuplicates.length, 1);
  assert.equal(second.shouldCreateOrUpdatePr, false);
});

// 9. PRの重複作成防止＆ワークフロー設定検証テスト
test("9. PR重複作成防止とワークフロー設定: 固定ブランチ・既存PR更新・同時実行防止・cron UTC23:00を検証する", () => {
  const workflowPath = path.resolve(
    process.cwd(),
    ".github/workflows/daily-news-collector.yml"
  );
  const yml = fs.readFileSync(workflowPath, "utf-8");

  // JST 08:00 = UTC 23:00
  assert.ok(yml.includes("cron: '0 23 * * *'"));
  // 手動実行対応
  assert.ok(yml.includes("workflow_dispatch:"));
  // 同時実行防止
  assert.ok(yml.includes("concurrency:"));
  assert.ok(yml.includes("cancel-in-progress: false"));
  // ログ保存
  assert.ok(yml.includes("actions/upload-artifact@v4"));
  // 既存PR確認＋更新（重複PR防止）
  assert.ok(yml.includes("gh pr list --base main --head \"$PR_BRANCH\" --state open"));
  assert.ok(yml.includes("gh pr edit \"$OPEN_PR_NUMBER\""));
  assert.ok(yml.includes("gh pr create"));
  // main 直接 push 禁止の確認
  assert.equal(yml.includes("git push origin main"), false);
});

// 10. 日付とタイムゾーンテスト（JST境界・遅延耐性・PR本文生成）
test("10. 日付とタイムゾーン: UTC 23:00 が JST 翌日 08:00 として正確に処理され、遅延実行でも取りこぼさない", () => {
  // 2026-12-10T23:00:00Z === 2026-12-11T08:00:00+09:00
  const utcScheduled = new Date("2026-12-10T23:00:00.000Z");
  assert.equal(formatJstDate(utcScheduled), "2026-12-11");
  assert.equal(formatJstIso(utcScheduled), "2026-12-11T08:00:00+09:00");

  // GitHub Actions が3時間遅延（UTC 02:00 = JST 11:00）しても過去14日窓で取りこぼさない
  const delayedRun = new Date("2026-12-11T02:00:00.000Z");
  assert.equal(formatJstDate(delayedRun), "2026-12-11");
  assert.equal(isWithinLookbackWindow("2026-12-09", delayedRun, 14), true);
  assert.equal(isWithinLookbackWindow("2026-11-27", delayedRun, 14), true);
  assert.equal(isWithinLookbackWindow("2026-11-10", delayedRun, 14), false);

  // PRタイトル・本文の生成検証
  const title = buildPrTitle({
    runAtJst: "2026-12-11T08:00:00+09:00",
    runDateJst: "2026-12-11",
    lookbackDays: 14,
    dryRun: false,
    sourceResults: [],
    newCandidates: [],
    updateCandidates: [],
    needsVerificationCandidates: [],
    skippedDuplicates: [],
    skippedStaleCount: 0,
    shouldCreateOrUpdatePr: false,
    hasCriticalFailure: false,
    warnings: [],
  });
  assert.ok(title.includes("2026-12-11"));
  const body = buildPrBody({
    runAtJst: "2026-12-11T08:00:00+09:00",
    runDateJst: "2026-12-11",
    lookbackDays: 14,
    dryRun: false,
    sourceResults: [],
    newCandidates: [],
    updateCandidates: [],
    needsVerificationCandidates: [],
    skippedDuplicates: [],
    skippedStaleCount: 0,
    shouldCreateOrUpdatePr: false,
    hasCriticalFailure: false,
    warnings: [],
  });
  assert.ok(body.includes("2026-12-11T08:00:00+09:00"));
});
